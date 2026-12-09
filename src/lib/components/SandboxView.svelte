<script lang="ts">
  import type { DiagramKind } from '../curriculum/types';
  import { runShellCommand } from '../linux/shell';
  import type { LinuxState } from '../linux/types';
  import { createScenario } from '../linux/zooPreset';
  import { appStore } from '../state/store.svelte';
  import DiagramHost from './diagrams/DiagramHost.svelte';
  import TelemetryCard from './TelemetryCard.svelte';
  import TerminalPanel from './TerminalPanel.svelte';

  type EngineMode = 'virtual' | 'nix-wasm' | 'linux-vm' | 'nixos-export';

  let engineMode = $state<EngineMode>('virtual');
  let NixWasmPanel = $state<typeof import('./wasm/NixWasmPlayground.svelte').default | null>(null);
  let RealLinuxPanel = $state<typeof import('./wasm/RealLinuxVmPanel.svelte').default | null>(null);
  let NixosExportPanel = $state<typeof import('./wasm/NixosVmExportPanel.svelte').default | null>(null);

  let activePreset = $state<string>('animals-dir');
  let sandboxState = $state<LinuxState>(createScenario('animals-dir'));
  let selectedKind = $state<DiagramKind>('filesystem');

  $effect(() => {
    if (engineMode === 'nix-wasm' && !NixWasmPanel) {
      import('./wasm/NixWasmPlayground.svelte').then((m) => (NixWasmPanel = m.default));
    } else if (engineMode === 'linux-vm' && !RealLinuxPanel) {
      import('./wasm/RealLinuxVmPanel.svelte').then((m) => (RealLinuxPanel = m.default));
    } else if (engineMode === 'nixos-export' && !NixosExportPanel) {
      import('./wasm/NixosVmExportPanel.svelte').then((m) => (NixosExportPanel = m.default));
    }
  });

  // Sync sub-tab from URL hash if navigated directly (#/sandbox/nix-wasm, etc.)
  $effect(() => {
    if (typeof window === 'undefined') return;
    const h = window.location.hash;
    if (h.startsWith('#/sandbox/nix-wasm')) engineMode = 'nix-wasm';
    else if (h.startsWith('#/sandbox/linux-vm')) engineMode = 'linux-vm';
    else if (h.startsWith('#/sandbox/nixos-export')) engineMode = 'nixos-export';
  });

  const OPS_LAB_COMMANDS = new Set([
    'head', 'tail', 'wc', 'sort', 'uniq', 'du', 'env', 'export',
    'ip', 'dig', 'crontab', 'awk', 'jq', 'sed', 'tar', 'ss', 'curl',
    'ssh', 'ssh-keygen', 'shellcheck', 'xargs', 'sudo', 'chown', 'lsblk',
    'lsof', 'free', 'uptime', 'dmesg', 'vmstat', 'iostat', 'ufw', 'nft',
    'unshare', 'lsns', 'strace',
  ]);

  $effect(() => {
    const pre = appStore.sandboxPrefillCmd.trim();
    if (pre) {
      engineMode = 'virtual';
      const firstCmd = pre.split(/\s+/)[0] ?? '';
      if (pre.startsWith('nix') || pre.startsWith('darwin') || pre.startsWith('home-manager') || pre.startsWith('devenv') || firstCmd === 'nh') {
        activePreset = 'nix-flake-lab';
        sandboxState = createScenario('nix-flake-lab');
        selectedKind = 'nix-flake';
      } else if (firstCmd === 'disko' || firstCmd === 'sops') {
        activePreset = 'nix-module-debug-lab';
        sandboxState = createScenario('nix-module-debug-lab');
        selectedKind = 'nix-module-merge';
      } else if (firstCmd === 'readlink' || firstCmd === 'ln' || firstCmd === 'which' || firstCmd === 'git') {
        activePreset = 'nix-bridge-lab';
        sandboxState = createScenario('nix-bridge-lab');
        selectedKind = 'filesystem';
      } else if (
        pre.includes('/srv/app') ||
        pre.includes('app.conf') ||
        firstCmd === 'systemctl' ||
        firstCmd === 'journalctl' ||
        pre.includes('systemctl') ||
        pre.includes('journalctl')
      ) {
        activePreset = 'linux-incident-lab';
        sandboxState = createScenario('linux-incident-lab');
        selectedKind = 'process-pipe';
      } else if (OPS_LAB_COMMANDS.has(firstCmd)) {
        activePreset = 'linux-ops-lab';
        sandboxState = createScenario('linux-ops-lab');
        selectedKind = 'process-pipe';
      }
      execute(pre);
      appStore.sandboxPrefillCmd = '';
    }
  });

  function execute(cmd: string) {
    const res = runShellCommand($state.snapshot(sandboxState) as LinuxState, cmd);
    sandboxState = res.nextState;
  }

  function switchPreset(presetId: string, defaultDiagram: DiagramKind) {
    activePreset = presetId;
    sandboxState = createScenario(presetId);
    selectedKind = defaultDiagram;
  }

  const presets: { id: string; label: string; diagram: DiagramKind }[] = [
    { id: 'animals-dir', label: 'Linux Zoo', diagram: 'filesystem' },
    { id: 'linux-ops-lab', label: 'Linux Ops', diagram: 'process-pipe' },
    { id: 'linux-incident-lab', label: 'Incident Lab', diagram: 'process-pipe' },
    { id: 'linux-shell-debug-lab', label: 'Bash & ShellCheck', diagram: 'process-pipe' },
    { id: 'linux-port-conflict-lab', label: 'Port Conflict', diagram: 'process-pipe' },
    { id: 'linux-perf-trace-lab', label: 'Kernel & Strace', diagram: 'linux-internals' },
    { id: 'nix-bridge-lab', label: 'Nix Bridge', diagram: 'filesystem' },
    { id: 'nix-store-lab', label: 'Nix Store', diagram: 'nix-store' },
    { id: 'nix-flake-lab', label: 'Flakes', diagram: 'nix-flake' },
    { id: 'nixos-lab', label: 'NixOS', diagram: 'nix-generations' },
    { id: 'nix-macos-lab', label: 'macOS Darwin', diagram: 'nix-flake' },
    { id: 'nix-linux-lab', label: 'Ubuntu/Arch + HM', diagram: 'nix-store' },
    { id: 'nix-derivation-lab', label: 'Derivations & FOD', diagram: 'nix-derivation' },
    { id: 'nix-module-debug-lab', label: 'Modules & Disko', diagram: 'nix-module-merge' },
  ];

  const stageModes: { id: DiagramKind; label: { en: string; vi: string } }[] = [
    { id: 'filesystem', label: { en: 'Filesystem', vi: 'Cây thư mục' } },
    { id: 'permissions', label: { en: 'Permissions', vi: 'Phân quyền' } },
    { id: 'spooler', label: { en: 'Print Queue', vi: 'Hàng đợi in' } },
    { id: 'disk', label: { en: 'Disk Space', vi: 'Dung lượng' } },
    { id: 'process-pipe', label: { en: 'Processes & Pipe', vi: 'Tiến trình & Pipe' } },
    { id: 'linux-internals', label: { en: 'Kernel & USE', vi: 'Kernel & USE' } },
    { id: 'nix-store', label: { en: 'Nix Store', vi: 'Nix Store' } },
    { id: 'nix-flake', label: { en: 'Flakes', vi: 'Flakes' } },
    { id: 'nix-generations', label: { en: 'Generations', vi: 'Generations' } },
    { id: 'nix-derivation', label: { en: 'Derivations', vi: 'Derivations' } },
    { id: 'nix-module-merge', label: { en: 'Module Merge', vi: 'Module Merge' } },
  ];

  const quickCommands = $derived(
    activePreset === 'animals-dir'
      ? ['ls -la', 'mkdir birds', 'chmod 750 lion', 'ps aux | grep zoo', 'df -h']
      : activePreset === 'linux-ops-lab'
        ? ["awk '{print $2}' access.log | sort | uniq -c", 'systemctl status api.service', 'ss -tulpn', 'curl -s http://localhost:8080/health | jq -r .status', 'ssh prod-web']
        : activePreset === 'linux-incident-lab'
          ? ['systemctl status api.service', 'journalctl -u api.service -p err', "sed -i 's/PORT=badport/PORT=8080/' /srv/app/app.conf", 'systemctl restart api.service', 'curl -s http://localhost:8080/health | jq -r .status']
          : activePreset === 'nix-bridge-lab'
        ? ['ls -la ~', 'readlink -f ~/.nix-profile', 'which git', 'git status', 'git add extra.nix']
        : activePreset === 'nixos-lab'
        ? ['cat configuration.nix', 'nixos-rebuild list-generations', 'nixos-rebuild switch', 'nixos-rebuild switch --rollback']
        : activePreset === 'nix-macos-lab'
          ? ['cat flake.nix', 'nix flake metadata', 'darwin-rebuild switch --flake .', 'darwin-rebuild switch --rollback']
          : activePreset === 'nix-linux-lab'
            ? ['cat ~/.config/home-manager/home.nix', 'home-manager switch', 'devenv shell', 'nix profile list']
            : activePreset === 'linux-shell-debug-lab'
              ? ['shellcheck deploy-check.sh', 'echo $?', 'shellcheck clean.sh', 'cat targets.txt | xargs echo']
              : activePreset === 'linux-port-conflict-lab'
                ? ['lsof -i :8080', 'systemctl start api.service', 'kill -9 2499', 'systemctl start api.service']
                : activePreset === 'linux-perf-trace-lab'
                  ? ['uptime', 'free -h', 'vmstat', 'dmesg -l err', 'strace /usr/local/bin/zoo-worker']
                  : activePreset === 'nix-derivation-lab'
                    ? ['cat default.nix', 'nix build', 'nix path-info git', 'nix why-depends nixpkgs#git nixpkgs#glibc']
                    : activePreset === 'nix-module-debug-lab'
                      ? ['nix flake check', 'git add untracked-mod.nix', 'disko --mode disko --dry-run disko.nix', 'sops -d secrets.yaml']
                      : ['nix path-info nixpkgs#hello', 'nix run nixpkgs#cowsay', 'nix flake metadata', 'nix develop', 'nix-collect-garbage -d'],
  );
</script>

<div class="sb-shell">
  <div class="sb-engine-bar card" role="tablist" aria-label={appStore.locale === 'vi' ? 'Chọn động cơ thực hành' : 'Choose practice engine'}>
    <button
      type="button"
      role="tab"
      aria-selected={engineMode === 'virtual'}
      class="sb-eng-tab"
      class:active={engineMode === 'virtual'}
      onclick={() => (engineMode = 'virtual')}
    >
      <span class="sb-eng-title">
        {appStore.locale === 'vi' ? 'Virtual Lab (Tức thì 0ms)' : 'Virtual Lab (0ms)'}
      </span>
      <span class="sb-eng-sub">14 presets · Teardown 2.5D</span>
    </button>

    <button
      type="button"
      role="tab"
      aria-selected={engineMode === 'nix-wasm'}
      class="sb-eng-tab"
      class:active={engineMode === 'nix-wasm'}
      onclick={() => (engineMode = 'nix-wasm')}
    >
      <span class="sb-eng-title">Nix Evaluator (Rust WASM)</span>
      <span class="sb-eng-sub">Lazy Nix · SHA-256 · AST</span>
    </button>

    <button
      type="button"
      role="tab"
      aria-selected={engineMode === 'linux-vm'}
      class="sb-eng-tab"
      class:active={engineMode === 'linux-vm'}
      onclick={() => (engineMode = 'linux-vm')}
    >
      <span class="sb-eng-title">
        {appStore.locale === 'vi' ? 'Linux 6.8 thật (v86 WASM)' : 'Real Linux 6.8 (v86 WASM)'}
      </span>
      <span class="sb-eng-sub">Kernel i686 · ttyS0 xterm</span>
    </button>

    <button
      type="button"
      role="tab"
      aria-selected={engineMode === 'nixos-export'}
      class="sb-eng-tab"
      class:active={engineMode === 'nixos-export'}
      onclick={() => (engineMode = 'nixos-export')}
    >
      <span class="sb-eng-title">
        {appStore.locale === 'vi' ? 'Xuất NixOS VM (Local)' : 'Export NixOS VM (Local)'}
      </span>
      <span class="sb-eng-sub">flake.nix · build-vm</span>
    </button>
  </div>

{#if engineMode === 'nix-wasm'}
  {#if NixWasmPanel}
    <NixWasmPanel />
  {:else}
    <div class="sb-loading card">{appStore.locale === 'vi' ? 'Đang nạp Nix Rust WASM…' : 'Loading Nix Rust WASM…'}</div>
  {/if}
{:else if engineMode === 'linux-vm'}
  {#if RealLinuxPanel}
    <RealLinuxPanel />
  {:else}
    <div class="sb-loading card">{appStore.locale === 'vi' ? 'Đang nạp mô-đun Linux VM…' : 'Loading Linux VM panel…'}</div>
  {/if}
{:else if engineMode === 'nixos-export'}
  {#if NixosExportPanel}
    <NixosExportPanel />
  {:else}
    <div class="sb-loading card">{appStore.locale === 'vi' ? 'Đang nạp trình xuất NixOS VM…' : 'Loading NixOS VM exporter…'}</div>
  {/if}
{:else}
<section class="sandbox-layout">
  <div class="sandbox-stage">
    <div class="sb-header">
      <div>
        <h1>{appStore.locale === 'vi' ? 'Phòng thí nghiệm Linux & Nix tự do' : 'Open Linux & Nix Sandbox'}</h1>
      </div>

      <div class="preset-row" role="group" aria-label={appStore.locale === 'vi' ? 'Chọn môi trường mẫu' : 'Select environment preset'}>
        {#each presets as p (p.id)}
          <button
            type="button"
            class="pill"
            class:active={activePreset === p.id}
            onclick={() => switchPreset(p.id, p.diagram)}
          >
            {p.label}
          </button>
        {/each}
      </div>
    </div>

    <div class="mode-pills" role="group" aria-label={appStore.locale === 'vi' ? 'Chọn góc nhìn sơ đồ' : 'Select diagram perspective'}>
      {#each stageModes as m (m.id)}
        <button
          type="button"
          class="pill"
          class:active={selectedKind === m.id}
          onclick={() => (selectedKind = m.id)}
        >
          {appStore.t(m.label)}
        </button>
      {/each}
    </div>

    <DiagramHost
      kind={selectedKind}
      linuxState={sandboxState}
      lessonId="sandbox"
      onRunCommand={execute}
    />
  </div>

  <div class="sandbox-rail">
    <TerminalPanel
      linuxState={sandboxState}
      {quickCommands}
      onExecute={execute}
      onReset={() => switchPreset(activePreset, selectedKind)}
    />
    <TelemetryCard kind={selectedKind} linuxState={sandboxState} />
  </div>
</section>
{/if}
</div>

<style>
  .sb-shell {
    max-width: 1320px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
  }

  .sb-engine-bar {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 8px;
    padding: 8px;
  }

  .sb-eng-tab {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    padding: 9px 12px;
    border-radius: 8px;
    border: 1px solid var(--rule);
    background: var(--paper-elevated);
    color: var(--ink);
    text-align: left;
    cursor: pointer;
    transition: border-color 140ms ease, background-color 140ms ease;
  }

  .sb-eng-tab:hover {
    border-color: var(--accent);
  }

  .sb-eng-tab.active {
    border-color: var(--accent);
    background: var(--accent-tint);
  }

  .sb-eng-title {
    font-size: 0.84rem;
    font-weight: 700;
    color: var(--ink);
  }

  .sb-eng-tab.active .sb-eng-title {
    color: var(--accent);
  }

  .sb-eng-sub {
    font-size: 0.72rem;
    font-family: var(--font-mono);
    color: var(--muted);
  }

  .sb-loading {
    padding: 28px;
    text-align: center;
    font-size: 0.88rem;
    color: var(--muted);
  }

  .sandbox-layout {
    width: 100%;
    margin: 0;
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(320px, 0.95fr);
    gap: 18px;
    align-items: start;
  }

  .sandbox-stage {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .sb-header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-end;
    gap: 12px;
  }

  .sb-header h1 {
    margin: 6px 0 0;
    font-size: 1.5rem;
    letter-spacing: -0.02em;
  }

  .preset-row,
  .mode-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 3px;
    border-radius: 9px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-card);
  }

  .pill {
    border: 0;
    background: transparent;
    padding: 5px 10px;
    border-radius: 6px;
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--muted);
  }

  .pill.active {
    background: var(--accent-btn);
    color: var(--accent-btn-text);
  }

  .sandbox-rail {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  @media (max-width: 980px) {
    .sandbox-layout {
      grid-template-columns: 1fr;
    }
  }
</style>
