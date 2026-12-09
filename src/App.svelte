<script lang="ts">
  import { flushSync, onMount } from 'svelte';
  import LessonStage from './lib/components/LessonStage.svelte';
  import NarrativeCard from './lib/components/NarrativeCard.svelte';
  import SearchDialog from './lib/components/SearchDialog.svelte';
  import Sidebar from './lib/components/Sidebar.svelte';
  import TelemetryCard from './lib/components/TelemetryCard.svelte';
  import TerminalPanel from './lib/components/TerminalPanel.svelte';
  import TopBar from './lib/components/TopBar.svelte';
  import { getCachedLesson, getCachedQuiz, loadLesson, loadQuiz } from './lib/curriculum/loader';
  import type { LessonDef, QuizDef } from './lib/curriculum/types';
  import { runShellCommand } from './lib/linux/shell';
  import type { LinuxState } from './lib/linux/types';
  import { createScenario } from './lib/linux/zooPreset';
  import { appStore } from './lib/state/store.svelte';

  let activeLesson = $state<LessonDef | null>(getCachedLesson(appStore.activeLessonId) ?? null);
  let activeQuiz = $state<QuizDef | null>(null);
  let linuxState = $state<LinuxState>(createScenario('animals-dir'));
  let lastRenderedLessonId: string | null = null;

  function withLessonViewTransition(apply: () => void) {
    if (
      typeof document === 'undefined' ||
      typeof document.startViewTransition !== 'function' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      apply();
      return;
    }
    try {
      const vt = document.startViewTransition(() => {
        flushSync(apply);
      });
      vt.updateCallbackDone.catch(() => {});
      vt.ready.catch(() => {});
      vt.finished.catch(() => {});
    } catch {
      apply();
    }
  }

  // Lazy view & AI drawer components (zero SQLite / AI overhead on initial learn route)
  let RoadmapComp = $state<typeof import('./lib/components/RoadmapView.svelte').default | null>(null);
  let NixHubComp = $state<typeof import('./lib/components/NixHubView.svelte').default | null>(null);
  let CheatsheetComp = $state<typeof import('./lib/components/CheatsheetView.svelte').default | null>(null);
  let SandboxComp = $state<typeof import('./lib/components/SandboxView.svelte').default | null>(null);
  let ProgressComp = $state<typeof import('./lib/components/ProgressView.svelte').default | null>(null);
  let QuizComp = $state<typeof import('./lib/components/QuizView.svelte').default | null>(null);
  let AiTutorComp = $state<typeof import('./lib/components/AiTutorDrawer.svelte').default | null>(null);

  onMount(() => {
    appStore.init();
    return () => appStore.destroy();
  });

  // Load lesson dynamically whenever activeLessonId changes
  $effect(() => {
    const id = appStore.activeLessonId;
    const isSwitch = lastRenderedLessonId !== null && lastRenderedLessonId !== id;
    const applyLoaded = (loaded: LessonDef) => {
      const update = () => {
        activeLesson = loaded;
        linuxState = createScenario(loaded.scenario);
        lastRenderedLessonId = loaded.id;
      };
      if (isSwitch) {
        withLessonViewTransition(update);
      } else {
        update();
      }
    };

    const cached = getCachedLesson(id);
    if (cached) {
      applyLoaded(cached);
    } else {
      loadLesson(id).then((loaded) => {
        if (loaded && appStore.activeLessonId === id) {
          applyLoaded(loaded);
        }
      });
    }
  });

  // Load quiz dynamically when activeQuizId is set
  $effect(() => {
    const qId = appStore.activeQuizId;
    if (!qId) {
      activeQuiz = null;
      return;
    }
    const cached = getCachedQuiz(qId);
    if (cached) {
      activeQuiz = cached;
    } else {
      loadQuiz(qId).then((loaded) => {
        if (loaded && appStore.activeQuizId === qId) {
          activeQuiz = loaded;
        }
      });
    }
    if (!QuizComp) {
      import('./lib/components/QuizView.svelte').then((m) => (QuizComp = m.default));
    }
  });

  // Load secondary tabs and AI drawer strictly on demand
  $effect(() => {
    if (appStore.activeTab === 'roadmap' && !RoadmapComp) {
      import('./lib/components/RoadmapView.svelte').then((m) => (RoadmapComp = m.default));
    } else if (appStore.activeTab === 'ecosystem' && !NixHubComp) {
      import('./lib/components/NixHubView.svelte').then((m) => (NixHubComp = m.default));
    } else if (appStore.activeTab === 'cheatsheet' && !CheatsheetComp) {
      import('./lib/components/CheatsheetView.svelte').then((m) => (CheatsheetComp = m.default));
    } else if (appStore.activeTab === 'sandbox' && !SandboxComp) {
      import('./lib/components/SandboxView.svelte').then((m) => (SandboxComp = m.default));
    } else if (appStore.activeTab === 'progress' && !ProgressComp) {
      import('./lib/components/ProgressView.svelte').then((m) => (ProgressComp = m.default));
    }
  });

  $effect(() => {
    if (appStore.aiTutorOpen && !AiTutorComp) {
      import('./lib/components/AiTutorDrawer.svelte').then((m) => (AiTutorComp = m.default));
    }
  });

  const clampedStep = $derived(
    activeLesson
      ? Math.min(Math.max(0, appStore.activeStepIndex), activeLesson.steps.length - 1)
      : 0,
  );

  function executeCommand(rawCmd: string): { output: string; error: string | null; cwd: string } {
    const prevState = $state.snapshot(linuxState) as LinuxState;
    const res = runShellCommand(prevState, rawCmd);
    linuxState = res.nextState;

    if (activeLesson) {
      const step = activeLesson.steps[clampedStep];
      if (step?.task) {
        const ok = step.task.validate({
          rawCommand: rawCmd,
          prevState,
          result: res,
        });
        if (ok) {
          appStore.markStepCompleted(activeLesson.id, clampedStep, activeLesson.steps.length);
          appStore.announce(
            appStore.locale === 'vi' ? 'Hoàn thành nhiệm vụ bước này!' : 'Step challenge completed!',
          );
        }
      }
    }

    return { output: res.output, error: res.error, cwd: res.nextState.cwd };
  }

  function resetScenario() {
    if (!activeLesson) return;
    linuxState = createScenario(activeLesson.scenario);
    appStore.announce(appStore.locale === 'vi' ? 'Đã đặt lại terminal' : 'Terminal scenario reset');
  }

  function selectStep(idx: number) {
    if (!activeLesson) return;
    const clamped = Math.min(Math.max(0, idx), activeLesson.steps.length - 1);
    const curStep = activeLesson.steps[clampedStep];
    if (curStep && !curStep.task) {
      appStore.markStepCompleted(activeLesson.id, clampedStep, activeLesson.steps.length);
    }
    appStore.setStep(clamped);
  }

  function prevStep() {
    if (clampedStep > 0) {
      selectStep(clampedStep - 1);
    }
  }

  function nextStep() {
    if (!activeLesson) return;
    const curStep = activeLesson.steps[clampedStep];
    if (curStep && !curStep.task) {
      appStore.markStepCompleted(activeLesson.id, clampedStep, activeLesson.steps.length);
    }
    if (clampedStep + 1 < activeLesson.steps.length) {
      appStore.setStep(clampedStep + 1);
    } else {
      appStore.markLessonCompleted(activeLesson.id);
      const nextRoute = appStore.getNextRouteAfterLesson(activeLesson.id);
      if (nextRoute?.kind === 'lesson') {
        appStore.openLesson(nextRoute.id, 0);
      } else if (nextRoute?.kind === 'quiz') {
        appStore.openQuiz(nextRoute.id);
      } else if (nextRoute?.kind === 'sandbox') {
        appStore.openInSandbox(nextRoute.commandHint ?? '');
      } else if (nextRoute?.kind === 'roadmap') {
        appStore.setTab('roadmap');
      } else {
        appStore.setTab('sandbox');
      }
    }
  }

  function onGlobalKeydown(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      appStore.searchOpen = !appStore.searchOpen;
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
      e.preventDefault();
      appStore.aiTutorOpen = !appStore.aiTutorOpen;
      return;
    }

    if (appStore.searchOpen || appStore.aiTutorOpen || appStore.activeTab !== 'learn' || appStore.activeQuizId) return;

    const target = e.target as HTMLElement | null;
    const tag = target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
      return;
    }

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevStep();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextStep();
    }
  }
</script>

<svelte:window onkeydown={onGlobalKeydown} />

<a href="#main-content" class="skip-link">
  {appStore.locale === 'vi' ? 'Chuyển tới nội dung chính' : 'Skip to main content'}
</a>

<TopBar />

<div class="app-shell" class:tutor-open={appStore.aiTutorOpen}>
  {#if appStore.activeTab === 'learn'}
    <Sidebar />
  {/if}

  <main id="main-content" class="main-area" tabindex="-1">
    {#if appStore.activeTab === 'learn'}
      {#if appStore.activeQuizId && activeQuiz && QuizComp}
        <QuizComp quiz={activeQuiz} />
      {:else if activeLesson}
        <div class="learn-grid">
          <LessonStage
            lesson={activeLesson}
            {linuxState}
            stepIndex={clampedStep}
            onSelectStep={selectStep}
            onRunCommand={executeCommand}
          />

          <div class="right-rail">
            <NarrativeCard
              lesson={activeLesson}
              stepIndex={clampedStep}
              onPrev={prevStep}
              onNext={nextStep}
              onRunSuggested={executeCommand}
            />

            <TerminalPanel
              {linuxState}
              quickCommands={activeLesson.commands}
              onExecute={executeCommand}
              onReset={resetScenario}
            />

            <TelemetryCard
              kind={activeLesson.diagramKind}
              {linuxState}
              targetPermPath={activeLesson.steps[clampedStep]?.visualFocus?.chmodTarget}
            />
          </div>
        </div>
      {:else}
        <div class="loading-box card">
          {appStore.locale === 'vi' ? 'Đang tải bài học...' : 'Loading lesson...'}
        </div>
      {/if}
    {:else if appStore.activeTab === 'roadmap'}
      {#if RoadmapComp}
        <RoadmapComp />
      {:else}
        <div class="loading-box card">
          {appStore.locale === 'vi' ? 'Đang mở lộ trình...' : 'Loading roadmap...'}
        </div>
      {/if}
    {:else if appStore.activeTab === 'ecosystem'}
      {#if NixHubComp}
        <NixHubComp />
      {:else}
        <div class="loading-box card">
          {appStore.locale === 'vi' ? 'Đang mở Trung tâm Hệ sinh thái...' : 'Loading Ecosystem Hub...'}
        </div>
      {/if}
    {:else if appStore.activeTab === 'sandbox' && SandboxComp}
      <SandboxComp />
    {:else if appStore.activeTab === 'cheatsheet' && CheatsheetComp}
      <CheatsheetComp />
    {:else if appStore.activeTab === 'progress'}
      {#if ProgressComp}
        <ProgressComp />
      {:else}
        <div class="loading-box card">
          {appStore.locale === 'vi' ? 'Đang tải tiến độ & SQLite...' : 'Loading progress & SQLite...'}
        </div>
      {/if}
    {/if}
  </main>
</div>

{#if appStore.aiTutorOpen && AiTutorComp}
  <button
    type="button"
    class="tutor-backdrop"
    aria-label={appStore.locale === 'vi' ? 'Đóng AI Tutor' : 'Close AI Tutor'}
    onclick={() => (appStore.aiTutorOpen = false)}
  ></button>
  <AiTutorComp
    cwd={linuxState.cwd}
    onRunTerminalCommand={appStore.activeTab === 'learn' ? executeCommand : undefined}
  />
{/if}

<SearchDialog />

<div class="visually-hidden" aria-live="polite" aria-atomic="true">
  {appStore.announcement}
</div>

<style>
  .app-shell {
    display: flex;
    min-height: calc(100dvh - 58px);
  }

  .main-area {
    flex: 1;
    min-width: 0;
    padding: 20px 22px 36px;
    outline: none;
    transition: padding-right 180ms ease;
  }

  .tutor-backdrop {
    display: none;
  }

  @media (min-width: 1280px) {
    .app-shell.tutor-open .main-area {
      padding-right: 452px;
    }
  }

  @media (max-width: 1279px) {
    .tutor-backdrop {
      display: block;
      position: fixed;
      inset: 58px 0 0 0;
      z-index: 47;
      border: 0;
      background: rgba(12, 15, 18, 0.42);
      cursor: pointer;
    }
  }

  .learn-grid {
    max-width: 1320px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(330px, 0.95fr);
    gap: 18px;
    align-items: start;
  }

  .right-rail {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .loading-box {
    max-width: 480px;
    margin: 40px auto;
    padding: 28px;
    text-align: center;
    color: var(--muted);
  }

  @media (max-width: 1024px) {
    .learn-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 640px) {
    .main-area {
      padding: 14px 12px 28px;
    }
  }
</style>
