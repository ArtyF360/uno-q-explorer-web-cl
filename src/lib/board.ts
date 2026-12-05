import raw from '../data/board.json';
import categories from '../data/categories.json';
import type { Board, Box, Lang, Part, Pin, Shape, Side } from './types';

export const board = raw as unknown as Board;

export const pinById = new Map<string, Pin>(board.pins.map((p) => [p.id, p]));
export const partById = new Map<string, Part>(board.parts.map((p) => [p.id, p]));

const pinColor = new Map(categories.pinCategories.map((c) => [c.id, c.color]));
const partColorOf = new Map(categories.partCategories.map((c) => [c.id, c.colorOf]));

export function pinCategoryColor(id: string): string {
  return pinColor.get(id) ?? '#5F6B76';
}
export function partCategoryColor(id: string): string {
  return pinCategoryColor(partColorOf.get(id) ?? 'other');
}

/** Pini z znano lego na izbrani strani (samo ti dobijo vročo točko). */
export function placedPins(side: Side): (Pin & { x: number; y: number })[] {
  return board.pins.filter(
    (p): p is Pin & { x: number; y: number } => p.side === side && p.x !== null && p.y !== null,
  );
}
export function partsOn(side: Side): Part[] {
  return board.parts.filter((p) => p.side === side);
}
export function pinsOfHeader(header: string): Pin[] {
  return board.pins.filter((p) => p.header === header).sort((a, b) => a.headerPin - b.headerPin);
}
export function pinsInGroup(group: string): Pin[] {
  return board.pins.filter((p) => p.groups.includes(group));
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
