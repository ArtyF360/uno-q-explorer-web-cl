/** Tipi za src/data/board.json (vir: datasheet rev 16). */
export type Lang = 'sl' | 'en';
export type Localized = Record<Lang, string>;
export type Side = 'top' | 'bottom';

export type PinCategory =
  'digital' | 'analog' | 'power' | 'gnd' | 'other' | 'mipi-dsi' | 'mipi-csi' | 'cci' | 'soc-gpio' | 'audio';
export type PartCategory = 'mpu' | 'mcu' | 'power' | 'other';

/** Napetostna domena pina: MCU (3,3 V), MPU (1,8 V) ali napajanje. */
export type Domain = 'mcu' | 'mpu' | 'power';
/**
 * Toleranca na 5 V po datasheetu: `input` = kot vhod prenese 5 V (FT), `digital` = samo v digitalnem
 * načinu (ne kot analogni vhod), `no` = ne prenese 5 V, `null` = datasheet ne navaja.
 */
export type Tolerance5V = 'input' | 'digital' | 'no' | null;

/**
 * Napajalni pin po datasheetu: smer in podatki, ki jih datasheet navaja. Manjkajoče vrednosti so izpuščene
 * (npr. največji izhodni tok ni naveden nikjer, zato ga ni). `page` = stran v datasheetu.
 */
export interface Supply {
  direction: 'in' | 'out' | 'in-out';
  input?: { voltage?: number; voltageMin?: number; voltageMax?: number; maxCurrentA?: number; page: number };
  output?: { voltage: number; page: number };
}

export interface Pin {
  id: string;
  label: string;
  header: string;
  headerPin: number;
  side: Side;
  /** Središče pina v enotah plošče; `null`, če lege datasheet ne določa. */
  x: number | null;
  y: number | null;
  category: PinCategory;
  domain: Domain | null;
  mcuPin?: string;
  net?: string;
  alias?: string;
  /** Imena signalov (npr. SPI2_SCK) ali ključi prevodov `fn:<ključ>`. */
  functions: string[];
  tolerant5V: Tolerance5V;
  groups: string[];
  supply?: Supply;
  text: Localized;
  note?: Localized;
  datasheetPage: number | null;
}

export type Shape =
  | { type: 'rect'; x: number; y: number; w: number; h: number }
  | { type: 'circle'; cx: number; cy: number; r: number };

export interface Part {
  id: string;
  label: Localized;
  side: Side;
  category: PartCategory;
  shapes: Shape[];
  text: Localized;
  features: Localized[];
  electrical?: Localized;
  header?: string;
  related: string[];
  datasheetPage: number | null;
  /** Del se vidi na obeh straneh (skozi ploščo), npr. headerji JDIGITAL; spodaj je zrcaljen (x' = 373 − x). */
  mirror?: boolean;
}

export interface Header {
  id: string;
  designator: string;
  pins: number;
  part: string;
  /** Pini skozi ploščo: spodaj so vidni kot spajkalne točke na zrcaljenem mestu. */
  mirror?: boolean;
}

/** Signalna pot, ki jo opiše datasheet: zaporedne stopnje delov (puščice med sosednjimi stopnjami). */
export interface SignalPath {
  id: string;
  category: PinCategory;
  stages: string[][];
  label: Localized;
  text: Localized;
  note?: Localized;
  page: number;
}

export interface Specs {
  items: { label: Localized; value: Localized; page: number }[];
  variants: { sku: string; ram: Localized; storage: Localized; page: number }[];
  variantNote: Localized;
  variantNotePage: number;
}

/** Primerjava z UNO R3: samo trditve datasheeta UNO Q o združljivosti z UNO (D-047). */
export type MarkTone = 'ok' | 'warn' | 'new' | 'hint';
export interface CompareItem {
  id: string;
  label: Localized;
  text: Localized;
  parts: string[];
  pins: string[];
  page: number;
  /** Primerjalni podatek iz datasheeta UNO R3 (D-053), stran v tem dokumentu. */
  r3?: { text: Localized; page: number };
}
export interface CompareCell {
  value: Localized;
  pages: number[];
}
export interface CompareRow {
  id: string;
  label: Localized;
  q: CompareCell;
  r3: CompareCell;
}
export interface CompareGroup {
  id: 'compatible' | 'careful' | 'added';
  tone: MarkTone;
  items: CompareItem[];
}

export type QuizQuestion =
  | {
      id: string;
      type: 'find';
      prompt: Localized;
      accept: { parts: string[]; pins: string[]; groups: string[] };
    }
  | {
      id: string;
      type: 'choice';
      prompt: Localized;
      options: Localized[];
      answer: number;
      explain: Localized;
      page: number;
    };

/** Eno vodilo I²C: SDA in SCL z istega vodila; QWIIC ima še lastno napajanje +3V3 OUT in maso. */
export interface HelperBus {
  group: string;
  sda: string;
  scl: string;
  power?: string;
  gnd?: string;
  qwiic?: boolean;
}
export interface HelperInterface {
  id: string;
  label: Localized;
  pins: string[];
  buses?: HelperBus[];
}
export interface Helper {
  interfaces: HelperInterface[];
  power3v3: string;
  power5v: string;
  gnd: string;
  notes: Record<string, { text: Localized; page: number }>;
}

export interface Board {
  meta: {
    datasheet: {
      title: string;
      revision: number;
      modified: string;
      url: string;
      /** Nespremenljiva kopija rev. 16 v repozitoriju (Git commit URL); ne gre v build, samo povezava. */
      referenceUrl: string;
      sku: string;
      file: string;
      pages: number;
      sha256: string;
      verified: string;
    };
    board: { width: number; height: number };
    viewBox: [number, number, number, number];
  };
  headers: Header[];
  pins: Pin[];
  parts: Part[];
  paths: SignalPath[];
  specs: Specs;
  compare: {
    r3: {
      title: string;
      revision: number;
      sku: string;
      modified: string;
      url: string;
      file: string;
      pages: number;
      sha256: string;
      license: string;
      verified: string;
    };
    table: CompareRow[];
    groups: CompareGroup[];
  };
  quiz: QuizQuestion[];
  tour: Selection[];
  helper: Helper;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Selection = { kind: 'pin' | 'part'; id: string };
/**
 * Vsebinska izbira, ki določa panel Podrobnosti: pin ali del na plošči ali skupina elementov
 * (signalna / napajalna pot, skupina pinov, postavka primerjave).
 */
export type Focus = Selection | { kind: 'path' | 'group' | 'compare'; id: string };
/** Način glave: raziskovanje (zgornja / spodnja stran), primerjava z UNO R3, učni način. */
export type Mode = 'explore' | 'compare' | 'learn';

export type PlacedPin = Pin & { x: number; y: number };
