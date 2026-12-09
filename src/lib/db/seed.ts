import type { Database } from 'sql.js';
import { LESSON_INDEX, MODULES, QUIZ_INDEX } from '../curriculum/meta';
import { getDatabase } from './sqlite';
import { seedKnowledgeIndex, type KnowledgeIndexRecord } from './repository';

let seededSingleton = false;

export async function buildKnowledgeRecords(): Promise<KnowledgeIndexRecord[]> {
  const [{ CHEATSHEET_ENTRIES }, { NIX_RESOURCES, PLATFORM_MATRIX }, { LINUX_RESOURCES }] = await Promise.all([
    import('../curriculum/cheatsheet'),
    import('../curriculum/nixResources'),
    import('../curriculum/linuxResources'),
  ]);

  const records: KnowledgeIndexRecord[] = [];

  for (const lesson of LESSON_INDEX) {
    const mod = MODULES.find((m) => m.id === lesson.moduleId);
    records.push({
      id: `lesson:${lesson.id}`,
      kind: 'lesson',
      moduleId: lesson.moduleId,
      titleEn: lesson.title.en,
      titleVi: lesson.title.vi,
      summaryEn: `${mod?.title.en ?? ''} — commands: ${lesson.commands.join(', ')}`,
      summaryVi: `${mod?.title.vi ?? ''} — lệnh: ${lesson.commands.join(', ')}`,
      tags: `${lesson.commands.join(' ')} module${lesson.moduleId} ${mod?.track ?? ''}`,
      routeOrUrl: `#/lesson/${lesson.id}/1`,
    });
  }

  for (const quiz of QUIZ_INDEX) {
    records.push({
      id: `quiz:${quiz.id}`,
      kind: 'quiz',
      moduleId: quiz.moduleId,
      titleEn: quiz.title.en,
      titleVi: quiz.title.vi,
      summaryEn: `Module ${quiz.moduleId} interactive knowledge quiz`,
      summaryVi: `Bài kiểm tra kiến thức Module ${quiz.moduleId}`,
      tags: `quiz module${quiz.moduleId}`,
      routeOrUrl: `#/quiz/${quiz.id}`,
    });
  }

  for (const entry of CHEATSHEET_ENTRIES) {
    records.push({
      id: `cs:${entry.id}`,
      kind: entry.kind,
      moduleId: entry.moduleId,
      titleEn: `${entry.symbol} (${entry.syntax})`,
      titleVi: `${entry.symbol} (${entry.syntax})`,
      summaryEn: entry.summary.en,
      summaryVi: entry.summary.vi,
      tags: `${entry.symbol} ${entry.track} ${entry.example}`,
      routeOrUrl: `#/lesson/${entry.lessonId}/1`,
    });
  }

  for (const res of NIX_RESOURCES) {
    records.push({
      id: `res:${res.id}`,
      kind: 'resource',
      moduleId: 5,
      titleEn: res.title,
      titleVi: res.title,
      summaryEn: `${res.summary.en} ${res.whyItMatters.en}`,
      summaryVi: `${res.summary.vi} ${res.whyItMatters.vi}`,
      tags: `${res.category} ${res.level} ${res.platforms.join(' ')}`,
      routeOrUrl: res.url,
    });
  }

  for (const lres of LINUX_RESOURCES) {
    records.push({
      id: `lres:${lres.id}`,
      kind: 'resource',
      moduleId: 7,
      titleEn: lres.title,
      titleVi: lres.title,
      summaryEn: `${lres.summary.en} ${lres.whyItMatters.en}`,
      summaryVi: `${lres.summary.vi} ${lres.whyItMatters.vi}`,
      tags: `linux ${lres.category} ${lres.level} ${lres.format}`,
      routeOrUrl: lres.url,
    });
  }

  for (const plat of PLATFORM_MATRIX) {
    records.push({
      id: `plat:${plat.id}`,
      kind: 'platform',
      moduleId: 6,
      titleEn: `Nix on ${plat.name}: ${plat.stack}`,
      titleVi: `Nix trên ${plat.name}: ${plat.stack}`,
      summaryEn: `${plat.caveat.en} Install: ${plat.installCmd}`,
      summaryVi: `${plat.caveat.vi} Cài đặt: ${plat.installCmd}`,
      tags: `${plat.id} ${plat.installer} ${plat.stack}`,
      routeOrUrl: `#/lesson/${plat.recommendedLessonId}/1`,
    });
  }

  return records;
}

export async function ensureKnowledgeSeeded(customDb?: Database): Promise<void> {
  if (!customDb && seededSingleton) return;
  const db = customDb ?? (await getDatabase());
  const records = await buildKnowledgeRecords();
  await seedKnowledgeIndex(records, db);
  if (!customDb) seededSingleton = true;
}
