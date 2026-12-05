import raw from '../data/board.json';
import categories from '../data/categories.json';
import type { Focus, Board, Box, Lang, Part, Pin, PlacedPin, Selection, Shape, Side } from './types';

export const board = raw as unknown as Board;

export const pinById = new Map<string, Pin>(board.pins.map((p) => [p.id, p]));
export const partById = new Map<string, Part>(board.parts.map((p) => [p.id, p]));
export const pathById = new Map(board.paths.map((p) => [p.id, p]));

const pinColor = new Map(categories.pinCategories.map((c) => [c.id, c.color]));
const partColorOf = new Map(categories.partCategories.map((c) => [c.id, c.colorOf]));

export function pinCategoryColor(id: string): string {
  return pinColor.get(id) ?? '#5F6B76';
}
export function partCategoryColor(id: string): string {
  return pinCategoryColor(partColorOf.get(id) ?? 'other');
}

/** Spodnja stran je zrcalna slika zgornje: x' = širina − x (predajni opis, »Spodnja stran«). */
const W = board.meta.board.width;
export const mirrorX = (x: number): number => Math.round((W - x) * 100) / 100;
function mirrorShape(s: Shape): Shape {
  return s.type === 'rect' ? { ...s, x: mirrorX(s.x + s.w) } : { ...s, cx: mirrorX(s.cx) };
}

const mirroredHeaders = new Set(board.headers.filter((h) => h.mirror).map((h) => h.id));
const other = (side: Side): Side => (side === 'top' ? 'bottom' : 'top');

function computePlaced(side: Side): PlacedPin[] {
  const own = board.pins.filter((p): p is PlacedPin => p.side === side && p.x !== null && p.y !== null);
  const through = board.pins
    .filter((p): p is PlacedPin => p.side === other(side) && p.x !== null && mirroredHeaders.has(p.header))
    .map((p) => ({ ...p, x: mirrorX(p.x) }));
  return [...own, ...through];
}
function computeParts(side: Side): Part[] {
  const own = board.parts.filter((p) => p.side === side);
  const through = board.parts
    .filter((p) => p.side === other(side) && p.mirror)
    .map((p) => ({ ...p, shapes: p.shapes.map(mirrorShape) }));
  return [...own, ...through];
}
const placedCache: Record<Side, PlacedPin[]> = { top: computePlaced('top'), bottom: computePlaced('bottom') };
const partsCache: Record<Side, Part[]> = { top: computeParts('top'), bottom: computeParts('bottom') };

/** Pini z znano lego na izbrani strani (samo ti dobijo vročo točko); pini skozi ploščo so na obeh. */
export function placedPins(side: Side): PlacedPin[] {
  return placedCache[side];
}
/** Deli na izbrani strani; deli skozi ploščo (headerji, luknje) so spodaj zrcaljeni. */
export function partsOn(side: Side): Part[] {
  return partsCache[side];
}
/** Ali je pin ali del viden na tej strani (pin brez lege velja za svojo stran). */
function itemVisible(sel: Selection, side: Side): boolean {
  if (sel.kind === 'part') return partsCache[side].some((p) => p.id === sel.id);
  const pin = pinById.get(sel.id);
  if (!pin) return false;
  return pin.side === side || placedCache[side].some((p) => p.id === sel.id);
}

/** Postavka primerjave z UNO R3 po id. */
export function compareItem(id: string) {
  return board.compare.groups.flatMap((g) => g.items).find((i) => i.id === id);
}
export function compareTone(id: string) {
  return board.compare.groups.find((g) => g.items.some((i) => i.id === id))?.tone;
}

/**
 * Elementi plošče, ki jih izbira zajema: pin ali del sam, deli signalne poti (po stopnjah),
 * pini skupine, deli in pini postavke primerjave.
 */
export function members(f: Focus): Selection[] {
  if (f.kind === 'pin' || f.kind === 'part') return [f];
  if (f.kind === 'path')
    return (pathById.get(f.id)?.stages.flat() ?? []).map((id) => ({ kind: 'part' as const, id }));
  if (f.kind === 'group') return pinsInGroup(f.id).map((p) => ({ kind: 'pin' as const, id: p.id }));
  const it = compareItem(f.id);
  return it
    ? [
        ...it.parts.map((id) => ({ kind: 'part' as const, id })),
        ...it.pins.map((id) => ({ kind: 'pin' as const, id })),
      ]
    : [];
}

/** Ali obstaja (za povezave `#path=…`, `#group=…`). */
export function focusExists(f: Focus): boolean {
  if (f.kind === 'pin') return pinById.has(f.id);
  if (f.kind === 'part') return partById.has(f.id);
  if (f.kind === 'path') return pathById.has(f.id);
  if (f.kind === 'group') return board.pins.some((p) => p.groups.includes(f.id));
  return !!compareItem(f.id);
}

/** Ali je izbira (ali vsaj en njen element) vidna na tej strani; izbira brez elementov je vidna povsod. */
export function visibleOn(f: Focus, side: Side): boolean {
  const m = members(f);
  return !m.length || m.some((s) => itemVisible(s, side));
}
/** Domača stran: stran prvega elementa izbire. */
export function homeSide(f: Focus): Side {
  const first = members(f)[0];
  if (!first) return 'top';
  return (first.kind === 'pin' ? pinById.get(first.id)?.side : partById.get(first.id)?.side) ?? 'top';
}

/** Okvirji elementov izbire, ki so vidni na tej strani (enote plošče), za prikaz celotnega območja. */
export function memberBoxes(sels: Selection[], side: Side): Box[] {
  const out: Box[] = [];
  for (const s of sels) {
    if (s.kind === 'part') {
      const part = partsCache[side].find((p) => p.id === s.id);
      if (part) out.push(partBox(part));
    } else {
      const pin = placedCache[side].find((p) => p.id === s.id);
      if (pin) out.push({ x: pin.x - PIN_R, y: pin.y - PIN_R, w: 2 * PIN_R, h: 2 * PIN_R });
    }
  }
  return out;
}
export function unionBox(boxes: Box[]): Box | null {
  if (!boxes.length) return null;
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const x2 = Math.max(...boxes.map((b) => b.x + b.w));
  const y2 = Math.max(...boxes.map((b) => b.y + b.h));
  return { x, y, w: x2 - x, h: y2 - y };
}

/** Vroča točka pina: krog r = 7,5 pri headerjih s korakom 2,54 mm, pravokotnik pri gostih B1 / B2. */
export const PIN_R = 7.5;
export const DENSE_PIN = { w: 9, h: 16 };
export function isDense(p: Pin): boolean {
  return p.header === 'JMISC' || p.header === 'JMEDIA';
}

export function pinsOfHeader(header: string): Pin[] {
  return board.pins.filter((p) => p.header === header).sort((a, b) => a.headerPin - b.headerPin);
}
export function pinsInGroup(group: string): Pin[] {
  return board.pins.filter((p) => p.groups.includes(group));
}
export function pathsWithPart(id: string) {
  return board.paths.filter((p) => p.stages.some((s) => s.includes(id)));
}

export function localized(text: Record<Lang, string>, lang: Lang): string {
  return text[lang];
}

export function shapeBox(s: Shape): Box {
  return s.type === 'rect'
    ? { x: s.x, y: s.y, w: s.w, h: s.h }
    : { x: s.cx - s.r, y: s.cy - s.r, w: 2 * s.r, h: 2 * s.r };
}
/** Okvir, ki zajame vse oblike dela (v enotah plošče). */
export function partBox(part: Part): Box {
  const boxes = part.shapes.map(shapeBox);
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const x2 = Math.max(...boxes.map((b) => b.x + b.w));
  const y2 = Math.max(...boxes.map((b) => b.y + b.h));
  return { x, y, w: x2 - x, h: y2 - y };
}
export function partCenter(part: Part): { x: number; y: number } {
  const b = partBox(part);
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

export function datasheetUrl(page: number): string {
  return `${board.meta.datasheet.url}#page=${page}`;
}
/** Uradni datasheet UNO R3 – dodatni vir samo za primerjavo (D-053). */
export function r3Url(page: number): string {
  return `${board.compare.r3.url}#page=${page}`;
}
