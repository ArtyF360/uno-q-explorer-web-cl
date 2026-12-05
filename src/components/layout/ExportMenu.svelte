<script lang="ts">
  import { t } from '../../i18n/index.svelte';
  import { exportPng } from '../../lib/export';
  import { portal } from '../../lib/portal';

  /** Gumb Izvozi: slika PNG prikazane strani z izbiro ali PDF prek tiskanja brskalnika. */
  let open = $state(false);
  let busy = $state(false);
  let root = $state<HTMLDivElement>()!;
  let menu = $state<HTMLDivElement>();

  async function png() {
    open = false;
    busy = true;
    try {
      await exportPng();
    } finally {
      busy = false;
    }
  }
  function pdf() {
    open = false;
    // Brskalnik ponudi »Shrani kot PDF«; slog za tisk je v global.css.
    setTimeout(() => window.print(), 50);
  }
  function onDocClick(e: MouseEvent) {
    const target = e.target as Node;
    if (open && !root.contains(target) && !menu?.contains(target)) open = false;
  }
</script>

<svelte:document onclick={onDocClick} />

<div class="export-wrap" bind:this={root}>
  <button
    type="button"
    class="export chip-cut-s"
    aria-haspopup="menu"
    aria-expanded={open}
    aria-controls="export-menu"
    disabled={busy}
    data-testid="export"
    onclick={() => (open = !open)}
    onkeydown={(e) => e.key === 'Escape' && (open = false)}
  >
    {t('export.label')}
  </button>
  {#if open}
    <div
      class="menu"
      id="export-menu"
      role="menu"
      aria-label={t('export.menu')}
      bind:this={menu}
      use:portal={root}
    >
      <button type="button" role="menuitem" data-testid="export-png" onclick={png}>{t('export.png')}</button>
      <button type="button" role="menuitem" data-testid="export-pdf" onclick={pdf}>{t('export.pdf')}</button>
    </div>
  {/if}
</div>

<style>
  .export-wrap {
    position: relative;
  }
  .export {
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
  .export:disabled {
    cursor: progress;
  }
  .menu {
    z-index: 50;
    display: flex;
    flex-direction: column;
    min-width: 11rem;
    padding: 0.25rem;
    background: #ffffff;
    box-shadow:
      0 0 0 1px #9cb0c0,
      0 0.5rem 1.25rem rgba(16, 45, 73, 0.18);
  }
  .menu button {
    border: 0;
    padding: 0.4375rem 0.625rem;
    font: inherit;
    font-size: 0.8125rem;
    font-weight: 700;
    text-align: left;
    color: var(--text-heading);
    background: transparent;
    cursor: pointer;
  }
  .menu button:hover,
  .menu button:focus-visible {
    background: #d6e6f3;
  }
</style>
