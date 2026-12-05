import { describe, expect, it } from 'vitest';
import { board, partById, pinById } from '../../src/lib/board';
import { accepts, advise, answersOf, shuffled } from '../../src/lib/learn';
import type { Localized, QuizQuestion } from '../../src/lib/types';

const pages = board.meta.datasheet.pages;
const localized = (l: Localized) => l.sl.trim().length > 0 && l.en.trim().length > 0;
const quiz = (id: string) => board.quiz.find((q) => q.id === id)!;

describe('comparison with UNO R3 (only UNO Q datasheet statements)', () => {
  const items = board.compare.groups.flatMap((g) => g.items);
  it('has the three groups with items, pages and both languages', () => {
    expect(board.compare.groups.map((g) => g.id)).toEqual(['compatible', 'careful', 'added']);
    for (const it of items) {
      expect(localized(it.label) && localized(it.text), it.id).toBe(true);
      expect(it.page, it.id).toBeGreaterThanOrEqual(1);
      expect(it.page, it.id).toBeLessThanOrEqual(pages);
      for (const id of it.parts) expect(partById.has(id), id).toBe(true);
      for (const id of it.pins) expect(pinById.has(id), id).toBe(true);
    }
  });
  it('UNO shields fit JDIGITAL and JANALOG (p. 9); the 5 V warning names A0–A5 and D3', () => {
    const shields = items.find((i) => i.id === 'shields')!;
    expect(shields.parts).toEqual(['jdigital', 'janalog']);
    expect(shields.page).toBe(9);
    const no5v = items.find((i) => i.id === 'no5v')!;
    for (const id of no5v.pins) expect(pinById.get(id)!.tolerant5V, id).not.toBe('input');
    expect(no5v.pins).toEqual(expect.arrayContaining(['A0', 'A1', 'D3']));
  });
  it('states no UNO R3 values (the datasheet has none)', () => {
    for (const it of items) expect(`${it.text.sl} ${it.text.en}`, it.id).not.toMatch(/R3/);
  });
});

describe('quiz', () => {
  it('has unique ids, both languages and valid answers', () => {
    expect(new Set(board.quiz.map((q) => q.id)).size).toBe(board.quiz.length);
    expect(board.quiz.length).toBeGreaterThanOrEqual(8);
    for (const q of board.quiz) {
      expect(localized(q.prompt), q.id).toBe(true);
      if (q.type === 'choice') {
        expect(q.answer, q.id).toBeLessThan(q.options.length);
        expect(q.options.every(localized) && localized(q.explain), q.id).toBe(true);
        expect(q.page, q.id).toBeLessThanOrEqual(pages);
      } else {
        // Vsaj en odgovor mora biti mogoče klikniti (del ali pin z lego na plošči).
        const clickable = answersOf(q).filter((a) =>
          a.kind === 'part' ? partById.has(a.id) : pinById.get(a.id)?.x != null,
        );
        expect(clickable.length, q.id).toBeGreaterThan(0);
        for (const id of q.accept.parts) expect(partById.has(id), id).toBe(true);
        for (const id of q.accept.pins) expect(pinById.has(id), id).toBe(true);
      }
    }
  });
  it('choice answers agree with board.json (voltages, 5 V tolerance, VIN, LED count)', () => {
    const answer = (id: string) => {
      const q = quiz(id) as Extract<QuizQuestion, { type: 'choice' }>;
      return q.options[q.answer].en;
    };
    expect(answer('volt-mcu')).toBe('3.3 V');
    expect(board.pins.filter((p) => p.header === 'JDIGITAL' && p.domain === 'mcu').length).toBeGreaterThan(0);
    expect(answer('volt-jctl')).toBe('1.8 V');
    expect(board.pins.filter((p) => p.header === 'JCTL' && p.domain === 'mcu')).toEqual([]);
    expect(answer('a0-5v')).toBe('No');
    expect(pinById.get('A0')!.tolerant5V).toBe('no');
    expect(answer('vin')).toBe('7–24 V');
    expect(pinById.get('VIN')!.supply?.input).toMatchObject({ voltageMin: 7, voltageMax: 24 });
    expect(answer('leds')).toBe('104');
  });
  it('»Where is SPI?« accepts SPI pins on both headers, not A0; »I²C« accepts the QWIIC part', () => {
    const spi = quiz('spi');
    expect(accepts(spi, { kind: 'pin', id: 'D13' })).toBe(true);
    expect(accepts(spi, { kind: 'pin', id: 'JSPI-1' })).toBe(true);
    expect(accepts(spi, { kind: 'pin', id: 'A0' })).toBe(false);
    expect(accepts(quiz('i2c'), { kind: 'part', id: 'qwiic' })).toBe(true);
    expect(accepts(quiz('mcu'), { kind: 'part', id: 'stm32u585' })).toBe(true);
    expect(accepts(quiz('volt-mcu'), { kind: 'pin', id: 'D13' })).toBe(false);
  });
  it('shuffles without losing questions', () => {
    let seed = 1;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const ids = shuffled(board.quiz, rand).map((q) => q.id);
    expect([...ids].sort()).toEqual(board.quiz.map((q) => q.id).sort());
  });
});

describe('guided tour', () => {
  it('visits existing parts and pins once, on both sides', () => {
    const keys = board.tour.map((s) => `${s.kind}-${s.id}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const s of board.tour)
      expect(s.kind === 'part' ? partById.has(s.id) : pinById.has(s.id), s.id).toBe(true);
    expect(board.tour.some((s) => s.kind === 'part' && partById.get(s.id)!.side === 'bottom')).toBe(true);
  });
});

describe('project helper (safety rules)', () => {
  const ifaces = board.helper.interfaces;
  const volts = ['3v3', '5v', 'unknown'] as const;
  it('suggests only 3.3 V MCU pins on JDIGITAL, JANALOG, JSPI and QWIIC', () => {
    for (const it of ifaces)
      for (const id of it.pins) {
        const p = pinById.get(id)!;
        expect(p.domain, id).toBe('mcu');
        expect(['JDIGITAL', 'JANALOG', 'JSPI', 'QWIIC'], id).toContain(p.header);
      }
  });
  it('every advice has the 3.3 V logic and 1.8 V notes, valid note pages and power / ground pins', () => {
    for (const it of ifaces)
      for (const v of volts) {
        const a = advise(it, v);
        expect(a.notes, `${it.id} ${v}`).toEqual(expect.arrayContaining(['logic', 'mpu']));
        for (const n of a.notes) expect(board.helper.notes[n].page, n).toBeLessThanOrEqual(pages);
        expect(a.gnd.category).toBe('gnd');
        expect(a.signal.length, `${it.id} ${v}`).toBeGreaterThan(0);
      }
  });
  it('3.3 V sensors get +3V3; 5 V sensors get +5V with the »current not stated« note', () => {
    for (const it of ifaces) {
      expect(advise(it, '3v3').power.supply?.output?.voltage, it.id).toBe(3.3);
      expect(advise(it, 'unknown').power.supply?.output?.voltage, it.id).toBe(3.3);
      const five = advise(it, '5v');
      expect(five.power.id).toBe('5V');
      expect(five.notes).toContain('out5v');
    }
  });
  it('5 V: never suggests a pin that does not tolerate 5 V, except analog with the divider note', () => {
    for (const it of ifaces) {
      const a = advise(it, '5v');
      if (it.id === 'analog') expect(a.notes).toContain('divider');
      else for (const p of a.signal) expect(p.tolerant5V, `${it.id} ${p.id}`).not.toBe('no');
    }
    const pwm = advise(
      ifaces.find((i) => i.id === 'pwm')!,
      '5v',
    );
    expect(pwm.signal.map((p) => p.id)).not.toContain('D3');
    expect(pwm.notes).toContain('d3');
    expect(
      advise(
        ifaces.find((i) => i.id === 'i2c')!,
        '5v',
      ).notes,
    ).toContain('i2c5v');
    expect(
      advise(
        ifaces.find((i) => i.id === 'spi')!,
        '5v',
      ).notes,
    ).toContain('spi5v');
    expect(
      advise(
        ifaces.find((i) => i.id === 'digital')!,
        '5v',
      ).notes,
    ).toContain('ft');
  });
});
