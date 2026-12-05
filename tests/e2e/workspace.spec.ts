import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import sl from '../../src/i18n/sl.json' with { type: 'json' };
import en from '../../src/i18n/en.json' with { type: 'json' };
import board from '../../src/data/board.json' with { type: 'json' };
import { onSide, openApp, pick } from './helpers';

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
      // Kontekstna pomoč: zavihka v eni vrstici, vrstica stanja pod ploščo, pomočnik brez vodoravnega preliva.
      const assist = page.getByRole('tablist', { name: 'Pomoč' });
      expect((await assist.boundingBox())!.height).toBeLessThan(
        2 * (await page.getByRole('tab', { name: 'Podrobnosti' }).boundingBox())!.height,
      );
      const owner = (await page.getByTestId('board-owner').boundingBox())!;
      expect(owner.y).toBeGreaterThanOrEqual(img.y + img.height - 1);
      expect(owner.y + owner.height).toBeLessThanOrEqual(size.height);
      await page.getByRole('tab', { name: 'Pomočnik projekta' }).click();
      await page.locator('[data-iface=i2c]').click();
      await page.locator('[data-supply="3v3"]').click();
      await page.locator('[data-signal="3v3"]').click();
      const helper = page.locator('#assist-panel-helper');
      expect(await helper.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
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

  // Pomočnik: izbire ostanejo; menjava načina konča prekrivanje, ploščo spet upravlja ogled (D-060).
  await page.getByRole('tab', { name: 'Pomočnik projekta' }).click();
  await page.locator('[data-iface=analog]').click();
  await page.locator('[data-supply="3v3"]').click();
  await page.locator('[data-signal="3v3"]').click();
  await page.getByTestId('helper-show').click();
  await expect(page.locator('#pin-A0')).toHaveAttribute('data-mark', 'ok');
  await page.getByTestId('view-compare').click();
  await expect(page.locator('#pin-A0')).not.toHaveAttribute('data-mark', 'ok');
  await page.getByTestId('view-learn').click();
  await expect(page.locator('[data-iface=analog]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('board-owner')).toHaveAttribute('data-owner', 'tour');
  await expect(page.locator('#pin-A0')).not.toHaveAttribute('data-mark', /.*/);
  await expect(page.locator('[data-mark=hint]')).toHaveCount(1);
  await page.getByTestId('helper-show').click();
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

/** Kviz brez naključja: z `Math.random` ≈ 1 premeša Fisher–Yates nič, vprašanja so v vrstnem redu iz board.json. */
async function fixedQuiz(page: Page) {
  await page.addInitScript(() => {
    Math.random = () => 0.9999;
  });
}

const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k]));

/** Zaporedje stolpcev, ki jih obišče tipka Tab (od začetka strani), brez ponovitev. */
async function tabSlots(page: Page) {
  await page.locator('body').focus();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const seen: string[] = [];
  for (let i = 0; i < 120 && seen.length < 3; i++) {
    await page.keyboard.press('Tab');
    const slot = await page.evaluate(
      () => document.activeElement?.closest<HTMLElement>('[data-slot]')?.dataset.slot ?? null,
    );
    if (slot && seen.at(-1) !== slot) seen.push(slot);
  }
  return seen;
}

test('keyboard Tab visits the columns in their visual order in both layouts', async ({ page }) => {
  await openApp(page);
  expect(await tabSlots(page)).toEqual(['aside', 'board', 'right']);
  await page.getByTestId('view-learn').click();
  expect(await tabSlots(page)).toEqual(['board', 'aside', 'right']);
  // Skriti paneli (Komponente) niso v zaporedju tipke Tab.
  await page.keyboard.press('Tab');
  expect(
    await page.evaluate(() => !!document.activeElement?.closest('[data-testid=part-list], [hidden]')),
  ).toBe(false);
  await page.getByTestId('view-top').click();
  expect(await tabSlots(page)).toEqual(['aside', 'board', 'right']);
});

test.describe('learning activities resume with their board context', () => {
  test.use({ reducedMotion: 'reduce' });

  test('quiz: score, question, feedback and board context survive mode switches; board clicks count again', async ({
    page,
  }) => {
    const q = sl.learn.quiz;
    await fixedQuiz(page);
    await openApp(page, './#view=learn');
    await page.getByTestId('quiz-start').click();
    const score = (n: number) => fill(q.score, { score: n });
    const back = async (via: 'view-top' | 'view-compare' | 'view-bottom') => {
      await page.getByTestId(via).click();
      // D-052: izbira je počiščena; primerjava pokaže svoje oznake, raziskovanje nobene.
      await expect(page.getByTestId('details-empty')).toBeVisible();
      if (via !== 'view-compare') await expect(page.locator('[data-mark]')).toHaveCount(0);
      await page.getByTestId('view-learn').click();
    };

    // 1 · SPI: pravilen klik z miško na ploščo → 1 točka; po vrnitvi isto vprašanje, odziv, oznaka in Podrobnosti.
    await expect(page.getByTestId('quiz-question')).toHaveAttribute('data-question', 'spi');
    await page.locator('#pin-D13').click();
    await expect(page.getByTestId('quiz-feedback')).toHaveText(fill(q.correctItem, { name: 'D13' }));
    await expect(page.getByTestId('quiz-score')).toHaveText(score(1));
    await back('view-top');
    await expect(page.getByTestId('quiz-question')).toHaveAttribute('data-question', 'spi');
    await expect(page.getByTestId('quiz-score')).toHaveText(score(1));
    await expect(page.getByTestId('quiz-feedback')).toHaveText(fill(q.correctItem, { name: 'D13' }));
    await expect(page.getByTestId('quiz-feedback')).toHaveClass(/ok/);
    await expect(page.locator('#pin-D13')).toHaveAttribute('data-mark', 'ok');
    await expect(page.locator('#pin-D13')).toHaveClass(/selected/);
    await expect(page.getByTestId('details')).toHaveAttribute('data-selected', 'D13');
    await expect(page.getByTestId('quiz-next')).toBeVisible();

    // 2 · I²C: nerešeno vprašanje; po vrnitvi dejanski klik na ploščo spet šteje.
    await page.getByTestId('quiz-next').click();
    await expect(page.getByTestId('quiz-question')).toHaveAttribute('data-question', 'i2c');
    await back('view-compare');
    await expect(page.getByTestId('quiz-feedback')).toHaveCount(0);
    await page.locator('#pin-A4').click();
    await expect(page.getByTestId('quiz-feedback')).toHaveText(fill(q.correctItem, { name: 'A4' }));
    await expect(page.getByTestId('quiz-score')).toHaveText(score(2));

    // 3 · PWM: dva napačna klika, »Pokaži odgovor«; po vrnitvi oznake pomoči in odziv ostanejo, točke tudi.
    await page.getByTestId('quiz-next').click();
    await expect(page.getByTestId('quiz-question')).toHaveAttribute('data-question', 'pwm');
    await page.locator('#pin-A0').click();
    await expect(page.getByTestId('quiz-feedback')).toHaveText(fill(q.wrongItem, { name: 'A0' }));
    await page.locator('#pin-A0').click();
    await page.getByTestId('quiz-reveal').click();
    const hints = await page.locator('[data-mark=hint]').count();
    expect(hints).toBeGreaterThanOrEqual(6);
    await back('view-top');
    await expect(page.getByTestId('quiz-feedback')).toHaveText(q.revealed);
    await expect(page.locator('[data-mark=hint]')).toHaveCount(hints);
    await expect(page.getByTestId('quiz-reveal')).toHaveCount(0);
    await expect(page.getByTestId('quiz-score')).toHaveText(score(2));
    // Klik po pomoči še vedno sprejme odgovor, točke pa ne doda.
    await page.locator('#pin-D9').click();
    await expect(page.getByTestId('quiz-feedback')).toHaveText(fill(q.correctItem, { name: '~D9' }));
    await expect(page.getByTestId('quiz-score')).toHaveText(score(2));
    await back('view-compare');
    await expect(page.locator('[data-mark=hint]')).toHaveCount(0);
    await expect(page.locator('#pin-D9')).toHaveAttribute('data-mark', 'ok');

    // 4–7 · pravilni odgovori (A0, A2, D0, QRB2210).
    for (const [id, target] of [
      ['a0', 'pin-A0'],
      ['adc', 'pin-A2'],
      ['uart', 'pin-D0'],
      ['mpu', 'part-qrb2210'],
    ] as const) {
      await page.getByTestId('quiz-next').click();
      await expect(page.getByTestId('quiz-question')).toHaveAttribute('data-question', id);
      await pick(page, target);
      await expect(page.getByTestId('quiz-feedback')).toHaveClass(/ok/);
    }
    await expect(page.getByTestId('quiz-score')).toHaveText(score(6));

    // 8 · STM32U585 je spodaj: pokazan odgovor obrne ploščo; po vrnitvi (raziskovanje zgoraj) spet spodaj.
    await page.getByTestId('quiz-next').click();
    await expect(page.getByTestId('quiz-question')).toHaveAttribute('data-question', 'mcu');
    await onSide(page, 'top');
    await pick(page, 'part-pm4125');
    await pick(page, 'part-pm4125');
    await page.getByTestId('quiz-reveal').click();
    await expect(page.getByTestId('hotspots')).toHaveAttribute('data-side', 'bottom');
    await back('view-top');
    await expect(page.getByTestId('hotspots')).toHaveAttribute('data-side', 'bottom');
    await expect(page.locator('#part-stm32u585')).toHaveAttribute('data-mark', 'hint');
    await expect(page.getByTestId('quiz-score')).toHaveText(score(6));
    await page.getByTestId('quiz-next').click();
    await expect(page.getByTestId('quiz-result')).toHaveText(fill(q.done, { score: 6, total: 8 }));
  });

  test('English: quiz feedback, Details and guided tour step are kept after a mode switch', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('unoq.lang', 'en'));
    await fixedQuiz(page);
    await openApp(page, './#view=learn');
    await page.getByRole('tab', { name: en.learn.tab.quiz }).click();
    await page.getByTestId('quiz-start').click();
    await page.locator('#pin-D13').click();
    await page.getByTestId('view-top').click();
    await page.getByTestId('view-learn').click();
    await expect(page.getByTestId('quiz-score')).toHaveText(fill(en.learn.quiz.score, { score: 1 }));
    await expect(page.getByTestId('quiz-feedback')).toHaveText(
      fill(en.learn.quiz.correctItem, { name: 'D13' }),
    );
    await expect(page.getByTestId('details')).toHaveAttribute('data-selected', 'D13');
    await expect(page.getByTestId('details')).toContainText(en.details.tab.functions);

    await page.getByRole('tab', { name: en.learn.tab.tour }).click();
    await page.getByTestId('tour-start').click();
    await page.getByTestId('tour-next').click();
    await page.getByTestId('view-compare').click();
    await page.getByTestId('view-learn').click();
    await expect(page.getByTestId('tour-step')).toHaveText(fill(en.learn.tour.step, { n: 2, total: 12 }));
    await expect(page.locator('[data-mark=hint]')).toHaveCount(1);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });
});

/** Stolpci, ki se ob menjavi načina premikajo (lastne animacije elementov `[data-slot]`). */
async function switchAndCountAnimations(page: Page) {
  return page.evaluate(async () => {
    document.querySelector<HTMLElement>('[data-testid=view-learn]')!.click();
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    return [...document.querySelectorAll('[data-slot]')].flatMap((s) => s.getAnimations()).length;
  });
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('columns jump to the new layout without animation', async ({ page }) => {
    await openApp(page);
    expect(await switchAndCountAnimations(page)).toBe(0);
    const { share } = await columns(page, ['board', 'learn', 'details']);
    expect(share[1]).toBeGreaterThan(0.25);
  });
});

test('without reduced motion the columns slide to the new layout', async ({ page }) => {
  await openApp(page);
  expect(await switchAndCountAnimations(page)).toBeGreaterThan(0);
  await expect
    .poll(() => page.evaluate(() => document.querySelector('[data-slot]')!.getAnimations().length))
    .toBe(0);
});

/**
 * Lastništvo konteksta plošče (D-060): ploščo upravlja natanko ena dejavnost; pomočnik jo prevzame samo na
 * zahtevo (prekrivanje); neaktivne dejavnosti se plošče ne dotaknejo.
 */
test.describe('board context ownership', () => {
  test.use({ reducedMotion: 'reduce' });
  const q = sl.learn.quiz;
  const owner = (page: Page) => page.getByTestId('board-owner');
  const helperTab = (page: Page) => page.getByRole('tab', { name: sl.learn.tab.helper });
  const chooseHelper = async (page: Page, iface: string, supply: string, signal: string) => {
    await helperTab(page).click();
    await page.locator(`[data-iface=${iface}]`).click();
    await page.locator(`[data-supply="${supply}"]`).click();
    await page.locator(`[data-signal="${signal}"]`).click();
  };

  test('switching activities keeps their state (KI-029); each activity resets on its own', async ({
    page,
  }) => {
    await fixedQuiz(page);
    const errors = await openApp(page, './#view=learn');
    await page.getByTestId('quiz-start').click();
    await page.locator('#pin-D13').click();
    await expect(page.getByTestId('quiz-score')).toHaveText(fill(q.score, { score: 1 }));

    // Ogled prevzame ploščo; oznaka kviza izgine.
    await page.getByRole('tab', { name: sl.learn.tab.tour }).click();
    await expect(owner(page)).toHaveAttribute('data-owner', 'tour');
    await expect(page.locator('[data-mark]')).toHaveCount(0);
    await page.getByTestId('tour-start').click();
    await page.getByTestId('tour-next').click();

    // Nazaj na kviz: isto vprašanje, točke, odziv, oznaka in izbira.
    await page.getByRole('tab', { name: sl.learn.tab.quiz }).click();
    await expect(owner(page)).toHaveAttribute('data-owner', 'quiz');
    await expect(page.getByTestId('quiz-question')).toHaveAttribute('data-question', 'spi');
    await expect(page.getByTestId('quiz-score')).toHaveText(fill(q.score, { score: 1 }));
    await expect(page.getByTestId('quiz-feedback')).toHaveText(fill(q.correctItem, { name: 'D13' }));
    await expect(page.locator('#pin-D13')).toHaveAttribute('data-mark', 'ok');
    await expect(page.locator('[data-mark]')).toHaveCount(1);
    await expect(page.getByTestId('details')).toHaveAttribute('data-selected', 'D13');

    // Nazaj na ogled: korak 2 z oznako.
    await page.getByRole('tab', { name: sl.learn.tab.tour }).click();
    await expect(page.getByTestId('tour-step')).toHaveText(fill(sl.learn.tour.step, { n: 2, total: 12 }));
    await expect(page.locator('[data-mark=hint]')).toHaveCount(1);

    // Ponastavitev ogleda ne vpliva na kviz in pomočnika.
    await chooseHelper(page, 'digital', '3v3', '3v3');
    await page.getByTestId('tour-reset').click();
    await expect(page.getByTestId('tour-start')).toHaveText(sl.learn.tour.start);
    await expect(page.locator('[data-mark]')).toHaveCount(0);
    await expect(page.locator('[data-iface=digital]')).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('tab', { name: sl.learn.tab.quiz }).click();
    await expect(page.getByTestId('quiz-score')).toHaveText(fill(q.score, { score: 1 }));

    // Ponastavitev pomočnika ne vpliva na kviz.
    await helperTab(page).click();
    await page.getByTestId('helper-reset').click();
    await expect(page.locator('[data-iface=digital]')).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByTestId('helper-result')).toContainText(sl.learn.helper.choose);
    await expect(page.locator('#pin-D13')).toHaveAttribute('data-mark', 'ok');
    await expect(page.getByTestId('quiz-score')).toHaveText(fill(q.score, { score: 1 }));

    // Ponastavitev kviza: začetek, brez točk in oznak; korak ogleda ostane ponastavljen.
    await page.getByTestId('quiz-reset').click();
    await expect(page.getByTestId('quiz-start')).toHaveText(q.start);
    await expect(page.getByTestId('quiz-score')).toHaveCount(0);
    await expect(page.locator('[data-mark]')).toHaveCount(0);
    await expect(page.getByTestId('details-empty')).toBeAttached();
    expect(errors).toEqual([]);
  });

  test('the helper is passive during a quiz; in its overlay clicks do not count; back restores the quiz', async ({
    page,
  }) => {
    await fixedQuiz(page);
    const errors = await openApp(page, './#view=learn');
    await page.getByTestId('quiz-start').click();
    await expect(owner(page)).toHaveAttribute('data-owner', 'quiz');
    await expect(owner(page)).toHaveAttribute('data-picking', 'true');
    await expect(owner(page)).toContainText(sl.owner.quiz);
    await expect(owner(page)).toContainText(sl.owner.clickAnswer);

    // Pasivna pomoč: izbire pomočnika ne spremenijo plošče, poslušalca ali točk.
    await chooseHelper(page, 'digital', '3v3', '3v3');
    await expect(page.locator('[data-mark]')).toHaveCount(0);
    await expect(owner(page)).toHaveAttribute('data-picking', 'true');
    await expect(page.getByTestId('quiz-feedback')).toHaveCount(0);

    // Prekrivanje: oznake pomočnika; klik na ploščo pokaže podrobnosti in ne šteje kot odgovor.
    await page.getByTestId('helper-show').click();
    await expect(owner(page)).toHaveAttribute('data-owner', 'helper');
    await expect(owner(page)).toHaveAttribute('data-picking', 'false');
    await expect(owner(page)).toContainText(sl.owner.clickInspect);
    await expect(page.locator('#pin-D2')).toHaveAttribute('data-mark', 'ok');
    // D13 bi bil pravilen odgovor (SPI), a med prekrivanjem klik ne šteje.
    await page.locator('#pin-D13').click();
    await expect(page.getByTestId('details-name')).toHaveText('D13');
    await expect(page.getByTestId('quiz-feedback')).toHaveCount(0);
    await expect(page.getByTestId('quiz-score')).toHaveText(fill(q.score, { score: 0 }));
    expect(
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations.map(
        (v) => v.id,
      ),
    ).toEqual([]);

    // Neveljaven predlog (»Ne vem«) med prekrivanjem: brez zastarelih oznak, prekrivanje se konča.
    await helperTab(page).click();
    await page.locator('[data-signal=unknown]').click();
    await expect(owner(page)).toHaveAttribute('data-owner', 'quiz');
    await expect(page.locator('[data-mark]')).toHaveCount(0);
    await expect(owner(page)).toHaveAttribute('data-picking', 'true');
    await expect(page.getByTestId('helper-show')).toHaveCount(0);

    // Sprememba izbir med prekrivanjem: oznake sledijo novemu predlogu.
    await page.locator('[data-signal="3v3"]').click();
    await expect(page.locator('[data-mark]')).toHaveCount(0);
    await page.getByTestId('helper-show').click();
    await page.locator('[data-iface=analog]').click();
    await expect(page.locator('#pin-A0')).toHaveAttribute('data-mark', 'ok');
    await expect(page.locator('#pin-D2')).not.toHaveAttribute('data-mark', /.*/);

    // Desni zavihek ne konča prekrivanja; »Nazaj na dejavnost« pod ploščo obnovi kviz.
    await page.getByRole('tab', { name: sl.details.title }).click();
    await expect(owner(page)).toHaveAttribute('data-owner', 'helper');
    await page.getByTestId('owner-back').click();
    await expect(owner(page)).toHaveAttribute('data-owner', 'quiz');
    await expect(page.locator('[data-mark]')).toHaveCount(0);
    await page.locator('#pin-D13').click();
    await expect(page.getByTestId('quiz-feedback')).toHaveText(fill(q.correctItem, { name: 'D13' }));
    await expect(page.getByTestId('quiz-score')).toHaveText(fill(q.score, { score: 1 }));

    // Čip pina v pomočniku: pin pokaže v prekrivanju in Podrobnostih, odziv in točke kviza ostanejo.
    await helperTab(page).click();
    await page.locator('[data-testid=helper-signal] [data-pin-chip=A1]').click();
    await expect(owner(page)).toHaveAttribute('data-owner', 'helper');
    await expect(page.getByTestId('details-name')).toHaveText('A1');
    await expect(page.getByTestId('quiz-score')).toHaveText(fill(q.score, { score: 1 }));
    // Dejanje dejavnosti med prekrivanjem: kviz spet upravlja ploščo.
    await page.getByTestId('quiz-next').click();
    await expect(owner(page)).toHaveAttribute('data-owner', 'quiz');
    await expect(page.getByTestId('quiz-question')).toHaveAttribute('data-question', 'i2c');
    await expect(page.locator('[data-mark]')).toHaveCount(0);

    // Menjava dejavnosti ali načina konča prekrivanje.
    await helperTab(page).click();
    await page.getByTestId('helper-show').click();
    await page.getByRole('tab', { name: sl.learn.tab.tour }).click();
    await expect(owner(page)).toHaveAttribute('data-owner', 'tour');
    await expect(page.getByTestId('owner-back')).toHaveCount(0);
    await page.getByRole('tab', { name: sl.learn.tab.quiz }).click();
    await page.getByTestId('helper-show').click();
    await page.getByTestId('view-top').click();
    await expect(page.locator('[data-mark]')).toHaveCount(0);
    await page.getByTestId('view-learn').click();
    await expect(owner(page)).toHaveAttribute('data-owner', 'quiz');
    await expect(owner(page)).toHaveAttribute('data-picking', 'true');
    await page.locator('#pin-A4').click();
    await expect(page.getByTestId('quiz-score')).toHaveText(fill(q.score, { score: 2 }));
    expect(errors).toEqual([]);
  });

  test('a choice answer during the overlay hands the board back; keyboard focus never falls to the page', async ({
    page,
  }) => {
    // Math.random = 0,5: 1. vprašanje SPI (klik), 2. vprašanje »linux« z izbiro odgovora.
    await page.addInitScript(() => {
      Math.random = () => 0.5;
    });
    const errors = await openApp(page, './#view=learn');
    const question = page.getByTestId('quiz-question');
    await page.getByTestId('quiz-start').click();
    await expect(question).toHaveAttribute('data-question', 'spi');
    await page.locator('#pin-D13').click();
    await page.getByTestId('quiz-next').click();
    await expect(question).toHaveAttribute('data-question', 'linux');
    await chooseHelper(page, 'digital', '3v3', '3v3');

    // »Pokaži na plošči« ↔ »Nazaj na dejavnost« se zamenjata na istem mestu; fokus ju sledi.
    await page.getByTestId('helper-show').focus();
    await page.keyboard.press('Enter');
    await expect(owner(page)).toHaveAttribute('data-owner', 'helper');
    await expect(page.getByTestId('helper-back')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(owner(page)).toHaveAttribute('data-owner', 'quiz');
    await expect(page.getByTestId('helper-show')).toBeFocused();

    // Čip pina skrije pomočnika: fokus gre na zavihek Podrobnosti.
    await page.locator('[data-testid=helper-signal] [data-pin-chip=D2]').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('details-name')).toHaveText('D2');
    await expect(page.getByRole('tab', { name: sl.details.title })).toBeFocused();

    // »Nazaj na dejavnost« pod ploščo izgine: fokus gre na zavihek kviza.
    await page.getByTestId('owner-back').focus();
    await page.keyboard.press('Enter');
    await expect(owner(page)).toHaveAttribute('data-owner', 'quiz');
    await expect(page.getByRole('tab', { name: sl.learn.tab.quiz })).toBeFocused();

    // Odgovor z izbiro med prekrivanjem je dejanje kviza: kviz spet upravlja ploščo, točka šteje.
    await helperTab(page).click();
    await page.getByTestId('helper-show').click();
    await expect(owner(page)).toHaveAttribute('data-owner', 'helper');
    const linux = board.quiz.find((x) => x.id === 'linux')!;
    expect(linux.type).toBe('choice');
    await page.locator(`[data-option="${(linux as { answer: number }).answer}"]`).click();
    await expect(owner(page)).toHaveAttribute('data-owner', 'quiz');
    await expect(page.getByTestId('owner-back')).toHaveCount(0);
    await expect(page.locator('[data-mark]')).toHaveCount(0);
    await expect(page.getByTestId('quiz-feedback')).toHaveClass(/ok/);
    await expect(page.getByTestId('quiz-score')).toHaveText(fill(q.score, { score: 2 }));
    expect(errors).toEqual([]);
  });

  test('direct links, reload and back / forward keep a consistent board context', async ({ page }) => {
    await fixedQuiz(page);
    const errors = await openApp(page, './#view=learn&pin=D13');
    await expect(owner(page)).toHaveAttribute('data-owner', 'quiz');
    await expect(page.getByTestId('details')).toHaveAttribute('data-selected', 'D13');
    await expect(page.getByTestId('quiz-start')).toBeVisible();

    await page.getByTestId('quiz-start').click();
    await page.locator('#pin-D13').click();
    await expect(page).toHaveURL(/#view=learn&pin=D13$/);
    // Ponovno nalaganje: stanje dejavnosti samo v seji; izbira iz povezave ostane.
    await page.reload();
    await expect(page.getByTestId('quiz-start')).toBeVisible();
    await expect(page.getByTestId('details')).toHaveAttribute('data-selected', 'D13');
    await expect(page.locator('[data-mark]')).toHaveCount(0);

    // Nazaj / naprej med načini: kviz obnovi svoj kontekst, primerjava svojega.
    await page.getByTestId('quiz-start').click();
    await page.locator('#pin-D13').click();
    await page.evaluate(() => (location.hash = '#view=compare'));
    await expect(page.getByTestId('compare-panel')).toBeVisible();
    await page.goBack();
    await expect(page.getByTestId('learn-panel')).toBeVisible();
    await expect(page.getByTestId('quiz-score')).toHaveText(fill(q.score, { score: 1 }));
    await expect(page.locator('#pin-D13')).toHaveAttribute('data-mark', 'ok');
    await expect(page.locator('[data-mark]')).toHaveCount(1);
    await page.goForward();
    await expect(page.getByTestId('compare-panel')).toBeVisible();
    await expect(page.locator('#part-jdigital')).toHaveAttribute('data-mark', 'ok');
    await expect(page.locator('#pin-D13')).not.toHaveAttribute('data-mark', 'ok');
    await page.goBack();
    await expect(page.locator('#pin-D13')).toHaveAttribute('data-mark', 'ok');
    await expect(owner(page)).toHaveAttribute('data-owner', 'quiz');
    expect(errors).toEqual([]);
  });
});

test('rapid switching of activities, modes and the helper overlay ends in the last owner’s context', async ({
  page,
}) => {
  await fixedQuiz(page);
  const errors = await openApp(page, './#view=learn');
  await page.getByTestId('quiz-start').click();
  await page.locator('#pin-D13').click();
  await page.getByRole('tab', { name: sl.learn.tab.helper }).click();
  await page.locator('[data-iface=analog]').click();
  await page.locator('[data-supply="3v3"]').click();
  await page.locator('[data-signal="3v3"]').click();
  // Brez čakanja na animacije (obrat, povečava) in brez čakanja na posodobitev DOM med kliki.
  for (let round = 0; round < 5; round++) {
    await page.evaluate(() => {
      const click = (sel: string) => document.querySelector<HTMLElement>(sel)?.click();
      for (const sel of [
        '#learn-tab-tour',
        '[data-testid=tour-start]',
        '[data-testid=helper-show]',
        '#learn-tab-quiz',
        '[data-testid=view-compare]',
        '[data-testid=view-learn]',
        '[data-testid=helper-show]',
        '#learn-tab-tour',
        '#learn-tab-quiz',
        '[data-testid=view-bottom]',
        '[data-testid=view-learn]',
      ])
        click(sel);
    });
    await page.getByTestId('helper-show').click();
    await page.getByTestId('owner-back').click();
  }
  await expect(page.getByTestId('board-owner')).toHaveAttribute('data-owner', 'quiz');
  await expect(page.locator('[data-mark]')).toHaveCount(1);
  await expect(page.locator('#pin-D13')).toHaveAttribute('data-mark', 'ok');
  await expect(page.getByTestId('details')).toHaveAttribute('data-selected', 'D13');
  await expect(page.getByTestId('quiz-score')).toHaveText(fill(sl.learn.quiz.score, { score: 1 }));
  await expect(page.locator('#pin-D13')).toBeVisible();
  // Ogled je med kliki začel in ostal na koraku 1; ob prevzemu spet pokaže svoj korak.
  await page.getByRole('tab', { name: sl.learn.tab.tour }).click();
  await expect(page.locator('[data-mark=hint]')).toHaveCount(1);
  await expect(page.locator('[data-mark]')).toHaveCount(1);
  expect(errors).toEqual([]);
});
