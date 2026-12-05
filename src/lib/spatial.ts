export interface Point {
  id: string;
  x: number;
  y: number;
}
export type Direction = 'left' | 'right' | 'up' | 'down';

const DIRS: Record<Direction, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/**
 * Prostorska navigacija s puščicami: najbližja točka v izbrani smeri.
 * Odmik pravokotno na smer šteje trikrat bolj kot razdalja v smeri, zato puščica dol na headerju
 * izbere naslednji pin v istem stolpcu, ne pina v sosednjem headerju.
 */
export function nearestInDirection(points: Point[], fromId: string, dir: Direction): string | null {
  const from = points.find((p) => p.id === fromId);
  if (!from) return points[0]?.id ?? null;
  const [dx, dy] = DIRS[dir];
  let best: string | null = null;
  let bestScore = Infinity;
  for (const p of points) {
    if (p.id === fromId) continue;
    const vx = p.x - from.x;
    const vy = p.y - from.y;
    const along = vx * dx + vy * dy;
    if (along <= 0.5) continue;
    const across = Math.abs(vx * dy - vy * dx);
    const score = along + 3 * across;
    if (score < bestScore) {
      bestScore = score;
      best = p.id;
    }
  }
  return best;
}
