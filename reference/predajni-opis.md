# UNO Q Explorer – predajni opis projekta

Dec 4, 2026 · @Arty Ficial

## Kako začeti nov pogovor

Nov pogovor začni v Claude Code, povezanem z GitHub repozitorijem projekta (`uno-q-explorer-web-cl` ali ime, ki si ga izbral), in mu ta opis daj kot prvo navodilo.

Priloži:

1. ta opis (izvoz v Markdown ali kopirano besedilo),
2. datasheet: Arduino UNO Q User Manual, SKU ABX00162 / ABX00173, rev. 16,
3. obe fotografiji plošče (zgornja in spodnja stran),
4. datoteke iz prejšnjega pogovora: `board-top.svg`, `board-bottom.svg`, `hud-frames.css`,
5. povezavo do platna s plakati in zasnovo: [Arduino UNO Q infografika](https://claude.ai/artifact/3TAALQCpTFqAiuqviLustC) (strani 1–3).

Predlog prvega sporočila:

> Zgradi spletno stran UNO Q Explorer po priloženem predajnem opisu. Najprej preberi datasheet in fotografiji, predlagaj strukturo projekta in podatkovni JSON, nato začni s fazo 1. Vse besedilo strani naj bo v slovenščini in angleščini.

## Cilj in ciljna skupina

UNO Q Explorer je interaktivna spletna stran, na kateri otrok raziskuje ploščo Arduino UNO Q: klikne del ali pin in dobi preprosto razlago, tehnične podatke in primer kode. Stran nadgradi plakata »Zgornja stran« in »Spodnja stran« ter ohrani njun videz.

| Odločitev | Vrednost |
| --- | --- |
| Namen | lastno učenje otroka |
| Ton besedil | preprost jezik, kratki stavki, tehnični izrazi razloženi ob prvi uporabi |
| Jezik | slovenščina in angleščina, preklop SL / EN v glavi |
| Naprava | namizni brskalnik, širina od 1280 px naprej; mobilne različice ni |
| Gostovanje | GitHub Pages, javni repozitorij |
| Primeri kode | vezani na primere iz Arduino App Lab |

## Gradivo in vir resnice

Vsi tehnični podatki prihajajo iz datasheeta rev. 16; fotografiji odločita samo, kje na plošči leži posamezen čip.

| Gradivo | Uporaba |
| --- | --- |
| Datasheet (User Manual, rev. 16, 19. 11. 2026) | edini vir za pine, funkcije, napetosti, specifikacije in pin mape JMISC / JMEDIA (pogl. 9.1 in 9.2) |
| Fotografija zgornje strani | položaj čipov zgoraj: LPDDR4X (Micron) nad QRB2210, PM4125 desno zgoraj, ANX7625 ob USB-C, tuljava 3R3 pod napisom UNO Q |
| Fotografija spodnje strani | položaj čipov spodaj: STM32U585 (logotip ST), eMMC (Kingston), dva kristala ob STM32 |
| `board-top.svg`, `board-bottom.svg` | ilustraciji plošče s plakatov, osnova za interaktivni SVG |
| `hud-frames.css` | CSS okvirjev, naslovnih vrstic in izmeničnih vrstic s plakatov |
| Platno s plakati (strani 1–3) | vzor za videz in žična prikaza A in B |

## Tehnične odločitve

Stran je statična aplikacija Svelte + Vite + TypeScript brez strežnika, ki se ob vsakem pushu na `main` sama objavi na GitHub Pages.

- **Ogrodje:** Svelte 5 + Vite + TypeScript; animacije s Svelte prehodi in CSS 3D (obrat plošče).
- **Plošča:** vgrajen SVG iz `board-top.svg` / `board-bottom.svg`; vsak del in pin dobi stabilen `id` (npr. `pin-D13`, `part-qrb2210`) in je element, ki ga je mogoče fokusirati s tipkovnico.
- **Podatki:** `src/data/board.json` (deli, pini, kategorije, koordinate) + `src/i18n/sl.json` in `en.json` (vsa besedila). Komponente ne vsebujejo vtipkanih besedil.
- **Stanje v URL:** izbrani pin ali del v hash (`#pin=D13`, `#part=stm32u585`, `#side=bottom`), da se povezava deli.
- **Objava:** GitHub Actions workflow (build → `actions/deploy-pages`); v `vite.config.ts` je `base` = `/<ime-repozitorija>/`.
- **Kakovost:** ESLint + Prettier, `svelte-check`, preprosti testi podatkov (vsak pin ima kategorijo in oba prevoda).
- **Dostopnost:** Tab in puščice med pini, `aria-label` na vsakem delu, kontrast vsaj 4,5 : 1.

## Vizualni slog

Stran prevzame slog plakatov: svetel tehnični HUD s kovinskimi okvirji, prirezanimi vogali in temnimi naslovnimi vrsticami, brez neonskega sijaja.

**Paleta**

| Element | Barva |
| --- | --- |
| Ozadje strani | preliv #F8FBFD → #DCE8F0 |
| Notranjost okvirjev | preliv #FFFFFF → #E2EDF5 |
| Kovinski robovi | preliv #C4D3DE → #587387 |
| Naslovne vrstice | preliv #102D49 → #287CA5, besedilo belo |
| HUD ožičenje v ozadju | #A5BDCD → #4E9DB4, prosojnost 10–25 % |
| Povezovalne linije do plošče | #1E5F95, 2,5 px, bel obris |
| Izmenične vrstice | #E2EDF6 in #F5F9FC |
| Besedilo | naslovi #163A63, telo #34495E |

**Barve kategorij** (enake na obeh plakatih)

| Kategorija | Barva |
| --- | --- |
| Digitalni pini / MCU 3,3 V | #C2540A |
| Analogni pini | #0B7A55 |
| Napajanje | #C62828 |
| Masa (GND) | #1F2933 |
| Ostalo (BOOT, IOREF, RESET, AREF) | #5F6B76 |
| MIPI-DSI (zaslon) | #2E6FD8 |
| MIPI-CSI (kamera) | #0E9AA7 |
| CCI / MCLK | #E9A93A |
| SoC GPIO 1,8 V | #7B4FC9 |
| Avdio | #1FA47A |

**Oblike**

- **Pisave:** Montserrat 700/800 za naslove, Inter 500–800 za besedilo.
- **Okvirji:** vogali prirezani pod 45° (zgoraj levo in spodaj desno 16 px, druga dva 6 px); večplastna obroba (kovinski rob 6,5 px + dve tanki notranji liniji); debelejši segmenti v barvi kategorije, spodnji segment z diagonalnimi črticami, majhne zareze.
- **Naslovna vrstica:** 36 px, preliv pod 115°, prirezan samo spodnji desni vogal, ikona na levi, spodaj 3 px črta v barvi kategorije.
- **Ikone:** 26 px, prirezani vogali, preliv v barvi kategorije, svetel rob in nežen odsev.
- **Seznami:** vrstice izmenično osenčene, na levi 3 px črta v barvi kategorije.
- **Ozadje:** tehnična mreža, PCB ožičenje v praznih prostorih in HUD obroč za ploščo; okras nikoli ne vodi do pinov.

## Postavitev strani

Stran ima en zaslon s tremi stolpci, kot ga kažeta žična prikaza A (pregled) in B (izbran pin) na strani 3 platna.

1. **Glava:** ime »UNO Q Explorer«, zavihki *Zgornja stran · Spodnja stran · Primerjava z UNO R3 · Učni način*, iskalnik pinov in funkcij, preklop SL / EN, gumb Izvozi.
2. **Filtri:** barvni gumbi kategorij; izklopljena kategorija posivi svoje pine na plošči.
3. **Interaktivna plošča (sredina):** SVG plošče s HUD obročem, orodna vrstica *Obrni ploščo · Oznake pinov · Signalne poti · − / +*, zložljiva legenda.
4. **Komponente (levo):** seznam delov; klik približa in označi del na plošči.
5. **Podrobnosti (desno):** kartica izbranega dela ali pina z zavihki *Funkcije · Električno · Koda · Povezano* ter povezavo na stran v datasheetu.
6. **Spodnji pas:** hitre specifikacije in primerjava različic 2 GB / 16 GB in 4 GB / 32 GB.
7. **Legenda:** barve kategorij, zložljiva.
8. **Signalne poti (prikaz B):** pas s potjo, ki jo potrdi datasheet, npr. MIPI-DSI → USB-C (prek ANX7625) ali JMEDIA.

## Funkcije

Osnovne funkcije morajo delovati pred nadgradnjami; vse so potrjene.

**Osnovne funkcije**

- Miška nad delom ali pinom: osvetlitev in oblaček z imenom ter kratkim opisom.
- Klik: podrobnosti v desnem panelu (zavihki Funkcije, Električno, Koda, Povezano); povezani pini iste skupine (npr. SPI) se obrobijo.
- Iskanje: »SPI«, »A0«, »PWM«, »I²C« označi ujemajoče se pine in dele.
- Filtri kategorij.
- »Obrni ploščo«: 3D obrat med zgornjo in spodnjo stranjo.
- Povezava do pina ali dela (`#pin=D13`) za deljenje.
- Preklop jezika SL / EN brez ponovnega nalaganja.

**Nadgradnje**

- Primerjava z UNO R3: kateri pini so združljivi in kaj je novo.
- Signalne poti, kot jih opiše datasheet.
- Učni način za otroka: kviz (npr. »Kje je SPI?«) in vodeni ogled po korakih.
- Pomočnik projekta: otrok izbere senzor (npr. DHT22, ultrazvočni senzor), stran predlaga primerne pine in napetost.
- Izvoz pogleda v PNG ali PDF.

## Podatki in koordinate

Ena datoteka `board.json` opiše vse dele in pine obeh strani; koordinate so v enotah SVG plošče (plošča pokonci, 373 × 480 enot, USB-C zgoraj, izhodišče zgoraj levo).

**Primer zapisa** (vrednosti funkcij preveri v datasheetu)

```json
{
  "pins": [
    { "id": "D13", "header": "JDIGITAL", "side": "top", "x": 356.5, "y": 203.4,
      "category": "digital", "mcuPin": "<iz datasheeta>", "functions": ["<iz datasheeta>"],
      "voltage": 3.3, "tolerant5V": true, "group": "SPI",
      "text": { "sl": "…", "en": "…" } }
  ],
  "parts": [
    { "id": "qrb2210", "side": "top", "rect": [166, 197, 84, 87], "category": "mpu",
      "text": { "sl": "…", "en": "…" }, "datasheetPage": 0 }
  ]
}
```

**Deli na zgornji strani** (`rect` = x, y, širina, višina)

| Del | rect |
| --- | --- |
| USB-C | 243, −12, 54, 60 |
| LED ON | 215, 14, 13, 9 |
| Gumb POWER | 331, 20, 32, 36 |
| Wi-Fi / BT modul WCBN3536A | 39, 37, 115, 86 |
| ANX7625 | 197, 94, 26, 20 |
| JCTL (2 × 5, pini x 301,5 / 319,5, y 92,5 + 18·i) | 291, 82, 39, 93 |
| Tuljava 3R3 | 78, 166, 40, 34 |
| LPDDR4X (Micron) | 259, 190, 69, 101 |
| QRB2210 | 166, 197, 84, 87 |
| LED matrika 8 × 13 | 28, 218, 119, 197 |
| PM4125 | 236, 344, 58, 49 |
| RGB LED 1–4 (1–2 QRB, 3–4 STM) | x 293 + 12·k, y 416, 9 × 8 |
| JSPI (3 × 2) | 170, 436, 53, 36 |
| QWIIC | 78, 439, 43, 38 |
| Luknje za vijake | (17, 99), (356, 103), (53, 463), (249, 463) |

**Headerja na zgornji strani**

- JDIGITAL (desno, x 356,5): D21, D20, AREF, GND, D13 … D8 pri y = 131,8 + 17,9·i (i = 0–9); D7 … D0 pri y = 320,4 + 17,9·i (i = 0–7).
- JANALOG (levo, x 17,5): BOOT, IOREF, RESET, 3V3, 5V, GND, GND, VIN pri y = 196,2 + 18·i (i = 0–7); A0 … A5 pri y = 358,1 + 18·i (i = 0–5).

**Spodnja stran** je zrcalna slika (x' = 373 − x): JDIGITAL je levo pri x 16,5, JANALOG desno pri x 355,5.

| Del (spodaj) | rect |
| --- | --- |
| B2 JMEDIA (60-pin) | 45,5, 52, 287,5, 50 |
| B1 JMISC (60-pin) | 45,5, 388, 287,5, 50 |
| eMMC (Kingston) | 146, 288, 87, 82 |
| STM32U585 | 263, 282, 41, 41 |
| Kristala | 257, 349, 18, 21 in 290, 349, 18, 21 |
| Luknje za vijake | (356, 99), (17, 103), (320, 463), (124, 463) |

Pini B1 in B2: x = 50,3 + 9,58·⌊(n − 1) / 2⌋; sodi pini v zgornji vrsti, lihi v spodnji; pina 1 in 2 sta levo.

**Skupine pinov B1 / B2** (iz pin map v datasheetu)

| Konektor | Pini | Funkcija |
| --- | --- | --- |
| JMEDIA | 3–17 | MIPI-DSI0: takt + 4 linije |
| JMEDIA | 21–54 | MIPI-CSI0 in CSI1 |
| JMEDIA | 16, 18, 22, 24, 51, 53 | MCLK0/1 in CCI I²C |
| JMEDIA | 57, 59 / 58, 60 | VIN 7–24 V / +3V3 izhod |
| JMEDIA | 1–2, 7–8 … 55–56 | GND |
| JMISC | 1–25 | MCU 3,3 V: PSSI, SDMMC1, TRACE, I²C4, PE7/PE8, OPAMP1, MCO, CRS\_SYNC |
| JMISC | 28–42 | avdio (analogno) |
| JMISC | 37–52 | SoC GPIO 1,8 V |
| JMISC | 53–57, 59, 60 | 3V3, 5V\_SYS, 1V8, VCOIN, VBAT |
| JMISC | 26, 27, 35, 44, 58 | GND |

## Primeri kode iz Arduino App Lab

Zavihek Koda pri vsakem delu pokaže kratek izsek in povezavo na uradni primer iz Arduino App Lab, ne kode, napisane na novo.

- Vir primerov: uradni repozitorij [arduino/app-bricks-examples](https://github.com/arduino/app-bricks-examples/tree/main/examples) in pregled [Arduino App Lab](https://docs.arduino.cc/software/app-lab/).
- Aplikacija v App Lab združuje skico Arduino (MCU), program v Pythonu (Linux) in Bricks; zavihek Koda ločeno kaže del za MCU in del za Linux.
- Začetni primer za otroka je *Blink LED* ([vir](https://randomnerdtutorials.com/arduino-uno-q-getting-started/)), povezan z LED na plošči.
- QWIIC / Modulino: primer *Home Climate Monitoring* ([vir](https://www.qualcomm.com/developer/project/get-started-with-app-development-on-arduino-uno-q)).
- LED matrika: primer *Air Quality Monitoring*, ki na matriki riše vzorce ([vir](https://github.com/arduino/app-bricks-examples/tree/main/examples/air-quality-monitoring)).
- Za ostale dele nova seja poišče ustrezen primer v repozitoriju; če ga ni, zavihek Koda pri tem delu ostane skrit.
- Izseki so kratki (do \~15 vrstic) in vedno s povezavo na celoten primer.

## Faze in objava

Gradnja poteka v štirih fazah; vsaka se konča, ko je izpolnjeno njeno merilo, in stran je objavljena že po fazi 1.

&#91;embedded content: faze gradnje · 4 faze, merilo ob koncu vsake\]

Po vsaki fazi stran pregleda otrok; njegove pripombe gredo v naslednjo fazo.

**Objava na GitHub Pages**

1. Repozitorij je javen (Pages v zasebnih repozitorijih zahteva plačljiv paket GitHub).
2. Nova seja doda workflow `.github/workflows/deploy.yml` (build z Vite, nato `actions/deploy-pages`).
3. V nastavitvah repozitorija pod *Pages* izbereš vir *GitHub Actions*.
4. Stran je na naslovu `https://<uporabnik>.github.io/<ime-repozitorija>/`.

## Pravila točnosti

Stran je učno gradivo za otroka, zato mora biti vsak podatek preverljiv v datasheetu ali na fotografijah.

- Nobenih izmišljenih vrednosti: manjkajoč podatek ostane prazen in se v vmesniku ne prikaže.
- Vrednosti v primerih in žičnih prikazih (npr. MCU pin in funkcije pri D13) so samo za ponazoritev; prave vrednosti pridejo iz tabel pinov v datasheetu.
- Napetosti so izrecno označene: MCU pini 3,3 V, MPU pini 1,8 V. A0, A1 in D3 ne prenesejo 5 V; to se pri teh pinih vedno prikaže kot opozorilo.
- Okrasno PCB ožičenje in HUD elementi nikoli ne povezujejo pinov in ne smejo dajati vtisa električne povezave; povezovalne linije so samo med oznako in delom.
- Signalne poti prikazujejo samo povezave, ki jih datasheet opiše.
- Lokacije STM32U585 in eMMC na hrbtu so potrjene s fotografije spodnje strani.
- Besedila za otroka so preprosta, vendar ne smejo poenostaviti napačno (npr. »5 V uniči pin« namesto »ta pin ne prenese 5 V« ni dovoljeno).
