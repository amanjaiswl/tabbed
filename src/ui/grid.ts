// The Cabinet grid: square tiles on pastel family backgrounds.
import type { ObjectDef, RoomState, Slot } from '../core/types';
import { h, svg } from './dom';
import { ICONS } from './icons';
import { COPY } from './copy';

export type TileMark = 'hit' | 'missed' | 'false';

export interface GridOptions {
  getObject: (id: string) => ObjectDef;
  interactive?: boolean;                  // tiles become <button>s (roving tabindex, arrow keys)
  pressable?: boolean;                    // tiles expose aria-pressed (flag mode)
  giftSlot?: number | null;
  highlights?: Map<number, string>;       // slot → short note (result screen)
  marks?: Map<number, TileMark>;          // slot → how the player did on it (result screen)
  clueSlot?: { slot: number; kind: 'behind' | 'empty' } | null; // faint Mote clue
  onTap?: (slot: Slot, el: HTMLElement) => void;
  label?: string;
  compact?: boolean;
}

export interface GridHandle {
  el: HTMLElement;
  tiles: HTMLElement[];
  setFlag(slot: number, on: boolean): void;
  setPressable(on: boolean): void;
}

function safeObject(getObject: GridOptions['getObject'], id: string): ObjectDef | null {
  try {
    return getObject(id);
  } catch {
    return null;
  }
}

export function renderGrid(room: RoomState, o: GridOptions): GridHandle {
  const grid = h('div.grid', {
    role: 'group',
    'aria-label': o.label ?? COPY.night.roomLabel,
    style: `--cols:${room.cols};--rows:${room.rows}`,
  });
  if (o.compact) grid.classList.add('grid--compact');

  const tiles = room.slots.map((slot) => {
    const row = Math.floor(slot.index / room.cols) + 1;
    const col = (slot.index % room.cols) + 1;
    const where = `row ${row}, column ${col}`;
    const isEmpty = slot.objectId === null;
    const tag = o.interactive ? 'button' : 'div';
    const mark = o.marks?.get(slot.index);
    const markWord = mark === 'hit' ? COPY.result.legendHit : mark === 'missed' ? COPY.result.legendMissed : mark === 'false' ? COPY.result.legendFalse : '';
    const base = isEmpty ? `Empty spot, ${where}` : `${slot.label ?? ''}, ${where}`;
    const tile = h(`${tag}.tile` as 'div', {
      type: o.interactive ? 'button' : null,
      'data-slot': slot.index,
      'aria-label': markWord ? `${base}. ${markWord}` : base,
      role: o.interactive ? null : 'img',
      tabindex: o.interactive ? (slot.index === 0 ? '0' : '-1') : null,
    });
    if (isEmpty) {
      tile.classList.add('tile--empty');
    } else {
      tile.classList.add(`fam-${slot.family ?? 'iris'}`);
      const def = safeObject(o.getObject, slot.objectId!);
      const art = h('span.tile-art', { 'aria-hidden': 'true' });
      if (def) {
        const img = h('img.tile-img', { src: def.icon, alt: '', draggable: 'false', decoding: 'async' });
        if (slot.rotation) img.style.transform = `rotate(${slot.rotation}deg)`;
        if (slot.nibbled) img.classList.add('is-nibbled');
        art.append(img);
      }
      tile.append(art, h('span.tile-label', { text: slot.label ?? '' }));
    }

    if (o.giftSlot === slot.index) {
      tile.classList.add('tile--gift');
      tile.append(h('span.tile-gift', {}, svg(ICONS.gift), COPY.investigate.gift));
    }

    let note = o.highlights?.get(slot.index);
    if (mark) {
      tile.classList.add(`is-${mark}`);
      if (mark === 'false') note = COPY.result.falseAlarm;
      if (mark === 'hit') tile.append(h('span.tile-mark', { 'aria-hidden': 'true' }, svg(ICONS.check)));
    }
    if (note !== undefined) {
      if (!mark) tile.classList.add('is-changed');
      tile.append(h('span.tile-note', { text: note }));
    }

    if (o.clueSlot && o.clueSlot.slot === slot.index) {
      tile.append(h(`span.mote-clue.mote-clue--${o.clueSlot.kind}` as 'span', { 'aria-hidden': 'true' }));
    }

    if (o.interactive) {
      tile.append(h('span.tile-pin', { 'aria-hidden': 'true' }, svg(ICONS.pin)));
      tile.addEventListener('click', () => {
        focusTile(slot.index, false);
        o.onTap?.(slot, tile);
      });
    }
    grid.append(tile);
    return tile as HTMLElement;
  });

  // Roving tabindex: one tile in the tab order; arrow keys / Home / End move between tiles.
  function focusTile(i: number, move = true) {
    tiles.forEach((t, j) => (t.tabIndex = j === i ? 0 : -1));
    if (move) tiles[i]?.focus();
  }
  if (o.interactive) {
    grid.addEventListener('keydown', (e) => {
      const i = tiles.indexOf(document.activeElement as HTMLElement);
      if (i < 0) return;
      const c = room.cols;
      const n = tiles.length;
      const next =
        e.key === 'ArrowRight' ? Math.min(n - 1, i + 1)
        : e.key === 'ArrowLeft' ? Math.max(0, i - 1)
        : e.key === 'ArrowDown' ? (i + c < n ? i + c : i)
        : e.key === 'ArrowUp' ? (i - c >= 0 ? i - c : i)
        : e.key === 'Home' ? 0
        : e.key === 'End' ? n - 1
        : -1;
      if (next < 0) return;
      e.preventDefault();
      focusTile(next);
    });
  }

  const handle: GridHandle = {
    el: grid,
    tiles,
    setFlag(i, on) {
      const t = tiles[i];
      if (!t) return;
      t.classList.toggle('is-flagged', on);
      if (t.hasAttribute('aria-pressed')) t.setAttribute('aria-pressed', String(on));
    },
    setPressable(on) {
      for (const t of tiles) {
        if (!o.interactive) continue;
        if (on && !t.classList.contains('tile--gift')) {
          t.setAttribute('aria-pressed', String(t.classList.contains('is-flagged')));
        } else t.removeAttribute('aria-pressed');
      }
    },
  };
  handle.setPressable(!!o.pressable);
  return handle;
}
