import { createRng } from '../core/rng';
import type { NightDef, ObjectDef, RoomState, Slot } from '../core/types';

export type GetObject = (id: string) => ObjectDef;

export function emptySlot(index: number): Slot {
  return { index, objectId: null, rotation: 0, family: null, label: null, nibbled: false, fake: false };
}

export function cloneRoom(r: RoomState): RoomState {
  return { cols: r.cols, rows: r.rows, slots: r.slots.map((s) => ({ ...s })), stash: r.stash.slice() };
}

/** Places night.objectIds on a seeded shuffle of the grid positions; the rest stay empty. */
export function createRoom(night: NightDef, seed: number, getObject: GetObject): RoomState {
  const n = night.cols * night.rows;
  if (night.objectIds.length > n) throw new Error(`night ${night.id}: more objects than slots`);
  const rng = createRng(seed);
  const positions = rng.shuffle(Array.from({ length: n }, (_, i) => i));
  const slots = Array.from({ length: n }, (_, i) => emptySlot(i));
  night.objectIds.forEach((id, k) => {
    const def = getObject(id);
    const s = slots[positions[k]];
    s.objectId = id;
    s.family = def.family;
    s.label = def.name;
  });
  return { cols: night.cols, rows: night.rows, slots, stash: [] };
}
