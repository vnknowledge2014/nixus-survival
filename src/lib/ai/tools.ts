import type { Database } from 'sql.js';
import { LESSON_INDEX, MODULES, QUIZ_INDEX } from '../curriculum/meta';
import { loadLesson } from '../curriculum/loader';
import {
  addMasteryNote,
  getActiveRoadmap,
  getLearnerProfile,
  listMasteryNotes,
  saveLearnerProfile,
  saveRoadmap,
  searchKnowledgeSql,
  updateRoadmapStepStatus,
  type ExperienceLevel,
  type OsTarget,
  type RoadmapStepStatus,
} from '../db/repository';
import { runShellCommand } from '../linux/shell';
import { createScenario } from '../linux/zooPreset';
import { generateSmartRoadmap } from './roadmapGenerator';
import { getSkillById } from './skills/registry';
import { buildSitemapText } from './skills/siteKnowledgeSkill';
import type {
  DiagramEdgeSpec,
  DiagramNodeRole,
  DiagramNodeSpec,
  DiagramSpec,
  DiagramVisualType,
  LearnerQuestionOption,
  LearnerQuestionSpec,
  RuntimeTutorContext,
  ToolResultRecord,
} from './types';

export const HARNESS_TOOL_SCHEMAS = [
  {
    type: 'function',
    function: {
      name: 'get_sitemap',
      description: 'Return the complete site map, routes (#/...), modules, and all 82 lesson IDs.',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_knowledge',
      description: 'Search the local SQLite knowledge index covering Linux lessons, Nix/NixOS/macOS/distro lessons, cheatsheet commands, and external learning resources.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Keywords e.g. "nixos rollback", "macos nix-darwin", "chmod", "ubuntu nixGL"' },
          kind: { type: 'string', enum: ['all', 'lesson', 'quiz', 'command', 'operator', 'resource', 'platform'] },
          limit: { type: 'number' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_lesson_detail',
      description: 'Fetch full bilingual steps, commands, and hints for a specific lesson ID (e.g. m5-04-flakes-intro).',
      parameters: {
        type: 'object',
        properties: {
          lesson_id: { type: 'string' },
        },
        required: ['lesson_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_learner_context',
      description: 'Read learner profile, completed lessons, active roadmap steps, mastery notes, and active terminal state from SQLite.',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_learner_profile',
      description: 'Save learner preferences (target OS, experience level, goals, name) to SQLite.',
      parameters: {
        type: 'object',
        properties: {
          os_target: { type: 'string', enum: ['nixos', 'macos', 'ubuntu', 'arch', 'fedora', 'wsl'] },
          experience_level: { type: 'string', enum: ['beginner', 'linux_ok', 'intermediate'] },
          goals: { type: 'string' },
          display_name: { type: 'string' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_or_update_roadmap',
      description: 'Create and persist a tailored learning roadmap in SQLite. If steps are omitted, generates a smart roadmap from profile/OS.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          os_target: { type: 'string', enum: ['nixos', 'macos', 'ubuntu', 'arch', 'fedora', 'wsl'] },
          experience_level: { type: 'string', enum: ['beginner', 'linux_ok', 'intermediate'] },
          summary: { type: 'string' },
          steps: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                phase: { type: 'string' },
                title: { type: 'string' },
                rationale: { type: 'string' },
                lesson_id: { type: 'string' },
                resource_url: { type: 'string' },
                resource_title: { type: 'string' },
                command_hint: { type: 'string' },
                est_minutes: { type: 'number' },
              },
              required: ['phase', 'title', 'rationale'],
            },
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_roadmap_step',
      description: 'Update the status or notes of an existing roadmap step in SQLite.',
      parameters: {
        type: 'object',
        properties: {
          step_id: { type: 'string' },
          status: { type: 'string', enum: ['pending', 'in_progress', 'done', 'skipped'] },
          notes: { type: 'string' },
        },
        required: ['step_id', 'status'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'run_virtual_shell',
      description: 'Execute a Linux or Nix command inside the safe in-browser virtual shell (no host access) to verify output or demonstrate an example.',
      parameters: {
        type: 'object',
        properties: {
          command: { type: 'string' },
          scenario: { type: 'string', description: 'Optional scenario preset: animals-dir, linux-ops-lab, linux-incident-lab, nix-bridge-lab, nix-store-lab, nix-flake-lab, nixos-lab, nix-macos-lab, nix-linux-lab' },
        },
        required: ['command'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'render_diagram',
      description: 'Render an editorial SVG diagram in chat following diagram-design rules (max 9 nodes, max 12 edges, max 2 focal nodes).',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          desc: { type: 'string' },
          visualType: { type: 'string', enum: ['architecture', 'flowchart', 'layer-stack', 'dependency', 'steps', 'timeline'] },
          callout: { type: 'string' },
          nodes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                label: { type: 'string' },
                sublabel: { type: 'string' },
                tag: { type: 'string' },
                role: { type: 'string', enum: ['default', 'focal', 'store', 'external', 'input'] },
                zone: { type: 'string' },
              },
              required: ['id', 'label'],
            },
          },
          edges: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                from: { type: 'string' },
                to: { type: 'string' },
                label: { type: 'string' },
                style: { type: 'string', enum: ['solid', 'dashed', 'accent', 'link'] },
              },
              required: ['from', 'to'],
            },
          },
        },
        required: ['title', 'desc', 'visualType', 'nodes', 'edges'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'record_mastery_note',
      description: 'Record a concept the learner has mastered or needs to review in SQLite.',
      parameters: {
        type: 'object',
        properties: {
          topic: { type: 'string' },
          status: { type: 'string', enum: ['learning', 'mastered', 'needs_review'] },
          note: { type: 'string' },
          related_lesson_id: { type: 'string' },
        },
        required: ['topic', 'status', 'note'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'load_skill',
      description: 'Load full instructions for an embedded skill: diagram-design, tech-me, site-curriculum, ste100-clarity, or grill-me.',
      parameters: {
        type: 'object',
        properties: {
          skill_id: { type: 'string', enum: ['diagram-design', 'tech-me', 'site-curriculum', 'ste100-clarity', 'grill-me'] },
        },
        required: ['skill_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'ask_learner_question',
      description:
        'Ask the learner ONE structured interview question with 2-4 clickable choices (for /grill-me roadmap planning). Pauses the turn immediately so the learner can pick a choice or reply.',
      parameters: {
        type: 'object',
        properties: {
          question: { type: 'string', description: 'Single crisp question (<= 22 words).' },
          context: { type: 'string', description: 'Brief 1-sentence reason why this decision matters.' },
          step_hint: { type: 'string', description: 'Progress marker such as "1/4" or "2/4".' },
          recommended_index: { type: 'number', description: '0-based index of the recommended option if options are strings.' },
          allow_free_text: { type: 'boolean' },
          options: {
            type: 'array',
            items: {
              anyOf: [
                { type: 'string' },
                {
                  type: 'object',
                  properties: {
                    label: { type: 'string' },
                    recommended: { type: 'boolean' },
                  },
                  required: ['label'],
                },
              ],
            },
          },
        },
        required: ['question', 'options'],
      },
    },
  },
];

const VALID_VISUAL_TYPES = new Set<DiagramVisualType>([
  'architecture',
  'flowchart',
  'layer-stack',
  'dependency',
  'steps',
  'timeline',
]);

const VALID_ROLES = new Set<DiagramNodeRole>(['default', 'focal', 'store', 'external', 'input']);

export function validateDiagramSpec(raw: Record<string, unknown>): DiagramSpec {
  const title = String(raw.title || 'Technical Architecture Diagram').slice(0, 64);
  const desc = String(raw.desc || title).slice(0, 180);
  const rawType = String(raw.visualType || 'architecture') as DiagramVisualType;
  const visualType: DiagramVisualType = VALID_VISUAL_TYPES.has(rawType) ? rawType : 'architecture';

  const rawNodes = Array.isArray(raw.nodes) ? raw.nodes : [];
  const rawEdges = Array.isArray(raw.edges) ? [...raw.edges] : [];
  let focalCount = 0;
  const nodes: DiagramNodeSpec[] = [];
  const nodeIds = new Set<string>();

  for (let i = 0; i < rawNodes.length; i++) {
    const item = rawNodes[i] as Record<string, unknown>;
    if (!item || typeof item !== 'object') continue;
    const hasLabel = Boolean(typeof item.label === 'string' ? item.label.trim() : item.label);
    const isDisplacedEdge =
      item.type === 'edge' ||
      (!hasLabel && Boolean(item.source || item.from) && Boolean(item.target || item.to));
    if (isDisplacedEdge) {
      rawEdges.push(item);
      continue;
    }
    if (nodes.length >= 9) continue;
    const id = String(item.id || `n${nodes.length + 1}`).trim() || `n${nodes.length + 1}`;
    if (nodeIds.has(id)) continue;
    nodeIds.add(id);

    let role: DiagramNodeRole = VALID_ROLES.has(item.role as DiagramNodeRole)
      ? (item.role as DiagramNodeRole)
      : 'default';
    if (role === 'focal') {
      if (focalCount >= 2) role = 'default';
      else focalCount++;
    }

    nodes.push({
      id,
      label: String(item.label || id).slice(0, 26),
      sublabel: item.sublabel ? String(item.sublabel).slice(0, 32) : undefined,
      tag: item.tag ? String(item.tag).slice(0, 14).toUpperCase() : undefined,
      role,
      zone: item.zone ? String(item.zone).slice(0, 22) : undefined,
    });
  }

  if (nodes.length === 0) {
    nodes.push({ id: 'root', label: 'Linux & Nix Lab', role: 'focal', tag: 'CORE' });
    nodeIds.add('root');
  }

  const edges: DiagramEdgeSpec[] = [];
  for (let i = 0; i < rawEdges.length && edges.length < 12; i++) {
    const edge = rawEdges[i] as Record<string, unknown>;
    if (!edge || typeof edge !== 'object') continue;
    const from = String(edge.from || edge.source || '').trim();
    const to = String(edge.to || edge.target || '').trim();
    if (!nodeIds.has(from) || !nodeIds.has(to) || from === to) continue;
    const style =
      edge.style === 'dashed' || edge.style === 'accent' || edge.style === 'link'
        ? edge.style
        : 'solid';
    edges.push({
      from,
      to,
      label: edge.label ? String(edge.label).slice(0, 18) : undefined,
      style,
    });
  }

  return {
    title,
    desc,
    visualType,
    nodes,
    edges,
    callout: raw.callout ? String(raw.callout).slice(0, 110) : undefined,
  };
}

export function validateQuestionSpec(raw: Record<string, unknown>): LearnerQuestionSpec {
  const question = String(raw.question || 'Which option matches your setup?').trim().slice(0, 180);
  const context = raw.context ? String(raw.context).trim().slice(0, 200) : undefined;
  const stepHint = raw.step_hint ? String(raw.step_hint).trim().slice(0, 24) : undefined;
  const recIdx = typeof raw.recommended_index === 'number' ? raw.recommended_index : 0;

  const rawOpts = Array.isArray(raw.options) ? raw.options : [];
  const parsed: LearnerQuestionOption[] = [];
  for (let i = 0; i < Math.min(rawOpts.length, 5); i++) {
    const item = rawOpts[i];
    if (typeof item === 'string') {
      const label = item.trim().slice(0, 88);
      if (label) parsed.push({ label, recommended: i === recIdx });
    } else if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      const label = String(obj.label || '').trim().slice(0, 88);
      if (label) {
        parsed.push({
          label,
          recommended: typeof obj.recommended === 'boolean' ? obj.recommended : false,
        });
      }
    }
  }

  if (parsed.length === 0) {
    parsed.push(
      { label: 'NixOS / Linux (Flakes + Home Manager)', recommended: true },
      { label: 'macOS (Determinate Nix + nix-darwin)' },
    );
  } else if (!parsed.some((o) => o.recommended)) {
    parsed[0].recommended = true;
  }

  return {
    question,
    context,
    stepHint,
    options: parsed,
    allowFreeText: raw.allow_free_text !== false,
  };
}

export interface ToolExecutionContext {
  callId: string;
  runtime: RuntimeTutorContext;
  db?: Database;
  onDiagram?: (spec: DiagramSpec) => void;
  onQuestion?: (spec: LearnerQuestionSpec) => void;
  onRoadmap?: (roadmapId: string, title: string) => void;
}

export async function executeHarnessTool(
  name: string,
  args: Record<string, unknown>,
  ctx: ToolExecutionContext,
): Promise<ToolResultRecord> {
  const { callId, runtime, db } = ctx;

  try {
    switch (name) {
      case 'get_sitemap': {
        const sitemap = buildSitemapText();
        return {
          id: callId,
          name,
          ok: true,
          summary: `${MODULES.length} modules, ${LESSON_INDEX.length} lessons, ${QUIZ_INDEX.length} quizzes`,
          data: { sitemap },
        };
      }

      case 'search_knowledge': {
        const query = String(args.query ?? '');
        const kind = args.kind ? String(args.kind) : 'all';
        const limit = typeof args.limit === 'number' ? Math.min(20, Math.max(1, args.limit)) : 10;
        const hits = await searchKnowledgeSql(query, kind, limit, db);
        return {
          id: callId,
          name,
          ok: true,
          summary: `Found ${hits.length} SQLite matches for "${query}"`,
          data: hits.map((h) => ({
            id: h.id,
            kind: h.kind,
            title: runtime.locale === 'vi' ? h.titleVi : h.titleEn,
            summary: runtime.locale === 'vi' ? h.summaryVi : h.summaryEn,
            routeOrUrl: h.routeOrUrl,
          })),
        };
      }

      case 'get_lesson_detail': {
        const lid = String(args.lesson_id ?? runtime.activeLessonId);
        const lesson = await loadLesson(lid);
        if (!lesson) {
          return {
            id: callId,
            name,
            ok: false,
            summary: `Lesson '${lid}' not found`,
          };
        }
        return {
          id: callId,
          name,
          ok: true,
          summary: `Loaded ${lesson.id} (${lesson.steps.length} steps)`,
          data: {
            id: lesson.id,
            title: lesson.title[runtime.locale],
            commands: lesson.commands,
            scenario: lesson.scenario,
            steps: lesson.steps.map((s) => ({
              id: s.id,
              title: s.title[runtime.locale],
              narrative: s.narrative[runtime.locale],
              suggestedCmd: s.task?.suggestedCmd ?? null,
            })),
          },
        };
      }

      case 'get_learner_context': {
        const [profile, activeRoadmap, notes] = await Promise.all([
          getLearnerProfile(db),
          getActiveRoadmap(db),
          listMasteryNotes(db),
        ]);
        return {
          id: callId,
          name,
          ok: true,
          summary: `OS=${profile.osTarget}, completed=${runtime.completedLessons.length}/${LESSON_INDEX.length}`,
          data: {
            profile,
            activeLessonId: runtime.activeLessonId,
            activeStepIndex: runtime.activeStepIndex,
            completedLessonsCount: runtime.completedLessons.length,
            completedLessons: runtime.completedLessons.slice(-12),
            quizScores: runtime.quizScores,
            cwd: runtime.cwd,
            activeRoadmap: activeRoadmap
              ? {
                  id: activeRoadmap.roadmap.id,
                  title: activeRoadmap.roadmap.title,
                  steps: activeRoadmap.steps.map((s) => ({
                    id: s.id,
                    position: s.position,
                    phase: s.phase,
                    title: s.title,
                    status: s.status,
                    lessonId: s.lessonId,
                  })),
                }
              : null,
            masteryNotes: notes.slice(0, 10),
          },
        };
      }

      case 'update_learner_profile': {
        const patch: Parameters<typeof saveLearnerProfile>[0] = {};
        if (typeof args.os_target === 'string') patch.osTarget = args.os_target as OsTarget;
        if (typeof args.experience_level === 'string') {
          patch.experienceLevel = args.experience_level as ExperienceLevel;
        }
        if (typeof args.goals === 'string') patch.goals = args.goals;
        if (typeof args.display_name === 'string') patch.displayName = args.display_name;
        const saved = await saveLearnerProfile(patch, db);
        return {
          id: callId,
          name,
          ok: true,
          summary: `Updated profile (${saved.osTarget}, ${saved.experienceLevel})`,
          data: saved,
        };
      }

      case 'create_or_update_roadmap': {
        const profile = await getLearnerProfile(db);
        const osTarget = (typeof args.os_target === 'string' ? args.os_target : profile.osTarget) as OsTarget;
        const experienceLevel = (
          typeof args.experience_level === 'string' ? args.experience_level : profile.experienceLevel
        ) as ExperienceLevel;

        let saved;
        const rawSteps = Array.isArray(args.steps) ? args.steps : [];
        if (rawSteps.length > 0) {
          const validIds = new Set(LESSON_INDEX.map((l) => l.id));
          const steps = rawSteps.slice(0, 14).map((s) => {
            const obj = s as Record<string, unknown>;
            const lid = typeof obj.lesson_id === 'string' && validIds.has(obj.lesson_id) ? obj.lesson_id : null;
            return {
              phase: String(obj.phase || 'Core'),
              title: String(obj.title || 'Learning Step'),
              rationale: String(obj.rationale || ''),
              lessonId: lid,
              resourceUrl: typeof obj.resource_url === 'string' && obj.resource_url.startsWith('http') ? obj.resource_url : null,
              resourceTitle: typeof obj.resource_title === 'string' ? obj.resource_title : null,
              commandHint: typeof obj.command_hint === 'string' ? obj.command_hint : null,
              estMinutes: typeof obj.est_minutes === 'number' ? obj.est_minutes : 20,
              status: (lid && runtime.completedLessons.includes(lid) ? 'done' : 'pending') as RoadmapStepStatus,
              notes: '',
            };
          });
          saved = await saveRoadmap(
            {
              title: String(args.title || `${osTarget.toUpperCase()} Custom Roadmap`),
              osTarget,
              experienceLevel,
              summary: String(args.summary || 'AI-tailored learning roadmap persisted to SQLite.'),
              steps,
            },
            db,
          );
        } else {
          const generated = generateSmartRoadmap({
            osTarget,
            experienceLevel,
            goals: profile.goals,
            completedLessons: runtime.completedLessons,
            locale: runtime.locale,
          });
          if (typeof args.title === 'string' && args.title.trim()) {
            generated.title = args.title.trim();
          }
          if (typeof args.summary === 'string' && args.summary.trim()) {
            generated.summary = args.summary.trim();
          }
          saved = await saveRoadmap(generated, db);
        }

        ctx.onRoadmap?.(saved.roadmap.id, saved.roadmap.title);
        runtime.onRoadmapUpdated?.();
        return {
          id: callId,
          name,
          ok: true,
          summary: `Saved roadmap "${saved.roadmap.title}" (${saved.steps.length} steps)`,
          data: { roadmapId: saved.roadmap.id, title: saved.roadmap.title, stepCount: saved.steps.length },
        };
      }

      case 'update_roadmap_step': {
        const stepId = String(args.step_id ?? '');
        const status = (args.status ?? 'done') as RoadmapStepStatus;
        const notes = typeof args.notes === 'string' ? args.notes : undefined;
        const ok = await updateRoadmapStepStatus(stepId, status, notes, db);
        if (ok) {
          runtime.onRoadmapUpdated?.();
        }
        return {
          id: callId,
          name,
          ok,
          summary: ok ? `Step ${stepId} -> ${status}` : `Step ${stepId} not found`,
        };
      }

      case 'run_virtual_shell': {
        const cmd = String(args.command ?? '').trim();
        if (!cmd) {
          return { id: callId, name, ok: false, summary: 'Empty command' };
        }
        if (runtime.onRunTerminalCommand && !args.scenario) {
          const res = runtime.onRunTerminalCommand(cmd);
          return {
            id: callId,
            name,
            ok: !res.error,
            summary: res.error ? `Error: ${res.error}` : `Ran "${cmd}" in active terminal`,
            data: res,
          };
        }
        const scenario = typeof args.scenario === 'string' ? args.scenario : 'nix-flake-lab';
        const st = createScenario(scenario);
        const res = runShellCommand(st, cmd);
        return {
          id: callId,
          name,
          ok: !res.error,
          summary: res.error ? `Error: ${res.error}` : `Ran "${cmd}" in virtual ${scenario}`,
          data: { output: res.output, error: res.error, cwd: res.nextState.cwd, action: res.action.type },
        };
      }

      case 'render_diagram': {
        const spec = validateDiagramSpec(args);
        ctx.onDiagram?.(spec);
        return {
          id: callId,
          name,
          ok: true,
          summary: `Rendered ${spec.visualType} diagram (${spec.nodes.length} nodes, ${spec.edges.length} edges)`,
          data: spec,
        };
      }

      case 'record_mastery_note': {
        const rec = await addMasteryNote(
          {
            topic: String(args.topic ?? 'Concept'),
            status: (args.status ?? 'learning') as 'learning' | 'mastered' | 'needs_review',
            note: String(args.note ?? ''),
            relatedLessonId: typeof args.related_lesson_id === 'string' ? args.related_lesson_id : null,
          },
          db,
        );
        return {
          id: callId,
          name,
          ok: true,
          summary: `Saved mastery note "${rec.topic}" (${rec.status})`,
          data: rec,
        };
      }

      case 'load_skill': {
        const sid = String(args.skill_id ?? '');
        const skill = getSkillById(sid);
        if (!skill) {
          return { id: callId, name, ok: false, summary: `Unknown skill '${sid}'` };
        }
        return {
          id: callId,
          name,
          ok: true,
          summary: `Loaded full guide for ${skill.name}`,
          data: { guide: skill.fullGuide },
        };
      }

      case 'ask_learner_question': {
        const qSpec = validateQuestionSpec(args);
        ctx.onQuestion?.(qSpec);
        return {
          id: callId,
          name,
          ok: true,
          summary: `Asked learner: "${qSpec.question}"`,
          data: qSpec,
        };
      }

      default:
        return {
          id: callId,
          name,
          ok: false,
          summary: `Unknown tool '${name}'`,
        };
    }
  } catch (err) {
    return {
      id: callId,
      name,
      ok: false,
      summary: err instanceof Error ? err.message : String(err),
    };
  }
}
