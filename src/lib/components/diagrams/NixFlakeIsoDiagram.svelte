<script lang="ts">
  import { buildIsoBox, clipLabel } from '../../diagrams/iso';
  import type { LinuxState } from '../../linux/types';
  import { appStore } from '../../state/store.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();

  const inputs = $derived((linuxState.nix?.flakeInputs ?? []).slice(0, 3));
  const platform = $derived(linuxState.nix?.platform ?? 'nixos');
  const devActive = $derived((linuxState.nix?.activeDevShell.length ?? 0) > 0);
  const direnvOn = $derived(Boolean(linuxState.nix?.direnvAllowed));

  // Center focal flake evaluator cube
  const evalCube = buildIsoBox(0, 0, 0, 1.55, 1.55, 1.25, 360, 185, 28, 14, 20);
</script>

<svg
  viewBox="0 0 720 410"
  class="iso-svg"
  role="img"
  aria-labelledby="nix-flake-title nix-flake-desc"
>
  <title id="nix-flake-title">
    {appStore.locale === 'vi'
      ? 'Kiến trúc Nix Flake: flake.lock -> flake.nix -> Outputs'
      : 'Nix Flake Architecture: flake.lock -> flake.nix -> Outputs'}
  </title>
  <desc id="nix-flake-desc">
    {appStore.locale === 'vi'
      ? 'Các đầu vào được khóa trong flake.lock đi qua bộ đánh giá thuần khiết flake.nix để xuất ra devShell và cấu hình hệ thống.'
      : 'Pinned inputs from flake.lock flow through pure flake.nix evaluation into reproducible devShells and system outputs.'}
  </desc>

  <!-- Orthogonal Connectors (drawn before nodes per diagram-design) -->
  <g fill="none" stroke="var(--muted)" stroke-width="1.6">
    <!-- Inputs -> Center Evaluator -->
    <path d="M 212 96 L 264 96 Q 272 96 272 104 L 272 184 Q 272 192 280 192 L 302 192" />
    <path d="M 212 192 L 302 192" stroke="var(--accent)" stroke-width="2" />
    <path d="M 212 288 L 264 288 Q 272 288 272 280 L 272 200 Q 272 192 280 192 L 302 192" />

    <!-- Center Evaluator -> Outputs -->
    <path d="M 418 192 L 444 192 Q 452 192 452 184 L 452 104 Q 452 96 460 96 L 492 96" stroke={devActive ? 'var(--accent)' : 'var(--muted)'} stroke-width={devActive ? '2.2' : '1.6'} />
    <path d="M 418 192 L 492 192" stroke="var(--accent)" stroke-width="2" />
    <path d="M 418 192 L 444 192 Q 452 192 452 200 L 452 280 Q 452 288 460 288 L 492 288" />
  </g>

  <!-- Masked Arrow Labels -->
  <g>
    <rect x="228" y="179" width="54" height="14" rx="2" fill="var(--paper)" />
    <text x="255" y="189" text-anchor="middle" class="svg-mono" font-size="8.5" font-weight="700" fill="var(--accent)">LOCKED</text>

    <rect x="434" y="179" width="44" height="14" rx="2" fill="var(--paper)" />
    <text x="456" y="189" text-anchor="middle" class="svg-mono" font-size="8.5" font-weight="700" fill="var(--accent)">PURE</text>
  </g>

  <!-- Left Zone: Pinned flake.lock Inputs -->
  <text x="36" y="42" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--soft)">
    INPUTS (flake.lock)
  </text>
  {#each inputs as inp, idx (inp.name)}
    {@const yPos = 60 + idx * 96}
    <g transform={`translate(36, ${yPos})`}>
      <rect x="0" y="0" width="176" height="72" rx="8" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.4" />
      <rect x="10" y="10" width="52" height="15" rx="2" fill="var(--tray-fill)" />
      <text x="36" y="21" text-anchor="middle" class="svg-mono" font-size="8.5" font-weight="700" fill="var(--tray-ink)">INPUT</text>
      <text x="10" y="44" class="svg-sans" font-size="13" font-weight="700" fill="var(--ink)">{inp.name}</text>
      <text x="10" y="60" class="svg-mono" font-size="9.5" fill="var(--muted)">rev {inp.rev.slice(0, 7)} · {inp.lastModified}</text>
    </g>
  {/each}

  <!-- Center Focal Cube: flake.nix -->
  <g
    class="svg-clickable"
    role="button"
    tabindex="0"
    aria-label="nix flake metadata"
    onclick={() => onRunCommand?.('nix flake metadata')}
    onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onRunCommand?.('nix flake metadata')}
  >
    <polygon points={evalCube.left} fill="var(--accent-blush)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={evalCube.right} fill="url(#coral-hatch-solid)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={evalCube.top} fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <rect x="304" y="124" width="112" height="44" rx="6" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.4" />
    <text x="360" y="143" text-anchor="middle" class="svg-mono" font-size="12" font-weight="800" fill="var(--accent)">flake.nix</text>
    <text x="360" y="159" text-anchor="middle" class="svg-mono" font-size="9" fill="var(--muted)">hermetic eval</text>
  </g>

  <!-- Right Zone: Outputs -->
  <text x="492" y="42" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--soft)">
    OUTPUTS ({platform})
  </text>

  <!-- Output 1: devShells -->
  <g
    transform="translate(492, 60)"
    class="svg-clickable"
    role="button"
    tabindex="0"
    aria-label="nix develop"
    onclick={() => onRunCommand?.('nix develop')}
    onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onRunCommand?.('nix develop')}
  >
    <rect
      x="0"
      y="0"
      width="192"
      height="72"
      rx="8"
      fill={devActive ? 'var(--accent-tint)' : 'var(--paper-elevated)'}
      stroke={devActive ? 'var(--accent)' : 'var(--ink)'}
      stroke-width={devActive ? '1.8' : '1.4'}
    />
    <rect x="10" y="10" width="70" height="15" rx="2" fill={devActive ? 'var(--accent-btn)' : 'var(--tray-fill)'} />
    <text x="45" y="21" text-anchor="middle" class="svg-mono" font-size="8.5" font-weight="700" fill="var(--accent-btn-text)">
      {direnvOn ? 'DIRENV ON' : 'DEVSHELL'}
    </text>
    <text x="10" y="44" class="svg-mono" font-size="11.5" font-weight="700" fill="var(--ink)">devShells.default</text>
    <text x="10" y="60" class="svg-mono" font-size="9.5" fill="var(--muted)">
      {devActive ? clipLabel(linuxState.nix?.activeDevShell.join(', ') ?? '', 26) : 'click -> nix develop'}
    </text>
  </g>

  <!-- Output 2: System Configuration -->
  <g
    transform="translate(492, 156)"
    class="svg-clickable"
    role="button"
    tabindex="0"
    aria-label={platform === 'macos' ? 'darwin-rebuild switch --flake .' : 'nix flake show'}
    onclick={() => onRunCommand?.(platform === 'macos' ? 'darwin-rebuild switch --flake .' : 'nix flake show')}
    onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onRunCommand?.(platform === 'macos' ? 'darwin-rebuild switch --flake .' : 'nix flake show')}
  >
    <rect x="0" y="0" width="192" height="72" rx="8" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.4" />
    <rect x="10" y="10" width="76" height="15" rx="2" fill="var(--tray-fill)" />
    <text x="48" y="21" text-anchor="middle" class="svg-mono" font-size="8.5" font-weight="700" fill="var(--tray-ink)">
      {platform === 'macos' ? 'MACOS' : 'SYSTEM'}
    </text>
    <text x="10" y="44" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">
      {platform === 'macos' ? 'darwinConfigurations' : 'nixosConfigurations'}
    </text>
    <text x="10" y="60" class="svg-mono" font-size="9.5" fill="var(--muted)">
      {platform === 'macos' ? 'nix.enable = false' : 'gen #' + (linuxState.nix?.activeSystemGen ?? 43)}
    </text>
  </g>

  <!-- Output 3: Packages -->
  <g
    transform="translate(492, 252)"
    class="svg-clickable"
    role="button"
    tabindex="0"
    aria-label="nix flake check"
    onclick={() => onRunCommand?.('nix flake check')}
    onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onRunCommand?.('nix flake check')}
  >
    <rect x="0" y="0" width="192" height="72" rx="8" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.4" />
    <rect x="10" y="10" width="64" height="15" rx="2" fill="var(--tray-fill)" />
    <text x="42" y="21" text-anchor="middle" class="svg-mono" font-size="8.5" font-weight="700" fill="var(--tray-ink)">CHECK</text>
    <text x="10" y="44" class="svg-mono" font-size="11.5" font-weight="700" fill="var(--ink)">packages.default</text>
    <text x="10" y="60" class="svg-mono" font-size="9.5" fill="var(--muted)">click -&gt; nix flake check</text>
  </g>

  <!-- Bottom Action Legend -->
  <g transform="translate(36, 366)">
    <rect x="0" y="0" width="648" height="28" rx="6" fill="var(--paper-card)" stroke="var(--rule)" />
    <text x="14" y="18" class="svg-mono" font-size="10" fill="var(--muted)">
      {appStore.locale === 'vi'
        ? 'Nhấp flake.nix hoặc các output bên phải để kiểm tra metadata / kích hoạt devShell.'
        : 'Click flake.nix or any right-hand output card to inspect metadata or enter devShell.'}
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
  .svg-clickable:hover rect {
    stroke: var(--accent);
  }
</style>
