import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { openApp } from './helpers';

/**
 * Prilagodljiv delovni prostor (D-057): raziskovanje = stranski panel · plošča · Podrobnosti,
 * učni način = plošča · učni panel · Podrobnosti. Isti stolpci se prerazporedijo brez ponovne namestitve.
 */
const SIZES = [
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
  { width: 3840, height: 2160 },
];

async function columns(page: Page, frames: string[]) {
  const main = (await page.locator('main').boundingBox())!;
  const boxes = [];
  for (const f of frames) {
    const b = await page.locator(`[data-frame="${f}"]`).boundingBox();
    expect(b, f).not.toBeNull();
    boxes.push(b!);
  }
  return { main, boxes, share: boxes.map((b) => b.width / main.width) };
}

async function noOverflow(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
  const clipped = await page.$$eval('.tbar-title', (els) =>
    els
      .filter((el) => el.checkVisibility() && el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.textContent?.trim()),
  );
  expect(clipped).toEqual([]);
}

for (const size of SIZES) {
  test.describe(`workspace at ${size.width}×${size.height}`, () => {
    test.use({ viewport: size });

    test('explore: components · board · details ≈ 20 · 55 · 25 %', async ({ page }) => {
      await openApp(page);
      const { boxes, share } = await columns(page, ['parts', 'board', 'details']);
      expect(boxes[0].x + boxes[0].width).toBeLessThanOrEqual(boxes[1].x);
      expect(boxes[1].x + boxes[1].width).toBeLessThanOrEqual(boxes[2].x);
      expect(share[0]).toBeGreaterThan(0.17);
      expect(share[0]).toBeLessThan(0.23);
      expect(share[1]).toBeGreaterThan(0.48);
      expect(share[2]).toBeGreaterThan(0.22);
      expect(share[2]).toBeLessThan(0.28);
      await noOverflow(page);
    });

    test('learning: board · learning panel · details ≈ 46 · 28 · 26 %', async ({ page }) => {
      await openApp(page, './#view=learn');
      const { boxes, share } = await columns(page, ['board', 'learn', 'details']);
      expect(boxes[0].x + boxes[0].width).toBeLessThanOrEqual(boxes[1].x);
      expect(boxes[1].x + boxes[1].width).toBeLessThanOrEqual(boxes[2].x);
      expect(share[0]).toBeGreaterThan(0.4);
      expect(share[1]).toBeGreaterThan(0.25);
      expect(share[1]).toBeLessThan(0.31);
      expect(share[2]).toBeGreaterThan(0.23);
      expect(share[2]).toBeLessThan(0.29);
      // Plošča je v celoti vidna; učni panel je dovolj širok za zavihke v eni vrstici.
      const img = (await page.getByTestId('board-top').boundingBox())!;
      expect(img.y + img.height).toBeLessThanOrEqual(size.height);
      const tabs = page.getByRole('tablist', { name: 'Učni način' });
      expect((await tabs.boundingBox())!.height).toBeLessThan(
        2 * (await page.getByRole('tab', { name: 'Kviz' }).boundingBox())!.height,
      );
      await noOverflow(page);
    });
  });
}

test('mode switch moves columns without remounting; focus order follows the visual order', async ({
  page,
}) => {
  await openApp(page);
  await page.evaluate(() => {
    const w = window as unknown as Record<string, Element | null>;
    w.__board = document.querySelector('[data-testid=board-area]');
    w.__details = document.querySelector('[data-frame=details]');
  });
  const order = () => page.$$eval('[data-slot]', (els) => els.map((e) => e.getAttribute('data-slot')));
  expect(await order()).toEqual(['aside', 'board', 'right']);
  await page.getByTestId('view-learn').click();
  expect(await order()).toEqual(['board', 'aside', 'right']);
  await page.getByTestId('view-compare').click();
  await page.getByTestId('view-top').click();
  expect(await order()).toEqual(['aside', 'board', 'right']);
  const same = await page.evaluate(() => {
    const w = window as unknown as Record<string, Element | null>;
    return (
      w.__board === document.querySelector('[data-testid=board-area]') &&
      w.__details === document.querySelector('[data-frame=details]')
    );
  });
  expect(same).toBe(true);
  // Skriti paneli drugih načinov niso v drevesu dostopnosti.
  await expect(page.getByTestId('learn-panel')).toBeHidden();
  await expect(page.getByTestId('compare-panel')).toBeHidden();
});

test('returning to learning mode resumes the activity: tour step, quiz progress, helper suggestion', async ({
  page,
}) => {
  await openApp(page, './#view=learn');
  // Vodeni ogled: korak 2, nato raziskovanje in nazaj.
  await page.getByRole('tab', { name: 'Vodeni ogled' }).click();
  await page.getByTestId('tour-start').click();
  await page.getByTestId('tour-next').click();
  const title = await page.getByTestId('tour-title').textContent();
  await page.getByTestId('view-top').click();
  await expect(page.locator('[data-mark]')).toHaveCount(0);
  await expect(page.getByTestId('details-empty')).toBeVisible();
  await page.getByTestId('view-learn').click();
  await expect(page.getByTestId('tour-step')).toContainText('Korak 2');
  await expect(page.getByTestId('tour-title')).toHaveText(title!);
  await expect(page.locator('[data-mark=hint]')).toHaveCount(1);
  await expect(page.getByTestId('details')).toBeVisible();

  // Pomočnik: izbire ostanejo, oznake se ob vrnitvi spet pokažejo.
  await page.getByRole('tab', { name: 'Pomočnik projekta' }).click();
  await page.locator('[data-iface=analog]').click();
  await page.locator('[data-supply="3v3"]').click();
  await page.locator('[data-signal="3v3"]').click();
  await expect(page.locator('#pin-A0')).toHaveAttribute('data-mark', 'ok');
  await page.getByTestId('view-compare').click();
  await expect(page.locator('#pin-A0')).not.toHaveAttribute('data-mark', 'ok');
  await page.getByTestId('view-learn').click();
  await expect(page.locator('[data-iface=analog]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#pin-A0')).toHaveAttribute('data-mark', 'ok');

  // Kviz: napredek in točke ostanejo, vprašanje »Kje je …?« spet sprejme klik na ploščo.
  await page.getByRole('tab', { name: 'Kviz' }).click();
  await page.getByTestId('quiz-start').click();
  const q1 = await page.getByTestId('quiz-question').getAttribute('data-question');
  await page.getByTestId('view-top').click();
  await page.getByTestId('view-learn').click();
  await expect(page.getByTestId('quiz-question')).toHaveAttribute('data-question', q1!);
  await expect(page.getByTestId('quiz-score')).toContainText('0');
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
});

test('resizing the window keeps the learning layout proportional without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 3840, height: 2160 });
  await openApp(page, './#view=learn');
  for (const size of [...SIZES].reverse()) {
    await page.setViewportSize(size);
    await expect
      .poll(async () => (await columns(page, ['board', 'learn', 'details'])).share[1])
      .toBeGreaterThan(0.25);
    await noOverflow(page);
  }
});
