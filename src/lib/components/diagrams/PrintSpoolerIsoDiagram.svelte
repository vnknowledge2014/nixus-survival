<script lang="ts">
  import type { LinuxState } from '../../linux/types';
  import { buildIsoBox, clipLabel } from '../../diagrams/iso';
  import { appStore } from '../../state/store.svelte';

  interface Props {
    linuxState: LinuxState;
  }

  let { linuxState }: Props = $props();

  const lpJobs = $derived(linuxState.printQueues.lp ?? []);
  const laserJobs = $derived(linuxState.printQueues.laser ?? []);

  const trayLp = buildIsoBox(0, 0, -0.35, 3.2, 2.2, 0.35, 220, 210, 28, 14, 18);
  const trayLaser = buildIsoBox(0, 0, -0.35, 3.2, 2.2, 0.35, 500, 210, 28, 14, 18);
</script>

<svg viewBox="0 0 720 410" class="iso-svg" role="img" aria-label="Unix print queue diagram">
  <title>Print spooler queues for lp and laser</title>

  <!-- Printer 1: lp -->
  <g>
    <text x="220" y="54" text-anchor="middle" class="svg-mono" font-size="14" font-weight="700" fill="var(--ink)">
      PRINTER: lp (default)
    </text>
    <polygon points={trayLp.top} fill="var(--paper-card)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={trayLp.left} fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={trayLp.right} fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />

    {#if lpJobs.length === 0}
      <text x={trayLp.centerTop.x} y={trayLp.centerTop.y + 4} text-anchor="middle" class="svg-mono" font-size="12" fill="var(--soft)">
        queue empty
      </text>
    {:else}
      {#each lpJobs.slice(0, 4) as job, i (job.id)}
        {@const box = buildIsoBox(0.3, 0.25, i * 0.72, 2.5, 1.6, 0.56, 220, 210, 28, 14, 18)}
        <polygon points={box.left} fill={i === 0 ? 'var(--accent-blush)' : 'var(--cube-front)'} stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round" />
        <polygon points={box.right} fill={i === 0 ? 'url(#coral-hatch-solid)' : 'var(--cube-side)'} stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round" />
        <polygon points={box.top} fill={i === 0 ? 'var(--accent-fill)' : 'var(--cube-top)'} stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round" />
        <text x={box.centerTop.x} y={box.centerTop.y + 4} text-anchor="middle" class="svg-mono" font-size="11" font-weight="700" fill="#1F1F1F">
          #{job.id} {clipLabel(job.file, 10)}
        </text>
      {/each}
    {/if}
  </g>

  <!-- Printer 2: laser -->
  <g>
    <text x="500" y="54" text-anchor="middle" class="svg-mono" font-size="14" font-weight="700" fill="var(--ink)">
      PRINTER: -P laser
    </text>
    <polygon points={trayLaser.top} fill="var(--paper-card)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={trayLaser.left} fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={trayLaser.right} fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />

    {#if laserJobs.length === 0}
      <text x={trayLaser.centerTop.x} y={trayLaser.centerTop.y + 4} text-anchor="middle" class="svg-mono" font-size="12" fill="var(--soft)">
        queue empty
      </text>
    {:else}
      {#each laserJobs.slice(0, 4) as job, i (job.id)}
        {@const box = buildIsoBox(0.3, 0.25, i * 0.72, 2.5, 1.6, 0.56, 500, 210, 28, 14, 18)}
        <polygon points={box.left} fill={i === 0 ? 'var(--accent-blush)' : 'var(--cube-front)'} stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round" />
        <polygon points={box.right} fill={i === 0 ? 'url(#coral-hatch-solid)' : 'var(--cube-side)'} stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round" />
        <polygon points={box.top} fill={i === 0 ? 'var(--accent-fill)' : 'var(--cube-top)'} stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round" />
        <text x={box.centerTop.x} y={box.centerTop.y + 4} text-anchor="middle" class="svg-mono" font-size="11" font-weight="700" fill="#1F1F1F">
          #{job.id} {clipLabel(job.file, 10)}
        </text>
      {/each}
    {/if}
  </g>

  <text x="360" y="382" text-anchor="middle" class="svg-sans" font-size="12" fill="var(--muted)">
    {appStore.locale === 'vi'
      ? 'Khối cam san hô là việc đang hoạt động (active) · Dùng lprm <id> để hủy'
      : 'Coral block marks the active print job · Use lprm <id> to cancel'}
  </text>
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
