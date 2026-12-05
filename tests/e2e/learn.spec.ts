import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import board from '../../src/data/board.json' with { type: 'json' };
import { onSide, openApp, pick } from './helpers';

/** Faza 4: primerjava z UNO R3, kviz, vodeni ogled, pomočnik projekta. */
test.use({ reducedMotion: 'reduce' });

const axe = async (page: Page) => {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.length}× – ${v.help}`);
};

/** Odgovor »Kje je …?« za vsako vprašanje: element s plošče (stran, kjer je). */
const FIND: Record<string, { id: string; side: 'top' | 'bottom' }> = {
  spi: { id: 'pin-D13', side: 'top' },
  i2c: { id: 'part-qwiic', side: 'top' },
  pwm: { id: 'pin-D9', side: 'top' },
  a0: { id: 'pin-A0', side: 'top' },
  adc: { id: 'pin-A2', side: 'top' },
  uart: { id: 'pin-D0', side: 'top' },
  mpu: { id: 'part-qrb2210', side: 'top' },
  mcu: { id: 'part-stm32u585', side: 'bottom' },
  wifi: { id: 'part-wcbn3536a', side: 'top' },
  usbc: { id: 'part-usb-c', side: 'top' },
  matrix: { id: 'part-led-matrix', side: 'top' },
  camera: { id: 'part-jmedia', side: 'bottom' },
};

test('comparison with UNO R3 marks compatible and extra parts and explains the 5 V pins', async ({
  page,
}) => {
  const errors = await openApp(page);
  await page.getByTestId('view-compare').click();
  await expect(page.getByTestId('view-compare')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('compare-panel')).toBeVisible();
  await expect(page).toHaveURL(/#view=compare$/);
  await expect(page.locator('#part-jdigital')).toHaveAttribute('data-mark', 'ok');
  await expect(page.locator('#part-qwiic')).toHaveAttribute('data-mark', 'new');
  await expect(page.locator('[data-group=compatible] [data-compare=shields]')).toContainText('JDIGITAL');
  // Številke UNO R3 iz uradnega datasheeta R3 (D-053), z ločenimi viri.
  const logic = page.locator('[data-testid=compare-table] [data-row=logic]');
  await expect(logic).toContainText('MCU 3,3 V');
  await expect(logic).toContainText('5 V · IOREF = 5 V');
  await expect(logic.getByRole('link', { name: 'Datasheet UNO R3 (A000066), stran 10' })).toHaveAttribute(
    'href',
    'https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf#page=10',
  );
  await expect(page.locator('[data-r3=logic]')).toContainText('5 V logiko');
  await expect(page.getByTestId('r3-source')).toContainText('CC BY-SA 4.0');
  await page.locator('[data-compare=logic]').click();
  await expect(page.getByTestId('focus-r3')).toContainText('UNO R3 dela s 5 V logiko');
  await page.locator('[data-compare=no5v]').click();
  await expect(page.locator('#pin-A0')).toHaveAttribute('data-mark', 'warn');
  await expect(page.locator('#pin-D3')).toHaveAttribute('data-mark', 'warn');
  await expect(page.locator('#part-jdigital')).not.toHaveAttribute('data-mark', /.*/);
  await expect(page.getByTestId('details')).toHaveAttribute('data-kind', 'compare');
  await expect(page.getByTestId('focus-members')).toContainText('A0');
  await expect(page.getByTestId('focus-no5v')).toContainText('D3');
  expect(await axe(page)).toEqual([]);
  await page.getByTestId('view-top').click();
  await expect(page.locator('[data-frame=parts]')).toBeVisible();
  await expect(page.locator('#part-jdigital')).not.toHaveAttribute('data-mark', /.*/);
  expect(errors).toEqual([]);
});

test('quiz: all questions can be answered on the board or by choice; score counts', async ({ page }) => {
  const errors = await openApp(page, './#view=learn');
  await expect(page.getByTestId('learn-panel')).toBeVisible();
  await page.getByTestId('quiz-start').click();
  for (let n = 0; n < 8; n++) {
    const id = (await page.getByTestId('quiz-question').getAttribute('data-question'))!;
    const q = board.quiz.find((x) => x.id === id)!;
    if (q.type === 'choice') {
      await page.locator(`[data-option="${q.answer}"]`).click();
    } else {
      await onSide(page, FIND[id].side);
      await pick(page, FIND[id].id);
    }
    await expect(page.getByTestId('quiz-feedback'), id).toHaveClass(/ok/);
    await expect(page.getByTestId('quiz-score')).toContainText(String(n + 1));
    await page.getByTestId('quiz-next').click();
  }
  await expect(page.getByTestId('quiz-result')).toContainText('8 od 8');
  expect(errors).toEqual([]);
});

test('quiz: a wrong answer gives feedback, after two the answer can be shown (no point)', async ({
  page,
}) => {
  await openApp(page, './#view=learn');
  await page.getByTestId('quiz-start').click();
  // Poišči vprašanje »Kje je …?« na zgornji strani (preskoči druga z izbiro odgovora).
  for (let n = 0; n < 8; n++) {
    const id = (await page.getByTestId('quiz-question').getAttribute('data-question'))!;
    const q = board.quiz.find((x) => x.id === id)!;
    if (q.type === 'find' && FIND[id].side === 'top' && id !== 'a0') break;
    if (q.type === 'choice') await page.locator(`[data-option="${q.answer}"]`).click();
    else {
      await onSide(page, FIND[id].side);
      await pick(page, FIND[id].id);
    }
    await page.getByTestId('quiz-next').click();
  }
  const before = await page.getByTestId('quiz-score').textContent();
  const id = (await page.getByTestId('quiz-question').getAttribute('data-question'))!;
  test.skip(board.quiz.find((x) => x.id === id)!.type !== 'find', 'no top-side find question drawn');
  await onSide(page, 'top');
  await pick(page, 'part-pm4125');
  await expect(page.getByTestId('quiz-feedback')).toHaveClass(/no/);
  await expect(page.getByTestId('quiz-reveal')).toHaveCount(0);
  await pick(page, 'part-pm4125');
  await page.getByTestId('quiz-reveal').click();
  await expect(page.locator('[data-mark=hint]').first()).toBeAttached();
  await pick(page, FIND[id].id);
  await expect(page.getByTestId('quiz-score')).toHaveText(before!);
  expect(await axe(page)).toEqual([]);
});

test('guided tour walks through the steps, flips to the bottom side and ends', async ({ page }) => {
  await openApp(page, './#view=learn');
  await page.getByRole('tab', { name: 'Vodeni ogled' }).click();
  await page.getByTestId('tour-start').click();
  for (let i = 0; i < board.tour.length; i++) {
    const s = board.tour[i];
    await expect(page.getByTestId('tour-step')).toHaveText(`Korak ${i + 1} od ${board.tour.length}`);
    await expect(page.locator(`#${s.kind}-${s.id}`)).toHaveAttribute('data-mark', 'hint');
    await expect(page.locator(`#${s.kind}-${s.id}`)).toHaveClass(/selected/);
    if (s.id === 'stm32u585') await expect(page.getByTestId('board-bottom')).toBeVisible();
    await page.getByTestId('tour-next').click();
  }
  await expect(page.getByTestId('tour-start')).toHaveText('Začni znova');
});

test('project helper: separate supply and signal voltage, no wiring when unknown, I²C buses, QWIIC limits', async ({
  page,
}) => {
  await openApp(page, './#view=learn');
  // Pomočnik je v desnem stolpcu (kontekstna pomoč, D-060).
  await page.getByRole('tab', { name: 'Pomočnik projekta' }).click();
  await expect(page.getByTestId('helper-result')).toContainText('Izberi vse tri možnosti');
  await expect(page.getByTestId('helper-show')).toHaveCount(0);
  // Analogni senzor, napajanje 5 V, signal 5 V.
  await page.locator('[data-iface=analog]').click();
  await page.locator('[data-supply="5v"]').click();
  await page.locator('[data-signal="5v"]').click();
  await expect(page.locator('[data-testid=helper-signal] [data-pin-chip=A0]')).toBeVisible();
  await expect(page.locator('[data-note=divider]')).toBeVisible();
  await expect(page.locator('[data-note=out5v]')).toContainText('Največjega toka datasheet ne navaja');
  await expect(page.locator('[data-testid=helper-power] [data-pin-chip="5V"]')).toBeVisible();
  // Plošča se označi samo na zahtevo »Pokaži na plošči«.
  await expect(page.locator('[data-mark]')).toHaveCount(0);
  await page.getByTestId('helper-show').click();
  await expect(page.locator('#pin-A0')).toHaveAttribute('data-mark', 'warn');
  // PWM pri 5 V signalu: D3 ne prenese 5 V, zato ga ni med predlogi.
  await page.locator('[data-iface=pwm]').click();
  await expect(page.locator('[data-testid=helper-signal] [data-pin-chip=D3]')).toHaveCount(0);
  await expect(page.locator('[data-note=d3]')).toBeVisible();
  // Napajanje 5 V, signal 3,3 V: napajalni pin sledi napajanju, signalni pini signalu (D3 spet primeren).
  await page.locator('[data-signal="3v3"]').click();
  await expect(page.locator('[data-testid=helper-signal] [data-pin-chip=D3]')).toBeVisible();
  await expect(page.locator('[data-testid=helper-power] [data-pin-chip="5V"]')).toBeVisible();
  // Tipkovnica: puščica premakne izbiro napetosti signala na »Ne vem« – priklopa ne predlagamo.
  await page.locator('[data-signal="3v3"]').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-signal=unknown]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('helper-unknown')).toContainText('Senzorja še ne priklapljaj');
  await expect(page.locator('[data-note=check]')).toBeVisible();
  await expect(page.getByTestId('helper-signal')).toHaveCount(0);
  await expect(page.getByTestId('helper-power')).toHaveCount(0);
  // Brez veljavnega predloga se prekrivanje konča: nič označenega, plošča spet pripada kvizu.
  await expect(page.locator('[data-mark]')).toHaveCount(0);
  await expect(page.getByTestId('board-owner')).toHaveAttribute('data-owner', 'quiz');
  await expect(page.getByTestId('helper-show')).toHaveCount(0);
  // I²C pri 3,3 V: tri ločena vodila s svojima SDA in SCL; QWIIC z napajanjem +3V3 OUT.
  await page.locator('[data-iface=i2c]').click();
  await page.locator('[data-supply="3v3"]').click();
  await page.locator('[data-signal="3v3"]').click();
  await page.getByTestId('helper-show').click();
  const buses = page.getByTestId('helper-buses');
  await expect(buses.locator('[data-bus]')).toHaveCount(3);
  await expect(buses.locator('[data-bus=I2C2]')).toContainText('D20');
  await expect(buses.locator('[data-bus=I2C2]')).toContainText('D21');
  await expect(buses.locator('[data-bus=I2C3]')).toContainText('A4');
  await expect(buses.locator('[data-bus=I2C4] [data-pin-chip=QWIIC-2]')).toBeVisible();
  await expect(page.locator('[data-note=qwiicPower]')).toContainText('samo s 3,3 V');
  await expect(page.locator('#part-qwiic')).toHaveAttribute('data-mark', /ok|hint/);
  // I²C s 5 V napajanjem: QWIIC ni predlagan, opozorilo ostane.
  await page.locator('[data-supply="5v"]').click();
  await expect(buses.locator('[data-bus]')).toHaveCount(2);
  await expect(buses.locator('[data-bus=I2C4]')).toHaveCount(0);
  await expect(page.locator('[data-note=qwiic]')).toBeVisible();
  // Čip pina odpre Podrobnosti (desni zavihek) in pin pokaže na plošči.
  await buses.locator('[data-pin-chip=D20]').click();
  await expect(page.getByRole('tab', { name: 'Podrobnosti' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('details-name')).toHaveText('D20');
  await expect(page.locator('#pin-D20')).toHaveClass(/selected/);
  expect(await axe(page)).toEqual([]);
});

test('learning mode in English and its tabs work with the keyboard', async ({ page }) => {
  await openApp(page, './#view=learn');
  await page.getByRole('button', { name: 'angleščina' }).click();
  await expect(page.getByRole('tab', { name: 'Quiz' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Quiz' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Guided tour' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('tour-start')).toHaveText('Start the tour');
  // Desni stolpec: Details · Project helper, s puščicami.
  await page.getByRole('tab', { name: 'Details' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Project helper' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: 'Project helper' })).toBeFocused();
  await expect(page.getByTestId('helper')).toBeVisible();
  await expect(page.getByTestId('board-owner')).toContainText('The guided tour controls the board now.');
});
