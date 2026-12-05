// Tutorial coach-marks: one small dark card at a time, with an arrow, "OK" and "Skip".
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
  placement?: 'above' | 'below';
}

export function createCoach(layer: HTMLElement) {
  let skipped = false;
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
      const ok = h('button.coach-ok', { type: 'button', text: COPY.coach.ok });
      const skip = h('button.coach-skip', { type: 'button', text: COPY.coach.skip });
      const isTab = s.anchor === 'tabbar';
      const placement = isTab ? 'below' : (s.placement ?? 'below');
      const card = h(
        `div.coach.coach--${placement}` as 'div',
        { role: 'dialog', 'aria-label': 'Tip', 'aria-live': 'polite' },
        h('p.coach-step', { text: COPY.coach.step(s.step, s.total) }),
        h('p.coach-text', { text: s.text }),
        h('div.coach-actions', {}, skip, ok),
        h('span.coach-arrow', { 'aria-hidden': 'true' }),
      );
      if (isTab) {
        card.classList.add('coach--tabbar');
        card.append(h('div.coach-tabarrow', { 'aria-hidden': 'true' }, svg(TAB_ARROW_SVG)));
      }
      layer.append(card);

      const place = () => {
        if (isTab || !(s.anchor instanceof HTMLElement)) return;
        const r = s.anchor.getBoundingClientRect();
        const cw = card.offsetWidth;
        const ch = card.offsetHeight;
        const margin = 16;
        const cx = r.left + r.width / 2;
        let left = Math.min(Math.max(margin, cx - cw / 2), window.innerWidth - cw - margin);
        const top = placement === 'below' ? r.bottom + 14 : r.top - ch - 14;
        card.style.left = `${left + window.scrollX}px`;
        card.style.top = `${top + window.scrollY}px`;
        card.style.setProperty('--arrow-x', `${Math.min(Math.max(20, cx - left), cw - 20)}px`);
      };
      place();
      requestAnimationFrame(place);
      window.addEventListener('resize', place);

      current = {
        el: card,
        done: resolve,
        cleanup: () => {
          window.removeEventListener('resize', place);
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
