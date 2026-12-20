import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  watchers: defineTable({
    url: v.string(),
    label: v.string(),
    watchPrompt: v.string(),
    status: v.union(
      v.literal("idle"),
      v.literal("checking"),
      v.literal("error"),
    ),
    lastCheckedAt: v.optional(v.number()),
    lastChangedAt: v.optional(v.number()),
    lastError: v.optional(v.string()),
  }),
  snapshots: defineTable({
    watcherId: v.id("watchers"),
    markdown: v.string(),
    contentHash: v.string(),
    createdAt: v.number(),
  }).index("by_watcherId_createdAt", ["watcherId", "createdAt"]),
  changes: defineTable({
    watcherId: v.id("watchers"),
    previousSnapshotId: v.optional(v.id("snapshots")),
    newSnapshotId: v.id("snapshots"),
    summary: v.string(),
    diffSnippet: v.string(),
    isRead: v.boolean(),
    detectedAt: v.number(),
  })
    .index("by_detectedAt", ["detectedAt"])
    .index("by_watcherId_detectedAt", ["watcherId", "detectedAt"]),
});
