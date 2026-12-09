import { runNixCommand } from './nixCommands';
import { createDefaultOpsState, runOpsCommand } from './opsCommands';
import type { CommandResult, LinuxState, PipeStageSnapshot, VisualAction, VNode } from './types';
import {
  basename,
  cloneNode,
  deepClone,
  deleteNode,
  dirname,
  expandGlob,
  formatOctal,
  formatPermissions,
  getNode,
  globToRegex,
  hasGlobChars,
  parseChmod,
  resolvePath,
  setNode,
} from './vfs';

interface ParsedSegment {
  argv: string[];
  raw: string;
}

function tokenizeWords(input: string): string[] {
  const tokens: string[] = [];
  let cur = '';
  let quote: '"' | "'" | null = null;
  let hasToken = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        cur += ch;
      }
      hasToken = true;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      hasToken = true;
    } else if (/\s/.test(ch)) {
      if (hasToken) {
        tokens.push(cur);
        cur = '';
        hasToken = false;
      }
    } else {
      cur += ch;
      hasToken = true;
    }
  }
  if (hasToken) tokens.push(cur);
  return tokens;
}

function splitPipeline(input: string): string[] {
  const segments: string[] = [];
  let cur = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === quote) quote = null;
      cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (ch === '|') {
      segments.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  segments.push(cur.trim());
  return segments;
}

interface RedirectTarget {
  mode: 'overwrite' | 'append';
  target: string;
}

interface ParsedRedirection {
  cmdStr: string;
  stdout: RedirectTarget | null;
  stderr: RedirectTarget | null;
  mergeStderrToStdout: boolean;
}

function parseRedirection(segment: string): ParsedRedirection {
  let quote: '"' | "'" | null = null;
  let cur = '';
  const cmdParts: string[] = [];
  const rawTokens: string[] = [];

  for (let i = 0; i < segment.length; i++) {
    const ch = segment[i];
    if (quote) {
      if (ch === quote) quote = null;
      cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (/\s/.test(ch)) {
      if (cur) {
        rawTokens.push(cur);
        cur = '';
      }
    } else {
      cur += ch;
    }
  }
  if (cur) rawTokens.push(cur);

  let stdout: RedirectTarget | null = null;
  let stderr: RedirectTarget | null = null;
  let mergeStderrToStdout = false;

  const stripQuotes = (s: string) => s.replace(/^(['"])(.*)\1$/, '$2');

  for (let i = 0; i < rawTokens.length; i++) {
    const tok = rawTokens[i];
    if (tok === '2>&1') {
      mergeStderrToStdout = true;
      continue;
    }
    if ((tok === '2>' || tok === '2>>') && rawTokens[i + 1]) {
      stderr = { mode: tok === '2>>' ? 'append' : 'overwrite', target: stripQuotes(rawTokens[++i]) };
      continue;
    }
    if ((tok === '>' || tok === '>>' || tok === '1>' || tok === '1>>') && rawTokens[i + 1]) {
      stdout = {
        mode: tok.endsWith('>>') ? 'append' : 'overwrite',
        target: stripQuotes(rawTokens[++i]),
      };
      continue;
    }
    const errInline = tok.match(/^2(>>|>)([^>].*)$/);
    if (errInline) {
      stderr = { mode: errInline[1] === '>>' ? 'append' : 'overwrite', target: stripQuotes(errInline[2]) };
      continue;
    }
    const outInline = tok.match(/^(?:1)?(>>|>)([^>].*)$/);
    if (outInline) {
      stdout = { mode: outInline[1] === '>>' ? 'append' : 'overwrite', target: stripQuotes(outInline[2]) };
      continue;
    }
    cmdParts.push(tok);
  }

  return {
    cmdStr: cmdParts.join(' '),
    stdout,
    stderr,
    mergeStderrToStdout,
  };
}

function parseSegment(raw: string): ParsedSegment {
  return {
    raw,
    argv: tokenizeWords(raw),
  };
}

const MAN_PAGES: Record<string, { summary: string; synopsis: string; desc: string }> = {
  ls: {
    summary: 'list directory contents',
    synopsis: 'ls [-a] [-l] [-F] [FILE...]',
    desc: 'List information about FILEs (the current directory by default). -l uses a long listing format with permissions, owner, size, and date. -a includes entries starting with .',
  },
  cd: {
    summary: 'change the working directory',
    synopsis: 'cd [DIRECTORY]',
    desc: 'Change the current directory to DIRECTORY. With no arguments, changes to your home directory (~). Use .. to move up one level.',
  },
  pwd: {
    summary: 'print name of current/working directory',
    synopsis: 'pwd',
    desc: 'Print the full absolute pathname of the current working directory.',
  },
  mkdir: {
    summary: 'make directories',
    synopsis: 'mkdir [-p] DIRECTORY...',
    desc: 'Create the DIRECTORY(ies), if they do not already exist. -p creates parent directories as needed.',
  },
  mv: {
    summary: 'move (rename) files',
    synopsis: 'mv SOURCE DEST',
    desc: 'Rename SOURCE to DEST, or move SOURCE(s) into an existing DIRECTORY.',
  },
  cp: {
    summary: 'copy files and directories',
    synopsis: 'cp [-r] SOURCE DEST',
    desc: 'Copy SOURCE to DEST. Use -r (recursive) to copy an entire directory tree and its contents.',
  },
  rm: {
    summary: 'remove files or directories',
    synopsis: 'rm [-r] [-f] FILE...',
    desc: 'Remove each specified file. By default does not remove directories; pass -r to remove directories and their contents recursively.',
  },
  rmdir: {
    summary: 'remove empty directories',
    synopsis: 'rmdir DIRECTORY...',
    desc: 'Remove the DIRECTORY(ies), ONLY if they are empty. Fails if the directory still contains files or subdirectories.',
  },
  chmod: {
    summary: 'change file mode bits (permissions)',
    synopsis: 'chmod MODE FILE...',
    desc: 'Change file access permissions using symbolic mode (e.g. u+x, go-r, a+rw) or 3-digit octal mode (e.g. 755, 644).',
  },
  groups: {
    summary: 'print the groups a user is in',
    synopsis: 'groups [USERNAME]',
    desc: 'Print group memberships for the current user or the specified USERNAME.',
  },
  more: {
    summary: 'file perusal filter for crt viewing',
    synopsis: 'more FILE...',
    desc: 'Display text file contents one screenful at a time.',
  },
  cat: {
    summary: 'concatenate files and print on the standard output',
    synopsis: 'cat [FILE...]',
    desc: 'Concatenate FILE(s) and print them to standard output. Often paired with > or >> for redirection.',
  },
  find: {
    summary: 'search for files in a directory hierarchy',
    synopsis: 'find [PATH] [-name PATTERN] [-type f|d]',
    desc: 'Walk a directory tree below PATH and match files by name pattern (wildcards) or entry type.',
  },
  man: {
    summary: 'an interface to the system reference manuals',
    synopsis: 'man [-k KEYWORD] COMMAND',
    desc: 'Display the manual page for COMMAND, or use -k KEYWORD (apropos) to search command summaries.',
  },
  finger: {
    summary: 'user information lookup program',
    synopsis: 'finger [USERNAME]',
    desc: 'Display login name, real name, home directory, shell, and plan for system users.',
  },
  lpr: {
    summary: 'off line print — submit files to print queue',
    synopsis: 'lpr [-P PRINTER] FILE...',
    desc: 'Queue FILEs for printing on the default printer (lp) or a named PRINTER (-P laser).',
  },
  lpq: {
    summary: 'show printer queue status',
    synopsis: 'lpq [-P PRINTER]',
    desc: 'Examine the spooling queue and list pending print jobs along with their job IDs.',
  },
  lprm: {
    summary: 'cancel print jobs',
    synopsis: 'lprm [-P PRINTER] [JOB_ID | -]',
    desc: 'Remove a job from the printer spool queue by Job ID (or "-" to cancel all user jobs).',
  },
  df: {
    summary: 'report file system disk space usage',
    synopsis: 'df [-h]',
    desc: 'Show total, used, and available disk space on mounted filesystems. Use -h for human-readable sizes.',
  },
  ps: {
    summary: 'report a snapshot of the current processes',
    synopsis: 'ps [aux]',
    desc: 'Display running processes with PID, user, CPU%, memory%, state, and command line.',
  },
  grep: {
    summary: 'print lines that match patterns',
    synopsis: 'grep [-i] [-v] [-n] [-c] PATTERN [FILE...]',
    desc: 'Search input lines (from FILEs or standard input via pipe) and print lines matching PATTERN.',
  },
  kill: {
    summary: 'send a signal to a process',
    synopsis: 'kill [-9 | -15] PID...',
    desc: 'Send TERM (-15) or KILL (-9, force kill) signal to the process identified by PID.',
  },
  nix: {
    summary: 'reproducible package & flake CLI',
    synopsis: 'nix <path-info|shell|run|eval|search|flake|develop|profile>',
    desc: 'Inspect /nix/store paths, open ephemeral shells, evaluate pure Nix expressions, manage flakes, and switch profile generations.',
  },
  'nixos-rebuild': {
    summary: 'reconfigure a declarative NixOS system',
    synopsis: 'nixos-rebuild <test|switch|list-generations|switch --rollback>',
    desc: 'Build a new atomic NixOS system generation from configuration.nix or flake.nix, or roll back instantly.',
  },
  'darwin-rebuild': {
    summary: 'reconfigure macOS via nix-darwin',
    synopsis: 'darwin-rebuild <switch --flake .|list-generations|switch --rollback>',
    desc: 'Declaratively apply macOS system defaults, launchd services, and Homebrew casks on top of Determinate Nix.',
  },
  'home-manager': {
    summary: 'manage declarative user dotfiles and packages',
    synopsis: 'home-manager <switch|generations|packages>',
    desc: 'Apply home.nix user packages and dotfiles across NixOS, macOS, Ubuntu, Arch, Fedora, or WSL.',
  },
  'nix-collect-garbage': {
    summary: 'delete unreachable /nix/store paths',
    synopsis: 'nix-collect-garbage [-d]',
    desc: 'Reclaim disk space by deleting unreferenced /nix/store entries (-d removes old generations first).',
  },
  devenv: {
    summary: 'declarative per-project dev environments',
    synopsis: 'devenv <init|shell|up>',
    desc: 'Create and run isolated project shells and services (Postgres, Redis) powered by Nix.',
  },
  ln: {
    summary: 'create symbolic links between files',
    synopsis: 'ln -s <target> <link_name>',
    desc: 'Create a symlink pointer (-s). Nix profiles and /run/current-system are built from symlink chains.',
  },
  readlink: {
    summary: 'print resolved target of a symlink',
    synopsis: 'readlink [-f] <path>',
    desc: 'Inspect the exact /nix/store path a symbolic link currently points to.',
  },
  which: {
    summary: 'locate a command binary in $PATH',
    synopsis: 'which <command>',
    desc: 'Show which executable path (e.g. /nix/store/.../bin/tool or /usr/bin/tool) runs first from $PATH.',
  },
  git: {
    summary: 'track files for reproducible Flakes',
    synopsis: 'git <status|add <file>>',
    desc: 'Track new .nix files in Git index. Nix Flakes ignore untracked files inside a Git repo until staged.',
  },
  sed: {
    summary: 'stream editor for filtering and transforming text',
    synopsis: "sed [-i] 's/pattern/replacement/[g]' [FILE]",
    desc: 'Transform lines from stdin or a file in place (-i). Ideal for scripted config updates.',
  },
  awk: {
    summary: 'pattern scanning and column processing language',
    synopsis: "awk [-F delim] '{print $1}' [FILE]",
    desc: 'Split structured text into fields ($1, $2...) and filter lines by regex.',
  },
  jq: {
    summary: 'lightweight JSON command-line processor',
    synopsis: "jq [-r] '.filter' [FILE]",
    desc: 'Query, filter, and extract JSON values cleanly from API output or config files.',
  },
  tar: {
    summary: 'create, list, or extract tape archives',
    synopsis: 'tar <-czvf|-tzf|-xzvf> <archive.tar.gz> [PATH...]',
    desc: 'Bundle directories into compressed archives and inspect or unpack manifests.',
  },
  du: {
    summary: 'estimate file and directory disk usage',
    synopsis: 'du [-sh] [PATH]',
    desc: 'Measure folder space usage recursively (-h human-readable, -s summary total).',
  },
  systemctl: {
    summary: 'control systemd services and units',
    synopsis: 'systemctl <list-units|status|start|stop|restart|enable> [UNIT]',
    desc: 'Inspect service state, PID, memory, and start or restart daemons safely.',
  },
  journalctl: {
    summary: 'query the systemd journal logs',
    synopsis: 'journalctl [-u UNIT] [-p err|warn|info] [-n N]',
    desc: 'Filter structured service logs by unit name and severity priority.',
  },
  ss: {
    summary: 'inspect active listening sockets',
    synopsis: 'ss [-tulpn]',
    desc: 'Display listening TCP/UDP ports along with owning daemon name and PID.',
  },
  curl: {
    summary: 'transfer data with URLs and test HTTP APIs',
    synopsis: 'curl [-I] [-s] <url>',
    desc: 'Inspect response headers (-I) or fetch JSON health endpoints quietly (-s).',
  },
  ssh: {
    summary: 'OpenSSH remote login client and ~/.ssh/config',
    synopsis: 'ssh <host_or_alias> | ssh-keygen -t ed25519',
    desc: 'Generate Ed25519 key pairs and connect to hosts defined in ~/.ssh/config.',
  },
  bash: {
    summary: 'GNU Bourne-Again SHell script runner',
    synopsis: 'bash [-n|-x] <script.sh>',
    desc: 'Syntax check (-n), trace execution (-x), or run shell scripts with strict quoting awareness.',
  },
  shellcheck: {
    summary: 'static analysis tool for shell scripts',
    synopsis: 'shellcheck <script.sh>',
    desc: 'Detect unquoted variables (SC2086), word splitting bugs, and useless cat patterns before production.',
  },
  xargs: {
    summary: 'build and execute command lines from stdin',
    synopsis: '<pipe> | xargs [-n1] <command>',
    desc: 'Turn whitespace/newline items from standard input into safe arguments for a target command.',
  },
  chown: {
    summary: 'change file owner and group',
    synopsis: 'chown [-R] owner[:group] FILE...',
    desc: 'Transfer filesystem ownership (-R recursive). Usually requires sudo for root-owned paths.',
  },
  sudo: {
    summary: 'execute a command as root (superuser)',
    synopsis: 'sudo [-l | <command> ...]',
    desc: 'Elevate privileges safely for administrative commands (chown, systemctl, ufw, nft) without logging in as root.',
  },
  lsblk: {
    summary: 'list block devices and mountpoints',
    synopsis: 'lsblk',
    desc: 'Display physical disks, partitions, filesystem types, and active mountpoints.',
  },
  lsof: {
    summary: 'list open files and listening sockets',
    synopsis: 'lsof [-i [:<port>]]',
    desc: 'Find exactly which process/PID holds an open file or port (:8080) during address-in-use conflicts.',
  },
  free: {
    summary: 'display amount of free and used RAM/swap',
    synopsis: 'free [-h|-m]',
    desc: 'Check physical memory, buff/cache reclaimable headroom, available RAM, and swap activity.',
  },
  uptime: {
    summary: 'tell how long the system has been running and load averages',
    synopsis: 'uptime',
    desc: 'Print system uptime and 1/5/15-minute load averages (first 10 seconds of USE Method triage).',
  },
  dmesg: {
    summary: 'print or control the kernel ring buffer',
    synopsis: 'dmesg [-l err|warn]',
    desc: 'Inspect low-level kernel messages including driver link state, filesystem mounts, and OOM killer events.',
  },
  vmstat: {
    summary: 'report virtual memory, process, I/O, and CPU statistics',
    synopsis: 'vmstat [delay]',
    desc: 'Spot runnable thread queues (r), blocked I/O (b), swap in/out (si/so), and iowait (wa) at a glance.',
  },
  iostat: {
    summary: 'report CPU statistics and disk I/O throughput',
    synopsis: 'iostat [-xz]',
    desc: 'Measure block device await latency and %util saturation to diagnose storage bottlenecks.',
  },
  ufw: {
    summary: 'Uncomplicated Firewall management interface',
    synopsis: 'ufw <status|allow|deny|enable> [port/proto]',
    desc: 'Safely inspect and allow/deny TCP/UDP ports in front of the Linux kernel firewall.',
  },
  nft: {
    summary: 'nftables kernel packet filter CLI',
    synopsis: 'nft list ruleset',
    desc: 'Inspect the underlying nftables table/chain input rules enforced by the kernel.',
  },
  unshare: {
    summary: 'run program with some namespaces unshared from parent',
    synopsis: 'unshare <--net|--pid|--mount|--uts|--user> [cmd]',
    desc: 'Demonstrate how containers isolate network, PID, mount, and user namespaces inside Linux.',
  },
  lsns: {
    summary: 'list active Linux namespaces',
    synopsis: 'lsns [-t net|pid|mnt|user]',
    desc: 'Inspect kernel namespace IDs and owning PIDs across the host.',
  },
  strace: {
    summary: 'trace system calls and signals',
    synopsis: 'strace [-e trace=file] <program>',
    desc: 'Watch exact syscalls (openat, ENOENT, exit_group) to find missing configs or failing startup dependencies.',
  },
  nh: {
    summary: 'NixOS / Home Manager CLI helper with cleaner diffs',
    synopsis: 'nh <os|home|clean> [switch|all]',
    desc: 'Modern community wrapper around nixos-rebuild, home-manager, and GC with tree-style progress output.',
  },
  sops: {
    summary: 'sops-nix age secret encryption CLI',
    synopsis: 'sops [-d] <secrets.yaml>',
    desc: 'Encrypt secrets safely into Git using age keys so private credentials never leak into world-readable /nix/store.',
  },
  disko: {
    summary: 'declarative NixOS disk partitioner',
    synopsis: 'disko [--mode disko --dry-run] <disko.nix>',
    desc: 'Verify and preview reproducible GPT, EFI, and root filesystem layouts written in Nix.',
  },
};

function expandArgsWithGlobs(
  argv: string[],
  cmd: string,
  state: LinuxState,
): { expanded: string[]; matchedPaths: string[] } {
  const expanded: string[] = [];
  const matchedPaths: string[] = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const prev = argv[i - 1];
    // Do not glob-expand flags, find -name argument, or grep pattern
    const skipGlob =
      arg.startsWith('-') ||
      (cmd === 'find' && prev === '-name') ||
      (cmd === 'grep' && i === 1) ||
      cmd === 'chmod' ||
      cmd === 'echo' ||
      cmd === 'nix' ||
      cmd === 'nix-shell' ||
      cmd === 'nix-store' ||
      cmd === 'sed' ||
      cmd === 'awk' ||
      cmd === 'jq' ||
      cmd === 'curl' ||
      cmd === 'bash' ||
      cmd === 'shellcheck' ||
      cmd === 'ufw' ||
      cmd === 'nft' ||
      cmd === 'sudo' ||
      cmd === 'sops' ||
      cmd === 'disko';

    if (!skipGlob && hasGlobChars(arg)) {
      const hits = expandGlob(state.root, state.cwd, arg, state.users, state.currentUser);
      if (hits.length > 0) {
        for (const hit of hits) {
          expanded.push(hit);
          matchedPaths.push(resolvePath(state.cwd, hit, state.users, state.currentUser));
        }
      } else {
        expanded.push(arg);
      }
    } else {
      expanded.push(arg);
    }
  }
  return { expanded, matchedPaths };
}

function executeSingleCommand(
  segmentRaw: string,
  state: LinuxState,
  stdin: string | null,
): {
  nextState: LinuxState;
  output: string;
  error: string | null;
  action: VisualAction;
  clearScreen?: boolean;
} {
  const parsed = parseSegment(segmentRaw);
  const rawCmd = parsed.argv[0];
  if (!rawCmd) {
    return {
      nextState: state,
      output: '',
      error: null,
      action: { type: 'none', rawCommand: segmentRaw, cwd: state.cwd },
    };
  }

  const cmd = rawCmd.toLowerCase();
  const { expanded, matchedPaths } = expandArgsWithGlobs(parsed.argv.slice(1), cmd, state);
  const args = expanded;

  const mkAction = (partial: Partial<VisualAction>): VisualAction => ({
    type: 'none',
    rawCommand: segmentRaw,
    cwd: state.cwd,
    ...(matchedPaths.length > 0 ? { matchedPaths } : {}),
    ...partial,
  });

  if (cmd === 'sudo') {
    if (args.length === 0 || args[0] === '-l') {
      return {
        nextState: state,
        output: `User ${state.currentUser} may run the following commands on ${state.hostname}:\n    (ALL) NOPASSWD: /bin/systemctl, /bin/chown, /usr/sbin/ufw, /usr/sbin/nft, /usr/bin/unshare`,
        error: null,
        action: mkAction({ type: 'none' }),
      };
    }
    const innerRaw = segmentRaw.replace(/^\s*sudo\s+(?:-u\s+\S+\s+)?/i, '');
    const innerRes = executeSingleCommand(innerRaw, { ...state, currentUser: 'root' }, stdin);
    return {
      ...innerRes,
      nextState: { ...innerRes.nextState, currentUser: state.currentUser },
    };
  }

  switch (cmd) {
    case 'clear':
      return {
        nextState: state,
        output: '',
        error: null,
        clearScreen: true,
        action: mkAction({ type: 'none' }),
      };

    case 'help':
      return {
        nextState: state,
        output:
          'Available commands:\n' +
          '  Navigation : pwd, cd, ls [-la], find\n' +
          '  Files      : more, cat, mkdir [-p], cp [-r], mv, rm [-r], rmdir\n' +
          '  Security   : chmod, id, groups, getent, finger\n' +
          '  Docs & I/O : man [-k], >, >>, 2>, 2>&1, /dev/null, |, grep\n' +
          '  System     : uname, df [-h], du [-sh], ps [aux|-p 1], kill [-9], lpr, lpq, lprm, clear\n' +
          '  Ops & Text : head, tail, wc, sort, uniq, cut, sed, awk, jq, tar, xargs, bash, shellcheck, nano, vim, env, export\n' +
          '  Sysadmin   : sudo, chown, apt, dpkg, ldd, lsblk, df -i, lsof, ss, ip, ufw, nft, systemctl, journalctl, unshare, lsns\n' +
          '  Perf/Trace : uptime, free, vmstat, iostat, dmesg, strace, curl, dig, ssh-keygen, ssh, crontab\n' +
          '  Nix / OS   : nix, nix-shell, nix-store, nix-collect-garbage, nixos-rebuild, darwin-rebuild, home-manager, direnv, devenv, nh, sops, disko\n' +
          '  Bridge     : ln -s, readlink, which, git',
        error: null,
        action: mkAction({ type: 'none' }),
      };

    case 'whoami':
      return {
        nextState: state,
        output: state.currentUser,
        error: null,
        action: mkAction({ type: 'none' }),
      };

    case 'echo': {
      const expandedEcho = args.map((a) => {
        if (a === '$?') return String(state.ops?.lastExitCode ?? 0);
        const envHit = a.match(/^\$([A-Z_][A-Z0-9_]*)$/);
        if (envHit) {
          const key = envHit[1];
          const fromEnv = state.ops?.env?.[key];
          if (fromEnv !== undefined) return fromEnv;
          if (key === 'SHELL') return state.users[state.currentUser]?.shell ?? '/bin/bash';
          if (key === 'USER') return state.currentUser;
          if (key === 'HOME') return state.users[state.currentUser]?.home ?? `/home/${state.currentUser}`;
          return '';
        }
        return a;
      });
      return {
        nextState: state,
        output: expandedEcho.join(' '),
        error: null,
        action: mkAction({ type: 'none' }),
      };
    }

    case 'uname': {
      const kernelName = 'Linux';
      const node = state.hostname || 'linux-lab';
      const rel = '6.8.12-linux-lab';
      const arch = 'x86_64';
      const flag = args[0] ?? '-s';
      let out = kernelName;
      if (flag === '-a') {
        out = `${kernelName} ${node} ${rel} #1 SMP PREEMPT_DYNAMIC ${arch} GNU/Linux`;
      } else if (flag === '-r') {
        out = rel;
      } else if (flag === '-m') {
        out = arch;
      } else if (flag === '-n') {
        out = node;
      }
      return {
        nextState: state,
        output: out,
        error: null,
        action: mkAction({ type: 'none' }),
      };
    }

    case 'id': {
      const targetUser = args.find((a) => !a.startsWith('-')) ?? state.currentUser;
      if (targetUser === 'root') {
        return {
          nextState: state,
          output: 'uid=0(root) gid=0(root) groups=0(root)',
          error: null,
          action: mkAction({ type: 'groups', fingerUser: 'root' }),
        };
      }
      const acct = state.users[targetUser];
      if (!acct) {
        return {
          nextState: state,
          output: '',
          error: `id: '${targetUser}': no such user`,
          action: mkAction({ type: 'groups' }),
        };
      }
      const priGroup = acct.groups[0] ?? 'users';
      const groupList = acct.groups
        .map((g, idx) => `${idx === 0 ? acct.gid : acct.gid + idx}(${g})`)
        .join(',');
      return {
        nextState: state,
        output: `uid=${acct.uid}(${acct.username}) gid=${acct.gid}(${priGroup}) groups=${groupList}`,
        error: null,
        action: mkAction({ type: 'groups', fingerUser: acct.username }),
      };
    }

    case 'getent': {
      const dbName = args[0] ?? '';
      const key = args[1];
      if (dbName === 'passwd') {
        const etcPasswd = getNode(state.root, '/etc/passwd')?.content;
        const rows = etcPasswd
          ? etcPasswd.trim().split('\n').filter(Boolean)
          : [
              'root:x:0:0:root:/root:/bin/bash',
              ...Object.values(state.users).map(
                (u) => `${u.username}:x:${u.uid}:${u.gid}:${u.fullName}:${u.home}:${u.shell}`,
              ),
            ];
        const filtered = key ? rows.filter((r) => r.startsWith(`${key}:`)) : rows;
        return {
          nextState: state,
          output: filtered.join('\n'),
          error: filtered.length === 0 ? '' : null,
          action: mkAction({ type: 'groups', fingerUser: key ?? state.currentUser }),
        };
      }
      if (dbName === 'group') {
        const groupMap = new Map<string, string[]>();
        for (const u of Object.values(state.users)) {
          for (const g of u.groups) {
            const list = groupMap.get(g) ?? [];
            list.push(u.username);
            groupMap.set(g, list);
          }
        }
        let gidNum = 100;
        const rows = Array.from(groupMap.entries()).map(([g, members]) => `${g}:x:${gidNum++}:${members.join(',')}`);
        const filtered = key ? rows.filter((r) => r.startsWith(`${key}:`)) : rows;
        return {
          nextState: state,
          output: filtered.join('\n'),
          error: null,
          action: mkAction({ type: 'groups' }),
        };
      }
      return {
        nextState: state,
        output: '',
        error: `getent: Unknown database '${dbName}' (try: passwd, group)`,
        action: mkAction({ type: 'none' }),
      };
    }

    case 'pwd':
      return {
        nextState: state,
        output: state.cwd,
        error: null,
        action: mkAction({ type: 'pwd', targetPaths: [state.cwd] }),
      };

    case 'cd': {
      const targetArg = args[0] ?? '~';
      const targetAbs = resolvePath(state.cwd, targetArg, state.users, state.currentUser);
      const node = getNode(state.root, targetAbs);
      if (!node) {
        return {
          nextState: state,
          output: '',
          error: `cd: ${targetArg}: No such file or directory`,
          action: mkAction({ type: 'cd' }),
        };
      }
      if (node.kind !== 'dir') {
        return {
          nextState: state,
          output: '',
          error: `cd: ${targetArg}: Not a directory`,
          action: mkAction({ type: 'cd' }),
        };
      }
      const nextState: LinuxState = { ...state, cwd: targetAbs };
      return {
        nextState,
        output: '',
        error: null,
        action: { type: 'cd', rawCommand: segmentRaw, cwd: targetAbs, targetPaths: [targetAbs] },
      };
    }

    case 'ls': {
      let showAll = false;
      let longFmt = false;
      let classify = false;
      const targets: string[] = [];

      for (const arg of args) {
        if (arg.startsWith('-') && arg.length > 1) {
          if (arg.includes('a')) showAll = true;
          if (arg.includes('l')) longFmt = true;
          if (arg.includes('F')) classify = true;
        } else {
          targets.push(arg);
        }
      }

      const listTargets = targets.length > 0 ? targets : ['.'];
      const chunks: string[] = [];
      const visitedPaths: string[] = [];

      for (const t of listTargets) {
        const abs = resolvePath(state.cwd, t, state.users, state.currentUser);
        const node = getNode(state.root, abs);
        if (!node) {
          return {
            nextState: state,
            output: '',
            error: `ls: cannot access '${t}': No such file or directory`,
            action: mkAction({ type: 'ls' }),
          };
        }

        if (node.kind === 'file') {
          visitedPaths.push(abs);
          if (longFmt) {
            chunks.push(
              `${formatPermissions(node)} 1 ${node.owner.padEnd(7)} ${node.group.padEnd(8)} ${String(node.size).padStart(5)} ${node.modified} ${node.name}`,
            );
          } else {
            chunks.push(node.name);
          }
          continue;
        }

        const children = node.children ?? {};
        const names = Object.keys(children)
          .filter((n) => showAll || !n.startsWith('.'))
          .sort();

        for (const n of names) {
          visitedPaths.push(abs === '/' ? `/${n}` : `${abs}/${n}`);
        }

        if (listTargets.length > 1) {
          chunks.push(`${t}:`);
        }

        if (longFmt) {
          const rows: string[] = [];
          if (showAll) {
            rows.push(`${formatPermissions(node)} 2 ${node.owner.padEnd(7)} ${node.group.padEnd(8)}  4096 ${node.modified} .`);
            rows.push(`drwxr-xr-x 3 root    root      4096 ${node.modified} ..`);
          }
          for (const n of names) {
            const c = children[n];
            const suffix = classify && c.kind === 'dir' ? '/' : '';
            rows.push(
              `${formatPermissions(c)} ${c.kind === 'dir' ? '2' : '1'} ${c.owner.padEnd(7)} ${c.group.padEnd(8)} ${String(c.size).padStart(5)} ${c.modified} ${n}${suffix}`,
            );
          }
          chunks.push(rows.join('\n'));
        } else {
        const formatted = names.map((n) => {
          const c = children[n];
          return c.kind === 'dir' ? `${n}/` : n;
        });
        if (showAll) formatted.unshift('./', '../');
        chunks.push(formatted.join('  '));
        }
      }

      return {
        nextState: state,
        output: chunks.join('\n'),
        error: null,
        action: mkAction({ type: 'ls', targetPaths: visitedPaths }),
      };
    }

    case 'mkdir': {
      let parents = false;
      const dirs: string[] = [];
      for (const arg of args) {
        if (arg === '-p') parents = true;
        else if (!arg.startsWith('-')) dirs.push(arg);
      }
      if (dirs.length === 0) {
        return {
          nextState: state,
          output: '',
          error: 'mkdir: missing operand',
          action: mkAction({ type: 'mkdir' }),
        };
      }

      let curRoot = cloneNode(state.root);
      const created: string[] = [];

      for (const dirArg of dirs) {
        const abs = resolvePath(state.cwd, dirArg, state.users, state.currentUser);
        if (getNode(curRoot, abs)) {
          if (!parents) {
            return {
              nextState: state,
              output: '',
              error: `mkdir: cannot create directory '${dirArg}': File exists`,
              action: mkAction({ type: 'mkdir' }),
            };
          }
          continue;
        }

        if (parents) {
          const parts = abs.split('/').filter(Boolean);
          let walkPath = '';
          for (const part of parts) {
            walkPath += `/${part}`;
            if (!getNode(curRoot, walkPath)) {
              const updated = setNode(curRoot, walkPath, {
                name: part,
                kind: 'dir',
                owner: state.currentUser,
                group: 'keepers',
                mode: 0o755,
                size: 4096,
                modified: 'Dec 08 10:00',
                children: {},
              });
              if (!updated) {
                return {
                  nextState: state,
                  output: '',
                  error: `mkdir: cannot create directory '${dirArg}'`,
                  action: mkAction({ type: 'mkdir' }),
                };
              }
              curRoot = updated;
            }
          }
          created.push(abs);
        } else {
          const parent = getNode(curRoot, dirname(abs));
          if (!parent || parent.kind !== 'dir') {
            return {
              nextState: state,
              output: '',
              error: `mkdir: cannot create directory '${dirArg}': No such file or directory`,
              action: mkAction({ type: 'mkdir' }),
            };
          }
          const updated = setNode(curRoot, abs, {
            name: basename(abs),
            kind: 'dir',
            owner: state.currentUser,
            group: 'keepers',
            mode: 0o755,
            size: 4096,
            modified: 'Dec 08 10:00',
            children: {},
          });
          if (updated) curRoot = updated;
          created.push(abs);
        }
      }

      return {
        nextState: { ...state, root: curRoot },
        output: '',
        error: null,
        action: mkAction({ type: 'mkdir', targetPaths: created }),
      };
    }

    case 'more':
    case 'cat': {
      const files = args.filter((a) => !a.startsWith('-'));
      if (files.length === 0) {
        if (stdin !== null) {
          return {
            nextState: state,
            output: stdin,
            error: null,
            action: mkAction({ type: cmd === 'more' ? 'more' : 'cat' }),
          };
        }
        return {
          nextState: state,
          output: '',
          error: `${cmd}: missing file operand`,
          action: mkAction({ type: cmd === 'more' ? 'more' : 'cat' }),
        };
      }

      const contents: string[] = [];
      const readPaths: string[] = [];
      const errors: string[] = [];
      for (const f of files) {
        const abs = resolvePath(state.cwd, f, state.users, state.currentUser);
        const node = getNode(state.root, abs);
        if (!node) {
          errors.push(`${cmd}: ${f}: No such file or directory`);
          continue;
        }
        if (node.kind === 'dir') {
          errors.push(`${cmd}: ${f}: Is a directory`);
          continue;
        }
        readPaths.push(abs);
        contents.push((node.content ?? '').replace(/\n$/, ''));
      }

      return {
        nextState: state,
        output: contents.join('\n'),
        error: errors.length > 0 ? errors.join('\n') : null,
        action: mkAction({
          type: cmd === 'more' ? 'more' : 'cat',
          targetPaths: readPaths,
        }),
      };
    }

    case 'mv': {
      const operands = args.filter((a) => !a.startsWith('-'));
      if (operands.length < 2) {
        return {
          nextState: state,
          output: '',
          error: 'mv: missing destination file operand',
          action: mkAction({ type: 'mv' }),
        };
      }

      const destArg = operands[operands.length - 1];
      const sources = operands.slice(0, -1);
      const destAbs = resolvePath(state.cwd, destArg, state.users, state.currentUser);
      const destNode = getNode(state.root, destAbs);

      if (sources.length > 1 && (!destNode || destNode.kind !== 'dir')) {
        return {
          nextState: state,
          output: '',
          error: `mv: target '${destArg}' is not a directory`,
          action: mkAction({ type: 'mv' }),
        };
      }

      let curRoot = cloneNode(state.root);
      let firstSrc = '';
      let firstDest = '';
      const movedTargets: string[] = [];

      for (const srcArg of sources) {
        const srcAbs = resolvePath(state.cwd, srcArg, state.users, state.currentUser);
        const srcNode = getNode(curRoot, srcAbs);
        if (!srcNode) {
          return {
            nextState: state,
            output: '',
            error: `mv: cannot stat '${srcArg}': No such file or directory`,
            action: mkAction({ type: 'mv' }),
          };
        }
        const finalDest =
          destNode && destNode.kind === 'dir'
            ? destAbs === '/'
              ? `/${basename(srcAbs)}`
              : `${destAbs}/${basename(srcAbs)}`
            : destAbs;

        if (finalDest === srcAbs) continue;
        const parentCheck = getNode(curRoot, dirname(finalDest));
        if (!parentCheck || parentCheck.kind !== 'dir') {
          return {
            nextState: state,
            output: '',
            error: `mv: cannot move '${srcArg}' to '${destArg}': No such file or directory`,
            action: mkAction({ type: 'mv' }),
          };
        }

        const removed = deleteNode(curRoot, srcAbs);
        if (!removed) continue;
        const placed = setNode(removed, finalDest, { ...cloneNode(srcNode), name: basename(finalDest) });
        if (placed) curRoot = placed;
        if (!firstSrc) firstSrc = srcAbs;
        if (!firstDest) firstDest = finalDest;
        movedTargets.push(finalDest);
      }

      return {
        nextState: { ...state, root: curRoot },
        output: '',
        error: null,
        action: mkAction({
          type: 'mv',
          sourcePath: firstSrc,
          destPath: firstDest,
          targetPaths: movedTargets,
        }),
      };
    }

    case 'cp': {
      let recursive = false;
      const operands: string[] = [];
      for (const arg of args) {
        if (arg === '-r' || arg === '-R' || arg === '-a') recursive = true;
        else if (!arg.startsWith('-')) operands.push(arg);
      }
      if (operands.length < 2) {
        return {
          nextState: state,
          output: '',
          error: 'cp: missing destination file operand',
          action: mkAction({ type: 'cp' }),
        };
      }

      const destArg = operands[operands.length - 1];
      const sources = operands.slice(0, -1);
      const destAbs = resolvePath(state.cwd, destArg, state.users, state.currentUser);
      const destNode = getNode(state.root, destAbs);

      if (sources.length > 1 && (!destNode || destNode.kind !== 'dir')) {
        return {
          nextState: state,
          output: '',
          error: `cp: target '${destArg}' is not a directory`,
          action: mkAction({ type: 'cp' }),
        };
      }

      let curRoot = cloneNode(state.root);
      let firstSrc = '';
      let firstDest = '';
      const copiedTargets: string[] = [];

      for (const srcArg of sources) {
        const srcAbs = resolvePath(state.cwd, srcArg, state.users, state.currentUser);
        const srcNode = getNode(curRoot, srcAbs);
        if (!srcNode) {
          return {
            nextState: state,
            output: '',
            error: `cp: cannot stat '${srcArg}': No such file or directory`,
            action: mkAction({ type: 'cp' }),
          };
        }
        if (srcNode.kind === 'dir' && !recursive) {
          return {
            nextState: state,
            output: '',
            error: `cp: -r not specified; omitting directory '${srcArg}'`,
            action: mkAction({ type: 'cp' }),
          };
        }

        const finalDest =
          destNode && destNode.kind === 'dir'
            ? destAbs === '/'
              ? `/${basename(srcAbs)}`
              : `${destAbs}/${basename(srcAbs)}`
            : destAbs;

        if (finalDest === srcAbs || finalDest.startsWith(`${srcAbs}/`)) {
          return {
            nextState: state,
            output: '',
            error: `cp: cannot copy a directory, '${srcArg}', into itself`,
            action: mkAction({ type: 'cp' }),
          };
        }

        const parentCheck = getNode(curRoot, dirname(finalDest));
        if (!parentCheck || parentCheck.kind !== 'dir') {
          return {
            nextState: state,
            output: '',
            error: `cp: cannot create '${destArg}': No such file or directory`,
            action: mkAction({ type: 'cp' }),
          };
        }

        const placed = setNode(curRoot, finalDest, { ...cloneNode(srcNode), name: basename(finalDest) });
        if (placed) curRoot = placed;
        if (!firstSrc) firstSrc = srcAbs;
        if (!firstDest) firstDest = finalDest;
        copiedTargets.push(finalDest);
      }

      return {
        nextState: { ...state, root: curRoot },
        output: '',
        error: null,
        action: mkAction({
          type: 'cp',
          sourcePath: firstSrc,
          destPath: firstDest,
          targetPaths: copiedTargets,
        }),
      };
    }

    case 'rm': {
      let recursive = false;
      let force = false;
      const targets: string[] = [];

      for (const arg of args) {
        if (arg.startsWith('-') && arg.length > 1) {
          if (arg.includes('r') || arg.includes('R')) recursive = true;
          if (arg.includes('f')) force = true;
        } else {
          targets.push(arg);
        }
      }

      if (targets.length === 0) {
        return {
          nextState: state,
          output: '',
          error: 'rm: missing operand',
          action: mkAction({ type: 'rm' }),
        };
      }

      let curRoot = cloneNode(state.root);
      const removedPaths: string[] = [];

      for (const t of targets) {
        const abs = resolvePath(state.cwd, t, state.users, state.currentUser);
        if (abs === '/' || abs === '/home' || abs === '/home/zoo') {
          return {
            nextState: state,
            output: '',
            error: `rm: refusing to remove critical directory '${t}'`,
            action: mkAction({ type: 'rm' }),
          };
        }
        const node = getNode(curRoot, abs);
        if (!node) {
          if (force) continue;
          return {
            nextState: state,
            output: '',
            error: `rm: cannot remove '${t}': No such file or directory`,
            action: mkAction({ type: 'rm' }),
          };
        }
        if (node.kind === 'dir' && !recursive) {
          return {
            nextState: state,
            output: '',
            error: `rm: cannot remove '${t}': Is a directory (use rm -r)`,
            action: mkAction({ type: 'rm' }),
          };
        }
        const updated = deleteNode(curRoot, abs);
        if (updated) {
          curRoot = updated;
          removedPaths.push(abs);
        }
      }

      const nextCwd = getNode(curRoot, state.cwd) ? state.cwd : '/home/zoo';
      return {
        nextState: { ...state, root: curRoot, cwd: nextCwd },
        output: '',
        error: null,
        action: mkAction({ type: 'rm', targetPaths: removedPaths }),
      };
    }

    case 'rmdir': {
      const targets = args.filter((a) => !a.startsWith('-'));
      if (targets.length === 0) {
        return {
          nextState: state,
          output: '',
          error: 'rmdir: missing operand',
          action: mkAction({ type: 'rmdir' }),
        };
      }

      let curRoot = cloneNode(state.root);
      const removedPaths: string[] = [];

      for (const t of targets) {
        const abs = resolvePath(state.cwd, t, state.users, state.currentUser);
        const node = getNode(curRoot, abs);
        if (!node) {
          return {
            nextState: state,
            output: '',
            error: `rmdir: failed to remove '${t}': No such file or directory`,
            action: mkAction({ type: 'rmdir' }),
          };
        }
        if (node.kind !== 'dir') {
          return {
            nextState: state,
            output: '',
            error: `rmdir: failed to remove '${t}': Not a directory`,
            action: mkAction({ type: 'rmdir' }),
          };
        }
        if (node.children && Object.keys(node.children).length > 0) {
          return {
            nextState: state,
            output: '',
            error: `rmdir: failed to remove '${t}': Directory not empty`,
            action: mkAction({ type: 'rmdir', targetPaths: [abs] }),
          };
        }
        const updated = deleteNode(curRoot, abs);
        if (updated) {
          curRoot = updated;
          removedPaths.push(abs);
        }
      }

      return {
        nextState: { ...state, root: curRoot },
        output: '',
        error: null,
        action: mkAction({ type: 'rmdir', targetPaths: removedPaths }),
      };
    }

    case 'chmod': {
      if (args.length < 2) {
        return {
          nextState: state,
          output: '',
          error: 'chmod: usage: chmod <mode> <file...>',
          action: mkAction({ type: 'chmod' }),
        };
      }
      const modeSpec = args[0];
      const files = args.slice(1);
      let curRoot = cloneNode(state.root);
      const modifiedPaths: string[] = [];

      for (const f of files) {
        const abs = resolvePath(state.cwd, f, state.users, state.currentUser);
        const node = getNode(curRoot, abs);
        if (!node) {
          return {
            nextState: state,
            output: '',
            error: `chmod: cannot access '${f}': No such file or directory`,
            action: mkAction({ type: 'chmod' }),
          };
        }
        const nextMode = parseChmod(modeSpec, node.mode);
        if (nextMode === null) {
          return {
            nextState: state,
            output: '',
            error: `chmod: invalid mode: '${modeSpec}'`,
            action: mkAction({ type: 'chmod' }),
          };
        }
        const updatedNode: VNode = { ...cloneNode(node), mode: nextMode };
        const updatedRoot = setNode(curRoot, abs, updatedNode);
        if (updatedRoot) curRoot = updatedRoot;
        modifiedPaths.push(abs);
      }

      return {
        nextState: { ...state, root: curRoot },
        output: '',
        error: null,
        action: mkAction({ type: 'chmod', targetPaths: modifiedPaths }),
      };
    }

    case 'groups': {
      const targetUser = args[0] ?? state.currentUser;
      const acct = state.users[targetUser];
      if (!acct) {
        return {
          nextState: state,
          output: '',
          error: `groups: '${targetUser}': no such user`,
          action: mkAction({ type: 'groups' }),
        };
      }
      return {
        nextState: state,
        output: `${targetUser} : ${acct.groups.join(' ')}`,
        error: null,
        action: mkAction({ type: 'groups', fingerUser: targetUser }),
      };
    }

    case 'man': {
      if (args.length === 0) {
        return {
          nextState: state,
          output: '',
          error: 'What manual page do you want?\nFor example, try \'man ls\'.',
          action: mkAction({ type: 'man' }),
        };
      }
      if (args[0] === '-k') {
        const kw = (args[1] ?? '').toLowerCase();
        if (!kw) {
          return {
            nextState: state,
            output: '',
            error: 'apropos what?',
            action: mkAction({ type: 'man' }),
          };
        }
        const lines = Object.entries(MAN_PAGES)
          .filter(([k, info]) => k.includes(kw) || info.summary.includes(kw) || info.desc.toLowerCase().includes(kw))
          .map(([k, info]) => `${k} (1) - ${info.summary}`);
        return {
          nextState: state,
          output: lines.length > 0 ? lines.join('\n') : `${kw}: nothing appropriate.`,
          error: null,
          action: mkAction({ type: 'man', manTopic: `-k ${kw}` }),
        };
      }
      const topic = args[0].toLowerCase();
      const page = MAN_PAGES[topic];
      if (!page) {
        return {
          nextState: state,
          output: '',
          error: `No manual entry for ${topic}`,
          action: mkAction({ type: 'man', manTopic: topic }),
        };
      }
      return {
        nextState: state,
        output:
          `NAME\n    ${topic} - ${page.summary}\n\nSYNOPSIS\n    ${page.synopsis}\n\nDESCRIPTION\n    ${page.desc}`,
        error: null,
        action: mkAction({ type: 'man', manTopic: topic }),
      };
    }

    case 'finger': {
      const target = args[0];
      if (!target) {
        const rows = ['Login    Name                 TTY    Office'];
        for (const u of Object.values(state.users)) {
          rows.push(
            `${u.username.padEnd(8)} ${u.fullName.padEnd(20)} pts/0  ${u.office ?? 'Main Hall'}`,
          );
        }
        return {
          nextState: state,
          output: rows.join('\n'),
          error: null,
          action: mkAction({ type: 'finger' }),
        };
      }
      const acct = state.users[target];
      if (!acct) {
        return {
          nextState: state,
          output: '',
          error: `finger: ${target}: no such user.`,
          action: mkAction({ type: 'finger' }),
        };
      }
      return {
        nextState: state,
        output:
          `Login: ${acct.username.padEnd(18)} Name: ${acct.fullName}\n` +
          `Directory: ${acct.home.padEnd(14)} Shell: ${acct.shell}\n` +
          `Office: ${acct.office ?? 'Main Hall'}\n` +
          `Plan: ${acct.plan ?? 'No Plan.'}`,
        error: null,
        action: mkAction({ type: 'finger', fingerUser: target }),
      };
    }

    case 'find': {
      let startArg = '.';
      let namePattern = '*';
      let typeFilter: 'f' | 'd' | null = null;
      let idx = 0;

      if (args[0] && !args[0].startsWith('-')) {
        startArg = args[0];
        idx = 1;
      }
      while (idx < args.length) {
        if (args[idx] === '-name' && args[idx + 1]) {
          namePattern = args[idx + 1];
          idx += 2;
        } else if (args[idx] === '-type' && (args[idx + 1] === 'f' || args[idx + 1] === 'd')) {
          typeFilter = args[idx + 1] as 'f' | 'd';
          idx += 2;
        } else {
          idx += 1;
        }
      }

      const startAbs = resolvePath(state.cwd, startArg, state.users, state.currentUser);
      const startNode = getNode(state.root, startAbs);
      if (!startNode) {
        return {
          nextState: state,
          output: '',
          error: `find: '${startArg}': No such file or directory`,
          action: mkAction({ type: 'find' }),
        };
      }

      const re = globToRegex(namePattern);
      const outLines: string[] = [];
      const hitAbs: string[] = [];

      function walk(node: VNode, absPath: string, displayPath: string) {
        const typeOk =
          !typeFilter ||
          (typeFilter === 'f' && node.kind === 'file') ||
          (typeFilter === 'd' && node.kind === 'dir');
        const nameOk = re.test(node.name);
        if (typeOk && nameOk) {
          outLines.push(displayPath);
          hitAbs.push(absPath);
        }
        if (node.kind === 'dir' && node.children) {
          for (const childName of Object.keys(node.children).sort()) {
            const childAbs = absPath === '/' ? `/${childName}` : `${absPath}/${childName}`;
            const childDisp =
              displayPath === '.'
                ? `./${childName}`
                : displayPath.endsWith('/')
                  ? `${displayPath}${childName}`
                  : `${displayPath}/${childName}`;
            walk(node.children[childName], childAbs, childDisp);
          }
        }
      }

      walk(startNode, startAbs, startArg);
      return {
        nextState: state,
        output: outLines.join('\n'),
        error: null,
        action: mkAction({ type: 'find', targetPaths: hitAbs, matchedPaths: hitAbs }),
      };
    }

    case 'lpr': {
      let printer = 'lp';
      const files: string[] = [];
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-P' && args[i + 1]) {
          printer = args[i + 1];
          i++;
        } else if (args[i].startsWith('-P') && args[i].length > 2) {
          printer = args[i].slice(2);
        } else if (!args[i].startsWith('-')) {
          files.push(args[i]);
        }
      }
      if (!state.printQueues[printer]) {
        return {
          nextState: state,
          output: '',
          error: `lpr: The printer or class '${printer}' does not exist.`,
          action: mkAction({ type: 'lpr', printer }),
        };
      }
      if (files.length === 0) {
        return {
          nextState: state,
          output: '',
          error: 'lpr: missing file operand',
          action: mkAction({ type: 'lpr', printer }),
        };
      }

      const nextQueues = deepClone(state.printQueues);
      let nextJobId = state.nextJobId;
      const queuedIds: number[] = [];

      for (const f of files) {
        const abs = resolvePath(state.cwd, f, state.users, state.currentUser);
        const node = getNode(state.root, abs);
        if (!node || node.kind !== 'file') {
          return {
            nextState: state,
            output: '',
            error: `lpr: Error - unable to access '${f}'`,
            action: mkAction({ type: 'lpr', printer }),
          };
        }
        const jobId = nextJobId++;
        nextQueues[printer].push({
          id: jobId,
          printer,
          owner: state.currentUser,
          file: basename(abs),
          sizeBytes: node.size || 128,
          status: nextQueues[printer].length === 0 ? 'active' : 'queued',
        });
        queuedIds.push(jobId);
      }

      return {
        nextState: { ...state, printQueues: nextQueues, nextJobId },
        output: `Queued on '${printer}' (job ${queuedIds.map((id) => `#${id}`).join(', ')}).`,
        error: null,
        action: mkAction({ type: 'lpr', printer, jobId: queuedIds[queuedIds.length - 1] }),
      };
    }

    case 'lpq': {
      let printer = 'lp';
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-P' && args[i + 1]) {
          printer = args[i + 1];
          i++;
        } else if (args[i].startsWith('-P') && args[i].length > 2) {
          printer = args[i].slice(2);
        }
      }
      const queue = state.printQueues[printer];
      if (!queue) {
        return {
          nextState: state,
          output: '',
          error: `lpq: Unknown destination '${printer}'.`,
          action: mkAction({ type: 'lpq', printer }),
        };
      }
      if (queue.length === 0) {
        return {
          nextState: state,
          output: `${printer} is ready\nno entries`,
          error: null,
          action: mkAction({ type: 'lpq', printer }),
        };
      }
      const lines = [
        `${printer} is ready and printing`,
        'Rank    Owner   Job     File(s)                         Total Size',
      ];
      queue.forEach((job, idx) => {
        const rank = idx === 0 ? 'active' : `${idx}`;
        lines.push(
          `${rank.padEnd(7)} ${job.owner.padEnd(7)} ${String(job.id).padEnd(7)} ${job.file.padEnd(31)} ${job.sizeBytes} bytes`,
        );
      });
      return {
        nextState: state,
        output: lines.join('\n'),
        error: null,
        action: mkAction({ type: 'lpq', printer }),
      };
    }

    case 'lprm': {
      let printer = 'lp';
      const rest: string[] = [];
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-P' && args[i + 1]) {
          printer = args[i + 1];
          i++;
        } else if (args[i].startsWith('-P') && args[i].length > 2) {
          printer = args[i].slice(2);
        } else {
          rest.push(args[i]);
        }
      }
      const queue = state.printQueues[printer];
      if (!queue) {
        return {
          nextState: state,
          output: '',
          error: `lprm: Unknown destination '${printer}'.`,
          action: mkAction({ type: 'lprm', printer }),
        };
      }
      if (queue.length === 0) {
        return {
          nextState: state,
          output: `lprm: No active jobs on ${printer}`,
          error: null,
          action: mkAction({ type: 'lprm', printer }),
        };
      }

      const nextQueues = deepClone(state.printQueues);
      const argTarget = rest[0];
      let removedId: number | undefined;

      if (argTarget === '-') {
        nextQueues[printer] = nextQueues[printer].filter((j) => j.owner !== state.currentUser);
      } else {
        const targetId = argTarget ? Number(argTarget) : nextQueues[printer][0].id;
        const found = nextQueues[printer].find((j) => j.id === targetId);
        if (!found) {
          return {
            nextState: state,
            output: '',
            error: `lprm: Job ID ${argTarget} not found in queue '${printer}'.`,
            action: mkAction({ type: 'lprm', printer }),
          };
        }
        removedId = found.id;
        nextQueues[printer] = nextQueues[printer].filter((j) => j.id !== targetId);
      }
      if (nextQueues[printer].length > 0) {
        nextQueues[printer][0].status = 'active';
      }

      return {
        nextState: { ...state, printQueues: nextQueues },
        output: removedId ? `Job #${removedId} canceled on '${printer}'.` : `Canceled all your jobs on '${printer}'.`,
        error: null,
        action: mkAction({ type: 'lprm', printer, jobId: removedId }),
      };
    }

    case 'df': {
      if (args.includes('-i')) {
        const rawInodes = state.ops?.inodes ?? [
          { filesystem: '/dev/vda2', total: 4194304, used: 184200, mounted: '/' },
        ];
        const shardsStillThere = Boolean(getNode(state.root, '/tmp/cache-shards'));
        const inodes = rawInodes.map((d) =>
          d.used >= d.total && !shardsStillThere ? { ...d, used: 184200 } : d,
        );
        const header = 'Filesystem        Inodes    IUsed    IFree IUse% Mounted on';
        const rows = inodes.map((d) => {
          const free = Math.max(0, d.total - d.used);
          const pct = `${Math.round((d.used / Math.max(1, d.total)) * 100)}%`;
          return `${d.filesystem.padEnd(15)} ${String(d.total).padStart(8)} ${String(d.used).padStart(8)} ${String(free).padStart(8)} ${pct.padStart(5)} ${d.mounted}`;
        });
        return {
          nextState: state,
          output: [header, ...rows].join('\n'),
          error: null,
          action: mkAction({ type: 'storage' }),
        };
      }
      const human = args.includes('-h');
      const fmtSize = (kb: number) => {
        if (!human) return String(kb);
        if (kb >= 1048576) return `${(kb / 1048576).toFixed(1)}G`;
        if (kb >= 1024) return `${Math.round(kb / 1024)}M`;
        return `${kb}K`;
      };
      const header = human
        ? 'Filesystem      Size  Used Avail Use% Mounted on'
        : 'Filesystem     1K-blocks      Used Available Use% Mounted on';
      const rows = state.disks.map((d) => {
        const pct = `${Math.round((d.usedKb / d.sizeKb) * 100)}%`;
        return `${d.filesystem.padEnd(15)} ${fmtSize(d.sizeKb).padStart(7)} ${fmtSize(d.usedKb).padStart(7)} ${fmtSize(d.availKb).padStart(8)} ${pct.padStart(4)} ${d.mount}`;
      });
      return {
        nextState: state,
        output: [header, ...rows].join('\n'),
        error: null,
        action: mkAction({ type: 'df' }),
      };
    }

    case 'ps': {
      const header = 'USER       PID %CPU %MEM STAT TTY    TIME COMMAND';
      let procs = state.processes;
      const pFlagIdx = args.findIndex((a) => a === '-p' || /^-p\d+$/.test(a));
      if (pFlagIdx !== -1) {
        const pidStr = args[pFlagIdx] === '-p' ? args[pFlagIdx + 1] : args[pFlagIdx].slice(2);
        const targetPid = Number(pidStr);
        if (Number.isInteger(targetPid)) {
          procs = procs.filter((p) => p.pid === targetPid);
        }
      }
      const rows = procs.map(
        (p) =>
          `${p.user.padEnd(8)} ${String(p.pid).padStart(5)} ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${p.stat.padEnd(4)} ${p.tty.padEnd(6)} ${p.time.padStart(4)} ${p.command}`,
      );
      return {
        nextState: state,
        output: [header, ...rows].join('\n'),
        error: null,
        action: mkAction({ type: 'ps' }),
      };
    }

    case 'grep': {
      let ignoreCase = false;
      let invert = false;
      let lineNumbers = false;
      let countOnly = false;
      const operands: string[] = [];

      for (const arg of args) {
        if (arg.startsWith('-') && arg.length > 1) {
          if (arg.includes('i')) ignoreCase = true;
          if (arg.includes('v')) invert = true;
          if (arg.includes('n')) lineNumbers = true;
          if (arg.includes('c')) countOnly = true;
        } else {
          operands.push(arg);
        }
      }

      if (operands.length === 0) {
        return {
          nextState: state,
          output: '',
          error: 'grep: missing search pattern',
          action: mkAction({ type: 'grep' }),
        };
      }

      const pattern = operands[0];
      const files = operands.slice(1);
      const matcher = (line: string) => {
        const hay = ignoreCase ? line.toLowerCase() : line;
        const needle = ignoreCase ? pattern.toLowerCase() : pattern;
        const hit = hay.includes(needle);
        return invert ? !hit : hit;
      };

      if (files.length === 0) {
        if (stdin === null) {
          return {
            nextState: state,
            output: '',
            error: 'grep: specify a file or pipe input via |',
            action: mkAction({ type: 'grep' }),
          };
        }
        const lines = stdin.split('\n');
        const matched: string[] = [];
        lines.forEach((line, idx) => {
          if (line !== '' && matcher(line)) {
            matched.push(lineNumbers ? `${idx + 1}:${line}` : line);
          }
        });
        return {
          nextState: state,
          output: countOnly ? String(matched.length) : matched.join('\n'),
          error: null,
          action: mkAction({ type: 'grep' }),
        };
      }

      const out: string[] = [];
      const searchedPaths: string[] = [];
      for (const f of files) {
        const abs = resolvePath(state.cwd, f, state.users, state.currentUser);
        const node = getNode(state.root, abs);
        if (!node || node.kind !== 'file') {
          return {
            nextState: state,
            output: '',
            error: `grep: ${f}: No such file`,
            action: mkAction({ type: 'grep' }),
          };
        }
        searchedPaths.push(abs);
        const lines = (node.content ?? '').split('\n');
        let fileCount = 0;
        lines.forEach((line, idx) => {
          if (line !== '' && matcher(line)) {
            fileCount++;
            if (!countOnly) {
              const prefix = files.length > 1 ? `${f}:` : '';
              const num = lineNumbers ? `${idx + 1}:` : '';
              out.push(`${prefix}${num}${line}`);
            }
          }
        });
        if (countOnly) {
          out.push(files.length > 1 ? `${f}:${fileCount}` : String(fileCount));
        }
      }

      return {
        nextState: state,
        output: out.join('\n'),
        error: null,
        action: mkAction({ type: 'grep', targetPaths: searchedPaths }),
      };
    }

    case 'kill': {
      let signal = 'TERM';
      const pidArgs: string[] = [];
      for (const arg of args) {
        if (arg === '-9' || arg === '-KILL' || arg === '-SIGKILL') {
          signal = 'KILL (-9)';
        } else if (arg === '-15' || arg === '-TERM' || arg === '-SIGTERM') {
          signal = 'TERM (-15)';
        } else if (!arg.startsWith('-')) {
          pidArgs.push(arg);
        }
      }

      if (pidArgs.length === 0) {
        return {
          nextState: state,
          output: '',
          error: 'kill: usage: kill [-9] <pid>',
          action: mkAction({ type: 'kill' }),
        };
      }

      const pid = Number(pidArgs[0]);
      if (!Number.isInteger(pid)) {
        return {
          nextState: state,
          output: '',
          error: `kill: (${pidArgs[0]}) - Arguments must be process IDs`,
          action: mkAction({ type: 'kill' }),
        };
      }

      const targetProc = state.processes.find((p) => p.pid === pid);
      if (!targetProc) {
        return {
          nextState: state,
          output: '',
          error: `kill: (${pid}) - No such process`,
          action: mkAction({ type: 'kill' }),
        };
      }

      if (targetProc.user === 'root' && state.currentUser !== 'root') {
        return {
          nextState: state,
          output: '',
          error: `kill: (${pid}) - Operation not permitted (owned by root)`,
          action: mkAction({ type: 'kill' }),
        };
      }

      const nextProcesses = state.processes.filter((p) => p.pid !== pid);
      const nextOps = state.ops
        ? {
            ...deepClone(state.ops),
            sockets: state.ops.sockets.filter((s) => s.pid !== pid),
          }
        : undefined;
      return {
        nextState: nextOps ? { ...state, processes: nextProcesses, ops: nextOps } : { ...state, processes: nextProcesses },
        output: `Sent ${signal} to PID ${pid} (${targetProc.command}).`,
        error: null,
        action: mkAction({ type: 'kill', killedPid: pid, signal }),
      };
    }

    case 'nix':
    case 'nix-shell':
    case 'nix-store':
    case 'nix-collect-garbage':
    case 'nixos-rebuild':
    case 'darwin-rebuild':
    case 'home-manager':
    case 'direnv':
    case 'devenv':
    case 'nh':
    case 'sops':
    case 'disko':
    case 'ln':
    case 'readlink':
    case 'which':
    case 'git':
      return runNixCommand(cmd, args, segmentRaw, state);

    case 'head':
    case 'tail':
    case 'wc':
    case 'sort':
    case 'uniq':
    case 'cut':
    case 'sed':
    case 'awk':
    case 'jq':
    case 'tar':
    case 'du':
    case 'env':
    case 'export':
    case 'systemctl':
    case 'journalctl':
    case 'crontab':
    case 'ss':
    case 'ip':
    case 'curl':
    case 'dig':
    case 'ssh':
    case 'ssh-keygen':
    case 'bash':
    case 'shellcheck':
    case 'xargs':
    case 'apt':
    case 'dpkg':
    case 'ldd':
    case 'nano':
    case 'vim':
    case 'chown':
    case 'lsblk':
    case 'lsof':
    case 'free':
    case 'uptime':
    case 'dmesg':
    case 'vmstat':
    case 'iostat':
    case 'ufw':
    case 'nft':
    case 'unshare':
    case 'lsns':
    case 'strace':
      return runOpsCommand(cmd, args, segmentRaw, state, stdin);

    default:
      return {
        nextState: state,
        output: '',
        error: `${cmd}: command not found (type 'help' to see supported commands)`,
        action: mkAction({ type: 'none' }),
      };
  }
}

function splitCommandSequence(input: string): { cmd: string; op: '&&' | ';' | null }[] {
  const parts: { cmd: string; op: '&&' | ';' | null }[] = [];
  let cur = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === quote) quote = null;
      cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (ch === '&' && input[i + 1] === '&') {
      parts.push({ cmd: cur.trim(), op: '&&' });
      cur = '';
      i++;
    } else if (ch === ';') {
      parts.push({ cmd: cur.trim(), op: ';' });
      cur = '';
    } else {
      cur += ch;
    }
  }
  parts.push({ cmd: cur.trim(), op: null });
  return parts;
}

export function formatPrompt(state: LinuxState): string {
  const home = state.users[state.currentUser]?.home ?? `/home/${state.currentUser}`;
  const dispCwd = state.cwd === home ? '~' : state.cwd.startsWith(`${home}/`) ? `~${state.cwd.slice(home.length)}` : state.cwd;
  return `${state.currentUser}:${dispCwd}$`;
}

function applyRedirectTarget(
  curState: LinuxState,
  spec: RedirectTarget,
  text: string,
  commandLine: string,
  lastAction: VisualAction,
): { nextState: LinuxState; error: string | null; action: VisualAction } {
  if (spec.target === '/dev/null') {
    return {
      nextState: curState,
      error: null,
      action: {
        ...lastAction,
        type: 'redirect',
        rawCommand: commandLine,
        destPath: '/dev/null',
        targetPaths: ['/dev/null'],
        redirectMode: spec.mode,
      },
    };
  }

  const targetAbs = resolvePath(curState.cwd, spec.target, curState.users, curState.currentUser);
  const parentDir = getNode(curState.root, dirname(targetAbs));
  if (!parentDir || parentDir.kind !== 'dir') {
    return {
      nextState: curState,
      error: `bash: ${spec.target}: No such file or directory`,
      action: lastAction,
    };
  }
  const existing = getNode(curState.root, targetAbs);
  if (existing && existing.kind === 'dir') {
    return {
      nextState: curState,
      error: `bash: ${spec.target}: Is a directory`,
      action: lastAction,
    };
  }

  const prevBody = spec.mode === 'append' && existing?.content ? existing.content : '';
  const added = text ? (text.endsWith('\n') ? text : `${text}\n`) : '';
  const newContent =
    spec.mode === 'append'
      ? `${prevBody}${prevBody && !prevBody.endsWith('\n') ? '\n' : ''}${added}`
      : added;

  const updatedRoot = setNode(curState.root, targetAbs, {
    name: basename(targetAbs),
    kind: 'file',
    owner: curState.currentUser,
    group: 'keepers',
    mode: existing?.mode ?? 0o644,
    size: newContent.length,
    modified: 'Dec 09 10:05',
    content: newContent,
  });

  return {
    nextState: updatedRoot ? { ...curState, root: updatedRoot } : curState,
    error: null,
    action: {
      ...lastAction,
      type: 'redirect',
      rawCommand: commandLine,
      destPath: targetAbs,
      targetPaths: [targetAbs],
      redirectMode: spec.mode,
    },
  };
}

function runPipeline(state: LinuxState, commandLine: string): {
  nextState: LinuxState;
  output: string;
  error: string | null;
  exitCode: number;
  action: VisualAction;
  clearScreen: boolean;
} {
  const pipelineRaw = splitPipeline(commandLine);
  if (pipelineRaw.some((s) => s.length === 0)) {
    return {
      nextState: state,
      output: '',
      error: 'bash: syntax error near unexpected token `|\'',
      exitCode: 1,
      action: { type: 'none', rawCommand: commandLine, cwd: state.cwd },
      clearScreen: false,
    };
  }

  let curState = state;
  let pipeInput: string | null = null;
  let finalError: string | null = null;
  let exitCode = 0;
  let lastAction: VisualAction = { type: 'none', rawCommand: commandLine, cwd: state.cwd };
  let clearScreen = false;
  const stages: PipeStageSnapshot[] = [];

  for (let i = 0; i < pipelineRaw.length; i++) {
    const isLast = i === pipelineRaw.length - 1;
    const { cmdStr, stdout: stdoutRedir, stderr: stderrRedir, mergeStderrToStdout } = parseRedirection(
      pipelineRaw[i],
    );

    const res = executeSingleCommand(cmdStr, curState, pipeInput);
    curState = res.nextState;
    lastAction = res.action;
    if (res.clearScreen) clearScreen = true;

    let stageOut = res.output;
    let stageErr = res.error;
    if (stageErr) exitCode = 1;

    // 2>&1 redirects stderr stream into stdout stream
    if (mergeStderrToStdout && stageErr) {
      stageOut = [stageOut, stageErr].filter(Boolean).join('\n');
      stageErr = null;
    }

    // 2> or 2>> captures or discards stderr independently of stdout
    if (stderrRedir) {
      const wrErr = applyRedirectTarget(curState, stderrRedir, stageErr ?? '', commandLine, lastAction);
      curState = wrErr.nextState;
      lastAction = wrErr.action;
      if (wrErr.error) {
        finalError = wrErr.error;
        exitCode = 1;
        pipeInput = stageOut;
        break;
      }
      stageErr = null;
    }

    if (stageErr) {
      finalError = stageErr;
      pipeInput = stageOut;
      break;
    }

    if (stdoutRedir) {
      const wrOut = applyRedirectTarget(curState, stdoutRedir, stageOut, commandLine, lastAction);
      curState = wrOut.nextState;
      lastAction = wrOut.action;
      if (wrOut.error) {
        finalError = wrOut.error;
        exitCode = 1;
        stageOut = '';
        break;
      }
      stageOut = '';
    }

    stages.push({
      label: cmdStr,
      lines: stageOut ? stageOut.split('\n') : [],
    });

    pipeInput = stageOut;

    if (!isLast && stageOut === '' && stageErr === null && stdoutRedir) {
      pipeInput = '';
    }
  }

  const finalOutput = pipeInput ?? '';

  if (pipelineRaw.length > 1 && !finalError) {
    lastAction = {
      ...lastAction,
      type: 'pipe',
      rawCommand: commandLine,
      pipeStages: stages,
    };
  }

  return {
    nextState: curState,
    output: finalOutput,
    error: finalError,
    exitCode: finalError ? 1 : exitCode,
    action: lastAction,
    clearScreen,
  };
}

export function runShellCommand(state: LinuxState, rawInput: string): CommandResult {
  const trimmed = rawInput.trim();
  const prompt = formatPrompt(state);

  if (!trimmed) {
    return {
      nextState: state,
      output: '',
      error: null,
      action: { type: 'none', rawCommand: '', cwd: state.cwd },
    };
  }

  const sequence = splitCommandSequence(trimmed);
  let curState = state;
  const outputs: string[] = [];
  let finalError: string | null = null;
  let lastExitCode = 0;
  let lastAction: VisualAction = { type: 'none', rawCommand: trimmed, cwd: state.cwd };
  let clearScreen = false;

  for (const part of sequence) {
    if (!part.cmd) continue;
    const res = runPipeline(curState, part.cmd);
    curState = res.nextState;
    lastAction = res.action;
    lastExitCode = res.exitCode;
    if (res.clearScreen) clearScreen = true;
    if (res.output) outputs.push(res.output);
    if (res.error) {
      finalError = res.error;
      if (part.op === '&&') break;
    } else {
      finalError = null;
    }
  }

  const finalOutput = outputs.join('\n');
  const nextHistory = clearScreen
    ? []
    : [
        ...curState.history,
        {
          id: curState.history.length + 1,
          prompt,
          command: trimmed,
          output: finalOutput,
          error: finalError,
          cwd: curState.cwd,
        },
      ];

  const nextOpsFinal = {
    ...(curState.ops ? deepClone(curState.ops) : createDefaultOpsState(false)),
    lastExitCode,
  };

  const finalState: LinuxState = {
    ...curState,
    ops: nextOpsFinal,
    history: nextHistory,
    lastAction: { ...lastAction, rawCommand: trimmed },
  };

  return {
    nextState: finalState,
    output: finalOutput,
    error: finalError,
    action: finalState.lastAction,
    clearScreen,
  };
}

export { formatOctal, formatPermissions };
