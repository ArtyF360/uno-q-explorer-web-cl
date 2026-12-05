import type { Selection, Side } from './types';
import { HOME, type View } from './geometry';
import { homeSide, pinById, visibleOn } from './board';

/** Skupno stanje vmesnika (izbira, lebdenje, stran, filtri, iskanje, pogled plošče). */
export const ui = $state<{
  selected: Selection | null;
  hovered: Selection | null;
  /** Skupina, katere pini so obrobljeni (npr. SPI2). */
  group: string | null;
  labels: boolean;
  view: View;
  /** Oblaček je prikazan (za aria-describedby na vroči točki). */
  tooltip: boolean;
  /** Pogled se animirano premika (gumb ali klik na del); oblaček je takrat skrit. */
  animating: boolean;
  /** Prikazana stran plošče. */
  side: Side;
  /** Kategorije pinov, ki so v filtrih izklopljene (njihovi pini so posiveli). */
  hidden: string[];
  /** Iskalni niz iz glave. */
  query: string;
  /** Pas signalnih poti je odprt. */
  paths: boolean;
  /** Izbrana signalna pot. */
  path: string | null;
}>({
  selected: null,
  hovered: null,
  group: null,
  labels: false,
  view: HOME,
  animating: false,
  tooltip: false,
  side: 'top',
  hidden: [],
  query: '',
  paths: false,
  path: null,
});

export function same(a: Selection | null, b: Selection | null): boolean {
  return !!a && !!b && a.kind === b.kind && a.id === b.id;
}

type StageApi = { focusPart(id: string): void; flipTo(side: Side): void };
let stage: StageApi | null = null;
/** BoardStage se registrira, da lahko seznam delov približa del in glava obrne ploščo. */
export function registerStage(api: StageApi | null): void {
  stage = api;
}
export function focusPartOnBoard(id: string): void {
  stage?.focusPart(id);
}
/** Obrne ploščo (z animacijo, če je na voljo). */
export function showSide(side: Side): void {
  if (ui.side === side) return;
  if (stage) stage.flipTo(side);
  else ui.side = side;
}

/**
 * Izbere pin ali del; pri pinu obrobi njegovo prvo skupino (npr. SPI2). Če izbira na prikazani strani
 * ni vidna (npr. zadetek iskanja ali povezava `#pin=JMISC-1`), se plošča obrne.
 */
export function select(sel: Selection | null): void {
  if (sel && !visibleOn(sel, ui.side)) showSide(homeSide(sel));
  ui.selected = sel;
  ui.group = sel?.kind === 'pin' ? (pinById.get(sel.id)?.groups[0] ?? null) : null;
}
