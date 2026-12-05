// Preveri, da uradni URL datasheeta še vedno vrača natanko revizijo, iz katere so podatki (sha256 v board.json).
// Potrebuje omrežje; ni del `npm run verify`. Uporaba: npm run check:datasheet
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const { datasheet } = JSON.parse(
  readFileSync(new URL('../src/data/board.json', import.meta.url), 'utf8'),
).meta;
const res = await fetch(datasheet.url, { redirect: 'follow' });
if (!res.ok) {
  console.error(`check-datasheet: HTTP ${res.status} za ${datasheet.url}`);
  process.exit(2);
}
const sha = createHash('sha256')
  .update(Buffer.from(await res.arrayBuffer()))
  .digest('hex');
if (sha !== datasheet.sha256) {
  console.error(
    `check-datasheet: URL ne vrača več revizije ${datasheet.revision} (sha256 ${sha.slice(0, 12)}… ≠ ${datasheet.sha256.slice(0, 12)}…).\n` +
      'Strani v povezavah so morda napačne: preveri novo revizijo in posodobi board.json (DECISIONS D-035).',
  );
  process.exit(1);
}
console.log(
  `check-datasheet: OK – ${datasheet.url} = revizija ${datasheet.revision} (sha256 ${sha.slice(0, 12)}…).`,
);
