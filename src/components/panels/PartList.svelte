<script lang="ts">
  import { i18n, t } from '../../i18n/index.svelte';
  import { partCategoryColor, partsOn } from '../../lib/board';
  import type { Side } from '../../lib/types';
  import { focusPartOnBoard, same, select, ui } from '../../lib/ui.svelte';

  /** Seznam delov: klik izbere del, ga približa in označi na plošči. */
  let { side = 'top' }: { side?: Side } = $props();
  const parts = $derived(partsOn(side));

  function choose(id: string) {
    select({ kind: 'part', id });
    focusPartOnBoard(id);
  }
</script>

<p class="hint">{t('parts.hint')}</p>
<ul class="list" aria-label={t('parts.listLabel')} data-testid="part-list">
  {#each parts as part (part.id)}
    {@const sel = { kind: 'part', id: part.id } as const}
    <li>
      <button
        type="button"
        class="item"
        class:selected={same(ui.selected, sel)}
        style:--cat={partCategoryColor(part.category)}
        aria-pressed={same(ui.selected, sel)}
        data-part={part.id}
        onclick={() => choose(part.id)}
        onpointerenter={() => (ui.hovered = sel)}
        onpointerleave={() => same(ui.hovered, sel) && (ui.hovered = null)}
      >
        <span class="swatch" aria-hidden="true"></span>
        <span class="name">{part.label[i18n.lang]}</span>
      </button>
    </li>
  {/each}
</ul>

<style>
  .hint {
    margin: 0 0 0.5rem;
    font-size: 0.75rem;
    line-height: 1.4;
    color: var(--text-muted);
    font-weight: 600;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    overflow: auto;
    min-height: 0;
    flex: 1;
  }
  .item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    border: 0;
    padding: 0.3125rem 0.5rem 0.3125rem 0.625rem;
    font: inherit;
    font-size: 0.8125rem;
    font-weight: 700;
    text-align: left;
    color: var(--text-heading);
    background: var(--zebra-b);
    box-shadow: inset 3px 0 0 var(--cat);
    cursor: pointer;
  }
  li:nth-child(odd) .item {
    background: var(--zebra-a);
  }
  .item:hover {
    box-shadow:
      inset 3px 0 0 var(--cat),
      inset 0 0 0 1px #8fa8bc;
  }
  .item.selected {
    background: #ffffff;
    box-shadow:
      inset 5px 0 0 var(--cat),
      inset 0 0 0 2px var(--focus);
  }
  .swatch {
    flex: none;
    width: 0.625rem;
    height: 0.625rem;
    background: var(--cat);
  }
</style>
