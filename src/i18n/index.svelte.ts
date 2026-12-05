import sl from './sl.json';
import en from './en.json';

export type Lang = 'sl' | 'en';
export const LANGS: readonly Lang[] = ['sl', 'en'];
const STORAGE_KEY = 'unoq.lang';

const dictionaries: Record<Lang, unknown> = { sl, en };

function initialLang(): Lang {
  try {
    const saved = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (saved === 'sl' || saved === 'en') return saved;
  } catch {
    /* storage unavailable: fall back to Slovenian */
  }
  return 'sl';
}

/** Reactive language state; components read `i18n.lang` and call `t()`. */
export const i18n = $state<{ lang: Lang }>({ lang: initialLang() });

export function setLang(lang: Lang): void {
  i18n.lang = lang;
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, lang);
  } catch {
    /* ignore */
  }
}

export function lookup(dict: unknown, key: string): string | undefined {
  let node: unknown = dict;
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object') return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? node : undefined;
}

/**
 * Translate a dotted key, e.g. t('nav.top'). `{name}` placeholders are filled from `params`.
 * A missing key returns the key itself so the gap is visible (and tests catch it).
 */
export function t(key: string, params: Record<string, string | number> = {}): string {
  const text = lookup(dictionaries[i18n.lang], key) ?? key;
  return text.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));
}

/** Slovenske množinske oblike: 1 zadetek, 2 zadetka, 3–4 zadetki, 5+ zadetkov (angleščina: one / other). */
export function pluralForm(lang: Lang, n: number): 'one' | 'two' | 'few' | 'other' {
  if (lang === 'en') return n === 1 ? 'one' : 'other';
  const m = n % 100;
  if (m === 1) return 'one';
  if (m === 2) return 'two';
  if (m === 3 || m === 4) return 'few';
  return 'other';
}

/** Prevod s številom: ključ `<key>.one|two|few|other`, `{n}` je število. */
export function tn(key: string, n: number): string {
  const form = pluralForm(i18n.lang, n);
  const dict = dictionaries[i18n.lang];
  const k = lookup(dict, `${key}.${form}`) !== undefined ? `${key}.${form}` : `${key}.other`;
  return t(k, { n });
}
