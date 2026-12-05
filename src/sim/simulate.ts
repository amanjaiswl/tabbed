import { createRng, type Rng } from '../core/rng';
import {
  FAMILIES,
  type Family,
  type MischiefEvent,
  type MoteHide,
  type NightDef,
  type NightInput,
  type NightOutcome,
  type RoomState,
  type Rotation,
  type Slot,
  type Verb,
} from '../core/types';
import { cloneRoom, emptySlot, type GetObject } from './room';
import { POSE_BY_VERB, SOUND_BY_VERB } from './vocab';

/** Extra, optional info the sim attaches to events (used by describeEvent for nicer log lines). */
export interface EventDetail {
  otherId?: string;      // swap: the second object
  rotation?: Rotation;   // rotate: the new rotation
  family?: Family;       // recolor: the new family
  label?: string;        // relabel: the new label
  oldLabel?: string;     // relabel: the previous label
  sourceSlot?: number;   // mimic: the slot of the object that was copied
}
export type SimEvent = MischiefEvent & { detail?: EventDetail };

const FIRST_EVENT_MS = 2000;
const HIDE_SALT = 0x9e3779b9;
const ACTION_SALT = 0x85ebca6b;

/** How many events this night may hold at most (independent of awayMs). */
export function eventCap(night: NightDef, trust: number, fed: boolean): number {
  if (night.scripted && night.scripted.length > 0) return night.scripted.length;
  const t = Number.isFinite(trust) ? Math.min(1, Math.max(0, trust)) : 0;
  const shrink = fed ? 0.4 : 0.2;
  return Math.max(1, Math.round(night.maxEvents * (1 - shrink * t)));
}

/**
 * The full time schedule for a night, derived only from the seed and the night (never awayMs).
 * Truncating a night is therefore just a filter on t <= awayMs (prefix stability).
 * The first event never comes later than minAwayMs, so a night that is long enough always has one.
 */
export function eventTimes(night: NightDef, seed: number, cap: number): number[] {
  const rng = createRng(seed);
  const mean = Math.max(250, night.eventEveryMs);
  const out: number[] = [];
  let t = FIRST_EVENT_MS;
  for (let i = 0; i < cap; i++) {
    const gap = mean * (0.6 + 0.8 * rng.next());
    if (i === 0) {
      t = Math.round(Math.min(FIRST_EVENT_MS + gap * 0.5, Math.max(FIRST_EVENT_MS, night.minAwayMs)));
    } else {
      t = Math.max(t + 1, Math.round(t + gap));
    }
    out.push(t);
  }
  return out;
}

const VOWELS = 'aeiou';
const CONSONANTS = 'bdgklmnpstwz';

/** A playful one-letter twist: 'Teacup' -> 'Teapup', 'Key' -> 'Kez'. Always differs from the input. */
export function twistLabel(label: string, rng: Rng): string {
  const letters: number[] = [];
  for (let i = 0; i < label.length; i++) if (/[a-z]/i.test(label[i])) letters.push(i);
  if (letters.length === 0) return label + 'y';
  const interior = letters.filter((i) => i > 0);
  const pos = rng.pick(interior.length > 0 ? interior : letters);
  const ch = label[pos];
  const lower = ch.toLowerCase();
  const pool = (VOWELS.includes(lower) ? VOWELS : CONSONANTS).split('').filter((c) => c !== lower);
  let repl = rng.pick(pool);
  if (ch !== lower) repl = repl.toUpperCase();
  return label.slice(0, pos) + repl + label.slice(pos + 1);
}

type Plan = { slots: number[]; objectId: string | null; detail?: EventDetail; apply(): void };

/** All verbs the Mote could still perform on this room, given the slots already touched tonight. */
function planFor(verb: Verb, room: RoomState, touched: Set<number>, rng: Rng): Plan | null {
  const slots = room.slots;
  const occ = slots.filter((s) => s.objectId !== null && !touched.has(s.index));
  const empty = slots.filter((s) => s.objectId === null && !touched.has(s.index));
  const countId = (id: string) => slots.filter((s) => s.objectId === id).length;
  switch (verb) {
    case 'move': {
      if (!occ.length || !empty.length) return null;
      const from = rng.pick(occ), to = rng.pick(empty);
      return {
        slots: [from.index, to.index], objectId: from.objectId,
        apply() {
          slots[to.index] = { ...from, index: to.index };
          slots[from.index] = emptySlot(from.index);
        },
      };
    }
    case 'steal': {
      const c = occ.filter((s) => !s.fake && countId(s.objectId!) === 1);
      if (!c.length) return null;
      const s = rng.pick(c);
      return {
        slots: [s.index], objectId: s.objectId,
        apply() {
          room.stash.push(s.objectId!);
          slots[s.index] = emptySlot(s.index);
        },
      };
    }
    case 'swap': {
      if (new Set(occ.map((s) => s.objectId)).size < 2) return null;
      const a = rng.pick(occ);
      const b = rng.pick(occ.filter((s) => s.objectId !== a.objectId));
      return {
        slots: [a.index, b.index], objectId: a.objectId, detail: { otherId: b.objectId! },
        apply() {
          slots[a.index] = { ...b, index: a.index };
          slots[b.index] = { ...a, index: b.index };
        },
      };
    }
    case 'rotate': {
      if (!occ.length) return null;
      const s = rng.pick(occ);
      const rotation = rng.pick(([0, 90, 180, 270] as Rotation[]).filter((r) => r !== s.rotation));
      return { slots: [s.index], objectId: s.objectId, detail: { rotation }, apply() { s.rotation = rotation; } };
    }
    case 'recolor': {
      if (!occ.length) return null;
      const s = rng.pick(occ);
      const family = rng.pick(FAMILIES.filter((f) => f !== s.family));
      return { slots: [s.index], objectId: s.objectId, detail: { family }, apply() { s.family = family; } };
    }
    case 'relabel': {
      const c = occ.filter((s) => s.label !== null);
      if (!c.length) return null;
      const s = rng.pick(c);
      const oldLabel = s.label!;
      const label = twistLabel(oldLabel, rng);
      return { slots: [s.index], objectId: s.objectId, detail: { label, oldLabel }, apply() { s.label = label; } };
    }
    case 'nibble': {
      const c = occ.filter((s) => !s.nibbled);
      if (!c.length) return null;
      const s = rng.pick(c);
      return { slots: [s.index], objectId: s.objectId, apply() { s.nibbled = true; } };
    }
    case 'mimic': {
      const src = slots.filter((s) => s.objectId !== null && !s.fake);
      if (!src.length || !empty.length) return null;
      const from = rng.pick(src), to = rng.pick(empty);
      return {
        slots: [to.index], objectId: from.objectId, detail: { sourceSlot: from.index },
        apply() { slots[to.index] = { ...from, index: to.index, fake: true }; },
      };
    }
  }
}

function chooseHide(room: RoomState, rng: Rng, giftSlot: number | null, allowEmpty = true): MoteHide {
  const usable = room.slots.filter((s) => s.index !== giftSlot);
  const occ = usable.filter((s) => s.objectId !== null);
  const empty = allowEmpty ? usable.filter((s) => s.objectId === null) : [];
  const r = rng.next();
  if (r < 0.5 && occ.length) return { kind: 'behind', slot: rng.pick(occ).index };
  if (r < 0.8 && empty.length) return { kind: 'empty', slot: rng.pick(empty).index };
  return { kind: 'edge', side: rng.pick(['top', 'right', 'bottom', 'left'] as const) };
}

export function simulateNight(input: NightInput, getObject: GetObject, allObjectIds: string[]): NightOutcome {
  const { night, seed, awayMs, trust, fed } = input;
  const before = input.room;
  const after = cloneRoom(before);
  const events: SimEvent[] = [];
  const touched = new Set<number>();

  // 1) Timing: the full schedule, independent of awayMs. Truncation is a filter.
  const cap = eventCap(night, trust, fed);
  const times = awayMs < night.minAwayMs ? [] : eventTimes(night, seed, cap).filter((t) => t <= awayMs);

  // 2) Actions: chosen sequentially, so event i only depends on events 0..i-1.
  const rng = createRng((seed ^ ACTION_SALT) >>> 0);
  const verbs = Array.from(new Set(night.verbs));
  let last: Verb | null = null;
  times.forEach((t, i) => {
    const plans = new Map<Verb, Plan>();
    for (const v of verbs) {
      const p = planFor(v, after, touched, rng);
      if (p) plans.set(v, p);
    }
    const forced = night.scripted?.[i]?.verb;
    let verb: Verb | null = null;
    if (forced) {
      if (!plans.has(forced)) {
        const p = planFor(forced, after, touched, rng);
        if (p) plans.set(forced, p);
      }
      if (plans.has(forced)) verb = forced;
    }
    if (!verb) {
      const valid = [...plans.keys()];
      if (!valid.length) return; // nothing left to do: this slot of the schedule stays quiet
      const fresh = valid.filter((v) => v !== last);
      verb = rng.pick(fresh.length ? fresh : valid);
    }
    const plan = plans.get(verb)!;
    plan.apply();
    for (const s of plan.slots) touched.add(s);
    last = verb;
    const e: SimEvent = {
      t, verb, slots: plan.slots, objectId: plan.objectId,
      sound: rng.pick(SOUND_BY_VERB[verb]), pose: POSE_BY_VERB[verb],
    };
    if (plan.detail) e.detail = plan.detail;
    events.push(e);
  });

  // 3) Gift and hide spot: a separate stream, derived from the final room (never shifts events).
  const hr = createRng((seed ^ HIDE_SALT) >>> 0);
  let gift: NightOutcome['gift'] = null;
  const giftRoll = hr.next();
  if (events.length > 0 && fed && trust >= 0.5 && giftRoll < 0.35 + 0.5 * trust) {
    const spots = after.slots.filter((s) => s.objectId === null && !touched.has(s.index));
    const present = new Set<string>();
    for (const s of before.slots) if (s.objectId) present.add(s.objectId);
    for (const s of after.slots) if (s.objectId) present.add(s.objectId);
    const stolenTonight = new Set(after.stash.slice(before.stash.length));
    const fromStash = before.stash.filter((id) => !present.has(id) && !stolenTonight.has(id));
    const fresh = allObjectIds.filter((id) => !present.has(id) && !after.stash.includes(id));
    const pool = fromStash.length ? fromStash : fresh;
    if (spots.length && pool.length) {
      const slot = hr.pick(spots).index;
      const objectId = hr.pick(pool);
      const def = getObject(objectId);
      const si = after.stash.indexOf(objectId);
      if (si >= 0) after.stash.splice(si, 1);
      const s: Slot = { ...emptySlot(slot), objectId, family: def.family, label: def.name };
      after.slots[slot] = s;
      gift = { objectId, slot };
    }
  }
  // Scripted (tutorial) nights never hide in an empty slot: the player is told to tap the empty spot to flag it.
  const hide = chooseHide(after, hr, gift ? gift.slot : null, !night.scripted);

  return { events, after, hide, gift };
}
