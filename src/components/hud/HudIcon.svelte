<script lang="ts">
  /**
   * 26 px ikona s prirezanimi vogali, prelivom v barvi kategorije, svetlim robom in nežnim odsevom.
   * Okrasna: vedno aria-hidden, pomen nosi besedilo ob njej.
   */
  type IconName = 'filter' | 'list' | 'board' | 'info' | 'legend' | 'spec';
  let { name, color = '#2B6CA3' }: { name: IconName; color?: string } = $props();

  const paths: Record<IconName, string> = {
    filter: 'M4 6h16l-6 7v5l-4 2v-7z',
    list: 'M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01',
    board: 'M6 4h12v16H6zM9 8h6v5H9zM3 9h3M3 13h3M18 9h3M18 13h3',
    info: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 11v6M12 7.5v.01',
    legend: 'M4 5h4v4H4zM4 15h4v4H4zM11 7h9M11 17h9',
    spec: 'M5 19V11M10 19V5M15 19v-6M20 19V9',
  };
</script>

<span class="icon chip-cut-s" style:--ic={color} aria-hidden="true">
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d={paths[name]} />
  </svg>
</span>

<style>
  .icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 1.625rem;
    height: 1.625rem;
    color: #ffffff;
    background:
      linear-gradient(160deg, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0) 45%),
      linear-gradient(
        135deg,
        color-mix(in srgb, var(--ic) 70%, white),
        var(--ic) 60%,
        color-mix(in srgb, var(--ic) 75%, black)
      );
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.55),
      inset 0 -2px 3px rgba(0, 0, 0, 0.2);
  }
  svg {
    width: 1rem;
    height: 1rem;
  }
</style>
