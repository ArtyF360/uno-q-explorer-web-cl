<script lang="ts">
  import { t } from '../../i18n/index.svelte';
  import { currentOwner, endOverlay, focusAfterUpdate, ui } from '../../lib/ui.svelte';

  /**
   * Vrstica pod ploščo v učnem načinu (D-060): kdo zdaj upravlja ploščo in ali klik na ploščo šteje kot odgovor.
   * Med prekrivanjem pomočnika je tu tudi »Nazaj na dejavnost« (vidno ne glede na zavihek desnega stolpca).
   */
  const owner = $derived(currentOwner());

  // Gumb izgine: fokus gre na zavihek dejavnosti, ki spet upravlja ploščo.
  function back() {
    endOverlay();
    focusAfterUpdate(`learn-tab-${ui.learnTab}`);
  }
</script>

{#if ui.mode === 'learn'}
  <div class="owner" data-testid="board-owner" data-owner={owner} data-picking={ui.picking}>
    <p role="status">
      <strong>{t(`owner.${owner}`)}</strong>
      {ui.picking ? t('owner.clickAnswer') : t('owner.clickInspect')}
    </p>
    {#if ui.overlay === 'helper'}
      <button type="button" class="back" data-testid="owner-back" onclick={back}>
        {t('owner.back')}
      </button>
    {/if}
  </div>
{/if}

<style>
  .owner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    min-height: 1.75rem;
    padding: 0.125rem 0.5rem;
    font-size: 0.75rem;
    line-height: 1.35;
    color: var(--text-body);
    background: #ffffff;
    box-shadow: inset 3px 0 0 var(--focus);
  }
  .owner p {
    margin: 0;
  }
  .owner strong {
    color: var(--text-heading);
  }
  .back {
    flex: none;
    border: 0;
    padding: 0.25rem 0.5rem;
    font: inherit;
    font-weight: 700;
    color: var(--text-heading);
    background: #ffffff;
    box-shadow: inset 0 0 0 1px #b4c5d3;
    cursor: pointer;
  }
</style>
