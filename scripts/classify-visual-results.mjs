// Razvrsti rezultat primerjave vizualnih testov (Playwright JSON poročilo) v workflowu »Visual baselines«:
//   - vizualna razlika: test je padel SAMO zaradi toHaveScreenshot (razlika ali manjkajoč posnetek) → pričakovano,
//     posnetke smemo na novo ustvariti in pregledati v PR-ju;
//   - napaka izvajanja: karkoli drugega (strežnik se ne zažene, napaka v testu, časovna omejitev …) → workflow se
//     ustavi in posnetkov NE posodobi.
// Uporaba: node scripts/classify-visual-results.mjs visual-results.json [summary.md]
import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const [file, summary = process.env.GITHUB_STEP_SUMMARY] = process.argv.slice(2);

const VISUAL = [
  /toHaveScreenshot/i,
  /Screenshot comparison failed/i,
  /snapshot doesn't exist/i,
  /pixels \(ratio/i,
];

/** @param {string} text */
const out = (text) => {
  console.log(text);
  if (summary) appendFileSync(summary, `${text}\n`);
};

if (!file || !existsSync(file)) {
  out(
    `❌ Poročilo ${file ?? '(ni podano)'} ne obstaja – Playwright se ni izvedel do konca (napaka izvajanja).`,
  );
  process.exit(1);
}

/** @type {any} */
const report = JSON.parse(readFileSync(file, 'utf8'));
/** @type {{ title: string; status: string; errors: string[] }[]} */
const tests = [];
/** @param {any} suite @param {string[]} path */
function walk(suite, path) {
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests ?? []) {
      const errors = (t.results ?? []).flatMap((/** @type {any} */ r) =>
        [...(r.errors ?? []), ...(r.error ? [r.error] : [])].map((/** @type {any} */ e) =>
          String(e.message ?? e.value ?? ''),
        ),
      );
      tests.push({ title: [...path, spec.title].join(' › '), status: t.status, errors });
    }
  }
  for (const s of suite.suites ?? []) walk(s, [...path, s.title]);
}
for (const s of report.suites ?? []) walk(s, []);

const failed = tests.filter((t) => t.status === 'unexpected');
const visual = failed.filter(
  (t) => t.errors.length > 0 && t.errors.every((e) => VISUAL.some((re) => re.test(e))),
);
const runtime = failed.filter((t) => !visual.includes(t));
const globalErrors = (report.errors ?? []).map((/** @type {any} */ e) => String(e.message ?? ''));

out('## Visual baselines – primerjava pred posodobitvijo');
out('');
out(
  `Testov: ${tests.length} · enakih: ${tests.filter((t) => t.status === 'expected').length} · vizualnih razlik: ${visual.length} · napak izvajanja: ${runtime.length + globalErrors.length}`,
);
for (const t of visual) {
  const ratio =
    t.errors.join(' ').match(/\d+ pixels \(ratio [\d.]+[^)]*\)/)?.[0] ?? 'manjkajoč ali drugačen posnetek';
  out(`- 🖼️ ${t.title}: ${ratio}`);
}
for (const t of runtime) out(`- ❌ ${t.title}: ${(t.errors[0] ?? t.status).split('\n')[0]}`);
for (const e of globalErrors) out(`- ❌ ${e.split('\n')[0]}`);

if (runtime.length || globalErrors.length || tests.length === 0) {
  out('');
  out('❌ Napaka izvajanja – referenčni posnetki se NE posodobijo. Najprej odpravi napako.');
  process.exit(1);
}
out('');
out(visual.length ? '✅ Samo vizualne razlike – nadaljujem z novimi posnetki.' : '✅ Ni razlik.');
