import { describe, expect, it, vi } from 'vitest';
import handler, { config as edgeConfig } from '../../../api/ollama-cloud/[...path]';
import { onRequest as cloudflareOnRequest } from '../../../functions/api/ollama-cloud/[[path]]';
import { createChatSession, getActiveRoadmap, getChatMessages } from '../db/repository';
import { createInMemoryTestDb } from '../db/sqlite';
import { extractInlineToolCalls, runTutorTurn } from './harness';
import { parseMarkdownBlocks } from './markdown';
import {
  buildCloudCorsHint,
  chatCompletion,
  DEFAULT_OLLAMA_CLOUD_PROXY,
  fetchAvailableModels,
  matchesListedModel,
  normalizeBaseUrl,
  testConnection,
} from './ollamaClient';
import { generateSmartRoadmap } from './roadmapGenerator';
import { selectSkillsForPrompt } from './skills/registry';
import { validateDiagramSpec } from './tools';
import type { AiConfig, HarnessEvent } from './types';

function mockJsonLinesResponse(chunks: unknown[]): Response {
  const payload = chunks.map((c) => JSON.stringify(c) + '\n').join('');
  return new Response(payload, {
    status: 200,
    headers: { 'Content-Type': 'application/x-ndjson' },
  });
}

describe('AI Tutor Harness, Skills, Markdown Sanitizer & Roadmap Generator', () => {
  it('routes diagram-design, tech-me, ste100-clarity, grill-me, and site-curriculum skills deterministically', () => {
    const enabled = ['diagram-design', 'tech-me', 'site-curriculum', 'ste100-clarity', 'grill-me'];

    const diagSkills = selectSkillsForPrompt('Draw a diagram of /nix/store closures', enabled).map((s) => s.id);
    expect(diagSkills).toContain('site-curriculum');
    expect(diagSkills).toContain('diagram-design');
    expect(diagSkills).toContain('ste100-clarity');

    const archSkills = selectSkillsForPrompt('/tech-me Should I choose NixOS or Ubuntu + Home Manager?', enabled).map((s) => s.id);
    expect(archSkills).toContain('site-curriculum');
    expect(archSkills).toContain('tech-me');

    const grillSkills = selectSkillsForPrompt('/grill-me Interview me to design my roadmap', enabled).map((s) => s.id);
    expect(grillSkills).toContain('grill-me');

    const withoutSte = selectSkillsForPrompt('Explain nix', ['site-curriculum']).map((s) => s.id);
    expect(withoutSte).not.toContain('ste100-clarity');
  });

  it('enforces diagram-design complexity budgets (max 9 nodes, max 2 focal, max 12 edges)', () => {
    const rawNodes = Array.from({ length: 14 }, (_, i) => ({
      id: `n${i}`,
      label: `Node ${i}`,
      role: 'focal',
    }));
    const rawEdges = Array.from({ length: 15 }, (_, i) => ({
      from: `n${i % 8}`,
      to: `n${(i + 1) % 8}`,
    }));
    const spec = validateDiagramSpec({
      title: 'Overloaded Architecture',
      desc: 'Clamped cleanly',
      visualType: 'architecture',
      nodes: rawNodes,
      edges: rawEdges,
    });
    expect(spec.nodes).toHaveLength(9);
    expect(spec.edges.length).toBeLessThanOrEqual(12);
    expect(spec.nodes.filter((n) => n.role === 'focal').length).toBeLessThanOrEqual(2);
  });

  it('sanitizes unsafe markdown URLs and keeps HTML tags harmless', () => {
    const blocks = parseMarkdownBlocks(
      'Click [bad](javascript:alert(1)) or [ok](https://nixos.org) and <script>alert(1)</script>',
    );
    expect(blocks[0].kind).toBe('paragraph');
    if (blocks[0].kind === 'paragraph') {
      const links = blocks[0].spans.filter((s) => s.kind === 'link');
      expect(links).toHaveLength(1);
      expect(links[0].kind === 'link' && links[0].href).toBe('https://nixos.org');
    }
  });

  it('generates offline dynamic roadmaps adapted to OS targets across Stage 0..6', () => {
    const macRm = generateSmartRoadmap({
      osTarget: 'macos',
      experienceLevel: 'linux_ok',
      goals: 'Work MacBook',
      completedLessons: ['m5-01-nix-store'],
      locale: 'vi',
    });
    expect(macRm.steps.some((s) => s.lessonId === 'm5-00-linux-nix-bridge')).toBe(true);
    expect(macRm.steps.some((s) => s.lessonId === 'm6-04-nix-macos')).toBe(true);
    expect(macRm.steps.some((s) => s.lessonId === 'm10-02-fod-fakehash-fix')).toBe(true);
    expect(macRm.steps.some((s) => s.phase.includes('Stage 0'))).toBe(true);
    expect(macRm.steps.some((s) => s.phase.includes('Stage 6'))).toBe(true);
    expect(macRm.steps.find((s) => s.lessonId === 'm5-01-nix-store')?.status).toBe('done');

    const ubuntuRm = generateSmartRoadmap({
      osTarget: 'ubuntu',
      experienceLevel: 'beginner',
      goals: '',
      completedLessons: [],
      locale: 'en',
    });
    expect(ubuntuRm.steps.some((s) => s.lessonId === 'm2-06-chmod')).toBe(true);
    expect(ubuntuRm.steps.some((s) => s.lessonId === 'm5-00-linux-nix-bridge')).toBe(true);
    expect(ubuntuRm.steps.some((s) => s.lessonId === 'm6-05-nix-linux-distros')).toBe(true);
    expect(ubuntuRm.steps.some((s) => s.phase.includes('Stage 0'))).toBe(true);
    expect(ubuntuRm.steps.some((s) => s.phase.includes('Stage 5'))).toBe(true);

    const nixosRm = generateSmartRoadmap({
      osTarget: 'nixos',
      experienceLevel: 'intermediate',
      goals: 'Production server',
      completedLessons: [],
      locale: 'en',
    });
    expect(nixosRm.steps.some((s) => s.lessonId === 'm6-01-nixos-config')).toBe(true);
    expect(nixosRm.steps.some((s) => s.lessonId === 'm10-06-disko-sops-impermanence')).toBe(true);
    expect(nixosRm.steps.some((s) => s.phase.includes('Stage 6'))).toBe(true);
  });

  it('extracts fallback <tool_call> tags cleanly', () => {
    const parsed = extractInlineToolCalls(
      'Checking first.\n<tool_call>{"name":"search_knowledge","arguments":{"query":"nixos"}}</tool_call>',
    );
    expect(parsed.cleanedText).toBe('Checking first.');
    expect(parsed.calls).toHaveLength(1);
    expect(parsed.calls[0].name).toBe('search_knowledge');
  });

  it('runs a full multi-round Ollama tool harness loop updating SQLite roadmap + rendering diagram', async () => {
    const db = await createInMemoryTestDb();
    const session = await createChatSession('Test Tutor Session', db);

    let callCount = 0;
    const mockFetch: typeof fetch = async () => {
      callCount++;
      if (callCount === 1) {
        return mockJsonLinesResponse([
          {
            message: {
              content: '',
              tool_calls: [
                {
                  id: 'tc_1',
                  function: { name: 'search_knowledge', arguments: { query: 'nix-darwin macOS' } },
                },
                {
                  id: 'tc_2',
                  function: {
                    name: 'create_or_update_roadmap',
                    arguments: { os_target: 'macos', title: 'Test macOS Plan' },
                  },
                },
                {
                  id: 'tc_3',
                  function: {
                    name: 'render_diagram',
                    arguments: {
                      title: 'macOS Nix Stack',
                      desc: 'Determinate Nix + nix-darwin + Home Manager',
                      visualType: 'layer-stack',
                      nodes: [
                        { id: 'det', label: 'Determinate Nix', role: 'store' },
                        { id: 'darwin', label: 'nix-darwin', role: 'focal', sublabel: 'nix.enable = false' },
                        { id: 'hm', label: 'Home Manager', role: 'default' },
                      ],
                      edges: [
                        { from: 'det', to: 'darwin', style: 'accent' },
                        { from: 'darwin', to: 'hm' },
                      ],
                    },
                  },
                },
              ],
            },
          },
        ]);
      }

      return mockJsonLinesResponse([
        { message: { content: 'Done! Your macOS roadmap is saved to SQLite.' } },
      ]);
    };

    const events: HarnessEvent[] = [];
    const cfg: AiConfig = {
      providerMode: 'ollama-local',
      baseUrl: 'http://127.0.0.1:11434',
      model: 'qwen2.5:7b',
      apiKey: '',
      sessionOnlyKey: false,
      systemStyle: 'socratic',
      temperature: 0.2,
      enabledSkills: ['diagram-design', 'tech-me', 'site-curriculum'],
    };

    const reply = await runTutorTurn({
      config: cfg,
      sessionId: session.id,
      userMessage: 'Build a macOS Nix roadmap and draw a diagram',
      runtime: {
        locale: 'en',
        activeTab: 'learn',
        activeLessonId: 'm6-04-nix-macos',
        activeStepIndex: 0,
        completedLessons: [],
        quizScores: {},
        cwd: '/home/zoo/darwin',
      },
      onEvent: (ev) => events.push(ev),
      db,
      fetchImpl: mockFetch,
    });

    expect(callCount).toBe(2);
    expect(reply.content).toContain('macOS roadmap is saved');
    expect(reply.toolResults).toHaveLength(3);
    expect(reply.diagramSpec?.nodes).toHaveLength(3);

    const activeRm = await getActiveRoadmap(db);
    expect(activeRm?.roadmap.title).toBe('Test macOS Plan');

    const storedMsgs = await getChatMessages(session.id, db);
    expect(storedMsgs).toHaveLength(2);
    expect(events.some((e) => e.type === 'roadmap_updated')).toBe(true);
    expect(events.some((e) => e.type === 'diagram')).toBe(true);

    db.close();
  });

  it('pauses turn immediately on ask_learner_question (/grill-me), persists questionSpec, and honors ste100 prompt rules', async () => {
    const db = await createInMemoryTestDb();
    const session = await createChatSession('Grill-Me Session', db);

    let callCount = 0;
    let capturedSystem = '';
    let capturedHistoryUser2 = '';
    const mockFetch: typeof fetch = async (_input, init) => {
      callCount++;
      const body = JSON.parse(String(init?.body ?? '{}')) as {
        messages?: Array<{ role: string; content: string }>;
      };
      if (callCount === 1) {
        capturedSystem = body.messages?.[0]?.content ?? '';
        return mockJsonLinesResponse([
          {
            message: {
              content: '',
              tool_calls: [
                {
                  id: 'tq_1',
                  function: {
                    name: 'ask_learner_question',
                    arguments: {
                      question: 'Which target machine will run Nix first?',
                      context: 'OS choice determines nix-darwin vs NixOS vs nixGL.',
                      step_hint: '1/4',
                      options: [
                        { label: 'macOS (Determinate + nix-darwin)', recommended: true },
                        { label: 'NixOS VM or desktop' },
                        { label: 'Ubuntu / Arch / Fedora + Home Manager' },
                      ],
                    },
                  },
                },
              ],
            },
          },
        ]);
      }

      capturedHistoryUser2 = JSON.stringify(body.messages ?? []);
      return mockJsonLinesResponse([
        { message: { content: 'Noted. Next, do you already know symlinks and Git?' } },
      ]);
    };

    const events: HarnessEvent[] = [];
    const cfg: AiConfig = {
      providerMode: 'ollama-local',
      baseUrl: 'http://127.0.0.1:11434',
      model: 'qwen2.5:7b',
      apiKey: '',
      sessionOnlyKey: false,
      systemStyle: 'ste100',
      temperature: 0.2,
      enabledSkills: ['diagram-design', 'tech-me', 'site-curriculum', 'ste100-clarity', 'grill-me'],
    };

    const qReply = await runTutorTurn({
      config: cfg,
      sessionId: session.id,
      userMessage: '/grill-me Build a roadmap for me',
      runtime: {
        locale: 'en',
        activeTab: 'learn',
        activeLessonId: 'm5-00-linux-nix-bridge',
        activeStepIndex: 0,
        completedLessons: [],
        quizScores: {},
        cwd: '/home/zoo/project',
      },
      onEvent: (ev) => events.push(ev),
      db,
      fetchImpl: mockFetch,
    });

    expect(callCount).toBe(1);
    expect(capturedSystem).toContain('80% ASD-STE100');
    expect(capturedSystem).toContain('/82');
    expect(events.some((e) => e.type === 'question')).toBe(true);
    expect(qReply.questionSpec?.options).toHaveLength(3);
    expect(qReply.questionSpec?.options[0].recommended).toBe(true);

    // Next turn includes the prior questionSpec context cleanly for the model
    await runTutorTurn({
      config: cfg,
      sessionId: session.id,
      userMessage: 'macOS (Determinate + nix-darwin)',
      runtime: {
        locale: 'en',
        activeTab: 'learn',
        activeLessonId: 'm5-00-linux-nix-bridge',
        activeStepIndex: 0,
        completedLessons: [],
        quizScores: {},
        cwd: '/home/zoo/project',
      },
      onEvent: () => {},
      db,
      fetchImpl: mockFetch,
    });

    expect(callCount).toBe(2);
    expect(capturedHistoryUser2).toContain('Which target machine will run Nix first?');

    db.close();
  });

  it('normalizes Ollama Cloud base URLs for browser proxy vs server and preserves /api/ollama-cloud', () => {
    expect(DEFAULT_OLLAMA_CLOUD_PROXY).toBe('/api/ollama-cloud');
    expect(normalizeBaseUrl({ providerMode: 'ollama-cloud', baseUrl: '' })).toBe('https://ollama.com');
    expect(normalizeBaseUrl({ providerMode: 'ollama-cloud', baseUrl: '/api/ollama-cloud/' })).toBe(
      '/api/ollama-cloud',
    );

    vi.stubGlobal('window', {});
    try {
      expect(normalizeBaseUrl({ providerMode: 'ollama-cloud', baseUrl: '' })).toBe('/api/ollama-cloud');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('matches exact and -cloud/:cloud suffixed models against listed tags', () => {
    const listed = ['gemma4:31b', 'qwen3:32b'];
    expect(matchesListedModel('gemma4:31b', listed)).toBe('gemma4:31b');
    expect(matchesListedModel('gemma4:31b-cloud', listed)).toBe('gemma4:31b-cloud');
    expect(matchesListedModel('gemma4:31b:cloud', listed)).toBe('gemma4:31b:cloud');
    expect(matchesListedModel('unknown:7b', listed)).toBeNull();
    expect(matchesListedModel('   ', listed)).toBeNull();
  });

  it('detects HTML SPA fallback before json() and attaches buildCloudCorsHint on cloud failures', async () => {
    expect(buildCloudCorsHint('vi', true)).toContain('/api/ollama-cloud');
    expect(buildCloudCorsHint('vi', true)).toContain('gemma4:31b-cloud');
    expect(buildCloudCorsHint('en', false)).toContain('https://ollama.com');
    expect(buildCloudCorsHint('en', false)).toContain('GitHub Pages');

    const cfg: AiConfig = {
      providerMode: 'ollama-cloud',
      baseUrl: '/api/ollama-cloud',
      model: 'gemma4:31b-cloud',
      apiKey: '',
      sessionOnlyKey: false,
      systemStyle: 'socratic',
      temperature: 0.3,
      enabledSkills: ['site-curriculum'],
    };

    const htmlFetch: typeof fetch = async () =>
      new Response('<!doctype html><html><body>SPA</body></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });

    await expect(fetchAvailableModels(cfg, htmlFetch)).rejects.toThrow(/HTML/i);

    const connRes = await testConnection(cfg, 'en', htmlFetch);
    expect(connRes.ok).toBe(false);
    expect(connRes.corsHint).toContain('/api/ollama-cloud');
    expect(connRes.corsHint).toContain('gemma4:31b-cloud');

    const directFailureFetch: typeof fetch = async () => {
      throw new TypeError('Failed to fetch');
    };
    const directRes = await testConnection(
      { ...cfg, baseUrl: 'https://ollama.com' },
      'vi',
      directFailureFetch,
    );
    expect(directRes.ok).toBe(false);
    expect(directRes.corsHint).toContain('CORS');
  });

  it('serializes tool_name on tool messages, flushes unterminated NDJSON frames, and emits thinking/round_reset events', async () => {
    const db = await createInMemoryTestDb();
    const session = await createChatSession('Thinking & Flush Session', db);

    let capturedRound2Body: {
      messages?: Array<{ role: string; tool_name?: string; tool_call_id?: string }>;
    } = {};
    let callCount = 0;

    const mockFetch: typeof fetch = async (_input, init) => {
      callCount++;
      if (callCount === 1) {
        // Round 1 ends with unterminated NDJSON line (no trailing newline)
        const payload =
          JSON.stringify({ message: { thinking: 'Checking knowledge...' } }) +
          '\n' +
          JSON.stringify({
            message: {
              content: '',
              tool_calls: [
                { id: 'tc_flush_1', function: { name: 'get_sitemap', arguments: {} } },
              ],
            },
          });
        return new Response(payload, {
          status: 200,
          headers: { 'Content-Type': 'application/x-ndjson' },
        });
      }

      capturedRound2Body = JSON.parse(String(init?.body ?? '{}')) as typeof capturedRound2Body;
      const finalPayload =
        JSON.stringify({ message: { thinking: 'Composing reply...' } }) +
        '\n' +
        JSON.stringify({ message: { content: 'Final answer without trailing newline' } });
      return new Response(finalPayload, {
        status: 200,
        headers: { 'Content-Type': 'application/x-ndjson' },
      });
    };

    const events: HarnessEvent[] = [];
    const cfg: AiConfig = {
      providerMode: 'ollama-cloud',
      baseUrl: '/api/ollama-cloud',
      model: 'gemma4:31b-cloud',
      apiKey: '',
      sessionOnlyKey: false,
      systemStyle: 'concise',
      temperature: 0.2,
      enabledSkills: ['site-curriculum'],
    };

    const reply = await runTutorTurn({
      config: cfg,
      sessionId: session.id,
      userMessage: 'Show sitemap summary',
      runtime: {
        locale: 'en',
        activeTab: 'learn',
        activeLessonId: 'm1-01-intro',
        activeStepIndex: 0,
        completedLessons: [],
        quizScores: {},
        cwd: '/home/zoo',
      },
      onEvent: (ev) => events.push(ev),
      db,
      fetchImpl: mockFetch,
    });

    expect(reply.content).toBe('Final answer without trailing newline');
    const toolMsg = capturedRound2Body.messages?.find((m) => m.role === 'tool');
    expect(toolMsg?.tool_name).toBe('get_sitemap');
    expect(toolMsg?.tool_call_id).toBe('tc_flush_1');

    expect(events.some((e) => e.type === 'round_reset')).toBe(true);
    expect(events.some((e) => e.type === 'thinking' && e.active === true)).toBe(true);
    expect(events.some((e) => e.type === 'thinking' && e.active === false)).toBe(true);

    // Direct chatCompletion positional compatibility + onThinking callback
    const thinkingChunks: string[] = [];
    const tokenChunks: string[] = [];
    const directResult = await chatCompletion(
      cfg,
      [{ role: 'user', content: 'hi' }],
      [],
      (t) => tokenChunks.push(t),
      undefined,
      async () =>
        new Response(
          JSON.stringify({ message: { thinking: 'step 1' } }) +
            '\n' +
            JSON.stringify({ message: { content: 'hello' } }),
        ),
      (th) => thinkingChunks.push(th),
    );
    expect(thinkingChunks).toEqual(['step 1']);
    expect(tokenChunks).toEqual(['hello']);
    expect(directResult.content).toBe('hello');

    db.close();
  });

  it('normalizes edge-in-nodes and source/target aliases in validateDiagramSpec', () => {
    const spec = validateDiagramSpec({
      title: 'Normalized Diagram',
      desc: 'Moves displaced edge entries out of nodes',
      visualType: 'architecture',
      nodes: [
        { id: 'a', label: 'Client' },
        { id: 'b', label: 'Proxy' },
        { id: 'e1', type: 'edge', source: 'a', target: 'b', label: 'calls' },
        { id: 'e2', from: 'b', to: 'c' },
        { id: 'c', label: 'Upstream' },
      ],
      edges: [{ source: 'a', target: 'c', style: 'dashed' }],
    });

    expect(spec.nodes.map((n) => n.id)).toEqual(['a', 'b', 'c']);
    expect(spec.edges).toEqual([
      { from: 'a', to: 'c', label: undefined, style: 'dashed' },
      { from: 'a', to: 'b', label: 'calls', style: 'solid' },
      { from: 'b', to: 'c', label: undefined, style: 'solid' },
    ]);
  });

  it('activates explicit slash skills even when omitted from enabledSkills', () => {
    const staleEnabled = ['site-curriculum'];

    expect(selectSkillsForPrompt('/grill-me plan my study', staleEnabled).map((s) => s.id)).toContain(
      'grill-me',
    );
    expect(selectSkillsForPrompt('/ste explain chmod', staleEnabled).map((s) => s.id)).toContain(
      'ste100-clarity',
    );
    expect(selectSkillsForPrompt('/tech-me nix-darwin vs vm', staleEnabled).map((s) => s.id)).toContain(
      'tech-me',
    );
    expect(selectSkillsForPrompt('/diagram nix store', staleEnabled).map((s) => s.id)).toContain(
      'diagram-design',
    );

    // Ensure regular paths like /etc/step do not trigger /ste when ste100-clarity is disabled
    expect(selectSkillsForPrompt('inspect /etc/step file', staleEnabled).map((s) => s.id)).not.toContain(
      'ste100-clarity',
    );
  });

  it('enforces subpath whitelist and forwards headers in Vercel Edge and Cloudflare Pages proxies', async () => {
    expect(edgeConfig.runtime).toBe('edge');

    const forbiddenEdge = await handler(
      new Request('https://example.com/api/ollama-cloud/admin/secrets'),
    );
    expect(forbiddenEdge.status).toBe(403);
    expect(forbiddenEdge.headers.get('Cache-Control')).toBe('no-store');

    const forbiddenCf = await cloudflareOnRequest({
      request: new Request('https://example.pages.dev/api/ollama-cloud/api/pull', { method: 'POST' }),
    });
    expect(forbiddenCf.status).toBe(403);

    const mockFetch = vi.fn<typeof fetch>(async () => {
      return new Response('{"models":[{"name":"gemma4:31b"}]}', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', mockFetch);
    try {
      const okEdge = await handler(
        new Request('https://example.com/api/ollama-cloud/api/tags', {
          method: 'GET',
          headers: { Authorization: 'Bearer test-key', Cookie: 'secret=omit' },
        }),
      );
      expect(okEdge.status).toBe(200);
      expect(okEdge.headers.get('Cache-Control')).toBe('no-store');
      expect(await okEdge.text()).toContain('gemma4:31b');

      const [calledUrl, calledInit] = mockFetch.mock.calls[0];
      expect(calledUrl).toBe('https://ollama.com/api/tags');
      const forwarded = new Headers(calledInit?.headers);
      expect(forwarded.get('Authorization')).toBe('Bearer test-key');
      expect(forwarded.get('Cookie')).toBeNull();

      const okCf = await cloudflareOnRequest({
        request: new Request('https://example.pages.dev/api/ollama-cloud/api/chat', {
          method: 'POST',
          headers: { Authorization: 'Bearer cf-key', 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'gemma4:31b-cloud' }),
        }),
      });
      expect(okCf.status).toBe(200);
      expect(okCf.headers.get('Cache-Control')).toBe('no-store');
      expect(mockFetch.mock.calls[1][0]).toBe('https://ollama.com/api/chat');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('normalizes inline LaTeX arrows in markdown prose while preserving code blocks and inline code', () => {
    const blocks = parseMarkdownBlocks([
      '# Flow $\\rightarrow$ Store',
      '',
      'Run `chmod` $\\rightarrow$ `nix` (and $\\leftarrow$ / $\\leftrightarrow$ or \\rightarrow). Preserve `$\\rightarrow$` inline code.',
      '',
      '- **Step** $\\rightarrow$ **Verify**',
      '> Quote \\leftarrow note',
      '',
      '```tex',
      'a $\\rightarrow$ b \\leftarrow c',
      '```',
    ].join('\n'));

    expect(blocks[0]).toEqual({
      kind: 'heading',
      level: 1,
      spans: [{ kind: 'text', text: 'Flow → Store' }],
    });

    expect(blocks[1].kind).toBe('paragraph');
    if (blocks[1].kind === 'paragraph') {
      const renderedText = blocks[1].spans
        .filter((s) => s.kind !== 'code')
        .map((s) => s.text)
        .join('');
      expect(renderedText).toContain(' → ');
      expect(renderedText).toContain('←');
      expect(renderedText).toContain('↔');
      expect(renderedText).not.toContain('\\rightarrow');

      const inlineCode = blocks[1].spans.filter((s) => s.kind === 'code').map((s) => s.text);
      expect(inlineCode).toContain('$\\rightarrow$');
    }

    expect(blocks[2]).toEqual({
      kind: 'list',
      ordered: false,
      items: [
        [
          { kind: 'strong', text: 'Step' },
          { kind: 'text', text: ' → ' },
          { kind: 'strong', text: 'Verify' },
        ],
      ],
    });

    expect(blocks[3]).toEqual({
      kind: 'blockquote',
      spans: [{ kind: 'text', text: 'Quote ← note' }],
    });

    expect(blocks[4]).toEqual({
      kind: 'code',
      lang: 'tex',
      code: 'a $\\rightarrow$ b \\leftarrow c',
    });
  });
});
