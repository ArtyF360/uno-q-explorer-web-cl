import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { board, partById, pinById } from '../../src/lib/board';
import { accepts, advise, answersOf, shuffled } from '../../src/lib/learn';
import type { Localized, QuizQuestion } from '../../src/lib/types';

const pages = board.meta.datasheet.pages;
const localized = (l: Localized) => l.sl.trim().length > 0 && l.en.trim().length > 0;
const quiz = (id: string) => board.quiz.find((q) => q.id === id)!;

describe('comparison with UNO R3 (UNO Q datasheet + official UNO R3 datasheet, D-053)', () => {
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
  it('UNO Q statements stay UNO Q only; UNO R3 values are separate and cite the R3 datasheet', () => {
    const r3 = board.compare.r3;
    for (const it of items) {
      expect(`${it.text.sl} ${it.text.en}`, it.id).not.toMatch(/R3/);
      if (!it.r3) continue;
      expect(localized(it.r3.text), it.id).toBe(true);
      expect(it.r3.page, it.id).toBeGreaterThanOrEqual(1);
      expect(it.r3.page, it.id).toBeLessThanOrEqual(r3.pages);
    }
    expect(items.find((i) => i.id === 'logic')!.r3!.page).toBe(10);
  });
  it('the table cites pages of both datasheets for every value', () => {
    const r3 = board.compare.r3;
    expect(board.compare.table.length).toBeGreaterThanOrEqual(6);
    for (const row of board.compare.table) {
      expect(localized(row.label) && localized(row.q.value) && localized(row.r3.value), row.id).toBe(true);
      expect(row.q.pages.length && row.r3.pages.length, row.id).toBeTruthy();
      for (const pg of row.q.pages) expect(pg, row.id).toBeLessThanOrEqual(pages);
      for (const pg of row.r3.pages) expect(pg, row.id).toBeLessThanOrEqual(r3.pages);
    }
    const logic = board.compare.table.find((r) => r.id === 'logic')!;
    expect(logic.r3.value.sl).toContain('5 V');
    expect(logic.q.value.sl).toContain('3,3 V');
  });
  it('pins the official UNO R3 datasheet (sha256 of the reference copy, CC BY-SA 4.0)', () => {
    const r3 = board.compare.r3;
    expect(r3.sku).toBe('A000066');
    expect(r3.url).toBe('https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf');
    expect(createHash('sha256').update(readFileSync(r3.file)).digest('hex')).toBe(r3.sha256);
    expect(r3.license).toBe('CC BY-SA 4.0');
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

describe('project helper (safety rules, D-049 / D-054)', () => {
  const ifaces = board.helper.interfaces;
  const iface = (id: string) => ifaces.find((i) => i.id === id)!;
  const volts = ['3v3', '5v', 'unknown'] as const;
  const known = ['3v3', '5v'] as const;
  const allSignal = (a: ReturnType<typeof advise>) => [
    ...a.signal,
    ...a.buses.flatMap((b) => [b.sda, b.scl]),
  ];

  it('suggests only 3.3 V MCU pins on JDIGITAL, JANALOG, JSPI and QWIIC', () => {
    for (const it of ifaces)
      for (const id of [...it.pins, ...(it.buses ?? []).flatMap((b) => [b.sda, b.scl])]) {
        const p = pinById.get(id)!;
        expect(p.domain, id).toBe('mcu');
        expect(['JDIGITAL', 'JANALOG', 'JSPI', 'QWIIC'], id).toContain(p.header);
      }
  });

  it('unknown supply or signal voltage: no pins, no power pin, »do not connect yet« note', () => {
    for (const it of ifaces)
      for (const s of volts)
        for (const g of volts) {
          if (s !== 'unknown' && g !== 'unknown') continue;
          const a = advise(it, s, g);
          expect(a.connect, `${it.id} ${s} ${g}`).toBe(false);
          expect(allSignal(a)).toEqual([]);
          expect(a.power).toBeNull();
          expect(a.gnd).toBeNull();
          expect(a.notes).toEqual(expect.arrayContaining(['check', 'logic', 'mpu']));
        }
  });

  it('known voltages: logic and 1.8 V notes, valid note pages, signal, power and ground pins', () => {
    for (const it of ifaces)
      for (const s of known)
        for (const g of known) {
          const a = advise(it, s, g);
          expect(a.connect).toBe(true);
          expect(a.notes, `${it.id} ${s} ${g}`).toEqual(expect.arrayContaining(['logic', 'mpu']));
          for (const n of a.notes) expect(board.helper.notes[n].page, n).toBeLessThanOrEqual(pages);
          expect(a.gnd!.category).toBe('gnd');
          expect(allSignal(a).length, `${it.id} ${s} ${g}`).toBeGreaterThan(0);
        }
  });

  it('the power pin follows the supply voltage, independent of the signal voltage', () => {
    for (const it of ifaces)
      for (const g of known) {
        const low = advise(it, '3v3', g);
        expect(low.power!.supply?.output?.voltage, it.id).toBe(3.3);
        expect(low.notes).toContain('out3v3');
        const high = advise(it, '5v', g);
        expect(high.power!.id).toBe('5V');
        expect(high.notes).toContain('out5v');
      }
  });

  it('5 V signal: never suggests a pin that does not tolerate 5 V, except analog with the divider note', () => {
    for (const it of ifaces)
      for (const s of known) {
        const a = advise(it, s, '5v');
        if (it.id === 'analog') expect(a.notes).toContain('divider');
        else for (const p of allSignal(a)) expect(p.tolerant5V, `${it.id} ${p.id}`).not.toBe('no');
      }
    const pwm = advise(iface('pwm'), '5v', '5v');
    expect(pwm.signal.map((p) => p.id)).not.toContain('D3');
    expect(pwm.notes).toContain('d3');
    expect(advise(iface('pwm'), '5v', '3v3').signal.map((p) => p.id)).toContain('D3');
    expect(advise(iface('i2c'), '3v3', '5v').notes).toContain('i2c5v');
    expect(advise(iface('spi'), '5v', '5v').notes).toContain('spi5v');
    expect(advise(iface('digital'), '3v3', '5v').notes).toContain('ft');
  });

  it('I²C: whole buses with SDA and SCL from the same bus; QWIIC only at 3.3 V supply and signal', () => {
    const groupOf = (id: string) => pinById.get(id)!.groups.find((g) => g.startsWith('I2C'));
    for (const s of known)
      for (const g of known) {
        const a = advise(iface('i2c'), s, g);
        expect(a.signal).toEqual([]);
        for (const b of a.buses) {
          expect(groupOf(b.sda.id), b.group).toBe(b.group);
          expect(groupOf(b.scl.id), b.group).toBe(b.group);
          expect(b.sda.label).toMatch(/SDA|A4|D20/);
        }
        const hasQwiic = a.buses.some((b) => b.sda.header === 'QWIIC');
        expect(hasQwiic, `${s} ${g}`).toBe(s === '3v3' && g === '3v3');
        expect(a.notes).toEqual(expect.arrayContaining(['buses', 'pullup', 'qwiic', 'qwiicPower']));
      }
    const low = advise(iface('i2c'), '3v3', '3v3');
    expect(low.buses.map((b) => b.group)).toEqual(['I2C4', 'I2C2', 'I2C3']);
    const qwiic = low.buses[0];
    expect(qwiic.power!.supply?.output?.voltage).toBe(3.3);
    expect(qwiic.gnd!.category).toBe('gnd');
  });
});
