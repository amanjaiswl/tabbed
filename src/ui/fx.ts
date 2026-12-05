// Motion and delight helpers. Springs only for delight moments; all respect reduced motion.
import { animate } from 'motion';
import confetti from 'canvas-confetti';
import { cssVar, prefersReducedMotion } from './dom';

/** Spring "pop" in (scale 0 → 1). */
export function springPop(el: Element, delay = 0): void {
  if (prefersReducedMotion()) return;
  animate(el, { scale: [0, 1], opacity: [0, 1] }, { type: 'spring', stiffness: 520, damping: 18, delay });
}

/** A tiny horizontal shake for wrong taps. */
export function shake(el: Element): void {
  if (prefersReducedMotion()) {
    el.classList.add('is-wrong');
    setTimeout(() => el.classList.remove('is-wrong'), 400);
    return;
  }
  animate(el, { x: [0, -6, 6, -4, 4, 0] }, { duration: 0.32, ease: 'easeOut' });
}

/** Gentle press bounce for toggles (flags, chips). */
export function nudge(el: Element): void {
  if (prefersReducedMotion()) return;
  animate(el, { scale: [0.94, 1] }, { type: 'spring', stiffness: 600, damping: 20 });
}

/** Animate a number counting up in an element. */
export function countUp(el: HTMLElement, to: number, durationS = 0.9): void {
  if (prefersReducedMotion() || to === 0) {
    el.textContent = String(to);
    return;
  }
  animate(0, to, {
    duration: durationS,
    ease: [0.2, 0.8, 0.2, 1],
    onUpdate: (v) => (el.textContent = String(Math.round(v))),
  });
}

/** Confetti in the token palette (canvas can't read CSS vars, so resolve them first). */
export function celebrate(): void {
  if (prefersReducedMotion()) return;
  const colors = ['--coral', '--saffron', '--mint', '--iris', '--pink', '--mote']
    .map(cssVar)
    .filter(Boolean);
  const base = { colors, disableForReducedMotion: true, ticks: 220, scalar: 0.9 };
  confetti({ ...base, particleCount: 70, spread: 70, angle: 60, origin: { x: 0, y: 0.7 } });
  confetti({ ...base, particleCount: 70, spread: 70, angle: 120, origin: { x: 1, y: 0.7 } });
}
