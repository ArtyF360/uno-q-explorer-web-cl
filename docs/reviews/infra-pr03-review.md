# Neodvisni pregled PR #3 (infrastruktura) – odziv

- **Pregledovalec:** ChatGPT (neodvisni pregled prek GitHub API), 5. 12. 2026
- **Ocena pregledovalca:** APPROVE WITH NOTES
- **Odziv pripravil:** Claude Code, 5. 12. 2026
- **Veja:** `claude/peaceful-brown-4q40f2`

Vsako ugotovitev sem preveril v kodi, v dnevnikih CI in v virih (oznake akcij z `git ls-remote`).

| ID           | Prioriteta | Status    | Kratko                                                                     |
| ------------ | ---------- | --------- | -------------------------------------------------------------------------- |
| P1-INFRA-001 | P1         | **FIXED** | Workflow po commitu posnetkov sam zažene CI na veji (`workflow_dispatch`). |
| P2-INFRA-002 | P2         | **FIXED** | `shell: bash` (`-eo pipefail`) in razvrstitev: vizualna razlika ≠ napaka.  |
| P2-INFRA-003 | P2         | **FIXED** | Akcije pripete na polne SHA; Dependabot za akcije in npm.                  |
| P3-INFRA-004 | P3         | **FIXED** | `curl --fail-with-body` pri odstranjevanju oznake (in pri zagonu CI).      |
| P3-INFRA-005 | P3         | **FIXED** | `.nvmrc` = `22.23.5` (različica, ki jo je CI že uporabljal).               |

## P1-INFRA-001 – CI na zadnjem commitu po pushu z `GITHUB_TOKEN` · FIXED

**Preverjeno stanje.**

- PR #3: zadnji commit je `b333478` (moj commit _za_ commitom posnetkov `a82ac88`); CI & Deploy na njem je uspešen
  (CI #8). Pri PR #3 torej zadnji commit ima zelen CI.
- PR #4: commit posnetkov `fdd6c8e` je ustvaril zagon CI #10 s statusom `action_required` (sprožil ga je
  `github-actions[bot]`; GitHub tak zagon zadrži do ročne odobritve). Naslednji commit `1200e3a` je sprožil običajen
  CI #11, ki je **uspešen** (functional 31 / 31, visual 7 / 7). Zadržani zagon #10 je s tem nadomeščen in ga ni treba
  odobriti.

**Vzrok.** Push z `GITHUB_TOKEN` po pravilih GitHuba ne sproži običajnega zagona workflowa; vrh veje zato lahko ostane
brez rezultata CI, dokler nekdo ne pusha naslednjega commita.

**Popravek (D-032).** Workflow »Visual baselines« po uspešnem pushu novih posnetkov zažene CI & Deploy z
`workflow_dispatch` na isti veji (`POST /actions/workflows/deploy.yml/dispatches`, dovoljenje `actions: write`).
`workflow_dispatch` je dokumentirana izjema pri pravilu za `GITHUB_TOKEN`. Ker veja ni `main`, se izvedejo samo testi
(objava je pogojena z `main`, D-018). Ta zagon preveri vrh veje; združitev z osnovo preveri `pull_request` ob
naslednjem pushu.

**Preverjanje (5. 12. 2026, PR #4).** Workflow »Visual baselines« je commital posnetek `e669cc1` in nato sam zagnal
CI & Deploy z `workflow_dispatch` na isti veji: zagon na `e669cc1` je **uspešen**. GitHub je za isti commit ustvaril še
zagon `pull_request` (sprožil ga je `github-actions[bot]`) s statusom `action_required`; ta čaka na ročno odobritev in
ni potreben, ker vrh veje že ima uspešen CI. Odobri ga lahko lastnik repozitorija (_Actions → zagon → Approve and run_),
če želi še preverjanje združitve z osnovo; to se sicer zgodi ob naslednjem pushu.

## P2-INFRA-002 – `pipefail` pri `playwright | tee` · FIXED

**Preverjeno.** Ugotovitev je pravilna in pomembnejša, kot je videti: v kontejnerskem jobu je privzeta lupina
`sh -e` (brez `pipefail`), zato je korak primerjave vedno dobil izhodno kodo `tee` (0). Korak je imel še
`continue-on-error: true`, tako da napaka izvajanja ni bila ločena od vizualne razlike.

**Popravek (D-032).**

- `defaults.run.shell: bash` v obeh workflowih – GitHub ga zažene z `--noprofile --norc -eo pipefail`.
- Korak primerjave ujame izhodno kodo Playwrighta (`PIPESTATUS`) in rezultat razvrsti s
  `scripts/classify-visual-results.mjs` iz JSON poročila. Če so padli samo `toHaveScreenshot` (razlika ali manjkajoč
  posnetek), gre naprej. Pri vsaki drugi napaki (strežnik, napaka v testu, časovna omejitev, manjkajoče poročilo) se
  workflow ustavi in posnetkov **ne** posodobi; povzetek in artefakt se vseeno naložita.
- `continue-on-error` je odstranjen.

**Preverjanje (lokalno, Playwright 1.63.0):** pet vizualnih razlik → izhod 0, »samo vizualne razlike«;
`page.goto: net::ERR_CONNECTION_REFUSED` → izhod 1, »napaka izvajanja«; manjkajoče poročilo → izhod 1.

## P2-INFRA-003 – akcije na polnih SHA, Dependabot · FIXED

**Popravek (D-031).** SHA sem odčital z `git ls-remote` na uradnih repozitorijih; to so commiti, na katere so ob
pregledu kazale oznake, ki jih je CI že uporabljal, zato se vedenje ne spremeni:

| Akcija                          | SHA                                        | Različica |
| ------------------------------- | ------------------------------------------ | --------- |
| `actions/checkout`              | `d23441a48e516b6c34aea4fa41551a30e30af803` | v6.1.0    |
| `actions/setup-node`            | `249970729cb0ef3589644e2896645e5dc5ba9c38` | v6.5.0    |
| `actions/upload-artifact`       | `b7c566a772e6b6bfb58ed0dc250532a479d7789f` | v6.0.0    |
| `actions/upload-pages-artifact` | `fc324d3547104276b827a68afc52ff2a11cc49c9` | v5.0.0    |
| `actions/deploy-pages`          | `368f82528645a54fb793d4d04e342629a3f51346` | v5.0.1    |

`.github/dependabot.yml`: mesečni PR-ji za akcije (posodobi SHA in komentar; nove major različice izključene, ker jih
uvajamo namerno, D-016) in za npm (brez `@playwright/test`, ki se mora ujemati z Docker sliko in posnetki).

## P3-INFRA-004 – `curl --fail-with-body` · FIXED

Odstranjevanje oznake in nov zagon CI uporabljata `curl -sS --fail-with-body`: napaka API-ja zdaj podre korak in
izpiše odgovor, namesto da bi se samo izpisala koda.

## P3-INFRA-005 – natančnejša različica Node.js · FIXED

`.nvmrc` = `22.23.5`. Dnevnik CI #11 potrjuje, da je `setup-node` iz `22` razrešil prav `22.23.5`, zato se build ne
spremeni. Dependabot `.nvmrc` ne posodablja; nadgradnja Node.js je zavestna sprememba v PR-ju (D-031). Razvojno okolje
uporablja isto različico.

## Testi po popravkih

Lokalno na veji PR #3: `npm run verify` zelen (lint, svelte-check, 8 unit, build + check-dist, 13 functional e2e). Rezultat CI na veji po pushu je zapisan v PR-ju.

## Ponovni pregled (Independent Review #2, 5. 12. 2026)

- **Ocena pregledovalca:** APPROVE WITH NOTES; vse ugotovitve prvega pregleda potrjeno odpravljene.
- Pregledovalec je neposredno na GitHubu potrdil: PR #3 `733c2cf` CI #12 SUCCESS; PR #4 `e669cc1` CI #14
  (`workflow_dispatch`) SUCCESS z obveznimi vizualnimi testi; nov mehanizem zagona CI po commitu posnetkov deluje.
- **Združitev:** PR #3 je bil po dovoljenju uporabnika združen v `main` 5. 12. 2026 (merge commit `35a1954`), ko je bil
  zadnji commit `762f0ad` zelen.

| ID           | Prioriteta | Status                                   | Kratko                                                                         |
| ------------ | ---------- | ---------------------------------------- | ------------------------------------------------------------------------------ |
| P2-INFRA-006 | P2         | **ACCEPTED – DEFERRED** (nasl. infra PR) | Klasifikator naj dobi izhodno kodo Playwrighta in preveri celovitost poročila. |
| P3-INFRA-007 | P3         | **ACCEPTED – DEFERRED** (nasl. infra PR) | `workflow_dispatch` samo na `refs/heads/*` (razen `main`).                     |

### P2-INFRA-006 – izhodna koda Playwrighta in nepopolna poročila · ACCEPTED, DEFERRED

**Preverjeno.** Ugotovitev drži. Korak primerjave izhodno kodo izpiše, klasifikatorju pa je ne preda. Manjkajoče poročilo
je že obravnavano (izhod 1), ne pa primer, ko Playwright konča z napako, poročilo pa ne vsebuje padlega testa. To se lahko
zgodi ob napaki v globalni pripravi ali pospravljanju, ob prekinitvi ali ob poročilu, ki ni bilo zapisano do konca.
Takrat bi klasifikator napačno sporočil »ni razlik«. Nove posnetke bi workflow vseeno ustvaril šele v naslednjem koraku z
novim zagonom Playwrighta, zato ni tveganja za tiho posodobitev ob napaki. Tveganje je napačen povzetek.

**Načrt (naslednja infrastrukturna iteracija, KI-015):**

- predaj `PIPESTATUS[0]` klasifikatorju (`--exit-code`);
- neničelna koda ob nič padlih testih ali ob `report.errors` pomeni napako izvajanja;
- preveri celovitost poročila: `stats` obstaja, `expected + unexpected + flaky + skipped` je enako številu najdenih
  testov, število testov je enako pričakovanemu (vsi testi projekta `visual`), `stats.interrupted` ni nastavljen;
- testni primeri za klasifikator (Vitest) z vnaprej pripravljenimi poročili.

### P3-INFRA-007 – omejitev `workflow_dispatch` na razvojne veje · ACCEPTED, DEFERRED

**Preverjeno.** Pogoj `github.ref != 'refs/heads/main'` dovoli tudi zagon na oznaki (`refs/tags/…`). Workflow bi tedaj
poskusil `git push origin HEAD:<ime oznake>`. Oznak v repozitoriju zdaj ni, zato tveganje ni neposredno.

**Načrt (KI-016):** pogoj
`startsWith(github.ref, 'refs/heads/') && github.ref != 'refs/heads/main'`, po želji še `startsWith(github.ref_name, 'claude/')`
ali podoben vzorec razvojnih vej.
