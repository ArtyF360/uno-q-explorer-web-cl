<script lang="ts">
  import { i18n, t } from '../../i18n/index.svelte';
  import { board, datasheetUrl } from '../../lib/board';
  import type { CompareItem, MarkTone, Selection } from '../../lib/types';
  import { markAll, select, showSide, ui } from '../../lib/ui.svelte';

  /**
   * Primerjava z UNO R3 (D-047): samo to, kar datasheet UNO Q pove o združljivosti z UNO. Brez izbrane
   * vrstice so na plošči označeni vsi deli (zeleno združljivo, vijolično dodatno); izbrana vrstica
   * označi samo svoje pine in dele.
   */
  const TONE: Record<string, string> = { ok: '#1fa47a', warn: '#e9a93a', new: '#8a5cd6' };
  let active = $state<string | null>(null);

  const sels = (it: CompareItem): Selection[] => [
    ...it.parts.map((id) => ({ kind: 'part' as const, id })),
    ...it.pins.map((id) => ({ kind: 'pin' as const, id })),
  ];

  $effect(() => {
    if (ui.mode !== 'compare') return;
    let marks: Record<string, MarkTone> = {};
    for (const g of board.compare.groups)
      for (const it of g.items)
        if (active ? it.id === active : g.tone !== 'warn') marks = { ...marks, ...markAll(sels(it), g.tone) };
    ui.marks = marks;
  });

  function choose(it: CompareItem) {
    active = active === it.id ? null : it.id;
    if (active !== it.id) return;
    const first = sels(it)[0];
    if (!first) return;
    showSide(it.id === 'bottom' ? 'bottom' : 'top');
    select(first);
  }
</script>

<div class="mp mp-scroll" data-testid="compare-panel">
  <p class="mp-muted">{t('compare.intro')}</p>
  {#each board.compare.groups as g (g.id)}
    <h3 class="mp-head" style:--tone={TONE[g.tone]}>
      <span class="mp-swatch" aria-hidden="true"></span>{t(`compare.groups.${g.id}`)}
    </h3>
    <ul class="mp-list" data-group={g.id}>
      {#each g.items as it (it.id)}
        <li>
          <button
            type="button"
            class="mp-row"
            style:--tone={TONE[g.tone]}
            aria-pressed={active === it.id}
            data-compare={it.id}
            onclick={() => choose(it)}
          >
            <strong>{it.label[i18n.lang]}</strong>
            {it.text[i18n.lang]}
          </button>
          <a
            class="page"
            href={datasheetUrl(it.page)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('compare.pageAria', { page: it.page, rev: board.meta.datasheet.revision })}
          >
            {t('compare.page', { page: it.page })} ↗
          </a>
        </li>
      {/each}
    </ul>
  {/each}
  {#if active}
    <div class="mp-actions">
      <button type="button" class="mp-btn secondary" onclick={() => (active = null)}>
        {t('compare.showAll')}
      </button>
    </div>
  {/if}
</div>

<style>
  li {
    position: relative;
  }
  .page {
    position: absolute;
    top: 0.3125rem;
    right: 0.5rem;
    font-size: 0.625rem;
  }
  li :global(.mp-row strong) {
    padding-right: 3rem;
  }
</style>
