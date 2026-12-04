// Preveri, da produkcijski build (dist/) ne vsebuje izvornega referenčnega gradiva.
// Dovoljeni sta samo kopiji ilustracij plošče (src/assets/board), ki sta del strani.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const dist = join(root, 'dist');
const reference = join(root, 'reference');

/**
 * @param {string} dir
 * @returns {string[]}
 */
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
/** @param {string} p */
const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');

if (!existsSync(dist)) {
  console.error('check-dist: dist/ ne obstaja – najprej zaženi vite build.');
  process.exit(1);
}

// Referenčne datoteke, ki ne smejo v build (vse razen originalnih SVG ilustracij).
const forbidden = new Map(
  walk(reference)
    .filter((p) => !p.startsWith(join(reference, 'svg')))
    .map((p) => [sha(p), relative(root, p)]),
);
const allowedExt = new Set([
  '.html',
  '.js',
  '.css',
  '.svg',
  '.woff',
  '.woff2',
  '.json',
  '.png',
  '.ico',
  '.txt',
]);
const forbiddenExt = new Set(['.pdf', '.md']);

const problems = [];
const files = walk(dist);
for (const file of files) {
  const rel = relative(dist, file);
  const ext = extname(file).toLowerCase();
  if (forbiddenExt.has(ext)) problems.push(`${rel}: prepovedana vrsta datoteke (${ext})`);
  else if (!allowedExt.has(ext)) problems.push(`${rel}: nepričakovana vrsta datoteke (${ext})`);
  const hit = forbidden.get(sha(file));
  if (hit) problems.push(`${rel}: enaka vsebina kot referenčna datoteka ${hit}`);
  if (/reference|fotografija|datasheet/i.test(rel)) problems.push(`${rel}: ime kaže na referenčno gradivo`);
}

if (problems.length) {
  console.error('check-dist: v buildu je referenčno gradivo:\n  ' + problems.join('\n  '));
  process.exit(1);
}
console.log(`check-dist: OK – ${files.length} datotek v dist/, brez referenčnega gradiva.`);
