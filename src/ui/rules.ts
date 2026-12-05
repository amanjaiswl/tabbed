import type { MotePose } from '../core/types';
import type { Ctx } from './ctx';
import { h, svg } from './dom';
import { COPY } from './copy';
import { ICONS } from './icons';

type Art = { icon: string; fam: string } | { pose: MotePose };
const ART: Art[] = [
  { icon: ICONS.tabs, fam: 'iris' },
  { pose: 'peek' },
  { icon: ICONS.pin, fam: 'coral' },
  { pose: 'carry' },
  { pose: 'alert' },
];

/** A modal sheet (native <dialog>: focus-trapped, Esc closes, aria-modal). Bottom sheet on phones. */
export function createRules(ctx: Omit<Ctx, 'openRules'>) {
  let dlg: HTMLDialogElement | null = null;

  function build(): HTMLDialogElement {
    const R = COPY.rules;
    const close = h('button.icon-btn.sheet-close', { type: 'button', 'aria-label': R.closeLabel }, svg(ICONS.close));
    const ok = h('button.btn.btn--primary.btn--block', { type: 'button', text: R.close });
    const list = h('ol.rules', {}, ...R.items.map((text, i) => {
      const a = ART[i]!;
      const art = 'pose' in a
        ? h('span.rule-art.rule-art--mote', {}, ctx.mote(a.pose, 64, 'rule-mote'))
        : h(`span.rule-art.fam-${a.fam}` as 'span', {}, svg(a.icon));
      return h('li.rule', {}, art, h('span.rule-num', { text: String(i + 1) }), h('p.rule-text', { text }));
    }));
    const d = h('dialog.sheet', { 'aria-labelledby': 'rules-title', 'aria-modal': 'true' },
      h('div.sheet-inner', {},
        h('div.sheet-grip', { 'aria-hidden': 'true' }),
        h('header.sheet-head', {}, h('h2.sheet-title', { id: 'rules-title', text: R.title }), close),
        list,
        ok,
      ),
    );
    const shut = () => closeSheet();
    close.addEventListener('click', shut);
    ok.addEventListener('click', shut);
    d.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
    d.addEventListener('click', (e) => { if (e.target === d) shut(); }); // backdrop click
    ctx.root.append(d);
    return d;
  }

  function closeSheet() {
    if (!dlg?.open) return;
    const d = dlg;
    ctx.sfx('close');
    d.classList.add('is-closing');
    setTimeout(() => { d.classList.remove('is-closing'); d.close(); }, 180);
  }

  return {
    open() {
      dlg ??= build();
      if (dlg.open) return;
      ctx.sfx('open');
      dlg.showModal();
    },
    close: closeSheet,
  };
}
