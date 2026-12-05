// The Mote as pixel art. Canvas can't read CSS variables, so the palette is hard-coded here
// (the one allowed exception to the token rule, see CONTRACTS.md).
import type { MotePose } from '../core/types';

export const GRID = 16;

/** Palette: one char per colour. '.' is transparent. */
export const PALETTE: Readonly<Record<string, string | null>> = {
  '.': null,
  k: '#1D1B24', // ink outline / eyes
  g: '#C6F432', // lime body (--mote)
  d: '#93C21C', // darker lime fluff / shading
  l: '#E8FF9E', // light lime highlight
  w: '#FFFFFF', // eye glints
  p: '#FF7EB6', // cheeks / tongue (--pink)
  o: '#FFB627', // the little square it carries (--saffron)
};

export type Grid = readonly string[];

export const POSES: readonly MotePose[] = ['sleep', 'wake', 'sneak', 'carry', 'munch', 'peek', 'alert', 'happy'];

// ---------------------------------------------------------------- grid helpers

/** Paint a patch onto a grid at (x, y). '.' in the patch keeps the underlying pixel. */
function paint(grid: Grid, x: number, y: number, patch: string[]): string[] {
  const rows = grid.map((r) => r.split(''));
  patch.forEach((line, dy) => {
    [...line].forEach((ch, dx) => {
      const row = rows[y + dy];
      if (ch !== '.' && row && x + dx >= 0 && x + dx < row.length) row[x + dx] = ch;
    });
  });
  return rows.map((r) => r.join(''));
}

/** Apply several patches in order: [x, y, patch]. */
function compose(grid: Grid, ...patches: Array<[number, number, string[]]>): string[] {
  return patches.reduce<string[]>((g, [x, y, p]) => paint(g, x, y, p), [...grid]);
}

/** Move the whole picture by (dx, dy); pixels pushed off the edge are dropped. */
function shift(grid: Grid, dx: number, dy: number): string[] {
  const h = grid.length;
  const w = grid[0]!.length;
  const out: string[] = [];
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) {
      const src = grid[y - dy];
      row += src?.[x - dx] ?? '.';
    }
    out.push(row);
  }
  return out;
}

// ---------------------------------------------------------------- parts

/** A round fluff-ball with feet; no face, no tuft. */
const BODY: Grid = [
  '................',
  '................',
  '................',
  '....kkkkkkkk....',
  '..kkllggggggkk..',
  '.kllggggggggggk.',
  '.klgggggggggggk.',
  '.kggggggggggggk.',
  '.kggggggggggggk.',
  '.kggggggggggggk.',
  '.kggggggggggggk.',
  '.kdggggggggggdk.',
  '.kddggggggggddk.',
  '..kkddddddddkk..',
  '....kkkkkkkk....',
  '....kk....kk....',
];

type Patch = [number, number, string[]];

// Hair: a little ink cowlick ("ahoge") sprouting from the top outline.
const TUFT_R: Patch = [7, 0, ['.kk', 'k..', 'k..']];
const TUFT_L: Patch = [6, 0, ['kk.', '..k', '..k']];
const TUFT_TALL: Patch = [6, 0, ['k..k', '.k.k', '.k.k']];
const TUFT_DROOP: Patch = [4, 1, ['kkkk', '...k']];
const bumps = (row: number): Patch[] => [[0, row, ['kd']], [14, row, ['dk']]];

// Faces (eyes sit a little below centre: cuter)
const EYES_OPEN: Patch[] = [[4, 8, ['wk', 'kk', 'kk']], [10, 8, ['wk', 'kk', 'kk']]];
const EYES_SHUT: Patch[] = [[3, 9, ['k..k', '.kk.']], [9, 9, ['k..k', '.kk.']]];
const EYES_HAPPY: Patch[] = [[3, 8, ['.kk.', 'k..k']], [9, 8, ['.kk.', 'k..k']]];
const EYES_BIG: Patch[] = [
  [3, 7, ['.kk.', 'kwkk', 'kkkk', '.kk.']],
  [9, 7, ['.kk.', 'kwkk', 'kkkk', '.kk.']],
];
const CHEEKS: Patch[] = [[2, 11, ['pp']], [12, 11, ['pp']]];
const MOUTH: Patch = [7, 11, ['kk']];
const MOUTH_SLEEP: Patch = [7, 12, ['kk']];
const MOUTH_SMILE: Patch = [6, 11, ['k..k', '.kk.']];
const MOUTH_O: Patch = [7, 12, ['kk', 'kk']];
const MOUTH_OPEN: Patch = [6, 11, ['.kk.', 'kppk', '.kk.']];
const MOUTH_CHEW: Patch = [6, 12, ['kkkk']];

// The little curiosity it carries.
const BOX: Patch = [5, 11, ['kkkkkk', 'kwoook', 'kooook', 'kooook', 'kkkkkk']];

// Sleep "Z" pulses big / small.
const Z_BIG: Patch = [12, 0, ['kkkk', '..k.', '.k..', 'kkkk']];
const Z_SMALL: Patch = [13, 0, ['kk.', '.k.', '.kk']];

const face = (...p: Patch[]) => compose(BODY, ...p);

// Sneak: a low, wide body with suspicious brows and side-glancing eyes.
const SNEAK_BODY: Grid = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '....kkkkkkkk....',
  '..kklgggggggkk..',
  '.klgggggggggggk.',
  'kggggggggggggggk',
  'kggggggggggggggk',
  'kdpggggggggggpdk',
  'kddggggggggggddk',
  '.kddddddddddddk.',
  '..kkkkkkkkkkkk..',
  '................',
  '................',
];
const SNEAK_TUFT: Patch = [5, 2, ['kk.', '..k', '..k']];

/** Eyes slide to the side they're glancing at. */
const sneak = (look: 'r' | 'l', feet: string): string[] => {
  const dx = look === 'r' ? 1 : -1;
  const eye = look === 'r' ? ['kw', 'kk'] : ['wk', 'kk'];
  return compose(SNEAK_BODY, SNEAK_TUFT, [4 + dx, 8, eye], [10 + dx, 8, eye], [0, 14, [feet]]);
};

// Peek: only the top half shows, rising from the bottom edge.
const peekBase = (tuft: Patch) => compose(BODY, tuft, ...EYES_OPEN, ...bumps(6));

// ---------------------------------------------------------------- the sprites

/** Every pose has 2 frames (frame 1 is the wiggle / bounce / blink partner). */
export const SPRITES: Readonly<Record<MotePose, readonly Grid[]>> = {
  sleep: [
    face(TUFT_DROOP, ...EYES_SHUT, ...CHEEKS, MOUTH_SLEEP, Z_BIG),
    face(TUFT_DROOP, ...EYES_SHUT, ...CHEEKS, MOUTH_SLEEP, Z_SMALL),
  ],
  wake: [
    face(TUFT_R, ...EYES_OPEN, ...CHEEKS, MOUTH, ...bumps(8)),
    face(TUFT_L, ...EYES_OPEN, ...CHEEKS, MOUTH, ...bumps(9)),
  ],
  sneak: [
    sneak('r', '...kk......kk...'),
    sneak('l', '....kk....kk....'),
  ],
  carry: [
    face(TUFT_R, ...EYES_OPEN, ...CHEEKS, BOX, ...bumps(8)),
    shift(face(TUFT_L, ...EYES_OPEN, ...CHEEKS, BOX, ...bumps(8)), 0, -1),
  ],
  munch: [
    face(TUFT_R, ...EYES_HAPPY, ...CHEEKS, MOUTH_OPEN, ...bumps(8)),
    face(TUFT_R, ...EYES_HAPPY, ...CHEEKS, MOUTH_CHEW, ...bumps(9)),
  ],
  peek: [
    shift(peekBase(TUFT_R), 0, 5),
    shift(peekBase(TUFT_L), 0, 6),
  ],
  alert: [
    face(TUFT_TALL, ...EYES_BIG, MOUTH_O, ...bumps(6), ...bumps(9)),
    face(TUFT_TALL, ...EYES_BIG, MOUTH_O, ...bumps(7), ...bumps(10)),
  ],
  happy: [
    face(TUFT_R, ...EYES_HAPPY, ...CHEEKS, MOUTH_SMILE, ...bumps(8)),
    shift(face(TUFT_L, ...EYES_HAPPY, ...CHEEKS, MOUTH_SMILE, ...bumps(8)), 0, -1),
  ],
};

/** Number of animation frames for a pose. */
export function frameCount(pose: MotePose): number {
  return SPRITES[pose].length;
}

export function getGrid(pose: MotePose, frame = 0): Grid {
  const frames = SPRITES[pose] ?? SPRITES.wake;
  const n = frames.length;
  return frames[((Math.trunc(frame) % n) + n) % n]!;
}

// ---------------------------------------------------------------- drawing

/**
 * Draw the Mote into the square (0,0)-(size,size) of ctx, integer-scaled and centred.
 * Doesn't clear the canvas. Sizes below 16 draw at 1 px per cell (cropped).
 */
export function drawMote(ctx: CanvasRenderingContext2D, pose: MotePose, size: number, frame = 0): void {
  const grid = getGrid(pose, frame);
  const h = grid.length;
  const w = grid[0]!.length;
  const scale = Math.max(1, Math.floor(size / Math.max(w, h)));
  const ox = Math.floor((size - w * scale) / 2);
  const oy = Math.floor((size - h * scale) / 2);
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    const row = grid[y]!;
    for (let x = 0; x < w; x++) {
      const colour = PALETTE[row[x]!];
      if (!colour) continue;
      ctx.fillStyle = colour;
      ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
    }
  }
}

const urlCache = new Map<string, string>();

/** PNG data URL of the Mote (cached). Returns '' where canvas 2D isn't available (e.g. jsdom). */
export function moteDataUrl(pose: MotePose, size = 128, frame = 0): string {
  const f = ((Math.trunc(frame) % frameCount(pose)) + frameCount(pose)) % frameCount(pose);
  const key = `${pose}|${size}|${f}`;
  const hit = urlCache.get(key);
  if (hit !== undefined) return hit;
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return '';
  drawMote(ctx, pose, size, f);
  const url = canvas.toDataURL('image/png');
  urlCache.set(key, url);
  return url;
}
