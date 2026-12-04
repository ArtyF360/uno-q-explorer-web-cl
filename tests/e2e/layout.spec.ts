import { test, expect } from '@playwright/test';
import { RESOLUTIONS } from './resolutions';

for (const res of RESOLUTIONS) {
  test.describe(`layout at ${res.name}`, () => {
    test.use({ viewport: { width: res.width, height: res.height } });

    test('fits the width, keeps three columns and shows the whole board', async ({ page }) => {
      await page.goto('./');
      await page.evaluate(() => document.fonts.ready);

      // Brez vodoravnega drsnika.
      const overflowX = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflowX).toBeLessThanOrEqual(0);

      const box = async (frame: string) => {
        const b = await page.locator(`[data-frame="${frame}"]`).boundingBox();
        expect(b, frame).not.toBeNull();
        return b!;
      };
      const parts = await box('parts');
      const board = await box('board');
      const details = await box('details');

      // Trije stolpci drug ob drugem, v vrstnem redu levo → desno.
      expect(parts.x + parts.width).toBeLessThanOrEqual(board.x);
      expect(board.x + board.width).toBeLessThanOrEqual(details.x);
      expect(details.x + details.width).toBeLessThanOrEqual(res.width);

      // Plošča je v celoti vidna na prvem zaslonu in zavzame vsaj polovico višine okna.
      const img = await page.getByTestId('board-top').boundingBox();
      expect(img).not.toBeNull();
      expect(img!.y).toBeGreaterThanOrEqual(0);
      expect(img!.y + img!.height).toBeLessThanOrEqual(res.height);
      expect(img!.height).toBeGreaterThanOrEqual(res.height * 0.5);

      // Naslovi okvirjev niso odrezani.
      const clipped = await page.$$eval('.tbar-title', (els) =>
        els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent?.trim()),
      );
      expect(clipped).toEqual([]);

      // Glava ne prelije vsebine.
      const headerOverflow = await page.$eval('header', (el) => el.scrollWidth - el.clientWidth);
      expect(headerOverflow).toBeLessThanOrEqual(0);
    });
  });
}
