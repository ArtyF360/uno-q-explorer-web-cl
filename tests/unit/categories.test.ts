import { describe, expect, it } from 'vitest';
import categories from '../../src/data/categories.json';
import sl from '../../src/i18n/sl.json';
import en from '../../src/i18n/en.json';

// Barve iz predajnega opisa (»Barve kategorij«) – vir resnice za paleto.
const SPEC_COLORS: Record<string, string> = {
  digital: '#C2540A',
  analog: '#0B7A55',
  power: '#C62828',
  gnd: '#1F2933',
  other: '#5F6B76',
  'mipi-dsi': '#2E6FD8',
  'mipi-csi': '#0E9AA7',
  cci: '#E9A93A',
  'soc-gpio': '#7B4FC9',
  audio: '#1FA47A',
};

describe('categories', () => {
  it('pin categories match the handover palette exactly', () => {
    const actual = Object.fromEntries(categories.pinCategories.map((c) => [c.id, c.color]));
    expect(actual).toEqual(SPEC_COLORS);
  });

  it('every pin category has a name and short name in both languages', () => {
    for (const { id } of categories.pinCategories) {
      for (const dict of [sl, en]) {
        const entry = (dict.categories as Record<string, { name?: string; short?: string }>)[id];
        expect(entry?.name, id).toBeTruthy();
        expect(entry?.short, id).toBeTruthy();
      }
    }
  });

  it('part categories point at an existing pin category colour', () => {
    const ids = new Set(categories.pinCategories.map((c) => c.id));
    for (const p of categories.partCategories) expect(ids.has(p.colorOf), p.id).toBe(true);
  });
});
