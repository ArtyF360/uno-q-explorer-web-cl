<script lang="ts">
  import { i18n, t } from '../../i18n/index.svelte';
  import { partById, partCategoryColor, pinById, pinCategoryColor } from '../../lib/board';
  import type { Selection } from '../../lib/types';

  /** Oblaček ob miški ali fokusu: ime, kategorija, napetost in kratek opis. */
  let {
    target,
    x,
    y,
    below = false,
  }: { target: Selection; x: number; y: number; below?: boolean } = $props();

  const pin = $derived(target.kind === 'pin' ? pinById.get(target.id) : undefined);
  const part = $derived(target.kind === 'part' ? partById.get(target.id) : undefined);
</script>

<div
  class="tooltip chip-cut"
  class:below
  role="tooltip"
  id="board-tooltip"
  data-testid="tooltip"
  style:left="{x}px"
  style:top="{y}px"
  style:--cat={pin ? pinCategoryColor(pin.category) : part ? partCategoryColor(part.category) : undefined}
>
  {#if pin}
    <p class="name">{pin.label}</p>
    <p class="meta">
      <span class="swatch" aria-hidden="true"></span>
      {t(`categories.${pin.category}.short`)}
      {#if pin.domain && pin.domain !== 'power'}<span>· {t(`voltage.${pin.domain}`)}</span>{/if}
    </p>
    {#if pin.tolerant5V === 'no'}
      <p class="warn" data-testid="tooltip-warn">⚠ {t('voltage.no5v')}</p>
    {:else if pin.domain === 'mpu'}
      <p class="warn mpu" data-testid="tooltip-warn">⚠ {t('voltage.mpuShort')}</p>
    {:else if (pin.domain === 'mcu' || pin.category === 'audio') && pin.tolerant5V === null}
      <p class="warn unknown" data-testid="tooltip-warn">⚠ {t('voltage.unknownShort')}</p>
    {/if}
    <p class="text">{pin.text[i18n.lang]}</p>
  {:else if part}
    <p class="name">{part.label[i18n.lang]}</p>
    <p class="meta">
      <span class="swatch" aria-hidden="true"></span>
      {t(`partCategories.${part.category}`)}
    </p>
    <p class="text">{part.text[i18n.lang]}</p>
  {/if}
</div>

<style>
  .tooltip {
    position: absolute;
    z-index: 5;
    width: max-content;
    max-width: 17rem;
    padding: 0.5rem 0.625rem;
    background: #ffffff;
    box-shadow:
      inset 0 0 0 1px #8fa8bc,
      inset 0 3px 0 var(--cat);
    transform: translate(-50%, calc(-100% - 0.75rem));
    pointer-events: none;
  }
  .tooltip.below {
    transform: translate(-50%, 0.75rem);
  }
  p {
    margin: 0;
  }
  .name {
    font-family: var(--font-heading);
    font-weight: 800;
    font-size: 0.875rem;
    color: var(--text-heading);
  }
  .meta {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    font-size: 0.6875rem;
    font-weight: 700;
    color: var(--text-muted);
  }
  .swatch {
    width: 0.625rem;
    height: 0.625rem;
    background: var(--cat);
  }
  .warn {
    margin-top: 0.25rem;
    font-size: 0.75rem;
    font-weight: 800;
    color: #a3200f;
  }
  .warn.mpu {
    color: #3f2370;
  }
  .warn.unknown {
    color: #6b3d00;
  }
  .text {
    margin-top: 0.25rem;
    font-size: 0.75rem;
    line-height: 1.4;
    color: var(--text-body);
  }
</style>
