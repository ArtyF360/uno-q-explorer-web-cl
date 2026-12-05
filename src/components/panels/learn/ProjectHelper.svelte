<script lang="ts">
  import { i18n, t } from '../../../i18n/index.svelte';
  import { untrack } from 'svelte';
  import { board, datasheetUrl, pinCategoryColor } from '../../../lib/board';
  import { advise, type Advice, type SensorVoltage } from '../../../lib/learn';
  import type { MarkTone, Pin, Selection } from '../../../lib/types';
  import {
    boardContext,
    endOverlay,
    focusAfterUpdate,
    markAll,
    registerOwner,
    showOverlay,
    ui,
  } from '../../../lib/ui.svelte';

  /**
   * Pomočnik projekta: otrok izbere, kako senzor pošilja podatke, s kakšno napetostjo se napaja in s kakšno
   * napetostjo pošilja signal; stran predlaga pine na konektorjih 3,3 V, napajanje in opozorila s stranmi
   * datasheeta (D-049, D-054). Pri neznani napetosti priklopa ne predlaga.
   * Pomočnik je kontekstna pomoč v desnem stolpcu (D-060): ploščo označi samo na zahtevo »Pokaži na plošči«
   * (prekrivanje, lastnik `helper`), dotlej je pasiven in ne spremeni oznak, izbire ali klikov dejavnosti.
   */
  const ctx = boardContext('helper');
  const headerPart = (h: string) => board.headers.find((x) => x.id === h)?.part ?? h.toLowerCase();
  const VOLTS: SensorVoltage[] = ['3v3', '5v', 'unknown'];
  const BUS = ['spi', 'uart'];
  let ifaceId = $state<string | null>(null);
  let supply = $state<SensorVoltage | null>(null);
  let signalVolt = $state<SensorVoltage | null>(null);

  const iface = $derived(board.helper.interfaces.find((i) => i.id === ifaceId));
  const advice = $derived(iface && supply && signalVolt ? advise(iface, supply, signalVolt) : null);

  // Pin brez lege na plošči (QWIIC, KI-009) predstavlja njegov konektor.
  const onBoard = (p: Pin): Selection =>
    p.x === null ? { kind: 'part', id: headerPart(p.header) } : { kind: 'pin', id: p.id };
  const pins = (list: Pin[], tone: MarkTone) => markAll(list.map(onBoard), tone);

  /** Predlog na plošči: napajanje modro, signal zeleno (oranžno, če potrebuje delilnik / pretvornik nivojev). */
  function show(a: Advice) {
    const care = signalVolt === '5v' && (ifaceId === 'analog' || ifaceId === 'i2c');
    const power = [a.power!, a.gnd!, ...a.buses.flatMap((b) => (b.power && b.gnd ? [b.power, b.gnd] : []))];
    const signal = [...a.signal, ...a.buses.flatMap((b) => [b.sda, b.scl])];
    ctx.marks({ ...pins(power, 'hint'), ...pins(signal, care ? 'warn' : 'ok') });
    if (ui.side !== 'top') ctx.side('top');
    ctx.frame([...signal, ...power].map(onBoard));
  }

  // Prevzem konteksta (»Pokaži na plošči«): predlog se pokaže samo, če je veljaven.
  $effect(() =>
    registerOwner('helper', {
      restore: () => {
        if (advice?.connect) show(advice);
      },
    }),
  );

  // Sprememba izbir med prekrivanjem: nov predlog je nov kontekst (stara izbira se počisti, D-052); če predloga
  // ni več (manjka izbira ali neznana napetost), se prekrivanje varno konča in dejavnost obnovi svoj kontekst.
  $effect(() => {
    const a = advice;
    untrack(() => {
      if (!ctx.active) return;
      if (!a?.connect) return endOverlay();
      ctx.select(null);
      show(a);
    });
  });

  /** Čip pina: pin pokaže na plošči (prekrivanje) in odpre njegove Podrobnosti; ne šteje kot odgovor kviza. */
  function choosePin(p: Pin) {
    if (!ctx.active) showOverlay();
    ctx.select({ kind: 'pin', id: p.id });
    ui.assistTab = 'details';
    // Panel pomočnika se skrije: fokus gre na zavihek Podrobnosti (ne na skriti čip).
    focusAfterUpdate('assist-tab-details');
  }

  // Gumba se zamenjata na istem mestu; fokus ostane na gumbu, ki ga nadomesti.
  function showOnBoard() {
    showOverlay();
    focusAfterUpdate('helper-back');
  }
  function backToActivity() {
    endOverlay();
    focusAfterUpdate('helper-show', 'assist-tab-helper');
  }

  /** Ponastavitev samo pomočnika: izbire se izbrišejo, prekrivanje se konča. */
  function reset() {
    ifaceId = null;
    supply = null;
    signalVolt = null;
  }

  function onRadioKey(e: KeyboardEvent, ids: string[], cur: string | null, set: (id: string) => void) {
    const i = cur ? ids.indexOf(cur) : -1;
    let n = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % ids.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + ids.length) % ids.length;
    if (n < 0) return;
    e.preventDefault();
    set(ids[n]);
    ((e.currentTarget as HTMLElement).parentElement?.children[n] as HTMLElement | undefined)?.focus();
  }
</script>

{#snippet pinChip(p: Pin)}
  <button
    type="button"
    class="mp-chip"
    style:--cat={pinCategoryColor(p.category)}
    data-pin-chip={p.id}
    onclick={() => choosePin(p)}
  >
    {p.label} <small>{p.header}</small>
  </button>
{/snippet}

{#snippet voltGroup(kind: 'supply' | 'signal', cur: SensorVoltage | null, set: (v: SensorVoltage) => void)}
  <h3 class="mp-head" id="helper-{kind}">{t(`learn.helper.${kind}Q`)}</h3>
  <div class="mp-chips" role="radiogroup" aria-labelledby="helper-{kind}">
    {#each VOLTS as v (v)}
      <button
        type="button"
        role="radio"
        class="mp-chip"
        aria-checked={cur === v}
        tabindex={cur === v || (!cur && v === VOLTS[0]) ? 0 : -1}
        {...{ [`data-${kind}`]: v }}
        onclick={() => set(v)}
        onkeydown={(e) => onRadioKey(e, VOLTS, cur, (id) => set(id as SensorVoltage))}
      >
        {t(`learn.helper.v${v}`)}
      </button>
    {/each}
  </div>
{/snippet}

<div class="mp" data-testid="helper">
  <p class="mp-muted">{t('learn.helper.intro')}</p>

  <h3 class="mp-head" id="helper-iface">{t('learn.helper.iface')}</h3>
  <div class="mp-chips" role="radiogroup" aria-labelledby="helper-iface">
    {#each board.helper.interfaces as it (it.id)}
      <button
        type="button"
        role="radio"
        class="mp-chip"
        aria-checked={ifaceId === it.id}
        tabindex={ifaceId === it.id || (!ifaceId && it === board.helper.interfaces[0]) ? 0 : -1}
        data-iface={it.id}
        onclick={() => (ifaceId = it.id)}
        onkeydown={(e) =>
          onRadioKey(
            e,
            board.helper.interfaces.map((x) => x.id),
            ifaceId,
            (id) => (ifaceId = id),
          )}
      >
        {it.label[i18n.lang]}
      </button>
    {/each}
  </div>

  {@render voltGroup('supply', supply, (v) => (supply = v))}
  {@render voltGroup('signal', signalVolt, (v) => (signalVolt = v))}

  <div class="mp-actions">
    {#if ui.overlay === 'helper'}
      <button
        type="button"
        class="mp-btn"
        id="helper-back"
        data-testid="helper-back"
        onclick={backToActivity}
      >
        {t('owner.back')}
      </button>
    {:else if advice?.connect && ui.mode === 'learn'}
      <button type="button" class="mp-btn" id="helper-show" data-testid="helper-show" onclick={showOnBoard}>
        {t('learn.helper.show')}
      </button>
    {/if}
    {#if ifaceId || supply || signalVolt}
      <button type="button" class="mp-btn secondary" data-testid="helper-reset" onclick={reset}>
        {t('learn.reset')}
      </button>
    {/if}
  </div>

  <div aria-live="polite" class="mp" data-testid="helper-result">
    {#if advice && iface && !advice.connect}
      <p class="mp-feedback no" role="note" data-testid="helper-unknown">⚠ {t('learn.helper.unknown')}</p>
    {:else if advice && iface}
      <h3 class="mp-head">{t('learn.helper.result')}</h3>
      {#if advice.buses.length}
        <p class="label">{t('learn.helper.buses')}</p>
        <ul class="mp-list buses" data-testid="helper-buses">
          {#each advice.buses as b (b.group)}
            <li class="bus" data-bus={b.group}>
              <span class="bus-name">{t('learn.helper.bus', { bus: b.group, header: b.sda.header })}</span>
              <span class="mp-chips">
                {@render pinChip(b.sda)}{@render pinChip(b.scl)}
                {#if b.power}{@render pinChip(b.power)}{/if}
                {#if b.gnd}{@render pinChip(b.gnd)}{/if}
              </span>
              <a href={datasheetUrl(b.sda.datasheetPage!)} target="_blank" rel="noopener noreferrer">
                {t('compare.page', { page: b.sda.datasheetPage! })} ↗
              </a>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="label">{BUS.includes(iface.id) ? t('learn.helper.signalBus') : t('learn.helper.signal')}</p>
        <div class="mp-chips" data-testid="helper-signal">
          {#each advice.signal as p (p.id)}{@render pinChip(p)}{/each}
        </div>
      {/if}
      <p class="label">{t('learn.helper.power')}</p>
      <div class="mp-chips" data-testid="helper-power">{@render pinChip(advice.power!)}</div>
      <p class="label">{t('learn.helper.gnd')}</p>
      <div class="mp-chips">{@render pinChip(advice.gnd!)}</div>
    {/if}
    {#if advice && iface}
      <h3 class="mp-head">{t('learn.helper.notes')}</h3>
      <ul class="mp-list notes" data-testid="helper-notes">
        {#each advice.notes as key (key)}
          {@const n = board.helper.notes[key]}
          <li class="mp-note" data-note={key}>
            {n.text[i18n.lang]}
            <a href={datasheetUrl(n.page)} target="_blank" rel="noopener noreferrer">
              {t('compare.page', { page: n.page })} ↗
            </a>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="mp-muted">{t('learn.helper.choose')}</p>
    {/if}
  </div>
</div>

<style>
  .label {
    font-weight: 800;
    color: var(--text-heading);
  }
  .notes {
    gap: 0.375rem;
  }
  .buses {
    gap: 0.5rem;
  }
  .bus {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 0.5rem;
  }
  .bus-name {
    font-weight: 700;
    color: var(--text-heading);
  }
</style>
