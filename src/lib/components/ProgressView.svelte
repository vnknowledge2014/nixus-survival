<script lang="ts">
  import { onMount } from 'svelte';
  import type { SqlValue } from 'sql.js';
  import { getQuizMeta, MODULES } from '../curriculum/meta';
  import {
    deleteMasteryNote,
    getDbStats,
    listMasteryNotes,
    runReadOnlyPresetQuery,
    syncProgressToSqlite,
    type DbStats,
    type MasteryNoteRecord,
    type PresetSqlId,
  } from '../db/repository';
  import { ensureKnowledgeSeeded } from '../db/seed';
  import { exportSqliteBytes, importSqliteBytes } from '../db/sqlite';
  import { appStore } from '../state/store.svelte';

  const overallPct = $derived(
    Math.round((appStore.completedLessons.length / appStore.totalLessonsCount) * 100),
  );
  const linuxModules = $derived(MODULES.filter((m) => m.track === 'linux'));
  const nixModules = $derived(MODULES.filter((m) => m.track === 'nix'));

  let confirmReset = $state(false);
  let stats = $state<DbStats | null>(null);
  let masteryNotes = $state<MasteryNoteRecord[]>([]);
  let importMsg = $state<string | null>(null);
  let sqlResult = $state<{ sql: string; columns: string[]; rows: SqlValue[][] } | null>(null);
  let activePreset = $state<PresetSqlId>('roadmap_steps');

  async function refreshDbPanel() {
    await ensureKnowledgeSeeded();
    appStore.markSqliteSessionLoaded();
    await syncProgressToSqlite(
      appStore.completedSteps,
      appStore.completedLessons,
      appStore.quizScores,
    );
    const [s, notes, q] = await Promise.all([
      getDbStats(),
      listMasteryNotes(),
      runReadOnlyPresetQuery(activePreset),
    ]);
    stats = s;
    masteryNotes = notes;
    sqlResult = q;
  }

  onMount(() => {
    void refreshDbPanel();
  });

  async function runPreset(id: PresetSqlId) {
    activePreset = id;
    sqlResult = await runReadOnlyPresetQuery(id);
  }

  async function handleExportSqlite() {
    const bytes = await exportSqliteBytes();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], { type: 'application/x-sqlite3' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `linux-nix-lab-${new Date().toISOString().slice(0, 10)}.sqlite`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleImportSqlite(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      await importSqliteBytes(buf);
      await refreshDbPanel();
      appStore.notifyRoadmapUpdated();
      importMsg = appStore.locale === 'vi' ? 'Đã khôi phục SQLite thành công.' : 'SQLite database imported.';
    } catch (err) {
      importMsg = err instanceof Error ? err.message : String(err);
    } finally {
      input.value = '';
    }
  }

  async function removeNote(id: string) {
    await deleteMasteryNote(id);
    await refreshDbPanel();
  }
</script>

{#snippet trackSection(heading: string, mods: typeof MODULES)}
  <section class="track-block" aria-label={heading}>
    <h2 class="track-heading">{heading}</h2>
    <div class="track-list card">
      {#each mods as mod (mod.id)}
        {@const done = mod.lessonIds.filter((id) => appStore.completedLessons.includes(id)).length}
        {@const modPct = Math.round((done / mod.lessonIds.length) * 100)}
        {@const quiz = getQuizMeta(mod.quizId)}
        {@const qScore = appStore.quizScores[mod.quizId]}

        <div class="mod-row">
          <span class="mod-code mono tabular">{mod.code}</span>
          <div class="mod-copy">
            <h3>{appStore.t(mod.title)}</h3>
            <p>{appStore.t(mod.subtitle)}</p>
          </div>

          <div class="mod-meter">
            <div class="meter-meta mono tabular">
              <span>{done}/{mod.lessonIds.length}</span>
              <span>{modPct}%</span>
            </div>
            <div
              class="bar-track"
              role="progressbar"
              aria-label={`${appStore.t(mod.title)} ${modPct}%`}
              aria-valuenow={modPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div class="bar-fill" style="width: {modPct}%"></div>
            </div>
          </div>

          <div class="mod-actions">
            <button
              type="button"
              class="btn-secondary"
              onclick={() => appStore.openLesson(mod.lessonIds[0], 0)}
            >
              {appStore.locale === 'vi' ? 'Học' : 'Study'}
            </button>
            {#if quiz}
              <button
                type="button"
                class="btn-secondary"
                onclick={() => appStore.openQuiz(quiz.id)}
              >
                {qScore ? `Quiz ${qScore.score}/${qScore.total}` : 'Quiz'}
              </button>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  </section>
{/snippet}

<section class="progress-page">
  <header class="pg-head">
    <div class="pg-head-row">
      <div>
        <h1>{appStore.locale === 'vi' ? 'Tiến độ học tập & Lưu trữ' : 'Learning Progress & Storage'}</h1>
        <p class="pg-summary">
          {appStore.locale === 'vi'
            ? `Hoàn thành ${appStore.completedLessons.length} trên ${appStore.totalLessonsCount} bài học (${overallPct}%).`
            : `Completed ${appStore.completedLessons.length} of ${appStore.totalLessonsCount} lessons (${overallPct}%).`}
        </p>
      </div>
      <span class="pg-pct mono tabular">{overallPct}%</span>
    </div>
    <div
      class="overall-track"
      role="progressbar"
      aria-label={appStore.locale === 'vi' ? `Tiến độ tổng thể ${overallPct}%` : `Overall progress ${overallPct}%`}
      aria-valuenow={overallPct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div class="overall-fill" style="width: {overallPct}%"></div>
    </div>
  </header>

  {@render trackSection(
    appStore.locale === 'vi' ? 'Lộ trình 01 · Linux Cơ bản & Ops (Modules 01–04B)' : 'Track 01 · Linux Survival & Ops (Modules 01–04B)',
    linuxModules,
  )}

  {@render trackSection(
    appStore.locale === 'vi' ? 'Lộ trình 02 · Nix & NixOS (Modules 05–06)' : 'Track 02 · Nix & NixOS (Modules 05–06)',
    nixModules,
  )}

  <!-- Client-side SQLite storage & optional inspector -->
  <section class="sqlite-panel card" aria-labelledby="sqlite-panel-heading">
    <div class="sq-head">
      <div>
        <h2 id="sqlite-panel-heading">
          {appStore.locale === 'vi' ? 'Kho dữ liệu SQLite (IndexedDB)' : 'Client-Side SQLite Database'}
        </h2>
        {#if stats}
          <p class="sq-meta mono tabular">
            {(stats.bytes / 1024).toFixed(1)} KB · {stats.counts.knowledgeItems} {appStore.locale === 'vi' ? 'chủ đề' : 'topics'} · {stats.counts.roadmaps} {appStore.locale === 'vi' ? 'lộ trình' : 'roadmaps'} · {stats.counts.chatSessions} {appStore.locale === 'vi' ? 'phiên chat' : 'sessions'} · {stats.counts.masteryNotes} {appStore.locale === 'vi' ? 'ghi chú' : 'notes'}
          </p>
        {/if}
      </div>
      <div class="sq-actions">
        <button type="button" class="btn-secondary" onclick={handleExportSqlite}>
          {appStore.locale === 'vi' ? 'Xuất .sqlite' : 'Export .sqlite'}
        </button>
        <label class="btn-secondary import-label">
          {appStore.locale === 'vi' ? 'Nhập .sqlite' : 'Import .sqlite'}
          <input type="file" accept=".sqlite,.db" onchange={handleImportSqlite} class="visually-hidden" />
        </label>
      </div>
    </div>

    {#if importMsg}
      <div class="sq-msg">{importMsg}</div>
    {/if}

    <details class="sq-inspector">
      <summary>
        {appStore.locale === 'vi' ? 'Kiểm tra bảng SQL nội bộ' : 'Inspect local SQL tables'}
      </summary>
      <div class="sq-inspector-body">
        <div class="preset-bar">
          <button
            type="button"
            class="mini-pill"
            class:active={activePreset === 'roadmap_steps'}
            onclick={() => runPreset('roadmap_steps')}
          >
            roadmap_steps
          </button>
          <button
            type="button"
            class="mini-pill"
            class:active={activePreset === 'knowledge_top'}
            onclick={() => runPreset('knowledge_top')}
          >
            knowledge_index
          </button>
          <button
            type="button"
            class="mini-pill"
            class:active={activePreset === 'mastery_notes'}
            onclick={() => runPreset('mastery_notes')}
          >
            mastery_notes
          </button>
        </div>

        {#if sqlResult}
          <div class="sql-preview">
            <code class="sql-query mono">{sqlResult.sql}</code>
            {#if sqlResult.rows.length === 0}
              <p class="sql-empty">{appStore.locale === 'vi' ? 'Chưa có dữ liệu trong bảng này.' : 'No rows in this table yet.'}</p>
            {:else}
              <div class="table-wrap">
                <table class="sql-table mono">
                  <thead>
                    <tr>
                      {#each sqlResult.columns as col (col)}
                        <th>{col}</th>
                      {/each}
                    </tr>
                  </thead>
                  <tbody>
                    {#each sqlResult.rows as row, rIdx (rIdx)}
                      <tr>
                        {#each row as cell, cIdx (cIdx)}
                          <td>{cell ?? 'NULL'}</td>
                        {/each}
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>
            {/if}
          </div>
        {/if}
      </div>
    </details>

    {#if masteryNotes.length > 0}
      <div class="notes-block">
        <h3>{appStore.locale === 'vi' ? 'Ghi chú kiến thức đã lưu' : 'Saved Mastery Notes'}</h3>
        <ul class="notes-list">
          {#each masteryNotes as note (note.id)}
            <li class="note-item">
              <div>
                <span class="mono note-status">{note.status.toUpperCase()}</span>
                <strong>{note.topic}</strong> — {note.note}
              </div>
              <button
                type="button"
                class="del-note"
                aria-label={appStore.locale === 'vi' ? `Xóa ghi chú ${note.topic}` : `Delete note ${note.topic}`}
                onclick={() => removeNote(note.id)}
              >✕</button>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </section>

  <div class="reset-row">
    {#if !confirmReset}
      <button type="button" class="btn-secondary" onclick={() => (confirmReset = true)}>
        {appStore.locale === 'vi' ? 'Đặt lại tiến độ học tập' : 'Reset All Progress'}
      </button>
    {:else}
      <span class="confirm-text">
        {appStore.locale === 'vi' ? 'Xác nhận xóa toàn bộ tiến độ?' : 'Confirm clearing all progress?'}
      </span>
      <button
        type="button"
        class="btn-primary"
        onclick={() => {
          appStore.resetAllProgress();
          confirmReset = false;
          void refreshDbPanel();
        }}
      >
        {appStore.locale === 'vi' ? 'Xác nhận' : 'Confirm Reset'}
      </button>
      <button type="button" class="btn-secondary" onclick={() => (confirmReset = false)}>
        {appStore.locale === 'vi' ? 'Hủy' : 'Cancel'}
      </button>
    {/if}
  </div>
</section>

<style>
  .progress-page {
    max-width: 960px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .pg-head {
    padding-bottom: 16px;
    border-bottom: 1px solid var(--rule);
  }

  .pg-head-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
    margin-bottom: 12px;
  }

  .pg-head h1 {
    margin: 0 0 4px;
    font-size: clamp(1.3rem, 2.1vw, 1.65rem);
    letter-spacing: -0.02em;
  }

  .pg-summary {
    margin: 0;
    font-size: 0.92rem;
    color: var(--muted);
  }

  .pg-pct {
    font-size: 1.35rem;
    font-weight: 700;
    color: var(--accent);
    flex-shrink: 0;
  }

  .overall-track {
    height: 6px;
    border-radius: 3px;
    background: var(--rule);
    overflow: hidden;
  }

  .overall-fill {
    height: 100%;
    border-radius: 3px;
    background: var(--accent-fill);
    transition: width 220ms ease;
  }

  .track-block {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .track-heading {
    margin: 0;
    font-size: 0.88rem;
    font-weight: 650;
    color: var(--muted);
  }

  .track-list {
    overflow: hidden;
  }

  .mod-row {
    display: grid;
    grid-template-columns: 36px minmax(0, 1.4fr) 150px auto;
    gap: 16px;
    align-items: center;
    padding: 16px 18px;
  }

  .mod-row + .mod-row {
    border-top: 1px solid var(--rule);
  }

  .mod-code {
    font-size: 0.84rem;
    font-weight: 700;
    color: var(--muted);
  }

  .mod-copy h3 {
    margin: 0 0 3px;
    font-size: 0.98rem;
    color: var(--ink);
  }

  .mod-copy p {
    margin: 0;
    font-size: 0.83rem;
    color: var(--muted);
    line-height: 1.45;
  }

  .mod-meter {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .meter-meta {
    display: flex;
    justify-content: space-between;
    font-size: 0.74rem;
    color: var(--muted);
  }

  .bar-track {
    height: 6px;
    border-radius: 3px;
    background: var(--rule);
    overflow: hidden;
  }

  .bar-fill {
    height: 100%;
    border-radius: 3px;
    background: var(--accent-fill);
  }

  .mod-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  .mod-actions .btn-secondary {
    padding: 7px 12px;
    font-size: 0.8rem;
    white-space: nowrap;
  }

  .sqlite-panel {
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .sq-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
  }

  .sq-head h2 {
    margin: 0 0 4px;
    font-size: 1.05rem;
  }

  .sq-meta {
    margin: 0;
    font-size: 0.78rem;
    color: var(--muted);
  }

  .sq-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  .sq-actions .btn-secondary,
  .import-label {
    padding: 7px 12px;
    font-size: 0.8rem;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    white-space: nowrap;
  }

  .sq-msg {
    padding: 8px 12px;
    border-radius: 7px;
    background: var(--sage-tint);
    border: 1px solid var(--sage);
    color: var(--sage);
    font-size: 0.84rem;
    font-weight: 600;
  }

  .sq-inspector {
    border-top: 1px solid var(--rule);
    padding-top: 12px;
  }

  .sq-inspector summary {
    cursor: pointer;
    font-size: 0.84rem;
    font-weight: 600;
    color: var(--muted);
  }

  .sq-inspector[open] summary {
    color: var(--ink);
    margin-bottom: 10px;
  }

  .sq-inspector-body {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .preset-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .mini-pill {
    padding: 4px 10px;
    border-radius: 6px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--muted);
    font-family: var(--font-mono);
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
  }

  .mini-pill.active {
    background: var(--accent-btn);
    border-color: var(--accent-btn);
    color: var(--accent-btn-text);
  }

  .sql-preview {
    padding: 10px 12px;
    border-radius: var(--radius-md);
    background: var(--paper);
    border: 1px solid var(--rule);
  }

  .sql-query {
    display: block;
    font-size: 0.74rem;
    color: var(--soft);
    margin-bottom: 8px;
    overflow-x: auto;
  }

  .sql-empty {
    margin: 0;
    font-size: 0.82rem;
    color: var(--muted);
  }

  .table-wrap {
    overflow-x: auto;
  }

  .sql-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.74rem;
  }

  .sql-table th,
  .sql-table td {
    text-align: left;
    padding: 5px 8px;
    border-bottom: 1px solid var(--rule);
    max-width: 240px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sql-table th {
    color: var(--accent);
  }

  .notes-block {
    border-top: 1px solid var(--rule);
    padding-top: 12px;
  }

  .notes-block h3 {
    margin: 0 0 8px;
    font-size: 0.92rem;
  }

  .notes-list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .note-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border-radius: 6px;
    background: var(--paper-elevated);
    border: 1px solid var(--rule);
    font-size: 0.84rem;
  }

  .note-status {
    font-size: 0.68rem;
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--accent-tint);
    color: var(--accent);
    margin-right: 6px;
  }

  .del-note {
    border: 1px solid var(--rule-strong);
    background: transparent;
    color: var(--muted);
    border-radius: 6px;
    padding: 2px 8px;
    cursor: pointer;
  }

  .reset-row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .confirm-text {
    font-size: 0.88rem;
    color: var(--accent);
    font-weight: 600;
  }

  @media (max-width: 780px) {
    .mod-row {
      grid-template-columns: 32px minmax(0, 1fr);
      gap: 10px;
    }

    .mod-meter {
      grid-column: 2;
    }

    .mod-actions {
      grid-column: 2;
      justify-content: flex-start;
    }
  }
</style>
