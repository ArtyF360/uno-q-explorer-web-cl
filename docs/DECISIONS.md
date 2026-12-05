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
