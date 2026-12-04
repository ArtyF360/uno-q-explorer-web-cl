<script lang="ts">
  import categories from '../../data/categories.json';
  import { t } from '../../i18n/index.svelte';

  /**
   * Barvni gumbi kategorij. V fazi 0 samo prikaz (onemogočeni); delovanje pride v fazi 2.
   * Besedilo je temno na svetlem ozadju, barva kategorije je v kvadratku: tako je kontrast vedno ≥ 4,5 : 1.
   */
  let { mode }: { mode: 'filters' | 'legend' } = $props();
</script>

<ul class="chips" class:legend={mode === 'legend'}>
  {#each categories.pinCategories as cat (cat.id)}
    <li class="chip-item">
      {#if mode === 'filters'}
        <button type="button" class="chip chip-cut-s" style:--chip={cat.color} disabled aria-pressed="true">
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
  .chip:disabled {
    cursor: not-allowed;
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
