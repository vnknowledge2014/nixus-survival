<script lang="ts">
  import { onMount } from 'svelte';
  import { generateSmartRoadmap } from '../ai/roadmapGenerator';
  import {
    deleteRoadmap,
    getActiveRoadmap,
    getLearnerProfile,
    listRoadmaps,
    saveLearnerProfile,
    saveRoadmap,
    setActiveRoadmap,
    updateRoadmapStepStatus,
    type ExperienceLevel,
    type OsTarget,
    type RoadmapRecord,
    type RoadmapStepRecord,
    type RoadmapStepStatus,
    type RoadmapWithSteps,
  } from '../db/repository';
  import { ensureKnowledgeSeeded } from '../db/seed';
  import { appStore } from '../state/store.svelte';

  let loading = $state(true);
  let osTarget = $state<OsTarget>('nixos');
  let experienceLevel = $state<ExperienceLevel>('beginner');
  let goals = $state('');
  let allRoadmaps = $state<RoadmapRecord[]>([]);
  let activeData = $state<RoadmapWithSteps | null>(null);
  let lastSeenRoadmapVersion = appStore.roadmapVersion;

  async function refreshFromSqlite(pushSnapshot = false) {
    await ensureKnowledgeSeeded();
    appStore.markSqliteSessionLoaded();
    const [profile, list, active] = await Promise.all([
      getLearnerProfile(),
      listRoadmaps(),
      getActiveRoadmap(),
    ]);
    osTarget = profile.osTarget;
    experienceLevel = profile.experienceLevel;
    goals = profile.goals;
    allRoadmaps = list;
    activeData = active;
    if (pushSnapshot) {
      appStore.setActiveRoadmapSnapshot(active);
      lastSeenRoadmapVersion = appStore.roadmapVersion;
    } else if (active) {
      const doneSet = new Set(appStore.completedLessons);
      const reconciled: RoadmapWithSteps = {
        ...active,
        steps: active.steps.map((s) =>
          s.lessonId && doneSet.has(s.lessonId) && s.status !== 'done'
            ? { ...s, status: 'done' as RoadmapStepStatus }
            : s,
        ),
      };
      appStore.activeRoadmap = reconciled;
      activeData = reconciled;
    } else {
      appStore.activeRoadmap = null;
    }
    loading = false;
  }

  onMount(() => {
    void refreshFromSqlite(false);
  });

  $effect(() => {
    // Re-read SQLite only when an external action (e.g. AI Tutor) bumps roadmapVersion
    const ver = appStore.roadmapVersion;
    if (!loading && ver !== lastSeenRoadmapVersion) {
      lastSeenRoadmapVersion = ver;
      void refreshFromSqlite(false);
    }
  });

  async function generateAndSaveOffline() {
    await saveLearnerProfile({
      osTarget,
      experienceLevel,
      goals,
      preferredLocale: appStore.locale,
    });
    const generated = generateSmartRoadmap({
      osTarget,
      experienceLevel,
      goals,
      completedLessons: appStore.completedLessons,
      locale: appStore.locale,
    });
    const saved = await saveRoadmap(generated);
    appStore.setActiveRoadmapSnapshot(saved, { switchToRoadmapMode: true });
    lastSeenRoadmapVersion = appStore.roadmapVersion;
    await refreshFromSqlite(false);
    appStore.announce(
      appStore.locale === 'vi' ? 'Đã tạo và áp dụng lộ trình vào giao diện!' : 'Roadmap generated and applied!',
    );
  }

  function nextStatus(cur: RoadmapStepStatus): RoadmapStepStatus {
    if (cur === 'pending') return 'in_progress';
    if (cur === 'in_progress') return 'done';
    return 'pending';
  }

  async function cycleStepStatus(step: RoadmapStepRecord) {
    const next = nextStatus(step.status);
    await updateRoadmapStepStatus(step.id, next);
    await refreshFromSqlite(true);
  }

  async function selectRoadmap(id: string) {
    await setActiveRoadmap(id);
    await refreshFromSqlite(false);
    if (activeData) {
      appStore.setActiveRoadmapSnapshot(activeData, { switchToRoadmapMode: true });
      lastSeenRoadmapVersion = appStore.roadmapVersion;
    }
  }

  async function removeCurrentRoadmap() {
    if (!activeData) return;
    await deleteRoadmap(activeData.roadmap.id);
    await refreshFromSqlite(true);
  }

  function openInDynamicWorkspace() {
    if (!activeData) return;
    appStore.setActiveRoadmapSnapshot(activeData, { switchToRoadmapMode: true });
    const firstPending =
      activeData.steps.find((s) => s.status !== 'done' && s.status !== 'skipped') ??
      activeData.steps[0];
    if (firstPending) {
      appStore.openRoadmapStep(firstPending);
    } else {
      appStore.setTab('learn');
    }
  }

  const phases = $derived.by(() => {
    if (!activeData) return [];
    const grouped: { name: string; steps: RoadmapStepRecord[] }[] = [];
    for (const s of activeData.steps) {
      let bucket = grouped.find((g) => g.name === s.phase);
      if (!bucket) {
        bucket = { name: s.phase, steps: [] };
        grouped.push(bucket);
      }
      bucket.steps.push(s);
    }
    return grouped;
  });

  const doneCount = $derived(activeData?.steps.filter((s) => s.status === 'done').length ?? 0);
  const totalCount = $derived(activeData?.steps.length ?? 0);
  const pct = $derived(totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0);
</script>

<section class="roadmap-page">
  <header class="rm-head">
    <div class="rm-head-row">
      <div>
        <h1>{appStore.locale === 'vi' ? 'Lộ trình học Linux & Nix cá nhân hóa' : 'Personalized Dynamic Roadmap'}</h1>
        <p>
          {appStore.locale === 'vi'
            ? 'Tạo tự động ngay trên trình duyệt (không cần server) hoặc tinh chỉnh trực tiếp bằng AI Tutor. Toàn bộ bước học được lưu bền vững trong SQLite WASM.'
            : 'Generate offline in your browser or customize via AI Tutor. Every step and status is persisted locally in WebAssembly SQLite.'}
        </p>
      </div>
      {#if activeData}
        <span class="rm-pct mono tabular">{pct}%</span>
      {/if}
    </div>
    {#if activeData}
      <div
        class="rm-overall-track"
        role="progressbar"
        aria-label={appStore.locale === 'vi' ? `Tiến độ lộ trình ${pct}%` : `Roadmap completion ${pct}%`}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div class="rm-overall-fill" style="width: {pct}%"></div>
      </div>
    {/if}
  </header>

  <section class="builder card" aria-label={appStore.locale === 'vi' ? 'Thiết lập mục tiêu học' : 'Configure learning goals'}>
    <div class="builder-grid">
      <div class="field">
        <label for="rm-os">{appStore.locale === 'vi' ? 'Hệ điều hành mục tiêu' : 'Target Platform'}</label>
        <select id="rm-os" bind:value={osTarget}>
          <option value="nixos">NixOS (Declarative OS)</option>
          <option value="macos">macOS (Determinate + nix-darwin)</option>
          <option value="ubuntu">Ubuntu / Debian + Nix</option>
          <option value="arch">Arch Linux + Nix</option>
          <option value="fedora">Fedora + Nix</option>
          <option value="wsl">Windows WSL2 (NixOS-WSL)</option>
        </select>
      </div>

      <div class="field">
        <label for="rm-level">{appStore.locale === 'vi' ? 'Trình độ hiện tại' : 'Experience Level'}</label>
        <select id="rm-level" bind:value={experienceLevel}>
          <option value="beginner">{appStore.locale === 'vi' ? 'Mới bắt đầu Linux & Nix' : 'New to Linux & Nix'}</option>
          <option value="linux_ok">{appStore.locale === 'vi' ? 'Đã quen Linux, mới học Nix' : 'Know Linux, new to Nix'}</option>
          <option value="intermediate">{appStore.locale === 'vi' ? 'Đã biết Flakes, muốn nâng cao' : 'Know Flakes, advanced setup'}</option>
        </select>
      </div>

      <div class="field field-wide">
        <label for="rm-goals">{appStore.locale === 'vi' ? 'Mục tiêu cụ thể (tùy chọn)' : 'Specific Goal (optional)'}</label>
        <input
          id="rm-goals"
          type="text"
          bind:value={goals}
          placeholder={appStore.locale === 'vi'
            ? 'Ví dụ: đồng bộ dotfiles macOS + Ubuntu, dùng devenv thay Docker...'
            : 'e.g., sync dotfiles across macOS & Ubuntu, replace Docker with devenv...'}
        />
      </div>
    </div>

    <div class="builder-actions">
      <button type="button" class="btn-primary" onclick={generateAndSaveOffline}>
        {appStore.locale === 'vi' ? 'Tạo Lộ trình thông minh (Offline)' : 'Generate Smart Roadmap (Offline)'}
      </button>
      <button
        type="button"
        class="btn-secondary"
        onclick={() =>
          appStore.openAiTutor(
            appStore.locale === 'vi'
              ? `/grill-me Hãy phỏng vấn tôi từng câu một để thiết kế lộ trình Linux & Nix phù hợp nhất (${osTarget}, trình độ ${experienceLevel}, mục tiêu "${goals || 'làm chủ Nix'}") rồi lưu vào SQLite để tái cơ cấu trang web.`
              : `/grill-me Interview me one question at a time to design my ideal Linux & Nix roadmap (${osTarget}, level=${experienceLevel}, goal="${goals || 'master Nix'}") and save it to SQLite.`,
          )}
      >
        {appStore.locale === 'vi' ? 'Phỏng vấn AI (/grill-me)' : 'AI Interview (/grill-me)'}
      </button>
      {#if activeData}
        <button type="button" class="btn-secondary" onclick={openInDynamicWorkspace}>
          {appStore.locale === 'vi' ? 'Học theo Lộ trình trên giao diện' : 'Open Dynamic Workspace'}
        </button>
      {/if}
    </div>
  </section>

  {#if loading}
    <div class="card empty-box">
      {appStore.locale === 'vi' ? 'Đang khởi tạo SQLite...' : 'Initializing local SQLite...'}
    </div>
  {:else if !activeData}
    <div class="card empty-box">
      <h2>{appStore.locale === 'vi' ? 'Chưa có lộ trình nào được lưu' : 'No roadmap saved yet'}</h2>
      <p>
        {appStore.locale === 'vi'
          ? 'Chọn hệ điều hành ở trên và bấm "Tạo Lộ trình thông minh" — chỉ mất 1 giây và hoạt động hoàn toàn offline.'
          : 'Pick your target OS above and click "Generate Smart Roadmap" — works offline in milliseconds.'}
      </p>
    </div>
  {:else}
    <div class="active-bar card">
      <div class="active-info">
        <h2>{activeData.roadmap.title}</h2>
        <p>{activeData.roadmap.summary}</p>
        <div
          class="bar-track"
          role="progressbar"
          aria-label={appStore.locale === 'vi' ? `Tiến độ lộ trình ${pct}%` : `Roadmap progress ${pct}%`}
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div class="bar-fill" style="width: {pct}%"></div>
        </div>
      </div>

      {#if allRoadmaps.length > 0}
        <div class="rm-switcher">
          <label for="rm-select" class="visually-hidden">
            {appStore.locale === 'vi' ? 'Chọn lộ trình đã lưu' : 'Select saved roadmap'}
          </label>
          <select
            id="rm-select"
            value={activeData.roadmap.id}
            onchange={(e) => selectRoadmap((e.currentTarget as HTMLSelectElement).value)}
          >
            {#each allRoadmaps as rm (rm.id)}
              <option value={rm.id}>{rm.title}</option>
            {/each}
          </select>
          <button type="button" class="btn-secondary del-btn" onclick={removeCurrentRoadmap}>
            {appStore.locale === 'vi' ? 'Xóa' : 'Delete'}
          </button>
        </div>
      {/if}
    </div>

    <div class="phase-list">
      {#each phases as phase (phase.name)}
        <section class="phase-group">
          <h3 class="phase-title">{phase.name}</h3>
          <div class="steps-col">
            {#each phase.steps as step (step.id)}
              {@const statusLabel =
                step.status === 'done'
                  ? appStore.locale === 'vi' ? 'XONG' : 'DONE'
                  : step.status === 'in_progress'
                    ? appStore.locale === 'vi' ? 'ĐANG HỌC' : 'DOING'
                    : appStore.locale === 'vi' ? 'CHƯA HỌC' : 'TODO'}
              <article class="step-card card" class:done={step.status === 'done'}>
                <div class="step-main">
                  <button
                    type="button"
                    class="status-toggle mono"
                    class:done={step.status === 'done'}
                    class:progress={step.status === 'in_progress'}
                    onclick={() => cycleStepStatus(step)}
                    aria-label={appStore.locale === 'vi'
                      ? `${statusLabel} — Đổi trạng thái ${step.title}`
                      : `${statusLabel} — Toggle status for ${step.title}`}
                  >
                    <span aria-hidden="true">{#if step.status === 'done'}✓{:else if step.status === 'in_progress'}●{:else}○{/if}</span>
                    {statusLabel}
                  </button>
                  <div class="step-text">
                    <div class="step-title-row">
                      <span class="step-num mono">#{step.position}</span>
                      <strong>{step.title}</strong>
                      <span class="step-time mono">~{step.estMinutes}m</span>
                    </div>
                    <p>{step.rationale}</p>
                    {#if step.commandHint}
                      <code class="step-cmd">$ {step.commandHint}</code>
                    {/if}
                  </div>
                </div>

                <div class="step-actions">
                  {#if step.lessonId}
                    <button
                      type="button"
                      class="mini-btn accent"
                      onclick={() => appStore.openLesson(step.lessonId!, 0)}
                    >
                      {appStore.locale === 'vi' ? 'Học bài' : 'Open Lesson'}
                    </button>
                  {/if}
                  {#if step.commandHint}
                    <button
                      type="button"
                      class="mini-btn"
                      onclick={() => appStore.openInSandbox(step.commandHint!)}
                    >
                      {appStore.locale === 'vi' ? 'Thử Sandbox' : 'Try Sandbox'}
                    </button>
                  {/if}
                  {#if step.resourceUrl}
                    <a href={step.resourceUrl} target="_blank" rel="noopener noreferrer" class="mini-btn">
                      {step.resourceTitle || (appStore.locale === 'vi' ? 'Tài liệu' : 'Docs')}
                    </a>
                  {/if}
                </div>
              </article>
            {/each}
          </div>
        </section>
      {/each}
    </div>
  {/if}
</section>

<style>
  .roadmap-page {
    max-width: 1020px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .rm-head {
    padding-bottom: 16px;
    border-bottom: 1px solid var(--rule);
  }

  .rm-head-row {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
  }

  .rm-head h1 {
    margin: 0 0 6px;
    font-size: clamp(1.35rem, 2.2vw, 1.75rem);
    letter-spacing: -0.02em;
  }

  .rm-head p {
    margin: 0;
    color: var(--muted);
    max-width: 65ch;
  }

  .rm-pct {
    font-size: 1.35rem;
    font-weight: 700;
    color: var(--accent);
    flex-shrink: 0;
  }

  .rm-overall-track {
    margin-top: 12px;
    height: 6px;
    border-radius: 3px;
    background: var(--rule);
    overflow: hidden;
  }

  .rm-overall-fill {
    height: 100%;
    border-radius: 3px;
    background: var(--accent-fill);
  }

  .builder {
    padding: 16px 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .builder-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 12px;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .field-wide {
    grid-column: 1 / -1;
  }

  .field label {
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--muted);
  }

  .field select,
  .field input,
  .rm-switcher select {
    min-block-size: 38px;
    padding: 6px 10px;
    border-radius: 8px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.88rem;
  }

  .builder-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .empty-box {
    padding: 28px;
    text-align: center;
    color: var(--muted);
  }

  .empty-box h2 {
    margin: 0 0 6px;
    color: var(--ink);
  }

  .active-bar {
    padding: 16px 18px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
  }

  .active-info {
    flex: 1 1 360px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .active-info h2 {
    margin: 0;
    font-size: 1.15rem;
  }

  .active-info p {
    margin: 0;
    font-size: 0.86rem;
    color: var(--muted);
  }

  .bar-track {
    height: 7px;
    border-radius: 999px;
    background: var(--rule);
    overflow: hidden;
    margin-top: 4px;
  }

  .bar-fill {
    height: 100%;
    background: var(--accent-fill);
  }

  .rm-switcher {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .phase-list {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .phase-title {
    margin: 0 0 10px;
    font-size: 0.96rem;
    font-weight: 800;
    letter-spacing: 0.02em;
    color: var(--accent);
  }

  .steps-col {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .step-card {
    padding: 14px 16px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .step-card.done {
    opacity: 0.86;
    border-color: var(--sage);
  }

  .step-main {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    flex: 1 1 420px;
  }

  .status-toggle {
    flex-shrink: 0;
    font-size: 0.72rem;
    font-weight: 700;
    padding: 4px 8px;
    border-radius: 6px;
    border: 1px solid var(--rule-strong);
    background: var(--paper);
    color: var(--muted);
  }

  .status-toggle.progress {
    background: var(--accent-tint);
    border-color: var(--accent);
    color: var(--accent);
  }

  .status-toggle.done {
    background: var(--sage-tint);
    border-color: var(--sage);
    color: var(--sage);
  }

  .step-text {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .step-title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .step-num {
    font-size: 0.75rem;
    color: var(--soft);
  }

  .step-time {
    font-size: 0.72rem;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--paper);
    color: var(--muted);
  }

  .step-text p {
    margin: 0;
    font-size: 0.85rem;
    color: var(--muted);
  }

  .step-cmd {
    align-self: flex-start;
    font-size: 0.78rem;
    padding: 2px 8px;
    border-radius: 5px;
    background: #1b1c1f;
    color: #edf2f6;
  }

  .step-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .mini-btn {
    display: inline-flex;
    align-items: center;
    text-decoration: none;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.76rem;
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
</style>
