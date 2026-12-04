import { describe, expect, it } from 'vitest';
import sl from '../../src/i18n/sl.json';
import en from '../../src/i18n/en.json';

function flatten(obj: unknown, prefix = ''): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object') Object.assign(out, flatten(v, key));
    else out[key] = v;
  }
  return out;
}

describe('i18n', () => {
  const s = flatten(sl);
  const e = flatten(en);

  it('sl and en have exactly the same keys', () => {
    expect(Object.keys(s).sort()).toEqual(Object.keys(e).sort());
  });

  it('every value is a non-empty string in both languages', () => {
    for (const [key, value] of [...Object.entries(s), ...Object.entries(e)]) {
      expect(typeof value, key).toBe('string');
      expect((value as string).trim().length, key).toBeGreaterThan(0);
    }
  });

  it('placeholders match between languages', () => {
    const ph = (v: unknown) => (String(v).match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(s)) expect(ph(e[key]), key).toEqual(ph(s[key]));
  });
});
