<script lang="ts">
  import { i18n, t } from '../../i18n/index.svelte';
  import {
    partCategoryColor,
    partsOn,
    pinCategoryColor,
    pinsInGroup,
    pinsOfHeader,
    placedPins,
  } from '../../lib/board';
  import { VIEWBOX } from '../../lib/geometry';
  import { nearestInDirection, type Direction } from '../../lib/spatial';
  import { partCenter } from '../../lib/board';
  import type { Selection, Side } from '../../lib/types';
  import { same, select, ui } from '../../lib/ui.svelte';

  /**
   * Interaktivna plast čez ilustracijo: isti viewBox in preserveAspectRatio kot slika, zato se
   * vroče točke vedno pokrivajo z narisanimi pini. Plast nič ne riše čez sliko, dokler ni miške,
   * fokusa ali izbire (okras nikoli ne povezuje pinov).
   */
  let {
    side = 'top',
    outlines = false,
    onfocusitem,
  }: { side?: Side; outlines?: boolean; onfocusitem?: (sel: Selection, el: Element) => void } = $props();

  const PIN_R = 7.5;
  const pins = $derived(placedPins(side));
  const parts = $derived(partsOn(side));

  // Roving tabindex: en tabulatorski postanek za dele in en za pine; puščice se premikajo znotraj.
  let activePart = $state<string | null>(null);
  let activePin = $state<string | null>(null);
  const partStop = $derived(activePart ?? parts[0]?.id);
  const pinStop = $derived(activePin ?? pins[0]?.id);

  const related = $derived.by(() => {
    const ids: string[] = ui.group ? pinsInGroup(ui.group).map((p) => p.id) : [];
    const sel = ui.selected;
    if (sel?.kind === 'part') {
      const header = parts.find((p) => p.id === sel.id)?.header;
      if (header) ids.push(...pinsOfHeader(header).map((p) => p.id));
    }
    return ids;
  });

  const pinPoints = $derived(pins.map((p) => ({ id: p.id, x: p.x, y: p.y })));
  const partPoints = $derived(parts.map((p) => ({ id: p.id, ...partCenter(p) })));

  const KEY_DIR: Record<string, Direction> = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
  };

  function onKey(e: KeyboardEvent, sel: Selection) {
    const dir = KEY_DIR[e.key];
    if (dir) {
      e.preventDefault();
      const next = nearestInDirection(sel.kind === 'pin' ? pinPoints : partPoints, sel.id, dir);
      if (next) document.getElementById(`${sel.kind}-${next}`)?.focus();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      select(sel);
    }
  }

  function onFocus(e: FocusEvent, sel: Selection) {
    if (sel.kind === 'pin') activePin = sel.id;
    else activePart = sel.id;
    ui.hovered = sel;
    onfocusitem?.(sel, e.currentTarget as Element);
  }

  function onLeave(sel: Selection) {
    if (same(ui.hovered, sel)) ui.hovered = null;
  }

  function pinAria(p: (typeof pins)[number]): string {
    return t('board.pinLabel', {
      label: p.label,
      category: t(`categories.${p.category}.short`),
      header: p.header,
      n: p.headerPin,
    });
  }

  /** Lega oznake pina: ob robu headerja navzven, pri JCTL in JSPI ob strani oziroma nad/pod. */
  function labelPos(p: (typeof pins)[number]): { x: number; y: number; anchor: 'start' | 'end' | 'middle' } {
    switch (p.header) {
      case 'JDIGITAL':
        return { x: p.x + 10.5, y: p.y, anchor: 'start' };
      case 'JANALOG':
        return { x: p.x - 10.5, y: p.y, anchor: 'end' };
      case 'JCTL':
        return p.x < 310 ? { x: p.x - 9, y: p.y, anchor: 'end' } : { x: p.x + 9, y: p.y, anchor: 'start' };
      case 'JSPI':
        return p.y < 454
          ? { x: p.x, y: p.y - 9.5, anchor: 'middle' }
          : { x: p.x, y: p.y + 9.5, anchor: 'middle' };
      default:
        return { x: p.x, y: p.y - 10, anchor: 'middle' };
    }
  }
</script>

<svg
  class="hotspots"
  class:outlines
  viewBox="{VIEWBOX.x} {VIEWBOX.y} {VIEWBOX.w} {VIEWBOX.h}"
  preserveAspectRatio="xMidYMid meet"
  data-testid="hotspots"
>
  <g role="group" aria-label={t('board.parts')} aria-describedby="board-keys">
    {#each parts as part (part.id)}
      {@const sel = { kind: 'part', id: part.id } as const}
      <g
        id="part-{part.id}"
        class="hs part"
        class:hovered={same(ui.hovered, sel)}
        class:selected={same(ui.selected, sel)}
        style:--cat={partCategoryColor(part.category)}
        role="button"
        tabindex={part.id === partStop ? 0 : -1}
        aria-label={t('board.partLabel', {
          label: part.label[i18n.lang],
          category: t(`partCategories.${part.category}`),
        })}
        aria-pressed={same(ui.selected, sel)}
        aria-describedby={same(ui.hovered, sel) && ui.tooltip ? 'board-tooltip' : undefined}
        data-part={part.id}
        onclick={() => select(sel)}
        onkeydown={(e) => onKey(e, sel)}
        onfocus={(e) => onFocus(e, sel)}
        onblur={() => onLeave(sel)}
        onpointerenter={() => (ui.hovered = sel)}
        onpointerleave={() => onLeave(sel)}
      >
        {#each part.shapes as s, i (i)}
          {#if s.type === 'rect'}
            <rect class="shape" x={s.x} y={s.y} width={s.w} height={s.h} rx="2" />
          {:else}
            <circle class="shape" cx={s.cx} cy={s.cy} r={s.r} />
          {/if}
        {/each}
      </g>
    {/each}
  </g>

  <g role="group" aria-label={t('board.pins')} aria-describedby="board-keys">
    {#each pins as pin (pin.id)}
      {@const sel = { kind: 'pin', id: pin.id } as const}
      <g
        id="pin-{pin.id}"
        class="hs pin"
        class:hovered={same(ui.hovered, sel)}
        class:selected={same(ui.selected, sel)}
        class:related={related.includes(pin.id) && !same(ui.selected, sel)}
        style:--cat={pinCategoryColor(pin.category)}
        role="button"
        tabindex={pin.id === pinStop ? 0 : -1}
        aria-label={pinAria(pin)}
        aria-pressed={same(ui.selected, sel)}
        aria-describedby={same(ui.hovered, sel) && ui.tooltip ? 'board-tooltip' : undefined}
        data-pin={pin.id}
        data-x={pin.x}
        data-y={pin.y}
        onclick={() => select(sel)}
        onkeydown={(e) => onKey(e, sel)}
        onfocus={(e) => onFocus(e, sel)}
        onblur={() => onLeave(sel)}
        onpointerenter={() => (ui.hovered = sel)}
        onpointerleave={() => onLeave(sel)}
      >
        <circle class="shape" cx={pin.x} cy={pin.y} r={PIN_R} />
      </g>
    {/each}
  </g>

  {#if ui.labels}
    <g class="labels" aria-hidden="true" data-testid="pin-labels">
      {#each pins as pin (pin.id)}
        {@const pos = labelPos(pin)}
        <text x={pos.x} y={pos.y} text-anchor={pos.anchor} dominant-baseline="central">{pin.label}</text>
      {/each}
    </g>
  {/if}
</svg>

<style>
  .hotspots {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .hs {
    cursor: pointer;
    outline: none;
  }
  .shape {
    fill: transparent;
    stroke: transparent;
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
    transition:
      fill 0.12s,
      stroke 0.12s;
  }
  /* ?hotspots=outline: vse vroče točke obrobljene (za vizualne teste in hitro opazno neskladje). */
  .outlines .shape {
    stroke: #ff2fa0;
    stroke-width: 1.5;
  }
  .part.hovered .shape {
    fill: rgba(255, 255, 255, 0.16);
    stroke: var(--cat);
    stroke-width: 2;
  }
  .part.selected .shape {
    fill: rgba(255, 255, 255, 0.12);
    stroke: #ffffff;
    stroke-width: 3;
    filter: drop-shadow(0 0 2px var(--focus)) drop-shadow(0 0 1px var(--focus));
  }
  .pin.related .shape {
    fill: rgba(255, 255, 255, 0.25);
    stroke: #ffffff;
    stroke-width: 2.5;
  }
  .pin.hovered .shape {
    fill: rgba(255, 255, 255, 0.4);
    stroke: var(--cat);
    stroke-width: 3;
  }
  .pin.selected .shape {
    fill: rgba(255, 255, 255, 0.5);
    stroke: var(--focus);
    stroke-width: 3.5;
    filter: drop-shadow(0 0 1.5px #ffffff);
  }
  /* Fokus s tipkovnico: debel obroč, viden tudi brez miške. */
  .hs:focus-visible .shape {
    stroke: var(--focus);
    stroke-width: 3.5;
    fill: rgba(255, 255, 255, 0.4);
  }
  .labels text {
    font-family: var(--font-body);
    font-size: 5.2px;
    font-weight: 800;
    fill: var(--text-heading);
    paint-order: stroke;
    stroke: #ffffff;
    stroke-width: 1.6px;
    stroke-linejoin: round;
    pointer-events: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .shape {
      transition: none;
    }
  }
</style>
