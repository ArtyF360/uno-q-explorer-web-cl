<script lang="ts">
  import Header from './components/layout/Header.svelte';
  import CategoryChips from './components/layout/CategoryChips.svelte';
  import HudFrame from './components/hud/HudFrame.svelte';
  import BoardStage from './components/board/BoardStage.svelte';
  import PartList from './components/panels/PartList.svelte';
  import AssistPanel from './components/panels/AssistPanel.svelte';
  import OwnerStatus from './components/board/OwnerStatus.svelte';
  import SpecsStrip from './components/panels/SpecsStrip.svelte';
  import ComparePanel from './components/panels/ComparePanel.svelte';
  import LearnPanel from './components/panels/LearnPanel.svelte';
  import { i18n, t } from './i18n/index.svelte';
  import { focusExists, homeSide } from './lib/board';
  import { formatHash, parseHash } from './lib/hash';
  import { select, setMode, showSide, ui } from './lib/ui.svelte';
  import { cubicOut } from 'svelte/easing';

  // <html lang> sledi izbranemu jeziku (preklop brez ponovnega nalaganja).
  $effect(() => {
    document.documentElement.lang = i18n.lang;
    document.title = `${t('app.title')} – ${t('app.tagline')}`;
  });

  // Stanje v URL: #pin=D13, #part=stm32u585, #side=bottom, #view=compare (povezavo lahko deliš).
  function applyHash() {
    const h = parseHash(location.hash);
    if (h.mode !== ui.mode) setMode(h.mode);
    const sel = h.selected;
    const exists = sel && focusExists(sel);
    if (h.side) showSide(h.side);
    if (exists) select(sel);
    else if (sel) select(null);
    if (exists && h.side) showSide(h.side);
  }
  applyHash();
  $effect(() => {
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  });
  $effect(() => {
    const sel = ui.selected;
    const hash = formatHash(sel, ui.side, sel ? homeSide(sel) : null, ui.mode);
    if (hash !== location.hash) history.replaceState(null, '', hash || location.pathname + location.search);
  });

  /**
   * Prilagodljiv delovni prostor (D-057): isti trije stolpci, razporejeni glede na način.
   * Raziskovanje in primerjava: stranski panel · plošča · Podrobnosti. Učni način: plošča · učni panel ·
   * Podrobnosti (učna vsebina → učne dejavnosti → pomoč v kontekstu). Stolpce prerazporedi ključen {#each},
   * zato se komponente ne namestijo znova (plošča, Podrobnosti in dejavnosti obdržijo stanje), vrstni red
   * fokusa pa sledi vidnemu vrstnemu redu.
   */
  type Slot = 'aside' | 'board' | 'right';
  const layout = $derived(ui.mode === 'learn' ? 'learn' : 'explore');
  const order = $derived<Slot[]>(
    layout === 'learn' ? ['board', 'aside', 'right'] : ['aside', 'board', 'right'],
  );
  const ASIDE = {
    explore: { id: 'parts', title: 'parts.title', icon: 'list', cat: 'var(--cat-digital)' },
    compare: { id: 'compare', title: 'compare.frame', icon: 'list', cat: 'var(--cat-analog)' },
    learn: { id: 'learn', title: 'learn.title', icon: 'info', cat: 'var(--cat-soc-gpio)' },
  } as const;
  const aside = $derived(ASIDE[ui.mode]);

  // Ob menjavi razporeditve stolpec zdrsne na novo mesto (prostorska orientacija); širina se spremeni takoj.
  const reduceMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  function slide(_node: Element, { from, to }: { from: DOMRect; to: DOMRect }) {
    const dx = from.left - to.left;
    if (reduceMotion || Math.abs(dx) < 1) return { duration: 0 };
    return {
      duration: 260,
      easing: cubicOut,
      css: (_t: number, u: number) => `transform: translateX(${u * dx}px)`,
    };
  }

  let legendOpen = $state(true);
  // Ob prvi izbiri ali ob odprtju pomočnika projekta se legenda zloži, da imajo podrobnosti oziroma pomočnik
  // prostor (pri vseh ciljnih ločljivostih 16 : 9 je razmerje enako). Ko jo uporabnik sam odpre ali zapre,
  // se to ne zgodi več.
  let legendTouched = false;
  $effect(() => {
    const helperOpen = layout === 'learn' && ui.assistTab === 'helper';
    if ((ui.selected || helperOpen) && !legendTouched) legendOpen = false;
  });
</script>

<div class="app">
  <Header />

  <div class="filters" aria-label={t('filters.title')} role="region">
    <span class="filters-title">{t('filters.title')}</span>
    <CategoryChips mode="filters" />
  </div>

  <main class="main" class:learn={layout === 'learn'} data-layout={layout}>
    {#each order as slot (slot)}
      <div class="slot slot-{slot}" data-slot={slot} animate:slide>
        {#if slot === 'aside'}
          <HudFrame id={aside.id} title={t(aside.title)} icon={aside.icon} cat={aside.cat} class="col">
            <!-- Vsi trije paneli ostanejo nameščeni: dejavnost učnega načina ob vrnitvi nadaljuje (D-057). -->
            <div class="pane" hidden={ui.mode !== 'explore'}><PartList /></div>
            <div class="pane" hidden={ui.mode !== 'compare'}><ComparePanel /></div>
            <div class="pane" hidden={ui.mode !== 'learn'}><LearnPanel /></div>
          </HudFrame>
        {:else if slot === 'board'}
          <HudFrame id="board" title={t('board.title')} icon="board" cat="var(--cat-mipi-dsi)" class="col">
            <BoardStage />
            <OwnerStatus />
          </HudFrame>
        {:else}
          <div class="right col">
            <!-- Učni način: kontekstna pomoč (Podrobnosti · Pomočnik projekta), D-060. -->
            <HudFrame
              id="details"
              title={t(layout === 'learn' ? 'assist.title' : 'details.title')}
              icon="info"
              cat="var(--cat-soc-gpio)"
              class="grow"
            >
              <AssistPanel tabs={layout === 'learn'} />
            </HudFrame>

            <HudFrame id="legend" title={t('legend.title')} icon="legend" cat="var(--cat-other)">
              <button
                type="button"
                class="legend-toggle"
                aria-expanded={legendOpen}
                aria-controls="legend-list"
                onclick={() => {
                  legendTouched = true;
                  legendOpen = !legendOpen;
                }}
              >
                {legendOpen ? t('legend.hide') : t('legend.show')}
              </button>
              <div id="legend-list" hidden={!legendOpen}>
                <CategoryChips mode="legend" />
              </div>
            </HudFrame>
          </div>
        {/if}
      </div>
    {/each}
  </main>

  <HudFrame id="specs" title={t('specs.title')} icon="spec" cat="var(--cat-analog)" class="specs">
    <SpecsStrip />
  </HudFrame>

  <footer class="footer">{t('app.source')}</footer>
</div>

<style>
  .app {
    position: relative;
    height: 100vh;
    display: grid;
    grid-template-rows: auto auto minmax(0, 1fr) auto auto;
    gap: 0.75rem;
    padding: 0.75rem 1rem 0.5rem;
    isolation: isolate;
  }
  /* Tehnična mreža v ozadju (okras, 10–25 % prosojnosti). */
  .app::before {
    content: '';
    position: fixed;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    /* Okrasno ožičenje PCB (KI-005): bledo, za okvirji, nikoli ne vodi do pinov. */
    background:
      url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='640' height='448' viewBox='0 0 640 448'><g fill='none' stroke='%234e9db4' stroke-opacity='0.16' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M0 56h120l32 32h168'/><path d='M0 72h112l32 32h96l24 24v64'/><path d='M640 40H500l-28 28v92l20 20h148'/><path d='M380 0v52l-24 24h-60'/><path d='M396 0v60l-28 28H300'/><path d='M60 448V340l28-28h132l20-20'/><path d='M76 448V348l24-24h128'/><path d='M640 300H540l-36 36v112'/><path d='M640 316H548l-28 28v104'/><path d='M0 240h48l24-24h60'/><path d='M420 448V400l20-20h70'/></g><g fill='%23f3f8fb' stroke='%234e9db4' stroke-opacity='0.22' stroke-width='2'><circle cx='320' cy='88' r='5'/><circle cx='264' cy='192' r='5'/><circle cx='296' cy='76' r='5'/><circle cx='300' cy='88' r='4'/><circle cx='240' cy='292' r='5'/><circle cx='228' cy='324' r='5'/><circle cx='132' cy='216' r='5'/><circle cx='510' cy='380' r='5'/><circle cx='492' cy='180' r='5'/></g></svg>")
        0 0 / 40rem 28rem,
      linear-gradient(rgba(165, 189, 205, 0.22) 1px, transparent 1px) 0 0 / 2rem 2rem,
      linear-gradient(90deg, rgba(165, 189, 205, 0.22) 1px, transparent 1px) 0 0 / 2rem 2rem,
      linear-gradient(rgba(78, 157, 180, 0.12) 1px, transparent 1px) 0 0 / 8rem 8rem,
      linear-gradient(90deg, rgba(78, 157, 180, 0.12) 1px, transparent 1px) 0 0 / 8rem 8rem;
  }
  .filters {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .filters-title {
    font-family: var(--font-heading);
    font-weight: 800;
    font-size: 0.75rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-heading);
  }
  /*
   * Razmerja (D-057): raziskovanje ≈ 20 % · 55 % · 25 %, učni način ≈ 46 % · 28 % · 26 %. Stranska stolpca imata
   * najmanjšo širino v rem (besedilo se skalira z oknom) in največjo, da vrstice ostanejo berljive; plošča dobi
   * preostanek. Pri vseh ciljnih ločljivostih (od 1280 px) so vsi trije stolpci uporabni hkrati.
   */
  .main {
    display: grid;
    grid-template-columns: clamp(17rem, 20%, 30rem) minmax(0, 1fr) clamp(22rem, 25%, 36rem);
    grid-template-areas: 'aside board right';
    gap: 1rem;
    min-height: 0;
  }
  .main.learn {
    grid-template-columns: minmax(0, 1fr) clamp(20rem, 28%, 38rem) clamp(20rem, 26%, 34rem);
    grid-template-areas: 'board aside right';
  }
  .slot {
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    min-width: 0;
    min-height: 0;
  }
  .slot-aside {
    grid-area: aside;
  }
  .slot-board {
    grid-area: board;
  }
  .slot-right {
    grid-area: right;
  }
  .main :global(.col) {
    min-height: 0;
  }
  .pane {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .pane[hidden] {
    display: none;
  }
  .right {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .right :global(.grow) {
    flex: 1;
    min-height: 0;
  }
  #legend-list {
    overflow: auto;
    min-height: 0;
  }
  .legend-toggle {
    align-self: flex-start;
    border: 0;
    padding: 0.25rem 0.5rem;
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-heading);
    background: #ffffff;
    box-shadow: inset 0 0 0 1px #b4c5d3;
    cursor: pointer;
  }
  .footer {
    font-size: 0.6875rem;
    font-weight: 600;
    color: var(--text-muted);
    text-align: right;
  }
</style>
