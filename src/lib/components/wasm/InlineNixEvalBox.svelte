<script lang="ts">
  import type { NixEvalExercise } from '../../curriculum/types';
  import { appStore } from '../../state/store.svelte';
  import { evalNixWasm, type NixWasmEvalResult } from '../../wasm/nixEvalWasm';

  interface Props {
    exercise: NixEvalExercise;
    stepKey: string;
  }

  let { exercise, stepKey }: Props = $props();

  const vi = $derived(appStore.locale === 'vi');

  let code = $state<string>('');
  let running = $state(false);
  let result = $state<NixWasmEvalResult | null>(null);
  let loadError = $state<string | null>(null);
  let showMeta = $state<'none' | 'ast' | 'trace'>('none');

  $effect(() => {
    void stepKey;
    code = exercise.initialCode;
    result = null;
    loadError = null;
    showMeta = 'none';
  });

  async function runEval() {
    running = true;
    loadError = null;
    try {
      result = await evalNixWasm(code);
    } catch (err) {
      loadError = err instanceof Error ? err.message : String(err);
    } finally {
      running = false;
    }
  }

  function resetCode() {
    code = exercise.initialCode;
    result = null;
    loadError = null;
    showMeta = 'none';
  }

  function handleKeyDown(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      void runEval();
    }
  }
</script>

<div class="inline-nix-box" data-testid="inline-nix-eval">
  <div class="inx-head">
    <span class="inx-title">
      <span class="inx-badge mono">RUST WASM · REAL NIX</span>
      <span>{appStore.t(exercise.label)}</span>
    </span>
    <button type="button" class="inx-reset" onclick={resetCode}>
      {vi ? 'Khôi phục' : 'Reset'}
    </button>
  </div>

  <div class="inx-editor-wrap terminal-surface">
    <textarea
      class="inx-editor mono"
      rows="4"
      aria-label={appStore.t(exercise.label)}
      spellcheck="false"
      bind:value={code}
      onkeydown={handleKeyDown}
    ></textarea>
  </div>

  <div class="inx-bar">
    <div class="inx-bar-left">
      <button
        type="button"
        class="inx-run-btn mono"
        onclick={() => void runEval()}
        disabled={running}
      >
        {#if running}
          {vi ? 'Đang chạy…' : 'Running…'}
        {:else}
          ▶ Eval (Rust WASM)
        {/if}
      </button>

      {#if result}
        <button
          type="button"
          class="inx-meta-btn mono"
          class:active={showMeta === 'ast'}
          onclick={() => (showMeta = showMeta === 'ast' ? 'none' : 'ast')}
        >
          AST
        </button>
        <button
          type="button"
          class="inx-meta-btn mono"
          class:active={showMeta === 'trace'}
          onclick={() => (showMeta = showMeta === 'trace' ? 'none' : 'trace')}
        >
          Trace ({result.stepCount})
        </button>
      {/if}
    </div>

    <button
      type="button"
      class="inx-sandbox-link"
      onclick={() => appStore.setTab('sandbox')}
    >
      Sandbox WASM →
    </button>
  </div>

  {#if loadError}
    <div class="inx-output terminal-surface" data-testid="inline-nix-result">
      <pre class="inx-pre err">{loadError}</pre>
    </div>
  {:else if result}
    <div class="inx-output terminal-surface" data-testid="inline-nix-result">
      <div class="inx-out-meta mono">
        <span>{result.ok ? `${result.valueType ?? 'value'} · ${result.durationMs}ms` : `error · ${result.durationMs}ms`}</span>
      </div>
      {#if result.traces.length > 0}
        <div class="inx-traces">
          {#each result.traces as tr, idx (idx)}
            <div class="mono">trace: {tr}</div>
          {/each}
        </div>
      {/if}
      {#if result.ok}
        <pre class="inx-pre ok">{result.value}</pre>
      {:else}
        <pre class="inx-pre err">{result.error}</pre>
      {/if}

      {#if showMeta === 'ast'}
        <div class="inx-sub-pane">
          <div class="inx-sub-label mono">AST</div>
          <pre class="inx-pre muted">{result.ast || '(empty AST)'}</pre>
        </div>
      {:else if showMeta === 'trace'}
        <div class="inx-sub-pane">
          <div class="inx-sub-label mono">LAZY EVAL TRACE ({result.stepCount})</div>
          <pre class="inx-pre muted">{result.steps.length > 0 ? result.steps.join('\n') : '(0 trace steps)'}</pre>
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .inline-nix-box {
    border: 1px solid var(--rule-strong);
    border-radius: var(--radius-md);
    background: var(--paper-elevated);
    overflow: hidden;
  }

  .inx-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 11px;
    border-bottom: 1px solid var(--rule);
    background: var(--paper);
    font-size: 0.77rem;
    font-weight: 700;
    color: var(--ink);
  }

  .inx-title {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .inx-badge {
    font-size: 0.66rem;
    font-weight: 800;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--accent-tint);
    color: var(--accent);
    white-space: nowrap;
  }

  .inx-reset {
    padding: 2px 8px;
    border-radius: 5px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--muted);
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
  }

  .inx-reset:hover {
    border-color: var(--accent);
    color: var(--accent);
  }

  .inx-editor-wrap {
    background: #1b1c1f;
  }

  .inx-editor {
    width: 100%;
    min-height: 82px;
    max-height: 180px;
    resize: vertical;
    padding: 9px 11px;
    border: 0;
    background: #1b1c1f;
    color: #f2efe9;
    font-size: 0.8rem;
    line-height: 1.48;
    box-sizing: border-box;
    display: block;
  }

  .inx-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 10px;
    border-top: 1px solid var(--rule);
    background: var(--paper-card);
  }

  .inx-bar-left {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  .inx-run-btn {
    padding: 4px 10px;
    border-radius: 6px;
    border: 1px solid var(--accent-btn);
    background: var(--accent-btn);
    color: var(--accent-btn-text);
    font-size: 0.76rem;
    font-weight: 700;
    cursor: pointer;
  }

  .inx-run-btn:disabled {
    opacity: 0.6;
    cursor: wait;
  }

  .inx-meta-btn {
    padding: 4px 8px;
    border-radius: 6px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--muted);
    font-size: 0.72rem;
    font-weight: 700;
    cursor: pointer;
  }

  .inx-meta-btn.active,
  .inx-meta-btn:hover {
    border-color: var(--accent);
    color: var(--accent);
    background: var(--accent-tint);
  }

  .inx-sandbox-link {
    border: 0;
    background: transparent;
    color: var(--accent);
    font-size: 0.74rem;
    font-weight: 700;
    cursor: pointer;
    padding: 2px 4px;
  }

  .inx-sandbox-link:hover {
    text-decoration: underline;
  }

  .inx-output {
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    background: #141619;
    color: #f2efe9;
    padding: 8px 11px;
    max-height: 220px;
    overflow: auto;
  }

  .inx-out-meta {
    font-size: 0.69rem;
    color: #94a3b8;
    margin-bottom: 4px;
  }

  .inx-traces {
    font-size: 0.74rem;
    color: #7dd3fc;
    padding-bottom: 4px;
    margin-bottom: 4px;
    border-bottom: 1px dashed rgba(255, 255, 255, 0.16);
  }

  .inx-pre {
    margin: 0;
    white-space: pre-wrap;
    word-break: break-word;
    font-family: var(--font-mono);
    font-size: 0.79rem;
    line-height: 1.45;
  }

  .inx-pre.ok {
    color: #86efac;
  }

  .inx-pre.err {
    color: #fca5a5;
  }

  .inx-pre.muted {
    color: #cbd5e1;
  }

  .inx-sub-pane {
    margin-top: 8px;
    padding-top: 6px;
    border-top: 1px dashed rgba(255, 255, 255, 0.16);
  }

  .inx-sub-label {
    font-size: 0.67rem;
    font-weight: 700;
    color: #94a3b8;
    margin-bottom: 3px;
  }
</style>
