import { describe, expect, it } from 'vitest';
import initSqlJs from 'sql.js';
import {
  addMasteryNote,
  appendChatMessage,
  createChatSession,
  deleteRoadmap,
  getActiveRoadmap,
  getAiConfig,
  getChatMessages,
  getDbStats,
  getLearnerProfile,
  listMasteryNotes,
  listRoadmaps,
  loadProgressFromSqlite,
  runReadOnlyPresetQuery,
  saveAiConfig,
  saveLearnerProfile,
  saveRoadmap,
  searchKnowledgeSql,
  syncProgressToSqlite,
  updateRoadmapStepStatus,
} from './repository';
import { ensureKnowledgeSeeded } from './seed';
import { createInMemoryTestDb, initSchema } from './sqlite';

describe('Client-Side SQLite Engine & Repository', () => {
  it('seeds full curriculum + Nix resources and performs SQL search', async () => {
    const db = await createInMemoryTestDb();
    await ensureKnowledgeSeeded(db);

    const darwinHits = await searchKnowledgeSql('nix-darwin macOS', 'all', 10, db);
    expect(darwinHits.length).toBeGreaterThan(0);
    expect(darwinHits.some((h) => h.routeOrUrl.includes('m6-04-nix-macos'))).toBe(true);

    const nixglHits = await searchKnowledgeSql('nixGL', 'resource', 5, db);
    expect(nixglHits.some((h) => h.titleEn.includes('nixGL'))).toBe(true);

    const sadServersHits = await searchKnowledgeSql('SadServers', 'resource', 5, db);
    expect(sadServersHits.some((h) => h.titleEn.includes('SadServers'))).toBe(true);

    const banditHits = await searchKnowledgeSql('Bandit', 'resource', 5, db);
    expect(banditHits.some((h) => h.titleEn.includes('OverTheWire'))).toBe(true);

    const stats = await getDbStats(db);
    expect(stats.counts.knowledgeItems).toBeGreaterThan(120);
    db.close();
  });

  it('persists learner profile, roadmaps, chat sessions, mastery notes, and binary round-trips cleanly', async () => {
    const db = await createInMemoryTestDb();

    await saveLearnerProfile(
      {
        displayName: 'Mike',
        osTarget: 'macos',
        experienceLevel: 'linux_ok',
        goals: 'Unify macOS + NixOS dotfiles',
      },
      db,
    );
    const profile = await getLearnerProfile(db);
    expect(profile.osTarget).toBe('macos');
    expect(profile.displayName).toBe('Mike');

    await syncProgressToSqlite({ 'm1-01-intro': [0, 1, 2, 3] }, ['m1-01-intro'], { 'quiz-1': { score: 5, total: 5 } }, db);
    const prog = await loadProgressFromSqlite(db);
    expect(prog.completedLessons).toEqual(['m1-01-intro']);
    expect(prog.quizScores['quiz-1']).toEqual({ score: 5, total: 5 });

    const savedRm = await saveRoadmap(
      {
        title: 'macOS Nix Stack',
        osTarget: 'macos',
        experienceLevel: 'linux_ok',
        summary: 'Determinate + nix-darwin',
        steps: [
          {
            phase: 'Phase 1',
            title: 'Install Determinate Nix',
            rationale: 'Safe across macOS updates',
            lessonId: 'm6-04-nix-macos',
            resourceUrl: 'https://docs.determinate.systems/',
            resourceTitle: 'Determinate Docs',
            commandHint: 'darwin-rebuild switch --flake .',
            estMinutes: 25,
            status: 'pending',
            notes: '',
          },
        ],
      },
      db,
    );
    expect(savedRm.steps).toHaveLength(1);

    await updateRoadmapStepStatus(savedRm.steps[0].id, 'done', 'Verified', db);
    const activeAfter = await getActiveRoadmap(db);
    expect(activeAfter?.steps[0].status).toBe('done');

    const preset = await runReadOnlyPresetQuery('roadmap_steps', db);
    expect(preset.rows).toHaveLength(1);

    const session = await createChatSession('Nix Q&A', db);
    await appendChatMessage(
      { sessionId: session.id, role: 'user', content: 'How does nix.enable = false work?' },
      db,
    );
    await appendChatMessage(
      {
        sessionId: session.id,
        role: 'assistant',
        content: 'Pick your setup:',
        questionSpec: {
          question: 'Which platform are you using?',
          stepHint: '1/4',
          options: [
            { label: 'macOS (Determinate + nix-darwin)', recommended: true },
            { label: 'NixOS bare-metal / VM' },
          ],
          allowFreeText: true,
        },
        activeSkills: ['grill-me', 'ste100-clarity'],
      },
      db,
    );
    const msgs = await getChatMessages(session.id, db);
    expect(msgs).toHaveLength(2);
    expect(msgs[1].questionSpec?.stepHint).toBe('1/4');
    expect(msgs[1].questionSpec?.options[0].recommended).toBe(true);

    await addMasteryNote(
      { topic: 'nix-darwin', status: 'mastered', note: 'Set nix.enable = false', relatedLessonId: 'm6-04-nix-macos' },
      db,
    );
    expect(await listMasteryNotes(db)).toHaveLength(1);

    // Ensure sessionOnlyKey never persists API key to SQLite
    await saveAiConfig(
      {
        providerMode: 'ollama-cloud',
        baseUrl: 'https://ollama.com',
        model: 'qwen3:32b',
        apiKey: 'secret-token',
        sessionOnlyKey: true,
        systemStyle: 'socratic',
        temperature: 0.2,
        enabledSkills: ['diagram-design', 'tech-me', 'site-curriculum'],
      },
      db,
    );
    const loadedCfg = await getAiConfig(db);
    expect(loadedCfg.apiKey).toBe('');

    // Binary SQLite export -> re-open round-trip check
    const bytes = db.export();
    const SQL = await initSqlJs();
    const reopened = new SQL.Database(bytes);
    const rmFromBytes = await listRoadmaps(reopened);
    expect(rmFromBytes).toHaveLength(1);
    expect(rmFromBytes[0].title).toBe('macOS Nix Stack');

    await deleteRoadmap(savedRm.roadmap.id, reopened);
    expect(await listRoadmaps(reopened)).toHaveLength(0);

    db.close();
    reopened.close();
  });

  it('migrates schema v1 databases cleanly to v2 with question_spec_json and new default skills', async () => {
    const SQL = await initSqlJs();
    const v1 = new SQL.Database();
    v1.run(`
      CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      INSERT INTO meta (key, value) VALUES ('schema_version', '1');
      CREATE TABLE chat_sessions (id TEXT PRIMARY KEY, title TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE TABLE chat_messages (id TEXT PRIMARY KEY, session_id TEXT NOT NULL, role TEXT NOT NULL, content TEXT NOT NULL, tool_calls_json TEXT, tool_results_json TEXT, diagram_spec_json TEXT, active_skills_json TEXT, created_at TEXT NOT NULL);
      CREATE TABLE ai_config (id TEXT PRIMARY KEY, provider_mode TEXT NOT NULL, base_url TEXT NOT NULL, model TEXT NOT NULL, api_key TEXT NOT NULL, system_style TEXT NOT NULL, temperature REAL NOT NULL, enabled_skills_json TEXT NOT NULL, updated_at TEXT NOT NULL);
      INSERT INTO ai_config VALUES ('default', 'ollama-local', 'http://127.0.0.1:11434', 'qwen2.5:7b', '', 'socratic', 0.3, '["diagram-design","site-curriculum"]', '2026-01-01T00:00:00Z');
    `);

    initSchema(v1);

    const cols = v1.exec(`PRAGMA table_info(chat_messages);`)[0].values.map((r) => String(r[1]));
    expect(cols).toContain('question_spec_json');

    const cfg = await getAiConfig(v1);
    expect(cfg.enabledSkills).toContain('ste100-clarity');
    expect(cfg.enabledSkills).toContain('grill-me');

    const ver = v1.exec(`SELECT value FROM meta WHERE key = 'schema_version';`)[0].values[0][0];
    expect(String(ver)).toBe('2');

    v1.close();
  });
});
