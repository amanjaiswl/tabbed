// @vitest-environment node
// Content is pure data (no DOM needed); the node environment also proves sfx is a no-op without Web Audio.
import { describe, expect, it } from 'vitest';
import { FAMILIES, type NightDef, type Verb } from '../../src/core/types';
import { OBJECTS, getObject } from '../../src/content/objects';
import { NIGHTS, endlessNight } from '../../src/content/nights';
import { playSfx, playVerb, setMuted, unlockAudio } from '../../src/audio/sfx';

// Raw text of every SVG shipped in public/objects (Vite glob; no Node types needed).
const SVGS = import.meta.glob('/public/objects/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const VERBS: Verb[] = ['move', 'steal', 'swap', 'rotate', 'recolor', 'relabel', 'nibble', 'mimic'];

/** Objects per family in a night. */
function familyCounts(n: NightDef): Map<string, number> {
  const counts = new Map<string, number>();
  for (const id of n.objectIds) {
    const f = getObject(id).family;
    counts.set(f, (counts.get(f) ?? 0) + 1);
  }
  return counts;
}

/** At least 3 families, and no family above 40 % of the night's objects. */
function expectBalanced(n: NightDef): void {
  const counts = familyCounts(n);
  expect(counts.size, `night ${n.id} families`).toBeGreaterThanOrEqual(3);
  for (const [f, c] of counts) {
    expect(c / n.objectIds.length, `night ${n.id} ${f}`).toBeLessThanOrEqual(0.4);
  }
}

function checkNight(n: NightDef): void {
  const ids = new Set(OBJECTS.map((o) => o.id));
  expect(n.title.length).toBeGreaterThan(0);
  expect(n.intro.length).toBeGreaterThan(0);
  const minSide = n.id === 0 ? 2 : 3; // the tutorial is a tiny 2x2 shelf
  expect(n.cols).toBeGreaterThanOrEqual(minSide);
  expect(n.rows).toBeGreaterThanOrEqual(minSide);
  // leave at least one empty slot so move/mimic/gifts have somewhere to go
  // (except the tutorial, whose full 2x2 grid makes the stolen spot the only empty one)
  if (n.id === 0) expect(n.objectIds.length).toBe(n.cols * n.rows);
  else expect(n.objectIds.length).toBeLessThan(n.cols * n.rows);
  expect(new Set(n.objectIds).size).toBe(n.objectIds.length);
  for (const id of n.objectIds) expect(ids.has(id), `unknown object ${id}`).toBe(true);
  expect(n.verbs.length).toBeGreaterThan(0);
  expect(new Set(n.verbs).size).toBe(n.verbs.length);
  for (const v of n.verbs) expect(VERBS).toContain(v);
  expect(n.maxEvents).toBeGreaterThanOrEqual(1);
  expect(n.maxEvents).toBeLessThanOrEqual(n.objectIds.length);
  expect(n.eventEveryMs).toBeGreaterThan(0);
  expect(n.minAwayMs).toBeGreaterThan(0);
}

describe('objects', () => {
  it('has about 40 objects with unique kebab-case ids', () => {
    expect(OBJECTS.length).toBeGreaterThanOrEqual(36);
    const ids = OBJECTS.map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('has short names and valid families', () => {
    for (const o of OBJECTS) {
      expect(o.name.length).toBeGreaterThan(0);
      expect(o.name.length).toBeLessThanOrEqual(12);
      expect(FAMILIES).toContain(o.family);
    }
  });

  it('has at least 6 objects per family', () => {
    for (const f of FAMILIES) {
      expect(OBJECTS.filter((o) => o.family === f).length, f).toBeGreaterThanOrEqual(6);
    }
  });

  it('every icon is a safe SVG in public/objects', () => {
    for (const o of OBJECTS) {
      expect(o.icon).toBe(`/objects/${o.id}.svg`);
      const txt = SVGS[`/public${o.icon}`];
      expect(txt, `missing public${o.icon}`).toBeTypeOf('string');
      expect(txt.trimStart().startsWith('<svg')).toBe(true);
      expect(txt.toLowerCase()).not.toContain('<script');
      expect(txt).not.toMatch(/\son[a-z]+\s*=/i);
    }
  });

  it('getObject finds known ids and throws on unknown ones', () => {
    expect(getObject(OBJECTS[0].id)).toBe(OBJECTS[0]);
    expect(() => getObject('no-such-thing')).toThrow();
  });
});

describe('nights', () => {
  it('has nights 0..7 with matching ids', () => {
    expect(NIGHTS.length).toBe(8);
    NIGHTS.forEach((n, i) => expect(n.id).toBe(i));
  });

  it('every night is valid', () => {
    for (const n of NIGHTS) checkNight(n);
  });

  it('night 0 is the scripted tutorial on a full 2x2 grid of 4 families', () => {
    const n = NIGHTS[0];
    expect(n.cols).toBe(2);
    expect(n.rows).toBe(2);
    expect(n.objectIds.length).toBe(4);
    expect(familyCounts(n).size).toBe(4);
    expect(n.verbs).toEqual(['steal']);
    expect(n.scripted).toEqual([{ verb: 'steal' }]);
    expect(n.maxEvents).toBe(1);
    expect(n.minAwayMs).toBe(5000);
  });

  it('later nights need 8 s away and every night has a story', () => {
    for (const n of NIGHTS.slice(1)) expect(n.minAwayMs).toBe(8000);
    for (const n of NIGHTS) expect(n.story && n.story.length > 0).toBe(true);
  });

  it('introduces each verb once, with a tip, and night 7 uses them all on 4x4', () => {
    const seen = new Set<Verb>();
    for (const n of NIGHTS) {
      const fresh = n.verbs.filter((v) => !seen.has(v));
      if (fresh.length > 0) expect(n.tip, `night ${n.id} tip`).toBeTruthy();
      fresh.forEach((v) => seen.add(v));
    }
    expect(seen.size).toBe(VERBS.length);
    const last = NIGHTS[7];
    expect(last.cols * last.rows).toBe(16);
    expect(last.objectIds.length).toBe(12);
    expect(new Set(last.verbs)).toEqual(new Set(VERBS));
    expect(last.maxEvents).toBe(7);
  });

  it('authored nights 1..7 are colour-balanced', () => {
    for (const n of NIGHTS.slice(1)) expectBalanced(n);
  });

  it('endlessNight picks a balanced spread of families', () => {
    for (let n = 8; n <= 40; n++) {
      const night = endlessNight(n);
      expectBalanced(night);
      expect(familyCounts(night).size).toBe(5);
    }
  });

  it('endlessNight produces valid nights for n = 8..20', () => {
    for (let n = 8; n <= 20; n++) {
      const night = endlessNight(n);
      expect(night.id).toBe(n);
      checkNight(night);
      expect(night.scripted).toBeUndefined();
      expect(endlessNight(n)).toEqual(night); // deterministic
    }
  });
});

describe('sfx', () => {
  it('is a safe no-op without Web Audio', () => {
    expect(() => {
      unlockAudio();
      setMuted(false);
      playSfx('tap');
      for (const v of VERBS) playVerb(v);
      setMuted(true);
      playSfx('perfect');
    }).not.toThrow();
  });
});
