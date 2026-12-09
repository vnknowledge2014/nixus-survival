<script lang="ts">
  import { untrack } from 'svelte';
  import { buildLessonBridge } from '../curriculum/lessonTransitions';
  import type { LessonMeta } from '../curriculum/meta';
  import type { LessonDef, ModuleMeta } from '../curriculum/types';
  import { appStore } from '../state/store.svelte';

  interface Props {
    lesson: LessonDef;
    prevLesson?: LessonMeta;
    modMeta: ModuleMeta;
    onDismiss: () => void;
  }

  let { lesson, prevLesson, modMeta, onDismiss }: Props = $props();
  let closing = $state(false);
  let prevOpenedId = $state(untrack(() => lesson.id));

  $effect(() => {
    if (lesson.id !== prevOpenedId) {
      prevOpenedId = lesson.id;
      closing = false;
    }
  });

  const bridge = $derived(buildLessonBridge(lesson, prevLesson, modMeta));
  const vi = $derived(appStore.locale === 'vi');

  type Seg = { kind: 'text' | 'code' | 'bold'; value: string };
  function tokenizeInline(raw: string): Seg[] {
    const out: Seg[] = [];
    const rx = /(`[^`]+`|\*\*[^*]+\*\*)/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = rx.exec(raw)) !== null) {
      if (m.index > last) out.push({ kind: 'text', value: raw.slice(last, m.index) });
      const token = m[0];
      if (token.startsWith('`')) {
        out.push({ kind: 'code', value: token.slice(1, -1) });
      } else {
        out.push({ kind: 'bold', value: token.slice(2, -2) });
      }
      last = rx.lastIndex;
    }
    if (last < raw.length) out.push({ kind: 'text', value: raw.slice(last) });
    return out;
  }

  function canTransitionDisplay(): boolean {
    return (
      typeof CSS !== 'undefined' &&
      CSS.supports('transition-behavior', 'allow-discrete')
    );
  }

  function handleDismiss() {
    if (closing) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !canTransitionDisplay()) {
      onDismiss();
      return;
    }
    closing = true;
    setTimeout(() => {
      if (closing) {
        closing = false;
        onDismiss();
      }
    }, 240);
  }

  function handleTransitionEnd(e: TransitionEvent) {
    if (e.target === e.currentTarget && closing && e.propertyName === 'opacity') {
      closing = false;
      onDismiss();
    }
  }
</script>

<aside
  class="intro-banner card"
  data-closing={closing ? 'true' : undefined}
  ontransitionend={handleTransitionEnd}
  aria-label={vi ? 'Giới thiệu chuyển tiếp bài học' : 'Lesson transition introduction'}
>
  <div class="intro-top">
    <div class="intro-badges">
      <span class="intro-kicker mono">
        {vi ? 'CHUYỂN TIẾP BÀI HỌC' : 'LESSON BRIDGE'}
      </span>
      {#if prevLesson}
        <span class="intro-prev-pill">
          {vi ? 'Từ:' : 'From:'} <strong>{appStore.t(prevLesson.shortTitle)}</strong> → {appStore.t(lesson.shortTitle)}
        </span>
      {/if}
    </div>

    <button
      type="button"
      class="intro-start-btn"
      onclick={handleDismiss}
    >
      {vi ? 'Bắt đầu thực hành' : 'Start lab'}
    </button>
  </div>

  <p class="intro-narrative">
    {#each tokenizeInline(appStore.t(bridge.fromPrev)) as seg, i (i)}
      {#if seg.kind === 'code'}<code class="inline-code mono">{seg.value}</code>{:else if seg.kind === 'bold'}<strong>{seg.value}</strong>{:else}{seg.value}{/if}
    {/each}
  </p>

  <div class="intro-meta-row">
    <div class="intro-why">
      <span class="why-label mono">{vi ? 'ỨNG DỤNG:' : 'WHY IT MATTERS:'}</span>
      <span>
        {#each tokenizeInline(appStore.t(bridge.realWorldWhy)) as seg, i (i)}
          {#if seg.kind === 'code'}<code class="inline-code mono">{seg.value}</code>{:else if seg.kind === 'bold'}<strong>{seg.value}</strong>{:else}{seg.value}{/if}
        {/each}
      </span>
    </div>

    {#if bridge.concepts.length > 0}
      <div class="intro-concepts" aria-label={vi ? 'Khái niệm chính' : 'Key concepts'}>
        {#each bridge.concepts as concept (concept)}
          <code class="concept-pill mono">{concept}</code>
        {/each}
      </div>
    {/if}
  </div>

  {#if bridge.prereqHint}
    <p class="intro-prereq">
      <span class="mono">{vi ? 'Mẹo nhớ nhanh:' : 'Prerequisite recap:'}</span>
      {#each tokenizeInline(appStore.t(bridge.prereqHint)) as seg, i (i)}
        {#if seg.kind === 'code'}<code class="inline-code mono">{seg.value}</code>{:else if seg.kind === 'bold'}<strong>{seg.value}</strong>{:else}{seg.value}{/if}
      {/each}
    </p>
  {/if}
</aside>

<style>
  .intro-banner {
    padding: 13px 15px;
    border-left: 3px solid var(--accent);
    background: var(--paper-elevated);
    display: flex;
    flex-direction: column;
    gap: 8px;
    opacity: 1;
    transform: translateY(0);
    transition:
      opacity 220ms cubic-bezier(0.22, 1, 0.36, 1),
      transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
      display 220ms allow-discrete;
    transition-behavior: allow-discrete;
  }

  @starting-style {
    .intro-banner {
      opacity: 0;
      transform: translateY(-8px);
    }
  }

  .intro-banner[data-closing='true'] {
    opacity: 0;
    transform: translateY(-6px);
  }

  @media (prefers-reduced-motion: reduce) {
    .intro-banner {
      transition: none;
    }
  }

  .intro-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
  }

  .intro-badges {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }

  .intro-kicker {
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    color: var(--accent);
    padding: 2px 7px;
    border-radius: 5px;
    background: var(--accent-tint);
  }

  .intro-prev-pill {
    font-size: 0.77rem;
    color: var(--muted);
  }

  .intro-prev-pill strong {
    color: var(--ink);
  }

  .intro-start-btn {
    padding: 4px 11px;
    border-radius: 6px;
    border: 1px solid var(--accent);
    background: var(--accent-btn);
    color: var(--accent-btn-text);
    font-size: 0.76rem;
    font-weight: 700;
    cursor: pointer;
  }

  .intro-start-btn:hover {
    filter: brightness(0.95);
  }

  .intro-narrative {
    margin: 0;
    font-size: 0.88rem;
    line-height: 1.5;
    color: var(--ink);
  }

  .inline-code {
    font-size: 0.85em;
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--paper);
    border: 1px solid var(--rule-strong);
    color: var(--accent);
  }

  .intro-meta-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    padding-top: 6px;
    border-top: 1px solid var(--rule);
  }

  .intro-why {
    flex: 1 1 240px;
    font-size: 0.8rem;
    color: var(--muted);
    line-height: 1.45;
  }

  .why-label {
    font-size: 0.71rem;
    font-weight: 700;
    color: var(--ink);
    margin-right: 4px;
  }

  .intro-concepts {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .concept-pill {
    font-size: 0.73rem;
    padding: 2px 7px;
    border-radius: 5px;
    background: var(--paper);
    border: 1px solid var(--rule-strong);
    color: var(--ink);
  }

  .intro-prereq {
    margin: 0;
    font-size: 0.78rem;
    color: var(--soft);
  }
</style>
