// All user-facing UI copy lives here (easy to tweak tone and to localise later).
import type { Verb } from '../core/types';

export const COPY = {
  brand: 'Tabbed',
  tagline: 'Something lives in this tab. It only moves when you’re not looking.',

  header: {
    rules: 'How to play',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    home: 'Tabbed, back to the start',
  },

  practice: 'Practice night',

  mobileNotice: 'Best on desktop. On phones, switch apps and come back.',

  landing: {
    steps: [
      { title: 'Switch tabs', body: 'Leave this tab for a little while.' },
      { title: 'It wakes up', body: 'The Mote gets up to mischief.' },
      { title: 'Come back', body: 'Spot what changed, then find the Mote.' },
    ],
    start: 'Start',
    continue: (label?: string) => (label ? `Continue · ${label}` : 'Continue'),
    reset: 'Start over',
    resetConfirm: 'Tap again to erase your progress',
    stepsLabel: 'How it works',
  },

  night: {
    statusTitle: 'It’s asleep.',
    statusBody: 'Switch to another tab, then come back after 10 seconds or more. The longer you’re away, the more it does.',
    statusHint: 'Use the tab bar up there',
    feed: 'Leave a crumb',
    fed: 'Crumb left. It might be gentler.',
    feedHelp: 'A crumb makes it calmer, and sometimes it leaves a gift.',
    trust: 'Trust',
    memorise: 'Take a good look first. You’ll need to remember this.',
    roomLabel: 'The Cabinet of Curiosities',
  },

  tooSoon: (minAwayMs: number) =>
    `It barely stirred. Stay away at least ${Math.round(minAwayMs / 1000)} s.`,

  investigate: {
    away: (t: string) => `You were away ${t}`,
    did: (n: number) => (n === 1 ? 'It did 1 thing' : `It did ${n} things`),
    flagged: (n: number) => `Flagged ${n}`,
    tools: { spot: 'Spot changes', missing: 'What’s missing?', mote: 'Find the Mote' },
    toolHelp: {
      spot: 'Tap anything that looks different: moved, turned, recoloured, renamed, bitten, new, or now empty.',
      missing: 'Which objects are gone? Pick every one you think it took.',
      mote: 'It’s hiding: behind a tile, in an empty spot, or at the edge of the page.',
    },
    nothingMissing: 'Nothing selected. Pick the objects you think are gone.',
    missingCount: (n: number) => (n === 0 ? 'None picked' : n === 1 ? '1 picked' : `${n} picked`),
    triesLeft: (n: number) => (n === 1 ? '1 try left' : `${n} tries left`),
    moteFound: 'Found it! Sneaky little thing.',
    moteLost: 'It slipped away this time.',
    hint: 'Hint',
    hintUsed: 'Sounds from your tab title',
    hintCost: '−50 points',
    hintTaken: 'Hint used',
    noSounds: 'It was very quiet.',
    done: 'I’m done',
    gift: 'Gift!',
    giftToast: 'That’s a gift, not a change. It likes you.',
    edge: (side: string) => `The ${side} edge of the page`,
    wrongToast: 'Not there.',
  },

  result: {
    scoreLabel: 'Score',
    stars: (n: number) => `${n} of 3 stars`,
    spotted: (a: number, b: number) => `Spotted ${a}/${b}`,
    falseFlags: (n: number) => (n === 1 ? '1 false alarm' : `${n} false alarms`),
    missing: (a: number, b: number) => `Missing ${a}/${b}`,
    mote: (found: boolean) => (found ? 'Mote found' : 'Mote got away'),
    logTitle: 'What really happened',
    before: 'Before',
    after: 'After',
    compareLabel: 'The cabinet',
    next: 'Next night',
    again: 'Play again',
    retry: 'Replay this night',
    menu: 'Menu',
    perfect: 'Perfect night',
    falseAlarm: 'false alarm',
    legendHit: 'You spotted it',
    legendMissed: 'You missed it',
    legendFalse: 'False alarm',
    headline: (stars: number) =>
      ['It got away with it', 'Not bad, detective', 'Sharp eyes', 'Nothing gets past you'][stars] ?? '',
  },

  rules: {
    title: 'How to play',
    items: [
      'Switch tabs. The Mote only wakes when you leave.',
      'Peek at your tab title: it shows the sounds it makes.',
      'Come back and tap every tile that changed.',
      'Name anything that went missing.',
      'Bonus: find where the Mote is hiding (3 tries). Then tap I’m done.',
    ],
    close: 'Got it',
    closeLabel: 'Close',
  },

  coach: {
    ok: 'OK',
    skip: 'Skip tutorial',
    step: (i: number, n: number) => `${i} of ${n}`,
    leave: 'Switch to another tab for 10 seconds. Something will wake up.',
    leaveMobile: 'Switch to another app for 10 seconds. Something will wake up.',
    missing: 'Something’s missing from the glowing spot. Tap it, then open What’s missing?',
    mote: 'Now find the Mote. It’s hiding somewhere on this page.',
    sounds: 'Those sounds were in your tab title while you were away. Next time, peek!',
  },
} as const;

/** Short past-tense words for verbs (result highlights). */
export const VERB_WORD: Record<Verb, string> = {
  move: 'moved',
  steal: 'taken',
  swap: 'swapped',
  rotate: 'turned',
  recolor: 'recoloured',
  relabel: 'renamed',
  nibble: 'nibbled',
  mimic: 'fake',
};

export const SIDE_WORD = { top: 'top', right: 'right', bottom: 'bottom', left: 'left' } as const;

/** "1m 12s", "45s", "2h 3m". */
export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, '0')}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}
