import { getLessonMeta, getQuizMeta, LESSON_INDEX, MODULES, QUIZ_INDEX } from '../curriculum/meta';
import type { BilingualText } from '../curriculum/types';
import type { RoadmapStepRecord, RoadmapStepStatus, RoadmapWithSteps } from '../db/repository';
import { getResolvedScheme, initThemeSync, toggleColorScheme, type ResolvedScheme } from './theme';

export type Locale = 'vi' | 'en';
export type AppTab = 'learn' | 'roadmap' | 'ecosystem' | 'sandbox' | 'cheatsheet' | 'progress';
export type SidebarMode = 'roadmap' | 'catalog';

const LOCALE_KEY = 'linux-lab-locale';
const PROGRESS_KEY = 'linux-lab-progress-v1';
const ACTIVE_ROADMAP_KEY = 'linux-lab-active-roadmap-v1';
const SIDEBAR_MODE_KEY = 'linux-lab-sidebar-mode-v1';

interface SavedProgress {
  completedSteps: Record<string, number[]>;
  completedLessons: string[];
  quizScores: Record<string, { score: number; total: number }>;
}

function loadSavedLocale(): Locale {
  try {
    const val = localStorage.getItem(LOCALE_KEY);
    if (val === 'en' || val === 'vi') return val;
  } catch {
    // ignore
  }
  return 'vi';
}

function loadSavedProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      return {
        completedSteps: parsed.completedSteps ?? {},
        completedLessons: parsed.completedLessons ?? [],
        quizScores: parsed.quizScores ?? {},
      };
    }
  } catch {
    // ignore
  }
  return { completedSteps: {}, completedLessons: [], quizScores: {} };
}

function loadSavedRoadmap(): RoadmapWithSteps | null {
  try {
    const raw = localStorage.getItem(ACTIVE_ROADMAP_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RoadmapWithSteps;
      if (parsed?.roadmap?.id && Array.isArray(parsed.steps)) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function loadSavedSidebarMode(hasRoadmap: boolean): SidebarMode {
  if (!hasRoadmap) return 'catalog';
  try {
    const val = localStorage.getItem(SIDEBAR_MODE_KEY);
    if (val === 'catalog' || val === 'roadmap') return val;
  } catch {
    // ignore
  }
  return 'roadmap';
}

class AppStore {
  locale = $state<Locale>(typeof window !== 'undefined' ? loadSavedLocale() : 'vi');
  theme = $state<ResolvedScheme>(typeof window !== 'undefined' ? getResolvedScheme() : 'light');
  activeTab = $state<AppTab>('learn');
  activeLessonId = $state<string>('m1-00a-what-is-linux');
  previousLessonId = $state<string | null>(null);
  introVisible = $state<boolean>(false);
  activeQuizId = $state<string | null>(null);
  activeStepIndex = $state<number>(0);

  completedSteps = $state<Record<string, number[]>>({});
  completedLessons = $state<string[]>([]);
  quizScores = $state<Record<string, { score: number; total: number }>>({});
  activeRoadmap = $state<RoadmapWithSteps | null>(null);
  sidebarMode = $state<SidebarMode>('catalog');

  expandedModules = $state<Record<number, boolean>>({
    1: true,
    2: false,
    3: false,
    4: false,
    7: false,
    8: false,
    9: false,
    5: false,
    6: false,
    10: false,
  });
  sidebarOpen = $state<boolean>(false);
  searchOpen = $state<boolean>(false);
  aiTutorOpen = $state<boolean>(false);
  aiTutorDraftPrompt = $state<string>('');
  roadmapVersion = $state<number>(0);
  sqliteSessionLoaded = $state<boolean>(false);
  announcement = $state<string>('');
  sandboxPrefillCmd = $state<string>('');

  private cleanupTheme: (() => void) | null = null;
  private initialized = false;

  init() {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    const saved = loadSavedProgress();
    this.completedSteps = saved.completedSteps;
    this.completedLessons = saved.completedLessons;
    this.quizScores = saved.quizScores;

    const savedRm = loadSavedRoadmap();
    this.activeRoadmap = savedRm;
    this.sidebarMode = loadSavedSidebarMode(savedRm !== null);

    this.theme = getResolvedScheme();
    this.cleanupTheme = initThemeSync((resolved) => {
      this.theme = resolved;
    });

    this.applyHash(window.location.hash);
    window.addEventListener('hashchange', this.onHashChange);
    this.syncDocumentMeta();
  }

  destroy() {
    this.cleanupTheme?.();
    if (typeof window !== 'undefined') {
      window.removeEventListener('hashchange', this.onHashChange);
    }
  }

  private onHashChange = () => {
    this.applyHash(window.location.hash, true);
  };

  private applyHash(hash: string, fromNavigation = false) {
    const clean = hash.replace(/^#\/?/, '');
    if (!clean) {
      this.syncDocumentMeta();
      return;
    }
    const parts = clean.split('/');
    if (parts[0] === 'roadmap') {
      this.activeTab = 'roadmap';
      this.activeQuizId = null;
    } else if (parts[0] === 'ecosystem') {
      this.activeTab = 'ecosystem';
      this.activeQuizId = null;
    } else if (parts[0] === 'sandbox') {
      this.activeTab = 'sandbox';
      this.activeQuizId = null;
    } else if (parts[0] === 'cheatsheet') {
      this.activeTab = 'cheatsheet';
      this.activeQuizId = null;
    } else if (parts[0] === 'progress') {
      this.activeTab = 'progress';
      this.activeQuizId = null;
    } else if (parts[0] === 'quiz' && parts[1] && getQuizMeta(parts[1])) {
      this.activeTab = 'learn';
      this.activeQuizId = parts[1];
      const qm = getQuizMeta(parts[1])!;
      this.expandedModules[qm.moduleId] = true;
    } else if (parts[0] === 'lesson' && parts[1] && getLessonMeta(parts[1])) {
      if (fromNavigation && parts[1] !== this.activeLessonId) {
        this.previousLessonId = this.activeLessonId;
        this.introVisible = true;
      }
      this.activeTab = 'learn';
      this.activeQuizId = null;
      this.activeLessonId = parts[1];
      const stepNum = Number(parts[2] ?? '1');
      this.activeStepIndex = Number.isFinite(stepNum) && stepNum >= 1 ? stepNum - 1 : 0;
      const lm = getLessonMeta(parts[1])!;
      this.expandedModules[lm.moduleId] = true;
    }
    this.syncDocumentMeta();
  }

  private writeHash(hash: string) {
    if (typeof window === 'undefined') return;
    if (window.location.hash !== hash) {
      window.history.replaceState(null, '', hash);
    }
  }

  private syncDocumentMeta() {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = this.locale;

    let pageTitle = 'Linux & Nix Lab';
    if (this.activeTab === 'roadmap') {
      pageTitle = this.locale === 'vi' ? 'Lộ Trình Động | Linux & Nix Lab' : 'Dynamic Roadmap | Linux & Nix Lab';
    } else if (this.activeTab === 'ecosystem') {
      pageTitle = this.locale === 'vi' ? 'Hệ Sinh Thái Nix | Linux & Nix Lab' : 'Nix Ecosystem Hub | Linux & Nix Lab';
    } else if (this.activeTab === 'sandbox') {
      pageTitle = this.locale === 'vi' ? 'Sandbox Thực Hành | Linux & Nix Lab' : 'Interactive Sandbox | Linux & Nix Lab';
    } else if (this.activeTab === 'cheatsheet') {
      pageTitle = this.locale === 'vi' ? 'Bảng Tra Cứu Lệnh | Linux & Nix Lab' : 'Command Cheatsheet | Linux & Nix Lab';
    } else if (this.activeTab === 'progress') {
      pageTitle = this.locale === 'vi' ? 'Tiến Độ & SQLite | Linux & Nix Lab' : 'Progress & SQLite | Linux & Nix Lab';
    } else if (this.activeQuizId) {
      const qm = getQuizMeta(this.activeQuizId);
      if (qm) pageTitle = `${qm.title[this.locale]} | Linux & Nix Lab`;
    } else {
      const lm = getLessonMeta(this.activeLessonId);
      if (lm) pageTitle = `${lm.title[this.locale]} | Linux & Nix Lab`;
    }
    document.title = pageTitle;
  }

  private persistProgress() {
    try {
      const payload: SavedProgress = {
        completedSteps: this.completedSteps,
        completedLessons: this.completedLessons,
        quizScores: this.quizScores,
      };
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }

    if (this.sqliteSessionLoaded) {
      void import('../db/repository').then((repo) =>
        repo.syncProgressToSqlite(this.completedSteps, this.completedLessons, this.quizScores),
      );
    }
  }

  markSqliteSessionLoaded() {
    if (!this.sqliteSessionLoaded) {
      this.sqliteSessionLoaded = true;
    }
  }

  notifyRoadmapUpdated() {
    this.roadmapVersion += 1;
  }

  private persistRoadmapSnapshot(rm: RoadmapWithSteps | null) {
    try {
      if (rm) {
        localStorage.setItem(ACTIVE_ROADMAP_KEY, JSON.stringify(rm));
      } else {
        localStorage.removeItem(ACTIVE_ROADMAP_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }

  setSidebarMode(mode: SidebarMode) {
    this.sidebarMode = mode;
    try {
      localStorage.setItem(SIDEBAR_MODE_KEY, mode);
    } catch {
      // ignore
    }
  }

  setActiveRoadmapSnapshot(
    rm: RoadmapWithSteps | null,
    opts?: { switchToRoadmapMode?: boolean },
  ) {
    if (rm) {
      // Reconcile done lessons immediately so snapshot stays accurate
      const doneSet = new Set(this.completedLessons);
      const reconciled: RoadmapWithSteps = {
        ...rm,
        steps: rm.steps.map((s) =>
          s.lessonId && doneSet.has(s.lessonId) && s.status !== 'done'
            ? { ...s, status: 'done' as RoadmapStepStatus }
            : s,
        ),
      };
      this.activeRoadmap = reconciled;
      this.persistRoadmapSnapshot(reconciled);
      if (opts?.switchToRoadmapMode) {
        this.setSidebarMode('roadmap');
      }
    } else {
      this.activeRoadmap = null;
      this.persistRoadmapSnapshot(null);
      if (this.sidebarMode === 'roadmap') {
        this.setSidebarMode('catalog');
      }
    }
    this.roadmapVersion += 1;
  }

  private syncLessonCompletionToRoadmap(lessonId: string) {
    if (!this.activeRoadmap) return;
    const matching = this.activeRoadmap.steps.filter(
      (s) => s.lessonId === lessonId && s.status !== 'done',
    );
    if (matching.length === 0) return;

    const matchingIds = new Set(matching.map((s) => s.id));
    const nextRm: RoadmapWithSteps = {
      ...this.activeRoadmap,
      steps: this.activeRoadmap.steps.map((s) =>
        matchingIds.has(s.id) ? { ...s, status: 'done' as RoadmapStepStatus } : s,
      ),
    };
    this.activeRoadmap = nextRm;
    this.persistRoadmapSnapshot(nextRm);
    this.roadmapVersion += 1;

    if (typeof window !== 'undefined') {
      void import('../db/repository').then((repo) =>
        Promise.all(matching.map((s) => repo.updateRoadmapStepStatus(s.id, 'done'))),
      );
    }
  }

  toggleRoadmapStepDone(stepId: string) {
    if (!this.activeRoadmap) return;
    const target = this.activeRoadmap.steps.find((s) => s.id === stepId);
    if (!target) return;
    const nextStatus: RoadmapStepStatus = target.status === 'done' ? 'pending' : 'done';
    const nextRm: RoadmapWithSteps = {
      ...this.activeRoadmap,
      steps: this.activeRoadmap.steps.map((s) =>
        s.id === stepId ? { ...s, status: nextStatus } : s,
      ),
    };
    this.activeRoadmap = nextRm;
    this.persistRoadmapSnapshot(nextRm);
    this.roadmapVersion += 1;

    if (typeof window !== 'undefined') {
      void import('../db/repository').then((repo) =>
        repo.updateRoadmapStepStatus(stepId, nextStatus),
      );
    }
  }

  openRoadmapStep(step: RoadmapStepRecord) {
    if (step.lessonId) {
      this.openLesson(step.lessonId, 0);
      return;
    }
    if (step.commandHint) {
      this.openInSandbox(step.commandHint);
      return;
    }
    if (step.resourceUrl && typeof window !== 'undefined') {
      window.open(step.resourceUrl, '_blank', 'noopener,noreferrer');
      this.announce(step.title);
      return;
    }
    this.setTab('roadmap');
  }

  getRoadmapStepForLesson(
    lessonId: string,
  ): { step: RoadmapStepRecord; index: number; total: number } | null {
    if (!this.activeRoadmap) return null;
    const idx = this.activeRoadmap.steps.findIndex((s) => s.lessonId === lessonId);
    if (idx === -1) return null;
    return {
      step: this.activeRoadmap.steps[idx],
      index: idx,
      total: this.activeRoadmap.steps.length,
    };
  }

  getNextRoadmapStepAfter(stepIdOrLessonId: string): RoadmapStepRecord | null {
    if (!this.activeRoadmap) return null;
    const steps = this.activeRoadmap.steps;
    const idx = steps.findIndex(
      (s) => s.id === stepIdOrLessonId || s.lessonId === stepIdOrLessonId,
    );
    if (idx === -1) return null;
    for (let i = idx + 1; i < steps.length; i++) {
      if (steps[i].status !== 'skipped') return steps[i];
    }
    return null;
  }

  openAiTutor(prefillPrompt = '') {
    if (prefillPrompt.trim()) {
      this.aiTutorDraftPrompt = prefillPrompt.trim();
    }
    this.aiTutorOpen = true;
  }

  t(text: BilingualText): string {
    return text[this.locale];
  }

  setLocale(next: Locale) {
    this.locale = next;
    try {
      localStorage.setItem(LOCALE_KEY, next);
    } catch {
      // ignore
    }
    this.syncDocumentMeta();
    this.announce(next === 'vi' ? 'Đã chuyển sang Tiếng Việt' : 'Switched to English');
  }

  toggleLocale() {
    this.setLocale(this.locale === 'vi' ? 'en' : 'vi');
  }

  toggleTheme() {
    this.theme = toggleColorScheme();
    this.announce(
      this.locale === 'vi'
        ? `Đã chuyển sang giao diện ${this.theme === 'dark' ? 'tối' : 'sáng'}`
        : `Switched to ${this.theme} theme`,
    );
  }

  setTab(tab: AppTab) {
    this.activeTab = tab;
    if (tab !== 'learn') {
      this.activeQuizId = null;
      this.writeHash(`#/${tab}`);
    } else {
      this.writeHash(`#/lesson/${this.activeLessonId}/${this.activeStepIndex + 1}`);
    }
    this.sidebarOpen = false;
    this.syncDocumentMeta();
  }

  openLesson(lessonId: string, stepIndex = 0) {
    const meta = getLessonMeta(lessonId);
    if (!meta) return;
    if (lessonId !== this.activeLessonId) {
      this.previousLessonId = this.activeLessonId;
      this.introVisible = true;
    }
    this.activeTab = 'learn';
    this.activeQuizId = null;
    this.activeLessonId = lessonId;
    this.activeStepIndex = Math.max(0, stepIndex);
    this.expandedModules[meta.moduleId] = true;
    this.sidebarOpen = false;
    this.writeHash(`#/lesson/${lessonId}/${this.activeStepIndex + 1}`);
    this.syncDocumentMeta();
  }

  toggleLessonIntro() {
    this.introVisible = !this.introVisible;
  }

  dismissLessonIntro() {
    this.introVisible = false;
  }

  setStep(stepIndex: number) {
    this.activeStepIndex = Math.max(0, stepIndex);
    this.writeHash(`#/lesson/${this.activeLessonId}/${this.activeStepIndex + 1}`);
  }

  openQuiz(quizId: string) {
    const qm = getQuizMeta(quizId);
    if (!qm) return;
    this.activeTab = 'learn';
    this.activeQuizId = quizId;
    this.expandedModules[qm.moduleId] = true;
    this.sidebarOpen = false;
    this.writeHash(`#/quiz/${quizId}`);
    this.syncDocumentMeta();
  }

  openInSandbox(command = '') {
    this.sandboxPrefillCmd = command;
    this.setTab('sandbox');
  }

  markStepCompleted(lessonId: string, stepIndex: number, totalSteps: number) {
    const prev = this.completedSteps[lessonId] ?? [];
    if (!prev.includes(stepIndex)) {
      this.completedSteps = {
        ...this.completedSteps,
        [lessonId]: [...prev, stepIndex].sort((a, b) => a - b),
      };
    }
    const count = (this.completedSteps[lessonId] ?? []).length;
    if (count >= totalSteps && !this.completedLessons.includes(lessonId)) {
      this.completedLessons = [...this.completedLessons, lessonId];
      this.syncLessonCompletionToRoadmap(lessonId);
    }
    this.persistProgress();
  }

  markLessonCompleted(lessonId: string) {
    if (!this.completedLessons.includes(lessonId)) {
      this.completedLessons = [...this.completedLessons, lessonId];
      this.syncLessonCompletionToRoadmap(lessonId);
      this.persistProgress();
    }
  }

  recordQuizScore(quizId: string, score: number, total: number) {
    this.quizScores = {
      ...this.quizScores,
      [quizId]: { score, total },
    };
    this.persistProgress();
  }

  resetAllProgress() {
    this.completedSteps = {};
    this.completedLessons = [];
    this.quizScores = {};
    this.persistProgress();
    this.announce(this.locale === 'vi' ? 'Đã đặt lại toàn bộ tiến độ' : 'All progress reset');
  }

  toggleModule(moduleId: number) {
    this.expandedModules = {
      ...this.expandedModules,
      [moduleId]: !this.expandedModules[moduleId],
    };
  }

  announce(msg: string) {
    this.announcement = '';
    queueMicrotask(() => {
      this.announcement = msg;
    });
  }

  getNextRouteAfterLesson(
    lessonId: string,
  ): { kind: 'lesson' | 'quiz' | 'sandbox' | 'roadmap'; id: string; commandHint?: string } | null {
    if (this.sidebarMode === 'roadmap' && this.activeRoadmap) {
      const nextStep = this.getNextRoadmapStepAfter(lessonId);
      if (nextStep) {
        if (nextStep.lessonId) {
          return { kind: 'lesson', id: nextStep.lessonId };
        }
        if (nextStep.commandHint) {
          return { kind: 'sandbox', id: nextStep.id, commandHint: nextStep.commandHint };
        }
        return { kind: 'roadmap', id: nextStep.id };
      }
    }

    const meta = getLessonMeta(lessonId);
    if (!meta) return null;
    const mod = MODULES.find((m) => m.id === meta.moduleId);
    if (!mod) return null;
    const idx = mod.lessonIds.indexOf(lessonId);
    if (idx !== -1 && idx + 1 < mod.lessonIds.length) {
      return { kind: 'lesson', id: mod.lessonIds[idx + 1] };
    }
    return { kind: 'quiz', id: mod.quizId };
  }

  getNextRouteAfterQuiz(quizId: string): { kind: 'lesson'; id: string } | null {
    const qm = getQuizMeta(quizId);
    if (!qm) return null;
    const modIdx = MODULES.findIndex((m) => m.id === qm.moduleId);
    const nextMod = modIdx >= 0 ? MODULES[modIdx + 1] : undefined;
    if (!nextMod) return null;
    return { kind: 'lesson', id: nextMod.lessonIds[0] };
  }

  get totalLessonsCount(): number {
    return LESSON_INDEX.length;
  }

  get totalQuizzesCount(): number {
    return QUIZ_INDEX.length;
  }

  get completedLessonsCount(): number {
    return this.completedLessons.length;
  }
}

export const appStore = new AppStore();
