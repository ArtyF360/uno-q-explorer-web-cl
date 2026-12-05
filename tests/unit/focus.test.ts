import { describe, expect, it } from 'vitest';
import {
  board,
  focusExists,
  homeSide,
  memberBoxes,
  members,
  pinsInGroup,
  unionBox,
  visibleOn,
} from '../../src/lib/board';

/** Vsebinske izbire (D-052): pot, skupina in postavka primerjave so sestavljene samo iz podatkov board.json. */
describe('focus members', () => {
  it('a path consists of the parts of its stages, in order', () => {
    expect(members({ kind: 'path', id: 'power-1v8' }).map((m) => m.id)).toEqual([
      'usb-c',
      'pm4125',
      'qrb2210',
      'anx7625',
      'wcbn3536a',
    ]);
  });

  it('a group consists of its pins; single items are their own members', () => {
    const spi = members({ kind: 'group', id: 'SPI2' });
    expect(spi.every((m) => m.kind === 'pin')).toBe(true);
    expect(spi.map((m) => m.id)).toEqual(pinsInGroup('SPI2').map((p) => p.id));
    expect(spi.map((m) => m.id)).toContain('D13');
    expect(members({ kind: 'pin', id: 'D13' })).toEqual([{ kind: 'pin', id: 'D13' }]);
  });

  it('every path, group and comparison item exists and has members that exist', () => {
    const groups = [...new Set(board.pins.flatMap((p) => p.groups))];
    const all = [
      ...board.paths.map((p) => ({ kind: 'path' as const, id: p.id })),
      ...groups.map((id) => ({ kind: 'group' as const, id })),
      ...board.compare.groups.flatMap((g) => g.items.map((i) => ({ kind: 'compare' as const, id: i.id }))),
    ];
    for (const f of all) {
      expect(focusExists(f), `${f.kind}=${f.id}`).toBe(true);
      for (const m of members(f)) expect(focusExists(m), `${f.id} → ${m.id}`).toBe(true);
    }
    expect(focusExists({ kind: 'path', id: 'nope' })).toBe(false);
    expect(focusExists({ kind: 'group', id: 'nope' })).toBe(false);
  });

  it('a collection is visible on a side when any member is; its home side is that of the first member', () => {
    expect(visibleOn({ kind: 'path', id: 'camera' }, 'top')).toBe(true);
    expect(homeSide({ kind: 'path', id: 'camera' })).toBe('bottom');
    expect(homeSide({ kind: 'path', id: 'power-1v8' })).toBe('top');
  });

  it('the framed area covers every member visible on the side', () => {
    const sels = members({ kind: 'path', id: 'display-usbc' });
    const boxes = memberBoxes(sels, 'top');
    expect(boxes).toHaveLength(sels.length);
    const u = unionBox(boxes)!;
    for (const b of boxes) {
      expect(b.x).toBeGreaterThanOrEqual(u.x);
      expect(b.y).toBeGreaterThanOrEqual(u.y);
      expect(b.x + b.w).toBeLessThanOrEqual(u.x + u.w + 1e-9);
      expect(b.y + b.h).toBeLessThanOrEqual(u.y + u.h + 1e-9);
    }
    expect(unionBox([])).toBeNull();
    // Del na drugi strani ne vpliva na okvir.
    expect(memberBoxes([{ kind: 'part', id: 'jmedia' }], 'top')).toEqual([]);
  });
});
