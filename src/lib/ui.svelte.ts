import type { Selection } from './types';
import { HOME, type View } from './geometry';
import { pinById } from './board';

/** Skupno stanje vmesnika (izbira, lebdenje, pogled plošče). */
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
}>({
  selected: null,
  hovered: null,
  group: null,
  labels: false,
  view: HOME,
  animating: false,
  tooltip: false,
});

export function same(a: Selection | null, b: Selection | null): boolean {
  return !!a && !!b && a.kind === b.kind && a.id === b.id;
}

type StageApi = { focusPart(id: string): void };
let stage: StageApi | null = null;
/** BoardStage se registrira, da lahko seznam delov približa del. */
export function registerStage(api: StageApi | null): void {
  stage = api;
}
export function focusPartOnBoard(id: string): void {
  stage?.focusPart(id);
}

/** Izbere pin ali del; pri pinu obrobi njegovo prvo skupino (npr. SPI2). */
export function select(sel: Selection | null): void {
  ui.selected = sel;
  ui.group = sel?.kind === 'pin' ? (pinById.get(sel.id)?.groups[0] ?? null) : null;
}
