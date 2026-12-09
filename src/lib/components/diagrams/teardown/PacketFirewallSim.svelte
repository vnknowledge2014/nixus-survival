<script lang="ts">
  import { computePacketFirewallModel, type ProbePort } from '../../../diagrams/teardownModels';
  import type { LinuxState } from '../../../linux/types';
  import { appStore } from '../../../state/store.svelte';
  import TeardownShell, { type TelemetryItem } from './TeardownShell.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();
  const vi = $derived(appStore.locale === 'vi');

  let probePort = $state<ProbePort>(9090);
  let netnsActive = $state(false);
  let tourActive = $state(false);

  // Sync automatically with terminal ufw / ip netns changes
  let prevHistLen = $state(-1);
  $effect(() => {
    const len = linuxState.history.length;
    if (prevHistLen !== len) {
      prevHistLen = len;
      const raw = linuxState.lastAction.rawCommand;
      if (raw.includes('8080')) probePort = 8080;
      else if (raw.includes('netns')) netnsActive = true;
    }
  });

  $effect(() => {
    if (!tourActive) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tourActive = false;
      return;
    }
    const beats: Array<{ port: ProbePort; ns: boolean }> = [
      { port: 22, ns: false },
      { port: 80, ns: false },
      { port: 8080, ns: true },
      { port: 9090, ns: true },
    ];
    let idx = 0;
    const timer = window.setInterval(() => {
      idx = (idx + 1) % beats.length;
      probePort = beats[idx].port;
      netnsActive = beats[idx].ns;
    }, 1750);
    return () => window.clearInterval(timer);
  });

  const model = $derived(computePacketFirewallModel(probePort, netnsActive, linuxState));

  function stopTour() {
    tourActive = false;
  }

  function splitDetail(text: string): [string, string] {
    if (text.length <= 21) return [text, ''];
    const cut = text.lastIndexOf(' ', 21);
    if (cut > 8) {
      return [text.slice(0, cut), text.slice(cut + 1, cut + 23)];
    }
    const colonOrParen = Math.max(text.lastIndexOf(':', 21), text.lastIndexOf('(', 21));
    if (colonOrParen > 8) {
      return [text.slice(0, colonOrParen), text.slice(colonOrParen, colonOrParen + 22)];
    }
    return [text.slice(0, 20), text.slice(20, 42)];
  }

  const telemetry = $derived<TelemetryItem[]>([
    {
      label: vi ? 'Cổng thăm dò (TCP)' : 'Probed Packet',
      value: `tcp/${model.probePort} (${model.verdict})`,
      tone: model.verdict === 'ACCEPT' ? 'sage' : 'warn',
    },
    {
      label: vi ? 'Luật khớp (nftables)' : 'Matched Hook Rule',
      value: model.matchedRule,
      tone: model.verdict === 'ACCEPT' ? 'sage' : 'accent',
    },
    {
      label: vi ? 'Định tuyến / netns' : 'Route & Stack',
      value: model.routeHop,
      tone: model.netnsActive ? 'accent' : 'normal',
    },
    {
      label: 'Counters (ACCEPT / DROP)',
      value: `${model.counters.accepted} ok · ${model.counters.dropped} drop`,
      tone: 'normal',
    },
  ]);

  const terminalRunCmd = $derived(model.netnsActive ? 'ip route' : 'ufw status');
</script>

<TeardownShell
  title={vi ? 'Đường đi Gói tin: ip route, netns & nftables Hook' : 'Packet Path Cutaway: ip route, netns & nftables Hook'}
  subtitle={model.nftRuleLine}
  {telemetry}
  {tourActive}
  onToggleTour={() => (tourActive = !tourActive)}
  runCmd={terminalRunCmd}
  runLabel={terminalRunCmd}
  {onRunCommand}
>
  {#snippet stage()}
    <svg viewBox="0 0 720 410" class="iso-svg" role="img" aria-labelledby="pkt-fw-title">
      <title id="pkt-fw-title">
        {vi
          ? 'Sơ đồ đường đi gói tin qua NIC, bảng định tuyến kernel ip route, veth/netns và luật tường lửa nftables'
          : 'Packet flow cutaway from ingress NIC through kernel routing table, netns veth bridge, and nftables input chain'}
      </title>

      <text x="28" y="32" class="svg-sans" font-size="14" font-weight="700" fill="var(--ink)">
        {vi ? 'KERNEL PACKET PATH: IP ROUTE -> NETNS -> NFTABLES' : 'KERNEL PACKET PATH: IP ROUTE -> NETNS -> NFTABLES'}
      </text>
      <text x="28" y="50" class="svg-mono" font-size="10.5" fill="var(--muted)">
        {vi
          ? 'Thử bắn gói tin tới các cổng TCP: Chọn nhánh veth/netns hoặc đối chiếu luật chain input'
          : 'Probe TCP ports through Linux routing longest-prefix match, optional netns, and nftables filter'}
      </text>

      <!-- Top Packet Probe Header -->
      <g transform="translate(28, 66)">
        <rect
          x="0"
          y="0"
          width="664"
          height="46"
          rx="9"
          fill={model.verdict === 'ACCEPT' ? 'var(--sage-tint)' : 'var(--accent-blush)'}
          stroke={model.verdict === 'ACCEPT' ? 'var(--sage)' : 'var(--accent)'}
          stroke-width="1.6"
        />
        <text x="16" y="21" class="svg-mono" font-size="10.5" font-weight="700" fill={model.verdict === 'ACCEPT' ? 'var(--sage)' : 'var(--accent)'}>
          INBOUND PROBE: 192.168.1.50 -> 10.0.2.15:{model.probePort}/tcp
        </text>
        <text x="16" y="37" class="svg-mono" font-size="10" fill="var(--ink)">
          Matched: {model.matchedRule}
        </text>
        <rect
          x="558"
          y="10"
          width="92"
          height="26"
          rx="6"
          fill={model.verdict === 'ACCEPT' ? 'var(--sage)' : 'var(--accent-btn)'}
        />
        <text x="604" y="27" text-anchor="middle" class="svg-mono" font-size="11" font-weight="700" fill="#ffffff">
          {model.verdict}
        </text>
      </g>

      <!-- 4 Sequential Kernel Hops -->
      {#each model.stages as stg, idx (stg.id)}
        {@const bx = 28 + idx * 170}
        {@const isDrop = stg.status === 'drop'}
        {@const isPass = stg.status === 'pass'}
        {@const lines = splitDetail(stg.detail)}
        <g transform={`translate(${bx}, 136)`}>
          {#if idx === 3}
            <rect x="4" y="4" width="154" height="162" rx="10" fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.1" />
          {/if}
          <rect
            x="0"
            y="0"
            width="154"
            height="162"
            rx="10"
            fill={isDrop ? 'var(--accent-blush)' : 'var(--paper-elevated)'}
            stroke={isDrop ? 'var(--accent)' : isPass ? 'var(--ink)' : 'var(--rule-strong)'}
            stroke-width={idx === 3 ? '1.8' : '1.4'}
          />
          <rect
            x="0"
            y="0"
            width="154"
            height="32"
            rx="10"
            fill={isDrop ? 'var(--accent-fill)' : isPass ? 'var(--cube-top)' : 'var(--cube-side)'}
            stroke="var(--ink)"
            stroke-width="1.3"
          />
          <text x="12" y="21" class="svg-mono" font-size="9.5" font-weight="700" fill={isDrop ? '#132029' : 'var(--ink)'}>
            {stg.label}
          </text>

          <rect x="10" y="46" width="134" height="58" rx="6" fill="var(--paper-card)" stroke="var(--rule-strong)" />
          <text x="16" y="68" class="svg-mono" font-size="8.2" font-weight="600" fill="var(--ink)">
            {lines[0]}
          </text>
          <text x="16" y="86" class="svg-mono" font-size="8.1" fill="var(--muted)">
            {lines[1]}
          </text>

          <rect
            x="10"
            y="118"
            width="134"
            height="30"
            rx="5"
            fill={isDrop ? 'var(--accent-blush)' : isPass ? 'var(--sage-tint)' : 'var(--paper-card)'}
            stroke={isDrop ? 'var(--accent)' : isPass ? 'var(--sage)' : 'var(--rule)'}
          />
          <text
            x="77"
            y="137"
            text-anchor="middle"
            class="svg-mono"
            font-size="9.5"
            font-weight="700"
            fill={isDrop ? 'var(--accent)' : isPass ? 'var(--sage)' : 'var(--muted)'}
          >
            {isDrop ? 'DROP PACKET' : isPass ? 'FORWARD ✓' : 'NAMESPACE'}
          </text>
        </g>

        {#if idx < 3}
          <line
            x1={bx + 154}
            y1="217"
            x2={bx + 168}
            y2="217"
            stroke="var(--ink)"
            stroke-width="1.8"
          />
          <polygon points={`${bx + 164},213 ${bx + 170},217 ${bx + 164},221`} fill="var(--ink)" />
        {/if}
      {/each}

      <!-- Bottom nftables Snippet Bar -->
      <g transform="translate(28, 322)">
        <rect x="0" y="0" width="664" height="66" rx="10" fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.2" />
        <text x="16" y="23" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--tray-ink)">
          table inet filter / chain input {'{'} type filter hook input; policy drop; {'}'}
        </text>
        <text x="16" y="46" class="svg-mono" font-size="10.5" fill="var(--tray-ink)" opacity="0.88">
          active netns: {model.activeNetnsNames.join(', ')}  |  rule: {model.nftRuleLine}
        </text>
      </g>
    </svg>
  {/snippet}

  {#snippet controls()}
    <div class="td-pill-group" role="group" aria-label={vi ? 'Chọn cổng TCP để gửi gói tin thử' : 'Probe target TCP port'}>
      {#each [22, 80, 8080, 9090] as port (port)}
        <button
          type="button"
          class="td-pill mono"
          class:active={probePort === port}
          onclick={() => {
            stopTour();
            probePort = port as ProbePort;
          }}
        >
          :{port}/tcp
        </button>
      {/each}
    </div>

    <div class="td-pill-group" role="group" aria-label={vi ? 'Cô lập Network Namespace' : 'Toggle Network Namespace'}>
      <button
        type="button"
        class="td-pill"
        class:active={netnsActive}
        aria-pressed={netnsActive}
        onclick={() => {
          stopTour();
          netnsActive = !netnsActive;
        }}
      >
        {vi ? 'Cô lập netns (veth0)' : 'Isolate netns (veth0)'}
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
