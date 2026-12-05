// Sound effects for Tabbed. Every sound is a ZzFX recipe (synthesised at runtime, no files).
//
// ZzFX creates its AudioContext when the module is evaluated, so it is loaded lazily on the
// first unlockAudio() call (a user gesture). Before that, and in environments without Web Audio
// (tests, SSR), every call here is a silent no-op.
import type { SfxName, Verb } from '../core/types';

/** ZzFX parameter list (volume, randomness, frequency, attack, sustain, release, shape, ...). */
type Recipe = Array<number | undefined>;

/** Master volume handed to ZzFX. Kept gentle: this is a cozy game. */
const MASTER_VOLUME = 0.22;

/** UI sounds: short, soft, mostly sine/triangle. */
export const SFX_RECIPES: Record<SfxName, Recipe> = {
  tap: [0.35, 0.05, 880, 0, 0.005, 0.04, 0, 2],
  flag: [0.4, 0.05, 620, 0, 0.02, 0.08, 1, 1.5, 0, 0, 310, 0.04],
  unflag: [0.35, 0.05, 620, 0, 0.02, 0.08, 1, 1.5, 0, 0, -180, 0.04],
  open: [0.3, 0.05, 300, 0.01, 0.04, 0.12, 0, 1, 20],
  close: [0.3, 0.05, 520, 0.01, 0.04, 0.12, 0, 1, -20],
  found: [0.45, 0, 523, 0.01, 0.1, 0.3, 0, 1, 0, 0, 262, 0.08, 0, 0, 0, 0, 0.05],
  wrong: [0.3, 0.05, 170, 0, 0.05, 0.12, 1, 1, -10, 0, 0, 0, 0, 0.2],
  success: [0.4, 0, 392, 0.02, 0.15, 0.35, 0, 1, 0, 0, 196, 0.1, 0.1],
  perfect: [0.45, 0, 523, 0.02, 0.2, 0.5, 0, 1, 0, 0, 262, 0.08, 0.16, 0, 0, 0, 0.1, 0.8],
  wake: [0.3, 0.1, 220, 0.05, 0.1, 0.2, 0, 1, 8, 0, 0, 0, 0, 0, 5],
  sleep: [0.28, 0.1, 330, 0.05, 0.15, 0.3, 0, 1, -6, 0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0, 0.1],
};

/** Little creature noises, one per mischief verb (matching the tab-title clues). */
export const VERB_RECIPES: Record<Verb, Recipe> = {
  move: [0.22, 0.2, 1200, 0, 0.02, 0.05, 4, 1, 0, 0, 0, 0, 0.03], // *scritch*
  steal: [0.32, 0.05, 320, 0, 0.04, 0.1, 0, 1, -30], // *gulp*
  swap: [0.26, 0.02, 1800, 0, 0.01, 0.15, 0, 3, 0, 0, 600, 0.03], // *clink*
  rotate: [0.26, 0.3, 140, 0.03, 0.15, 0.1, 2, 1, 2, 0, 0, 0, 0, 0.3, 30], // *creak*
  recolor: [0.26, 0.2, 800, 0, 0.03, 0.12, 4, 1, -40], // *splish*
  relabel: [0.22, 0.3, 600, 0, 0.06, 0.04, 3, 1, 0, 0, 0, 0, 0.025, 0.4], // *scribble*
  nibble: [0.3, 0.1, 200, 0, 0.02, 0.05, 4, 1, 0, 0, 0, 0, 0.07], // *munch*
  mimic: [0.28, 0.05, 180, 0.05, 0.2, 0.15, 0, 1, 0, 0, 30, 0.12, 0, 0, 4], // *hmm*
};

type ZzfxModule = typeof import('zzfx');

let muted = false;
let engine: ZzfxModule['ZZFX'] | null = null;
let loading: Promise<void> | null = null;

function hasWebAudio(): boolean {
  return typeof window !== 'undefined' && typeof (globalThis as { AudioContext?: unknown }).AudioContext === 'function';
}

/** Call on the first user gesture. Loads ZzFX and resumes its AudioContext. Safe to call repeatedly. */
export function unlockAudio(): void {
  if (!hasWebAudio()) return;
  if (engine) {
    void engine.audioContext.resume().catch(() => undefined);
    return;
  }
  if (loading) return;
  loading = import('zzfx')
    .then((m) => {
      engine = m.ZZFX;
      engine.volume = MASTER_VOLUME;
      return engine.audioContext.resume();
    })
    .catch(() => {
      engine = null;
    })
    .finally(() => {
      loading = null;
    });
}

export function setMuted(m: boolean): void {
  muted = m;
}

export function isMuted(): boolean {
  return muted;
}

function play(recipe: Recipe): void {
  if (muted || !engine || engine.audioContext.state !== 'running') return;
  try {
    engine.play(...recipe);
  } catch {
    // Audio must never break the game.
  }
}

/** UI sound. No-op if muted or audio is still locked. */
export function playSfx(name: SfxName): void {
  play(SFX_RECIPES[name]);
}

/** Creature sound for a mischief verb. No-op if muted or audio is still locked. */
export function playVerb(v: Verb): void {
  play(VERB_RECIPES[v]);
}
