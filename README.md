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

```text
┌─────────────────┐       ┌──────────────────────────┐       ┌──────────────────┐
│  React + Vite   │◄─────►│     Convex Backend       │◄─────►│   Firecrawl API  │
│  (Vercel Live)  │ Live  │  • Queries & Mutations   │ HTTP  │   (/v2/scrape)   │
│                 │ Sync  │  • Scraper Action        │       │                  │
└─────────────────┘       │  • Hourly Cron Job       │       └──────────────────┘
                          └────────────┬─────────────┘
                                       │
                                       ▼
                        ┌─────────────────────────────┐
                        │   Convex Database Tables    │
                        │   • watchers                │
                        │   • snapshots               │
                        │   • changes                 │
                        └─────────────────────────────┘

```

| Table | Purpose |
| --- | --- |
| `watchers` | Stores target URL, watcher label, watch prompt, and check status |
| `snapshots` | Stores captured page content snapshots with timestamps and indexes |
| `changes` | Stores detected updates, before/after diffs, and read/unread state |

---

## 🛠️ Tech Stack

* **Frontend:** React, Vite, TypeScript
* **Backend & Real-Time Database:** [Convex](https://convex.dev) (`standing-sardine-260`)
* **Web Scraping:** [Firecrawl](https://firecrawl.dev)
* **Scheduling:** Convex Cron Jobs (`convex/crons.ts`)
* **Deployment:** [Vercel](https://vercel.com) (Frontend) + Convex Cloud (Backend)

---

## 💻 Local Setup & Running

### 1. Clone the repository

```bash
git clone [https://github.com/panjayashashwini345-hash/smart-web-watcher.git](https://github.com/panjayashashwini345-hash/smart-web-watcher.git)
cd smart-web-watcher

```

### 2. Install dependencies

```bash
npm install

```

### 3. Configure Convex

```bash
npx convex dev

```

This will link your Convex project, push the schema and functions, and populate your `.env.local` file automatically.

### 4. Add your Firecrawl API key

```bash
npx convex env set FIRECRAWL_API_KEY "fc-YOUR-KEY-HERE"

```

### 5. Start the frontend

```bash
npm run dev

```

Open the local URL printed by Vite (e.g., `http://127.0.0.1:4173/`).

---

## 🌍 Production Deployment

1. **Deploy Convex backend:**
```bash
npx convex deploy
npx convex env set FIRECRAWL_API_KEY "fc-YOUR-KEY-HERE" --prod

```


2. **Deploy Frontend on Vercel:**
* Import the repository (`panjayashashwini345-hash/smart-web-watcher`)
* **Build Command:** `npm run build`
* **Output Directory:** `dist`
* **Environment Variable:** `VITE_CONVEX_URL` = your production Convex Cloud URL



---

## 🔐 Security Note

No API keys, secrets, or `.env.local` files are committed to this repository. `FIRECRAWL_API_KEY` is stored strictly inside the Convex deployment environment.

---

Made with ☕ by **[Yashashwini Panja](https://www.google.com/search?q=https://github.com/panjayashashwini345-hash)**
