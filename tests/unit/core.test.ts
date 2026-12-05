import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/core/rng';
import { defaultSave, loadSave, writeSave } from '../../src/core/save';

describe('rng', () => {
  it('is deterministic per seed', () => {
    const a = createRng(42), b = createRng(42);
    const xs = Array.from({ length: 5 }, () => a.next());
    const ys = Array.from({ length: 5 }, () => b.next());
    expect(xs).toEqual(ys);
    expect(createRng(43).next()).not.toEqual(xs[0]);
  });
  it('int stays in range', () => {
    const r = createRng(1);
    for (let i = 0; i < 1000; i++) {
      const n = r.int(2, 5);
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(5);
    }
  });
});

describe('save', () => {
  it('round-trips and falls back on garbage', () => {
    const s = defaultSave();
    s.nightIndex = 3;
    writeSave(s);
    expect(loadSave().nightIndex).toBe(3);
    localStorage.setItem('tabbed:save', '{not json');
    expect(loadSave()).toEqual(defaultSave());
  });
});
