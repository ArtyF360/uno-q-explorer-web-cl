import { test, expect } from '@playwright/test';
import { RESOLUTIONS } from './resolutions';

// Vizualna regresija: posnetek zaslona pri vsaki ciljni ločljivosti (SL) in pri najožji (EN),
// kjer so angleška besedila najbolj utesnjena. Manj posnetkov = manjši repozitorij.
for (const res of RESOLUTIONS) {
  const langs = res.width === 1280 ? (['sl', 'en'] as const) : (['sl'] as const);
  for (const lang of langs) {
    test(`overview ${res.name} ${lang}`, async ({ page }) => {
      await page.setViewportSize({ width: res.width, height: res.height });
      await page.addInitScript((l) => localStorage.setItem('unoq.lang', l), lang);
      await page.goto('./');
      await page.evaluate(() => document.fonts.ready);
      await expect(page.getByTestId('board-top')).toBeVisible();
      await expect(page).toHaveScreenshot(`overview-${res.name}-${lang}.png`, { fullPage: true });
    });
  }
}

// Faza 1: obrobe vseh vročih točk (?hotspots=outline) – neskladje med plastjo in ilustracijo je takoj vidno.
test('hotspot outlines 1280x720 sl', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => localStorage.setItem('unoq.lang', 'sl'));
  await page.goto('./?hotspots=outline');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByTestId('board-top')).toBeVisible();
  await expect(page).toHaveScreenshot('hotspots-outline-1280x720-sl.png', { fullPage: true });
});

// Faza 1: izbran pin D13 z obrobljeno skupino SPI2, oznakami pinov in zavihkom Povezano.
test('selected pin 1920x1080 sl', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.addInitScript(() => localStorage.setItem('unoq.lang', 'sl'));
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  await page.getByTestId('toggle-labels').click();
  await page.locator('#pin-D13').click();
  await page.getByRole('tab', { name: 'Povezano' }).click();
  await page.mouse.move(1, 1);
  await expect(page).toHaveScreenshot('selected-d13-1920x1080-sl.png', { fullPage: true });
});

// Prilagodljiv delovni prostor (D-057, D-060): učni način (plošča · učni panel · pomoč) z rešenim prvim vprašanjem
// kviza – oznaka na plošči, odziv in Podrobnosti. Vrstni red vprašanj je določen (Math.random ≈ 1 ne premeša nič).
test('learning mode 1280x720 sl', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => {
    localStorage.setItem('unoq.lang', 'sl');
    Math.random = () => 0.9999;
  });
  await page.goto('./#view=learn');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByTestId('board-top')).toBeVisible();
  await page.getByTestId('quiz-start').click();
  await page.locator('#pin-D13').click();
  await expect(page.getByTestId('quiz-feedback')).toBeVisible();
  await page.mouse.move(1, 1);
  await expect(page).toHaveScreenshot('learning-1280x720-sl.png', { fullPage: true });
});
