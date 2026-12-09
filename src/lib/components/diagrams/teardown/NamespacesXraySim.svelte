<script lang="ts">
  import { computeNamespacesModel, type NamespaceId } from '../../../diagrams/teardownModels';
  import type { LinuxState } from '../../../linux/types';
  import { appStore } from '../../../state/store.svelte';
  import TeardownShell, { type TelemetryItem } from './TeardownShell.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();
  const vi = $derived(appStore.locale === 'vi');

  let viewMode = $state<'host' | 'container'>('container');
  let isolated = $state<Record<NamespaceId, boolean>>({
    pid: true,
    mnt: true,
    net: true,
    uts: true,
    ipc: true,
    user: true,
  });
  let tourActive = $state(false);

  $effect(() => {
    if (!tourActive) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tourActive = false;
      return;
    }
    const phases: Array<{ mode: 'host' | 'container'; pid: boolean; net: boolean }> = [
      { mode: 'host', pid: true, net: true },
      { mode: 'container', pid: true, net: true },
      { mode: 'container', pid: false, net: true },
      { mode: 'container', pid: true, net: false },
    ];
    let step = 0;
    const timer = window.setInterval(() => {
      step = (step + 1) % phases.length;
      viewMode = phases[step].mode;
      isolated = { ...isolated, pid: phases[step].pid, net: phases[step].net };
    }, 1800);
    return () => window.clearInterval(timer);
  });

  const model = $derived(computeNamespacesModel(viewMode, isolated, linuxState));

  function stopTour() {
    tourActive = false;
  }

  function toggleNs(id: NamespaceId) {
    stopTour();
    isolated = { ...isolated, [id]: !isolated[id] };
  }

  const telemetry = $derived<TelemetryItem[]>([
    {
      label: vi ? 'Góc nhìn (Perspective)' : 'Perspective',
      value: model.viewMode === 'container' ? 'Container X-Ray' : 'Host Root View',
      tone: 'accent',
    },
    {
      label: vi ? 'PID quan sát thấy' : 'Observed PID',
      value: `PID ${model.effectivePid}`,
      tone: model.viewMode === 'container' && isolated.pid ? 'sage' : 'normal',
    },
    {
      label: 'Hostname / Net',
      value: `${model.effectiveHost} · ${model.effectiveNet}`,
      tone: 'normal',
    },
    {
      label: vi ? 'Nhân Linux dùng chung' : 'Shared Kernel',
      value: `${model.sharedKernelVersion} (${model.isolatedCount}/6 isolated)`,
      tone: 'sage',
    },
  ]);
</script>

<TeardownShell
  title={vi ? 'Bóc tách Container: 6 Linux Namespaces & 1 Kernel Chung' : 'Container X-Ray: 6 Linux Namespaces on 1 Shared Kernel'}
  subtitle={`PID=${model.effectivePid} · host=${model.effectiveHost} · root=${model.effectiveRoot}`}
  {telemetry}
  {tourActive}
  onToggleTour={() => (tourActive = !tourActive)}
  runCmd="lsns"
  runLabel="lsns"
  {onRunCommand}
>
  {#snippet stage()}
    <svg viewBox="0 0 720 410" class="iso-svg" role="img" aria-labelledby="ns-xray-title">
      <title id="ns-xray-title">
        {vi
          ? 'Sơ đồ X-Ray cho thấy container thực chất là tiến trình Linux thông thường được cách ly qua 6 namespace trên cùng 1 kernel'
          : 'X-Ray diagram showing a container is a standard Linux process wrapped by 6 kernel namespaces sharing 1 Linux kernel'}
      </title>

      <text x="28" y="32" class="svg-sans" font-size="14" font-weight="700" fill="var(--ink)">
        {vi ? 'KERNEL & 6-NAMESPACE X-RAY: CONTAINER = PROCESS + NAMESPACES' : 'KERNEL & 6-NAMESPACE X-RAY: CONTAINER = PROCESS + NAMESPACES'}
      </text>
      <text x="28" y="50" class="svg-mono" font-size="10.5" fill="var(--muted)">
        {model.viewMode === 'container'
          ? vi
            ? 'Góc nhìn bên trong unshare: Mỗi bật/tắt namespace bóc mở lăng kính của chính tiến trình này'
            : 'Inside unshare X-Ray view: Toggling any namespace changes what the SAME process sees'
          : vi
            ? 'Góc nhìn từ Host: Không có Hypervisor — chỉ là PID 4210 nằm ngay trên nhân Host'
            : 'Host perspective: Zero hypervisor — PID 4210 runs natively directly over the host kernel'}
      </text>

      <!-- Left Card: Single Underlying Process Identity -->
      <g transform="translate(28, 70)">
        <rect x="0" y="0" width="218" height="232" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.6" />
        <rect
          x="0"
          y="0"
          width="218"
          height="32"
          rx="10"
          fill={model.viewMode === 'container' ? 'var(--accent-fill)' : 'var(--cube-top)'}
          stroke="var(--ink)"
          stroke-width="1.4"
        />
        <text x="109" y="21" text-anchor="middle" class="svg-mono" font-size="11" font-weight="700" fill={model.viewMode === 'container' ? '#132029' : 'var(--ink)'}>
          {model.viewMode === 'container' ? 'INSIDE CONTAINER VIEW' : 'OUTSIDE HOST VIEW'}
        </text>

        <rect x="14" y="46" width="190" height="44" rx="6" fill="var(--paper-card)" stroke="var(--accent)" stroke-width="1.3" />
        <text x="24" y="64" class="svg-mono" font-size="10" font-weight="700" fill="var(--accent)">nginx worker process</text>
        <text x="24" y="81" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">
          Seen PID: {model.effectivePid}
        </text>

        <rect x="14" y="100" width="190" height="58" rx="6" fill="var(--paper-card)" stroke="var(--rule-strong)" />
        <text x="24" y="117" class="svg-mono" font-size="9.5" fill="var(--muted)">UTS Hostname:</text>
        <text x="24" y="132" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--ink)">{model.effectiveHost}</text>
        <text x="24" y="148" class="svg-mono" font-size="9.5" fill="var(--sage)">Net: {model.effectiveNet}</text>

        <rect x="14" y="166" width="190" height="54" rx="6" fill="var(--paper-card)" stroke="var(--rule-strong)" />
        <text x="24" y="182" class="svg-mono" font-size="9.2" fill="var(--muted)">Root &amp; User:</text>
        <text x="24" y="197" class="svg-mono" font-size="9.6" font-weight="600" fill="var(--ink)">
          {model.effectiveRoot}
        </text>
        <text x="24" y="212" class="svg-mono" font-size="9.4" fill="var(--accent)">
          {model.effectiveUser}
        </text>
      </g>

      <!-- Connector Arrows from Process into 6 Namespace Layers -->
      <line x1="246" y1="184" x2="274" y2="184" stroke="var(--ink)" stroke-width="1.8" />
      <polygon points="269,179 278,184 269,189" fill="var(--ink)" />

      <!-- Right: 6 Exploded / Collapsed Namespace Cutaway Plates (3x2 grid) -->
      <g transform="translate(280, 68)">
        {#each model.layers as layer, idx (layer.id)}
          {@const col = idx % 2}
          {@const row = Math.floor(idx / 2)}
          {@const spread = model.viewMode === 'container' ? 8 : 0}
          {@const lx = col * 210}
          {@const ly = row * (74 + spread * 0.5)}
          <g transform={`translate(${lx}, ${ly})`}>
            <rect
              x="4"
              y="4"
              width="198"
              height="68"
              rx="8"
              fill={layer.isolated ? 'url(#coral-hatch)' : 'var(--cube-side)'}
              stroke="var(--ink)"
              stroke-width="1"
            />
            <rect
              x="0"
              y="0"
              width="198"
              height="68"
              rx="8"
              fill={layer.isolated && model.viewMode === 'container' ? 'var(--accent-blush)' : 'var(--paper-card)'}
              stroke={layer.isolated ? 'var(--accent)' : 'var(--rule-strong)'}
              stroke-width={layer.isolated ? '1.6' : '1.2'}
            />
            <text x="12" y="20" class="svg-mono" font-size="11" font-weight="700" fill={layer.isolated ? 'var(--accent)' : 'var(--ink)'}>
              {layer.label} NS ({layer.syscallFlag})
            </text>
            <text x="186" y="20" text-anchor="end" class="svg-mono" font-size="9" font-weight="700" fill={layer.isolated ? 'var(--sage)' : 'var(--muted)'}>
              {layer.isolated ? 'ISOLATED' : 'SHARED'}
            </text>
            <text x="12" y="42" class="svg-mono" font-size="10" font-weight="700" fill="var(--ink)">
              {layer.activeVal}
            </text>
            <text x="12" y="57" class="svg-mono" font-size="8.8" fill="var(--muted)">
              Host: {layer.hostVal}
            </text>
          </g>
        {/each}
      </g>

      <!-- Bottom Monolithic Shared Kernel Slab (Proves 0 Guest Kernels!) -->
      <g transform="translate(28, 326)">
        <rect x="4" y="4" width="664" height="58" rx="10" fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.3" />
        <rect x="0" y="0" width="664" height="58" rx="10" fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.6" />
        <text x="20" y="24" class="svg-mono" font-size="11.5" font-weight="700" fill="var(--tray-ink)">
          ONE SHARED KERNEL: {model.sharedKernelVersion} · NO GUEST HYPERVISOR
        </text>
        <text x="20" y="44" class="svg-mono" font-size="10" fill="var(--tray-ink)" opacity="0.86">
          lsns active entries: {model.kernelNsCount} · clone(CLONE_NEWPID | CLONE_NEWNET | CLONE_NEWNS)
        </text>
      </g>
    </svg>
  {/snippet}

  {#snippet controls()}
    <div class="td-pill-group" role="group" aria-label={vi ? 'Góc nhìn Host hoặc Container' : 'Host or Container perspective'}>
      <button
        type="button"
        class="td-pill"
        class:active={viewMode === 'host'}
        onclick={() => {
          stopTour();
          viewMode = 'host';
        }}
      >
        {vi ? 'Host View' : 'Host View'}
      </button>
      <button
        type="button"
        class="td-pill"
        class:active={viewMode === 'container'}
        onclick={() => {
          stopTour();
          viewMode = 'container';
        }}
      >
        {vi ? 'Container X-Ray' : 'Container X-Ray'}
      </button>
    </div>

    <div class="td-pill-group" role="group" aria-label={vi ? 'Bật tắt từng Namespace' : 'Toggle individual Linux namespaces'}>
      {#each model.layers as layer (layer.id)}
        <button
          type="button"
          class="td-pill mono"
          class:active={layer.isolated}
          aria-pressed={layer.isolated}
          onclick={() => toggleNs(layer.id)}
        >
          {layer.label}: {layer.isolated ? 'ON' : 'OFF'}
        </button>
      {/each}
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
