import { board } from './board';
import type { Lang, Side } from './types';

/**
 * Iskanje pinov in delov (»SPI«, »A0«, »PWM«, »I²C«). Primerjava brez velikih črk, presledkov in ločil;
 * ² se šteje kot 2. Rezultati so razvrščeni po ujemanju:
 * 3 = ime ali id je enak, 2 = ime se začne z nizom ali je signal / skupina enaka ali se z njim začne,
 * 1 = niz se pojavi kjerkoli. Pri vsaki vrsti (pini, deli) ostanejo samo zadetki najboljše stopnje,
 * da »A0« ne označi tudi pina PA0. Končni seznam je razvrščen po stopnji (»D13« najprej pokaže pin D13).
 */
export interface Hit {
  kind: 'pin' | 'part';
  id: string;
  side: Side;
  score: number;
}

export function normalize(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

function score(q: string, primary: string[], secondary: string[], loose: string[]): number {
  const p = primary.map(normalize);
  if (p.includes(q)) return 3;
  const s = secondary.map(normalize);
  if (p.some((x) => x.startsWith(q)) || s.some((x) => x === q || x.startsWith(q))) return 2;
  if ([...p, ...s, ...loose.map(normalize)].some((x) => x.includes(q))) return 1;
  return 0;
}

function best(hits: Hit[]): Hit[] {
  const top = Math.max(0, ...hits.map((h) => h.score));
  return hits.filter((h) => h.score === top);
}

/** `fnText` prevede opisne funkcije (`fn:ključ`) v izbrani jezik, da najde tudi »masa« ali »ground«. */
export function search(query: string, lang: Lang, fnText: (f: string) => string = (f) => f): Hit[] {
  const q = normalize(query);
  if (!q) return [];
  const pins: Hit[] = [];
  for (const p of board.pins) {
    const fns = p.functions.map((f) => (f.startsWith('fn:') ? fnText(f) : f));
    const sc = score(
      q,
      [p.label, p.id, ...(p.alias ? [p.alias] : [])],
      [...fns, ...p.groups, ...(p.mcuPin ? [p.mcuPin] : []), ...(p.net ? [p.net] : [])],
      [p.header],
    );
    if (sc) pins.push({ kind: 'pin', id: p.id, side: p.side, score: sc });
  }
  const parts: Hit[] = [];
  for (const p of board.parts) {
    const sc = score(
      q,
      [p.label.sl, p.label.en, p.id, ...(p.header ? [p.header] : [])],
      [],
      p.features.map((f) => f[lang]),
    );
    if (sc) parts.push({ kind: 'part', id: p.id, side: p.side, score: sc });
  }
  // Skupaj po oceni; ob enaki oceni deli pred pini (sort je stabilen).
  return [...best(parts), ...best(pins)].sort((a, b) => b.score - a.score);
}
