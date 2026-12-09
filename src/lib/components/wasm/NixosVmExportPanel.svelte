<script lang="ts">
  import { appStore } from '../../state/store.svelte';
  import { evalNixWasm, type NixWasmEvalResult } from '../../wasm/nixEvalWasm';

  const vi = $derived(appStore.locale === 'vi');

  let hostname = $state('linux-nix-lab');
  let enableFlakes = $state(true);
  let enableSsh = $state(true);
  let enableNginx = $state(true);
  let selectedPackages = $state<string[]>(['git', 'ripgrep', 'jq', 'tmux']);
  let activeFileTab = $state<'flake' | 'config' | 'run'>('flake');

  let wasmCheck = $state<NixWasmEvalResult | null>(null);
  let checking = $state(false);
  let copied = $state(false);

  const pkgOptions = ['git', 'ripgrep', 'fd', 'jq', 'tmux', 'htop', 'curl'];

  function togglePkg(pkg: string) {
    if (selectedPackages.includes(pkg)) {
      selectedPackages = selectedPackages.filter((p) => p !== pkg);
    } else {
      selectedPackages = [...selectedPackages, pkg];
    }
  }

  const safeHost = $derived(hostname.trim().replace(/[^a-zA-Z0-9-]/g, '') || 'linux-nix-lab');

  const flakeText = $derived(`{
  description = "Linux & Nix Lab — Declarative NixOS VM (${safeHost})";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-24.11";

  outputs = { self, nixpkgs }: {
    nixosConfigurations.${safeHost} = nixpkgs.lib.nixosSystem {
      system = "x86_64-linux"; # change to "aarch64-linux" on Apple Silicon UTM/OrbStack
      modules = [ ./configuration.nix ];
    };
  };
}`);

  const configText = $derived(`{ pkgs, ... }:

{
  networking.hostName = "${safeHost}";
  system.stateVersion = "24.11";

  nix.settings.experimental-features = ${enableFlakes ? '[ "nix-command" "flakes" ]' : '[]'};

  services.openssh.enable = ${enableSsh ? 'true' : 'false'};
  services.nginx = {
    enable = ${enableNginx ? 'true' : 'false'};
    virtualHosts."localhost".root = "/var/www/lab";
  };
  networking.firewall.allowedTCPPorts = [ ${[enableSsh ? '22' : '', enableNginx ? '80 443' : ''].filter(Boolean).join(' ')} ];

  environment.systemPackages = with pkgs; [
    ${selectedPackages.join('\n    ')}
  ];
}`);

  const runCommandsText = $derived(`# 1. Put flake.nix and configuration.nix in an empty folder:
mkdir -p ~/${safeHost}-vm && cd ~/${safeHost}-vm

# 2. Initialize git (Flakes only sees git-tracked files!):
git init && git add flake.nix configuration.nix

# 3. Build & boot an isolated QEMU NixOS VM in 1 command (zero disk install!):
nix run nixpkgs#nixos-rebuild -- build-vm --flake .#${safeHost}
./result/bin/run-${safeHost}-vm

# On macOS (Apple Silicon): run inside Linux builder / OrbStack / UTM with aarch64-linux!`);

  const activeContent = $derived(
    activeFileTab === 'flake' ? flakeText : activeFileTab === 'config' ? configText : runCommandsText,
  );

  async function validateWithRustWasm() {
    checking = true;
    try {
      // Build pure Nix expression encoding the chosen configuration & evaluate via Rust WASM
      const pkgList = selectedPackages.map((p) => `"${p}"`).join(' ');
      const ports = [enableSsh ? '22' : '', enableNginx ? '80 443' : ''].filter(Boolean).join(' ');
      const expr = `
        let
          cfg = {
            hostName = "${safeHost}";
            flakes = ${enableFlakes ? 'true' : 'false'};
            openssh = ${enableSsh ? 'true' : 'false'};
            nginx = ${enableNginx ? 'true' : 'false'};
            ports = [ ${ports} ];
            packages = [ ${pkgList} ];
          };
          summary = "host=\${cfg.hostName}, ports=\${toString (builtins.length cfg.ports)}, pkgs=\${toString (builtins.length cfg.packages)}";
        in cfg // { inherit summary; valid = builtins.isString cfg.hostName && builtins.isList cfg.packages; }
      `;
      wasmCheck = await evalNixWasm(expr);
    } finally {
      checking = false;
    }
  }

  function downloadFile(filename: string, text: string) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copyActive() {
    try {
      await navigator.clipboard.writeText(activeContent);
      copied = true;
      setTimeout(() => (copied = false), 1500);
    } catch {
      copied = false;
    }
  }
</script>

<section class="nxe-wrap">
  <header class="nxe-head card">
    <div class="nxe-head-main">
      <span class="nxe-badge mono">NIXOS BUILD-VM · LOCAL ZERO-RISK</span>
      <h2>
        {vi
          ? 'Tạo & Xuất Cấu hình NixOS VM Chạy Local (1 Lệnh QEMU)'
          : 'Declarative NixOS VM Exporter (1-Command Local QEMU VM)'}
      </h2>
      <p class="nxe-desc">
        {vi
          ? 'Full NixOS + systemd + eval nixpkgs vượt ngưỡng 2–3 GB RAM của wasm32 trên trình duyệt. Hãy tạo nhanh flake.nix + configuration.nix chuẩn tại đây, kiểm tra cấu trúc qua Rust WASM và boot máy ảo NixOS thật trên máy bằng 1 lệnh nixos-rebuild build-vm.'
          : 'Full NixOS + nixpkgs evaluation exceeds browser wasm32 2-3 GB RAM limits. Generate a clean flake.nix + configuration.nix here, validate the config attributes via Rust WASM, and launch a real local NixOS VM in 1 command.'}
      </p>
    </div>

    <div class="nxe-head-btns">
      <button type="button" class="nxe-btn" onclick={() => downloadFile('flake.nix', flakeText)}>
        ⬇ flake.nix
      </button>
      <button type="button" class="nxe-btn" onclick={() => downloadFile('configuration.nix', configText)}>
        ⬇ configuration.nix
      </button>
      <button
        type="button"
        class="nxe-btn primary mono"
        data-testid="nixos-validate-wasm-btn"
        disabled={checking}
        onclick={() => void validateWithRustWasm()}
      >
        {checking ? (vi ? 'Đang kiểm tra…' : 'Validating…') : (vi ? '✓ Kiểm tra với Rust WASM' : '✓ Validate via Rust WASM')}
      </button>
    </div>
  </header>

  <div class="nxe-body">
    <aside class="nxe-form card">
      <label class="nxe-field">
        <span class="nxe-lbl">networking.hostName</span>
        <input class="nxe-input mono" type="text" bind:value={hostname} />
      </label>

      <div class="nxe-toggles">
        <label class="nxe-chk">
          <input type="checkbox" bind:checked={enableFlakes} />
          <span class="mono">experimental-features = flakes</span>
        </label>
        <label class="nxe-chk">
          <input type="checkbox" bind:checked={enableSsh} />
          <span class="mono">services.openssh.enable (22)</span>
        </label>
        <label class="nxe-chk">
          <input type="checkbox" bind:checked={enableNginx} />
          <span class="mono">services.nginx.enable (80/443)</span>
        </label>
      </div>

      <div class="nxe-pkgs">
        <span class="nxe-lbl">environment.systemPackages</span>
        <div class="nxe-pkg-grid">
          {#each pkgOptions as pkg (pkg)}
            <button
              type="button"
              class="nxe-pkg-chip mono"
              class:active={selectedPackages.includes(pkg)}
              aria-pressed={selectedPackages.includes(pkg)}
              onclick={() => togglePkg(pkg)}
            >
              {pkg}
            </button>
          {/each}
        </div>
      </div>

      {#if wasmCheck}
        <div class="nxe-check-box" class:ok={wasmCheck.ok} data-testid="nixos-wasm-validation">
          <div class="mono nxe-chk-title">
            {wasmCheck.ok ? `RUST WASM VERIFIED (${wasmCheck.durationMs}ms)` : 'WASM CHECK ERROR'}
          </div>
          <pre class="mono nxe-chk-out">{wasmCheck.ok ? wasmCheck.value : wasmCheck.error}</pre>
        </div>
      {/if}
    </aside>

    <div class="nxe-preview card">
      <div class="nxe-tabs-bar">
        <div class="nxe-tabs" role="tablist" aria-label={vi ? 'Tệp cấu hình NixOS được sinh' : 'Generated NixOS config files'}>
          <button
            type="button"
            role="tab"
            aria-selected={activeFileTab === 'flake'}
            class="nxe-tab mono"
            class:active={activeFileTab === 'flake'}
            onclick={() => (activeFileTab = 'flake')}
          >
            flake.nix
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeFileTab === 'config'}
            class="nxe-tab mono"
            class:active={activeFileTab === 'config'}
            onclick={() => (activeFileTab = 'config')}
          >
            configuration.nix
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeFileTab === 'run'}
            class="nxe-tab"
            class:active={activeFileTab === 'run'}
            onclick={() => (activeFileTab = 'run')}
          >
            {vi ? 'Lệnh chạy VM' : 'Run VM'}
          </button>
        </div>

        <button type="button" class="nxe-copy-btn" onclick={() => void copyActive()}>
          {copied ? (vi ? 'Đã chép ✓' : 'Copied ✓') : (vi ? 'Sao chép' : 'Copy')}
        </button>
      </div>

      <pre class="nxe-code terminal-surface mono">{activeContent}</pre>
    </div>
  </div>
</section>

<style>
  .nxe-wrap {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .nxe-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px;
  }

  .nxe-head-main {
    flex: 1 1 340px;
    min-width: 0;
  }

  .nxe-badge {
    display: inline-block;
    font-size: 0.7rem;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 5px;
    background: var(--tray-fill);
    color: var(--tray-ink);
    margin-bottom: 4px;
  }

  .nxe-head h2 {
    margin: 2px 0 4px;
    font-size: 1.12rem;
    color: var(--ink);
  }

  .nxe-desc {
    margin: 0;
    font-size: 0.83rem;
    color: var(--muted);
    line-height: 1.45;
  }

  .nxe-head-btns {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .nxe-btn {
    padding: 6px 12px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.78rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  .nxe-btn.primary {
    border-color: var(--accent-btn);
    background: var(--accent-btn);
    color: var(--accent-btn-text);
  }

  .nxe-body {
    display: grid;
    grid-template-columns: minmax(260px, 0.9fr) minmax(0, 1.4fr);
    gap: 14px;
    align-items: start;
  }

  .nxe-form {
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .nxe-field {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .nxe-lbl {
    font-size: 0.74rem;
    font-weight: 700;
    color: var(--muted);
  }

  .nxe-input {
    padding: 7px 10px;
    border-radius: 6px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.84rem;
  }

  .nxe-toggles {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .nxe-chk {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.78rem;
    color: var(--ink);
    cursor: pointer;
  }

  .nxe-pkg-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 6px;
  }

  .nxe-pkg-chip {
    padding: 4px 9px;
    border-radius: 6px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.76rem;
    font-weight: 600;
    cursor: pointer;
  }

  .nxe-pkg-chip.active {
    border-color: var(--accent);
    background: var(--accent-tint);
    color: var(--accent);
    font-weight: 700;
  }

  .nxe-check-box {
    padding: 10px;
    border-radius: 7px;
    border: 1px solid var(--accent);
    background: var(--accent-blush);
  }

  .nxe-check-box.ok {
    border-color: var(--sage);
    background: var(--sage-tint);
  }

  .nxe-chk-title {
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--sage);
    margin-bottom: 4px;
  }

  .nxe-chk-out {
    margin: 0;
    font-size: 0.75rem;
    color: var(--ink);
    white-space: pre-wrap;
    word-break: break-word;
  }

  .nxe-preview {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    min-width: 0;
  }

  .nxe-tabs-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--rule);
    background: var(--paper-elevated);
  }

  .nxe-tabs {
    display: flex;
    gap: 4px;
  }

  .nxe-tab {
    padding: 4px 10px;
    border-radius: 6px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--muted);
    font-size: 0.76rem;
    font-weight: 700;
    cursor: pointer;
  }

  .nxe-tab.active {
    border-color: var(--accent);
    background: var(--accent-tint);
    color: var(--accent);
  }

  .nxe-copy-btn {
    padding: 4px 10px;
    border-radius: 6px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-card);
    color: var(--ink);
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
  }

  .nxe-code {
    margin: 0;
    padding: 14px;
    min-height: 290px;
    background: #0f1419;
    color: #edf2f6;
    font-size: 0.82rem;
    line-height: 1.5;
    overflow: auto;
    white-space: pre;
  }

  @media (max-width: 900px) {
    .nxe-body {
      grid-template-columns: 1fr;
    }
  }
</style>
