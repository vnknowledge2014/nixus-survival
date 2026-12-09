import type { LinuxState } from '../linux/types';
import { getNode } from '../linux/vfs';

// ============================================================================
// 1. Disk Internals: Inode Table vs Data Blocks (m8-03-inode-exhaustion)
// ============================================================================

export type CellState = 'empty' | 'used' | 'exhausted';

export interface InodeModelResult {
  filesystem: string;
  mount: string;
  usedInodes: number;
  totalInodes: number;
  freeInodes: number;
  inodePct: number;
  usedDataMb: number;
  totalDataMb: number;
  dataPct: number;
  enospc: boolean;
  shardsPresent: boolean;
  inodeCells: CellState[];
  dataCells: CellState[];
  dfHLine: string;
  dfILine: string;
}

export function computeInodeModel(extraTinyFiles: number, linuxState: LinuxState): InodeModelResult {
  const clampedExtra = Math.max(0, Math.min(60000, Math.round(extraTinyFiles)));
  const rawInode = linuxState.ops?.inodes?.[0] ?? {
    filesystem: '/dev/vda2',
    total: 4194304,
    used: 184200,
    mounted: '/',
  };

  const shardsPresent = Boolean(getNode(linuxState.root, '/tmp/cache-shards'));
  const baseUsedInodes =
    rawInode.used >= rawInode.total && !shardsPresent ? 184200 : rawInode.used;

  // Map simulated 0..60,000 tiny files onto the remaining headroom of the filesystem
  // so dragging the slider to 60k cleanly drives a healthy 4.19M disk to 100% ENOSPC,
  // while an already-exhausted lab disk starts at 100% until shards are removed.
  const remainingHeadroom = Math.max(0, rawInode.total - baseUsedInodes);
  const scaleFactor = remainingHeadroom > 0 ? remainingHeadroom / 60000 : 1;
  const addedInodes =
    rawInode.used >= rawInode.total && shardsPresent
      ? 0
      : Math.round(clampedExtra * scaleFactor);

  const usedInodes = Math.min(rawInode.total, baseUsedInodes + addedInodes);
  const freeInodes = Math.max(0, rawInode.total - usedInodes);
  const rawInodePct = Math.round((usedInodes / Math.max(1, rawInode.total)) * 100);
  const inodePct = clampedExtra >= 60000 && remainingHeadroom > 0 ? 100 : Math.min(100, rawInodePct);
  const enospc = freeInodes === 0 || inodePct >= 100;

  const rootDisk = linuxState.disks[0] ?? {
    filesystem: rawInode.filesystem,
    sizeKb: 20480000,
    usedKb: 7372800,
    availKb: 13107200,
    mount: '/',
  };

  const baseDataMb = Math.round(rootDisk.usedKb / 1024);
  const totalDataMb = Math.max(1024, Math.round(rootDisk.sizeKb / 1024));
  // 1 KB tiny file adds negligible byte footprint (~0.001 MB each, e.g. +60 MB max)
  const extraDataMb = Math.round(clampedExtra * 0.001);
  const usedDataMb = Math.min(totalDataMb, baseDataMb + extraDataMb);
  const dataPct = Math.min(100, Math.round((usedDataMb / totalDataMb) * 100));

  const filledInodeSlots = Math.round((inodePct / 100) * 24);
  const filledDataSlots = Math.max(1, Math.round((dataPct / 100) * 24));

  const inodeCells: CellState[] = Array.from({ length: 24 }, (_, idx) => {
    if (idx < filledInodeSlots) return enospc ? 'exhausted' : 'used';
    return 'empty';
  });

  const dataCells: CellState[] = Array.from({ length: 24 }, (_, idx) =>
    idx < filledDataSlots ? 'used' : 'empty',
  );

  const fmtGb = (mb: number) => `${(mb / 1024).toFixed(1)}G`;
  const availMb = Math.max(0, totalDataMb - usedDataMb);

  const dfHLine = `${rawInode.filesystem}  ${fmtGb(totalDataMb)}  ${fmtGb(usedDataMb)}  ${fmtGb(availMb)}  ${dataPct}% ${rawInode.mounted}`;
  const dfILine = `${rawInode.filesystem}  ${rawInode.total}  ${enospc ? rawInode.total : usedInodes}  ${enospc ? 0 : freeInodes}  ${inodePct}% ${rawInode.mounted}`;

  return {
    filesystem: rawInode.filesystem,
    mount: rawInode.mounted,
    usedInodes: enospc ? rawInode.total : usedInodes,
    totalInodes: rawInode.total,
    freeInodes: enospc ? 0 : freeInodes,
    inodePct,
    usedDataMb,
    totalDataMb,
    dataPct,
    enospc,
    shardsPresent,
    inodeCells,
    dataCells,
    dfHLine,
    dfILine,
  };
}

// ============================================================================
// 2. RAM Pressure & Kernel OOM Killer (m8-06-oom-incident-triage)
// ============================================================================

export type OomPressureState = 'healthy' | 'reclaim' | 'swap' | 'oom-kill';

export interface OomCandidate {
  pid: number;
  name: string;
  rssMb: number;
  oomScore: number;
  killed: boolean;
}

export interface OomModelResult {
  allocMb: number;
  totalRamMb: number;
  swapTotalMb: number;
  anonMb: number;
  pageCacheMb: number;
  freeMb: number;
  swapUsedMb: number;
  availableMb: number;
  pressureState: OomPressureState;
  candidates: OomCandidate[];
  victim: OomCandidate | null;
  freeLine: string;
  dmesgLine: string;
}

export function computeOomModel(allocMb: number, linuxState: LinuxState): OomModelResult {
  const clampedAlloc = Math.max(512, Math.min(5400, Math.round(allocMb)));
  const mem = linuxState.ops?.memory;
  const totalRamMb = mem?.totalMb ?? 4096;
  const swapTotalMb = mem?.swapTotalMb ?? 1024;

  // Baseline page cache shrinks smoothly from 1400 MiB down to 128 MiB under reclaim pressure
  const pressureRatio = Math.max(0, Math.min(1, (clampedAlloc - 1600) / (totalRamMb - 1600)));
  const minCache = 128;
  const targetCache = Math.round(1400 - pressureRatio * (1400 - minCache));

  const anonMb = Math.min(totalRamMb - minCache, clampedAlloc);
  const pageCacheMb = Math.max(minCache, Math.min(targetCache, totalRamMb - anonMb));
  const freeMb = Math.max(0, totalRamMb - anonMb - pageCacheMb);

  const overflowMb = Math.max(0, clampedAlloc - (totalRamMb - minCache));
  const swapUsedMb = Math.min(swapTotalMb, overflowMb);
  const availableMb = freeMb + Math.max(0, pageCacheMb - minCache);

  const oomTriggered = clampedAlloc >= totalRamMb + swapTotalMb * 0.8;
  const pressureState: OomPressureState = oomTriggered
    ? 'oom-kill'
    : swapUsedMb > 0
      ? 'swap'
      : pageCacheMb < 900
        ? 'reclaim'
        : 'healthy';

  // Deterministic OOM score ranking based on workload allocation
  const batchRss = Math.max(320, Math.round(clampedAlloc * 0.56));
  const pgRss = Math.min(1080, 420 + Math.round(clampedAlloc * 0.09));
  const nginxRss = 96;
  const sshdRss = 24;

  const rawCandidates: Omit<OomCandidate, 'killed'>[] = [
    {
      pid: 2991,
      name: 'batch-import',
      rssMb: batchRss,
      oomScore: Math.min(995, Math.round((batchRss / (totalRamMb + swapTotalMb)) * 1100)),
    },
    {
      pid: 620,
      name: 'postgres',
      rssMb: pgRss,
      oomScore: Math.min(480, Math.round((pgRss / (totalRamMb + swapTotalMb)) * 680)),
    },
    {
      pid: 410,
      name: 'nginx',
      rssMb: nginxRss,
      oomScore: Math.max(12, Math.round((nginxRss / totalRamMb) * 400)),
    },
    {
      pid: 214,
      name: 'sshd',
      rssMb: sshdRss,
      oomScore: 4, // Protected low score
    },
  ];

  rawCandidates.sort((a, b) => b.oomScore - a.oomScore);
  const topPid = rawCandidates[0]?.pid;

  const candidates: OomCandidate[] = rawCandidates.map((c) => ({
    ...c,
    killed: oomTriggered && c.pid === topPid,
  }));

  const victim = candidates.find((c) => c.killed) ?? null;

  const freeLine = `Mem: ${totalRamMb}Mi total · ${anonMb}Mi used · ${freeMb}Mi free · ${pageCacheMb}Mi cache · Swap: ${swapUsedMb}/${swapTotalMb}Mi`;
  const dmesgLine = victim
    ? `[843.112] ERR Out of memory: Killed process ${victim.pid} (${victim.name}) score ${victim.oomScore} total-vm:${victim.rssMb * 1024}kB`
    : pressureState === 'swap'
      ? `[841.408] WARN page allocation stall: reclaiming cache & swapping (${swapUsedMb}Mi used)`
      : `[12.004] INFO kswapd0 idle: ${availableMb}Mi available headroom`;

  return {
    allocMb: clampedAlloc,
    totalRamMb,
    swapTotalMb,
    anonMb,
    pageCacheMb,
    freeMb,
    swapUsedMb,
    availableMb,
    pressureState,
    candidates,
    victim,
    freeLine,
    dmesgLine,
  };
}

// ============================================================================
// 3. Linux Kernel & 6-Namespace X-Ray (m9-02-namespaces-containers)
// ============================================================================

export type NamespaceId = 'pid' | 'mnt' | 'net' | 'uts' | 'ipc' | 'user';

export interface NamespaceLayer {
  id: NamespaceId;
  label: string;
  syscallFlag: string;
  isolated: boolean;
  hostVal: string;
  containerVal: string;
  activeVal: string;
}

export interface NamespacesModelResult {
  viewMode: 'host' | 'container';
  layers: NamespaceLayer[];
  isolatedCount: number;
  kernelNsCount: number;
  effectivePid: string;
  effectiveHost: string;
  effectiveNet: string;
  effectiveRoot: string;
  effectiveIpc: string;
  effectiveUser: string;
  sharedKernelVersion: string;
}

export function computeNamespacesModel(
  viewMode: 'host' | 'container',
  isolated: Record<NamespaceId, boolean>,
  linuxState: LinuxState,
): NamespacesModelResult {
  const kernelNsCount = Math.max(1, linuxState.ops?.namespaces?.length ?? 5);
  const netNsExtra = Math.max(0, (linuxState.ops?.netNamespaces?.length ?? 1) - 1);
  const containerHost = 'ctr-app';
  const hostName = linuxState.hostname || 'zoo-srv';

  const specs: Array<Omit<NamespaceLayer, 'isolated' | 'activeVal'>> = [
    {
      id: 'pid',
      label: 'PID',
      syscallFlag: '--pid',
      hostVal: 'PID 4210 (nginx)',
      containerVal: 'PID 1 (nginx)',
    },
    {
      id: 'mnt',
      label: 'MNT',
      syscallFlag: '--mount',
      hostVal: '/ ext4 (host)',
      containerVal: 'overlayfs /app',
    },
    {
      id: 'net',
      label: 'NET',
      syscallFlag: '--net',
      hostVal: 'eth0 10.0.2.15',
      containerVal: netNsExtra > 0 ? `veth0 (${netNsExtra} netns)` : 'veth0 172.18.0.2',
    },
    {
      id: 'uts',
      label: 'UTS',
      syscallFlag: '--uts',
      hostVal: `host: ${hostName}`,
      containerVal: `host: ${containerHost}`,
    },
    {
      id: 'ipc',
      label: 'IPC',
      syscallFlag: '--ipc',
      hostVal: 'shm-key /dev/shm',
      containerVal: 'isolated shm queue',
    },
    {
      id: 'user',
      label: 'USER',
      syscallFlag: '--user',
      hostVal: `uid=1000(${linuxState.currentUser})`,
      containerVal: 'uid=0(root)->1000',
    },
  ];

  const layers: NamespaceLayer[] = specs.map((spec) => {
    const isIso = Boolean(isolated[spec.id]);
    const showContainerVal = viewMode === 'container' && isIso;
    return {
      ...spec,
      isolated: isIso,
      activeVal: showContainerVal ? spec.containerVal : spec.hostVal,
    };
  });

  const isolatedCount = layers.filter((l) => l.isolated).length;
  const isIso = (id: NamespaceId) => viewMode === 'container' && Boolean(isolated[id]);

  return {
    viewMode,
    layers,
    isolatedCount,
    kernelNsCount,
    effectivePid: isIso('pid') ? '1' : '4210',
    effectiveHost: isIso('uts') ? containerHost : hostName,
    effectiveNet: isIso('net') ? 'veth0 172.18.0.2' : 'eth0 10.0.2.15',
    effectiveRoot: isIso('mnt') ? 'overlayfs /app' : '/ ext4',
    effectiveIpc: isIso('ipc') ? 'isolated shm' : 'host shm',
    effectiveUser: isIso('user') ? 'uid=0(ns)->1000' : `uid=1000(${linuxState.currentUser})`,
    sharedKernelVersion: 'Linux 6.6 LTS (1 shared kernel)',
  };
}

// ============================================================================
// 4. 60-Second USE Method Console (m9-03-use-method-60s)
// ============================================================================

export type UseScenario = 'balanced' | 'cpu-bound' | 'io-bound' | 'mem-thrash';

export interface UseMethodModelResult {
  scenario: UseScenario;
  concurrency: number;
  bottleneck: 'none' | 'cpu' | 'disk' | 'memory';
  cpu: {
    utilPct: number;
    runQueueR: number;
    load1: number;
    load5: number;
    load15: number;
  };
  memory: {
    utilPct: number;
    freeMb: number;
    swapInSi: number;
    pageCacheMb: number;
  };
  disk: {
    utilPct: number;
    blockedB: number;
    ioWaitPct: number;
    awaitMs: number;
  };
  uptimeSummary: string;
  vmstatSummary: string;
  iostatSummary: string;
}

export function computeUseMethodModel(
  scenario: UseScenario,
  concurrency: number,
  linuxState: LinuxState,
): UseMethodModelResult {
  const workers = Math.max(1, Math.min(16, Math.round(concurrency)));
  const cores = 4;
  const totalRam = linuxState.ops?.memory?.totalMb ?? 4096;

  let cpuUtil = 14 + workers * 3;
  let runQueueR = Math.max(1, Math.round(workers * 0.25));
  let memUtil = 32 + workers * 1.5;
  let swapInSi = 0;
  let diskUtil = 6 + workers * 1.4;
  let blockedB = 0;
  let ioWaitPct = 1.1;
  let awaitMs = 0.8;
  let bottleneck: UseMethodModelResult['bottleneck'] = 'none';

  if (scenario === 'cpu-bound') {
    cpuUtil = Math.min(100, 48 + workers * 6);
    runQueueR = Math.max(2, Math.round(workers * 1.25));
    memUtil = Math.min(72, 38 + workers * 1.8);
    diskUtil = Math.min(28, 8 + workers);
    ioWaitPct = 1.4;
    awaitMs = 1.1;
    bottleneck = 'cpu';
  } else if (scenario === 'io-bound') {
    cpuUtil = Math.min(62, 18 + workers * 2.4);
    runQueueR = 1;
    memUtil = Math.min(78, 44 + workers * 1.6);
    diskUtil = Math.min(100, 46 + workers * 4.2);
    blockedB = Math.max(1, Math.round(workers * 0.75));
    ioWaitPct = Number(Math.min(68, 12 + workers * 3.4).toFixed(1));
    awaitMs = Number((4.5 + workers * 2.8).toFixed(1));
    bottleneck = 'disk';
  } else if (scenario === 'mem-thrash') {
    cpuUtil = Math.min(88, 28 + workers * 3.8);
    runQueueR = Math.max(1, Math.round(workers * 0.6));
    memUtil = Math.min(99, 68 + workers * 2.4);
    swapInSi = Math.round(workers * 42);
    diskUtil = Math.min(92, 34 + workers * 3.6);
    blockedB = Math.max(1, Math.round(workers * 0.5));
    ioWaitPct = Number(Math.min(44, 6 + workers * 2.1).toFixed(1));
    awaitMs = Number((3.2 + workers * 1.9).toFixed(1));
    bottleneck = 'memory';
  } else {
    cpuUtil = Math.min(64, Math.round(10 + workers * 3.1));
    memUtil = Math.min(62, Math.round(28 + workers * 1.8));
    diskUtil = Math.min(35, Math.round(4 + workers * 1.6));
    bottleneck = workers >= 14 ? 'cpu' : 'none';
  }

  const baseLoad = scenario === 'balanced' ? runQueueR * 0.45 : (runQueueR + blockedB) * 0.82;
  const load1 = Number(Math.max(0.18, baseLoad).toFixed(2));
  const load5 = Number(Math.max(0.15, baseLoad * 0.78).toFixed(2));
  const load15 = Number(Math.max(0.12, baseLoad * 0.55).toFixed(2));

  const freeMb = Math.max(64, Math.round(totalRam * (1 - memUtil / 100) * 0.45));
  const pageCacheMb = Math.max(128, Math.round(totalRam * (1 - memUtil / 100) * 0.55));

  const uptimeSummary = `load average: ${load1.toFixed(2)}, ${load5.toFixed(2)}, ${load15.toFixed(2)} (${cores} CPU)`;
  const vmstatSummary = `r=${runQueueR} b=${blockedB} si=${swapInSi} free=${freeMb}Mi wa=${ioWaitPct}%`;
  const iostatSummary = `vda %util=${Math.round(diskUtil)}% await=${awaitMs}ms %iowait=${ioWaitPct}%`;

  return {
    scenario,
    concurrency: workers,
    bottleneck,
    cpu: {
      utilPct: Math.round(cpuUtil),
      runQueueR,
      load1,
      load5,
      load15,
    },
    memory: {
      utilPct: Math.round(memUtil),
      freeMb,
      swapInSi,
      pageCacheMb,
    },
    disk: {
      utilPct: Math.round(diskUtil),
      blockedB,
      ioWaitPct,
      awaitMs,
    },
    uptimeSummary,
    vmstatSummary,
    iostatSummary,
  };
}

// ============================================================================
// 5. /nix/store DAG & Mark-and-Sweep GC (m5-01, m5-06, m5-10)
// ============================================================================

export type StoreNodeStatus = 'root' | 'live' | 'orphan' | 'collected';

export interface NixStoreNode {
  id: string;
  hash: string;
  name: string;
  sizeMb: number;
  refs: string[];
  status: StoreNodeStatus;
  col: number;
  row: number;
}

export interface NixStoreEdge {
  from: string;
  to: string;
  active: boolean;
}

export interface NixStoreGcResult {
  nodes: NixStoreNode[];
  edges: NixStoreEdge[];
  liveCount: number;
  orphanCount: number;
  collectedCount: number;
  reclaimableMb: number;
  freedMb: number;
  activeRoots: string[];
}

export function computeNixStoreGcModel(
  simState: { upgraded: boolean; unlinkedOld: boolean; gcRan: boolean },
  linuxState: LinuxState,
): NixStoreGcResult {
  const termGcRan =
    linuxState.lastAction.type === 'nix-gc' || Boolean((linuxState.nix?.lastFreedMb ?? 0) > 0);
  const gcRan = simState.gcRan || termGcRan;

  // Deterministic 8-node /nix/store DAG
  const defs: Array<Omit<NixStoreNode, 'status'>> = [
    {
      id: 'curl-new',
      hash: 'n7x9p',
      name: 'curl-8.11',
      sizeMb: 18,
      refs: ['openssl-3.2', 'zlib'],
      col: 0,
      row: 0,
    },
    {
      id: 'curl-old',
      hash: 'k4m2a',
      name: 'curl-8.4',
      sizeMb: 16,
      refs: ['openssl-3.0', 'zlib'],
      col: 1,
      row: 0,
    },
    {
      id: 'ripgrep',
      hash: 'c4f9d',
      name: 'ripgrep-14',
      sizeMb: 24,
      refs: ['glibc'],
      col: 2,
      row: 0,
    },
    {
      id: 'hello-tmp',
      hash: 't8z1q',
      name: 'hello-tmp',
      sizeMb: 14,
      refs: ['glibc'],
      col: 3,
      row: 0,
    },
    {
      id: 'openssl-3.2',
      hash: 'r9w3e',
      name: 'openssl-3.2',
      sizeMb: 38,
      refs: ['glibc'],
      col: 0,
      row: 1,
    },
    {
      id: 'openssl-3.0',
      hash: 'p2q6s',
      name: 'openssl-3.0',
      sizeMb: 36,
      refs: ['glibc'],
      col: 1,
      row: 1,
    },
    {
      id: 'zlib',
      hash: 'z5v8n',
      name: 'zlib-1.3',
      sizeMb: 12,
      refs: ['glibc'],
      col: 2,
      row: 1,
    },
    {
      id: 'glibc',
      hash: '3y2v7',
      name: 'glibc-2.40',
      sizeMb: 64,
      refs: [],
      col: 3,
      row: 1,
    },
  ];

  const byId = new Map(defs.map((d) => [d.id, d]));

  // Active GC roots
  const rootIds: string[] = [];
  const activeRoots: string[] = [];
  if (simState.upgraded) {
    rootIds.push('curl-new', 'ripgrep');
    activeRoots.push('~/.nix-profile -> gen-current');
  } else {
    rootIds.push('curl-old', 'ripgrep');
    activeRoots.push('~/.nix-profile -> gen-current');
  }

  if (!simState.unlinkedOld && simState.upgraded) {
    rootIds.push('curl-old');
    activeRoots.push('/nix/var/nix/profiles/per-user/gen-prev');
  }

  // BFS Mark-and-Sweep from active GC roots
  const reachable = new Set<string>();
  const queue = [...rootIds];
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (reachable.has(id)) continue;
    reachable.add(id);
    const node = byId.get(id);
    if (node) {
      for (const dep of node.refs) {
        if (!reachable.has(dep)) queue.push(dep);
      }
    }
  }

  const rootSet = new Set(rootIds);
  const nodes: NixStoreNode[] = defs.map((d) => {
    let status: StoreNodeStatus;
    if (rootSet.has(d.id)) status = 'root';
    else if (reachable.has(d.id)) status = 'live';
    else status = gcRan ? 'collected' : 'orphan';
    return { ...d, status };
  });

  const nodeStatus = new Map(nodes.map((n) => [n.id, n.status]));
  const edges: NixStoreEdge[] = [];
  for (const node of defs) {
    for (const ref of node.refs) {
      const fromStat = nodeStatus.get(node.id);
      const toStat = nodeStatus.get(ref);
      const active =
        (fromStat === 'root' || fromStat === 'live') &&
        (toStat === 'root' || toStat === 'live');
      edges.push({ from: node.id, to: ref, active });
    }
  }

  const liveCount = nodes.filter((n) => n.status === 'root' || n.status === 'live').length;
  const orphanNodes = nodes.filter((n) => n.status === 'orphan');
  const collectedNodes = nodes.filter((n) => n.status === 'collected');

  const reclaimableMb = orphanNodes.reduce((acc, n) => acc + n.sizeMb, 0);
  const collectedMb = collectedNodes.reduce((acc, n) => acc + n.sizeMb, 0);
  const freedMb = gcRan ? Math.max(collectedMb, linuxState.nix?.lastFreedMb ?? 0) : 0;

  return {
    nodes,
    edges,
    liveCount,
    orphanCount: orphanNodes.length,
    collectedCount: collectedNodes.length,
    reclaimableMb,
    freedMb,
    activeRoots,
  };
}

// ============================================================================
// 6. NixOS Atomic Generation Switch (m6-02-nixos-generations)
// ============================================================================

export interface NixosGenSlot {
  id: number;
  label: string;
  kernel: string;
  storePath: string;
  active: boolean;
}

export interface NixosSwitchResult {
  generations: NixosGenSlot[];
  activeIndex: number;
  activeGen: NixosGenSlot;
  pointerX: number;
  atomicOp: string;
  bootEntries: string[];
  powerCutTest: boolean;
  powerCutOutcome: {
    partialWrites: 0;
    systemBootable: true;
    landedGenId: number;
    summary: string;
  };
}

export function computeNixosSwitchModel(
  selectedGenIndex: number,
  powerCutTest: boolean,
  linuxState: LinuxState,
): NixosSwitchResult {
  const sysGens = linuxState.nix?.systemGenerations;
  const fallback: NixosGenSlot[] = [
    {
      id: 41,
      label: 'Base Server (kernel 6.6.58)',
      kernel: '6.6.58',
      storePath: '/nix/store/1a2b-nixos-system-24.11-41',
      active: false,
    },
    {
      id: 42,
      label: 'Nginx + TLS (kernel 6.6.63)',
      kernel: '6.6.63',
      storePath: '/nix/store/4c5d-nixos-system-24.11-42',
      active: false,
    },
    {
      id: 43,
      label: 'Postgres + Metrics (kernel 6.6.67)',
      kernel: '6.6.67',
      storePath: '/nix/store/8e9f-nixos-system-24.11-43',
      active: false,
    },
  ];

  const sourceList: NixosGenSlot[] =
    sysGens && sysGens.length >= 2
      ? sysGens.slice(-3).map((g) => ({
          id: g.id,
          label: g.label,
          kernel: g.kernel ?? '6.6.67',
          storePath: g.storePath,
          active: false,
        }))
      : fallback;

  const clampedIdx = Math.max(0, Math.min(sourceList.length - 1, Math.round(selectedGenIndex)));
  const generations = sourceList.map((g, i) => ({ ...g, active: i === clampedIdx }));
  const activeGen = generations[clampedIdx];
  // Centers across 3 isometric slots in 720px SVG canvas: x = 144, 360, 576
  const slotCenters = [144, 360, 576];
  const pointerX = slotCenters[clampedIdx] ?? 360;

  const landedGenId = powerCutTest ? generations[Math.max(0, clampedIdx - 1)].id : activeGen.id;

  return {
    generations,
    activeIndex: clampedIdx,
    activeGen,
    pointerX,
    atomicOp: `rename("/run/current-system.tmp", "/run/current-system") -> Gen #${activeGen.id}`,
    bootEntries: generations.map(
      (g) => `NixOS Gen #${g.id} (Linux ${g.kernel})${g.active ? ' [DEFAULT]' : ''}`,
    ),
    powerCutTest,
    powerCutOutcome: {
      partialWrites: 0,
      systemBootable: true,
      landedGenId,
      summary: powerCutTest
        ? `Power cut simulated mid-switch: rename(2) atomic -> clean boot into Gen #${landedGenId} (0 partial writes).`
        : `Normal atomic switch complete -> /run/current-system points to Gen #${activeGen.id}.`,
    },
  };
}

// ============================================================================
// 7. Sandboxed stdenv 6 Phases & FOD Hash Gate (m10-01, m10-02)
// ============================================================================

export interface StdenvPhaseInfo {
  index: number;
  name: string;
  status: 'pending' | 'active' | 'done' | 'blocked';
}

export interface StdenvFodResult {
  requestedPhase: number;
  effectivePhase: number;
  fodMode: 'fake-hash' | 'real-hash';
  haltedAtFod: boolean;
  hashGate: 'MISMATCH' | 'VERIFIED';
  sandboxNetwork: 'FOD-OPEN' | 'BLOCKED';
  resultLinked: boolean;
  specifiedHash: string;
  gotHash: string;
  phases: StdenvPhaseInfo[];
}

export function computeStdenvFodModel(
  phaseIndex: number,
  fodMode: 'fake-hash' | 'real-hash',
  linuxState: LinuxState,
): StdenvFodResult {
  const clampedReq = Math.max(0, Math.min(6, Math.round(phaseIndex)));
  const lastErr =
    linuxState.history.length > 0 ? linuxState.history[linuxState.history.length - 1]?.error : null;
  const termFodMismatch = Boolean(lastErr && lastErr.includes('hash mismatch'));

  const effectiveMode: 'fake-hash' | 'real-hash' = termFodMismatch ? 'fake-hash' : fodMode;
  const haltedAtFod = effectiveMode === 'fake-hash';
  const effectivePhase = haltedAtFod ? 0 : clampedReq;

  const phaseNames = [
    'fetchFromGitHub (FOD)',
    'unpackPhase',
    'patchPhase',
    'configurePhase',
    'buildPhase',
    'checkPhase',
    'install & fixupPhase',
  ];

  const phases: StdenvPhaseInfo[] = phaseNames.map((name, i) => {
    let status: StdenvPhaseInfo['status'] = 'pending';
    if (haltedAtFod) {
      status = i === 0 ? 'blocked' : 'pending';
    } else if (i < effectivePhase) {
      status = 'done';
    } else if (i === effectivePhase) {
      status = effectivePhase === 6 ? 'done' : 'active';
    }
    return { index: i, name, status };
  });

  const symlinks = Object.keys(linuxState.nix?.symlinks ?? {});
  const termResultLinked = symlinks.some((k) => k.endsWith('/result')) && !haltedAtFod;

  return {
    requestedPhase: clampedReq,
    effectivePhase,
    fodMode: effectiveMode,
    haltedAtFod,
    hashGate: haltedAtFod ? 'MISMATCH' : 'VERIFIED',
    sandboxNetwork: effectivePhase === 0 ? 'FOD-OPEN' : 'BLOCKED',
    resultLinked: (!haltedAtFod && effectivePhase === 6) || termResultLinked,
    specifiedHash: haltedAtFod
      ? 'sha256-AAAA...AAAA (lib.fakeHash)'
      : 'sha256-mG9vN2xQ8rT1wK4zB7cP3y...',
    gotHash: 'sha256-mG9vN2xQ8rT1wK4zB7cP3y...',
    phases,
  };
}

// ============================================================================
// 8. Packet Flow, Kernel Routing & nftables Firewall (m8-05, m9-01)
// ============================================================================

export type ProbePort = 22 | 80 | 8080 | 9090;

export interface PacketStage {
  id: string;
  label: string;
  detail: string;
  status: 'pass' | 'drop' | 'info';
}

export interface PacketFirewallResult {
  probePort: ProbePort;
  netnsActive: boolean;
  verdict: 'ACCEPT' | 'DROP';
  matchedRule: string;
  routeHop: string;
  nftRuleLine: string;
  counters: { accepted: number; dropped: number };
  stages: PacketStage[];
  activeNetnsNames: string[];
}

export function computePacketFirewallModel(
  probePort: ProbePort,
  netnsActive: boolean,
  linuxState: LinuxState,
): PacketFirewallResult {
  const rules = linuxState.ops?.firewallRules ?? [
    { port: 22, proto: 'tcp' as const, action: 'allow' as const, comment: 'OpenSSH' },
    { port: 80, proto: 'tcp' as const, action: 'allow' as const, comment: 'Nginx HTTP' },
    { port: 9090, proto: 'tcp' as const, action: 'deny' as const, comment: 'metrics internal' },
  ];

  const routes = linuxState.ops?.routes ?? [
    { dst: 'default', via: '10.0.2.2', dev: 'eth0', metric: 100 },
    { dst: '10.0.2.0/24', dev: 'eth0', src: '10.0.2.15' },
  ];

  const netnsList = linuxState.ops?.netNamespaces ?? ['default'];
  const termCreatedNetns = netnsList.length > 1;
  const effectiveNetns = netnsActive || termCreatedNetns;

  const matched = rules.find((r) => r.port === probePort && r.proto === 'tcp');
  const verdict: 'ACCEPT' | 'DROP' = matched?.action === 'allow' ? 'ACCEPT' : 'DROP';

  const defaultRoute = routes.find((r) => r.dst === 'default') ?? routes[0];
  const routeHop = effectiveNetns
    ? `veth0 <-> netns:${netnsList[1] ?? 'sandbox'} (10.200.1.2)`
    : `${defaultRoute.dev} via ${defaultRoute.via ?? defaultRoute.src ?? 'direct'} (LPM)`;

  const matchedRule = matched
    ? `${matched.port}/${matched.proto} ${matched.action.toUpperCase()} (${matched.comment ?? 'policy'})`
    : `${probePort}/tcp DROP (default input policy)`;

  const nftRuleLine = matched
    ? `tcp dport ${matched.port} ${matched.action === 'allow' ? 'accept' : 'drop'} # ${matched.comment ?? ''}`
    : `tcp dport ${probePort} drop # implicit policy drop`;

  const stages: PacketStage[] = [
    {
      id: 'nic',
      label: '1. Ingress NIC',
      detail: `eth0 DST=10.0.2.15:${probePort}`,
      status: 'pass',
    },
    {
      id: 'route',
      label: '2. Kernel Route / LPM',
      detail: routeHop,
      status: 'pass',
    },
    {
      id: 'netns',
      label: '3. netns Bridge',
      detail: effectiveNetns ? `Isolated stack (${netnsList[1] ?? 'sandbox'})` : 'Root host network stack',
      status: 'info',
    },
    {
      id: 'nft',
      label: '4. nftables (chain input)',
      detail: nftRuleLine,
      status: verdict === 'ACCEPT' ? 'pass' : 'drop',
    },
  ];

  const accepted = rules.filter((r) => r.action === 'allow').length * 142 + (verdict === 'ACCEPT' ? 1 : 0);
  const dropped = rules.filter((r) => r.action === 'deny').length * 38 + (verdict === 'DROP' ? 1 : 0);

  return {
    probePort,
    netnsActive: effectiveNetns,
    verdict,
    matchedRule,
    routeHop,
    nftRuleLine,
    counters: { accepted, dropped },
    stages,
    activeNetnsNames: netnsList,
  };
}

// ============================================================================
// 9. Syscall Boundary & strace ENOENT Triage (m9-05-strace-missing-config)
// ============================================================================

export interface SyscallEvent {
  idx: number;
  call: string;
  retval: string;
  space: 'user' | 'kernel';
  failed: boolean;
}

export interface StraceBoundaryResult {
  effectiveFixed: boolean;
  activeStep: number;
  boundaryCrossed: boolean;
  returnCode: number;
  errnoLabel: 'ENOENT' | 'OK';
  syscalls: SyscallEvent[];
  diagnosis: string;
}

export function computeStraceBoundaryModel(
  stepIndex: number,
  configFixed: boolean,
  linuxState: LinuxState,
): StraceBoundaryResult {
  const diskHasConf = Boolean(getNode(linuxState.root, '/etc/zoo-worker.conf'));
  const effectiveFixed = configFixed || diskHasConf;
  const activeStep = Math.max(0, Math.min(4, Math.round(stepIndex)));

  const syscalls: SyscallEvent[] = effectiveFixed
    ? [
        {
          idx: 0,
          call: 'execve("/usr/local/bin/zoo-worker", ...)',
          retval: '= 0',
          space: 'user',
          failed: false,
        },
        {
          idx: 1,
          call: 'openat(AT_FDCWD, "/etc/zoo-worker.conf", O_RDONLY)',
          retval: '= 3 (fd=3 OK)',
          space: 'kernel',
          failed: false,
        },
        {
          idx: 2,
          call: 'read(3, "MODE=production\\n", 4096)',
          retval: '= 16',
          space: 'kernel',
          failed: false,
        },
        {
          idx: 3,
          call: 'write(1, "zoo-worker ready\\n", 17)',
          retval: '= 17',
          space: 'kernel',
          failed: false,
        },
        {
          idx: 4,
          call: 'exit_group(0)',
          retval: '+++ exited with 0 +++',
          space: 'user',
          failed: false,
        },
      ]
    : [
        {
          idx: 0,
          call: 'execve("/usr/local/bin/zoo-worker", ...)',
          retval: '= 0',
          space: 'user',
          failed: false,
        },
        {
          idx: 1,
          call: 'openat(AT_FDCWD, "/etc/zoo-worker.conf", O_RDONLY)',
          retval: '= -1 ENOENT',
          space: 'kernel',
          failed: true,
        },
        {
          idx: 2,
          call: 'write(2, "FATAL: missing /etc/zoo-worker.conf\\n")',
          retval: '= 36',
          space: 'kernel',
          failed: true,
        },
        {
          idx: 3,
          call: 'close(-1) [skipped]',
          retval: '-- aborted --',
          space: 'user',
          failed: true,
        },
        {
          idx: 4,
          call: 'exit_group(1)',
          retval: '+++ exited with 1 +++',
          space: 'user',
          failed: true,
        },
      ];

  const currentEvt = syscalls[activeStep];
  return {
    effectiveFixed,
    activeStep,
    boundaryCrossed: currentEvt?.space === 'kernel',
    returnCode: effectiveFixed ? 0 : 1,
    errnoLabel: effectiveFixed ? 'OK' : 'ENOENT',
    syscalls,
    diagnosis: effectiveFixed
      ? 'VFS found /etc/zoo-worker.conf (fd=3) -> process initialized cleanly (exit 0).'
      : 'Silent crash decoded at VFS trap: openat("/etc/zoo-worker.conf") = -1 ENOENT -> exit_group(1).',
  };
}

// ============================================================================
// 10. Bare-Metal Disko, sops-nix & Impermanence Cutaway (m10-06)
// ============================================================================

export interface DiskoPartition {
  id: string;
  label: string;
  fsType: string;
  mount: string;
  behavior: 'boot' | 'ephemeral' | 'immutable' | 'persist' | 'ram';
  wipedOnBoot: boolean;
}

export interface ImpermanenceFile {
  path: string;
  layer: string;
  status: 'kept' | 'wiped' | 'sealed' | 'decrypted';
}

export interface DiskoImpermanenceResult {
  rebooted: boolean;
  persistEnabled: boolean;
  sopsUnlocked: boolean;
  partitions: DiskoPartition[];
  files: ImpermanenceFile[];
  wipedCount: number;
  persistedCount: number;
  secretStatus: 'DECRYPTED_IN_RAM' | 'LOCKED_AGE';
  rebootSummary: string;
}

export function computeDiskoImpermanenceModel(
  rebooted: boolean,
  persistEnabled: boolean,
  sopsUnlocked: boolean,
  _linuxState: LinuxState,
): DiskoImpermanenceResult {
  const partitions: DiskoPartition[] = [
    { id: 'esp', label: 'p1: ESP', fsType: 'vfat', mount: '/boot', behavior: 'boot', wipedOnBoot: false },
    { id: 'root', label: 'p2: @root', fsType: 'tmpfs / Btrfs subvol', mount: '/', behavior: 'ephemeral', wipedOnBoot: true },
    { id: 'nix', label: 'p3: @nix', fsType: 'Btrfs zstd', mount: '/nix', behavior: 'immutable', wipedOnBoot: false },
    { id: 'persist', label: 'p4: @persist', fsType: 'Btrfs state', mount: '/persist', behavior: 'persist', wipedOnBoot: false },
    { id: 'secrets', label: 'RAM tmpfs', fsType: 'sops-nix', mount: '/run/secrets', behavior: 'ram', wipedOnBoot: true },
  ];

  const files: ImpermanenceFile[] = [
    {
      path: '/tmp/scratch.txt',
      layer: '@root (ephemeral)',
      status: rebooted ? 'wiped' : 'kept',
    },
    {
      path: '/etc/machine-id',
      layer: persistEnabled ? 'bind -> /persist/etc' : '@root (unpersisted)',
      status: !rebooted ? 'kept' : persistEnabled ? 'kept' : 'wiped',
    },
    {
      path: '/nix/store/a8c-nginx',
      layer: '@nix (store)',
      status: 'kept',
    },
    {
      path: '/run/secrets/db_pass',
      layer: 'sops-nix RAM tmpfs',
      status: sopsUnlocked ? 'decrypted' : 'sealed',
    },
  ];

  const wipedCount = files.filter((f) => f.status === 'wiped').length;
  const persistedCount = files.filter((f) => f.status === 'kept' || f.status === 'decrypted').length;
  const secretStatus = sopsUnlocked ? 'DECRYPTED_IN_RAM' : 'LOCKED_AGE';

  const rebootSummary = rebooted
    ? `Reboot completed: @root rolled back to clean empty slate (${wipedCount} untracked file(s) wiped); /nix + ${persistEnabled ? '/persist ' : ''}intact.`
    : `System running live: @root is ephemeral; bind-mounts in /persist and encrypted sops secrets stay isolated.`;

  return {
    rebooted,
    persistEnabled,
    sopsUnlocked,
    partitions,
    files,
    wipedCount,
    persistedCount,
    secretStatus,
    rebootSummary,
  };
}
