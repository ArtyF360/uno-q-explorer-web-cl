<script lang="ts">
  import { i18n, setLang, t, LANGS } from '../../i18n/index.svelte';
  import type { Side } from '../../lib/types';
  import { showSide, ui } from '../../lib/ui.svelte';
  import ExportMenu from './ExportMenu.svelte';
  import Search from './Search.svelte';

  type View = { key: string; side: Side | null; phase: number | null };
  // Zavihki iz predajnega opisa; phase = faza, v kateri zavihek začne delovati (null = deluje).
  const views: View[] = [
    { key: 'nav.top', side: 'top', phase: null },
    { key: 'nav.bottom', side: 'bottom', phase: null },
    { key: 'nav.compare', side: null, phase: 4 },
    { key: 'nav.learn', side: null, phase: 4 },
  ];
</script>

<header class="header">
  <div class="brand">
    <h1 class="title">{t('app.title')}</h1>
    <p class="tagline">{t('app.tagline')}</p>
  </div>

  <nav class="views" aria-label={t('nav.label')}>
    {#each views as view (view.key)}
      {@const active = view.side === ui.side}
      <button
        type="button"
        class="view chip-cut-s"
        class:active
        aria-current={active ? 'page' : undefined}
        disabled={view.phase !== null}
        title={view.phase !== null ? t('common.comingSoon', { phase: view.phase }) : undefined}
        data-testid="view-{view.key.slice(4)}"
        onclick={() => view.side && showSide(view.side)}
      >
        {t(view.key)}
      </button>
    {/each}
  </nav>

  <div class="tools">
    <Search />

    <div class="lang" role="group" aria-label={t('lang.label')}>
      {#each LANGS as lang (lang)}
        <button
          type="button"
          class="lang-btn"
          aria-pressed={i18n.lang === lang}
          aria-label={t(`lang.${lang}Name`)}
          {lang}
          onclick={() => setLang(lang)}
        >
          {t(`lang.${lang}`)}
        </button>
      {/each}
    </div>

    <ExportMenu />
  </div>
</header>

<style>
  .header {
    display: flex;
    align-items: center;
    gap: 1.5rem;
    min-height: 3.5rem;
    padding: 0.5rem 1rem;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(226, 237, 245, 0.92));
    border: 1px solid var(--metal-light);
    border-bottom: 3px solid var(--metal-dark);
    clip-path: polygon(1rem 0, 100% 0, 100% calc(100% - 1rem), calc(100% - 1rem) 100%, 0 100%, 0 1rem);
  }
  .brand {
    display: flex;
    flex-direction: column;
    flex: none;
  }
  .title {
    font-weight: 800;
    font-size: 1.375rem;
    line-height: 1.1;
    letter-spacing: 0.01em;
  }
  .tagline {
    margin: 0;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--text-muted);
  }
  .views {
    display: flex;
    gap: 0.375rem;
    flex: 1;
    min-width: 0;
  }
  .view {
    border: 0;
    padding: 0.5rem 0.875rem;
    font-weight: 700;
    font-size: 0.8125rem;
    cursor: pointer;
    background: linear-gradient(180deg, #ffffff, #dfe9f1);
    box-shadow: inset 0 0 0 1px #9cb0c0;
    color: var(--text-heading);
    white-space: nowrap;
  }
  .view.active {
    color: #ffffff;
    background: linear-gradient(115deg, var(--tbar-from), var(--tbar-to));
    box-shadow: inset 0 -3px 0 var(--cat-digital);
  }
  .view:disabled {
    cursor: not-allowed;
    color: var(--text-muted);
    background: #eef3f7;
  }
  .tools {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex: none;
  }
  .lang {
    display: flex;
    box-shadow: inset 0 0 0 1px #9cb0c0;
  }
  .lang-btn {
    border: 0;
    padding: 0.5rem 0.75rem;
    font-weight: 800;
    font-size: 0.8125rem;
    background: transparent;
    color: var(--text-heading);
    cursor: pointer;
  }
  .lang-btn[aria-pressed='true'] {
    color: #ffffff;
    background: linear-gradient(115deg, var(--tbar-from), var(--tbar-to));
  }
</style>
