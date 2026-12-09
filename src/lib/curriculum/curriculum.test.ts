import { describe, expect, it } from 'vitest';
import { runShellCommand } from '../linux/shell';
import { createScenario } from '../linux/zooPreset';
import { CHEATSHEET_ENTRIES } from './cheatsheet';
import { buildLessonBridge } from './lessonTransitions';
import { LESSON_INDEX, MODULES, QUIZ_INDEX } from './meta';
import { LINUX_LEARNING_STAGES, LINUX_RESOURCES } from './linuxResources';
import { MODULE_1_LESSONS, QUIZ_1 } from './module1';
import { MODULE_2_LESSONS, QUIZ_2 } from './module2';
import { MODULE_3_LESSONS, QUIZ_3 } from './module3';
import { MODULE_4_LESSONS, QUIZ_4 } from './module4';
import { MODULE_5_LESSONS, QUIZ_5 } from './module5';
import { MODULE_6_LESSONS, QUIZ_6 } from './module6';
import { MODULE_7_LESSONS, QUIZ_7 } from './module7';
import { MODULE_8_LESSONS, QUIZ_8 } from './module8';
import { MODULE_9_LESSONS, QUIZ_9 } from './module9';
import { MODULE_10_LESSONS, QUIZ_10 } from './module10';
import { ANTI_BURNOUT_RULES, LEARNING_STAGES, NIX_RESOURCES, PLATFORM_MATRIX } from './nixResources';

const ALL_LESSONS = [
  ...MODULE_1_LESSONS,
  ...MODULE_2_LESSONS,
  ...MODULE_3_LESSONS,
  ...MODULE_4_LESSONS,
  ...MODULE_7_LESSONS,
  ...MODULE_8_LESSONS,
  ...MODULE_9_LESSONS,
  ...MODULE_5_LESSONS,
  ...MODULE_6_LESSONS,
  ...MODULE_10_LESSONS,
];

const ALL_QUIZZES = [
  QUIZ_1,
  QUIZ_2,
  QUIZ_3,
  QUIZ_4,
  QUIZ_7,
  QUIZ_8,
  QUIZ_9,
  QUIZ_5,
  QUIZ_6,
  QUIZ_10,
];

describe('Bilingual Curriculum Completeness & Task Verification', () => {
  it('covers all 82 lessons and 10 quizzes indexed in metadata', () => {
    expect(MODULES).toHaveLength(10);
    expect(ALL_LESSONS).toHaveLength(82);
    expect(ALL_QUIZZES).toHaveLength(10);
    expect(LESSON_INDEX.map((l) => l.id)).toEqual(ALL_LESSONS.map((l) => l.id));
    expect(QUIZ_INDEX.map((q) => q.id)).toEqual(ALL_QUIZZES.map((q) => q.id));

    const moduleLessonCount = MODULES.reduce((acc, m) => acc + m.lessonIds.length, 0);
    expect(moduleLessonCount).toBe(82);
    expect(CHEATSHEET_ENTRIES.length).toBeGreaterThanOrEqual(90);
    expect(NIX_RESOURCES.length).toBeGreaterThanOrEqual(40);
    expect(LINUX_RESOURCES.length).toBe(28);
    expect(PLATFORM_MATRIX).toHaveLength(6);
    expect(LEARNING_STAGES).toHaveLength(7);
    expect(LINUX_LEARNING_STAGES).toHaveLength(7);
    expect(ANTI_BURNOUT_RULES).toHaveLength(5);
  });

  it('has complete non-empty English and Vietnamese copy across every lesson, quiz, cheatsheet, and resource', () => {
    for (const lesson of ALL_LESSONS) {
      expect(lesson.title.en.trim().length).toBeGreaterThan(0);
      expect(lesson.title.vi.trim().length).toBeGreaterThan(0);
      expect(lesson.shortTitle.en.trim().length).toBeGreaterThan(0);
      expect(lesson.shortTitle.vi.trim().length).toBeGreaterThan(0);
      expect(lesson.steps.length).toBeGreaterThanOrEqual(3);

      for (const step of lesson.steps) {
        expect(step.title.en.trim().length).toBeGreaterThan(0);
        expect(step.title.vi.trim().length).toBeGreaterThan(0);
        expect(step.badge.en.trim().length).toBeGreaterThan(0);
        expect(step.badge.vi.trim().length).toBeGreaterThan(0);
        expect(step.narrative.en.trim().length).toBeGreaterThan(0);
        expect(step.narrative.vi.trim().length).toBeGreaterThan(0);
        if (step.notice) {
          expect(step.notice.en.trim().length).toBeGreaterThan(0);
          expect(step.notice.vi.trim().length).toBeGreaterThan(0);
        }
        if (step.codeWalkthrough) {
          expect(step.codeWalkthrough.title.en.trim().length).toBeGreaterThan(0);
          expect(step.codeWalkthrough.title.vi.trim().length).toBeGreaterThan(0);
          expect(step.codeWalkthrough.lines.length).toBeGreaterThan(0);
          for (const line of step.codeWalkthrough.lines) {
            expect(line.note.en.trim().length).toBeGreaterThan(0);
            expect(line.note.vi.trim().length).toBeGreaterThan(0);
          }
        }
        if (step.nixEvalExercise) {
          expect(step.nixEvalExercise.label.en.trim().length).toBeGreaterThan(0);
          expect(step.nixEvalExercise.label.vi.trim().length).toBeGreaterThan(0);
          expect(step.nixEvalExercise.initialCode.trim().length).toBeGreaterThan(0);
        }
        if (step.task) {
          expect(step.task.prompt.en.trim().length).toBeGreaterThan(0);
          expect(step.task.prompt.vi.trim().length).toBeGreaterThan(0);
          expect(step.task.suggestedCmd.trim().length).toBeGreaterThan(0);
        }
      }

      const modMeta = MODULES.find((m) => m.id === lesson.moduleId)!;
      const idx = LESSON_INDEX.findIndex((l) => l.id === lesson.id);
      const bridge = buildLessonBridge(lesson, idx > 0 ? LESSON_INDEX[idx - 1] : undefined, modMeta);
      expect(bridge.fromPrev.en.trim().length).toBeGreaterThan(0);
      expect(bridge.fromPrev.vi.trim().length).toBeGreaterThan(0);
      expect(bridge.realWorldWhy.en.trim().length).toBeGreaterThan(0);
      expect(bridge.realWorldWhy.vi.trim().length).toBeGreaterThan(0);
    }

    for (const quiz of ALL_QUIZZES) {
      expect(quiz.title.en.trim().length).toBeGreaterThan(0);
      expect(quiz.title.vi.trim().length).toBeGreaterThan(0);
      expect(quiz.questions.length).toBeGreaterThanOrEqual(5);
      for (const q of quiz.questions) {
        expect(q.prompt.en.trim().length).toBeGreaterThan(0);
        expect(q.prompt.vi.trim().length).toBeGreaterThan(0);
        expect(q.explanation.en.trim().length).toBeGreaterThan(0);
        expect(q.explanation.vi.trim().length).toBeGreaterThan(0);
      }
    }

    for (const entry of CHEATSHEET_ENTRIES) {
      expect(entry.summary.en.trim().length).toBeGreaterThan(0);
      expect(entry.summary.vi.trim().length).toBeGreaterThan(0);
      expect(ALL_LESSONS.some((l) => l.id === entry.lessonId)).toBe(true);
    }

    for (const res of [...NIX_RESOURCES, ...LINUX_RESOURCES]) {
      expect(res.url.startsWith('https://')).toBe(true);
      expect(res.summary.en.trim().length).toBeGreaterThan(0);
      expect(res.summary.vi.trim().length).toBeGreaterThan(0);
      expect(res.whyItMatters.en.trim().length).toBeGreaterThan(0);
      expect(res.whyItMatters.vi.trim().length).toBeGreaterThan(0);
    }

    for (const stage of [...LEARNING_STAGES, ...LINUX_LEARNING_STAGES]) {
      expect(stage.title.en.trim().length).toBeGreaterThan(0);
      expect(stage.title.vi.trim().length).toBeGreaterThan(0);
      expect(stage.goal.en.trim().length).toBeGreaterThan(0);
      expect(stage.goal.vi.trim().length).toBeGreaterThan(0);
      expect(stage.checkpoint.en.trim().length).toBeGreaterThan(0);
      expect(stage.checkpoint.vi.trim().length).toBeGreaterThan(0);
      expect(ALL_LESSONS.some((l) => l.id === stage.lessonId)).toBe(true);
    }

    for (const rule of ANTI_BURNOUT_RULES) {
      expect(rule.en.trim().length).toBeGreaterThan(0);
      expect(rule.vi.trim().length).toBeGreaterThan(0);
    }
  });

  it.each(ALL_LESSONS)('executes every interactive step of $id cleanly via suggestedCmd', (lesson) => {
    let curState = createScenario(lesson.scenario);

    for (const step of lesson.steps) {
      if (!step.task) continue;
      const prevState = curState;
      const result = runShellCommand(prevState, step.task.suggestedCmd);
      const passed = step.task.validate({
        rawCommand: step.task.suggestedCmd,
        prevState,
        result,
      });

      expect(
        passed,
        `Step ${step.id} failed validation for "${step.task.suggestedCmd}" (error: ${result.error})`,
      ).toBe(true);
      curState = result.nextState;
    }
  });

  it('validates all quiz example answers against acceptedPatterns', () => {
    for (const quiz of ALL_QUIZZES) {
      for (const q of quiz.questions) {
        if (q.kind === 'input') {
          const matched = q.acceptedPatterns.some((pat) =>
            new RegExp(pat).test(q.exampleAnswer.trim()),
          );
          expect(matched, `Quiz question ${q.id} exampleAnswer failed regex`).toBe(true);
        } else {
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThan(q.options.length);
        }
      }
    }
  });
});
