import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const sha = (p: string) =>
  createHash('sha256')
    .update(readFileSync(new URL(`../../${p}`, import.meta.url)))
    .digest('hex');

describe('board illustrations', () => {
  it.each(['board-top.svg', 'board-bottom.svg'])('%s in src/assets is identical to the original', (name) => {
    expect(sha(`src/assets/board/${name}`)).toBe(sha(`reference/svg/${name}`));
  });
});
