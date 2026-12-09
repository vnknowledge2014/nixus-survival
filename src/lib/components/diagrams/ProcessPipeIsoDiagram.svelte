<script lang="ts">
  import type { LinuxState, PipeStageSnapshot } from '../../linux/types';
  import { buildIsoBox, clipLabel, projectIso } from '../../diagrams/iso';
  import { appStore } from '../../state/store.svelte';

  interface Props {
    linuxState: LinuxState;
    lessonId: string;
    pipeDemo?: { cmd: string; stages: PipeStageSnapshot[] };
  }

  let { linuxState, lessonId, pipeDemo }: Props = $props();

  const activeStages = $derived.by(() => {
    if (linuxState.lastAction.type === 'pipe' && linuxState.lastAction.pipeStages?.length) {
      return linuxState.lastAction.pipeStages;
    }
    if (pipeDemo?.stages?.length) return pipeDemo.stages;
    return null;
  });

  const showPipeMode = $derived(
    Boolean(activeStages) || lessonId.includes('pipe') || lessonId.includes('grep'),
  );

  const rail = buildIsoBox(-0.4, -0.35, -0.42, 9.6, 1.8, 0.42, 230, 175, 28, 14, 18);

  const procBlocks = $derived(
    linuxState.processes.slice(0, 6).map((proc, idx) => {
      const u = idx * 1.5 + 0.1;
      const isHot = proc.cpu >= 50;
      const height = isHot ? 1.55 : 0.75;
      const box = buildIsoBox(u, 0.15, 0, 1.05, 1.1, height, 230, 175, 28, 14, 18);
      const pinPt = projectIso(u + 0.52, 1.35, -0.2, 230, 175, 28, 14, 18);
      return { proc, isHot, box, pinPt };
    }),
  );
</script>

<svg
  viewBox="0 0 720 410"
  class="iso-svg"
  role="img"
  aria-label={showPipeMode ? 'Unix pipe conveyor diagram' : 'Process rail diagram'}
>
  <title>{showPipeMode ? 'Pipe & grep filter pipeline' : 'Running processes rail'}</title>

  {#if showPipeMode && activeStages}
    {@const leftLines = activeStages[0]?.lines.slice(0, 5) ?? []}
    {@const rightLines = activeStages[activeStages.length - 1]?.lines.slice(0, 5) ?? []}

    <!-- Stage 1 Box -->
    <g transform="translate(26, 74)">
      <rect x="6" y="6" width="256" height="252" rx="12" fill="var(--cube-side)" stroke="var(--ink)" stroke-width="1.5" />
      <rect x="0" y="0" width="256" height="252" rx="12" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.8" />
      <rect x="0" y="0" width="256" height="36" rx="12" fill="var(--tray-fill)" />
      <text x="14" y="23" class="svg-mono" font-size="11.5" font-weight="700" fill="var(--tray-ink)">
        {clipLabel(activeStages[0]?.label ?? 'stdin', 26)}
      </text>
      {#each leftLines as line, idx (idx)}
        <rect x="10" y={48 + idx * 38} width="236" height="28" rx="6" fill="var(--paper-card)" stroke="var(--rule)" />
        <text x="16" y={66 + idx * 38} class="svg-mono" font-size="10" fill="var(--ink)">
          {clipLabel(line, 33)}
        </text>
      {/each}
    </g>

    <!-- Pipe Filter Gate -->
    <line x1="288" y1="200" x2="314" y2="200" stroke="var(--ink)" stroke-width="2" />
    <polygon points="314,195 322,200 314,205" fill="var(--ink)" />

    <g transform="translate(324, 134)">
      <rect x="5" y="5" width="72" height="132" rx="12" fill="url(#coral-hatch-solid)" stroke="var(--ink)" stroke-width="1.5" />
      <rect x="0" y="0" width="72" height="132" rx="12" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.8" />
      <text x="36" y="62" text-anchor="middle" class="svg-mono" font-size="32" font-weight="800" fill="#1F1F1F">|</text>
      <text x="36" y="96" text-anchor="middle" class="svg-mono" font-size="11" font-weight="700" fill="#1F1F1F">PIPE</text>
    </g>

    <line x1="402" y1="200" x2="428" y2="200" stroke="var(--ink)" stroke-width="2" />
    <polygon points="428,195 436,200 428,205" fill="var(--ink)" />

    <!-- Stage 2 Box -->
    <g transform="translate(438, 74)">
      <rect x="6" y="6" width="256" height="252" rx="12" fill="var(--accent-blush)" stroke="var(--ink)" stroke-width="1.5" />
      <rect x="0" y="0" width="256" height="252" rx="12" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.8" />
      <rect x="0" y="0" width="256" height="36" rx="12" fill="var(--tray-fill)" />
      <text x="14" y="23" class="svg-mono" font-size="11.5" font-weight="700" fill="var(--accent)">
        {clipLabel(activeStages[activeStages.length - 1]?.label ?? 'filtered', 26)}
      </text>
      {#each rightLines as line, idx (idx)}
        <rect x="10" y={48 + idx * 38} width="236" height="28" rx="6" fill="var(--accent-tint)" stroke="var(--accent)" />
        <text x="16" y={66 + idx * 38} class="svg-mono" font-size="10" font-weight="600" fill="var(--ink)">
          {clipLabel(line, 33)}
        </text>
      {/each}
    </g>
  {:else}
    <!-- Process Rail -->
    <polygon points={rail.top} fill="var(--paper-card)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={rail.left} fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={rail.right} fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />

    {#each procBlocks as item (item.proc.pid)}
      <polygon
        points={item.box.left}
        fill={item.isHot ? 'var(--accent-blush)' : 'var(--cube-front)'}
        stroke="var(--ink)"
        stroke-width="1.5"
        stroke-linejoin="round"
      />
      <polygon
        points={item.box.right}
        fill={item.isHot ? 'url(#coral-hatch-solid)' : 'var(--cube-side)'}
        stroke="var(--ink)"
        stroke-width="1.5"
        stroke-linejoin="round"
      />
      <polygon
        points={item.box.top}
        fill={item.isHot ? 'var(--accent-fill)' : 'var(--cube-top)'}
        stroke="var(--ink)"
        stroke-width="1.5"
        stroke-linejoin="round"
      />
      <text
        x={item.box.centerTop.x}
        y={item.box.centerTop.y + 4}
        text-anchor="middle"
        class="svg-mono"
        font-size="10.5"
        font-weight="700"
        fill={item.isHot ? '#1F1F1F' : 'var(--ink)'}
      >
        {item.proc.cpu.toFixed(0)}%
      </text>

      <!-- Hanging PID Pin -->
      <line x1={item.pinPt.x} y1={item.pinPt.y} x2={item.pinPt.x} y2={item.pinPt.y + 28} stroke="var(--ink)" stroke-width="1.3" />
      <circle cx={item.pinPt.x} cy={item.pinPt.y} r="3" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1" />
      <rect x={item.pinPt.x - 28} y={item.pinPt.y + 26} width="56" height="22" rx="5" fill={item.isHot ? 'var(--accent-btn)' : 'var(--tray-fill)'} />
      <text x={item.pinPt.x} y={item.pinPt.y + 41} text-anchor="middle" class="svg-mono" font-size="10.5" font-weight="700" fill="#FFFFFF">
        {item.proc.pid}
      </text>
    {/each}

    <text x="360" y="382" text-anchor="middle" class="svg-sans" font-size="12" fill="var(--muted)">
      {linuxState.processes.some((p) => p.pid === 4092)
        ? appStore.locale === 'vi'
          ? 'PID 4092 (runaway_backup) đang chiếm 94% CPU · Gõ ps aux | grep hoặc kill -9 4092'
          : 'PID 4092 (runaway_backup) is burning 94% CPU · Inspect with ps aux or kill -9 4092'
        : appStore.locale === 'vi'
          ? 'Tiến trình 4092 đã được dừng — tải CPU trở lại ổn định'
          : 'Runaway PID 4092 terminated — CPU load is healthy'}
    </text>
  {/if}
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
