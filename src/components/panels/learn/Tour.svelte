<script lang="ts">
  import { i18n, t } from '../../../i18n/index.svelte';
  import { board, homeSide, partById, pinById } from '../../../lib/board';
  import { boardContext, markAll, registerOwner } from '../../../lib/ui.svelte';

  /**
   * Vodeni ogled: koraki iz `board.json` (`tour`), besedilo je opis dela ali pina iz datasheeta.
   * Korak izbere in označi del (po potrebi obrne ploščo in ga zmerno približa); podrobnosti so v desnem panelu.
   * Ploščo spreminja samo prek konteksta lastnika `tour` (D-060).
   */
  const ctx = boardContext('tour');
  let step = $state(-1);
  const steps = board.tour;
  const done = $derived(step >= steps.length);
  const cur = $derived(step >= 0 && !done ? steps[step] : null);
  const item = $derived(cur ? (cur.kind === 'part' ? partById.get(cur.id) : pinById.get(cur.id)) : undefined);
  const label = $derived(item ? (typeof item.label === 'string' ? item.label : item.label[i18n.lang]) : '');

  function show(n: number) {
    const s = board.tour[n];
    if (!s) return ctx.clear();
    // Korak je izbira od drugod: plošča se po potrebi obrne in del zmerno približa (D-052).
    ctx.select(s);
    ctx.marks(markAll([s], 'hint'));
  }

  function go(n: number) {
    ctx.claim();
    step = n;
    show(n);
  }

  /** Ponastavitev samo te dejavnosti: ogled se vrne na začetek. */
  function reset() {
    ctx.claim();
    step = -1;
    ctx.clear();
  }

  // Ko ogled spet postane lastnik (vrnitev v učni način, menjava zavihka, konec prekrivanja; D-057, D-060),
  // nadaljuje pri istem koraku: korak je spet izbran in označen.
  $effect(() =>
    registerOwner('tour', {
      restore: () => {
        if (cur) show(step);
      },
    }),
  );
</script>

<div class="mp" data-testid="tour">
  {#if step < 0 || done}
    <p class="mp-muted">{done ? t('learn.tour.done') : t('learn.tour.intro')}</p>
    <div class="mp-actions">
      <button type="button" class="mp-btn" data-testid="tour-start" onclick={() => go(0)}>
        {done ? t('learn.tour.restart') : t('learn.tour.start')}
      </button>
    </div>
  {:else if cur && item}
    <p class="mp-muted" data-testid="tour-step">
      {t('learn.tour.step', { n: step + 1, total: steps.length })}
    </p>
    <p class="mp-question" data-testid="tour-title">{label}</p>
    <p>{item.text[i18n.lang]}</p>
    {#if homeSide(cur) === 'bottom'}
      <p class="mp-note">{t('learn.tour.bottom')}</p>
    {/if}
    <div class="mp-actions">
      <button type="button" class="mp-btn secondary" disabled={step === 0} onclick={() => go(step - 1)}>
        {t('learn.tour.prev')}
      </button>
      <button type="button" class="mp-btn" data-testid="tour-next" onclick={() => go(step + 1)}>
        {step + 1 === steps.length ? t('learn.tour.end') : t('learn.tour.next')}
      </button>
      <button type="button" class="mp-btn secondary" data-testid="tour-reset" onclick={reset}>
        {t('learn.reset')}
      </button>
    </div>
  {/if}
</div>
