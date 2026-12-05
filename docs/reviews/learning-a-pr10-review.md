# Neodvisni pregled PR #10 (Learning Architecture 2.0 · blok A) – odziv

- **Pregledovalec:** ChatGPT (neodvisni pregled, komentar v PR #10), 5. 12. 2026
- **Pregledani commit:** `f01e614` (osnova `main` @ `9d2468b`); brez P0
- **Odziv pripravil:** Claude Code, 5. 12. 2026
- **Veja:** `claude/upbeat-pasteur-fdd2pn`

Vsako ugotovitev sem preveril v kodi; popravka P2 imata test, ki brez popravka pade (preverjeno).

| ID           | Prioriteta | Status            | Kratko                                                                                          |
| ------------ | ---------- | ----------------- | ----------------------------------------------------------------------------------------------- |
| P1-SCOPE-001 | P1         | **ČAKA LASTNIKA** | Čip pina aktivira prekrivanje; desni zavihek prekrivanja ne konča – potrebna izrecna potrditev. |
| P2-UX-001    | P2         | **FIXED**         | Odgovor z izbiro med prekrivanjem kliče `ctx.claim()`: kviz spet upravlja ploščo.               |
| P2-A11Y-002  | P2         | **FIXED**         | Fokus po čipu, »Pokaži na plošči« in obeh »Nazaj na dejavnost« ne pade več na stran.            |

## P1-SCOPE-001 – vedenje pomočnika glede na potrjeni obseg · ČAKA LASTNIKA

**Strinjam se, da je to odločitev lastnika.** Issue #9 (odločitvi 2 in 3) določa: plošča samo na zahtevo »Pokaži na
plošči«; konec prekrivanja z gumbom, ob menjavi dejavnosti ali načina; »preveri tudi menjavo desnega zavihka«.
Izvedba (D-060) odstopa v dveh točkah:

1. **Čip pina** v pomočniku aktivira prekrivanje (pin izbere, odpre Podrobnosti). Razlog: čip je izrecna zahteva
   »pokaži ta pin«; prej sta bila pomočnik in Podrobnosti vidna hkrati, zdaj je potreben preklop zavihka.
2. **Menjava desnega zavihka** prekrivanja ne konča. Razlog: po čipu otrok bere Podrobnosti istega pina; konec bi
   izbiro takoj zamenjal s kontekstom dejavnosti. Gumb »Nazaj na dejavnost« je pod ploščo viden ne glede na zavihek.

Pregledovalec predlaga sprejem obstoječe izvedbe. Če je lastnik ne potrdi, je sprememba majhna (čip samo izbere pin
brez prekrivanja in/ali desni zavihek konča prekrivanje) in jo izvedem v tem PR-ju. Po odločitvi uskladim issue #9
in D-060.

## P2-UX-001 – odgovor z izbiro med prekrivanjem · FIXED

**Strinjam se.** `Quiz.chooseOption()` ni klical `ctx.claim()`, zato je bilo mogoče med prekrivanjem odgovoriti in
spremeniti točke, medtem ko je ploščo upravljal pomočnik. Zdaj veljaven odgovor (vprašanje še ni rešeno) najprej
konča prekrivanje, tako kot »Začni«, »Ponastavi«, »Pokaži odgovor« in »Naprej«.

**Test** (`workspace.spec.ts`, »a choice answer during the overlay …«): vprašanje z izbiro med prekrivanjem → lastnik
je spet kviz, gumba »Nazaj na dejavnost« ni, brez oznak pomočnika, odziv pravilen, točka šteje.

## P2-A11Y-002 – fokus ob dejanjih, ki skrijejo aktivni gumb · FIXED

**Strinjam se** (preverjeno v brskalniku: fokus je padel na `body`). Nova pomožna funkcija `focusAfterUpdate()` po
posodobitvi DOM premakne fokus na prvi viden element:

- čip pina (panel pomočnika se skrije) → zavihek Podrobnosti;
- »Pokaži na plošči« → »Nazaj na dejavnost« na istem mestu in obratno;
- »Nazaj na dejavnost« pod ploščo (gumb izgine) → zavihek dejavnosti, ki spet upravlja ploščo.

**Test:** isti test s tipkovnico (fokus + Enter) preveri vse štiri prehode fokusa.

## Preverjanje

`npm run verify` zelen – 98 unit, 83 functional e2e (+ 1); novi test 5 / 5 pri ponovitvah.
