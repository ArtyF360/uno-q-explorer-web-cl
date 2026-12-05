import type { Focus, Mode, Side } from './types';

/**
 * Stanje v URL (`#pin=D13`, `#part=stm32u585`, `#path=camera`, `#group=SPI2`, `#side=bottom`,
 * `#view=compare&compare=no5v`), da se pogled lahko deli.
 */
export interface HashState {
  selected: Focus | null;
  side: Side | null;
  mode: Mode;
}

const KINDS = ['pin', 'part', 'path', 'group', 'compare'] as const;

export function parseHash(hash: string): HashState {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const side = params.get('side');
  const view = params.get('view');
  const kind = KINDS.find((k) => params.get(k));
  return {
    selected: kind ? ({ kind, id: params.get(kind)! } as Focus) : null,
    side: side === 'top' || side === 'bottom' ? side : null,
    mode: view === 'compare' || view === 'learn' ? view : 'explore',
  };
}

/**
 * Izbira gre v hash; stran samo, kadar ni privzeta za izbiro (`homeSide`) – npr. pin D13, gledan od spodaj.
 * Brez izbire se zapiše samo `side=bottom` (zgornja stran je privzeta). Način razen raziskovanja kot `view`.
 */
export function formatHash(
  selected: Focus | null,
  side: Side,
  homeSide: Side | null,
  mode: Mode = 'explore',
): string {
  const params = new URLSearchParams();
  if (mode !== 'explore') params.set('view', mode);
  if (selected) params.set(selected.kind, selected.id);
  if (selected ? side !== homeSide : side === 'bottom') params.set('side', side);
  const s = params.toString();
  return s ? `#${s}` : '';
}
