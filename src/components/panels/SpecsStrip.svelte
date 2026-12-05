<script lang="ts">
  import { i18n, t } from '../../i18n/index.svelte';
  import { board, datasheetUrl } from '../../lib/board';

  /** Spodnji pas: hitre specifikacije in primerjava različic (datasheet 2.1, 2.2, str. 6–16). */
  const specs = board.specs;
  const rev = board.meta.datasheet.revision;
</script>

<div class="strip" data-testid="specs">
  <dl class="items">
    {#each specs.items as item (item.label.en)}
      <div class="item">
        <dt>{item.label[i18n.lang]}</dt>
        <dd>
          {item.value[i18n.lang]}
          <a
            class="pg"
            href={datasheetUrl(item.page)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('details.datasheetAria', { page: item.page, rev })}
          >
            {t('specs.page', { page: item.page })}
          </a>
        </dd>
      </div>
    {/each}
  </dl>
  <div class="variants">
    <span class="vlabel" id="variants-label">{t('specs.variants')}</span>
    <table data-testid="variants" aria-labelledby="variants-label">
      <thead>
        <tr>
          <th scope="col">{t('specs.sku')}</th><th scope="col">{t('specs.ram')}</th><th scope="col">
            {t('specs.storage')}
          </th>
        </tr>
      </thead>
      <tbody>
        {#each specs.variants as v (v.sku)}
          <tr><th scope="row">{v.sku}</th><td>{v.ram[i18n.lang]}</td><td>{v.storage[i18n.lang]}</td></tr>
        {/each}
      </tbody>
    </table>
    <p class="vnote">
      {specs.variantNote[i18n.lang]}
      <a
        class="pg"
        href={datasheetUrl(specs.variantNotePage)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('details.datasheetAria', { page: specs.variantNotePage, rev })}
      >
        {t('specs.page', { page: specs.variantNotePage })}
      </a>
    </p>
  </div>
</div>

<style>
  .strip {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 1rem;
    align-items: start;
  }
  .items {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.25rem 0.75rem;
    margin: 0;
  }
  .item {
    padding: 0.125rem 0 0.125rem 0.5rem;
    box-shadow: inset 3px 0 0 var(--cat-analog);
  }
  dt {
    font-size: 0.625rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-muted);
  }
  dd {
    margin: 0;
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-heading);
  }
  .pg {
    font-size: 0.625rem;
    font-weight: 700;
    color: var(--focus);
    white-space: nowrap;
  }
  .variants {
    display: flex;
    gap: 0.75rem;
    align-items: center;
  }
  table {
    border-collapse: collapse;
    font-size: 0.75rem;
  }
  .vlabel {
    font-size: 0.625rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-muted);
  }
  th,
  td {
    padding: 0.0625rem 0.5rem;
    text-align: left;
    color: var(--text-heading);
  }
  thead th {
    font-size: 0.625rem;
    font-weight: 800;
    color: var(--text-muted);
  }
  tbody tr:nth-child(odd) {
    background: var(--zebra-a);
  }
  tbody tr:nth-child(even) {
    background: var(--zebra-b);
  }
  tbody th {
    font-weight: 800;
  }
  td {
    font-weight: 700;
  }
  .vnote {
    margin: 0;
    max-width: 14rem;
    font-size: 0.6875rem;
    line-height: 1.35;
    color: var(--text-body);
  }
</style>
