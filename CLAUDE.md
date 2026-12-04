# UNO Q Explorer – navodila za Claude Code

Interaktivna spletna stran, na kateri otrok raziskuje ploščo Arduino UNO Q. Glavna specifikacija je
`reference/predajni-opis.md`. Ta datoteka povzema trajna pravila; pri dvomu velja predajni opis.

## Vir resnice in pravila točnosti

- **Edini vir tehničnih podatkov** (pini, funkcije, napetosti, specifikacije, pin mape) je
  `reference/datasheet/ArduinoUNO-Q_datasheet_rev16.pdf` (User Manual, SKU ABX00162 / ABX00173, revizija 16).
- Fotografiji v `reference/photos/` odločata samo o legi čipov. Fotografiji sta ležeči (USB-C levo);
  plošča na strani je pokonci (USB-C zgoraj).
- **Nobenih izmišljenih vrednosti.** Manjkajoč podatek ostane prazen in se v vmesniku ne prikaže.
  Ne dopolnjuj po spominu ali iz drugih virov. Neskladje razreši iz datasheeta/fotografij in ga zapiši v
  `docs/DECISIONS.md`; če ga ni mogoče razrešiti, v `docs/KNOWN-ISSUES.md` in vprašaj uporabnika.
- Vrednosti v primerih iz predajnega opisa in žičnih prikazov (npr. D13 · PB13) so samo ponazoritev.
- Napetosti so vedno izrecno označene: MCU pini 3,3 V, MPU pini 1,8 V. A0, A1 in D3 ne prenesejo 5 V –
  pri teh pinih se vedno prikaže opozorilo.
- Besedila za otroka: preprosto, kratki stavki, tehnični izrazi razloženi ob prvi uporabi, nikoli napačno
  poenostavljeno (»ta pin ne prenese 5 V«, ne »5 V uniči pin«).
- Okras (PCB ožičenje, HUD obroč, mreža) nikoli ne povezuje pinov. Signalne poti samo, če jih opiše datasheet.
- Primeri kode samo iz uradnih primerov Arduino App Lab (`arduino/app-bricks-examples`), izsek ≤ ~15 vrstic
  s povezavo na celoten primer; če primera ni, je zavihek Koda skrit.

## Tehnični okvir

- Svelte 5 (runes) + Vite + TypeScript, statična stran, GitHub Pages (`base: '/uno-q-explorer-web-cl/'`).
- `src/data/board.json` – deli, pini, kategorije, koordinate (enote SVG plošče: 373 × 480, USB-C zgoraj,
  izhodišče zgoraj levo; viewBox slike je `-24 -24 421 528`).
- `src/i18n/sl.json`, `en.json` – vsa besedila vmesnika. Opisi pinov/delov so v `board.json` kot `text: {sl, en}`.
  **Komponente ne vsebujejo vtipkanih besedil** – vedno `t('ključ')`.
- Izvirna SVG-ja ostaneta nespremenjena (`reference/svg/` = `src/assets/board/`, preverja unit test).
  Interaktivnost je v ločeni plasti Hotspots čez sliko (isti viewBox, `preserveAspectRatio="xMidYMid meet"`).
  Vsak pin/del ima stabilen `id` (`pin-D13`, `part-qrb2210`), je fokusirljiv in ima `aria-label`.
- Velikosti v `rem`; korenska velikost pisave se skalira z oknom (`src/styles/global.css`).
  Paleta je v `src/styles/tokens.css`, HUD okvirji v `src/styles/hud.css` (izpeljano iz `reference/css/hud-frames.css`).
- Pisave lokalno (`@fontsource`), brez zunanjih CDN.
- Ciljne ločljivosti: 1280 × 720, 1920 × 1080, 2560 × 1440, 3840 × 2160. Mobilne različice ni.
- Kontrast besedila vsaj 4,5 : 1. Barve kategorij #E9A93A, #0E9AA7 in #1FA47A z belim besedilom ne dosežejo
  4,5 : 1 – barvo kategorije uporabljaj kot oznako (kvadratek, črta), besedilo naj bo temno.

## Struktura

```
reference/   izvorno gradivo – NE gre v build (preverja scripts/check-dist.mjs)
src/         aplikacija (components/{hud,layout,board,panels}, data, i18n, lib, styles, assets)
tests/unit   Vitest (podatki, prevodi, referenčne datoteke)
tests/e2e    Playwright (functional, layout pri 4 ločljivostih, axe, visual)
docs/        ROADMAP, PROGRESS, DECISIONS, KNOWN-ISSUES
```

## Ukazi

- `npm run dev` – razvojni strežnik
- `npm run verify` – lint + svelte-check + unit + build (+ check-dist) + e2e (celoten nabor pred commitom)
- `npm run test:visual:update` – ponovno ustvari vizualne posnetke (samo ob nameri spremembe videza)
- Playwright je pripet na 1.63.0 (ujema se s Chromiumom v razvojnem okolju); ne nadgrajuj brez razloga.

## Potek dela

- Razvoj na ločeni veji, nikoli neposredno na `main`. **Brez združitve v `main` brez izrecne potrditve uporabnika.**
- Delo poteka po fazah iz `docs/ROADMAP.md`. Po vsaki fazi: `npm run verify`, posodobi `docs/PROGRESS.md`,
  `docs/DECISIONS.md`, `docs/KNOWN-ISSUES.md`, `CHANGELOG.md`, smiseln commit, pull request.
  Pred naslednjo fazo počakaj na potrditev uporabnika.
- Sproti vzdržuj dokumente v `docs/` in `CHANGELOG.md`; odločitve zapiši z razlogom.
