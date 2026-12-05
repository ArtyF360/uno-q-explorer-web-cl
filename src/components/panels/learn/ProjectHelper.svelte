<script lang="ts">
  import { i18n, t } from '../../../i18n/index.svelte';
  import { untrack } from 'svelte';
  import { board, datasheetUrl, pinCategoryColor } from '../../../lib/board';
  import { advise, type SensorVoltage } from '../../../lib/learn';
  import type { MarkTone, Pin } from '../../../lib/types';
  import { fitBoard, frameItems, markAll, select, showSide, ui } from '../../../lib/ui.svelte';

  /**
   * Pomočnik projekta: otrok izbere, kako senzor pošilja podatke, s kakšno napetostjo se napaja in s kakšno
   * napetostjo pošilja signal; stran predlaga pine na konektorjih 3,3 V, napajanje in opozorila s stranmi
   * datasheeta (D-049, D-054). Pri neznani napetosti priklopa ne predlaga.
   */
  const headerPart = (h: string) => board.headers.find((x) => x.id === h)?.part ?? h.toLowerCase();
  const VOLTS: SensorVoltage[] = ['3v3', '5v', 'unknown'];
  const BUS = ['spi', 'uart'];
  let ifaceId = $state<string | null>(null);
  let supply = $state<SensorVoltage | null>(null);
  let signalVolt = $state<SensorVoltage | null>(null);

  const iface = $derived(board.helper.interfaces.find((i) => i.id === ifaceId));
  const advice = $derived(iface && supply && signalVolt ? advise(iface, supply, signalVolt) : null);

  // Panel ostane nameščen tudi v drugih načinih (D-057): oznake postavi samo v učnem načinu, ob vrnitvi
  // vanj pa predlog spet pokaže na plošči.
  $effect(() => {
    if (ui.mode !== 'learn') return;
    if (!advice) {
      ui.marks = {};
      return;
    }
    if (!advice.connect) {
      // Brez znanih napetosti ni predloga priklopa: nič označenega, celotna plošča.
      ui.marks = {};
      untrack(() => {
        select(null);
        fitBoard();
      });
      return;
    }
    // Pin brez lege na plošči (QWIIC, KI-009) označi njegov konektor.
    const pins = (list: Pin[], tone: MarkTone) =>
      markAll(
        list.map((p) =>
          p.x === null
            ? { kind: 'part' as const, id: headerPart(p.header) }
            : { kind: 'pin' as const, id: p.id },
        ),
        tone,
      );
    // Pri 5 V signalu analogno ali I²C pini potrebujejo delilnik / pretvornik nivojev: oranžna oznaka.
    const care = signalVolt === '5v' && (ifaceId === 'analog' || ifaceId === 'i2c');
    const power = [
      advice.power!,
      advice.gnd!,
      ...advice.buses.flatMap((b) => (b.power && b.gnd ? [b.power, b.gnd] : [])),
    ];
    const signal = [...advice.signal, ...advice.buses.flatMap((b) => [b.sda, b.scl])];
    ui.marks = { ...pins(power, 'hint'), ...pins(signal, care ? 'warn' : 'ok') };
    // Nov predlog je nov kontekst: stara izbira se počisti, plošča pokaže vse predlagane pine (D-052).
    const all = [...signal, ...power];
    untrack(() => {
      select(null);
      if (ui.side !== 'top') showSide('top');
      frameItems(
        all.map((p) =>
          p.x === null
            ? { kind: 'part' as const, id: headerPart(p.header) }
            : { kind: 'pin' as const, id: p.id },
        ),
      );
    });
  });

  function choosePin(p: Pin) {
    showSide('top');
    select({ kind: 'pin', id: p.id });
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
