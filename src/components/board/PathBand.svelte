<script lang="ts">
  import { i18n, t } from '../../i18n/index.svelte';
  import { board, pinCategoryColor } from '../../lib/board';
  import { fitBoard, select, ui } from '../../lib/ui.svelte';

  /**
   * Pas signalnih poti (prikaz B): izbira poti, ki jih opiše datasheet. Izbrana pot je vsebinska izbira
   * (D-052): plošča jo prikaže v celoti, razlaga, sodelujoči deli in vir so v panelu Podrobnosti.
   */
  function choose(id: string) {
    if (ui.selected?.kind === 'path' && ui.selected.id === id) {
      select(null);
      fitBoard();
    } else select({ kind: 'path', id });
  }
</script>

<div class="band" id="path-band" role="region" aria-label={t('paths.title')} data-testid="path-band">
  <div class="list" role="group" aria-label={t('paths.choose')}>
    {#each board.paths as p (p.id)}
      <button
        type="button"
        class="path-btn"
        style:--cat={pinCategoryColor(p.category)}
        aria-pressed={ui.path === p.id}
        data-path={p.id}
        onclick={() => choose(p.id)}
      >
        {p.label[i18n.lang]}
      </button>
    {/each}
  </div>
  {#if !ui.path}
    <p class="hint">{t('paths.hint')}</p>
  {/if}
</div>

<style>
  .band {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    padding: 0.375rem 0.5rem;
    background: linear-gradient(180deg, #ffffff, #e2edf5);
    box-shadow: inset 0 0 0 1px #b4c5d3;
    clip-path: polygon(
      0.5rem 0,
      100% 0,
      100% calc(100% - 0.5rem),
      calc(100% - 0.5rem) 100%,
      0 100%,
      0 0.5rem
    );
  }
  .list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  .path-btn {
    border: 0;
    padding: 0.1875rem 0.5rem;
    font: inherit;
    font-size: 0.6875rem;
    font-weight: 700;
    color: var(--text-heading);
    background: #ffffff;
    box-shadow:
      inset 0 0 0 1px #b4c5d3,
      inset 3px 0 0 var(--cat);
    cursor: pointer;
  }
  .path-btn[aria-pressed='true'] {
    box-shadow:
      inset 0 0 0 1px var(--focus),
      inset 3px 0 0 var(--cat),
      inset 0 -3px 0 var(--focus);
  }
  .hint {
    margin: 0;
    font-size: 0.75rem;
    line-height: 1.4;
    color: var(--text-muted);
    font-weight: 600;
  }
</style>
