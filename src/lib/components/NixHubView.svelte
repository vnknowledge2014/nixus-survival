<script lang="ts">
  import { LINUX_LEARNING_STAGES, LINUX_RESOURCES } from '../curriculum/linuxResources';
  import {
    ANTI_BURNOUT_RULES,
    LEARNING_STAGES,
    NIX_RESOURCES,
    PLATFORM_MATRIX,
  } from '../curriculum/nixResources';
  import type { LinuxResourceCategory, NixResourceCategory } from '../curriculum/types';
  import { appStore } from '../state/store.svelte';

  let hubTrack = $state<'linux' | 'nix'>('nix');
  let selectedCat = $state<'all' | NixResourceCategory>('all');
  let selectedLinuxCat = $state<'all' | LinuxResourceCategory>('all');
  let selectedLevel = $state<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');
  let search = $state('');
  let copiedId = $state<string | null>(null);

  const linuxCategories: { id: 'all' | LinuxResourceCategory; label: { en: string; vi: string } }[] = [
    { id: 'all', label: { en: 'All', vi: 'Tất cả' } },
    { id: 'foundations', label: { en: 'Foundations', vi: 'Nền tảng' } },
    { id: 'wargames', label: { en: 'Wargames & Debug', vi: 'Giải đố & Sự cố' } },
    { id: 'shell', label: { en: 'Shell & Bash', vi: 'Shell & Bash' } },
    { id: 'tooling', label: { en: 'Dev Tooling', vi: 'Công cụ Dev' } },
    { id: 'sysadmin', label: { en: 'Sysadmin & SRE', vi: 'Quản trị & SRE' } },
    { id: 'network', label: { en: 'Networking', vi: 'Mạng & Socket' } },
    { id: 'performance', label: { en: 'Performance & eBPF', vi: 'Hiệu năng & eBPF' } },
    { id: 'kernel', label: { en: 'OS & Kernel', vi: 'HĐH & Kernel' } },
    { id: 'distro', label: { en: 'Distros & LFS', vi: 'Distro & LFS' } },
    { id: 'reference', label: { en: 'Manuals & Lookups', vi: 'Tra cứu nhanh' } },
  ];

  const filteredLinuxResources = $derived(
    LINUX_RESOURCES.filter((item) => {
      if (selectedLinuxCat !== 'all' && item.category !== selectedLinuxCat) return false;
      if (selectedLevel !== 'all' && item.level !== selectedLevel) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.format.toLowerCase().includes(q) ||
        appStore.t(item.summary).toLowerCase().includes(q) ||
        appStore.t(item.whyItMatters).toLowerCase().includes(q)
      );
    }),
  );

  const categories: { id: 'all' | NixResourceCategory; label: { en: string; vi: string } }[] = [
    { id: 'all', label: { en: 'All', vi: 'Tất cả' } },
    { id: 'core', label: { en: 'Core Nix', vi: 'Nix Cốt lõi' } },
    { id: 'flakes', label: { en: 'Flakes & Dev', vi: 'Flakes & Dev' } },
    { id: 'macos', label: { en: 'macOS', vi: 'macOS' } },
    { id: 'nixos', label: { en: 'NixOS', vi: 'NixOS' } },
    { id: 'linux-distros', label: { en: 'Ubuntu/Arch/WSL', vi: 'Ubuntu/Arch/WSL' } },
    { id: 'tooling', label: { en: 'Tooling', vi: 'Công cụ' } },
    { id: 'community', label: { en: 'Video & Community', vi: 'Video & Cộng đồng' } },
  ];

  const filteredResources = $derived(
    NIX_RESOURCES.filter((item) => {
      if (selectedCat !== 'all' && item.category !== selectedCat) return false;
      if (selectedLevel !== 'all' && item.level !== selectedLevel) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        appStore.t(item.summary).toLowerCase().includes(q) ||
        appStore.t(item.whyItMatters).toLowerCase().includes(q) ||
        item.platforms.join(' ').toLowerCase().includes(q)
      );
    }),
  );

  function tokenizeInlineCode(raw: string): { isCode: boolean; value: string }[] {
    const out: { isCode: boolean; value: string }[] = [];
    const regex = /(`[^`]+`)/g;
    let lastIdx = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(raw)) !== null) {
      if (match.index > lastIdx) {
        out.push({ isCode: false, value: raw.slice(lastIdx, match.index) });
      }
      out.push({ isCode: true, value: match[0].slice(1, -1) });
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < raw.length) {
      out.push({ isCode: false, value: raw.slice(lastIdx) });
    }
    return out;
  }

  async function copyCmd(id: string, cmd: string) {
    try {
      await navigator.clipboard.writeText(cmd);
      copiedId = id;
      setTimeout(() => {
        if (copiedId === id) copiedId = null;
      }, 1800);
    } catch {
      // clipboard unavailable
    }
  }
</script>

{#snippet richInline(raw: string)}
  {#each tokenizeInlineCode(raw) as part, idx (idx)}
    {#if part.isCode}<code class="inline-code mono">{part.value}</code>{:else}{part.value}{/if}
  {/each}
{/snippet}

<section class="hub-page">
  <header class="hub-head">
    <div>
      <h1>
        {appStore.locale === 'vi'
          ? 'Trung tâm Hệ sinh thái Linux, Nix & NixOS'
          : 'Linux, Nix, Flakes, macOS & Distros Hub'}
      </h1>
      <p>
        {appStore.locale === 'vi'
          ? `Tổng hợp đầy đủ ${LINUX_RESOURCES.length + NIX_RESOURCES.length} nguồn học tinh tuyển cho cả Linux (Linux Journey, Bandit, BashGuide, Beej, Brendan Gregg, OSTEP, Kernel Docs, LFS) và Nix/Flakes/macOS/NixOS.`
          : `Unified catalog of ${LINUX_RESOURCES.length + NIX_RESOURCES.length} vetted resources across Linux (fundamentals, wargames, SRE, networking, performance, OSTEP/kernel, distros) and Nix/Flakes/macOS/NixOS.`}
      </p>

      <div class="hub-track-switch" role="group" aria-label={appStore.locale === 'vi' ? 'Chọn nhánh tài nguyên' : 'Select ecosystem track'}>
        <button
          type="button"
          class="track-pill"
          class:active={hubTrack === 'linux'}
          aria-pressed={hubTrack === 'linux'}
          onclick={() => (hubTrack = 'linux')}
        >
          {appStore.locale === 'vi' ? `Linux Thực chiến (${LINUX_RESOURCES.length})` : `Linux Mastery (${LINUX_RESOURCES.length})`}
        </button>
        <button
          type="button"
          class="track-pill"
          class:active={hubTrack === 'nix'}
          aria-pressed={hubTrack === 'nix'}
          onclick={() => (hubTrack = 'nix')}
        >
          {appStore.locale === 'vi' ? `Nix & NixOS (${NIX_RESOURCES.length})` : `Nix & NixOS (${NIX_RESOURCES.length})`}
        </button>
      </div>
    </div>

    <div class="hero-actions">
      <button type="button" class="btn-primary" onclick={() => appStore.setTab('roadmap')}>
        {appStore.locale === 'vi' ? 'Tạo Lộ trình cá nhân' : 'Build Dynamic Roadmap'}
      </button>
      <button
        type="button"
        class="btn-secondary"
        onclick={() =>
          appStore.openAiTutor(
            hubTrack === 'linux'
              ? appStore.locale === 'vi'
                ? '/grill-me Phỏng vấn tôi để thiết kế lộ trình Linux Ops (OverTheWire, Missing Semester, SadServers) kết hợp với Nix phù hợp.'
                : '/grill-me Interview me to design a combined Linux Ops (Bandit, Missing Semester, SadServers) and Nix roadmap.'
              : appStore.locale === 'vi'
                ? '/tech-me Hãy giúp tôi chọn giữa NixOS, Nix trên Ubuntu/Arch, hay macOS nix-darwin phù hợp với nhu cầu của tôi.'
                : '/tech-me Help me decide between NixOS, Nix on Ubuntu/Arch, or macOS nix-darwin for my setup.',
          )}
      >
        {appStore.locale === 'vi' ? 'Hỏi AI Tutor' : 'Ask AI Tutor'}
      </button>
    </div>
  </header>

  {#if hubTrack === 'linux'}
    <section class="stages-section" aria-labelledby="linux-stages-heading">
      <div class="sec-head">
        <h2 id="linux-stages-heading">
          {appStore.locale === 'vi'
            ? `Lộ trình ${LINUX_LEARNING_STAGES.length} chặng làm chủ Linux thực chiến (Foundations → Kernel/OS Craft)`
            : `${LINUX_LEARNING_STAGES.length}-Stage Linux Mastery Progression (Foundations to Kernel Internals)`}
        </h2>
      </div>

      <div class="stages-list card">
        {#each LINUX_LEARNING_STAGES as st (st.stage)}
          <article class="stage-row">
            <div class="stage-meta">
              <span class="stage-code mono">{st.code}</span>
              <span class="stage-time">{appStore.t(st.timeframe)}</span>
            </div>
            <div class="stage-body">
              <h3>{appStore.t(st.title)}</h3>
              <p class="stage-goal">{@render richInline(appStore.t(st.goal))}</p>
              <p class="stage-check">
                <strong>{appStore.locale === 'vi' ? 'Mốc kiểm chứng:' : 'Checkpoint:'}</strong>
                {@render richInline(appStore.t(st.checkpoint))}
              </p>
            </div>
            <div class="stage-action">
              <button
                type="button"
                class="mini-btn accent"
                onclick={() => appStore.openLesson(st.lessonId, 0)}
              >
                {appStore.locale === 'vi' ? 'Mở bài học' : 'Open Lesson'}
              </button>
            </div>
          </article>
        {/each}
      </div>
    </section>

    <section class="resources-section" aria-labelledby="linux-resources-heading">
      <div class="res-toolbar">
        <div>
          <h2 id="linux-resources-heading">
            {appStore.locale === 'vi'
              ? `Thư viện nguồn học Linux chọn lọc (${filteredLinuxResources.length}/${LINUX_RESOURCES.length})`
              : `Curated Linux Directory (${filteredLinuxResources.length}/${LINUX_RESOURCES.length})`}
          </h2>
        </div>

        <div class="res-controls">
          <label for="linux-hub-search" class="visually-hidden">
            {appStore.locale === 'vi' ? 'Tìm kiếm tài liệu Linux' : 'Search Linux resources'}
          </label>
          <input
            id="linux-hub-search"
            type="text"
            class="hub-input"
            bind:value={search}
            placeholder={appStore.locale === 'vi' ? 'Tìm Bandit, SadServers, awk, systemd...' : 'Search Bandit, SadServers, awk, systemd...'}
          />

          <label for="linux-hub-level" class="visually-hidden">
            {appStore.locale === 'vi' ? 'Cấp độ' : 'Level'}
          </label>
          <select id="linux-hub-level" class="hub-select" bind:value={selectedLevel}>
            <option value="all">{appStore.locale === 'vi' ? 'Mọi cấp độ' : 'All levels'}</option>
            <option value="beginner">{appStore.locale === 'vi' ? 'Cơ bản' : 'Beginner'}</option>
            <option value="intermediate">{appStore.locale === 'vi' ? 'Trung cấp' : 'Intermediate'}</option>
            <option value="advanced">{appStore.locale === 'vi' ? 'Nâng cao' : 'Advanced'}</option>
          </select>
        </div>
      </div>

      <div class="cat-pills" role="group" aria-label={appStore.locale === 'vi' ? 'Danh mục tài liệu Linux' : 'Linux resource category'}>
        {#each linuxCategories as cat (cat.id)}
          <button
            type="button"
            class="pill"
            class:active={selectedLinuxCat === cat.id}
            onclick={() => (selectedLinuxCat = cat.id)}
          >
            {appStore.t(cat.label)}
          </button>
        {/each}
      </div>

      <div class="res-grid">
        {#each filteredLinuxResources as res (res.id)}
          <article class="res-card card">
            <div class="res-head">
              <span class="res-badge mono">{res.category} · {res.level}</span>
              {#if res.recommendedOrder}
                <span class="order-badge mono">
                  {appStore.locale === 'vi' ? `Bước #${res.recommendedOrder}` : `Step #${res.recommendedOrder}`}
                </span>
              {/if}
            </div>
            <h3>{res.title}</h3>
            <p class="res-sum">{@render richInline(appStore.t(res.summary))}</p>
            <p class="res-why">
              <strong>{appStore.locale === 'vi' ? 'Vì sao nên học:' : 'Why it matters:'}</strong>
              {@render richInline(appStore.t(res.whyItMatters))}
            </p>

            <div class="res-tags mono">
              <span class="tag">{res.format}</span>
            </div>

            <div class="res-foot">
              <a href={res.url} target="_blank" rel="noopener noreferrer" class="mini-btn">
                {appStore.locale === 'vi' ? 'Mở tài liệu' : 'Open Docs'}
              </a>
              {#if res.relatedLessonId}
                <button
                  type="button"
                  class="mini-btn accent"
                  onclick={() => appStore.openLesson(res.relatedLessonId!, 0)}
                >
                  {appStore.locale === 'vi' ? 'Thực hành ngay' : 'Practice Lesson'}
                </button>
              {/if}
            </div>
          </article>
        {/each}
      </div>
    </section>
  {:else}

  <section class="stages-section" aria-labelledby="nix-stages-heading">
    <div class="sec-head">
      <h2 id="nix-stages-heading">
        {appStore.locale === 'vi'
          ? 'Lộ trình 7 chặng từ Novice đến Master'
          : '7-Stage Progression: Novice to Master'}
      </h2>
    </div>

    <div class="stages-list card">
      {#each LEARNING_STAGES as st (st.stage)}
        <article class="stage-row">
          <div class="stage-meta">
            <span class="stage-code mono">{st.code}</span>
            <span class="stage-time">{appStore.t(st.timeframe)}</span>
          </div>
          <div class="stage-body">
            <h3>{appStore.t(st.title)}</h3>
            <p class="stage-goal">{@render richInline(appStore.t(st.goal))}</p>
            <p class="stage-check">
              <strong>{appStore.locale === 'vi' ? 'Mốc kiểm chứng:' : 'Checkpoint:'}</strong>
              {@render richInline(appStore.t(st.checkpoint))}
            </p>
          </div>
          <div class="stage-action">
            <button
              type="button"
              class="mini-btn accent"
              onclick={() => appStore.openLesson(st.lessonId, 0)}
            >
              {appStore.locale === 'vi' ? 'Mở bài học' : 'Open Lesson'}
            </button>
          </div>
        </article>
      {/each}
    </div>
  </section>

  <section class="burnout-section card" aria-labelledby="burnout-heading">
    <h2 id="burnout-heading">
      {appStore.locale === 'vi'
        ? '5 nguyên tắc học Nix bền vững (tránh ngợp)'
        : '5 Anti-Burnout Principles for Learning Nix'}
    </h2>
    <ol class="burnout-list">
      {#each ANTI_BURNOUT_RULES as rule, idx (idx)}
        <li>{@render richInline(appStore.t(rule))}</li>
      {/each}
    </ol>
  </section>

  <section class="matrix-section" aria-labelledby="platform-matrix-heading">
    <div class="sec-head">
      <h2 id="platform-matrix-heading">
        {appStore.locale === 'vi'
          ? 'So sánh cài đặt theo từng Hệ điều hành'
          : 'Platform Stack & Caveats Matrix'}
      </h2>
    </div>

    <div class="matrix-grid">
      {#each PLATFORM_MATRIX as row (row.id)}
        <article class="plat-card card">
          <div class="plat-top">
            <h3>{row.name}</h3>
            <span class="mono plat-installer">{row.installer}</span>
          </div>
          <div class="plat-stack mono">{row.stack}</div>
          <p class="plat-caveat">{@render richInline(appStore.t(row.caveat))}</p>

          <div class="plat-cmd-box terminal-surface">
            <code class="mono">{row.installCmd}</code>
            <button
              type="button"
              class="copy-btn"
              onclick={() => copyCmd(row.id, row.installCmd)}
            >
              {copiedId === row.id
                ? appStore.locale === 'vi' ? 'Đã chép' : 'Copied'
                : appStore.locale === 'vi' ? 'Chép' : 'Copy'}
            </button>
          </div>

          <div class="plat-actions">
            <button
              type="button"
              class="mini-btn"
              onclick={() => appStore.openLesson(row.recommendedLessonId, 0)}
            >
              {appStore.locale === 'vi' ? 'Mở bài thực hành' : 'Open Lesson'}
            </button>
            <button
              type="button"
              class="mini-btn accent"
              onclick={() =>
                appStore.openAiTutor(
                  appStore.locale === 'vi'
                    ? `Tạo lộ trình học Nix tối ưu cho ${row.name} và lưu vào SQLite giúp tôi.`
                    : `Create a tailored Nix learning roadmap for ${row.name} and save it to SQLite.`,
                )}
            >
              {appStore.locale === 'vi' ? 'Tạo lộ trình AI' : 'AI Roadmap'}
            </button>
          </div>
        </article>
      {/each}
    </div>
  </section>

  <section class="resources-section" aria-labelledby="resources-heading">
    <div class="res-toolbar">
      <div>
        <h2 id="resources-heading">
          {appStore.locale === 'vi'
            ? `Thư viện nguồn học tinh tuyển (${filteredResources.length}/${NIX_RESOURCES.length})`
            : `Curated Learning Directory (${filteredResources.length}/${NIX_RESOURCES.length})`}
        </h2>
      </div>

      <div class="res-controls">
        <label for="hub-search-input" class="visually-hidden">
          {appStore.locale === 'vi' ? 'Tìm kiếm tài liệu Nix' : 'Search Nix resources'}
        </label>
        <input
          id="hub-search-input"
          type="text"
          class="hub-input"
          bind:value={search}
          placeholder={appStore.locale === 'vi' ? 'Tìm theo từ khóa (noogle, disko, nixGL)...' : 'Search (noogle, disko, nixGL)...'}
        />

        <label for="hub-level-select" class="visually-hidden">
          {appStore.locale === 'vi' ? 'Cấp độ' : 'Level'}
        </label>
        <select id="hub-level-select" class="hub-select" bind:value={selectedLevel}>
          <option value="all">{appStore.locale === 'vi' ? 'Mọi cấp độ' : 'All levels'}</option>
          <option value="beginner">{appStore.locale === 'vi' ? 'Cơ bản' : 'Beginner'}</option>
          <option value="intermediate">{appStore.locale === 'vi' ? 'Trung cấp' : 'Intermediate'}</option>
          <option value="advanced">{appStore.locale === 'vi' ? 'Nâng cao' : 'Advanced'}</option>
        </select>
      </div>
    </div>

    <div class="cat-pills" role="group" aria-label={appStore.locale === 'vi' ? 'Danh mục tài liệu' : 'Resource category'}>
      {#each categories as cat (cat.id)}
        <button
          type="button"
          class="pill"
          class:active={selectedCat === cat.id}
          onclick={() => (selectedCat = cat.id)}
        >
          {appStore.t(cat.label)}
        </button>
      {/each}
    </div>

    <div class="res-grid">
      {#each filteredResources as res (res.id)}
        <article class="res-card card">
          <div class="res-head">
            <span class="res-badge mono">{res.category} · {res.level}</span>
            {#if res.recommendedOrder}
              <span class="order-badge mono">
                {appStore.locale === 'vi' ? `Bước #${res.recommendedOrder}` : `Step #${res.recommendedOrder}`}
              </span>
            {/if}
          </div>
          <h3>{res.title}</h3>
          <p class="res-sum">{@render richInline(appStore.t(res.summary))}</p>
          <p class="res-why">
            <strong>{appStore.locale === 'vi' ? 'Vì sao nên học:' : 'Why it matters:'}</strong>
            {@render richInline(appStore.t(res.whyItMatters))}
          </p>

          <div class="res-tags mono">
            {#each res.platforms as p (p)}
              <span class="tag">{p}</span>
            {/each}
          </div>

          <div class="res-foot">
            <a href={res.url} target="_blank" rel="noopener noreferrer" class="mini-btn">
              {appStore.locale === 'vi' ? 'Mở tài liệu' : 'Open Docs'}
            </a>
            {#if res.relatedLessonId}
              <button
                type="button"
                class="mini-btn accent"
                onclick={() => appStore.openLesson(res.relatedLessonId!, 0)}
              >
                {appStore.locale === 'vi' ? 'Thực hành ngay' : 'Practice Lesson'}
              </button>
            {/if}
          </div>
        </article>
      {/each}
    </div>
  </section>
  {/if}
</section>

<style>
  .hub-page {
    max-width: 1180px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }

  .hub-head {
    padding-bottom: 16px;
    border-bottom: 1px solid var(--rule);
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
  }

  .hub-head h1 {
    margin: 0 0 6px;
    font-size: clamp(1.35rem, 2.1vw, 1.75rem);
    letter-spacing: -0.02em;
  }

  .hub-head p {
    margin: 0;
    max-width: 68ch;
    color: var(--muted);
    font-size: 0.94rem;
    line-height: 1.5;
  }

  .hub-track-switch {
    display: inline-flex;
    gap: 6px;
    margin-top: 12px;
    padding: 4px;
    border-radius: 9px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
  }

  .track-pill {
    padding: 6px 12px;
    border-radius: 6px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--muted);
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
  }

  .track-pill.active {
    background: var(--paper-card);
    border-color: var(--rule-strong);
    color: var(--accent);
  }

  .stages-list {
    margin-top: 12px;
    overflow: hidden;
  }

  .stage-row {
    display: grid;
    grid-template-columns: 128px minmax(0, 1fr) auto;
    gap: 16px;
    align-items: center;
    padding: 14px 18px;
  }

  .stage-row + .stage-row {
    border-top: 1px solid var(--rule);
  }

  .stage-meta {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .stage-code {
    font-size: 0.82rem;
    font-weight: 700;
    color: var(--accent);
  }

  .stage-time {
    font-size: 0.76rem;
    color: var(--muted);
  }

  .stage-body h3 {
    margin: 0 0 3px;
    font-size: 0.96rem;
  }

  .stage-goal,
  .stage-check {
    margin: 0;
    font-size: 0.83rem;
    line-height: 1.45;
    color: var(--muted);
  }

  .stage-check {
    margin-top: 3px;
    color: var(--ink);
  }

  .burnout-section {
    padding: 18px 20px;
  }

  .burnout-section h2 {
    margin: 0 0 10px;
    font-size: 1.08rem;
  }

  .burnout-list {
    margin: 0;
    padding-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 0.88rem;
    line-height: 1.5;
    color: var(--ink);
  }

  @media (max-width: 720px) {
    .stage-row {
      grid-template-columns: 1fr;
      gap: 8px;
    }
  }

  .hero-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .sec-head h2,
  .res-toolbar h2 {
    margin: 0;
    font-size: 1.2rem;
    letter-spacing: -0.015em;
  }

  .matrix-grid {
    margin-top: 12px;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
    gap: 14px;
  }

  .plat-card {
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }

  .plat-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
  }

  .plat-top h3 {
    margin: 0;
    font-size: 1.02rem;
  }

  .plat-installer {
    font-size: 0.7rem;
    padding: 2px 7px;
    border-radius: 5px;
    background: var(--tray-fill);
    color: var(--tray-ink);
    white-space: nowrap;
  }

  .plat-stack {
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--accent);
  }

  .plat-caveat {
    margin: 0;
    font-size: 0.85rem;
    color: var(--muted);
    line-height: 1.45;
    flex: 1;
  }

  .plat-cmd-box {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 0.75rem;
  }

  .plat-cmd-box code {
    flex: 1;
    overflow-x: auto;
    white-space: nowrap;
  }

  .copy-btn {
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(255, 255, 255, 0.08);
    color: #edf2f6;
    border-radius: 5px;
    padding: 3px 8px;
    font-size: 0.72rem;
    font-weight: 600;
    flex-shrink: 0;
  }

  .plat-actions,
  .res-foot {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 2px;
  }

  .res-toolbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin-bottom: 10px;
  }

  .res-controls {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .hub-input,
  .hub-select {
    min-block-size: 36px;
    padding: 6px 11px;
    border-radius: 8px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.85rem;
  }

  .hub-input {
    min-width: 240px;
  }

  .cat-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 14px;
  }

  .pill {
    border: 1px solid var(--rule-strong);
    background: var(--paper-card);
    color: var(--muted);
    padding: 5px 12px;
    border-radius: 8px;
    font-size: 0.8rem;
    font-weight: 600;
  }

  .pill.active {
    background: var(--accent-btn);
    border-color: var(--accent-btn);
    color: var(--accent-btn-text);
  }

  .res-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
    gap: 12px;
  }

  .res-card {
    padding: 15px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .res-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }

  .res-badge {
    font-size: 0.7rem;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 5px;
    background: var(--paper);
    border: 1px solid var(--rule-strong);
    color: var(--muted);
    text-transform: uppercase;
  }

  .order-badge {
    font-size: 0.68rem;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 5px;
    background: var(--accent-tint);
    color: var(--accent);
  }

  .res-card h3 {
    margin: 0;
    font-size: 0.98rem;
  }

  .res-sum,
  .res-why {
    margin: 0;
    font-size: 0.83rem;
    line-height: 1.45;
    color: var(--muted);
  }

  .res-why {
    color: var(--ink);
    flex: 1;
  }

  .res-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .tag {
    font-size: 0.68rem;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--paper);
    border: 1px solid var(--rule);
    color: var(--soft);
  }

  .mini-btn {
    display: inline-flex;
    align-items: center;
    text-decoration: none;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.78rem;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 7px;
  }

  .mini-btn.accent {
    background: var(--accent-tint);
    border-color: var(--accent-tint-strong);
    color: var(--accent);
  }

  .mini-btn:hover {
    border-color: var(--accent);
  }

  .inline-code {
    font-size: 0.85em;
    padding: 1px 5px;
    border-radius: 5px;
    background: var(--paper);
    border: 1px solid var(--rule-strong);
    color: var(--accent);
  }
</style>
