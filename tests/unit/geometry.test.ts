import { describe, expect, it } from 'vitest';
import {
  clampView,
  ensureVisible,
  fit,
  HOME,
  MAX_ZOOM,
  panBy,
  unitToPx,
  VIEWBOX,
  zoomAt,
  zoomToBox,
} from '../../src/lib/geometry';
import { nearestInDirection } from '../../src/lib/spatial';
import boardJson from '../../src/data/board.json';
import type { Board } from '../../src/lib/types';

const W = 800;
const H = 600;
const screen = (v: { s: number; nx: number; ny: number }, x: number, y: number) => ({
  x: v.nx * W + x * v.s,
  y: v.ny * H + y * v.s,
});

describe('geometry', () => {
  it('fit matches xMidYMid meet: centred, aspect preserved', () => {
    const f = fit(W, H);
    expect(f.k).toBeCloseTo(Math.min(W / VIEWBOX.w, H / VIEWBOX.h));
    const tl = unitToPx(f, VIEWBOX.x, VIEWBOX.y);
    const br = unitToPx(f, VIEWBOX.x + VIEWBOX.w, VIEWBOX.y + VIEWBOX.h);
    expect(tl.x + br.x).toBeCloseTo(W);
    expect(tl.y + br.y).toBeCloseTo(H);
  });

  it('zoomAt keeps the point under the cursor fixed', () => {
    const v = zoomAt(HOME, 2, 300, 200, W, H);
    expect(v.s).toBe(2);
    const p = screen(v, 300, 200);
    expect(p.x).toBeCloseTo(300);
    expect(p.y).toBeCloseTo(200);
    const v2 = zoomAt(v, 1.5, 500, 100, W, H);
    const before = { x: (500 - v.nx * W) / v.s, y: (100 - v.ny * H) / v.s };
    const after = screen(v2, before.x, before.y);
    expect(after.x).toBeCloseTo(500);
    expect(after.y).toBeCloseTo(100);
  });

  it('clamps zoom and never shows empty space past the edges', () => {
    expect(zoomAt(HOME, 100, 0, 0, W, H).s).toBe(MAX_ZOOM);
    expect(zoomAt(HOME, 0.1, 0, 0, W, H)).toEqual(HOME);
    const v = clampView({ s: 2, nx: 0.5, ny: -5 });
    expect(v).toEqual({ s: 2, nx: 0, ny: -1 });
    expect(panBy(HOME, 50, 50, W, H)).toEqual(HOME);
  });

  it('zoomToBox centres the box', () => {
    const v = zoomToBox({ x: 300, y: 250, w: 40, h: 30 }, W, H);
    expect(v.s).toBeGreaterThan(1);
    const c = screen(v, 320, 265);
    expect(c.x).toBeCloseTo(W / 2);
    expect(c.y).toBeCloseTo(H / 2);
  });

  it('ensureVisible pans only when the point is off screen', () => {
    const v = zoomAt(HOME, 3, 0, 0, W, H);
    expect(ensureVisible(v, 10, 10, W, H)).toEqual(v);
    const moved = ensureVisible(v, 700, 500, W, H);
    const p = screen(moved, 700, 500);
    expect(p.x).toBeGreaterThan(0);
    expect(p.x).toBeLessThan(W);
    expect(p.y).toBeLessThan(H);
  });
});

describe('spatial navigation', () => {
  const board = boardJson as unknown as Board;
  const pts = board.pins
    .filter((p) => p.side === 'top' && p.x !== null)
    .map((p) => ({ id: p.id, x: p.x!, y: p.y! }));

  it('moves along a header column', () => {
    expect(nearestInDirection(pts, 'D13', 'down')).toBe('D12');
    expect(nearestInDirection(pts, 'D13', 'up')).toBe('JDIGITAL-GND');
    expect(nearestInDirection(pts, 'A0', 'down')).toBe('A1');
    expect(nearestInDirection(pts, 'JSPI-5', 'right')).toBe('JSPI-3');
    expect(nearestInDirection(pts, 'JSPI-5', 'down')).toBe('JSPI-6');
  });

  it('crosses between the two JCTL columns', () => {
    expect(nearestInDirection(pts, 'JCTL-10', 'right')).toBe('JCTL-9');
  });

  it('returns null at the edge of the board', () => {
    expect(nearestInDirection(pts, 'D21', 'right')).toBeNull();
  });
});
