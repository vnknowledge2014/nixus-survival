<script lang="ts">
  import { computeNixStoreGcModel } from '../../../diagrams/teardownModels';
  import type { LinuxState } from '../../../linux/types';
  import { appStore } from '../../../state/store.svelte';
  import TeardownShell, { type TelemetryItem } from './TeardownShell.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();
  const vi = $derived(appStore.locale === 'vi');

  let upgraded = $state(true);
  let unlinkedOld = $state(true);
  let gcRan = $state(false);
  let xrayDag = $state(true);
  let tourActive = $state(false);

  // Reflect terminal nix-collect-garbage / nix profile actions
  let prevHistLen = $state(-1);
  $effect(() => {
    const len = linuxState.history.length;
    if (prevHistLen !== len) {
      prevHistLen = len;
      if (linuxState.lastAction.type === 'nix-gc') {
        upgraded = true;
        unlinkedOld = true;
        gcRan = true;
      } else if (linuxState.lastAction.type === 'nix-profile') {
        unlinkedOld = !linuxState.lastAction.rawCommand.includes('rollback');
      }
    }
  });

  $effect(() => {
    if (!tourActive) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tourActive = false;
      return;
    }
    const seq = [
      { upgraded: false, unlinkedOld: false, gcRan: false },
      { upgraded: true, unlinkedOld: false, gcRan: false },
      { upgraded: true, unlinkedOld: true, gcRan: false },
      { upgraded: true, unlinkedOld: true, gcRan: true },
    ];
    let idx = 0;
    const timer = window.setInterval(() => {
      idx = (idx + 1) % seq.length;
      upgraded = seq[idx].upgraded;
      unlinkedOld = seq[idx].unlinkedOld;
      gcRan = seq[idx].gcRan;
    }, 1800);
    return () => window.clearInterval(timer);
  });

  const model = $derived(computeNixStoreGcModel({ upgraded, unlinkedOld, gcRan }, linuxState));

  function stopTour() {
    tourActive = false;
  }

  // 3-tier collision-free DAG layout: Row 0 (Apps) -> Row 1 (Libs) -> Row 2 (Shared glibc Core)
  const NODE_BOXES: Record<string, { x: number; y: number; w: number; h: number }> = {
    'curl-new': { x: 44, y: 144, w: 136, h: 48 },
    'curl-old': { x: 204, y: 144, w: 136, h: 48 },
    ripgrep: { x: 462, y: 144, w: 102, h: 48 },
    'hello-tmp': { x: 576, y: 144, w: 102, h: 48 },
    'openssl-3.2': { x: 44, y: 218, w: 126, h: 48 },
    zlib: { x: 184, y: 218, w: 116, h: 48 },
    'openssl-3.0': { x: 314, y: 218, w: 126, h: 48 },
    glibc: { x: 44, y: 292, w: 634, h: 42 },
  };

  function getBox(id: string) {
    return NODE_BOXES[id] ?? { x: 44, y: 144, w: 130, h: 48 };
  }

  function edgeCoords(fromId: string, toId: string) {
    const f = getBox(fromId);
    const t = getBox(toId);
    const x1 = f.x + f.w / 2;
    const y1 = f.y + f.h;
    // Target x connects vertically onto wide glibc bar when destination is glibc
    const x2 = toId === 'glibc' ? x1 : t.x + t.w / 2;
    const y2 = t.y;
    return { x1, y1, x2, y2 };
  }

  const telemetry = $derived<TelemetryItem[]>([
    {
      label: vi ? 'Live Closure Nodes' : 'Live Closure Nodes',
      value: `${model.liveCount} paths reachable`,
      tone: 'sage',
    },
    {
      label: vi ? 'Đường dẫn mồ côi' : 'Orphan Paths (Dead)',
      value: `${model.orphanCount} paths (${model.reclaimableMb} MiB)`,
      tone: model.orphanCount > 0 ? 'accent' : 'normal',
    },
    {
      label: vi ? 'Đã dọn rác (GC)' : 'Collected & Freed',
      value: model.collectedCount > 0 ? `${model.collectedCount} paths · -${model.freedMb} MiB` : '0 MiB',
      tone: model.collectedCount > 0 ? 'sage' : 'normal',
    },
    {
      label: 'GC Roots',
      value: `${model.activeRoots.length} active symlink(s)`,
      tone: 'normal',
    },
  ]);
</script>

<TeardownShell
  title={vi ? 'Đồ thị /nix/store & Thu gom rác Mark-and-Sweep' : '/nix/store Closure DAG & Mark-and-Sweep GC'}
  subtitle={model.activeRoots.join(' + ')}
  {telemetry}
  {tourActive}
  onToggleTour={() => (tourActive = !tourActive)}
  runCmd="nix-collect-garbage -d"
  runLabel="nix-collect-garbage -d"
  {onRunCommand}
>
  {#snippet stage()}
    <svg viewBox="0 0 720 410" class="iso-svg" role="img" aria-labelledby="nix-gc-title">
      <title id="nix-gc-title">
        {vi
          ? 'Sơ đồ đồ thị phụ thuộc /nix/store và cơ chế Mark-and-Sweep giữ lại Live Closure, xóa Orphan Paths'
          : '/nix/store dependency DAG and Mark-and-Sweep GC preserving live root closures and sweeping orphan paths'}
      </title>

      <text x="28" y="32" class="svg-sans" font-size="14" font-weight="700" fill="var(--ink)">
        {vi ? '/NIX/STORE CLOSURE DAG & MARK-AND-SWEEP GC' : '/NIX/STORE CLOSURE DAG & MARK-AND-SWEEP GC'}
      </text>
      <text x="28" y="50" class="svg-mono" font-size="10.5" fill="var(--muted)">
        {vi
          ? 'GC chỉ xóa store path KHÔNG còn đường dẫn symlink nào từ /nix/var/nix/gcroots'
          : 'Garbage collector traces forward from GC Roots — unreachable nodes become Orphan & removable'}
      </text>

      <!-- Top GC Roots Rail -->
      <g transform="translate(28, 66)">
        <rect x="0" y="0" width="664" height="54" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.5" />
        <text x="16" y="21" class="svg-mono" font-size="10" font-weight="700" fill="var(--accent)">
          GC ROOTS (/nix/var/nix/gcroots)
        </text>
        <text x="16" y="40" class="svg-mono" font-size="10.5" fill="var(--ink)">
          {upgraded ? '~/.nix-profile -> curl-8.11 + ripgrep-14' : '~/.nix-profile -> curl-8.4 + ripgrep-14'}
        </text>
        {#if !unlinkedOld && upgraded}
          <rect x="408" y="11" width="242" height="32" rx="6" fill="var(--sage-tint)" stroke="var(--sage)" />
          <text x="529" y="31" text-anchor="middle" class="svg-mono" font-size="9.5" font-weight="700" fill="var(--sage)">
            PINNED OLD GEN: gen-prev -> curl-8.4
          </text>
        {:else}
          <rect x="436" y="11" width="214" height="32" rx="6" fill="var(--paper-card)" stroke="var(--rule-strong)" stroke-dasharray="4,3" />
          <text x="543" y="31" text-anchor="middle" class="svg-mono" font-size="9.5" fill="var(--muted)">
            {upgraded ? 'gen-prev root unlinked (--delete-old)' : 'single baseline generation root'}
          </text>
        {/if}
      </g>

      <!-- Root pointer lines down to row 0 root packages -->
      {#each model.nodes.filter((n) => n.status === 'root') as rootNode (rootNode.id)}
        {@const c = getBox(rootNode.id)}
        <line
          x1={c.x + c.w / 2}
          y1="120"
          x2={c.x + c.w / 2}
          y2={c.y}
          stroke="var(--accent)"
          stroke-width="2"
          stroke-dasharray="4,3"
        />
        <polygon points={`${c.x + c.w / 2 - 4},${c.y - 4} ${c.x + c.w / 2 + 4},${c.y - 4} ${c.x + c.w / 2},${c.y + 1}`} fill="var(--accent)" />
      {/each}

      <!-- Store Bed Frame -->
      <rect x="28" y="134" width="664" height="210" rx="10" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1.3" />

      <!-- Dependency DAG Edges -->
      {#if xrayDag}
        {#each model.edges as edge (`${edge.from}->${edge.to}`)}
          {@const pts = edgeCoords(edge.from, edge.to)}
          <line
            x1={pts.x1}
            y1={pts.y1}
            x2={pts.x2}
            y2={pts.y2}
            stroke={edge.active ? 'var(--sage)' : 'var(--rule-strong)'}
            stroke-width={edge.active ? '1.8' : '1.1'}
            stroke-dasharray={edge.active ? undefined : '4,3'}
            opacity={gcRan && !edge.active ? 0.35 : 1}
          />
        {/each}
      {/if}

      <!-- 8 Store Nodes -->
      {#each model.nodes as node (node.id)}
        {@const pos = getBox(node.id)}
        {@const isRoot = node.status === 'root'}
        {@const isLive = node.status === 'live'}
        {@const isOrphan = node.status === 'orphan'}
        {@const isCollected = node.status === 'collected'}
        <g transform={`translate(${pos.x}, ${pos.y})`} opacity={isCollected ? 0.36 : 1}>
          {#if isRoot}
            <rect x="4" y="4" width={pos.w} height={pos.h} rx="8" fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.1" />
          {/if}
          <rect
            x="0"
            y="0"
            width={pos.w}
            height={pos.h}
            rx="8"
            fill={isRoot
              ? 'var(--accent-fill)'
              : isLive
                ? 'var(--sage-tint)'
                : isOrphan
                  ? 'var(--accent-blush)'
                  : 'var(--paper-card)'}
            stroke={isRoot ? 'var(--ink)' : isLive ? 'var(--sage)' : isOrphan ? 'var(--accent)' : 'var(--rule-strong)'}
            stroke-width={isRoot || isOrphan ? '1.6' : '1.2'}
            stroke-dasharray={isOrphan || isCollected ? '4,3' : undefined}
          />
          {#if node.id === 'glibc'}
            <text x="16" y="25" class="svg-mono" font-size="11" font-weight="700" fill="var(--sage)">
              CORE RUNTIME · {node.hash}-{node.name} ({node.status.toUpperCase()})
            </text>
            <text x={pos.w - 16} y="25" text-anchor="end" class="svg-mono" font-size="10" font-weight="700" fill="var(--muted)">
              {node.sizeMb} MiB · shared across all closures
            </text>
          {:else}
            <text
              x="10"
              y="16"
              class="svg-mono"
              font-size="8.4"
              font-weight="700"
              fill={isRoot ? '#132029' : isOrphan ? 'var(--accent)' : isLive ? 'var(--sage)' : 'var(--muted)'}
            >
              {node.hash}- · {node.status.toUpperCase()}
            </text>
            <text
              x="10"
              y="34"
              class="svg-mono"
              font-size="10.2"
              font-weight="700"
              fill={isRoot ? '#132029' : 'var(--ink)'}
            >
              {node.name}
            </text>
            <text
              x={pos.w - 10}
              y="42"
              text-anchor="end"
              class="svg-mono"
              font-size="8.2"
              fill={isRoot ? '#132029' : 'var(--muted)'}
            >
              {isCollected ? 'freed' : `${node.sizeMb}M`}
            </text>
          {/if}
        </g>
      {/each}

      <!-- Bottom Status Strip -->
      <g transform="translate(28, 352)">
        <rect x="0" y="0" width="664" height="40" rx="8" fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.2" />
        <text x="16" y="25" class="svg-mono" font-size="10.5" fill="var(--tray-ink)">
          {gcRan
            ? vi
              ? `GC hoàn tất: Đã xóa ${model.collectedCount} store path mồ côi (-${model.freedMb} MiB); giữ nguyên ${model.liveCount} live path.`
              : `GC Complete: Deleted ${model.collectedCount} orphan store paths (-${model.freedMb} MiB); ${model.liveCount} live paths intact.`
            : model.orphanCount > 0
              ? vi
                ? `Phát hiện ${model.orphanCount} orphan closure (${model.reclaimableMb} MiB) sẵn sàng cho nix-collect-garbage.`
                : `Mark-and-Sweep ready: ${model.orphanCount} orphan paths (${model.reclaimableMb} MiB) reclaimable via GC.`
              : vi
                ? 'Mọi path đều có GC root trỏ tới — nix-collect-garbage sẽ không xóa nhầm gì.'
                : 'Every package closure has an active GC root — zero paths eligible for collection.'}
        </text>
      </g>
    </svg>
  {/snippet}

  {#snippet controls()}
    <div class="td-pill-group" role="group" aria-label={vi ? 'Thao tác đồ thị Store và GC' : 'Store GC operations'}>
      <button
        type="button"
        class="td-pill"
        class:active={upgraded}
        aria-pressed={upgraded}
        onclick={() => {
          stopTour();
          upgraded = !upgraded;
          if (!upgraded) gcRan = false;
        }}
      >
        {vi ? '1. Nâng cấp curl 8.11' : '1. Upgrade curl 8.11'}
      </button>
      <button
        type="button"
        class="td-pill"
        class:active={unlinkedOld}
        aria-pressed={unlinkedOld}
        onclick={() => {
          stopTour();
          unlinkedOld = !unlinkedOld;
          gcRan = false;
        }}
      >
        {vi ? '2. Gỡ Root Gen cũ' : '2. Unlink Old Root'}
      </button>
      <button
        type="button"
        class="td-pill"
        class:active={gcRan}
        onclick={() => {
          stopTour();
          gcRan = !gcRan;
        }}
      >
        {vi ? '3. Quét & Xóa rác (GC)' : '3. Run GC Sweep'}
      </button>
      <button
        type="button"
        class="td-pill"
        class:active={xrayDag}
        aria-pressed={xrayDag}
        onclick={() => {
          stopTour();
          xrayDag = !xrayDag;
        }}
      >
        {vi ? 'Hiện dây DAG' : 'X-Ray DAG Edges'}
      </button>
      <button
        type="button"
        class="td-pill"
        onclick={() => {
          stopTour();
          upgraded = false;
          unlinkedOld = false;
          gcRan = false;
        }}
      >
        {vi ? 'Đặt lại' : 'Reset'}
      </button>
    </div>
  {/snippet}
</TeardownShell>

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
