export type NodeKind = 'dir' | 'file';

export interface VNode {
  name: string;
  kind: NodeKind;
  owner: string;
  group: string;
  /** POSIX mode bits e.g. 0o755 or 0o644 */
  mode: number;
  size: number;
  modified: string;
  content?: string;
  children?: Record<string, VNode>;
}

export interface UserAccount {
  username: string;
  uid: number;
  gid: number;
  home: string;
  fullName: string;
  shell: string;
  groups: string[];
  office?: string;
  plan?: string;
}

export interface ProcessEntry {
  pid: number;
  ppid: number;
  user: string;
  cpu: number;
  mem: number;
  stat: string;
  tty: string;
  time: string;
  command: string;
}

export interface PrintJob {
  id: number;
  printer: string;
  owner: string;
  file: string;
  sizeBytes: number;
  status: 'active' | 'queued';
}

export interface DiskMount {
  filesystem: string;
  sizeKb: number;
  usedKb: number;
  availKb: number;
  mount: string;
}

export interface PipeStageSnapshot {
  label: string;
  lines: string[];
}

export interface NixStoreEntry {
  hash: string;
  name: string;
  version: string;
  storePath: string;
  narSizeKb: number;
  references: string[];
  referencedByProfile: boolean;
  closureSizeMb: number;
  description: string;
}

export interface NixFlakeInput {
  name: string;
  url: string;
  rev: string;
  lastModified: string;
  narHash: string;
}

export interface NixGeneration {
  id: number;
  createdAt: string;
  label: string;
  packages: string[];
  kernel?: string;
  storePath: string;
}

export interface SystemdUnit {
  name: string;
  description: string;
  loadState: 'loaded' | 'not-found';
  activeState: 'active' | 'inactive' | 'failed';
  subState: 'running' | 'dead' | 'failed';
  enabled: boolean;
  pid: number | null;
  memoryMb: number;
  port?: number;
}

export interface JournalEntry {
  timestamp: string;
  unit: string;
  priority: 'info' | 'warn' | 'err';
  message: string;
}

export interface ListeningSocket {
  proto: 'tcp' | 'udp';
  localAddr: string;
  port: number;
  process: string;
  pid: number;
}

export interface LinuxOpsState {
  env: Record<string, string>;
  services: Record<string, SystemdUnit>;
  journal: JournalEntry[];
  sockets: ListeningSocket[];
  crontab: string[];
  httpMocks: Record<string, { status: number; statusText: string; headers: Record<string, string>; body: string }>;
  dnsMocks: Record<string, string[]>;
  sshKeys: string[];
  lastExitCode?: number;
  sudoUser?: string;
  firewallRules?: { port: number; proto: 'tcp' | 'udp'; action: 'allow' | 'deny'; comment?: string }[];
  blockDevices?: { name: string; size: string; type: 'disk' | 'part' | 'loop'; mountpoint: string; fstype: string }[];
  inodes?: { filesystem: string; total: number; used: number; mounted: string }[];
  routes?: { dst: string; via?: string; dev: string; src?: string; metric?: number }[];
  netNamespaces?: string[];
  namespaces?: { ns: string; type: 'mnt' | 'uts' | 'ipc' | 'pid' | 'net' | 'user' | 'cgroup'; nprocs: number; pid: number; user: string; command: string }[];
  kernelRing?: { ts: string; level: 'info' | 'warn' | 'err'; msg: string }[];
  memory?: { totalMb: number; usedMb: number; freeMb: number; buffCacheMb: number; availableMb: number; swapTotalMb: number; swapUsedMb: number };
  loadAvg?: [number, number, number];
  uptimeStr?: string;
  straceMocks?: Record<string, string[]>;
}

export interface NixSystemState {
  platform: 'nixos' | 'macos' | 'ubuntu' | 'arch' | 'fedora' | 'wsl';
  store: Record<string, NixStoreEntry>;
  profilePackages: string[];
  profileGenerations: NixGeneration[];
  activeProfileGen: number;
  systemGenerations: NixGeneration[];
  activeSystemGen: number;
  homeGenerations: NixGeneration[];
  activeHomeGen: number;
  flakeInputs: NixFlakeInput[];
  activeDevShell: string[];
  ephemeralShellPkgs: string[];
  direnvAllowed: boolean;
  devenvActiveServices: string[];
  lastFreedMb?: number;
  symlinks?: Record<string, string>;
  gitUntracked?: string[];
}

export interface VisualAction {
  type:
    | 'none'
    | 'ls'
    | 'pwd'
    | 'cd'
    | 'mkdir'
    | 'mv'
    | 'cp'
    | 'rm'
    | 'rmdir'
    | 'chmod'
    | 'more'
    | 'cat'
    | 'redirect'
    | 'find'
    | 'man'
    | 'finger'
    | 'groups'
    | 'lpr'
    | 'lpq'
    | 'lprm'
    | 'df'
    | 'ps'
    | 'grep'
    | 'pipe'
    | 'kill'
    | 'nix-store'
    | 'nix-shell'
    | 'nix-eval'
    | 'nix-flake'
    | 'nix-profile'
    | 'nix-gc'
    | 'nixos-rebuild'
    | 'darwin-rebuild'
    | 'home-manager'
    | 'devenv'
    | 'ln'
    | 'readlink'
    | 'which'
    | 'git'
    | 'text-pipe'
    | 'archive'
    | 'systemd'
    | 'journal'
    | 'network'
    | 'ssh'
    | 'cron'
    | 'env'
    | 'firewall'
    | 'namespace'
    | 'trace'
    | 'storage'
    | 'nix-derivation'
    | 'nix-module';
  rawCommand: string;
  cwd: string;
  targetPaths?: string[];
  matchedPaths?: string[];
  sourcePath?: string;
  destPath?: string;
  printer?: string;
  jobId?: number;
  killedPid?: number;
  signal?: string;
  pipeStages?: PipeStageSnapshot[];
  redirectMode?: 'overwrite' | 'append';
  manTopic?: string;
  fingerUser?: string;
  nixStorePaths?: string[];
  nixGeneration?: number;
  nixSubcommand?: string;
}

export interface CommandLogEntry {
  id: number;
  prompt: string;
  command: string;
  output: string;
  error: string | null;
  cwd: string;
}

export interface LinuxState {
  currentUser: string;
  hostname: string;
  cwd: string;
  root: VNode;
  users: Record<string, UserAccount>;
  processes: ProcessEntry[];
  printQueues: Record<string, PrintJob[]>;
  nextJobId: number;
  disks: DiskMount[];
  history: CommandLogEntry[];
  lastAction: VisualAction;
  nix?: NixSystemState;
  ops?: LinuxOpsState;
}

export interface CommandResult {
  nextState: LinuxState;
  output: string;
  error: string | null;
  action: VisualAction;
  clearScreen?: boolean;
}
