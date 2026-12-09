<script lang="ts">
  import { computeUseMethodModel, type UseScenario } from '../../../diagrams/teardownModels';
  import type { LinuxState } from '../../../linux/types';
  import { appStore } from '../../../state/store.svelte';
  import TeardownShell, { type TelemetryItem } from './TeardownShell.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();
  const vi = $derived(appStore.locale === 'vi');

  let scenario = $state<UseScenario>('cpu-bound');
  let concurrency = $state(8);
  let tourActive = $state(false);

  $effect(() => {
    if (!tourActive) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tourActive = false;
      return;
    }
    const presets: Array<{ s: UseScenario; w: number }> = [
      { s: 'balanced', w: 4 },
      { s: 'cpu-bound', w: 12 },
      { s: 'io-bound', w: 11 },
      { s: 'mem-thrash', w: 13 },
    ];
    let idx = 0;
    const timer = window.setInterval(() => {
      idx = (idx + 1) % presets.length;
      scenario = presets[idx].s;
      concurrency = presets[idx].w;
    }, 1800);
    return () => window.clearInterval(timer);
  });

  const model = $derived(computeUseMethodModel(scenario, concurrency, linuxState));
  const cpuHot = $derived(model.bottleneck === 'cpu');
  const memHot = $derived(model.bottleneck === 'memory');
  const diskHot = $derived(model.bottleneck === 'disk');

  function stopTour() {
    tourActive = false;
  }

  const telemetry = $derived<TelemetryItem[]>([
    {
      label: vi ? 'Điểm nghẽn (Bottleneck)' : 'Detected Bottleneck',
      value: model.bottleneck === 'none' ? (vi ? 'Ổn định (Balanced)' : 'Balanced (None)') : model.bottleneck.toUpperCase(),
      tone: model.bottleneck === 'none' ? 'sage' : 'warn',
    },
    {
      label: 'uptime (1m / 5m / 15m)',
      value: `${model.cpu.load1.toFixed(2)} / ${model.cpu.load5.toFixed(2)} / ${model.cpu.load15.toFixed(2)}`,
      tone: model.bottleneck === 'cpu' ? 'warn' : 'normal',
    },
    {
      label: 'vmstat (r / b / si)',
      value: `r=${model.cpu.runQueueR} · b=${model.disk.blockedB} · si=${model.memory.swapInSi}`,
      tone: model.bottleneck === 'memory' ? 'warn' : 'accent',
    },
    {
      label: 'iostat (%util / await)',
      value: `${model.disk.utilPct}% · ${model.disk.awaitMs}ms`,
      tone: model.bottleneck === 'disk' ? 'warn' : 'sage',
    },
  ]);

  const terminalRunCmd = $derived(
    model.bottleneck === 'disk' ? 'iostat' : model.bottleneck === 'cpu' ? 'uptime' : 'vmstat',
  );
</script>

<TeardownShell
  title={vi ? 'Bảng điều khiển USE Method 60 Giây (CPU / RAM / Disk)' : '60-Second USE Method Live Console (CPU / Memory / Disk)'}
  subtitle={`${model.uptimeSummary} · ${model.vmstatSummary}`}
  {telemetry}
  {tourActive}
  onToggleTour={() => (tourActive = !tourActive)}
  runCmd={terminalRunCmd}
  runLabel={terminalRunCmd}
  {onRunCommand}
>
  {#snippet stage()}
    <svg viewBox="0 0 720 410" class="iso-svg" role="img" aria-labelledby="use-console-title">
      <title id="use-console-title">
        {vi
          ? 'Bảng đồng hồ USE Method (Utilization, Saturation, Errors) cho CPU, Memory và Disk I/O'
          : 'USE Method live utilization and queue saturation telemetry console for CPU, Memory, and Disk'}
      </title>

      <text x="28" y="32" class="svg-sans" font-size="14" font-weight="700" fill="var(--ink)">
        {vi ? 'USE METHOD CONSOLE: UTILIZATION & SATURATION QUEUES' : 'USE METHOD CONSOLE: UTILIZATION & SATURATION QUEUES'}
      </text>
      <text x="28" y="50" class="svg-mono" font-size="10.5" fill="var(--muted)">
        {vi
          ? '3 câu hỏi cho mọi tài nguyên: Độ bận (U) · Hàng đợi nghẽn (S) · Lỗi phần cứng (E)'
          : 'Check every subsystem: Utilization % · Queue Saturation (r / b / si) · Errors (dmesg)'}
      </text>

      <!-- Chamber 1: CPU Run Queue -->
      <g transform="translate(28, 72)">
        <rect x="4" y="4" width="208" height="236" rx="10" fill={cpuHot ? 'url(#coral-hatch)' : 'var(--cube-side)'} stroke="var(--ink)" stroke-width="1.2" />
        <rect
          x="0"
          y="0"
          width="208"
          height="236"
          rx="10"
          fill={cpuHot ? 'var(--accent-blush)' : 'var(--paper-elevated)'}
          stroke={cpuHot ? 'var(--accent)' : 'var(--ink)'}
          stroke-width={cpuHot ? '1.8' : '1.5'}
        />
        <rect x="0" y="0" width="208" height="32" rx="10" fill={cpuHot ? 'var(--accent-fill)' : 'var(--cube-top)'} stroke="var(--ink)" stroke-width="1.3" />
        <text x="14" y="21" class="svg-mono" font-size="11" font-weight="700" fill={cpuHot ? '#132029' : 'var(--ink)'}>
          1. CPU (4 CORES)
        </text>
        <text x="194" y="21" text-anchor="end" class="svg-mono" font-size="11" font-weight="700" fill={cpuHot ? '#132029' : 'var(--accent)'}>
          {model.cpu.utilPct}%
        </text>

        <!-- Meter bar -->
        <rect x="16" y="48" width="176" height="16" rx="5" fill="var(--paper-card)" stroke="var(--rule-strong)" />
        <rect x="16" y="48" width={Math.max(8, Math.round((model.cpu.utilPct / 100) * 176))} height="16" rx="5" fill={cpuHot ? 'var(--accent)' : 'var(--accent-fill)'} />

        <!-- Run Queue dots (r) -->
        <text x="16" y="84" class="svg-mono" font-size="10" font-weight="700" fill="var(--ink)">
          Run Queue (vmstat r): {model.cpu.runQueueR}
        </text>
        {#each Array.from({ length: Math.min(12, model.cpu.runQueueR) }, (_, i) => i) as qIdx (qIdx)}
          {@const qCol = qIdx % 6}
          {@const qRow = Math.floor(qIdx / 6)}
          <rect
            x={16 + qCol * 28}
            y={96 + qRow * 24}
            width="22"
            height="16"
            rx="4"
            fill={qIdx >= 4 ? 'var(--accent)' : 'var(--sage)'}
          />
        {/each}

        <rect x="14" y="162" width="180" height="58" rx="6" fill="var(--paper-card)" stroke="var(--rule-strong)" />
        <text x="22" y="181" class="svg-mono" font-size="9.5" fill="var(--muted)">Load Avg (1m / 5m):</text>
        <text x="22" y="198" class="svg-mono" font-size="11" font-weight="700" fill={cpuHot ? 'var(--accent)' : 'var(--ink)'}>
          {model.cpu.load1.toFixed(2)} / {model.cpu.load5.toFixed(2)}
        </text>
        <text x="22" y="213" class="svg-mono" font-size="9" fill="var(--muted)">
          {cpuHot ? 'Saturated: r > 4 CPU cores' : 'Headroom available'}
        </text>
      </g>

      <!-- Chamber 2: Memory & Swap Pressure -->
      <g transform="translate(256, 72)">
        <rect x="4" y="4" width="208" height="236" rx="10" fill={memHot ? 'url(#coral-hatch)' : 'var(--cube-side)'} stroke="var(--ink)" stroke-width="1.2" />
        <rect
          x="0"
          y="0"
          width="208"
          height="236"
          rx="10"
          fill={memHot ? 'var(--accent-blush)' : 'var(--paper-elevated)'}
          stroke={memHot ? 'var(--accent)' : 'var(--ink)'}
          stroke-width={memHot ? '1.8' : '1.5'}
        />
        <rect x="0" y="0" width="208" height="32" rx="10" fill={memHot ? 'var(--accent-fill)' : 'var(--cube-top)'} stroke="var(--ink)" stroke-width="1.3" />
        <text x="14" y="21" class="svg-mono" font-size="11" font-weight="700" fill={memHot ? '#132029' : 'var(--ink)'}>
          2. MEMORY &amp; SWAP
        </text>
        <text x="194" y="21" text-anchor="end" class="svg-mono" font-size="11" font-weight="700" fill={memHot ? '#132029' : 'var(--accent)'}>
          {model.memory.utilPct}%
        </text>

        <rect x="16" y="48" width="176" height="16" rx="5" fill="var(--paper-card)" stroke="var(--rule-strong)" />
        <rect x="16" y="48" width={Math.max(8, Math.round((model.memory.utilPct / 100) * 176))} height="16" rx="5" fill={memHot ? 'var(--accent)' : 'var(--sage)'} />

        <text x="16" y="84" class="svg-mono" font-size="10" font-weight="700" fill="var(--ink)">
          Swap Paging (si): {model.memory.swapInSi} KB/s
        </text>

        <rect x="16" y="96" width="176" height="44" rx="6" fill="var(--paper-card)" stroke={model.memory.swapInSi > 0 ? 'var(--accent)' : 'var(--rule)'} />
        <text x="24" y="114" class="svg-mono" font-size="9.5" fill="var(--muted)">Free / Page Cache:</text>
        <text x="24" y="131" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--ink)">
          {model.memory.freeMb}Mi / {model.memory.pageCacheMb}Mi
        </text>

        <rect x="14" y="162" width="180" height="58" rx="6" fill="var(--paper-card)" stroke="var(--rule-strong)" />
        <text x="22" y="181" class="svg-mono" font-size="9.5" fill="var(--muted)">Saturation Signal:</text>
        <text x="22" y="198" class="svg-mono" font-size="10.5" font-weight="700" fill={memHot ? 'var(--accent)' : 'var(--sage)'}>
          {model.memory.swapInSi > 0 ? `THRASHING (si=${model.memory.swapInSi})` : 'si=0 / so=0 (Clean)'}
        </text>
        <text x="22" y="213" class="svg-mono" font-size="9" fill="var(--muted)">
          {memHot ? 'Pages swapping to disk' : 'No swap thrash'}
        </text>
      </g>

      <!-- Chamber 3: Disk I/O Queue -->
      <g transform="translate(484, 72)">
        <rect x="4" y="4" width="208" height="236" rx="10" fill={diskHot ? 'url(#coral-hatch)' : 'var(--cube-side)'} stroke="var(--ink)" stroke-width="1.2" />
        <rect
          x="0"
          y="0"
          width="208"
          height="236"
          rx="10"
          fill={diskHot ? 'var(--accent-blush)' : 'var(--paper-elevated)'}
          stroke={diskHot ? 'var(--accent)' : 'var(--ink)'}
          stroke-width={diskHot ? '1.8' : '1.5'}
        />
        <rect x="0" y="0" width="208" height="32" rx="10" fill={diskHot ? 'var(--accent-fill)' : 'var(--cube-top)'} stroke="var(--ink)" stroke-width="1.3" />
        <text x="14" y="21" class="svg-mono" font-size="11" font-weight="700" fill={diskHot ? '#132029' : 'var(--ink)'}>
          3. DISK I/O (vda)
        </text>
        <text x="194" y="21" text-anchor="end" class="svg-mono" font-size="11" font-weight="700" fill={diskHot ? '#132029' : 'var(--accent)'}>
          {model.disk.utilPct}%
        </text>

        <rect x="16" y="48" width="176" height="16" rx="5" fill="var(--paper-card)" stroke="var(--rule-strong)" />
        <rect x="16" y="48" width={Math.max(8, Math.round((model.disk.utilPct / 100) * 176))} height="16" rx="5" fill={diskHot ? 'var(--accent)' : 'var(--accent-fill)'} />

        <text x="16" y="84" class="svg-mono" font-size="10" font-weight="700" fill="var(--ink)">
          Blocked I/O (b): {model.disk.blockedB}
        </text>

        <rect x="16" y="96" width="176" height="44" rx="6" fill="var(--paper-card)" stroke={diskHot ? 'var(--accent)' : 'var(--rule)'} />
        <text x="24" y="114" class="svg-mono" font-size="9.5" fill="var(--muted)">Avg Latency (await):</text>
        <text x="24" y="131" class="svg-mono" font-size="11" font-weight="700" fill={diskHot ? 'var(--accent)' : 'var(--ink)'}>
          {model.disk.awaitMs} ms
        </text>

        <rect x="14" y="162" width="180" height="58" rx="6" fill="var(--paper-card)" stroke="var(--rule-strong)" />
        <text x="22" y="181" class="svg-mono" font-size="9.5" fill="var(--muted)">CPU %iowait:</text>
        <text x="22" y="198" class="svg-mono" font-size="11" font-weight="700" fill={diskHot ? 'var(--accent)' : 'var(--sage)'}>
          {model.disk.ioWaitPct}%
        </text>
        <text x="22" y="213" class="svg-mono" font-size="9" fill="var(--muted)">
          {diskHot ? 'Tasks stalled on disk queue' : 'NVMe latency nominal'}
        </text>
      </g>

      <!-- Bottom Live Telemetry Output Banner -->
      <g transform="translate(28, 326)">
        <rect x="0" y="0" width="664" height="64" rx="10" fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.3" />
        <text x="16" y="24" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--tray-ink)">
          $ uptime  -&gt;  {model.uptimeSummary}
        </text>
        <text x="16" y="46" class="svg-mono" font-size="10.5" fill="var(--tray-ink)" opacity="0.88">
          $ iostat  -&gt;  {model.iostatSummary}
        </text>
      </g>
    </svg>
  {/snippet}

  {#snippet controls()}
    <div class="td-pill-group" role="group" aria-label={vi ? 'Kịch bản tải hệ thống' : 'System workload preset'}>
      <button
        type="button"
        class="td-pill"
        class:active={scenario === 'balanced'}
        onclick={() => {
          stopTour();
          scenario = 'balanced';
        }}
      >
        {vi ? 'Cân bằng' : 'Balanced'}
      </button>
      <button
        type="button"
        class="td-pill"
        class:active={scenario === 'cpu-bound'}
        onclick={() => {
          stopTour();
          scenario = 'cpu-bound';
        }}
      >
        CPU-Bound
      </button>
      <button
        type="button"
        class="td-pill"
        class:active={scenario === 'io-bound'}
        onclick={() => {
          stopTour();
          scenario = 'io-bound';
        }}
      >
        Disk I/O
      </button>
      <button
        type="button"
        class="td-pill"
        class:active={scenario === 'mem-thrash'}
        onclick={() => {
          stopTour();
          scenario = 'mem-thrash';
        }}
      >
        Mem Thrash
      </button>
    </div>

    <div class="td-slider-wrap">
      <label class="td-slider-label" for="td-use-workers">
        {vi ? 'Concurrency:' : 'Workers:'}
      </label>
      <input
        id="td-use-workers"
        class="td-slider"
        type="range"
        min="1"
        max="16"
        step="1"
        value={concurrency}
        oninput={(e) => {
          stopTour();
          concurrency = Number((e.currentTarget as HTMLInputElement).value);
        }}
      />
      <span class="td-slider-val mono tabular">{concurrency} workers</span>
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
