import type { Ctx } from './ctx';
import { h, svg } from './dom';
import { COPY } from './copy';
import { ICONS } from './icons';

function illTabs(ctx: Ctx): HTMLElement {
  const fav = ctx.mote('sleep', 16, 'ill-fav');
  return h(
    'div.ill.ill--tabs',
    { 'aria-hidden': 'true' },
    h('div.ill-tabbar', {},
      h('span.ill-tab', {}, fav, h('span.ill-tab-text', { text: 'Tabbed' })),
      h('span.ill-tab.is-active', {}, h('span.ill-tab-dot'), h('span.ill-tab-text', { text: 'Elsewhere' })),
    ),
    h('span.ill-cursor', {}, svg(ICONS.arrowRight)),
  );
}

function illWake(ctx: Ctx): HTMLElement {
  return h('div.ill.ill--wake', { 'aria-hidden': 'true' }, ctx.mote('wake', 64, 'ill-mote'), h('span.ill-sound', { text: '*clink*' }));
}

function illFind(): HTMLElement {
  const cell = (fam: string, flagged = false) =>
    h(`span.ill-cell.fam-${fam}${flagged ? '.is-flagged' : ''}` as 'span', {}, flagged ? svg(ICONS.pin) : null);
  return h('div.ill.ill--find', { 'aria-hidden': 'true' },
    h('div.ill-grid', {}, cell('mint'), cell('coral', true), cell('saffron'), h('span.ill-cell.ill-cell--empty')),
  );
}

export function showLanding(ctx: Ctx, o: { hasProgress: boolean; nightLabel?: string }): Promise<'start' | 'continue' | 'reset'> {
  return new Promise((resolve) => {
    ctx.setNightLabel(null);
    const L = COPY.landing;
    const ills = [illTabs(ctx), illWake(ctx), illFind()];
    const steps = h('ol.steps', { 'aria-label': L.stepsLabel },
      ...L.steps.map((s, i) =>
        h('li.step', {},
          ills[i]!,
          h('div.step-copy', {},
            h('span.step-num', { text: String(i + 1) }),
            h('div', {}, h('h3.step-title', { text: s.title }), h('p.step-body', { text: s.body })),
          ),
        ),
      ),
    );

    const primary = h('button.btn.btn--primary.btn--lg', { type: 'button' },
      o.hasProgress ? L.continue(o.nightLabel) : L.start, svg(ICONS.arrowRight));
    primary.addEventListener('click', () => {
      ctx.sfx('tap');
      resolve(o.hasProgress ? 'continue' : 'start');
    });

    const actions = h('div.hero-actions', {}, primary);
    if (o.hasProgress) {
      const reset = h('button.btn.btn--text', { type: 'button', text: L.reset });
      let armed = false;
      reset.addEventListener('click', () => {
        if (!armed) {
          armed = true;
          reset.textContent = L.resetConfirm;
          reset.classList.add('is-danger');
          return;
        }
        ctx.sfx('tap');
        resolve('reset');
      });
      actions.append(reset);
    }

    const moteImg = ctx.mote('sleep', 128, 'hero-mote-img');
    const screen = h('section.screen.landing', {},
      h('div.hero', {},
        h('div.hero-mote', {}, h('span.hero-glow', { 'aria-hidden': 'true' }), moteImg),
        h('h1.wordmark.wordmark--hero', { text: COPY.brand }),
        h('p.hero-tagline', { text: COPY.tagline }),
      ),
      steps,
      actions,
    );
    ctx.mount('landing', screen);
  });
}
