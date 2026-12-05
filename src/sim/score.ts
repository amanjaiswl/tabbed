import type { Guesses, NightOutcome, NightResult, RoomState } from '../core/types';
import { diffRooms } from './diff';

export const POINTS = {
  correctFlag: 100,
  falseFlag: -60,
  missingCorrect: 120,
  missingWrong: -60,
  moteFound: 200,
  hint: -50,
} as const;

/** Scores an investigation. A perfect night (no hints) = 1000; the result is clamped to 0..1000. */
export function scoreNight(before: RoomState, outcome: NightOutcome, guesses: Guesses): NightResult {
  const { changes, missing } = diffRooms(before, outcome.after, outcome.gift);
  const changed = new Set(changes.map((c) => c.slot));
  const flagged = new Set(guesses.flaggedSlots);
  let correctFlags = 0, falseFlags = 0;
  for (const s of flagged) (changed.has(s) ? correctFlags++ : falseFlags++);
  const missedFlags = changed.size - correctFlags;

  const missingSet = new Set(missing);
  let missingCorrect = 0, missingWrong = 0;
  for (const id of new Set(guesses.missing)) (missingSet.has(id) ? missingCorrect++ : missingWrong++);

  const moteFound = !!guesses.moteFound;
  const hints = Math.max(0, guesses.hintsUsed | 0);
  const raw =
    POINTS.correctFlag * correctFlags +
    POINTS.falseFlag * falseFlags +
    POINTS.missingCorrect * missingCorrect +
    POINTS.missingWrong * missingWrong +
    (moteFound ? POINTS.moteFound : 0) +
    POINTS.hint * hints;
  const max = POINTS.correctFlag * changed.size + POINTS.missingCorrect * missingSet.size + POINTS.moteFound;
  const score = Math.max(0, Math.min(1000, Math.round((raw / max) * 1000)));

  const perfect =
    missedFlags === 0 && falseFlags === 0 &&
    missingCorrect === missingSet.size && missingWrong === 0 && moteFound;
  const stars: NightResult['stars'] = perfect ? 3 : score >= 700 ? 2 : score >= 350 ? 1 : 0;

  return {
    correctFlags, falseFlags, missedFlags,
    missingCorrect, missingWrong, missingTotal: missingSet.size,
    moteFound, score, stars, perfect,
  };
}

/** Trust grows when the player feeds the Mote and plays well; it never leaves 0..1. */
export function nextTrust(trust: number, result: NightResult, fed: boolean): number {
  const t = Number.isFinite(trust) ? trust : 0;
  let d = fed ? 0.1 : -0.02;
  if (result.perfect) d += 0.05;
  else if (result.stars >= 2) d += 0.03;
  else if (result.stars === 0) d -= 0.03;
  return Math.max(0, Math.min(1, Math.round((t + d) * 1000) / 1000));
}
