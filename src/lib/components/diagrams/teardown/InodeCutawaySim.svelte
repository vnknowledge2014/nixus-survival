<script lang="ts">
  import { computeInodeModel } from '../../../diagrams/teardownModels';
  import type { LinuxState } from '../../../linux/types';
  import { appStore } from '../../../state/store.svelte';
  import TeardownShell, { type TelemetryItem } from './TeardownShell.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();

  const vi = $derived(appStore.locale === 'vi');
  let extraFiles = $state(0);
  let cutawayMode = $state<'cutaway' | 'exterior'>('cutaway');
  let tourActive = $state(false);

  // Sync simulator baseline when terminal rm -r / df -i runs
  let prevHistLen = $state(-1);
  $effect(() => {
    const len = linuxState.history.length;
    if (prevHistLen !== len) {
      prevHistLen = len;
      if (linuxState.lastAction.type === 'rm') {
        extraFiles = 0;
        tourActive = false;
      }
    }
  });

  // Optional Auto-Tour (OFF by default)
  $effect(() => {
    if (!tourActive) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tourActive = false;
      return;
    }
    const beats = [
      { files: 0, mode: 'exterior' as const },
      { files: 18000, mode: 'cutaway' as const },
      { files: 45000, mode: 'cutaway' as const },
      { files: 60000, mode: 'cutaway' as const },
    ];
    let step = 0;
    const timer = window.setInterval(() => {
      step = (step + 1) % beats.length;
      extraFiles = beats[step].files;
      cutawayMode = beats[step].mode;
    }, 1750);
    return () => window.clearInterval(timer);
  });

  const model = $derived(computeInodeModel(extraFiles, linuxState));

  function stopTour() {
    tourActive = false;
  }

  const telemetry = $derived<TelemetryItem[]>([
    {
      label: vi ? 'Inode đã dùng' : 'Inodes Used',
      value: `${model.usedInodes.toLocaleString()} / ${model.totalInodes.toLocaleString()}`,
      tone: model.enospc ? 'warn' : 'normal',
    },
    {
      label: 'IUse% (df -i)',
      value: `${model.inodePct}% (${model.freeInodes.toLocaleString()} free)`,
      tone: model.enospc ? 'warn' : 'accent',
    },
    {
      label: vi ? 'Dung lượng byte (df -h)' : 'Data Blocks (df -h)',
      value: `${model.dataPct}% (${(model.usedDataMb / 1024).toFixed(1)}G / ${(model.totalDataMb / 1024).toFixed(1)}G)`,
      tone: 'sage',
    },
    {
      label: vi ? 'Trạng thái ghi' : 'Write Status',
      value: model.enospc ? 'ENOSPC (Blocked)' : 'OK (Writable)',
      tone: model.enospc ? 'warn' : 'sage',
    },
  ]);

  const terminalRunCmd = $derived(model.shardsPresent ? 'rm -r /tmp/cache-shards' : 'df -i');
</script>

<TeardownShell
  title={vi ? 'Bóc tách Đĩa ext4: Bảng Inode vs Data Blocks' : 'ext4 Disk Cutaway: Inode Table vs Data Blocks'}
  subtitle={model.dfILine}
  {telemetry}
  {tourActive}
  onToggleTour={() => (tourActive = !tourActive)}
  runCmd={terminalRunCmd}
  runLabel={terminalRunCmd}
  {onRunCommand}
>
  {#snippet stage()}
    <svg
      viewBox="0 0 720 410"
      class="iso-svg"
      role="img"
      aria-labelledby="inode-cutaway-title"
    >
      <title id="inode-cutaway-title">
        {vi
          ? 'Mô phỏng bóc tách đĩa ext4 cho thấy bảng inode đầy 100% dù khối dữ liệu còn trống'
          : 'ext4 disk cutaway showing inode table exhaustion at 100% while data blocks stay mostly free'}
      </title>

      <!-- Header -->
      <text x="28" y="32" class="svg-sans" font-size="14" font-weight="700" fill="var(--ink)">
        {vi ? 'EXT4 DISK CUTAWAY: INODE TABLE VS DATA BLOCKS' : 'EXT4 DISK CUTAWAY: INODE TABLE VS DATA BLOCKS'}
      </text>
      <text x="28" y="50" class="svg-mono" font-size="10.5" fill="var(--muted)">
        {model.enospc
          ? vi
            ? 'LỖI ENOSPC: Hết slot Inode dù khối dữ liệu còn trống!'
            : 'ENOSPC FAULT: 0 free inodes left even with gigabytes of free data blocks!'
          : vi
            ? 'Mỗi file 1KB chiếm 1 Inode (siêu dữ liệu) + lượng rất nhỏ Data Block'
            : 'Each 1KB tiny file takes 1 fixed Inode slot + minimal Data Block space'}
      </text>

      <!-- VFS Directory Entry Banner -->
      <g transform="translate(28, 66)">
        <rect
          x="0"
          y="0"
          width="664"
          height="42"
          rx="8"
          fill={model.enospc ? 'var(--accent-blush)' : 'var(--paper-elevated)'}
          stroke={model.enospc ? 'var(--accent)' : 'var(--ink)'}
          stroke-width={model.enospc ? '1.8' : '1.4'}
        />
        <text x="16" y="18" class="svg-mono" font-size="10" font-weight="700" fill={model.enospc ? 'var(--accent)' : 'var(--accent)'}>
          VFS CREATE REQUEST: touch /var/log/app.log
        </text>
        <text x="16" y="34" class="svg-mono" font-size="10.5" fill="var(--ink)">
          {model.enospc
            ? 'openat() -> -1 ENOSPC (No space left on device: IFree = 0)'
            : `openat() -> allocate inode #${(model.usedInodes + 1).toLocaleString()} -> link dentry -> OK`}
        </text>
      </g>

      <!-- Connectors down to Left (Inode) & Right (Data) Chambers -->
      <line x1="196" y1="108" x2="196" y2="132" stroke={model.enospc ? 'var(--accent)' : 'var(--ink)'} stroke-width="1.8" />
      <polygon points="191,128 201,128 196,135" fill={model.enospc ? 'var(--accent)' : 'var(--ink)'} />

      <line x1="524" y1="108" x2="524" y2="132" stroke="var(--ink)" stroke-width="1.8" />
      <polygon points="519,128 529,128 524,135" fill="var(--ink)" />

      <!-- Chamber 1 (Focal): Fixed Inode Table -->
      <g transform="translate(28, 136)">
        <rect x="5" y="5" width="320" height="202" rx="10" fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.3" />
        <rect
          x="0"
          y="0"
          width="320"
          height="202"
          rx="10"
          fill="var(--paper-elevated)"
          stroke={model.enospc ? 'var(--accent)' : 'var(--ink)'}
          stroke-width="1.8"
        />
        <rect
          x="0"
          y="0"
          width="320"
          height="32"
          rx="10"
          fill={model.enospc ? 'var(--accent-fill)' : 'var(--cube-top)'}
          stroke="var(--ink)"
          stroke-width="1.4"
        />
        <text x="14" y="21" class="svg-mono" font-size="11" font-weight="700" fill={model.enospc ? '#132029' : 'var(--ink)'}>
          INODE TABLE (METADATA SLOTS)
        </text>
        <text x="306" y="21" text-anchor="end" class="svg-mono" font-size="11" font-weight="700" fill={model.enospc ? '#132029' : 'var(--accent)'}>
          {model.inodePct}%
        </text>

        {#if cutawayMode === 'cutaway'}
          <!-- 24 Cutaway Inode Slots (6 x 4) -->
          {#each model.inodeCells as cell, idx (idx)}
            {@const col = idx % 6}
            {@const row = Math.floor(idx / 6)}
            {@const cx = 16 + col * 49}
            {@const cy = 46 + row * 32}
            <rect
              x={cx}
              y={cy}
              width="42"
              height="24"
              rx="4"
              fill={cell === 'exhausted'
                ? 'var(--accent-fill)'
                : cell === 'used'
                  ? 'var(--accent-blush)'
                  : 'var(--paper-card)'}
              stroke={cell === 'empty' ? 'var(--rule-strong)' : 'var(--ink)'}
              stroke-width={cell === 'empty' ? '1' : '1.3'}
            />
            <text
              x={cx + 21}
              y={cy + 16}
              text-anchor="middle"
              class="svg-mono"
              font-size="8.5"
              font-weight="700"
              fill={cell === 'exhausted' ? '#132029' : cell === 'used' ? 'var(--ink)' : 'var(--muted)'}
            >
              {cell === 'empty' ? 'free' : `in#${idx + 1}`}
            </text>
          {/each}
          <text x="16" y="188" class="svg-mono" font-size="9.5" fill="var(--muted)">
            {model.freeInodes.toLocaleString()} {vi ? 'inode trống' : 'free slots remaining'}
          </text>
        {:else}
          <!-- Exterior shell view -->
          <rect x="20" y="54" width="280" height="114" rx="8" fill="var(--cube-front)" stroke="var(--ink)" stroke-width="1.5" />
          <text x="160" y="102" text-anchor="middle" class="svg-mono" font-size="12" font-weight="700" fill="var(--ink)">
            /dev/vda2 Inode Partition
          </text>
          <text x="160" y="124" text-anchor="middle" class="svg-mono" font-size="10.5" fill={model.enospc ? 'var(--accent)' : 'var(--muted)'}>
            {vi ? 'Chọn Cutaway X-Ray để soi bảng inode bên trong' : 'Select Cutaway X-Ray to inspect internal inode slots'}
          </text>
          <text x="16" y="188" class="svg-mono" font-size="9.5" fill="var(--muted)">
            IUse%: {model.inodePct}% · df -i
          </text>
        {/if}
      </g>

      <!-- Chamber 2: 4KB Data Blocks -->
      <g transform="translate(372, 136)">
        <rect x="0" y="0" width="320" height="202" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.6" />
        <rect x="0" y="0" width="320" height="32" rx="10" fill="var(--cube-top)" stroke="var(--ink)" stroke-width="1.4" />
        <text x="14" y="21" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">
          4KB DATA BLOCKS (PAYLOAD)
        </text>
        <text x="306" y="21" text-anchor="end" class="svg-mono" font-size="11" font-weight="700" fill="var(--sage)">
          {model.dataPct}%
        </text>

        {#if cutawayMode === 'cutaway'}
          {#each model.dataCells as cell, idx (idx)}
            {@const col = idx % 6}
            {@const row = Math.floor(idx / 6)}
            {@const cx = 16 + col * 49}
            {@const cy = 46 + row * 32}
            <rect
              x={cx}
              y={cy}
              width="42"
              height="24"
              rx="4"
              fill={cell === 'used' ? 'var(--sage-tint)' : 'var(--paper-card)'}
              stroke={cell === 'used' ? 'var(--sage)' : 'var(--rule-strong)'}
              stroke-width={cell === 'used' ? '1.3' : '1'}
            />
            <text
              x={cx + 21}
              y={cy + 16}
              text-anchor="middle"
              class="svg-mono"
              font-size="8.5"
              font-weight="600"
              fill={cell === 'used' ? 'var(--sage)' : 'var(--muted)'}
            >
              {cell === 'used' ? '4K' : '--'}
            </text>
          {/each}
          <text x="16" y="188" class="svg-mono" font-size="9.5" fill="var(--sage)">
            {vi
              ? `Vẫn còn trống ${((model.totalDataMb - model.usedDataMb) / 1024).toFixed(1)} GiB dữ liệu!`
              : `${((model.totalDataMb - model.usedDataMb) / 1024).toFixed(1)} GiB raw block space still FREE!`}
          </text>
        {:else}
          <rect x="20" y="54" width="280" height="114" rx="8" fill="var(--cube-front)" stroke="var(--ink)" stroke-width="1.5" />
          <text x="160" y="102" text-anchor="middle" class="svg-mono" font-size="12" font-weight="700" fill="var(--ink)">
            /dev/vda2 Data Extent Pool
          </text>
          <text x="160" y="124" text-anchor="middle" class="svg-mono" font-size="10.5" fill="var(--sage)">
            {model.dataPct}% Used ({(model.usedDataMb / 1024).toFixed(1)}G / {(model.totalDataMb / 1024).toFixed(1)}G)
          </text>
          <text x="16" y="188" class="svg-mono" font-size="9.5" fill="var(--muted)">
            Use%: {model.dataPct}% · df -h
          </text>
        {/if}
      </g>

      <!-- Bottom Telemetry Bar -->
      <g transform="translate(28, 354)">
        <rect x="0" y="0" width="664" height="38" rx="8" fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.2" />
        <text x="16" y="23" class="svg-mono" font-size="10.5" fill="var(--tray-ink)">
          df -h: {model.dfHLine}
        </text>
      </g>
    </svg>
  {/snippet}

  {#snippet controls()}
    <div class="td-pill-group" role="group" aria-label={vi ? 'Chế độ bóc tách đĩa' : 'Disk inspection mode'}>
      <button
        type="button"
        class="td-pill"
        class:active={cutawayMode === 'cutaway'}
        onclick={() => {
          stopTour();
          cutawayMode = 'cutaway';
        }}
      >
        {vi ? 'Bóc tách Cutaway X-Ray' : 'Cutaway X-Ray'}
      </button>
      <button
        type="button"
        class="td-pill"
        class:active={cutawayMode === 'exterior'}
        onclick={() => {
          stopTour();
          cutawayMode = 'exterior';
        }}
      >
        {vi ? 'Vỏ ngoài (Exterior)' : 'Exterior Shell'}
      </button>
    </div>

    <div class="td-slider-wrap">
      <label class="td-slider-label" for="td-inode-files">
        {vi ? 'File nhỏ (1KB):' : 'Tiny 1KB Files:'}
      </label>
      <input
        id="td-inode-files"
        class="td-slider"
        type="range"
        min="0"
        max="60000"
        step="2000"
        value={extraFiles}
        oninput={(e) => {
          stopTour();
          extraFiles = Number((e.currentTarget as HTMLInputElement).value);
        }}
      />
      <span class="td-slider-val mono tabular">+{extraFiles.toLocaleString()}</span>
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
