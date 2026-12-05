# UNO Q Explorer

Interaktivna spletna stran, na kateri otrok raziskuje ploščo **Arduino UNO Q**: klikne del ali pin in dobi
preprosto razlago, tehnične podatke in primer kode. Besedila so v slovenščini in angleščini.

Vsi tehnični podatki prihajajo iz _Arduino UNO Q User Manual_ (SKU ABX00162 / ABX00173, revizija 16).

## Funkcije (v1.0)

- Zgornja in spodnja stran plošče s 3D obratom; vsi pini in deli so klikljivi in dosegljivi s tipkovnico.
- Podrobnosti z zavihki Funkcije · Električno · Koda · Povezano, opozorila o napetosti (3,3 V / 1,8 V / 5 V).
- Iskanje (SPI, A0, PWM, I²C …), filtri kategorij, signalne poti iz datasheeta, primeri kode Arduino App Lab.
- Primerjava z UNO R3, učni način (kviz, vodeni ogled) in pomočnik projekta; delovni prostor se prilagodi načinu
  (raziskovanje: Komponente · plošča · Podrobnosti, učni način: plošča · učni panel · Podrobnosti).
- Povezava na pogled (`#pin=D13`, `#view=learn`), izvoz PNG in PDF, preklop SL / EN.

## Razvoj

Potrebuješ Node.js 22 (glej `.nvmrc`).

```bash
npm install
npm run dev        # razvojni strežnik na http://localhost:5173/uno-q-explorer-web-cl/
npm run verify     # lint, svelte-check, unit testi, build, funkcionalni e2e testi
```

Za e2e teste na svojem računalniku najprej namesti brskalnik: `npx playwright install chromium`.

## Struktura

- `src/` – aplikacija (Svelte 5 + Vite + TypeScript)
- `reference/` – izvorno gradivo (predajni opis, datasheeta UNO Q in UNO R3, fotografiji, izvirna SVG-ja); ni del
  objavljene strani. Datasheeta sta nespremenjeni kopiji dokumentacije Arduino S.r.l. pod licenco CC BY-SA 4.0
  ([navedba avtorja in licence](reference/datasheet/LICENSE.md)).
- `tests/` – unit (Vitest) in e2e (Playwright) testi
- `docs/` – [roadmap](docs/ROADMAP.md), [napredek](docs/PROGRESS.md), [odločitve](docs/DECISIONS.md),
  [znane težave](docs/KNOWN-ISSUES.md)

## Objava

Ob vsakem pushu na `main` GitHub Actions zgradi stran in jo objavi na GitHub Pages
(`https://artyf360.github.io/uno-q-explorer-web-cl/`). V nastavitvah repozitorija mora biti pod _Pages_
izbran vir _GitHub Actions_.
