<script lang="ts">
  import { appStore, type AppTab } from '../state/store.svelte';

  const navItems: { id: AppTab; label: { en: string; vi: string } }[] = [
    { id: 'learn', label: { en: 'Learn', vi: 'Bài học' } },
    { id: 'roadmap', label: { en: 'Roadmap', vi: 'Lộ trình' } },
    { id: 'ecosystem', label: { en: 'Ecosystem', vi: 'Hệ sinh thái' } },
    { id: 'sandbox', label: { en: 'Sandbox', vi: 'Thực hành' } },
    { id: 'cheatsheet', label: { en: 'Cheatsheet', vi: 'Tra cứu' } },
    { id: 'progress', label: { en: 'Progress', vi: 'Tiến độ' } },
  ];
</script>

<header class="topbar">
  <div class="topbar-row">
    <div class="topbar-brand-wrap">
      {#if appStore.activeTab === 'learn'}
        <button
          type="button"
          class="icon-btn sidebar-toggle"
          aria-label={appStore.locale === 'vi' ? 'Mở hoặc đóng danh sách bài học' : 'Toggle curriculum sidebar'}
          aria-expanded={appStore.sidebarOpen}
          onclick={() => (appStore.sidebarOpen = !appStore.sidebarOpen)}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      {/if}

      <a
        href="#/lesson/m1-00a-what-is-linux/1"
        class="brand"
        onclick={(e) => {
          e.preventDefault();
          appStore.openLesson('m1-00a-what-is-linux', 0);
        }}
      >
        <svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect width="32" height="32" rx="7" fill="#132029" />
          <polygon points="16,7 25,11.5 16,16 7,11.5" fill="#F6F8F9" stroke="#132029" stroke-width="1.1" />
          <polygon points="7,11.5 16,16 16,23 7,18.5" fill="#DCE4E9" stroke="#132029" stroke-width="1.1" />
          <polygon points="16,16 25,11.5 25,18.5 16,23" fill="#2A96A3" stroke="#132029" stroke-width="1.1" />
        </svg>
        <span class="brand-name">Linux &amp; Nix Lab</span>
      </a>
    </div>

    <nav class="primary-nav" aria-label={appStore.locale === 'vi' ? 'Điều hướng chính' : 'Primary'}>
      {#each navItems as item (item.id)}
        <button
          type="button"
          class="nav-pill"
          class:active={appStore.activeTab === item.id}
          aria-current={appStore.activeTab === item.id ? 'page' : undefined}
          onclick={() => appStore.setTab(item.id)}
        >
          {appStore.t(item.label)}
        </button>
      {/each}
    </nav>

    <div class="topbar-right">
      <button
        type="button"
        class="tutor-trigger"
        class:active={appStore.aiTutorOpen}
        aria-expanded={appStore.aiTutorOpen}
        onclick={() => (appStore.aiTutorOpen = !appStore.aiTutorOpen)}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span>AI Tutor</span>
        <kbd class="kbd-hint tutor-kbd" aria-hidden="true">⌘J</kbd>
      </button>

      <button
        type="button"
        class="search-trigger"
        onclick={() => (appStore.searchOpen = true)}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <span class="search-placeholder">
          {appStore.locale === 'vi' ? 'Tìm lệnh, Linux Ops & Nix...' : 'Search commands, Linux Ops & Nix...'}
        </span>
        <kbd class="kbd-hint" aria-hidden="true">⌘K</kbd>
      </button>

      <button
        type="button"
        class="icon-btn locale-btn"
        onclick={() => appStore.toggleLocale()}
        aria-label={appStore.locale === 'vi' ? 'VI — Đổi ngôn ngữ sang Tiếng Anh' : 'EN — Switch language to Vietnamese'}
      >
        <span class="mono">{appStore.locale.toUpperCase()}</span>
      </button>

      <button
        type="button"
        class="icon-btn theme-btn"
        onclick={() => appStore.toggleTheme()}
        aria-label={appStore.theme === 'dark'
          ? appStore.locale === 'vi'
            ? 'Chuyển sang giao diện sáng'
            : 'Switch to light mode'
          : appStore.locale === 'vi'
            ? 'Chuyển sang giao diện tối'
            : 'Switch to dark mode'}
      >
        {#if appStore.theme === 'dark'}
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
        {:else}
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        {/if}
      </button>
    </div>
  </div>
</header>

<style>
  .topbar {
    position: sticky;
    top: 0;
    z-index: 40;
    background: var(--paper-card);
    border-bottom: 1px solid var(--rule);
    padding: 10px 18px;
    min-height: 58px;
  }

  .topbar-row {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .topbar-brand-wrap,
  .topbar-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .topbar-right {
    margin-left: auto;
  }

  .brand {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    text-decoration: none;
    color: var(--ink);
    font-weight: 700;
    font-size: 1.05rem;
    letter-spacing: -0.02em;
    padding-right: 4px;
    white-space: nowrap;
  }

  .primary-nav {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-left: 6px;
  }

  .nav-pill {
    border: 0;
    border-bottom: 2px solid transparent;
    background: transparent;
    color: var(--muted);
    font-weight: 500;
    font-size: 0.88rem;
    padding: 6px 10px;
    border-radius: 0;
    min-block-size: 38px;
    white-space: nowrap;
    transition: color 140ms ease, border-color 140ms ease;
  }

  .nav-pill:hover {
    color: var(--ink);
  }

  .nav-pill.active {
    color: var(--ink);
    font-weight: 600;
    border-bottom-color: var(--accent);
  }

  .tutor-trigger {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: 36px;
    padding: 5px 12px;
    border-radius: 7px;
    border: 1px solid transparent;
    background: var(--accent-btn);
    color: var(--accent-btn-text);
    font-size: 0.84rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .tutor-trigger:hover,
  .tutor-trigger.active {
    filter: brightness(1.08);
  }

  .tutor-trigger .tutor-kbd {
    background: rgba(8, 34, 40, 0.56);
    border-color: rgba(255, 255, 255, 0.34);
    color: #ffffff;
  }

  .search-trigger {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-block-size: 36px;
    padding: 5px 10px;
    border-radius: 8px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--muted);
    font-size: 0.84rem;
  }

  .search-trigger:hover {
    border-color: var(--accent);
    color: var(--ink);
  }

  .kbd-hint {
    font-size: 0.72rem;
    padding: 1px 5px;
    border-radius: 4px;
    border: 1px solid var(--rule-strong);
    background: var(--paper);
    color: var(--muted);
  }

  .icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: 36px;
    min-block-size: 36px;
    padding: 0 9px;
    border-radius: 8px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.8rem;
    font-weight: 700;
  }

  .icon-btn:hover {
    border-color: var(--accent);
    color: var(--accent);
  }

  @media (min-width: 1200px) {
    .sidebar-toggle {
      display: none;
    }
  }

  @media (max-width: 1080px) {
    .search-placeholder {
      position: absolute !important;
      clip-path: inset(50%) !important;
      overflow: hidden !important;
      width: 1px !important;
      height: 1px !important;
      margin: -1px !important;
      padding: 0 !important;
      white-space: nowrap !important;
    }
    .kbd-hint {
      display: none;
    }
  }

  @media (max-width: 820px) {
    .topbar {
      padding: 8px 12px;
    }
    .topbar-row {
      flex-wrap: wrap;
      gap: 8px;
    }
    .primary-nav {
      order: 3;
      width: 100%;
      margin-left: 0;
      padding-top: 6px;
      border-top: 1px solid var(--rule);
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 4px;
    }
    .nav-pill {
      padding: 6px 4px;
      font-size: 0.78rem;
      text-align: center;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
</style>
