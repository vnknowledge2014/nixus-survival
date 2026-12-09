import type { CommandResult, LinuxState, PipeStageSnapshot } from '../linux/types';

export interface BilingualText {
  en: string;
  vi: string;
}

export type ModuleId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type DiagramKind =
  | 'filesystem'
  | 'pager'
  | 'permissions'
  | 'stream'
  | 'spooler'
  | 'disk'
  | 'process-pipe'
  | 'nix-store'
  | 'nix-flake'
  | 'nix-generations'
  | 'nix-derivation'
  | 'nix-module-merge'
  | 'linux-internals';

export interface ValidationCtx {
  rawCommand: string;
  prevState: LinuxState;
  result: CommandResult;
}

export interface StepTask {
  prompt: BilingualText;
  suggestedCmd: string;
  hint: BilingualText;
  challengeKind?: 'command' | 'fix-bug';
  symptom?: BilingualText;
  validate: (ctx: ValidationCtx) => boolean;
}

export interface VisualFocus {
  highlightPaths?: string[];
  targetPath?: string;
  mode?: string;
  demoCommand?: string;
  chmodTarget?: string;
  pagerFile?: string;
  pagerLines?: string[];
  pipeDemo?: {
    cmd: string;
    stages: PipeStageSnapshot[];
  };
}

export interface AnnotatedCodeLine {
  line: string;
  note: BilingualText;
  highlight?: boolean;
}

export interface CodeWalkthrough {
  title: BilingualText;
  language: 'nix' | 'bash' | 'conf' | 'output';
  filename?: string;
  lines: AnnotatedCodeLine[];
}

export interface NixEvalExercise {
  label: BilingualText;
  initialCode: string;
  expectedContains?: string;
}

export interface LessonBridgeIntro {
  fromPrev: BilingualText;
  realWorldWhy: BilingualText;
  concepts: string[];
  prereqHint?: BilingualText;
}

export interface StepDef {
  id: string;
  title: BilingualText;
  badge: BilingualText;
  narrative: BilingualText;
  notice?: BilingualText;
  visualFocus?: VisualFocus;
  codeWalkthrough?: CodeWalkthrough;
  nixEvalExercise?: NixEvalExercise;
  task?: StepTask;
}

export interface LessonDef {
  id: string;
  moduleId: ModuleId;
  order: number;
  title: BilingualText;
  shortTitle: BilingualText;
  commands: string[];
  diagramKind: DiagramKind;
  scenario: string;
  bridgeIntro?: LessonBridgeIntro;
  steps: StepDef[];
}

export type QuizQuestion =
  | {
      id: string;
      kind: 'input';
      prompt: BilingualText;
      placeholder?: string;
      acceptedPatterns: string[];
      exampleAnswer: string;
      explanation: BilingualText;
    }
  | {
      id: string;
      kind: 'choice';
      prompt: BilingualText;
      options: BilingualText[];
      correctIndex: number;
      explanation: BilingualText;
    };

export interface QuizDef {
  id: string;
  moduleId: ModuleId;
  title: BilingualText;
  description: BilingualText;
  questions: QuizQuestion[];
}

export interface ModuleMeta {
  id: ModuleId;
  track: 'linux' | 'nix';
  code: string;
  title: BilingualText;
  subtitle: BilingualText;
  lessonIds: string[];
  quizId: string;
}

export interface CheatsheetEntry {
  id: string;
  symbol: string;
  kind: 'command' | 'operator';
  track: 'linux' | 'nix';
  moduleId: ModuleId;
  lessonId: string;
  syntax: string;
  summary: BilingualText;
  example: string;
}

export type NixResourceCategory =
  | 'core'
  | 'flakes'
  | 'macos'
  | 'nixos'
  | 'linux-distros'
  | 'tooling'
  | 'community';

export interface NixResourceEntry {
  id: string;
  title: string;
  url: string;
  category: NixResourceCategory;
  level: 'beginner' | 'intermediate' | 'advanced';
  platforms: string[];
  summary: BilingualText;
  whyItMatters: BilingualText;
  recommendedOrder?: number;
  relatedLessonId?: string;
}

export type LinuxResourceCategory =
  | 'foundations'
  | 'wargames'
  | 'tooling'
  | 'sysadmin'
  | 'reference'
  | 'shell'
  | 'network'
  | 'performance'
  | 'kernel'
  | 'distro';

export interface LinuxResourceEntry {
  id: string;
  title: string;
  url: string;
  category: LinuxResourceCategory;
  level: 'beginner' | 'intermediate' | 'advanced';
  format: string;
  summary: BilingualText;
  whyItMatters: BilingualText;
  recommendedOrder?: number;
  relatedLessonId?: string;
}
