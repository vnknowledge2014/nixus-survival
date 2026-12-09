<script lang="ts">
  import type { LessonDef } from '../curriculum/types';
  import { appStore } from '../state/store.svelte';

  interface Props {
    lesson: LessonDef;
    stepIndex: number;
    onPrev: () => void;
    onNext: () => void;
    onRunSuggested: (cmd: string) => void;
  }

  let { lesson, stepIndex, onPrev, onNext, onRunSuggested }: Props = $props();
  let showHint = $state(false);
  let activeLineIdx = $state<number>(0);
  let InlineNixEval = $state<typeof import('./wasm/InlineNixEvalBox.svelte').default | null>(null);

  $effect(() => {
    // Reset hint disclosure and code line selection when changing step or lesson
    void lesson.id;
    void stepIndex;
    showHint = false;
    activeLineIdx = 0;
  });

  const step = $derived(lesson.steps[stepIndex] ?? lesson.steps[0]);

  $effect(() => {
    if (step?.nixEvalExercise && !InlineNixEval) {
      import('./wasm/InlineNixEvalBox.svelte').then((m) => (InlineNixEval = m.default));
    }
  });
  const isLastStep = $derived(stepIndex >= lesson.steps.length - 1);
  const nextStep = $derived(lesson.steps[stepIndex + 1]);
  const isTaskDone = $derived(
    (appStore.completedSteps[lesson.id] ?? []).includes(stepIndex),
  );

  const nextRoute = $derived(appStore.getNextRouteAfterLesson(lesson.id));

  type Segment = { kind: 'text' | 'code' | 'bold'; value: string };

  function tokenizeRichText(raw: string): Segment[] {
    const out: Segment[] = [];
    const regex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
    let lastIdx = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(raw)) !== null) {
      if (match.index > lastIdx) {
        out.push({ kind: 'text', value: raw.slice(lastIdx, match.index) });
      }
      const token = match[0];
      if (token.startsWith('`')) {
        out.push({ kind: 'code', value: token.slice(1, -1) });
      } else {
        out.push({ kind: 'bold', value: token.slice(2, -2) });
      }
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < raw.length) {
      out.push({ kind: 'text', value: raw.slice(lastIdx) });
    }
    return out;
  }
</script>

<section class="narrative card" aria-label={appStore.locale === 'vi' ? 'Nội dung bước học' : 'Step explanation'}>
  <div class="meta-row">
    <span class="step-counter mono tabular">
      {appStore.locale === 'vi' ? 'BƯỚC' : 'STEP'} {stepIndex + 1} / {lesson.steps.length}
    </span>
    <span class="micro-badge">{appStore.t(step.badge)}</span>
  </div>

  <h2>{appStore.t(step.title)}</h2>

  <p class="prose">
    {#each tokenizeRichText(appStore.t(step.narrative)) as seg, idx (idx)}
      {#if seg.kind === 'code'}
        <code class="inline-code">{seg.value}</code>
      {:else if seg.kind === 'bold'}
        <strong>{seg.value}</strong>
      {:else}
        {seg.value}
      {/if}
    {/each}
  </p>

  {#if step.notice}
    <div class="notice-box">
      <div class="notice-label">{appStore.locale === 'vi' ? 'LƯU Ý' : 'NOTICE'}</div>
      <p class="notice-body">
        {#each tokenizeRichText(appStore.t(step.notice)) as seg, idx (idx)}
          {#if seg.kind === 'code'}
            <code class="inline-code">{seg.value}</code>
          {:else if seg.kind === 'bold'}
            <strong>{seg.value}</strong>
          {:else}
            {seg.value}
          {/if}
        {/each}
      </p>
    </div>
  {/if}

  {#if step.codeWalkthrough}
    {@const cw = step.codeWalkthrough}
    {@const selectedLine = cw.lines[activeLineIdx] ?? cw.lines[0]}
    <div class="walkthrough-box">
      <div class="wt-head">
        <span class="wt-title">
          <span class="wt-lang mono">{cw.language.toUpperCase()}</span>
          {appStore.t(cw.title)}
        </span>
        {#if cw.filename}
          <code class="wt-file mono">{cw.filename}</code>
        {/if}
      </div>

      <div class="wt-code" role="group" aria-label={appStore.t(cw.title)}>
        {#each cw.lines as entry, idx (`${idx}-${entry.line}`)}
          {@const selected = idx === activeLineIdx}
          <button
            type="button"
            class="wt-line"
            class:selected
            class:hl={Boolean(entry.highlight)}
            aria-pressed={selected}
            onclick={() => (activeLineIdx = idx)}
          >
            <span class="wt-num mono tabular">{idx + 1}</span>
            <code class="wt-src mono">{entry.line}</code>
          </button>
        {/each}
      </div>

      {#if selectedLine}
        <div class="wt-note">
          <span class="wt-note-tag mono">L{Math.min(activeLineIdx + 1, cw.lines.length)}</span>
          <span>
            {#each tokenizeRichText(appStore.t(selectedLine.note)) as seg, idx (idx)}
              {#if seg.kind === 'code'}
                <code class="inline-code">{seg.value}</code>
              {:else if seg.kind === 'bold'}
                <strong>{seg.value}</strong>
              {:else}
                {seg.value}
              {/if}
            {/each}
          </span>
        </div>
      {/if}
    </div>
  {/if}

  {#if step.nixEvalExercise}
    {#if InlineNixEval}
      <InlineNixEval exercise={step.nixEvalExercise} stepKey={step.id} />
    {:else}
      <div class="inx-loading mono">
        {appStore.locale === 'vi' ? 'Đang nạp Rust WASM Nix…' : 'Loading Rust WASM Nix evaluator…'}
      </div>
    {/if}
  {/if}

  {#if step.task}
    {@const isFixBug = step.task.challengeKind === 'fix-bug'}
    <div class="task-box" class:done={isTaskDone} class:fix-bug={isFixBug && !isTaskDone}>
      <div class="task-head">
        <span class="task-kicker" class:bug-kicker={isFixBug}>
          {#if isFixBug}
            {appStore.locale === 'vi' ? 'GỠ LỖI THỰC TẾ · FIX THE BUG' : 'FIX THE BUG · DIAGNOSTIC'}
          {:else}
            {appStore.locale === 'vi' ? 'NHIỆM VỤ TERMINAL' : 'TERMINAL CHALLENGE'}
          {/if}
        </span>
        <span class="task-status">
          {#if isTaskDone}
            ✓ {appStore.locale === 'vi' ? 'Hoàn thành' : 'Completed'}
          {:else}
            {appStore.locale === 'vi' ? 'Chờ thực hiện' : 'Pending'}
          {/if}
        </span>
      </div>

      {#if step.task.symptom}
        <p class="symptom-line">
          <span class="symptom-label mono">{appStore.locale === 'vi' ? 'TRIỆU CHỨNG:' : 'SYMPTOM:'}</span>
          {#each tokenizeRichText(appStore.t(step.task.symptom)) as seg, idx (idx)}
            {#if seg.kind === 'code'}
              <code class="inline-code">{seg.value}</code>
            {:else if seg.kind === 'bold'}
              <strong>{seg.value}</strong>
            {:else}
              {seg.value}
            {/if}
          {/each}
        </p>
      {/if}

      <p class="task-prompt">
        {#each tokenizeRichText(appStore.t(step.task.prompt)) as seg, idx (idx)}
          {#if seg.kind === 'code'}
            <code class="inline-code">{seg.value}</code>
          {:else}
            {seg.value}
          {/if}
        {/each}
      </p>

      <div class="task-actions">
        <button
          type="button"
          class="run-chip mono"
          onclick={() => onRunSuggested(step.task!.suggestedCmd)}
        >
          ▶ {step.task.suggestedCmd}
        </button>

        <button
          type="button"
          class="hint-btn"
          aria-expanded={showHint}
          onclick={() => (showHint = !showHint)}
        >
          {showHint
            ? appStore.locale === 'vi' ? 'Ẩn gợi ý' : 'Hide hint'
            : appStore.locale === 'vi' ? 'Gợi ý' : 'Show hint'}
        </button>
      </div>

      {#if showHint}
        <p class="hint-text">
          {#each tokenizeRichText(appStore.t(step.task.hint)) as seg, idx (idx)}
            {#if seg.kind === 'code'}
              <code class="inline-code">{seg.value}</code>
            {:else}
              {seg.value}
            {/if}
          {/each}
        </p>
      {/if}
    </div>
  {/if}

  <div class="nav-actions">
    <button
      type="button"
      class="btn-secondary"
      disabled={stepIndex === 0}
      onclick={onPrev}
    >
      ← {appStore.locale === 'vi' ? 'Quay lại' : 'Back'}
    </button>

    <button
      type="button"
      class="btn-primary next-btn"
      onclick={onNext}
    >
      {#if !isLastStep && nextStep}
        {appStore.locale === 'vi' ? 'Tiếp:' : 'Next:'} {appStore.t(nextStep.title)} →
      {:else if nextRoute?.kind === 'quiz'}
        {appStore.locale === 'vi' ? 'Làm bài Quiz cuối Module →' : 'Start Module Quiz →'}
      {:else if nextRoute?.kind === 'lesson'}
        {appStore.locale === 'vi' ? 'Sang bài tiếp theo →' : 'Next Lesson →'}
      {:else if nextRoute?.kind === 'roadmap'}
        {appStore.locale === 'vi' ? 'Mở Lộ trình →' : 'Open Roadmap →'}
      {:else}
        {appStore.locale === 'vi' ? 'Mở Sandbox tự do →' : 'Open Free Sandbox →'}
      {/if}
    </button>
  </div>
</section>

<style>
  .narrative {
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .meta-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .step-counter {
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--soft);
  }

  h2 {
    margin: 0;
    font-size: 1.2rem;
    font-weight: 700;
    letter-spacing: -0.015em;
  }

  .prose {
    margin: 0;
    color: var(--ink);
    font-size: 0.94rem;
    line-height: 1.6;
  }

  .inline-code {
    font-size: 0.85em;
    padding: 1px 5px;
    border-radius: 5px;
    background: var(--paper);
    border: 1px solid var(--rule-strong);
    color: var(--accent);
  }

  .notice-box {
    padding: 10px 12px;
    border-radius: var(--radius-sm);
    background: var(--accent-tint);
    border-left: 3px solid var(--accent);
  }

  .notice-label {
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    color: var(--accent);
    margin-bottom: 3px;
  }

  .notice-body {
    margin: 0;
    font-size: 0.86rem;
    color: var(--ink);
  }

  .task-box {
    padding: 12px;
    border-radius: var(--radius-md);
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .task-box.done {
    border-color: var(--sage);
    background: var(--sage-tint);
  }

  .task-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.73rem;
    font-weight: 700;
  }

  .task-kicker {
    letter-spacing: 0.06em;
    color: var(--muted);
  }

  .task-status {
    color: var(--soft);
  }

  .task-box.done .task-status {
    color: var(--sage);
  }

  .task-prompt {
    margin: 0;
    font-size: 0.88rem;
    font-weight: 600;
  }

  .task-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .run-chip {
    padding: 5px 10px;
    border-radius: 6px;
    border: 1px solid var(--accent-tint-strong);
    background: var(--accent-tint);
    color: var(--accent);
    font-size: 0.8rem;
    font-weight: 700;
  }

  .run-chip:hover {
    background: var(--accent-tint-strong);
  }

  .hint-btn {
    border: 1px solid var(--rule-strong);
    background: var(--paper);
    color: var(--muted);
    font-size: 0.78rem;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 6px;
  }

  .hint-text {
    margin: 2px 0 0;
    font-size: 0.83rem;
    color: var(--muted);
  }

  .nav-actions {
    display: flex;
    gap: 10px;
    margin-top: 4px;
  }

  .next-btn {
    flex: 1;
    justify-content: space-between;
    text-align: left;
  }

  .walkthrough-box {
    border: 1px solid var(--rule-strong);
    border-radius: var(--radius-md);
    background: var(--paper-elevated);
    overflow: hidden;
  }

  .wt-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 11px;
    border-bottom: 1px solid var(--rule);
    background: var(--paper);
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--ink);
  }

  .wt-title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .wt-lang {
    font-size: 0.68rem;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--accent-tint);
    color: var(--accent);
  }

  .wt-file {
    font-size: 0.72rem;
    color: var(--muted);
    flex-shrink: 0;
    white-space: nowrap;
  }

  .wt-code {
    display: flex;
    flex-direction: column;
    background: #1B1C1F;
    color: #F2EFE9;
    padding: 6px 0;
  }

  .wt-line {
    display: flex;
    align-items: baseline;
    gap: 10px;
    width: 100%;
    padding: 3px 10px;
    border: none;
    border-left: 3px solid transparent;
    background: transparent;
    color: inherit;
    text-align: left;
    cursor: pointer;
    font-size: 0.79rem;
    line-height: 1.45;
  }

  .wt-line:hover {
    background: rgba(255, 255, 255, 0.06);
  }

  .wt-line.hl {
    background: rgba(240, 138, 116, 0.09);
  }

  .wt-line.selected {
    background: rgba(240, 138, 116, 0.18);
    border-left-color: #F08A74;
  }

  .wt-num {
    min-width: 18px;
    text-align: right;
    color: #8A919C;
    user-select: none;
  }

  .wt-src {
    white-space: pre-wrap;
    word-break: break-word;
  }

  .wt-note {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 8px 11px;
    border-top: 1px solid var(--rule);
    background: var(--paper-card);
    font-size: 0.81rem;
    line-height: 1.45;
    color: var(--ink);
  }

  .wt-note-tag {
    flex-shrink: 0;
    font-size: 0.72rem;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--accent-tint);
    color: var(--accent);
  }

  .task-box.fix-bug {
    border-color: var(--accent-tint-strong);
    border-left: 3px solid var(--accent);
  }

  .task-kicker.bug-kicker {
    color: var(--accent);
  }

  .symptom-line {
    margin: 0;
    padding: 6px 9px;
    border-radius: 6px;
    background: var(--accent-tint);
    color: var(--ink);
    font-size: 0.81rem;
    line-height: 1.4;
  }

  .symptom-label {
    font-weight: 800;
    font-size: 0.71rem;
    color: var(--accent);
    margin-right: 4px;
  }

  .inx-loading {
    padding: 10px 12px;
    border-radius: var(--radius-md);
    border: 1px dashed var(--rule-strong);
    color: var(--muted);
    font-size: 0.78rem;
  }
</style>
