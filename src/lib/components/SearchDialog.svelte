<script lang="ts">
  import { onMount } from 'svelte';
  import type { CheatsheetEntry, LinuxResourceEntry, NixResourceEntry } from '../curriculum/types';
  import { LESSON_INDEX, MODULES, QUIZ_INDEX } from '../curriculum/meta';
  import { appStore } from '../state/store.svelte';

  const moduleCodeById = new Map(MODULES.map((m) => [m.id, m.code]));

  let dialogEl: HTMLDialogElement | null = null;
  let searchInputEl: HTMLInputElement | null = null;
  let query = $state('');
  let cheatsheetEntries = $state<CheatsheetEntry[]>([]);
  let linuxResources = $state<LinuxResourceEntry[]>([]);
  let nixResources = $state<NixResourceEntry[]>([]);

  interface SearchItem {
    id: string;
    kind: 'lesson' | 'quiz' | 'command' | 'linux' | 'nix';
    title: string;
    subtitle: string;
    badge: string;
    action: () => void;
  }

  const results = $derived.by<SearchItem[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SearchItem[] = [];

    for (const l of LESSON_INDEX) {
      const title = appStore.t(l.title);
      const cmds = l.commands.join(' ');
      if (!q || title.toLowerCase().includes(q) || cmds.toLowerCase().includes(q)) {
        out.push({
          id: l.id,
          kind: 'lesson',
          title,
          subtitle: cmds,
          badge: moduleCodeById.get(l.moduleId) ?? `M${l.moduleId}`,
          action: () => {
            appStore.openLesson(l.id, 0);
            closeDialog();
          },
        });
      }
    }

    for (const qz of QUIZ_INDEX) {
      const title = appStore.t(qz.title);
      if (!q || title.toLowerCase().includes(q) || 'quiz'.includes(q)) {
        out.push({
          id: qz.id,
          kind: 'quiz',
          title,
          subtitle: appStore.locale === 'vi' ? 'Bài kiểm tra cuối module' : 'Module assessment',
          badge: 'QUIZ',
          action: () => {
            appStore.openQuiz(qz.id);
            closeDialog();
          },
        });
      }
    }

    for (const c of cheatsheetEntries) {
      const sum = appStore.t(c.summary);
      if (
        !q ||
        c.symbol.toLowerCase().includes(q) ||
        c.syntax.toLowerCase().includes(q) ||
        sum.toLowerCase().includes(q)
      ) {
        out.push({
          id: c.id,
          kind: 'command',
          title: `${c.symbol} — ${c.syntax}`,
          subtitle: sum,
          badge: c.kind === 'operator' ? 'OP' : 'CMD',
          action: () => {
            appStore.openLesson(c.lessonId, 0);
            closeDialog();
          },
        });
      }
    }

    for (const r of linuxResources) {
      const sum = appStore.t(r.summary);
      if (
        !q ||
        r.title.toLowerCase().includes(q) ||
        sum.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.format.toLowerCase().includes(q) ||
        r.level.toLowerCase().includes(q)
      ) {
        out.push({
          id: r.id,
          kind: 'linux',
          title: r.title,
          subtitle: `${r.category} · ${r.format}`,
          badge: 'LINUX',
          action: () => {
            if (r.relatedLessonId) {
              appStore.openLesson(r.relatedLessonId, 0);
            } else {
              appStore.setTab('ecosystem');
            }
            closeDialog();
          },
        });
      }
    }

    for (const r of nixResources) {
      const sum = appStore.t(r.summary);
      if (
        !q ||
        r.title.toLowerCase().includes(q) ||
        sum.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.platforms.join(' ').toLowerCase().includes(q)
      ) {
        out.push({
          id: r.id,
          kind: 'nix',
          title: r.title,
          subtitle: `${r.category} · ${r.platforms.join(', ')}`,
          badge: 'NIX',
          action: () => {
            if (r.relatedLessonId) {
              appStore.openLesson(r.relatedLessonId, 0);
            } else {
              appStore.setTab('ecosystem');
            }
            closeDialog();
          },
        });
      }
    }

    return out.slice(0, 16);
  });

  function closeDialog() {
    appStore.searchOpen = false;
    if (dialogEl?.open) {
      dialogEl.close();
    }
  }

  $effect(() => {
    if (!dialogEl) return;
    if (appStore.searchOpen && !dialogEl.open) {
      query = '';
      if (cheatsheetEntries.length === 0) {
        import('../curriculum/cheatsheet').then((m) => {
          cheatsheetEntries = m.CHEATSHEET_ENTRIES;
        });
      }
      if (linuxResources.length === 0) {
        import('../curriculum/linuxResources').then((m) => {
          linuxResources = m.LINUX_RESOURCES;
        });
      }
      if (nixResources.length === 0) {
        import('../curriculum/nixResources').then((m) => {
          nixResources = m.NIX_RESOURCES;
        });
      }
      dialogEl.showModal();
      queueMicrotask(() => searchInputEl?.focus());
    } else if (!appStore.searchOpen && dialogEl.open) {
      dialogEl.close();
    }
  });

  onMount(() => {
    const dlg = dialogEl;
    if (!dlg) return;
    // Mandatory Safari fallback per Modern Web Guidance for <dialog closedby="any">
    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
    const onFallbackClick = (event: MouseEvent) => {
      if (event.target !== dlg) return;
      const rect = dlg.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) {
        closeDialog();
      }
    };
    const onNativeClose = () => {
      appStore.searchOpen = false;
    };

    if (!supportsClosedBy) {
      dlg.addEventListener('click', onFallbackClick);
    }
    dlg.addEventListener('close', onNativeClose);

    return () => {
      if (!supportsClosedBy) {
        dlg.removeEventListener('click', onFallbackClick);
      }
      dlg.removeEventListener('close', onNativeClose);
    };
  });
</script>

<dialog
  bind:this={dialogEl}
  class="search-dialog"
  aria-labelledby="search-dialog-title"
  {...{ closedby: 'any' } as Record<string, string>}
>
  <div class="dialog-shell">
    <div class="dialog-head">
      <h2 id="search-dialog-title" class="visually-hidden">
        {appStore.locale === 'vi' ? 'Tìm kiếm bài học và lệnh Linux' : 'Search Linux lessons and commands'}
      </h2>
      <div class="search-bar">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <label for="global-search-input" class="visually-hidden">
          {appStore.locale === 'vi' ? 'Từ khóa tìm kiếm' : 'Search query'}
        </label>
        <input
          id="global-search-input"
          bind:this={searchInputEl}
          bind:value={query}
          type="text"
          autocomplete="off"
          placeholder={appStore.locale === 'vi'
            ? 'Tìm lệnh (chmod, systemctl, nix flake), bài học hoặc tài nguyên Linux Ops & Nix (SadServers)...'
            : 'Search commands (chmod, systemctl, nix flake), lessons or Linux Ops & Nix resources (SadServers)...'}
        />
        <button
          type="button"
          class="close-btn"
          onclick={closeDialog}
          aria-label={appStore.locale === 'vi' ? 'Esc — Đóng tìm kiếm' : 'Esc — Close search'}
        >
          Esc
        </button>
      </div>
    </div>

    <ul class="result-list">
      {#if results.length === 0}
        <li class="empty-state">
          {appStore.locale === 'vi' ? 'Không tìm thấy kết quả phù hợp.' : 'No matching lessons or commands.'}
        </li>
      {:else}
        {#each results as item (item.id)}
          <li>
            <button type="button" class="result-item" onclick={item.action}>
              <span class="res-badge mono">{item.badge}</span>
              <span class="res-text">
                <span class="res-title">{item.title}</span>
                <span class="res-sub mono">{item.subtitle}</span>
              </span>
              <span class="res-go" aria-hidden="true">↗</span>
            </button>
          </li>
        {/each}
      {/if}
    </ul>
  </div>
</dialog>

<style>
  .search-dialog {
    padding: 0;
    border: 1px solid var(--rule-strong);
    border-radius: var(--radius-lg);
    background: var(--paper-card);
    color: var(--ink);
    width: min(620px, calc(100vw - 24px));
    max-height: min(76vh, 560px);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
    margin: auto;
  }

  .search-dialog::backdrop {
    background: rgba(15, 16, 18, 0.55);
    backdrop-filter: blur(3px);
  }

  .dialog-shell {
    display: flex;
    flex-direction: column;
    max-height: inherit;
  }

  .dialog-head {
    padding: 12px 14px;
    border-bottom: 1px solid var(--rule);
  }

  .search-bar {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .search-bar input {
    flex: 1;
    border: 0;
    background: transparent;
    font-size: 0.96rem;
    outline: none;
    color: var(--ink);
  }

  .close-btn {
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--muted);
    font-family: var(--font-mono);
    font-size: 0.74rem;
    padding: 3px 8px;
    border-radius: 6px;
  }

  .result-list {
    list-style: none;
    margin: 0;
    padding: 8px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .result-item {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 10px;
    border-radius: 9px;
    border: 1px solid transparent;
    background: transparent;
    text-align: left;
  }

  .result-item:hover {
    background: var(--accent-tint);
    border-color: var(--accent-tint-strong);
  }

  .res-badge {
    font-size: 0.72rem;
    font-weight: 700;
    padding: 3px 7px;
    border-radius: 6px;
    background: var(--tray-fill);
    color: var(--tray-ink);
    flex-shrink: 0;
  }

  .res-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  .res-title {
    font-size: 0.88rem;
    font-weight: 700;
    color: var(--ink);
  }

  .res-sub {
    font-size: 0.76rem;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .res-go {
    color: var(--soft);
  }

  .empty-state {
    padding: 24px;
    text-align: center;
    color: var(--muted);
    font-size: 0.9rem;
  }
</style>
