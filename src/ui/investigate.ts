import type { Guesses, MoteHide, NightDef, RoomState, Slot } from '../core/types';
import type { Ctx } from './ctx';
import { h, svg } from './dom';
import { COPY, SIDE_WORD, formatDuration } from './copy';
import { ICONS } from './icons';
import { renderGrid } from './grid';
import { nudge, shake, springPop } from './fx';
import { nightName } from './night';

type Mode = 'spot' | 'missing' | 'mote';
const MOTE_TRIES = 3;
const SIDES = ['top', 'right', 'bottom', 'left'] as const;

export interface InvestigateOpts {
  night: NightDef; before: RoomState; after: RoomState; hide: MoteHide;
  gift: { objectId: string; slot: number } | null;
  awayMs: number; tutorial: boolean; eventCount: number; sounds: string[];
}

export function investigate(ctx: Ctx, o: InvestigateOpts): Promise<Guesses> {
  return new Promise((resolve) => {
    const I = COPY.investigate;
    ctx.setNightLabel(nightName(o.night).eyebrow);

    const flags = new Set<number>();
    const missing = new Set<string>();
    let moteFound = false;
    let triesLeft = MOTE_TRIES;
    let hintsUsed = 0;
    let mode: Mode = 'spot';
    let finished = false;

    // ── Grid ────────────────────────────────────────────────────────────────
    const clue =
      o.hide.kind === 'behind' || o.hide.kind === 'empty' ? { slot: o.hide.slot, kind: o.hide.kind } : null;
    const grid = renderGrid(o.after, {
      getObject: ctx.deps.getObject,
      interactive: true,
      pressable: true,
      giftSlot: o.gift?.slot ?? null,
      clueSlot: clue,
      onTap: onTile,
    });

    // ── Counters ────────────────────────────────────────────────────────────
    const flaggedChip = h('span.stat-chip.stat-chip--flag', {}, svg(ICONS.pin), h('span', { text: I.flagged(0) }));
    const missingChip = h('span.stat-chip', {}, svg(ICONS.missing), h('span', { text: I.missingCount(0) }));
    const moteChip = h('span.stat-chip', {}, ctx.mote('peek', 16, 'stat-mote'), h('span', { text: I.triesLeft(MOTE_TRIES) }));
    const counters = h('div.stat-chips', { 'aria-live': 'polite' }, flaggedChip, missingChip, moteChip);

    const head = h('header.screen-head.inv-head', {},
      h('p.eyebrow', { text: `${I.away(formatDuration(o.awayMs))} · ${nightName(o.night).eyebrow}` }),
      h('h1.screen-title', { text: `${I.did(o.eventCount)}.` }),
      counters,
    );

    // ── Tools (segmented control) ───────────────────────────────────────────
    const toolDefs: Array<{ id: Mode; label: string; icon: string }> = [
      { id: 'spot', label: I.tools.spot, icon: ICONS.pin },
      { id: 'missing', label: I.tools.missing, icon: ICONS.missing },
      { id: 'mote', label: I.tools.mote, icon: ICONS.search },
    ];
    const toolBtns = new Map<Mode, HTMLButtonElement>();
    const segmented = h('div.segmented', { role: 'tablist', 'aria-label': 'Investigation tools' });
    for (const t of toolDefs) {
      const b = h('button.segmented-btn', {
        type: 'button', role: 'tab', id: `tool-${t.id}`, 'aria-controls': 'tool-panel',
      }, svg(t.icon), h('span', { text: t.label }));
      b.addEventListener('click', () => setMode(t.id));
      b.addEventListener('keydown', (e) => {
        const i = toolDefs.findIndex((d) => d.id === t.id);
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const next = toolDefs[(i + d + toolDefs.length) % toolDefs.length]!.id;
        setMode(next);
        toolBtns.get(next)!.focus();
      });
      toolBtns.set(t.id, b);
      segmented.append(b);
    }

    const toolHelp = h('p.tool-help');
    const toolBody = h('div.tool-body');
    const hintReveal = h('div.hint-reveal', { 'aria-live': 'polite' });
    const toolPanel = h('div.tool-panel', { id: 'tool-panel', role: 'tabpanel' }, toolHelp, hintReveal, toolBody);

    // Missing chips (objects that were on the shelf before; decoys never count)
    const beforeIds = o.before.slots.filter((s) => s.objectId && !s.fake).map((s) => s.objectId!);
    const uniqueIds = [...new Set(beforeIds)];
    const missingList = h('div.chips', { role: 'group', 'aria-label': I.tools.missing });
    for (const id of uniqueIds) {
      let def;
      try { def = ctx.deps.getObject(id); } catch { def = null; }
      const chip = h(`button.chip.fam-${def?.family ?? 'iris'}` as 'button', { type: 'button', 'aria-pressed': 'false' },
        h('span.chip-icon', {}, def ? h('img', { src: def.icon, alt: '', draggable: 'false' }) : null),
        h('span.chip-label', { text: def?.name ?? id }),
        h('span.chip-check', {}, svg(ICONS.check)),
      );
      chip.addEventListener('click', () => {
        const on = !missing.has(id);
        if (on) missing.add(id); else missing.delete(id);
        chip.setAttribute('aria-pressed', String(on));
        ctx.sfx(on ? 'flag' : 'unflag');
        nudge(chip);
        update();
        if (on) tutorialMissingPicked();
      });
      missingList.append(chip);
    }

    const moteStatus = h('div.mote-status', { 'aria-live': 'polite' });

    // Hint
    const hintBox = h('div.hint');
    const hintBtn = h('button.btn.btn--ghost.btn--sm', { type: 'button' }, svg(ICONS.ear), h('span', { text: I.hint }));
    hintBtn.title = I.hintCost;
    hintBtn.addEventListener('click', () => {
      if (hintsUsed > 0) return;
      hintsUsed += 1;
      ctx.sfx('open');
      const chips = o.sounds.length
        ? h('div.sound-chips', {}, ...o.sounds.map((s) => h('span.sound-chip', { text: s })))
        : h('p.panel-help', { text: I.noSounds });
      hintReveal.replaceChildren(h('p.hint-title', {}, svg(ICONS.ear), h('span', { text: I.hintUsed })), chips);
      hintReveal.querySelectorAll('.sound-chip').forEach((c, i) => springPop(c, 0.04 * i));
      hintBtn.disabled = true;
      hintBtn.replaceChildren(svg(ICONS.check), h('span', { text: I.hintTaken }));
      hintCost.remove();
    });
    const hintCost = h('span.hint-cost', { text: I.hintCost });
    hintBox.append(hintBtn, hintCost);

    const doneBtn = h('button.btn.btn--primary.btn--block', { type: 'button', text: I.done });
    doneBtn.addEventListener('click', finish);

    const dock = h('div.inv-dock', {}, segmented, h('div.panel-foot', {}, hintBox, doneBtn));
    const panel = h('aside.panel.inv-panel', {}, toolPanel, dock);

    const screen = h('section.screen.investigate', {}, head,
      h('div.stage', {}, h('div.stage-main', {}, grid.el), panel),
    );
    ctx.mount('investigate', screen);

    // The dock is a fixed bottom bar on phones: publish its height so content and coach-marks clear it.
    const ro = new ResizeObserver(() => ctx.root.style.setProperty('--dock-h', `${dock.offsetHeight}px`));
    ro.observe(dock);

    // ── Edge zones (Find the Mote) ──────────────────────────────────────────
    const edges = h('div.edges', { 'aria-hidden': 'true' });
    const edgeBtns = SIDES.map((side) => {
      const b = h(`button.edge.edge--${side}` as 'button', { type: 'button', 'aria-label': I.edge(SIDE_WORD[side]), tabindex: '-1' });
      b.addEventListener('click', () => onEdge(side, b));
      edges.append(b);
      return b;
    });
    if (o.hide.kind === 'edge') edges.append(h(`span.edge-clue.edge-clue--${o.hide.side}` as 'span'));
    ctx.overlay.append(edges);

    // ── Behaviour ───────────────────────────────────────────────────────────
    function setMode(m: Mode) {
      if (m !== mode) ctx.sfx('tap');
      mode = m;
      for (const [id, b] of toolBtns) {
        b.setAttribute('aria-selected', String(id === m));
        b.tabIndex = id === m ? 0 : -1;
      }
      toolPanel.setAttribute('aria-labelledby', `tool-${m}`);
      toolHelp.textContent = I.toolHelp[m];
      ctx.root.classList.toggle('is-mote-mode', m === 'mote');
      edges.setAttribute('aria-hidden', String(m !== 'mote'));
      for (const b of edgeBtns) b.tabIndex = m === 'mote' ? 0 : -1;
      grid.setPressable(m !== 'mote');
      toolBody.replaceChildren(...(m === 'missing' ? [missingList] : m === 'mote' ? [moteStatus] : []));
      if (m === 'missing') tutorialMissingPicked(true);
      if (m === 'mote') tutorialMoteOpened();
      update();
    }

    function update() {
      (flaggedChip.lastChild as HTMLElement).textContent = I.flagged(flags.size);
      flaggedChip.classList.toggle('is-on', flags.size > 0);
      (missingChip.lastChild as HTMLElement).textContent = I.missingCount(missing.size);
      missingChip.classList.toggle('is-on', missing.size > 0);
      (moteChip.lastChild as HTMLElement).textContent = moteFound ? I.moteFound.split('!')[0] + '!' : I.triesLeft(triesLeft);
      moteChip.classList.toggle('is-on', moteFound);
      moteStatus.replaceChildren(
        moteFound
          ? h('p.mote-status-text.is-found', {}, svg(ICONS.check), h('span', { text: I.moteFound }))
          : triesLeft <= 0
            ? h('p.mote-status-text', { text: I.moteLost })
            : h('div.tries', {},
                h('span.tries-dots', { 'aria-hidden': 'true' },
                  ...Array.from({ length: MOTE_TRIES }, (_, i) => h(`span.tries-dot${i < triesLeft ? '.is-on' : ''}` as 'span'))),
                h('span', { text: I.triesLeft(triesLeft) })),
      );
    }

    function onTile(slot: Slot, el: HTMLElement) {
      if (finished) return;
      if (mode === 'mote') return searchAt(el, hitsSlot(slot), slot);
      if (o.gift && slot.index === o.gift.slot) {
        ctx.toast(I.giftToast);
        nudge(el);
        return;
      }
      const on = !flags.has(slot.index);
      if (on) flags.add(slot.index); else flags.delete(slot.index);
      grid.setFlag(slot.index, on);
      ctx.sfx(on ? 'flag' : 'unflag');
      nudge(el);
      update();
    }

    function hitsSlot(slot: Slot): boolean {
      if (o.hide.kind === 'behind') return slot.index === o.hide.slot;
      if (o.hide.kind === 'empty') return slot.index === o.hide.slot;
      return false;
    }

    function onEdge(side: (typeof SIDES)[number], el: HTMLElement) {
      if (finished || mode !== 'mote') return;
      searchAt(el, o.hide.kind === 'edge' && o.hide.side === side, null);
    }

    function searchAt(el: HTMLElement, hit: boolean, slot: Slot | null) {
      if (moteFound || triesLeft <= 0) {
        nudge(el);
        return;
      }
      if (hit) {
        moteFound = true;
        ctx.sfx('found');
        reveal('alert', el, slot);
      } else {
        triesLeft -= 1;
        ctx.sfx('wrong');
        shake(el);
        if (triesLeft <= 0) revealTruth();
      }
      update();
    }

    function revealTruth() {
      if (o.hide.kind === 'edge') {
        const side = o.hide.side;
        reveal('peek', edgeBtns[SIDES.indexOf(side)]!, null);
      } else {
        reveal('peek', grid.tiles[o.hide.slot]!, o.after.slots[o.hide.slot] ?? null);
      }
    }

    function reveal(pose: 'alert' | 'peek', host: HTMLElement, slot: Slot | null) {
      const where = slot ? (slot.objectId ? 'behind' : 'empty') : 'edge';
      const img = ctx.mote(pose, 128, `mote-reveal mote-reveal--${where}`);
      img.alt = pose === 'alert' ? I.moteFound : I.moteLost;
      host.classList.add('has-mote');
      host.querySelector('.mote-clue')?.remove();
      if (where === 'edge') edges.querySelector('.edge-clue')?.remove();
      host.append(img);
      springPop(img);
    }

    function finish() {
      if (finished) return;
      finished = true;
      ctx.coach.hide();
      ro.disconnect();
      edges.remove();
      ctx.root.classList.remove('is-mote-mode');
      ctx.sfx('tap');
      resolve({ flaggedSlots: [...flags].sort((a, b) => a - b), missing: [...missing], moteFound, hintsUsed });
    }

    // ── Tutorial coach-marks ────────────────────────────────────────────────
    let coachStage = 0; // 0 none, 2 missing step showing, 3 mote step showing, 4 done
    function tutorialMissingPicked(openedOnly = false) {
      if (!o.tutorial || coachStage !== 2) return;
      if (openedOnly) return;
      showMoteStep();
    }
    function tutorialMoteOpened() {
      if (!o.tutorial || coachStage !== 3) return;
      coachStage = 4;
      ctx.coach.hide('ok');
    }
    function showMoteStep() {
      coachStage = 3;
      void ctx.coach.show({ anchor: toolBtns.get('mote')!, text: COPY.coach.mote, step: 3, total: 4 }).then((a) => {
        if (a === 'ok') coachStage = 4;
      });
    }

    setMode('spot');

    if (o.tutorial) {
      const goneSlot = o.before.slots.find((s) => s.objectId && !o.after.slots[s.index]?.objectId);
      const tile = goneSlot ? grid.tiles[goneSlot.index]! : null;
      coachStage = 2;
      requestAnimationFrame(() => {
        void ctx.coach.show(tile
          ? { anchor: tile, target: tile, placement: 'side', sideOf: grid.el, text: COPY.coach.missing, step: 2, total: 4 }
          : { anchor: toolBtns.get('missing')!, text: COPY.coach.missing, step: 2, total: 4 },
        ).then((a) => {
          if (a === 'ok' && coachStage === 2) showMoteStep();
        });
      });
    }
  });
}
