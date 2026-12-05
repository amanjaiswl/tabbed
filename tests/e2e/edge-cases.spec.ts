import { test, expect, type Page } from '@playwright/test';
import { awayFor, clickPast, dismissCoach, openApp, readSave, SAVE_KEY, solveInvestigate, startGame, watchErrors } from './helpers';

/** Put the player on a given night (tutorial done) and reload to the landing screen. */
async function seedNight(page: Page, nightIndex: number) {
  await page.evaluate(([k, n]) => {
    localStorage.setItem(k as string, JSON.stringify({
      version: 1, nightIndex: n, trust: 0, best: { 0: 1000 }, seenTips: [], tutorialDone: true,
      sound: true, room: null, pending: null,
    }));
  }, [SAVE_KEY, nightIndex] as const);
  await page.reload();
  await expect(page.locator('#app[data-screen="landing"]')).toBeVisible();
}

test('11. landing offers Continue after progress, and Start over needs a second tap', async ({ page }) => {
  const err = watchErrors(page);
  await openApp(page);
  await seedNight(page, 1);
  await expect(page.getByRole('button', { name: /^Continue · Night 1/ })).toBeVisible();
  const reset = page.getByRole('button', { name: 'Start over' });
  await reset.click();
  await expect(page.getByRole('button', { name: 'Tap again to erase your progress' })).toBeVisible();
  expect((await readSave(page)).nightIndex).toBe(1);
  await page.getByRole('button', { name: 'Tap again to erase your progress' }).click();
  await expect(page.locator('#app[data-screen="night"]')).toBeVisible();
  await expect(page.locator('.header-night')).toHaveText('Practice night');
  expect((await readSave(page)).nightIndex).toBe(0);
  err.assertClean();
});

test('12. night 1 plays end to end (crumb, away, investigate, result)', async ({ page }) => {
  const err = watchErrors(page);
  await openApp(page);
  await seedNight(page, 1);
  await page.getByRole('button', { name: /^Continue/ }).click();
  await expect(page.locator('#app[data-screen="night"]')).toBeVisible();
  await expect(page.locator('.tip')).toBeVisible();
  await page.getByRole('button', { name: 'Leave a crumb' }).click();
  await expect(page.getByRole('button', { name: /Crumb left/ })).toBeDisabled();
  await awayFor(page, 40, { show: false });
  expect((await readSave(page)).pending.fed).toBe(true);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await solveInvestigate(page);
  await expect(page.locator('.stars .star.is-on')).toHaveCount(3);
  await clickPast(page, page.getByRole('button', { name: 'Next night' }));
  await expect(page.locator('.header-night')).toHaveText('Night 2');
  err.assertClean();
});

// APP BUG #1: reloading during INVESTIGATE re-simulates the night with the *new* elapsed time
// (save.pending is only cleared after the result), so the night the player already saw changes
// (more events, different "You were away"). The outcome should be frozen at the moment of return.
test('13. reloading during investigate keeps the same night outcome', async ({ page }) => {
  const err = watchErrors(page);
  await openApp(page);
  await seedNight(page, 1);
  await page.getByRole('button', { name: /^Continue/ }).click();
  await dismissCoach(page);
  await awayFor(page, 9); // night 1: exactly one event has happened by 9 s
  await expect(page.locator('#app[data-screen="investigate"]')).toBeVisible();
  const firstHeading = await page.locator('h1.screen-title').textContent();
  const firstAway = await page.locator('.inv-head .eyebrow').textContent();
  expect(firstHeading).toBe('It did 1 thing.');

  await page.clock.fastForward(60_000); // the player looks around for a minute, then reloads
  await page.reload();
  await expect(page.locator('#app[data-screen="investigate"]')).toBeVisible();
  await expect(page.locator('h1.screen-title')).toHaveText(firstHeading!);
  await expect(page.locator('.inv-head .eyebrow')).toHaveText(firstAway!);
  err.assertClean();
});

test('14. reloading on the night screen (without leaving) does not start an investigation', async ({ page }) => {
  const err = watchErrors(page);
  await openApp(page);
  await startGame(page);
  await page.reload();
  // pagehide during reload counts as "hidden"; the instant return must be "too soon", never a scored night
  await expect(page.locator('#app[data-screen="night"], #app[data-screen="landing"]')).toBeVisible();
  await expect(page.locator('#app[data-screen="investigate"]')).toHaveCount(0);
  err.assertClean();
});

test('15. Skip tutorial hides the coach-marks for the rest of the tutorial', async ({ page }) => {
  const err = watchErrors(page);
  await openApp(page);
  await startGame(page);
  await page.getByRole('button', { name: 'Skip tutorial' }).click();
  await expect(page.locator('.coach:not(.is-leaving)')).toHaveCount(0);
  await awayFor(page, 12);
  await expect(page.locator('#app[data-screen="investigate"]')).toBeVisible();
  await page.waitForTimeout(300);
  await expect(page.locator('.coach:not(.is-leaving)')).toHaveCount(0);
  err.assertClean();
});

test('16. a 0-star tutorial still advances; a 0-star night 1 offers a replay and does not advance', async ({ page }) => {
  const err = watchErrors(page);
  await openApp(page);
  await startGame(page);
  await awayFor(page, 12);
  await expect(page.locator('#app[data-screen="investigate"]')).toBeVisible();
  await clickPast(page, page.getByRole('button', { name: 'I’m done' }));
  await expect(page.locator('#app[data-screen="result"]')).toBeVisible();
  await expect(page.locator('.stars')).toHaveAttribute('aria-label', '0 of 3 stars');
  // main.ts: the tutorial always counts as passed
  await clickPast(page, page.getByRole('button', { name: 'Next night' }));
  await expect(page.locator('.header-night')).toHaveText('Night 1');

  await awayFor(page, 40);
  await expect(page.locator('#app[data-screen="investigate"]')).toBeVisible();
  await clickPast(page, page.getByRole('button', { name: 'I’m done' }));
  await expect(page.locator('.stars')).toHaveAttribute('aria-label', '0 of 3 stars');
  await expect(page.getByRole('button', { name: 'Next night' })).toHaveCount(0);
  await clickPast(page, page.getByRole('button', { name: 'Play again' }));
  await expect(page.locator('#app[data-screen="night"]')).toBeVisible();
  await expect(page.locator('.header-night')).toHaveText('Night 1');
  expect((await readSave(page)).nightIndex).toBe(1);
  err.assertClean();
});
