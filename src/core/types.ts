// Shared contract for every module. Owned by the lead: do not change without updating CONTRACTS.md.

/** Colour family of an object; maps to --<family>, --<family>-tile, --<family>-deep tokens. */
export type Family = 'coral' | 'saffron' | 'mint' | 'iris' | 'pink';
export const FAMILIES: readonly Family[] = ['coral', 'saffron', 'mint', 'iris', 'pink'];

/** A collectible curiosity (content catalogue entry). */
export interface ObjectDef {
  id: string;          // kebab-case, unique, e.g. 'teacup'
  name: string;        // display label, e.g. 'Teacup'
  family: Family;      // default tint family
  icon: string;        // URL under /objects/, e.g. '/objects/teacup.svg'
}

/** The 8 mischief verbs. */
export type Verb =
  | 'move'     // object goes to an empty slot
  | 'steal'    // object removed into the Mote's stash
  | 'swap'     // two objects trade slots
  | 'rotate'   // object turned 90/180/270
  | 'recolor'  // tile family changed
  | 'relabel'  // label text altered (e.g. 'Teacup' -> 'Teapup')
  | 'nibble'   // bite taken out of the object (visual flag)
  | 'mimic';   // Mote places a FAKE copy of an object in an empty slot (a decoy to flag)

export type Rotation = 0 | 90 | 180 | 270;

/** One cell of the cabinet grid. */
export interface Slot {
  index: number;
  objectId: string | null;  // null = empty shelf spot
  rotation: Rotation;
  family: Family | null;    // current tile family (null when empty)
  label: string | null;     // current visible label (null when empty)
  nibbled: boolean;
  fake: boolean;            // true when this is a mimic decoy
}

/** Where the Mote hides at the end of a night. Finding it is part of the investigation. */
export type MoteHide =
  | { kind: 'behind'; slot: number }   // hiding behind an occupied tile; tapping that tile reveals it
  | { kind: 'empty'; slot: number }    // curled up, nearly invisible, in an empty slot
  | { kind: 'edge'; side: 'top' | 'right' | 'bottom' | 'left' }; // peeking from a page edge

export interface RoomState {
  cols: number;
  rows: number;
  slots: Slot[];      // length = cols * rows, slots[i].index === i
  stash: string[];    // object ids the Mote currently holds (stolen)
}

/** Poses shared by the favicon and the in-page Mote sprite. */
export type MotePose = 'sleep' | 'wake' | 'sneak' | 'carry' | 'munch' | 'peek' | 'alert' | 'happy';

/** One thing the Mote did during the night. */
export interface MischiefEvent {
  t: number;            // ms after the night started (tab hidden)
  verb: Verb;
  slots: number[];      // slots affected (from, to …)
  objectId: string | null;
  sound: string;        // tab-title clue, e.g. '*clink*'
  pose: MotePose;       // favicon pose while this happens
}

/** Static definition of a night (level). */
export interface NightDef {
  id: number;                 // 0 = tutorial
  title: string;              // 'Night 1 · First Light'
  intro: string;              // one line shown before leaving
  cols: number;
  rows: number;
  objectIds: string[];        // objects placed at start (rest of slots empty)
  verbs: Verb[];              // verbs the Mote may use
  maxEvents: number;          // hard cap per night
  eventEveryMs: number;       // mean gap between events
  minAwayMs: number;          // below this, nothing happens ("it barely stirred")
  tip?: string;               // one-line contextual tip shown first time
  story?: string;             // short story beat shown on result screen
  scripted?: Array<Pick<MischiefEvent, 'verb'>>; // tutorial: forced verb sequence
}

/** Input to the simulation (pure; no DOM). */
export interface NightInput {
  night: NightDef;
  room: RoomState;      // state at the moment the tab was hidden
  seed: number;
  awayMs: number;
  trust: number;        // 0..1; higher = fewer, gentler events
  fed: boolean;         // player left a crumb this night
}

export interface NightOutcome {
  events: MischiefEvent[];  // only events with t <= awayMs, sorted by t
  after: RoomState;
  hide: MoteHide;
  gift: { objectId: string; slot: number } | null; // gifted object (when fed & trusted), placed in an empty slot; NOT a scored change
}

/** One flagged difference between before/after. */
export interface Change {
  slot: number;
  verbs: Verb[];
}

/** What the player claimed during investigation. */
export interface Guesses {
  flaggedSlots: number[];     // slots the player marked as "changed"
  missing: string[];          // object ids the player says were stolen
  moteFound: boolean;
  hintsUsed: number;
}

export interface NightResult {
  correctFlags: number;
  falseFlags: number;
  missedFlags: number;
  missingCorrect: number;
  missingWrong: number;
  missingTotal: number;
  moteFound: boolean;
  score: number;        // 0..1000
  stars: 0 | 1 | 2 | 3;
  perfect: boolean;
}

/** Persisted save (localStorage key 'tabbed:save'). */
export interface SaveData {
  version: 1;
  nightIndex: number;        // next night to play
  trust: number;             // 0..1
  best: Record<number, number>;
  seenTips: string[];
  tutorialDone: boolean;
  sound: boolean;
  room: RoomState | null;    // current cabinet state between nights
  pending: {                 // set when tab is hidden mid-night; survives tab close
    hiddenAt: number;
    seed: number;
    nightId: number;
    fed: boolean;
    before: RoomState;
    awayMs?: number;         // frozen on return, so a reload mid-investigation can't change (or re-roll) the night
  } | null;
}

/** UI sound names (implemented by src/audio/sfx.ts). */
export type SfxName =
  | 'tap' | 'flag' | 'unflag' | 'open' | 'close'
  | 'found' | 'wrong' | 'success' | 'perfect' | 'wake' | 'sleep';
