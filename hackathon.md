# Hackathon log

- **Project:** Smart Web Watcher & Change Digest (watchtower)
- **Event:** Build Break
- **What it does:** Monitors saved URLs with Firecrawl and surfaces content changes in a live Convex dashboard.
- **Live app:** not deployed
- **Repo:** none
- **Frontend:** not deployed
- **Convex deployment:** connected (URL omitted)
- **Components:** none
- **Partner stack:** convex, firecrawl
- **Convex features:** schema, tables, indexes, queries, mutations, actions, internal actions, crons, realtime queries
- **Auth:** none
- **AI models:** none
- **Started:** 2026-12-20T06:10:29Z
- **Last updated:** 2026-12-20T17:09:59Z

## Partner evidence

- **Convex:** watcher, snapshot, and change tables; live queries and mutations; scraper actions and hourly cron (`convex/schema.ts`, `convex/watchers.ts`, `convex/scraper.ts`, `convex/crons.ts`, `src/App.tsx`)
- **Firecrawl:** fetches watched pages as Markdown through `/v2/scrape` using `FIRECRAWL_API_KEY` (`convex/scraper.ts`)

## Log

### 2026-12-20
Started the bare Convex backend with a sample `documents` table and internal
query, mutation, and action functions. There is no app-specific behavior or
deployment yet; local timestamps are weaker evidence because this generated
starter has no Git history (`convex/schema.ts`, `convex/myFunctions.ts`).

### 2026-12-20 - working tree
Completed the Smart Web Watcher & Change Digest dashboard for adding and
checking watchers and reviewing change alerts. Convex stores snapshots and
diffs; its Firecrawl action hashes scraped Markdown and runs on an hourly cron.
The React, Vite, and TypeScript client uses live Convex queries. Local
verification passed: `npm run lint` and `npm run build`; this workspace has no
Git history, so timestamps are weaker evidence (`convex/schema.ts`,
`convex/watchers.ts`, `convex/scraper.ts`, `convex/crons.ts`, `src/App.tsx`,
`src/main.tsx`).
