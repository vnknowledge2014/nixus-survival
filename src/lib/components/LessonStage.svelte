<script lang="ts">
  import { LESSON_INDEX, MODULES } from '../curriculum/meta';
  import type { LessonDef } from '../curriculum/types';
  import type { LinuxState } from '../linux/types';
  import { appStore } from '../state/store.svelte';
  import DiagramHost from './diagrams/DiagramHost.svelte';
  import LessonTransitionIntro from './LessonTransitionIntro.svelte';

  interface Props {
    lesson: LessonDef;
    linuxState: LinuxState;
    stepIndex: number;
    onSelectStep: (idx: number) => void;
    onRunCommand: (cmd: string) => void;
  }

  let { lesson, linuxState, stepIndex, onSelectStep, onRunCommand }: Props = $props();

  const modMeta = $derived(MODULES.find((m) => m.id === lesson.moduleId)!);
  const currentStep = $derived(lesson.steps[stepIndex] ?? lesson.steps[0]);
  const completedSet = $derived(new Set(appStore.completedSteps[lesson.id] ?? []));
  const prevLessonMeta = $derived(
    appStore.previousLessonId ? LESSON_INDEX.find((l) => l.id === appStore.previousLessonId) : undefined,
  );
  const roadmapEntry = $derived(appStore.getRoadmapStepForLesson(lesson.id));
  const nextRoadmapStep = $derived(
    roadmapEntry ? appStore.getNextRoadmapStepAfter(roadmapEntry.step.id) : null,
  );
</script>

<div class="stage-col">
  {#if roadmapEntry}
    {@const rmStep = roadmapEntry.step}
    <aside class="rm-context-strip" aria-label={appStore.locale === 'vi' ? 'Ngữ cảnh lộ trình cá nhân' : 'Personalized roadmap context'}>
      <div class="rmc-main">
        <div class="rmc-meta mono tabular">
          {rmStep.phase} · {appStore.locale === 'vi' ? 'Chặng' : 'Step'} {roadmapEntry.index + 1}/{roadmapEntry.total}
        </div>
        {#if rmStep.rationale}
          <p class="rmc-why">{rmStep.rationale}</p>
        {/if}
      </div>
      <div class="rmc-actions">
        {#if rmStep.commandHint}
          <button
            type="button"
            class="rmc-btn"
            onclick={() => appStore.openInSandbox(rmStep.commandHint!)}
          >
            Sandbox
          </button>
        {/if}
        {#if rmStep.resourceUrl}
          <a
            href={rmStep.resourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            class="rmc-btn"
          >
            {appStore.locale === 'vi' ? 'Tài liệu' : 'Docs'}
          </a>
        {/if}
        {#if nextRoadmapStep}
          <button
            type="button"
            class="rmc-btn primary"
            onclick={() => appStore.openRoadmapStep(nextRoadmapStep)}
          >
            {appStore.locale === 'vi' ? 'Bước tiếp theo' : 'Next Step'}
          </button>
        {/if}
      </div>
    </aside>
  {/if}

  <!-- Header row matching architectural layout proportions -->
  <div class="lesson-header">
    <div class="lesson-title-wrap">
      <div class="crumb-row">
        <span class="module-chip mono">{modMeta.code}</span>
        <span class="crumb-text">{appStore.t(modMeta.title)}</span>
        <span class="crumb-dot" aria-hidden="true">·</span>
        <span class="crumb-lesson mono">
          {appStore.locale === 'vi'
            ? `BÀI ${lesson.order} / ${modMeta.lessonIds.length}`
            : `LESSON ${lesson.order} OF ${modMeta.lessonIds.length}`}
        </span>
      </div>
      <h1>{appStore.t(lesson.title)}</h1>
      <div class="cmd-chips">
        {#each lesson.commands as cmd (cmd)}
          <code class="cmd-chip">{cmd}</code>
        {/each}
      </div>
    </div>

    <div class="header-right">
      <button
        type="button"
        class="intro-toggle-btn"
        aria-expanded={appStore.introVisible}
        onclick={() => appStore.toggleLessonIntro()}
      >
        {appStore.locale === 'vi' ? 'Giới thiệu' : 'Intro'}
      </button>

      <!-- Miniature isometric emblem top-right -->
      <svg class="chapter-emblem" width="76" height="58" viewBox="0 0 76 58" fill="none" aria-hidden="true">
        <polygon points="38,24 68,12 38,2 8,12" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.4" />
        <polygon points="8,12 38,24 38,34 8,22" fill="var(--tray-fill)" stroke="var(--ink)" stroke-width="1.4" />
        <polygon points="38,24 68,12 68,22 38,34" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.4" />
        <polygon points="38,10 50,15 38,20 26,15" fill="var(--accent-blush)" stroke="var(--ink)" stroke-width="1.3" />
        <polygon points="26,15 38,20 38,26 26,21" fill="var(--cube-front)" stroke="var(--ink)" stroke-width="1.3" />
        <polygon points="38,20 50,15 50,21 38,26" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.3" />
      </svg>
    </div>
  </div>

  {#if appStore.introVisible}
    <LessonTransitionIntro
      {lesson}
      prevLesson={prevLessonMeta}
      {modMeta}
      onDismiss={() => appStore.dismissLessonIntro()}
    />
  {/if}

  <!-- Isometric Interactive Canvas -->
  <DiagramHost
    kind={lesson.diagramKind}
    {linuxState}
    lessonId={lesson.id}
    visualFocus={currentStep?.visualFocus}
    {onRunCommand}
  />

  <!-- Horizontal Stepper Rail -->
  <section class="stepper card" aria-label={appStore.locale === 'vi' ? 'Các bước trong bài' : 'In this lesson'}>
    <div class="stepper-head">
      <span class="stepper-kicker">
        {appStore.locale === 'vi' ? 'TRONG BÀI HỌC NÀY' : 'IN THIS LESSON'}
      </span>
      <span class="stepper-meta">
        <span class="kbd-hint-inline mono">← → {appStore.locale === 'vi' ? 'để chuyển bước' : 'to step'}</span>
        <span class="mono tabular">
          {appStore.locale === 'vi'
            ? `Bước ${stepIndex + 1} / ${lesson.steps.length}`
            : `Step ${stepIndex + 1} of ${lesson.steps.length}`}
        </span>
      </span>
    </div>

    <div class="stepper-track">
      {#each lesson.steps as step, idx (step.id)}
        {@const active = idx === stepIndex}
        {@const done = completedSet.has(idx)}
        <button
          type="button"
          class="stepper-node"
          class:active
          class:done
          aria-current={active ? 'step' : undefined}
          onclick={() => onSelectStep(idx)}
        >
          <span class="node-circle mono">{done ? '✓' : idx + 1}</span>
          <span class="node-title">{appStore.t(step.title)}</span>
        </button>
      {/each}
    </div>
  </section>
</div>

<style>
  .stage-col {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
    view-transition-name: lesson-stage;
  }

  .rm-context-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
    padding: 10px 14px;
    border: 1px solid var(--accent-tint-strong);
    border-left: 3px solid var(--accent);
    border-radius: var(--radius-md);
    background: var(--paper-card);
  }

  .rmc-main {
    flex: 1 1 220px;
    min-width: 0;
  }

  .rmc-meta {
    font-size: 0.74rem;
    font-weight: 700;
    color: var(--accent);
  }

  .rmc-why {
    margin: 2px 0 0;
    font-size: 0.82rem;
    color: var(--muted);
    line-height: 1.4;
  }

  .rmc-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .rmc-btn {
    padding: 4px 10px;
    border-radius: 6px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.76rem;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
    white-space: nowrap;
  }

  .rmc-btn:hover {
    border-color: var(--accent);
    color: var(--accent);
  }

  .rmc-btn.primary {
    background: var(--accent-btn);
    border-color: var(--accent-btn);
    color: var(--accent-btn-text);
  }

  .lesson-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
  }

  .lesson-title-wrap {
    min-width: 0;
  }

  .crumb-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: 0.78rem;
    color: var(--muted);
    margin-bottom: 4px;
  }

  .module-chip {
    padding: 1px 6px;
    border-radius: 5px;
    background: var(--tray-fill);
    color: var(--tray-ink);
    font-weight: 700;
  }

  .crumb-lesson {
    color: var(--soft);
    font-weight: 600;
  }

  h1 {
    margin: 0;
    font-size: clamp(1.35rem, 2.2vw, 1.85rem);
    font-weight: 800;
    letter-spacing: -0.025em;
    line-height: 1.2;
  }

  .cmd-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 8px;
  }

  .cmd-chip {
    font-size: 0.78rem;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 6px;
    background: var(--paper-card);
    border: 1px solid var(--rule-strong);
    color: var(--accent);
  }

  .header-right {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    flex-shrink: 0;
  }

  .intro-toggle-btn {
    padding: 5px 10px;
    border-radius: 7px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.76rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  .intro-toggle-btn:hover,
  .intro-toggle-btn[aria-expanded='true'] {
    border-color: var(--accent);
    color: var(--accent);
    background: var(--accent-tint);
  }

  .chapter-emblem {
    flex-shrink: 0;
  }

  .stepper {
    padding: 12px 14px;
  }

  .stepper-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 10px;
    font-size: 0.75rem;
    color: var(--muted);
  }

  .stepper-kicker {
    font-weight: 700;
    letter-spacing: 0.08em;
  }

  .stepper-meta {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .kbd-hint-inline {
    padding: 1px 6px;
    border-radius: 5px;
    border: 1px solid var(--rule);
    background: var(--paper);
    color: var(--soft);
  }

  .stepper-track {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
    gap: 8px;
  }

  .stepper-node {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 8px 6px;
    border-radius: 10px;
    border: 1px solid var(--rule);
    background: var(--paper-elevated);
    color: var(--muted);
    text-align: center;
    transition: border-color 140ms ease, background-color 140ms ease;
  }

  .stepper-node:hover {
    border-color: var(--accent);
    color: var(--ink);
  }

  .stepper-node.active {
    border-color: var(--accent);
    background: var(--accent-tint);
    color: var(--ink);
  }

  .node-circle {
    width: 24px;
    height: 24px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.76rem;
    font-weight: 700;
    border: 1px solid var(--rule-strong);
    background: var(--paper-card);
  }

  .stepper-node.active .node-circle {
    background: var(--accent-btn);
    border-color: var(--accent-btn);
    color: var(--accent-btn-text);
  }

  .stepper-node.done:not(.active) .node-circle {
    background: var(--sage-tint);
    border-color: var(--sage);
    color: var(--sage);
  }

  .node-title {
    font-size: 0.76rem;
    font-weight: 600;
    line-height: 1.25;
  }

  @media (max-width: 640px) {
    .chapter-emblem,
    .kbd-hint-inline {
      display: none;
    }
    .stepper-track {
      display: flex;
      overflow-x: auto;
      padding-bottom: 4px;
    }
    .stepper-node {
      min-width: 118px;
      flex-shrink: 0;
    }
  }
</style>
