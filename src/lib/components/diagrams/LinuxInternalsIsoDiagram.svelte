<script lang="ts">
  import type { LinuxState } from '../../linux/types';
  import { appStore } from '../../state/store.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();
  const vi = $derived(appStore.locale === 'vi');

  const ops = $derived(linuxState.ops);
  const nsCount = $derived(ops?.namespaces?.length ?? 4);
  const fwCount = $derived(ops?.firewallRules?.length ?? 2);
  const load1 = $derived((ops?.loadAvg?.[0] ?? 0.18).toFixed(2));
  const mem = $derived(ops?.memory);
  const swapUsed = $derived(mem?.swapUsedMb ?? 0);
  const lastHist = $derived(
    linuxState.history.length > 0 ? linuxState.history[linuxState.history.length - 1] : null,
  );
  const isStraceEnoent = $derived(Boolean(lastHist?.output?.includes('ENOENT')));
  const isHighLoad = $derived(Number(load1) > 2);
</script>

<svg
  class="iso-svg"
  viewBox="0 0 720 410"
  role="img"
  aria-label={vi
    ? 'Sơ đồ nội tại Kernel Linux: User Space, Ranh giới Syscall, Namespaces, Netfilter Firewall và USE Metrics'
    : 'Linux Kernel Internals diagram: User Space, Syscall Boundary, Namespaces, Netfilter Firewall, and USE Telemetry'}
>
  <title>
    {vi
      ? 'Kiến trúc Nhân Linux: Syscall, Namespaces, Firewall & Hiệu năng USE'
      : 'Linux Kernel Internals: Syscall Boundary, Namespaces, Netfilter & USE Metrics'}
  </title>

  <text x="28" y="34" class="svg-sans" font-size="14" font-weight="700" fill="var(--ink)">
    {vi ? 'KIẾN TRÚC NHÂN LINUX: SYSCALL, NAMESPACE & HIỆU NĂNG' : 'LINUX KERNEL INTERNALS: SYSCALL, NAMESPACES & USE'}
  </text>
  <text x="28" y="54" class="svg-mono" font-size="11" fill="var(--muted)">
    {vi
      ? 'Ranh giới User Space / Kernel Space — nơi strace, unshare, nftables và dmesg quan sát'
      : 'User Space -> Syscall Trap -> Kernel Subsystems (Namespaces · Netfilter · Scheduler)'}
  </text>

  <!-- User Space Band -->
  <g transform="translate(28, 72)">
    <rect x="0" y="0" width="664" height="66" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.5" />
    <text x="16" y="22" class="svg-mono" font-size="11" font-weight="700" fill="var(--accent)">USER SPACE</text>
    <text x="120" y="22" class="svg-mono" font-size="10.5" fill="var(--muted)">
      PIDs: {linuxState.processes.length} · Load 1m: {load1} {isHighLoad ? '(SATURATED)' : '(NORMAL)'}
    </text>

    <rect x="16" y="32" width="190" height="24" rx="5" fill="var(--paper-card)" stroke="var(--rule-strong)" stroke-width="1" />
    <text x="26" y="48" class="svg-mono" font-size="10" fill="var(--ink)">bash / nginx / api.service</text>

    <rect
      x="220"
      y="32"
      width="244"
      height="24"
      rx="5"
      fill={isStraceEnoent ? 'var(--accent-blush)' : 'var(--paper-card)'}
      stroke={isStraceEnoent ? 'var(--accent)' : 'var(--rule-strong)'}
      stroke-width="1.1"
    />
    <text x="230" y="48" class="svg-mono" font-size="10" font-weight={isStraceEnoent ? '700' : '400'} fill={isStraceEnoent ? 'var(--accent)' : 'var(--ink)'}>
      {isStraceEnoent ? 'strace: openat(...) = -1 ENOENT!' : 'strace: openat / read / clone'}
    </text>

    <rect x="478" y="32" width="170" height="24" rx="5" fill="var(--paper-card)" stroke="var(--rule-strong)" stroke-width="1" />
    <text x="488" y="48" class="svg-mono" font-size="10" fill="var(--ink)">
      Sockets: {ops?.sockets?.length ?? 3} active
    </text>
  </g>

  <!-- Focal Syscall Boundary Bar -->
  <g transform="translate(28, 150)">
    <rect x="4" y="4" width="664" height="34" rx="8" fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.2" />
    <rect x="0" y="0" width="664" height="34" rx="8" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.6" />
    <text x="332" y="22" text-anchor="middle" class="svg-mono" font-size="11.5" font-weight="700" fill="#1F1F1F">
      KERNEL SYSCALL BOUNDARY · openat() · clone() · bind() · socket()
    </text>
  </g>

  <!-- 3 Kernel Subsystem Pillars -->
  <!-- Pillar 1: Namespaces -->
  <g transform="translate(28, 200)">
    <rect x="0" y="0" width="210" height="114" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.5" />
    <rect x="0" y="0" width="210" height="30" rx="10" fill="var(--cube-top)" stroke="var(--ink)" stroke-width="1.2" />
    <text x="14" y="20" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">
      NAMESPACES ({nsCount})
    </text>
    <text x="14" y="50" class="svg-mono" font-size="10.5" fill="var(--ink)">net · pid · mnt · uts · user</text>
    <text x="14" y="70" class="svg-mono" font-size="9.5" fill="var(--muted)">
      netns: {(ops?.netNamespaces ?? ['default']).join(', ')}
    </text>
    <text x="14" y="92" class="svg-mono" font-size="9.5" fill="var(--accent)">unshare + lsns isolation</text>
  </g>

  <!-- Pillar 2: Netfilter / Routes -->
  <g transform="translate(255, 200)">
    <rect x="0" y="0" width="210" height="114" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.5" />
    <rect x="0" y="0" width="210" height="30" rx="10" fill="var(--cube-top)" stroke="var(--ink)" stroke-width="1.2" />
    <text x="14" y="20" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">
      NETFILTER &amp; ROUTE ({fwCount})
    </text>
    <text x="14" y="50" class="svg-mono" font-size="10.5" fill="var(--ink)">table inet filter (ufw/nft)</text>
    <text x="14" y="70" class="svg-mono" font-size="9.5" fill="var(--muted)">
      {(ops?.firewallRules ?? []).slice(0, 3).map((r) => `${r.port}/${r.action}`).join(' · ')}
    </text>
    <text x="14" y="92" class="svg-mono" font-size="9.5" fill="var(--sage)">eth0 via 10.0.2.2 (UP)</text>
  </g>

  <!-- Pillar 3: USE Method Telemetry -->
  <g transform="translate(482, 200)">
    <rect
      x="0"
      y="0"
      width="210"
      height="114"
      rx="10"
      fill={isHighLoad ? 'var(--accent-blush)' : 'var(--paper-elevated)'}
      stroke={isHighLoad ? 'var(--accent)' : 'var(--ink)'}
      stroke-width="1.5"
    />
    <rect x="0" y="0" width="210" height="30" rx="10" fill="var(--cube-top)" stroke="var(--ink)" stroke-width="1.2" />
    <text x="14" y="20" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">
      USE METHOD &amp; RING
    </text>
    <text x="14" y="50" class="svg-mono" font-size="10.5" fill={isHighLoad ? 'var(--accent)' : 'var(--ink)'}>
      Load: {load1} · Swap: {swapUsed}Mi
    </text>
    <text x="14" y="70" class="svg-mono" font-size="9.5" fill="var(--muted)">
      dmesg events: {ops?.kernelRing?.length ?? 3}
    </text>
    <text x="14" y="92" class="svg-mono" font-size="9.5" fill="var(--accent)">uptime · vmstat · iostat</text>
  </g>

  <!-- Interactive Action Strip -->
  <g transform="translate(28, 330)">
    <rect x="0" y="0" width="664" height="58" rx="10" fill="var(--paper-card)" stroke="var(--rule-strong)" stroke-width="1.2" />
    <text x="16" y="21" class="svg-sans" font-size="11" font-weight="700" fill="var(--muted)">
      {vi ? 'TRUY VẤN KERNEL TRỰC TIẾP:' : 'INSPECT KERNEL SUBSYSTEMS:'}
    </text>
    {#if onRunCommand}
      <g class="diag-btn" role="button" tabindex="0" onclick={() => onRunCommand?.('lsns')} onkeydown={(e) => e.key === 'Enter' && onRunCommand?.('lsns')}>
        <rect x="16" y="28" width="90" height="22" rx="5" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.1" />
        <text x="61" y="43" text-anchor="middle" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--accent)">lsns</text>
      </g>
      <g class="diag-btn" role="button" tabindex="0" onclick={() => onRunCommand?.('ip route')} onkeydown={(e) => e.key === 'Enter' && onRunCommand?.('ip route')}>
        <rect x="116" y="28" width="106" height="22" rx="5" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1" />
        <text x="169" y="43" text-anchor="middle" class="svg-mono" font-size="10.5" fill="var(--ink)">ip route</text>
      </g>
      <g class="diag-btn" role="button" tabindex="0" onclick={() => onRunCommand?.('vmstat')} onkeydown={(e) => e.key === 'Enter' && onRunCommand?.('vmstat')}>
        <rect x="232" y="28" width="96" height="22" rx="5" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1" />
        <text x="280" y="43" text-anchor="middle" class="svg-mono" font-size="10.5" fill="var(--ink)">vmstat</text>
      </g>
      <g class="diag-btn" role="button" tabindex="0" onclick={() => onRunCommand?.('dmesg')} onkeydown={(e) => e.key === 'Enter' && onRunCommand?.('dmesg')}>
        <rect x="338" y="28" width="96" height="22" rx="5" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1" />
        <text x="386" y="43" text-anchor="middle" class="svg-mono" font-size="10.5" fill="var(--ink)">dmesg</text>
      </g>
      <g class="diag-btn" role="button" tabindex="0" onclick={() => onRunCommand?.('ufw status')} onkeydown={(e) => e.key === 'Enter' && onRunCommand?.('ufw status')}>
        <rect x="444" y="28" width="116" height="22" rx="5" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1" />
        <text x="502" y="43" text-anchor="middle" class="svg-mono" font-size="10.5" fill="var(--ink)">ufw status</text>
      </g>
    {:else}
      <text x="16" y="43" class="svg-mono" font-size="11" fill="var(--ink)">lsns · ip route · vmstat · dmesg · ufw status</text>
    {/if}
  </g>
</svg>

<style>
  .svg-mono {
    font-family: var(--font-mono);
  }
  .svg-sans {
    font-family: var(--font-sans);
  }
  .diag-btn {
    cursor: pointer;
  }
  .diag-btn:hover rect {
    stroke: var(--accent);
    fill: var(--accent-tint);
  }
</style>
