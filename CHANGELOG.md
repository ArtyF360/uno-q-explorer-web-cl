# Changelog

Oblika po [Keep a Changelog](https://keepachangelog.com/sl/1.1.0/); različice po fazah razvoja.

## [Unreleased]

## [0.1.0] – 2026-12-04 · Faza 0 · Ogrodje

### Dodano

- Ogrodje Svelte 5 + Vite + TypeScript; ESLint, Prettier, svelte-check, Vitest, Playwright z axe-core.
- Paleta iz predajnega opisa, HUD okvirji in naslovne vrstice s plakatov (v rem), lokalne pisave Montserrat in Inter.
- Postavitev s tremi stolpci po žičnem prikazu A: glava, filtri, Komponente, Interaktivna plošča, Podrobnosti,
  Legenda (zložljiva), Hitre specifikacije, vir podatkov.
- Ilustracija zgornje strani plošče (nespremenjen izvirni SVG) s HUD obročem.
- Preklop SL / EN brez ponovnega nalaganja.
- Testi: prevodi, paleta, nespremenjenost SVG; e2e delovanje, dostopnost (WCAG 2.1 AA), postavitev in posnetki
  pri 1280 × 720, 1920 × 1080, 2560 × 1440 in 3840 × 2160.
- GitHub Actions: CI za pull requeste, objava na GitHub Pages ob pushu na `main`.
- `scripts/check-dist.mjs`: build ne sme vsebovati referenčnega gradiva.
- Dokumentacija: `CLAUDE.md`, `docs/ROADMAP.md`, `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/KNOWN-ISSUES.md`.

### Spremenjeno

- Referenčno gradivo premaknjeno v `reference/` (z ohranjeno zgodovino).
