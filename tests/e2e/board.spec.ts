import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { openApp, zoomLevel } from './helpers';

test.use({ reducedMotion: 'reduce' });

test('every top-side part and placed pin has a focusable hotspot with an accessible name', async ({
  page,
}) => {
  const errors = await openApp(page);
  const pins = page.locator('[data-pin]');
  const parts = page.locator('[data-part]').filter({ has: page.locator('.shape') });
  await expect(pins).toHaveCount(48);
  await expect(parts).toHaveCount(20);
  for (const loc of [pins, parts]) {
    for (const el of await loc.all()) {
      await expect(el).toHaveAttribute('role', 'button');
      await expect(el).toHaveAttribute('aria-label', /\S/);
      await expect(el).toHaveAttribute('tabindex', /^(0|-1)$/);
    }
  }
  await expect(page.locator('#pin-D13')).toHaveAttribute('aria-label', 'D13 – Digitalni, JDIGITAL pin 14');
  expect(errors).toEqual([]);
});

test('clicking a pin shows its details and outlines the pins of its group', async ({ page }) => {
  await openApp(page);
  await page.locator('#pin-D13').click();
  const details = page.getByTestId('details');
  await expect(page.getByTestId('details-name')).toHaveText('D13');
  await expect(details).toContainText('JDIGITAL · pin 14');
  await expect(page.getByTestId('voltage-badge')).toHaveText('MCU pin · logika 3,3 V');
  await expect(details.getByRole('tabpanel')).toContainText('SPI2_SCK');
  await expect(page.locator('#pin-D13')).toHaveAttribute('aria-pressed', 'true');
  // SPI2: D10–D12 in JSPI MISO / SCK / MOSI so obrobljeni, D9 ni.
  for (const id of ['D10', 'D11', 'D12', 'JSPI-1', 'JSPI-3', 'JSPI-4']) {
    await expect(page.locator(`#pin-${id}`), id).toHaveClass(/related/);
  }
  await expect(page.locator('#pin-D9')).not.toHaveClass(/related/);

  await details.getByRole('tab', { name: 'Električno' }).click();
  await expect(details.getByRole('tabpanel')).toContainText('PB13');
  await details.getByRole('tab', { name: 'Povezano' }).click();
  await expect(page.getByTestId('group-pins')).toContainText('JSPI SCK');

  const link = page.getByTestId('datasheet-link');
  await expect(link).toHaveAttribute('href', /ABX00162-ABX00173-datasheet\.pdf#page=28$/);
  await expect(link).toHaveAttribute('target', '_blank');
});

test('A0, A1 and D3 always show the 5 V warning; other pins do not', async ({ page }) => {
  await openApp(page);
  for (const id of ['A0', 'A1', 'D3']) {
    await page.locator(`#pin-${id}`).click();
    await expect(page.getByTestId('warn-5v'), id).toContainText('Ta pin ne prenese 5 V.');
    await page.locator(`#pin-${id}`).hover();
    await expect(page.getByTestId('tooltip'), id).toContainText('Ta pin ne prenese 5 V.');
  }
  for (const id of ['D2', 'A2', 'D13']) {
    await page.locator(`#pin-${id}`).click();
    await expect(page.getByTestId('warn-5v'), id).toHaveCount(0);
  }
});

test('JCTL pins are labelled as 1.8 V MPU pins', async ({ page }) => {
  await openApp(page);
  await page.locator('#pin-JCTL-4').click();
  await expect(page.getByTestId('details-name')).toHaveText('SOC_SE4_TX');
  await expect(page.getByTestId('voltage-badge')).toHaveText('MPU pin · logika 1,8 V');
  await expect(page.getByTestId('warn-1v8')).toBeVisible();
});

test('hovering shows a tooltip with name and short description', async ({ page }) => {
  await openApp(page);
  await page.locator('#pin-D0').hover();
  const tip = page.getByTestId('tooltip');
  await expect(tip).toContainText('D0');
  await expect(tip).toContainText('UART');
  await page.locator('#part-pm4125').hover({ position: { x: 5, y: 5 } });
  await expect(tip).toContainText('PM4125');
  await page.mouse.move(2, 2);
  await expect(tip).toHaveCount(0);
});

test('keyboard: Tab enters parts and pins, arrows move, Enter selects, Esc clears', async ({ page }) => {
  await openApp(page);
  await page.locator('#part-usb-c').focus();
  await expect(page.getByTestId('tooltip')).toContainText('USB-C');
  await page.keyboard.press('Tab');
  await expect(page.locator('#pin-D21')).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
  await expect(page.locator('#pin-D13')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('details-name')).toHaveText('D13');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator(':focus')).toHaveAttribute('data-pin', /.+/);
  await page.keyboard.press('Space');
  await expect(page.getByTestId('details-name')).not.toHaveText('D13');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('details-empty')).toBeVisible();
  // Roving tabindex: nazaj s Shift+Tab na skupino delov.
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator(':focus')).toHaveAttribute('data-part', 'usb-c');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator(':focus')).toHaveAttribute('data-part', /.+/);
  await expect(page.locator(':focus')).not.toHaveAttribute('data-part', 'usb-c');
});

test('detail tabs work with arrow keys', async ({ page }) => {
  await openApp(page);
  await page.locator('#pin-A4').click();
  const tabs = page.getByTestId('details').getByRole('tab');
  await tabs.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Električno' })).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Električno' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel')).toContainText('PC1');
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'Povezano' })).toBeFocused();
});

test('parts list selects and zooms; header part lists its pins, including QWIIC', async ({ page }) => {
  await openApp(page);
  await page.getByTestId('part-list').getByRole('button', { name: 'QWIIC (A4)' }).click();
  await expect.poll(() => zoomLevel(page)).toBeGreaterThan(1.5);
  await expect(page.getByTestId('details-name')).toHaveText('QWIIC (A4)');
  await page.getByRole('tab', { name: 'Povezano' }).click();
  await page.getByTestId('header-pins').getByRole('button', { name: '3 · SDA' }).click();
  await expect(page.getByTestId('details-name')).toHaveText('SDA');
  await page.getByRole('tab', { name: 'Električno' }).click();
  await expect(page.getByRole('tabpanel')).toContainText('PD13');
  await expect(page.getByRole('tabpanel')).toContainText('datasheetu ni označena');
});

test('pin labels toggle and zoom buttons', async ({ page }) => {
  await openApp(page);
  const toggle = page.getByTestId('toggle-labels');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('pin-labels')).toHaveCount(0);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('pin-labels').locator('text')).toHaveCount(48);
  await expect(page.getByTestId('zoom-out')).toBeDisabled();
  await page.getByTestId('zoom-in').click();
  await expect(page.getByTestId('zoom-level')).toHaveText('Povečava 1,5 ×');
});

test('details follow the language switch', async ({ page }) => {
  await openApp(page);
  await page.locator('#pin-A0').click();
  await expect(page.getByTestId('warn-5v')).toContainText('Ta pin ne prenese 5 V.');
  await page.getByRole('button', { name: 'angleščina' }).click();
  await expect(page.getByTestId('warn-5v')).toContainText('This pin does not tolerate 5 V.');
  await expect(page.getByRole('tab', { name: 'Functions' })).toBeVisible();
});

test('selected state has no accessibility violations', async ({ page }) => {
  await openApp(page);
  await page.getByTestId('toggle-labels').click();
  await page.locator('#pin-D13').click();
  await page.getByRole('tab', { name: 'Povezano' }).click();
  await page.locator('#pin-A0').hover();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}× – ${v.help}`)).toEqual([]);
});

test('legend folds away on the first selection unless the user toggled it', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('#legend-list')).toBeVisible();
  await page.locator('#pin-D13').click();
  await expect(page.locator('#legend-list')).toBeHidden();
  await page.getByRole('button', { name: 'Pokaži legendo' }).click();
  await page.locator('#pin-A0').click();
  await expect(page.locator('#legend-list')).toBeVisible();
});
