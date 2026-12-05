<script lang="ts">
  import { t } from '../../i18n/index.svelte';
  import type { Activity } from '../../lib/owner';
  import { setLearnTab, ui } from '../../lib/ui.svelte';
  import Quiz from './learn/Quiz.svelte';
  import Tour from './learn/Tour.svelte';

  /**
   * Učni način: dejavnosti Kviz · Vodeni ogled (vzorec ARIA tabs kot v Podrobnostih). Obe ostaneta nameščeni,
   * zato menjava zavihka stanja ne izgubi (KI-029); kontekst plošče prevzame izbrana dejavnost (D-060).
   * Pomočnik projekta je v desnem stolpcu (kontekstna pomoč).
   */
  const tabs: Activity[] = ['quiz', 'tour'];
  const active = $derived(ui.learnTab);
  const choose = (tab: Activity) => setLearnTab(tab);

  function onKey(e: KeyboardEvent) {
    const i = tabs.indexOf(active);
    let next = -1;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    choose(tabs[next]);
    document.getElementById(`learn-tab-${tabs[next]}`)?.focus();
  }
</script>

<div class="learn" data-testid="learn-panel">
  <div class="tabs" role="tablist" aria-label={t('learn.tabs')}>
    {#each tabs as tab (tab)}
      <button
        type="button"
        role="tab"
        id="learn-tab-{tab}"
        class="tab"
        aria-selected={tab === active}
        aria-controls="learn-panel-{tab}"
        tabindex={tab === active ? 0 : -1}
        onclick={() => choose(tab)}
        onkeydown={onKey}
      >
        {t(`learn.tab.${tab}`)}
      </button>
    {/each}
  </div>
  {#each tabs as tab (tab)}
    <div
      class="panel mp-scroll"
      role="tabpanel"
      id="learn-panel-{tab}"
      aria-labelledby="learn-tab-{tab}"
      tabindex="-1"
      hidden={tab !== active}
    >
      {#if tab === 'quiz'}<Quiz />{:else}<Tour />{/if}
    </div>
  {/each}
</div>

<style>
  .learn {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-height: 0;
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
