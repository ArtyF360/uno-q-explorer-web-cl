import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function open(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`));
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  return errors;
}

test.beforeEach(async ({ context }) => {
  await context.clearCookies();
});

test('loads without errors and shows the three-column layout', async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByRole('heading', { level: 1, name: 'UNO Q Explorer' })).toBeVisible();
  for (const name of ['Komponente', 'Interaktivna plošča', 'Podrobnosti', 'Legenda', 'Hitre specifikacije']) {
    await expect(page.getByRole('heading', { name })).toBeVisible();
  }
  const board = page.getByTestId('board-top');
  await expect(board).toBeVisible();
  expect(await board.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  expect(errors).toEqual([]);
});

test('defaults to Slovenian', async ({ page }) => {
  await open(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'sl');
  await expect(page.getByRole('button', { name: 'slovenščina' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveTitle(/Raziskuj ploščo Arduino UNO Q/);
});

test('switches SL / EN without reloading and remembers the choice', async ({ page }) => {
  await open(page);
  // Marker on window: lost if the page reloads.
  await page.evaluate(() => ((window as unknown as { __noReload: boolean }).__noReload = true));
  await page.getByRole('button', { name: 'angleščina' }).click();

  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Components' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Top side' })).toBeVisible();
  await expect(page.getByTestId('board-top')).toHaveAttribute('alt', /from the top/);
  expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('button', { name: 'Slovenian' }).click();
  await expect(page.getByRole('heading', { name: 'Komponente' })).toBeVisible();
});

test('legend can be collapsed and expanded', async ({ page }) => {
  await open(page);
  const toggle = page.getByRole('button', { name: 'Skrij legendo' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#legend-list')).toBeVisible();
  await toggle.click();
  await expect(page.getByRole('button', { name: 'Pokaži legendo' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect(page.locator('#legend-list')).toBeHidden();
});

test('legend lists all ten categories from the handover palette', async ({ page }) => {
  await open(page);
  await expect(page.locator('#legend-list li')).toHaveCount(10);
  await expect(page.locator('#legend-list')).toContainText('MIPI-CSI (kamera)');
});

test('features of later phases are visibly disabled', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('button', { name: 'Spodnja stran' })).toBeEnabled();
  await expect(page.getByTestId('export')).toBeEnabled();
  await expect(page.getByTestId('search')).toBeEnabled();
  await expect(page.getByTestId('view-compare')).toBeDisabled();
  await expect(page.getByTestId('view-learn')).toBeDisabled();
});

test('language buttons are reachable with the keyboard', async ({ page }) => {
  await open(page);
  let reached = false;
  for (let i = 0; i < 15 && !reached; i++) {
    await page.keyboard.press('Tab');
    reached = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'angleščina');
  }
  expect(reached).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

for (const lang of ['sl', 'en'] as const) {
  test(`has no automatically detectable accessibility violations (${lang})`, async ({ page }) => {
    await open(page);
    if (lang === 'en') await page.getByRole('button', { name: 'angleščina' }).click();
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}× – ${v.help}`)).toEqual([]);
  });
}
