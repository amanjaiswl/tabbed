import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MotePose } from '../../src/core/types';
import {
  createFavicon,
  createTitleTicker,
  drawMote,
  frameCount,
  moteDataUrl,
  PALETTE,
  POSES,
  SPRITES,
  watchVisibility,
} from '../../src/tab';

const ALL_POSES: MotePose[] = ['sleep', 'wake', 'sneak', 'carry', 'munch', 'peek', 'alert', 'happy'];

describe('sprites', () => {
  it('has every pose, each with 1-2 frames', () => {
    expect([...POSES].sort()).toEqual([...ALL_POSES].sort());
    for (const p of ALL_POSES) {
      expect(SPRITES[p]).toBeDefined();
      expect(frameCount(p)).toBeGreaterThanOrEqual(1);
      expect(frameCount(p)).toBeLessThanOrEqual(2);
    }
  });

  it('grids are 16x16 with equal-width rows and only palette chars', () => {
    const known = new Set(Object.keys(PALETTE));
    for (const p of ALL_POSES) {
      for (const grid of SPRITES[p]) {
        expect(grid.length).toBe(16);
        for (const row of grid) {
          expect(row.length).toBe(16);
          for (const ch of row) expect(known.has(ch), `${p}: unknown char "${ch}"`).toBe(true);
        }
      }
    }
  });

  it('frames of a pose differ and every grid shows ink and lime', () => {
    for (const p of ALL_POSES) {
      const frames = SPRITES[p];
      if (frames.length === 2) expect(frames[0]!.join('\n')).not.toBe(frames[1]!.join('\n'));
      for (const g of frames) {
        const s = g.join('');
        expect(s).toContain('k');
        expect(s).toContain('g');
      }
    }
  });

  it('drawMote scales by an integer and centres', () => {
    const rects: number[][] = [];
    const ctx = {
      imageSmoothingEnabled: true,
      fillStyle: '',
      fillRect: (...a: number[]) => rects.push(a),
    } as unknown as CanvasRenderingContext2D;
    drawMote(ctx, 'wake', 40);
    expect(ctx.imageSmoothingEnabled).toBe(false);
    // 40/16 -> scale 2, offset (40-32)/2 = 4
    for (const [x, y, w, h] of rects) {
      expect(w).toBe(2);
      expect(h).toBe(2);
      expect((x! - 4) % 2).toBe(0);
      expect((y! - 4) % 2).toBe(0);
      expect(x).toBeGreaterThanOrEqual(4);
      expect(x! + w!).toBeLessThanOrEqual(36);
    }
    expect(rects.length).toBeGreaterThan(50);
  });

  it('moteDataUrl and createFavicon survive a missing 2D context (jsdom)', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(moteDataUrl('sleep', 64)).toBe('');
    const f = createFavicon();
    expect(() => {
      f.setPose('alert');
      f.setBadge(3);
      f.animate(true);
      f.animate(false);
      f.destroy();
    }).not.toThrow();
    vi.restoreAllMocks();
  });
});

describe('title ticker', () => {
  let writes: string[];
  let current: string;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    writes = [];
    current = 'Tabbed';
    Object.defineProperty(document, 'title', {
      configurable: true,
      get: () => current,
      set: (v: string) => {
        writes.push(v);
        current = v;
      },
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    // Drop the instance override so the prototype accessor is used again.
    delete (document as unknown as Record<string, unknown>).title;
  });

  it('play() evaluates immediately with Date.now(), then every everyMs', () => {
    const t = createTitleTicker('Tabbed');
    const seen: number[] = [];
    t.play((now) => {
      seen.push(now);
      return `${Math.floor((now - 1_000_000) / 1000)} · Tabbed`;
    }, 500);
    expect(seen).toEqual([1_000_000]);
    expect(current).toBe('0 · Tabbed');
    vi.advanceTimersByTime(1000);
    expect(seen).toEqual([1_000_000, 1_000_500, 1_001_000]);
    expect(current).toBe('1 · Tabbed');
    t.stop();
  });

  it('only writes document.title when the text changes', () => {
    const t = createTitleTicker('Tabbed');
    t.play(() => '*clink* · Tabbed', 100);
    vi.advanceTimersByTime(1000);
    expect(writes).toEqual(['*clink* · Tabbed']);
    t.set('*clink* · Tabbed');
    expect(writes).toHaveLength(1);
  });

  it('is throttling-safe: content depends on time, not tick count', () => {
    const t = createTitleTicker('Tabbed');
    const frame = (now: number) => (Math.floor(now / 1000) % 2 ? 'odd' : 'even');
    t.play(frame, 1000);
    // A throttled tab only ticks once a minute: the title still matches "now".
    vi.advanceTimersByTime(60_000 + 1000);
    expect(current).toBe(frame(Date.now()));
    t.stop();
  });

  it('stop() keeps the title and stops ticking; restore() puts the base back', () => {
    const t = createTitleTicker('Base');
    let n = 0;
    t.play(() => `tick ${n++ < 1 ? 'a' : 'b'}`, 100);
    t.stop();
    const before = writes.length;
    vi.advanceTimersByTime(1000);
    expect(writes.length).toBe(before);
    expect(current).toBe('tick a');
    t.restore();
    expect(current).toBe('Base');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('set() stops a running play()', () => {
    const t = createTitleTicker('Base');
    t.play(() => 'playing', 100);
    t.set('static');
    vi.advanceTimersByTime(1000);
    expect(current).toBe('static');
  });
});

describe('watchVisibility', () => {
  let state: DocumentVisibilityState;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(5000);
    state = 'visible';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  });
  afterEach(() => {
    vi.useRealTimers();
    delete (document as unknown as Record<string, unknown>).visibilityState;
  });

  const setVis = (s: DocumentVisibilityState) => {
    state = s;
    document.dispatchEvent(new Event('visibilitychange'));
  };
  const pageshow = (persisted: boolean) => {
    const e = new Event('pageshow');
    Object.defineProperty(e, 'persisted', { value: persisted });
    window.dispatchEvent(e);
  };

  it('fires each transition once with Date.now()', () => {
    const hidden: number[] = [];
    const visible: number[] = [];
    const off = watchVisibility({ onHidden: (t) => hidden.push(t), onVisible: (t) => visible.push(t) });
    setVis('hidden');
    setVis('hidden');
    window.dispatchEvent(new Event('pagehide'));
    expect(hidden).toEqual([5000]);
    vi.setSystemTime(9000);
    setVis('visible');
    setVis('visible');
    pageshow(true);
    expect(visible).toEqual([9000]);
    off();
  });

  it('pagehide counts as hidden; pageshow(persisted) brings it back', () => {
    const log: string[] = [];
    const off = watchVisibility({ onHidden: () => log.push('h'), onVisible: () => log.push('v') });
    window.dispatchEvent(new Event('pagehide'));
    pageshow(false); // a normal load: ignored
    expect(log).toEqual(['h']);
    pageshow(true);
    expect(log).toEqual(['h', 'v']);
    off();
  });

  it('pageshow(persisted) while the document is hidden does nothing', () => {
    const log: string[] = [];
    const off = watchVisibility({ onHidden: () => log.push('h'), onVisible: () => log.push('v') });
    setVis('hidden');
    pageshow(true);
    expect(log).toEqual(['h']);
    off();
  });

  it('does not fire for the initial state, and unsubscribes', () => {
    state = 'hidden';
    const log: string[] = [];
    const off = watchVisibility({ onHidden: () => log.push('h'), onVisible: () => log.push('v') });
    setVis('hidden');
    expect(log).toEqual([]);
    off();
    setVis('visible');
    window.dispatchEvent(new Event('pagehide'));
    expect(log).toEqual([]);
  });
});

describe('favicon (with a fake 2D context)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.head.innerHTML = '<link rel="icon" href="/orig.svg"><link rel="shortcut icon" href="/x.ico">';
    let n = 0;
    const fakeCtx = {
      imageSmoothingEnabled: true,
      fillStyle: '',
      font: '',
      textAlign: '',
      textBaseline: '',
      clearRect() {},
      fillRect() {
        n++;
      },
      beginPath() {},
      arc() {},
      fill() {},
      fillText() {
        n += 1000;
      },
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      fakeCtx as unknown as CanvasRenderingContext2D,
    );
    // Each distinct drawing gets a distinct URL.
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => `data:image/png;base64,${n}`);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.head.innerHTML = '';
  });

  const links = () => Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]'));

  it('replaces the icon element (not just href) on every update', () => {
    const f = createFavicon();
    f.setPose('wake');
    const first = links();
    expect(first).toHaveLength(1);
    expect(first[0]!.type).toBe('image/png');
    expect(first[0]!.rel).toBe('icon');
    f.setBadge(2);
    const second = links();
    expect(second).toHaveLength(1);
    expect(second[0]).not.toBe(first[0]);
    f.destroy();
    expect(links().map((l) => l.getAttribute('href'))).toEqual(['/orig.svg', '/x.ico']);
  });

  it('animate(true) toggles frames at >= 500ms and animate(false) stops', () => {
    const f = createFavicon();
    f.setPose('sleep');
    f.animate(true);
    const a = links()[0];
    vi.advanceTimersByTime(499);
    expect(links()[0]).toBe(a);
    vi.advanceTimersByTime(200);
    expect(links()[0]).not.toBe(a);
    f.animate(false);
    expect(vi.getTimerCount()).toBe(0);
    f.destroy();
  });
});
