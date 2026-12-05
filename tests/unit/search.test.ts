import { describe, expect, it } from 'vitest';
import { formatHash, parseHash } from '../../src/lib/hash';
import { normalize, search } from '../../src/lib/search';

const ids = (q: string) => search(q, 'sl').map((h) => `${h.kind}:${h.id}`);

describe('search', () => {
  it('normalizes case, spaces, punctuation and ² (I²C = i2c)', () => {
    expect(normalize('I²C')).toBe('i2c');
    expect(normalize(' SPI2_SCK ')).toBe('spi2sck');
    expect(normalize('Masa (GND)')).toBe('masagnd');
  });

  it('»A0« finds exactly the pin A0 (not PA0 on JMISC)', () => {
    expect(ids('A0').filter((x) => x.startsWith('pin:'))).toEqual(['pin:A0']);
  });

  it('»SPI« finds the SPI pins on JDIGITAL and JSPI', () => {
    const r = ids('SPI');
    for (const id of ['pin:D13', 'pin:D12', 'pin:D11', 'pin:JSPI-1']) expect(r).toContain(id);
    expect(r).not.toContain('pin:A0');
  });

  it('»PWM« finds pins of the PWM group, »I²C« the I²C pins and the QWIIC part', () => {
    expect(ids('PWM')).toContain('pin:D3');
    const i2c = ids('I²C');
    for (const id of ['pin:D20', 'pin:QWIIC-3', 'pin:JMISC-16', 'part:qwiic']) expect(i2c).toContain(id);
  });

  it('finds bottom-side pins and parts (side is reported)', () => {
    const r = search('stm32', 'en');
    expect(r.find((h) => h.id === 'stm32u585')).toMatchObject({ kind: 'part', side: 'bottom' });
    expect(search('CSI0', 'en').every((h) => h.kind === 'part' || h.side === 'bottom')).toBe(true);
  });

  it('results are ranked by match level across pins and parts (»D13« lists the pin D13 first)', () => {
    expect(ids('D13')[0]).toBe('pin:D13');
    const sc = search('D13', 'sl').map((h) => h.score);
    expect(sc).toEqual([...sc].sort((a, b) => b - a));
  });

  it('an empty or unmatched query gives no results', () => {
    expect(search('  ', 'sl')).toEqual([]);
    expect(search('xyz123', 'sl')).toEqual([]);
  });
});

describe('URL hash', () => {
  it('parses #pin, #part and #side', () => {
    expect(parseHash('#pin=D13')).toEqual({
      selected: { kind: 'pin', id: 'D13' },
      side: null,
      mode: 'explore',
    });
    expect(parseHash('#part=stm32u585')).toMatchObject({
      selected: { kind: 'part', id: 'stm32u585' },
      side: null,
    });
    expect(parseHash('#side=bottom')).toMatchObject({ selected: null, side: 'bottom' });
    expect(parseHash('#pin=D13&side=bottom')).toMatchObject({
      selected: { kind: 'pin', id: 'D13' },
      side: 'bottom',
    });
    expect(parseHash('#side=sideways').side).toBeNull();
    expect(parseHash('#view=compare').mode).toBe('compare');
    expect(parseHash('#view=learn&pin=A0')).toMatchObject({
      mode: 'learn',
      selected: { kind: 'pin', id: 'A0' },
    });
    expect(parseHash('#view=other').mode).toBe('explore');
  });

  it('parses and writes paths, groups and comparison items (D-052)', () => {
    expect(parseHash('#path=camera').selected).toEqual({ kind: 'path', id: 'camera' });
    expect(parseHash('#group=SPI2').selected).toEqual({ kind: 'group', id: 'SPI2' });
    expect(parseHash('#view=compare&compare=no5v')).toMatchObject({
      mode: 'compare',
      selected: { kind: 'compare', id: 'no5v' },
    });
    expect(formatHash({ kind: 'path', id: 'camera' }, 'bottom', 'bottom')).toBe('#path=camera');
    expect(formatHash({ kind: 'group', id: 'SPI2' }, 'top', 'top')).toBe('#group=SPI2');
  });

  it('writes the side only when it differs from the default', () => {
    expect(formatHash({ kind: 'pin', id: 'D13' }, 'top', 'top')).toBe('#pin=D13');
    expect(formatHash({ kind: 'pin', id: 'D13' }, 'bottom', 'top')).toBe('#pin=D13&side=bottom');
    expect(formatHash({ kind: 'part', id: 'emmc' }, 'bottom', 'bottom')).toBe('#part=emmc');
    expect(formatHash(null, 'bottom', null)).toBe('#side=bottom');
    expect(formatHash(null, 'top', null)).toBe('');
    expect(formatHash(null, 'top', null, 'compare')).toBe('#view=compare');
    expect(formatHash({ kind: 'pin', id: 'A0' }, 'top', 'top', 'learn')).toBe('#view=learn&pin=A0');
  });
});
