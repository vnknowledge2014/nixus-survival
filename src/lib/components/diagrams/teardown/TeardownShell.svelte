<script lang="ts">
  import type { Snippet } from 'svelte';
  import { appStore } from '../../../state/store.svelte';

  export interface TelemetryItem {
    label: string;
    value: string;
    tone?: 'normal' | 'accent' | 'sage' | 'warn';
  }

  interface Props {
    title: string;
    subtitle?: string;
    telemetry: TelemetryItem[];
    tourActive?: boolean;
    onToggleTour?: () => void;
    runCmd?: string;
    runLabel?: string;
    onRunCommand?: (cmd: string) => void;
    stage: Snippet;
    controls: Snippet;
  }

  let {
    title,
    subtitle,
    telemetry,
    tourActive = false,
    onToggleTour,
    runCmd,
    runLabel,
    onRunCommand,
    stage,
    controls,
  }: Props = $props();

  const vi = $derived(appStore.locale === 'vi');
</script>

<div class="td-shell">
  <div class="iso-backdrop td-stage-frame">
    {@render stage()}
  </div>

  <div class="td-dock" role="region" aria-label={title}>
    <div class="td-header-row">
      <div class="td-title-block">
        <span class="td-kicker mono">TEARDOWN 2.5D</span>
        <span class="td-title">{title}</span>
        {#if subtitle}
          <span class="td-sub mono">{subtitle}</span>
        {/if}
      </div>

      <div class="td-head-actions">
        {#if onToggleTour}
          <button
            type="button"
            class="td-action-btn"
            class:active={tourActive}
            aria-pressed={tourActive}
            onclick={onToggleTour}
          >
            {#if tourActive}
              {vi ? '⏸ Dừng Tour' : '⏸ Stop Tour'}
            {:else}
              {vi ? '▶ Tự động Tour' : '▶ Auto-Tour'}
            {/if}
          </button>
        {/if}

        {#if runCmd && onRunCommand}
          <button
            type="button"
            class="td-run-btn mono"
            onclick={() => onRunCommand?.(runCmd)}
          >
            ▶ {runLabel ?? runCmd}
          </button>
        {/if}
      </div>
    </div>

    <div class="td-controls-row">
      {@render controls()}
    </div>

    <div class="td-telemetry-grid">
      {#each telemetry as item (item.label)}
        <div class="td-gauge" class:tone-accent={item.tone === 'accent'} class:tone-sage={item.tone === 'sage'} class:tone-warn={item.tone === 'warn'}>
          <span class="td-gauge-label">{item.label}</span>
          <span class="td-gauge-value mono tabular">{item.value}</span>
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .td-shell {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    width: 100%;
  }

  .td-stage-frame {
    width: 100%;
    aspect-ratio: 720 / 410;
    border-radius: var(--radius-md);
    position: relative;
    overflow: hidden;
    background-color: var(--paper);
    background-image:
      radial-gradient(circle at 50% 50%, transparent 55%, var(--paper-card) 100%),
      repeating-linear-gradient(26.565deg, var(--grid-stroke) 0 1px, transparent 1px 28px),
      repeating-linear-gradient(-26.565deg, var(--grid-stroke) 0 1px, transparent 1px 28px);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .td-stage-frame :global(svg) {
    width: 100%;
    height: auto;
    display: block;
    transition:
      transform 280ms cubic-bezier(0.16, 1, 0.3, 1),
      opacity 220ms cubic-bezier(0.65, 0, 0.35, 1);
  }

  .td-dock {
    background: var(--paper-elevated);
    border: 1px solid var(--rule-strong);
    border-radius: var(--radius-md);
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 9px;
    min-width: 0;
  }

  .td-header-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    min-width: 0;
  }

  .td-title-block {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 8px;
    min-width: 0;
  }

  .td-kicker {
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    padding: 2px 6px;
    border-radius: 5px;
    background: var(--tray-fill);
    color: var(--tray-ink);
  }

  .td-title {
    font-size: 0.84rem;
    font-weight: 700;
    color: var(--ink);
  }

  .td-sub {
    font-size: 0.72rem;
    color: var(--muted);
    overflow-wrap: anywhere;
  }

  .td-head-actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
  }

  .td-action-btn,
  .td-run-btn {
    padding: 4px 10px;
    border-radius: var(--radius-sm);
    font-size: 0.74rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    transition:
      border-color 140ms ease,
      background-color 140ms ease,
      color 140ms ease;
  }

  .td-action-btn {
    border: 1px solid var(--rule-strong);
    background: var(--paper-card);
    color: var(--ink);
  }

  .td-action-btn:hover,
  .td-action-btn.active {
    border-color: var(--accent);
    background: var(--accent-tint);
    color: var(--accent);
  }

  .td-run-btn {
    border: 1px solid var(--accent-btn);
    background: var(--accent-btn);
    color: var(--accent-btn-text);
  }

  .td-run-btn:hover {
    filter: brightness(1.06);
  }

  .td-controls-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 10px;
    min-width: 0;
  }

  .td-controls-row :global(.td-pill-group) {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
  }

  .td-controls-row :global(.td-pill) {
    padding: 4px 9px;
    border-radius: 6px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-card);
    color: var(--ink);
    font-size: 0.74rem;
    font-weight: 600;
    cursor: pointer;
    transition:
      border-color 140ms ease,
      background-color 140ms ease,
      color 140ms ease;
  }

  .td-controls-row :global(.td-pill:hover) {
    border-color: var(--accent);
    color: var(--accent);
  }

  .td-controls-row :global(.td-pill.active) {
    border-color: var(--accent);
    background: var(--accent-tint);
    color: var(--accent);
    font-weight: 700;
  }

  .td-controls-row :global(.td-slider-wrap) {
    display: flex;
    align-items: center;
    flex: 1 1 220px;
    gap: 8px;
    min-width: 0;
    max-width: 100%;
  }

  .td-controls-row :global(.td-slider-label) {
    font-size: 0.74rem;
    font-weight: 600;
    color: var(--muted);
    white-space: nowrap;
    flex-shrink: 0;
  }

  .td-controls-row :global(.td-slider) {
    flex: 1 1 60px;
    width: 100%;
    min-width: 0;
    accent-color: var(--accent-btn);
    cursor: pointer;
  }

  .td-controls-row :global(.td-slider-val) {
    font-size: 0.74rem;
    font-weight: 700;
    color: var(--accent);
    white-space: nowrap;
    flex-shrink: 0;
  }

  .td-telemetry-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(128px, 1fr));
    gap: 6px;
    min-width: 0;
  }

  .td-gauge {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 6px 8px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--rule);
    background: var(--paper-card);
    min-width: 0;
  }

  .td-gauge.tone-accent {
    border-color: var(--accent-tint-strong);
    background: var(--accent-tint);
  }

  .td-gauge.tone-sage {
    border-color: var(--sage);
    background: var(--sage-tint);
  }

  .td-gauge.tone-warn {
    border-color: var(--accent);
    background: var(--accent-blush);
  }

  .td-gauge-label {
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .td-gauge-value {
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--ink);
    overflow-wrap: anywhere;
  }

  .td-gauge.tone-accent .td-gauge-value,
  .td-gauge.tone-warn .td-gauge-value {
    color: var(--accent);
  }

  .td-gauge.tone-sage .td-gauge-value {
    color: var(--sage);
  }

  @media (prefers-reduced-motion: reduce) {
    .td-stage-frame :global(svg),
    .td-action-btn,
    .td-run-btn,
    .td-controls-row :global(.td-pill) {
      transition: none !important;
    }
  }
</style>
