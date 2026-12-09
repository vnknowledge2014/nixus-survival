<script lang="ts">
  import type { LinuxState } from '../../linux/types';
  import { buildIsoBox, projectIso } from '../../diagrams/iso';
  import { appStore } from '../../state/store.svelte';

  interface Props {
    linuxState: LinuxState;
  }

  let { linuxState }: Props = $props();

  const tray = buildIsoBox(-0.4, -0.4, -0.45, 7.6, 2.0, 0.45, 290, 265, 34, 17, 22);

  const columns = $derived(
    linuxState.disks.map((disk, idx) => {
      const pct = Math.round((disk.usedKb / disk.sizeKb) * 100);
      const height = Math.max(0.5, (pct / 100) * 4.2);
      const u = idx * 1.85 + 0.15;
      const box = buildIsoBox(u, 0.25, 0, 1.15, 1.15, height, 290, 265, 34, 17, 22);
      const pinPt = projectIso(u + 0.58, 1.5, -0.2, 290, 265, 34, 17, 22);
      return {
        disk,
        pct,
        hot: pct >= 80,
        box,
        pinPt,
      };
    }),
  );
</script>

<svg viewBox="0 0 720 410" class="iso-svg" role="img" aria-label="Disk space isometric bars">
  <title>Filesystem disk utilization (df)</title>

  <polygon points={tray.top} fill="var(--paper-card)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
  <polygon points={tray.left} fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
  <polygon points={tray.right} fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />

  {#each columns as col (col.disk.mount)}
    <polygon
      points={col.box.left}
      fill={col.hot ? 'var(--accent-blush)' : 'var(--cube-front)'}
      stroke="var(--ink)"
      stroke-width="1.5"
      stroke-linejoin="round"
    />
    <polygon
      points={col.box.right}
      fill={col.hot ? 'url(#coral-hatch-solid)' : 'var(--cube-side)'}
      stroke="var(--ink)"
      stroke-width="1.5"
      stroke-linejoin="round"
    />
    <polygon
      points={col.box.top}
      fill={col.hot ? 'var(--accent-fill)' : 'var(--cube-top)'}
      stroke="var(--ink)"
      stroke-width="1.5"
      stroke-linejoin="round"
    />

    <text
      x={col.box.centerTop.x}
      y={col.box.centerTop.y - 12}
      text-anchor="middle"
      class="svg-mono"
      font-size="13"
      font-weight="700"
      fill={col.hot ? 'var(--accent)' : 'var(--ink)'}
    >
      {col.pct}%
    </text>

    <line x1={col.pinPt.x} y1={col.pinPt.y} x2={col.pinPt.x} y2={col.pinPt.y + 26} stroke="var(--ink)" stroke-width="1.3" />
    <circle cx={col.pinPt.x} cy={col.pinPt.y} r="3" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1" />
    <rect x={col.pinPt.x - 36} y={col.pinPt.y + 24} width="72" height="24" rx="6" fill="var(--tray-fill)" />
    <text x={col.pinPt.x} y={col.pinPt.y + 40} text-anchor="middle" class="svg-mono" font-size="11.5" font-weight="700" fill="var(--tray-ink)">
      {col.disk.mount}
    </text>
  {/each}

  <text x="360" y="42" text-anchor="middle" class="svg-sans" font-size="13" fill="var(--muted)">
    {appStore.locale === 'vi'
      ? 'Mỗi cột tương ứng một điểm gắn (mount) · /var đang ở ngưỡng 85% cần chú ý'
      : 'Each isometric column represents a mounted filesystem · /var is 85% full'}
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
