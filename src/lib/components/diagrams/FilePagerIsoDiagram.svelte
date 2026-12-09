<script lang="ts">
  import type { LinuxState } from '../../linux/types';
  import { getNode } from '../../linux/vfs';
  import { buildIsoBox, clipLabel } from '../../diagrams/iso';
  import { appStore } from '../../state/store.svelte';

  interface Props {
    linuxState: LinuxState;
    lessonId: string;
    pagerFile?: string;
  }

  let { linuxState, lessonId, pagerFile = '/home/zoo/notes.txt' }: Props = $props();

  const mode = $derived.by(() => {
    const act = linuxState.lastAction.type;
    if (act === 'man' || lessonId.includes('man')) return 'man';
    if (act === 'finger' || lessonId.includes('finger')) return 'finger';
    if (act === 'groups' || lessonId.includes('groups')) return 'groups';
    return 'pager';
  });

  const activeFile = $derived(linuxState.lastAction.targetPaths?.[0] ?? pagerFile);
  const fileNode = $derived(getNode(linuxState.root, activeFile));
  const lines = $derived.by(() => {
    if (mode === 'man' && linuxState.history.length > 0) {
      const last = linuxState.history[linuxState.history.length - 1];
      if (last.command.startsWith('man') && last.output) {
        return last.output.split('\n').slice(0, 7);
      }
    }
    if ((mode === 'finger' || mode === 'groups') && linuxState.history.length > 0) {
      const last = linuxState.history[linuxState.history.length - 1];
      if ((last.command.startsWith('finger') || last.command.startsWith('groups')) && last.output) {
        return last.output.split('\n').slice(0, 7);
      }
    }
    return (fileNode?.content ?? 'No lines loaded yet.').split('\n').filter(Boolean).slice(0, 7);
  });

  const sheetBack = buildIsoBox(0.3, 0.3, 0, 5.2, 4.0, 0.25, 360, 145, 34, 17, 18);
  const sheetTop = buildIsoBox(0.15, 0.15, 0.45, 5.2, 4.0, 0.28, 360, 145, 34, 17, 18);
</script>

<svg
  viewBox="0 0 720 410"
  class="iso-svg"
  role="img"
  aria-label={appStore.locale === 'vi' ? 'Sơ đồ tài liệu và thông tin hệ thống' : 'Document and system info diagram'}
>
  <title>{mode.toUpperCase()} view</title>

  {#if mode === 'groups'}
    <!-- Identity + Group Badge Stack -->
    {@const user = linuxState.users[linuxState.lastAction.fingerUser ?? 'zoo'] ?? linuxState.users.zoo}
    <g transform="translate(80, 70)">
      <rect x="0" y="0" width="230" height="240" rx="14" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.8" />
      <rect x="0" y="0" width="230" height="44" rx="14" fill="var(--tray-fill)" />
      <text x="20" y="28" class="svg-mono" font-size="14" font-weight="700" fill="var(--tray-ink)">
        USER: {user.username}
      </text>
      <text x="20" y="76" class="svg-sans" font-size="13" font-weight="700" fill="var(--ink)">{user.fullName}</text>
      <text x="20" y="102" class="svg-mono" font-size="12" fill="var(--muted)">uid: {user.uid} · gid: {user.gid}</text>
      <text x="20" y="128" class="svg-mono" font-size="12" fill="var(--muted)">home: {user.home}</text>
      <text x="20" y="154" class="svg-mono" font-size="12" fill="var(--muted)">shell: {user.shell}</text>
    </g>

    {#each user.groups as grp, i (grp)}
      <path d="M 310 170 C 350 170, 355 {115 + i * 74}, 398 {115 + i * 74}" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="4 3" />
      <g transform="translate(400, {88 + i * 74})">
        <rect x="6" y="6" width="236" height="52" rx="10" fill={i === 0 ? 'var(--accent-fill)' : 'var(--cube-side)'} stroke="var(--ink)" stroke-width="1.4" />
        <rect x="0" y="0" width="236" height="52" rx="10" fill={i === 0 ? 'var(--accent-blush)' : 'var(--paper-card)'} stroke="var(--ink)" stroke-width="1.6" />
        <text x="18" y="31" class="svg-mono" font-size="14" font-weight="700" fill="var(--ink)">group: {grp}</text>
      </g>
    {/each}
  {:else}
    <!-- Exploded Axonometric Document Stack -->
    <polygon points={sheetBack.left} fill="var(--cube-front)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round" />
    <polygon points={sheetBack.right} fill="var(--cube-side)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round" />
    <polygon points={sheetBack.top} fill="var(--paper-card)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round" />

    <polygon points={sheetTop.left} fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={sheetTop.right} fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />
    <polygon points={sheetTop.top} fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" />

    <!-- Foreground readable viewport sheet -->
    <g transform="translate(96, 52)">
      <rect x="0" y="0" width="528" height="290" rx="12" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.8" />
      <rect x="0" y="0" width="528" height="38" rx="12" fill="var(--tray-fill)" />
      <text x="16" y="24" class="svg-mono" font-size="12.5" font-weight="700" fill="var(--tray-ink)">
        {mode === 'man'
          ? `MANUAL PAGE: ${linuxState.lastAction.manTopic ?? 'man'}`
          : mode === 'finger'
            ? `USER RECORD: ${linuxState.lastAction.fingerUser ?? 'system'}`
            : `FILE BUFFER: ${activeFile}`}
      </text>
      <rect x="444" y="8" width="70" height="22" rx="5" fill="var(--accent-fill)" />
      <text x="479" y="23" text-anchor="middle" class="svg-mono" font-size="11" font-weight="700" fill="#1F1F1F">
        {mode.toUpperCase()}
      </text>

      {#each lines as line, idx (idx)}
        <text x="18" y={70 + idx * 30} class="svg-mono" font-size="12.5" fill={idx === 0 ? 'var(--accent)' : 'var(--ink)'}>
          {clipLabel(line, 58)}
        </text>
      {/each}
    </g>
  {/if}
</svg>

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
