# Smart Web Watcher

Smart Web Watcher monitors saved URLs and creates a digest when their content
changes. The dashboard uses Convex for live data and Vite for the React client.

## Run locally

1. Copy `.env.example` to `.env.local` and set `VITE_CONVEX_URL` to your public
   Convex deployment URL.
2. Set `FIRECRAWL_API_KEY` in the Convex deployment environment. Do not put
   this key in a `VITE_` variable or commit it to the repository.
3. In one terminal, run `npm run dev:convex`.
4. In another terminal, run `npm run dev` and open the Vite URL it prints.

Run `npm run build` to typecheck and build the frontend.
