<script lang="ts">
  import boardTopUrl from '../../assets/board/board-top.svg?url';
  import { t } from '../../i18n/index.svelte';

  /**
   * Sredinski del: ilustracija plošče in orodna vrstica.
   * Izvirni SVG se prikaže nespremenjen kot slika; interaktivna plast (Hotspots) bo v fazi 1
   * položena čez sliko v istem viewBoxu (-24 -24 421 528).
   */
  const tools = [
    { key: 'toolbar.flip', phase: 2 },
    { key: 'toolbar.labels', phase: 1 },
    { key: 'toolbar.paths', phase: 3 },
  ];
</script>

<div class="stage">
  <div class="toolbar" role="toolbar" aria-label={t('toolbar.label')}>
    {#each tools as tool (tool.key)}
      <button
        type="button"
        class="tool chip-cut-s"
        disabled
        title={t('common.comingSoon', { phase: tool.phase })}
      >
        {t(tool.key)}
      </button>
    {/each}
    <span class="spacer"></span>
    <button
      type="button"
      class="tool zoom chip-cut-s"
      disabled
      aria-label={t('toolbar.zoomOut')}
      title={t('common.comingSoon', { phase: 1 })}
    >
      −
    </button>
    <button
      type="button"
      class="tool zoom chip-cut-s"
      disabled
      aria-label={t('toolbar.zoomIn')}
      title={t('common.comingSoon', { phase: 1 })}
    >
      +
    </button>
  </div>

  <div class="board-area">
    <div class="ring" aria-hidden="true"></div>
    <!-- viewBox izvirnega SVG: 421 × 528 → razmerje stranic slike -->
    <img
      class="board"
      src={boardTopUrl}
      alt={t('board.altTop')}
      width="421"
      height="528"
      data-testid="board-top"
    />
  </div>
</div>

<style>
  .stage {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .toolbar {
    display: flex;
    gap: 0.375rem;
    align-items: center;
  }
  .spacer {
    flex: 1;
  }
  .tool {
    border: 0;
    padding: 0.375rem 0.75rem;
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-muted);
    background: #eef3f7;
    box-shadow: inset 0 0 0 1px #b4c5d3;
    cursor: not-allowed;
  }
  .zoom {
    width: 2rem;
    padding: 0.375rem 0;
    font-size: 0.9375rem;
  }
  .board-area {
    position: relative;
    flex: 1;
    min-height: 0;
    display: grid;
    place-items: center;
    container-type: size;
  }
  /* HUD obroč za ploščo: okras, nikoli ne vodi do pinov. */
  .ring {
    position: absolute;
    inset: 0;
    margin: auto;
    width: min(100cqw, 100cqh);
    height: min(100cqw, 100cqh);
    border-radius: 50%;
    background:
      radial-gradient(circle, transparent 60%, rgba(78, 157, 180, 0.12) 60.5%, transparent 62%),
      repeating-conic-gradient(rgba(165, 189, 205, 0.22) 0 2deg, transparent 2deg 10deg);
    mask: radial-gradient(circle, transparent 63%, #000 63.5%, #000 69%, transparent 69.5%);
    pointer-events: none;
  }
  /* Slika zapolni površino; object-fit ohrani razmerje. Plast Hotspots bo uporabila isti okvir
     in preserveAspectRatio="xMidYMid meet", zato se bosta natančno pokrivali. */
  .board {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
</style>
