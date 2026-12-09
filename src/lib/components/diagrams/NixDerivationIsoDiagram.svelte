<script lang="ts">
  import type { LinuxState } from '../../linux/types';
  import { appStore } from '../../state/store.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();

  const vi = $derived(appStore.locale === 'vi');
  const symlinks = $derived(Object.entries(linuxState.nix?.symlinks ?? {}));
  const resultLink = $derived(symlinks.find(([k]) => k.endsWith('/result'))?.[1] ?? '');
  const lastErr = $derived(
    linuxState.history.length > 0 ? linuxState.history[linuxState.history.length - 1]?.error : null,
  );
  const fodMismatch = $derived(Boolean(lastErr && lastErr.includes('hash mismatch')));
  const builtPhaseActive = $derived(Boolean(resultLink) && !fodMismatch);

  const phases = [
    { id: '1', label: 'unpackPhase' },
    { id: '2', label: 'patchPhase' },
    { id: '3', label: 'configurePhase' },
    { id: '4', label: 'buildPhase' },
    { id: '5', label: 'checkPhase' },
    { id: '6', label: 'installPhase' },
  ];
</script>

<svg
  class="iso-svg"
  viewBox="0 0 720 410"
  role="img"
  aria-label={vi
    ? 'Sơ đồ Derivation Nix: từ Source FOD Hash qua 6 giai đoạn stdenv tới /nix/store và symlink ./result'
    : 'Nix Derivation diagram: from Source and FOD hash through 6 stdenv phases into /nix/store and ./result'}
>
  <title>
    {vi
      ? 'Sơ đồ stdenv.mkDerivation, FOD Hash và Overlays'
      : 'Nix stdenv.mkDerivation, FOD Hash & Overlay Pipeline'}
  </title>

  <!-- Title bar inside canvas -->
  <text x="28" y="34" class="svg-sans" font-size="14" font-weight="700" fill="var(--ink)">
    {vi ? 'QUY TRÌNH ĐÓNG GÓI SANDBOX (stdenv.mkDerivation)' : 'SANDBOXED DERIVATION PIPELINE (stdenv.mkDerivation)'}
  </text>
  <text x="28" y="54" class="svg-mono" font-size="11" fill="var(--muted)">
    {vi
      ? 'Đầu vào thuần túy (Input-addressed) + Kiểm chứng hash nguồn (FOD)'
      : 'Pure sandboxed build -> Cryptographic SRI hash -> Immutable /nix/store output'}
  </text>

  <!-- Pillar 1: Source & FOD Hash -->
  <g transform="translate(28, 78)">
    <rect
      x="0"
      y="0"
      width="174"
      height="208"
      rx="10"
      fill={fodMismatch ? 'var(--accent-blush)' : 'var(--paper-elevated)'}
      stroke={fodMismatch ? 'var(--accent)' : 'var(--ink)'}
      stroke-width={fodMismatch ? '2.2' : '1.6'}
    />
    <rect
      x="0"
      y="0"
      width="174"
      height="34"
      rx="10"
      fill={fodMismatch ? 'var(--accent-fill)' : 'var(--cube-top)'}
      stroke="var(--ink)"
      stroke-width="1.4"
    />
    <text x="87" y="22" text-anchor="middle" class="svg-mono" font-size="11.5" font-weight="700" fill={fodMismatch ? '#1F1F1F' : 'var(--ink)'}>
      1. INPUTS &amp; FOD
    </text>

    <rect x="14" y="48" width="146" height="42" rx="6" fill="var(--paper-card)" stroke="var(--rule-strong)" stroke-width="1.2" />
    <text x="24" y="65" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--ink)">default.nix</text>
    <text x="24" y="81" class="svg-mono" font-size="9.5" fill="var(--muted)">src + buildInputs</text>

    <rect x="14" y="102" width="146" height="46" rx="6" fill="var(--paper-card)" stroke={fodMismatch ? 'var(--accent)' : 'var(--rule-strong)'} stroke-width="1.2" />
    <text x="24" y="119" class="svg-mono" font-size="10.5" font-weight="700" fill={fodMismatch ? 'var(--accent)' : 'var(--ink)'}>
      {fodMismatch ? 'HASH MISMATCH!' : 'outputHash (SRI)'}
    </text>
    <text x="22" y="136" class="svg-mono" font-size="9" fill="var(--muted)">
      {fodMismatch ? 'lib.fakeHash -> got SRI' : 'sha256-mG9vN2x...'}
    </text>

    <rect x="14" y="160" width="146" height="34" rx="6" fill="var(--cube-side)" stroke="var(--rule-strong)" stroke-width="1" />
    <text x="87" y="181" text-anchor="middle" class="svg-mono" font-size="10" fill="var(--ink)">
      overlay (final: prev:)
    </text>
  </g>

  <!-- Connector 1 -> 2 -->
  <line x1="202" y1="182" x2="238" y2="182" stroke="var(--ink)" stroke-width="1.8" />
  <polygon points="232,177 241,182 232,187" fill="var(--ink)" />

  <!-- Pillar 2 (FOCAL): 6 Sandbox Phases -->
  <g transform="translate(242, 72)">
    <rect x="6" y="6" width="222" height="222" rx="12" fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.4" />
    <rect x="0" y="0" width="222" height="222" rx="12" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.8" />
    <rect x="0" y="0" width="222" height="34" rx="12" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.6" />
    <text x="111" y="22" text-anchor="middle" class="svg-mono" font-size="11.5" font-weight="700" fill="#1F1F1F">
      2. STDENV 6 PHASES
    </text>

    {#each phases as phase, i (phase.id)}
      {@const y = 44 + i * 28}
      <rect
        x="14"
        y={y}
        width="194"
        height="22"
        rx="5"
        fill={builtPhaseActive ? 'var(--sage-tint)' : 'var(--paper-card)'}
        stroke={builtPhaseActive ? 'var(--sage)' : 'var(--rule-strong)'}
        stroke-width="1.1"
      />
      <text x="26" y={y + 15} class="svg-mono" font-size="10.5" font-weight="700" fill="var(--accent)">
        {phase.id}/6
      </text>
      <text x="58" y={y + 15} class="svg-mono" font-size="10.5" font-weight="600" fill="var(--ink)">
        {phase.label}
      </text>
      <text x="196" y={y + 15} text-anchor="end" class="svg-mono" font-size="10" fill={builtPhaseActive ? 'var(--sage)' : 'var(--muted)'}>
        {builtPhaseActive ? 'OK' : fodMismatch ? '--' : '•'}
      </text>
    {/each}
  </g>

  <!-- Connector 2 -> 3 -->
  <line x1="468" y1="182" x2="504" y2="182" stroke="var(--ink)" stroke-width="1.8" />
  <polygon points="498,177 507,182 498,187" fill="var(--ink)" />

  <!-- Pillar 3: Store Path & ./result GC Root -->
  <g transform="translate(508, 78)">
    <rect x="0" y="0" width="184" height="208" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.6" />
    <rect x="0" y="0" width="184" height="34" rx="10" fill="var(--cube-top)" stroke="var(--ink)" stroke-width="1.4" />
    <text x="92" y="22" text-anchor="middle" class="svg-mono" font-size="11.5" font-weight="700" fill="var(--ink)">
      3. STORE &amp; GC ROOT
    </text>

    <rect
      x="14"
      y="48"
      width="156"
      height="66"
      rx="7"
      fill={builtPhaseActive ? 'var(--sage-tint)' : 'var(--paper-card)'}
      stroke={builtPhaseActive ? 'var(--sage)' : 'var(--rule-strong)'}
      stroke-width="1.3"
    />
    <text x="24" y="67" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--ink)">
      ./result symlink
    </text>
    <text x="24" y="85" class="svg-mono" font-size="9.5" fill={builtPhaseActive ? 'var(--sage)' : 'var(--muted)'}>
      {builtPhaseActive ? resultLink.slice(0, 22) + '…' : vi ? '(Chưa build xong)' : '(Not yet linked)'}
    </text>
    <text x="24" y="102" class="svg-mono" font-size="9" fill="var(--muted)">
      $out -> /nix/store/…
    </text>

    <rect x="14" y="126" width="156" height="68" rx="7" fill="var(--paper-card)" stroke="var(--rule-strong)" stroke-width="1.2" />
    <text x="24" y="145" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--ink)">
      Runtime Closure
    </text>
    <text x="24" y="162" class="svg-mono" font-size="9.5" fill="var(--muted)">glibc · bash · zlib</text>
    <text x="24" y="179" class="svg-mono" font-size="9.5" fill="var(--accent)">cachix binary cache</text>
  </g>

  <!-- Bottom Interactive Command Strip -->
  <g transform="translate(28, 320)">
    <rect x="0" y="0" width="664" height="64" rx="10" fill="var(--paper-card)" stroke="var(--rule-strong)" stroke-width="1.2" />
    <text x="16" y="24" class="svg-sans" font-size="11.5" font-weight="700" fill="var(--muted)">
      {vi ? 'THỬ NGAY TRONG SANDBOX:' : 'TRY LIVE BUILD & CLOSURE:'}
    </text>

    {#if onRunCommand}
      <g class="diag-btn" role="button" tabindex="0" onclick={() => onRunCommand?.('nix build')} onkeydown={(e) => e.key === 'Enter' && onRunCommand?.('nix build')}>
        <rect x="16" y="32" width="112" height="24" rx="6" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.2" />
        <text x="72" y="48" text-anchor="middle" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--accent)">nix build</text>
      </g>
      <g class="diag-btn" role="button" tabindex="0" onclick={() => onRunCommand?.('nix path-info git')} onkeydown={(e) => e.key === 'Enter' && onRunCommand?.('nix path-info git')}>
        <rect x="138" y="32" width="164" height="24" rx="6" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1.1" />
        <text x="220" y="48" text-anchor="middle" class="svg-mono" font-size="10.5" font-weight="600" fill="var(--ink)">nix path-info git</text>
      </g>
      <g class="diag-btn" role="button" tabindex="0" onclick={() => onRunCommand?.('nix why-depends nixpkgs#git nixpkgs#glibc')} onkeydown={(e) => e.key === 'Enter' && onRunCommand?.('nix why-depends nixpkgs#git nixpkgs#glibc')}>
        <rect x="312" y="32" width="224" height="24" rx="6" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1.1" />
        <text x="424" y="48" text-anchor="middle" class="svg-mono" font-size="10.5" font-weight="600" fill="var(--ink)">nix why-depends git glibc</text>
      </g>
    {:else}
      <text x="16" y="48" class="svg-mono" font-size="11" fill="var(--ink)">nix build · nix path-info · nix why-depends</text>
    {/if}
  </g>
</svg>

<style>
  .svg-mono {
    font-family: var(--font-mono);
  }
  .svg-sans {
    font-family: var(--font-sans);
  }
  .diag-btn {
    cursor: pointer;
  }
  .diag-btn:hover rect {
    stroke: var(--accent);
    fill: var(--accent-tint);
  }
</style>
