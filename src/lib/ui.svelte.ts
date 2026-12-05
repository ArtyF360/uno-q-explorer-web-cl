import { tick, untrack } from 'svelte';
import type { Focus, MarkTone, Mode, Selection, Side } from './types';
import { HOME, type View } from './geometry';
import { homeSide, members, pinById, visibleOn } from './board';
import {
  OwnerRegistry,
  baseOwnerOf,
  ownerOf,
  type Activity,
  type OwnerApi,
  type Owner,
  type Overlay,
} from './owner';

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
  /** Izbrana dejavnost učnega panela (osnovni lastnik konteksta v učnem načinu, D-060). */
  learnTab: Activity;
  /** Začasni lastnik konteksta: pomočnik projekta po »Pokaži na plošči« (D-060). */
  overlay: Overlay;
  /** Zavihek desnega stolpca v učnem načinu: Podrobnosti ali Pomočnik projekta. */
  assistTab: 'details' | 'helper';
  /** Klik na ploščo je zdaj odgovor kviza (poslušalec je nastavljen). */
  picking: boolean;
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
  learnTab: 'quiz',
  overlay: null,
  assistTab: 'details',
  picking: false,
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
/** Kviz posluša izbire na plošči (tudi ponovni klik na isti pin). Samo prek konteksta lastnika (D-060). */
function setPickListener(fn: PickListener | null): void {
  pickListener = fn;
  ui.picking = !!fn;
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
 * 5. kviz šteje samo izbire na plošči, ko je kviz lastnik konteksta (D-060).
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

/** Počisti kontekst plošče (D-052): oznake, poslušalca klikov, izbiro; pokaže celotno ploščo. */
function clearBoard(): void {
  ui.marks = {};
  setPickListener(null);
  select(null);
  fitBoard();
}

const registry = new OwnerRegistry();

/** Kdo zdaj upravlja ploščo (D-060). */
export function currentOwner(): Owner {
  return ownerOf(ui.mode, ui.learnTab, ui.overlay);
}

/**
 * Sprememba načina, dejavnosti ali prekrivanja. Če se lastnik zamenja, se kontekst plošče počisti (D-052),
 * nato ga novi lastnik obnovi iz svojega stanja. Neaktivni lastniki se plošče ne dotaknejo.
 */
function transition(change: () => void, onSwitch?: () => void): void {
  untrack(() => {
    const prev = currentOwner();
    change();
    const next = currentOwner();
    if (prev === next) return;
    onSwitch?.();
    clearBoard();
    registry.get(next)?.restore();
  });
}

/**
 * Menjava načina glave: počisti izbiro, poti, oznake in iskanje ter pokaže celotno ploščo; filtri ostanejo
 * (so nastavitev uporabnika). Prekrivanje pomočnika se konča; dejavnost učnega načina ob vrnitvi obnovi svoj
 * kontekst (D-057, D-060). Zgornja / spodnja stran sta raziskovanje in ohranita izbiro.
 */
export function setMode(mode: Mode, side?: Side): void {
  if (mode !== ui.mode)
    transition(
      () => {
        ui.mode = mode;
        ui.overlay = null;
      },
      () => {
        ui.query = '';
        ui.paths = false;
      },
    );
  if (side) showSide(side);
}

/** Menjava dejavnosti v učnem panelu: stanje dejavnosti ostane, kontekst plošče prevzame nova dejavnost. */
export function setLearnTab(tab: Activity): void {
  if (tab === ui.learnTab) return;
  transition(() => {
    ui.learnTab = tab;
    ui.overlay = null;
  });
}

/**
 * Fokus po dejanju, ki skrije ali zamenja aktivni gumb (npr. »Nazaj na dejavnost«): po posodobitvi DOM se premakne
 * na prvi obstoječi element iz seznama id-jev, da ne pade na `body` (D-060, dostopnost s tipkovnico).
 */
export function focusAfterUpdate(...ids: string[]): void {
  void tick().then(() => {
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el && el.offsetParent !== null) return el.focus();
    }
  });
}

/** »Pokaži na plošči«: pomočnik začasno prevzame kontekst plošče (samo v učnem načinu). */
export function showOverlay(): void {
  if (ui.mode !== 'learn') return;
  transition(() => (ui.overlay = 'helper'));
}

/** »Nazaj na dejavnost«: konec prekrivanja, dejavnost obnovi svoj kontekst. */
export function endOverlay(): void {
  transition(() => (ui.overlay = null));
}

/**
 * Prijava lastnika. Če je že lastnik (npr. neposredna povezava v učni način), takoj obnovi svoj kontekst.
 * Odjava trenutnega lastnika počisti ploščo (prekrivanje se konča); odjava stare prijave nove ne izbriše.
 */
export function registerOwner(id: Owner, api: OwnerApi): () => void {
  return untrack(() => {
    const off = registry.register(id, api);
    if (currentOwner() === id) api.restore();
    return () =>
      untrack(() => {
        if (!off() || currentOwner() !== id) return;
        if (id === 'helper') endOverlay();
        else clearBoard();
      });
  });
}

/** Dostop lastnika do konteksta plošče: vsaka sprememba velja samo, če je `id` trenutni lastnik. */
export interface BoardContext {
  readonly active: boolean;
  /** Dejanje dejavnosti med prekrivanjem pomočnika konča prekrivanje (dejavnost spet upravlja ploščo). */
  claim(): void;
  marks(marks: Record<string, MarkTone>): void;
  select(sel: Focus | null, origin?: Origin): void;
  fit(): void;
  frame(sels: Selection[]): void;
  side(side: Side): void;
  listen(fn: PickListener | null): void;
  clear(): void;
}

export function boardContext(id: Owner): BoardContext {
  const mine = () => untrack(() => currentOwner() === id);
  return {
    get active() {
      return mine();
    },
    claim() {
      untrack(() => {
        if (ui.overlay && baseOwnerOf(ui.mode, ui.learnTab) === id) endOverlay();
      });
    },
    marks: (m) => mine() && void (ui.marks = m),
    select: (sel, origin = 'ui') => mine() && select(sel, origin),
    fit: () => mine() && fitBoard(),
    frame: (sels) => mine() && frameItems(sels),
    side: (side) => mine() && showSide(side),
    listen: (fn) => mine() && setPickListener(fn),
    clear: () => mine() && clearBoard(),
  };
}
