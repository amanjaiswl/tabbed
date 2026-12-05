import { test, expect } from '@playwright/test';
import {
  awayFor, clickPast, noHorizontalScroll, openApp, readSave, setHidden, solveInvestigate, startGame, watchErrors,
} from './helpers';

// Every test starts in a fresh browser context, so localStorage is empty.

test('1. landing renders the pitch and a Start button', async ({ page }) => {
  const err = watchErrors(page);
  await openApp(page);
  await expect(page.locator('h1.wordmark')).toHaveText('Tabbed');
  await expect(page.locator('.hero-tagline')).toHaveText('Something lives in this tab. It only moves when you’re not looking.');
  await expect(page.locator('ol.steps li')).toHaveCount(3);
  await expect(page.getByRole('button', { name: /^Start/ })).toBeVisible();
  await expect(page).toHaveTitle('Tabbed');
  err.assertClean();
});

test('2. tutorial night 0: leave, title clue, investigate, result, next night', async ({ page }) => {
  const err = watchErrors(page);
  await openApp(page);
  await startGame(page);

  // coach-mark step 1
  const coach = page.locator('.coach').first();
  await expect(coach).toBeVisible();
  await expect(coach.locator('.coach-step')).toHaveText('1 of 4');
  await expect(coach.locator('.coach-text')).toHaveText('Switch to another tab for 10 seconds. Something will wake up.');
  await expect(page).toHaveTitle(/zzz/);

  const titles = await awayFor(page, 12, { show: false });
  expect(titles.some((t) => t.includes('*')), `a *sound* clue appeared in the title while hidden: ${JSON.stringify(titles)}`).toBe(true);
  const save = await readSave(page);
  expect(save.pending, 'pending saved on hide').toBeTruthy();
  await setHidden(page, false);

  await expect(page.locator('#app[data-screen="investigate"]')).toBeVisible();
  await expect(page.locator('h1.screen-title')).toHaveText('It did 1 thing.');
  // tutorial step 2 coach-mark
  await expect(page.locator('.coach:not(.is-leaving) .coach-step')).toHaveText('2 of 4');

  const { stolen, changedSlots } = await solveInvestigate(page);
  expect(stolen).toHaveLength(1);
  expect(changedSlots).toHaveLength(1);

  // result
  await expect(page.locator('.stars')).toHaveAttribute('aria-label', '3 of 3 stars');
  await expect(page.locator('.stars .star.is-on')).toHaveCount(3);
  await expect(page.getByRole('heading', { name: 'What really happened' })).toBeVisible();
  await expect(page.locator('ol.log li')).toHaveCount(1);
  await expect(page.locator('ol.log li')).toContainText(stolen[0]!);
  await expect(page).toHaveTitle(/★★★/);

  await clickPast(page, page.getByRole('button', { name: 'Next night' }));
  await expect(page.locator('#app[data-screen="night"]')).toBeVisible();
  await expect(page.locator('.header-night')).toHaveText('Night 1');
  await expect(page.locator('.screen-head .eyebrow')).toHaveText('Night 1');
  expect((await readSave(page)).nightIndex).toBe(1);
  err.assertClean();
});

test('3. too soon: a short absence shows a toast and stays on the night screen', async ({ page }) => {
  const err = watchErrors(page);
  await openApp(page);
  await startGame(page);
  await awayFor(page, 2);
  await expect(page.locator('.toast')).toHaveText('It barely stirred. Stay away at least 5 s.');
  await expect(page.locator('#app[data-screen="night"]')).toBeVisible();
  await expect(page.locator('#app[data-screen="investigate"]')).toHaveCount(0);
  expect((await readSave(page)).pending).toBeNull();
  err.assertClean();
});

test('4. persistence: reloading while away resolves the night on load', async ({ page }) => {
  const err = watchErrors(page);
  await openApp(page);
  await startGame(page);
  await awayFor(page, 12, { show: false });
  expect((await readSave(page)).pending).toBeTruthy();
  await page.reload();
  await expect(page.locator('#app[data-screen="investigate"]')).toBeVisible();
  await expect(page.locator('h1.screen-title')).toHaveText('It did 1 thing.');
  await solveInvestigate(page);
  err.assertClean();
});

test('5. rules sheet opens from "?", closes with Esc, focus returns', async ({ page }) => {
  const err = watchErrors(page);
  await openApp(page);
  const help = page.getByRole('button', { name: 'How to play' });
  await help.click();
  const dialog = page.getByRole('dialog', { name: 'How to play' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('li.rule')).toHaveCount(5);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(help).toBeFocused();
  err.assertClean();
});

test('6. sound toggle flips aria-pressed and persists after reload', async ({ page }) => {
  const err = watchErrors(page);
  await openApp(page);
  const sound = page.getByRole('button', { name: 'Sound' });
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  expect((await readSave(page)).sound).toBe(false);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Sound' })).toHaveAttribute('aria-pressed', 'false');
  err.assertClean();
});

test('7. keyboard only: Tab to Start, Enter, flag a tile with Space', async ({ page }) => {
  const err = watchErrors(page);
  await openApp(page);
  let found = false;
  for (let i = 0; i < 10 && !found; i++) {
    await page.keyboard.press('Tab');
    found = await page.evaluate(() => /^Start/.test(document.activeElement?.textContent?.trim() ?? ''));
  }
  expect(found, 'Start is reachable with Tab').toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.locator('#app[data-screen="night"]')).toBeVisible();

  await awayFor(page, 12);
  await expect(page.locator('#app[data-screen="investigate"]')).toBeVisible();

  // Tab until a grid tile has focus, then Space flags it.
  let onTile = false;
  for (let i = 0; i < 30 && !onTile; i++) {
    await page.keyboard.press('Tab');
    onTile = await page.evaluate(() => !!document.activeElement?.matches('.grid .tile'));
  }
  expect(onTile, 'a tile is reachable with Tab').toBe(true);
  const slot = await page.evaluate(() => (document.activeElement as HTMLElement).dataset.slot);
  await page.keyboard.press('Space');
  await expect(page.locator(`.grid .tile[data-slot="${slot}"]`)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.stat-chip--flag')).toContainText('Flagged 1');
  err.assertClean();
});

test.describe('8. mobile 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test('no horizontal scroll on landing, night and investigate', async ({ page }) => {
    const err = watchErrors(page);
    await openApp(page);
    await noHorizontalScroll(page, 'landing');
    await expect(page.locator('.mobile-notice')).toBeVisible();
    await startGame(page);
    await noHorizontalScroll(page, 'night');
    await awayFor(page, 12);
    await expect(page.locator('#app[data-screen="investigate"]')).toBeVisible();
    await noHorizontalScroll(page, 'investigate');
    // On a 390 px screen the step-2 coach card sits on top of the tool tabs; tap OK like a player would.
    await clickPast(page, page.getByRole('tab', { name: 'Find the Mote' }));
    await noHorizontalScroll(page, 'investigate (mote mode)');
    err.assertClean();
  });
});

test.describe('9. reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('the full tutorial flow still completes', async ({ page }) => {
    const err = watchErrors(page);
    await openApp(page);
    await startGame(page);
    await awayFor(page, 12);
    await solveInvestigate(page);
    await expect(page.locator('.stars .star.is-on')).toHaveCount(3);
    await clickPast(page, page.getByRole('button', { name: 'Next night' }));
    await expect(page.locator('.header-night')).toHaveText('Night 1');
    err.assertClean();
  });
});

test('10. favicon is a single data: URL <link rel=icon> after start', async ({ page }) => {
  const err = watchErrors(page);
  await openApp(page);
  await startGame(page);
  const icons = page.locator('link[rel~="icon"]');
  await expect(icons).toHaveCount(1);
  expect(await icons.getAttribute('href')).toMatch(/^data:image\/png/);
  // still exactly one after the favicon animates and while away
  await awayFor(page, 6, { show: false });
  await expect(icons).toHaveCount(1);
  expect(await icons.getAttribute('href')).toMatch(/^data:/);
  err.assertClean();
});
