<script lang="ts">
  import type { LinuxState } from '../../linux/types';
  import { basename, formatOctal, formatPermissions, getNode } from '../../linux/vfs';
  import { buildIsoBox, projectIso } from '../../diagrams/iso';
  import { appStore } from '../../state/store.svelte';

  interface Props {
    linuxState: LinuxState;
    targetPath?: string;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, targetPath = '/home/zoo/animals/lion', onRunCommand }: Props = $props();

  const resolvedPath = $derived.by(() => {
    const act = linuxState.lastAction;
    if (act.type === 'chmod' && act.targetPaths?.[0]) return act.targetPaths[0];
    return targetPath;
  });

  const targetNode = $derived(getNode(linuxState.root, resolvedPath) ?? getNode(linuxState.root, '/home/zoo/animals/lion'));
  const mode = $derived(targetNode?.mode ?? 0o644);
  const permStr = $derived(targetNode ? formatPermissions(targetNode) : '-rw-r--r--');
  const octalStr = $derived(formatOctal(mode));
  const fileLabel = $derived(basename(resolvedPath));

  const ROWS = [
    { key: 'u', shift: 6, label: { en: 'Owner (u)', vi: 'Chủ (u)' } },
    { key: 'g', shift: 3, label: { en: 'Group (g)', vi: 'Nhóm (g)' } },
    { key: 'o', shift: 0, label: { en: 'Other (o)', vi: 'Khác (o)' } },
  ];

  const COLS = [
    { key: 'r', mask: 4, weight: 4, label: 'r (4)' },
    { key: 'w', mask: 2, weight: 2, label: 'w (2)' },
    { key: 'x', mask: 1, weight: 1, label: 'x (1)' },
  ];

  const tray = buildIsoBox(-0.4, -0.4, -0.45, 5.1, 5.1, 0.45, 360, 125, 32, 16, 20);

  const cubes = $derived.by(() => {
    const list = [];
    for (let r = 0; r < ROWS.length; r++) {
      const row = ROWS[r];
      const triadVal = (mode >> row.shift) & 7;
      for (let c = 0; c < COLS.length; c++) {
        const col = COLS[c];
        const active = (triadVal & col.mask) !== 0;
        const u = c * 1.55 + 0.15;
        const v = r * 1.55 + 0.15;
        const height = active ? 1.1 : 0.42;
        const box = buildIsoBox(u, v, 0, 1.05, 1.05, height, 360, 125, 32, 16, 20);
        list.push({
          id: `${row.key}-${col.key}`,
          who: row.key,
          perm: col.key,
          active,
          weight: col.weight,
          box,
          bitMask: col.mask << row.shift,
        });
      }
    }
    return list;
  });

  const rowPins = $derived.by(() => {
    return ROWS.map((row, r) => {
      const triadVal = (mode >> row.shift) & 7;
      const anchor = projectIso(-0.35, r * 1.55 + 0.68, -0.1, 360, 125, 32, 16, 20);
      return {
        ...row,
        triadVal,
        anchor,
      };
    });
  });

  function toggleBit(bitMask: number) {
    if (!onRunCommand) return;
    const nextMode = (mode ^ bitMask) & 0o777;
    const nextOctal = nextMode.toString(8).padStart(3, '0');
    onRunCommand(`chmod ${nextOctal} ${resolvedPath}`);
  }
</script>

<svg
  viewBox="0 0 720 410"
  class="iso-svg"
  role="img"
  aria-label={`Permissions ${permStr} (${octalStr}) for ${fileLabel}`}
>
  <title>{fileLabel}: {permStr} (octal {octalStr})</title>

  <!-- Header readout pill -->
  <g transform="translate(36, 22)">
    <rect x="0" y="0" width="648" height="44" rx="10" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1.2" />
    <text x="16" y="27" class="svg-mono" font-size="13" fill="var(--muted)">
      FILE: <tspan fill="var(--ink)" font-weight="700">{fileLabel}</tspan>
    </text>
    <text x="275" y="27" class="svg-mono" font-size="14" font-weight="700" fill="var(--ink)">
      {permStr}
    </text>
    <rect x="448" y="8" width="186" height="28" rx="7" fill="var(--accent-tint)" stroke="var(--accent)" stroke-width="1" />
    <text x="541" y="26" text-anchor="middle" class="svg-mono" font-size="13" font-weight="700" fill="var(--accent)">
      chmod {octalStr}
    </text>
  </g>

  <!-- Tray Base -->
  <polygon points={tray.top} fill="var(--paper-card)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
  <polygon points={tray.left} fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
  <polygon points={tray.right} fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />

  <!-- Column headers placed cleanly below front tray edge with leader ticks (no overlap with extruded cubes) -->
  {#each COLS as col, c (col.key)}
    {@const edgePt = projectIso(c * 1.55 + 0.68, 4.7, -0.22, 360, 125, 32, 16, 20)}
    <line x1={edgePt.x} y1={edgePt.y} x2={edgePt.x} y2={edgePt.y + 24} stroke="var(--ink)" stroke-width="1.2" />
    <circle cx={edgePt.x} cy={edgePt.y} r="2.8" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1" />
    <rect x={edgePt.x - 28} y={edgePt.y + 24} width="56" height="22" rx="6" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1" />
    <text x={edgePt.x} y={edgePt.y + 39} text-anchor="middle" class="svg-mono" font-size="11.5" font-weight="700" fill="var(--ink)">
      {col.label}
    </text>
  {/each}

  <!-- Row pointer pins (u / g / o + octal digit) -->
  {#each rowPins as rp (rp.key)}
    <line x1={rp.anchor.x} y1={rp.anchor.y} x2={rp.anchor.x - 42} y2={rp.anchor.y} stroke="var(--ink)" stroke-width="1.3" />
    <circle cx={rp.anchor.x} cy={rp.anchor.y} r="3" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.1" />
    <rect x={rp.anchor.x - 146} y={rp.anchor.y - 13} width="104" height="26" rx="6" fill="var(--tray-fill)" />
    <text x={rp.anchor.x - 94} y={rp.anchor.y + 4} text-anchor="middle" class="svg-mono" font-size="11" font-weight="700" fill="var(--tray-ink)">
      {appStore.t(rp.label)} = {rp.triadVal}
    </text>
  {/each}

  <!-- 3x3 Interactive Bit Cubes -->
  {#each cubes as cube (cube.id)}
    {#if onRunCommand}
      <g
        class="svg-clickable"
        role="button"
        tabindex="0"
        aria-label={`Toggle ${cube.who} ${cube.perm} bit`}
        aria-pressed={cube.active}
        onclick={() => toggleBit(cube.bitMask)}
        onkeydown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleBit(cube.bitMask);
          }
        }}
      >
        <polygon
          points={cube.box.left}
          fill={cube.active ? 'var(--accent-blush)' : 'var(--cube-front)'}
          stroke="var(--ink)"
          stroke-width="1.5"
          stroke-linejoin="round"
        />
        <polygon
          points={cube.box.right}
          fill={cube.active ? 'url(#coral-hatch-solid)' : 'var(--cube-side)'}
          stroke="var(--ink)"
          stroke-width="1.5"
          stroke-linejoin="round"
        />
        <polygon
          points={cube.box.top}
          fill={cube.active ? 'var(--accent-fill)' : 'var(--cube-top)'}
          stroke="var(--ink)"
          stroke-width="1.5"
          stroke-linejoin="round"
        />
        <text
          x={cube.box.centerTop.x}
          y={cube.box.centerTop.y + 4}
          text-anchor="middle"
          class="svg-mono"
          font-size="12"
          font-weight="700"
          fill={cube.active ? '#1F1F1F' : 'var(--soft)'}
        >
          {cube.active ? cube.perm : '0'}
        </text>
      </g>
    {:else}
      <g>
        <polygon
          points={cube.box.left}
          fill={cube.active ? 'var(--accent-blush)' : 'var(--cube-front)'}
          stroke="var(--ink)"
          stroke-width="1.5"
          stroke-linejoin="round"
        />
        <polygon
          points={cube.box.right}
          fill={cube.active ? 'url(#coral-hatch-solid)' : 'var(--cube-side)'}
          stroke="var(--ink)"
          stroke-width="1.5"
          stroke-linejoin="round"
        />
        <polygon
          points={cube.box.top}
          fill={cube.active ? 'var(--accent-fill)' : 'var(--cube-top)'}
          stroke="var(--ink)"
          stroke-width="1.5"
          stroke-linejoin="round"
        />
        <text
          x={cube.box.centerTop.x}
          y={cube.box.centerTop.y + 4}
          text-anchor="middle"
          class="svg-mono"
          font-size="12"
          font-weight="700"
          fill={cube.active ? '#1F1F1F' : 'var(--soft)'}
        >
          {cube.active ? cube.perm : '0'}
        </text>
      </g>
    {/if}
  {/each}

  <!-- Click hint bottom -->
  <text x="360" y="388" text-anchor="middle" class="svg-sans" font-size="12" fill="var(--muted)">
    {appStore.locale === 'vi'
      ? 'Bấm vào bất kỳ khối r / w / x nào để chạy lệnh chmod thật'
      : 'Click any r / w / x cube to toggle its permission bit via chmod'}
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
  .svg-clickable {
    cursor: pointer;
  }
  .svg-clickable:hover polygon {
    filter: brightness(0.95);
  }
</style>
