// Tabbed UI: createUI(root, deps) → screens. Fonts and styles are imported here so main.ts only needs createUI.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource-variable/fraunces/opsz-italic.css';
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/components.css';

import type { Guesses, MotePose } from '../core/types';
import type { Ctx, UIDeps } from './ctx';
import { h, svg } from './dom';
import { COPY } from './copy';
import { ICONS } from './icons';
import { createCoach } from './coach';
import { createRules } from './rules';
import { showLanding } from './landing';
import { showNight } from './night';
import { investigate, type InvestigateOpts } from './investigate';
import { showResult, type ResultOpts } from './result';

export type { UIDeps } from './ctx';
export { COPY } from './copy';

export interface UI {
  showLanding(o: { hasProgress: boolean; nightLabel?: string }): Promise<'start' | 'continue' | 'reset'>;
  showNight(o: Parameters<typeof showNight>[1]): void;
  showTooSoon(o: { awayMs: number; minAwayMs: number }): void;
  investigate(o: InvestigateOpts): Promise<Guesses>;
  showResult(o: ResultOpts): Promise<'next' | 'retry' | 'menu'>;
  openRules(): void;
  setSound(on: boolean, onToggle: (on: boolean) => void): void;
}

export function createUI(root: HTMLElement, deps: UIDeps): UI {
  root.classList.add('app');
  root.replaceChildren();

  // ── Header ────────────────────────────────────────────────────────────────
  const nightLabel = h('span.header-night', { 'aria-live': 'polite' });
  const helpBtn = h('button.icon-btn', { type: 'button', 'aria-label': COPY.header.rules, title: COPY.header.rules }, svg(ICONS.help));
  const soundBtn = h('button.icon-btn', { type: 'button' });
  let soundOn = true;
  let onSoundToggle: ((on: boolean) => void) | null = null;
  const paintSound = () => {
    soundBtn.replaceChildren(svg(soundOn ? ICONS.soundOn : ICONS.soundOff));
    const label = soundOn ? COPY.header.soundOn : COPY.header.soundOff;
    soundBtn.setAttribute('aria-label', 'Sound');
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    soundBtn.title = label;
  };
  paintSound();
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    paintSound();
    onSoundToggle?.(soundOn);
    if (soundOn) deps.sfx('tap');
  });

  const header = h('header.app-header', {},
    h('div.app-header-inner', {},
      h('div.header-brand', {}, h('span.wordmark.wordmark--sm', { text: COPY.brand }), nightLabel),
      h('div.header-actions', {}, helpBtn, soundBtn),
    ),
  );
  const notice = h('p.mobile-notice', {}, svg(ICONS.tabs), h('span', { text: COPY.mobileNotice }));
  const main = h('main.app-main', { id: 'main', tabindex: '-1' });
  const overlay = h('div.overlay');
  const toasts = h('div.toasts', { role: 'status', 'aria-live': 'polite' });
  root.append(header, notice, main, overlay, toasts);

  const coach = createCoach(overlay);

  function toast(text: string, ms = 3200) {
    const t = h('div.toast', { text });
    toasts.replaceChildren(t);
    setTimeout(() => {
      t.classList.add('is-leaving');
      setTimeout(() => t.remove(), 220);
    }, ms);
  }

  function mote(pose: MotePose, size: number, cls = ''): HTMLImageElement {
    let src = '';
    try { src = deps.moteDataUrl(pose, size); } catch { /* sprite module unavailable */ }
    const img = h('img.mote-sprite', { src, alt: '', width: size, height: size, draggable: 'false' });
    if (cls) img.classList.add(...cls.split(' ').filter(Boolean));
    return img;
  }

  const base: Omit<Ctx, 'openRules'> = {
    deps, root, main, overlay, coach, toast, mote,
    sfx: (n) => { try { deps.sfx(n); } catch { /* audio is optional */ } },
    setNightLabel(label) {
      nightLabel.textContent = label ?? '';
      nightLabel.hidden = !label;
    },
    mount(screen, content) {
      coach.hide();
      overlay.querySelectorAll('.edges').forEach((e) => e.remove());
      root.classList.remove('is-mote-mode');
      root.style.removeProperty('--dock-h');
      root.dataset.screen = screen;
      main.replaceChildren(content);
      window.scrollTo({ top: 0 });
    },
  };
  const rules = createRules(base);
  const ctx: Ctx = { ...base, openRules: rules.open };
  helpBtn.addEventListener('click', () => rules.open());

  return {
    showLanding: (o) => showLanding(ctx, o),
    showNight: (o) => showNight(ctx, o),
    showTooSoon: (o) => {
      ctx.sfx('wrong');
      toast(COPY.tooSoon(o.minAwayMs));
    },
    investigate: (o) => investigate(ctx, o),
    showResult: (o) => showResult(ctx, o),
    openRules: () => rules.open(),
    setSound(on, onToggle) {
      soundOn = on;
      onSoundToggle = onToggle;
      paintSound();
    },
  };
}
