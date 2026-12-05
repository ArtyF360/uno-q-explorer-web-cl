<script lang="ts">
  import boardTopUrl from '../../assets/board/board-top.svg?url';
  import boardBottomUrl from '../../assets/board/board-bottom.svg?url';
  import { i18n, t } from '../../i18n/index.svelte';
  import { memberBoxes, partBox, partsOn, unionBox } from '../../lib/board';
  import {
    boxToPx,
    ensureVisible,
    fit,
    HOME,
    MAX_ZOOM,
    MIN_ZOOM,
    panBy,
    unitToPx,
    zoomAt,
    zoomToBox,
    type View,
  } from '../../lib/geometry';
  import type { Selection, Side } from '../../lib/types';
  import { registerStage, select, ui } from '../../lib/ui.svelte';
  import Hotspots from './Hotspots.svelte';
  import PathBand from './PathBand.svelte';
  import Tooltip from './Tooltip.svelte';

  /**
   * Sredinski del: ilustracija in plast Hotspots sta v ISTEM vsebniku (.viewport), ki ga premika in
   * povečuje en sam CSS transform. Obe plasti zapolnita isti okvir z isto preslikavo (object-fit: contain
   * = preserveAspectRatio xMidYMid meet), zato se pokrivata pri vsaki povečavi in velikosti okna.
   */
  const outlines = new URLSearchParams(globalThis.location?.search ?? '').get('hotspots') === 'outline';

  let area: HTMLDivElement;
  let W = $state(0);
  let H = $state(0);

  const reduceMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  let animTimer: ReturnType<typeof setTimeout> | undefined;

  function setView(v: View, animate: boolean) {
    const changed = v.s !== ui.view.s || v.nx !== ui.view.nx || v.ny !== ui.view.ny;
    ui.view = v;
    clearTimeout(animTimer);
    if (animate && changed && !reduceMotion) {
      ui.animating = true;
      animTimer = setTimeout(() => (ui.animating = false), 280);
    } else {
      ui.animating = false;
    }
  }

  function zoomBy(factor: number) {
    setView(zoomAt(ui.view, factor, W / 2, H / 2, W, H), true);
  }

  /**
   * Prikaz izbire (D-052): en element (pin, del) se približa na zmerno povečavo (največ 3 ×), skupina
   * elementov (pot, skupina pinov, primerjava, predlog) se prikaže v celoti (največ 2,5 ×, pogosto 1 ×).
   */
  const SINGLE = { fill: 0.5, max: 3 };
  const GROUP = { fill: 0.85, max: 2.5 };
  function frame(sels: Selection[], single: boolean) {
    if (!W || !H) return;
    const b = unionBox(memberBoxes(sels, ui.side));
    if (!b) return setView(HOME, true);
    const o = single ? SINGLE : GROUP;
    setView(zoomToBox(boxToPx(fit(W, H), b), W, H, o.fill, o.max), true);
  }
  function home() {
    setView(HOME, true);
  }

  // Obrat plošče: med animacijo sta vidni obe strani (3D kartica), plast Hotspots je skrita in neaktivna.
  // Po animaciji ostane samo slika prikazane strani brez transforma, zato se plast pokriva natančno.
  const FLIP_MS = 700;
  let flipping = $state<null | Side>(null);
  let flipTimer: ReturnType<typeof setTimeout> | undefined;
  function flipTo(side: Side) {
    if (side === ui.side) return;
    ui.hovered = null;
    ui.side = side;
    clearTimeout(flipTimer);
    if (reduceMotion) {
      flipping = null;
      return;
    }
    flipping = side;
    flipTimer = setTimeout(() => (flipping = null), FLIP_MS);
  }
  /** Gumb in zavihka v glavi: obrat s ponastavitvijo pogleda. */
  function flipButton(side: Side) {
    setView(HOME, false);
    flipTo(side);
  }

  $effect(() => {
    registerStage({ frame, home, flipTo: flipButton });
    return () => registerStage(null);
  });

  // Velikost okvirja; pogled je shranjen relativno, zato ostane isti izrez tudi po spremembi okna.
  $effect(() => {
    const ro = new ResizeObserver(([entry]) => {
      W = entry.contentRect.width;
      H = entry.contentRect.height;
    });
    ro.observe(area);
    return () => ro.disconnect();
  });

  // Kolešček: povečava okoli kazalca (poslušalec ni pasiven, da prepreči drsenje strani).
  $effect(() => {
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = area.getBoundingClientRect();
      const factor = Math.exp(-Math.sign(e.deltaY) * 0.18);
      setView(zoomAt(ui.view, factor, e.clientX - r.left, e.clientY - r.top, W, H), false);
    };
    area.addEventListener('wheel', onWheel, { passive: false });
    return () => area.removeEventListener('wheel', onWheel);
  });

  // Premik z vlečenjem (samo pri povečavi). Klik brez premika ostane klik na vročo točko.
  let drag: { id: number; x: number; y: number; moved: boolean } | null = null;
  let suppressClick = false;
  function onPointerDown(e: PointerEvent) {
    if (e.button !== 0 || ui.view.s <= 1) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  }
  function onPointerMove(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    if (!drag.moved) {
      drag.moved = true;
      area.setPointerCapture(e.pointerId);
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    setView(panBy(ui.view, dx, dy, W, H), false);
  }
  function onPointerUp(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.moved) {
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 0);
    }
    drag = null;
  }
  function onClickCapture(e: MouseEvent) {
    if (suppressClick) {
      e.stopPropagation();
      suppressClick = false;
    }
  }

  // Fokus s tipkovnico na točko izven vidnega izreza: premakni pogled, da je vidna.
  function onFocusItem(sel: Selection) {
    if (ui.view.s <= 1) return;
    const f = fit(W, H);
    let ux: number, uy: number;
    if (sel.kind === 'pin') {
      const el = document.getElementById(`pin-${sel.id}`) as HTMLElement | null;
      ux = Number(el?.dataset.x);
      uy = Number(el?.dataset.y);
    } else {
      const part = partsOn(ui.side).find((p) => p.id === sel.id);
      if (!part) return;
      const b = partBox(part);
      ux = b.x + b.w / 2;
      uy = b.y + b.h / 2;
    }
    const p = unitToPx(f, ux, uy);
    setView(ensureVisible(ui.view, p.x, p.y, W, H), true);
  }

  /** Zapri pas poti: narisana pot izgine, izbrana pot se počisti (Podrobnosti ne kažejo več stare poti). */
  function togglePaths() {
    ui.paths = !ui.paths;
    if (ui.paths) return;
    ui.path = null;
    if (ui.selected?.kind === 'path') select(null);
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      select(null);
      ui.hovered = null;
    }
  }

  // Lega oblačka: izračunana iz dejanskega zaslonskega položaja vroče točke.
  let tip = $state<{ x: number; y: number; below: boolean } | null>(null);
  $effect(() => {
    const target = ui.hovered;
    // odvisnosti: pogled in velikost
    void ui.view;
    void W;
    void H;
    if (!target || ui.animating || flipping) {
      tip = null;
      return;
    }
    const el = document.getElementById(`${target.kind}-${target.id}`);
    if (!el) {
      tip = null;
      return;
    }
    const r = el.getBoundingClientRect();
    const a = area.getBoundingClientRect();
    const x = Math.min(Math.max(r.left + r.width / 2 - a.left, 0), a.width);
    const top = r.top - a.top;
    const bottom = r.bottom - a.top;
    if (bottom < 0 || top > a.height) {
      tip = null;
      return;
    }
    const below = top < a.height * 0.3;
    tip = { x, y: below ? Math.min(bottom, a.height) : Math.max(top, 0), below };
  });

  $effect(() => {
    ui.tooltip = !!tip && !!ui.hovered;
  });

  const atHome = $derived(ui.view.s === 1 && ui.view.nx === 0 && ui.view.ny === 0);
  // Premik v odstotkih velikosti .viewport (= okvir plošče, inset: 0): enako kot nx · W, a brskalnik ga
  // preračuna takoj ob spremembi okna, brez čakanja na ResizeObserver (sicer en izris s staro velikostjo).
  const transform = $derived(`translate(${ui.view.nx * 100}%, ${ui.view.ny * 100}%) scale(${ui.view.s})`);
  const zoomLabel = $derived(
    ui.view.s.toLocaleString(i18n.lang === 'sl' ? 'sl-SI' : 'en-GB', { maximumFractionDigits: 1 }),
  );
</script>

<div class="stage">
  <div class="toolbar" role="toolbar" aria-label={t('toolbar.label')}>
    <button
      type="button"
      class="tool chip-cut-s on"
      data-testid="flip"
      title={t(ui.side === 'top' ? 'toolbar.flipToBottom' : 'toolbar.flipToTop')}
      onclick={() => flipButton(ui.side === 'top' ? 'bottom' : 'top')}
    >
      {t('toolbar.flip')}
    </button>
    <button
      type="button"
      class="tool chip-cut-s on"
      aria-pressed={ui.labels}
      data-testid="toggle-labels"
      onclick={() => (ui.labels = !ui.labels)}
    >
      {t('toolbar.labels')}
    </button>
    <button
      type="button"
      class="tool chip-cut-s on"
      aria-pressed={ui.paths}
      aria-controls={ui.paths ? 'path-band' : undefined}
      data-testid="toggle-paths"
      onclick={togglePaths}
    >
      {t('toolbar.paths')}
    </button>
    <span class="spacer"></span>
    <span class="zoom-level" aria-live="polite" data-testid="zoom-level">
      {t('board.zoomLevel', { value: zoomLabel })}
    </span>
    <button
      type="button"
      class="tool zoom chip-cut-s on"
      aria-label={t('toolbar.zoomOut')}
      title={t('toolbar.zoomOut')}
      data-testid="zoom-out"
      disabled={ui.view.s <= MIN_ZOOM}
      onclick={() => (ui.view.s / 1.5 <= MIN_ZOOM * 1.01 ? setView(HOME, true) : zoomBy(1 / 1.5))}
    >
      −
    </button>
    <button
      type="button"
      class="tool zoom chip-cut-s on"
      aria-label={t('toolbar.zoomIn')}
      title={t('toolbar.zoomIn')}
      data-testid="zoom-in"
      disabled={ui.view.s >= MAX_ZOOM}
      onclick={() => zoomBy(1.5)}
    >
      +
    </button>
    <button
      type="button"
      class="tool chip-cut-s on"
      data-testid="fit-board"
      title={t('toolbar.fitTitle')}
      disabled={atHome}
      onclick={home}
    >
      {t('toolbar.fit')}
    </button>
  </div>

  {#if ui.paths}
    <PathBand />
  {/if}

  <p id="board-keys" class="visually-hidden">{t('board.keys')}</p>

  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="board-area"
    class:zoomed={ui.view.s > 1}
    bind:this={area}
    data-testid="board-area"
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerUp}
    onclickcapture={onClickCapture}
    onkeydown={onKeydown}
  >
    <div class="ring" aria-hidden="true"></div>
    <div class="viewport" class:animating={ui.animating} style:transform data-testid="viewport">
      <!-- viewBox izvirnega SVG: 421 × 528 → razmerje stranic slike -->
      {#if flipping}
        <div class="flipper" class:to-bottom={flipping === 'bottom'} aria-hidden="true" data-testid="flipper">
          <img class="board face" src={boardTopUrl} alt="" width="421" height="528" draggable="false" />
          <img
            class="board face back"
            src={boardBottomUrl}
            alt=""
            width="421"
            height="528"
            draggable="false"
          />
        </div>
      {:else if ui.side === 'top'}
        <img
          class="board"
          src={boardTopUrl}
          alt={t('board.altTop')}
          width="421"
          height="528"
          draggable="false"
          data-testid="board-top"
        />
      {:else}
        <img
          class="board"
          src={boardBottomUrl}
          alt={t('board.altBottom')}
          width="421"
          height="528"
          draggable="false"
          data-testid="board-bottom"
        />
      {/if}
      <div class="layer" class:hidden={!!flipping} inert={!!flipping}>
        <Hotspots side={ui.side} {outlines} onfocusitem={onFocusItem} />
      </div>
    </div>
    {#if tip && ui.hovered}
      <Tooltip target={ui.hovered} x={tip.x} y={tip.y} below={tip.below} />
    {/if}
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
  .tool.on:not(:disabled) {
    color: var(--text-heading);
    background: #ffffff;
    cursor: pointer;
  }
  .tool.on:not(:disabled):hover {
    box-shadow: inset 0 0 0 1px var(--focus);
  }
  .tool[aria-pressed='true'] {
    box-shadow:
      inset 0 0 0 1px var(--focus),
      inset 0 -3px 0 var(--focus);
  }
  .zoom {
    width: 2rem;
    padding: 0.375rem 0;
    font-size: 0.9375rem;
  }
  .zoom-level {
    font-size: 0.6875rem;
    font-weight: 700;
    color: var(--text-muted);
    margin-right: 0.25rem;
  }
  .board-area {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
    container-type: size;
    touch-action: none;
  }
  .board-area.zoomed {
    cursor: grab;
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
  /* En transform za sliko in plast Hotspots. */
  .viewport {
    position: absolute;
    inset: 0;
    transform-origin: 0 0;
  }
  .viewport.animating {
    transition: transform 0.26s ease-out;
  }
  /* Slika zapolni okvir; object-fit ohrani razmerje (= preserveAspectRatio xMidYMid meet plasti Hotspots). */
  .board {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    user-select: none;
    pointer-events: none;
  }
  .layer {
    position: absolute;
    inset: 0;
    transition: opacity 0.15s;
  }
  .layer.hidden {
    opacity: 0;
    pointer-events: none;
  }
  /* 3D obrat: sprednja ploskev = zgornja stran, zadnja = spodnja (zasukana za 180°). */
  .flipper {
    position: absolute;
    inset: 0;
    transform-style: preserve-3d;
    animation: flip-to-top 0.7s ease-in-out both;
  }
  .flipper.to-bottom {
    animation-name: flip-to-bottom;
  }
  .face {
    backface-visibility: hidden;
  }
  .face.back {
    transform: rotateY(180deg);
  }
  @keyframes flip-to-bottom {
    from {
      transform: perspective(1600px) rotateY(0deg);
    }
    to {
      transform: perspective(1600px) rotateY(180deg);
    }
  }
  @keyframes flip-to-top {
    from {
      transform: perspective(1600px) rotateY(180deg);
    }
    to {
      transform: perspective(1600px) rotateY(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .viewport.animating {
      transition: none;
    }
  }
</style>
