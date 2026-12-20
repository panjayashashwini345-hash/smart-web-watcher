import { v } from "convex/values";
import {
  internalQuery,
  internalMutation,
  mutation,
  query,
} from "./_generated/server";

const watcherStatus = v.union(
  v.literal("idle"),
  v.literal("checking"),
  v.literal("error"),
);

export const listWatchers = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("watchers").order("desc").collect();
  },
});

export const getWatcherForCheck = internalQuery({
  args: { watcherId: v.id("watchers") },
  handler: async (ctx, args) => {
    return await ctx.db.get("watchers", args.watcherId);
  },
});

export const getLatestSnapshotForWatcher = internalQuery({
  args: { watcherId: v.id("watchers") },
  handler: async (ctx, args) => {
    const snapshots = await ctx.db
      .query("snapshots")
      .withIndex("by_watcherId_createdAt", (q) =>
        q.eq("watcherId", args.watcherId),
      )
      .order("desc")
      .take(1);
    return snapshots[0] ?? null;
  },
});

export const listWatchersForCheck = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("watchers").collect();
  },
});

export const listRecentChangeAlerts = query({
  args: {},
  handler: async (ctx) => {
    const changes = await ctx.db
      .query("changes")
      .withIndex("by_detectedAt")
      .order("desc")
      .take(50);

    return await Promise.all(
      changes.map(async (change) => ({
        ...change,
        watcher: await ctx.db.get("watchers", change.watcherId),
      })),
    );
  },
});

export const listSnapshotsForWatcher = query({
  args: { watcherId: v.id("watchers") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("snapshots")
      .withIndex("by_watcherId_createdAt", (q) =>
        q.eq("watcherId", args.watcherId),
      )
      .order("desc")
      .collect();
  },
});

export const addWatcher = mutation({
  args: {
    url: v.string(),
    label: v.string(),
    watchPrompt: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("watchers", {
      ...args,
      status: "idle",
    });
  },
});

export const deleteWatcher = mutation({
  args: { watcherId: v.id("watchers") },
  handler: async (ctx, args) => {
    const watcher = await ctx.db.get("watchers", args.watcherId);
    if (!watcher) {
      throw new Error("Watcher not found");
    }

    const changes = await ctx.db
      .query("changes")
      .withIndex("by_watcherId_detectedAt", (q) =>
        q.eq("watcherId", args.watcherId),
      )
      .collect();
    const snapshots = await ctx.db
      .query("snapshots")
      .withIndex("by_watcherId_createdAt", (q) =>
        q.eq("watcherId", args.watcherId),
      )
      .collect();

    for (const change of changes) {
      await ctx.db.delete("changes", change._id);
    }
    for (const snapshot of snapshots) {
      await ctx.db.delete("snapshots", snapshot._id);
    }
    await ctx.db.delete("watchers", args.watcherId);
  },
});

export const markChangeRead = mutation({
  args: { changeId: v.id("changes") },
  handler: async (ctx, args) => {
    await ctx.db.patch("changes", args.changeId, { isRead: true });
  },
});

export const updateWatcherStatus = internalMutation({
  args: {
    watcherId: v.id("watchers"),
    status: watcherStatus,
    lastCheckedAt: v.optional(v.number()),
    lastChangedAt: v.optional(v.number()),
    lastError: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const patch: {
      status: "idle" | "checking" | "error";
      lastCheckedAt?: number;
      lastChangedAt?: number;
      lastError?: string;
    } = { status: args.status };

    if (args.lastCheckedAt !== undefined) {
      patch.lastCheckedAt = args.lastCheckedAt;
    }
    if (args.lastChangedAt !== undefined) {
      patch.lastChangedAt = args.lastChangedAt;
    }
    if (args.status === "error") {
      if (args.lastError !== undefined) {
        patch.lastError = args.lastError;
      }
    } else {
      patch.lastError = undefined;
    }

    await ctx.db.patch("watchers", args.watcherId, patch);
  },
});

export const saveSnapshot = internalMutation({
  args: {
    watcherId: v.id("watchers"),
    markdown: v.string(),
    contentHash: v.string(),
    createdAt: v.number(),
  },
  handler: async (ctx, args) => {
    const watcher = await ctx.db.get("watchers", args.watcherId);
    if (!watcher) {
      throw new Error("Watcher not found");
    }

    return await ctx.db.insert("snapshots", args);
  },
});

export const recordChange = internalMutation({
  args: {
    watcherId: v.id("watchers"),
    markdown: v.string(),
    contentHash: v.string(),
    createdAt: v.number(),
    previousSnapshotId: v.optional(v.id("snapshots")),
    summary: v.string(),
    diffSnippet: v.string(),
    detectedAt: v.number(),
  },
  handler: async (ctx, args) => {
    const watcher = await ctx.db.get("watchers", args.watcherId);
    if (!watcher) {
      throw new Error("Watcher not found");
    }
    if (args.previousSnapshotId !== undefined) {
      const previousSnapshot = await ctx.db.get(
        "snapshots",
        args.previousSnapshotId,
      );
      if (!previousSnapshot || previousSnapshot.watcherId !== args.watcherId) {
        throw new Error("Previous snapshot does not belong to watcher");
      }
    }

    const newSnapshotId = await ctx.db.insert("snapshots", {
      watcherId: args.watcherId,
      markdown: args.markdown,
      contentHash: args.contentHash,
      createdAt: args.createdAt,
    });
    const changeId = await ctx.db.insert("changes", {
      watcherId: args.watcherId,
      ...(args.previousSnapshotId === undefined
        ? {}
        : { previousSnapshotId: args.previousSnapshotId }),
      newSnapshotId,
      summary: args.summary,
      diffSnippet: args.diffSnippet,
      detectedAt: args.detectedAt,
      isRead: false,
    });
    await ctx.db.patch("watchers", args.watcherId, {
      lastChangedAt: args.detectedAt,
    });
    return { snapshotId: newSnapshotId, changeId };
  },
});
