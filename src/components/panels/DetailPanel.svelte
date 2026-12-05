<script lang="ts">
  import { i18n, t } from '../../i18n/index.svelte';
  import {
    board,
    datasheetUrl,
    partById,
    partCategoryColor,
    pinById,
    pinCategoryColor,
    pathsWithPart,
    pinsInGroup,
    pinsOfHeader,
  } from '../../lib/board';
  import { code, exampleFor, sourceUrl } from '../../lib/code';
  import type { Part, Pin, Supply } from '../../lib/types';
  import { focusPartOnBoard, select, ui } from '../../lib/ui.svelte';

  /**
   * Kartica izbranega pina ali dela z zavihki Funkcije · Električno · Koda · Povezano.
   * Zavihek brez podatkov se ne prikaže (nič izmišljenega); Koda samo pri delih z uradnim primerom App Lab.
   */
  type TabId = 'functions' | 'electrical' | 'code' | 'related';

  const pin = $derived(ui.selected?.kind === 'pin' ? pinById.get(ui.selected.id) : undefined);
  const part = $derived(ui.selected?.kind === 'part' ? partById.get(ui.selected.id) : undefined);

  const headerPart = (header: string) => partById.get(board.headers.find((h) => h.id === header)?.part ?? '');

  const PIN_TABS: TabId[] = ['functions', 'electrical', 'related'];
  function partTabs(p: Part): TabId[] {
    const tabs: TabId[] = [];
    if (p.features.length) tabs.push('functions');
    if (p.electrical) tabs.push('electrical');
    if (exampleFor(p.id)) tabs.push('code');
    if (p.header || p.related.length || pathsWithPart(p.id).length) tabs.push('related');
    return tabs;
  }
  const example = $derived(part ? exampleFor(part.id) : undefined);
  const partPaths = $derived(part ? pathsWithPart(part.id) : []);
  function showPath(id: string) {
    ui.paths = true;
    ui.path = id;
  }
  const tabs = $derived(pin ? PIN_TABS : part ? partTabs(part) : []);

  let chosen = $state<TabId>('functions');
  const active = $derived(tabs.includes(chosen) ? chosen : (tabs[0] ?? 'functions'));

  function onTabKey(e: KeyboardEvent) {
    const i = tabs.indexOf(active);
    let next = -1;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    chosen = tabs[next];
    document.getElementById(`tab-${chosen}`)?.focus();
  }

  const num = (n: number) => n.toLocaleString(i18n.lang === 'sl' ? 'sl-SI' : 'en-GB');
  /** Signalni pin = logični pin MCU ali MPU ali analogni avdio pin (ne napajanje, masa ali referenca). */
  const isSignal = (p: Pin) => p.domain === 'mcu' || p.domain === 'mpu' || p.category === 'audio';
  function inputText(i: NonNullable<Supply['input']>): string {
    if (i.voltageMin !== undefined && i.voltageMax !== undefined)
      return t('supply.inputRange', { min: num(i.voltageMin), max: num(i.voltageMax), page: i.page });
    if (i.maxCurrentA !== undefined)
      return t('supply.inputCurrent', { v: num(i.voltage ?? 0), a: num(i.maxCurrentA), page: i.page });
    return t('supply.inputVoltage', { v: num(i.voltage ?? 0), page: i.page });
  }

  const fnText = (f: string) => (f.startsWith('fn:') ? t(`fn.${f.slice(3)}`) : f);

  function choosePin(id: string) {
    const keepGroup = ui.group;
    select({ kind: 'pin', id });
    if (keepGroup && pinById.get(id)?.groups.includes(keepGroup)) ui.group = keepGroup;
  }
  function choosePart(id: string) {
    select({ kind: 'part', id });
    focusPartOnBoard(id);
  }
</script>

{#if !pin && !part}
  <p class="placeholder" data-testid="details-empty">{t('details.empty')}</p>
{:else}
  <div class="card" data-testid="details" data-selected={ui.selected?.id}>
    <div class="head" style:--cat={pin ? pinCategoryColor(pin.category) : partCategoryColor(part!.category)}>
      <span class="swatch" aria-hidden="true"></span>
      <div class="titles">
        <h3 class="name" data-testid="details-name">{pin ? pin.label : part!.label[i18n.lang]}</h3>
        <p class="sub">
          {#if pin}
            {t(`categories.${pin.category}.short`)} · {t('details.pinOf', {
              header: pin.header,
              n: pin.headerPin,
            })}
          {:else if part}
            {t(`partCategories.${part.category}`)}
          {/if}
        </p>
      </div>
      <button type="button" class="clear" onclick={() => select(null)}>
        <span aria-hidden="true">×</span><span class="visually-hidden">{t('details.clear')}</span>
      </button>
    </div>

    {#if pin}
      <div class="badges">
        {#if pin.domain}
          <span class="badge" class:mpu={pin.domain === 'mpu'} data-testid="voltage-badge">
            {t(`voltage.${pin.domain}`)}
          </span>
        {/if}
      </div>
      {#if pin.tolerant5V === 'no'}
        <p class="warn" role="note" data-testid="warn-5v">
          <strong>⚠ {t('voltage.warning')}:</strong>
          {t('voltage.no5v')}
        </p>
      {/if}
      {#if pin.tolerant5V === null && pin.domain === 'mcu'}
        <p class="warn unknown" role="note" data-testid="warn-5v-unknown">
          <strong>⚠ {t('voltage.warning')}:</strong>
          {t('voltage.unknown')}
        </p>
      {:else if pin.tolerant5V === null && pin.category === 'audio'}
        <p class="warn unknown" role="note" data-testid="warn-5v-unknown">
          <strong>⚠ {t('voltage.warning')}:</strong>
          {t('voltage.unknownShort')}
        </p>
      {/if}
      {#if pin.domain === 'mpu'}
        <p class="warn mpu" role="note" data-testid="warn-1v8">
          <strong>⚠ {t('voltage.warning')}:</strong>
          {t('voltage.mpuWarn')}
        </p>
      {/if}
    {/if}

    <p class="text">{pin ? pin.text[i18n.lang] : part!.text[i18n.lang]}</p>

    {#if tabs.length}
      <div class="tabs" role="tablist" aria-label={t('details.tabs')}>
        {#each tabs as tab (tab)}
          <button
            type="button"
            role="tab"
            id="tab-{tab}"
            class="tab"
            aria-selected={tab === active}
            aria-controls="panel-{tab}"
            tabindex={tab === active ? 0 : -1}
            onclick={() => (chosen = tab)}
            onkeydown={onTabKey}
          >
            {t(`details.tab.${tab}`)}
          </button>
        {/each}
      </div>

      {#each tabs as tab (tab)}
        <div
          class="panel"
          role="tabpanel"
          id="panel-{tab}"
          aria-labelledby="tab-{tab}"
          tabindex="0"
          hidden={tab !== active}
          data-testid="panel-{tab}"
        >
          {#if tab === 'functions'}
            <ul class="bullets">
              {#if pin}
                {#each pin.functions as f (f)}
                  <li><code>{fnText(f)}</code></li>
                {/each}
              {:else if part}
                {#each part.features as f, i (i)}
                  <li>{f[i18n.lang]}</li>
                {/each}
              {/if}
            </ul>
          {:else if tab === 'electrical'}
            {#if pin}
              <dl class="facts">
                {#if pin.domain && pin.domain !== 'power'}
                  <dt>{t('details.logic')}</dt>
                  <dd>{t(`voltage.${pin.domain}`)}</dd>
                {/if}
                {#if pin.tolerant5V}
                  <dt>{t('details.tolerance')}</dt>
                  <dd class:bad={pin.tolerant5V === 'no'}>
                    {pin.tolerant5V === 'no' ? t('voltage.no5v') : t(`voltage.${pin.tolerant5V}`)}
                  </dd>
                {:else if isSignal(pin)}
                  <dt>{t('details.tolerance')}</dt>
                  <dd class="bad" data-testid="tolerance-unknown">{t('voltage.notConfirmed')}</dd>
                {/if}
                {#if pin.supply}
                  {@const sup = pin.supply}
                  <dt>{t('supply.direction')}</dt>
                  <dd data-testid="supply-direction">{t(`supply.dir.${sup.direction}`)}</dd>
                  {#if sup.input}
                    <dt>{t('supply.asInput')}</dt>
                    <dd data-testid="supply-input">{inputText(sup.input)}</dd>
                  {/if}
                  {#if sup.output}
                    <dt>{t('supply.asOutput')}</dt>
                    <dd data-testid="supply-output">
                      {t('supply.output', { v: num(sup.output.voltage), page: sup.output.page })}
                      <span class="sub-note">{t('supply.noOutputCurrent')}</span>
                    </dd>
                  {/if}
                {/if}
                {#if pin.mcuPin}
                  <dt>{t('details.mcuPin')}</dt>
                  <dd><code>{pin.mcuPin}</code></dd>
                {/if}
                {#if pin.net}
                  <dt>{t('details.net')}</dt>
                  <dd><code>{pin.net}</code></dd>
                {/if}
                {#if pin.alias}
                  <dt>{t('details.alias')}</dt>
                  <dd><code>{pin.alias}</code></dd>
                {/if}
                <dt>{t('details.header')}</dt>
                <dd>{t('details.pinOf', { header: pin.header, n: pin.headerPin })}</dd>
              </dl>
              {#if pin.note}
                <p class="note"><strong>{t('details.note')}:</strong> {pin.note[i18n.lang]}</p>
              {/if}
              {#if pin.x === null}
                <p class="note">{t('details.noPosition')}</p>
              {/if}
            {:else if part?.electrical}
              <p class="note">{part.electrical[i18n.lang]}</p>
            {/if}
          {:else if tab === 'code' && example}
            <div class="code" data-testid="code-example">
              <p class="ex-name">
                <a href={sourceUrl(example.folder)} target="_blank" rel="noopener noreferrer">
                  {example.name} ↗
                </a>
              </p>
              <p class="ex-text">{example.text[i18n.lang]}</p>
              {#each example.blocks as block (block.file)}
                <h4 class="sect">{t(`code.${block.kind}`)}</h4>
                <!-- Drsno območje mora biti dosegljivo s tipkovnico (axe: scrollable-region-focusable). -->
                <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
                <pre class="snippet" role="region" tabindex="0" aria-label={t(`code.${block.kind}`)}><code
                    >{block.code}</code
                  ></pre>
                <a
                  class="lines"
                  href={sourceUrl(block.file, block)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t('code.lines', {
                    file: block.file.split('/').slice(-2).join('/'),
                    start: block.start,
                    end: block.end,
                  })} ↗
                </a>
              {/each}
              {#if example.more}
                {#each example.more as m (m.folder)}
                  <p class="ex-more">
                    {t('code.more')}
                    <a href={sourceUrl(m.folder)} target="_blank" rel="noopener noreferrer">{m.name} ↗</a>
                  </p>
                {/each}
              {/if}
              <p class="license">
                {t('code.license', { copyright: code.source.copyright, license: code.source.license })}
              </p>
            </div>
          {:else if tab === 'related'}
            {#if pin}
              {#if pin.groups.length}
                <h4 class="sect">{t('details.groups')}</h4>
                <div class="chips">
                  {#each pin.groups as g (g)}
                    <button
                      type="button"
                      class="chip"
                      aria-pressed={ui.group === g}
                      title={t('details.showGroup', { group: g })}
                      onclick={() => (ui.group = g)}
                    >
                      {g}
                    </button>
                  {/each}
                </div>
                {#if ui.group && pin.groups.includes(ui.group)}
                  <p class="note">{t(`groups.${ui.group}`)}</p>
                  <h4 class="sect">{t('details.groupPins', { group: ui.group })}</h4>
                  <div class="chips" data-testid="group-pins">
                    {#each pinsInGroup(ui.group) as gp (gp.id)}
                      <button
                        type="button"
                        class="chip pin-chip"
                        style:--cat={pinCategoryColor(gp.category)}
                        aria-current={gp.id === pin.id ? 'true' : undefined}
                        onclick={() => choosePin(gp.id)}
                      >
                        {gp.header === 'JDIGITAL' || gp.header === 'JANALOG'
                          ? gp.label
                          : `${gp.header} ${gp.label}`}
                      </button>
                    {/each}
                  </div>
                {/if}
              {/if}
              {@const hp = headerPart(pin.header)}
              {#if hp}
                <h4 class="sect">{t('details.header')}</h4>
                <button type="button" class="link" onclick={() => choosePart(hp.id)}>
                  {hp.label[i18n.lang]}
                </button>
              {/if}
            {:else if part}
              {#if part.header}
                <h4 class="sect">{t('details.headerPins')}</h4>
                <div class="chips" data-testid="header-pins">
                  {#each pinsOfHeader(part.header) as hp (hp.id)}
                    <button
                      type="button"
                      class="chip pin-chip"
                      style:--cat={pinCategoryColor(hp.category)}
                      onclick={() => choosePin(hp.id)}
                    >
                      {hp.headerPin} · {hp.label}
                    </button>
                  {/each}
                </div>
              {/if}
              {#if partPaths.length}
                <h4 class="sect">{t('details.paths')}</h4>
                <div class="chips" data-testid="part-paths">
                  {#each partPaths as p (p.id)}
                    <button
                      type="button"
                      class="chip pin-chip"
                      style:--cat={pinCategoryColor(p.category)}
                      aria-pressed={ui.paths && ui.path === p.id}
                      onclick={() => showPath(p.id)}
                    >
                      {p.label[i18n.lang]}
                    </button>
                  {/each}
                </div>
              {/if}
              {#if part.related.length}
                <h4 class="sect">{t('details.relatedParts')}</h4>
                <div class="chips">
                  {#each part.related as rid (rid)}
                    {@const rp = partById.get(rid)}
                    {#if rp}
                      <button type="button" class="chip" onclick={() => choosePart(rid)}>
                        {rp.label[i18n.lang]}
                      </button>
                    {/if}
                  {/each}
                </div>
              {/if}
            {/if}
          {/if}
        </div>
      {/each}
    {/if}

    {#if (pin ?? part)?.datasheetPage}
      {@const page = (pin ?? part)!.datasheetPage!}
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
      <a
        class="ds ref"
        href={board.meta.datasheet.referenceUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('details.referenceAria', { page, rev: board.meta.datasheet.revision })}
        data-testid="reference-link"
      >
        {t('details.reference', { rev: board.meta.datasheet.revision })} ↗
      </a>
    {/if}
  </div>
{/if}

<style>
  .placeholder {
    margin: 0;
    font-size: 0.875rem;
    line-height: 1.5;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-height: 0;
    overflow: auto;
    flex: 1;
  }
  .head {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
  }
  .head .swatch {
    flex: none;
    width: 0.875rem;
    height: 0.875rem;
    margin-top: 0.3rem;
    background: var(--cat);
    clip-path: polygon(3px 0, 100% 0, 100% calc(100% - 3px), calc(100% - 3px) 100%, 0 100%, 0 3px);
  }
  .titles {
    flex: 1;
    min-width: 0;
  }
  .name {
    margin: 0;
    font-family: var(--font-heading);
    font-weight: 800;
    font-size: 1.125rem;
    color: var(--text-heading);
    overflow-wrap: anywhere;
  }
  .sub {
    margin: 0.125rem 0 0;
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-muted);
  }
  .clear {
    flex: none;
    border: 0;
    width: 1.75rem;
    height: 1.75rem;
    font-size: 1.125rem;
    line-height: 1;
    color: var(--text-heading);
    background: #ffffff;
    box-shadow: inset 0 0 0 1px #b4c5d3;
    cursor: pointer;
  }
  .badges {
    display: flex;
    gap: 0.375rem;
    flex-wrap: wrap;
  }
  .badge {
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
    margin: 0;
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
  .text {
    margin: 0;
    font-size: 0.875rem;
    line-height: 1.5;
    color: var(--text-body);
  }
  .tabs {
    display: flex;
    gap: 0.25rem;
    border-bottom: 1px solid #b4c5d3;
  }
  .tab {
    border: 0;
    padding: 0.3125rem 0.625rem;
    font: inherit;
    font-size: 0.75rem;
    font-weight: 800;
    color: var(--text-muted);
    background: transparent;
    cursor: pointer;
  }
  .tab[aria-selected='true'] {
    color: var(--text-heading);
    box-shadow: inset 0 -3px 0 var(--focus);
  }
  .panel {
    font-size: 0.8125rem;
    line-height: 1.45;
    color: var(--text-body);
  }
  .bullets {
    margin: 0;
    padding-left: 1.1rem;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  code {
    font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
    font-size: 0.8125rem;
    color: var(--text-heading);
  }
  .facts {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 0.25rem 0.75rem;
    margin: 0;
  }
  dt {
    font-weight: 800;
    color: var(--text-heading);
  }
  dd {
    margin: 0;
  }
  .sub-note {
    display: block;
    font-size: 0.75rem;
    color: var(--text-muted);
  }
  dd.bad {
    color: #a3200f;
    font-weight: 800;
  }
  .note {
    margin: 0.375rem 0 0;
  }
  .sect {
    margin: 0.5rem 0 0.25rem;
    font-size: 0.6875rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-heading);
  }
  .code {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  .ex-name,
  .ex-text,
  .ex-more,
  .license {
    margin: 0;
  }
  .ex-name a {
    font-weight: 800;
    color: var(--focus);
  }
  .snippet {
    margin: 0;
    padding: 0.375rem 0.5rem;
    max-height: 11rem;
    overflow: auto;
    font-size: 0.6875rem;
    line-height: 1.4;
    background: #f2f6fa;
    box-shadow:
      inset 0 0 0 1px #c9d6e1,
      inset 3px 0 0 var(--focus);
  }
  .snippet code {
    font-size: inherit;
    white-space: pre;
  }
  .lines {
    font-size: 0.6875rem;
    font-weight: 700;
    color: var(--focus);
  }
  .license {
    margin-top: 0.25rem;
    font-size: 0.6875rem;
    color: var(--text-muted);
  }
  .sect:first-child {
    margin-top: 0;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  .chip,
  .link {
    border: 0;
    padding: 0.1875rem 0.5rem;
    font: inherit;
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-heading);
    background: #ffffff;
    box-shadow: inset 0 0 0 1px #b4c5d3;
    cursor: pointer;
  }
  .chip[aria-pressed='true'],
  .chip[aria-current='true'] {
    box-shadow:
      inset 0 0 0 1px var(--focus),
      inset 0 -3px 0 var(--focus);
  }
  .pin-chip {
    box-shadow:
      inset 0 0 0 1px #b4c5d3,
      inset 3px 0 0 var(--cat);
  }
  .pin-chip[aria-current='true'] {
    box-shadow:
      inset 0 0 0 2px var(--focus),
      inset 3px 0 0 var(--cat);
  }
  .ds.ref {
    margin-top: -0.25rem;
    font-weight: 700;
    color: var(--text-muted);
  }
  .ds {
    align-self: flex-start;
    font-size: 0.75rem;
    font-weight: 800;
    color: var(--focus);
  }
</style>
