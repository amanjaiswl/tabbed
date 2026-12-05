import type { Change, Guesses, NightDef, NightResult, RoomState } from '../core/types';
import type { Ctx } from './ctx';
import { h, svg } from './dom';
import { COPY, VERB_WORD } from './copy';
import { ICONS, STAR_SVG } from './icons';
import { renderGrid, type TileMark } from './grid';
import { celebrate, countUp, springPop } from './fx';
import { prefersReducedMotion } from './dom';
import { nightName } from './night';

export interface ResultOpts {
  night: NightDef; result: NightResult; guesses: Guesses; before: RoomState; after: RoomState;
  changes: Change[]; missing: string[]; log: string[]; story?: string; hasNext: boolean;
}

export function showResult(ctx: Ctx, o: ResultOpts): Promise<'next' | 'retry' | 'menu'> {
  return new Promise((resolve) => {
    const R = COPY.result;
    const r = o.result;
    const t = nightName(o.night);
    ctx.setNightLabel(t.eyebrow);

    // ── Hero: stars, score, stats, action ──────────────────────────────────
    const stars = h('div.stars', { role: 'img', 'aria-label': R.stars(r.stars) },
      ...[0, 1, 2].map((i) => h(`span.star${i < r.stars ? '.is-on' : ''}` as 'span', { html: STAR_SVG })),
    );
    const scoreNum = h('span.score-num', { text: '0' });
    const score = h('p.score', { 'aria-label': `${R.scoreLabel}: ${r.score}` },
      scoreNum, h('span.score-of', { text: '/1000', 'aria-hidden': 'true' }));

    const totalChanges = r.correctFlags + r.missedFlags;
    const stat = (text: string, good: boolean) =>
      h(`li.stat${good ? '.is-good' : ''}` as 'li', {}, good ? svg(ICONS.check) : null, h('span', { text }));
    const stats = h('ul.stats', {},
      stat(R.spotted(r.correctFlags, totalChanges), r.missedFlags === 0 && totalChanges > 0),
      r.missingTotal > 0 || r.missingWrong > 0 ? stat(R.missing(r.missingCorrect, r.missingTotal), r.missingCorrect === r.missingTotal && r.missingWrong === 0) : null,
      stat(R.mote(r.moteFound), r.moteFound),
      r.falseFlags > 0 ? h('li.stat.is-warn', {}, h('span', { text: R.falseFlags(r.falseFlags) })) : null,
    );

    const primary = h('button.btn.btn--primary.btn--lg', { type: 'button' },
      o.hasNext ? R.next : R.again, svg(o.hasNext ? ICONS.arrowRight : ICONS.replay));
    primary.addEventListener('click', () => { ctx.sfx('tap'); done(o.hasNext ? 'next' : 'retry'); });
    const secondary = h('div.result-secondary', {});
    if (o.hasNext) {
      const retry = h('button.btn.btn--text', { type: 'button', text: R.retry });
      retry.addEventListener('click', () => done('retry'));
      secondary.append(retry);
    }
    const menu = h('button.btn.btn--text', { type: 'button', text: R.menu });
    menu.addEventListener('click', () => done('menu'));
    secondary.append(menu);

    const hero = h('div.result-hero', {},
      h('p.eyebrow', { text: r.perfect ? `${t.eyebrow} · ${R.perfect}` : t.eyebrow }),
      stars,
      score,
      h('h1.result-headline', { text: R.headline(r.stars) }),
      stats,
      h('div.hero-actions', {}, primary, secondary),
    );

    // ── Compare: before / after ─────────────────────────────────────────────
    const notes = new Map<number, string>();
    for (const c of o.changes) notes.set(c.slot, c.verbs.map((v) => VERB_WORD[v]).join(' + '));
    const flagged = new Set(o.guesses?.flaggedSlots ?? []);
    const marks = new Map<number, TileMark>();
    for (const c of o.changes) marks.set(c.slot, flagged.has(c.slot) ? 'hit' : 'missed');
    for (const f of flagged) if (!notes.has(f)) marks.set(f, 'false');
    const legendItem = (k: TileMark, text: string) =>
      marks.size && [...marks.values()].includes(k) ? h(`li.legend-item.legend-item--${k}` as 'li', {}, h('span.legend-swatch', { 'aria-hidden': 'true' }), text) : null;
    const legend = h('ul.legend', {},
      legendItem('hit', R.legendHit), legendItem('missed', R.legendMissed), legendItem('false', R.legendFalse));
    const gridHost = h('div.compare-grid');
    const seg = h('div.segmented.segmented--sm', { role: 'group', 'aria-label': R.compareLabel });
    const views = { before: o.before, after: o.after } as const;
    let view: keyof typeof views = 'after';
    const btns = (['before', 'after'] as const).map((k) => {
      const b = h('button.segmented-btn', { type: 'button', text: R[k] });
      b.addEventListener('click', () => { view = k; ctx.sfx('tap'); paint(); });
      seg.append(b);
      return [k, b] as const;
    });
    function paint() {
      for (const [k, b] of btns) b.setAttribute('aria-pressed', String(k === view));
      gridHost.replaceChildren(renderGrid(views[view], {
        getObject: ctx.deps.getObject, highlights: notes, marks, compact: true,
        label: `${R.compareLabel}: ${R[view]}`,
      }).el);
    }
    paint();

    // ── Log + story ─────────────────────────────────────────────────────────
    const logTitle = h('h2.section-title', { text: R.logTitle });
    const log = h('ol.log', {}, ...o.log.map((line) => {
      const m = /^(\*[^*]+\*)\s*(.*)$/.exec(line);
      return h('li.log-item', {},
        m ? h('span.log-sound', { text: m[1]! }) : null,
        h('span.log-text', { text: m ? m[2]! : line }));
    }));

    const body = h('div.result-body', {},
      h('section.card.compare', {}, h('div.compare-head', {}, h('h2.section-title', { text: R.compareLabel }), seg), gridHost, legend),
      h('section.card.log-card', {}, logTitle, log,
        o.story ? h('blockquote.story', {}, h('p', { text: o.story })) : null),
    );

    ctx.mount('result', h('section.screen.result', {}, hero, body));

    // ── Delight ────────────────────────────────────────────────────────────
    ctx.sfx(r.perfect ? 'perfect' : 'success');
    stars.querySelectorAll('.star').forEach((s, i) => {
      const delay = 0.15 + i * 0.16;
      springPop(s, delay);
      if (i < r.stars && !prefersReducedMotion()) setTimeout(() => ctx.sfx('tap'), delay * 1000);
    });
    stats.querySelectorAll('.stat').forEach((s, i) => springPop(s, 0.55 + i * 0.07));
    countUp(scoreNum, r.score);
    if (r.perfect) setTimeout(celebrate, 450);

    if (o.night.id === 0) {
      const logCard = logTitle.parentElement!;
      setTimeout(() => {
        logCard.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        setTimeout(() => void ctx.coach.show({ anchor: logCard, text: COPY.coach.sounds, step: 4, total: 4, placement: 'below' }), 450);
      }, 700);
    }

    function done(v: 'next' | 'retry' | 'menu') {
      ctx.coach.hide();
      resolve(v);
    }
  });
}
