import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { hotspot, isGold, misalignment, openApp, sampleIllustration } from './helpers';

/** Faza 2 + 3: spodnja stran in obrat, iskanje, filtri, stanje v URL, Koda, signalne poti, izvoz, specifikacije. */
test.use({ reducedMotion: 'reduce' });

/** Spajkalna točka headerja na spodnji strani (srebrn preliv), ne zlata ploščica in ne modra plošča. */
const isSolder = (c: { r: number; g: number; b: number }) =>
  Math.abs(c.r - c.b) < 40 && Math.abs(c.r - c.g) < 40 && c.r > 110;

test('flip shows the bottom side: B1 / B2 hotspots sit on the gold pads, headers are mirrored', async ({
  page,
}) => {
  const errors = await openApp(page);
  await page.getByTestId('flip').click();
  await expect(page.getByTestId('board-bottom')).toBeVisible();
  await expect(page.getByTestId('hotspots')).toHaveAttribute('data-side', 'bottom');
  await expect(page.getByTestId('view-bottom')).toHaveAttribute('aria-current', 'page');
  const ids = await page.$$eval('[data-pin]', (els) => els.map((e) => (e as HTMLElement).dataset.pin!));
  // 120 pinov B1 / B2 + zrcaljeni JDIGITAL (18), JANALOG (14), JSPI (6); JCTL in QWIIC spodaj nista.
  expect(ids).toHaveLength(120 + 38);
  expect(ids).not.toContain('JCTL-1');
  for (const id of ids) expect(await misalignment(page, id), id).toBeLessThan(0.5);
  for (const id of ['JMEDIA-1', 'JMEDIA-60', 'JMISC-1', 'JMISC-59', 'JMISC-30']) {
    const h = await hotspot(page, id);
    expect(isGold(await sampleIllustration(page, h.x, h.y)), id).toBe(true);
  }
  for (const id of ['D13', 'A0', 'JSPI-1']) {
    const h = await hotspot(page, id);
    expect(h.ux, id).toBeCloseTo(373 - (id === 'D13' ? 356.5 : id === 'A0' ? 17.5 : 214), 2);
    expect(isSolder(await sampleIllustration(page, h.x, h.y)), id).toBe(true);
  }
  await page.getByTestId('view-top').click();
  await expect(page.getByTestId('board-top')).toBeVisible();
  expect(errors).toEqual([]);
});

test('flip animation hides and disables the hotspot layer until it ends', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await openApp(page);
  await page.getByTestId('flip').click();
  await expect(page.getByTestId('flipper')).toBeVisible();
  expect(await page.locator('.layer').evaluate((el) => (el as HTMLElement).inert)).toBe(true);
  await expect(page.getByTestId('board-bottom')).toBeVisible({ timeout: 3000 });
  expect(await page.locator('.layer').evaluate((el) => (el as HTMLElement).inert)).toBe(false);
  await ctx.close();
});

test('search marks matching pins, lists both sides and a result on the other side flips the board', async ({
  page,
}) => {
  await openApp(page);
  const input = page.getByTestId('search');
  await input.fill('SPI');
  await expect(page.getByTestId('search-results')).toBeVisible();
  await expect(page.locator('#pin-D13')).toHaveClass(/match/);
  await expect(page.locator('#pin-A0')).not.toHaveClass(/match/);
  await input.fill('A0');
  await expect(page.locator('[data-hit^="pin-"]')).toHaveCount(1);
  await input.fill('stm32');
  await page.locator('[data-hit="part-stm32u585"]').click();
  await expect(page.getByTestId('board-bottom')).toBeVisible();
  await expect(page.getByTestId('details-name')).toHaveText('STM32U585');
  await expect(page).toHaveURL(/#part=stm32u585$/);
  // Tipkovnica: puščica dol in Enter izbereta zadetek.
  await input.fill('D13');
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(page.getByTestId('details-name')).toHaveText('D13');
});

test('category filters grey out the pins of a category and can be reset', async ({ page }) => {
  await openApp(page);
  const chip = page.locator('[data-category=digital]');
  await chip.click();
  await expect(chip).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#pin-D13')).toHaveClass(/dim/);
  await expect(page.locator('#pin-A2')).not.toHaveClass(/dim/);
  await page.getByTestId('filters-reset').click();
  await expect(page.locator('#pin-D13')).not.toHaveClass(/dim/);
});

test('URL hash opens the right pin or part (also on the bottom side) and follows the selection', async ({
  page,
}) => {
  await openApp(page, './#pin=JMISC-57');
  await expect(page.getByTestId('board-bottom')).toBeVisible();
  await expect(page.getByTestId('details-name')).toHaveText('+1V8');
  await page.locator('#tab-electrical').click();
  await expect(page.getByTestId('supply-direction')).toHaveCount(0);
  await expect(page.getByTestId('panel-electrical')).toContainText('IN');
  await page.locator('#pin-D13').click();
  await expect(page).toHaveURL(/#pin=D13&side=bottom$/);
  await page.evaluate(() => (location.hash = '#part=qrb2210'));
  await expect(page.getByTestId('board-top')).toBeVisible();
  await expect(page.getByTestId('details-name')).toHaveText('QRB2210');
  await page.evaluate(() => (location.hash = '#side=bottom'));
  await expect(page.getByTestId('board-bottom')).toBeVisible();
});

test('voltage warnings on the bottom side: 1.8 V for MIPI and SoC GPIO, unconfirmed 5 V for audio', async ({
  page,
}) => {
  await openApp(page, './#pin=JMEDIA-3');
  await expect(page.getByTestId('warn-1v8')).toBeVisible();
  await page.evaluate(() => (location.hash = '#pin=JMISC-36'));
  await expect(page.getByTestId('details-name')).toHaveText('HPH_L');
  await expect(page.getByTestId('warn-5v-unknown')).toBeVisible();
  await page.evaluate(() => (location.hash = '#pin=JMISC-1'));
  await expect(page.getByTestId('warn-5v-unknown')).toBeVisible();
  await expect(page.getByTestId('voltage-badge')).toContainText('3,3 V');
});

test('Code tab shows an official App Lab excerpt with its source; parts without an example hide it', async ({
  page,
}) => {
  await openApp(page, './#part=rgb-led-3');
  await page.locator('#tab-code').click();
  const ex = page.getByTestId('code-example');
  await expect(ex).toContainText('Blink LED from Python');
  await expect(ex.locator('pre').first()).toContainText('LED_BUILTIN');
  await expect(ex.locator('pre')).toHaveCount(2);
  const links = await ex.locator('a').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
  for (const href of links)
    expect(href).toMatch(/^https:\/\/github\.com\/arduino\/app-bricks-examples\/(tree|blob)\/[0-9a-f]{40}\//);
  await expect(ex).toContainText('MPL-2.0');
  await page.evaluate(() => (location.hash = '#pin=D13'));
  await expect(page.locator('#tab-code')).toHaveCount(0);
  await page.evaluate(() => (location.hash = '#part=pm4125'));
  await expect(page.locator('#tab-code')).toHaveCount(0);
});

test('signal paths: the band lists datasheet paths, the chosen one outlines its parts with arrows', async ({
  page,
}) => {
  await openApp(page);
  await page.getByTestId('toggle-paths').click();
  await expect(page.getByTestId('path-band')).toBeVisible();
  await page.locator('[data-path=display-usbc]').click();
  const details = page.getByTestId('details');
  await expect(details).toHaveAttribute('data-kind', 'path');
  await expect(page.getByTestId('focus-members')).toContainText('ANX7625');
  for (const id of ['qrb2210', 'anx7625', 'usb-c'])
    await expect(page.locator(`#part-${id}`)).toHaveClass(/on-path/);
  await expect(page.locator('#part-lpddr4x')).not.toHaveClass(/on-path/);
  await expect(page.getByTestId('path-layer').locator('line.arrow')).toHaveCount(2);
  // Pot čez obe strani: del na drugi strani je označen, klik nanj obrne ploščo.
  await page.locator('[data-path=bridge]').click();
  const step = page.getByTestId('focus-members').getByRole('button', { name: /STM32U585/ });
  await expect(step).toContainText('(spodaj)');
  await step.click();
  await expect(page.getByTestId('board-bottom')).toBeVisible();
  await expect(page.locator('#part-stm32u585')).toHaveClass(/on-path/);
  // Del pokaže svoje poti v zavihku Povezano.
  await page.locator('#tab-related').click();
  await expect(page.getByTestId('part-paths')).toContainText('Bridge');
});

test('export downloads a PNG of the shown side; quick specs show both versions', async ({ page }) => {
  await openApp(page, './#pin=D13');
  await page.getByTestId('export').click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('export-png').click(),
  ]);
  expect(download.suggestedFilename()).toBe('uno-q-top-D13.png');
  const path = await download.path();
  const size = (await import('node:fs')).statSync(path).size;
  expect(size).toBeGreaterThan(50_000);
  const variants = page.getByTestId('variants');
  await expect(variants).toContainText('ABX00162');
  await expect(variants).toContainText('32 GB');
});

test('bottom side with an open search, paths and code passes axe (WCAG 2.1 AA)', async ({ page }) => {
  await openApp(page, './#part=stm32u585');
  await page.locator('#tab-code').click();
  await page.getByTestId('toggle-paths').click();
  await page.locator('[data-path=bridge]').click();
  await page.getByTestId('search').fill('I²C');
  await expect(page.getByTestId('search-results')).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}× – ${v.help}`)).toEqual([]);
});
