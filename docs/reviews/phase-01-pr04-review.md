# Neodvisni pregled PR #4 (faza 1 · zgornja stran) – odziv

- **Pregledovalec:** ChatGPT (neodvisni pregled prek GitHub API), 5. 12. 2026
- **Ocena pregledovalca:** REQUEST CHANGES
- **Odziv pripravil:** Claude Code, 5. 12. 2026
- **Veja:** `claude/phase-1-top-side` (vsebuje tudi popravke PR #3)

Vsako ugotovitev sem preveril v kodi in v datasheetu rev 16 (`reference/datasheet/…`, besedilo izvlečeno s
`pdftotext`; navedene so strani).

| ID            | Prioriteta | Status       | Kratko                                                                                 |
| ------------- | ---------- | ------------ | -------------------------------------------------------------------------------------- |
| P1-DATA-001   | P1         | **FIXED**    | Strogo pravilo velja samo za JDIGITAL / JANALOG; dodana splošna pravila za 1,8 V.      |
| P1-SAFETY-002 | P1         | **FIXED**    | »Toleranca na 5 V ni potrjena« pri signalnih pinih brez podatka; 1,8 V tudi v oblačku. |
| P1-SAFETY-003 | P1         | **FIXED**    | 5V_SYS: ločeno vhod (5 V, največ 3 A, str. 10) in izhod (toka datasheet ne navaja).    |
| P2-DATA-004   | P2         | **FIXED**    | sha256 revizije 16 v `board.json`, unit test, `npm run check:datasheet`, »rev. 16«.    |
| P2-ARCH-005   | P2         | **DEFERRED** | Osnova (`supply`) je že dodana; preostalo v fazi 4 (načrt v ROADMAP).                  |
| P3-A11Y-006   | P3         | **FIXED**    | Vsak zavihek kaže na obstoječ panel; oblaček je `aria-describedby` vroče točke.        |

## P1-DATA-001 – test »natanko A0, A1, D3« je preveč omejujoč · FIXED

**Strinjam se.** Test je bil napisan za zgornjo stran, a je preverjal vse pine v `board.json`. V fazi 2 bi se na B1 / B2
lahko pojavili pini, pri katerih datasheet izrecno navede, da ne prenesejo 5 V, in test bi po krivem padel.

**Popravek (`tests/unit/board.test.ts`):**

- A0, A1 in D3 morajo imeti `tolerant5V = no` (pravilo iz predajnega opisa: opozorilo vedno);
- **samo na JDIGITAL in JANALOG** so to edini taki pini – tam datasheet (9.6, 9.7, str. 28–29) navede toleranco vseh
  pinov, zato je strogo pravilo tam upravičeno in ujame napako v podatkih;
- novo: 1,8 V pini MPU nikoli niso označeni kot tolerantni na 5 V (`null` ali `no`); napajalni pini in masa nimajo
  tolerance.

## P1-SAFETY-002 – neznana toleranca in opozorilo 1,8 V v oblačku · FIXED

**Strinjam se.** Pri signalnih pinih molk o toleranci lahko otrok razume kot »je varno«. Prikaz »ni potrjena« ni
izmišljena vrednost, temveč varnostno obvestilo; pravilo projekta sem tako dopolnil (D-033, `CLAUDE.md`).

Signalni pini s `tolerant5V = null`: BOOT, RESET, JSPI RESET, QWIIC SDA / SCL (MCU, 3,3 V) in signalni pini JCTL
(MPU, 1,8 V).

- **MCU:** opozorilo »Toleranca na 5 V v datasheetu ni potrjena. Uporabljaj samo 3,3 V.« v podrobnostih in
  »Toleranca na 5 V ni potrjena.« v oblačku; v zavihku Električno »5 V: Ni potrjena v datasheetu.«
- **MPU (JCTL):** opozorilo 1,8 V je zdaj tudi v oblačku (»Signali 1,8 V – ne priklapljaj 3,3 V ali 5 V.«) in vrstica
  »5 V: Ni potrjena v datasheetu.« v zavihku Električno.
- Pini z znano toleranco (npr. D13, A2) tega opozorila nimajo (test).

## P1-SAFETY-003 – napajanje prek 5V_SYS (JANALOG, JSPI) · FIXED

**Preverjeno v datasheetu.**

- Str. 10, tabela _UNO Q Input Methods_: »5 V Pin (5V_SYS) – 5 V – **up to 3 A** – JANALOG, JMISC, JSPI«. Tok je v tabeli
  **vhodnih** virov, torej največji tok vira, ki napaja ploščo prek pina.
- Str. 27 (JSPI pin 2) in str. 29 (JANALOG pin 5): »Power input or output; source and board power OR'd via Schottky
  diodes«.
- Največjega **izhodnega** toka pina 5V_SYS datasheet ne navaja nikjer.

**Ocena prejšnjega stanja.** Besedilo je bilo vsebinsko pravilno (»Ploščo lahko napajaš tudi prek tega pina z urejenim
virom 5 V (do 3 A)«), a v istem odstavku kot izhod, zato bi ga lahko kdo razumel kot zagotovljen izhodni tok. Pregledovalec
ima prav, da je bilo dvoumno.

**Popravek (D-034).**

- Besedilo in opomba ločita izhod (5 V sistemskega vodila, ko plošča dobi napajanje prek USB-C ali VIN) in vhod (urejen vir
  5 V, viri združeni prek Schottky diod); 3 A ni več v besedilu.
- Novo strukturirano polje `supply`; v zavihku Električno: »Smer: Vhod ali izhod napajanja«, »Kot vhod: 5 V, največ 3 A
  (str. 10)«, »Kot izhod: 5 V (str. 29) – Največjega izhodnega toka datasheet ne navaja.«
- Enako za VIN (vhod 7–24 V), +3V3, IOREF, QWIIC +3V3 in JCTL +1V8 (izhodi). Opis USB-C zdaj pravi »Vhod napajanja 5 V«.
- Testi: unit test prepove polje za izhodni tok pri vseh pinih; e2e preveri, da v vrstici »Kot izhod« ni »3 A«.

## P2-DATA-004 – sklic na točno revizijo 16 · FIXED

**Strinjam se.** Uradni URL je spremenljiv; nova revizija bi lahko premaknila strani v povezavah »#page=N«.

**Popravek (D-035).**

- `meta.datasheet`: revizija 16, datum spremembe, SKU, 44 strani, pot do referenčne kopije, **sha256**
  `93908da8ce79e44e408401998efd1ec8ba986cb17761d7025f614bad3114667f`, datum preverjanja.
- Unit test izračuna sha256 referenčne kopije in ga primerja z `meta`.
- `npm run check:datasheet` (omrežje) primerja datoteko na uradnem URL-ju s tem sha256. Izid 5. 12. 2026: **enaka**.
- Povezava v vmesniku: »Datasheet rev. 16, stran N«; `aria-label` navaja revizijo.
- Referenčne kopije ne gostimo sami, ker referenčno gradivo po pravilu projekta ne gre v build (KI-013).

## P2-ARCH-005 – strukturirane električne specifikacije za pomočnika projekta · DEFERRED (faza 4)

**Strinjam se z usmeritvijo.** Del je narejen že zdaj, ker ga je zahteval P1-SAFETY-003: `supply` (smer, vhodne meje,
izhodna napetost). Skupaj z `domain`, `tolerant5V` in `groups` to že pokrije osnovna vprašanja pomočnika (katera napetost,
ali pin prenese 5 V, katero vodilo). Preostanek – zmožnosti pinov kot naštevni tipi in pravila izbire – je načrtovan
v `docs/ROADMAP.md` (»Priprava za pomočnika projekta«), da ga ne gradimo pred znanimi zahtevami faze 4.

## P3-A11Y-006 – `aria-describedby` pri oblačkih in `aria-controls` pri zavihkih · FIXED

**Preverjeno.** Ugotovitev je pravilna v obeh točkah.

- Zavihki so imeli `aria-controls="panel-…"`, v DOM pa je bil samo panel aktivnega zavihka, zato sta dva zavihka kazala na
  neobstoječ element. Zdaj se izrišejo vsi paneli; neaktivni imajo `hidden`.
- Oblaček je imel `role="tooltip"`, vroča točka pa se nanj ni sklicevala; bralnik zaslona je prebral samo `aria-label`.
  Zdaj ima vroča točka med prikazom oblačka `aria-describedby="board-tooltip"` (sicer atributa ni).
- Nov e2e test preveri oboje; axe (WCAG 2.1 AA) v izbranem stanju brez napak.

## Testi po popravkih

- Lokalno: `npm run verify` zelen – lint, svelte-check, **43 unit**, build + check-dist, **34 functional e2e**.
- `npm run check:datasheet`: OK (uradni URL = revizija 16).
- CI na `321b7ee` (pull_request): uspešen.
- Workflow »Visual baselines« (oznaka na PR #4): primerjava je pokazala samo vizualne razlike, zato je ustvaril nove
  posnetke. Spremenil se je samo `selected-d13-1920x1080-sl`: 1024 px (0,05 %), vse v besedilu povezave
  »Datasheet, stran 28« → »Datasheet rev. 16, stran 28« (pregledano, D-030). Commit `e669cc1`.
- Nov korak je nato sam zagnal CI na `e669cc1` (`workflow_dispatch`): **uspešen** – P1-INFRA-001 je preverjen v praksi.
- **Opažanje:** CI na `321b7ee` je bil zelen, čeprav se je besedilo povezave spremenilo, ker 1024 px ostane pod toleranco
  vizualnega testa (`maxDiffPixelRatio: 0.002` ≈ 4100 px pri 1920 × 1080). Majhne spremembe besedila zato preverjajo
  funkcionalni testi (npr. besedilo povezave). Zapisano kot KI-014 s predlogom za strožjo toleranco.

## Odgovor neodvisnemu pregledovalcu

Hvala za temeljit pregled. Vse tri P1 ugotovitve za PR #4 sem sprejel in odpravil. Pri P1-SAFETY-003 je bilo prejšnje
besedilo vsebinsko pravilno (3 A je v datasheetu meja vhodnega vira, str. 10), a dvoumno; zdaj sta vhod in izhod ločena,
izhodni tok pa je izrecno označen kot nenaveden. P1-SAFETY-002 sem rešil kot varnostno obvestilo »ni potrjena«, ki ne
uvaja izmišljene vrednosti; pravilo projekta o manjkajočih podatkih je ustrezno dopolnjeno (D-033). P2-DATA-004 in
P3-A11Y-006 sta odpravljena, P2-ARCH-005 je delno narejen (`supply`) in načrtovan za fazo 4. Pri PR #3 so odpravljene vse
ugotovitve, vključno s P2/P3 (`docs/reviews/infra-pr03-review.md`); najpomembnejša je bila P2-INFRA-002, ker je bil
`pipefail` v kontejnerju dejansko izključen.

## Ponovni pregled (Independent Review #2, 5. 12. 2026)

- **Ocena pregledovalca:** pogojna odobritev. Vse tri P1 ugotovitve so potrjeno odpravljene, odložitev P2-ARCH-005 v
  fazo 4 je sprejeta.
- **P2-DATA-004 – delno odpravljen:** pregledovalec je predlagal še povezavo na referenčni PDF rev. 16 prek nespremenljivega
  Git commit URL-ja, če to dovoljuje objava dokumenta, in brez PDF-ja v buildu.

### P2-DATA-004 (dopolnitev) · FIXED

- `meta.datasheet.referenceUrl` = `https://github.com/ArtyF360/uno-q-explorer-web-cl/blob/35a1954880c740bc81630c00f55eadccada27544/reference/datasheet/ArduinoUNO-Q_datasheet_rev16.pdf`.
  Commit `35a1954` je merge PR #3 na `main`. Datoteka je na tem commitu bajt za bajtom enaka (sha256 `93908da8…667f`).
- Podrobnosti imajo pod povezavo »Datasheet rev. 16, stran N« še drugo povezavo »Referenčna kopija PDF (rev. 16)«.
  Prikazovalnik PDF na GitHubu ne podpira `#page=N`, zato `aria-label` pove stran.
- Unit test preveri obliko URL-ja (polni 40-mestni SHA, pot = `meta.file`). V polnem klonu preveri še sha256 datoteke na
  tem commitu; CI klonira plitvo, takrat ta del preskoči. E2e test preveri besedilo in `href`.
- PDF ni v buildu (`check-dist` OK); stran nanj samo povezuje.
- **Dovoljenje za objavo:** povezava kaže na datoteko, ki jo je uporabnik že objavil v javnem repozitoriju. Gre za uradni
  dokument, ki ga Arduino javno objavlja na `docs.arduino.cc`. Licenčnih pogojev PDF-ja nisem mogel preveriti. Če objava
  kopije v repozitoriju ni dovoljena, je treba odstraniti povezavo **in** datoteko (zapisano v D-035, potrditev uporabnika).

### Uskladitev po združitvi PR #3

1. Veja faze 1 je usklajena z `main` (merge `origin/main`).
2. Osnova PR #4 je preusmerjena na `main`.
3. Diff `main…claude/phase-1-top-side` vsebuje samo spremembe faze 1: aplikacija, podatki, prevodi, testi, posnetki,
   `scripts/check-datasheet.mjs`, `package.json` (skript `check:datasheet`) in dokumentacija. Ni workflowov, `.nvmrc`
   ali drugih infrastrukturnih datotek.
4. Lokalno po dopolnitvi: `npm run verify` zelen – **44 unit**, **34 functional e2e**.
