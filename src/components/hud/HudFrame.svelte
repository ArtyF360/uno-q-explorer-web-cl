<script lang="ts">
  import type { Snippet } from 'svelte';
  import HudIcon from './HudIcon.svelte';

  /**
   * HUD okvir s plakatov: kovinski rob, dve tanki notranji liniji, prirezani vogali,
   * segmenti v barvi kategorije in temna naslovna vrstica.
   */
  let {
    title,
    icon,
    cat = '#2B6CA3',
    id,
    headingLevel = 2,
    class: className = '',
    children,
  }: {
    title: string;
    icon: 'filter' | 'list' | 'board' | 'info' | 'legend' | 'spec';
    cat?: string;
    id?: string;
    headingLevel?: 2 | 3;
    class?: string;
    children?: Snippet;
  } = $props();
</script>

<section
  class="hud {className}"
  style:--cat={cat}
  aria-labelledby={id ? `${id}-title` : undefined}
  data-frame={id}
>
  <div class="hud-l hud-m"></div>
  <div class="hud-l hud-g1"></div>
  <div class="hud-l hud-k1"></div>
  <div class="hud-l hud-g2"></div>
  <div class="hud-l hud-k2"></div>
  <div class="hud-l hud-f"></div>
  <div class="hud-sr" aria-hidden="true"></div>
  <div class="hud-sl" aria-hidden="true"></div>
  <div class="hud-tick" aria-hidden="true"></div>
  <div class="hud-c">
    <div class="tbar">
      <HudIcon name={icon} color={cat} />
      <svelte:element this={`h${headingLevel}`} class="tbar-title" id={id ? `${id}-title` : undefined}>
        {title}
      </svelte:element>
    </div>
    <div class="body">
      {@render children?.()}
    </div>
  </div>
</section>

<style>
  .tbar-title {
    margin: 0;
    font-family: var(--font-heading);
    font-weight: 800;
    font-size: 0.875rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #ffffff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .body {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
</style>
