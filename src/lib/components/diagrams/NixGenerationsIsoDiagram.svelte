<script lang="ts">
  import { buildIsoBox, clipLabel, projectIso } from '../../diagrams/iso';
  import type { LinuxState } from '../../linux/types';
  import { appStore } from '../../state/store.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();

  const useProfileMode = $derived(
    linuxState.lastAction.type === 'nix-profile' || linuxState.lastAction.type === 'nix-gc',
  );
  const useHomeMode = $derived(linuxState.lastAction.type === 'home-manager');

  const generations = $derived.by(() => {
    const nix = linuxState.nix;
    if (!nix) return [];
    if (useProfileMode) return nix.profileGenerations.slice(-4);
    if (useHomeMode) return nix.homeGenerations.slice(-4);
    return nix.systemGenerations.slice(-4);
  });

  const activeId = $derived.by(() => {
    const nix = linuxState.nix;
    if (!nix) return 1;
    if (useProfileMode) return nix.activeProfileGen;
    if (useHomeMode) return nix.activeHomeGen;
    return nix.activeSystemGen;
  });

  const symlinkName = $derived(
    useProfileMode ? '~/.nix-profile' : useHomeMode ? '~/.local/state/home-manager' : '/run/current-system',
  );

  const rail = buildIsoBox(-0.4, -0.35, -0.45, 6.9, 1.85, 0.45, 290, 215, 28, 14, 18);

  const genBlocks = $derived.by(() => {
    return generations.map((gen, idx) => {
      const u = idx * 1.65 + 0.12;
      const isCurrent = gen.id === activeId;
      const h = isCurrent ? 1.45 : 0.92;
      const box = buildIsoBox(u, 0.14, 0, 1.18, 1.18, h, 290, 215, 28, 14, 18);
      const topAnchor = projectIso(u + 0.59, 0.73, h, 290, 215, 28, 14, 18);
      return { gen, isCurrent, box, topAnchor };
    });
  });

  const activeBlock = $derived(genBlocks.find((g) => g.isCurrent) ?? genBlocks[genBlocks.length - 1]);
  const rollbackCmd = $derived(
    useProfileMode
      ? 'nix profile rollback'
      : linuxState.nix?.platform === 'macos'
        ? 'darwin-rebuild switch --rollback'
        : 'nixos-rebuild switch --rollback',
  );
</script>

<svg
  viewBox="0 0 720 410"
  class="iso-svg"
  role="img"
  aria-labelledby="nix-gen-title nix-gen-desc"
>
  <title id="nix-gen-title">
    {appStore.locale === 'vi'
      ? 'Sơ đồ Generations & Symlink Rollback nguyên tử'
      : 'Atomic Generations & Instant Symlink Rollback'}
  </title>
  <desc id="nix-gen-desc">
    {appStore.locale === 'vi'
      ? `Con trỏ ${symlinkName} đang trỏ vào Generation ${activeId}. Nhấp khối cũ để rollback tức thì.`
      : `The symlink ${symlinkName} currently points to Generation ${activeId}. Older cubes stay ready for instant rollback.`}
  </desc>

  <!-- Active Symlink Pointer Banner -->
  <g transform="translate(36, 22)">
    <rect x="0" y="0" width="424" height="44" rx="8" fill="var(--paper-elevated)" stroke="var(--accent)" stroke-width="1.5" />
    <text x="14" y="18" class="svg-mono" font-size="9.5" font-weight="700" fill="var(--accent)">ACTIVE SYMLINK ROOT</text>
    <text x="14" y="34" class="svg-mono" font-size="11.5" font-weight="700" fill="var(--ink)">
      {symlinkName} -&gt; Gen #{activeId}
    </text>
  </g>

  <!-- GC Summary Badge Top-Right -->
  <g transform="translate(476, 22)">
    <rect x="0" y="0" width="208" height="44" rx="8" fill="var(--paper-card)" stroke="var(--rule-strong)" />
    <text x="12" y="18" class="svg-mono" font-size="9" font-weight="700" fill="var(--soft)">STORE OBJECTS / GC</text>
    <text x="12" y="34" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">
      {Object.keys(linuxState.nix?.store ?? {}).length} paths
      {#if linuxState.nix?.lastFreedMb}
        · -{linuxState.nix.lastFreedMb} MiB
      {/if}
    </text>
  </g>

  <!-- Symlink Line from Banner to Current Generation -->
  {#if activeBlock}
    <path
      d={`M 248 66 L 248 92 Q 248 100 256 100 L ${activeBlock.topAnchor.x.toFixed(1)} 100 L ${activeBlock.topAnchor.x.toFixed(1)} ${activeBlock.topAnchor.y.toFixed(1)}`}
      fill="none"
      stroke="var(--accent)"
      stroke-width="2"
      stroke-dasharray="5,4"
    />
  {/if}

  <!-- Base Generations Rail -->
  <g>
    <polygon points={rail.top} fill="var(--paper-card)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={rail.left} fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={rail.right} fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
  </g>

  <!-- Generation Cubes -->
  {#each genBlocks as item (item.gen.id)}
    {#if !item.isCurrent && onRunCommand}
      <g
        class="svg-clickable"
        role="button"
        tabindex="0"
        aria-label={rollbackCmd}
        onclick={() => onRunCommand(rollbackCmd)}
        onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onRunCommand(rollbackCmd)}
      >
        {@render cubeFace(item)}
      </g>
    {:else}
      <g>
        {@render cubeFace(item)}
      </g>
    {/if}
  {/each}

  <!-- Bottom Action Strip -->
  <g transform="translate(36, 366)">
    <rect x="0" y="0" width="648" height="28" rx="6" fill="var(--paper-card)" stroke="var(--rule)" />
    <text x="14" y="18" class="svg-mono" font-size="10" fill="var(--muted)">
      {appStore.locale === 'vi'
        ? `Nhấp vào Generation cũ hơn để chạy "${rollbackCmd}".`
        : `Click any older Generation block to trigger "${rollbackCmd}".`}
    </text>
  </g>
</svg>

{#snippet cubeFace(item: (typeof genBlocks)[number])}
  <polygon
    points={item.box.left}
    fill={item.isCurrent ? 'var(--accent-blush)' : 'var(--cube-front)'}
    stroke="var(--ink)"
    stroke-width="1.5"
    stroke-linejoin="round"
  />
  <polygon
    points={item.box.right}
    fill={item.isCurrent ? 'url(#coral-hatch-solid)' : 'var(--cube-side)'}
    stroke="var(--ink)"
    stroke-width="1.5"
    stroke-linejoin="round"
  />
  <polygon
    points={item.box.top}
    fill={item.isCurrent ? 'var(--accent-fill)' : 'var(--cube-top)'}
    stroke="var(--ink)"
    stroke-width="1.5"
    stroke-linejoin="round"
  />

  <rect
    x={item.box.centerTop.x - 44}
    y={item.box.centerTop.y - 42}
    width="88"
    height="30"
    rx="6"
    fill="var(--paper-elevated)"
    stroke={item.isCurrent ? 'var(--accent)' : 'var(--rule-strong)'}
    stroke-width={item.isCurrent ? '1.6' : '1'}
  />
  <text
    x={item.box.centerTop.x}
    y={item.box.centerTop.y - 28}
    text-anchor="middle"
    class="svg-mono"
    font-size="10.5"
    font-weight="800"
    fill={item.isCurrent ? 'var(--accent)' : 'var(--ink)'}
  >
    Gen {item.gen.id} {item.isCurrent ? '★' : ''}
  </text>
  <text
    x={item.box.centerTop.x}
    y={item.box.centerTop.y - 17}
    text-anchor="middle"
    class="svg-mono"
    font-size="8"
    fill="var(--soft)"
  >
    {clipLabel(item.gen.packages.slice(0, 2).join('+'), 13)}
  </text>
{/snippet}

<style>
  .iso-svg {
    width: 100%;
    height: 100%;
    display: block;
  }
  .svg-clickable {
    cursor: pointer;
  }
  .svg-clickable:hover polygon:last-of-type {
    stroke: var(--accent);
    stroke-width: 2;
  }
</style>
