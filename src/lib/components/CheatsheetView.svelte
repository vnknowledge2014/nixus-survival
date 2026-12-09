<script lang="ts">
  import { CHEATSHEET_ENTRIES } from '../curriculum/cheatsheet';
  import { MODULES } from '../curriculum/meta';
  import { appStore } from '../state/store.svelte';

  const moduleCodeById = new Map(MODULES.map((m) => [m.id, m.code]));

  let filterKind = $state<'all' | 'command' | 'operator'>('all');
  let filterTrack = $state<'all' | 'linux' | 'nix'>('all');
  let query = $state('');

  const filtered = $derived(
    CHEATSHEET_ENTRIES.filter((entry) => {
      if (filterKind !== 'all' && entry.kind !== filterKind) return false;
      if (filterTrack !== 'all' && entry.track !== filterTrack) return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        entry.symbol.toLowerCase().includes(q) ||
        entry.syntax.toLowerCase().includes(q) ||
        appStore.t(entry.summary).toLowerCase().includes(q)
      );
    }),
  );
</script>

<section class="cheatsheet-page">
  <header class="cs-head">
    <div>
      <h1>
        {appStore.locale === 'vi'
          ? `Bảng tra cứu ${CHEATSHEET_ENTRIES.length} lệnh & toán tử Linux / Nix`
          : `Linux & Nix Cheatsheet (${CHEATSHEET_ENTRIES.length} entries)`}
      </h1>
    </div>

    <div class="cs-controls">
      <div class="filter-pills" role="group" aria-label={appStore.locale === 'vi' ? 'Lọc theo mảng kiến thức' : 'Filter by track'}>
        <button type="button" class="pill" class:active={filterTrack === 'all'} onclick={() => (filterTrack = 'all')}>
          {appStore.locale === 'vi' ? 'Cả hai' : 'Both'}
        </button>
        <button type="button" class="pill" class:active={filterTrack === 'linux'} onclick={() => (filterTrack = 'linux')}>
          Linux
        </button>
        <button type="button" class="pill" class:active={filterTrack === 'nix'} onclick={() => (filterTrack = 'nix')}>
          Nix &amp; NixOS
        </button>
      </div>

      <div class="filter-pills" role="group" aria-label={appStore.locale === 'vi' ? 'Lọc theo loại' : 'Filter by type'}>
        <button type="button" class="pill" class:active={filterKind === 'all'} onclick={() => (filterKind = 'all')}>
          {appStore.locale === 'vi' ? 'Tất cả' : 'All'} ({CHEATSHEET_ENTRIES.length})
        </button>
        <button type="button" class="pill" class:active={filterKind === 'command'} onclick={() => (filterKind = 'command')}>
          {appStore.locale === 'vi' ? 'Lệnh' : 'Commands'}
        </button>
        <button type="button" class="pill" class:active={filterKind === 'operator'} onclick={() => (filterKind = 'operator')}>
          {appStore.locale === 'vi' ? 'Toán tử' : 'Operators'}
        </button>
      </div>

      <label for="cs-filter" class="visually-hidden">
        {appStore.locale === 'vi' ? 'Lọc bảng tra cứu' : 'Filter cheatsheet'}
      </label>
      <input
        id="cs-filter"
        type="search"
        class="cs-search"
        bind:value={query}
        placeholder={appStore.locale === 'vi' ? 'Lọc nhanh lệnh...' : 'Filter commands...'}
      />
    </div>
  </header>

  <div class="cs-grid">
    {#each filtered as entry (entry.id)}
      <article class="cs-card card">
        <div class="cs-top">
          <code class="cs-sym">{entry.symbol}</code>
          <span class="cs-mod mono">{moduleCodeById.get(entry.moduleId) ?? `M${entry.moduleId}`} · {entry.kind.toUpperCase()}</span>
        </div>

        <div class="cs-syntax mono">{entry.syntax}</div>
        <p class="cs-summary">{appStore.t(entry.summary)}</p>

        <div class="cs-bottom">
          <code class="cs-ex">{entry.example}</code>
          <div class="cs-links">
            <button
              type="button"
              class="mini-btn"
              onclick={() => appStore.openLesson(entry.lessonId, 0)}
            >
              {appStore.locale === 'vi' ? 'Học bài' : 'Lesson'}
            </button>
            <button
              type="button"
              class="mini-btn accent"
              onclick={() => appStore.openInSandbox(entry.example)}
            >
              {appStore.locale === 'vi' ? 'Thử chạy ▶' : 'Run ▶'}
            </button>
          </div>
        </div>
      </article>
    {/each}
  </div>
</section>

<style>
  .cheatsheet-page {
    max-width: 1120px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .cs-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 14px;
  }

  .cs-head h1 {
    margin: 6px 0 0;
    font-size: clamp(1.35rem, 2.2vw, 1.8rem);
    letter-spacing: -0.02em;
  }

  .cs-controls {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
  }

  .filter-pills {
    display: flex;
    gap: 4px;
    padding: 3px;
    border-radius: 9px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-card);
  }

  .pill {
    border: 0;
    background: transparent;
    padding: 5px 10px;
    border-radius: 6px;
    font-size: 0.82rem;
    font-weight: 600;
    color: var(--muted);
  }

  .pill.active {
    background: var(--accent-btn);
    color: var(--accent-btn-text);
  }

  .cs-search {
    min-block-size: 36px;
    padding: 6px 12px;
    border-radius: 8px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    min-width: 210px;
  }

  .cs-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
    gap: 12px;
  }

  .cs-card {
    padding: 15px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .cs-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .cs-sym {
    font-size: 1.05rem;
    font-weight: 800;
    color: var(--accent);
  }

  .cs-mod {
    font-size: 0.72rem;
    color: var(--soft);
  }

  .cs-syntax {
    font-size: 0.8rem;
    padding: 5px 8px;
    border-radius: 6px;
    background: var(--paper);
    border: 1px solid var(--rule);
    color: var(--ink);
  }

  .cs-summary {
    margin: 0;
    font-size: 0.86rem;
    color: var(--muted);
    flex: 1;
  }

  .cs-bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 4px;
    padding-top: 8px;
    border-top: 1px solid var(--rule);
  }

  .cs-ex {
    font-size: 0.76rem;
    color: var(--soft);
  }

  .cs-links {
    display: flex;
    gap: 6px;
  }

  .mini-btn {
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    font-size: 0.75rem;
    font-weight: 600;
    padding: 4px 9px;
    border-radius: 6px;
  }

  .mini-btn.accent {
    background: var(--accent-tint);
    border-color: var(--accent-tint-strong);
    color: var(--accent);
  }
</style>
