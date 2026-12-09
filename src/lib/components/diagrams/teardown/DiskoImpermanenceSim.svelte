<script lang="ts">
  import { computeDiskoImpermanenceModel } from '../../../diagrams/teardownModels';
  import type { LinuxState } from '../../../linux/types';
  import { appStore } from '../../../state/store.svelte';
  import TeardownShell, { type TelemetryItem } from './TeardownShell.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();
  const vi = $derived(appStore.locale === 'vi');

  let rebooted = $state(false);
  let persistEnabled = $state(true);
  let sopsUnlocked = $state(true);
  let tourActive = $state(false);

  $effect(() => {
    if (!tourActive) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tourActive = false;
      return;
    }
    const beats = [
      { reb: false, per: true, sops: true },
      { reb: true, per: true, sops: true },
      { reb: true, per: false, sops: false },
    ];
    let idx = 0;
    const timer = window.setInterval(() => {
      idx = (idx + 1) % beats.length;
      rebooted = beats[idx].reb;
      persistEnabled = beats[idx].per;
      sopsUnlocked = beats[idx].sops;
    }, 1850);
    return () => window.clearInterval(timer);
  });

  const model = $derived(
    computeDiskoImpermanenceModel(rebooted, persistEnabled, sopsUnlocked, linuxState),
  );

  function stopTour() {
    tourActive = false;
  }

  const telemetry = $derived<TelemetryItem[]>([
    {
      label: vi ? 'Trạng thái hệ thống' : 'Boot State',
      value: model.rebooted ? (vi ? 'Vừa Reboot (Reset @root)' : 'Post-Reboot (@root Wiped)') : 'Live Runtime',
      tone: model.rebooted ? 'accent' : 'normal',
    },
    {
      label: vi ? 'File bị xóa / Giữ lại' : 'Wiped vs Persisted',
      value: `${model.wipedCount} wiped · ${model.persistedCount} kept`,
      tone: model.wipedCount > 1 ? 'warn' : 'sage',
    },
    {
      label: '/persist Bind-Mount',
      value: model.persistEnabled ? 'Active (/persist -> /etc)' : 'Disabled',
      tone: model.persistEnabled ? 'sage' : 'warn',
    },
    {
      label: 'sops-nix Secrets',
      value: model.secretStatus === 'DECRYPTED_IN_RAM' ? 'Decrypted in /run/secrets (RAM)' : 'Sealed (.yaml age encrypted)',
      tone: model.secretStatus === 'DECRYPTED_IN_RAM' ? 'sage' : 'normal',
    },
  ]);
</script>

<TeardownShell
  title={vi ? 'Bóc tách Bare-Metal: Disko GPT, Impermanence & sops-nix' : 'Bare-Metal Cutaway: Disko GPT, Impermanence & sops-nix'}
  subtitle={model.rebootSummary}
  {telemetry}
  {tourActive}
  onToggleTour={() => (tourActive = !tourActive)}
  runCmd="disko --mode disko --dry-run disko.nix"
  runLabel="disko --dry-run"
  {onRunCommand}
>
  {#snippet stage()}
    <svg viewBox="0 0 720 410" class="iso-svg" role="img" aria-labelledby="disko-imp-title">
      <title id="disko-imp-title">
        {vi
          ? 'Sơ đồ phân vùng Disko, xóa trắng gốc hệ thống Impermanence khi reboot và giải mã bí mật sops-nix vào RAM'
          : 'Declarative Disko partition layout, Impermanence wipe-on-reboot root vs /persist, and sops-nix RAM secret decryption'}
      </title>

      <text x="28" y="32" class="svg-sans" font-size="14" font-weight="700" fill="var(--ink)">
        {vi ? 'DISKO PARTITIONS · IMPERMANENCE REBOOT · SOPS-NIX' : 'DISKO PARTITIONS · IMPERMANENCE REBOOT · SOPS-NIX'}
      </text>
      <text x="28" y="50" class="svg-mono" font-size="10.5" fill="var(--muted)">
        {vi
          ? 'Erase your darlings: Mỗi lần reboot xóa sạch @root rác; chỉ /nix, /persist & secret giải mã RAM tồn tại'
          : 'Erase your darlings: @root wipes on reboot while /nix, declared /persist & sops-nix RAM secrets survive cleanly'}
      </text>

      <!-- Left: NVMe GPT & RAM Tmpfs Partition Stack -->
      <g transform="translate(28, 68)">
        <rect x="0" y="0" width="330" height="248" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.6" />
        <rect x="0" y="0" width="330" height="30" rx="10" fill="var(--cube-top)" stroke="var(--ink)" stroke-width="1.3" />
        <text x="14" y="20" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--ink)">
          NVME0N1 GPT + RAM SECRETS STACK
        </text>

        {#each model.partitions as part, idx (part.id)}
          {@const py = 40 + idx * 40}
          {@const highlightWipe = model.rebooted && part.wipedOnBoot}
          <rect
            x="12"
            y={py}
            width="306"
            height="33"
            rx="6"
            fill={highlightWipe ? 'var(--accent-blush)' : part.behavior === 'persist' || part.behavior === 'immutable' ? 'var(--sage-tint)' : 'var(--paper-card)'}
            stroke={highlightWipe ? 'var(--accent)' : part.behavior === 'persist' ? 'var(--sage)' : 'var(--rule-strong)'}
            stroke-width={highlightWipe ? '1.6' : '1.1'}
          />
          <text x="22" y={py + 15} class="svg-mono" font-size="10" font-weight="700" fill="var(--ink)">
            {part.label} ({part.mount})
          </text>
          <text x="22" y={py + 28} class="svg-mono" font-size="8.6" fill="var(--muted)">
            {part.fsType}
          </text>
          <text
            x="306"
            y={py + 21}
            text-anchor="end"
            class="svg-mono"
            font-size="8.8"
            font-weight="700"
            fill={part.wipedOnBoot ? 'var(--accent)' : 'var(--sage)'}
          >
            {part.wipedOnBoot ? (model.rebooted ? 'WIPED ↺' : 'EPHEMERAL') : 'PRESERVED'}
          </text>
        {/each}
      </g>

      <!-- Right: Tracked File Outcomes Across Reboot -->
      <g transform="translate(376, 68)">
        <rect x="4" y="4" width="316" height="248" rx="10" fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.1" />
        <rect x="0" y="0" width="316" height="248" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.6" />
        <rect x="0" y="0" width="316" height="30" rx="10" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.3" />
        <text x="14" y="20" class="svg-mono" font-size="10.5" font-weight="700" fill="#132029">
          FILE &amp; SECRET LIFECYCLE TEST
        </text>

        {#each model.files as f, idx (f.path)}
          {@const fy = 42 + idx * 50}
          {@const wiped = f.status === 'wiped'}
          <rect
            x="12"
            y={fy}
            width="292"
            height="42"
            rx="6"
            fill={wiped ? 'var(--accent-blush)' : f.status === 'decrypted' || f.status === 'kept' ? 'var(--sage-tint)' : 'var(--paper-card)'}
            stroke={wiped ? 'var(--accent)' : f.status === 'sealed' ? 'var(--rule-strong)' : 'var(--sage)'}
            stroke-dasharray={wiped ? '4,3' : undefined}
          />
          <text x="20" y={fy + 16} class="svg-mono" font-size="10" font-weight="700" fill="var(--ink)">
            {f.path}
          </text>
          <text x="20" y={fy + 33} class="svg-mono" font-size="8.8" fill="var(--muted)">
            {f.layer}
          </text>
          <text
            x="294"
            y={fy + 25}
            text-anchor="end"
            class="svg-mono"
            font-size="9.5"
            font-weight="700"
            fill={wiped ? 'var(--accent)' : f.status === 'sealed' ? 'var(--muted)' : 'var(--sage)'}
          >
            {f.status.toUpperCase()}
          </text>
        {/each}
      </g>

      <!-- Bottom Summary Bar -->
      <g transform="translate(28, 332)">
        <rect x="0" y="0" width="664" height="58" rx="10" fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.2" />
        <text x="16" y="24" class="svg-mono" font-size="9.1" font-weight="700" fill="var(--tray-ink)">
          {model.rebootSummary.length > 98 ? model.rebootSummary.slice(0, 97) + '…' : model.rebootSummary}
        </text>
        <text x="16" y="45" class="svg-mono" font-size="9.5" fill="var(--tray-ink)" opacity="0.86">
          Git stores 0 plaintext secrets: sops-nix decrypts secrets.yaml at boot into RAM (/run/secrets).
        </text>
      </g>
    </svg>
  {/snippet}

  {#snippet controls()}
    <div class="td-pill-group" role="group" aria-label={vi ? 'Mô phỏng Reboot & /persist & sops-nix' : 'Impermanence & sops controls'}>
      <button
        type="button"
        class="td-pill"
        class:active={rebooted}
        aria-pressed={rebooted}
        onclick={() => {
          stopTour();
          rebooted = !rebooted;
        }}
      >
        {rebooted ? (vi ? '↺ Đã Reboot (Bấm chạy lại)' : '↺ Rebooted (Reset Live)') : (vi ? '⚡ Giả lập Reboot' : '⚡ Simulate Reboot')}
      </button>
      <button
        type="button"
        class="td-pill"
        class:active={persistEnabled}
        aria-pressed={persistEnabled}
        onclick={() => {
          stopTour();
          persistEnabled = !persistEnabled;
        }}
      >
        /persist: {persistEnabled ? 'ON' : 'OFF'}
      </button>
      <button
        type="button"
        class="td-pill"
        class:active={sopsUnlocked}
        aria-pressed={sopsUnlocked}
        onclick={() => {
          stopTour();
          sopsUnlocked = !sopsUnlocked;
        }}
      >
        sops-nix Key: {sopsUnlocked ? 'UNLOCKED' : 'LOCKED'}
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
</style>
