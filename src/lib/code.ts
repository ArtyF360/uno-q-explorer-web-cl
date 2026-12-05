import raw from '../data/code.json';
import type { Localized } from './types';

/** Izseki iz uradnih primerov Arduino App Lab (src/data/code.json). */
export interface CodeBlock {
  kind: 'mcu' | 'linux';
  file: string;
  start: number;
  end: number;
  code: string;
}
export interface CodeExample {
  id: string;
  name: string;
  folder: string;
  parts: string[];
  text: Localized;
  blocks: CodeBlock[];
  more?: { name: string; folder: string }[];
}

export const code = raw as unknown as {
  source: { repo: string; commit: string; license: string; copyright: string };
  examples: CodeExample[];
};

export function exampleFor(partId: string): CodeExample | undefined {
  return code.examples.find((e) => e.parts.includes(partId));
}
/** Povezava na mapo ali datoteko na nespremenljivem commitu (vrstice z #L). */
export function sourceUrl(path: string, lines?: { start: number; end: number }): string {
  const kind = lines ? 'blob' : 'tree';
  const anchor = lines ? `#L${lines.start}-L${lines.end}` : '';
  return `${code.source.repo}/${kind}/${code.source.commit}/${path}${anchor}`;
}
