import type { Selection, Side } from './types';

/** Stanje v URL (`#pin=D13`, `#part=stm32u585`, `#side=bottom`), da se pogled lahko deli. */
export interface HashState {
  selected: Selection | null;
  side: Side | null;
}

export function parseHash(hash: string): HashState {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const pin = params.get('pin');
  const part = params.get('part');
  const side = params.get('side');
  return {
    selected: pin ? { kind: 'pin', id: pin } : part ? { kind: 'part', id: part } : null,
    side: side === 'top' || side === 'bottom' ? side : null,
  };
}

/**
 * Izbira gre v hash; stran samo, kadar ni privzeta za izbiro (`homeSide`) – npr. pin D13, gledan od spodaj.
 * Brez izbire se zapiše samo `side=bottom` (zgornja stran je privzeta).
 */
export function formatHash(selected: Selection | null, side: Side, homeSide: Side | null): string {
  const params = new URLSearchParams();
  if (selected) params.set(selected.kind, selected.id);
  if (selected ? side !== homeSide : side === 'bottom') params.set('side', side);
  const s = params.toString();
  return s ? `#${s}` : '';
}
