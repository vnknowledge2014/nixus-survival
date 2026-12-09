<script lang="ts">
  import type { LinuxState } from '../../linux/types';
  import { basename, dirname, getNode } from '../../linux/vfs';
  import { buildIsoBox, clipLabel, projectIso } from '../../diagrams/iso';
  import { appStore } from '../../state/store.svelte';

  interface Props {
    linuxState: LinuxState;
    highlightPaths?: string[];
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, highlightPaths = [], onRunCommand }: Props = $props();

  const cwdNode = $derived(getNode(linuxState.root, linuxState.cwd));
  const parentPath = $derived(dirname(linuxState.cwd));
  const cwdName = $derived(basename(linuxState.cwd) === '/' ? '/' : basename(linuxState.cwd));

  const allEntries = $derived.by(() => {
    const children = cwdNode?.kind === 'dir' ? cwdNode.children ?? {} : {};
    return Object.values(children)
      .filter((n) => !n.name.startsWith('.') || linuxState.lastAction.rawCommand.includes('-a'))
      .sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'dir' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  });

  const entries = $derived(allEntries.slice(0, 15));
  const hiddenCount = $derived(Math.max(0, allEntries.length - entries.length));

  const actionHits = $derived.by(() => {
    const set = new Set<string>(highlightPaths);
    for (const p of linuxState.lastAction.targetPaths ?? []) set.add(p);
    for (const p of linuxState.lastAction.matchedPaths ?? []) set.add(p);
    if (linuxState.lastAction.destPath) set.add(linuxState.lastAction.destPath);
    return set;
  });

  // Arrange up to 15 entries cleanly into up to 3 rows of 5 isometric bays
  const cols = $derived(Math.max(4, Math.min(5, entries.length <= 8 ? 4 : 5)));
  const rows = $derived(Math.max(1, Math.ceil(entries.length / cols)));

  const trayBox = $derived(
    buildIsoBox(-0.35, -0.35, -0.45, cols * 1.48 + 0.35, rows * 1.58 + 0.35, 0.45, 370, 118, 27, 13.5, 18),
  );

  const entryBlocks = $derived.by(() => {
    return entries.map((entry, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const u = col * 1.48 + 0.1;
      const v = row * 1.58 + 0.12;
      const absPath = linuxState.cwd === '/' ? `/${entry.name}` : `${linuxState.cwd}/${entry.name}`;
      const isFocal = actionHits.has(absPath);
      const isDir = entry.kind === 'dir';
      const height = isDir ? 1.05 : isFocal ? 0.88 : 0.68;
      const box = buildIsoBox(u, v, 0, 1.12, 1.12, height, 370, 118, 27, 13.5, 18);
      const pinAnchor = projectIso(u + 0.56, v + 0.56, height, 370, 118, 27, 13.5, 18);
      const label = clipLabel(isDir ? `${entry.name}/` : entry.name, 7);
      return {
        entry,
        absPath,
        isDir,
        isFocal,
        box,
        pinAnchor,
        label,
      };
    });
  });

  const cwdPinStart = $derived(projectIso(cols * 0.72, rows * 1.58 + 0.15, -0.2, 370, 118, 27, 13.5, 18));
</script>

<svg
  viewBox="0 0 720 410"
  class="iso-svg"
  role="img"
  aria-label={appStore.locale === 'vi'
    ? `Sơ đồ cây thư mục tại ${linuxState.cwd}`
    : `Filesystem isometric diagram at ${linuxState.cwd}`}
>
  <title>
    {appStore.locale === 'vi'
      ? `Thư mục hiện tại ${linuxState.cwd} với ${entries.length} mục`
      : `Current directory ${linuxState.cwd} with ${entries.length} entries`}
  </title>

  <!-- Breadcrumb hierarchy arc above tray -->
  <g transform="translate(36, 26)">
    <rect x="0" y="0" width="648" height="38" rx="9" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1.2" />
    <text x="14" y="23" class="svg-mono" font-size="12" fill="var(--muted)">
      <tspan fill="var(--soft)">TREE:</tspan>
      <tspan fill="var(--ink)" font-weight="600"> {parentPath === '/' ? '/' : `${parentPath}/`}</tspan>
      <tspan fill="var(--accent)" font-weight="700">{cwdName}</tspan>
    </text>
    {#if linuxState.cwd !== '/' && onRunCommand}
      <g
        class="svg-clickable"
        role="button"
        tabindex="0"
        aria-label={appStore.locale === 'vi' ? 'cd .. — Đi lên thư mục cha' : 'cd .. — Go to parent directory'}
        onclick={() => onRunCommand('cd ..')}
        onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onRunCommand('cd ..')}
      >
        <rect x="556" y="7" width="80" height="24" rx="6" fill="var(--accent-tint)" stroke="var(--accent)" stroke-width="1" />
        <text x="596" y="23" text-anchor="middle" class="svg-mono" font-size="11" font-weight="700" fill="var(--accent)">
          cd ..
        </text>
      </g>
    {/if}
  </g>

  <!-- Base Platform Tray -->
  <g>
    <polygon points={trayBox.top} fill="var(--paper-card)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={trayBox.left} fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={trayBox.right} fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
  </g>

  <!-- Hanging CWD Pointer Pin -->
  <g>
    <line
      x1={cwdPinStart.x}
      y1={cwdPinStart.y}
      x2={cwdPinStart.x}
      y2={cwdPinStart.y + 34}
      stroke="var(--ink)"
      stroke-width="1.4"
    />
    <circle cx={cwdPinStart.x} cy={cwdPinStart.y} r="3.5" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.2" />
    <rect
      x={cwdPinStart.x - 84}
      y={cwdPinStart.y + 32}
      width="168"
      height="26"
      rx="6"
      fill="var(--tray-fill)"
    />
    <text
      x={cwdPinStart.x}
      y={cwdPinStart.y + 49}
      text-anchor="middle"
      class="svg-mono"
      font-size="11.5"
      font-weight="700"
      fill="var(--tray-ink)"
    >
      cwd: {clipLabel(linuxState.cwd, 20)}
    </text>
  </g>

  <!-- Empty folder hint -->
  {#if entryBlocks.length === 0}
    <text
      x={trayBox.centerTop.x}
      y={trayBox.centerTop.y + 6}
      text-anchor="middle"
      class="svg-mono"
      font-size="13"
      fill="var(--muted)"
    >
      (empty directory)
    </text>
  {/if}

  <!-- Isometric Entry Cubes (Directories & Files) -->
  {#each entryBlocks as item (item.absPath)}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <g
      class={item.isDir && onRunCommand ? 'svg-clickable' : ''}
      role={item.isDir && onRunCommand ? 'button' : undefined}
      tabindex={item.isDir && onRunCommand ? 0 : undefined}
      aria-label={item.isDir && onRunCommand ? `${item.label} — cd ${item.entry.name}` : undefined}
      onclick={() => item.isDir && onRunCommand?.(`cd ${item.entry.name}`)}
      onkeydown={(e) => {
        if (item.isDir && onRunCommand && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onRunCommand(`cd ${item.entry.name}`);
        }
      }}
    >
      <polygon
        points={item.box.left}
        fill={item.isFocal ? 'var(--accent-blush)' : item.isDir ? 'var(--paper-card)' : 'var(--cube-front)'}
        stroke="var(--ink)"
        stroke-width="1.5"
        stroke-linejoin="round"
      />
      <polygon
        points={item.box.right}
        fill={item.isFocal ? 'url(#coral-hatch-solid)' : item.isDir ? 'url(#coral-hatch)' : 'var(--cube-side)'}
        stroke="var(--ink)"
        stroke-width="1.5"
        stroke-linejoin="round"
      />
      <polygon
        points={item.box.top}
        fill={item.isFocal ? 'var(--accent-fill)' : item.isDir ? 'var(--accent-blush)' : 'var(--cube-top)'}
        stroke="var(--ink)"
        stroke-width="1.5"
        stroke-linejoin="round"
      />

      <!-- Top face label -->
      <text
        x={item.box.centerTop.x}
        y={item.box.centerTop.y + 3.5}
        text-anchor="middle"
        class="svg-mono"
        font-size="9.2"
        font-weight={item.isDir || item.isFocal ? '700' : '600'}
        fill={item.isFocal ? '#1F1F1F' : 'var(--ink)'}
      >
        {item.label}
      </text>

      <!-- Small badge dot for focal match -->
      {#if item.isFocal}
        <circle
          cx={item.pinAnchor.x}
          cy={item.pinAnchor.y - 16}
          r="4"
          fill="var(--accent-fill)"
          stroke="var(--ink)"
          stroke-width="1.2"
        />
      {/if}
    </g>
  {/each}

  <!-- Overflow pill if folder has > 15 items -->
  {#if hiddenCount > 0}
    <g transform="translate(36, 366)">
      <rect x="0" y="0" width="166" height="28" rx="7" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1" />
      <text x="12" y="18" class="svg-mono" font-size="11" font-weight="600" fill="var(--muted)">
        +{hiddenCount} {appStore.locale === 'vi' ? 'mục khác (gõ ls)' : 'more (type ls)'}
      </text>
    </g>
  {/if}

  <!-- Legend pill bottom-right -->
  <g transform="translate(476, 366)">
    <rect x="0" y="0" width="212" height="28" rx="7" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1" />
    <rect x="10" y="8" width="11" height="11" rx="2" fill="var(--accent-blush)" stroke="var(--ink)" stroke-width="1.1" />
    <text x="27" y="18" class="svg-sans" font-size="11" fill="var(--muted)">
      {appStore.locale === 'vi' ? 'Thư mục' : 'Folder'}
    </text>
    <rect x="82" y="8" width="11" height="11" rx="2" fill="var(--cube-top)" stroke="var(--ink)" stroke-width="1.1" />
    <text x="99" y="18" class="svg-sans" font-size="11" fill="var(--muted)">
      {appStore.locale === 'vi' ? 'Tập tin' : 'File'}
    </text>
    <rect x="145" y="8" width="11" height="11" rx="2" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.1" />
    <text x="162" y="18" class="svg-sans" font-size="11" fill="var(--muted)">
      {appStore.locale === 'vi' ? 'Tiêu điểm' : 'Focus'}
    </text>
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
  .svg-clickable {
    cursor: pointer;
  }
  .svg-clickable:hover polygon {
    filter: brightness(0.97);
  }
</style>
