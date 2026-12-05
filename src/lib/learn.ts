import { board, pinById, pinsInGroup } from './board';
import type { HelperInterface, Pin, QuizQuestion, Selection } from './types';

/** Učni način: kviz, vodeni ogled in pomočnik projekta (podatki in pravila iz `board.json`). */

/** Ali izbira odgovori na vprašanje »Kje je …?« (pin iz skupine, naveden pin ali del). */
export function accepts(q: QuizQuestion, sel: Selection): boolean {
  if (q.type !== 'find') return false;
  if (sel.kind === 'part') return q.accept.parts.includes(sel.id);
  if (q.accept.pins.includes(sel.id)) return true;
  const pin = pinById.get(sel.id);
  return !!pin && pin.groups.some((g) => q.accept.groups.includes(g));
}

/** Vsi pravilni odgovori (za »Pokaži odgovor«). */
export function answersOf(q: QuizQuestion): Selection[] {
  if (q.type !== 'find') return [];
  const pins = new Set([
    ...q.accept.pins,
    ...q.accept.groups.flatMap((g) => pinsInGroup(g).map((p) => p.id)),
  ]);
  return [
    ...q.accept.parts.map((id) => ({ kind: 'part' as const, id })),
    ...[...pins].map((id) => ({ kind: 'pin' as const, id })),
  ];
}

/** Naključen vrstni red vprašanj (Fisher–Yates); `rand` je zamenljiv za teste. */
export function shuffled<T>(items: T[], rand: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const QUIZ_LENGTH = 8;

export type SensorVoltage = '3v3' | '5v' | 'unknown';
export interface Advice {
  signal: Pin[];
  power: Pin;
  gnd: Pin;
  notes: string[];
}

/**
 * Pomočnik projekta: za vrsto senzorja in njegovo napetost predlaga pine na konektorjih 3,3 V
 * (JDIGITAL, JANALOG, JSPI, QWIIC), napajalni pin in opozorila. Pri 5 V izpusti pine, ki 5 V ne prenesejo.
 */
export function advise(iface: HelperInterface, volt: SensorVoltage): Advice {
  const h = board.helper;
  const pins = iface.pins.map((id) => pinById.get(id)!);
  const five = volt === '5v';
  const signal = five ? pins.filter((p) => p.tolerant5V !== 'no' || iface.id === 'analog') : pins;
  const power = pinById.get(five ? h.power5v : (iface.power3v3 ?? h.power3v3))!;
  const gnd = pinById.get(iface.gnd ?? h.gnd)!;
  const notes = ['logic'];
  if (volt === '3v3') notes.push('match');
  if (volt === 'unknown') notes.push('check');
  if (five) {
    if (iface.id === 'analog') notes.push('divider');
    else if (iface.id === 'i2c') notes.push('i2c5v');
    else if (iface.id === 'spi') notes.push('spi5v');
    else notes.push('ft');
    if (pins.some((p) => p.id === 'D3')) notes.push('d3');
    notes.push('out5v');
  } else if (iface.id === 'spi') notes.push('cs');
  notes.push('mpu');
  return { signal, power, gnd, notes };
}
