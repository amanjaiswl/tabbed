// Tutorial coach-marks: one small dark card at a time, with an arrow, "OK" and "Skip".
// Desktop: anchored next to its target (beside the grid for tiles, so it never covers them).
// Phones (< 720 px): a fixed card at the bottom, above the investigate dock, without an arrow.
import { h, svg } from './dom';
import { COPY } from './copy';
import { TAB_ARROW_SVG } from './icons';

export type CoachAnchor = HTMLElement | 'tabbar';
export type CoachAnswer = 'ok' | 'skip' | 'closed';

export interface CoachStep {
  anchor: CoachAnchor;
  text: string;
  step: number;
  total: number;
  placement?: 'above' | 'below' | 'side';
  /** For placement 'side': the element to sit beside (e.g. the grid); the arrow points at the anchor. */
  sideOf?: HTMLElement;
  /** Element to highlight with a glowing ring while this step shows. */
  target?: HTMLElement;
}

const isMobile = () => typeof matchMedia === 'function' && matchMedia('(max-width: 719px)').matches;

export function createCoach(layer: HTMLElement) {
  let skipped = false;
  let seq = 0;
  let current: { el: HTMLElement; done: (a: CoachAnswer) => void; cleanup: () => void } | null = null;

  function hide(answer: CoachAnswer = 'closed') {
    if (!current) return;
    const c = current;
    current = null;
    c.cleanup();
    c.el.classList.add('is-leaving');
    setTimeout(() => c.el.remove(), 160);
    c.done(answer);
  }

  function show(s: CoachStep): Promise<CoachAnswer> {
    hide();
    if (skipped) return Promise.resolve('skip');
    return new Promise((resolve) => {
      const id = `coach-text-${++seq}`;
      const ok = h('button.coach-ok', { type: 'button', text: COPY.coach.ok });
      const skip = h('button.coach-skip', { type: 'button', text: COPY.coach.skip });
      const isTab = s.anchor === 'tabbar';
      const card = h('div.coach', { role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': id },
        h('p.coach-step', { text: COPY.coach.step(s.step, s.total) }),
        h('p.coach-text', { id, text: s.text }),
        h('div.coach-actions', {}, skip, ok),
        h('span.coach-arrow', { 'aria-hidden': 'true' }),
      );
      if (isTab) {
        card.classList.add('coach--tabbar', 'coach--below');
        card.append(h('div.coach-tabarrow', { 'aria-hidden': 'true' }, svg(TAB_ARROW_SVG)));
      }
      layer.append(card);
      s.target?.classList.add('is-coach-target');

      const place = () => {
        if (isTab || !(s.anchor instanceof HTMLElement)) return;
        card.classList.remove('coach--above', 'coach--below', 'coach--side', 'coach--dock');
        card.style.left = card.style.top = '';
        if (isMobile()) {
          card.classList.add('coach--dock');
          return;
        }
        const r = s.anchor.getBoundingClientRect();
        const cw = card.offsetWidth;
        const ch = card.offsetHeight;
        const margin = 16;
        if (s.placement === 'side' && s.sideOf) {
          const g = s.sideOf.getBoundingClientRect();
          const left = g.right + 20;
          const cy = r.top + r.height / 2;
          const top = Math.min(Math.max(margin, cy - ch / 2), window.innerHeight - ch - margin);
          card.classList.add('coach--side');
          card.style.left = `${left + window.scrollX}px`;
          card.style.top = `${top + window.scrollY}px`;
          card.style.setProperty('--arrow-y', `${Math.min(Math.max(20, cy - top), ch - 20)}px`);
          return;
        }
        const placement = s.placement === 'above' ? 'above' : 'below';
        card.classList.add(`coach--${placement}`);
        const cx = r.left + r.width / 2;
        const left = Math.min(Math.max(margin, cx - cw / 2), window.innerWidth - cw - margin);
        const top = placement === 'below' ? r.bottom + 14 : r.top - ch - 14;
        card.style.left = `${left + window.scrollX}px`;
        card.style.top = `${top + window.scrollY}px`;
        card.style.setProperty('--arrow-x', `${Math.min(Math.max(20, cx - left), cw - 20)}px`);
      };
      place();
      requestAnimationFrame(place);
      window.addEventListener('resize', place);
      ok.focus({ preventScroll: true });

      current = {
        el: card,
        done: resolve,
        cleanup: () => {
          window.removeEventListener('resize', place);
          s.target?.classList.remove('is-coach-target');
        },
      };
      ok.addEventListener('click', () => hide('ok'));
      skip.addEventListener('click', () => {
        skipped = true;
        hide('skip');
      });
    });
  }

  return {
    show,
    hide,
    get skipped() {
      return skipped;
    },
    reset() {
      skipped = false;
    },
  };
}

export type Coach = ReturnType<typeof createCoach>;
