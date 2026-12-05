import type { Change, RoomState, Verb } from '../core/types';

/**
 * Per-slot differences between two rooms, with the verbs that best explain each one,
 * plus the object ids that were in `before` and are nowhere in `after`.
 * The gift slot (if any) is ignored: a gift is not a change to find.
 */
export function diffRooms(
  before: RoomState,
  after: RoomState,
  gift?: { slot: number } | null,
): { changes: Change[]; missing: string[] } {
  const afterIds = new Set<string>();
  for (const s of after.slots) if (s.objectId) afterIds.add(s.objectId);
  const fakeCount = (r: RoomState, id: string) => r.slots.filter((s) => s.fake && s.objectId === id).length;

  const changes: Change[] = [];
  const n = Math.max(before.slots.length, after.slots.length);
  for (let i = 0; i < n; i++) {
    if (gift && gift.slot === i) continue;
    const b = before.slots[i];
    const a = after.slots[i];
    const bId = b?.objectId ?? null;
    const aId = a?.objectId ?? null;
    const verbs: Verb[] = [];
    if (bId === null && aId === null) continue;
    if (bId !== null && aId === null) {
      verbs.push(afterIds.has(bId) ? 'move' : 'steal');
    } else if (bId === null && aId !== null) {
      verbs.push(a.fake && fakeCount(after, aId) > fakeCount(before, aId) ? 'mimic' : 'move');
    } else if (bId !== aId || b.fake !== a.fake) {
      verbs.push('swap');
    } else {
      if (b.rotation !== a.rotation) verbs.push('rotate');
      if (b.family !== a.family) verbs.push('recolor');
      if (b.label !== a.label) verbs.push('relabel');
      if (b.nibbled !== a.nibbled) verbs.push('nibble');
    }
    if (verbs.length) changes.push({ slot: i, verbs });
  }

  const missing: string[] = [];
  for (const s of before.slots) {
    if (s.objectId && !afterIds.has(s.objectId) && !missing.includes(s.objectId)) missing.push(s.objectId);
  }
  return { changes, missing };
}
