<script lang="ts">
  import { onMount } from 'svelte';
  import { runTutorTurn } from '../ai/harness';
  import { parseMarkdownBlocks, type InlineSpan } from '../ai/markdown';
  import {
    DEFAULT_OLLAMA_CLOUD_PROXY,
    fetchAvailableModels,
    matchesListedModel,
    testConnection,
    type ConnectionTestResult,
  } from '../ai/ollamaClient';
  import { SKILLS } from '../ai/skills/registry';
  import type {
    AiConfig,
    AiProviderMode,
    ChatMessageRecord,
    DiagramSpec,
    LearnerQuestionSpec,
    ToolCallRecord,
    ToolResultRecord,
  } from '../ai/types';
  import {
    createChatSession,
    DEFAULT_AI_CONFIG,
    deleteChatSession,
    getActiveRoadmap,
    getAiConfig,
    getChatMessages,
    listChatSessions,
    saveAiConfig,
    type ChatSessionRecord,
  } from '../db/repository';
  import { ensureKnowledgeSeeded } from '../db/seed';
  import { appStore } from '../state/store.svelte';
  import EditorialDiagram from './EditorialDiagram.svelte';

  interface Props {
    cwd: string;
    onRunTerminalCommand?: (cmd: string) => { output: string; error: string | null; cwd: string };
  }

  let { cwd, onRunTerminalCommand }: Props = $props();

  let sessions = $state<ChatSessionRecord[]>([]);
  let activeSessionId = $state<string>('');
  let messages = $state<ChatMessageRecord[]>([]);
  let config = $state<AiConfig>({ ...DEFAULT_AI_CONFIG });

  let showSettings = $state(false);
  let draftInput = $state('');
  let isStreaming = $state(false);
  let streamingText = $state('');
  let streamingThinking = $state(false);
  let streamingSkills = $state<string[]>([]);
  let streamingTools = $state<{ call: ToolCallRecord; result?: ToolResultRecord }[]>([]);
  let streamingDiagram = $state<DiagramSpec | null>(null);
  let streamingQuestion = $state<LearnerQuestionSpec | null>(null);
  let streamError = $state<string | null>(null);
  let roadmapCreatedBanner = $state<string | null>(null);

  let availableModels = $state<string[]>([]);
  let connTest = $state<ConnectionTestResult | null>(null);
  let testingConn = $state(false);

  let formEl: HTMLFormElement | null = null;
  let chatInputEl: HTMLTextAreaElement | null = null;
  let scrollEl: HTMLDivElement | null = null;
  let abortCtrl: AbortController | null = null;

  onMount(() => {
    void initTutor();
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && appStore.aiTutorOpen) {
        if (document.querySelector('dialog[open]')) return;
        appStore.aiTutorOpen = false;
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      window.removeEventListener('keydown', onEsc);
      abortCtrl?.abort();
    };
  });

  async function initTutor() {
    await ensureKnowledgeSeeded();
    appStore.markSqliteSessionLoaded();

    const [savedCfg, savedSessions] = await Promise.all([getAiConfig(), listChatSessions()]);
    config = savedCfg;

    if (savedSessions.length === 0) {
      const first = await createChatSession(
        appStore.locale === 'vi' ? 'Phiên học Linux & Nix' : 'Linux & Nix Study Session',
      );
      sessions = [first];
      activeSessionId = first.id;
      messages = [];
    } else {
      sessions = savedSessions;
      activeSessionId = savedSessions[0].id;
      messages = await getChatMessages(activeSessionId);
    }
  }

  $effect(() => {
    const draft = appStore.aiTutorDraftPrompt;
    if (appStore.aiTutorOpen && draft) {
      draftInput = draft;
      appStore.aiTutorDraftPrompt = '';
      queueMicrotask(() => chatInputEl?.focus());
    }
  });

  $effect(() => {
    const count = messages.length;
    const sLen = streamingText.length;
    const thinking = streamingThinking;
    if ((count > 0 || sLen > 0 || thinking) && scrollEl) {
      scrollEl.scrollTop = scrollEl.scrollHeight;
    }
  });

  async function selectSession(id: string) {
    activeSessionId = id;
    messages = await getChatMessages(id);
    streamError = null;
    roadmapCreatedBanner = null;
  }

  async function createNewSession() {
    const title =
      appStore.locale === 'vi'
        ? `Phiên mới ${sessions.length + 1}`
        : `Session ${sessions.length + 1}`;
    const created = await createChatSession(title);
    sessions = [created, ...sessions];
    activeSessionId = created.id;
    messages = [];
    streamError = null;
    roadmapCreatedBanner = null;
  }

  async function removeSession() {
    if (!activeSessionId) return;
    await deleteChatSession(activeSessionId);
    const remaining = await listChatSessions();
    if (remaining.length === 0) {
      await createNewSession();
    } else {
      sessions = remaining;
      activeSessionId = remaining[0].id;
      messages = await getChatMessages(activeSessionId);
    }
  }

  function applyProviderPreset(mode: AiProviderMode) {
    const currentModel = config.model.trim();
    const isEmptyOrOldDefault =
      !currentModel || currentModel === 'qwen2.5:7b' || currentModel === 'qwen3:32b';
    config = {
      ...config,
      providerMode: mode,
      baseUrl:
        mode === 'ollama-cloud'
          ? DEFAULT_OLLAMA_CLOUD_PROXY
          : mode === 'openai-compat'
            ? 'http://127.0.0.1:11434/v1'
            : 'http://127.0.0.1:11434',
      model:
        mode === 'ollama-cloud'
          ? isEmptyOrOldDefault
            ? 'gemma4:31b'
            : currentModel
          : currentModel || 'qwen2.5:7b',
    };
    connTest = null;
    void saveAiConfig(config);
  }

  function toggleSkill(id: string) {
    if (id === 'site-curriculum') return;
    const has = config.enabledSkills.includes(id);
    const next = has
      ? config.enabledSkills.filter((x) => x !== id)
      : [...config.enabledSkills, id];
    config = { ...config, enabledSkills: next };
    void saveAiConfig(config);
  }

  async function runConnTest() {
    testingConn = true;
    connTest = null;
    await saveAiConfig(config);
    connTest = await testConnection(config, appStore.locale);
    if (connTest.ok && connTest.models.length > 0) {
      availableModels = connTest.models;
      const matched = matchesListedModel(config.model, connTest.models);
      if (!config.model.trim() && !matched) {
        config = { ...config, model: connTest.models[0] };
        await saveAiConfig(config);
      }
    }
    testingConn = false;
  }

  async function loadModelsOnly() {
    streamError = null;
    try {
      const models = await fetchAvailableModels(config);
      availableModels = models;
      const matched = matchesListedModel(config.model, models);
      if (models.length > 0 && !config.model.trim() && !matched) {
        config = { ...config, model: models[0] };
        await saveAiConfig(config);
      }
    } catch (err) {
      streamError = err instanceof Error ? err.message : String(err);
    }
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    const prompt = draftInput.trim();
    if (!prompt || isStreaming) return;
    draftInput = '';
    await sendUserMessage(prompt);
  }

  async function sendUserMessage(prompt: string) {
    const clean = prompt.trim();
    if (!clean || isStreaming) return;

    if (!activeSessionId) {
      await initTutor();
    }

    await saveAiConfig(config);
    isStreaming = true;
    streamingText = '';
    streamingThinking = false;
    streamingSkills = [];
    streamingTools = [];
    streamingDiagram = null;
    streamingQuestion = null;
    streamError = null;
    roadmapCreatedBanner = null;

    // Optimistic render of user message while SQLite + LLM runs
    const optimisticUser: ChatMessageRecord = {
      id: `tmp_${Date.now()}`,
      sessionId: activeSessionId,
      role: 'user',
      content: clean,
      createdAt: new Date().toISOString(),
    };
    messages = [...messages, optimisticUser];

    abortCtrl = new AbortController();

    try {
      await runTutorTurn({
        config,
        sessionId: activeSessionId,
        userMessage: clean,
        signal: abortCtrl.signal,
        runtime: {
          locale: appStore.locale,
          activeTab: appStore.activeTab,
          activeLessonId: appStore.activeLessonId,
          activeStepIndex: appStore.activeStepIndex,
          completedLessons: appStore.completedLessons,
          quizScores: appStore.quizScores,
          cwd,
          onRunTerminalCommand,
          onRoadmapUpdated: () => {
            void getActiveRoadmap().then((activeRm) => {
              appStore.setActiveRoadmapSnapshot(activeRm, { switchToRoadmapMode: true });
            });
          },
        },
        onEvent: (ev) => {
          if (ev.type === 'skills') {
            streamingSkills = ev.skillIds;
          } else if (ev.type === 'round_reset') {
            streamingText = '';
            streamingThinking = false;
          } else if (ev.type === 'thinking') {
            streamingThinking = ev.active;
          } else if (ev.type === 'token') {
            streamingThinking = false;
            streamingText += ev.chunk;
          } else if (ev.type === 'tool_start') {
            streamingTools = [...streamingTools, { call: ev.call }];
          } else if (ev.type === 'tool_end') {
            streamingTools = streamingTools.map((t) =>
              t.call.id === ev.result.id ? { ...t, result: ev.result } : t,
            );
          } else if (ev.type === 'diagram') {
            streamingDiagram = ev.spec;
          } else if (ev.type === 'question') {
            streamingQuestion = ev.spec;
          } else if (ev.type === 'roadmap_updated') {
            roadmapCreatedBanner = ev.title;
            void getActiveRoadmap().then((activeRm) => {
              appStore.setActiveRoadmapSnapshot(activeRm, { switchToRoadmapMode: true });
            });
          }
        },
      });
      messages = await getChatMessages(activeSessionId);
    } catch (err) {
      if (!abortCtrl.signal.aborted) {
        const msg = err instanceof Error ? err.message : String(err);
        const isLocal = config.baseUrl.includes('127.0.0.1') || config.baseUrl.includes('localhost');
        streamError = isLocal
          ? `${msg}\n${appStore.locale === 'vi' ? 'Gợi ý: mở Cài đặt ⚙ và kiểm tra CORS OLLAMA_ORIGINS="*".' : 'Tip: open Settings ⚙ and test connection / OLLAMA_ORIGINS="*".'}`
          : msg;
      }
      messages = await getChatMessages(activeSessionId);
    } finally {
      isStreaming = false;
      streamingText = '';
      streamingThinking = false;
      streamingTools = [];
      streamingDiagram = null;
      streamingQuestion = null;
      abortCtrl = null;
    }
  }

  function startActiveRoadmapFirstStep() {
    const rm = appStore.activeRoadmap;
    if (!rm) {
      appStore.setTab('roadmap');
      return;
    }
    const nextStep =
      rm.steps.find((s) => s.status !== 'done' && s.status !== 'skipped') ?? rm.steps[0];
    if (nextStep) {
      appStore.openRoadmapStep(nextStep);
    } else {
      appStore.setTab('roadmap');
    }
  }

  function runGrillMeShortcut() {
    useStarter(
      appStore.locale === 'vi'
        ? '/grill-me Hãy phỏng vấn tôi từng câu một (tối đa 4 câu) để thiết kế lộ trình Linux & Nix cá nhân hóa rồi áp dụng lên giao diện.'
        : '/grill-me Interview me one question at a time to design and apply a custom Linux & Nix roadmap.',
    );
  }

  function handleTextareaKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (e.isComposing || e.keyCode === 229) return;
      formEl?.requestSubmit();
    }
  }

  function handleLinkClick(e: MouseEvent, href: string) {
    if (href.startsWith('#/')) {
      e.preventDefault();
      window.location.hash = href;
    }
  }

  function useStarter(prompt: string) {
    draftInput = prompt;
    queueMicrotask(() => chatInputEl?.focus());
  }

  const starters = $derived(
    appStore.locale === 'vi'
      ? [
          { label: 'Phỏng vấn /grill-me tạo lộ trình', prompt: '/grill-me Hãy phỏng vấn tôi từng câu một (tối đa 4 câu) để thiết kế lộ trình Linux & Nix cá nhân hóa rồi áp dụng lên giao diện.' },
          { label: 'So sánh macOS vs NixOS (/tech-me)', prompt: '/tech-me So sánh dùng Nix trên macOS (nix-darwin) vs Ubuntu + Home Manager vs NixOS đầy đủ.' },
          { label: 'Vẽ sơ đồ /nix/store', prompt: 'Vẽ sơ đồ minh họa cách /nix/store, symlink profile và garbage collection hoạt động.' },
          { label: 'Giải thích bài đang học (/ste)', prompt: `/ste Giải thích ngắn gọn bài ${appStore.activeLessonId} theo 80% STE100 và chạy thử lệnh mẫu trong terminal ảo.` },
        ]
      : [
          { label: 'Run /grill-me roadmap interview', prompt: '/grill-me Interview me one question at a time to design and apply a custom Linux & Nix roadmap.' },
          { label: 'Compare macOS vs NixOS (/tech-me)', prompt: '/tech-me Compare macOS nix-darwin vs Ubuntu/Arch + Home Manager vs full NixOS.' },
          { label: 'Draw /nix/store diagram', prompt: 'Draw an editorial diagram explaining /nix/store hashes, profile symlinks, and garbage collection.' },
          { label: 'Explain current lesson (/ste)', prompt: `/ste Explain lesson ${appStore.activeLessonId} in 80% STE100 style and demonstrate its command in the virtual shell.` },
        ],
  );
</script>

<div
  class="tutor-drawer"
  role="dialog"
  aria-modal="false"
  aria-labelledby="ai-tutor-heading"
>
  <header class="td-head">
    <div class="td-title-row">
      <div>
        <h2 id="ai-tutor-heading">AI Tutor</h2>
        <p class="td-sub mono">{config.model} · SQLite</p>
      </div>
      <div class="td-head-actions">
        <button
          type="button"
          class="td-icon-btn"
          onclick={() => (showSettings = !showSettings)}
          aria-expanded={showSettings}
          title={appStore.locale === 'vi' ? 'Cài đặt Ollama & Skills' : 'Ollama & Skills settings'}
        >
          ⚙
        </button>
        <button
          type="button"
          class="td-icon-btn"
          onclick={() => (appStore.aiTutorOpen = false)}
          aria-label={appStore.locale === 'vi' ? 'Đóng AI Tutor' : 'Close AI Tutor'}
        >
          ✕
        </button>
      </div>
    </div>

    <div class="td-session-bar">
      <label for="td-session-select" class="visually-hidden">
        {appStore.locale === 'vi' ? 'Phiên trò chuyện' : 'Chat session'}
      </label>
      <select
        id="td-session-select"
        value={activeSessionId}
        onchange={(e) => selectSession((e.currentTarget as HTMLSelectElement).value)}
      >
        {#each sessions as s (s.id)}
          <option value={s.id}>{s.title}</option>
        {/each}
      </select>
      <button type="button" class="td-mini-btn accent" onclick={runGrillMeShortcut}>
        /grill-me
      </button>
      <button type="button" class="td-mini-btn" onclick={createNewSession}>
        + {appStore.locale === 'vi' ? 'Mới' : 'New'}
      </button>
      <button type="button" class="td-mini-btn" onclick={removeSession}>
        {appStore.locale === 'vi' ? 'Xóa' : 'Del'}
      </button>
    </div>
  </header>

  {#if showSettings}
    <section class="td-settings" aria-label={appStore.locale === 'vi' ? 'Cấu hình kết nối Ollama' : 'Ollama configuration'}>
      <div class="preset-pills" role="group" aria-label="Provider mode">
        <button
          type="button"
          class="pill"
          class:active={config.providerMode === 'ollama-local'}
          onclick={() => applyProviderPreset('ollama-local')}
        >
          Ollama Local
        </button>
        <button
          type="button"
          class="pill"
          class:active={config.providerMode === 'ollama-cloud'}
          onclick={() => applyProviderPreset('ollama-cloud')}
        >
          Ollama Cloud
        </button>
        <button
          type="button"
          class="pill"
          class:active={config.providerMode === 'openai-compat'}
          onclick={() => applyProviderPreset('openai-compat')}
        >
          OpenAI-Compat
        </button>
      </div>

      <div class="set-grid">
        <div class="set-field">
          <label for="ai-base-url">Base URL</label>
          <input
            id="ai-base-url"
            type="text"
            bind:value={config.baseUrl}
            onchange={() => saveAiConfig(config)}
          />
        </div>

        <div class="set-field">
          <label for="ai-model">Model</label>
          <div class="model-row">
            <input
              id="ai-model"
              type="text"
              bind:value={config.model}
              onchange={() => saveAiConfig(config)}
            />
            <button type="button" class="td-mini-btn" onclick={loadModelsOnly}>
              {appStore.locale === 'vi' ? 'Tải list' : 'Fetch'}
            </button>
          </div>
          {#if availableModels.length > 0}
            <label for="ai-model-pick" class="visually-hidden">Choose fetched model</label>
            <select
              id="ai-model-pick"
              value={config.model}
              onchange={(e) => {
                config = { ...config, model: (e.currentTarget as HTMLSelectElement).value };
                void saveAiConfig(config);
              }}
            >
              {#if config.model.trim() && !availableModels.includes(config.model)}
                <option value={config.model}>{config.model}</option>
              {/if}
              {#each availableModels as m (m)}
                <option value={m}>{m}</option>
              {/each}
            </select>
          {/if}
        </div>

        {#if config.providerMode !== 'ollama-local'}
          <div class="set-field">
            <label for="ai-api-key">API Key (Bearer)</label>
            <input
              id="ai-api-key"
              type="password"
              bind:value={config.apiKey}
              placeholder="ollama_... / sk-..."
              onchange={() => saveAiConfig(config)}
            />
            <label class="checkbox-row">
              <input
                type="checkbox"
                bind:checked={config.sessionOnlyKey}
                onchange={() => saveAiConfig(config)}
              />
              <span>
                {appStore.locale === 'vi'
                  ? 'Chỉ giữ trong phiên (không lưu vào SQLite)'
                  : 'Session-only (do not save to SQLite)'}
              </span>
            </label>
          </div>
        {/if}

        <div class="set-field">
          <label for="ai-style">{appStore.locale === 'vi' ? 'Phong cách gia sư' : 'Tutor Persona'}</label>
          <select
            id="ai-style"
            bind:value={config.systemStyle}
            onchange={() => saveAiConfig(config)}
          >
            <option value="socratic">{appStore.locale === 'vi' ? 'Socratic (Gợi mở, hỏi 1 câu)' : 'Socratic Mentor'}</option>
            <option value="ste100">{appStore.locale === 'vi' ? '80% STE100 (Sổ tay kỹ thuật)' : '80% STE100 (Technical Manual)'}</option>
            <option value="architect">{appStore.locale === 'vi' ? 'Tech-Me Architect (So sánh & ADR)' : 'Tech-Me Architect'}</option>
            <option value="concise">{appStore.locale === 'vi' ? 'Ngắn gọn, đi thẳng lệnh' : 'Concise Reference'}</option>
          </select>
        </div>
      </div>

      <div class="skills-box">
        <div class="skills-title mono">EMBEDDED SKILLS (HARNESS)</div>
        <div class="skill-chips">
          {#each SKILLS as sk (sk.id)}
            {@const enabled = sk.id === 'site-curriculum' || config.enabledSkills.includes(sk.id)}
            <button
              type="button"
              class="skill-chip"
              class:active={enabled}
              disabled={sk.id === 'site-curriculum'}
              onclick={() => toggleSkill(sk.id)}
              title={appStore.t(sk.description)}
            >
              {sk.name}
            </button>
          {/each}
        </div>
      </div>

      <div class="conn-row">
        <button type="button" class="btn-secondary" onclick={runConnTest} disabled={testingConn}>
          {testingConn
            ? appStore.locale === 'vi' ? 'Đang kiểm tra...' : 'Testing...'
            : appStore.locale === 'vi' ? 'Kiểm tra kết nối' : 'Test Connection'}
        </button>
        {#if connTest}
          <span class="conn-status mono" class:ok={connTest.ok}>
            {connTest.ok
              ? `OK (${connTest.latencyMs}ms · ${connTest.models.length} models)`
              : `ERR: ${connTest.error}`}
          </span>
        {/if}
      </div>

      {#if connTest && !connTest.ok && connTest.corsHint}
        <pre class="cors-box mono">{connTest.corsHint}</pre>
      {/if}
    </section>
  {/if}

  <div class="td-messages" bind:this={scrollEl}>
    {#if messages.length === 0 && !isStreaming}
      <div class="td-welcome">
        <p class="td-welcome-txt">
          {appStore.locale === 'vi'
            ? 'Kết nối Ollama Local (http://127.0.0.1:11434) hoặc Ollama Cloud (/api/ollama-cloud — proxy tới https://ollama.com) để hỏi đáp, chạy lệnh ảo, vẽ sơ đồ diagram-design và tạo Roadmap lưu thẳng vào SQLite.'
            : 'Connect Local Ollama (http://127.0.0.1:11434) or Ollama Cloud (/api/ollama-cloud proxy to https://ollama.com) to ask questions, verify commands in the virtual shell, render diagram-design SVGs, and build SQLite roadmaps.'}
        </p>
        <div class="starter-list">
          {#each starters as st (st.label)}
            <button type="button" class="starter-btn" onclick={() => useStarter(st.prompt)}>
              {st.label}
            </button>
          {/each}
        </div>
      </div>
    {/if}

    {#each messages as msg, msgIdx (msg.id)}
      {@const isLatest = msgIdx === messages.length - 1}
      <article class="msg" class:user={msg.role === 'user'} class:assistant={msg.role === 'assistant'}>
        <div class="msg-meta mono">
          <span>{msg.role === 'user' ? 'YOU' : `TUTOR (${config.model})`}</span>
          {#if msg.activeSkills?.length}
            <span class="skills-tag">{msg.activeSkills.join(' + ')}</span>
          {/if}
        </div>

        {#if msg.toolResults?.length}
          <details class="tool-trace">
            <summary class="mono">
              Harness tools ({msg.toolResults.length})
            </summary>
            <ul>
              {#each msg.toolResults as tr (tr.id)}
                <li class="mono">
                  <span class:ok={tr.ok} class:err={!tr.ok}>{tr.ok ? '✓' : '✕'}</span>
                  <strong>{tr.name}</strong>: {tr.summary}
                </li>
              {/each}
            </ul>
          </details>
        {/if}

        <div class="msg-body">
          {#each parseMarkdownBlocks(msg.content) as block, bIdx (bIdx)}
            {#if block.kind === 'heading'}
              {#if block.level === 1}
                <h3 class="md-h">{#each block.spans as sp, sIdx (sIdx)}{@render inlineSpan(sp)}{/each}</h3>
              {:else}
                <h4 class="md-h">{#each block.spans as sp, sIdx (sIdx)}{@render inlineSpan(sp)}{/each}</h4>
              {/if}
            {:else if block.kind === 'code'}
              <pre class="md-pre terminal-surface"><code class="mono">{block.code}</code></pre>
            {:else if block.kind === 'blockquote'}
              <blockquote class="md-quote">
                {#each block.spans as sp, sIdx (sIdx)}{@render inlineSpan(sp)}{/each}
              </blockquote>
            {:else if block.kind === 'list'}
              {#if block.ordered}
                <ol class="md-list">
                  {#each block.items as item, iIdx (iIdx)}
                    <li>{#each item as sp, sIdx (sIdx)}{@render inlineSpan(sp)}{/each}</li>
                  {/each}
                </ol>
              {:else}
                <ul class="md-list">
                  {#each block.items as item, iIdx (iIdx)}
                    <li>{#each item as sp, sIdx (sIdx)}{@render inlineSpan(sp)}{/each}</li>
                  {/each}
                </ul>
              {/if}
            {:else}
              <p class="md-p">
                {#each block.spans as sp, sIdx (sIdx)}{@render inlineSpan(sp)}{/each}
              </p>
            {/if}
          {/each}
        </div>

        {#if msg.diagramSpec}
          <EditorialDiagram spec={msg.diagramSpec} />
        {/if}

        {#if msg.questionSpec}
          {@const q = msg.questionSpec}
          <div class="q-interview-card">
            <div class="q-head">
              {#if q.stepHint}
                <span class="q-step mono">{q.stepHint}</span>
              {/if}
              <strong class="q-prompt">{q.question}</strong>
            </div>
            <div class="q-options">
              {#each q.options as opt, oIdx (oIdx)}
                <button
                  type="button"
                  class="q-opt-btn"
                  class:recommended={Boolean(opt.recommended)}
                  disabled={!isLatest || isStreaming}
                  onclick={() => void sendUserMessage(opt.label)}
                >
                  <span class="q-opt-label">{opt.label}</span>
                  {#if opt.recommended}
                    <span class="q-rec-tag">
                      {appStore.locale === 'vi' ? 'Khuyến nghị' : 'Recommended'}
                    </span>
                  {/if}
                </button>
              {/each}
            </div>
            {#if isLatest && q.allowFreeText}
              <p class="q-free-hint">
                {appStore.locale === 'vi'
                  ? 'Hoặc gõ câu trả lời riêng của bạn ở ô bên dưới.'
                  : 'Or type your own answer in the input box below.'}
              </p>
            {/if}
          </div>
        {/if}
      </article>
    {/each}

    {#if isStreaming}
      <article class="msg assistant streaming">
        <div class="msg-meta mono">
          <span>TUTOR · STREAMING...</span>
          {#if streamingSkills.length}
            <span class="skills-tag">{streamingSkills.join(' + ')}</span>
          {/if}
        </div>
        {#if streamingTools.length > 0}
          <div class="live-tools mono">
            {#each streamingTools as item (item.call.id)}
              <div class="live-tool-row">
                {item.result ? (item.result.ok ? '✓' : '✕') : '⋯'} {item.call.name}
                {#if item.result}: {item.result.summary}{/if}
              </div>
            {/each}
          </div>
        {/if}
        {#if streamingThinking && !streamingText}
          <div class="thinking-badge mono" aria-live="polite">
            {appStore.locale === 'vi' ? 'Đang suy luận...' : 'Thinking...'}
          </div>
        {/if}
        {#if streamingText}
          <p class="md-p pre-wrap">{streamingText}</p>
        {/if}
        {#if streamingDiagram}
          <EditorialDiagram spec={streamingDiagram} />
        {/if}
        {#if streamingQuestion}
          <div class="q-interview-card">
            <strong class="q-prompt">{streamingQuestion.question}</strong>
          </div>
        {/if}
      </article>
    {/if}

    {#if roadmapCreatedBanner}
      <div class="rm-banner">
        <div>
          <strong>{roadmapCreatedBanner}</strong>
          <div class="rm-banner-sub">
            {appStore.locale === 'vi'
              ? 'Sidebar và lộ trình học đã được tái cơ cấu tự động.'
              : 'Sidebar & workspace restructured to your roadmap.'}
          </div>
        </div>
        <div class="rm-banner-btns">
          <button type="button" class="td-mini-btn accent" onclick={startActiveRoadmapFirstStep}>
            {appStore.locale === 'vi' ? 'Bắt đầu học' : 'Start Step #1'}
          </button>
          <button type="button" class="td-mini-btn" onclick={() => appStore.setTab('roadmap')}>
            {appStore.locale === 'vi' ? 'Xem Lộ trình' : 'Roadmap'}
          </button>
        </div>
      </div>
    {/if}

    {#if streamError}
      <div class="err-box" role="alert">
        {streamError}
      </div>
    {/if}
  </div>

  <form bind:this={formEl} class="td-form" onsubmit={handleSubmit}>
    <label for="tutor-chat-input" class="visually-hidden">
      {appStore.locale === 'vi' ? 'Nhập câu hỏi cho AI Tutor' : 'Ask AI Tutor'}
    </label>
    <textarea
      id="tutor-chat-input"
      bind:this={chatInputEl}
      bind:value={draftInput}
      rows="2"
      placeholder={appStore.locale === 'vi'
        ? 'Hỏi về Linux, Nix, Flakes, /tech-me, /diagram hoặc tạo roadmap...'
        : 'Ask about Linux, Nix, Flakes, /tech-me, /diagram, or roadmaps...'}
      onkeydown={handleTextareaKeydown}
    ></textarea>
    <div class="td-send-col">
      {#if isStreaming}
        <button type="button" class="btn-secondary" onclick={() => abortCtrl?.abort()}>
          {appStore.locale === 'vi' ? 'Dừng' : 'Stop'}
        </button>
      {:else}
        <button type="submit" class="btn-primary" disabled={!draftInput.trim()}>
          {appStore.locale === 'vi' ? 'Gửi' : 'Send'}
        </button>
      {/if}
    </div>
  </form>
</div>

{#snippet inlineSpan(sp: InlineSpan)}
  {#if sp.kind === 'code'}
    <code class="md-code">{sp.text}</code>
  {:else if sp.kind === 'strong'}
    <strong>{sp.text}</strong>
  {:else if sp.kind === 'em'}
    <em>{sp.text}</em>
  {:else if sp.kind === 'link'}
    <a
      href={sp.href}
      target={sp.href.startsWith('#/') ? undefined : '_blank'}
      rel={sp.href.startsWith('#/') ? undefined : 'noopener noreferrer'}
      onclick={(e) => handleLinkClick(e, sp.href)}
    >
      {sp.text}
    </a>
  {:else}
    {sp.text}
  {/if}
{/snippet}

<style>
  .tutor-drawer {
    position: fixed;
    top: 58px;
    right: 0;
    bottom: 0;
    width: min(430px, 100vw);
    background: var(--paper-card);
    border-left: 1px solid var(--rule-strong);
    z-index: 48;
    display: flex;
    flex-direction: column;
  }

  .td-head {
    padding: 12px 14px;
    border-bottom: 1px solid var(--rule);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .td-title-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .td-title-row h2 {
    margin: 0;
    font-size: 1.06rem;
    letter-spacing: -0.015em;
  }

  .td-sub {
    margin: 2px 0 0;
    font-size: 0.72rem;
    color: var(--muted);
  }

  .td-head-actions {
    display: flex;
    gap: 6px;
  }

  .td-icon-btn {
    min-inline-size: 32px;
    min-block-size: 32px;
    border-radius: 7px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-weight: 700;
  }

  .td-session-bar {
    display: flex;
    gap: 6px;
    align-items: center;
  }

  .td-session-bar select {
    flex: 1;
    min-width: 0;
    min-block-size: 32px;
    padding: 4px 8px;
    border-radius: 7px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.8rem;
  }

  .td-mini-btn {
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    border-radius: 7px;
    padding: 4px 9px;
    font-size: 0.75rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .td-mini-btn.accent {
    background: var(--accent-btn);
    border-color: var(--accent-btn);
    color: var(--accent-btn-text);
  }

  .td-settings {
    padding: 12px 14px;
    border-bottom: 1px solid var(--rule);
    background: var(--paper);
    display: flex;
    flex-direction: column;
    gap: 10px;
    max-height: 55vh;
    overflow-y: auto;
  }

  .preset-pills {
    display: flex;
    gap: 4px;
    padding: 3px;
    border-radius: 8px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-card);
  }

  .pill {
    flex: 1;
    border: 0;
    background: transparent;
    padding: 5px 6px;
    border-radius: 6px;
    font-size: 0.76rem;
    font-weight: 600;
    color: var(--muted);
  }

  .pill.active {
    background: var(--accent-btn);
    color: var(--accent-btn-text);
  }

  .set-grid {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .set-field {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .set-field label {
    font-size: 0.73rem;
    font-weight: 700;
    color: var(--muted);
  }

  .set-field input[type='text'],
  .set-field input[type='password'],
  .set-field select {
    min-block-size: 32px;
    padding: 4px 8px;
    border-radius: 7px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.8rem;
  }

  .model-row {
    display: flex;
    gap: 6px;
  }

  .model-row input {
    flex: 1;
  }

  .checkbox-row {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 500 !important;
    margin-top: 2px;
  }

  .skills-title {
    font-size: 0.68rem;
    font-weight: 700;
    color: var(--soft);
    margin-bottom: 4px;
  }

  .skill-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .skill-chip {
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--muted);
    padding: 3px 8px;
    border-radius: 6px;
    font-size: 0.74rem;
    font-weight: 600;
  }

  .skill-chip.active {
    background: var(--accent-tint);
    border-color: var(--accent);
    color: var(--accent);
  }

  .conn-row {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .conn-status {
    font-size: 0.74rem;
    color: var(--accent);
  }

  .conn-status.ok {
    color: var(--sage);
  }

  .cors-box {
    margin: 0;
    padding: 8px;
    border-radius: 7px;
    background: #1b1c1f;
    color: #edf2f6;
    font-size: 0.72rem;
    white-space: pre-wrap;
    overflow-x: auto;
  }

  .td-messages {
    flex: 1;
    overflow-y: auto;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .td-welcome {
    padding: 12px;
    border-radius: 10px;
    background: var(--paper);
    border: 1px solid var(--rule);
  }

  .td-welcome-txt {
    margin: 0 0 10px;
    font-size: 0.84rem;
    color: var(--muted);
    line-height: 1.45;
  }

  .starter-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .starter-btn {
    text-align: left;
    padding: 7px 10px;
    border-radius: 7px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.8rem;
    font-weight: 600;
  }

  .starter-btn:hover {
    border-color: var(--accent);
    color: var(--accent);
  }

  .msg {
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid var(--rule);
    background: var(--paper-elevated);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .msg.user {
    background: var(--accent-tint);
    border-color: var(--accent-tint-strong);
  }

  .msg-meta {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: 0.68rem;
    font-weight: 700;
    color: var(--soft);
  }

  .skills-tag {
    color: var(--accent);
  }

  .tool-trace {
    font-size: 0.74rem;
    border: 1px solid var(--rule);
    border-radius: 6px;
    padding: 4px 8px;
    background: var(--paper);
  }

  .tool-trace ul {
    margin: 6px 0 0;
    padding-left: 16px;
  }

  .tool-trace .ok {
    color: var(--sage);
  }

  .tool-trace .err {
    color: var(--accent);
  }

  .live-tools {
    font-size: 0.74rem;
    color: var(--muted);
  }

  .thinking-badge {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    font-size: 0.74rem;
    color: var(--muted);
    background: var(--paper);
    border: 1px solid var(--rule);
    border-radius: 6px;
    padding: 3px 8px;
  }

  .msg-body {
    font-size: 0.9rem;
    line-height: 1.6;
  }

  .md-h {
    margin: 6px 0 3px;
    font-size: 0.94rem;
  }

  .md-p {
    margin: 0 0 6px;
  }

  .md-p:last-child {
    margin-bottom: 0;
  }

  .pre-wrap {
    white-space: pre-wrap;
  }

  .md-pre {
    margin: 6px 0;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 0.76rem;
    overflow-x: auto;
  }

  .md-code {
    font-family: var(--font-mono);
    font-size: 0.8em;
    padding: 1px 4px;
    border-radius: 4px;
    background: var(--paper);
    border: 1px solid var(--rule);
  }

  .md-quote {
    margin: 6px 0;
    padding: 4px 10px;
    border-left: 3px solid var(--accent);
    color: var(--muted);
  }

  .md-list {
    margin: 6px 0 8px;
    padding-left: 18px;
  }

  .md-list li + li {
    margin-top: 4px;
  }

  .rm-banner {
    padding: 10px 12px;
    border-radius: 8px;
    border: 1px solid var(--sage);
    background: var(--sage-tint);
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 0.82rem;
  }

  .rm-banner-sub {
    font-size: 0.76rem;
    color: var(--muted);
    margin-top: 2px;
  }

  .rm-banner-btns {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  .q-interview-card {
    margin-top: 6px;
    padding: 10px 12px;
    border-radius: 8px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-card);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .q-head {
    display: flex;
    align-items: baseline;
    gap: 6px;
  }

  .q-step {
    font-size: 0.7rem;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--accent-tint);
    color: var(--accent);
    flex-shrink: 0;
  }

  .q-prompt {
    font-size: 0.88rem;
    color: var(--ink);
    line-height: 1.4;
  }

  .q-options {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .q-opt-btn {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 7px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-size: 0.82rem;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
  }

  .q-opt-btn.recommended {
    border-color: var(--accent);
    background: var(--accent-tint);
  }

  .q-opt-btn:hover:not(:disabled) {
    border-color: var(--accent);
    color: var(--accent);
  }

  .q-opt-btn:disabled {
    opacity: 0.58;
    cursor: default;
  }

  .q-opt-label {
    flex: 1;
  }

  .q-rec-tag {
    font-size: 0.7rem;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--accent-btn);
    color: var(--accent-btn-text);
    white-space: nowrap;
  }

  .q-free-hint {
    margin: 0;
    font-size: 0.74rem;
    color: var(--muted);
  }

  .err-box {
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid var(--accent);
    background: var(--accent-tint);
    color: var(--accent);
    font-size: 0.8rem;
    white-space: pre-wrap;
  }

  .td-form {
    padding: 10px 12px;
    border-top: 1px solid var(--rule);
    display: flex;
    gap: 8px;
    align-items: flex-end;
    background: var(--paper-card);
  }

  .td-form textarea {
    flex: 1;
    resize: none;
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid var(--rule-strong);
    background: var(--paper-elevated);
    color: var(--ink);
    font-family: var(--font-sans);
    font-size: 0.85rem;
  }

  .td-send-col {
    display: flex;
    align-items: center;
  }
</style>
