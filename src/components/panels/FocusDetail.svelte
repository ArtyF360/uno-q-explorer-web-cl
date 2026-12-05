<script lang="ts">
  import { i18n, t, tn } from '../../i18n/index.svelte';
  import {
    board,
    compareItem,
    datasheetUrl,
    partById,
    pathById,
    pinById,
    pinCategoryColor,
    pinsInGroup,
    r3Url,
    visibleOn,
  } from '../../lib/board';
  import type { Focus, Pin } from '../../lib/types';
  import { select, ui } from '../../lib/ui.svelte';

  /**
   * Podrobnosti skupine elementov (D-052): signalna / napajalna pot, skupina pinov ali postavka
   * primerjave. Pokaže razlago, sodelujoče elemente (klik izbere element), električne posebnosti iz
   * podatkov pinov in delov ter vir v datasheetu. Nič ni izmišljeno: vse prihaja iz `board.json`.
   */
  let { focus }: { focus: Exclude<Focus, { kind: 'pin' | 'part' }> } = $props();

  const TONE: Record<string, string> = { ok: '#1fa47a', warn: '#e9a93a', new: '#8a5cd6' };
  const path = $derived(focus.kind === 'path' ? pathById.get(focus.id) : undefined);
  const groupPins = $derived(focus.kind === 'group' ? pinsInGroup(focus.id) : []);
  const item = $derived(focus.kind === 'compare' ? compareItem(focus.id) : undefined);
  const itemGroup = $derived(
    item ? board.compare.groups.find((g) => g.items.some((i) => i.id === item.id)) : undefined,
  );

  /** Deli poti z napetostjo domene (procesor 1,8 V, mikrokrmilnik 3,3 V) – iz kategorije dela. */
  const pathDomains = $derived(
    path
      ? [...new Set(path.stages.flat())]
          .map((id) => partById.get(id)!)
          .filter((p) => p && (p.category === 'mpu' || p.category === 'mcu'))
      : [],
  );

  const labels = (pins: Pin[]) =>
    pins
      .map((p) => (p.header === 'JDIGITAL' || p.header === 'JANALOG' ? p.label : `${p.header} ${p.label}`))
      .join(', ');
  /** Pini, katerih električne posebnosti (napetost, 5 V) pokažemo: pini skupine ali postavke primerjave. */
  const elecPins = $derived(
    focus.kind === 'group'
      ? groupPins
      : item
        ? item.pins.map((id) => pinById.get(id)).filter((p): p is Pin => !!p)
        : [],
  );
  const domains = $derived([
    ...new Set(elecPins.map((p) => p.domain).filter((d) => d === 'mcu' || d === 'mpu')),
  ]);
  const no5v = $derived(elecPins.filter((p) => p.tolerant5V === 'no'));
  const unknown5v = $derived(
    elecPins.filter((p) => p.tolerant5V === null && (p.domain === 'mcu' || p.category === 'audio')),
  );
  const pages = $derived(
    focus.kind === 'group'
      ? [...new Set(groupPins.map((p) => p.datasheetPage).filter((n): n is number => !!n))].sort(
          (a, b) => a - b,
        )
      : path
        ? [path.page]
        : item
          ? [item.page]
          : [],
  );

  const otherSide = (sel: { kind: 'pin' | 'part'; id: string }) =>
    !visibleOn(sel, ui.side) ? t(ui.side === 'top' ? 'paths.onBottom' : 'paths.onTop') : '';
  const pinName = (p: Pin) =>
    p.header === 'JDIGITAL' || p.header === 'JANALOG' ? p.label : `${p.header} ${p.label}`;

  const title = $derived(
    path ? path.label[i18n.lang] : item ? item.label[i18n.lang] : focus.kind === 'group' ? focus.id : '',
  );
  const color = $derived(
    path
      ? pinCategoryColor(path.category)
      : item && itemGroup
        ? TONE[itemGroup.tone]
        : groupPins[0]
          ? pinCategoryColor(groupPins[0].category)
          : 'var(--focus)',
  );
</script>

{#snippet electrical()}
  {#if domains.length || no5v.length || unknown5v.length}
    <h4 class="sect">{t('focus.electrical')}</h4>
    <div data-testid="focus-electrical">
      {#each domains as d (d)}
        <span class="badge" class:mpu={d === 'mpu'}>{t(`voltage.${d}`)}</span>
      {/each}
      {#if domains.includes('mpu')}
        <p class="warn mpu" role="note">
          <strong>⚠ {t('voltage.warning')}:</strong>
          {t('voltage.mpuWarn')}
        </p>
      {/if}
      {#if no5v.length}
        <p class="warn" role="note" data-testid="focus-no5v">
          <strong>⚠ {t('voltage.warning')}:</strong>
          {t('focus.no5v', { pins: labels(no5v) })}
        </p>
      {/if}
      {#if unknown5v.length}
        <p class="warn unknown" role="note">
          <strong>⚠ {t('voltage.warning')}:</strong>
          {t('focus.unknown5v', { pins: labels(unknown5v) })}
        </p>
      {/if}
    </div>
  {/if}
{/snippet}

<div class="card" data-testid="details" data-selected={focus.id} data-kind={focus.kind}>
  <div class="head" style:--cat={color}>
    <span class="swatch" aria-hidden="true"></span>
    <div class="titles">
      <h3 class="name" data-testid="details-name">{title}</h3>
      <p class="sub" data-testid="details-kind">
        {#if path}
          {t('focus.path')} · {t(`categories.${path.category}.name`)}
        {:else if focus.kind === 'group'}
          {t('focus.group')} · {tn('focus.pinCount', groupPins.length)}
        {:else if itemGroup}
          {t('compare.title')} · {t(`compare.groups.${itemGroup.id}`)}
        {/if}
      </p>
    </div>
    <button type="button" class="clear" onclick={() => select(null)}>
      <span aria-hidden="true">×</span><span class="visually-hidden">{t('details.clear')}</span>
    </button>
  </div>

  {#if path}
    <p class="text">{path.text[i18n.lang]}</p>
    <h4 class="sect">{t('focus.steps')}</h4>
    <ol class="steps" data-testid="focus-members">
      {#each path.stages as stage, i (i)}
        <li>
          <span class="num" aria-hidden="true">{i + 1}</span>
          <span class="chips">
            {#each stage as id (id)}
              {@const part = partById.get(id)}
              {#if part}
                <button type="button" class="chip" onclick={() => select({ kind: 'part', id })}>
                  {part.label[i18n.lang]}
                  {#if otherSide({ kind: 'part', id })}<small>({otherSide({ kind: 'part', id })})</small>{/if}
                </button>
              {/if}
            {/each}
          </span>
        </li>
      {/each}
    </ol>
    {#if path.note || pathDomains.length}
      <h4 class="sect">{t('focus.electrical')}</h4>
      <div data-testid="focus-electrical">
        {#if path.note}<p class="note">{path.note[i18n.lang]}</p>{/if}
        {#if pathDomains.length}
          <ul class="facts">
            {#each pathDomains as p (p.id)}
              <li><strong>{p.label[i18n.lang]}</strong>: {t(`partCategories.${p.category}`)}</li>
            {/each}
          </ul>
        {/if}
      </div>
    {/if}
  {:else if focus.kind === 'group'}
    <p class="text">{t(`groups.${focus.id}`)}</p>
    <h4 class="sect">{t('details.groupPins', { group: focus.id })}</h4>
    <div class="chips" data-testid="group-pins">
      {#each groupPins as gp (gp.id)}
        <button
          type="button"
          class="chip pin-chip"
          style:--cat={pinCategoryColor(gp.category)}
          onclick={() => select({ kind: 'pin', id: gp.id })}
        >
          {pinName(gp)}
          {#if otherSide({ kind: 'pin', id: gp.id })}<small>
              ({otherSide({ kind: 'pin', id: gp.id })})
            </small>{/if}
        </button>
      {/each}
    </div>
    {@render electrical()}
  {:else if item}
    <p class="text">{item.text[i18n.lang]}</p>
    {#if item.r3}
      <p class="text r3" data-testid="focus-r3">
        <strong>{t('compare.r3')}:</strong>
        {item.r3.text[i18n.lang]}
        <a
          class="ds"
          href={r3Url(item.r3.page)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('compare.r3PageAria', { page: item.r3.page, sku: board.compare.r3.sku })}
        >
          {t('compare.r3Page', { page: item.r3.page })} ↗
        </a>
      </p>
    {/if}
    {#if item.parts.length || item.pins.length}
      <h4 class="sect">{t('focus.members')}</h4>
      <div class="chips" data-testid="focus-members">
        {#each item.parts as id (id)}
          <button type="button" class="chip" onclick={() => select({ kind: 'part', id })}>
            {partById.get(id)?.label[i18n.lang]}
          </button>
        {/each}
        {#each item.pins as id (id)}
          {@const p = pinById.get(id)}
          {#if p}
            <button
              type="button"
              class="chip pin-chip"
              style:--cat={pinCategoryColor(p.category)}
              onclick={() => select({ kind: 'pin', id })}
            >
              {pinName(p)}
            </button>
          {/if}
        {/each}
      </div>
    {/if}
    {@render electrical()}
  {/if}

  {#if pages.length}
    <h4 class="sect">{t('focus.source')}</h4>
    <p class="links">
      {#each pages as page (page)}
        <a
          class="ds"
          href={datasheetUrl(page)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('details.datasheetAria', { page, rev: board.meta.datasheet.revision })}
          data-testid="datasheet-link"
        >
          {t('details.datasheet', { page, rev: board.meta.datasheet.revision })} ↗
        </a>
      {/each}
    </p>
  {/if}
</div>

<style>
  .r3 {
    padding-left: 0.5rem;
    border-left: 3px solid #b4c5d3;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-height: 0;
    overflow: auto;
    font-size: 0.8125rem;
    line-height: 1.45;
    color: var(--text-body);
  }
  .head {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
  }
  .swatch {
    flex: none;
    width: 0.875rem;
    height: 0.875rem;
    margin-top: 0.3125rem;
    background: var(--cat);
  }
  .titles {
    flex: 1;
    min-width: 0;
  }
  .name {
    font-size: 1.125rem;
    font-weight: 800;
    line-height: 1.2;
  }
  .sub {
    margin: 0.125rem 0 0;
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-muted);
  }
  .clear {
    flex: none;
    width: 1.75rem;
    height: 1.75rem;
    border: 0;
    font-size: 1.125rem;
    font-weight: 800;
    color: var(--text-heading);
    background: #ffffff;
    box-shadow: inset 0 0 0 1px #b4c5d3;
    cursor: pointer;
  }
  .text,
  .note {
    margin: 0;
  }
  .note {
    padding-left: 0.5rem;
    box-shadow: inset 3px 0 0 #e9a93a;
  }
  .sect {
    margin: 0.25rem 0 0;
    font-family: var(--font-heading);
    font-size: 0.6875rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-heading);
  }
  .steps {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .steps li {
    display: flex;
    align-items: center;
    gap: 0.375rem;
  }
  .num {
    flex: none;
    display: inline-grid;
    place-items: center;
    width: 1.125rem;
    height: 1.125rem;
    border-radius: 50%;
    font-size: 0.6875rem;
    font-weight: 800;
    color: #ffffff;
    background: var(--text-heading);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  .chip {
    border: 0;
    padding: 0.1875rem 0.5rem;
    font: inherit;
    font-size: 0.75rem;
    font-weight: 800;
    color: var(--text-heading);
    background: #ffffff;
    box-shadow: inset 0 0 0 1px #b4c5d3;
    cursor: pointer;
  }
  .pin-chip {
    box-shadow:
      inset 0 0 0 1px #b4c5d3,
      inset 3px 0 0 var(--cat);
  }
  .chip small {
    font-weight: 600;
    color: var(--text-muted);
  }
  .facts {
    margin: 0.25rem 0 0;
    padding-left: 1rem;
  }
  .badge {
    display: inline-block;
    margin-right: 0.25rem;
    padding: 0.1875rem 0.5rem;
    font-size: 0.75rem;
    font-weight: 800;
    color: var(--text-heading);
    background: #e8f1f8;
    box-shadow: inset 0 -3px 0 var(--cat-digital);
  }
  .badge.mpu {
    box-shadow: inset 0 -3px 0 var(--cat-soc-gpio);
  }
  .warn {
    margin: 0.375rem 0 0;
    padding: 0.375rem 0.5rem;
    font-size: 0.8125rem;
    line-height: 1.4;
    color: #7a1a0c;
    background: #fdecea;
    box-shadow: inset 3px 0 0 #c62828;
  }
  .warn.unknown {
    color: #6b3d00;
    background: #fff4e0;
    box-shadow: inset 3px 0 0 #b26a00;
  }
  .warn.mpu {
    color: #3f2370;
    background: #f1ebfb;
    box-shadow: inset 3px 0 0 var(--cat-soc-gpio);
  }
  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.75rem;
    margin: 0;
  }
  .ds {
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--focus);
  }
</style>
