<script lang="ts">
  import type { LinuxState } from '../../linux/types';
  import { getNode } from '../../linux/vfs';
  import { clipLabel } from '../../diagrams/iso';
  import { appStore } from '../../state/store.svelte';

  interface Props {
    linuxState: LinuxState;
  }

  let { linuxState }: Props = $props();

  const isAppend = $derived(linuxState.lastAction.redirectMode === 'append');
  const destPath = $derived(linuxState.lastAction.destPath ?? '/home/zoo/daily_log.txt');
  const destNode = $derived(getNode(linuxState.root, destPath));
  const destLines = $derived(
    (destNode?.content ?? '').split('\n').filter(Boolean).slice(-6),
  );
</script>

<svg
  viewBox="0 0 720 410"
  class="iso-svg"
  role="img"
  aria-label="Output redirection stream diagram"
>
  <title>Output redirection ({isAppend ? '>> append' : '> overwrite'})</title>

  <!-- Source stdout card -->
  <g transform="translate(44, 110)">
    <rect x="6" y="6" width="180" height="170" rx="12" fill="var(--cube-side)" stroke="var(--ink)" stroke-width="1.6" />
    <rect x="0" y="0" width="180" height="170" rx="12" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.8" />
    <rect x="0" y="0" width="180" height="34" rx="12" fill="var(--tray-fill)" />
    <text x="14" y="22" class="svg-mono" font-size="12" font-weight="700" fill="var(--tray-ink)">STDOUT STREAM</text>
    <text x="14" y="64" class="svg-mono" font-size="11.5" fill="var(--muted)">07:00 Lion feeding</text>
    <text x="14" y="88" class="svg-mono" font-size="11.5" fill="var(--muted)">lion: meat 8kg</text>
    <text x="14" y="112" class="svg-mono" font-size="11.5" fill="var(--accent)">+ new lines...</text>
  </g>

  <!-- Flow arrow -->
  <line x1="234" y1="195" x2="296" y2="195" stroke="var(--ink)" stroke-width="2" />
  <polygon points="296,190 306,195 296,200" fill="var(--ink)" />

  <!-- Operator Gate Block -->
  <g transform="translate(310, 132)">
    <rect x="6" y="6" width="100" height="126" rx="12" fill="url(#coral-hatch-solid)" stroke="var(--ink)" stroke-width="1.6" />
    <rect x="0" y="0" width="100" height="126" rx="12" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.8" />
    <text x="50" y="62" text-anchor="middle" class="svg-mono" font-size="30" font-weight="800" fill="#1F1F1F">
      {isAppend ? '>>' : '>'}
    </text>
    <text x="50" y="96" text-anchor="middle" class="svg-sans" font-size="11.5" font-weight="700" fill="#1F1F1F">
      {isAppend
        ? appStore.locale === 'vi' ? 'Nối cuối' : 'APPEND'
        : appStore.locale === 'vi' ? 'Ghi đè' : 'OVERWRITE'}
    </text>
  </g>

  <!-- Flow arrow -->
  <line x1="420" y1="195" x2="474" y2="195" stroke="var(--ink)" stroke-width="2" />
  <polygon points="474,190 484,195 474,200" fill="var(--ink)" />

  <!-- Destination file stack -->
  <g transform="translate(490, 80)">
    <rect x="6" y="6" width="188" height="236" rx="12" fill="var(--cube-side)" stroke="var(--ink)" stroke-width="1.6" />
    <rect x="0" y="0" width="188" height="236" rx="12" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.8" />
    <rect x="0" y="0" width="188" height="36" rx="12" fill="var(--tray-fill)" />
    <text x="14" y="23" class="svg-mono" font-size="11.5" font-weight="700" fill="var(--tray-ink)">
      {clipLabel(destPath.split('/').pop() ?? 'file', 18)}
    </text>

    {#if destLines.length === 0}
      <text x="14" y="72" class="svg-mono" font-size="11.5" fill="var(--soft)">
        {appStore.locale === 'vi' ? '(chưa tạo file)' : '(not created yet)'}
      </text>
    {:else}
      {#each destLines as line, i (i)}
        <rect
          x="10"
          y={48 + i * 29}
          width="168"
          height="22"
          rx="5"
          fill={i === destLines.length - 1 ? 'var(--accent-tint)' : 'var(--paper-card)'}
          stroke={i === destLines.length - 1 ? 'var(--accent)' : 'var(--rule)'}
        />
        <text x="18" y={63 + i * 29} class="svg-mono" font-size="10.5" fill="var(--ink)">
          {clipLabel(line, 20)}
        </text>
      {/each}
    {/if}
  </g>
</svg>

<style>
  .iso-svg {
    width: 100%;
    height: auto;
    display: block;
  }
  .svg-mono {
    font-family: var(--font-mono);
  }
  .svg-sans {
    font-family: var(--font-sans);
  }
</style>
