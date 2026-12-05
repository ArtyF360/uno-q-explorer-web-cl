import { expect, type Page } from '@playwright/test';

export async function openApp(page: Page, path = './') {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  const board = page.locator('[data-testid=board-top], [data-testid=board-bottom]');
  await expect(board).toBeVisible();
  await page.waitForFunction(() =>
    [...document.querySelectorAll<HTMLImageElement>('img.board')].every((i) => i.complete),
  );
  return errors;
}

/** Kje na zaslonu MORA biti točka (x, y) v enotah plošče glede na dejanski okvir slike (object-fit: contain). */
export async function expectedScreen(page: Page, x: number, y: number) {
  return page.evaluate(
    ([ux, uy]) => {
      const r = document
        .querySelector('[data-testid=board-top], [data-testid=board-bottom]')!
        .getBoundingClientRect();
      const k = Math.min(r.width / 421, r.height / 528);
      const ox = r.left + (r.width - 421 * k) / 2;
      const oy = r.top + (r.height - 528 * k) / 2;
      return { x: ox + (ux + 24) * k, y: oy + (uy + 24) * k };
    },
    [x, y],
  );
}

/** Središče vroče točke pina na zaslonu in njegove koordinate iz board.json. */
export async function hotspot(page: Page, id: string) {
  return page.evaluate((pid) => {
    const g = document.getElementById(`pin-${pid}`) as HTMLElement & SVGGElement;
    const r = g.querySelector('.shape')!.getBoundingClientRect();
    return {
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      ux: Number(g.dataset.x),
      uy: Number(g.dataset.y),
    };
  }, id);
}

/** Odstopanje (px) med vročo točko in mestom pina na ilustraciji. */
export async function misalignment(page: Page, id: string) {
  const h = await hotspot(page, id);
  const e = await expectedScreen(page, h.ux, h.uy);
  return Math.hypot(h.x - e.x, h.y - e.y);
}

/**
 * Povprečna barva 3 × 3 px na zaslonu, s skrito plastjo Hotspots: tako preverimo, kaj je v resnici
 * narisano pod središčem vroče točke (pri pinih je to zlata ploščica iz izvirnega SVG).
 */
export async function sampleIllustration(page: Page, x: number, y: number) {
  await page.addStyleTag({ content: '[data-testid=hotspots]{visibility:hidden !important}' });
  const png = await page.screenshot({
    clip: { x: Math.round(x) - 1, y: Math.round(y) - 1, width: 3, height: 3 },
  });
  await page.evaluate(() =>
    document
      .querySelectorAll('style')
      .forEach((s) => s.textContent?.includes('visibility:hidden !important') && s.remove()),
  );
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let r = 0;
    let g = 0;
    let b = 0;
    const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i];
      g += d[i + 1];
      b += d[i + 2];
    }
    return { r: r / n, g: g / n, b: b / n };
  }, png.toString('base64'));
}

/** Zlata ploščica pina (preliv #FBE29A → #E0B04A → #A9781F), ne modra plošča ali črno ohišje. */
export function isGold(c: { r: number; g: number; b: number }) {
  return c.r > 140 && c.g > 90 && c.r - c.b > 60;
}

export async function zoomLevel(page: Page) {
  return page.evaluate(() => {
    const m = /scale\(([\d.]+)\)/.exec(
      (document.querySelector('[data-testid=viewport]') as HTMLElement).style.transform,
    );
    return m ? Number(m[1]) : 1;
  });
}

/** Prikaže želeno stran plošče (gumb za obrat), če ni že prikazana. */
export async function onSide(page: Page, side: 'top' | 'bottom') {
  if ((await page.getByTestId('hotspots').getAttribute('data-side')) !== side) {
    await page.getByTestId('flip').click();
    await expect(page.getByTestId('hotspots')).toHaveAttribute('data-side', side);
  }
}

/** Izbira s tipkovnico (fokus + Enter) – deluje tudi, kadar del delno prekrivajo pini. */
export async function pick(page: Page, id: string) {
  await page.locator(`#${id}`).focus();
  await page.keyboard.press('Enter');
}
