<script lang="ts">
  import { getLessonMeta, getQuizMeta, MODULES } from '../curriculum/meta';
  import type { RoadmapStepRecord } from '../db/repository';
  import { appStore } from '../state/store.svelte';

  const overallPercent = $derived(
    Math.round((appStore.completedLessons.length / appStore.totalLessonsCount) * 100),
  );

  const roadmapStats = $derived.by(() => {
    const rm = appStore.activeRoadmap;
    if (!rm || rm.steps.length === 0) return { done: 0, total: 0, pct: 0 };
    const done = rm.steps.filter((s) => s.status === 'done').length;
    const total = rm.steps.length;
    return { done, total, pct: Math.round((done / total) * 100) };
  });

  const roadmapPhases = $derived.by(() => {
    const rm = appStore.activeRoadmap;
    if (!rm) return [];
    const grouped: { name: string; steps: RoadmapStepRecord[] }[] = [];
    for (const s of rm.steps) {
      let bucket = grouped.find((g) => g.name === s.phase);
      if (!bucket) {
        bucket = { name: s.phase, steps: [] };
        grouped.push(bucket);
      }
      bucket.steps.push(s);
    }
    return grouped;
  });

  const showRoadmapMode = $derived(appStore.sidebarMode === 'roadmap');
  const footerDone = $derived(
    showRoadmapMode && appStore.activeRoadmap
      ? `${roadmapStats.done} / ${roadmapStats.total}`
      : `${appStore.completedLessons.length} / ${appStore.totalLessonsCount}`,
  );
  const footerPct = $derived(
    showRoadmapMode && appStore.activeRoadmap ? roadmapStats.pct : overallPercent,
  );

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && appStore.sidebarOpen) {
      appStore.sidebarOpen = false;
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if appStore.sidebarOpen}
  <button
    type="button"
    class="drawer-backdrop"
    aria-label={appStore.locale === 'vi' ? 'Đóng thanh bên' : 'Close sidebar'}
    onclick={() => (appStore.sidebarOpen = false)}
  ></button>
{/if}

<aside
  class="sidebar"
  class:open={appStore.sidebarOpen}
  aria-label={appStore.locale === 'vi' ? 'Mục lục khóa học' : 'Course outline'}
>
  <div class="sidebar-header">
    <div>
      <div class="sidebar-eyebrow">
        {showRoadmapMode
          ? appStore.locale === 'vi'
            ? 'LỘ TRÌNH CỦA TÔI'
            : 'MY ROADMAP'
          : appStore.locale === 'vi'
            ? 'MỤC LỤC BÀI HỌC'
            : 'FULL CURRICULUM'}
      </div>
      <div class="sidebar-sub tabular">
        {#if showRoadmapMode && appStore.activeRoadmap}
          {roadmapStats.done}/{roadmapStats.total} {appStore.locale === 'vi' ? 'chặng hoàn thành' : 'steps completed'}
        {:else}
          {appStore.totalLessonsCount} {appStore.locale === 'vi' ? 'bài học' : 'lessons'} · {appStore.totalQuizzesCount} {appStore.locale === 'vi' ? 'bài kiểm tra' : 'quizzes'}
        {/if}
      </div>
    </div>
    <button
      type="button"
      class="close-mobile"
      aria-label={appStore.locale === 'vi' ? 'Đóng' : 'Close'}
      onclick={() => (appStore.sidebarOpen = false)}
    >
      <span aria-hidden="true">✕</span>
    </button>
  </div>

  <div class="mode-switch" role="group" aria-label={appStore.locale === 'vi' ? 'Chế độ hiển thị mục lục' : 'Sidebar mode'}>
    <button
      type="button"
      class="mode-btn"
      class:active={showRoadmapMode}
      aria-pressed={showRoadmapMode}
      onclick={() => appStore.setSidebarMode('roadmap')}
    >
      <span>{appStore.locale === 'vi' ? 'Lộ trình của tôi' : 'My Roadmap'}</span>
      {#if appStore.activeRoadmap}
        <span class="mode-count mono tabular">{roadmapStats.done}/{roadmapStats.total}</span>
      {/if}
    </button>
    <button
      type="button"
      class="mode-btn"
      class:active={!showRoadmapMode}
      aria-pressed={!showRoadmapMode}
      onclick={() => appStore.setSidebarMode('catalog')}
    >
      <span>{appStore.locale === 'vi' ? `Tất cả ${appStore.totalLessonsCount} bài` : `All ${appStore.totalLessonsCount} Lessons`}</span>
    </button>
  </div>

  {#if showRoadmapMode}
    <nav class="module-list" aria-label={appStore.locale === 'vi' ? 'Lộ trình học cá nhân' : 'Personalized roadmap steps'}>
      {#if appStore.activeRoadmap}
        {@const rm = appStore.activeRoadmap}
        <div class="rm-banner-head">
          <div class="rm-banner-title-row">
            <span class="rm-os mono">{rm.roadmap.osTarget}</span>
            <strong class="rm-title-text">{rm.roadmap.title}</strong>
          </div>
          <button
            type="button"
            class="rm-tune-btn"
            onclick={() =>
              appStore.openAiTutor(
                appStore.locale === 'vi'
                  ? `/grill-me Hãy phỏng vấn nhanh để điều chỉnh lại lộ trình "${rm.roadmap.title}" cho sát nhu cầu hiện tại của tôi.`
                  : `/grill-me Interview me to refine my "${rm.roadmap.title}" roadmap.`,
              )}
          >
            {appStore.locale === 'vi' ? 'Tinh chỉnh (/grill-me)' : 'Refine (/grill-me)'}
          </button>
        </div>

        {#each roadmapPhases as phase (phase.name)}
          <div class="rm-phase-block">
            <div class="rm-phase-label">{phase.name}</div>
            <ul class="rm-step-list">
              {#each phase.steps as step (step.id)}
                {@const isDone = step.status === 'done'}
                {@const isLessonActive =
                  Boolean(step.lessonId) &&
                  appStore.activeQuizId === null &&
                  appStore.activeLessonId === step.lessonId}
                {@const kindTag = step.lessonId
                  ? appStore.locale === 'vi' ? 'Bài học' : 'Lesson'
                  : step.commandHint
                    ? 'Sandbox'
                    : appStore.locale === 'vi' ? 'Tài liệu' : 'Docs'}
                <li class="rm-step-row" class:active={isLessonActive} class:done={isDone}>
                  <button
                    type="button"
                    class="rm-check"
                    aria-label={appStore.locale === 'vi'
                      ? `${isDone ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu hoàn thành'} bước ${step.position}: ${step.title}`
                      : `${isDone ? 'Mark incomplete' : 'Mark complete'} step ${step.position}: ${step.title}`}
                    onclick={() => appStore.toggleRoadmapStepDone(step.id)}
                  >
                    <span aria-hidden="true">{#if isDone}✓{:else}{step.position}{/if}</span>
                  </button>
                  <button
                    type="button"
                    class="rm-step-link"
                    aria-current={isLessonActive ? 'step' : undefined}
                    onclick={() => appStore.openRoadmapStep(step)}
                  >
                    <span class="rm-step-name">{step.title}</span>
                    <span class="rm-kind mono">{kindTag}</span>
                  </button>
                </li>
              {/each}
            </ul>
          </div>
        {/each}
      {:else}
        <div class="rm-empty-card">
          <h3>{appStore.locale === 'vi' ? 'Chưa có Lộ trình cá nhân' : 'No Active Roadmap Yet'}</h3>
          <p>
            {appStore.locale === 'vi'
              ? 'Hãy để AI Tutor phỏng vấn 3–4 câu (/grill-me) hoặc tạo lộ trình theo máy của bạn để sắp xếp lại giao diện học.'
              : 'Run a quick /grill-me interview or build a roadmap so this sidebar adapts to your goals.'}
          </p>
          <div class="rm-empty-actions">
            <button
              type="button"
              class="rm-cta primary"
              onclick={() =>
                appStore.openAiTutor(
                  appStore.locale === 'vi'
                    ? '/grill-me Hãy phỏng vấn tôi từng câu một (tối đa 4 câu) để thiết kế lộ trình Linux & Nix cá nhân hóa rồi áp dụng lên giao diện.'
                    : '/grill-me Interview me one question at a time to design and apply a custom Linux & Nix roadmap.',
                )}
            >
              {appStore.locale === 'vi' ? 'Phỏng vấn AI (/grill-me)' : 'AI Interview (/grill-me)'}
            </button>
            <button type="button" class="rm-cta" onclick={() => appStore.setTab('roadmap')}>
              {appStore.locale === 'vi' ? 'Tạo lộ trình nhanh' : 'Quick Roadmap Builder'}
            </button>
          </div>
        </div>
      {/if}
    </nav>
  {:else}
    <nav class="module-list" aria-label={appStore.locale === 'vi' ? 'Danh sách bài học' : 'Modules'}>
    <div class="track-label mono">LINUX SURVIVAL, SRE &amp; KERNEL (01–04D)</div>
    {#each MODULES.filter((m) => m.track === 'linux') as mod (mod.id)}
      {@const doneCount = mod.lessonIds.filter((id) => appStore.completedLessons.includes(id)).length}
      {@const isExpanded = Boolean(appStore.expandedModules[mod.id])}
      {@const quizMeta = getQuizMeta(mod.quizId)}
      {@const quizDone = Boolean(appStore.quizScores[mod.quizId])}

      <div class="module-group">
        <button
          type="button"
          class="module-trigger"
          aria-expanded={isExpanded}
          onclick={() => appStore.toggleModule(mod.id)}
        >
          <span class="mod-code mono">{mod.code}</span>
          <span class="mod-title">{appStore.t(mod.title)}</span>
          <span class="mod-count tabular">{doneCount}/{mod.lessonIds.length}</span>
        </button>

        {#if isExpanded}
          <ul class="lesson-items">
            {#each mod.lessonIds as lessonId (lessonId)}
              {@const meta = getLessonMeta(lessonId)}
              {#if meta}
                {@const isActive = appStore.activeQuizId === null && appStore.activeLessonId === lessonId}
                {@const isDone = appStore.completedLessons.includes(lessonId)}
                <li>
                  <button
                    type="button"
                    class="lesson-link"
                    class:active={isActive}
                    class:done={isDone}
                    aria-current={isActive ? 'step' : undefined}
                    onclick={() => appStore.openLesson(lessonId, 0)}
                  >
                    <span class="status-dot" aria-hidden="true">
                      {#if isDone}✓{:else}{meta.order}{/if}
                    </span>
                    <span class="lesson-name">{appStore.t(meta.shortTitle)}</span>
                    <span class="lesson-cmd mono">{meta.commands[0]}</span>
                  </button>
                </li>
              {/if}
            {/each}

            {#if quizMeta}
              {@const isQuizActive = appStore.activeQuizId === mod.quizId}
              <li>
                <button
                  type="button"
                  class="lesson-link quiz-link"
                  class:active={isQuizActive}
                  class:done={quizDone}
                  aria-current={isQuizActive ? 'step' : undefined}
                  onclick={() => appStore.openQuiz(mod.quizId)}
                >
                  <span class="status-dot" aria-hidden="true">Q</span>
                  <span class="lesson-name">{appStore.t(quizMeta.title)}</span>
                </button>
              </li>
            {/if}
          </ul>
        {/if}
      </div>
    {/each}

    <div class="track-label track-label-nix mono">NIX, NIXOS &amp; MASTERY (05–06B)</div>
    {#each MODULES.filter((m) => m.track === 'nix') as mod (mod.id)}
      {@const doneCount = mod.lessonIds.filter((id) => appStore.completedLessons.includes(id)).length}
      {@const isExpanded = Boolean(appStore.expandedModules[mod.id])}
      {@const quizMeta = getQuizMeta(mod.quizId)}
      {@const quizDone = Boolean(appStore.quizScores[mod.quizId])}

      <div class="module-group">
        <button
          type="button"
          class="module-trigger"
          aria-expanded={isExpanded}
          onclick={() => appStore.toggleModule(mod.id)}
        >
          <span class="mod-code mod-code-nix mono">{mod.code}</span>
          <span class="mod-title">{appStore.t(mod.title)}</span>
          <span class="mod-count tabular">{doneCount}/{mod.lessonIds.length}</span>
        </button>

        {#if isExpanded}
          <ul class="lesson-items">
            {#each mod.lessonIds as lessonId (lessonId)}
              {@const meta = getLessonMeta(lessonId)}
              {#if meta}
                {@const isActive = appStore.activeQuizId === null && appStore.activeLessonId === lessonId}
                {@const isDone = appStore.completedLessons.includes(lessonId)}
                <li>
                  <button
                    type="button"
                    class="lesson-link"
                    class:active={isActive}
                    class:done={isDone}
                    aria-current={isActive ? 'step' : undefined}
                    onclick={() => appStore.openLesson(lessonId, 0)}
                  >
                    <span class="status-dot" aria-hidden="true">
                      {#if isDone}✓{:else}{meta.order}{/if}
                    </span>
                    <span class="lesson-name">{appStore.t(meta.shortTitle)}</span>
                    <span class="lesson-cmd mono">{meta.commands[0]}</span>
                  </button>
                </li>
              {/if}
            {/each}

            {#if quizMeta}
              {@const isQuizActive = appStore.activeQuizId === mod.quizId}
              <li>
                <button
                  type="button"
                  class="lesson-link quiz-link"
                  class:active={isQuizActive}
                  class:done={quizDone}
                  aria-current={isQuizActive ? 'step' : undefined}
                  onclick={() => appStore.openQuiz(mod.quizId)}
                >
                  <span class="status-dot" aria-hidden="true">Q</span>
                  <span class="lesson-name">{appStore.t(quizMeta.title)}</span>
                </button>
              </li>
            {/if}
          </ul>
        {/if}
      </div>
    {/each}
    </nav>
  {/if}

  <div class="sidebar-footer">
    <div class="progress-row">
      <span>{appStore.locale === 'vi' ? 'Tiến độ' : 'Progress'}</span>
      <span class="mono tabular">{footerDone}</span>
    </div>
    <div
      class="progress-track"
      role="progressbar"
      aria-label={showRoadmapMode && appStore.activeRoadmap
        ? appStore.locale === 'vi'
          ? `Tiến độ lộ trình ${footerPct}%`
          : `Roadmap completion ${footerPct}%`
        : appStore.locale === 'vi'
          ? `Tiến độ hoàn thành khóa học ${footerPct}%`
          : `Overall course completion ${footerPct}%`}
      aria-valuenow={footerPct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div class="progress-fill" style="width: {footerPct}%"></div>
    </div>
  </div>
</aside>

<style>
  .drawer-backdrop {
    display: none;
  }

  .sidebar {
    width: 280px;
    flex-shrink: 0;
    background: var(--paper-card);
    border-right: 1px solid var(--rule);
    display: flex;
    flex-direction: column;
    height: calc(100dvh - 58px);
    position: sticky;
    top: 58px;
  }

  .sidebar-header {
    padding: 14px 16px 12px;
    border-bottom: 1px solid var(--rule);
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .sidebar-eyebrow {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--accent);
  }

  .sidebar-sub {
    font-size: 0.82rem;
    color: var(--muted);
    margin-top: 2px;
  }

  .close-mobile {
    display: none;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    border-radius: 6px;
    min-inline-size: 32px;
    min-block-size: 32px;
  }

  .module-list {
    flex: 1;
    overflow-y: auto;
    padding: 10px 10px 18px;
  }

  .mode-switch {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
    padding: 8px 10px;
    border-bottom: 1px solid var(--rule);
    background: var(--paper-elevated);
  }

  .mode-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 6px 6px;
    border-radius: 7px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--muted);
    font-size: 0.76rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }

  .mode-btn.active {
    background: var(--paper-card);
    border-color: var(--rule-strong);
    color: var(--accent);
  }

  .mode-count {
    font-size: 0.68rem;
    color: var(--soft);
  }

  .rm-banner-head {
    padding: 8px 8px 10px;
    margin-bottom: 10px;
    border-bottom: 1px solid var(--rule);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .rm-banner-title-row {
    display: flex;
    align-items: baseline;
    gap: 6px;
  }

  .rm-os {
    font-size: 0.68rem;
    font-weight: 700;
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--accent-tint);
    color: var(--accent);
    text-transform: uppercase;
    flex-shrink: 0;
  }

  .rm-title-text {
    font-size: 0.84rem;
    color: var(--ink);
    line-height: 1.3;
  }

  .rm-tune-btn {
    align-self: flex-start;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--muted);
    border-radius: 6px;
    padding: 3px 8px;
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
  }

  .rm-tune-btn:hover {
    border-color: var(--accent);
    color: var(--accent);
  }

  .rm-phase-block {
    margin-bottom: 12px;
  }

  .rm-phase-label {
    font-size: 0.74rem;
    font-weight: 700;
    color: var(--accent);
    padding: 2px 6px 6px;
    line-height: 1.3;
  }

  .rm-step-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .rm-step-row {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 6px;
    border-radius: 7px;
    border: 1px solid transparent;
  }

  .rm-step-row:hover {
    background: var(--paper-elevated);
  }

  .rm-step-row.active {
    background: var(--accent-tint);
    border-color: var(--accent-tint-strong);
  }

  .rm-check {
    width: 21px;
    height: 21px;
    border-radius: 999px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--muted);
    font-size: 0.68rem;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    cursor: pointer;
    padding: 0;
  }

  .rm-step-row.done .rm-check {
    background: var(--sage-tint);
    border-color: var(--sage);
    color: var(--sage);
  }

  .rm-step-row.active .rm-check {
    background: var(--accent-btn);
    border-color: var(--accent-btn);
    color: var(--accent-btn-text);
  }

  .rm-step-link {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    border: 0;
    background: transparent;
    padding: 3px 2px;
    text-align: left;
    color: var(--ink);
    font-size: 0.8rem;
    cursor: pointer;
  }

  .rm-step-row.done .rm-step-link {
    color: var(--muted);
  }

  .rm-step-row.active .rm-step-link {
    color: var(--accent);
    font-weight: 600;
  }

  .rm-step-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .rm-kind {
    font-size: 0.66rem;
    padding: 1px 5px;
    border-radius: 4px;
    border: 1px solid var(--rule);
    background: var(--paper);
    color: var(--soft);
    flex-shrink: 0;
  }

  .rm-empty-card {
    margin: 6px 4px;
    padding: 14px;
    border-radius: var(--radius-md);
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
  }

  .rm-empty-card h3 {
    margin: 0 0 6px;
    font-size: 0.92rem;
    color: var(--ink);
  }

  .rm-empty-card p {
    margin: 0 0 12px;
    font-size: 0.8rem;
    line-height: 1.45;
    color: var(--muted);
  }

  .rm-empty-actions {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .rm-cta {
    width: 100%;
    padding: 7px 10px;
    border-radius: 7px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-card);
    color: var(--ink);
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
    text-align: center;
  }

  .rm-cta.primary {
    background: var(--accent-btn);
    border-color: var(--accent-btn);
    color: var(--accent-btn-text);
  }

  .track-label {
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--soft);
    padding: 4px 10px 6px;
  }

  .track-label-nix {
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid var(--rule);
    color: var(--accent);
  }

  .mod-code-nix {
    border-color: var(--accent-tint-strong);
    color: var(--accent);
  }

  .module-group {
    margin-bottom: 8px;
  }

  .module-trigger {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border: 1px solid transparent;
    border-radius: 8px;
    background: transparent;
    text-align: left;
    color: var(--ink);
    font-weight: 700;
    font-size: 0.85rem;
  }

  .module-trigger:hover {
    background: var(--accent-tint);
  }

  .mod-code {
    font-size: 0.72rem;
    padding: 2px 6px;
    border-radius: 5px;
    background: var(--paper-elevated);
    border: 1px solid var(--rule-strong);
    color: var(--muted);
  }

  .mod-title {
    flex: 1;
    line-height: 1.3;
  }

  .mod-count {
    font-size: 0.76rem;
    color: var(--soft);
  }

  .lesson-items {
    list-style: none;
    margin: 4px 0 6px;
    padding: 0 0 0 10px;
    border-left: 1px solid var(--rule-strong);
    margin-left: 18px;
  }

  .lesson-link {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 8px;
    margin-bottom: 2px;
    border: 1px solid transparent;
    border-radius: 7px;
    background: transparent;
    text-align: left;
    color: var(--muted);
    font-size: 0.82rem;
  }

  .lesson-link:hover {
    background: var(--paper-elevated);
    color: var(--ink);
  }

  .lesson-link.active {
    background: var(--accent-tint);
    border-color: var(--accent-tint-strong);
    color: var(--accent);
    font-weight: 600;
  }

  .status-dot {
    width: 20px;
    height: 20px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.7rem;
    font-weight: 700;
    flex-shrink: 0;
    background: var(--paper-elevated);
    border: 1px solid var(--rule-strong);
    color: var(--muted);
  }

  .lesson-link.done .status-dot {
    background: var(--sage-tint);
    border-color: var(--sage);
    color: var(--sage);
  }

  .lesson-link.active .status-dot {
    background: var(--accent-btn);
    border-color: var(--accent-btn);
    color: var(--accent-btn-text);
  }

  .lesson-name {
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .lesson-cmd {
    font-size: 0.71rem;
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--paper);
    color: var(--soft);
  }

  .quiz-link {
    margin-top: 4px;
    font-weight: 600;
  }

  .sidebar-footer {
    padding: 12px 16px;
    border-top: 1px solid var(--rule);
    background: var(--paper-card);
  }

  .progress-row {
    display: flex;
    justify-content: space-between;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--muted);
    margin-bottom: 6px;
  }

  .progress-track {
    height: 7px;
    border-radius: 999px;
    background: var(--rule);
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    border-radius: 999px;
    background: var(--accent-fill);
    transition: width 200ms ease;
  }

  @media (max-width: 1199px) {
    .drawer-backdrop {
      display: block;
      position: fixed;
      inset: 0;
      z-index: 45;
      background: rgba(0, 0, 0, 0.45);
      border: 0;
      padding: 0;
    }
    .sidebar {
      position: fixed;
      top: 0;
      left: 0;
      height: 100dvh;
      z-index: 50;
      transform: translateX(-104%);
      transition: transform 180ms ease;
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
    }
    .sidebar.open {
      transform: translateX(0);
    }
    .close-mobile {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
  }
</style>
