import type { NightDef, RoomState } from '../core/types';
import type { Ctx } from './ctx';
import { h, svg } from './dom';
import { COPY } from './copy';
import { ICONS } from './icons';
import { renderGrid } from './grid';

/** "Night 1 · First Light" → { eyebrow: 'Night 1', title: 'First Light' } */
export function splitTitle(title: string): { eyebrow: string | null; title: string } {
  const i = title.indexOf(' · ');
  if (i < 0) return { eyebrow: null, title };
  return { eyebrow: title.slice(0, i), title: title.slice(i + 3) };
}

/** Display name of a night: the tutorial is always "Practice night", never "Night 0". */
export function nightName(night: NightDef): { eyebrow: string; title: string } {
  const t = splitTitle(night.title);
  if (night.id === 0) return { eyebrow: COPY.practice, title: t.title };
  return { eyebrow: t.eyebrow ?? night.title, title: t.title };
}

export const isMobile = () => typeof matchMedia === 'function' && matchMedia('(max-width: 719px)').matches;

export function nightHead(night: NightDef, extra?: HTMLElement | null): HTMLElement {
  const t = nightName(night);
  return h('header.screen-head', {},
    t.eyebrow ? h('p.eyebrow', { text: t.eyebrow }) : null,
    h('h1.screen-title', { text: t.title }),
    h('p.screen-intro', { text: night.intro }),
    extra ?? null,
  );
}

export function trustMeter(trust: number): HTMLElement {
  const n = Math.round(Math.max(0, Math.min(1, trust)) * 5);
  return h('div.trust', { role: 'img', 'aria-label': `${COPY.night.trust}: ${n} of 5` },
    h('span.trust-label', { text: COPY.night.trust }),
    h('span.trust-dots', {}, ...Array.from({ length: 5 }, (_, i) => h(`span.trust-dot${i < n ? '.is-on' : ''}` as 'span'))),
  );
}

export function showNight(ctx: Ctx, o: {
  night: NightDef; room: RoomState; tutorial: boolean;
  canFeed: boolean; onFeed: () => void; tip?: string; trust: number;
}): void {
  ctx.setNightLabel(nightName(o.night).eyebrow);
  const N = COPY.night;

  const tip = o.tip ? h('p.tip', {}, svg(ICONS.sparkle), h('span', { text: o.tip })) : null;
  const grid = renderGrid(o.room, { getObject: ctx.deps.getObject });

  const status = h('section.card.status', { 'aria-labelledby': 'status-title' },
    h('div.status-mote', {}, ctx.mote('sleep', 64, 'status-mote-img')),
    h('h2.status-title', { id: 'status-title', text: N.statusTitle }),
    h('p.status-body', { text: N.statusBody }),
    h('p.status-hint', {}, svg(ICONS.tabs), h('span', { text: N.statusHint })),
  );

  const extras = h('div.panel-extras', {});
  if (o.canFeed) {
    const feed = h('button.btn.btn--ghost', { type: 'button' }, svg(ICONS.crumb), h('span', { text: N.feed }));
    const help = h('p.panel-help', { text: N.feedHelp });
    feed.addEventListener('click', () => {
      ctx.sfx('tap');
      o.onFeed();
      feed.disabled = true;
      feed.replaceChildren(svg(ICONS.check), h('span', { text: N.fed }));
      feed.classList.add('is-done');
      help.remove();
    });
    extras.append(feed, help);
  }
  extras.append(trustMeter(o.trust));

  const screen = h('section.screen.night', {},
    nightHead(o.night, tip),
    h('div.stage.night-stage', {},
      h('div.stage-main', {}, grid.el, h('p.stage-caption', { text: N.memorise })),
      status,
      extras,
    ),
  );
  if (o.tutorial) screen.classList.add('is-tutorial');
  ctx.mount('night', screen);

  if (o.tutorial) {
    void ctx.coach.show({ anchor: 'tabbar', text: isMobile() ? COPY.coach.leaveMobile : COPY.coach.leave, step: 1, total: 4 });
  }
}
