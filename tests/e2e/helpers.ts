import { expect, type Locator, type Page } from '@playwright/test';

export const SAVE_KEY = 'tabbed:save';

/**
 * Collects console errors and uncaught page errors for the whole test.
 * Call `assertClean()` at the end of the test.
 */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    // Firefox logs NS_BINDING_ABORTED (0x804B0002) for font downloads cancelled by our own reload/navigation.
    if (/downloadable font: download failed .*status=2152398850/.test(m.text())) return;
    errors.push(`console.error: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return {
    errors,
    assertClean() {
      expect(errors, 'no console errors / page errors').toEqual([]);
    },
  };
}

/**
 * Headless Chromium and Firefox do NOT change document.visibilityState when another page in the
 * same context is brought to front (verified: it stays 'visible'), so we simulate the transition:
 * shadow document.visibilityState / document.hidden with an own property and fire visibilitychange.
 */
export async function setHidden(page: Page, hidden: boolean) {
  await page.evaluate((h) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
}

/** Install the fake clock (must be called before goto) and open the app. */
export async function openApp(page: Page) {
  await page.clock.install();
  await page.goto('/');
  await expect(page.locator('#app[data-screen="landing"]')).toBeVisible();
}

export async function readSave(page: Page): Promise<any> {
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), SAVE_KEY);
}

/** Hide the tab, advance the fake clock second by second, collect the titles seen, then show. */
export async function awayFor(page: Page, seconds: number, opts: { show?: boolean } = {}): Promise<string[]> {
  await setHidden(page, true);
  const titles: string[] = [await page.title()];
  for (let i = 0; i < seconds; i++) {
    await page.clock.fastForward(1000);
    titles.push(await page.title());
  }
  if (opts.show !== false) await setHidden(page, false);
  return titles;
}

export async function startGame(page: Page) {
  await page.getByRole('button', { name: /^Start/ }).click();
  await expect(page.locator('#app[data-screen="night"]')).toBeVisible();
}

/** Dismiss visible coach-mark cards (tutorial) so they can't cover the grid. */
export async function dismissCoach(page: Page) {
  const ok = page.locator('.coach:not(.is-leaving) .coach-ok');
  for (let i = 0; i < 4 && (await ok.count()); i++) {
    await ok.first().click({ timeout: 2000 }).catch(() => {});
  }
}

/**
 * Click like a player: tutorial coach-marks can appear on delayed timers and cover the target,
 * so tap their OK first and retry.
 */
export async function clickPast(page: Page, target: Locator) {
  for (let i = 0; i < 6; i++) {
    await dismissCoach(page);
    try {
      await target.click({ timeout: 2500 });
      return;
    } catch {
      /* covered by a coach-mark that just appeared: retry */
    }
  }
  await target.click();
}

/**
 * Solve an investigate screen perfectly using the save (pending.before vs room = after) and the
 * DOM clue the UI renders for the Mote's hide spot.
 */
export async function solveInvestigate(page: Page) {
  await expect(page.locator('#app[data-screen="investigate"]')).toBeVisible();
  const save = await readSave(page);
  const before = save.pending.before;
  const after = save.room;
  const afterIds = new Set(after.slots.map((s: any) => s.objectId).filter(Boolean));
  const stolen: string[] = before.slots
    .filter((s: any) => s.objectId && !s.fake && !afterIds.has(s.objectId))
    .map((s: any) => s.label as string);
  const changedSlots: number[] = after.slots
    .filter((s: any, i: number) => JSON.stringify(s) !== JSON.stringify(before.slots[i]))
    .map((s: any) => s.index);

  // 1) flag the changed tiles (Spot changes mode is the default)
  for (const i of changedSlots) {
    await clickPast(page, page.locator(`.grid .tile[data-slot="${i}"]`));
    await expect(page.locator(`.grid .tile[data-slot="${i}"]`)).toHaveAttribute('aria-pressed', 'true');
  }

  // 2) What's missing?
  if (stolen.length) {
    await clickPast(page, page.getByRole('tab', { name: 'What’s missing?' }));
    for (const name of stolen) {
      const chip = page.locator('.chips .chip', { hasText: name });
      await clickPast(page, chip);
      await expect(chip).toHaveAttribute('aria-pressed', 'true');
    }
  }

  // 3) Find the Mote
  await clickPast(page, page.getByRole('tab', { name: 'Find the Mote' }));
  const clueTile = page.locator('.grid .tile:has(.mote-clue)');
  if (await clueTile.count()) {
    await clickPast(page, clueTile);
  } else {
    const side = await page.locator('.edge-clue').getAttribute('class').then((c) => /edge-clue--(\w+)/.exec(c ?? '')?.[1]);
    expect(side, 'the UI exposes the Mote hide spot (tile clue or edge clue)').toBeTruthy();
    await clickPast(page, page.locator(`.edge--${side}`));
  }
  await expect(page.locator('.mote-status-text.is-found')).toBeVisible();

  await clickPast(page, page.getByRole('button', { name: 'I’m done' }));
  await expect(page.locator('#app[data-screen="result"]')).toBeVisible();
  return { stolen, changedSlots };
}

export async function noHorizontalScroll(page: Page, what: string) {
  const { sw, cw } = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }));
  expect(sw, `${what}: scrollWidth ${sw} <= clientWidth ${cw}`).toBeLessThanOrEqual(cw);
}
