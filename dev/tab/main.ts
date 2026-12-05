import '../../src/styles/tokens.css';
import type { MotePose } from '../../src/core/types';
import { createFavicon, createTitleTicker, moteDataUrl, POSES, watchVisibility } from '../../src/tab';

const grid = document.getElementById('grid')!;
const controls = document.getElementById('controls')!;
const log = document.getElementById('log')!;

const img = (pose: MotePose, size: number, frame: number) => {
  const el = document.createElement('img');
  el.src = moteDataUrl(pose, size, frame);
  el.width = size;
  el.height = size;
  el.alt = `${pose} frame ${frame}`;
  return el;
};

for (const pose of POSES) {
  const card = document.createElement('div');
  card.className = 'card';
  const h = document.createElement('h2');
  h.textContent = pose;
  card.append(h);

  const row = document.createElement('div');
  row.className = 'row';
  for (const size of [128, 32, 16]) {
    const frames = document.createElement('div');
    frames.className = 'frames';
    frames.append(img(pose, size, 0), img(pose, size, 1));
    row.append(frames);
  }
  // The real 16 px bitmap, magnified 4x without smoothing, to judge legibility.
  const zoom = document.createElement('div');
  zoom.className = 'frames';
  for (const f of [0, 1]) {
    const z = img(pose, 16, f);
    z.className = 'zoom';
    z.width = 64;
    z.height = 64;
    zoom.append(z);
  }
  row.append(zoom);
  card.append(row);

  const tabs = document.createElement('div');
  tabs.className = 'tabs';
  for (const dark of [false, true]) {
    const tab = document.createElement('div');
    tab.className = dark ? 'tab dark' : 'tab';
    tab.append(img(pose, 16, 0), document.createTextNode('*clink* · Tabbed'));
    tabs.append(tab);
  }
  card.append(tabs);
  grid.append(card);
}

// Live controls
const favicon = createFavicon();
const title = createTitleTicker('Tabbed');
let badge = 0;
let animating = false;
favicon.setPose('sleep');

const button = (label: string, onClick: () => void) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.addEventListener('click', onClick);
  controls.append(b);
};

for (const pose of POSES) button(`icon: ${pose}`, () => favicon.setPose(pose));
button('animate on/off', () => favicon.animate((animating = !animating)));
button('badge +1', () => favicon.setBadge(++badge));
button('badge clear', () => favicon.setBadge((badge = 0) || null));
button('title: play clues', () => {
  const start = Date.now();
  const clues = ['*clink*', '*shff shff*', '*nom*', '*tik*'];
  title.play((now) => `${clues[Math.floor((now - start) / 2000) % clues.length]} · Tabbed`, 500);
});
button('title: set', () => title.set('zzz · Tabbed'));
button('title: restore', () => title.restore());

watchVisibility({
  onHidden: (at) => (log.textContent += ` hidden@${at % 100000}`),
  onVisible: (at) => (log.textContent += ` visible@${at % 100000}`),
});
