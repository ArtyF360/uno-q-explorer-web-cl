<script lang="ts">
  import { i18n, t } from '../../i18n/index.svelte';
  import {
    DENSE_PIN,
    PIN_R,
    isDense,
    partBox,
    partCategoryColor,
    partCenter,
    partsOn,
    pathById,
    pinCategoryColor,
    pinsInGroup,
    pinsOfHeader,
    placedPins,
  } from '../../lib/board';
  import { VIEWBOX } from '../../lib/geometry';
  import { search } from '../../lib/search';
  import { nearestInDirection, type Direction } from '../../lib/spatial';
  import type { Box, PlacedPin, Selection, Side } from '../../lib/types';
  import { same, select, ui } from '../../lib/ui.svelte';

  /**
   * Interaktivna plast čez ilustracijo: isti viewBox in preserveAspectRatio kot slika, zato se
   * vroče točke vedno pokrivajo z narisanimi pini. Plast nič ne riše čez sliko, dokler ni miške,
   * fokusa, izbire, iskanja, filtra ali izbrane signalne poti (okras nikoli ne povezuje pinov).
   */
  let {
    side = 'top',
    outlines = false,
    onfocusitem,
  }: { side?: Side; outlines?: boolean; onfocusitem?: (sel: Selection, el: Element) => void } = $props();

  const pins = $derived(placedPins(side));
  const parts = $derived(partsOn(side));

  // Roving tabindex: en tabulatorski postanek za dele in en za pine; puščice se premikajo znotraj.
  let activePart = $state<string | null>(null);
  let activePin = $state<string | null>(null);
  const partStop = $derived(parts.some((p) => p.id === activePart) ? activePart : parts[0]?.id);
  const pinStop = $derived(pins.some((p) => p.id === activePin) ? activePin : pins[0]?.id);

  const related = $derived.by(() => {
    const ids: string[] = ui.group ? pinsInGroup(ui.group).map((p) => p.id) : [];
    const sel = ui.selected;
    if (sel?.kind === 'part') {
      const header = parts.find((p) => p.id === sel.id)?.header;
      if (header) ids.push(...pinsOfHeader(header).map((p) => p.id));
    }
    return ids;
  });

  const matches = $derived(search(ui.query, i18n.lang).map((h) => `${h.kind}-${h.id}`));

  // Izbrana signalna pot: deli na tej strani dobijo obrobo in številko koraka, med sosednjima
  // stopnjama na isti strani je puščica (samo poti, ki jih opiše datasheet).
  const path = $derived(ui.path ? pathById.get(ui.path) : undefined);
  const pathParts = $derived.by(() => {
    const out: Record<string, number> = {};
    path?.stages.forEach((stage, i) => stage.forEach((id) => (out[id] = i + 1)));
    return out;
  });
  function edgePoint(b: Box, tx: number, ty: number): { x: number; y: number } {
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const dx = tx - cx;
    const dy = ty - cy;
    const s = Math.min(dx ? b.w / 2 / Math.abs(dx) : Infinity, dy ? b.h / 2 / Math.abs(dy) : Infinity);
    return { x: cx + dx * s, y: cy + dy * s };
  }
  const arrows = $derived.by(() => {
    if (!path) return [];
    const byId = Object.fromEntries(parts.map((p) => [p.id, p]));
    const out: { id: string; x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let i = 0; i + 1 < path.stages.length; i++) {
      for (const a of path.stages[i]) {
        for (const b of path.stages[i + 1]) {
          const pa = byId[a];
          const pb = byId[b];
          if (!pa || !pb) continue;
          const ca = partCenter(pa);
          const cb = partCenter(pb);
          const s = edgePoint(partBox(pa), cb.x, cb.y);
          const e = edgePoint(partBox(pb), ca.x, ca.y);
          out.push({ id: `${a}-${b}`, x1: s.x, y1: s.y, x2: e.x, y2: e.y });
        }
      }
    }
    return out;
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
      select(sel, 'board');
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

  function pinAria(p: PlacedPin): string {
    return t('board.pinLabel', {
      label: p.label,
      category: t(`categories.${p.category}.short`),
      header: p.header,
      n: p.headerPin,
    });
  }

  type LabelPos = { x: number; y: number; anchor: 'start' | 'end' | 'middle'; rotate?: boolean };
  /** Lega oznake pina: ob robu headerja navzven; pri gostih B1 / B2 navpično nad oziroma pod vrsto. */
  function labelPos(p: PlacedPin): LabelPos {
    const right = p.x > 186.5;
    switch (p.header) {
      case 'JDIGITAL':
      case 'JANALOG':
        return right ? { x: p.x + 10.5, y: p.y, anchor: 'start' } : { x: p.x - 10.5, y: p.y, anchor: 'end' };
      case 'JCTL':
        return p.x < 310 ? { x: p.x - 9, y: p.y, anchor: 'end' } : { x: p.x + 9, y: p.y, anchor: 'start' };
      case 'JSPI':
        return p.y < 454
          ? { x: p.x, y: p.y - 9.5, anchor: 'middle' }
          : { x: p.x, y: p.y + 9.5, anchor: 'middle' };
      case 'JMISC':
      case 'JMEDIA':
        return p.headerPin % 2 === 0
          ? { x: p.x, y: p.y - 9.5, anchor: 'start', rotate: true }
          : { x: p.x, y: p.y + 9.5, anchor: 'end', rotate: true };
      default:
        return { x: p.x, y: p.y - 10, anchor: 'middle' };
    }
  }
  /** Gosti pini imajo dolga imena iz datasheeta; na plošči brez predpone MCU_ / SOC_ / MIPI_. */
  const shortLabel = (p: PlacedPin) => (isDense(p) ? p.label.replace(/^(MCU_|SOC_|MIPI_)/, '') : p.label);
</script>

<svg
  class="hotspots"
  class:outlines
  viewBox="{VIEWBOX.x} {VIEWBOX.y} {VIEWBOX.w} {VIEWBOX.h}"
  preserveAspectRatio="xMidYMid meet"
  data-testid="hotspots"
  data-side={side}
>
  <defs>
    <marker
      id="path-arrow"
      viewBox="0 0 10 10"
      refX="8"
      refY="5"
      markerWidth="5"
      markerHeight="5"
      orient="auto"
    >
      <path d="M0 0 L10 5 L0 10 z" fill="var(--path-color, #1e5f95)" />
    </marker>
  </defs>

  <g
    role="group"
    aria-label={t(side === 'top' ? 'board.partsTop' : 'board.partsBottom')}
    aria-describedby="board-keys"
  >
    {#each parts as part (part.id)}
      {@const sel = { kind: 'part', id: part.id } as const}
      <g
        id="part-{part.id}"
        class="hs part"
        class:hovered={same(ui.hovered, sel)}
        class:selected={same(ui.selected, sel)}
        class:match={matches.includes(`part-${part.id}`)}
        class:on-path={part.id in pathParts}
        data-mark={ui.marks[`part-${part.id}`]}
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
        onclick={() => select(sel, 'board')}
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

  <g
    role="group"
    aria-label={t(side === 'top' ? 'board.pinsTop' : 'board.pinsBottom')}
    aria-describedby="board-keys"
  >
    {#each pins as pin (pin.id)}
      {@const sel = { kind: 'pin', id: pin.id } as const}
      <g
        id="pin-{pin.id}"
        class="hs pin"
        class:hovered={same(ui.hovered, sel)}
        class:selected={same(ui.selected, sel)}
        class:related={related.includes(pin.id) && !same(ui.selected, sel)}
        class:match={matches.includes(`pin-${pin.id}`)}
        class:dim={ui.hidden.includes(pin.category)}
        data-mark={ui.marks[`pin-${pin.id}`]}
        style:--cat={pinCategoryColor(pin.category)}
        role="button"
        tabindex={pin.id === pinStop ? 0 : -1}
        aria-label={pinAria(pin)}
        aria-pressed={same(ui.selected, sel)}
        aria-describedby={same(ui.hovered, sel) && ui.tooltip ? 'board-tooltip' : undefined}
        data-pin={pin.id}
        data-x={pin.x}
        data-y={pin.y}
        onclick={() => select(sel, 'board')}
        onkeydown={(e) => onKey(e, sel)}
        onfocus={(e) => onFocus(e, sel)}
        onblur={() => onLeave(sel)}
        onpointerenter={() => (ui.hovered = sel)}
        onpointerleave={() => onLeave(sel)}
      >
        {#if isDense(pin)}
          {#if ui.hidden.includes(pin.category)}
            <rect class="veil" x={pin.x - 3.4} y={pin.y - 6} width="6.8" height="12" />
          {/if}
          <rect
            class="shape"
            x={pin.x - DENSE_PIN.w / 2}
            y={pin.y - DENSE_PIN.h / 2}
            width={DENSE_PIN.w}
            height={DENSE_PIN.h}
            rx="1.5"
          />
        {:else}
          {#if ui.hidden.includes(pin.category)}
            <circle class="veil" cx={pin.x} cy={pin.y} r="5.2" />
          {/if}
          <circle class="shape" cx={pin.x} cy={pin.y} r={PIN_R} />
        {/if}
      </g>
    {/each}
  </g>

  {#if path}
    <g
      class="path-layer"
      style:--path-color={pinCategoryColor(path.category)}
      aria-hidden="true"
      data-testid="path-layer"
    >
      {#each arrows as a (a.id)}
        <line class="casing" x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} />
        <line class="arrow" x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} marker-end="url(#path-arrow)" />
      {/each}
      {#each parts.filter((p) => p.id in pathParts) as p (p.id)}
        {@const b = partBox(p)}
        <g class="step">
          <circle cx={b.x + 2} cy={b.y + 2} r="6" />
          <text x={b.x + 2} y={b.y + 2.3} text-anchor="middle" dominant-baseline="central">
            {pathParts[p.id]}
          </text>
        </g>
      {/each}
    </g>
  {/if}

  {#if ui.labels}
    <g class="labels" aria-hidden="true" data-testid="pin-labels">
      {#each pins as pin (pin.id)}
        {@const pos = labelPos(pin)}
        <text
          class:dense={isDense(pin)}
          x={pos.x}
          y={pos.y}
          text-anchor={pos.anchor}
          dominant-baseline="central"
          transform={pos.rotate ? `rotate(-90 ${pos.x} ${pos.y})` : undefined}
        >
          {shortLabel(pin)}
        </text>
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
  /* Izklopljena kategorija v filtrih: pin posivi (ostane klikljiv). */
  .veil {
    fill: rgba(214, 221, 228, 0.92);
    stroke: rgba(95, 107, 118, 0.6);
    stroke-width: 0.6;
    pointer-events: none;
  }
  /* Zadetek iskanja: rumen obroč z belim robom, viden na modri plošči. */
  .match .shape {
    fill: rgba(255, 214, 0, 0.28);
    stroke: #ffd400;
    stroke-width: 2.5;
  }
  .part.match .shape {
    fill: rgba(255, 214, 0, 0.1);
  }
  /* Oznake načinov (primerjava, kviz, ogled, pomočnik); pomen vedno razloži tudi besedilo v panelu. */
  [data-mark] .shape {
    stroke-width: 3;
    filter: drop-shadow(0 0 1.5px #ffffff);
  }
  [data-mark='ok'] .shape {
    fill: rgba(56, 224, 138, 0.22);
    stroke: #38e08a;
  }
  [data-mark='warn'] .shape {
    fill: rgba(255, 176, 32, 0.3);
    stroke: #ffb020;
  }
  [data-mark='new'] .shape {
    fill: rgba(214, 186, 255, 0.18);
    stroke: #d6baff;
    stroke-dasharray: 5 2.5;
  }
  [data-mark='hint'] .shape {
    fill: rgba(255, 214, 0, 0.3);
    stroke: #ffd400;
  }
  .part[data-mark] .shape {
    fill-opacity: 0.5;
  }
  .part.on-path .shape {
    fill: rgba(255, 255, 255, 0.14);
    stroke: var(--path-color, #ffffff);
    stroke-width: 3;
    filter: drop-shadow(0 0 1.5px #ffffff);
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
  .path-layer {
    pointer-events: none;
  }
  .path-layer .casing {
    stroke: #ffffff;
    stroke-width: 4.5;
    stroke-linecap: round;
    opacity: 0.9;
  }
  .path-layer .arrow {
    stroke: var(--path-color);
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-dasharray: 6 3;
  }
  .step circle {
    fill: var(--path-color);
    stroke: #ffffff;
    stroke-width: 1.4;
  }
  .step text {
    font-family: var(--font-heading);
    font-size: 7px;
    font-weight: 800;
    fill: #ffffff;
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
  .labels text.dense {
    font-size: 4.2px;
    stroke-width: 1.3px;
  }
  @media (prefers-reduced-motion: reduce) {
    .shape {
      transition: none;
    }
  }
</style>
