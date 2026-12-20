"use node";

import { createHash } from "node:crypto";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  action,
  internalAction,
  type ActionCtx,
} from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";

const MAX_DIFF_SNIPPET_LENGTH = 1000;

type CheckResult =
  | { status: "unchanged"; snapshotId: Id<"snapshots"> }
  | {
      status: "initial" | "changed";
      snapshotId: Id<"snapshots">;
      changeId: Id<"changes">;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function extractMarkdown(payload: unknown): string {
  if (
    !isRecord(payload) ||
    payload.success !== true ||
    !isRecord(payload.data) ||
    typeof payload.data.markdown !== "string"
  ) {
    throw new Error("Firecrawl response did not contain markdown");
  }
  return payload.data.markdown;
}

function makeInitialChange(markdown: string) {
  const snippet =
    markdown
      .split(/\r?\n/)
      .slice(0, 5)
      .map((line) => `+ ${line}`)
      .join("\n") || "+ (empty document)";

  return {
    summary: "Initial snapshot captured.",
    diffSnippet: snippet.slice(0, MAX_DIFF_SNIPPET_LENGTH),
  };
}

function makeChangeSummary(previous: string, current: string) {
  const previousLines = previous.split(/\r?\n/);
  const currentLines = current.split(/\r?\n/);
  let prefix = 0;

  while (
    prefix < previousLines.length &&
    prefix < currentLines.length &&
    previousLines[prefix] === currentLines[prefix]
  ) {
    prefix += 1;
  }

  let suffix = 0;
  while (
    suffix < previousLines.length - prefix &&
    suffix < currentLines.length - prefix &&
    previousLines[previousLines.length - 1 - suffix] ===
      currentLines[currentLines.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const removed = previousLines
    .slice(prefix, previousLines.length - suffix)
    .filter((line) => line.trim().length > 0);
  const added = currentLines
    .slice(prefix, currentLines.length - suffix)
    .filter((line) => line.trim().length > 0);
  let diffSnippet = [
    ...removed.slice(0, 4).map((line) => `- ${line}`),
    ...added.slice(0, 4).map((line) => `+ ${line}`),
  ].join("\n");

  if (!diffSnippet) {
    let charIndex = 0;
    while (
      charIndex < previous.length &&
      charIndex < current.length &&
      previous[charIndex] === current[charIndex]
    ) {
      charIndex += 1;
    }
    const start = Math.max(0, charIndex - 120);
    diffSnippet = [
      `- ${previous.slice(start, charIndex + 280)}`,
      `+ ${current.slice(start, charIndex + 280)}`,
    ].join("\n");
  }

  return {
    summary: `Page content changed (${added.length} lines added, ${removed.length} removed).`,
    diffSnippet: diffSnippet.slice(0, MAX_DIFF_SNIPPET_LENGTH),
  };
}

function getSafeErrorMessage(error: unknown, apiKey?: string): string {
  const message =
    error instanceof Error ? error.message : "Unexpected scraper failure";
  const sanitized = apiKey ? message.split(apiKey).join("[redacted]") : message;
  return sanitized.slice(0, 500);
}

async function checkWatcherImpl(
  ctx: ActionCtx,
  watcherId: Id<"watchers">,
): Promise<CheckResult> {
  const watcher = await ctx.runQuery(internal.watchers.getWatcherForCheck, {
    watcherId,
  });
  if (!watcher) {
    throw new Error("Watcher not found");
  }

  await ctx.runMutation(internal.watchers.updateWatcherStatus, {
    watcherId,
    status: "checking",
  });

  // eslint-disable-next-line @convex-dev/no-process-env -- Required by the requested env access.
  const apiKey = process.env.FIRECRAWL_API_KEY;
  try {
    if (!apiKey) {
      throw new Error("FIRECRAWL_API_KEY is not configured");
    }

    const response = await fetch("https://api.firecrawl.dev/v2/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: watcher.url,
        formats: ["markdown"],
      }),
    });

    if (!response.ok) {
      throw new Error(`Firecrawl request failed with status ${response.status}`);
    }

    const payload: unknown = await response.json();
    const markdown = extractMarkdown(payload);
    const contentHash = createHash("sha256")
      .update(markdown, "utf8")
      .digest("hex");
    const previousSnapshot = await ctx.runQuery(
      internal.watchers.getLatestSnapshotForWatcher,
      { watcherId },
    );
    const checkedAt = Date.now();

    if (previousSnapshot?.contentHash === contentHash) {
      await ctx.runMutation(internal.watchers.updateWatcherStatus, {
        watcherId,
        status: "idle",
        lastCheckedAt: checkedAt,
      });
      return { status: "unchanged", snapshotId: previousSnapshot._id };
    }

    const change =
      previousSnapshot === null
        ? makeInitialChange(markdown)
        : makeChangeSummary(previousSnapshot.markdown, markdown);
    const { snapshotId, changeId } = await ctx.runMutation(
      internal.watchers.recordChange,
      {
        watcherId,
        markdown,
        contentHash,
        createdAt: checkedAt,
        previousSnapshotId: previousSnapshot?._id,
        ...change,
        detectedAt: checkedAt,
      },
    );

    await ctx.runMutation(internal.watchers.updateWatcherStatus, {
      watcherId,
      status: "idle",
      lastCheckedAt: checkedAt,
    });

    return {
      status: previousSnapshot === null ? "initial" : "changed",
      snapshotId,
      changeId,
    };
  } catch (error) {
    const message = getSafeErrorMessage(error, apiKey);
    await ctx.runMutation(internal.watchers.updateWatcherStatus, {
      watcherId,
      status: "error",
      lastCheckedAt: Date.now(),
      lastError: message,
    });
    throw new Error(message, { cause: error });
  }
}

export const checkWatcher = action({
  args: { watcherId: v.id("watchers") },
  handler: async (ctx, args) => {
    return await checkWatcherImpl(ctx, args.watcherId);
  },
});

export const checkAllWatchers = internalAction({
  args: {},
  handler: async (ctx): Promise<{ checked: number }> => {
    const watchers: Doc<"watchers">[] = await ctx.runQuery(
      internal.watchers.listWatchersForCheck,
      {},
    );
    const failures: string[] = [];

    for (const watcher of watchers) {
      try {
        await checkWatcherImpl(ctx, watcher._id);
      } catch (error) {
        failures.push(
          `${watcher.label} (${watcher._id}): ${getSafeErrorMessage(error)}`,
        );
      }
    }

    if (failures.length > 0) {
      throw new Error(
        `Failed to check ${failures.length} watcher(s): ${failures.join("; ")}`.slice(
          0,
          2000,
        ),
      );
    }

    return { checked: watchers.length };
  },
});
