import type { Mode, Selection, Side } from './types';

/**
 * Stanje v URL (`#pin=D13`, `#part=stm32u585`, `#side=bottom`, `#view=compare`), da se pogled lahko deli.
 */
export interface HashState {
  selected: Selection | null;
  side: Side | null;
  mode: Mode;
}

export function parseHash(hash: string): HashState {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const pin = params.get('pin');
  const part = params.get('part');
  const side = params.get('side');
  const view = params.get('view');
  return {
    selected: pin ? { kind: 'pin', id: pin } : part ? { kind: 'part', id: part } : null,
    side: side === 'top' || side === 'bottom' ? side : null,
    mode: view === 'compare' || view === 'learn' ? view : 'explore',
  };
}

/**
 * Izbira gre v hash; stran samo, kadar ni privzeta za izbiro (`homeSide`) – npr. pin D13, gledan od spodaj.
 * Brez izbire se zapiše samo `side=bottom` (zgornja stran je privzeta). Način razen raziskovanja kot `view`.
 */
export function formatHash(
  selected: Selection | null,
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
