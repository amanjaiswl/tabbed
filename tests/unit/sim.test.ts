import { describe, expect, it } from 'vitest';
import type { Family, Guesses, NightDef, NightOutcome, ObjectDef, RoomState, Verb } from '../../src/core/types';
import { createRng } from '../../src/core/rng';
import {
  createRoom, describeEvent, diffRooms, nextTrust, POSE_BY_VERB, scoreNight, simulateNight,
  SOUND_BY_VERB, twistLabel, VERB_PAST,
} from '../../src/sim';

// --- a tiny fake catalogue (does not depend on src/content) ---
const FAM: Family[] = ['coral', 'saffron', 'mint', 'iris', 'pink'];
const NAMES = ['Teacup', 'Key', 'Compass', 'Feather', 'Shell', 'Crystal', 'Hourglass', 'Lantern',
  'Globe', 'Snail', 'Mushroom', 'Potion', 'Acorn', 'Bell', 'Candle', 'Dice'];
const CATALOGUE: ObjectDef[] = NAMES.map((name, i) => ({
  id: name.toLowerCase(), name, family: FAM[i % FAM.length], icon: `/objects/${name.toLowerCase()}.svg`,
}));
const ALL_IDS = CATALOGUE.map((o) => o.id);
const getObject = (id: string): ObjectDef => {
  const o = CATALOGUE.find((x) => x.id === id);
  if (!o) throw new Error('unknown ' + id);
  return o;
};
const ALL_VERBS: Verb[] = ['move', 'steal', 'swap', 'rotate', 'recolor', 'relabel', 'nibble', 'mimic'];

const night = (over: Partial<NightDef> = {}): NightDef => ({
  id: 5, title: 'Night 5', intro: '', cols: 4, rows: 4,
  objectIds: ALL_IDS.slice(0, 12), verbs: ALL_VERBS, maxEvents: 7,
  eventEveryMs: 3000, minAwayMs: 8000, ...over,
});
const TUTORIAL = night({
  id: 0, cols: 3, rows: 3, objectIds: ALL_IDS.slice(0, 4), verbs: ['steal'],
  maxEvents: 1, eventEveryMs: 4000, minAwayMs: 5000, scripted: [{ verb: 'steal' }],
});

const run = (n: NightDef, seed: number, awayMs: number, trust = 0, fed = false, room?: RoomState) =>
  simulateNight({ night: n, room: room ?? createRoom(n, seed, getObject), seed, awayMs, trust, fed }, getObject, ALL_IDS);

const perfectGuesses = (before: RoomState, out: NightOutcome): Guesses => {
  const d = diffRooms(before, out.after, out.gift);
  return { flaggedSlots: d.changes.map((c) => c.slot), missing: d.missing, moteFound: true, hintsUsed: 0 };
};

describe('createRoom', () => {
  it('places every object once, deterministically', () => {
    const n = night();
    const r = createRoom(n, 7, getObject);
    expect(r.slots).toHaveLength(16);
    r.slots.forEach((s, i) => expect(s.index).toBe(i));
    expect(r.slots.filter((s) => s.objectId).map((s) => s.objectId).sort()).toEqual([...n.objectIds].sort());
    const teacup = r.slots.find((s) => s.objectId === 'teacup')!;
    expect(teacup.label).toBe('Teacup');
    expect(teacup.family).toBe('coral');
    expect(createRoom(n, 7, getObject)).toEqual(r);
    expect(createRoom(n, 8, getObject)).not.toEqual(r);
  });
});

describe('simulateNight', () => {
  it('is deterministic and does not mutate the input room', () => {
    const n = night();
    const room = createRoom(n, 99, getObject);
    const copy = JSON.parse(JSON.stringify(room));
    const a = run(n, 99, 60000, 0.3, true, room);
    const b = run(n, 99, 60000, 0.3, true, room);
    expect(a).toEqual(b);
    expect(room).toEqual(copy);
    expect(a.events.length).toBeGreaterThan(0);
  });

  it('is prefix-stable across many seeds and away times', () => {
    const n = night();
    for (let seed = 1; seed <= 150; seed++) {
      const room = createRoom(n, seed, getObject);
      const long = run(n, seed, 10 * 60_000, 0.2, false, room);
      for (const away of [8000, 9000, 12000, 15000, 20000, 30000]) {
        const short = run(n, seed, away, 0.2, false, room);
        expect(short.events).toEqual(long.events.slice(0, short.events.length));
        expect(short.events.every((e) => e.t >= 2000 && e.t <= away)).toBe(true);
        const nextLong = long.events[short.events.length];
        if (nextLong) expect(nextLong.t).toBeGreaterThan(away);
      }
    }
  });

  it('every event is detected by diffRooms, and no slot is touched twice', () => {
    const verbsSeen = new Set<Verb>();
    for (let seed = 1; seed <= 300; seed++) {
      const n = night({ cols: 3 + (seed % 2), rows: 4, objectIds: ALL_IDS.slice(0, 5 + (seed % 6)) });
      const room = createRoom(n, seed, getObject);
      const out = run(n, seed, 120_000, (seed % 5) / 4, seed % 2 === 0, room);
      const all = out.events.flatMap((e) => e.slots);
      expect(new Set(all).size).toBe(all.length);
      const { changes, missing } = diffRooms(room, out.after, out.gift);
      const changed = new Set(changes.map((c) => c.slot));
      for (const e of out.events) {
        verbsSeen.add(e.verb);
        for (const s of e.slots) expect(changed.has(s)).toBe(true);
        expect(SOUND_BY_VERB[e.verb]).toContain(e.sound);
        expect(e.pose).toBe(POSE_BY_VERB[e.verb]);
      }
      // nothing changes that no event explains
      expect(changed).toEqual(new Set(all));
      // missing = exactly what was stolen tonight
      const stolen = out.events.filter((e) => e.verb === 'steal').map((e) => e.objectId).sort();
      expect([...missing].sort()).toEqual(stolen);
      expect(out.after.stash.slice().sort()).toEqual(stolen);
      // events sorted and capped
      for (let i = 1; i < out.events.length; i++) expect(out.events[i].t).toBeGreaterThan(out.events[i - 1].t);
      expect(out.events.length).toBeLessThanOrEqual(n.maxEvents);
      if (out.gift) {
        expect(out.after.slots[out.gift.slot].objectId).toBe(out.gift.objectId);
        expect(room.slots[out.gift.slot].objectId).toBeNull();
      }
    }
    expect(verbsSeen).toEqual(new Set(ALL_VERBS));
  });

  it('still works on a room carried over from a previous night', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const n = night();
      const first = run(n, seed, 120_000);
      const room2 = first.after;
      const out = run(n, seed + 1000, 120_000, 0.5, true, room2);
      const { changes } = diffRooms(room2, out.after, out.gift);
      const changed = new Set(changes.map((c) => c.slot));
      const all = out.events.flatMap((e) => e.slots);
      expect(new Set(all).size).toBe(all.length);
      expect(changed).toEqual(new Set(all));
    }
  });

  it('scripted tutorial yields exactly one steal', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const room = createRoom(TUTORIAL, seed, getObject);
      const out = run(TUTORIAL, seed, 5000, 0, false, room);
      expect(out.events).toHaveLength(1);
      expect(out.events[0].verb).toBe('steal');
      const d = diffRooms(room, out.after, out.gift);
      expect(d.missing).toEqual([out.events[0].objectId]);
      expect(d.changes).toEqual([{ slot: out.events[0].slots[0], verbs: ['steal'] }]);
      expect(run(TUTORIAL, seed, 600_000, 0, false, room).events).toHaveLength(1);
    }
  });

  it('away shorter than minAwayMs → no events but still a hide spot', () => {
    const n = night();
    for (let seed = 1; seed <= 30; seed++) {
      const out = run(n, seed, n.minAwayMs - 1, 0, true);
      expect(out.events).toEqual([]);
      expect(out.hide).toBeTruthy();
      expect(out.gift).toBeNull();
      const d = diffRooms(createRoom(n, seed, getObject), out.after, out.gift);
      expect(d.changes).toEqual([]);
    }
  });

  it('a night at least minAwayMs long always has an event', () => {
    const n = night();
    for (let seed = 1; seed <= 50; seed++) expect(run(n, seed, n.minAwayMs).events.length).toBeGreaterThan(0);
  });

  it('trust + crumb makes nights gentler', () => {
    const n = night({ maxEvents: 10, eventEveryMs: 1000 });
    const wild = run(n, 3, 600_000, 0, false).events.length;
    const calm = run(n, 3, 600_000, 1, true).events.length;
    expect(calm).toBeLessThan(wild);
    expect(calm).toBeGreaterThanOrEqual(1);
  });

  it('hide spots point at valid places', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const out = run(night(), seed, 60_000, 0.8, true);
      const h = out.hide;
      if (h.kind === 'behind') expect(out.after.slots[h.slot].objectId).not.toBeNull();
      if (h.kind === 'empty') expect(out.after.slots[h.slot].objectId).toBeNull();
      if (h.kind !== 'edge' && out.gift) expect(h.slot).not.toBe(out.gift.slot);
    }
  });
});

describe('scoring', () => {
  const n = night();
  const seed = 42;
  const before = createRoom(n, seed, getObject);
  const out = run(n, seed, 60_000, 0, false, before);

  it('perfect guesses → 1000 and 3 stars', () => {
    const r = scoreNight(before, out, perfectGuesses(before, out));
    expect(r.score).toBe(1000);
    expect(r.stars).toBe(3);
    expect(r.perfect).toBe(true);
  });

  it('false flags and wrong missing guesses lower the score', () => {
    const g = perfectGuesses(before, out);
    const changed = new Set(g.flaggedSlots);
    const unchanged = before.slots.map((s) => s.index).filter((i) => !changed.has(i));
    const r = scoreNight(before, out, { ...g, flaggedSlots: [...g.flaggedSlots, unchanged[0]] });
    expect(r.falseFlags).toBe(1);
    expect(r.score).toBeLessThan(1000);
    expect(r.perfect).toBe(false);
    expect(r.stars).toBeLessThan(3);
    const r2 = scoreNight(before, out, { ...g, missing: [...g.missing, 'dice'] });
    expect(r2.missingWrong).toBe(1);
    expect(r2.score).toBeLessThan(1000);
  });

  it('hints cost points and nothing found clamps at 0', () => {
    const g = perfectGuesses(before, out);
    expect(scoreNight(before, out, { ...g, hintsUsed: 1 }).score).toBeLessThan(1000);
    const bad = scoreNight(before, out, {
      flaggedSlots: before.slots.map((s) => s.index).filter((i) => !g.flaggedSlots.includes(i)),
      missing: [], moteFound: false, hintsUsed: 5,
    });
    expect(bad.score).toBe(0);
    expect(bad.stars).toBe(0);
  });

  it('nextTrust stays in 0..1', () => {
    const r = scoreNight(before, out, perfectGuesses(before, out));
    const r0 = scoreNight(before, out, { flaggedSlots: [], missing: [], moteFound: false, hintsUsed: 0 });
    let t = 0.5;
    for (let i = 0; i < 50; i++) { t = nextTrust(t, r, true); expect(t).toBeGreaterThanOrEqual(0); expect(t).toBeLessThanOrEqual(1); }
    expect(t).toBe(1);
    for (let i = 0; i < 100; i++) { t = nextTrust(t, r0, false); expect(t).toBeGreaterThanOrEqual(0); expect(t).toBeLessThanOrEqual(1); }
    expect(t).toBe(0);
    expect(nextTrust(NaN, r, false)).toBeGreaterThanOrEqual(0);
  });
});

describe('words', () => {
  it('sounds are short and varied, all verbs covered', () => {
    for (const v of ALL_VERBS) {
      expect(SOUND_BY_VERB[v].length).toBeGreaterThanOrEqual(2);
      expect(SOUND_BY_VERB[v].length).toBeLessThanOrEqual(4);
      for (const s of SOUND_BY_VERB[v]) expect(s.length).toBeLessThanOrEqual(18);
      expect(VERB_PAST[v]).toBeTruthy();
    }
  });

  it('twistLabel always changes the text by one letter', () => {
    const rng = createRng(5);
    for (const name of [...NAMES, 'A', 'Ox', '42']) {
      for (let i = 0; i < 20; i++) {
        const t = twistLabel(name, rng);
        expect(t).not.toBe(name);
        if (/[a-z]/i.test(name)) expect(t.length).toBe(name.length);
      }
    }
  });

  it('describeEvent reads like a log line', () => {
    expect(describeEvent(
      { t: 3000, verb: 'swap', slots: [0, 1], objectId: 'teacup', sound: '*clink clink*', pose: 'sneak',
        detail: { otherId: 'compass' } } as never, getObject,
    )).toBe('*clink clink* Swapped the Teacup and the Compass');
    expect(describeEvent({ t: 1, verb: 'steal', slots: [2], objectId: 'key', sound: '*yoink*', pose: 'carry' }, getObject))
      .toBe('*yoink* Stole the Key');
    for (let seed = 1; seed <= 20; seed++) {
      for (const e of run(night(), seed, 60_000).events) {
        const line = describeEvent(e, getObject);
        expect(line.startsWith(e.sound + ' ')).toBe(true);
        expect(line).not.toMatch(/undefined|something/);
      }
    }
  });
});
