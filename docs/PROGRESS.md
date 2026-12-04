# Napredek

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

**Odprto za merilo faze 0:** objava na GitHub Pages – po združitvi v `main` (vaša potrditev) in vklopu
Pages → Source: _GitHub Actions_.
