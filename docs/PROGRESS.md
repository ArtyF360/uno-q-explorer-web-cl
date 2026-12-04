# Napredek

## Faza 0 · Objava (4. 12. 2026)

- PR [#1](https://github.com/ArtyF360/uno-q-explorer-web-cl/pull/1) združen v `main` (merge commit `ee251d8`) po
  potrditvi uporabnika; obvezna preverjanja CI so bila zelena.
- **CI & Deploy na `main`:** oba joba uspešna (_Lint, check, test, build_ in _Deploy to GitHub Pages_).
- **Objavljena stran:** <https://artyf360.github.io/uno-q-explorer-web-cl/>
- **Preverjanje objavljene strani** (Playwright, Chromium, pri 1280 × 720, 1920 × 1080, 2560 × 1440, 3840 × 2160):
  HTTP 200; vseh 14 virov (HTML, CSS, JS, SVG, 9 pisav) vrne 200; konzola brez napak in opozoril; slika plošče
  naložena; pisave naložene lokalno; brez drsnikov; preklop SL / EN deluje.
- **Celoten e2e nabor proti objavljeni strani** (`BASE_URL=… npx playwright test`): 18 / 18, tudi vizualni posnetki –
  objavljeni build je enak testiranemu.
- **Vizualni testi v CI:** vseh 5 posnetkov odstopa za ~2 % pikslov (1280 × 720 SL 13 616 px, EN 13 284 px,
  1920 × 1080 21 725 px, 2560 × 1440 38 065 px, 3840 × 2160 podobno), enako pri vsakem ponovnem poskusu in na `main`.
  Ker isti testi v razvojnem okolju proti objavljeni strani uspejo, gre za razliko v izrisu na GitHub runnerju,
  ne za razliko v strani (KI-002).
- **Merilo faze 0 je izpolnjeno.**

## Faza 0 · Ogrodje – zaključena na veji (4. 12. 2026)

**Gradivo**

- Repozitorij usklajen z `main` (fast-forward, brez konfliktov); dodane datoteke: datasheet, obe fotografiji.
- Datasheet preverjen: _Arduino UNO Q User Manual_, SKU ABX00162-ABX00173, 44 strani, **revizija 16**
  (30. 10. 2026, »Added note about intended use«), noga »Modified: 19/11/2026« – ustreza predajnemu opisu.
- Fotografiji preverjeni proti SVG-jema in `rect` iz opisa (glej DECISIONS D-013).
- Referenčno gradivo premaknjeno v `reference/` z `git mv` (zgodovina ohranjena).

**Izdelano**

- Svelte 5 + Vite 8 + TypeScript; ESLint, Prettier, svelte-check, Vitest, Playwright 1.63 + axe-core.
- Paleta (`tokens.css`), HUD okvirji (`hud.css`, iz `hud-frames.css`), komponente `HudFrame`, `HudIcon`.
- Postavitev: glava (zavihki, iskalnik, SL / EN, Izvozi), vrstica filtrov, trije stolpci
  (Komponente · Interaktivna plošča · Podrobnosti + Legenda), pas hitrih specifikacij, vir podatkov v nogi.
- Ilustracija zgornje strani (nespremenjen SVG) s HUD obročem; tehnična mreža v ozadju.
- Preklop SL / EN brez ponovnega nalaganja, izbira se zapomni, `<html lang>` sledi jeziku.
- Funkcije kasnejših faz so vidne, a onemogočene (»Na voljo v fazi N«).
- Fluidno skaliranje (rem) za vse štiri ciljne ločljivosti; en zaslon brez drsnikov.
- CI & Deploy workflow (`.github/workflows/deploy.yml`); `scripts/check-dist.mjs` po vsakem buildu.

**Testi** (`npm run verify`)

- Unit (Vitest): 8 / 8 – prevodi (enaki ključi, neprazni, placeholderji), paleta = predajni opis, SVG = izvirnik.
- E2E functional: 13 / 13 – nalaganje brez napak, privzeto SL, preklop jezika brez reloada, legenda,
  onemogočene funkcije, tipkovnica, axe WCAG 2.1 AA (SL in EN), postavitev pri 4 ločljivostih.
- E2E visual: 5 / 5 – posnetki pri 1280 × 720 (SL, EN), 1920 × 1080, 2560 × 1440, 3840 × 2160 (SL).
- `check-dist`: 29 datotek v `dist/`, brez referenčnega gradiva.

**Merilo faze 0:** izpolnjeno ob objavi (glej »Faza 0 · Objava« zgoraj).
