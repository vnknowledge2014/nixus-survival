<script lang="ts">
  import { computeStraceBoundaryModel } from '../../../diagrams/teardownModels';
  import type { LinuxState } from '../../../linux/types';
  import { appStore } from '../../../state/store.svelte';
  import TeardownShell, { type TelemetryItem } from './TeardownShell.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();
  const vi = $derived(appStore.locale === 'vi');

  let stepIndex = $state(1);
  let configFixed = $state(false);
  let tourActive = $state(false);

  // Reflect real file creation in terminal (echo MODE=production > /etc/zoo-worker.conf)
  let prevHistLen = $state(-1);
  $effect(() => {
    const len = linuxState.history.length;
    if (prevHistLen !== len) {
      prevHistLen = len;
      if (linuxState.lastAction.type === 'redirect' && linuxState.lastAction.rawCommand.includes('zoo-worker.conf')) {
        configFixed = true;
        stepIndex = 1;
      } else if (linuxState.lastAction.type === 'trace' && linuxState.lastAction.rawCommand.includes('strace')) {
        stepIndex = 4;
      }
    }
  });

  $effect(() => {
    if (!tourActive) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tourActive = false;
      return;
    }
    const beats = [
      { step: 0, fixed: false },
      { step: 1, fixed: false },
      { step: 4, fixed: false },
      { step: 1, fixed: true },
      { step: 4, fixed: true },
    ];
    let idx = 0;
    const timer = window.setInterval(() => {
      idx = (idx + 1) % beats.length;
      stepIndex = beats[idx].step;
      configFixed = beats[idx].fixed;
    }, 1700);
    return () => window.clearInterval(timer);
  });

  const model = $derived(computeStraceBoundaryModel(stepIndex, configFixed, linuxState));

  function stopTour() {
    tourActive = false;
  }

  const telemetry = $derived<TelemetryItem[]>([
    {
      label: vi ? 'Trạng thái openat()' : 'openat() Result',
      value: model.errnoLabel === 'OK' ? 'fd=3 (Readable)' : '-1 ENOENT (Missing)',
      tone: model.errnoLabel === 'OK' ? 'sage' : 'warn',
    },
    {
      label: vi ? 'Ngữ cảnh CPU' : 'Execution Ring',
      value: model.boundaryCrossed ? 'Kernel Space (Ring 0 VFS)' : 'User Space (Ring 3)',
      tone: model.boundaryCrossed ? 'accent' : 'normal',
    },
    {
      label: vi ? 'Mã thoát' : 'Exit Group',
      value: `exit_group(${model.returnCode})`,
      tone: model.returnCode === 0 ? 'sage' : 'warn',
    },
    {
      label: '/etc/zoo-worker.conf',
      value: model.effectiveFixed ? 'Present (MODE=production)' : 'Absent on VFS',
      tone: model.effectiveFixed ? 'sage' : 'warn',
    },
  ]);

  const terminalRunCmd = $derived(
    model.effectiveFixed ? 'strace /usr/local/bin/zoo-worker' : 'echo MODE=production > /etc/zoo-worker.conf',
  );
</script>

<TeardownShell
  title={vi ? 'Ranh giới Syscall (Ring 3 ↔ Ring 0) & Truy vết strace' : 'User ↔ Kernel Syscall Boundary & strace ENOENT Trace'}
  subtitle={model.diagnosis}
  {telemetry}
  {tourActive}
  onToggleTour={() => (tourActive = !tourActive)}
  runCmd={terminalRunCmd}
  runLabel={terminalRunCmd}
  {onRunCommand}
>
  {#snippet stage()}
    <svg viewBox="0 0 720 410" class="iso-svg" role="img" aria-labelledby="strace-boundary-title">
      <title id="strace-boundary-title">
        {vi
          ? 'Sơ đồ ranh giới User Space và Kernel Space giải thích cách strace bắt lỗi -1 ENOENT tại openat'
          : 'User Space to Kernel VFS syscall boundary diagram explaining how strace exposes -1 ENOENT crashes'}
      </title>

      <text x="28" y="32" class="svg-sans" font-size="14" font-weight="700" fill="var(--ink)">
        {vi ? 'SYSCALL BOUNDARY CUTAWAY: RING 3 USER ↔ RING 0 KERNEL VFS' : 'SYSCALL BOUNDARY CUTAWAY: RING 3 USER ↔ RING 0 KERNEL VFS'}
      </text>
      <text x="28" y="50" class="svg-mono" font-size="10.5" fill="var(--muted)">
        {vi
          ? 'App thoát im lặng (exit 1) -> strace chặn ngay cửa ngõ Syscall Trap để lộ file cấu hình bị thiếu'
          : 'Silent exit(1) decoded: strace intercepts the CPU syscall trap gate and exposes exact ENOENT path'}
      </text>

      <!-- Left: Ring 3 User Space vs Syscall Trap vs Ring 0 Kernel -->
      <g transform="translate(28, 70)">
        <rect x="0" y="0" width="236" height="96" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.5" />
        <text x="14" y="21" class="svg-mono" font-size="10" font-weight="700" fill="var(--accent)">USER SPACE (RING 3)</text>
        <text x="14" y="42" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">/usr/local/bin/zoo-worker</text>
        <text x="14" y="62" class="svg-mono" font-size="9.5" fill="var(--muted)">glibc wrapper -> syscall instr</text>
        <text x="14" y="80" class="svg-mono" font-size="9.5" fill={model.returnCode === 0 ? 'var(--sage)' : 'var(--accent)'}>
          {model.returnCode === 0 ? 'stdout: zoo-worker ready' : 'Silent exit_group(1) if untraced'}
        </text>

        <!-- Focal Syscall Trap Bar -->
        <rect x="4" y="108" width="232" height="36" rx="8" fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.1" />
        <rect x="0" y="104" width="232" height="36" rx="8" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.5" />
        <text x="116" y="127" text-anchor="middle" class="svg-mono" font-size="10.5" font-weight="700" fill="#132029">
          STRACE TRAP GATE (ptrace)
        </text>

        <rect
          x="0"
          y="152"
          width="236"
          height="94"
          rx="10"
          fill={model.effectiveFixed ? 'var(--sage-tint)' : 'var(--accent-blush)'}
          stroke={model.effectiveFixed ? 'var(--sage)' : 'var(--accent)'}
          stroke-width="1.6"
        />
        <text x="14" y="173" class="svg-mono" font-size="10" font-weight="700" fill={model.effectiveFixed ? 'var(--sage)' : 'var(--accent)'}>
          KERNEL SPACE VFS (RING 0)
        </text>
        <text x="14" y="196" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--ink)">
          lookup("/etc/zoo-worker.conf")
        </text>
        <text x="14" y="218" class="svg-mono" font-size="10" font-weight="700" fill={model.effectiveFixed ? 'var(--sage)' : 'var(--accent)'}>
          {model.effectiveFixed ? '=> Return fd = 3 (FOUND)' : '=> Return -1 ENOENT (MISSING)'}
        </text>
      </g>

      <!-- Right: 5-Step Live strace Timeline -->
      <g transform="translate(284, 70)">
        <rect x="0" y="0" width="408" height="246" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.6" />
        <rect x="0" y="0" width="408" height="32" rx="10" fill="var(--cube-top)" stroke="var(--ink)" stroke-width="1.4" />
        <text x="14" y="21" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--ink)">
          LIVE SYSCALL STREAM (strace -e trace=file)
        </text>

        {#each model.syscalls as sc (sc.idx)}
          {@const sy = 42 + sc.idx * 39}
          {@const active = sc.idx === model.activeStep}
          <rect
            x="12"
            y={sy}
            width="384"
            height="33"
            rx="6"
            fill={active
              ? sc.failed
                ? 'var(--accent-blush)'
                : 'var(--sage-tint)'
              : 'var(--paper-card)'}
            stroke={active ? (sc.failed ? 'var(--accent)' : 'var(--sage)') : 'var(--rule-strong)'}
            stroke-width={active ? '1.6' : '1'}
          />
          <text x="20" y={sy + 14} class="svg-mono" font-size="9.2" font-weight="700" fill="var(--ink)">
            {sc.call.length > 44 ? sc.call.slice(0, 43) + '…' : sc.call}
          </text>
          <text x="20" y={sy + 27} class="svg-mono" font-size="8.8" font-weight="700" fill={sc.failed ? 'var(--accent)' : 'var(--sage)'}>
            {sc.retval} · [{sc.space.toUpperCase()}]
          </text>
        {/each}
      </g>

      <!-- Bottom Diagnosis Strip -->
      <g transform="translate(28, 334)">
        <rect x="0" y="0" width="664" height="56" rx="10" fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.2" />
        <text x="16" y="23" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--tray-ink)">
          {model.diagnosis}
        </text>
        <text x="16" y="43" class="svg-mono" font-size="9.5" fill="var(--tray-ink)" opacity="0.86">
          Fix: echo MODE=production &gt; /etc/zoo-worker.conf  -&gt;  re-run strace /usr/local/bin/zoo-worker
        </text>
      </g>
    </svg>
  {/snippet}

  {#snippet controls()}
    <div class="td-pill-group" role="group" aria-label={vi ? 'Trạng thái file cấu hình VFS' : 'Config file presence'}>
      <button
        type="button"
        class="td-pill"
        class:active={!model.effectiveFixed}
        onclick={() => {
          stopTour();
          configFixed = false;
          stepIndex = 1;
        }}
      >
        {vi ? 'Thiếu zoo-worker.conf (ENOENT)' : 'Missing Conf (ENOENT)'}
      </button>
      <button
        type="button"
        class="td-pill"
        class:active={model.effectiveFixed}
        onclick={() => {
          stopTour();
          configFixed = true;
          stepIndex = 1;
        }}
      >
        {vi ? 'Đã tạo Conf (fd=3 OK)' : 'Conf Present (fd=3 OK)'}
      </button>
    </div>

    <div class="td-slider-wrap">
      <label class="td-slider-label" for="td-strace-step">
        {vi ? 'Syscall:' : 'Syscall:'}
      </label>
      <input
        id="td-strace-step"
        class="td-slider"
        type="range"
        min="0"
        max="4"
        step="1"
        value={stepIndex}
        oninput={(e) => {
          stopTour();
          stepIndex = Number((e.currentTarget as HTMLInputElement).value);
        }}
      />
      <span class="td-slider-val mono tabular">#{model.activeStep + 1}/5</span>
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
