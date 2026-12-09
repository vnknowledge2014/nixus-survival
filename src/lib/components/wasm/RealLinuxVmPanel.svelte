<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import type { V86 } from 'v86';
  import { appStore } from '../../state/store.svelte';

  const vi = $derived(appStore.locale === 'vi');

  type VmLifecycle = 'idle' | 'booting' | 'ready' | 'stopped' | 'error';

  let vmState = $state<VmLifecycle>('idle');
  let bootElapsedSec = $state(0);
  let errorMsg = $state<string | null>(null);
  let serialLog = $state<string>('');
  let termHostEl = $state<HTMLDivElement | null>(null);

  let vmInstance: V86 | null = null;
  let xtermInstance: import('@xterm/xterm').Terminal | null = null;
  let resizeObs: ResizeObserver | null = null;
  let bootTicker: number | null = null;

  const quickRealCommands = [
    { label: 'uname -a', cmd: 'uname -a' },
    { label: 'cat /proc/version', cmd: 'cat /proc/version' },
    { label: 'free -m', cmd: 'free -m' },
    { label: 'df -h', cmd: 'df -h' },
    { label: 'ps', cmd: 'ps' },
    { label: 'ip addr', cmd: 'ip addr' },
    { label: 'ls -la /', cmd: 'ls -la /' },
    { label: 'dmesg | tail -n 10', cmd: 'dmesg | tail -n 10' },
  ];

  const lastSerialLines = $derived.by(() => {
    const cleaned = serialLog.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\r/g, '');
    const lines = cleaned
      .split('\n')
      .map((l) => l.trimEnd())
      .filter(Boolean);
    return lines.slice(-6).join('\n');
  });

  function clearTicker() {
    if (bootTicker !== null && typeof window !== 'undefined') {
      window.clearInterval(bootTicker);
      bootTicker = null;
    }
  }

  async function teardownVm() {
    clearTicker();
    if (resizeObs) {
      resizeObs.disconnect();
      resizeObs = null;
    }
    const vm = vmInstance;
    vmInstance = null;
    if (vm) {
      try {
        await vm.stop();
      } catch {
        // ignore stop failure
      }
      try {
        await vm.destroy();
      } catch {
        // ignore destroy failure
      }
    }
    if (xtermInstance) {
      xtermInstance.dispose();
      xtermInstance = null;
    }
  }

  async function bootVm() {
    await teardownVm();
    errorMsg = null;
    serialLog = '';
    bootElapsedSec = 0;
    vmState = 'booting';

    await tick();
    if (!termHostEl) {
      vmState = 'error';
      errorMsg = 'Terminal mount container not ready.';
      return;
    }

    const startMs = Date.now();
    bootTicker = window.setInterval(() => {
      bootElapsedSec = Math.round((Date.now() - startMs) / 1000);
    }, 500);

    try {
      const [{ V86: V86Ctor }, { Terminal }, { FitAddon }] = await Promise.all([
        import('v86'),
        import('@xterm/xterm'),
        import('@xterm/addon-fit'),
        import('@xterm/xterm/css/xterm.css'),
      ]);

      const term = new Terminal({
        cursorBlink: true,
        convertEol: false,
        fontFamily: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
        fontSize: 13,
        lineHeight: 1.35,
        theme: {
          background: '#0f1419',
          foreground: '#edf2f6',
          cursor: '#4cc3d1',
          selectionBackground: 'rgba(76, 195, 209, 0.28)',
        },
      });
      const fit = new FitAddon();
      term.loadAddon(fit);
      term.open(termHostEl);
      fit.fit();

      xtermInstance = term;

      if (typeof ResizeObserver !== 'undefined') {
        resizeObs = new ResizeObserver(() => {
          try {
            fit.fit();
          } catch {
            // ignore fit race
          }
        });
        resizeObs.observe(termHostEl);
      }

      term.writeln('\x1b[36m[Linux & Nix Lab]\x1b[0m Loading v86.wasm + Linux 6.8 (x86 i686) kernel...');

      const assetUrl = (rel: string) => new URL(rel, document.baseURI).href;
      const emulator = new V86Ctor({
        wasm_path: assetUrl('./vm/v86.wasm'),
        memory_size: 128 * 1024 * 1024,
        vga_memory_size: 2 * 1024 * 1024,
        bios: { url: assetUrl('./vm/seabios.bin') },
        vga_bios: { url: assetUrl('./vm/vgabios.bin') },
        bzimage: { url: assetUrl('./vm/buildroot-bzimage68.bin') },
        filesystem: {},
        cmdline: 'tsc=reliable mitigations=off random.trust_cpu=on',
        autostart: true,
        disable_keyboard: true,
        disable_mouse: true,
        disable_speaker: true,
      });

      vmInstance = emulator;

      term.onData((data: string) => {
        if (vmInstance) {
          vmInstance.serial0_send(data);
        }
      });

      emulator.add_listener('serial0-output-byte', (byte: number) => {
        if (xtermInstance) {
          xtermInstance.write(new Uint8Array([byte]));
        }
        const ch = String.fromCharCode(byte);
        serialLog = (serialLog + ch).slice(-14000);

        if (
          vmState === 'booting' &&
          (serialLog.includes('~% ') ||
            serialLog.includes('/ #') ||
            serialLog.includes('buildroot login:') ||
            serialLog.includes('Welcome to Buildroot'))
        ) {
          vmState = 'ready';
          clearTicker();
          bootElapsedSec = Math.max(1, Math.round((Date.now() - startMs) / 1000));
        }
      });

      emulator.add_listener('emulator-ready', () => {
        // Trigger seed helper file inside 9p /mnt/host if supported
        try {
          const welcome = new TextEncoder().encode(
            '#!/bin/sh\necho "Mounted from Linux & Nix Lab browser 9p host!"\n',
          );
          void emulator.create_file('hello-lab.sh', welcome);
        } catch {
          // ignore optional 9p preseed
        }
      });
    } catch (err) {
      clearTicker();
      vmState = 'error';
      errorMsg = err instanceof Error ? err.message : String(err);
    }
  }

  async function stopVm() {
    await teardownVm();
    vmState = 'stopped';
  }

  function sendCommand(cmd: string) {
    if (!vmInstance) return;
    vmInstance.serial0_send(`${cmd}\n`);
    xtermInstance?.focus();
  }

  function clearTerm() {
    xtermInstance?.clear();
  }

  onDestroy(() => {
    void teardownVm();
  });
</script>

<section class="rlvm-wrap">
  <header class="rlvm-head card">
    <div class="rlvm-head-main">
      <div class="rlvm-badge-row">
        <span class="rlvm-badge mono">V86 WASM · LINUX 6.8 KERNEL (i686)</span>
        <span class="rlvm-status mono" class:ready={vmState === 'ready'} class:booting={vmState === 'booting'} data-testid="vm-status-badge">
          {#if vmState === 'idle'}
            {vi ? 'Sẵn sàng khởi động (Opt-in ~10 MB)' : 'Ready to Boot (Opt-in ~10 MB)'}
          {:else if vmState === 'booting'}
            {vi ? `Đang boot Linux 6.8 (${bootElapsedSec}s)…` : `Booting Linux 6.8 (${bootElapsedSec}s)…`}
          {:else if vmState === 'ready'}
            {vi ? `Linux 6.8 đã sẵn sàng (${bootElapsedSec}s)` : `Linux 6.8 Ready (${bootElapsedSec}s)`}
          {:else if vmState === 'stopped'}
            {vi ? 'Đã tắt VM & giải phóng RAM' : 'VM Stopped & RAM Freed'}
          {:else}
            {vi ? 'Lỗi khởi tạo VM' : 'VM Error'}
          {/if}
        </span>
      </div>

      <h2>
        {vi
          ? 'Máy ảo Linux 6.8 Thật Chạy Trong Trình Duyệt (Zero-Backend)'
          : 'Real Linux 6.8 Kernel Running Inside Your Browser (Zero-Backend)'}
      </h2>
      <p class="rlvm-desc">
        {vi
          ? 'Khởi chạy nhân Linux 6.8 thật + BusyBox shell qua giả lập x86 WebAssembly (v86) + cổng serial ttyS0 (128 MiB RAM, không cần COOP/COEP hay backend).'
          : 'Boots a genuine Linux 6.8 kernel + BusyBox userland via x86-to-WASM emulation (v86) over serial ttyS0 (128 MiB RAM, no server, works on GitHub Pages / Cloudflare / Vercel).'}
      </p>
    </div>

    <div class="rlvm-controls">
      {#if vmState === 'idle' || vmState === 'stopped' || vmState === 'error'}
        <button
          type="button"
          class="rlvm-btn primary mono"
          data-testid="boot-real-linux-btn"
          onclick={() => void bootVm()}
        >
          ▶ {vi ? 'Khởi động Linux 6.8 thật (v86 WASM)' : 'Boot Real Linux 6.8 (v86 WASM)'}
        </button>
      {:else}
        <button type="button" class="rlvm-btn" onclick={() => void bootVm()}>
          ↻ {vi ? 'Khởi động lại' : 'Restart VM'}
        </button>
        <button type="button" class="rlvm-btn" onclick={clearTerm}>
          {vi ? 'Xóa màn hình' : 'Clear'}
        </button>
        <button type="button" class="rlvm-btn danger" onclick={() => void stopVm()}>
          ■ {vi ? 'Tắt VM' : 'Stop VM'}
        </button>
      {/if}
    </div>
  </header>

  {#if errorMsg}
    <div class="rlvm-err card" role="alert">
      <strong>{vi ? 'Không thể khởi động VM:' : 'VM boot error:'}</strong> {errorMsg}
    </div>
  {/if}

  {#if vmState === 'idle' || vmState === 'stopped'}
    <div class="rlvm-gate card">
      <div class="rlvm-specs">
        <div class="rlvm-spec">
          <span class="rlvm-spec-k">KERNEL</span>
          <span class="rlvm-spec-v mono">Linux 6.8 Buildroot (i686)</span>
        </div>
        <div class="rlvm-spec">
          <span class="rlvm-spec-k">ENGINE</span>
          <span class="rlvm-spec-v mono">v86.wasm (1.9 MB) + ttyS0</span>
        </div>
        <div class="rlvm-spec">
          <span class="rlvm-spec-k">HOSTING</span>
          <span class="rlvm-spec-v mono">Static ./vm/* (Max file 9.6 MB)</span>
        </div>
        <div class="rlvm-spec">
          <span class="rlvm-spec-k">OFFLINE / PRIVACY</span>
          <span class="rlvm-spec-v mono">100% Client RAM · Cached</span>
        </div>
      </div>

      <p class="rlvm-gate-note">
        {vi
          ? 'Để giữ tốc độ tải trang chính đạt Lighthouse Mobile 98+, trình duyệt chỉ tải ~10 MB image Linux khi bạn chủ động bấm nút khởi động bên trên.'
          : 'To keep main page loads fast (Lighthouse 98+ Mobile), browser assets (~10 MB total) are fetched only on click and cached cleanly in your browser.'}
      </p>
    </div>
  {/if}

  {#if vmState === 'booting' || vmState === 'ready' || vmState === 'error'}
    <div class="rlvm-quick card" role="group" aria-label={vi ? 'Gửi lệnh thật vào Linux VM' : 'Send real shell commands to Linux VM'}>
      <span class="rlvm-q-label">{vi ? 'Gửi lệnh thật:' : 'Run inside VM:'}</span>
      {#each quickRealCommands as item (item.cmd)}
        <button
          type="button"
          class="rlvm-q-btn mono"
          disabled={vmState !== 'ready'}
          onclick={() => sendCommand(item.cmd)}
        >
          {item.label}
        </button>
      {/each}
    </div>

    <div class="rlvm-console-card terminal-surface">
      <div class="rlvm-console-bar">
        <span class="mono">ttyS0 · serial0 · 128 MiB RAM</span>
        <span class="mono">
          {vmState === 'ready'
            ? vi
              ? 'Nhấp vào terminal bên dưới để gõ trực tiếp'
              : 'Click terminal below to type live commands'
            : vi
              ? 'Đang giải nén bzImage & initramfs…'
              : 'Decompressing Linux 6.8 bzImage…'}
        </span>
      </div>
      <div class="rlvm-xterm-host" bind:this={termHostEl}></div>
    </div>

    {#if lastSerialLines}
      <div class="rlvm-serial-tail card">
        <div class="rlvm-tail-head mono">
          {vi ? 'BẢN GHI SERIAL OUTPUT MỚI NHẤT (ttyS0)' : 'LATEST SERIAL CONSOLE BUFFER (ttyS0)'}
        </div>
        <pre class="rlvm-tail-pre mono" data-testid="vm-serial-tail">{lastSerialLines}</pre>
      </div>
    {/if}
  {/if}
</section>

<style>
  .rlvm-wrap {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .rlvm-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px;
  }

  .rlvm-head-main {
    flex: 1 1 340px;
    min-width: 0;
  }

  .rlvm-badge-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
  }

  .rlvm-badge {
    font-size: 0.7rem;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 5px;
    background: var(--tray-fill);
    color: var(--tray-ink);
  }

  .rlvm-status {
    font-size: 0.74rem;
    font-weight: 700;
    color: var(--muted);
  }

  .rlvm-status.booting {
    color: var(--accent);
  }

  .rlvm-status.ready {
    color: var(--sage);
  }

  .rlvm-head h2 {
    margin: 2px 0 4px;
    font-size: 1.12rem;
    color: var(--ink);
  }

  .rlvm-desc {
    margin: 0;
    font-size: 0.84rem;
    color: var(--muted);
    line-height: 1.45;
  }

  .rlvm-controls {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .rlvm-btn {
    padding: 7px 13px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.8rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  .rlvm-btn.primary {
    border-color: var(--accent-btn);
    background: var(--accent-btn);
    color: var(--accent-btn-text);
  }

  .rlvm-btn.danger:hover {
    border-color: var(--accent);
    color: var(--accent);
    background: var(--accent-tint);
  }

  .rlvm-err {
    padding: 10px 14px;
    border-color: var(--accent);
    background: var(--accent-blush);
    color: var(--ink);
    font-size: 0.84rem;
  }

  .rlvm-gate {
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .rlvm-specs {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 8px;
  }

  .rlvm-spec {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--rule);
    background: var(--paper-elevated);
  }

  .rlvm-spec-k {
    font-size: 0.68rem;
    font-weight: 700;
    color: var(--muted);
    letter-spacing: 0.05em;
  }

  .rlvm-spec-v {
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--ink);
  }

  .rlvm-gate-note {
    margin: 0;
    font-size: 0.82rem;
    color: var(--muted);
  }

  .rlvm-quick {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 9px 12px;
  }

  .rlvm-q-label {
    font-size: 0.76rem;
    font-weight: 700;
    color: var(--muted);
    margin-right: 4px;
  }

  .rlvm-q-btn {
    padding: 4px 9px;
    border-radius: 6px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
  }

  .rlvm-q-btn:hover:not(:disabled) {
    border-color: var(--accent);
    color: var(--accent);
    background: var(--accent-tint);
  }

  .rlvm-q-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .rlvm-console-card {
    border-radius: var(--radius-md);
    border: 1px solid var(--rule-strong);
    overflow: hidden;
    background: #0f1419;
  }

  .rlvm-console-bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 12px;
    background: #171d24;
    color: #94a3b8;
    font-size: 0.74rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  }

  .rlvm-xterm-host {
    height: 360px;
    padding: 8px;
    box-sizing: border-box;
    overflow: hidden;
  }

  .rlvm-serial-tail {
    padding: 10px 12px;
  }

  .rlvm-tail-head {
    font-size: 0.7rem;
    font-weight: 700;
    color: var(--accent);
    margin-bottom: 4px;
  }

  .rlvm-tail-pre {
    margin: 0;
    font-size: 0.76rem;
    color: var(--ink);
    white-space: pre-wrap;
    word-break: break-word;
    line-height: 1.4;
  }
</style>
