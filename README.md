# Tabbed

*Something lives in this tab. It only moves when you're not looking.*

## Why I made this

When I was a kid I loved those **before & after** games. You got a picture of a room and stared at it for a while. Then you looked at the "after" picture, where things had changed: a lamp had moved, a cup was missing, a painting was a different colour. You hunted for every difference, and **every change you spotted earned points**.

I wanted to build a simpler version of that for the browser, with one twist: the changes happen **while you're not looking**. Literally. A little creature called **the Mote** lives in your browser tab, and it only wakes up when you switch to another tab.

## How to play

1. **Look at the room.** It's a small cabinet of curiosities: a teacup, a key, a lantern, and so on. Remember it.
2. **Switch to another tab** for 10 seconds or more. The Mote wakes up and starts messing with your stuff. Peek at the tab title while you're away: it leaks sound clues like `*clink clink*` and `*munch*`.
3. **Come back** and find what changed:
   - **Spot changes:** tap every tile that's different (moved, swapped, turned, recoloured, renamed, bitten, fake, or now empty).
   - **What's missing?** Name what it stole.
   - **Find the Mote:** it's hiding somewhere on the page. You get 3 tries.
4. Tap **I'm done** and see how you scored.

Every night it learns a new trick. There's a practice night, 7 story nights, then endless mode. If you leave it a crumb before you go, it gets friendlier over time and might even leave you a gift.

## Points

| What you do | Points |
|---|---|
| Spot a change | **+100** |
| Name a stolen object | **+120** |
| Find the Mote | **+200** |
| Flag something that didn't change | **−60** |
| Name something that wasn't stolen | **−60** |
| Use a hint (shows the sound clues) | **−50** |

Your score is scaled to **1000**:
- ★★★ for a perfect night: every change, everything missing, the Mote found, no false alarms.
- ★★ for 700+.
- ★ for 350+.

You need at least one star to unlock the next night.

No login, no account. Progress is saved in your browser.

## Run it locally

```bash
npm install
npm run dev        # open http://localhost:5173
```

Other commands:

```bash
npm test           # unit tests
npm run e2e        # end-to-end tests (Chromium + Firefox)
npm run build      # production build → dist/
```

Works best on desktop, where you can watch the tab title while you're away. On phones, switch apps and come back.

## Built with

Vite + TypeScript (no framework). Microsoft Fluent Emoji for the objects, ZzFX for the sounds, Motion and canvas-confetti for the animations, and the Inter and Fraunces fonts. Full credits are in [`CREDITS.md`](CREDITS.md). The code layout and module contracts are in [`CONTRACTS.md`](CONTRACTS.md).

## Deploy

It's a static site, so it deploys to Vercel as is: import the repo, and Vercel detects Vite. Or run `npx vercel --prod`.

---

Made by [Aman Jaiswal](https://github.com/amanjaiswl).
