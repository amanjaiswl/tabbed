// The nights (levels). Night 0 is the tutorial; each later night teaches one new verb.
// The story lines, read in order, tell why the Mote collects things.
import { createRng } from '../core/rng';
import { FAMILIES, type NightDef, type Verb } from '../core/types';
import { OBJECTS } from './objects';

const AWAY_MS = 8000;

export const ALL_VERBS: Verb[] = ['move', 'steal', 'swap', 'rotate', 'recolor', 'relabel', 'nibble', 'mimic'];

export const NIGHTS: NightDef[] = [
  {
    id: 0,
    title: 'Night 0 · Something Stirs',
    intro: 'Four curiosities, one small shelf. Something in your tab is fast asleep.',
    cols: 2,
    rows: 2,
    objectIds: ['teacup', 'key', 'lantern', 'blossom'],
    verbs: ['steal'],
    maxEvents: 1,
    eventEveryMs: 3000,
    minAwayMs: 5000,
    scripted: [{ verb: 'steal' }],
    tip: 'Remember these four. Switch to another tab for a little while, then come back.',
    story: 'Something small has moved in. It took one thing, very gently, as if asking permission.',
  },
  {
    id: 1,
    title: 'Night 1 · Small Hours',
    intro: 'It is braver now. Take a good look before you go.',
    cols: 3,
    rows: 3,
    objectIds: ['teacup', 'key', 'lantern', 'blossom', 'gem'],
    verbs: ['move', 'steal'],
    maxEvents: 2,
    eventEveryMs: 8000,
    minAwayMs: AWAY_MS,
    tip: 'New: it can move things to an empty spot. Remember where everything sits.',
    story: 'It only takes things that have been held a lot. It can tell, somehow. They are still warm.',
  },
  {
    id: 2,
    title: 'Night 2 · The Swap',
    intro: 'More shelves, more places to tuck things away.',
    cols: 4,
    rows: 3,
    objectIds: ['teacup', 'key', 'shell', 'compass', 'feather', 'mushroom'],
    verbs: ['move', 'steal', 'swap'],
    maxEvents: 3,
    eventEveryMs: 7500,
    minAwayMs: AWAY_MS,
    tip: 'New: it can swap things now. Watch both spots.',
    story: 'Behind the bottom shelf there is a little hollow, lined with lint and a length of string.',
  },
  {
    id: 3,
    title: 'Night 3 · Turnabout',
    intro: 'The clock ticks. Something under the shelf ticks back.',
    cols: 4,
    rows: 3,
    objectIds: ['teacup', 'compass', 'feather', 'hourglass', 'gem', 'clover', 'blossom'],
    verbs: ['move', 'steal', 'swap', 'rotate'],
    maxEvents: 4,
    eventEveryMs: 7000,
    minAwayMs: AWAY_MS,
    tip: 'New: it can turn things around. Check which way everything faces.',
    story: 'The hollow has a shape now. Round, soft, and exactly the size of a Mote.',
  },
  {
    id: 4,
    title: 'Night 4 · Paint Night',
    intro: 'It found the colours. Nothing is safe, least of all the tiles.',
    cols: 4,
    rows: 3,
    objectIds: ['teacup', 'hourglass', 'gem', 'clover', 'blossom', 'lantern', 'old-key', 'crystal-ball'],
    verbs: ['move', 'steal', 'swap', 'rotate', 'recolor'],
    maxEvents: 4,
    eventEveryMs: 6500,
    minAwayMs: AWAY_MS,
    tip: 'New: it can repaint a tile. Mind the colours.',
    story: 'It was born from the dust of a house where nobody stayed long. It has never had anything of its own.',
  },
  {
    id: 5,
    title: 'Night 5 · Misnomers',
    intro: 'It is learning to write. Badly, and with great confidence.',
    cols: 4,
    rows: 4,
    objectIds: ['teacup', 'old-key', 'crystal-ball', 'lantern', 'snail', 'tulip', 'telescope', 'bell', 'pear'],
    verbs: ['move', 'steal', 'swap', 'rotate', 'recolor', 'relabel'],
    maxEvents: 5,
    eventEveryMs: 6000,
    minAwayMs: AWAY_MS,
    tip: 'New: it can change a label. Read them closely.',
    story: 'It hums when it holds your teacup. It smells of slow mornings, and it is starting to feel like home.',
  },
  {
    id: 6,
    title: 'Night 6 · Crumbs',
    intro: 'It is hungry tonight. You might leave it a crumb.',
    cols: 4,
    rows: 4,
    objectIds: [
      'teacup', 'crystal-ball', 'snail', 'tulip', 'telescope', 'bell',
      'cherries', 'lemon', 'yarn', 'ribbon',
    ],
    verbs: ['move', 'steal', 'swap', 'rotate', 'recolor', 'relabel', 'nibble'],
    maxEvents: 6,
    eventEveryMs: 5000,
    minAwayMs: AWAY_MS,
    tip: 'New: it nibbles now. Look for little bites.',
    story: 'The nest is nearly finished. It keeps leaving the door open, as if it hopes you will look in.',
  },
  {
    id: 7,
    title: 'Night 7 · The Other One',
    intro: 'Tonight the cabinet feels crowded. Count carefully.',
    cols: 4,
    rows: 4,
    objectIds: [
      'teacup', 'key', 'candle', 'shell', 'compass', 'crystal-ball',
      'lantern', 'clover', 'gem', 'blossom', 'yarn', 'mirror',
    ],
    verbs: ['move', 'steal', 'swap', 'rotate', 'recolor', 'relabel', 'nibble', 'mimic'],
    maxEvents: 7,
    eventEveryMs: 4500,
    minAwayMs: AWAY_MS,
    tip: 'New: it can make a fake. Something extra is something wrong.',
    story: 'In the morning there is a gift on the shelf, wrapped in string. The nest is done. It is home, and so are you.',
  },
];

const ENDLESS_NAMES = [
  'Moonlit', 'Dustfall', 'Hush', 'Lamplight', 'Small Thefts', 'Velvet',
  'Owl Hours', 'Drizzle', 'Embers', 'Starlit', 'Murmur', 'Teatime',
];

const ENDLESS_STORIES = [
  'It still visits. Some nights it only rearranges things, the way you tidy a home you love.',
  'It brought back the key it took weeks ago, polished to a shine.',
  'You hear it humming in the tab title. It sounds like your name, nearly.',
  'The nest has a second room now. It seems to be for guests.',
  'It left a crumb on your shelf this time. Fair is fair.',
  'Tonight it only borrowed things. It always gives them back, eventually.',
];

/**
 * Pick `count` distinct objects spread evenly over the colour families: shuffle each family
 * and the family order, then take one from each family in turn (round-robin).
 */
function balancedPick(rng: ReturnType<typeof createRng>, count: number): string[] {
  const pools = rng
    .shuffle(FAMILIES)
    .map((f) => rng.shuffle(OBJECTS.filter((o) => o.family === f).map((o) => o.id)));
  const out: string[] = [];
  for (let round = 0; out.length < count && pools.some((p) => round < p.length); round++) {
    for (const pool of pools) {
      if (out.length < count && round < pool.length) out.push(pool[round]);
    }
  }
  return rng.shuffle(out);
}

/** A generated night for n >= 8: 4x4, 12 objects, every verb. Deterministic per n. */
export function endlessNight(n: number): NightDef {
  const rng = createRng(Math.imul(n, 2654435761) ^ 0x7ab1ed);
  const objectIds = balancedPick(rng, 12);
  const k = Math.max(0, n - 8);
  return {
    id: n,
    title: `Night ${n} · ${ENDLESS_NAMES[k % ENDLESS_NAMES.length]}`,
    intro: 'The cabinet is full of old friends. The Mote is wide awake.',
    cols: 4,
    rows: 4,
    objectIds,
    verbs: ALL_VERBS.slice(),
    maxEvents: Math.min(8, 7 + Math.floor(k / 4)),
    eventEveryMs: Math.max(4000, 4500 - k * 50),
    minAwayMs: AWAY_MS,
    story: ENDLESS_STORIES[k % ENDLESS_STORIES.length],
  };
}

/** Night definition for any index: the authored nights first, then generated ones. */
export function nightAt(n: number): NightDef {
  return n < NIGHTS.length ? NIGHTS[n] : endlessNight(n);
}
