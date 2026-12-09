<script lang="ts">
  import { computeOomModel } from '../../../diagrams/teardownModels';
  import type { LinuxState } from '../../../linux/types';
  import { appStore } from '../../../state/store.svelte';
  import TeardownShell, { type TelemetryItem } from './TeardownShell.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();
  const vi = $derived(appStore.locale === 'vi');

  let allocMb = $state(4950);
  let tourActive = $state(false);

  // Sync preset when entering lab or running free / dmesg
  let lastActionTag = $state('');
  $effect(() => {
    const tag = `${linuxState.history.length}:${linuxState.lastAction.rawCommand}`;
    if (tag !== lastActionTag) {
      lastActionTag = tag;
      if (linuxState.lastAction.rawCommand.includes('dmesg')) {
        allocMb = 5050;
      }
    }
  });

  $effect(() => {
    if (!tourActive) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tourActive = false;
      return;
    }
    const levels = [1200, 2900, 4250, 5150];
    let idx = 0;
    const timer = window.setInterval(() => {
      idx = (idx + 1) % levels.length;
      allocMb = levels[idx];
    }, 1700);
    return () => window.clearInterval(timer);
  });

  const model = $derived(computeOomModel(allocMb, linuxState));

  function stopTour() {
    tourActive = false;
  }

  const telemetry = $derived<TelemetryItem[]>([
    {
      label: vi ? 'Áp lực bộ nhớ' : 'Memory State',
      value: model.pressureState.toUpperCase(),
      tone: model.pressureState === 'oom-kill' ? 'warn' : model.pressureState === 'healthy' ? 'sage' : 'accent',
    },
    {
      label: 'RAM Anon / Cache',
      value: `${model.anonMb}Mi / ${model.pageCacheMb}Mi`,
      tone: 'normal',
    },
    {
      label: 'Swap Used',
      value: `${model.swapUsedMb} / ${model.swapTotalMb} Mi`,
      tone: model.swapUsedMb > 0 ? 'accent' : 'normal',
    },
    {
      label: vi ? 'Nạn nhân OOM' : 'OOM Victim',
      value: model.victim ? `${model.victim.name} (PID ${model.victim.pid})` : vi ? 'Chưa kích hoạt' : 'None',
      tone: model.victim ? 'warn' : 'sage',
    },
  ]);

  // Helper bar heights inside 180px tall RAM tank
  const anonPx = $derived(Math.min(180, Math.round((model.anonMb / model.totalRamMb) * 180)));
  const cachePx = $derived(Math.min(180 - anonPx, Math.round((model.pageCacheMb / model.totalRamMb) * 180)));
  const swapPx = $derived(Math.round((model.swapUsedMb / Math.max(1, model.swapTotalMb)) * 120));
</script>

<TeardownShell
  title={vi ? 'Khoang Bộ nhớ RAM & Bộ chấm điểm OOM Killer' : 'RAM Pressure Chamber & Kernel OOM Scorer'}
  subtitle={model.freeLine}
  {telemetry}
  {tourActive}
  onToggleTour={() => (tourActive = !tourActive)}
  runCmd="dmesg -l err"
  runLabel="dmesg -l err"
  {onRunCommand}
>
  {#snippet stage()}
    <svg viewBox="0 0 720 410" class="iso-svg" role="img" aria-labelledby="oom-pressure-title">
      <title id="oom-pressure-title">
        {vi
          ? 'Sơ đồ áp lực RAM, Swap và cơ chế OOM Killer chấm điểm tiến trình'
          : 'Memory pressure, page cache reclaim, swap overflow, and Kernel OOM killer score simulation'}
      </title>

      <text x="28" y="32" class="svg-sans" font-size="14" font-weight="700" fill="var(--ink)">
        {vi ? 'MEMORY PRESSURE & KERNEL OOM KILLER CUTAWAY' : 'MEMORY PRESSURE & KERNEL OOM KILLER CUTAWAY'}
      </text>
      <text x="28" y="50" class="svg-mono" font-size="10.5" fill="var(--muted)">
        {vi
          ? 'RAM đầy -> Thu hồi Page Cache -> Đẩy ra Swap -> Vượt Watermark -> Bắn SIGKILL'
          : 'Alloc climbs -> Reclaim Page Cache -> Spill to Swap -> Cross Watermark -> SIGKILL top oom_score'}
      </text>

      <!-- Left: Physical RAM Chamber (4096 MiB) -->
      <g transform="translate(28, 72)">
        <rect x="0" y="0" width="174" height="258" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.6" />
        <rect x="0" y="0" width="174" height="32" rx="10" fill="var(--cube-top)" stroke="var(--ink)" stroke-width="1.4" />
        <text x="87" y="21" text-anchor="middle" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">
          RAM ({model.totalRamMb} MiB)
        </text>

        <!-- Tank frame (x=28, y=46, w=118, h=180) -->
        <rect x="28" y="46" width="118" height="180" rx="6" fill="var(--paper-card)" stroke="var(--rule-strong)" stroke-width="1.2" />

        <!-- Page Cache slice sitting right above Anon -->
        {#if cachePx > 0}
          <rect
            x="29"
            y={226 - anonPx - cachePx}
            width="116"
            height={cachePx}
            fill="var(--sage-tint)"
            stroke="var(--sage)"
            stroke-width="1"
          />
          {#if cachePx >= 20}
            <text x="87" y={226 - anonPx - cachePx / 2 + 4} text-anchor="middle" class="svg-mono" font-size="9.5" font-weight="700" fill="var(--sage)">
              Cache {model.pageCacheMb}Mi
            </text>
          {/if}
        {/if}

        <!-- Anon heap/stack slice at bottom -->
        <rect
          x="29"
          y={226 - anonPx}
          width="116"
          height={anonPx}
          fill={model.victim ? 'var(--accent-fill)' : 'var(--accent-blush)'}
          stroke="var(--ink)"
          stroke-width="1.2"
        />
        <text x="87" y={Math.min(218, 226 - Math.max(24, anonPx / 2))} text-anchor="middle" class="svg-mono" font-size="10" font-weight="700" fill={model.victim ? '#132029' : 'var(--ink)'}>
          Anon {model.anonMb}Mi
        </text>

        <!-- High watermark dashed line -->
        <line x1="20" y1="54" x2="154" y2="54" stroke="var(--accent)" stroke-width="1.4" stroke-dasharray="4,3" />
        <text x="87" y="244" text-anchor="middle" class="svg-mono" font-size="9.5" fill="var(--muted)">
          Free: {model.freeMb} MiB
        </text>
      </g>

      <!-- Middle: Swap Spillover Tank -->
      <g transform="translate(218, 102)">
        <rect x="0" y="0" width="128" height="228" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.5" />
        <rect x="0" y="0" width="128" height="30" rx="10" fill="var(--cube-top)" stroke="var(--ink)" stroke-width="1.3" />
        <text x="64" y="20" text-anchor="middle" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--ink)">
          SWAP ({model.swapTotalMb} Mi)
        </text>

        <!-- Tank inside (height 120) -->
        <rect x="24" y="48" width="80" height="120" rx="6" fill="var(--paper-card)" stroke="var(--rule-strong)" stroke-width="1.2" />
        {#if swapPx > 0}
          <rect
            x="25"
            y={168 - swapPx}
            width="78"
            height={swapPx}
            fill="url(#coral-hatch-solid)"
            stroke="var(--ink)"
            stroke-width="1.2"
          />
        {/if}
        <text x="64" y="188" text-anchor="middle" class="svg-mono" font-size="10" font-weight="700" fill={model.swapUsedMb > 0 ? 'var(--accent)' : 'var(--muted)'}>
          {model.swapUsedMb} Mi used
        </text>
        <text x="64" y="210" text-anchor="middle" class="svg-mono" font-size="9" fill="var(--muted)">
          {model.victim ? 'OOM Watermark Hit' : 'Paging Buffer'}
        </text>
      </g>

      <!-- Connector from RAM/Swap to Kernel OOM Scorer -->
      <line x1="346" y1="202" x2="368" y2="202" stroke={model.victim ? 'var(--accent)' : 'var(--ink)'} stroke-width="1.8" />
      <polygon points="364,197 372,202 364,207" fill={model.victim ? 'var(--accent)' : 'var(--ink)'} />

      <!-- Right: Kernel OOM Scorer Process Table -->
      <g transform="translate(374, 72)">
        <rect x="5" y="5" width="318" height="258" rx="10" fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.2" />
        <rect x="0" y="0" width="318" height="258" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.7" />
        <rect
          x="0"
          y="0"
          width="318"
          height="32"
          rx="10"
          fill={model.victim ? 'var(--accent-fill)' : 'var(--cube-top)'}
          stroke="var(--ink)"
          stroke-width="1.4"
        />
        <text x="14" y="21" class="svg-mono" font-size="11" font-weight="700" fill={model.victim ? '#132029' : 'var(--ink)'}>
          KERNEL OOM_SCORE RANKING
        </text>

        {#each model.candidates as proc, idx (proc.pid)}
          {@const py = 46 + idx * 50}
          {@const barW = Math.max(10, Math.round((proc.oomScore / 1000) * 190))}
          <rect
            x="14"
            y={py}
            width="290"
            height="42"
            rx="6"
            fill={proc.killed ? 'var(--accent-blush)' : 'var(--paper-card)'}
            stroke={proc.killed ? 'var(--accent)' : 'var(--rule-strong)'}
            stroke-width={proc.killed ? '1.6' : '1.1'}
          />
          <text x="24" y={py + 16} class="svg-mono" font-size="9.5" font-weight="700" fill={proc.killed ? 'var(--accent)' : 'var(--ink)'}>
            {proc.name} (#{proc.pid}) · {proc.rssMb}Mi
          </text>
          <text x="294" y={py + 16} text-anchor="end" class="svg-mono" font-size="9.5" font-weight="700" fill={proc.killed ? 'var(--accent)' : 'var(--muted)'}>
            {proc.killed ? 'SIGKILL 137' : `score ${proc.oomScore}`}
          </text>

          <rect x="24" y={py + 25} width="268" height="8" rx="4" fill="var(--paper-elevated)" stroke="var(--rule)" />
          <rect
            x="24"
            y={py + 25}
            width={barW}
            height="8"
            rx="4"
            fill={proc.killed ? 'var(--accent)' : idx === 0 ? 'var(--accent-fill)' : 'var(--sage)'}
          />
        {/each}
      </g>

      <!-- Bottom dmesg Ring Buffer Line -->
      <g transform="translate(28, 348)">
        <rect
          x="0"
          y="0"
          width="664"
          height="44"
          rx="8"
          fill={model.victim ? 'var(--accent-blush)' : 'var(--paper-card)'}
          stroke={model.victim ? 'var(--accent)' : 'var(--rule-strong)'}
          stroke-width="1.3"
        />
        <text x="14" y="17" class="svg-mono" font-size="9.5" font-weight="700" fill={model.victim ? 'var(--accent)' : 'var(--soft)'}>
          KERNEL RING BUFFER (dmesg):
        </text>
        <text x="14" y="34" class="svg-mono" font-size="10" font-weight="600" fill="var(--ink)">
          {model.dmesgLine.length > 88 ? model.dmesgLine.slice(0, 87) + '…' : model.dmesgLine}
        </text>
      </g>
    </svg>
  {/snippet}

  {#snippet controls()}
    <div class="td-pill-group" role="group" aria-label={vi ? 'Mức tải bộ nhớ' : 'Memory pressure presets'}>
      <button
        type="button"
        class="td-pill"
        class:active={model.pressureState === 'healthy'}
        onclick={() => {
          stopTour();
          allocMb = 1200;
        }}
      >
        {vi ? 'Khỏe mạnh (1.2G)' : 'Healthy (1.2G)'}
      </button>
      <button
        type="button"
        class="td-pill"
        class:active={model.pressureState === 'reclaim' || model.pressureState === 'swap'}
        onclick={() => {
          stopTour();
          allocMb = 4250;
        }}
      >
        {vi ? 'Thu hồi & Swap' : 'Reclaim & Swap'}
      </button>
      <button
        type="button"
        class="td-pill"
        class:active={model.pressureState === 'oom-kill'}
        onclick={() => {
          stopTour();
          allocMb = 5150;
        }}
      >
        {vi ? 'Kích hoạt OOM' : 'Trigger OOM'}
      </button>
    </div>

    <div class="td-slider-wrap">
      <label class="td-slider-label" for="td-oom-alloc">
        {vi ? 'RAM cấp phát:' : 'RAM Alloc:'}
      </label>
      <input
        id="td-oom-alloc"
        class="td-slider"
        type="range"
        min="512"
        max="5400"
        step="100"
        value={allocMb}
        oninput={(e) => {
          stopTour();
          allocMb = Number((e.currentTarget as HTMLInputElement).value);
        }}
      />
      <span class="td-slider-val mono tabular">{allocMb} MiB</span>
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
