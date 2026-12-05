<script lang="ts">
  import { i18n, t } from '../../i18n/index.svelte';
  import { board, datasheetUrl, partById, pathById, pinCategoryColor, visibleOn } from '../../lib/board';
  import { focusPartOnBoard, select, ui } from '../../lib/ui.svelte';

  /**
   * Pas signalnih poti (prikaz B): seznam poti, ki jih opiše datasheet. Izbrana pot pokaže zaporedje
   * delov; deli na drugi strani plošče so označeni, klik nanje obrne ploščo.
   */
  const path = $derived(ui.path ? pathById.get(ui.path) : undefined);

  function choosePart(id: string) {
    select({ kind: 'part', id });
    focusPartOnBoard(id);
  }
</script>

<div class="band" id="path-band" role="region" aria-label={t('paths.title')} data-testid="path-band">
  <div class="list" role="group" aria-label={t('paths.choose')}>
    {#each board.paths as p (p.id)}
      <button
        type="button"
        class="path-btn"
        style:--cat={pinCategoryColor(p.category)}
        aria-pressed={ui.path === p.id}
        data-path={p.id}
        onclick={() => (ui.path = ui.path === p.id ? null : p.id)}
      >
        {p.label[i18n.lang]}
      </button>
    {/each}
  </div>
  {#if path}
    <div class="detail" style:--cat={pinCategoryColor(path.category)} data-testid="path-detail">
      <p class="chain">
        {#each path.stages as stage, i (i)}
          {#if i > 0}<span class="arrow" aria-hidden="true">→</span>{/if}
          {#each stage as id, j (id)}
            {@const part = partById.get(id)}
            {#if part}
              {#if j > 0}<span class="sep">,</span>{/if}
              <button type="button" class="step" onclick={() => choosePart(id)}>
                <span class="num" aria-hidden="true">{i + 1}</span>
                {part.label[i18n.lang]}
                {#if !visibleOn({ kind: 'part', id }, ui.side)}
                  <span class="other">({t(ui.side === 'top' ? 'paths.onBottom' : 'paths.onTop')})</span>
                {/if}
              </button>
            {/if}
          {/each}
        {/each}
      </p>
      <p class="text">
        {path.text[i18n.lang]}
        {#if path.note}<strong>{path.note[i18n.lang]}</strong>{/if}
        <a
          href={datasheetUrl(path.page)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('details.datasheetAria', { page: path.page, rev: board.meta.datasheet.revision })}
        >
          {t('paths.page', { page: path.page })} ↗
        </a>
      </p>
    </div>
  {:else}
    <p class="hint">{t('paths.hint')}</p>
  {/if}
</div>

<style>
  .band {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    padding: 0.375rem 0.5rem;
    background: linear-gradient(180deg, #ffffff, #e2edf5);
    box-shadow: inset 0 0 0 1px #b4c5d3;
    clip-path: polygon(
      0.5rem 0,
      100% 0,
      100% calc(100% - 0.5rem),
      calc(100% - 0.5rem) 100%,
      0 100%,
      0 0.5rem
    );
  }
  .list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  .path-btn {
    border: 0;
    padding: 0.1875rem 0.5rem;
    font: inherit;
    font-size: 0.6875rem;
    font-weight: 700;
    color: var(--text-heading);
    background: #ffffff;
    box-shadow:
      inset 0 0 0 1px #b4c5d3,
      inset 3px 0 0 var(--cat);
    cursor: pointer;
  }
  .path-btn[aria-pressed='true'] {
    box-shadow:
      inset 0 0 0 1px var(--focus),
      inset 3px 0 0 var(--cat),
      inset 0 -3px 0 var(--focus);
  }
  .detail {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding-left: 0.5rem;
    box-shadow: inset 3px 0 0 var(--cat);
  }
  .chain,
  .text,
  .hint {
    margin: 0;
    font-size: 0.75rem;
    line-height: 1.4;
    color: var(--text-body);
  }
  .hint {
    color: var(--text-muted);
    font-weight: 600;
  }
  .chain {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem;
  }
  .step {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    border: 0;
    padding: 0.125rem 0.375rem;
    font: inherit;
    font-weight: 800;
    color: var(--text-heading);
    background: #ffffff;
    box-shadow: inset 0 0 0 1px #b4c5d3;
    cursor: pointer;
  }
  .num {
    display: inline-grid;
    place-items: center;
    width: 1rem;
    height: 1rem;
    border-radius: 50%;
    font-size: 0.625rem;
    color: #ffffff;
    background: var(--text-heading);
  }
  .other {
    font-weight: 600;
    color: var(--text-muted);
  }
  .arrow {
    font-weight: 800;
    color: var(--text-heading);
  }
  .text a {
    font-weight: 700;
    color: var(--focus);
  }
</style>
