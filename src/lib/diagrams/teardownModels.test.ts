import { describe, expect, it } from 'vitest';
import { createScenario } from '../linux/zooPreset';
import {
  computeDiskoImpermanenceModel,
  computeInodeModel,
  computeNamespacesModel,
  computeNixStoreGcModel,
  computeNixosSwitchModel,
  computeOomModel,
  computePacketFirewallModel,
  computeStdenvFodModel,
  computeStraceBoundaryModel,
  computeUseMethodModel,
} from './teardownModels';

describe('teardownModels pure single-source math & state engines', () => {
  it('computeInodeModel drives inode exhaustion to ENOSPC while data bytes stay low', () => {
    const healthyState = createScenario('default');
    const clean = computeInodeModel(0, healthyState);
    expect(clean.enospc).toBe(false);
    expect(clean.inodePct).toBeLessThan(15);
    expect(clean.dataPct).toBeLessThan(50);

    const flooded = computeInodeModel(60000, healthyState);
    expect(flooded.enospc).toBe(true);
    expect(flooded.inodePct).toBe(100);
    expect(flooded.freeInodes).toBe(0);
    expect(flooded.dataPct).toBeLessThan(40);
    expect(flooded.inodeCells.every((c) => c === 'exhausted')).toBe(true);

    // Exhausted preset responds immediately when /tmp/cache-shards still exists
    const inodeLab = createScenario('linux-storage-inode-lab');
    const labFull = computeInodeModel(0, inodeLab);
    expect(labFull.enospc).toBe(true);
    expect(labFull.inodePct).toBe(100);
  });

  it('computeOomModel transitions cleanly across healthy -> reclaim -> swap -> oom-kill', () => {
    const st = createScenario('linux-perf-trace-lab');
    const healthy = computeOomModel(900, st);
    expect(healthy.pressureState).toBe('healthy');
    expect(healthy.victim).toBeNull();

    const reclaim = computeOomModel(3000, st);
    expect(reclaim.pressureState).toBe('reclaim');
    expect(reclaim.pageCacheMb).toBeLessThan(900);

    const swap = computeOomModel(4300, st);
    expect(swap.pressureState).toBe('swap');
    expect(swap.swapUsedMb).toBeGreaterThan(0);

    const killed = computeOomModel(5200, st);
    expect(killed.pressureState).toBe('oom-kill');
    expect(killed.victim).not.toBeNull();
    expect(killed.victim?.pid).toBe(killed.candidates[0].pid);
    expect(killed.dmesgLine).toContain('Out of memory: Killed process');
  });

  it('computeNamespacesModel maps PID/host/net views deterministically over 1 shared kernel', () => {
    const st = createScenario('linux-perf-trace-lab');
    const allIso = { pid: true, mnt: true, net: true, uts: true, ipc: true, user: true };

    const hostView = computeNamespacesModel('host', allIso, st);
    expect(hostView.effectivePid).toBe('4210');
    expect(hostView.sharedKernelVersion).toContain('1 shared kernel');

    const ctrView = computeNamespacesModel('container', allIso, st);
    expect(ctrView.effectivePid).toBe('1');
    expect(ctrView.effectiveHost).toBe('ctr-app');
    expect(ctrView.isolatedCount).toBe(6);

    const noPidIso = computeNamespacesModel('container', { ...allIso, pid: false }, st);
    expect(noPidIso.effectivePid).toBe('4210');
    expect(noPidIso.effectiveHost).toBe('ctr-app');
  });

  it('computeUseMethodModel isolates bottleneck per scenario and scales with concurrency', () => {
    const st = createScenario('linux-perf-trace-lab');
    const cpuLow = computeUseMethodModel('cpu-bound', 2, st);
    const cpuHigh = computeUseMethodModel('cpu-bound', 14, st);
    expect(cpuHigh.bottleneck).toBe('cpu');
    expect(cpuHigh.cpu.runQueueR).toBeGreaterThan(cpuLow.cpu.runQueueR);
    expect(cpuHigh.cpu.load1).toBeGreaterThan(cpuLow.cpu.load1);

    const disk = computeUseMethodModel('io-bound', 12, st);
    expect(disk.bottleneck).toBe('disk');
    expect(disk.disk.awaitMs).toBeGreaterThan(20);

    const mem = computeUseMethodModel('mem-thrash', 10, st);
    expect(mem.bottleneck).toBe('memory');
    expect(mem.memory.swapInSi).toBeGreaterThan(0);
  });

  it('computeNixStoreGcModel performs BFS reachability from roots and sweeps orphan closures', () => {
    const st = createScenario('nix-eval-repl-lab');
    const upgradedWithOldRoot = computeNixStoreGcModel(
      { upgraded: true, unlinkedOld: false, gcRan: false },
      st,
    );
    const oldWhilePinned = upgradedWithOldRoot.nodes.find((n) => n.id === 'curl-old');
    expect(oldWhilePinned?.status).toBe('root');

    const unlinkedPreGc = computeNixStoreGcModel(
      { upgraded: true, unlinkedOld: true, gcRan: false },
      st,
    );
    expect(unlinkedPreGc.nodes.find((n) => n.id === 'curl-old')?.status).toBe('orphan');
    expect(unlinkedPreGc.nodes.find((n) => n.id === 'openssl-3.0')?.status).toBe('orphan');
    expect(unlinkedPreGc.nodes.find((n) => n.id === 'glibc')?.status).toBe('live');
    expect(unlinkedPreGc.reclaimableMb).toBeGreaterThan(0);

    const afterGc = computeNixStoreGcModel(
      { upgraded: true, unlinkedOld: true, gcRan: true },
      st,
    );
    expect(afterGc.orphanCount).toBe(0);
    expect(afterGc.collectedCount).toBeGreaterThanOrEqual(3);
    expect(afterGc.freedMb).toBeGreaterThan(0);
    expect(afterGc.nodes.find((n) => n.id === 'glibc')?.status).toBe('live');
  });

  it('computeNixosSwitchModel preserves atomic generation integrity even on simulated power cut', () => {
    const st = createScenario('nix-module-debug-lab');
    const gen1 = computeNixosSwitchModel(1, false, st);
    expect(gen1.activeGen.active).toBe(true);
    expect(gen1.atomicOp).toContain('rename');

    const powerCut = computeNixosSwitchModel(2, true, st);
    expect(powerCut.powerCutOutcome.partialWrites).toBe(0);
    expect(powerCut.powerCutOutcome.systemBootable).toBe(true);
    expect(powerCut.powerCutOutcome.landedGenId).toBe(powerCut.generations[1].id);
  });

  it('computeStdenvFodModel halts at phase 0 on FOD mismatch and blocks sandbox network on phases 1..6', () => {
    const st = createScenario('nix-derivation-lab');
    const mismatch = computeStdenvFodModel(5, 'fake-hash', st);
    expect(mismatch.haltedAtFod).toBe(true);
    expect(mismatch.effectivePhase).toBe(0);
    expect(mismatch.hashGate).toBe('MISMATCH');
    expect(mismatch.resultLinked).toBe(false);

    const buildPhase = computeStdenvFodModel(4, 'real-hash', st);
    expect(buildPhase.haltedAtFod).toBe(false);
    expect(buildPhase.hashGate).toBe('VERIFIED');
    expect(buildPhase.sandboxNetwork).toBe('BLOCKED');
    expect(buildPhase.resultLinked).toBe(false);

    const installed = computeStdenvFodModel(6, 'real-hash', st);
    expect(installed.resultLinked).toBe(true);
    expect(installed.sandboxNetwork).toBe('BLOCKED');
  });

  it('computePacketFirewallModel traces routing, netns isolation, and nftables verdicts', () => {
    const st = createScenario('linux-netns-firewall-lab');
    const ssh = computePacketFirewallModel(22, false, st);
    expect(ssh.verdict).toBe('ACCEPT');
    expect(ssh.nftRuleLine).toContain('accept');

    const metrics = computePacketFirewallModel(9090, true, st);
    expect(metrics.verdict).toBe('DROP');
    expect(metrics.netnsActive).toBe(true);
    expect(metrics.routeHop).toContain('veth0');

    const unallowedApi = computePacketFirewallModel(8080, false, st);
    expect(unallowedApi.verdict).toBe('DROP');
  });

  it('computeStraceBoundaryModel surfaces ENOENT at openat until /etc/zoo-worker.conf exists', () => {
    const st = createScenario('linux-perf-trace-lab');
    const broken = computeStraceBoundaryModel(1, false, st);
    expect(broken.errnoLabel).toBe('ENOENT');
    expect(broken.returnCode).toBe(1);
    expect(broken.boundaryCrossed).toBe(true);
    expect(broken.syscalls[1].failed).toBe(true);

    const fixed = computeStraceBoundaryModel(1, true, st);
    expect(fixed.errnoLabel).toBe('OK');
    expect(fixed.returnCode).toBe(0);
    expect(fixed.syscalls[1].retval).toContain('fd=3');
  });

  it('computeDiskoImpermanenceModel wipes ephemeral @root while keeping /nix, /persist & RAM sops secrets', () => {
    const st = createScenario('nix-module-debug-lab');
    const rebootedWithPersist = computeDiskoImpermanenceModel(true, true, true, st);
    expect(rebootedWithPersist.wipedCount).toBe(1);
    expect(rebootedWithPersist.files.find((f) => f.path === '/tmp/scratch.txt')?.status).toBe('wiped');
    expect(rebootedWithPersist.files.find((f) => f.path === '/etc/machine-id')?.status).toBe('kept');
    expect(rebootedWithPersist.files.find((f) => f.path === '/run/secrets/db_pass')?.status).toBe('decrypted');

    const rebootedWithoutPersist = computeDiskoImpermanenceModel(true, false, false, st);
    expect(rebootedWithoutPersist.wipedCount).toBe(2);
    expect(rebootedWithoutPersist.files.find((f) => f.path === '/etc/machine-id')?.status).toBe('wiped');
    expect(rebootedWithoutPersist.files.find((f) => f.path === '/run/secrets/db_pass')?.status).toBe('sealed');
  });
});
