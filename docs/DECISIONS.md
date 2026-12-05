# Odločitve

Vsaka odločitev ima datum, razlog in posledice. Potrjeno = potrdil uporabnik.

## D-001 · Referenčno gradivo v `reference/` (potrjeno, 4. 12. 2026)

Predajni opis, datasheet, fotografiji, izvirna SVG-ja in `hud-frames.css` so premaknjeni z `git mv`.
Preimenovanja: opis → `reference/predajni-opis.md` (ime brez presledkov), datasheet →
`reference/datasheet/ArduinoUNO-Q_datasheet_rev16.pdf` (revizija v imenu). Mapa ne gre v build;
`scripts/check-dist.mjs` po vsakem buildu preveri, da v `dist/` ni nobene referenčne datoteke
(po vsebini – sha256, po končnici in po imenu).

## D-002 · Izvirna SVG-ja ostaneta nespremenjena (potrjeno)

Kopiji v `src/assets/board/` sta bajt za bajtom enaki izvirnikoma; to preverja `tests/unit/reference.test.ts`.

## D-003 · Plošča kot slika + ločena plast Hotspots (potrjeno: plast Hotspots)

Ilustracija se prikaže kot `<img>` (nespremenjen SVG), interaktivna plast je ločen `<svg>` z istim
viewBoxom (`-24 -24 421 528`) in `preserveAspectRatio="xMidYMid meet"` nad njo.
Razlog: izvirnik ostane nedotaknjen; notranji `aria-label` izvirnika je samo v slovenščini, slika pa dobi
`alt` iz prevodov; koordinate iz `board.json` so edini vir za vroče točke; okras v ilustraciji nikoli
ne postane klikljiv. Posledica: osvetlitve in obrobe riše plast Hotspots, ne izvirni SVG.

## D-004 · Barve komponent (potrjeno)

QRB2210 (MPU) → SoC GPIO #7B4FC9, STM32U585 (MCU) → MCU #C2540A, PM4125 → napajanje #C62828,
ostali deli → »Ostalo« #5F6B76. Zapisano v `src/data/categories.json` (`partCategories`).

## D-005 · Delitev besedil (potrjeno)

Besedila vmesnika v `src/i18n/sl.json` in `en.json`; opisi pinov in delov v `board.json` kot `text: {sl, en}`.
Testi preverjajo enake ključe in neprazne prevode v obeh jezikih.

## D-006 · Pisave lokalno (potrjeno)

Montserrat 700/800 in Inter 500–800 iz `@fontsource`, samo podmnožici latin in latin-ext (č, š, ž).

## D-007 · Fluidno skaliranje za 1280–3840 px

Vse mere v `rem`; `html { font-size: clamp(13px, min(100vw / 90, 100vh / 56), 48px) }`
(1440 × 900 → 16 px, 1280 × 720 → 13 px, 3840 × 2160 → 38,6 px). HUD CSS je pretvorjen iz px v rem
(16 px = 1 rem), oblika in plasti so enake izvirniku. Aplikacija zapolni en zaslon (`height: 100vh`),
dolga vsebina se drsi znotraj okvirja. Pod 1280 px se pojavi vodoravni drsnik (mobilne različice ni).

## D-008 · Barve kategorij kot oznaka, besedilo temno

Kontrast z belim besedilom: #E9A93A 2,06, #1FA47A 3,16, #0E9AA7 3,39 (pod 4,5 : 1). Zato gumbi kategorij in
legenda uporabljajo temno besedilo (#163A63, kontrast 11,5) na svetlem ozadju, barva kategorije je kvadratek
in črta.

## D-009 · Testiranje

- Vitest za podatke in prevode.
- Playwright proti produkcijskemu buildu (`vite preview`, z `base` potjo):
  `functional` (1440 × 900: delovanje, tipkovnica, axe WCAG 2.1 AA v SL in EN, postavitev pri 4 ločljivostih)
  in `visual` (posnetki zaslona: SL pri vseh 4 ločljivostih, EN pri 1280 × 720, kjer so besedila najbolj utesnjena).
- Playwright pripet na 1.63.0, ker se ujema s Chromiumom v razvojnem okolju.
- ~~Posnetki so ustvarjeni v razvojnem okolju (Linux); v CI je vizualni korak informativen.~~ Nadomeščeno z D-015 in D-017.

## D-010 · CI in objava

En workflow: ob vsakem pull requestu lint, svelte-check, unit, build + check-dist, e2e; ob pushu na `main` še
objava z `actions/deploy-pages`. Razvojne veje se ne objavljajo.

## D-011 · Jezik

Privzeto slovenščina; izbira se shrani v `localStorage` (`unoq.lang`); `<html lang>` in naslov zavihka sledita jeziku.

## D-012 · Funkcije kasnejših faz so vidne, a onemogočene

Postavitev ustreza žičnemu prikazu A že v fazi 0; gumbi, ki še ne delujejo, so `disabled` z namigom
»Na voljo v fazi N«, da otrok ve, kaj pride.

## D-013 · Preverjanje gradiva in razrešena neskladja (4. 12. 2026)

- **Revizija datasheeta:** tabela revizij navaja rev. 16 (30. 10. 2026); noga dokumenta »Modified: 19/11/2026«.
  Ustreza opisu (»rev. 16, 19. 11. 2026«).
- **Lega čipov:** fotografiji sta ležeči (USB-C levo). Po zasuku v pokončno lego (USB-C zgoraj) se lega vseh
  čipov ujema s SVG-jema in s `rect` iz opisa: zgoraj LPDDR4X desno od QRB2210 (na fotografiji »nad«),
  PM4125 desno spodaj, Wi-Fi modul levo zgoraj, LED matrika levo spodaj, QWIIC spodaj; spodaj eMMC na sredini,
  STM32U585 desno od njega, kristala pod STM32. Zapisek »Lokacije čipov« na platnu opisuje ležečo fotografijo –
  neskladja ni.
- **JMISC – prekrivanje razponov »28–42 avdio« in »37–52 SoC GPIO«** (pogl. 9.1, str. 23–24): avdio so pini
  28–34, 36, 38, 40, 42 (EAR, MIC2, LINEOUT, HPH, HS_DET; domena _Analog_); SoC GPIO 1,8 V so pini
  37, 39, 41, 43, 45–52; GND so 26, 27, 35, 44, 58. Pini 20, 22, 24 (OPAMP1) imajo domeno _Analog_, ostali
  pini 1–25 _3,3 V MCU_. Napajanje: 53, 55 +3V3 (OUT); 54, 56 +5V_SYS (vhod ali izhod, OR prek Schottky diod);
  57 +1V8 (IN); 59 VCOIN (IN); 60 VBAT (OUT, rezervirano).

## D-014 · Testi proti objavljeni strani (4. 12. 2026)

`BASE_URL=https://artyf360.github.io/uno-q-explorer-web-cl/ npx playwright test` požene e2e nabor proti objavljeni
strani brez lokalnega strežnika. Uporabljeno za preverjanje objave.

## D-015 · Standardizirano CI okolje (potrjeno: Playwright Docker, 4. 12. 2026)

- Runner `ubuntu-24.04` (ne `ubuntu-latest`) in kontejner z uradno sliko
  `mcr.microsoft.com/playwright:v1.63.0-noble`, pripeto na digest
  `sha256:eff16c30e6f3f4af0a03fa4b706120d5e9b0891c344a27d64559aff5900a4a27`.
  Slika določa OS (Ubuntu 24.04), Chromium in sistemske pisave; pisave strani so lokalne (`@fontsource`, D-006).
- Različica slike se mora ujemati z `@playwright/test` (pripet na 1.63.0). Nadgradnja Playwrighta = nova slika +
  nov digest + novi referenčni posnetki v istem PR-ju.
- Node.js za build je ločen od runtime-a akcij: `.nvmrc` = 22 (LTS), `setup-node` ga namesti v kontejnerju;
  akcije same tečejo na Node.js 24 (D-016).
- Razlog: v PR #1 in #2 so posnetki, ustvarjeni v razvojnem okolju, na `ubuntu-latest` deterministično odstopali
  za ~2 % pikslov (izris pisav). Isto okolje za ustvarjanje in preverjanje odpravi ta vir razlik.

## D-016 · Različice GitHub Actions (4. 12. 2026)

Preverjeno v uradnih `action.yml` na teh oznakah (vse `runs.using: node24`):

| Akcija                          | Izbrana | Opomba                                                                                                                                  |
| ------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `actions/checkout`              | `v6`    | `node24`; zadnja je `v7.0.1` (ESM selitev) – zaradi stabilnosti ostajamo na v6                                                          |
| `actions/setup-node`            | `v6`    | `node24`; v6 omeji samodejni cache na npm (uporabljamo izrecni `cache: npm`); zadnja v6: `v6.5.0`; `v7` (dec. 2026) je novejša, a sveža |
| `actions/upload-artifact`       | `v6`    | `node24` (v6.0.0 izrecno), zahteva runner ≥ 2.327.1 (GitHub runnerji to izpolnjujejo)                                                   |
| `actions/upload-pages-artifact` | `v5`    | sestavljena akcija; interno `actions/upload-artifact@v7.0.0` (pripeto na SHA)                                                           |
| `actions/deploy-pages`          | `v5`    | `node24` (v5.0.0: »Update Node.js version to 24.x«)                                                                                     |

Najnovejše major različice (checkout v7, setup-node v7, upload-artifact v7) so bile izpuščene namenoma:
v6 je preverjena, stabilna in že na Node.js 24. Nadgradnjo na v7 obravnavamo ločeno, ko bo potrebna.

Od 5. 12. 2026 so akcije pripete na polne commit SHA (D-031); komentar ob SHA pove različico.

## D-017 · Referenčni posnetki zaslona nastajajo samo ročno v CI (potrjeno, 4. 12. 2026)

- Workflow `Visual baselines` se sproži **samo ročno**: z oznako `update-visual-baselines` na pull requestu
  ali z _Run workflow_ (`workflow_dispatch`) na izbrani veji; na `main` se ne izvede.
- Najprej primerja z obstoječimi posnetki in naloži artefakt `visual-diff` (pričakovano / dejansko / razlika) ter
  povzetek razlik; šele nato ustvari nove posnetke in jih commita na vejo PR-ja. Pregled poteka v PR-ju.
- Nikoli samodejno ob neuspelem testu: CI & Deploy posnetkov ne posodablja.
- Commit z žetonom `GITHUB_TOKEN` ne sproži novega CI. Od 5. 12. 2026 workflow po commitu sam zažene CI & Deploy
  z `workflow_dispatch` na isti veji (D-032), zato ima zadnji commit veje vedno rezultat CI.
- Ko so posnetki potrjeni, je vizualni korak v CI obvezen. Lokalno (`npm run test:visual`) je informativen,
  ker razvojno okolje ni enako CI sliki; `npm run verify` zato poganja samo funkcionalne e2e teste.

## D-018 · Ročna objava samo iz `main`

`workflow_dispatch` na CI & Deploy: ročni zagon iz `main` zgradi, testira in objavi; ročni zagon iz druge veje
izvede samo teste (objava je pogojena z `github.ref == 'refs/heads/main'`).

## D-019 · Kontejner z `--init`

Kontejner CI teče z `options: --init` (tini). Brez njega strežnik `vite preview` iz prvega zagona Playwrighta ostane
kot zombi proces, Vite 8 pa ob naslednjem zagonu javi »Found another Vite preview process« in se ne zažene –
vizualni korak takrat ni primerjal nobenega posnetka (odkrito v dnevniku CI pri PR #3).

## D-020 · Prvi referenčni posnetki iz CI (4. 12. 2026)

Posnetki iz razvojnega okolja so bili v PR #3 zamenjani s posnetki iz CI (workflow »Visual baselines«, commit
`a82ac88`). Pregled razlik pred potrditvijo (staro proti novemu): postavitev, ilustracija plošče, barve in okvirji so
enaki; razlike so samo v izrisu besedila (glajenje robov, CI izriše črke za malenkost širše) in v neopaznih
odtenkih prelivov (delta ≤ 8 od 255). Večjih razlik (delta > 64) je 1,7–2,1 % pikslov, vse na črkah.
Od tega commita je vizualni korak v CI obvezen.

## D-021 · Podatkovni model `board.json` (faza 1)

- Pin: `id`, `label`, `header`, `headerPin`, `side`, `x`/`y` (središče v enotah plošče ali `null`), `category`,
  `domain` (`mcu` = 3,3 V, `mpu` = 1,8 V, `power`, `null`), `mcuPin`, `net`, `alias`, `functions`, `tolerant5V`,
  `groups`, `text {sl,en}`, `note {sl,en}`, `datasheetPage`.
- `tolerant5V` po datasheetu (pogl. 9.4, 9.6, 9.7, str. 27–29): `input` (FT: kot vhod prenese 5 V, izhod 3,3 V),
  `digital` (A2–A5: 5 V samo v digitalnem načinu, kot analogni vhod ne), `no` (A0, A1, D3), `null` (ni navedeno).
  Unit test zahteva, da so `no` natanko A0, A1 in D3.
- `functions` so imena signalov iz datasheeta (npr. `SPI2_SCK`). Opisne funkcije so ključi `fn:<ključ>`, ki se
  prevedejo prek `i18n` (npr. `fn:ground` → »Masa« / »Ground«), da v slovenskem vmesniku ni angleških opisov.
- Del: `label {sl,en}`, `category` (`mpu`/`mcu`/`power`/`other` → barva kategorije pinov), `shapes` (pravokotniki in
  krogi v enotah plošče), `text`, `features[]`, `electrical`, `header`, `related[]`, `datasheetPage`.
- Imena skupin (`SPI2`, `I2C2`, … `GND`) in njihove razlage so v `i18n` pod `groups.<id>`.

## D-022 · Kategorije pinov in barve delov

- JCTL: signalni pini so `soc-gpio` (1,8 V, MPU), +1V8 `power`, GND `gnd`.
- JANALOG: BOOT, RESET in IOREF so `other` (kot v legendi »Ostalo (BOOT, IOREF, RESET, AREF)«); AREF na JDIGITAL tudi.
- JSPI: MISO / SCK / MOSI `digital` (MCU 3,3 V), RESET `other`, +5V `power`, GND `gnd`.
- Deli s konektorji so obarvani po domeni: JCTL `mpu`; JDIGITAL, JANALOG, JSPI, QWIIC `mcu`. RGB LED 1–2 `mpu`
  (GPIO procesorja), RGB LED 3–4 in LED matrika `mcu` (STM32U585), PM4125 `power` (str. 15, 13).

## D-023 · Koordinate pinov iz izvirnega SVG; številčenje iz pin mape

- Središče pina = središče zlate ploščice (5 × 5) v `reference/svg/board-top.svg` (npr. D21: ploščica
  354…359 × 129,3…134,3 → 356,5 / 131,8). S tem je rešen del KI-004 (JSPI).
- Razpored številk JCTL in JSPI iz pin mape na str. 12: JCTL – v vrstici _i_ (od zgoraj) levo pin 10 − 2_i_, desno
  9 − 2_i_; JSPI – zgornja vrstica 5 · 3 · 1, spodnja 6 · 4 · 2.
- **QWIIC brez posameznih vročih točk:** datasheet podaja signale pinov 1–4, ne pa, kateri kontakt na priključku je
  pin 1. Pini QWIIC so v `board.json` z `x/y = null`, dosegljivi so prek dela QWIIC (zavihek Povezano); v podrobnostih
  piše, da lega v datasheetu ni označena (KI-009).
- Testi preverijo, da so vsi pini znotraj obrisa svojega konektorja in da se vroče točke (r = 7,5) ne prekrivajo.

## D-024 · Povečava in premik: en transform za ilustracijo in plast

- Slika in SVG plast Hotspots sta v istem vsebniku `.viewport`, ki ga premika in povečuje en sam
  `transform: translate() scale()` (izhodišče 0 0). Obe plasti zapolnita isti okvir z isto preslikavo
  (`object-fit: contain` = `preserveAspectRatio="xMidYMid meet"`), zato je neskladje nemogoče po zasnovi.
- Pogled je shranjen relativno na velikost okvirja (`nx = tx / W`), zato sprememba velikosti okna ohrani izrez.
- Povečava 1–8 ×; gumba ± (× 1,5 okoli središča), kolešček (okoli kazalca), vlečenje pri povečavi > 1 (prag 4 px,
  da klik ostane klik); klik na del v seznamu približa del na sredino. Robovi so omejeni, praznine ni.
- Animacija (0,26 s) samo pri gumbih in kliku na del; pri `prefers-reduced-motion` je ni. Med animacijo je oblaček
  skrit, nato se postavi po dejanskem zaslonskem položaju vroče točke.
- Matematika je v `src/lib/geometry.ts` (unit testi), sinhronizacijo preverja `tests/e2e/sync.spec.ts`: geometrija
  (< 0,5 px za vseh 48 pinov) in dejanski piksli (pod središčem vroče točke je zlata ploščica, pol koraka stran ni).

## D-025 · Tipkovnica: dve tabulatorski postaji in puščice

- Plast ima dve skupini z `roving tabindex`: deli in pini. Tab vstopi v skupino, puščice se premikajo prostorsko
  (`src/lib/spatial.ts`: najbližja točka v smeri, odmik pravokotno šteje 3 ×), Enter / preslednica izbere, Esc počisti.
  Tako ni 68 tabulatorskih postankov, vsak pin in del pa je dosegljiv. Vsak del je dosegljiv s Tab tudi v seznamu
  komponent.
- Fokus pokaže oblaček (kot miška); pri povečavi se pogled premakne, da je fokusirana točka vidna.
- Zavihki v podrobnostih po vzorcu WAI-ARIA Tabs (puščice, Home, End).

## D-026 · Obroba skupine

Ob kliku na pin se obrobijo pini njegove prve skupine (pri D13: SPI2 = D10–D13 in JSPI MISO / SCK / MOSI). V zavihku
Povezano lahko otrok izbere drugo skupino pina (npr. PWM pri ~D11). Pri delu s konektorjem se obrobijo vsi pini
konektorja. Obroba je bel obroč – loči se od izbranega pina (temno moder obroč) in od lebdenja (barva kategorije).

## D-027 · Opozorila o napetosti

- Vsak signalni pin ima oznako »MCU pin · logika 3,3 V« ali »MPU pin · logika 1,8 V«.
- `tolerant5V = no` (A0, A1, D3) → opozorilo »Ta pin ne prenese 5 V.« v podrobnostih **in** v oblačku.
- Pini MPU (JCTL) → opozorilo, da so signali 1,8 V in da 3,3 V ali 5 V ne priklapljaj (datasheet str. 27: vsi
  signali JCTL so 1,8 V) – v podrobnostih in v oblačku (od pregleda PR #4).
- Signalni pin MCU, pri katerem datasheet tolerance na 5 V ne navaja → »toleranca ni potrjena« (D-033).
- Unit test prepove napačno poenostavitev »uniči« / »destroy« v vseh besedilih.

## D-028 · Legenda se ob prvi izbiri zloži

Ker se korenska pisava skalira z oknom, je razmerje stolpcev pri vseh ciljnih ločljivostih 16 : 9 enako, zato je bil
panel podrobnosti povsod enako utesnjen (zavihek Povezano je bil skrit pod robom). Legenda (zložljiva po predajnem
opisu) se zato ob prvi izbiri zloži; ko jo otrok sam odpre ali zapre, ostane tako, kot jo je nastavil.

## D-029 · Viri besedil delov

- Vsa dejstva o delih so iz datasheeta (strani v `datasheetPage`): QRB2210 str. 6, LPDDR4X / WCBN3536A / USB-C /
  ANX7625 str. 7 (USB-C tudi str. 30: pri DisplayPort Alt-Mode je prenos USB počasnejši), PM4125 str. 13,
  LED str. 15, gumb POWER str. 34, luknje str. 35.
- Fotografija odloča samo o legi: proizvajalca pomnilnika, ki se vidi na fotografiji, ne navajamo.
- Tuljava 3R3 je na ilustraciji, datasheet je ne opisuje: samo najkrajši opis, brez strani in brez vrednosti (KI-012).
- Zavihek brez podatkov se ne prikaže (npr. Električno pri delu brez električnih podatkov); zavihek Koda pride v fazi 3.

## D-030 · Referenčni posnetki faze 1 (5. 12. 2026)

Workflow »Visual baselines« na PR #4 (commit `fdd6c8e`). Pregled razlik pred potrditvijo (staro proti novemu):

- Ilustracija plošče in HUD okvirji so **piksel za pikslom enaki** (0 različnih pikslov v območju plošče).
- Razlike (≈ 10 % pikslov pri vseh petih preglednih posnetkih) so samo v pričakovanih spremembah faze 1: seznam
  komponent, omogočena gumba Oznake pinov in ±, prikaz povečave, odstranjeno besedilo »Na voljo v fazi 1« v podrobnostih.
- Po pregledu PR #4 (commit `e669cc1`): spremenjen samo `selected-d13-1920x1080-sl` – 1024 px v besedilu povezave
  »Datasheet rev. 16, stran 28« (pregledano, druge razlike ni).
- Nova posnetka: `hotspots-outline-1280x720-sl` (vse vroče točke se vidno pokrivajo s pini, konektorji, čipi in
  luknjami) in `selected-d13-1920x1080-sl` (izbran D13, obroba SPI2, oznake, zavihek Povezano).

> D-021–D-030 so odločitve faze 1 (PR #4). Odločitvi D-031 in D-032 izhajata iz neodvisnega pregleda PR #3
> (`docs/reviews/infra-pr03-review.md`).

## D-031 · Akcije pripete na commit SHA, Node.js na točno različico, Dependabot (5. 12. 2026)

- Vse akcije so pripete na polni commit SHA, na katerega je ob pregledu kazala izbrana oznaka (odčitano z
  `git ls-remote`): checkout `d23441a…` (v6.1.0), setup-node `2499707…` (v6.5.0), upload-artifact `b7c566a…`
  (v6.0.0), upload-pages-artifact `fc324d3…` (v5.0.0), deploy-pages `368f825…` (v5.0.1). To so iste različice, ki
  so v CI že tekle prek oznak `@v6` / `@v5`, zato se vedenje ne spremeni. Docker slika je že pripeta na digest (D-015).
- `.nvmrc` = `22.23.5` (prej `22`; CI je razrešil prav to različico). Posodobitev Node.js je zavestna sprememba
  `.nvmrc` v PR-ju.
- `.github/dependabot.yml`: mesečni PR-ji za akcije (posodobi SHA in komentar; brez novih major različic) in npm
  (brez `@playwright/test`, ki se posodablja skupaj z Docker sliko in posnetki). Nič se ne združi samodejno.

## D-032 · Workflow »Visual baselines«: pipefail, razvrstitev napak, CI na novem commitu (5. 12. 2026)

- Oba workflowa imata `defaults.run.shell: bash` – GitHub ga zažene z `-eo pipefail`. Privzeta lupina v kontejnerju
  je bila `sh -e` brez `pipefail`, zato je `playwright … | tee` vedno vrnil izhodno kodo `tee` (0).
- Korak primerjave ujame izhodno kodo Playwrighta in rezultat razvrsti s `scripts/classify-visual-results.mjs`
  (JSON poročilo): če so padli samo `toHaveScreenshot` (razlika ali manjkajoč posnetek), gre naprej; ob vsaki drugi
  napaki (strežnik, napaka v testu, časovna omejitev, manjkajoče poročilo) se workflow ustavi in posnetkov ne posodobi.
  Lokalno preverjeno v obe smeri (5 vizualnih razlik → naprej; `ERR_CONNECTION_REFUSED` → ustavi).
- Po commitu novih posnetkov workflow z `workflow_dispatch` zažene CI & Deploy na isti veji (dovoljenje
  `actions: write`; `workflow_dispatch` je izjema pri pravilu, da `GITHUB_TOKEN` ne sproži workflowov). Ker veja ni
  `main`, se izvedejo samo testi. Ta zagon testira vrh veje (ne združitve z osnovo); združitev preveri `pull_request`
  ob naslednjem pushu.
- Odstranjevanje oznake uporablja `curl --fail-with-body`: napaka API-ja je vidna, namesto da bi bila samo izpisana.

> D-033–D-035 izhajajo iz neodvisnega pregleda PR #4 (`docs/reviews/phase-01-pr04-review.md`).

## D-033 · Nepotrjena toleranca na 5 V je varnostno obvestilo, ne izmišljena vrednost (5. 12. 2026)

- Pravilo »manjkajoč podatek se ne prikaže« velja za **vrednosti** (številke, funkcije, lastnosti). Pri signalnih
  pinih pa molk o toleranci na 5 V otrok lahko razume kot »je varno«. Zato pri signalnem pinu (domena `mcu` ali `mpu`)
  z `tolerant5V = null` vmesnik pokaže, da toleranca **ni potrjena v datasheetu** – brez izmišljene vrednosti.
- MCU pini z neznano toleranco (BOOT, RESET, JSPI RESET, QWIIC SDA / SCL): opozorilo »Toleranca na 5 V v datasheetu ni
  potrjena. Uporabljaj samo 3,3 V.« (3,3 V je domena teh pinov po datasheetu) v podrobnostih in v oblačku; v zavihku
  Električno vrstica »5 V: Ni potrjena v datasheetu.«
- MPU pini (JCTL): obstoječe opozorilo 1,8 V (ne priklapljaj 3,3 V ali 5 V), zdaj tudi v oblačku, in ista vrstica.
- Napajalni pini in masa nimajo tolerance (test).

## D-034 · Strukturirani podatki o napajalnih pinih (5. 12. 2026)

- Napajalni pini imajo `supply`: `direction` (`in` / `out` / `in-out`), `input` (`voltage` ali `voltageMin`–`voltageMax`,
  `maxCurrentA`, `page`) in `output` (`voltage`, `page`). Vpisano je samo, kar datasheet navaja.
- 5V_SYS (JANALOG +5V, JSPI +5V): kot **vhod** 5 V, največ 3 A – tabela _UNO Q Input Methods_ (str. 10) navaja ta tok
  kot največji tok vira; kot **izhod** 5 V sistemskega vodila, **največjega izhodnega toka datasheet ne navaja** in to
  vmesnik izrecno pove. Prejšnje besedilo »(do 3 A)« ob možnosti napajanja prek pina je bilo sicer pravilno, a
  dvoumno – ločeno je v vrstici »Kot vhod« in »Kot izhod«. Test prepove polje za izhodni tok pri vseh pinih.
- VIN: vhod 7–24 V (str. 10; tok v tabeli ni naveden). +3V3, IOREF, QWIIC +3V3: izhod 3,3 V; JCTL +1V8: izhod 1,8 V.
- USB-C (del): »Vhod napajanja 5 V (4,5–5,5 V), do 3 A« – izrecno vhod.
- To je osnova za pomočnika projekta v fazi 4 (glej ROADMAP).

## D-035 · Sklic na točno revizijo datasheeta (5. 12. 2026)

- `board.json` → `meta.datasheet`: revizija 16, datum spremembe, SKU, število strani, pot do referenčne kopije in
  njen **sha256** (`93908da8…667f`), datum preverjanja.
- Unit test izračuna sha256 referenčne kopije in ga primerja z `meta`. `npm run check:datasheet` (potrebuje omrežje)
  preveri, da uradni URL še vrača isto datoteko; 5. 12. 2026: enako.
- Povezava v vmesniku se glasi »Datasheet rev. 16, stran N«; `aria-label` tudi navaja revizijo. Če uradni URL nekoč
  vrne novo revizijo, `check:datasheet` to zazna; takrat preverimo strani in podatke ter posodobimo `board.json`.
  Referenčna kopija ne gre v build (pravilo projekta), zato je ne gostimo sami.
- Dopolnitev po drugem pregledu: druga povezava »Referenčna kopija PDF (rev. 16)« kaže na datoteko v repozitoriju na
  nespremenljivem commitu (`meta.datasheet.referenceUrl`, commit `35a1954`). Predpostavka je, da je objava kopije v
  javnem repozitoriju dovoljena (dokument Arduino javno objavlja). Če ni, je treba odstraniti povezavo in datoteko.
  **Razrešeno v D-055:** dokumentacija Arduino je pod licenco CC BY-SA 4.0, objava nespremenjene kopije z navedbo je
  dovoljena.

## D-036 · Lean AI Development: fazi 2 in 3 v enem sklopu (5. 12. 2026)

- Uporabnik je spremenil strategijo razvoja: arhitektura, infrastruktura in testi ostanejo; brez novih postopkov in
  orodij; manjše tehnične odločitve brez vmesnih potrditev; neblokirajoče ugotovitve (P2 / P3) v `KNOWN-ISSUES.md` do
  končne izdaje; dokumentacija se posodobi skupaj ob koncu večjega sklopa; manj commitov in PR-jev.
- Prvotni fazi 2 (Raziskovanje) in 3 (Deljenje) sta en sklop z enim PR-jem in enim neodvisnim pregledom.
- Prednost: delujoča aplikacija > pravilnost in varnost podatkov > uporabniška izkušnja > stabilnost > vzdrževanje >
  optimizacije. Obvezni funkcionalni testi ostanejo enako strogi. Pravilo »združitev v `main` samo s potrditvijo«
  ostane.

## D-037 · Geometrija spodnje strani (5. 12. 2026)

- Spodnja ilustracija je zrcalna slika zgornje: x' = 373 − x (enote SVG, preverjeno na izvirnem SVG-ju).
- Skoznji konektorji (JDIGITAL, JANALOG, JSPI) in luknje za vijake so vidni na obeh straneh (`mirror: true`):
  vroče točke ležijo na srebrnih spajkalnih točkah spodnje slike (e2e vzorči piksle za D13, A0, JSPI-1).
  JCTL in QWIIC sta SMD na zgornji strani, zato ju spodaj ni.
- B1 JMISC in B2 JMEDIA: x = 50,29 + 9,58 · ⌊(n − 1) / 2⌋; JMEDIA sodi pini y = 64, lihi y = 90; JMISC sodi 400,
  lihi 426. Odčitano iz zlatih ploščic izvirnega SVG; unit test preveri tudi barvne oznake ilustracije
  (y 56 / 98 / 392 / 434) proti kategorijam vseh 120 pinov, e2e preveri zlato barvo pod vročimi točkami.
- Gosti pini B1 / B2 imajo pravokotno vročo točko 9 × 16 (krog bi segal na sosednji pin), drugi krog r = 7,5.
- Deli spodnje strani: JMEDIA, JMISC, STM32U585, eMMC, kristala. Lege iz fotografije spodnje strani; kristala
  datasheet ne opisuje, zato imata samo kratek opis brez strani in funkcij (kot tuljava 3R3, D-029).

## D-038 · Podatki pinov B1 / B2 (5. 12. 2026)

- Vir: pin mape JMISC (str. 22–24) in JMEDIA (str. 25–26). Oznaka pina = oznaka iz datasheeta.
- JMISC 1–25 so pini MCU (domena `mcu`, 3,3 V, `mcuPin` iz pin mape), skupine PSSI, SDMMC1, TRACE, I2C4, OPAMP1.
- Zvok (EAR, MIC2, LINEOUT, HPH): kategorija `audio`, **domena ni navedena** (datasheet je ne poda); ker gre za
  signalne pine z neznano toleranco, velja D-033: »toleranca na 5 V ni potrjena«.
- SoC GPIO, MIPI-DSI, MIPI-CSI in CCI / MCLK: domena `mpu` (1,8 V), zato opozorilo 1,8 V v oblačku in podrobnostih.
- Napajanje po D-034: +3V3 izhod; +5V_SYS vhod 5 V / 3 A (str. 10) in izhod 5 V (str. 24); VIN vhod 7–24 V; VCOIN
  vhod; VBAT izhod (omrežje PWR_3P8V, rezervirano).
- JMISC-57 +1V8: datasheet smeri ne navaja enotno (str. 24 IN, str. 9 OUT, str. 13 »na voljo«). Smer ostane prazna,
  opomba pove neskladje in previdnostno navodilo »nanj ne priklapljaj napajanja« (varnostna izjema, kot D-033;
  ni izmišljena vrednost). Glej KI-017.

## D-039 · 3D obrat plošče (5. 12. 2026)

- Gumb »Obrni ploščo« in pogleda Zgornja / Spodnja stran v glavi. Obrat traja 0,7 s (CSS 3D, `rotateY`).
- Med animacijo je plast Hotspots `inert` in nevidna, oblaček skrit. Po obratu je prikazana samo slika trenutne strani
  brez transforma animacije, zato je poravnava natančna (enak test sinhronizacije kot na zgornji strani).
- Pri `prefers-reduced-motion` je preklop takojšen. Izbira pina / dela z druge strani (iskanje, povezava, signalna
  pot) ploščo obrne samodejno.

## D-040 · Iskanje (5. 12. 2026)

- Normalizacija: NFKD, brez naglasov, velikih črk in ločil (»I²C« = »i2c«).
- Stopnje: 3 = ime / id enak; 2 = ime se začne z nizom ali je funkcija / skupina / MCU pin / omrežje enako ali se z
  njim začne; 1 = podniz kjerkoli (tudi v lastnostih dela). Pri pinih in delih ostanejo samo zadetki najboljše
  stopnje (»A0« ne najde PA0), končni seznam je razvrščen po stopnji (»D13« najprej pokaže pin D13).
- Ujemajoče vroče točke so označene na plošči; seznam pokaže stran (zgoraj / spodaj), največ 40 zadetkov, število
  zadetkov se prebere bralniku zaslona. Tipkovnica: puščici, Enter, Esc.
- Spustni seznami (iskanje, izvoz) so preneseni v `<body>` (`portal`), ker jih je `clip-path` okvirja glave odrezal.

## D-041 · Filtri kategorij (5. 12. 2026)

- Izklopljena kategorija pine **posivi** (ne skrije): otrok še vedno vidi, da pin obstaja in kje je. Gumb »Pokaži
  vse« vrne vse. Stanje je `aria-pressed`, izklop je viden tudi s prečrtanim besedilom (ne samo z barvo).

## D-042 · Stanje v URL (5. 12. 2026)

- `#pin=D13`, `#part=stm32u585`, `#side=bottom`. Stran se zapiše samo, če se razlikuje od strani izbranega elementa
  (npr. `#pin=D13&side=bottom` – D13 na zrcaljenem konektorju spodaj), sicer samo izbira.
- `history.replaceState` (brez novega vnosa v zgodovino ob vsakem kliku) in poslušalec `hashchange` (ročna
  sprememba naslova). Neznan id se prezre.

## D-043 · Zavihek Koda (5. 12. 2026)

- Vir: `arduino/app-bricks-examples` na commitu `e2ee4d8` (licenca MPL-2.0, navedena pod izsekom). Repozitorij nima več
  mape `examples/` iz predajnega opisa; primeri so v `core-and-foundational/` in `inspirational/` (KI-018).
- `src/data/code.json`: izseki dobesedno (≤ 15 vrstic na blok), z datoteko in vrsticami; povezava kaže na točne
  vrstice na tem commitu in na celoten primer. Unit test preveri dolžino, in če je repozitorij klonan ob projektu na
  istem commitu, tudi dobesednost.
- Primeri: RGB LED (Blink LED with Python, Color your LEDs), LED matrika (Air Quality Monitoring), QWIIC (Home Climate
  Monitoring), STM32U585 / QRB2210 (Bridge). Zavihek je pri delu brez primera skrit; pini nimajo lastnih primerov.
  LED_BUILTIN = LED3_R po uradnem primeru.

## D-044 · Signalne poti (5. 12. 2026)

- Samo poti, ki jih datasheet opiše v **besedilu**: zaslon prek USB-C (str. 30) in prek JMEDIA, kamera, brezžično
  (str. 8), most MPU–MCU (str. 17), I/O mikrokrmilnika (str. 16), LED (str. 15), napajanje 1,8 V (str. 13).
  Poti do pomnilnika so samo na blokovni shemi (sliki), zato jih ne prikazujemo.
- Puščice povezujejo robove okvirjev delov in pomenijo **zaporedje stopenj**, ne dejanskih vodnikov na plošči.
  Vsaka pot ima besedilo, opombo in povezavo na stran. Pas poti pokaže tudi, kateri del je na drugi strani.

## D-045 · Izvoz PNG in PDF (5. 12. 2026)

- PNG: platno v merilu 3 – naslovna vrstica (stran, izbira), izvirna slika strani, oznaka izbire / skupine / poti in
  noga z virom (datasheet rev. 16). Datoteka `uno-q-<stran>[-<id>].png`.
- PDF: brskalnikov tisk z `@media print` – ležeča stran A4 s ploščo, podrobnostmi in specifikacijami; orodja, filtri,
  seznam in legenda se ne natisnejo. Brez nove knjižnice (D-036).

## D-046 · Pas specifikacij in primerjava različic (5. 12. 2026)

- Šest postavk s stranmi datasheeta (MPU, MCU, brezžično, USB-C, napajanje, logika) in tabela ABX00162 2 GB / 16 GB
  proti ABX00173 4 GB / 32 GB (str. 6) z opombo, da datasheet za App Lab neposredno na plošči priporoča 4 GB (str. 31).
- Brezžično: »Wi-Fi 5 (dvopasovni) · Bluetooth 5.1«. Frekvenčnih pasov 2,4 / 5 GHz datasheet ne navaja, zato jih ni.

## D-047 · Primerjava z UNO R3 samo iz trditev datasheeta UNO Q (5. 12. 2026)

- Predajni opis zahteva »kateri pini so združljivi in kaj je novo«. Edini vir (datasheet UNO Q rev 16) ne vsebuje
  podatkov o UNO R3, zato podatkov o R3 ne navajamo (ne po spominu, ne iz drugih virov).
- Primerjava pokaže, kar datasheet UNO Q **sam** pove o združljivosti z UNO, v treh skupinah:
  - **Združljivo z UNO:** ščiti UNO na JDIGITAL in JANALOG (str. 9), oblika in luknje UNO (str. 35), IOREF za ščite
    (str. 30);
  - **Bodi previden:** logika 3,3 V (str. 28), A0–A5 in D3 ne prenesejo 5 V (str. 21), preveri napetosti pri
    ščitih in nastavkih (str. 16);
  - **Dodatno na UNO Q:** procesor z Linuxom, Bridge, Wi‑Fi / Bluetooth, USB-C s sliko, lučke, QWIIC / JSPI / JCTL,
    B1 / B2. Besedilo ne trdi, da UNO R3 česa nima.
- Uvod izrecno pove, da datasheet podatkov o UNO R3 ne navaja. Unit test prepove »R3« v besedilih postavk.
- Na plošči: zeleno združljivo, vijolično (črtkano) dodatno; izbrana vrstica označi samo svoje dele / pine
  (oranžno za »Bodi previden«). Barva ni edini nosilec pomena (besedilo v panelu).
- Odprto vprašanje za uporabnika: KI-022.

## D-048 · Učni način in primerjava v levem stolpcu (5. 12. 2026)

- V načinih Primerjava in Učni način levi stolpec (Komponente) zamenja panel načina. Plošča ostane enako velika,
  desni panel Podrobnosti pa razloži vsak klik (tudi med kvizom). Pas nad ploščo bi ploščo pomanjšal.
- Način je v URL (`#view=compare`, `#view=learn`), zgornja / spodnja stran sta način raziskovanja.
- Splošne oznake vročih točk (`data-mark`: `ok`, `warn`, `new`, `hint`) uporabljajo primerjava, kviz, ogled in
  pomočnik; ob menjavi načina ali zavihka se počistijo.
- **Kviz:** 8 naključnih vprašanj iz `board.json` (`quiz`): »Kje je …?« (klik ali Enter na plošči; pravilni so vsi pini
  skupine, npr. vsi pini SPI2) in vprašanja z izbiro odgovora z razlago in stranjo datasheeta. Po dveh napačnih
  poskusih se pokaže gumb »Pokaži odgovor« (označi vse pravilne, po potrebi obrne ploščo); točka samo brez pomoči.
  Odgovori vprašanj z izbiro so preverjeni proti `board.json` (unit test).
- **Vodeni ogled:** 12 korakov (`tour`), besedilo je opis dela / pina iz `board.json` (brez novih tehničnih trditev).
  Korak izbere in označi del brez približevanja (pregled nad ploščo ostane), del na spodnji strani obrne ploščo.

## D-049 · Pomočnik projekta po vrsti senzorja, ne po modelu (5. 12. 2026)

- Predajni opis kot primer navaja DHT22 in ultrazvočni senzor. Podatkov o senzorjih datasheet UNO Q ne vsebuje,
  zato otrok izbere **kako senzor pošilja podatke** (digitalno, analogno, PWM, I²C, SPI, UART) in **njegovo napetost**
  (3,3 V, 5 V, ne vem). Primer iz opisa je ponazoritev (pravilo projekta).
- Predlogi so samo pini MCU 3,3 V na JDIGITAL, JANALOG, JSPI in QWIIC (nikoli 1,8 V MPU pini – opomba).
- Pravila (vsa s stranjo datasheeta): 3,3 V → +3V3 (pri I²C napajanje QWIIC); 5 V → +5V (5V_SYS, »največjega toka
  datasheet ne navaja«, D-034), brez pinov, ki 5 V ne prenesejo (D3), pretvornik nivojev za 5 V signale
  (str. 21, 28), delilnik / buffer pri analognih vhodih (str. 21), upori pull-up samo na 3,3 V pri A4 / A5 (str. 21),
  CS na JDIGITAL pri SPI (str. 21); »ne vem« → najprej preveri, do takrat 3,3 V.
- Na plošči zeleno predlagani signalni pini, oranžno pri 5 V analogno / I²C (potrebna dodatna vezava), rumeno
  napajanje in masa; pin QWIIC brez lege (KI-009) označi konektor.

## D-050 · Okrasno ožičenje PCB v ozadju (5. 12. 2026)

- Predajni opis zahteva PCB ožičenje v praznih prostorih ozadja (KI-005). Dodano kot bled vzorec SVG (16–22 %
  prosojnosti) v ozadju aplikacije, za okvirji; nikoli ne seže na ploščo in ne povezuje pinov.

## D-051 · Kandidat za izdajo v1.0 (5. 12. 2026)

- Različica paketa 1.0.0. Oznaka `v1.0.0` (Git tag) in objava šele po končnem neodvisnem pregledu in potrditvi
  uporabnika (združitev v `main`).
- Neblokirajoče izboljšave ostanejo v `KNOWN-ISSUES.md` za morebitne nadaljnje različice.

## D-052 · Enotna pravila za izbiro, pogled in Podrobnosti (5. 12. 2026)

- Ugotovitev pregleda: pri prehodih med funkcijami (npr. del RGB LED 3 → pot Kamera ali Napajanje 1,8 V) sta ostala
  stara povečava in stare Podrobnosti. Rešeno sistemsko, z enim vstopom `select(izbira, izvor)` v `src/lib/ui.svelte.ts`.
- **Vsebinska izbira** je pin, del, signalna / napajalna pot, skupina pinov ali postavka primerjave (`Focus`).
  **Zadnja vsebinska izbira določa Podrobnosti:** pot pokaže razlago, korake z deli (del na drugi strani je
  označen), električne posebnosti (opomba poti, napetost procesorja / mikrokrmilnika) in stran datasheeta; skupina
  svoje pine, napetosti, opozorila 5 V in strani; postavka primerjave svoje elemente in opozorila 5 V. Vse iz
  `board.json`, nič novega.
- **Pogled:** izbira iz vmesnika (seznam, iskanje, Podrobnosti, pas poti, ogled, kviz, pomočnik) prikaže izbrano –
  posamezen del ali pin se približa (največ 3×), pot / skupina / primerjava pokaže vse svoje elemente na vidni strani
  (največ 2,5×, pogosto 1×). Klik na ploščo pogleda ne premika (otrok ostane tam, kjer gleda). Če izbrano ni vidno na
  trenutni strani, se plošča obrne. Gumb **»Prikaži celotno ploščo«** vrne 1× brez premika, izbira ostane.
- **Ohranjanje konteksta:** pot ostane narisana, ko otrok izbere njen del (iz korakov ali na plošči); drug del jo
  pobriše. Skupina ostane obrobljena, ko otrok izbere njen pin. Izbira poti, skupine ali primerjave počisti iskanje.
  Zaprt pas poti ali ponoven klik na izbrano pot počisti pot in njene Podrobnosti ter vrne celotno ploščo.
- **Prehodi med načini in zavihki** (Zgornja / Spodnja stran, Primerjava, Učni način, zavihki kviza, ogleda in
  pomočnika) počistijo izbiro, oznake, iskanje in poti ter vrnejo celotno ploščo. **Filtri ostanejo** (otrokova
  nastavitev prikaza). Novo vprašanje kviza vrne celotno ploščo; »Pokaži odgovor« prikaže vse pravilne. Korak ogleda
  izbere in prikaže svoj element (nadomešča »brez približevanja« iz D-048 – omejitev 3× ohrani pregled). Rezultat
  pomočnika počisti prejšnje Podrobnosti in prikaže vse predlagane pine.
- URL: `#path=…`, `#group=…`, `#compare=…` poleg `#pin=…` / `#part=…`.

## D-053 · Uradni datasheet UNO R3 kot dodatni vir za primerjavo (5. 12. 2026)

- Uporabnik je razrešil KI-022: uradna dokumentacija UNO R3 je dovoljen **dodatni** vir, samo za primerjavo.
  Vir: Arduino UNO R3 User Manual, SKU A000066, revizija 5 (19. 11. 2026),
  `https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf`; nespremenjena kopija
  `reference/datasheet/ArduinoUNO-R3_datasheet_A000066.pdf`, sha256 v `board.json` → `compare.r3` (preverja unit test).
- Za vse podatke o UNO Q ostaja edini vir datasheet UNO Q rev. 16. Podatki R3 so v vmesniku vedno označeni »UNO R3«
  in imajo svojo povezavo »R3 str. N«.
- Primerjava ima tabelo »UNO Q in UNO R3 v številkah« (glavni čip, pomnilnik, logika pinov, pini UNO, vodila I²C,
  USB, napajanje, brezžično); vsaka vrednost ima strani obeh datasheetov. Postavke primerjave imajo dodano vrstico
  UNO R3, kjer jo vir podpira (ščiti, IOREF, logika 5 V, procesor, USB-B, eno vodilo I²C).
- Ne navajamo, česar datasheet R3 ne pove: toleranc pinov, toka in porabe (»xx«); pri brezžičnem »datasheet R3 ga
  ne navaja«. Neskladje takta 16 / 20 MHz v viru: navajamo 16 MHz iz seznama lastnosti (KI-026).

## D-054 · Pomočnik projekta: napajanje in signal ločeno, brez priklopa pri neznani napetosti, vodila I²C (5. 12. 2026)

- Dopolnitev D-049 po pregledu uporabnika. Otrok izbere **napajalno napetost** in **napetost signala** senzorja
  posebej (3,3 V, 5 V, ne vem). Napajalni pin sledi napajanju (+3V3 ali +5V, obakrat »največjega toka datasheet ne
  navaja«), signalni pini sledijo napetosti signala (pri 5 V brez pinov, ki 5 V ne prenesejo; delilnik /
  pretvornik nivojev).
- **Pri neznani napetosti** (napajanja ali signala) pomočnik ne predlaga priklopa: ni pinov, ni napajalnega pina,
  nič ni označeno na plošči; jasno sporočilo »Senzorja še ne priklapljaj« in kje poiskati napetosti.
- **I²C:** predlog so cela vodila s pari SDA / SCL z istega vodila: I2C4 na QWIIC (SDA PD13, SCL PD12, str. 21, 27),
  I2C2 na D20 / D21 (str. 28), I2C3 na A4 / A5 (pull-up samo na 3,3 V, str. 21). Opomba: izberi eno vodilo.
- **QWIIC:** 3,3 V logika (str. 21) in napajanje samo +3V3 OUT (str. 27), toka datasheet ne navaja. QWIIC je predlagan
  samo pri 3,3 V napajanju in 3,3 V signalu; opozorilo je prikazano pri vsakem predlogu I²C.

## D-055 · Javna objava referenčnih PDF-jev: CC BY-SA 4.0 (5. 12. 2026)

- Razrešuje predpostavko iz D-035. Datasheeta UNO Q in UNO R3 nastajata v javnem repozitoriju `arduino/docs-content`
  (`content/hardware/uno/boards/uno-q/datasheet/`, `.../uno-rev3/datasheet/`). Njegova datoteka `LICENSE.md`
  (commit `733fec5`, preverjeno 5. 12. 2026) navaja, da je dokumentacija Arduino objavljena pod
  **Creative Commons Attribution-ShareAlike 4.0** (besedilo licence v datoteki je CC BY-SA 4.0; uvodni stavek ima
  okrajšano ime, povezava kaže na BY-SA). Sam PDF licence ne navaja.
- CC BY-SA 4.0 dovoljuje javno deljenje z navedbo avtorja, povezavo na licenco in navedbo sprememb. Kopiji sta
  nespremenjeni; navedba je v `reference/datasheet/LICENSE.md` ob datotekah in v README. Povezava »Referenčna kopija
  PDF (rev. 16)« zato ostane. Kopiji ne gresta v build (check-dist).

## D-056 · Premik pogleda v odstotkih okvirja (5. 12. 2026)

- CI #36 je padel na testu »resizing the window …« (vrnitev na 1280 × 720). Napaka je bila že na `main` (lokalno 2–3 od
  15 ponovitev): premik `translate(nx · W px)` je uporabljal velikost iz ResizeObserverja, ki se posodobi z zamikom,
  zato je bil prvi izris po spremembi okna lahko s staro velikostjo.
- Popravek: `translate(nx · 100 %, ny · 100 %)` glede na `.viewport` (inset: 0 = okvir plošče). Vrednost je enaka,
  brskalnik jo preračuna takoj ob spremembi okna. Test ni spremenjen; 30 / 30 ponovitev uspešnih.

## D-057 · Prilagodljiv delovni prostor: raziskovanje in učni način (5. 12. 2026)

- **Prej:** v vseh načinih isti stolpci `17rem | 1fr | 22rem` (≈ 19 / 57 / 24 %); levi panel (Komponente,
  Primerjava, Učni način) je bil izbran z `{#if}`, zato se je ob menjavi načina na novo namestil (izgubljen korak
  ogleda, kviz, izbire pomočnika). Učni panel je bil ozek, zavihki so se pri 1280 × 720 prelomili (KI-025).
- **Preslikava zahteve:** »Navigacija« = stranski panel (Komponente / Primerjava), »Glavna vsebina« = plošča,
  »Project Helper« = desni stolpec Podrobnosti + legenda (v raziskovanju ostane desno). Naš zavihek »Pomočnik
  projekta« ostane v učnem panelu (vedenje pomočnika se ne spreminja).
- **Raziskovanje / primerjava:** stranski panel · plošča · Podrobnosti =
  `clamp(17rem, 20%, 30rem) | minmax(0, 1fr) | clamp(22rem, 25%, 36rem)` ≈ 20 / 55 / 25 %.
- **Učni način:** plošča · učni panel · Podrobnosti =
  `minmax(0, 1fr) | clamp(20rem, 28%, 38rem) | clamp(20rem, 26%, 34rem)` ≈ 46 / 28 / 26 %. Učni panel je dovolj širok
  za zavihke v eni vrstici; plošča ostane v celoti vidna.
- **Brez ponovne namestitve:** trije stolpci so elementi ključenega `{#each}` (`aside`, `board`, `right`); ob menjavi
  načina Svelte premakne obstoječa vozlišča DOM, zato vrstni red fokusa sledi vidnemu vrstnemu redu, plošča in
  Podrobnosti pa ostanejo isti elementi (preverja `tests/e2e/workspace.spec.ts`). Paneli načinov so v enem okvirju,
  skriti z atributom `hidden` (ni v drevesu dostopnosti), a ostanejo nameščeni.
- **Nadaljevanje dejavnosti:** D-052 ostane – menjava načina počisti izbiro, oznake, iskanje in poslušalca klika.
  Ob vrnitvi v učni način ogled spet pokaže trenutni korak, kviz spet sprejme klik na ploščo in obnovi stanje plošče
  (D-058), pomočnik spet označi predlagane pine. Vsebina, logika in točkovanje se ne spremenijo.
- **Obseg:** ohranja se stanje dejavnosti **med načini aplikacije** (raziskovanje, primerjava, učni način).
  Menjava **zavihka** v učnem panelu (Kviz · Vodeni ogled · Pomočnik projekta) dejavnost še vedno ponastavi, ker
  `LearnPanel.svelte` zavihke namešča pogojno (KI-029).
- **Prehod:** stolpca drsita 260 ms (`cubicOut`, samo `transform`); pri `prefers-reduced-motion: reduce` brez
  animacije.
- **Brez dodatnih prelomnih točk:** `body { min-width: 1280px }` ostane (mobilne različice ni); `clamp` zadrži
  razmerja od 1280 do 3840 px, pod 1280 px stran vodoravno drsi (KI-028). Tisk: stranski panel skrit, plošča in
  Podrobnosti drug ob drugem.

## D-058 · Neodvisni pregled PR #8: stanje plošče v kvizu in strožji testi (5. 12. 2026)

- **Kviz ob vrnitvi v učni način** obnovi celotno stanje plošče, ne samo oznake:
  - rešeno s klikom: kliknjeni element je spet označen (`ok`) in izbran (Podrobnosti), plošča na njegovi strani;
  - pokazan odgovor: oznake pomoči, prava stran (npr. STM32U585 spodaj) in okvir odgovorov – ista funkcija
    `showAnswers()` kot gumb »Pokaži odgovor«;
  - pokazan in nato rešen: velja kliknjeni odgovor (enako kot pred menjavo načina);
  - nerešeno vprašanje »Kje je …?«: klik na ploščo spet šteje.
- **Testi** (`tests/e2e/workspace.spec.ts`): kviz z vsaj enim pravilnim odgovorom in točkami, dejanski kliki z miško na
  ploščo po vrnitvi, ohranjeni vprašanje, točke in odziv, rešeno in pokazano vprašanje (tudi obrat na spodnjo stran),
  zaporedje tipke Tab v obeh postavitvah, angleščina, zmanjšano gibanje (brez animacije) in animacija brez njega.
  Vrstni red vprašanj je v testih določen z `Math.random ≈ 1` (Fisher–Yates ne premeša nič); koda aplikacije ni
  spremenjena za teste. Test brez popravka kviza pade (preverjeno).
- **Vizualni posnetek učnega načina:** dodan en posnetek (`learning-1280x720-sl`, najožja ciljna ločljivost, rešeno
  prvo vprašanje kviza z oznako in Podrobnostmi). Geometrijo pri vseh ločljivostih preverjajo funkcionalni testi,
  zato več posnetkov (KI-003, velikost repozitorija) ni smiselnih. Posnetek ustvari workflow »Visual baselines«;
  obstoječi posnetki se ne spremenijo.
- **Za naslednji sklop zapisano, ne izvedeno:** ohranjanje stanja med zavihki učnega panela (KI-029) in pomočnik
  projekta v desnem območju kontekstne pomoči s skupnim kontekstom plošče (KI-030, ROADMAP).

## D-059 · Protokol sodelovanja agentov (potrjeno, 5. 12. 2026)

- Uporabnik je sprejel »AI Collaboration Protocol« (različica 1.0) s sedmimi dopolnitvami; ChatGPT se z njimi strinja.
  Velja skupaj z D-036 (Lean AI Development), ki ostane nespremenjen. Pri neskladju veljajo obstoječa pravila projekta.
- **Vloge:** lastnik projekta določa cilje in prednost, odobri sklope, velike arhitekturne odločitve, združitve in
  izdaje. Claude Code je glavni izvajalec: arhitektura, implementacija odobrenih sklopov, lokalni testi in CI,
  dokumentacija, pull requesti. ChatGPT: neodvisne raziskave, UX/UI in didaktična zasnova, funkcionalne specifikacije,
  poskusni prototipi, neodvisni pregledi kode in PR-jev, iskanje odvisnosti in slepih peg.
- **Skupni vir resnice:** `CLAUDE.md`, `reference/predajni-opis.md`, `docs/ROADMAP.md`, `docs/DECISIONS.md`,
  `docs/PROGRESS.md`, `docs/KNOWN-ISSUES.md`, `docs/reviews/`, `CHANGELOG.md`. Brez podvojene dokumentacije. Predlogi,
  ki čakajo potrditev, so lahko v GitHub Issues, ugotovitve pri implementaciji v komentarjih in pregledih PR-jev;
  potrjene odločitve se prenesejo v obstoječe dokumente.
- **Ločen razvoj:** nikoli neposredno na `main`; nikoli na aktivno vejo drugega agenta brez dogovora. Claude dela na
  svojih vejah `claude/*`, ChatGPT na vejah `chatgpt/*` (samo odobreni prototipi). Vsak pregled navede SHA
  pregledanega commita. Pred spremembo se znova preveri stanje repozitorija (tudi zasedene oznake D-/KI-). Brez
  združitve brez izrecne potrditve lastnika.
- **Potek predloga** (samo za nov sklop ali spremembo obsega): ChatGPT pripravi predlog → Claude oceni izvedljivost →
  lastnik potrdi obseg → Claude izvede → testi in CI preverijo → ChatGPT neodvisno pregleda → Claude odpravi upravičene
  ugotovitve → lastnik potrdi zaključek in združitev. Privzeto en neodvisni pregled na zaključen sklop, brez neskončnih
  krogov pregledov.
- **Predaja:** povezan issue ali PR, SHA commita, opravljeno delo, odprte ugotovitve, merila sprejemljivosti,
  rezultati preverjanja – v opisu PR-ja in obstoječi dokumentaciji, brez novih obveznih datotek. Ob koncu sklopa
  dokumentacija odraža dejansko stanje repozitorija; nova seja začne z branjem dokumentov in povezanega issueja ali
  PR-ja, zgodovina klepeta je samo dopolnilo. Necommitane lokalne spremembe niso vidne drugemu agentu.
- **Vzporedno delo:** raziskave, specifikacije in pregledi lahko tečejo hkrati z implementacijo; spremembe produkcijske
  kode samo na ločenih vejah in z usklajenim obsegom.

**Dopolnitve (sprejete vse):**

1. **Pravila točnosti veljajo za vse agente.** Vsaka ugotovitev ali predlog o pinih, napetostih ali specifikacijah
   navede stran datasheeta UNO Q rev 16 (za primerjavo z R3 stran datasheeta R3, D-053). Brez strani je samo hipoteza,
   ki jo Claude pred spremembo preveri v PDF-ju. Raziskave iz drugih virov so dobrodošle za UX in didaktiko, ne pa za
   podatke o plošči.
2. **Prednosti P0–P3.** P0: kritična napaka varnosti, zaščite ali celovitosti podatkov – v tem projektu tudi napačen
   varnostni podatek za otroka (npr. pin prikazan kot toleranten na 5 V, čeprav ni; manjkajoče opozorilo pri A0, A1
   ali D3). P1: blokirajoča napaka delovanja ali meril sprejemljivosti. P2: neblokirajoča izboljšava delovanja,
   testov, dostopnosti ali arhitekture. P3: manjša izboljšava ali prihodnja nadgradnja. Oblika ID-jev ostane
   `P<n>-<PODROČJE>-<zap. št.>` (npr. `P1-SAFETY-002`), statusi **FIXED** / **DEFERRED** / **REJECTED** (z razlogom).
   P2 / P3 se lahko odložijo v `KNOWN-ISSUES.md` (D-036).
3. **Kraj pregleda in odziva.** ChatGPT pregled zapiše v komentar ali pregled PR-ja. Claude odgovori v PR-ju; datoteko
   `docs/reviews/<sklop>-pr<NN>-review.md` (oblika kot obstoječi) ustvari samo, kadar pregled vsebuje ugotovitve P0
   ali P1. Odložene točke gredo v `KNOWN-ISSUES.md`.
4. **Prototipi na vejah `chatgpt/*` so samo referenca.** Ne združijo se neposredno ne v `main` ne v veje `claude/*`;
   v produkcijsko kodo jih prenese Claude skozi `npm run verify` in teste. Referenčnih vizualnih posnetkov noben agent
   ne commita ročno – ustvarja jih samo workflow »Visual baselines«.
5. **Majhne stvari brez postopka.** Potek predloga velja samo za nov sklop ali spremembo obsega. Manjše tehnične
   odločitve in popravki ostanejo po D-036 brez predloga in vmesnih potrditev.
6. **Jezik.** Projektna dokumentacija, issueji s predlogi, pregledi in odzivi ter druga komunikacija prek GitHuba so
   v slovenščini.
7. **Zapis protokola.** Protokol je zapisan samo v tej odločitvi; `CLAUDE.md` ima kratek razdelek s kazalom nanjo.
   Brez novih dokumentacijskih datotek.

- **Avtonomija:** protokol ne dovoljuje samodejne združitve, izdaje ali širitve obsega projekta.
- **Posledice:** brez sprememb aplikacije, testov ali infrastrukture.

## D-060 · Learning Architecture 2.0, blok A: lastništvo konteksta plošče in kontekstna pomoč (potrjeno, 5. 12. 2026)

- **Vir:** predlog »Learning Architecture 2.0« (ChatGPT), tehnična ocena in potrjeni obseg v issueju #9. Odobren je
  samo blok A; učna vsebina in točkovanje se ne spremenita (bloki B–D niso izvedeni).
- **Zakaj:** kviz, ogled in pomočnik so imeli vsak svoj učinek na `ui.mode`, ki je pisal v oznake, izbiro, pogled
  in poslušalca klikov. To je delovalo samo, ker je bil nameščen en zavihek naenkrat. Ohranjanje stanja med zavihki
  (KI-029) in pomočnik v desnem stolpcu (KI-030) bi brez pravil povzročila prepisovanje konteksta.
- **Lastnik konteksta** (`src/lib/owner.ts`, `src/lib/ui.svelte.ts`): ploščo upravlja natanko en lastnik.
  - Osnovni lastnik je izpeljan, ne shranjen: `mode === 'learn' ? learnTab : mode` (`explore`, `compare`, `quiz`,
    `tour`). Začasni lastnik je prekrivanje pomočnika (`overlay = 'helper'`, samo v učnem načinu).
  - Vsaka sprememba načina, dejavnosti ali prekrivanja gre skozi en prehod: če se lastnik zamenja, se kontekst
    počisti (D-052), nato ga novi lastnik obnovi s `restore()` iz svojega stanja. Učinki dejavnosti na `ui.mode`
    so odstranjeni.
  - Dejavnosti ploščo spreminjajo samo prek `boardContext(id)`; vsaka sprememba je brez učinka, kadar `id` ni
    trenutni lastnik (neaktivne dejavnosti se plošče ne dotaknejo). Poslušalec klikov ni več izvožen.
  - Registracija `registerOwner(id, { restore })`: trenutni lastnik ob prijavi takoj obnovi kontekst (neposredna
    povezava); odjava velja samo za isti objekt (ponovna namestitev ne izbriše nove prijave); odjava trenutnega
    lastnika počisti ploščo.
- **Prekrivanje pomočnika** (odločitve lastnika 2 in 3): ploščo označi samo »Pokaži na plošči« ali čip pina (ta še
  izbere pin in odpre Podrobnosti). Med prekrivanjem klik na ploščo pokaže podrobnosti in ne šteje kot odgovor.
  Sprememba izbir med prekrivanjem pokaže nov predlog (stara izbira se počisti); če predloga ni več (manjka izbira
  ali neznana napetost), se prekrivanje konča. Konec: »Nazaj na dejavnost« (v pomočniku in pod ploščo), menjava
  dejavnosti ali načina, dejanje dejavnosti (npr. »Naprej« v kvizu). **Menjava desnega zavihka prekrivanja ne
  konča** – gumb pod ploščo je viden ne glede na zavihek, čip pina pa sam odpre Podrobnosti.
- **Postavitev:** učni panel ima zavihka Kviz · Vodeni ogled (oba ostaneta nameščena, `hidden`); desni stolpec je
  v učnem načinu »Pomoč« z zavihkoma Podrobnosti · Pomočnik projekta (vzorec ARIA tabs), legenda ostane spodaj in se
  zloži tudi ob odprtju pomočnika (dokler je uporabnik ne odpre ali zapre sam). Raziskovanje in primerjava sta
  nespremenjena (samo Podrobnosti).
- **Kdo upravlja ploščo:** vrstica pod ploščo v učnem načinu (`role="status"`) pove lastnika in ali je klik na ploščo
  odgovor (samo kviz z nerešenim vprašanjem »Kje je …?«).
- **Ponastavitev in hramba** (odločitvi 4 in 5): »Ponastavi« ločeno v kvizu, ogledu in pomočniku; stanje dejavnosti
  samo v pomnilniku seje (ob ponovnem nalaganju se začne znova, izbira iz povezave URL ostane).
- **D-052:** pravila 1–4 ostanejo; menjava načina še vedno počisti izbiro, oznake, iskanje in poslušalca.
  Pravilo 5 se glasi: kviz šteje samo izbire na plošči, ko je kviz lastnik konteksta. Menjava zavihka dejavnosti ne
  ponastavi več (KI-029), ampak preda kontekst. Izbire iz panelov (čipi, Podrobnosti → Povezano) nikoli niso
  odgovor.
- **Zavrnjeno:** oznake po virih z združevanjem (enaki odtenki iz dveh virov zmedejo; izbire in pogleda ni mogoče
  združiti); samodejne oznake pomočnika, kadar dejavnost miruje (skrito pravilo).
- **Neodvisni pregled PR #10** (`docs/reviews/learning-a-pr10-review.md`): odgovor z izbiro je dejanje dejavnosti in
  konča prekrivanje (P2-UX-001); fokus po dejanjih, ki skrijejo aktivni gumb, se premakne na smiseln element –
  zavihek Podrobnosti, zamenjani gumb ali zavihek dejavnosti (P2-A11Y-002). Čip pina in desni zavihek (P1-SCOPE-001)
  čakata potrditev lastnika.
