import type { Box } from './types';

/** viewBox ilustracije in plasti Hotspots (enote plošče). */
export const VIEWBOX = { x: -24, y: -24, w: 421, h: 528 } as const;
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 8;

export interface Fit {
  k: number;
  ox: number;
  oy: number;
}

/** Preslikava `preserveAspectRatio="xMidYMid meet"` (in `object-fit: contain`) za okvir W × H. */
export function fit(W: number, H: number): Fit {
  const k = Math.min(W / VIEWBOX.w, H / VIEWBOX.h);
  return { k, ox: (W - VIEWBOX.w * k) / 2, oy: (H - VIEWBOX.h * k) / 2 };
}

/** Enote plošče → piksli znotraj nepovečanega okvirja. */
export function unitToPx(f: Fit, x: number, y: number): { x: number; y: number } {
  return { x: f.ox + (x - VIEWBOX.x) * f.k, y: f.oy + (y - VIEWBOX.y) * f.k };
}
export function boxToPx(f: Fit, b: Box): Box {
  const p = unitToPx(f, b.x, b.y);
  return { x: p.x, y: p.y, w: b.w * f.k, h: b.h * f.k };
}

/**
 * Pogled: povečava `s` in premik, shranjen relativno na velikost okvirja (`nx = tx / W`),
 * da sprememba velikosti okna ohrani isti izrez plošče.
 */
export interface View {
  s: number;
  nx: number;
  ny: number;
}
export const HOME: View = { s: 1, nx: 0, ny: 0 };

const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Omeji povečavo in premik, da vsebina vedno pokrije okvir (brez praznih robov pri s > 1). */
export function clampView(v: View): View {
  const s = clampN(v.s, MIN_ZOOM, MAX_ZOOM);
  return { s, nx: clampN(v.nx, 1 - s, 0), ny: clampN(v.ny, 1 - s, 0) };
}

/** Povečava za faktor okoli točke (px, py) v okvirju W × H; točka pod kazalcem ostane na mestu. */
export function zoomAt(v: View, factor: number, px: number, py: number, W: number, H: number): View {
  const s = clampN(v.s * factor, MIN_ZOOM, MAX_ZOOM);
  const cx = (px - v.nx * W) / v.s;
  const cy = (py - v.ny * H) / v.s;
  return clampView({ s, nx: (px - cx * s) / W, ny: (py - cy * s) / H });
}

/** Premik pogleda za (dx, dy) pikslov. */
export function panBy(v: View, dx: number, dy: number, W: number, H: number): View {
  return clampView({ s: v.s, nx: v.nx + dx / W, ny: v.ny + dy / H });
}

/**
 * Pogled, ki približa okvir `b` (piksli nepovečanega okvirja) in ga postavi v sredino; `fill` je delež
 * okvirja, ki ga zavzame, `max` zgornja meja povečave.
 */
export function zoomToBox(b: Box, W: number, H: number, fill = 0.55, max = MAX_ZOOM): View {
  const s = clampN(
    Math.min((W * fill) / Math.max(b.w, 1), (H * fill) / Math.max(b.h, 1)),
    MIN_ZOOM,
    Math.min(max, MAX_ZOOM),
  );
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  return clampView({ s, nx: (W / 2 - cx * s) / W, ny: (H / 2 - cy * s) / H });
}

/** Premakne pogled (brez spremembe povečave), da je točka (px, py) vidna z robom `margin`. */
export function ensureVisible(v: View, px: number, py: number, W: number, H: number, margin = 24): View {
  const sx = v.nx * W + px * v.s;
  const sy = v.ny * H + py * v.s;
  let dx = 0;
  let dy = 0;
  if (sx < margin || sx > W - margin) dx = W / 2 - sx;
  if (sy < margin || sy > H - margin) dy = H / 2 - sy;
  return dx || dy ? panBy(v, dx, dy, W, H) : v;
}
