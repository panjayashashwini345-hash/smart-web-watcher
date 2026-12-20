<div align="center">

# 🔭 Watchtower — Smart Web Watcher

**Notice the _little things._**

An automated web monitoring and change-digest platform that tracks any public webpage on a schedule, scrapes clean content with **Firecrawl**, and streams real-time **Before / After** diffs via **Convex**.

[![Live Demo](https://img.shields.io/badge/Live_Demo-smart--web--watcher.vercel.app-1a3c2e?style=for-the-badge&logo=vercel&logoColor=white)](https://smart-web-watcher.vercel.app/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-smart--web--watcher-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/panjayashashwini345-hash/smart-web-watcher)
[![Built with Convex](https://img.shields.io/badge/Backend-Convex-F3722C?style=for-the-badge)](https://convex.dev)
[![Powered by Firecrawl](https://img.shields.io/badge/Scraper-Firecrawl-FF5722?style=for-the-badge)](https://firecrawl.dev)

*Built for the **Build Break Hackathon (Week 1)***

</div>

---

## ✨ Why Watchtower?

Checking pricing pages, job boards, hackathon rules, or API changelogs manually is tedious. **Watchtower** quietly keeps an eye on the pages you care about and surfaces only what changed in a calm, readable **Change Digest**—no noisy alerts, no manual refreshing.

---

## 🚀 Key Features

- **Real-Time Dashboard:** Instant reactive updates powered by **Convex**—counters for *Pages Watched*, *Unread Changes*, and *Checks Running* sync live without refreshing.
- **Automated Scraping with Firecrawl:** Uses Firecrawl's scraping API (with `FIRECRAWL_API_KEY` securely stored in Convex environment variables) to capture clean, structured page snapshots.
- **Before / After Change Digest:** Stores baseline snapshots and highlights updates side-by-side in a clean **Before → After** diff view with **Mark read** tracking.
- **Scheduled Cron Jobs:** Hourly automated checks via `convex/crons.ts` keep every watched page up to date hands-free.
- **On-Demand Checks:** Trigger **Check Now** on any watcher to run an immediate scrape and inspect the latest snapshot.
- **Thoughtful Editorial UI:** Designed with a calm forest-green and cream workspace aesthetic—clean empty states, clear typography, and zero clutter.

---

## 🏗️ Architecture & Data Model
