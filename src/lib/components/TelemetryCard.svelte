<script lang="ts">
  import type { DiagramKind } from '../curriculum/types';
  import type { LinuxState } from '../linux/types';
  import { formatOctal, formatPermissions, getNode } from '../linux/vfs';
  import { appStore } from '../state/store.svelte';

  interface Props {
    kind: DiagramKind;
    linuxState: LinuxState;
    targetPermPath?: string;
  }

  let { kind, linuxState, targetPermPath = '/home/zoo/animals/lion' }: Props = $props();

  const cwdNode = $derived(getNode(linuxState.root, linuxState.cwd));
  const cwdItems = $derived(Object.values(cwdNode?.children ?? {}).filter((n) => !n.name.startsWith('.')));
  const dirCount = $derived(cwdItems.filter((n) => n.kind === 'dir').length);
  const fileCount = $derived(cwdItems.filter((n) => n.kind === 'file').length);

  const permPath = $derived(
    linuxState.lastAction.type === 'chmod' && linuxState.lastAction.targetPaths?.[0]
      ? linuxState.lastAction.targetPaths[0]
      : targetPermPath,
  );
  const permNode = $derived(getNode(linuxState.root, permPath));
  const isNixKind = $derived(
    kind === 'nix-store' || kind === 'nix-flake' || kind === 'nix-generations',
  );
  const storeCount = $derived(Object.keys(linuxState.nix?.store ?? {}).length);
</script>

<section class="telemetry card" aria-label={appStore.locale === 'vi' ? 'Trạng thái hệ thống trực tiếp' : 'Live telemetry'}>
  <div class="tele-head">
    <span class="tele-title">
      {kind === 'permissions'
        ? appStore.locale === 'vi' ? 'Bảng phân quyền' : 'Permission bits'
        : kind === 'spooler'
          ? appStore.locale === 'vi' ? 'Hàng đợi máy in' : 'Spooler queues'
          : kind === 'disk'
            ? appStore.locale === 'vi' ? 'Dung lượng mount' : 'Mounted disks'
            : kind === 'process-pipe'
              ? appStore.locale === 'vi' ? 'Tiến trình & Pipe' : 'Processes & Pipe'
              : kind === 'nix-store'
                ? appStore.locale === 'vi' ? 'Kho /nix/store & Shell' : '/nix/store & Shell'
                : kind === 'nix-flake'
                  ? appStore.locale === 'vi' ? 'Trạng thái Flake & DevShell' : 'Flake & DevShell'
                  : kind === 'nix-generations'
                    ? appStore.locale === 'vi' ? 'Generations & Symlink' : 'Generations & Symlink'
                    : appStore.locale === 'vi' ? 'Trạng thái cây thư mục' : 'Directory telemetry'}
    </span>
    <span class="mono tele-badge">
      {linuxState.lastAction.type === 'none'
        ? appStore.locale === 'vi' ? 'SẴN SÀNG' : 'READY'
        : linuxState.lastAction.type.toUpperCase()}
    </span>
  </div>

  {#if kind === 'permissions' && permNode}
    <div class="tele-grid mono">
      <div class="tele-pill">
        <span class="k">{appStore.locale === 'vi' ? 'Quyền' : 'Mode'}</span>
        <span class="v">{formatPermissions(permNode)}</span>
      </div>
      <div class="tele-pill highlight">
        <span class="k">{appStore.locale === 'vi' ? 'Bát phân' : 'Octal'}</span>
        <span class="v">{formatOctal(permNode.mode)}</span>
      </div>
      <div class="tele-pill">
        <span class="k">{appStore.locale === 'vi' ? 'Chủ sở hữu' : 'Owner'}</span>
        <span class="v">{permNode.owner}:{permNode.group}</span>
      </div>
    </div>
  {:else if kind === 'spooler'}
    <div class="tele-list mono">
      <div class="tele-row">
        <span>lp</span>
        <span>{linuxState.printQueues.lp?.length ?? 0} {appStore.locale === 'vi' ? 'việc' : 'jobs'}</span>
      </div>
      <div class="tele-row">
        <span>laser</span>
        <span>{linuxState.printQueues.laser?.length ?? 0} {appStore.locale === 'vi' ? 'việc' : 'jobs'}</span>
      </div>
    </div>
  {:else if kind === 'disk'}
    <div class="tele-list mono">
      {#each linuxState.disks as d (d.mount)}
        {@const pct = Math.round((d.usedKb / d.sizeKb) * 100)}
        <div class="tele-row">
          <span>{d.mount}</span>
          <span class:hot={pct >= 80}>{pct}% {appStore.locale === 'vi' ? 'đã dùng' : 'used'}</span>
        </div>
      {/each}
    </div>
  {:else if kind === 'process-pipe'}
    <div class="tele-grid mono">
      <div class="tele-pill">
        <span class="k">{appStore.locale === 'vi' ? 'Tiến trình' : 'Active PIDs'}</span>
        <span class="v">{linuxState.processes.length}</span>
      </div>
      <div class="tele-pill highlight">
        <span class="k">{appStore.locale === 'vi' ? 'CPU cao' : 'High CPU'}</span>
        <span class="v">
          {linuxState.processes.find((p) => p.cpu > 50)?.pid ?? (appStore.locale === 'vi' ? 'Không có' : 'None')}
        </span>
      </div>
    </div>
  {:else if isNixKind && linuxState.nix}
    <div class="tele-grid mono">
      <div class="tele-pill">
        <span class="k">{appStore.locale === 'vi' ? 'Nền tảng' : 'Platform'}</span>
        <span class="v">{linuxState.nix.platform}</span>
      </div>
      <div class="tele-pill">
        <span class="k">/nix/store</span>
        <span class="v">{storeCount} {appStore.locale === 'vi' ? 'gói' : 'pkgs'}</span>
      </div>
      <div class="tele-pill highlight">
        <span class="k">{kind === 'nix-generations' ? (appStore.locale === 'vi' ? 'Phiên bản' : 'Active Gen') : 'DevShell'}</span>
        <span class="v">
          {kind === 'nix-generations'
            ? `#${linuxState.nix.activeSystemGen} (HM #${linuxState.nix.activeHomeGen})`
            : linuxState.nix.activeDevShell.length > 0
              ? linuxState.nix.activeDevShell.join(', ')
              : linuxState.nix.ephemeralShellPkgs.length > 0
                ? linuxState.nix.ephemeralShellPkgs.join(', ')
                : appStore.locale === 'vi' ? 'chưa kích hoạt' : 'inactive'}
        </span>
      </div>
    </div>
  {:else}
    <div class="tele-grid mono">
      <div class="tele-pill">
        <span class="k">cwd</span>
        <span class="v">{linuxState.cwd}</span>
      </div>
      <div class="tele-pill">
        <span class="k">{appStore.locale === 'vi' ? 'Thư mục' : 'Dirs'}</span>
        <span class="v">{dirCount}</span>
      </div>
      <div class="tele-pill">
        <span class="k">{appStore.locale === 'vi' ? 'Tập tin' : 'Files'}</span>
        <span class="v">{fileCount}</span>
      </div>
      {#if linuxState.lastAction.matchedPaths?.length}
        <div class="tele-pill highlight">
          <span class="k">{appStore.locale === 'vi' ? 'Khớp mẫu' : 'Matched'}</span>
          <span class="v">{linuxState.lastAction.matchedPaths.length}</span>
        </div>
      {/if}
    </div>
  {/if}
</section>

<style>
  .telemetry {
    padding: 14px 16px;
  }

  .tele-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }

  .tele-title {
    font-size: 0.84rem;
    font-weight: 700;
  }

  .tele-badge {
    font-size: 0.7rem;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 5px;
    background: var(--paper);
    border: 1px solid var(--rule);
    color: var(--soft);
  }

  .tele-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .tele-pill {
    flex: 1 1 92px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 7px 10px;
    border-radius: 8px;
    background: var(--paper);
    border: 1px solid var(--rule);
    font-size: 0.78rem;
  }

  .tele-pill:first-child {
    flex: 2 1 180px;
  }

  .tele-pill.highlight {
    background: var(--accent-tint);
    border-color: var(--accent-tint-strong);
  }

  .tele-pill .k {
    font-size: 0.68rem;
    color: var(--soft);
    text-transform: uppercase;
  }

  .tele-pill .v {
    font-weight: 700;
    color: var(--ink);
    overflow-wrap: anywhere;
  }

  .tele-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 0.8rem;
  }

  .tele-row {
    display: flex;
    justify-content: space-between;
    padding: 5px 9px;
    border-radius: 6px;
    background: var(--paper);
    border: 1px solid var(--rule);
  }

  .hot {
    color: var(--accent);
    font-weight: 700;
  }
</style>
