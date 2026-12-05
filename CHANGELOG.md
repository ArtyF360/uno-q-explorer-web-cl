# Changelog

Oblika po [Keep a Changelog](https://keepachangelog.com/sl/1.1.0/); različice po fazah razvoja.

## [Unreleased]

### Faza 1 · Zgornja stran

- `board.json`: vsi pini in deli zgornje strani iz datasheeta rev 16 (s stranmi).
- Plast Hotspots z vročimi točkami, oblački, obrobo skupine, oznakami pinov in načinom `?hotspots=outline`.
- Seznam komponent (klik približa del) in panel podrobnosti z zavihki Funkcije, Električno, Povezano.
- Opozorila: MCU 3,3 V / MPU 1,8 V, »Ta pin ne prenese 5 V« pri A0, A1, D3.
- Povečava (± in kolešček), premik z vlečenjem, tipkovnica (Tab, puščice, Enter, Esc).
- Legenda se ob prvi izbiri zloži.
- Testi: podatki in pravila točnosti, geometrija, sinhronizacija ilustracije in plasti, interakcije, axe.
- Po neodvisnem pregledu (`docs/reviews/phase-01-pr04-review.md`): »toleranca na 5 V ni potrjena« pri signalnih
  pinih brez podatka, opozorilo 1,8 V tudi v oblačku, ločena vhod / izhod pri 5V_SYS (izhodni tok ni naveden),
  `supply` v `board.json`, sha256 revizije 16 in `npm run check:datasheet`, ARIA (vsi zavihki imajo panel, oblaček
  opisuje vročo točko), test tolerance omejen na JDIGITAL / JANALOG.
- Povezava na referenčni PDF rev. 16 na nespremenljivem Git commitu (drugi pregled).

### Infrastruktura (PR #3)

- CI v uradni Playwright Docker sliki `v1.63.0-noble` (pripeta na digest) na `ubuntu-24.04`, z `--init`.
- Akcije na Node.js 24: checkout@v6, setup-node@v6, upload-artifact@v6, upload-pages-artifact@v5, deploy-pages@v5.
- Node.js za build v `.nvmrc` (22).
- Ročna objava (`workflow_dispatch`) samo iz `main`.
- Workflow »Visual baselines«: ročno ustvarjanje referenčnih posnetkov v CI s pregledom razlik v PR-ju.
- Referenčni posnetki iz CI; vizualni korak v CI je obvezen.
- `npm run verify` poganja funkcionalne e2e teste; `npm run test:visual` je lokalno informativen.
- Po neodvisnem pregledu: akcije pripete na polne commit SHA, Dependabot, `.nvmrc` = 22.23.5, `shell: bash`
  (`pipefail`), razvrstitev vizualnih razlik in napak izvajanja, samodejni CI po commitu posnetkov,
  `curl --fail-with-body` (`docs/reviews/infra-pr03-review.md`).

### Dodano

- `BASE_URL` za Playwright: e2e testi lahko tečejo proti objavljeni strani.
- Workflow ob razliki vizualnih posnetkov izpiše opozorilo (prej je bil korak videti uspešen).
- ROADMAP: zahteve za sinhronizacijo ilustracije in plasti Hotspots (zoom, velikost okna, obrat) s testi.

### Spremenjeno

- PROGRESS in KNOWN-ISSUES: rezultati objave in preverjanja objavljene strani.

## [0.1.0-pages] – 2026-12-04 · Prva objava

- Stran objavljena na <https://artyf360.github.io/uno-q-explorer-web-cl/>.

## [0.1.0] – 2026-12-04 · Faza 0 · Ogrodje

### Dodano

- Ogrodje Svelte 5 + Vite + TypeScript; ESLint, Prettier, svelte-check, Vitest, Playwright z axe-core.
- Paleta iz predajnega opisa, HUD okvirji in naslovne vrstice s plakatov (v rem), lokalne pisave Montserrat in Inter.
- Postavitev s tremi stolpci po žičnem prikazu A: glava, filtri, Komponente, Interaktivna plošča, Podrobnosti,
  Legenda (zložljiva), Hitre specifikacije, vir podatkov.
- Ilustracija zgornje strani plošče (nespremenjen izvirni SVG) s HUD obročem.
- Preklop SL / EN brez ponovnega nalaganja.
- Testi: prevodi, paleta, nespremenjenost SVG; e2e delovanje, dostopnost (WCAG 2.1 AA), postavitev in posnetki
  pri 1280 × 720, 1920 × 1080, 2560 × 1440 in 3840 × 2160.
- GitHub Actions: CI za pull requeste, objava na GitHub Pages ob pushu na `main`.
- `scripts/check-dist.mjs`: build ne sme vsebovati referenčnega gradiva.
- Dokumentacija: `CLAUDE.md`, `docs/ROADMAP.md`, `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/KNOWN-ISSUES.md`.

### Spremenjeno

- Referenčno gradivo premaknjeno v `reference/` (z ohranjeno zgodovino).
