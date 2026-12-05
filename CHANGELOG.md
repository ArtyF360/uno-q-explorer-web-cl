# Changelog

Oblika po [Keep a Changelog](https://keepachangelog.com/sl/1.1.0/); različice po fazah razvoja.

## [Unreleased]

### Learning Architecture 2.0 · blok A (issue #9)

- Lastništvo konteksta plošče: ploščo upravlja vedno ena dejavnost; menjava dejavnosti ali načina počisti ploščo in
  jo preda novi dejavnosti, ki obnovi svoje stanje (D-060).
- Kviz in vodeni ogled ohranita stanje tudi ob menjavi zavihka (KI-029); vsaka dejavnost ima svoj gumb »Ponastavi«.
- Pomočnik projekta je v desnem stolpcu (»Pomoč«: Podrobnosti · Pomočnik projekta); ploščo označi samo na zahtevo
  »Pokaži na plošči«, »Nazaj na dejavnost« obnovi dejavnost. Med tem klik na ploščo ne šteje kot odgovor (KI-030).
- Vrstica pod ploščo pove, kdo upravlja ploščo in ali je klik odgovor.
- Protokol sodelovanja agentov (D-059).
- Po neodvisnem pregledu: odgovor z izbiro med prekrivanjem vrne ploščo kvizu; fokus ostane na smiselnem elementu, ko
  gumb ali panel izgine.
- Testi: 98 unit, 83 functional e2e (lastništvo, prekrivanje, povezave URL, nazaj / naprej, hitro zaporedje menjav,
  fokus s tipkovnico).

### Prilagodljiv delovni prostor

- Raziskovanje: stranski panel · plošča · Podrobnosti ≈ 20 / 55 / 25 %; učni način: plošča · učni panel ·
  Podrobnosti ≈ 46 / 28 / 26 %; razmerja ostanejo od 1280 do 3840 px (D-057).
- Menjava načina premakne stolpce brez ponovne namestitve; vrstni red fokusa sledi postavitvi; nežen prehod,
  brez animacije pri zmanjšanem gibanju.
- Ob vrnitvi v učni način se nadaljuje dejavnost: korak ogleda, vprašanje in točke kviza, izbire pomočnika z oznakami.
- Zavihki učnega načina v eni vrstici (KI-025 rešen).
- Kviz ob vrnitvi obnovi stanje plošče: rešen odgovor je spet izbran (Podrobnosti), pokazan odgovor spet označen na
  pravi strani plošče (D-058).
- Testi: 78 functional e2e (+ 18 delovnega prostora: razmerja pri 5 ločljivostih, ohranjanje stanja s točkami in
  kliki na ploščo, tipka Tab, angleščina, zmanjšano gibanje, sprememba okna); nov vizualni posnetek učnega načina.

## [1.0.0] – kandidat za izdajo (čaka končni pregled in potrditev)

### Zaključna dopolnitev pred objavo

- Primerjava z UNO R3 iz uradnega datasheeta UNO R3 (A000066) kot dodatnega vira: tabela »UNO Q in UNO R3 v
  številkah« in vrstice UNO R3 pri postavkah, vse s stranmi obeh datasheetov (D-053, KI-022 rešen).
- Pomočnik projekta: ločeni napajalna napetost in napetost signala; pri neznani napetosti ne predlaga priklopa;
  vodila I²C ločeno s pari SDA / SCL (I2C2, I2C3, I2C4 / QWIIC); jasne napajalne in signalne omejitve QWIIC (D-054).
- Licenca referenčnih PDF-jev razrešena: dokumentacija Arduino je pod CC BY-SA 4.0, navedba v
  `reference/datasheet/LICENSE.md` (D-055).
- Popravek: pogled plošče ostane pravilen tudi v prvem izrisu po spremembi velikosti okna (D-056).
- Testi: 94 unit, 60 functional e2e (posodobljena testa primerjave in pomočnika).

### Zaključne UX izboljšave · Sinhronizacija vmesnika

- Enotna pravila za izbiro, povečavo, oznake in Podrobnosti pri vseh prehodih (D-052): zadnja vsebinska izbira
  določa Podrobnosti; pot, skupina pinov in postavka primerjave imajo svoje Podrobnosti (razlaga, sodelujoči
  elementi, električne posebnosti, vir); pot / skupina pokaže celotno območje, posamezen element se približa.
- Gumb »Prikaži celotno ploščo« v orodni vrstici plošče.
- Menjava načina ali zavihka počisti izbiro, oznake in iskanje ter vrne celotno ploščo; filtri ostanejo.
- URL tudi za pot, skupino in postavko primerjave (`#path=camera`, `#group=SPI2`, `#compare=no5v`).
- Testi: 90 unit (+ sestava izbir, okvir, URL), 60 functional e2e (+ 10 prehodov med funkcijami).

### Faza 4 · Učenje in zaključni pregled

- Primerjava z UNO R3: kaj je po datasheetu UNO Q združljivo z UNO, na kaj paziti in kaj UNO Q doda (D-047).
- Učni način: kviz (8 naključnih vprašanj, klik na ploščo ali izbira odgovora, pomoč po dveh poskusih), vodeni ogled
  v 12 korakih, pomočnik projekta (pini, napajanje in opozorila glede na vrsto senzorja in napetost) (D-048, D-049).
- Način v URL (`#view=compare`, `#view=learn`); vsi zavihki glave delujejo.
- Okrasno ožičenje PCB v ozadju (D-050); tisk tudi v novih načinih.
- Testi: 84 unit (+ primerjava, kviz, ogled, pravila pomočnika), 50 functional e2e (+ 6: primerjava, celoten kviz,
  napačen odgovor in pomoč, ogled, pomočnik, tipkovnica in angleščina, axe v vseh novih stanjih).

### Sklop faz 2 + 3 · Raziskovanje in deljenje

- Spodnja stran: 120 pinov B1 JMISC in B2 JMEDIA (str. 22–26), deli JMEDIA, JMISC, STM32U585, eMMC, kristala;
  zrcaljeni skoznji konektorji JDIGITAL, JANALOG, JSPI (D-037, D-038).
- 3D obrat plošče, pogleda Zgornja / Spodnja stran, samodejni obrat ob izbiri z druge strani (D-039).
- Iskanje pinov in delov na obeh straneh (SPI, A0, PWM, I²C …) z označevanjem na plošči (D-040).
- Filtri kategorij (posivijo, »Pokaži vse«) (D-041).
- Stanje v URL: `#pin=…`, `#part=…`, `#side=bottom` (D-042).
- Zavihek Koda z izseki uradnih primerov Arduino App Lab, pripetih na commit, z licenco MPL-2.0 (D-043).
- Signalne poti iz besedila datasheeta s številčenimi stopnjami in stranmi (D-044).
- Izvoz PNG (z virom) in PDF (tisk, ležeče A4) (D-045).
- Pas specifikacij in primerjava ABX00162 2 GB / 16 GB in ABX00173 4 GB / 32 GB (D-046).
- Opozorila: 1,8 V za MPU pine spodaj, »toleranca na 5 V ni potrjena« tudi za zvočne pine; smer +1V8 (KI-017).
- Testi: 72 unit (+ spodnja stran, poti, specifikacije, primeri kode, iskanje, URL), 44 functional e2e (+ 10: obrat
  s preverjanjem pikslov, animacija, iskanje, filtri, URL, opozorila spodaj, Koda, poti, izvoz, axe).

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
