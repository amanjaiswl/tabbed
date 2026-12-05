import type { MotePose, Verb } from '../core/types';

/** Tab-title sound clues per verb (each <= 18 chars). The sim picks one with the rng. */
export const SOUND_BY_VERB: Record<Verb, string[]> = {
  move: ['*scritch scritch*', '*shuffle*', '*bump*', '*skid*'],
  steal: ['*yoink*', '*snatch*', '*hehe*', '*tiptoe tiptoe*'],
  swap: ['*clink clink*', '*swish swash*', '*clatter*', '*switcheroo*'],
  rotate: ['*creak*', '*whirr*', '*spin spin*'],
  recolor: ['*splish*', '*dab dab*', '*drip drip*', '*splat*'],
  relabel: ['*scribble*', '*scratch scratch*', '*squeak*'],
  nibble: ['*nom*', '*crunch*', '*munch munch*', '*nibble nibble*'],
  mimic: ['*poof*', '*shimmer*', '*mrrp?*', '*blink blink*'],
};

/** Favicon / sprite pose while a verb happens. */
export const POSE_BY_VERB: Record<Verb, MotePose> = {
  move: 'sneak',
  steal: 'carry',
  swap: 'sneak',
  rotate: 'wake',
  recolor: 'happy',
  relabel: 'peek',
  nibble: 'munch',
  mimic: 'happy',
};

export const VERB_PAST: Record<Verb, string> = {
  move: 'moved',
  steal: 'stole',
  swap: 'swapped',
  rotate: 'rotated',
  recolor: 'recoloured',
  relabel: 'relabelled',
  nibble: 'nibbled',
  mimic: 'mimicked',
};
