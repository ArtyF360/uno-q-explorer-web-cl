# Napredek

## Learning Architecture 2.0 · blok A – na veji `claude/upbeat-pasteur-fdd2pn` (5. 12. 2026)

- PR #8 združen v `main` (`9d2468b`); veja usklajena (fast-forward). Protokol sodelovanja agentov D-059 (s statusom
  REJECTED) je del tega PR-ja.
- **Issue #9:** tehnična ocena predloga in potrjeni obseg (samo blok A).
- **Lastništvo konteksta plošče (D-060):** en lastnik (način, dejavnost ali prekrivanje pomočnika), prehod počisti
  in obnovi kontekst; neaktivne dejavnosti se plošče ne dotaknejo. Pomočnik projekta v desnem stolpcu (zavihka
  Podrobnosti · Pomočnik projekta), plošča samo na zahtevo »Pokaži na plošči«; vrstica pod ploščo pove, kdo upravlja
  ploščo in ali klik šteje kot odgovor; ločena ponastavitev dejavnosti. KI-029 in KI-030 rešena.
- **Testi:** `npm run verify` zelen – 98 unit (+ 4 lastništvo in register), 82 functional e2e (+ 4: ohranjanje stanja
  med zavihki in ločena ponastavitev; pasiven pomočnik, prekrivanje, neveljaven predlog, desni zavihek, »Nazaj na
  dejavnost«, čip pina, dejanje dejavnosti; neposredne povezave, ponovno nalaganje, nazaj / naprej; hitro zaporedje
  menjav brez zmanjšanega gibanja). Posodobljeni testi pomočnika, prehodov in postavitve (zavihki pomoči v eni
  vrstici, vrstica stanja pod ploščo, brez preliva pri 5 ločljivostih). Novi testi stabilni pri 5 ponovitvah.
- Vizualni posnetek učnega načina se spremeni (zavihki pomoči, vrstica stanja) – nov samo iz workflowa »Visual
  baselines«. Učna vsebina, točkovanje, varnostna opozorila in tehnični podatki niso spremenjeni.
- Odloženo (P3): KI-031 (pomočnik pri 1280 × 720 z drsenjem). Naslednji koraki (bloki B–D) čakajo na potrditev.
- **Neodvisni pregled PR #10 (`f01e614`):** brez P0; P2-UX-001 in P2-A11Y-002 FIXED (odgovor z izbiro konča
  prekrivanje, upravljanje fokusa); P1-SCOPE-001 (čip pina, desni zavihek) čaka potrditev lastnika.
  `npm run verify` zelen – 98 unit, 83 functional e2e.

## Prilagodljiv delovni prostor – na veji `claude/peaceful-brown-4q40f2` (5. 12. 2026)

- PR #7 združen v `main` (`1e7e73f`), objava na Pages preverjena (60 / 60 e2e proti objavljeni strani).
- **Postavitev po načinih (D-057):** raziskovanje / primerjava 20 / 55 / 25 %, učni način 46 / 28 / 26 %; stolpci se
  prerazporedijo brez ponovne namestitve, učne dejavnosti se ob vrnitvi nadaljujejo, KI-025 rešen.
- **Testi:** `npm run verify` zelen – 94 unit, 73 functional e2e (+ 13 v `workspace.spec.ts`: razmerja pri
  1280 × 720, 1440 × 900, 1920 × 1080, 2560 × 1440, 3840 × 2160, brez prelivanja, ohranjanje stanja, sprememba okna).
  Tisk preverjen. Vizualni posnetki se spremenijo (širši stranski stolpci) – novi iz workflowa »Visual baselines«.
- **Neodvisni pregled PR #8 (`e9198a5`):** kviz ob vrnitvi obnovi stanje plošče (D-058); strožji testi (točke, kliki z
  miško, rešeno in pokazano vprašanje, tipka Tab, angleščina, zmanjšano gibanje); nov vizualni posnetek učnega načina.
  `npm run verify` zelen – 94 unit, 78 functional e2e.
- Odloženo (P3): KI-028 (okna, ožja od 1280 px), KI-029 (stanje med zavihki učnega panela). Za naslednji sklop:
  KI-030 (pomočnik projekta v desnem območju, skupni kontekst plošče; ROADMAP).

## Faza 4 in končna izdaja v1.0 – na veji `claude/peaceful-brown-4q40f2` (5. 12. 2026)

- **Zaključna dopolnitev pred objavo** (po potrditvi UX popravka, `c1bfaab`, CI #34): primerjava z UNO R3 iz uradnega
  datasheeta R3 (D-053), pomočnik projekta z ločeno napajalno in signalno napetostjo, brez priklopa pri neznani
  napetosti, z vodili I²C in omejitvami QWIIC (D-054), licenca referenčnih PDF-jev CC BY-SA 4.0 (D-055).
  `npm run verify` zelen – 94 unit, 60 functional e2e. Oznaka v1.0.0 in GitHub Release šele po uporabnikovem
  praktičnem pregledu objavljene strani.

- PR #6 (sklop faz 2 + 3) združen v `main` po potrditvi (`54f5d3e`), objava na Pages uspešna (HTTP 200).
- **Primerjava z UNO R3** (D-047), **kviz** in **vodeni ogled** (D-048), **pomočnik projekta** (D-049) – v obeh jezikih,
  vsa tehnična besedila s stranmi datasheeta (strani preverjene v PDF-ju po straneh).
- **Zaključni pregled UX:** ogled in primerjava ne približujeta več (pregled nad ploščo), večji gumbi z odgovori,
  oznake QWIIC na konektorju, oranžna oznaka, kjer je pri 5 V potrebna dodatna vezava, krajši naslov okvirja
  primerjave, okrasno ožičenje PCB (KI-005 rešen), tisk v novih načinih.
- **Testi:** `npm run verify` zelen – 84 unit, 50 functional e2e (vključno z axe in postavitvijo pri 4 ločljivostih);
  nova načina ročno preverjena pri 1280 × 720 … 3840 × 2160 v SL in EN (brez drsnikov strani).
- Odprto za uporabnika: KI-022 (vir za UNO R3). Odloženo (P3): KI-023 … KI-025. Nove odločitve D-047 … D-051.
- **Zaključne UX izboljšave (sinhronizacija vmesnika, D-052):** en vstop za vse izbire; Podrobnosti za pot, skupino
  pinov in postavko primerjave; okvir celotne poti / skupine; gumb »Prikaži celotno ploščo«; čiščenje ob menjavi
  načina in zavihka. Pregledani prehodi: Komponente, plošča, Podrobnosti, poti, pini in skupine, iskanje, filtri,
  zgornja / spodnja stran, primerjava, kviz, ogled, pomočnik, povezave URL. `npm run verify` zelen – 90 unit,
  60 functional e2e (+ 10 prehodov); postavitev preverjena pri 1280 × 720 in 3840 × 2160.

## Sklop faz 2 + 3 · Raziskovanje in deljenje – na veji `claude/peaceful-brown-4q40f2` (5. 12. 2026)

- PR #4 (faza 1) združen v `main` po potrditvi (`2ec03bf`), objava na Pages uspešna. Nova strategija Lean AI
  Development (D-036): fazi 2 in 3 v enem sklopu.
- **Spodnja stran:** 120 pinov B1 / B2 iz pin map (str. 22–26), 5 novih delov, zrcaljeni skoznji konektorji – skupaj
  172 pinov in 25 delov (D-037, D-038). Lege preverjene na izvirnem SVG (zlate ploščice, barvne oznake).
- **Obrat** 3D z nedostopno plastjo med animacijo, pogleda v glavi, samodejni obrat (D-039).
- **Iskanje** (D-040), **filtri** (D-041), **stanje v URL** (D-042).
- **Koda:** 5 primerov iz `arduino/app-bricks-examples` (commit `e2ee4d8`), izseki ≤ 15 vrstic z vrsticami in
  povezavo (D-043).
- **Signalne poti:** 9 poti iz besedila datasheeta s stranmi (D-044).
- **Izvoz** PNG in PDF (D-045), **pas specifikacij** z različicami (D-046).
- **Testi:** `npm run verify` zelen – lint, svelte-check, 72 unit, build + check-dist, 44 functional e2e (postavitev in
  axe pri 1280 × 720 … 3840 × 2160, poravnava obeh strani s piksli). Ročno preverjeni posnetki zaslona obeh strani,
  iskanja, poti, Kode, izvoza PNG in tiska PDF.
- Odloženo do končne izdaje (P2 / P3): KI-019 … KI-021. Nove odločitve D-036 … D-046.

## Ponovni neodvisni pregled in združitev PR #3 (5. 12. 2026)

- Pregled #2: PR #3 APPROVE WITH NOTES (2 nova neblokirajoča predloga → KI-015, KI-016); PR #4 pogojna odobritev.
- **PR #3 združen v `main`** po dovoljenju uporabnika (merge `35a1954`, zadnji commit `762f0ad` zelen).
- Veja faze 1 usklajena z `main`, osnova PR #4 preusmerjena na `main`, diff vsebuje samo fazo 1.
- P2-DATA-004 dopolnjen: povezava na referenčni PDF rev. 16 na nespremenljivem commitu.

## Neodvisni pregled PR #3 in PR #4 (5. 12. 2026)

- PR #3: 5 ugotovitev, vse **FIXED** (`docs/reviews/infra-pr03-review.md`, D-031, D-032).
- PR #4: 6 ugotovitev – 5 **FIXED**, 1 **DEFERRED** v fazo 4 (`docs/reviews/phase-01-pr04-review.md`, D-033–D-035).
- Popravki PR #3 so združeni v vejo faze 1. Lokalno `npm run verify` zelen (43 unit, 34 functional e2e).
- CI: PR #3 (`733c2cf`) uspešen; PR #4 (`321b7ee`) uspešen; nov posnetek (`e669cc1`, samo besedilo povezave) in
  samodejni CI na tem commitu uspešen (P1-INFRA-001 preverjen). Opažanje o toleranci vizualnega testa: KI-014.

## Faza 1 · Zgornja stran – na veji `claude/phase-1-top-side` (5. 12. 2026)

- **`src/data/board.json`** za zgornjo stran: 52 pinov (JDIGITAL 18, JANALOG 14, JCTL 10, JSPI 6, QWIIC 4) in 20 delov,
  vsak podatek s stranjo v datasheetu rev 16 (D-021–D-023, D-029). Pini QWIIC brez koordinat (KI-009).
- **Plast Hotspots** (`Hotspots.svelte`): 48 vročih točk pinov in 20 delov, `id` `pin-…` / `part-…`, `role="button"`,
  `aria-label`, lebdenje, izbira, obroba skupine (D-026), oznake pinov, način `?hotspots=outline`.
- **Oblaček** ob miški in fokusu (ime, kategorija, napetost, opozorilo 5 V, kratek opis).
- **Seznam komponent:** klik izbere in približa del (D-024).
- **Podrobnosti:** zavihki Funkcije · Električno · Povezano (Koda v fazi 3), oznaka MCU 3,3 V / MPU 1,8 V,
  opozorilo 5 V za A0, A1, D3 in 1,8 V za JCTL (D-027), povezava na stran datasheeta.
- **Povečava** ± in kolešček, premik z vlečenjem, en transform za ilustracijo in plast (D-024).
- **Tipkovnica:** dve tabulatorski postaji (deli, pini), puščice, Enter / preslednica, Esc (D-025).
- **Legenda** se ob prvi izbiri zloži (D-028).
- **Testi:** 39 unit (podatki, pravila točnosti, geometrija, navigacija), 31 functional e2e (+ 18 novih: interakcije,
  tipkovnica, axe v izbranem stanju, sinhronizacija pri povečavi, kolesčku, premiku in velikosti okna 1280 × 720 …
  3840 × 2160 z vzorčenjem pikslov), 2 nova vizualna posnetka (obrobe vročih točk, izbran D13).
- `npm run verify` zelen. Prvi CI na PR #4: vse zeleno razen pričakovanega vizualnega odstopanja; novi referenčni
  posnetki iz workflowa »Visual baselines«, razlike pregledane – ilustracija nespremenjena (D-030).

## Infrastruktura pred fazo 1 – PR #3 (4. 12. 2026)

- PR #2 združen v `main` po potrditvi (obvezno preverjanje zeleno).
- **CI okolje standardizirano** (D-015): `ubuntu-24.04` + uradna slika `mcr.microsoft.com/playwright:v1.63.0-noble`,
  pripeta na digest; Node.js za build iz `.nvmrc` (22), ločeno od runtime-a akcij.
- **Akcije na Node.js 24** (D-016): checkout@v6, setup-node@v6, upload-artifact@v6, upload-pages-artifact@v5,
  deploy-pages@v5 – preverjeno v uradnih `action.yml`; opozorilo o Node.js 20 v CI izginilo.
- **Ročna objava** (`workflow_dispatch`) samo iz `main` (D-018).
- **Referenčni posnetki** (D-017): nov workflow »Visual baselines« – samo ročno (oznaka `update-visual-baselines`
  na PR-ju ali `workflow_dispatch`, nikoli na `main`), najprej primerja in naloži razlike, nato commita nove
  posnetke na vejo PR-ja.
- **Odpravljena napaka** (D-019): brez `--init` je v kontejnerju ostal zombi `vite preview`, zato se vizualni korak
  sploh ni izvedel; popravljeno.
- **Posnetki iz CI potrjeni** po pregledu razlik (D-020): razlike samo v izrisu besedila, brez sprememb postavitve ali
  sloga. Vizualni korak v CI je zdaj **obvezen**.
- Lokalno: `npm run verify` zelen (lint, svelte-check, 8 unit, build + check-dist, 13 functional e2e).

## Faza 0 · Objava (4. 12. 2026)

- PR [#1](https://github.com/ArtyF360/uno-q-explorer-web-cl/pull/1) združen v `main` (merge commit `ee251d8`) po
  potrditvi uporabnika; obvezna preverjanja CI so bila zelena.
- **CI & Deploy na `main`:** oba joba uspešna (_Lint, check, test, build_ in _Deploy to GitHub Pages_).
- **Objavljena stran:** <https://artyf360.github.io/uno-q-explorer-web-cl/>
- **Preverjanje objavljene strani** (Playwright, Chromium, pri 1280 × 720, 1920 × 1080, 2560 × 1440, 3840 × 2160):
  HTTP 200; vseh 14 virov (HTML, CSS, JS, SVG, 9 pisav) vrne 200; konzola brez napak in opozoril; slika plošče
  naložena; pisave naložene lokalno; brez drsnikov; preklop SL / EN deluje.
- **Celoten e2e nabor proti objavljeni strani** (`BASE_URL=… npx playwright test`): 18 / 18, tudi vizualni posnetki –
  objavljeni build je enak testiranemu.
- **Vizualni testi v CI:** vseh 5 posnetkov odstopa za ~2 % pikslov (1280 × 720 SL 13 616 px, EN 13 284 px,
  1920 × 1080 21 725 px, 2560 × 1440 38 065 px, 3840 × 2160 podobno), enako pri vsakem ponovnem poskusu in na `main`.
  Ker isti testi v razvojnem okolju proti objavljeni strani uspejo, gre za razliko v izrisu na GitHub runnerju,
  ne za razliko v strani (KI-002).
- **Merilo faze 0 je izpolnjeno.**

## Faza 0 · Ogrodje – zaključena na veji (4. 12. 2026)

**Gradivo**

- Repozitorij usklajen z `main` (fast-forward, brez konfliktov); dodane datoteke: datasheet, obe fotografiji.
- Datasheet preverjen: _Arduino UNO Q User Manual_, SKU ABX00162-ABX00173, 44 strani, **revizija 16**
  (30. 10. 2026, »Added note about intended use«), noga »Modified: 19/11/2026« – ustreza predajnemu opisu.
- Fotografiji preverjeni proti SVG-jema in `rect` iz opisa (glej DECISIONS D-013).
- Referenčno gradivo premaknjeno v `reference/` z `git mv` (zgodovina ohranjena).

**Izdelano**

- Svelte 5 + Vite 8 + TypeScript; ESLint, Prettier, svelte-check, Vitest, Playwright 1.63 + axe-core.
- Paleta (`tokens.css`), HUD okvirji (`hud.css`, iz `hud-frames.css`), komponente `HudFrame`, `HudIcon`.
- Postavitev: glava (zavihki, iskalnik, SL / EN, Izvozi), vrstica filtrov, trije stolpci
  (Komponente · Interaktivna plošča · Podrobnosti + Legenda), pas hitrih specifikacij, vir podatkov v nogi.
- Ilustracija zgornje strani (nespremenjen SVG) s HUD obročem; tehnična mreža v ozadju.
- Preklop SL / EN brez ponovnega nalaganja, izbira se zapomni, `<html lang>` sledi jeziku.
- Funkcije kasnejših faz so vidne, a onemogočene (»Na voljo v fazi N«).
- Fluidno skaliranje (rem) za vse štiri ciljne ločljivosti; en zaslon brez drsnikov.
- CI & Deploy workflow (`.github/workflows/deploy.yml`); `scripts/check-dist.mjs` po vsakem buildu.

**Testi** (`npm run verify`)

- Unit (Vitest): 8 / 8 – prevodi (enaki ključi, neprazni, placeholderji), paleta = predajni opis, SVG = izvirnik.
- E2E functional: 13 / 13 – nalaganje brez napak, privzeto SL, preklop jezika brez reloada, legenda,
  onemogočene funkcije, tipkovnica, axe WCAG 2.1 AA (SL in EN), postavitev pri 4 ločljivostih.
- E2E visual: 5 / 5 – posnetki pri 1280 × 720 (SL, EN), 1920 × 1080, 2560 × 1440, 3840 × 2160 (SL).
- `check-dist`: 29 datotek v `dist/`, brez referenčnega gradiva.

**Merilo faze 0:** izpolnjeno ob objavi (glej »Faza 0 · Objava« zgoraj).
