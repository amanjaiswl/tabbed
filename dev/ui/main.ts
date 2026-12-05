// UI harness: renders every screen with fake data.
// /dev/ui/?screen=landing|night|investigate|result|rules|tutorial  (+ &progress=1, &mode=missing|mote,
//   &flags=0,2, &perfect=1, &step=1|2|4, &toast=1, &hint=1, &found=1)
import { createUI } from '../../src/ui/index';
import type {
  Change, Family, MoteHide, MotePose, NightDef, NightResult, ObjectDef, RoomState, Slot,
} from '../../src/core/types';

// ── Optional modules from other agents (used if they exist) ─────────────────
const tabMods = import.meta.glob<{ moteDataUrl?: (p: MotePose, s?: number, f?: number) => string }>(
  '/src/tab/sprites.ts', { eager: true });
const contentMods = import.meta.glob<{ OBJECTS?: ObjectDef[] }>('/src/content/objects.ts', { eager: true });
const realMote = Object.values(tabMods)[0]?.moteDataUrl;
const realObjects = Object.values(contentMods)[0]?.OBJECTS ?? [];

function stubMote(pose: MotePose, size = 128): string {
  const eyes = pose === 'sleep'
    ? '<path d="M10 15h4M18 15h4" stroke="#1d1b24" stroke-width="1.6" stroke-linecap="round"/>'
    : '<circle cx="12" cy="15" r="2.2" fill="#1d1b24"/><circle cx="20" cy="15" r="2.2" fill="#1d1b24"/>';
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${size}" height="${size}"><circle cx="16" cy="17" r="11" fill="#c6f432" stroke="#1d1b24" stroke-width="1.6"/>${eyes}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(s)}`;
}
const moteDataUrl = realMote ?? stubMote;

// ── Stub objects (simple flat shapes) ───────────────────────────────────────
const HEX: Record<Family, [string, string]> = {
  coral: ['#ff6b5e', '#c2372b'], saffron: ['#ffb627', '#9a6200'], mint: ['#2ec4b6', '#11796f'],
  iris: ['#6c63ff', '#4a40e0'], pink: ['#ff7eb6', '#c2296c'],
};
const SHAPES = [
  '<path d="M6 12h18v6a9 9 0 0 1-18 0Z" fill="A"/><path d="M24 14h2a3 3 0 0 1 0 6h-2" fill="none" stroke="B" stroke-width="2"/>',
  '<circle cx="11" cy="16" r="6" fill="A"/><path d="M16 16h11v4M23 16v3" stroke="B" stroke-width="3" fill="none"/>',
  '<circle cx="16" cy="16" r="11" fill="A"/><path d="M16 7l3 9-3 9-3-9Z" fill="B"/>',
  '<path d="M8 26C8 14 16 5 26 5c0 10-8 19-18 21Z" fill="A"/><path d="M8 26 20 12" stroke="B" stroke-width="2"/>',
  '<path d="M4 22a12 12 0 0 1 24 0Z" fill="A"/><path d="M16 10v12M10 13l3 9M22 13l-3 9" stroke="B" stroke-width="1.6"/>',
  '<path d="M16 3l9 9-9 17-9-17Z" fill="A"/><path d="M7 12h18M16 3v26" stroke="B" stroke-width="1.4"/>',
  '<path d="M8 4h16M8 28h16M10 4c0 8 12 8 12 12s-12 4-12 12M22 4c0 8-12 8-12 12s12 4 12 12" stroke="B" stroke-width="2" fill="A"/>',
  '<rect x="9" y="9" width="14" height="18" rx="4" fill="A"/><path d="M12 9V6h8v3M16 4v2" stroke="B" stroke-width="2"/><circle cx="16" cy="18" r="3" fill="B"/>',
];
const STUBS: Array<[string, string, Family]> = [
  ['teacup', 'Teacup', 'coral'], ['key', 'Key', 'saffron'], ['compass', 'Compass', 'mint'],
  ['feather', 'Feather', 'iris'], ['shell', 'Shell', 'pink'], ['crystal', 'Crystal', 'iris'],
  ['hourglass', 'Hourglass', 'saffron'], ['lantern', 'Lantern', 'saffron'], ['globe', 'Globe', 'mint'],
  ['snail', 'Snail', 'pink'], ['mushroom', 'Mushroom', 'coral'], ['potion', 'Potion', 'mint'], ['bell', 'Bell', 'saffron'],
];
const stubObjects: ObjectDef[] = STUBS.map(([id, name, family], i) => {
  const [a, b] = HEX[family];
  const body = SHAPES[i % SHAPES.length]!.replaceAll('"A"', `"${a}"`).replaceAll('"B"', `"${b}"`);
  const icon = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${body}</svg>`)}`;
  return { id, name, family, icon };
});
const OBJECTS = realObjects.length >= 13 ? realObjects : stubObjects;
const byId = new Map(OBJECTS.map((o) => [o.id, o]));
const getObject = (id: string): ObjectDef => {
  const o = byId.get(id);
  if (!o) throw new Error(`unknown object ${id}`);
  return o;
};
const ids = OBJECTS.slice(0, 13).map((o) => o.id);

// ── Fake rooms ──────────────────────────────────────────────────────────────
function slot(index: number, id: string | null, extra: Partial<Slot> = {}): Slot {
  const def = id ? getObject(id) : null;
  return {
    index, objectId: id, rotation: 0, family: def?.family ?? null, label: def?.name ?? null,
    nibbled: false, fake: false, ...extra,
  };
}
function room(cols: number, rows: number, place: Record<number, string>): RoomState {
  return { cols, rows, stash: [], slots: Array.from({ length: cols * rows }, (_, i) => slot(i, place[i] ?? null)) };
}

const beforePlace: Record<number, string> = {
  0: ids[0]!, 1: ids[1]!, 2: ids[2]!, 4: ids[3]!, 5: ids[4]!, 6: ids[5]!, 7: ids[6]!,
  8: ids[7]!, 9: ids[8]!, 10: ids[9]!, 12: ids[10]!, 14: ids[11]!,
};
const before = room(4, 4, beforePlace);
const after: RoomState = structuredClone(before);
const S = after.slots;
S[0]!.rotation = 90;                                                      // rotate
[S[2], S[7]] = [{ ...S[7]!, index: 2 }, { ...S[2]!, index: 7 }];          // swap
S[5] = slot(5, null); after.stash.push(ids[4]!);                          // steal
S[9]!.nibbled = true;                                                     // nibble
S[10]!.family = S[10]!.family === 'pink' ? 'mint' : 'pink';               // recolour
S[12]!.label = (S[12]!.label ?? '').replace(/(.)(.)$/, '$2$1');           // relabel
S[3] = { ...slot(3, ids[3]!), fake: true };                               // mimic decoy
S[15] = slot(15, ids[12]!);                                                // gift

const changes: Change[] = [
  { slot: 0, verbs: ['rotate'] }, { slot: 2, verbs: ['swap'] }, { slot: 7, verbs: ['swap'] },
  { slot: 5, verbs: ['steal'] }, { slot: 9, verbs: ['nibble'] }, { slot: 10, verbs: ['recolor'] },
  { slot: 12, verbs: ['relabel'] }, { slot: 3, verbs: ['mimic'] },
];
const name = (i: number) => getObject(ids[i]!).name;
const log = [
  `*clink* Turned the ${name(0)} on its side`,
  `*shff shff* Swapped the ${name(2)} and the ${name(6)}`,
  `*munch* Took a bite of the ${name(8)}`,
  `*snatch* Stole the ${name(4)}`,
  `*splish* Dyed the ${name(9)} a new colour`,
  `*scritch* Scribbled on the ${name(10)}’s label`,
  `*hmm hmm* Left a fake ${name(3)} on the shelf`,
];
const sounds = log.map((l) => /^(\*[^*]+\*)/.exec(l)![1]!);

const night: NightDef = {
  id: 5, title: 'Night 5 · The Copycat', intro: 'Tonight it learned a new trick. Some things aren’t what they seem.',
  cols: 4, rows: 4, objectIds: Object.values(beforePlace),
  verbs: ['move', 'steal', 'swap', 'rotate', 'recolor', 'relabel', 'nibble', 'mimic'],
  maxEvents: 7, eventEveryMs: 9000, minAwayMs: 8000,
  tip: 'New: it can make fakes now. Flag the copy, not the original.',
  story: 'It doesn’t keep the things it takes. It keeps the memory of your face when you notice.',
};
const hide: MoteHide = { kind: 'behind', slot: 6 };

// Tutorial (2×2, 4 objects, one theft)
const tBefore = room(2, 2, { 0: ids[0]!, 1: ids[1]!, 2: ids[2]!, 3: ids[3]! });
const tAfter: RoomState = structuredClone(tBefore);
tAfter.slots[1] = slot(1, null);
tAfter.stash.push(ids[1]!);
const tNight: NightDef = {
  id: 0, title: 'Night 0 · Something Small', intro: 'A quiet shelf. Four little treasures. Look closely, then look away.',
  cols: 2, rows: 2, objectIds: [ids[0]!, ids[1]!, ids[2]!, ids[3]!], verbs: ['steal'],
  maxEvents: 1, eventEveryMs: 3000, minAwayMs: 5000, scripted: [{ verb: 'steal' }],
  story: 'Something small has moved into your tab. It seems to like shiny things.',
};

// ── Run ─────────────────────────────────────────────────────────────────────
const q = new URLSearchParams(location.search);
const screen = q.get('screen') ?? 'landing';
const ui = createUI(document.getElementById('app')!, {
  getObject, moteDataUrl, sfx: (n) => console.debug('[sfx]', n),
});
ui.setSound(q.get('sound') !== '0', (on) => console.debug('[sound]', on));

const result = (perfect: boolean): NightResult => perfect
  ? { correctFlags: 8, falseFlags: 0, missedFlags: 0, missingCorrect: 1, missingWrong: 0, missingTotal: 1, moteFound: true, score: 1000, stars: 3, perfect: true }
  : { correctFlags: 6, falseFlags: 1, missedFlags: 2, missingCorrect: 1, missingWrong: 0, missingTotal: 1, moteFound: true, score: 742, stars: 2, perfect: false };

const click = (sel: string) => (document.querySelector(sel) as HTMLElement | null)?.click();

async function run() {
  switch (screen) {
    case 'landing': {
      const r = await ui.showLanding({ hasProgress: q.get('progress') === '1', nightLabel: 'Night 3' });
      console.info('[landing]', r);
      break;
    }
    case 'night':
    case 'rules':
      ui.showNight({ night, room: before, tutorial: false, canFeed: true, onFeed: () => console.info('[feed]'), tip: night.tip, trust: 0.6 });
      if (screen === 'rules') ui.openRules();
      if (q.get('toast')) ui.showTooSoon({ awayMs: 3200, minAwayMs: 8000 });
      break;
    case 'investigate': {
      const p = ui.investigate({ night, before, after, hide, gift: { objectId: ids[12]!, slot: 15 }, awayMs: 72_000, tutorial: false, eventCount: 7, sounds });
      for (const f of (q.get('flags') ?? '').split(',').filter(Boolean)) click(`.tile[data-slot="${f}"]`);
      if (q.get('mode')) click(`#tool-${q.get('mode')}`);
      if (q.get('mode') === 'missing') click('.chip');
      if (q.get('hint')) click('.hint .btn');
      if (q.get('found')) click('.tile[data-slot="6"]');
      console.info('[guesses]', await p);
      break;
    }
    case 'result': {
      const perfect = q.get('perfect') === '1';
      const guesses = { flaggedSlots: perfect ? changes.map((c) => c.slot) : [0, 2, 3, 5, 7, 9, 13], missing: [ids[4]!], moteFound: true, hintsUsed: 0 };
      const r = await ui.showResult({ night, result: result(perfect), guesses, before, after, changes, missing: [ids[4]!], log, story: night.story, hasNext: q.get('last') !== '1' });
      console.info('[result]', r);
      break;
    }
    case 'tutorial': {
      const step = q.get('step') ?? '1';
      if (step === '1') ui.showNight({ night: tNight, room: tBefore, tutorial: true, canFeed: false, onFeed: () => {}, trust: 0.2 });
      else if (step === '2' || step === '3') {
        void ui.investigate({ night: tNight, before: tBefore, after: tAfter, hide: { kind: 'edge', side: 'right' }, gift: null, awayMs: 11_000, tutorial: true, eventCount: 1, sounds: ['*snatch*'] });
        if (step === '3') setTimeout(() => click('.coach-ok'), 300);
      } else {
        void ui.showResult({ night: tNight, guesses: { flaggedSlots: [1], missing: [ids[1]!], moteFound: true, hintsUsed: 0 }, result: { correctFlags: 1, falseFlags: 0, missedFlags: 0, missingCorrect: 1, missingWrong: 0, missingTotal: 1, moteFound: true, score: 1000, stars: 3, perfect: true }, before: tBefore, after: tAfter, changes: [{ slot: 1, verbs: ['steal'] }], missing: [ids[1]!], log: [`*snatch* Stole the ${name(1)}`], story: tNight.story, hasNext: true });
      }
      break;
    }
  }
}
void run();
