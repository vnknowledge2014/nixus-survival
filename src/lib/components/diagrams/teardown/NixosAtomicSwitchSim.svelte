<script lang="ts">
  import { computeNixosSwitchModel } from '../../../diagrams/teardownModels';
  import type { LinuxState } from '../../../linux/types';
  import { appStore } from '../../../state/store.svelte';
  import TeardownShell, { type TelemetryItem } from './TeardownShell.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();
  const vi = $derived(appStore.locale === 'vi');

  let selectedIdx = $state(2);
  let powerCutTest = $state(false);
  let tourActive = $state(false);

  // Sync generation selection with terminal nixos-rebuild switch / --rollback
  let prevHistLen = $state(-1);
  $effect(() => {
    const len = linuxState.history.length;
    if (prevHistLen !== len) {
      prevHistLen = len;
      const gens = linuxState.nix?.systemGenerations?.slice(-3) ?? [];
      const activeId = linuxState.nix?.activeSystemGen;
      const found = gens.findIndex((g) => g.id === activeId);
      if (found >= 0) selectedIdx = found;
    }
  });

  $effect(() => {
    if (!tourActive) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tourActive = false;
      return;
    }
    const beats = [
      { idx: 1, cut: false },
      { idx: 2, cut: false },
      { idx: 2, cut: true },
      { idx: 0, cut: false },
    ];
    let step = 0;
    const timer = window.setInterval(() => {
      step = (step + 1) % beats.length;
      selectedIdx = beats[step].idx;
      powerCutTest = beats[step].cut;
    }, 1800);
    return () => window.clearInterval(timer);
  });

  const model = $derived(computeNixosSwitchModel(selectedIdx, powerCutTest, linuxState));

  function stopTour() {
    tourActive = false;
  }

  const telemetry = $derived<TelemetryItem[]>([
    {
      label: '/run/current-system',
      value: `Gen #${model.activeGen.id} (Linux ${model.activeGen.kernel})`,
      tone: 'accent',
    },
    {
      label: vi ? 'Cơ chế chuyển (Syscall)' : 'Atomic Syscall',
      value: 'rename(2) POSIX atomic swap',
      tone: 'sage',
    },
    {
      label: vi ? 'Khi mất điện giữa chừng' : 'Power-Cut Safety',
      value: model.powerCutTest
        ? `Bootable Gen #${model.powerCutOutcome.landedGenId} (0 partial)`
        : '0 partial-write windows',
      tone: model.powerCutTest ? 'warn' : 'sage',
    },
    {
      label: vi ? 'Menu khởi động' : 'GRUB / systemd-boot',
      value: `${model.bootEntries.length} bootable entries`,
      tone: 'normal',
    },
  ]);
</script>

<TeardownShell
  title={vi ? 'Khớp chuyển Nguyên tử NixOS (/run/current-system & Rollback)' : 'NixOS Atomic Generation Switch & Rollback Mechanism'}
  subtitle={model.atomicOp}
  {telemetry}
  {tourActive}
  onToggleTour={() => (tourActive = !tourActive)}
  runCmd="nixos-rebuild switch --rollback"
  runLabel="nixos-rebuild switch --rollback"
  {onRunCommand}
>
  {#snippet stage()}
    <svg viewBox="0 0 720 410" class="iso-svg" role="img" aria-labelledby="nixos-atomic-title">
      <title id="nixos-atomic-title">
        {vi
          ? 'Sơ đồ khớp chuyển nguyên tử symlink giữa các thế hệ NixOS đảm bảo 0 lỗi dở dang khi mất điện'
          : 'NixOS atomic symlink switch across immutable generations guaranteeing zero partial upgrade states'}
      </title>

      <text x="28" y="32" class="svg-sans" font-size="14" font-weight="700" fill="var(--ink)">
        {vi ? 'NIXOS ATOMIC GENERATION SWITCH & ROLLBACK MECHANISM' : 'NIXOS ATOMIC GENERATION SWITCH & ROLLBACK MECHANISM'}
      </text>
      <text x="28" y="50" class="svg-mono" font-size="10.5" fill="var(--muted)">
        {vi
          ? 'Không bao giờ ghi đè tại chỗ: Build thế hệ mới song song -> Lật 1 con trỏ rename(2)'
          : 'Zero in-place mutation: Build side-by-side in /nix/store -> Flip 1 atomic symlink pointer'}
      </text>

      <!-- Top Articulated Atomic Symlink Carriage -->
      <g transform="translate(28, 66)">
        <rect x="0" y="0" width="664" height="58" rx="10" fill="var(--paper-elevated)" stroke="var(--accent)" stroke-width="1.6" />
        <text x="16" y="22" class="svg-mono" font-size="10" font-weight="700" fill="var(--accent)">
          ATOMIC SYMLINK CARRIAGE: /run/current-system
        </text>
        <text x="16" y="42" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">
          {model.atomicOp}
        </text>
      </g>

      <!-- Moving Symlink Cable down to Active Generation Slot -->
      <path
        d={`M 360 124 L 360 144 L ${model.pointerX} 144 L ${model.pointerX} 174`}
        fill="none"
        stroke="var(--accent)"
        stroke-width="2.4"
      />
      <circle cx={model.pointerX} cy="174" r="4.5" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.3" />

      <!-- 3 Immutable Generation Slots -->
      {#each model.generations as gen, idx (gen.id)}
        {@const gx = 44 + idx * 216}
        <g
          transform={`translate(${gx}, 178)`}
          class="diag-slot"
          role="button"
          tabindex="0"
          onclick={() => {
            stopTour();
            selectedIdx = idx;
          }}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              stopTour();
              selectedIdx = idx;
            }
          }}
        >
          {#if gen.active}
            <rect x="5" y="5" width="200" height="122" rx="10" fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.3" />
          {/if}
          <rect
            x="0"
            y="0"
            width="200"
            height="122"
            rx="10"
            fill={gen.active ? 'var(--accent-blush)' : 'var(--paper-elevated)'}
            stroke={gen.active ? 'var(--accent)' : 'var(--ink)'}
            stroke-width={gen.active ? '2' : '1.4'}
          />
          <rect
            x="0"
            y="0"
            width="200"
            height="32"
            rx="10"
            fill={gen.active ? 'var(--accent-fill)' : 'var(--cube-top)'}
            stroke="var(--ink)"
            stroke-width="1.3"
          />
          <text x="14" y="21" class="svg-mono" font-size="11.5" font-weight="700" fill={gen.active ? '#132029' : 'var(--ink)'}>
            Gen #{gen.id}
          </text>
          <text x="186" y="21" text-anchor="end" class="svg-mono" font-size="9.5" font-weight="700" fill={gen.active ? '#132029' : 'var(--muted)'}>
            {gen.active ? 'ACTIVE' : 'READY'}
          </text>

          <text x="14" y="54" class="svg-sans" font-size="11" font-weight="700" fill="var(--ink)">
            {gen.label.length > 26 ? gen.label.slice(0, 25) + '…' : gen.label}
          </text>
          <text x="14" y="75" class="svg-mono" font-size="9.5" fill="var(--muted)">
            Kernel Linux {gen.kernel}
          </text>
          <rect x="12" y="88" width="176" height="22" rx="5" fill="var(--paper-card)" stroke="var(--rule-strong)" />
          <text x="18" y="103" class="svg-mono" font-size="8.8" fill="var(--ink)">
            {gen.storePath.slice(0, 26)}…
          </text>
        </g>
      {/each}

      <!-- Bottom Bootloader & Power-Cut Proof Panel -->
      <g transform="translate(28, 322)">
        <rect
          x="0"
          y="0"
          width="664"
          height="68"
          rx="10"
          fill={model.powerCutTest ? 'var(--accent-blush)' : 'var(--paper-card)'}
          stroke={model.powerCutTest ? 'var(--accent)' : 'var(--rule-strong)'}
          stroke-width="1.4"
        />
        <text x="16" y="24" class="svg-mono" font-size="10.5" font-weight="700" fill={model.powerCutTest ? 'var(--accent)' : 'var(--sage)'}>
          {model.powerCutTest
            ? '⚡ SIMULATED POWER CUT MID-SWITCH -> ATOMIC RECOVERY VERIFIED'
            : 'BOOTLOADER MENU (/boot/loader/entries): ALL GENERATIONS PRESERVED'}
        </text>
        <text x="16" y="47" class="svg-mono" font-size="10" font-weight="600" fill="var(--ink)">
          {model.powerCutOutcome.summary}
        </text>
      </g>
    </svg>
  {/snippet}

  {#snippet controls()}
    <div class="td-pill-group" role="group" aria-label={vi ? 'Chọn thế hệ NixOS để chuyển trỏ' : 'Select NixOS generation'}>
      {#each model.generations as gen, idx (gen.id)}
        <button
          type="button"
          class="td-pill mono"
          class:active={selectedIdx === idx}
          onclick={() => {
            stopTour();
            selectedIdx = idx;
          }}
        >
          Gen #{gen.id}
        </button>
      {/each}
    </div>

    <div class="td-pill-group" role="group" aria-label={vi ? 'Kiểm thử mất điện đột ngột' : 'Simulate power failure'}>
      <button
        type="button"
        class="td-pill"
        class:active={powerCutTest}
        aria-pressed={powerCutTest}
        onclick={() => {
          stopTour();
          powerCutTest = !powerCutTest;
        }}
      >
        {vi ? '⚡ Giả lập Mất điện giữa chừng' : '⚡ Simulate Power Cut'}
      </button>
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
  .diag-slot {
    cursor: pointer;
  }
</style>
