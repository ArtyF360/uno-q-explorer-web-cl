<script lang="ts">
  import { i18n, t } from '../../../i18n/index.svelte';
  import { board, datasheetUrl, pinCategoryColor } from '../../../lib/board';
  const headerPart = (h: string) => board.headers.find((x) => x.id === h)?.part ?? h.toLowerCase();
  import { advise, type SensorVoltage } from '../../../lib/learn';
  import type { MarkTone, Pin } from '../../../lib/types';
  import { frameItems, markAll, select, showSide, ui } from '../../../lib/ui.svelte';
  import { untrack } from 'svelte';

  /**
   * Pomočnik projekta: otrok izbere, kako senzor pošilja podatke in s kakšno napetostjo dela; stran
   * predlaga pine na konektorjih 3,3 V, napajanje in opozorila s stranmi datasheeta (D-049).
   */
  const VOLTS: SensorVoltage[] = ['3v3', '5v', 'unknown'];
  const BUS = ['i2c', 'spi', 'uart'];
  let ifaceId = $state<string | null>(null);
  let volt = $state<SensorVoltage | null>(null);

  const iface = $derived(board.helper.interfaces.find((i) => i.id === ifaceId));
  const advice = $derived(iface && volt ? advise(iface, volt) : null);

  $effect(() => {
    if (!advice) {
      ui.marks = {};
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
    // Pri 5 V analogno ali I²C pini potrebujejo delilnik / pretvornik nivojev: oranžna oznaka.
    const care = volt === '5v' && (ifaceId === 'analog' || ifaceId === 'i2c');
    ui.marks = { ...pins([advice.power, advice.gnd], 'hint'), ...pins(advice.signal, care ? 'warn' : 'ok') };
    // Nov predlog je nov kontekst: stara izbira se počisti, plošča pokaže vse predlagane pine (D-052).
    const all = [...advice.signal, advice.power, advice.gnd];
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

  <h3 class="mp-head" id="helper-volt">{t('learn.helper.volt')}</h3>
  <div class="mp-chips" role="radiogroup" aria-labelledby="helper-volt">
    {#each VOLTS as v (v)}
      <button
        type="button"
        role="radio"
        class="mp-chip"
        aria-checked={volt === v}
        tabindex={volt === v || (!volt && v === VOLTS[0]) ? 0 : -1}
        data-volt={v}
        onclick={() => (volt = v)}
        onkeydown={(e) => onRadioKey(e, VOLTS, volt, (id) => (volt = id as SensorVoltage))}
      >
        {t(`learn.helper.v${v}`)}
      </button>
    {/each}
  </div>

  <div aria-live="polite" class="mp" data-testid="helper-result">
    {#if advice && iface}
      <h3 class="mp-head">{t('learn.helper.result')}</h3>
      <p class="label">{BUS.includes(iface.id) ? t('learn.helper.signalBus') : t('learn.helper.signal')}</p>
      <div class="mp-chips" data-testid="helper-signal">
        {#each advice.signal as p (p.id)}{@render pinChip(p)}{/each}
      </div>
      <p class="label">{t('learn.helper.power')}</p>
      <div class="mp-chips" data-testid="helper-power">{@render pinChip(advice.power)}</div>
      <p class="label">{t('learn.helper.gnd')}</p>
      <div class="mp-chips">{@render pinChip(advice.gnd)}</div>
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
</style>
