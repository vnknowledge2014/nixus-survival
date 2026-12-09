<script lang="ts">
  import { onMount } from 'svelte';
  import { appStore } from '../../state/store.svelte';
  import { evalNixWasm, type NixWasmEvalResult } from '../../wasm/nixEvalWasm';

  const vi = $derived(appStore.locale === 'vi');

  interface ExampleSnippet {
    id: string;
    label: { en: string; vi: string };
    code: string;
  }

  const EXAMPLES: ExampleSnippet[] = [
    {
      id: 'lazy-let',
      label: { en: 'Lazy Thunk & let..in', vi: 'Lazy Thunk & let..in' },
      code: `# Real Nix laziness: 'boom' is NEVER evaluated!\nlet\n  boom = builtins.throw "unreachable crash";\n  a = 6;\n  b = 7;\nin {\n  answer = a * b;\n  proof = "lazy thunk skipped";\n}`,
    },
    {
      id: 'rec-interp',
      label: { en: 'rec & Interpolation', vi: 'rec & Nội suy' },
      code: `rec {\n  release = "24.11";\n  hostname = "zoo-nixos-\${release}";\n  packages = [ "nginx" "postgresql" ] ++ [ "prometheus" ];\n}`,
    },
    {
      id: 'overlay-fix',
      label: { en: 'Overlays (final: prev:)', vi: 'Overlay Điểm bất động' },
      code: `let\n  basePkgs = { port = 8080; workers = 2; summary = "workers=2"; };\n  overlay = final: prev: {\n    workers = prev.workers * 4;\n    summary = "port=\${toString final.port}, workers=\${toString final.workers}";\n  };\n  fix = f: let x = basePkgs // (f x basePkgs); in x;\nin (fix overlay).summary`,
    },
    {
      id: 'sha256-list',
      label: { en: 'map/filter + SHA-256', vi: 'map/filter + SHA-256' },
      code: `let\n  nums = builtins.filter (n: n > 1) [ 1 2 3 4 ];\n  scaled = builtins.map (x: x * 10) nums;\n  sum = builtins.foldl' (a: b: a + b) 0 scaled;\nin {\n  inherit scaled sum;\n  sha256Hello = builtins.hashString "sha256" "hello";\n}`,
    },
    {
      id: 'derivation',
      label: { en: 'derivation Store Path', vi: 'Store Path Derivation' },
      code: `let\n  drv = derivation {\n    name = "zoo-hello-1.0";\n    system = "x86_64-linux";\n    builder = "/bin/sh";\n  };\nin {\n  inherit (drv) type name system outPath drvPath;\n}`,
    },
    {
      id: 'module-lib',
      label: { en: 'lib.mkForce & pipe', vi: 'lib.mkForce & pipe' },
      code: `let\n  cfg = lib.recursiveUpdate\n    { services.nginx = { enable = lib.mkDefault true; port = 80; }; }\n    { services.nginx.port = lib.mkForce 8443; };\nin {\n  enablePrio = cfg.services.nginx.enable.priority;\n  portOverride = cfg.services.nginx.port;\n  pipeline = lib.pipe 5 [ (x: x + 3) (x: x * 2) ];\n}`,
    },
  ];

  let code = $state<string>(EXAMPLES[3].code);
  let running = $state(false);
  let result = $state<NixWasmEvalResult | null>(null);
  let loadError = $state<string | null>(null);
  let inspectTab = $state<'output' | 'ast' | 'trace'>('output');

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

  function loadExample(ex: ExampleSnippet) {
    code = ex.code;
    void runEval();
  }

  onMount(() => {
    void runEval();
  });

  function handleKeyDown(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      void runEval();
    }
  }
</script>

<section class="nxw-wrap">
  <header class="nxw-head card">
    <div class="nxw-head-main">
      <div class="nxw-badge-row">
        <span class="nxw-badge mono">RUST → WASM32 · ZERO SERVER</span>
        <span class="nxw-sub-tag mono">public/wasm/nix-eval.wasm</span>
      </div>
      <h2>
        {vi
          ? 'Trình thông dịch Ngôn ngữ Nix Thật trên Trình duyệt'
          : 'Real Client-Side Nix Language Evaluator (Rust WASM)'}
      </h2>
      <p class="nxw-desc">
        {vi
          ? 'Biên dịch trực tiếp từ mã Rust sang WebAssembly (call-by-need lazy thunks, rec/inherit, lambda destructuring, SHA-256 thật & derivation outPath). Chạy 100% offline không cần backend.'
          : 'Pure Rust WebAssembly Nix evaluator supporting call-by-need lazy thunks, rec attrsets, pattern destructuring, real FIPS 180-4 SHA-256, and derivation store paths 100% offline in your browser.'}
      </p>
    </div>

    <div class="nxw-actions">
      <button type="button" class="nxw-run-btn mono" onclick={() => void runEval()} disabled={running}>
        {running ? (vi ? 'Đang chạy…' : 'Running…') : (vi ? '▶ Chạy Eval (⌘Enter)' : '▶ Run Eval (⌘Enter)')}
      </button>
    </div>
  </header>

  <div class="nxw-examples card" role="group" aria-label={vi ? 'Mẫu code Nix thực hành' : 'Nix code snippets'}>
    <span class="nxw-ex-label">{vi ? 'Mẫu thực hành:' : 'Examples:'}</span>
    {#each EXAMPLES as ex (ex.id)}
      <button
        type="button"
        class="nxw-ex-btn"
        onclick={() => loadExample(ex)}
      >
        {appStore.t(ex.label)}
      </button>
    {/each}
  </div>

  <div class="nxw-grid">
    <div class="nxw-pane terminal-surface">
      <div class="nxw-pane-bar">
        <span class="mono">expr.nix</span>
        <span class="nxw-hint mono">⌘/Ctrl + Enter</span>
      </div>
      <textarea
        class="nxw-editor mono"
        aria-label={vi ? 'Trình soạn thảo biểu thức Nix' : 'Nix expression editor'}
        spellcheck="false"
        bind:value={code}
        onkeydown={handleKeyDown}
      ></textarea>
    </div>

    <div class="nxw-pane card">
      <div class="nxw-out-bar">
        <div class="nxw-tabs" role="tablist" aria-label={vi ? 'Chọn góc nhìn kết quả' : 'Result view'}>
          <button
            type="button"
            role="tab"
            aria-selected={inspectTab === 'output'}
            class="nxw-tab"
            class:active={inspectTab === 'output'}
            onclick={() => (inspectTab = 'output')}
          >
            {vi ? 'Kết quả' : 'Output'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={inspectTab === 'ast'}
            class="nxw-tab"
            class:active={inspectTab === 'ast'}
            onclick={() => (inspectTab = 'ast')}
          >
            AST
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={inspectTab === 'trace'}
            class="nxw-tab"
            class:active={inspectTab === 'trace'}
            onclick={() => (inspectTab = 'trace')}
          >
            Eval Trace ({result?.stepCount ?? 0})
          </button>
        </div>

        {#if result}
          <span class="nxw-meta mono tabular" class:ok={result.ok} class:err={!result.ok}>
            {result.ok ? `${result.valueType} · ${result.durationMs}ms` : `error · ${result.durationMs}ms`}
          </span>
        {/if}
      </div>

      <div class="nxw-out-body terminal-surface">
        {#if loadError}
          <pre class="nxw-pre err">{loadError}</pre>
        {:else if !result}
          <pre class="nxw-pre muted">{vi ? 'Đang nạp WebAssembly…' : 'Loading WebAssembly module…'}</pre>
        {:else if inspectTab === 'output'}
          {#if result.traces.length > 0}
            <div class="nxw-traces">
              {#each result.traces as tr, idx (idx)}
                <div class="mono">trace: {tr}</div>
              {/each}
            </div>
          {/if}
          {#if result.ok}
            <pre class="nxw-pre ok" data-testid="nix-wasm-output">{result.value}</pre>
          {:else}
            <pre class="nxw-pre err" data-testid="nix-wasm-output">{result.error}</pre>
          {/if}
        {:else if inspectTab === 'ast'}
          <pre class="nxw-pre">{result.ast || '(empty AST)'}</pre>
        {:else}
          <pre class="nxw-pre">{result.steps.length > 0 ? result.steps.join('\n') : '(0 trace steps)'}</pre>
        {/if}
      </div>
    </div>
  </div>
</section>

<style>
  .nxw-wrap {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .nxw-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px;
  }

  .nxw-head-main {
    flex: 1 1 320px;
    min-width: 0;
  }

  .nxw-badge-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
  }

  .nxw-badge {
    font-size: 0.7rem;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 5px;
    background: var(--tray-fill);
    color: var(--tray-ink);
  }

  .nxw-sub-tag {
    font-size: 0.72rem;
    color: var(--accent);
    font-weight: 600;
  }

  .nxw-head h2 {
    margin: 2px 0 4px;
    font-size: 1.12rem;
    color: var(--ink);
  }

  .nxw-desc {
    margin: 0;
    font-size: 0.84rem;
    color: var(--muted);
    line-height: 1.45;
  }

  .nxw-run-btn {
    padding: 8px 14px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--accent-btn);
    background: var(--accent-btn);
    color: var(--accent-btn-text);
    font-size: 0.82rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  .nxw-run-btn:disabled {
    opacity: 0.6;
    cursor: wait;
  }

  .nxw-examples {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 9px 12px;
  }

  .nxw-ex-label {
    font-size: 0.76rem;
    font-weight: 700;
    color: var(--muted);
    margin-right: 4px;
  }

  .nxw-ex-btn {
    padding: 4px 10px;
    border-radius: 6px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.76rem;
    font-weight: 600;
    cursor: pointer;
  }

  .nxw-ex-btn:hover {
    border-color: var(--accent);
    color: var(--accent);
    background: var(--accent-tint);
  }

  .nxw-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }

  .nxw-pane {
    display: flex;
    flex-direction: column;
    border-radius: var(--radius-md);
    overflow: hidden;
    border: 1px solid var(--rule-strong);
    min-width: 0;
  }

  .nxw-pane-bar,
  .nxw-out-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 12px;
    font-size: 0.76rem;
    border-bottom: 1px solid var(--rule);
  }

  .nxw-pane-bar {
    background: #14181e;
    color: #cbd5e1;
    border-bottom-color: rgba(255, 255, 255, 0.12);
  }

  .nxw-hint {
    color: #94a3b8;
    font-size: 0.72rem;
  }

  .nxw-editor {
    width: 100%;
    min-height: 260px;
    resize: vertical;
    padding: 12px 14px;
    border: 0;
    background: #11161c;
    color: #eef4f8;
    font-size: 0.84rem;
    line-height: 1.5;
    box-sizing: border-box;
  }

  .nxw-out-bar {
    background: var(--paper-elevated);
  }

  .nxw-tabs {
    display: flex;
    gap: 4px;
  }

  .nxw-tab {
    padding: 4px 9px;
    border-radius: 6px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--muted);
    font-size: 0.76rem;
    font-weight: 700;
    cursor: pointer;
  }

  .nxw-tab.active {
    background: var(--accent-tint);
    border-color: var(--accent);
    color: var(--accent);
  }

  .nxw-meta {
    font-size: 0.74rem;
    font-weight: 700;
  }

  .nxw-meta.ok {
    color: var(--sage);
  }

  .nxw-meta.err {
    color: var(--accent);
  }

  .nxw-out-body {
    flex: 1 1 auto;
    min-height: 260px;
    padding: 12px 14px;
    overflow: auto;
    background: #11161c;
    color: #eef4f8;
  }

  .nxw-traces {
    padding-bottom: 8px;
    margin-bottom: 8px;
    border-bottom: 1px dashed rgba(255, 255, 255, 0.2);
    color: #7dd3fc;
    font-size: 0.78rem;
  }

  .nxw-pre {
    margin: 0;
    white-space: pre-wrap;
    word-break: break-word;
    font-family: var(--font-mono);
    font-size: 0.83rem;
    line-height: 1.5;
    color: #eef4f8;
  }

  .nxw-pre.ok {
    color: #86efac;
  }

  .nxw-pre.err {
    color: #fca5a5;
  }

  .nxw-pre.muted {
    color: #94a3b8;
  }

  @media (max-width: 900px) {
    .nxw-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
