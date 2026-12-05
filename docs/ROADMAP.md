# Roadmap

Faze in merila dokončanja so potrjena (4. 12. 2026). Vsaka faza se konča, ko je izpolnjeno njeno merilo;
po vsaki fazi stran pregleda otrok, pripombe gredo v naslednjo fazo.

Od 5. 12. 2026 velja strategija Lean AI Development (D-036): fazi 2 in 3 sta en sklop z enim PR-jem in enim
neodvisnim pregledom; nato faza 4 in končna izdaja. Neblokirajoče izboljšave (P2 / P3) so v `KNOWN-ISSUES.md`.

| Faza                  | Vsebina                                                                                                                                                                                                                                                                                                     | Merilo dokončanja                                                                                                                               | Stanje                                |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| **0 · Ogrodje**       | Svelte 5 + Vite + TS, ESLint, Prettier, svelte-check, Vitest, Playwright, HUD slog in paleta, postavitev s tremi stolpci, preklop SL / EN, CI in deploy workflow                                                                                                                                            | Postavitev s tremi stolpci in HUD okvirji je objavljena na GitHub Pages, CI je zelen                                                            | ✅ zaključena, objavljena 4. 12. 2026 |
| **1 · Zgornja stran** | `board.json` za zgornjo stran (pini JDIGITAL, JANALOG, JCTL, JSPI, QWIIC; deli), plast Hotspots, oblački ob miški, seznam komponent (klik približa del), panel podrobnosti z zavihki Funkcije, Električno, Povezano; obroba povezanih pinov iste skupine; opozorila 3,3 V / 1,8 V / 5 V; oznake pinov, zoom | Vsi pini in deli zgornje strani so klikljivi in dosegljivi s tipkovnico, podatki iz datasheeta, testi podatkov zeleni, otrok je stran pregledal | ✅ zaključena, objavljena 5. 12. 2026 |
| **2 · Raziskovanje**  | Filtri kategorij, iskanje (SPI, A0, PWM, I²C), spodnja stran z B1 JMISC in B2 JMEDIA, 3D obrat, legenda, spodnji pas specifikacij in primerjava 2 GB / 16 GB in 4 GB / 32 GB                                                                                                                                | Obe strani sta popolni, iskanje in filtri delujejo na obeh                                                                                      | ✅ objavljena 5. 12. 2026             |
| **3 · Deljenje**      | Stanje v URL (`#pin=D13`, `#part=…`, `#side=bottom`), zavihek Koda (App Lab primeri), signalne poti iz datasheeta, izvoz PNG / PDF                                                                                                                                                                          | Povezava odpre pravi pin; vsak izsek ima vir; brez primera je zavihek skrit                                                                     | ✅ objavljena 5. 12. 2026             |
| **4 · Učenje**        | Primerjava z UNO R3, učni način (kviz, vodeni ogled), pomočnik projekta                                                                                                                                                                                                                                     | Vse štiri funkcije delujejo v obeh jezikih                                                                                                      | 🔄 kandidat v1.0, PR v pregledu       |

## Sinhronizacija ilustracije in plasti Hotspots (zahteva uporabnika, 4. 12. 2026)

Plast Hotspots se mora z ilustracijo pokrivati natančno v vseh stanjih, kar preverjajo Playwright testi:

- **povečava (zoom):** obe plasti v istem transformiranem vsebniku; test primerja zaslonske koordinate izbranih
  pinov (npr. D13, A0, JCTL) z njihovim mestom na ilustraciji pri več stopnjah povečave in po premiku;
- **sprememba velikosti okna:** test spreminja velikost med 1280 × 720 in 3840 × 2160 ter preveri, da so vroče
  točke na istih relativnih mestih slike (odstopanje < 1 px v enotah zaslona);
- **obrat plošče (faza 2):** po 3D obratu sta aktivni ilustracija in plast iste strani; zrcaljene koordinate
  (x' = 373 − x) se ujemajo s spodnjo ilustracijo; med animacijo plast ni klikljiva;
- vizualni posnetki z vklopljenimi obrobami vročih točk za hitro opazno neskladje.

## Priprava za pomočnika projekta (faza 4, iz pregleda PR #4)

Pomočnik bo predlagal pine in napetost za izbran senzor, zato potrebuje strojno berljive podatke, ne besedil:

- že v fazi 1: `domain` (3,3 V / 1,8 V), `tolerant5V`, `groups` (vodila), `supply` (smer, vhodne meje, izhodna
  napetost; D-034);
- v fazi 2 enako za B1 JMISC in B2 JMEDIA;
- v fazi 4: zmožnosti pinov kot naštevni tipi (`adc`, `dac`, `pwm`, `i2c`, `spi`, `uart`, `can`) iz obstoječih funkcij
  in pravila izbire (npr. senzor 5 V → samo pini z `tolerant5V = input`, sicer pretvornik nivojev). Brez vrednosti, ki
  jih datasheet ne navaja (npr. izhodni tok pinov).

## Learning Architecture 2.0 (issue #9)

Učni način kot aktivno učno okolje (razumevanje → raziskovanje → poskus → odziv → popravek → uporaba). Vsak blok
posebej potrdi lastnik; en PR in en neodvisni pregled na blok (D-036, D-059).

- **Blok A · Arhitektura** – 🔄 izveden na veji, PR v pregledu (D-060): lastništvo konteksta plošče, ohranjanje
  stanja dejavnosti, pomočnik projekta v desnem stolpcu, regresijski testi; brez nove učne vsebine.
- **Blok B · Kviz kot učenje** – čaka potrditev: razlage pravilnih in napačnih odgovorov, postopni namigi, napačne
  predstave, SL / EN. Vsaka razlaga s stranjo datasheeta (D-059, točka 1); točkovanje samo s posebno potrditvijo.
  Nizko tvegan začetek: razlaga napačnega klika iz obstoječih podatkov dela ali pina.
- **Blok C · Vodeni ogled in pomočnik 2.0** – čaka potrditev: cilj, opazovalna naloga in vprašanje za razmislek pri
  korakih, razširjene poti odločanja, refleksija; brez modelov senzorjev brez vira (KI-023).
- **Blok D · Validacija** – čaka potrditev: pregled otroka, dostopnost, regresija, vizualni posnetki učnega načina,
  pripravljenost na izdajo (tudi KI-031).

## Vedno (vsaka faza)

- `npm run verify` zelen; postavitev preverjena pri 1280 × 720, 1920 × 1080, 2560 × 1440, 3840 × 2160.
- Brez napak axe (WCAG 2.1 AA), kontrast ≥ 4,5 : 1, tipkovnica.
- `dist/` brez referenčnega gradiva.
- Dokumentacija posodobljena ob koncu sklopa, en pull request; združitev v `main` samo s potrditvijo.
