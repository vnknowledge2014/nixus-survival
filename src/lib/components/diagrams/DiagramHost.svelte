<script lang="ts">
  import type { DiagramKind, VisualFocus } from '../../curriculum/types';
  import type { LinuxState } from '../../linux/types';
  import { appStore } from '../../state/store.svelte';
  import FilesystemIsoDiagram from './FilesystemIsoDiagram.svelte';

  interface Props {
    kind: DiagramKind;
    linuxState: LinuxState;
    lessonId: string;
    visualFocus?: VisualFocus;
    onRunCommand?: (cmd: string) => void;
  }

  type TeardownKind =
    | 'inode-cutaway'
    | 'oom-pressure'
    | 'namespaces-xray'
    | 'use-method'
    | 'nix-store-gc'
    | 'nixos-atomic'
    | 'nix-stdenv-fod'
    | 'packet-firewall'
    | 'strace-boundary'
    | 'disko-impermanence';

  const TEARDOWN_BY_LESSON: Record<string, TeardownKind> = {
    'm8-03-inode-exhaustion': 'inode-cutaway',
    'm8-05-firewall-ufw-nft': 'packet-firewall',
    'm8-06-oom-incident-triage': 'oom-pressure',
    'm9-01-routing-netns': 'packet-firewall',
    'm9-02-namespaces-containers': 'namespaces-xray',
    'm9-03-use-method-60s': 'use-method',
    'm9-05-strace-missing-config': 'strace-boundary',
    'm5-01-nix-store': 'nix-store-gc',
    'm5-06-profiles-gc': 'nix-store-gc',
    'm6-02-nixos-generations': 'nixos-atomic',
    'm10-01-stdenv-derivations': 'nix-stdenv-fod',
    'm10-02-fod-fakehash-fix': 'nix-stdenv-fod',
    'm10-06-disko-sops-impermanence': 'disko-impermanence',
  };

  let { kind, linuxState, lessonId, visualFocus, onRunCommand }: Props = $props();

  let expandDialogEl = $state<HTMLDialogElement | null>(null);
  let isExpanded = $state<boolean>(false);
  let preferClassic = $state<boolean>(false);

  $effect(() => {
    void lessonId;
    preferClassic = false;
  });

  const teardownOption = $derived<TeardownKind | null>(TEARDOWN_BY_LESSON[lessonId] ?? null);
  const activeTeardownKind = $derived<TeardownKind | null>(
    !preferClassic && teardownOption ? teardownOption : null,
  );

  let InodeCutawayDiag = $state<typeof import('./teardown/InodeCutawaySim.svelte').default | null>(null);
  let OomPressureDiag = $state<typeof import('./teardown/OomPressureSim.svelte').default | null>(null);
  let NamespacesXrayDiag = $state<typeof import('./teardown/NamespacesXraySim.svelte').default | null>(null);
  let UseMethodDiag = $state<typeof import('./teardown/UseMethodConsoleSim.svelte').default | null>(null);
  let NixStoreGcDiag = $state<typeof import('./teardown/NixStoreGcSim.svelte').default | null>(null);
  let NixosAtomicDiag = $state<typeof import('./teardown/NixosAtomicSwitchSim.svelte').default | null>(null);
  let NixStdenvFodDiag = $state<typeof import('./teardown/NixStdenvFodSim.svelte').default | null>(null);
  let PacketFirewallDiag = $state<typeof import('./teardown/PacketFirewallSim.svelte').default | null>(null);
  let StraceBoundaryDiag = $state<typeof import('./teardown/StraceBoundarySim.svelte').default | null>(null);
  let DiskoImpermanenceDiag = $state<typeof import('./teardown/DiskoImpermanenceSim.svelte').default | null>(null);

  let PermissionsDiag = $state<typeof import('./PermissionsIsoDiagram.svelte').default | null>(null);
  let PagerDiag = $state<typeof import('./FilePagerIsoDiagram.svelte').default | null>(null);
  let StreamDiag = $state<typeof import('./StreamRedirectIsoDiagram.svelte').default | null>(null);
  let SpoolerDiag = $state<typeof import('./PrintSpoolerIsoDiagram.svelte').default | null>(null);
  let DiskDiag = $state<typeof import('./DiskSpaceIsoDiagram.svelte').default | null>(null);
  let ProcessDiag = $state<typeof import('./ProcessPipeIsoDiagram.svelte').default | null>(null);
  let NixStoreDiag = $state<typeof import('./NixStoreIsoDiagram.svelte').default | null>(null);
  let NixFlakeDiag = $state<typeof import('./NixFlakeIsoDiagram.svelte').default | null>(null);
  let NixGenDiag = $state<typeof import('./NixGenerationsIsoDiagram.svelte').default | null>(null);
  let NixDerivDiag = $state<typeof import('./NixDerivationIsoDiagram.svelte').default | null>(null);
  let NixModMergeDiag = $state<typeof import('./NixModuleMergeIsoDiagram.svelte').default | null>(null);
  let LinuxInternalsDiag = $state<typeof import('./LinuxInternalsIsoDiagram.svelte').default | null>(null);

  const effectiveKind = $derived.by<DiagramKind>(() => {
    const act = linuxState.lastAction.type;
    if (kind === 'nix-derivation' && (act === 'nix-store' || act === 'nix-eval' || act === 'nix-derivation')) {
      return 'nix-derivation';
    }
    if (kind === 'nix-module-merge' && (act === 'nixos-rebuild' || act === 'nix-flake' || act === 'nix-module' || act === 'storage')) {
      return 'nix-module-merge';
    }
    if (kind === 'linux-internals' && (act === 'trace' || act === 'firewall' || act === 'namespace' || act === 'network' || act === 'ps' || act === 'df')) {
      return 'linux-internals';
    }
    if (act === 'nix-derivation') return 'nix-derivation';
    if (act === 'nix-module') return 'nix-module-merge';
    if (act === 'firewall' || act === 'namespace' || act === 'trace') return 'linux-internals';
    if (act === 'chmod') return 'permissions';
    if (act === 'redirect' || act === 'network') return 'stream';
    if (act === 'lpr' || act === 'lpq' || act === 'lprm') return 'spooler';
    if (act === 'df' || act === 'archive' || act === 'storage') return 'disk';
    if (act === 'ps' || act === 'pipe' || act === 'kill' || act === 'text-pipe' || act === 'systemd') return 'process-pipe';
    if (act === 'man' || act === 'finger' || act === 'groups' || act === 'journal' || act === 'ssh') return 'pager';
    if (act === 'nix-store' || act === 'nix-shell' || act === 'nix-eval') return 'nix-store';
    if (act === 'nix-flake' || act === 'devenv' || act === 'darwin-rebuild') return 'nix-flake';
    if (act === 'nix-profile' || act === 'nix-gc' || act === 'nixos-rebuild' || act === 'home-manager') {
      return 'nix-generations';
    }
    return kind;
  });

  $effect(() => {
    if (activeTeardownKind === 'inode-cutaway' && !InodeCutawayDiag) {
      import('./teardown/InodeCutawaySim.svelte').then((m) => (InodeCutawayDiag = m.default));
    } else if (activeTeardownKind === 'oom-pressure' && !OomPressureDiag) {
      import('./teardown/OomPressureSim.svelte').then((m) => (OomPressureDiag = m.default));
    } else if (activeTeardownKind === 'namespaces-xray' && !NamespacesXrayDiag) {
      import('./teardown/NamespacesXraySim.svelte').then((m) => (NamespacesXrayDiag = m.default));
    } else if (activeTeardownKind === 'use-method' && !UseMethodDiag) {
      import('./teardown/UseMethodConsoleSim.svelte').then((m) => (UseMethodDiag = m.default));
    } else if (activeTeardownKind === 'nix-store-gc' && !NixStoreGcDiag) {
      import('./teardown/NixStoreGcSim.svelte').then((m) => (NixStoreGcDiag = m.default));
    } else if (activeTeardownKind === 'nixos-atomic' && !NixosAtomicDiag) {
      import('./teardown/NixosAtomicSwitchSim.svelte').then((m) => (NixosAtomicDiag = m.default));
    } else if (activeTeardownKind === 'nix-stdenv-fod' && !NixStdenvFodDiag) {
      import('./teardown/NixStdenvFodSim.svelte').then((m) => (NixStdenvFodDiag = m.default));
    } else if (activeTeardownKind === 'packet-firewall' && !PacketFirewallDiag) {
      import('./teardown/PacketFirewallSim.svelte').then((m) => (PacketFirewallDiag = m.default));
    } else if (activeTeardownKind === 'strace-boundary' && !StraceBoundaryDiag) {
      import('./teardown/StraceBoundarySim.svelte').then((m) => (StraceBoundaryDiag = m.default));
    } else if (activeTeardownKind === 'disko-impermanence' && !DiskoImpermanenceDiag) {
      import('./teardown/DiskoImpermanenceSim.svelte').then((m) => (DiskoImpermanenceDiag = m.default));
    }
  });

  $effect(() => {
    if (activeTeardownKind) return;
    if (effectiveKind === 'permissions' && !PermissionsDiag) {
      import('./PermissionsIsoDiagram.svelte').then((m) => (PermissionsDiag = m.default));
    } else if (effectiveKind === 'pager' && !PagerDiag) {
      import('./FilePagerIsoDiagram.svelte').then((m) => (PagerDiag = m.default));
    } else if (effectiveKind === 'stream' && !StreamDiag) {
      import('./StreamRedirectIsoDiagram.svelte').then((m) => (StreamDiag = m.default));
    } else if (effectiveKind === 'spooler' && !SpoolerDiag) {
      import('./PrintSpoolerIsoDiagram.svelte').then((m) => (SpoolerDiag = m.default));
    } else if (effectiveKind === 'disk' && !DiskDiag) {
      import('./DiskSpaceIsoDiagram.svelte').then((m) => (DiskDiag = m.default));
    } else if (effectiveKind === 'process-pipe' && !ProcessDiag) {
      import('./ProcessPipeIsoDiagram.svelte').then((m) => (ProcessDiag = m.default));
    } else if (effectiveKind === 'nix-store' && !NixStoreDiag) {
      import('./NixStoreIsoDiagram.svelte').then((m) => (NixStoreDiag = m.default));
    } else if (effectiveKind === 'nix-flake' && !NixFlakeDiag) {
      import('./NixFlakeIsoDiagram.svelte').then((m) => (NixFlakeDiag = m.default));
    } else if (effectiveKind === 'nix-generations' && !NixGenDiag) {
      import('./NixGenerationsIsoDiagram.svelte').then((m) => (NixGenDiag = m.default));
    } else if (effectiveKind === 'nix-derivation' && !NixDerivDiag) {
      import('./NixDerivationIsoDiagram.svelte').then((m) => (NixDerivDiag = m.default));
    } else if (effectiveKind === 'nix-module-merge' && !NixModMergeDiag) {
      import('./NixModuleMergeIsoDiagram.svelte').then((m) => (NixModMergeDiag = m.default));
    } else if (effectiveKind === 'linux-internals' && !LinuxInternalsDiag) {
      import('./LinuxInternalsIsoDiagram.svelte').then((m) => (LinuxInternalsDiag = m.default));
    }
  });

  function openExpand() {
    if (!expandDialogEl) return;
    isExpanded = true;
    if (!expandDialogEl.open) {
      expandDialogEl.showModal();
    }
  }

  function closeExpand() {
    isExpanded = false;
    if (expandDialogEl?.open) {
      expandDialogEl.close();
    }
  }

  $effect(() => {
    const dlg = expandDialogEl;
    if (!dlg) return;

    const onClose = () => {
      isExpanded = false;
    };
    dlg.addEventListener('close', onClose);

    if ('closedBy' in HTMLDialogElement.prototype) {
      return () => dlg.removeEventListener('close', onClose);
    }

    const onBackdropClick = (e: MouseEvent) => {
      if (e.target !== dlg) return;
      const rect = dlg.getBoundingClientRect();
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      if (!inside) dlg.close();
    };
    dlg.addEventListener('click', onBackdropClick);
    return () => {
      dlg.removeEventListener('close', onClose);
      dlg.removeEventListener('click', onBackdropClick);
    };
  });
</script>

{#snippet activeTeardown()}
  {#if activeTeardownKind === 'inode-cutaway' && InodeCutawayDiag}
    <InodeCutawayDiag {linuxState} {onRunCommand} />
  {:else if activeTeardownKind === 'oom-pressure' && OomPressureDiag}
    <OomPressureDiag {linuxState} {onRunCommand} />
  {:else if activeTeardownKind === 'namespaces-xray' && NamespacesXrayDiag}
    <NamespacesXrayDiag {linuxState} {onRunCommand} />
  {:else if activeTeardownKind === 'use-method' && UseMethodDiag}
    <UseMethodDiag {linuxState} {onRunCommand} />
  {:else if activeTeardownKind === 'nix-store-gc' && NixStoreGcDiag}
    <NixStoreGcDiag {linuxState} {onRunCommand} />
  {:else if activeTeardownKind === 'nixos-atomic' && NixosAtomicDiag}
    <NixosAtomicDiag {linuxState} {onRunCommand} />
  {:else if activeTeardownKind === 'nix-stdenv-fod' && NixStdenvFodDiag}
    <NixStdenvFodDiag {linuxState} {onRunCommand} />
  {:else if activeTeardownKind === 'packet-firewall' && PacketFirewallDiag}
    <PacketFirewallDiag {linuxState} {onRunCommand} />
  {:else if activeTeardownKind === 'strace-boundary' && StraceBoundaryDiag}
    <StraceBoundaryDiag {linuxState} {onRunCommand} />
  {:else if activeTeardownKind === 'disko-impermanence' && DiskoImpermanenceDiag}
    <DiskoImpermanenceDiag {linuxState} {onRunCommand} />
  {:else}
    <div class="td-loading-shell" aria-busy="true">
      <div class="iso-backdrop">
        <span class="diag-loading-label mono">
          {appStore.locale === 'vi' ? 'Đang nạp mô phỏng Teardown…' : 'Loading Teardown simulator…'}
        </span>
      </div>
      <div class="td-dock-skeleton"></div>
    </div>
  {/if}
{/snippet}

{#snippet activeDiagram()}
  {#if effectiveKind === 'permissions'}
    {#if PermissionsDiag}
      <PermissionsDiag
        {linuxState}
        targetPath={visualFocus?.chmodTarget}
        {onRunCommand}
      />
    {/if}
  {:else if effectiveKind === 'pager'}
    {#if PagerDiag}
      <PagerDiag
        {linuxState}
        {lessonId}
        pagerFile={visualFocus?.pagerFile}
      />
    {/if}
  {:else if effectiveKind === 'stream'}
    {#if StreamDiag}
      <StreamDiag {linuxState} />
    {/if}
  {:else if effectiveKind === 'spooler'}
    {#if SpoolerDiag}
      <SpoolerDiag {linuxState} />
    {/if}
  {:else if effectiveKind === 'disk'}
    {#if DiskDiag}
      <DiskDiag {linuxState} />
    {/if}
  {:else if effectiveKind === 'process-pipe'}
    {#if ProcessDiag}
      <ProcessDiag
        {linuxState}
        {lessonId}
        pipeDemo={visualFocus?.pipeDemo}
      />
    {/if}
  {:else if effectiveKind === 'nix-store'}
    {#if NixStoreDiag}
      <NixStoreDiag {linuxState} {onRunCommand} />
    {/if}
  {:else if effectiveKind === 'nix-flake'}
    {#if NixFlakeDiag}
      <NixFlakeDiag {linuxState} {onRunCommand} />
    {/if}
  {:else if effectiveKind === 'nix-generations'}
    {#if NixGenDiag}
      <NixGenDiag {linuxState} {onRunCommand} />
    {/if}
  {:else if effectiveKind === 'nix-derivation'}
    {#if NixDerivDiag}
      <NixDerivDiag {linuxState} {onRunCommand} />
    {/if}
  {:else if effectiveKind === 'nix-module-merge'}
    {#if NixModMergeDiag}
      <NixModMergeDiag {linuxState} {onRunCommand} />
    {/if}
  {:else if effectiveKind === 'linux-internals'}
    {#if LinuxInternalsDiag}
      <LinuxInternalsDiag {linuxState} {onRunCommand} />
    {/if}
  {:else}
    <FilesystemIsoDiagram
      {linuxState}
      highlightPaths={visualFocus?.highlightPaths}
      {onRunCommand}
    />
  {/if}
{/snippet}

<figure class="diagram-canvas card">
  <!-- Shared SVG Pattern Definitions -->
  <svg width="1" height="1" class="visually-hidden" aria-hidden="true">
    <defs>
      <pattern id="coral-hatch" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill="var(--cube-side)" />
        <line x1="0" y1="0" x2="0" y2="8" stroke="var(--accent-fill)" stroke-width="2.6" />
      </pattern>
      <pattern id="coral-hatch-solid" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill="var(--accent-fill)" />
        <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(19, 32, 41, 0.24)" stroke-width="2.5" />
      </pattern>
    </defs>
  </svg>

  <div class="diag-toolbar">
    <span class="diag-mode-tag mono">
      {linuxState.cwd} · {activeTeardownKind ? `teardown/${activeTeardownKind}` : effectiveKind}
    </span>
    <div class="diag-toolbar-actions">
      {#if teardownOption}
        <button
          type="button"
          class="diag-mode-switch"
          class:active={!preferClassic}
          onclick={() => (preferClassic = !preferClassic)}
        >
          {preferClassic
            ? 'Teardown 2.5D'
            : appStore.locale === 'vi'
              ? '2D Cổ điển'
              : '2D Classic'}
        </button>
      {/if}
      <button
        type="button"
        class="diag-expand-btn"
        onclick={openExpand}
        aria-label={appStore.locale === 'vi' ? 'Phóng to sơ đồ tương tác' : 'Expand interactive diagram'}
      >
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <path d="M9.5 2.5h4v4M13.5 2.5l-4.5 4.5M6.5 13.5h-4v-4M2.5 13.5L7 9" />
        </svg>
        <span>{appStore.locale === 'vi' ? 'Phóng to' : 'Expand'}</span>
      </button>
    </div>
  </div>

  {#if activeTeardownKind}
    {@render activeTeardown()}
  {:else}
    <div class="iso-backdrop">
      {@render activeDiagram()}
    </div>
  {/if}

  <figcaption class="visually-hidden">
    {appStore.locale === 'vi'
      ? `Sơ đồ trực quan tương tác cập nhật theo thời gian thực tại ${linuxState.cwd}`
      : `Live interactive isometric diagram synced with terminal state at ${linuxState.cwd}`}
  </figcaption>
</figure>

<dialog
  bind:this={expandDialogEl}
  class="diag-lightbox"
  closedby="any"
  aria-labelledby="diag-expand-title"
>
  {#if isExpanded}
    <div class="dlb-shell">
      <header class="dlb-head">
        <div>
          <h3 id="diag-expand-title">
            {appStore.locale === 'vi' ? 'Sơ đồ trực quan tương tác' : 'Interactive Architecture Diagram'}
          </h3>
          <p class="mono">{linuxState.cwd} · {activeTeardownKind ? `teardown/${activeTeardownKind}` : effectiveKind}</p>
        </div>
        <button type="button" class="dlb-close" onclick={closeExpand}>
          {appStore.locale === 'vi' ? 'Đóng' : 'Close'}
        </button>
      </header>
      <div class="dlb-stage">
        {#if activeTeardownKind}
          <div class="dlb-canvas">
            {@render activeTeardown()}
          </div>
        {:else}
          <div class="iso-backdrop dlb-canvas">
            {@render activeDiagram()}
          </div>
        {/if}
      </div>
    </div>
  {/if}
</dialog>

<style>
  .diagram-canvas {
    margin: 0;
    padding: 10px 12px 12px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .diag-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 28px;
  }

  .diag-mode-tag {
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .iso-backdrop {
    width: 100%;
    aspect-ratio: 720 / 410;
    border-radius: var(--radius-md);
    position: relative;
    overflow: hidden;
    background-color: var(--paper);
    background-image:
      radial-gradient(circle at 50% 50%, transparent 55%, var(--paper-card) 100%),
      repeating-linear-gradient(26.565deg, var(--grid-stroke) 0 1px, transparent 1px 28px),
      repeating-linear-gradient(-26.565deg, var(--grid-stroke) 0 1px, transparent 1px 28px);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .diag-toolbar-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .diag-mode-switch {
    padding: 4px 9px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.72rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  .diag-mode-switch.active,
  .diag-mode-switch:hover {
    border-color: var(--accent);
    color: var(--accent);
    background: var(--accent-tint);
  }

  .td-loading-shell {
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
  }

  .diag-loading-label {
    font-size: 0.78rem;
    color: var(--muted);
  }

  .td-dock-skeleton {
    height: 136px;
    border-radius: var(--radius-md);
    border: 1px solid var(--rule);
    background: var(--paper-elevated);
  }

  .diag-expand-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
    padding: 4px 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.74rem;
    font-weight: 600;
    cursor: pointer;
  }

  .diag-expand-btn:hover {
    color: var(--accent);
    border-color: var(--accent);
    background: var(--accent-tint);
  }

  .diag-lightbox {
    margin: auto;
    padding: 0;
    width: min(1120px, 94vw);
    max-width: none;
    max-height: 90dvh;
    border: 1px solid var(--rule-strong);
    border-radius: var(--radius-lg);
    background: var(--paper-card);
    color: var(--ink);
    overflow: hidden;
  }

  .diag-lightbox::backdrop {
    background: rgba(12, 15, 18, 0.72);
    backdrop-filter: blur(4px);
  }

  .dlb-shell {
    display: flex;
    flex-direction: column;
    max-height: 90dvh;
  }

  .dlb-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 18px;
    border-bottom: 1px solid var(--rule);
    background: var(--paper-elevated);
  }

  .dlb-head h3 {
    margin: 0;
    font-size: 1rem;
    color: var(--ink);
  }

  .dlb-head p {
    margin: 2px 0 0;
    font-size: 0.78rem;
    color: var(--muted);
  }

  .dlb-close {
    padding: 5px 12px;
    border-radius: 6px;
    border: 1px solid var(--accent);
    background: var(--accent-tint);
    color: var(--accent);
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
  }

  .dlb-stage {
    padding: 16px;
    overflow: auto;
    background: var(--paper);
  }

  .dlb-canvas {
    width: 100%;
    max-width: 1040px;
    margin: 0 auto;
  }
</style>
