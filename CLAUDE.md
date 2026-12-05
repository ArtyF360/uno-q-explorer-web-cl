# UNO Q Explorer – navodila za Claude Code

Interaktivna spletna stran, na kateri otrok raziskuje ploščo Arduino UNO Q. Glavna specifikacija je
`reference/predajni-opis.md`. Ta datoteka povzema trajna pravila; pri dvomu velja predajni opis.

## Vir resnice in pravila točnosti

- **Edini vir tehničnih podatkov** (pini, funkcije, napetosti, specifikacije, pin mape) je
  `reference/datasheet/ArduinoUNO-Q_datasheet_rev16.pdf` (User Manual, SKU ABX00162 / ABX00173, revizija 16;
  sha256 v `board.json` → `meta.datasheet`, `npm run check:datasheet` preveri uradni URL).
- Izjema samo za primerjavo z UNO R3 (D-053): uradni datasheet UNO R3
  (`reference/datasheet/ArduinoUNO-R3_datasheet_A000066.pdf`, sha256 v `board.json` → `compare.r3`); podatki R3 so
  vedno označeni »UNO R3« s svojo stranjo. Oba PDF-ja sta pod CC BY-SA 4.0 (`reference/datasheet/LICENSE.md`, D-055).
- Fotografiji v `reference/photos/` odločata samo o legi čipov. Fotografiji sta ležeči (USB-C levo);
  plošča na strani je pokonci (USB-C zgoraj).
- **Nobenih izmišljenih vrednosti.** Manjkajoč podatek ostane prazen in se v vmesniku ne prikaže. Izjema je varnost:
  pri signalnem pinu brez podatka o toleranci 5 V vmesnik pove, da toleranca ni potrjena (D-033); pri napajalnih
  pinih ločeno vhod / izhod, izhodni tok ni naveden (D-034).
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
  Slika in plast sta v istem vsebniku z enim CSS transformom (zoom/premik); matematika v `src/lib/geometry.ts`,
  test sinhronizacije v `tests/e2e/sync.spec.ts`. `?hotspots=outline` obrobi vse vroče točke.
- Kontekst plošče (oznake, izbira, pogled, poslušalec klikov kviza) ima vedno enega lastnika (D-060,
  `src/lib/owner.ts`): način, dejavnost učnega načina ali prekrivanje pomočnika. Dejavnosti ploščo spreminjajo samo
  prek `boardContext(id)` in se prijavijo z `registerOwner(id, { restore })`; ne pišejo neposredno v `ui.marks`.
- `board.json`: `domain` (`mcu` 3,3 V / `mpu` 1,8 V / `power`), `tolerant5V` (`input`/`digital`/`no`/`null`),
  opisne funkcije kot ključi `fn:<ključ>` (prevod v i18n `fn.*`), skupine v i18n `groups.*`. Pin brez znane lege
  ima `x/y = null` in nima vroče točke.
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
- `npm run verify` – lint + svelte-check + unit + build (+ check-dist) + funkcionalni e2e (pred vsakim commitom)
- `npm run test:visual` – vizualni posnetki; lokalno samo informativno (referenčni posnetki pripadajo CI okolju)
- `BASE_URL=https://artyf360.github.io/uno-q-explorer-web-cl/ npx playwright test` – testi proti objavljeni strani

## CI in referenčni posnetki

- CI teče v uradni Playwright Docker sliki `v1.63.0-noble`, pripeti na digest (`.github/workflows/*.yml`), z `--init`.
  `@playwright/test` (1.63.0) in slika se morata ujemati; nadgradnja = nova slika + digest + novi posnetki v istem PR-ju.
- Node.js za build je v `.nvmrc` (točna različica, 22.23.5); akcije (checkout v6, setup-node v6, upload-artifact v6,
  upload-pages-artifact v5, deploy-pages v5) tečejo na Node.js 24 in so **pripete na polni commit SHA** s komentarjem
  različice. Posodobitve predlaga Dependabot (`.github/dependabot.yml`), vedno prek PR-ja.
- Workflowa uporabljata `shell: bash` (`-eo pipefail`). »Visual baselines« ob napaki izvajanja (ne vizualni razliki)
  posnetkov ne posodobi (`scripts/classify-visual-results.mjs`) in po commitu sam zažene CI na veji.
- **Referenčne posnetke ustvarja samo workflow »Visual baselines«**, sprožen ročno (oznaka `update-visual-baselines`
  na PR-ju ali `workflow_dispatch` na veji, ki ni `main`). Nikoli jih ne posodabljaj samodejno samo zato, ker test ni
  uspel. Pred potrditvijo preveri dejanske razlike (staro proti novemu) in jih opiši v PR-ju.
- Vizualni korak v CI je obvezen. Objava na Pages: push na `main` ali ročno iz `main`.

## Sodelovanje agentov (D-059)

- Lastnik odobri sklope, združitve in izdaje; Claude Code implementira, testira, vodi dokumentacijo in pripravi PR;
  ChatGPT raziskuje, pripravi specifikacije in prototipe ter neodvisno pregleda PR (s SHA pregledanega commita).
- Pravila točnosti veljajo za vse agente: trditev o pinih, napetostih ali specifikacijah brez strani datasheeta je
  hipoteza, ki jo pred spremembo preverim v PDF-ju.
- Prednosti P0–P3 (P0 vključuje napačen varnostni podatek za otroka); ID `P1-SAFETY-002`, statusi FIXED / DEFERRED /
  REJECTED. Pregled v PR-ju; datoteka v `docs/reviews/` samo pri ugotovitvah P0 / P1.
- Veje `chatgpt/*` so samo referenca – nikoli se ne združijo neposredno; v kodo jih prenesem skozi `npm run verify`.
  Ne spreminjam aktivne veje drugega agenta brez dogovora.
- Predlog → ocena → potrditev obsega samo za nov sklop ali spremembo obsega; drugače velja D-036. En neodvisni pregled
  na sklop.
- Pred novo oznako D-/KI- preverim `main` in odprte PR-je. Dokumentacija in komunikacija prek GitHuba v slovenščini,
  brez novih dokumentacijskih datotek.

## Potek dela

- Razvoj na ločeni veji, nikoli neposredno na `main`. **Brez združitve v `main` brez izrecne potrditve uporabnika.**
- Delo poteka po sklopih iz `docs/ROADMAP.md` po strategiji Lean AI Development (D-036): manjše tehnične odločitve
  brez vmesnih potrditev, brez novih postopkov in orodij, neblokirajoče ugotovitve (P2 / P3) v `KNOWN-ISSUES.md`.
- Ob koncu sklopa: `npm run verify`, skupaj posodobi `docs/PROGRESS.md`, `docs/DECISIONS.md` (z razlogom),
  `docs/KNOWN-ISSUES.md`, `CHANGELOG.md`, malo smiselnih commitov, en pull request. Pred naslednjim sklopom počakaj na
  pregled in potrditev uporabnika.
