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
- Posnetki so ustvarjeni v razvojnem okolju (Linux); v CI je vizualni korak informativen (ne ustavi objave),
  ob razliki se poročilo naloži kot artefakt.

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
