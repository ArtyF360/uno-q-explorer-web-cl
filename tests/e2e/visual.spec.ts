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
