<script lang="ts">
  import categories from '../../data/categories.json';
  import { t } from '../../i18n/index.svelte';
  import { ui } from '../../lib/ui.svelte';

  /**
   * Barvni gumbi kategorij (filtri) ali legenda. Izklopljena kategorija posivi svoje pine na plošči.
   * Besedilo je temno na svetlem ozadju, barva kategorije je v kvadratku: tako je kontrast vedno ≥ 4,5 : 1.
   */
  let { mode }: { mode: 'filters' | 'legend' } = $props();

  function toggle(id: string) {
    ui.hidden = ui.hidden.includes(id) ? ui.hidden.filter((c) => c !== id) : [...ui.hidden, id];
  }
</script>

<ul class="chips" class:legend={mode === 'legend'}>
  {#each categories.pinCategories as cat (cat.id)}
    <li class="chip-item">
      {#if mode === 'filters'}
        <button
          type="button"
          class="chip chip-cut-s"
          style:--chip={cat.color}
          aria-pressed={!ui.hidden.includes(cat.id)}
          title={t(`categories.${cat.id}.name`)}
          data-category={cat.id}
          onclick={() => toggle(cat.id)}
        >
          <span class="swatch" aria-hidden="true"></span>
          {t(`categories.${cat.id}.short`)}
        </button>
      {:else}
        <span class="legend-row" style:--chip={cat.color}>
          <span class="swatch" aria-hidden="true"></span>
          {t(`categories.${cat.id}.name`)}
        </span>
      {/if}
    </li>
  {/each}
  {#if mode === 'filters' && ui.hidden.length}
    <li class="chip-item">
      <button
        type="button"
        class="chip reset chip-cut-s"
        data-testid="filters-reset"
        onclick={() => (ui.hidden = [])}
      >
        {t('filters.all')}
      </button>
    </li>
  {/if}
</ul>

<style>
  .chips {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }
  .chips.legend {
    flex-direction: column;
    gap: 0;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 0.4375rem;
    border: 0;
    padding: 0.3125rem 0.625rem;
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-heading);
    background: #ffffff;
    box-shadow:
      inset 0 0 0 1px #b4c5d3,
      inset 0 -3px 0 var(--chip);
  }
  .chip {
    cursor: pointer;
  }
  .chip[aria-pressed='false'] {
    color: var(--text-muted);
    background: #e9eef2;
    box-shadow:
      inset 0 0 0 1px #c9d4dd,
      inset 0 -3px 0 #b8c3cc;
    text-decoration: line-through;
  }
  .chip[aria-pressed='false'] .swatch {
    background: #b8c3cc;
  }
  .chip.reset {
    box-shadow: inset 0 0 0 1px var(--focus);
  }
  /* Izmenične vrstice s 3 px črto v barvi kategorije (kot .zb s plakatov). */
  .legend-row {
    display: flex;
    align-items: center;
    gap: 0.4375rem;
    width: 100%;
    padding: 0.3125rem 0.625rem 0.3125rem 0.75rem;
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-heading);
    background: var(--zebra-b);
    box-shadow: inset 3px 0 0 var(--chip);
    clip-path: polygon(5px 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%, 0 5px);
  }
  .chip-item:nth-child(odd) .legend-row {
    background: var(--zebra-a);
  }
  .swatch {
    flex: none;
    width: 0.75rem;
    height: 0.75rem;
    background: var(--chip);
    clip-path: polygon(3px 0, 100% 0, 100% calc(100% - 3px), calc(100% - 3px) 100%, 0 100%, 0 3px);
  }
</style>
