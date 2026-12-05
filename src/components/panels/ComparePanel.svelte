<script lang="ts">
  import { i18n, t } from '../../i18n/index.svelte';
  import { board, datasheetUrl, members, r3Url } from '../../lib/board';
  import type { CompareItem, MarkTone } from '../../lib/types';
  import { boardContext, fitBoard, markAll, select, ui } from '../../lib/ui.svelte';

  /**
   * Primerjava z UNO R3 (D-047): samo to, kar datasheet UNO Q pove o združljivosti z UNO. Brez izbrane
   * vrstice so na plošči označeni vsi deli (zeleno združljivo, vijolično dodatno). Izbrana vrstica je
   * vsebinska izbira (D-052): označi in v celoti prikaže samo svoje elemente, Podrobnosti jo razložijo.
   */
  const TONE: Record<string, string> = { ok: '#1fa47a', warn: '#e9a93a', new: '#8a5cd6' };
  const active = $derived(ui.selected?.kind === 'compare' ? ui.selected.id : null);
  // Oznake primerjave postavi samo lastnik `compare` (način primerjave, D-060).
  const ctx = boardContext('compare');

  $effect(() => {
    if (ui.mode !== 'compare') return;
    let marks: Record<string, MarkTone> = {};
    for (const g of board.compare.groups)
      for (const it of g.items)
        if (active ? it.id === active : g.tone !== 'warn')
          marks = { ...marks, ...markAll(members({ kind: 'compare', id: it.id }), g.tone) };
    ctx.marks(marks);
  });

  function choose(it: CompareItem) {
    if (active === it.id) {
      select(null);
      fitBoard();
    } else select({ kind: 'compare', id: it.id });
  }
</script>

<div class="mp mp-scroll" data-testid="compare-panel">
  <p class="mp-muted">{t('compare.intro')}</p>
  {#snippet pageLinks(pages: number[], r3: boolean, cls = 'ref')}
    {#each pages as page (page)}
      <a
        class={cls}
        href={r3 ? r3Url(page) : datasheetUrl(page)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={r3
          ? t('compare.r3PageAria', { page, sku: board.compare.r3.sku })
          : t('compare.pageAria', { page, rev: board.meta.datasheet.revision })}
      >
        {t(r3 ? 'compare.r3Page' : 'compare.page', { page })} ↗
      </a>
    {/each}
  {/snippet}
  <h3 class="mp-head">{t('compare.table')}</h3>
  <dl class="spec" data-testid="compare-table">
    {#each board.compare.table as row (row.id)}
      <div class="spec-row" data-row={row.id}>
        <dt>{row.label[i18n.lang]}</dt>
        <dd>
          <span class="who">{t('compare.q')}</span>
          <span>{row.q.value[i18n.lang]} {@render pageLinks(row.q.pages, false)}</span>
        </dd>
        <dd>
          <span class="who">{t('compare.r3')}</span>
          <span>{row.r3.value[i18n.lang]} {@render pageLinks(row.r3.pages, true)}</span>
        </dd>
      </div>
    {/each}
  </dl>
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
          {@render pageLinks([it.page], false, 'page')}
          {#if it.r3}
            <p class="r3" data-r3={it.id}>
              <span class="who">{t('compare.r3')}:</span>
              {it.r3.text[i18n.lang]}
              {@render pageLinks([it.r3.page], true)}
            </p>
          {/if}
        </li>
      {/each}
    </ul>
  {/each}
  <p class="mp-muted source" data-testid="r3-source">
    {t('compare.r3Source', {
      title: board.compare.r3.title,
      sku: board.compare.r3.sku,
      license: board.compare.r3.license,
    })}
    <a href={board.compare.r3.url} target="_blank" rel="noopener noreferrer">{board.compare.r3.sku} ↗</a>
  </p>
  {#if active}
    <div class="mp-actions">
      <button
        type="button"
        class="mp-btn secondary"
        onclick={() => {
          select(null);
          fitBoard();
        }}
      >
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
  .ref {
    margin-left: 0.25rem;
    font-size: 0.6875rem;
    white-space: nowrap;
  }
  .spec {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    margin: 0;
  }
  .spec-row {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    padding-bottom: 0.375rem;
    border-bottom: 1px solid #d5e0ea;
  }
  .spec dt {
    font-weight: 800;
    color: var(--text-heading);
  }
  .spec dd {
    display: flex;
    gap: 0.375rem;
    margin: 0;
  }
  .who {
    flex: none;
    min-width: 3.25rem;
    font-weight: 700;
    color: var(--text-muted);
  }
  .r3 {
    margin: 0.25rem 0 0;
    padding-left: 0.5rem;
    border-left: 3px solid #b4c5d3;
  }
  .r3 .who {
    min-width: 0;
  }
  .source {
    margin-top: 0.5rem;
  }
</style>
