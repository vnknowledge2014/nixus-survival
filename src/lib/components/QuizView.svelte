<script lang="ts">
  import { MODULES } from '../curriculum/meta';
  import type { QuizDef } from '../curriculum/types';
  import { appStore } from '../state/store.svelte';

  interface Props {
    quiz: QuizDef;
  }

  let { quiz }: Props = $props();

  let inputAnswers = $state<Record<string, string>>({});
  let choiceAnswers = $state<Record<string, number>>({});
  let submitted = $state(false);

  $effect(() => {
    void quiz.id;
    inputAnswers = {};
    choiceAnswers = {};
    submitted = false;
  });

  function isQuestionCorrect(qId: string): boolean {
    const q = quiz.questions.find((item) => item.id === qId);
    if (!q) return false;
    if (q.kind === 'input') {
      const val = (inputAnswers[q.id] ?? '').trim();
      return q.acceptedPatterns.some((pat) => new RegExp(pat).test(val));
    }
    return choiceAnswers[q.id] === q.correctIndex;
  }

  const score = $derived(
    quiz.questions.filter((q) => isQuestionCorrect(q.id)).length,
  );

  const nextRoute = $derived(appStore.getNextRouteAfterQuiz(quiz.id));
  const modCode = $derived(
    MODULES.find((m) => m.id === quiz.moduleId)?.code ?? String(quiz.moduleId),
  );

  function tokenizeInline(raw: string): { kind: 'text' | 'code'; value: string }[] {
    const out: { kind: 'text' | 'code'; value: string }[] = [];
    const regex = /(`[^`]+`)/g;
    let lastIdx = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(raw)) !== null) {
      if (match.index > lastIdx) {
        out.push({ kind: 'text', value: raw.slice(lastIdx, match.index) });
      }
      out.push({ kind: 'code', value: match[0].slice(1, -1) });
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < raw.length) {
      out.push({ kind: 'text', value: raw.slice(lastIdx) });
    }
    return out;
  }

  function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    submitted = true;
    appStore.recordQuizScore(quiz.id, score, quiz.questions.length);
    appStore.announce(
      appStore.locale === 'vi'
        ? `Kết quả: ${score} trên ${quiz.questions.length} câu đúng`
        : `Scored ${score} out of ${quiz.questions.length}`,
    );
  }

  function resetQuiz() {
    inputAnswers = {};
    choiceAnswers = {};
    submitted = false;
  }
</script>

<article class="quiz-view">
  <header class="quiz-header card">
    <p class="quiz-crumb mono">Module {modCode}</p>
    <h1>{appStore.t(quiz.title)}</h1>
    <p>{appStore.t(quiz.description)}</p>
    {#if submitted}
      <div class="score-banner" class:perfect={score === quiz.questions.length}>
        <strong class="mono tabular">
          {score} / {quiz.questions.length}
        </strong>
        <span>
          {score === quiz.questions.length
            ? appStore.locale === 'vi'
              ? 'Xuất sắc! Bạn đã nắm vững toàn bộ kiến thức module này.'
              : 'Perfect score! You mastered every command in this module.'
            : appStore.locale === 'vi'
              ? 'Xem giải thích từng câu bên dưới và thử lại để đạt điểm tuyệt đối.'
              : 'Review the explanations below and retry for a perfect score.'}
        </span>
      </div>
    {/if}
  </header>

  <form class="question-list" onsubmit={handleSubmit}>
    {#each quiz.questions as q, idx (q.id)}
      {@const correct = submitted && isQuestionCorrect(q.id)}
      {@const wrong = submitted && !isQuestionCorrect(q.id)}
      <section class="q-card card" class:correct class:wrong>
        <div class="q-meta">
          <span class="mono">Q{idx + 1}</span>
          {#if submitted}
            <span class="q-badge" class:ok={correct}>
              {correct
                ? appStore.locale === 'vi' ? '✓ Chính xác' : '✓ Correct'
                : appStore.locale === 'vi' ? '✕ Chưa đúng' : '✕ Needs review'}
            </span>
          {/if}
        </div>

        <h2>
          {#each tokenizeInline(appStore.t(q.prompt)) as seg, sIdx (sIdx)}
            {#if seg.kind === 'code'}<code class="q-inline-code">{seg.value}</code>{:else}{seg.value}{/if}
          {/each}
        </h2>

        {#if q.kind === 'input'}
          <label for={`quiz-in-${q.id}`} class="visually-hidden">
            {appStore.t(q.prompt)}
          </label>
          <input
            id={`quiz-in-${q.id}`}
            type="text"
            class="q-input mono"
            autocomplete="off"
            spellcheck="false"
            placeholder={q.placeholder ?? (appStore.locale === 'vi' ? 'Gõ lệnh tại đây...' : 'Type command here...')}
            value={inputAnswers[q.id] ?? ''}
            oninput={(e) => {
              inputAnswers = { ...inputAnswers, [q.id]: (e.target as HTMLInputElement).value };
            }}
          />
        {:else}
          <div class="choice-group" role="radiogroup" aria-label={appStore.t(q.prompt)}>
            {#each q.options as opt, oIdx (oIdx)}
              <label class="choice-opt" class:selected={choiceAnswers[q.id] === oIdx}>
                <input
                  type="radio"
                  name={q.id}
                  checked={choiceAnswers[q.id] === oIdx}
                  onchange={() => {
                    choiceAnswers = { ...choiceAnswers, [q.id]: oIdx };
                  }}
                />
                <span>
                  {#each tokenizeInline(appStore.t(opt)) as seg, sIdx (sIdx)}
                    {#if seg.kind === 'code'}<code class="q-inline-code">{seg.value}</code>{:else}{seg.value}{/if}
                  {/each}
                </span>
              </label>
            {/each}
          </div>
        {/if}

        {#if submitted}
          <div class="explain-box">
            {#if q.kind === 'input' && wrong}
              <div class="ans-sample mono">
                {appStore.locale === 'vi' ? 'Đáp án mẫu:' : 'Expected:'} <code>{q.exampleAnswer}</code>
              </div>
            {/if}
            <p>
              {#each tokenizeInline(appStore.t(q.explanation)) as seg, sIdx (sIdx)}
                {#if seg.kind === 'code'}<code class="q-inline-code">{seg.value}</code>{:else}{seg.value}{/if}
              {/each}
            </p>
          </div>
        {/if}
      </section>
    {/each}

    <div class="quiz-footer">
      <button type="submit" class="btn-primary">
        {appStore.locale === 'vi' ? 'Chấm điểm Quiz' : 'Check Answers'}
      </button>
      {#if submitted}
        <button type="button" class="btn-secondary" onclick={resetQuiz}>
          {appStore.locale === 'vi' ? 'Làm lại' : 'Retry Quiz'}
        </button>
        {#if nextRoute}
          <button
            type="button"
            class="btn-secondary"
            onclick={() => appStore.openLesson(nextRoute.id, 0)}
          >
            {appStore.locale === 'vi' ? 'Sang Module tiếp theo →' : 'Continue to Next Module →'}
          </button>
        {:else}
          <button
            type="button"
            class="btn-secondary"
            onclick={() => appStore.setTab('progress')}
          >
            {appStore.locale === 'vi' ? 'Xem tổng kết tiến độ →' : 'View Overall Progress →'}
          </button>
        {/if}
      {/if}
    </div>
  </form>
</article>

<style>
  .quiz-view {
    max-width: 820px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .quiz-header {
    padding: 22px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .quiz-header h1 {
    margin: 0;
    font-size: 1.55rem;
    letter-spacing: -0.02em;
  }

  .quiz-header p {
    margin: 0;
    color: var(--muted);
  }

  .quiz-crumb {
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--accent);
  }

  .score-banner {
    margin-top: 8px;
    padding: 12px 14px;
    border-radius: 10px;
    background: var(--accent-tint);
    border: 1px solid var(--accent-tint-strong);
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .score-banner.perfect {
    background: var(--sage-tint);
    border-color: var(--sage);
  }

  .question-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .q-card {
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .q-card.correct {
    border-color: var(--sage);
  }

  .q-card.wrong {
    border-color: var(--accent);
  }

  .q-meta {
    display: flex;
    justify-content: space-between;
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--soft);
  }

  .q-badge {
    color: var(--accent);
  }

  .q-badge.ok {
    color: var(--sage);
  }

  .q-card h2 {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.45;
  }

  .q-inline-code {
    font-size: 0.88em;
    padding: 1px 5px;
    border-radius: 5px;
    background: var(--paper);
    border: 1px solid var(--rule-strong);
    color: var(--accent);
  }

  .q-input {
    width: 100%;
    padding: 10px 12px;
    border-radius: 8px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    font-size: 0.92rem;
  }

  .choice-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .choice-opt {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 8px;
    border: 1px solid var(--rule);
    background: var(--paper-elevated);
    cursor: pointer;
    font-size: 0.9rem;
  }

  .choice-opt.selected {
    border-color: var(--accent);
    background: var(--accent-tint);
  }

  .explain-box {
    padding: 10px 12px;
    border-radius: 8px;
    background: var(--paper);
    border-left: 3px solid var(--rule-strong);
    font-size: 0.85rem;
    color: var(--muted);
  }

  .explain-box p {
    margin: 0;
  }

  .ans-sample {
    margin-bottom: 4px;
    color: var(--accent);
    font-weight: 700;
  }

  .quiz-footer {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    padding-bottom: 28px;
  }
</style>
