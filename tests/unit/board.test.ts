import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import boardJson from '../../src/data/board.json';
import categories from '../../src/data/categories.json';
import sl from '../../src/i18n/sl.json';
import en from '../../src/i18n/en.json';
import { partBox, shapeBox } from '../../src/lib/board';
import type { Board } from '../../src/lib/types';

const board = boardJson as unknown as Board;
const pinCats = new Set(categories.pinCategories.map((c) => c.id));
const partCats = new Set(categories.partCategories.map((c) => c.id));
const pin = (id: string) => board.pins.find((p) => p.id === id)!;
const DATASHEET_PAGES = 44;
const lookup = (dict: unknown, key: string): unknown =>
  key
    .split('.')
    .reduce<unknown>(
      (n, k) => (n && typeof n === 'object' ? (n as Record<string, unknown>)[k] : undefined),
      dict,
    );

describe('board.json – datasheet reference', () => {
  it('meta pins the exact revision 16 file (sha256 of the reference copy)', () => {
    const ds = board.meta.datasheet;
    expect(ds.revision).toBe(16);
    expect(ds.pages).toBe(DATASHEET_PAGES);
    const sha = createHash('sha256').update(readFileSync(ds.file)).digest('hex');
    expect(sha).toBe(ds.sha256);
  });

  it('reference link points to the same file at a fixed Git commit', () => {
    const ds = board.meta.datasheet;
    const m = /^https:\/\/github\.com\/ArtyF360\/uno-q-explorer-web-cl\/blob\/([0-9a-f]{40})\/(.+)$/.exec(
      ds.referenceUrl,
    );
    expect(m, ds.referenceUrl).not.toBeNull();
    expect(m![2]).toBe(ds.file);
    // V polnem klonu preverimo še vsebino na tem commitu (CI klonira plitvo – takrat commita ni in preskočimo).
    let blob: Buffer | null;
    try {
      blob = execFileSync('git', ['show', `${m![1]}:${ds.file}`], {
        maxBuffer: 64 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'ignore'],
      });
    } catch {
      blob = null;
    }
    if (blob) expect(createHash('sha256').update(blob).digest('hex')).toBe(ds.sha256);
  });
});

describe('board.json – structure', () => {
  it('ids are unique and follow the hotspot naming', () => {
    const ids = [...board.pins.map((p) => `pin-${p.id}`), ...board.parts.map((p) => `part-${p.id}`)];
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^(pin|part)-[A-Za-z0-9-]+$/);
  });

  it('every header has exactly its pin count, numbered 1..N', () => {
    for (const h of board.headers) {
      const nums = board.pins
        .filter((p) => p.header === h.id)
        .map((p) => p.headerPin)
        .sort((a, b) => a - b);
      expect(nums, h.id).toEqual(Array.from({ length: h.pins }, (_, i) => i + 1));
      expect(board.parts.find((p) => p.id === h.part)?.header, h.id).toBe(h.id);
    }
  });

  it('top side has all 52 pins of JDIGITAL, JANALOG, JCTL, JSPI and QWIIC', () => {
    expect(board.pins.filter((p) => p.side === 'top')).toHaveLength(18 + 14 + 10 + 6 + 4);
  });

  it('categories, domains and 5 V tolerance use known values', () => {
    for (const p of board.pins) {
      expect(pinCats.has(p.category), p.id).toBe(true);
      expect([null, 'mcu', 'mpu', 'power']).toContain(p.domain);
      expect([null, 'input', 'digital', 'no']).toContain(p.tolerant5V);
    }
    for (const p of board.parts) expect(partCats.has(p.category), p.id).toBe(true);
  });

  it('datasheet pages exist in the 44-page manual', () => {
    for (const x of [...board.pins, ...board.parts]) {
      if (x.datasheetPage !== null) {
        expect(x.datasheetPage, x.id).toBeGreaterThanOrEqual(1);
        expect(x.datasheetPage, x.id).toBeLessThanOrEqual(DATASHEET_PAGES);
      }
    }
  });

  it('related parts point to existing parts', () => {
    const ids = new Set(board.parts.map((p) => p.id));
    for (const p of board.parts) for (const r of p.related) expect(ids.has(r), `${p.id} → ${r}`).toBe(true);
  });
});

describe('board.json – texts', () => {
  it('all texts are non-empty in both languages', () => {
    const texts = [
      ...board.pins.flatMap((p) => [p.text, ...(p.note ? [p.note] : [])]),
      ...board.parts.flatMap((p) => [
        p.label,
        p.text,
        ...p.features,
        ...(p.electrical ? [p.electrical] : []),
      ]),
    ];
    for (const t of texts) {
      expect(t.sl.trim(), JSON.stringify(t)).not.toBe('');
      expect(t.en.trim(), JSON.stringify(t)).not.toBe('');
    }
  });

  it('every group and translated function has a translation in both languages', () => {
    for (const p of board.pins) {
      for (const g of p.groups) for (const d of [sl, en]) expect(lookup(d, `groups.${g}`), g).toBeTruthy();
      for (const f of p.functions.filter((f) => f.startsWith('fn:'))) {
        for (const d of [sl, en]) expect(lookup(d, `fn.${f.slice(3)}`), f).toBeTruthy();
      }
    }
    for (const c of partCats) for (const d of [sl, en]) expect(lookup(d, `partCategories.${c}`)).toBeTruthy();
  });

  it('never uses the wrong simplification "5 V destroys the pin"', () => {
    const all = JSON.stringify(board) + JSON.stringify(sl) + JSON.stringify(en);
    expect(all).not.toMatch(/uniči|destroy/i);
  });
});

describe('board.json – geometry', () => {
  const placed = board.pins.filter((p) => p.x !== null && p.y !== null) as (Board['pins'][number] & {
    x: number;
    y: number;
  })[];

  it('placed pins lie on the board and inside their header outline', () => {
    for (const p of placed) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(board.meta.board.width);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(board.meta.board.height);
      const header = board.parts.find((x) => x.header === p.header)!;
      const inside = header.shapes
        .map(shapeBox)
        .some((b) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h);
      expect(inside, p.id).toBe(true);
    }
  });

  it('pin hotspots (r = 7.5) do not overlap', () => {
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const d = Math.hypot(placed[i].x - placed[j].x, placed[i].y - placed[j].y);
        expect(d, `${placed[i].id} ↔ ${placed[j].id}`).toBeGreaterThanOrEqual(15);
      }
    }
  });

  it('QWIIC pins have no position (pin 1 orientation is not in the datasheet)', () => {
    for (const p of board.pins.filter((p) => p.header === 'QWIIC')) expect([p.x, p.y]).toEqual([null, null]);
  });

  it('part outlines stay inside the illustration viewBox', () => {
    const [vx, vy, vw, vh] = board.meta.viewBox;
    for (const part of board.parts) {
      const b = partBox(part);
      expect(b.x, part.id).toBeGreaterThanOrEqual(vx);
      expect(b.y, part.id).toBeGreaterThanOrEqual(vy);
      expect(b.x + b.w, part.id).toBeLessThanOrEqual(vx + vw);
      expect(b.y + b.h, part.id).toBeLessThanOrEqual(vy + vh);
    }
  });
});

describe('board.json – accuracy rules (datasheet rev 16)', () => {
  it('A0, A1 and D3 are marked as not 5 V tolerant (spec rule: always warn)', () => {
    for (const id of ['A0', 'A1', 'D3']) expect(pin(id).tolerant5V, id).toBe('no');
  });

  it('on JDIGITAL / JANALOG only A0, A1 and D3 are not 5 V tolerant (datasheet 9.6, 9.7)', () => {
    // Velja samo za ta dva konektorja: tam datasheet izrecno navede toleranco vseh pinov. Drugi konektorji
    // (npr. 1,8 V pini na spodnji strani) lahko imajo `no` ali `null`.
    const no = board.pins.filter((p) => ['JDIGITAL', 'JANALOG'].includes(p.header) && p.tolerant5V === 'no');
    expect(no.map((p) => p.id).sort()).toEqual(['A0', 'A1', 'D3']);
  });

  it('1.8 V MPU pins are never marked as 5 V tolerant; power and ground pins carry no tolerance', () => {
    for (const p of board.pins.filter((p) => p.domain === 'mpu'))
      expect([null, 'no'], p.id).toContain(p.tolerant5V);
    for (const p of board.pins.filter((p) => ['power', 'gnd'].includes(p.category))) {
      expect(p.tolerant5V, p.id).toBeNull();
    }
  });

  it('5V_SYS pins: input limit 3 A (p. 10), no output current claimed', () => {
    for (const id of ['5V', 'JSPI-2']) {
      const s = pin(id).supply!;
      expect(s.direction, id).toBe('in-out');
      expect(s.input, id).toMatchObject({ voltage: 5, maxCurrentA: 3, page: 10 });
      expect(Object.keys(s.output!).sort(), id).toEqual(['page', 'voltage']);
    }
    // Datasheet ne navaja največjega izhodnega toka za noben pin – noben izhod ga ne sme imeti.
    for (const p of board.pins)
      if (p.supply?.output) expect(Object.keys(p.supply.output).sort(), p.id).toEqual(['page', 'voltage']);
  });

  it('MCU signal pins are 3.3 V, JCTL signal pins are 1.8 V', () => {
    for (const p of board.pins.filter((p) => ['digital', 'analog'].includes(p.category))) {
      expect(p.domain, p.id).toBe('mcu');
    }
    for (const p of board.pins.filter((p) => p.header === 'JCTL' && p.category === 'soc-gpio')) {
      expect(p.domain, p.id).toBe('mpu');
    }
  });

  it.each([
    ['D13', 'PB13', 'SPI2_SCK', 14],
    ['D0', 'PB7', 'USART1_RX', 1],
    ['D20', 'PB11', 'I2C2_SDA', 17],
    ['A4', 'PC1', 'I2C3_SDA', 13],
    ['A0', 'PA4', 'DAC0', 9],
    ['JSPI-1', 'PC2', 'SPI2_MISO', 1],
    ['QWIIC-3', 'PD13', 'I2C4_SDA', 3],
  ])('%s → %s / %s (header pin %i)', (id, mcu, fn, n) => {
    expect(pin(id).mcuPin).toBe(mcu);
    expect(pin(id).functions).toContain(fn);
    expect(pin(id).headerPin).toBe(n);
  });

  it('JCTL pin numbering follows the pinout (p. 12): even pins left, odd pins right', () => {
    const jctl = board.pins.filter((p) => p.header === 'JCTL');
    for (const p of jctl) expect(p.x, p.id).toBe(p.headerPin % 2 === 0 ? 301.5 : 319.5);
    expect(pin('JCTL-10').y!).toBeLessThan(pin('JCTL-2').y!);
  });
});
