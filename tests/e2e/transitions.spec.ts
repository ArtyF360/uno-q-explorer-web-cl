import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { openApp, zoomLevel } from './helpers';

const axe = async (page: Page) => {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.length}× – ${v.help}`);
};

/**
 * Prehodi med funkcijami (D-052): zadnja vsebinska izbira določa Podrobnosti in pogled. Posamezen del ali
 * pin se približa, pot / skupina / postavka primerjave pokaže vse svoje elemente, zamenjava načina ali
 * zavihka počisti izbiro, oznake in iskanje ter vrne celotno ploščo. Filtri ostanejo.
 */

/** Ali so vsi elementi, ki ustrezajo izbirniku, v celoti vidni v okvirju plošče. */
async function allInView(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const a = document.querySelector('[data-testid=board-area]')!.getBoundingClientRect();
    const els = [...document.querySelectorAll(sel)].map((el) =>
      (el.querySelector('.shape') ?? el).getBoundingClientRect(),
    );
    const outside = els.filter(
      (r) => r.left < a.left - 1 || r.top < a.top - 1 || r.right > a.right + 1 || r.bottom > a.bottom + 1,
    );
    return { count: els.length, outside: outside.length };
  }, selector);
}

async function expectAllInView(page: Page, selector: string, min = 1) {
  await expect.poll(async () => (await allInView(page, selector)).count).toBeGreaterThanOrEqual(min);
  await expect.poll(async () => (await allInView(page, selector)).outside).toBe(0);
}

async function selectPartFromList(page: Page, name: string) {
  await page.getByTestId('part-list').getByRole('button', { name, exact: true }).click();
}

async function choosePath(page: Page, id: string) {
  if (!(await page.getByTestId('path-band').isVisible())) await page.getByTestId('toggle-paths').click();
  await page.locator(`[data-path=${id}]`).click();
}

test('part → signal path: the view shows the whole path and Details explain the path', async ({ page }) => {
  const errors = await openApp(page);
  await selectPartFromList(page, 'RGB LED 3');
  await expect.poll(() => zoomLevel(page)).toBeGreaterThan(2);
  await expect(page.getByTestId('details-name')).toHaveText('RGB LED 3');

  await choosePath(page, 'camera');
  const details = page.getByTestId('details');
  await expect(details).toHaveAttribute('data-kind', 'path');
  await expect(page.getByTestId('details-name')).toHaveText('Kamera');
  await expect(page.getByTestId('focus-members')).toContainText('QRB2210');
  await expect(page.locator('#part-rgb-led-3')).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => zoomLevel(page)).toBeLessThan(2.6);
  // Del poti, viden na tej strani (QRB2210), je v pogledu; JMEDIA na spodnji strani je v korakih označen.
  await expect(page.getByTestId('board-top')).toBeVisible();
  await expect(page.getByTestId('focus-members').getByRole('button', { name: /JMEDIA/ })).toContainText(
    '(spodaj)',
  );
  await expectAllInView(page, '.on-path', 1);
  await expect(page).toHaveURL(/#path=camera&side=top$/);
  expect(errors).toEqual([]);
});

test('part → power path: Details show function, parts, electrical notes and source', async ({ page }) => {
  await openApp(page);
  await selectPartFromList(page, 'RGB LED 3');
  await expect(page.getByTestId('details-name')).toHaveText('RGB LED 3');
  await choosePath(page, 'power-1v8');
  await expect(page.getByTestId('details-name')).toHaveText('Napajanje 1,8 V');
  await expect(page.getByTestId('details')).toContainText('PM4125 naredi 1,8 V');
  const steps = page.getByTestId('focus-members');
  for (const name of ['USB-C', 'PM4125', 'QRB2210', 'ANX7625']) await expect(steps).toContainText(name);
  await expect(page.getByTestId('focus-electrical')).toContainText('buck');
  await expect(page.getByTestId('datasheet-link')).toHaveAttribute('href', /#page=13$/);
  await expectAllInView(page, '.on-path', 2);
  expect(await axe(page)).toEqual([]);
});

test('fit board resets zoom and pan, keeps the selection and is disabled at 1×', async ({ page }) => {
  await openApp(page);
  const fit = page.getByTestId('fit-board');
  await expect(fit).toBeDisabled();
  await expect(fit).toHaveText('Prikaži celotno ploščo');
  await selectPartFromList(page, 'QRB2210');
  await expect.poll(() => zoomLevel(page)).toBeGreaterThan(1.5);
  await expect(fit).toBeEnabled();
  await fit.click();
  await expect.poll(() => zoomLevel(page)).toBe(1);
  await expect(page.getByTestId('viewport')).toHaveAttribute('style', /translate\(0%, 0%\) scale\(1\)/);
  await expect(fit).toBeDisabled();
  await expect(page.getByTestId('details-name')).toHaveText('QRB2210');
});

test('path → member part keeps the path; a part outside the path clears it; board clicks keep the zoom', async ({
  page,
}) => {
  await openApp(page);
  await choosePath(page, 'display-usbc');
  await expect(page.locator('#part-qrb2210')).toHaveClass(/on-path/);
  await page
    .getByTestId('focus-members')
    .getByRole('button', { name: /ANX7625/ })
    .click();
  await expect(page.getByTestId('details-name')).toHaveText('ANX7625');
  await expect(page.locator('#part-qrb2210')).toHaveClass(/on-path/);
  await expect(page.locator('[data-path=display-usbc]')).toHaveAttribute('aria-pressed', 'true');
  // Klik na ploščo ne premakne pogleda; del zunaj poti pot pobriše.
  await page.getByTestId('fit-board').click();
  await expect.poll(() => zoomLevel(page)).toBe(1);
  await page.locator('#part-rgb-led-3').click();
  await expect(page.getByTestId('details-name')).toHaveText('RGB LED 3');
  expect(await zoomLevel(page)).toBe(1);
  await expect(page.locator('.on-path')).toHaveCount(0);
  await expect(page.locator('[data-path=display-usbc]')).toHaveAttribute('aria-pressed', 'false');
});

test('closing the path band clears a path selection and its Details', async ({ page }) => {
  await openApp(page);
  await choosePath(page, 'bridge');
  await expect(page.getByTestId('details')).toHaveAttribute('data-kind', 'path');
  await page.getByTestId('toggle-paths').click();
  await expect(page.getByTestId('details-empty')).toBeVisible();
  await expect(page.locator('.on-path')).toHaveCount(0);
  // Ponovni klik na izbrano pot jo izklopi in vrne celotno ploščo.
  await choosePath(page, 'camera');
  await page.locator('[data-path=camera]').click();
  await expect(page.getByTestId('details-empty')).toBeVisible();
  await expect.poll(() => zoomLevel(page)).toBe(1);
});

test('pin → group → pin of the group: group Details, whole group in view, group stays outlined', async ({
  page,
}) => {
  await openApp(page);
  await page.locator('#pin-D13').click();
  await page.locator('#tab-related').click();
  await page.getByTestId('pin-groups').getByRole('button', { name: 'SPI2' }).click();
  const details = page.getByTestId('details');
  await expect(details).toHaveAttribute('data-kind', 'group');
  await expect(page.getByTestId('details-name')).toHaveText('SPI2');
  await expect(page.getByTestId('group-pins')).toContainText('JSPI SCK');
  await expect(page.getByTestId('focus-electrical')).toContainText('3,3 V');
  await expect(page).toHaveURL(/#group=SPI2$/);
  await expectAllInView(page, '.related', 4);
  expect(await axe(page)).toEqual([]);

  await page.getByTestId('group-pins').getByRole('button', { name: '~D11', exact: true }).click();
  await expect(page.getByTestId('details-name')).toHaveText('~D11');
  await expect(page.locator('#pin-D13')).toHaveClass(/related/);
  await page.locator('#tab-related').click();
  await expect(page.getByTestId('pin-groups').getByRole('button', { name: 'SPI2' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('search → path: a collection selection clears the search; a search hit is framed', async ({ page }) => {
  await openApp(page);
  const input = page.getByTestId('search');
  await input.fill('D13');
  await page.locator('[data-hit=pin-D13]').click();
  await expect(page.getByTestId('details-name')).toHaveText('D13');
  await expect.poll(() => zoomLevel(page)).toBeGreaterThan(1.5);
  await expectAllInView(page, '#pin-D13');
  await expect(input).toHaveValue('D13');
  await choosePath(page, 'camera');
  await expect(input).toHaveValue('');
  await expect(page.locator('.match')).toHaveCount(0);
});

test('switching modes clears selection, marks, search and zoom; filters stay', async ({ page }) => {
  await openApp(page);
  await page.locator('[data-category=gnd]').click();
  await expect(page.locator('[data-category=gnd]')).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('search').fill('A0');
  await page.locator('[data-hit=pin-A0]').click();
  await expect.poll(() => zoomLevel(page)).toBeGreaterThan(1.5);

  await page.getByTestId('view-compare').click();
  await expect.poll(() => zoomLevel(page)).toBe(1);
  await expect(page.locator('[aria-pressed=true].hotspot, g[aria-pressed=true]')).toHaveCount(0);
  await page.locator('[data-compare=no5v]').click();
  await expect(page.getByTestId('details')).toHaveAttribute('data-kind', 'compare');
  await expectAllInView(page, '[data-mark]', 3);

  await page.getByTestId('view-learn').click();
  await expect(page.locator('[data-mark]')).toHaveCount(0);
  await expect(page.getByTestId('details-empty')).toBeVisible();
  await expect.poll(() => zoomLevel(page)).toBe(1);

  await page.getByTestId('view-top').click();
  await expect(page.getByTestId('details-empty')).toBeVisible();
  await expect(page.getByTestId('search')).toHaveValue('');
  await expect(page.locator('[data-category=gnd]')).toHaveAttribute('aria-pressed', 'false');
});

test('learning tabs: tour frames its step; switching activities and the helper hand over the board context', async ({
  page,
}) => {
  await openApp(page, './#view=learn');
  await page.getByRole('tab', { name: 'Vodeni ogled' }).click();
  await page.getByTestId('tour-start').click();
  await expect(page.getByTestId('details')).toBeVisible();
  await expect(page.locator('[data-mark=hint]')).toHaveCount(1);
  await expectAllInView(page, '[data-mark=hint]');

  // Kviz prevzame ploščo (nezačet kviz nima oznak); ogled ob vrnitvi pokaže isti korak (D-060).
  await page.getByRole('tab', { name: 'Kviz' }).click();
  await expect(page.getByTestId('details-empty')).toBeVisible();
  await expect(page.locator('[data-mark]')).toHaveCount(0);
  await page.getByTestId('quiz-start').click();
  await expect.poll(() => zoomLevel(page)).toBe(1);
  await expect(page.getByTestId('details-empty')).toBeVisible();
  await page.getByRole('tab', { name: 'Vodeni ogled' }).click();
  await expect(page.locator('[data-mark=hint]')).toHaveCount(1);
  await expect(page.getByTestId('details')).toBeVisible();

  // Pomočnik (desni zavihek) je pasiven, dokler otrok ne izbere »Pokaži na plošči«.
  await page.getByRole('tab', { name: 'Pomočnik projekta' }).click();
  await page.locator('[data-iface=analog]').click();
  await page.locator('[data-supply="5v"]').click();
  await page.locator('[data-signal="5v"]').click();
  await expect(page.locator('[data-mark]')).toHaveCount(1);
  await page.getByTestId('helper-show').click();
  await expect(page.locator('#pin-A0')).toHaveAttribute('data-mark', 'warn');
  await expect(page.getByTestId('details-empty')).toBeAttached();
  await expectAllInView(page, '[data-mark]', 2);
  await page.locator('[data-testid=helper-signal] [data-pin-chip=A0]').click();
  await expect(page.getByTestId('details-name')).toHaveText('A0');

  // »Nazaj na dejavnost«: ogled spet upravlja ploščo, oznake pomočnika izginejo.
  await page.getByTestId('owner-back').click();
  await expect(page.getByTestId('board-owner')).toHaveAttribute('data-owner', 'tour');
  await expect(page.locator('[data-mark]')).toHaveCount(1);
  await expect(page.locator('[data-mark=hint]')).toHaveCount(1);
  await expectAllInView(page, '[data-mark=hint]');
});

test('links to a path, group or comparison item open their Details', async ({ page }) => {
  await openApp(page, './#path=display-usbc');
  await expect(page.getByTestId('details')).toHaveAttribute('data-kind', 'path');
  await expect(page.locator('#part-anx7625')).toHaveClass(/on-path/);
  await page.goto('./#group=SPI2');
  await page.reload();
  await expect(page.getByTestId('details')).toHaveAttribute('data-kind', 'group');
  await expect(page.locator('#pin-D13')).toHaveClass(/related/);
  await page.goto('./#view=compare&compare=no5v');
  await page.reload();
  await expect(page.getByTestId('details')).toHaveAttribute('data-kind', 'compare');
  await expect(page.getByTestId('focus-no5v')).toContainText('A0');
});
