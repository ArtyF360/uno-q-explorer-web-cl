<script lang="ts">
  import { i18n, t, tn } from '../../i18n/index.svelte';
  import { partById, partCategoryColor, pinById, pinCategoryColor } from '../../lib/board';
  import { portal } from '../../lib/portal';
  import { search, type Hit } from '../../lib/search';
  import { focusPartOnBoard, select, ui } from '../../lib/ui.svelte';

  /**
   * Iskalnik pinov in funkcij (combobox): zadetki se označijo na plošči, seznam pod poljem pokaže
   * pine in dele obeh strani. Izbira zadetka ga izbere (in po potrebi obrne ploščo).
   */
  const MAX = 40;
  const fnText = (f: string) => t(`fn.${f.slice(3)}`);
  const hits = $derived(search(ui.query, i18n.lang, fnText));
  let open = $state(false);
  let anchor = $state<HTMLDivElement>()!;
  let active = $state(-1);

  function label(h: Hit): string {
    return h.kind === 'pin'
      ? (pinById.get(h.id)?.label ?? h.id)
      : (partById.get(h.id)?.label[i18n.lang] ?? h.id);
  }
  function sub(h: Hit): string {
    const side = t(h.side === 'top' ? 'search.top' : 'search.bottom');
    if (h.kind === 'pin') {
      const p = pinById.get(h.id)!;
      return `${t(`categories.${p.category}.short`)} · ${t('details.pinOf', { header: p.header, n: p.headerPin })} · ${side}`;
    }
    const p = partById.get(h.id)!;
    return `${t(`partCategories.${p.category}`)} · ${side}`;
  }
  function color(h: Hit): string {
    return h.kind === 'pin'
      ? pinCategoryColor(pinById.get(h.id)!.category)
      : partCategoryColor(partById.get(h.id)!.category);
  }

  function choose(h: Hit) {
    select({ kind: h.kind, id: h.id });
    if (h.kind === 'part') focusPartOnBoard(h.id);
    open = false;
    active = -1;
  }

  function onKeydown(e: KeyboardEvent) {
    const n = Math.min(hits.length, MAX);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      open = true;
      active = n ? (active + 1) % n : -1;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      active = n ? (active - 1 + n) % n : -1;
    } else if (e.key === 'Enter') {
      const h = hits[active >= 0 ? active : 0];
      if (h) {
        e.preventDefault();
        choose(h);
      }
    } else if (e.key === 'Escape') {
      if (open) open = false;
      else ui.query = '';
      active = -1;
    }
  }
</script>

<div class="search" role="search" bind:this={anchor}>
  <label class="visually-hidden" for="search-input">{t('search.label')}</label>
  <input
    id="search-input"
    type="search"
    role="combobox"
    autocomplete="off"
    spellcheck="false"
    aria-expanded={open && !!ui.query}
    aria-controls="search-results"
    aria-autocomplete="list"
    aria-activedescendant={open && active >= 0 ? `search-opt-${active}` : undefined}
    placeholder={t('search.placeholder')}
    data-testid="search"
    bind:value={ui.query}
    oninput={() => {
      open = true;
      active = -1;
    }}
    onfocus={() => (open = true)}
    onblur={() => setTimeout(() => (open = false), 150)}
    onkeydown={onKeydown}
  />
  <span class="visually-hidden" aria-live="polite" data-testid="search-count">
    {ui.query ? (hits.length ? tn('search.count', hits.length) : t('search.none')) : ''}
  </span>
  {#if open && ui.query}
    <ul
      class="search-results"
      id="search-results"
      role="listbox"
      use:portal={anchor}
      aria-label={t('search.results')}
      data-testid="search-results"
    >
      {#each hits.slice(0, MAX) as h, i (`${h.kind}-${h.id}`)}
        <li
          id="search-opt-{i}"
          role="option"
          class="opt"
          class:active={i === active}
          aria-selected={i === active}
          style:--cat={color(h)}
          data-hit="{h.kind}-{h.id}"
          onmousedown={(e) => {
            e.preventDefault();
            choose(h);
          }}
        >
          <span class="swatch" aria-hidden="true"></span>
          <span class="name">{label(h)}</span>
          <span class="sub">{sub(h)}</span>
        </li>
      {:else}
        <li class="none" role="presentation">{t('search.none')}</li>
      {/each}
      {#if hits.length > MAX}
        <li class="none" role="presentation">{t('search.more', { n: hits.length - MAX })}</li>
      {/if}
    </ul>
  {/if}
</div>

<style>
  .search {
    position: relative;
  }
  input {
    width: 14rem;
    padding: 0.5rem 0.75rem;
    border: 1px solid #9cb0c0;
    border-radius: 0;
    background: #ffffff;
    font-size: 0.8125rem;
    color: var(--text-heading);
  }
  input::placeholder {
    color: var(--text-muted);
  }
  .search-results {
    z-index: 50;
    width: 20rem;
    max-height: 22rem;
    overflow: auto;
    margin: 0;
    padding: 0.25rem;
    list-style: none;
    background: #ffffff;
    box-shadow:
      0 0 0 1px #9cb0c0,
      0 0.5rem 1.25rem rgba(16, 45, 73, 0.18);
  }
  .opt {
    display: grid;
    grid-template-columns: auto 1fr;
    column-gap: 0.4375rem;
    padding: 0.3125rem 0.5rem;
    cursor: pointer;
    box-shadow: inset 3px 0 0 var(--cat);
  }
  .opt:nth-child(odd) {
    background: var(--zebra-a);
  }
  .opt:nth-child(even) {
    background: var(--zebra-b);
  }
  .opt.active,
  .opt:hover {
    background: #d6e6f3;
  }
  .swatch {
    grid-row: span 2;
    align-self: center;
    width: 0.625rem;
    height: 0.625rem;
    background: var(--cat);
  }
  .name {
    font-size: 0.8125rem;
    font-weight: 800;
    color: var(--text-heading);
    overflow-wrap: anywhere;
  }
  .sub {
    font-size: 0.6875rem;
    font-weight: 600;
    color: var(--text-muted);
  }
  .none {
    padding: 0.375rem 0.5rem;
    font-size: 0.75rem;
    color: var(--text-muted);
  }
</style>
