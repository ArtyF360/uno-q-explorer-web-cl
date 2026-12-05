<script lang="ts">
  import { t } from '../../i18n/index.svelte';
  import { setPickListener, ui } from '../../lib/ui.svelte';
  import Quiz from './learn/Quiz.svelte';
  import Tour from './learn/Tour.svelte';
  import ProjectHelper from './learn/ProjectHelper.svelte';

  /** Učni način: zavihki Kviz · Vodeni ogled · Pomočnik projekta (vzorec ARIA tabs kot v Podrobnostih). */
  const tabs = ['quiz', 'tour', 'helper'] as const;
  type Tab = (typeof tabs)[number];
  let active = $state<Tab>('quiz');

  function choose(tab: Tab) {
    if (tab === active) return;
    active = tab;
    ui.marks = {};
    setPickListener(null);
  }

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
  <div
    class="panel mp-scroll"
    role="tabpanel"
    id="learn-panel-{active}"
    aria-labelledby="learn-tab-{active}"
    tabindex="-1"
  >
    {#if active === 'quiz'}
      <Quiz />
    {:else if active === 'tour'}
      <Tour />
    {:else}
      <ProjectHelper />
    {/if}
  </div>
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
