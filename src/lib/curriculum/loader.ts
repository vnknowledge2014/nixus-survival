import { MODULE_1_LESSONS, QUIZ_1 } from './module1';
import type { LessonDef, QuizDef } from './types';

const lessonCache = new Map<string, LessonDef>();
const quizCache = new Map<string, QuizDef>();

for (const lesson of MODULE_1_LESSONS) lessonCache.set(lesson.id, lesson);
quizCache.set(QUIZ_1.id, QUIZ_1);

export function getCachedLesson(id: string): LessonDef | undefined {
  return lessonCache.get(id);
}

export function getCachedQuiz(id: string): QuizDef | undefined {
  return quizCache.get(id);
}

export async function loadLesson(id: string): Promise<LessonDef | undefined> {
  const existing = lessonCache.get(id);
  if (existing) return existing;

  if (id.startsWith('m2-')) {
    const mod = await import('./module2');
    for (const l of mod.MODULE_2_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_2.id, mod.QUIZ_2);
  } else if (id.startsWith('m3-')) {
    const mod = await import('./module3');
    for (const l of mod.MODULE_3_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_3.id, mod.QUIZ_3);
  } else if (id.startsWith('m4-')) {
    const mod = await import('./module4');
    for (const l of mod.MODULE_4_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_4.id, mod.QUIZ_4);
  } else if (id.startsWith('m5-')) {
    const mod = await import('./module5');
    for (const l of mod.MODULE_5_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_5.id, mod.QUIZ_5);
  } else if (id.startsWith('m6-')) {
    const mod = await import('./module6');
    for (const l of mod.MODULE_6_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_6.id, mod.QUIZ_6);
  } else if (id.startsWith('m7-')) {
    const mod = await import('./module7');
    for (const l of mod.MODULE_7_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_7.id, mod.QUIZ_7);
  } else if (id.startsWith('m8-')) {
    const mod = await import('./module8');
    for (const l of mod.MODULE_8_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_8.id, mod.QUIZ_8);
  } else if (id.startsWith('m9-')) {
    const mod = await import('./module9');
    for (const l of mod.MODULE_9_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_9.id, mod.QUIZ_9);
  } else if (id.startsWith('m10-')) {
    const mod = await import('./module10');
    for (const l of mod.MODULE_10_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_10.id, mod.QUIZ_10);
  }

  return lessonCache.get(id);
}

export async function loadQuiz(id: string): Promise<QuizDef | undefined> {
  const existing = quizCache.get(id);
  if (existing) return existing;

  if (id === 'quiz-2') {
    const mod = await import('./module2');
    for (const l of mod.MODULE_2_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_2.id, mod.QUIZ_2);
  } else if (id === 'quiz-3') {
    const mod = await import('./module3');
    for (const l of mod.MODULE_3_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_3.id, mod.QUIZ_3);
  } else if (id === 'quiz-4') {
    const mod = await import('./module4');
    for (const l of mod.MODULE_4_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_4.id, mod.QUIZ_4);
  } else if (id === 'quiz-5') {
    const mod = await import('./module5');
    for (const l of mod.MODULE_5_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_5.id, mod.QUIZ_5);
  } else if (id === 'quiz-6') {
    const mod = await import('./module6');
    for (const l of mod.MODULE_6_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_6.id, mod.QUIZ_6);
  } else if (id === 'quiz-7') {
    const mod = await import('./module7');
    for (const l of mod.MODULE_7_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_7.id, mod.QUIZ_7);
  } else if (id === 'quiz-8') {
    const mod = await import('./module8');
    for (const l of mod.MODULE_8_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_8.id, mod.QUIZ_8);
  } else if (id === 'quiz-9') {
    const mod = await import('./module9');
    for (const l of mod.MODULE_9_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_9.id, mod.QUIZ_9);
  } else if (id === 'quiz-10') {
    const mod = await import('./module10');
    for (const l of mod.MODULE_10_LESSONS) lessonCache.set(l.id, l);
    quizCache.set(mod.QUIZ_10.id, mod.QUIZ_10);
  }

  return quizCache.get(id);
}

export async function preloadAllCurriculum(): Promise<void> {
  await Promise.all([
    import('./module2'),
    import('./module3'),
    import('./module4'),
    import('./module5'),
    import('./module6'),
    import('./module7'),
    import('./module8'),
    import('./module9'),
    import('./module10'),
  ]).then(([m2, m3, m4, m5, m6, m7, m8, m9, m10]) => {
    for (const l of [
      ...m2.MODULE_2_LESSONS,
      ...m3.MODULE_3_LESSONS,
      ...m4.MODULE_4_LESSONS,
      ...m5.MODULE_5_LESSONS,
      ...m6.MODULE_6_LESSONS,
      ...m7.MODULE_7_LESSONS,
      ...m8.MODULE_8_LESSONS,
      ...m9.MODULE_9_LESSONS,
      ...m10.MODULE_10_LESSONS,
    ]) {
      lessonCache.set(l.id, l);
    }
    quizCache.set(m2.QUIZ_2.id, m2.QUIZ_2);
    quizCache.set(m3.QUIZ_3.id, m3.QUIZ_3);
    quizCache.set(m4.QUIZ_4.id, m4.QUIZ_4);
    quizCache.set(m5.QUIZ_5.id, m5.QUIZ_5);
    quizCache.set(m6.QUIZ_6.id, m6.QUIZ_6);
    quizCache.set(m7.QUIZ_7.id, m7.QUIZ_7);
    quizCache.set(m8.QUIZ_8.id, m8.QUIZ_8);
    quizCache.set(m9.QUIZ_9.id, m9.QUIZ_9);
    quizCache.set(m10.QUIZ_10.id, m10.QUIZ_10);
  });
}
