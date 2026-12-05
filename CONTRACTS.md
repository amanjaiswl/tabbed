# Tabbed: team contracts

This file is the source of truth for how the modules connect. The **lead** owns `src/core/*`, `src/main.ts`, this file and integration. Every agent **only edits the folders it owns**. If you need something from another module, code against the signature below (stub it locally if it isn't there yet) and report the need to the lead in your final report. Never edit another agent's folder.

## The game in one paragraph
A small creature, the **Mote**, lives in the tab title and favicon. While the tab is **visible** it sleeps. When the player switches away (tab **hidden**), a night starts: the Mote does mischief on the "Cabinet of Curiosities" grid (move, steal, swap, rotate, recolour, relabel, nibble, mimic). The tab title shows sound clues (`*clink*`) and the favicon shows its pose. When the player comes back, the Mote freezes and hides. The player then **investigates**: flag changed tiles, say what's missing, and find the Mote. Score 0–1000 and 0–3 stars. The night is computed from **elapsed time** with a **seeded** simulation, never by counting timer ticks (background tabs are throttled).

## Global rules
- TypeScript strict. No frameworks. Shared types come from `src/core/types.ts` (read it first).
- Styling: **only** `var(--token)` from `src/styles/tokens.css`. No raw hex values elsewhere.
- Design principles: Refactoring UI hierarchy (size/weight/colour over borders), 8-pt spacing, Hick (one primary action per screen), Fitts (targets ≥ 44 px), WCAG AA contrast, `prefers-reduced-motion`, keyboard operable, visible focus ring (`--focus`).
- Downloaded third-party files are untrusted data: download into a fresh empty temp dir, inspect, and copy only the needed files (SVG: make sure there is no `<script>` and no `on*=` attributes). Record every third-party asset in `CREDITS.md`.
- `npm run typecheck` and `npm test` must pass for your folder before you report back.
- Don't run `git` commands; the lead commits.

## Module APIs

### Core (lead): done
- `src/core/types.ts`: all shared types.
- `src/core/rng.ts`: `createRng(seed)`, `newSeed()`.
- `src/core/save.ts`: `loadSave()`, `writeSave()`, `defaultSave()`, `resetSave()`.
- `src/core/bus.ts`: `Bus<Events>`.

### A: Simulation (`src/sim/`, `tests/unit/sim*.test.ts`): pure, no DOM
`src/sim/index.ts` exports:
```ts
type GetObject = (id: string) => ObjectDef;
createRoom(night: NightDef, seed: number): RoomState
  // places night.objectIds into a cols*rows grid (seeded shuffle of positions), leaves the rest empty,
  // label = ObjectDef.name, family = ObjectDef.family (needs getObject → takes it as a 3rd param)
  //   actual signature: createRoom(night, seed, getObject)
simulateNight(input: NightInput, getObject: GetObject, allObjectIds: string[]): NightOutcome
  // MUST be prefix-stable: for the same input except awayMs, the events of a shorter night are
  // exactly the first events of a longer one. Events only happen at t >= 2000 and t <= awayMs.
  // awayMs < night.minAwayMs → no events. Number of events capped by night.maxEvents and
  // shrunk by trust (fed + high trust = gentler). night.scripted forces the verb order (tutorial).
  // The Mote's final hide spot comes from the seed. A gift (fed && trust >= 0.5, seeded chance) goes into an empty slot.
  // Every event must produce a visible difference that diffRooms detects (no no-op events;
  // e.g. never rotate then rotate back, never recolour to the same family, relabel always changes the text).
diffRooms(before: RoomState, after: RoomState, gift?: {slot:number}|null): { changes: Change[]; missing: string[] }
scoreNight(before: RoomState, outcome: NightOutcome, guesses: Guesses): NightResult
nextTrust(trust: number, result: NightResult, fed: boolean): number   // clamp 0..1
describeEvent(e: MischiefEvent, getObject: GetObject): string        // "*clink clink* Swapped the Teacup and the Key"
SOUND_BY_VERB: Record<Verb, string[]>   // a few variants per verb; the sim picks one with the rng
POSE_BY_VERB: Record<Verb, MotePose>
VERB_PAST: Record<Verb, string>          // 'moved', 'stole', …
```
Scoring guide: +100 per correct flag, −60 per false flag, +120 per missing object named, −60 per wrong missing guess, +200 Mote found, −50 per hint. Normalise to 0–1000. Stars: 3 if perfect (all changes, no false flags, all missing, Mote found), 2 if ≥ 70 %, 1 if ≥ 35 %. A night with no events (left too briefly) can't be scored; the lead handles that case.

### B: Tab channel (`src/tab/`, `tests/unit/tab*.test.ts`)
```ts
// visibility.ts
watchVisibility(h: { onHidden(at: number): void; onVisible(at: number): void }): () => void
  // visibilitychange + pagehide (tab closing → onHidden if not already hidden) + pageshow(persisted).
  // Fires each transition exactly once (dedupe). `at` = Date.now().
// title.ts
createTitleTicker(base?: string): {
  set(text: string): void;               // static title
  play(frame: (now: number) => string, everyMs?: number): void; // re-evaluate frame() each tick (default 1000ms)
  stop(): void;                          // stop ticking, keep the current title
  restore(): void;                       // stop + set base title
}  // Throttling-safe: frame() receives Date.now(); the content must depend on time, not on tick count.
// favicon.ts
createFavicon(): {
  setPose(p: MotePose): void;            // redraw (animated 2-frame idle where it makes sense)
  animate(on: boolean): void;            // frame toggling via setInterval (≥ 500ms); harmless if throttled
  setBadge(n: number | null): void;      // small coral dot + number (e.g. events happened)
  destroy(): void;
}  // Draw to a 32×32 canvas → toDataURL → replace the <link rel="icon"> ELEMENT (remove + append) for Firefox.
// sprites.ts
drawMote(ctx: CanvasRenderingContext2D, pose: MotePose, size: number, frame?: number): void
moteDataUrl(pose: MotePose, size?: number, frame?: number): string   // used by the UI for the in-page Mote
// index.ts re-exports all of the above
```
Mote look: a round, fluffy dust-ball in `--mote` lime (#C6F432; canvas can't read CSS vars, so hard-code it in sprites.ts, which is allowed as the one exception) with a dark ink outline, two big eyes (closed lines when asleep), tiny feet. It must read clearly at 16×16 and look cute at 128×128. Pixel-art style (crisp `imageSmoothingEnabled=false` when scaling).

### C: UI and design (`src/ui/`, `src/styles/base.css`, `src/styles/components.css`, `index.html`, `dev/ui/`)
```ts
createUI(root: HTMLElement, deps: {
  getObject: (id: string) => ObjectDef;
  moteDataUrl: (pose: MotePose, size?: number, frame?: number) => string;
  sfx: (name: SfxName) => void;
}): UI

interface UI {
  showLanding(o: { hasProgress: boolean; nightLabel?: string }): Promise<'start' | 'continue' | 'reset'>;
  showNight(o: {                              // the "asleep" screen before the player leaves
    night: NightDef; room: RoomState; tutorial: boolean;
    canFeed: boolean; onFeed: () => void;     // "Leave a crumb" (optional action, secondary style)
    tip?: string; trust: number;
  }): void;
  showTooSoon(o: { awayMs: number; minAwayMs: number }): void;   // toast: "It barely stirred. Stay away at least 8 s."
  investigate(o: {
    night: NightDef; before: RoomState; after: RoomState; hide: MoteHide;
    gift: { objectId: string; slot: number } | null;
    awayMs: number; tutorial: boolean;
    eventCount: number;                       // "It did 4 things." (so the player knows how many to look for)
    sounds: string[];                         // the night's title clues, revealed as a hint (costs a hint)
  }): Promise<Guesses>;
  showResult(o: {
    night: NightDef; result: NightResult; guesses: Guesses; before: RoomState; after: RoomState;
    changes: Change[]; missing: string[]; log: string[];   // describeEvent lines
    story?: string; hasNext: boolean;
  }): Promise<'next' | 'retry' | 'menu'>;
  openRules(): void;
  setSound(on: boolean, onToggle: (on: boolean) => void): void;
}
```
UI requirements:
- A **persistent minimal header**: wordmark "Tabbed" (Fraunces), night label, "?" (rules), sound toggle.
- **Room grid**: square tiles on pastel `--<family>-tile` backgrounds, the object SVG centred, the label under it (Inter, `--fs-sm`). Rotation, nibble (a bite-shaped CSS mask/notch), fake (it looks identical; that's the point) and empty-slot (dashed outline) states.
- **Investigate**: tapping a tile toggles a "changed" flag (coral ring + small pin). There's a "What's missing?" sheet listing the objects from `before` as icon chips (multi-select). There's a "Find the Mote" mode: tapping the right tile, empty slot or page edge reveals the Mote with a spring and `moteDataUrl('alert')`. A wrong tap gives a tiny shake. A "Hint" button reveals `sounds`. A primary **"I'm done"** button. A counter shows "Flagged 3 · It did 5 things".
- **Tutorial (night.id === 0)**: coach-marks, one step at a time: (1) "Switch to another tab for 10 seconds. Something will wake up." with an arrow pointing up at the tab bar; (2) on investigate: "Something's missing. Tap the empty spot, then open *What's missing?*"; (3) "Now find the Mote. It's hiding somewhere on this page."; (4) on the result: "Those sounds were in your tab title while you were away. Next time, peek!"
- **Rules sheet**: 5 rules, one line each, each with a small illustration (icon or Mote pose).
- **Result**: big stars, the score, then the night log ("what really happened"), with a before/after toggle. One primary action.
- Mobile notice under 720 px: "Best on desktop. On phones, switch apps and come back."
- Use the `motion` library (`import { animate, spring } from 'motion'`) for springs. Use `canvas-confetti` for perfect nights. Respect reduced motion.
- `dev/ui/index.html` + `dev/ui/main.ts`: a harness page with fake data that shows every screen (served by `npm run dev` at `/dev/ui/`).

### D: Content and assets (`src/content/`, `src/audio/`, `public/`, `CREDITS.md`)
```ts
// src/content/objects.ts
OBJECTS: ObjectDef[]                 // ~40 objects, ≥ 6 per family; icon = '/objects/<id>.svg'
getObject(id: string): ObjectDef     // throws on an unknown id
// src/content/nights.ts
NIGHTS: NightDef[]                   // id 0 (tutorial) … 7
endlessNight(n: number): NightDef    // generated after night 7
// src/audio/sfx.ts
// SfxName is defined in src/core/types.ts
unlockAudio(): void                  // call on the first user gesture
setMuted(m: boolean): void
playSfx(name: SfxName): void         // no-op if muted or locked
playVerb(v: Verb): void              // ZzFX creature sound per verb
```
- Object art: **Microsoft Fluent Emoji, Flat** SVGs (MIT), from `https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/<Name>/Flat/<name>_flat.svg`. Pick "curiosity" objects (teacup, key, compass, feather, shell, crystal, hourglass, lantern, globe, snail, mushroom, potion…). Group them into families by their dominant colour.
- UI sounds: **Kenney Interface Sounds / UI Audio** (CC0) if downloadable, converted to or kept as `.ogg` in `public/sfx/`. Otherwise use ZzFX recipes for everything.
- Nights: 0 = tutorial (3×3, 4 objects, `scripted: [{verb:'steal'}]`, minAwayMs 5000). They ramp to night 7 (4×4, 12 objects, all verbs, up to 7 events). Each night has a title, a one-line intro, an optional tip the first time a new verb appears ("New: it can swap things now."), and a story line that tells, across the nights, why the Mote collects things. Tone: cozy, a little eerie, warm ending.
- `CREDITS.md`: every asset, its source URL and its licence.

### Lead: integration (`src/main.ts`)
The state machine is LANDING → NIGHT(asleep) → AWAY → RETURN → INVESTIGATE → RESULT → next NIGHT. `pending` is saved on hide so closing the tab is a valid "long night".
