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
