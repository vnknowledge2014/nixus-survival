import type { LessonMeta } from './meta';
import type { LessonBridgeIntro, LessonDef, ModuleMeta } from './types';

export function buildLessonBridge(
  lesson: LessonDef,
  prevLesson: LessonMeta | undefined,
  modMeta: ModuleMeta,
): LessonBridgeIntro {
  if (lesson.bridgeIntro) {
    return lesson.bridgeIntro;
  }

  const cmdPreview = lesson.commands.slice(0, 4).join(', ');
  const prevTitleEn = prevLesson?.title.en ?? modMeta.title.en;
  const prevTitleVi = prevLesson?.title.vi ?? modMeta.title.vi;

  return {
    fromPrev: prevLesson
      ? {
          en: `Building directly on "${prevTitleEn}", this lesson takes you into ${lesson.title.en.toLowerCase()} with ${cmdPreview || 'hands-on terminal commands'}.`,
          vi: `Nối tiếp ngay sau bài "${prevTitleVi}", bài này giúp bạn thực hành ${lesson.title.vi.toLowerCase()} qua ${cmdPreview || 'chuỗi lệnh tương tác'}.`,
        }
      : {
          en: `Opening module ${modMeta.code} (${modMeta.title.en}): step into ${lesson.title.en} through live commands (${cmdPreview}).`,
          vi: `Mở đầu ${modMeta.code} (${modMeta.title.vi}): làm quen ${lesson.title.vi} bằng các lệnh thực hành (${cmdPreview}).`,
        },
    realWorldWhy: {
      en: `Core skills in ${cmdPreview || modMeta.title.en} appear daily when inspecting Linux hosts, debugging scripts, or managing reproducible Nix environments.`,
      vi: `Kỹ năng sử dụng ${cmdPreview || modMeta.title.vi} giúp bạn kiểm soát server Linux, gỡ lỗi nhanh và làm chủ hệ thống tái lập.`,
    },
    concepts: lesson.commands.slice(0, 4),
  };
}
