<script lang="ts">
  import { t } from '../../i18n/index.svelte';
  import { ui } from '../../lib/ui.svelte';
  import DetailPanel from './DetailPanel.svelte';
  import ProjectHelper from './learn/ProjectHelper.svelte';

  /**
   * Desni stolpec (D-060). Raziskovanje in primerjava: samo Podrobnosti. Učni način: kontekstna pomoč z zavihkoma
   * Podrobnosti · Pomočnik projekta (vzorec ARIA tabs). Oba panela ostaneta nameščena, zato pomočnik ohrani izbire
   * v vseh načinih; menjava zavihka ne spremeni konteksta plošče (prekrivanje pomočnika ostane, dokler ga otrok
   * ne konča z »Nazaj na dejavnost« ali ne zamenja dejavnosti ali načina).
   */
  let { tabs }: { tabs: boolean } = $props();

  const ids = ['details', 'helper'] as const;
  type Tab = (typeof ids)[number];
  const active = $derived<Tab>(tabs ? ui.assistTab : 'details');
  const LABEL: Record<Tab, string> = { details: 'details.title', helper: 'learn.tab.helper' };

  function onKey(e: KeyboardEvent) {
    const i = ids.indexOf(active);
    let next = -1;
    if (e.key === 'ArrowRight') next = (i + 1) % ids.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + ids.length) % ids.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = ids.length - 1;
    if (next < 0) return;
    e.preventDefault();
    ui.assistTab = ids[next];
    document.getElementById(`assist-tab-${ids[next]}`)?.focus();
  }
</script>

{#if tabs}
  <div class="tabs" role="tablist" aria-label={t('assist.tabs')} data-testid="assist-tabs">
    {#each ids as id (id)}
      <button
        type="button"
        role="tab"
        id="assist-tab-{id}"
        class="tab"
        aria-selected={id === active}
        aria-controls="assist-panel-{id}"
        tabindex={id === active ? 0 : -1}
        onclick={() => (ui.assistTab = id)}
        onkeydown={onKey}
      >
        {t(LABEL[id])}
      </button>
    {/each}
  </div>
{/if}
<div
  class="pane"
  id="assist-panel-details"
  role={tabs ? 'tabpanel' : undefined}
  aria-labelledby={tabs ? 'assist-tab-details' : undefined}
  hidden={active !== 'details'}
>
  <DetailPanel />
</div>
<div
  class="pane mp-scroll"
  id="assist-panel-helper"
  role={tabs ? 'tabpanel' : undefined}
  aria-labelledby={tabs ? 'assist-tab-helper' : undefined}
  hidden={active !== 'helper'}
>
  <ProjectHelper />
</div>

<style>
  .pane {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .pane[hidden] {
    display: none;
  }
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.125rem;
    border-bottom: 1px solid #b4c5d3;
  }
  .tab {
    border: 0;
    padding: 0.3125rem 0.5rem;
    font: inherit;
    font-size: 0.75rem;
    font-weight: 800;
    color: var(--text-muted);
    background: transparent;
    cursor: pointer;
  }
  .tab[aria-selected='true'] {
    color: var(--text-heading);
    box-shadow: inset 0 -3px 0 var(--focus);
  }
</style>
