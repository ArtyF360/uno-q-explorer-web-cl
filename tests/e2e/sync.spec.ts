import { test, expect } from '@playwright/test';
import { RESOLUTIONS } from './resolutions';
import {
  expectedScreen,
  hotspot,
  isGold,
  misalignment,
  openApp,
  sampleIllustration,
  zoomLevel,
} from './helpers';

/**
 * Sinhronizacija ilustracije in plasti Hotspots (ROADMAP): pri povečavi, premiku in spremembi velikosti
 * okna mora biti vsaka vroča točka točno nad narisanim pinom. Preverjamo geometrijo (odstopanje < 0,5 px)
 * in dejanske piksle (pod središčem vroče točke je zlata ploščica pina iz izvirnega SVG).
 */
const SAMPLE = ['D13', 'D0', 'A0', 'A5', 'JCTL-1', 'JCTL-10', 'JSPI-1', 'JSPI-6'];

test.use({ reducedMotion: 'reduce' });

async function allPinIds(page: import('@playwright/test').Page) {
  return page.$$eval('[data-pin]', (els) => els.map((e) => (e as HTMLElement).dataset.pin!));
}

async function inView(page: import('@playwright/test').Page, id: string) {
  const h = await hotspot(page, id);
  const a = await page.getByTestId('board-area').boundingBox();
  return !!a && h.x > a.x + 4 && h.x < a.x + a.width - 4 && h.y > a.y + 4 && h.y < a.y + a.height - 4;
}

test('at 1× every pin hotspot sits on its drawn pin', async ({ page }) => {
  await openApp(page);
  const ids = await allPinIds(page);
  expect(ids).toHaveLength(48);
  for (const id of ids) expect(await misalignment(page, id), id).toBeLessThan(0.5);
  for (const id of SAMPLE) {
    const h = await hotspot(page, id);
    expect(isGold(await sampleIllustration(page, h.x, h.y)), id).toBe(true);
  }
  // Kontrola: pol koraka (9 enot) ob pinu ni zlate ploščice, zato bi zamik plasti test opazil.
  const d13 = await hotspot(page, 'D13');
  const off = await expectedScreen(page, d13.ux, d13.uy + 9);
  expect(isGold(await sampleIllustration(page, off.x, off.y))).toBe(false);
});

test('zoom buttons keep hotspots on the illustration at every level', async ({ page }) => {
  await openApp(page);
  for (let step = 1; step <= 4; step++) {
    await page.getByTestId('zoom-in').click();
    expect(await zoomLevel(page)).toBeCloseTo(1.5 ** step, 3);
    for (const id of await allPinIds(page))
      expect(await misalignment(page, id), `${id} @ step ${step}`).toBeLessThan(0.5);
    for (const id of SAMPLE) {
      if (!(await inView(page, id))) continue;
      const h = await hotspot(page, id);
      expect(isGold(await sampleIllustration(page, h.x, h.y)), `${id} @ step ${step}`).toBe(true);
    }
  }
  // Pomanjšanje do konca vrne izhodiščni pogled.
  for (let i = 0; i < 4; i++) await page.getByTestId('zoom-out').click();
  expect(await zoomLevel(page)).toBe(1);
  await expect(page.getByTestId('zoom-out')).toBeDisabled();
});

test('wheel zoom keeps the pin under the cursor and aligned', async ({ page }) => {
  await openApp(page);
  for (const id of ['A0', 'JCTL-4', 'D13']) {
    const before = await hotspot(page, id);
    await page.mouse.move(before.x, before.y);
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -100);
    const after = await hotspot(page, id);
    expect(await zoomLevel(page)).toBeGreaterThan(1.5);
    expect(Math.hypot(after.x - before.x, after.y - before.y), id).toBeLessThan(1);
    expect(await misalignment(page, id), id).toBeLessThan(0.5);
    expect(isGold(await sampleIllustration(page, after.x, after.y)), id).toBe(true);
    for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 100);
    expect(await zoomLevel(page)).toBe(1);
  }
});

test('panning moves illustration and hotspots together', async ({ page }) => {
  await openApp(page);
  const area = (await page.getByTestId('board-area').boundingBox())!;
  const cx = area.x + area.width / 2;
  const cy = area.y + area.height / 2;
  await page.mouse.move(cx, cy);
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -100);
  const before = await hotspot(page, 'D8');
  // Vlečenje začnemo na prazni točki plošče (ne na vroči točki).
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx - 40, cy - 30, { steps: 5 });
  await page.mouse.move(cx - 80, cy - 60, { steps: 5 });
  await page.mouse.up();
  const after = await hotspot(page, 'D8');
  expect(after.x - before.x).toBeCloseTo(-80, 0);
  expect(after.y - before.y).toBeCloseTo(-60, 0);
  for (const id of await allPinIds(page)) expect(await misalignment(page, id), id).toBeLessThan(0.5);
  for (const id of SAMPLE) {
    if (!(await inView(page, id))) continue;
    const h = await hotspot(page, id);
    expect(isGold(await sampleIllustration(page, h.x, h.y)), id).toBe(true);
  }
  // Vlečenje ni izbralo ničesar.
  await expect(page.getByTestId('details-empty')).toBeVisible();
});

test('resizing the window between 1280×720 and 3840×2160 keeps the view and exact alignment', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openApp(page);
  // Povečaj okoli D13 in zapiši relativni položaj pina v okvirju plošče.
  const d13 = await hotspot(page, 'D13');
  await page.mouse.move(d13.x, d13.y);
  for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -100);
  const rel = async () => {
    const a = (await page.getByTestId('board-area').boundingBox())!;
    const h = await hotspot(page, 'D13');
    return { x: (h.x - a.x) / a.width, y: (h.y - a.y) / a.height, w: a.width, h: a.height };
  };
  const ref = await rel();
  for (const res of [...RESOLUTIONS.slice(1), ...RESOLUTIONS.slice(0, 1)]) {
    await page.setViewportSize({ width: res.width, height: res.height });
    await expect.poll(async () => (await rel()).w).not.toBe(0);
    await page.waitForTimeout(50);
    const now = await rel();
    // Izrez ostane približno isti (okvir plošče ima pri vsaki ločljivosti malo drugačno razmerje stranic,
    // zato je relativni položaj v okvirju enak le približno) …
    expect(Math.abs(now.x - ref.x), res.name).toBeLessThan(0.03);
    expect(Math.abs(now.y - ref.y), res.name).toBeLessThan(0.03);
    // … vroče točke pa so na ilustraciji natančno na svojem mestu (< 0,5 px v pikslih tega okna).
    for (const id of SAMPLE) expect(await misalignment(page, id), `${id} @ ${res.name}`).toBeLessThan(0.5);
    const h = await hotspot(page, 'D13');
    expect(isGold(await sampleIllustration(page, h.x, h.y)), res.name).toBe(true);
  }
});

test('clicking a part in the list zooms to it and outlines it on the illustration', async ({ page }) => {
  await openApp(page);
  await page.getByTestId('part-list').getByRole('button', { name: 'QRB2210' }).click();
  await expect.poll(() => zoomLevel(page)).toBeGreaterThan(1.5);
  // getBoundingClientRect = geometrija oblike (brez obrobe in sence).
  const box = await page.locator('#part-qrb2210 .shape').evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
  const tl = await expectedScreen(page, 166, 197);
  const br = await expectedScreen(page, 166 + 84, 197 + 87);
  expect(Math.abs(box.x - tl.x)).toBeLessThan(0.5);
  expect(Math.abs(box.y - tl.y)).toBeLessThan(0.5);
  expect(Math.abs(box.x + box.width - br.x)).toBeLessThan(0.5);
  expect(Math.abs(box.y + box.height - br.y)).toBeLessThan(0.5);
  // Del je v sredini okvirja.
  const a = (await page.getByTestId('board-area').boundingBox())!;
  expect(Math.abs(box.x + box.width / 2 - (a.x + a.width / 2))).toBeLessThan(2);
  expect(Math.abs(box.y + box.height / 2 - (a.y + a.height / 2))).toBeLessThan(2);
  await expect(page.locator('#part-qrb2210')).toHaveAttribute('aria-pressed', 'true');
});
