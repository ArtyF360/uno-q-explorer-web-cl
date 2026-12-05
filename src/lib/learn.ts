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
export interface BusAdvice {
  group: string;
  sda: Pin;
  scl: Pin;
  power?: Pin;
  gnd?: Pin;
}
export interface Advice {
  /** Ali sme otrok senzor priklopiti: ne, dokler ne pozna napajalne napetosti in napetosti signala. */
  connect: boolean;
  signal: Pin[];
  buses: BusAdvice[];
  power: Pin | null;
  gnd: Pin | null;
  notes: string[];
}

/**
 * Pomočnik projekta (D-049, D-054): za vrsto povezave, napajalno napetost in napetost signala senzorja
 * predlaga pine na konektorjih 3,3 V (JDIGITAL, JANALOG, JSPI, QWIIC), napajalni pin in opozorila.
 * Napajanje in signal sta ločena: napajalni pin izbere napajalna napetost, signalne pine napetost signala.
 * Pri neznani napetosti ne predlaga priklopa. Pri I²C predlaga cela vodila (SDA in SCL z istega vodila);
 * QWIIC samo pri 3,3 V napajanju in 3,3 V signalu, ker daje samo 3,3 V in dela s 3,3 V logiko.
 */
export function advise(iface: HelperInterface, supply: SensorVoltage, signalVolt: SensorVoltage): Advice {
  const h = board.helper;
  const pin = (id: string) => pinById.get(id)!;
  const i2c = iface.id === 'i2c';
  if (supply === 'unknown' || signalVolt === 'unknown') {
    const notes = ['check', 'logic'];
    if (i2c) notes.push('qwiic', 'qwiicPower');
    notes.push('mpu');
    return { connect: false, signal: [], buses: [], power: null, gnd: null, notes };
  }
  const five = signalVolt === '5v';
  const pins = iface.pins.map(pin);
  const signal = five ? pins.filter((p) => p.tolerant5V !== 'no' || iface.id === 'analog') : pins;
  const buses = (iface.buses ?? [])
    .filter((b) => !b.qwiic || (supply === '3v3' && signalVolt === '3v3'))
    .map((b) => ({
      group: b.group,
      sda: pin(b.sda),
      scl: pin(b.scl),
      ...(b.power ? { power: pin(b.power) } : {}),
      ...(b.gnd ? { gnd: pin(b.gnd) } : {}),
    }));
  const notes = ['logic'];
  if (!five) notes.push('match');
  else {
    if (iface.id === 'analog') notes.push('divider');
    else if (i2c) notes.push('i2c5v');
    else if (iface.id === 'spi') notes.push('spi5v');
    else notes.push('ft');
    if (pins.some((p) => p.id === 'D3')) notes.push('d3');
  }
  if (i2c) notes.push('buses', 'pullup', 'qwiic', 'qwiicPower');
  if (iface.id === 'spi' && !five) notes.push('cs');
  notes.push(supply === '5v' ? 'out5v' : 'out3v3', 'mpu');
  return {
    connect: true,
    signal,
    buses,
    power: pin(supply === '5v' ? h.power5v : h.power3v3),
    gnd: pin(h.gnd),
    notes,
  };
}
