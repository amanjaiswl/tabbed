import type { MotePose } from '../core/types';
import { drawMote, frameCount } from './sprites';

export interface Favicon {
  /** Redraw with this pose (keeps animating if animate(true)). */
  setPose(p: MotePose): void;
  /** Toggle 2-frame idle animation via setInterval (>= 500 ms; harmless if throttled). */
  animate(on: boolean): void;
  /** Small coral dot with a white number in the bottom-right corner; null hides it. */
  setBadge(n: number | null): void;
  /** Stop animating, remove our icon and put the page's original icon links back. */
  destroy(): void;
}

const SIZE = 32;
const FRAME_MS = 600;
// Canvas can't read CSS variables: these mirror --coral, white and --ink.
const BADGE_BG = '#FF6B5E';
const BADGE_FG = '#FFFFFF';
const BADGE_RING = '#1D1B24';

const iconLinks = () => Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]'));

export function createFavicon(): Favicon {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }

  const originals = iconLinks().map((l) => l.cloneNode(true) as HTMLLinkElement);
  let pose: MotePose = 'sleep';
  let frame = 0;
  let badge: number | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let lastUrl = '';

  const install = (href: string) => {
    // Firefox ignores href changes on an existing <link>: replace the element itself.
    iconLinks().forEach((l) => l.remove());
    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/png';
    link.href = href;
    document.head.appendChild(link);
  };

  const drawBadge = (c: CanvasRenderingContext2D, n: number) => {
    const text = n > 9 ? '9+' : String(Math.max(0, Math.floor(n)));
    const r = 8;
    const cx = SIZE - r;
    const cy = SIZE - r;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fillStyle = BADGE_RING;
    c.fill();
    c.beginPath();
    c.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
    c.fillStyle = BADGE_BG;
    c.fill();
    c.fillStyle = BADGE_FG;
    c.font = `bold ${text.length > 1 ? 9 : 12}px system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, cx, cy + 1);
  };

  const render = () => {
    if (!ctx) return;
    ctx.clearRect(0, 0, SIZE, SIZE);
    drawMote(ctx, pose, SIZE, frame);
    if (badge !== null) drawBadge(ctx, badge);
    const url = canvas.toDataURL('image/png');
    if (url === lastUrl) return;
    lastUrl = url;
    install(url);
  };

  const stopTimer = () => {
    if (timer !== null) clearInterval(timer);
    timer = null;
  };

  return {
    setPose(p) {
      if (p !== pose) frame = 0;
      pose = p;
      render();
    },
    animate(on) {
      stopTimer();
      if (!on) {
        if (frame !== 0) {
          frame = 0;
          render();
        }
        return;
      }
      timer = setInterval(() => {
        frame = (frame + 1) % frameCount(pose);
        render();
      }, FRAME_MS);
    },
    setBadge(n) {
      badge = n;
      render();
    },
    destroy() {
      stopTimer();
      if (!lastUrl) return;
      iconLinks().forEach((l) => l.remove());
      originals.forEach((l) => document.head.appendChild(l));
      lastUrl = '';
    },
  };
}
