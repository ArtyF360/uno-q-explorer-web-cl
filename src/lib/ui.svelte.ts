import type { Focus, MarkTone, Mode, Selection, Side } from './types';
import { HOME, type View } from './geometry';
import { homeSide, members, pinById, visibleOn } from './board';

/** Skupno stanje vmesnika (izbira, lebdenje, stran, filtri, iskanje, pogled plošče). */
export const ui = $state<{
  /** Zadnja vsebinska izbira; določa panel Podrobnosti (pin, del, pot, skupina, postavka primerjave). */
  selected: Focus | null;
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
  /** Narisana signalna pot (izbrana pot ali pot, katere del je izbran). */
  path: string | null;
  /** Način: raziskovanje, primerjava z UNO R3 ali učni način. */
  mode: Mode;
  /** Oznake vročih točk (`pin-D13`, `part-qwiic`) za primerjavo, kviz, ogled in pomočnika. */
  marks: Record<string, MarkTone>;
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
  mode: 'explore',
  marks: {},
});

export function same(a: Focus | null, b: Focus | null): boolean {
  return !!a && !!b && a.kind === b.kind && a.id === b.id;
}

/** Oznake za seznam pinov in delov (ključ `pin-…` / `part-…`). */
export function markAll(sels: Selection[], tone: MarkTone): Record<string, MarkTone> {
  return Object.fromEntries(sels.map((s) => [`${s.kind}-${s.id}`, tone]));
}

type StageApi = {
  /** Prikaže elemente: en element smiselno približa, skupino elementov prikaže v celoti. */
  frame(sels: Selection[], single: boolean): void;
  /** Celotna plošča (1 ×). */
  home(): void;
  flipTo(side: Side): void;
};
let stage: StageApi | null = null;
/** BoardStage se registrira, da lahko paneli upravljajo pogled in obrat plošče. */
export function registerStage(api: StageApi | null): void {
  stage = api;
}
/** Prikaži celotno ploščo (gumb »Prikaži celotno ploščo«, menjava načina, novo vprašanje kviza). */
export function fitBoard(): void {
  stage?.home();
}
/** Prikaži skupino elementov, ki ni izbira (npr. predlog pomočnika, odgovori kviza). */
export function frameItems(sels: Selection[]): void {
  stage?.frame(sels, false);
}
/** Obrne ploščo (z animacijo, če je na voljo) in pokaže celotno ploščo. */
export function showSide(side: Side): void {
  if (ui.side === side) return;
  if (stage) stage.flipTo(side);
  else ui.side = side;
}

type PickListener = (sel: Selection) => void;
let pickListener: PickListener | null = null;
/** Kviz posluša izbire na plošči (tudi ponovni klik na isti pin). */
export function setPickListener(fn: PickListener | null): void {
  pickListener = fn;
}

/** Od kod pride izbira: s plošče (pogled ostane) ali iz panela, seznama, iskanja, povezave (pogled jo prikaže). */
export type Origin = 'board' | 'ui';

/**
 * Edina pot do izbire; pravila veljajo za vse vire (D-052):
 * 1. stran: če izbira na prikazani strani ni vidna, se plošča obrne na njeno domačo stran;
 * 2. kontekst: pot se nariše pri izbiri poti in ostane, dokler je izbran njen del; skupina se obrobi pri izbiri
 *    skupine in ostane pri izbiri njenega pina, sicer pin obrobi svojo prvo skupino;
 * 3. pogled: izbira s plošče pogleda ne spremeni (samo poskrbi, da je vidna); izbira od drugod en element
 *    smiselno približa, skupino elementov (pot, skupina, primerjava) prikaže v celoti;
 * 4. iskalne oznake se počistijo, ko izbereš skupino elementov (nov kontekst);
 * 5. kviz šteje samo izbire na plošči.
 */
export function select(sel: Focus | null, origin: Origin = 'ui'): void {
  if (sel && !visibleOn(sel, ui.side)) showSide(homeSide(sel));
  const prevPath = ui.path;
  const prevGroup = ui.selected?.kind === 'group' ? ui.selected.id : ui.group;
  ui.selected = sel;

  if (sel?.kind === 'path') {
    ui.path = sel.id;
    ui.paths = true;
  } else if (
    !sel ||
    !(sel.kind === 'part' && prevPath && members({ kind: 'path', id: prevPath }).some((m) => m.id === sel.id))
  ) {
    ui.path = null;
  }

  if (sel?.kind === 'group') ui.group = sel.id;
  else if (sel?.kind === 'pin') {
    const groups = pinById.get(sel.id)?.groups ?? [];
    ui.group = prevGroup && groups.includes(prevGroup) ? prevGroup : (groups[0] ?? null);
  } else ui.group = null;

  if (sel && sel.kind !== 'pin' && sel.kind !== 'part') ui.query = '';

  if (sel && origin === 'ui') {
    const single = sel.kind === 'pin' || sel.kind === 'part';
    const m = members(sel);
    if (m.length) stage?.frame(m, single);
    else stage?.home();
  }
  if (sel && origin === 'board' && (sel.kind === 'pin' || sel.kind === 'part')) pickListener?.(sel);
}

/**
 * Menjava načina glave: počisti izbiro, poti, oznake in iskanje ter pokaže celotno ploščo; filtri ostanejo
 * (so nastavitev uporabnika). Zgornja / spodnja stran sta raziskovanje in ohranita izbiro.
 */
export function setMode(mode: Mode, side?: Side): void {
  if (mode !== ui.mode) {
    ui.mode = mode;
    ui.marks = {};
    ui.query = '';
    ui.paths = false;
    pickListener = null;
    select(null);
    fitBoard();
  }
  if (side) showSide(side);
}

/** Počisti vsebino, ki jo je postavil panel načina (zavihek kviza, ogleda, pomočnika). */
export function resetContext(): void {
  ui.marks = {};
  pickListener = null;
  select(null);
  fitBoard();
}
