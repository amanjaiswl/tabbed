# Tabbed

*Something lives in this tab. It only moves when you're not looking.*

A browser game: the **Mote** lives in your tab's title and favicon. Switch away and it does mischief in your cabinet of curiosities. The tab title leaks sound clues while you're gone. Come back, spot what changed, name what's missing, and find where it's hiding. No login; progress is saved in your browser.

## Run
```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run e2e        # end-to-end tests (Playwright: Chromium + Firefox)
npm run build      # production build → dist/
```

## Deploy (Vercel)
This is a static Vite site with no backend.
- **Dashboard:** push this repo to GitHub, then Vercel → *Add New Project* → import it. Vercel detects the Vite preset automatically (`npm run build`, output `dist`).
- **CLI:** `npx vercel` (preview), then `npx vercel --prod`.

## Layout
`src/core` (shared types, rng, save) · `src/sim` (pure seeded simulation) · `src/tab` (visibility, title ticker, favicon, Mote sprites) · `src/ui` (screens and design system) · `src/content` (objects, nights) · `src/audio` (ZzFX sounds) · `src/main.ts` (state machine). The interfaces between modules are in `CONTRACTS.md`; the assets and their licences are in `CREDITS.md`.

Dev harnesses: `/dev/ui/?screen=landing|night|investigate|result|rules|tutorial` and `/dev/tab/`.
