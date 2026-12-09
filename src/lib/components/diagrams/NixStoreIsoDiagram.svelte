<script lang="ts">
  import { buildIsoBox, clipLabel, projectIso } from '../../diagrams/iso';
  import type { LinuxState } from '../../linux/types';
  import { appStore } from '../../state/store.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();

  const entries = $derived(Object.values(linuxState.nix?.store ?? {}).slice(0, 8));
  const focalPaths = $derived(new Set(linuxState.lastAction.nixStorePaths ?? []));
  const ephemeralPkgs = $derived(new Set(linuxState.nix?.ephemeralShellPkgs ?? []));
  const profilePkgs = $derived(new Set(linuxState.nix?.profilePackages ?? []));

  const tray = buildIsoBox(-0.4, -0.35, -0.45, 6.4, 3.3, 0.45, 360, 145, 28, 14, 18);

  const storeBlocks = $derived.by(() => {
    return entries.map((entry, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const u = col * 1.52 + 0.1;
      const v = row * 1.54 + 0.15;
      const isFocal = focalPaths.has(entry.storePath) || ephemeralPkgs.has(entry.name);
      const inProfile = profilePkgs.has(entry.name) || entry.referencedByProfile;
      const h = isFocal ? 1.15 : inProfile ? 0.9 : 0.72;
      const box = buildIsoBox(u, v, 0, 1.12, 1.12, h, 360, 145, 28, 14, 18);
      const topAnchor = projectIso(u + 0.56, v + 0.56, h, 360, 145, 28, 14, 18);
      return {
        entry,
        isFocal,
        inProfile,
        box,
        topAnchor,
        shortHash: entry.hash.slice(0, 5),
      };
    });
  });
</script>

<svg
  viewBox="0 0 720 410"
  class="iso-svg"
  role="img"
  aria-labelledby="nix-store-title nix-store-desc"
>
  <title id="nix-store-title">
    {appStore.locale === 'vi'
      ? 'Sơ đồ kho bất biến /nix/store và Symlink Profile'
      : 'Immutable /nix/store and Profile Symlinks'}
  </title>
  <desc id="nix-store-desc">
    {appStore.locale === 'vi'
      ? `Kho /nix/store hiện có ${entries.length} gói cách ly bằng mã hash; các gói được tham chiếu nối qua symlink lên PATH hiện tại.`
      : `The /nix/store holds ${entries.length} hash-isolated packages linked into the active PATH via symlinks.`}
  </desc>

  <!-- Active PATH / Ephemeral Shell Header -->
  <g transform="translate(36, 22)">
    <rect x="0" y="0" width="648" height="44" rx="8" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1.2" />
    <text x="14" y="26" class="svg-mono" font-size="11.5" fill="var(--muted)">
      <tspan fill="var(--soft)">STORE:</tspan>
      <tspan fill="var(--ink)" font-weight="700"> /nix/store/&lt;sha-hash&gt;-&lt;pkg&gt;</tspan>
    </text>
    <rect x="356" y="9" width="278" height="26" rx="6" fill="var(--accent-tint)" stroke="var(--accent)" stroke-width="1" />
    <text x="495" y="26" text-anchor="middle" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--accent)">
      PATH: {[...profilePkgs, ...ephemeralPkgs].slice(0, 4).join(' : ') || 'base'}
    </text>
  </g>

  <!-- Base Store Tray -->
  <g>
    <polygon points={tray.top} fill="var(--paper-card)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={tray.left} fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={tray.right} fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
  </g>

  <!-- Store Package Cubes -->
  {#each storeBlocks as item (item.entry.storePath)}
    <g
      class="svg-clickable"
      role="button"
      tabindex="0"
      aria-label={`nix path-info nixpkgs#${item.entry.name}`}
      onclick={() => onRunCommand?.(`nix path-info nixpkgs#${item.entry.name}`)}
      onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onRunCommand?.(`nix path-info nixpkgs#${item.entry.name}`)}
    >
      <polygon
        points={item.box.left}
        fill={item.isFocal ? 'var(--accent-blush)' : 'var(--cube-front)'}
        stroke="var(--ink)"
        stroke-width="1.4"
        stroke-linejoin="round"
      />
      <polygon
        points={item.box.right}
        fill={item.isFocal ? 'url(#coral-hatch-solid)' : 'var(--cube-side)'}
        stroke="var(--ink)"
        stroke-width="1.4"
        stroke-linejoin="round"
      />
      <polygon
        points={item.box.top}
        fill={item.isFocal ? 'var(--accent-fill)' : item.inProfile ? 'var(--paper-elevated)' : 'var(--cube-top)'}
        stroke={item.isFocal ? 'var(--ink)' : item.inProfile ? 'var(--accent)' : 'var(--ink)'}
        stroke-width={item.inProfile && !item.isFocal ? '1.8' : '1.4'}
        stroke-linejoin="round"
      />

      <!-- Label Plate -->
      <rect
        x={item.box.centerTop.x - 36}
        y={item.box.centerTop.y - 36}
        width="72"
        height="26"
        rx="5"
        fill="var(--paper-elevated)"
        stroke={item.isFocal ? 'var(--accent)' : 'var(--rule-strong)'}
        stroke-width="1"
      />
      <text
        x={item.box.centerTop.x}
        y={item.box.centerTop.y - 24}
        text-anchor="middle"
        class="svg-mono"
        font-size="9.5"
        font-weight="700"
        fill={item.isFocal ? 'var(--accent)' : 'var(--ink)'}
      >
        {clipLabel(item.entry.name, 9)}
      </text>
      <text
        x={item.box.centerTop.x}
        y={item.box.centerTop.y - 14}
        text-anchor="middle"
        class="svg-mono"
        font-size="8"
        fill="var(--soft)"
      >
        {item.shortHash}…
      </text>
    </g>
  {/each}

  <!-- Legend Strip -->
  <g transform="translate(36, 366)">
    <rect x="0" y="0" width="648" height="28" rx="6" fill="var(--paper-card)" stroke="var(--rule)" />
    <rect x="12" y="8" width="12" height="12" rx="2" fill="var(--accent-fill)" stroke="var(--ink)" />
    <text x="30" y="18" class="svg-sans" font-size="10.5" fill="var(--muted)">
      {appStore.locale === 'vi' ? 'Gói vừa thực thi / Shell tạm' : 'Active / Ephemeral shell'}
    </text>
    <rect x="210" y="8" width="12" height="12" rx="2" fill="var(--paper-elevated)" stroke="var(--accent)" stroke-width="1.5" />
    <text x="228" y="18" class="svg-sans" font-size="10.5" fill="var(--muted)">
      {appStore.locale === 'vi' ? 'Gói liên kết Profile' : 'Profile-linked root'}
    </text>
    <text x="636" y="18" text-anchor="end" class="svg-mono" font-size="10" fill="var(--soft)">
      {appStore.locale === 'vi' ? 'Bấm vào khối để chạy nix path-info' : 'Click any cube to run nix path-info'}
    </text>
  </g>
</svg>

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
