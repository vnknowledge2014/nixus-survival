<script lang="ts">
  import { computeStdenvFodModel } from '../../../diagrams/teardownModels';
  import type { LinuxState } from '../../../linux/types';
  import { appStore } from '../../../state/store.svelte';
  import TeardownShell, { type TelemetryItem } from './TeardownShell.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();
  const vi = $derived(appStore.locale === 'vi');

  let phaseIndex = $state(4);
  let fodMode = $state<'fake-hash' | 'real-hash'>('real-hash');
  let tourActive = $state(false);

  // Sync automatically with terminal nix build outcome
  let prevHistLen = $state(-1);
  $effect(() => {
    const len = linuxState.history.length;
    if (prevHistLen !== len) {
      prevHistLen = len;
      const last = linuxState.history[len - 1];
      if (last?.error?.includes('hash mismatch')) {
        fodMode = 'fake-hash';
        phaseIndex = 0;
        tourActive = false;
      } else if (last?.command?.includes('sed') && last.command.includes('default.nix')) {
        fodMode = 'real-hash';
        phaseIndex = 4;
      } else if (last?.command?.includes('nix build') && !last.error) {
        fodMode = 'real-hash';
        phaseIndex = 6;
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
      { mode: 'fake-hash' as const, phase: 0 },
      { mode: 'real-hash' as const, phase: 1 },
      { mode: 'real-hash' as const, phase: 4 },
      { mode: 'real-hash' as const, phase: 6 },
    ];
    let idx = 0;
    const timer = window.setInterval(() => {
      idx = (idx + 1) % beats.length;
      fodMode = beats[idx].mode;
      phaseIndex = beats[idx].phase;
    }, 1800);
    return () => window.clearInterval(timer);
  });

  const model = $derived(computeStdenvFodModel(phaseIndex, fodMode, linuxState));

  function stopTour() {
    tourActive = false;
  }

  const telemetry = $derived<TelemetryItem[]>([
    {
      label: vi ? 'Cổng FOD Hash Gate' : 'FOD Hash Gate',
      value: model.hashGate === 'MISMATCH' ? 'MISMATCH (HALT)' : 'VERIFIED (SRI)',
      tone: model.hashGate === 'MISMATCH' ? 'warn' : 'sage',
    },
    {
      label: vi ? 'Mạng Sandbox' : 'Sandbox Network',
      value: model.sandboxNetwork === 'FOD-OPEN' ? 'OPEN (FOD Fetch Only)' : 'BLOCKED (Pure Build)',
      tone: model.sandboxNetwork === 'FOD-OPEN' ? 'accent' : 'sage',
    },
    {
      label: vi ? 'Pha hiện tại' : 'Current Phase',
      value: `${model.effectivePhase}/6 · ${model.phases[model.effectivePhase]?.name ?? ''}`,
      tone: model.haltedAtFod ? 'warn' : 'accent',
    },
    {
      label: './result symlink',
      value: model.resultLinked ? 'Linked -> /nix/store/...' : vi ? 'Chưa liên kết' : 'Not yet linked',
      tone: model.resultLinked ? 'sage' : 'normal',
    },
  ]);

  const terminalRunCmd = $derived(model.haltedAtFod ? 'nix build' : 'nix path-info git');
</script>

<TeardownShell
  title={vi ? 'Đóng gói Sandbox 6 Pha (stdenv) & Cổng Hash FOD' : 'Sandboxed 6-Phase stdenv Builder & FOD Hash Gate'}
  subtitle={`specified: ${model.specifiedHash} · sandbox net: ${model.sandboxNetwork}`}
  {telemetry}
  {tourActive}
  onToggleTour={() => (tourActive = !tourActive)}
  runCmd={terminalRunCmd}
  runLabel={terminalRunCmd}
  {onRunCommand}
>
  {#snippet stage()}
    <svg viewBox="0 0 720 410" class="iso-svg" role="img" aria-labelledby="stdenv-fod-title">
      <title id="stdenv-fod-title">
        {vi
          ? 'Sơ đồ bóc tách quy trình build 6 pha cách ly mạng của stdenv.mkDerivation và cổng kiểm tra hash FOD'
          : 'Cutaway of the FOD network hash gate feeding into the network-isolated 6-phase stdenv builder'}
      </title>

      <text x="28" y="32" class="svg-sans" font-size="14" font-weight="700" fill="var(--ink)">
        {vi ? 'SANDBOXED STDENV 6 PHASES & FOD HASH GATE' : 'SANDBOXED STDENV 6 PHASES & FOD HASH GATE'}
      </text>
      <text x="28" y="50" class="svg-mono" font-size="10.5" fill="var(--muted)">
        {model.haltedAtFod
          ? vi
            ? 'lib.fakeHash kích hoạt lỗi mismatch có chủ ý -> chép hash got: để qua cổng FOD'
            : 'lib.fakeHash fails deterministically at Phase 0 -> copy got: SRI hash to unlock pure build'
          : vi
            ? 'Pha 1-6 chạy trong Sandbox cắt mạng hoàn toàn -> đầu ra bất biến vào /nix/store'
            : 'Phases 1-6 run with Network BLOCKED inside chroot -> pure immutable output in /nix/store'}
      </text>

      <!-- Left Column: Phase 0 FOD Hash Gate -->
      <g transform="translate(28, 72)">
        <rect
          x="0"
          y="0"
          width="196"
          height="244"
          rx="10"
          fill={model.haltedAtFod ? 'var(--accent-blush)' : 'var(--paper-elevated)'}
          stroke={model.haltedAtFod ? 'var(--accent)' : 'var(--ink)'}
          stroke-width={model.haltedAtFod ? '1.9' : '1.5'}
        />
        <rect
          x="0"
          y="0"
          width="196"
          height="32"
          rx="10"
          fill={model.haltedAtFod ? 'var(--accent-fill)' : 'var(--cube-top)'}
          stroke="var(--ink)"
          stroke-width="1.3"
        />
        <text x="98" y="21" text-anchor="middle" class="svg-mono" font-size="11" font-weight="700" fill={model.haltedAtFod ? '#132029' : 'var(--ink)'}>
          0. FOD HASH GATE
        </text>

        <rect x="14" y="46" width="168" height="44" rx="6" fill="var(--paper-card)" stroke="var(--rule-strong)" />
        <text x="22" y="64" class="svg-mono" font-size="9.5" font-weight="700" fill="var(--accent)">Network Allowed (FOD)</text>
        <text x="22" y="81" class="svg-mono" font-size="9" fill="var(--ink)">fetchFromGitHub -&gt; tarball</text>

        <rect x="14" y="102" width="168" height="72" rx="6" fill="var(--paper-card)" stroke={model.haltedAtFod ? 'var(--accent)' : 'var(--sage)'} stroke-width="1.3" />
        <text x="22" y="120" class="svg-mono" font-size="9.5" font-weight="700" fill={model.haltedAtFod ? 'var(--accent)' : 'var(--sage)'}>
          {model.haltedAtFod ? 'SHA-256 MISMATCH!' : 'SHA-256 VERIFIED ✓'}
        </text>
        <text x="22" y="138" class="svg-mono" font-size="8.4" fill="var(--muted)">
          spec: {model.haltedAtFod ? 'sha256-AAAA…AAAA' : 'sha256-mG9vN2x…'}
        </text>
        <text x="22" y="155" class="svg-mono" font-size="8.4" fill="var(--ink)">
          got:  sha256-mG9vN2x…
        </text>

        <rect x="14" y="186" width="168" height="44" rx="6" fill="var(--cube-side)" stroke="var(--rule-strong)" />
        <text x="98" y="205" text-anchor="middle" class="svg-mono" font-size="9.5" font-weight="700" fill="var(--ink)">
          {model.haltedAtFod ? 'SANDBOX GATE LOCKED' : 'SOURCE VERIFIED'}
        </text>
        <text x="98" y="220" text-anchor="middle" class="svg-mono" font-size="8.5" fill="var(--muted)">
          {model.haltedAtFod ? 'Cannot enter Phases 1..6' : 'Passed into pure chroot'}
        </text>
      </g>

      <!-- Gate Bridge 0 -> Chamber -->
      <line x1="224" y1="194" x2="254" y2="194" stroke={model.haltedAtFod ? 'var(--accent)' : 'var(--sage)'} stroke-width="2" />
      <polygon points="249,189 258,194 249,199" fill={model.haltedAtFod ? 'var(--accent)' : 'var(--sage)'} />

      <!-- Center Column: Sandboxed 6-Phase Build Chamber -->
      <g transform="translate(260, 72)">
        <rect x="4" y="4" width="246" height="244" rx="10" fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.2" />
        <rect x="0" y="0" width="246" height="244" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.7" />
        <rect x="0" y="0" width="246" height="32" rx="10" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.4" />
        <text x="14" y="21" class="svg-mono" font-size="11" font-weight="700" fill="#132029">
          SANDBOX CHROOT (NET: OFF)
        </text>

        {#each model.phases.slice(1) as phase (phase.index)}
          {@const py = 44 + (phase.index - 1) * 32}
          {@const isActive = phase.status === 'active'}
          {@const isDone = phase.status === 'done'}
          <rect
            x="14"
            y={py}
            width="218"
            height="25"
            rx="5"
            fill={isActive ? 'var(--accent-blush)' : isDone ? 'var(--sage-tint)' : 'var(--paper-card)'}
            stroke={isActive ? 'var(--accent)' : isDone ? 'var(--sage)' : 'var(--rule-strong)'}
            stroke-width={isActive ? '1.6' : '1.1'}
          />
          <text x="24" y={py + 16} class="svg-mono" font-size="10" font-weight="700" fill={isActive ? 'var(--accent)' : isDone ? 'var(--sage)' : 'var(--muted)'}>
            {phase.index}/6
          </text>
          <text x="54" y={py + 16} class="svg-mono" font-size="10.2" font-weight={isActive ? '700' : '600'} fill="var(--ink)">
            {phase.name}
          </text>
          <text x="222" y={py + 16} text-anchor="end" class="svg-mono" font-size="9.5" font-weight="700" fill={isDone ? 'var(--sage)' : isActive ? 'var(--accent)' : 'var(--muted)'}>
            {isDone ? 'OK' : isActive ? 'RUN' : '--'}
          </text>
        {/each}
      </g>

      <!-- Bridge Chamber -> Output -->
      <line x1="506" y1="194" x2="534" y2="194" stroke={model.resultLinked ? 'var(--sage)' : 'var(--ink)'} stroke-width="2" />
      <polygon points="529,189 538,194 529,199" fill={model.resultLinked ? 'var(--sage)' : 'var(--ink)'} />

      <!-- Right Column: Output Store Path & ./result Symlink -->
      <g transform="translate(538, 72)">
        <rect x="0" y="0" width="154" height="244" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.6" />
        <rect x="0" y="0" width="154" height="32" rx="10" fill="var(--cube-top)" stroke="var(--ink)" stroke-width="1.4" />
        <text x="77" y="21" text-anchor="middle" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--ink)">
          $out &amp; ./result
        </text>

        <rect
          x="12"
          y="48"
          width="130"
          height="84"
          rx="7"
          fill={model.resultLinked ? 'var(--sage-tint)' : 'var(--paper-card)'}
          stroke={model.resultLinked ? 'var(--sage)' : 'var(--rule-strong)'}
          stroke-width={model.resultLinked ? '1.6' : '1.2'}
        />
        <text x="77" y="70" text-anchor="middle" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--ink)">
          ./result
        </text>
        <text x="77" y="92" text-anchor="middle" class="svg-mono" font-size="9.5" font-weight="700" fill={model.resultLinked ? 'var(--sage)' : 'var(--muted)'}>
          {model.resultLinked ? 'SYMLINK READY ✓' : model.haltedAtFod ? 'BLOCKED AT FOD' : 'BUILDING…'}
        </text>
        <text x="77" y="114" text-anchor="middle" class="svg-mono" font-size="8.5" fill="var(--muted)">
          /nix/store/a8c-zoo
        </text>

        <rect x="12" y="146" width="130" height="82" rx="7" fill="var(--paper-card)" stroke="var(--rule-strong)" />
        <text x="20" y="166" class="svg-mono" font-size="9.5" font-weight="700" fill="var(--ink)">Fixup &amp; Closure</text>
        <text x="20" y="186" class="svg-mono" font-size="8.8" fill="var(--muted)">patchelf RPATH</text>
        <text x="20" y="203" class="svg-mono" font-size="8.8" fill="var(--muted)">strip debug syms</text>
        <text x="20" y="220" class="svg-mono" font-size="8.8" fill="var(--accent)">scan $out refs</text>
      </g>

      <!-- Bottom Status Strip -->
      <g transform="translate(28, 332)">
        <rect
          x="0"
          y="0"
          width="664"
          height="58"
          rx="10"
          fill={model.haltedAtFod ? 'var(--accent-blush)' : 'var(--tray-fill)'}
          stroke={model.haltedAtFod ? 'var(--accent)' : 'var(--ink)'}
          stroke-width="1.2"
        />
        <text x="16" y="24" class="svg-mono" font-size="10.5" font-weight="700" fill={model.haltedAtFod ? 'var(--accent)' : 'var(--tray-ink)'}>
          {model.haltedAtFod
            ? 'error: hash mismatch -> specified sha256-AAAA... != got sha256-mG9vN2x...'
            : `active phase [${model.effectivePhase}/6]: ${model.phases[model.effectivePhase]?.name ?? ''} (network: ${model.sandboxNetwork})`}
        </text>
        <text x="16" y="45" class="svg-mono" font-size="9.5" fill={model.haltedAtFod ? 'var(--ink)' : 'var(--tray-ink)'} opacity={model.haltedAtFod ? 1 : 0.85}>
          {vi
            ? 'Tại sao cần sandbox? Để đảm bảo cùng inputs + SRI hash luôn tạo ra bit-for-bit cùng một /nix/store path.'
            : 'Why isolate Phases 1-6? Same inputs + verified FOD hash guarantees bit-for-bit identical store outputs.'}
        </text>
      </g>
    </svg>
  {/snippet}

  {#snippet controls()}
    <div class="td-pill-group" role="group" aria-label={vi ? 'Chế độ kiểm tra FOD Hash' : 'FOD Hash Gate Mode'}>
      <button
        type="button"
        class="td-pill"
        class:active={fodMode === 'fake-hash'}
        onclick={() => {
          stopTour();
          fodMode = 'fake-hash';
        }}
      >
        lib.fakeHash (Mismatch)
      </button>
      <button
        type="button"
        class="td-pill"
        class:active={fodMode === 'real-hash'}
        onclick={() => {
          stopTour();
          fodMode = 'real-hash';
        }}
      >
        {vi ? 'Hash SRI Hợp lệ' : 'Verified SRI Hash'}
      </button>
    </div>

    <div class="td-slider-wrap">
      <label class="td-slider-label" for="td-stdenv-phase">
        {vi ? 'Pha build:' : 'Phase:'}
      </label>
      <input
        id="td-stdenv-phase"
        class="td-slider"
        type="range"
        min="0"
        max="6"
        step="1"
        value={phaseIndex}
        oninput={(e) => {
          stopTour();
          phaseIndex = Number((e.currentTarget as HTMLInputElement).value);
        }}
      />
      <span class="td-slider-val mono tabular">{model.effectivePhase}/6</span>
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
