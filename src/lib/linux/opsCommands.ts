import type { CommandResult, LinuxOpsState, LinuxState, VisualAction, VNode } from './types';
import { basename, deepClone, dirname, getNode, resolvePath, setNode } from './vfs';

export function createDefaultOpsState(brokenIncident = false): LinuxOpsState {
  const healthyHttpBody = JSON.stringify({ status: 'ok', service: 'api', version: '2.4' });
  const brokenHttpBody = JSON.stringify({
    status: 'down',
    error: 'api.service failed to start (invalid PORT in /srv/app/app.conf)',
  });

  return {
    env: {
      PATH: '/home/zoo/.nix-profile/bin:/usr/local/bin:/usr/bin:/bin',
      HOME: '/home/zoo',
      USER: 'zoo',
      SHELL: '/bin/bash',
      LANG: 'en_US.UTF-8',
      APP_ENV: brokenIncident ? 'incident-prod' : 'staging',
    },
    services: {
      'nginx.service': {
        name: 'nginx.service',
        description: 'High performance web server and reverse proxy',
        loadState: 'loaded',
        activeState: 'active',
        subState: 'running',
        enabled: true,
        pid: 410,
        memoryMb: 18,
        port: 80,
      },
      'api.service': {
        name: 'api.service',
        description: 'Zoo telemetry JSON backend service',
        loadState: 'loaded',
        activeState: brokenIncident ? 'failed' : 'active',
        subState: brokenIncident ? 'failed' : 'running',
        enabled: true,
        pid: brokenIncident ? null : 1820,
        memoryMb: brokenIncident ? 0 : 64,
        port: 8080,
      },
      'postgres.service': {
        name: 'postgres.service',
        description: 'PostgreSQL relational database server',
        loadState: 'loaded',
        activeState: 'active',
        subState: 'running',
        enabled: true,
        pid: 620,
        memoryMb: 128,
        port: 5432,
      },
    },
    journal: brokenIncident
      ? [
          {
            timestamp: 'Dec 09 02:10:01',
            unit: 'nginx.service',
            priority: 'info',
            message: 'Started High performance web server on 0.0.0.0:80.',
          },
          {
            timestamp: 'Dec 09 02:11:14',
            unit: 'api.service',
            priority: 'err',
            message: 'FATAL: invalid PORT=badport in /srv/app/app.conf (expected numeric port 8080).',
          },
          {
            timestamp: 'Dec 09 02:11:14',
            unit: 'systemd',
            priority: 'err',
            message: 'api.service: Main process exited, code=exited, status=1/FAILURE',
          },
          {
            timestamp: 'Dec 09 02:12:00',
            unit: 'nginx.service',
            priority: 'warn',
            message: 'upstream timed out connecting to 127.0.0.1:8080/health',
          },
        ]
      : [
          {
            timestamp: 'Dec 09 02:00:01',
            unit: 'postgres.service',
            priority: 'info',
            message: 'database system is ready to accept connections on port 5432',
          },
          {
            timestamp: 'Dec 09 02:00:04',
            unit: 'api.service',
            priority: 'info',
            message: 'Listening on 0.0.0.0:8080 (/health ready)',
          },
          {
            timestamp: 'Dec 09 02:00:05',
            unit: 'nginx.service',
            priority: 'info',
            message: 'Worker processes started cleanly on 0.0.0.0:80',
          },
          {
            timestamp: 'Dec 09 02:05:12',
            unit: 'nginx.service',
            priority: 'warn',
            message: '404 GET /favicon.ico HTTP/1.1 from 10.0.2.2',
          },
        ],
    sockets: brokenIncident
      ? [
          { proto: 'tcp', localAddr: '0.0.0.0', port: 22, process: 'sshd', pid: 214 },
          { proto: 'tcp', localAddr: '0.0.0.0', port: 80, process: 'nginx', pid: 410 },
          { proto: 'tcp', localAddr: '127.0.0.1', port: 5432, process: 'postgres', pid: 620 },
        ]
      : [
          { proto: 'tcp', localAddr: '0.0.0.0', port: 22, process: 'sshd', pid: 214 },
          { proto: 'tcp', localAddr: '0.0.0.0', port: 80, process: 'nginx', pid: 410 },
          { proto: 'tcp', localAddr: '0.0.0.0', port: 8080, process: 'node', pid: 1820 },
          { proto: 'tcp', localAddr: '127.0.0.1', port: 5432, process: 'postgres', pid: 620 },
        ],
    crontab: [
      '# m h  dom mon dow   command',
      '0 2 * * * /usr/local/bin/backup-zoo.sh >> /home/zoo/ops/logs/backup.log 2>&1',
      '*/15 * * * * curl -sf http://localhost:8080/health >/dev/null || echo "API down"',
    ],
    httpMocks: {
      'http://localhost:8080/health': brokenIncident
        ? {
            status: 503,
            statusText: 'Service Unavailable',
            headers: { 'content-type': 'application/json', server: 'nginx/1.26' },
            body: brokenHttpBody,
          }
        : {
            status: 200,
            statusText: 'OK',
            headers: { 'content-type': 'application/json', server: 'zoo-api/2.4' },
            body: healthyHttpBody,
          },
      'https://nixos.org': {
        status: 200,
        statusText: 'OK',
        headers: { 'content-type': 'text/html; charset=utf-8', server: 'nginx' },
        body: '<!doctype html><title>Nix & NixOS</title>',
      },
    },
    dnsMocks: {
      'nixos.org': ['138.201.32.77'],
      'wiki.nixos.org': ['138.201.32.78'],
      'api.internal': ['10.0.2.80'],
      localhost: ['127.0.0.1'],
    },
    sshKeys: [],
    lastExitCode: 0,
    sudoUser: 'root',
    firewallRules: [
      { port: 22, proto: 'tcp', action: 'allow', comment: 'OpenSSH' },
      { port: 80, proto: 'tcp', action: 'allow', comment: 'Nginx HTTP' },
    ],
    blockDevices: [
      { name: 'vda', size: '64G', type: 'disk', mountpoint: '', fstype: '' },
      { name: '├─vda1', size: '512M', type: 'part', mountpoint: '/boot', fstype: 'vfat' },
      { name: '└─vda2', size: '63.5G', type: 'part', mountpoint: '/', fstype: 'ext4' },
    ],
    inodes: [{ filesystem: '/dev/vda2', total: 4194304, used: 184200, mounted: '/' }],
    routes: [
      { dst: 'default', via: '10.0.2.2', dev: 'eth0', metric: 100 },
      { dst: '10.0.2.0/24', dev: 'eth0', src: '10.0.2.15' },
    ],
    netNamespaces: ['default'],
    namespaces: [
      { ns: '4026531992', type: 'net', nprocs: 6, pid: 1, user: 'root', command: '/sbin/init' },
      { ns: '4026531840', type: 'mnt', nprocs: 6, pid: 1, user: 'root', command: '/sbin/init' },
      { ns: '4026531836', type: 'pid', nprocs: 6, pid: 1, user: 'root', command: '/sbin/init' },
      { ns: '4026531837', type: 'user', nprocs: 2, pid: 1012, user: 'zoo', command: 'bash' },
    ],
    kernelRing: [
      { ts: '0.000000', level: 'info', msg: 'Linux version 6.6.67 (zoo@linux-lab) #1 SMP PREEMPT_DYNAMIC' },
      { ts: '1.142100', level: 'info', msg: 'EXT4-fs (vda2): mounted filesystem with ordered data mode.' },
      { ts: '3.008410', level: 'info', msg: 'eth0: Link is Up - 10Gbps/Full - flow control rx/tx' },
    ],
    memory: {
      totalMb: 4096,
      usedMb: 1240,
      freeMb: 920,
      buffCacheMb: 1936,
      availableMb: 2680,
      swapTotalMb: 1024,
      swapUsedMb: 0,
    },
    loadAvg: [0.18, 0.22, 0.19],
    uptimeStr: ' 02:14:09 up 14 days,  3:42,  1 user,  load average: 0.18, 0.22, 0.19',
    straceMocks: {
      '/usr/local/bin/zoo-worker': [
        'execve("/usr/local/bin/zoo-worker", ["/usr/local/bin/zoo-worker"], 0x7ffd /* 22 vars */) = 0',
        'brk(NULL)                               = 0x55a8b000',
        'openat(AT_FDCWD, "/etc/zoo-worker.conf", O_RDONLY) = -1 ENOENT (No such file or directory)',
        'write(2, "FATAL: missing /etc/zoo-worker.conf\\n", 36) = 36',
        'exit_group(1)                           = ?',
      ],
    },
  };
}

function getOps(state: LinuxState): LinuxOpsState {
  if (state.ops) {
    return deepClone(state.ops);
  }
  return createDefaultOpsState(false);
}

function resolveInputText(
  state: LinuxState,
  fileArg: string | undefined,
  pipeInput: string | null,
  cmd: string,
): { text: string; targetAbs?: string; error: string | null } {
  if (!fileArg) {
    if (pipeInput !== null) return { text: pipeInput, error: null };
    return { text: '', error: `${cmd}: missing file operand or piped input` };
  }
  const abs = resolvePath(state.cwd, fileArg, state.users, state.currentUser);
  const node = getNode(state.root, abs);
  if (!node) return { text: '', error: `${cmd}: ${fileArg}: No such file or directory` };
  if (node.kind === 'dir') return { text: '', error: `${cmd}: ${fileArg}: Is a directory` };
  return { text: node.content ?? '', targetAbs: abs, error: null };
}

function splitLines(text: string): string[] {
  const lines = text.split('\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

function computeVfsBytes(node: VNode): number {
  if (node.kind === 'file') return Math.max(4096, node.size || 0);
  return Object.values(node.children ?? {}).reduce((sum, ch) => sum + computeVfsBytes(ch), 4096);
}

function formatKb(bytes: number, human: boolean): string {
  const kb = Math.ceil(bytes / 1024);
  if (!human) return String(kb);
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}M`;
  return `${kb}K`;
}

function runSedExpr(text: string, expr: string): { output: string; error: string | null } {
  // Parse standard s<delim>pattern<delim>replacement<delim>[flags]
  if (!expr.startsWith('s') || expr.length < 4) {
    return { output: '', error: `sed: unsupported expression '${expr}' (use s/old/new/[g])` };
  }
  const delim = expr[1];
  const parts: string[] = [];
  let cur = '';
  let escaped = false;
  for (let i = 2; i < expr.length; i++) {
    const ch = expr[i];
    if (escaped) {
      cur += ch;
      escaped = false;
    } else if (ch === '\\') {
      escaped = true;
    } else if (ch === delim) {
      parts.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  parts.push(cur);
  if (parts.length < 2) {
    return { output: '', error: `sed: unterminated 's' command in '${expr}'` };
  }
  const [pattern, replacement, flags = ''] = parts;
  const global = flags.includes('g');
  const ignoreCase = flags.includes('i');
  try {
    const rx = new RegExp(pattern, `${global ? 'g' : ''}${ignoreCase ? 'i' : ''}`);
    const out = text
      .split('\n')
      .map((line) => line.replace(rx, replacement))
      .join('\n');
    return { output: out, error: null };
  } catch (err) {
    return { output: '', error: `sed: invalid regex (${err instanceof Error ? err.message : String(err)})` };
  }
}

function runAwkProgram(text: string, program: string, sep: string | null): { output: string; error: string | null } {
  const trimmed = program.trim();
  const matchFilter = trimmed.match(/^\/(.+?)\/\s*(\{[\s\S]*\})$/);
  let filterRx: RegExp | null = null;
  let block = trimmed;

  if (matchFilter) {
    try {
      filterRx = new RegExp(matchFilter[1]);
      block = matchFilter[2].trim();
    } catch {
      return { output: '', error: `awk: invalid pattern /${matchFilter[1]}/` };
    }
  }

  const printMatch = block.match(/^\{\s*print\s+([^}]+)\s*\}$/);
  if (!printMatch) {
    return { output: '', error: `awk: unsupported action '${block}' (try '{print $1}')` };
  }

  const exprs = printMatch[1].split(',').map((s) => s.trim());
  const lines = splitLines(text);
  const outLines: string[] = [];

  lines.forEach((line, idx) => {
    if (filterRx && !filterRx.test(line)) return;
    const fields = sep ? line.split(sep) : line.trim().split(/\s+/);
    const rendered = exprs
      .map((ex) => {
        if (ex === '$0') return line;
        if (ex === 'NR') return String(idx + 1);
        if (ex === 'NF') return String(fields.length);
        const colM = ex.match(/^\$(\d+)$/);
        if (colM) {
          const n = Number(colM[1]);
          return n === 0 ? line : (fields[n - 1] ?? '');
        }
        return ex.replace(/^"|"$/g, '');
      })
      .join(' ');
    outLines.push(rendered);
  });

  return { output: outLines.join('\n'), error: null };
}

function evaluateJqFilter(data: unknown, filter: string): unknown {
  const stages = filter
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  let current: unknown[] = [data];

  for (const st of stages) {
    if (st === '.') continue;
    if (st === '.[]') {
      const next: unknown[] = [];
      for (const item of current) {
        if (Array.isArray(item)) next.push(...item);
        else if (item && typeof item === 'object') next.push(...Object.values(item));
      }
      current = next;
      continue;
    }
    if (st === 'length') {
      current = current.map((item) => {
        if (Array.isArray(item) || typeof item === 'string') return item.length;
        if (item && typeof item === 'object') return Object.keys(item).length;
        return 0;
      });
      continue;
    }
    const selMatch = st.match(/^select\(\s*\.([a-zA-Z0-9_-]+)\s*(==|!=)\s*"([^"]*)"\s*\)$/);
    if (selMatch) {
      const [, field, op, expected] = selMatch;
      current = current.filter((item) => {
        if (!item || typeof item !== 'object') return false;
        const val = String((item as Record<string, unknown>)[field] ?? '');
        return op === '==' ? val === expected : val !== expected;
      });
      continue;
    }
    if (st.startsWith('.')) {
      const pathParts = st
        .slice(1)
        .split('.')
        .filter(Boolean);
      current = current.map((item) => {
        let cur: unknown = item;
        for (const p of pathParts) {
          const arrKey = p.replace(/\[\]$/, '');
          if (cur && typeof cur === 'object' && !Array.isArray(cur)) {
            cur = (cur as Record<string, unknown>)[arrKey];
          } else {
            cur = null;
          }
        }
        return cur;
      });
      continue;
    }
    throw new Error(`Unsupported jq expression: '${st}'`);
  }

  return current;
}

export function runOpsCommand(
  cmd: string,
  args: string[],
  rawCommand: string,
  state: LinuxState,
  pipeInput: string | null,
): CommandResult {
  const ops = getOps(state);
  const mkAction = (partial: Omit<VisualAction, 'rawCommand' | 'cwd'>): VisualAction => ({
    ...partial,
    rawCommand,
    cwd: state.cwd,
  });

  if (cmd === 'head' || cmd === 'tail') {
    let count = 10;
    const files: string[] = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-n' && args[i + 1]) {
        count = Math.max(0, Number(args[++i]) || 10);
      } else if (/^-\d+$/.test(a)) {
        count = Math.max(0, Number(a.slice(1)) || 10);
      } else if (!a.startsWith('-')) {
        files.push(a);
      }
    }
    const resolved = resolveInputText(state, files[0], pipeInput, cmd);
    if (resolved.error) {
      return { nextState: state, output: '', error: resolved.error, action: mkAction({ type: 'text-pipe' }) };
    }
    const lines = splitLines(resolved.text);
    const slice = cmd === 'head' ? lines.slice(0, count) : lines.slice(-count);
    return {
      nextState: state,
      output: slice.join('\n'),
      error: null,
      action: mkAction({ type: 'text-pipe', targetPaths: resolved.targetAbs ? [resolved.targetAbs] : undefined }),
    };
  }

  if (cmd === 'wc') {
    const flags = args.filter((a) => a.startsWith('-')).join('');
    const file = args.find((a) => !a.startsWith('-'));
    const resolved = resolveInputText(state, file, pipeInput, 'wc');
    if (resolved.error) {
      return { nextState: state, output: '', error: resolved.error, action: mkAction({ type: 'text-pipe' }) };
    }
    const lines = splitLines(resolved.text).length;
    const words = resolved.text.trim() ? resolved.text.trim().split(/\s+/).length : 0;
    const bytes = resolved.text.length;
    let out = `${lines} ${words} ${bytes}`;
    if (flags.includes('l') && !flags.includes('w') && !flags.includes('c')) out = String(lines);
    else if (flags.includes('w') && !flags.includes('l')) out = String(words);
    else if (flags.includes('c') && !flags.includes('l')) out = String(bytes);
    if (file) out += ` ${file}`;
    return {
      nextState: state,
      output: out,
      error: null,
      action: mkAction({ type: 'text-pipe' }),
    };
  }

  if (cmd === 'sort') {
    const reverse = args.includes('-r');
    const numeric = args.includes('-n');
    const unique = args.includes('-u');
    const file = args.find((a) => !a.startsWith('-'));
    const resolved = resolveInputText(state, file, pipeInput, 'sort');
    if (resolved.error) {
      return { nextState: state, output: '', error: resolved.error, action: mkAction({ type: 'text-pipe' }) };
    }
    let lines = splitLines(resolved.text);
    lines.sort((a, b) => {
      if (numeric) {
        const na = parseFloat(a.trim()) || 0;
        const nb = parseFloat(b.trim()) || 0;
        return na - nb;
      }
      return a.localeCompare(b);
    });
    if (unique) lines = Array.from(new Set(lines));
    if (reverse) lines.reverse();
    return { nextState: state, output: lines.join('\n'), error: null, action: mkAction({ type: 'text-pipe' }) };
  }

  if (cmd === 'uniq') {
    const withCount = args.includes('-c');
    const file = args.find((a) => !a.startsWith('-'));
    const resolved = resolveInputText(state, file, pipeInput, 'uniq');
    if (resolved.error) {
      return { nextState: state, output: '', error: resolved.error, action: mkAction({ type: 'text-pipe' }) };
    }
    const lines = splitLines(resolved.text);
    const out: string[] = [];
    for (const line of lines) {
      const last = out[out.length - 1];
      if (!withCount) {
        if (line !== last) out.push(line);
      } else {
        if (out.length === 0) {
          out.push(`   1 ${line}`);
        } else {
          const m = last.match(/^\s*(\d+)\s(.*)$/);
          if (m && m[2] === line) {
            out[out.length - 1] = `${String(Number(m[1]) + 1).padStart(4)} ${line}`;
          } else {
            out.push(`   1 ${line}`);
          }
        }
      }
    }
    return { nextState: state, output: out.join('\n'), error: null, action: mkAction({ type: 'text-pipe' }) };
  }

  if (cmd === 'cut') {
    let delim = '\t';
    let field = 1;
    const files: string[] = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-d' && args[i + 1]) delim = args[++i];
      else if (a.startsWith('-d') && a.length > 2) delim = a.slice(2);
      else if (a === '-f' && args[i + 1]) field = Math.max(1, Number(args[++i]) || 1);
      else if (a.startsWith('-f') && a.length > 2) field = Math.max(1, Number(a.slice(2)) || 1);
      else if (!a.startsWith('-')) files.push(a);
    }
    const resolved = resolveInputText(state, files[0], pipeInput, 'cut');
    if (resolved.error) {
      return { nextState: state, output: '', error: resolved.error, action: mkAction({ type: 'text-pipe' }) };
    }
    const out = splitLines(resolved.text)
      .map((line) => (line.includes(delim) ? (line.split(delim)[field - 1] ?? '') : line))
      .join('\n');
    return { nextState: state, output: out, error: null, action: mkAction({ type: 'text-pipe' }) };
  }

  if (cmd === 'sed') {
    const inPlace = args.includes('-i');
    const positional = args.filter((a) => !a.startsWith('-'));
    const expr = positional[0];
    const file = positional[1];
    if (!expr) {
      return { nextState: state, output: '', error: "usage: sed [-i] 's/old/new/[g]' [FILE]", action: mkAction({ type: 'text-pipe' }) };
    }
    const resolved = resolveInputText(state, file, pipeInput, 'sed');
    if (resolved.error) {
      return { nextState: state, output: '', error: resolved.error, action: mkAction({ type: 'text-pipe' }) };
    }
    const edited = runSedExpr(resolved.text, expr);
    if (edited.error) {
      return { nextState: state, output: '', error: edited.error, action: mkAction({ type: 'text-pipe' }) };
    }
    if (inPlace && resolved.targetAbs) {
      const prevNode = getNode(state.root, resolved.targetAbs)!;
      const updatedRoot = setNode(state.root, resolved.targetAbs, {
        ...prevNode,
        content: edited.output,
        size: edited.output.length,
        modified: 'Dec 09 02:20',
      });
      return {
        nextState: updatedRoot ? { ...state, root: updatedRoot } : state,
        output: '',
        error: null,
        action: mkAction({ type: 'text-pipe', targetPaths: [resolved.targetAbs] }),
      };
    }
    return {
      nextState: state,
      output: edited.output.replace(/\n$/, ''),
      error: null,
      action: mkAction({ type: 'text-pipe' }),
    };
  }

  if (cmd === 'awk') {
    let sep: string | null = null;
    const positional: string[] = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-F' && args[i + 1]) sep = args[++i];
      else if (a.startsWith('-F') && a.length > 2) sep = a.slice(2);
      else if (!a.startsWith('-')) positional.push(a);
    }
    const program = positional[0];
    const file = positional[1];
    if (!program) {
      return { nextState: state, output: '', error: "usage: awk [-F sep] '{print $1}' [FILE]", action: mkAction({ type: 'text-pipe' }) };
    }
    const resolved = resolveInputText(state, file, pipeInput, 'awk');
    if (resolved.error) {
      return { nextState: state, output: '', error: resolved.error, action: mkAction({ type: 'text-pipe' }) };
    }
    const out = runAwkProgram(resolved.text, program, sep);
    return {
      nextState: state,
      output: out.output,
      error: out.error,
      action: mkAction({ type: 'text-pipe' }),
    };
  }

  if (cmd === 'jq') {
    const rawOut = args.includes('-r');
    const positional = args.filter((a) => !a.startsWith('-'));
    const filter = positional[0] ?? '.';
    const file = positional[1];
    const resolved = resolveInputText(state, file, pipeInput, 'jq');
    if (resolved.error) {
      return { nextState: state, output: '', error: resolved.error, action: mkAction({ type: 'text-pipe' }) };
    }
    try {
      const parsed = JSON.parse(resolved.text);
      const values = evaluateJqFilter(parsed, filter) as unknown[];
      const formatted = values
        .map((v) => {
          if (rawOut && typeof v === 'string') return v;
          return JSON.stringify(v, null, 2);
        })
        .join('\n');
      return {
        nextState: state,
        output: formatted,
        error: null,
        action: mkAction({ type: 'text-pipe' }),
      };
    } catch (err) {
      return {
        nextState: state,
        output: '',
        error: `jq: parse error: ${err instanceof Error ? err.message : String(err)}`,
        action: mkAction({ type: 'text-pipe' }),
      };
    }
  }

  if (cmd === 'tar') {
    const flagArg = args.find((a) => a.startsWith('-') || /^[cxtr][vzpf]*$/.test(a)) ?? '';
    const positional = args.filter((a) => a !== flagArg && !a.startsWith('-'));
    const isCreate = flagArg.includes('c');
    const isList = flagArg.includes('t');
    const isExtract = flagArg.includes('x');
    const verbose = flagArg.includes('v');

    if (isCreate && positional.length >= 2) {
      const [archiveRel, ...sources] = positional;
      const manifestLines: string[] = [];
      for (const src of sources) {
        const srcAbs = resolvePath(state.cwd, src, state.users, state.currentUser);
        const srcNode = getNode(state.root, srcAbs);
        if (!srcNode) {
          return { nextState: state, output: '', error: `tar: ${src}: Cannot stat: No such file or directory`, action: mkAction({ type: 'archive' }) };
        }
        if (srcNode.kind === 'dir' && srcNode.children) {
          manifestLines.push(`${src}/`);
          for (const ch of Object.keys(srcNode.children)) manifestLines.push(`${src}/${ch}`);
        } else {
          manifestLines.push(src);
        }
      }
      const archiveAbs = resolvePath(state.cwd, archiveRel, state.users, state.currentUser);
      const manifestBody = `#TAR_MANIFEST\n${manifestLines.join('\n')}\n`;
      const nextRoot = setNode(state.root, archiveAbs, {
        name: basename(archiveAbs),
        kind: 'file',
        owner: state.currentUser,
        group: 'keepers',
        mode: 0o644,
        size: Math.max(512, manifestBody.length * 4),
        modified: 'Dec 09 02:20',
        content: manifestBody,
      });
      return {
        nextState: nextRoot ? { ...state, root: nextRoot } : state,
        output: verbose ? manifestLines.join('\n') : `Created archive ${archiveRel}`,
        error: null,
        action: mkAction({ type: 'archive', targetPaths: [archiveAbs] }),
      };
    }

    if ((isList || isExtract) && positional.length >= 1) {
      const archiveAbs = resolvePath(state.cwd, positional[0], state.users, state.currentUser);
      const node = getNode(state.root, archiveAbs);
      if (!node || node.kind !== 'file') {
        return { nextState: state, output: '', error: `tar: ${positional[0]}: Cannot open: No such file`, action: mkAction({ type: 'archive' }) };
      }
      const entries = (node.content ?? '')
        .split('\n')
        .filter((l) => l && !l.startsWith('#TAR_MANIFEST'));
      return {
        nextState: state,
        output: isExtract && !verbose ? `Extracted ${entries.length} entries from ${positional[0]}` : entries.join('\n'),
        error: null,
        action: mkAction({ type: 'archive', targetPaths: [archiveAbs] }),
      };
    }

    return {
      nextState: state,
      output: '',
      error: 'usage: tar -czvf <archive.tar.gz> <path...> | tar -tzf <archive.tar.gz>',
      action: mkAction({ type: 'archive' }),
    };
  }

  if (cmd === 'du') {
    const human = args.includes('-h') || args.includes('-sh') || args.includes('-hs');
    const summaryOnly = args.includes('-s') || args.includes('-sh') || args.includes('-hs');
    const targetArg = args.find((a) => !a.startsWith('-')) ?? '.';
    const targetAbs = resolvePath(state.cwd, targetArg, state.users, state.currentUser);
    const node = getNode(state.root, targetAbs);
    if (!node) {
      return { nextState: state, output: '', error: `du: cannot access '${targetArg}': No such file or directory`, action: mkAction({ type: 'archive' }) };
    }
    if (summaryOnly || node.kind === 'file' || !node.children) {
      return {
        nextState: state,
        output: `${formatKb(computeVfsBytes(node), human)}\t${targetArg}`,
        error: null,
        action: mkAction({ type: 'archive', targetPaths: [targetAbs] }),
      };
    }
    const lines = Object.values(node.children)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((ch) => `${formatKb(computeVfsBytes(ch), human)}\t${targetArg === '.' ? ch.name : `${targetArg}/${ch.name}`}`);
    lines.push(`${formatKb(computeVfsBytes(node), human)}\t${targetArg}`);
    return {
      nextState: state,
      output: lines.join('\n'),
      error: null,
      action: mkAction({ type: 'archive', targetPaths: [targetAbs] }),
    };
  }

  if (cmd === 'env') {
    const lines = Object.entries(ops.env)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`);
    return { nextState: state, output: lines.join('\n'), error: null, action: mkAction({ type: 'env' }) };
  }

  if (cmd === 'export') {
    const assignment = args.join(' ').trim();
    const eqIdx = assignment.indexOf('=');
    if (eqIdx <= 0) {
      return { nextState: state, output: '', error: 'usage: export KEY=VALUE', action: mkAction({ type: 'env' }) };
    }
    const key = assignment.slice(0, eqIdx).trim();
    const val = assignment.slice(eqIdx + 1).trim();
    ops.env[key] = val;
    return {
      nextState: { ...state, ops },
      output: `${key}=${val}`,
      error: null,
      action: mkAction({ type: 'env' }),
    };
  }

  if (cmd === 'systemctl') {
    const sub = args[0] ?? 'list-units';
    const rawUnit = args[1] ?? 'api.service';
    const unitName = rawUnit.endsWith('.service') ? rawUnit : `${rawUnit}.service`;

    if (sub === 'list-units') {
      const rows = Object.values(ops.services).map(
        (u) => `${u.name.padEnd(20)} ${u.loadState.padEnd(8)} ${u.activeState.padEnd(8)} ${u.subState.padEnd(8)} ${u.description}`,
      );
      return { nextState: state, output: rows.join('\n'), error: null, action: mkAction({ type: 'systemd', nixSubcommand: sub }) };
    }

    const unit = ops.services[unitName];
    if (!unit) {
      return { nextState: state, output: '', error: `Unit ${unitName} could not be found.`, action: mkAction({ type: 'systemd', nixSubcommand: sub }) };
    }

    if (sub === 'status') {
      const stateIcon = unit.activeState === 'active' ? '●' : '×';
      const out = [
        `${stateIcon} ${unit.name} - ${unit.description}`,
        `     Loaded: ${unit.loadState} (/etc/systemd/system/${unit.name}; ${unit.enabled ? 'enabled' : 'disabled'})`,
        `     Active: ${unit.activeState} (${unit.subState})${unit.pid ? ` · Main PID: ${unit.pid}` : ''}`,
        `     Memory: ${unit.memoryMb}M${unit.port ? ` · Port: ${unit.port}` : ''}`,
      ].join('\n');
      return { nextState: state, output: out, error: null, action: mkAction({ type: 'systemd', nixSubcommand: 'status' }) };
    }

    if (sub === 'stop') {
      unit.activeState = 'inactive';
      unit.subState = 'dead';
      unit.pid = null;
      unit.memoryMb = 0;
      if (unit.port) ops.sockets = ops.sockets.filter((s) => s.port !== unit.port);
      ops.journal.push({
        timestamp: 'Dec 09 02:22:00',
        unit: unit.name,
        priority: 'info',
        message: `Stopped ${unit.description}.`,
      });
      return { nextState: { ...state, ops }, output: `Stopped ${unit.name}.`, error: null, action: mkAction({ type: 'systemd', nixSubcommand: 'stop' }) };
    }

    if (sub === 'start' || sub === 'restart') {
      if (unit.name === 'api.service') {
        const portConflict = ops.sockets.find((s) => s.port === 8080 && s.pid !== unit.pid);
        if (portConflict) {
          unit.activeState = 'failed';
          unit.subState = 'failed';
          unit.pid = null;
          ops.journal.push({
            timestamp: 'Dec 09 02:22:02',
            unit: 'api.service',
            priority: 'err',
            message: `FATAL: listen tcp :8080: bind: address already in use (PID ${portConflict.pid} ${portConflict.process}).`,
          });
          return {
            nextState: { ...state, ops },
            output: '',
            error: `Job for api.service failed: port 8080 already in use by PID ${portConflict.pid} (${portConflict.process}). Inspect with "lsof -i :8080".`,
            action: mkAction({ type: 'systemd', nixSubcommand: sub }),
          };
        }
        const confNode = getNode(state.root, '/srv/app/app.conf');
        if (confNode && /PORT=badport/.test(confNode.content ?? '')) {
          unit.activeState = 'failed';
          unit.subState = 'failed';
          unit.pid = null;
          ops.journal.push({
            timestamp: 'Dec 09 02:22:05',
            unit: 'api.service',
            priority: 'err',
            message: 'FATAL: invalid PORT=badport in /srv/app/app.conf (fix PORT=8080 and restart).',
          });
          return {
            nextState: { ...state, ops },
            output: '',
            error: `Job for api.service failed because config /srv/app/app.conf has invalid PORT=badport. Check "journalctl -u api.service -p err".`,
            action: mkAction({ type: 'systemd', nixSubcommand: sub }),
          };
        }
        ops.httpMocks['http://localhost:8080/health'] = {
          status: 200,
          statusText: 'OK',
          headers: { 'content-type': 'application/json', server: 'zoo-api/2.4' },
          body: JSON.stringify({ status: 'ok', service: 'api', version: '2.4' }),
        };
      }

      unit.activeState = 'active';
      unit.subState = 'running';
      unit.pid = unit.pid ?? 1940;
      unit.memoryMb = unit.memoryMb || 48;
      if (unit.port && !ops.sockets.some((s) => s.port === unit.port)) {
        ops.sockets.push({
          proto: 'tcp',
          localAddr: '0.0.0.0',
          port: unit.port,
          process: unit.name.replace('.service', ''),
          pid: unit.pid,
        });
      }
      ops.journal.push({
        timestamp: 'Dec 09 02:22:10',
        unit: unit.name,
        priority: 'info',
        message: `Started ${unit.description}${unit.port ? ` on port ${unit.port}` : ''}.`,
      });
      return {
        nextState: { ...state, ops },
        output: `Activated ${unit.name} (active/running, PID ${unit.pid}).`,
        error: null,
        action: mkAction({ type: 'systemd', nixSubcommand: sub }),
      };
    }

    if (sub === 'enable') {
      unit.enabled = true;
      return {
        nextState: { ...state, ops },
        output: `Created symlink /etc/systemd/system/multi-user.target.wants/${unit.name}`,
        error: null,
        action: mkAction({ type: 'systemd', nixSubcommand: 'enable' }),
      };
    }

    return { nextState: state, output: '', error: `systemctl: unsupported subcommand '${sub}'`, action: mkAction({ type: 'systemd' }) };
  }

  if (cmd === 'journalctl') {
    let unitFilter = '';
    let prioFilter = '';
    let tailCount = 20;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-u' && args[i + 1]) unitFilter = args[++i];
      else if (a === '-p' && args[i + 1]) prioFilter = args[++i];
      else if (a === '-n' && args[i + 1]) tailCount = Math.max(1, Number(args[++i]) || 20);
    }
    const normUnit = unitFilter && !unitFilter.endsWith('.service') && unitFilter !== 'systemd' ? `${unitFilter}.service` : unitFilter;
    const rows = ops.journal
      .filter((j) => (!normUnit || j.unit === normUnit) && (!prioFilter || j.priority === prioFilter))
      .slice(-tailCount)
      .map((j) => `${j.timestamp} ${state.hostname} ${j.unit} [${j.priority}]: ${j.message}`);

    return {
      nextState: state,
      output: rows.length > 0 ? rows.join('\n') : '-- No journal entries match filter --',
      error: null,
      action: mkAction({ type: 'journal' }),
    };
  }

  if (cmd === 'crontab') {
    if (args.includes('-l') || args.length === 0) {
      return { nextState: state, output: ops.crontab.join('\n'), error: null, action: mkAction({ type: 'cron' }) };
    }
    return { nextState: state, output: 'crontab (virtual): run "crontab -l" to inspect scheduled jobs.', error: null, action: mkAction({ type: 'cron' }) };
  }

  if (cmd === 'ss') {
    const header = 'Netid State  Local Address:Port   Process';
    const rows = ops.sockets.map(
      (s) => `${s.proto.padEnd(5)} LISTEN ${(s.localAddr + ':' + s.port).padEnd(20)} users:(("${s.process}",pid=${s.pid}))`,
    );
    return { nextState: state, output: [header, ...rows].join('\n'), error: null, action: mkAction({ type: 'network' }) };
  }

  if (cmd === 'ip') {
    const sub = args[0] ?? 'addr';
    if (sub === 'r' || sub === 'route') {
      const routes = ops.routes ?? [
        { dst: 'default', via: '10.0.2.2', dev: 'eth0', metric: 100 },
        { dst: '10.0.2.0/24', dev: 'eth0', src: '10.0.2.15' },
      ];
      if (args[1] === 'get' && args[2]) {
        const dest = args[2];
        const via = dest.startsWith('10.0.2.') ? '' : 'via 10.0.2.2 ';
        return {
          nextState: state,
          output: `${dest} ${via}dev eth0 src 10.0.2.15 uid 1000`,
          error: null,
          action: mkAction({ type: 'network' }),
        };
      }
      const lines = routes.map(
        (r) =>
          `${r.dst}${r.via ? ` via ${r.via}` : ''} dev ${r.dev}${r.src ? ` proto kernel scope link src ${r.src}` : ' proto dhcp'}${r.metric ? ` metric ${r.metric}` : ''}`,
      );
      return {
        nextState: state,
        output: lines.join('\n'),
        error: null,
        action: mkAction({ type: 'network' }),
      };
    }
    if (sub === 'netns') {
      const nsSub = args[1] ?? 'list';
      const netns = [...(ops.netNamespaces ?? ['default'])];
      if (nsSub === 'add' && args[2]) {
        const name = args[2];
        if (!netns.includes(name)) netns.push(name);
        ops.netNamespaces = netns;
        ops.namespaces = [
          ...(ops.namespaces ?? []),
          { ns: '4026532400', type: 'net', nprocs: 0, pid: 4102, user: state.currentUser, command: `ip netns (${name})` },
        ];
        return {
          nextState: { ...state, ops },
          output: `Created network namespace '${name}'.`,
          error: null,
          action: mkAction({ type: 'namespace' }),
        };
      }
      return {
        nextState: state,
        output: netns.map((n, i) => `${n} (id: ${i})`).join('\n'),
        error: null,
        action: mkAction({ type: 'namespace' }),
      };
    }
    return {
      nextState: state,
      output:
        '1: lo: <LOOPBACK,UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP> mtu 1500\n    inet 10.0.2.15/24 brd 10.0.2.255 scope global eth0',
      error: null,
      action: mkAction({ type: 'network' }),
    };
  }

  if (cmd === 'dig') {
    const shortOnly = args.includes('+short');
    const host = args.find((a) => !a.startsWith('+') && !a.startsWith('-')) ?? 'nixos.org';
    const ips = ops.dnsMocks[host];
    if (!ips) {
      return { nextState: state, output: '', error: `;; connection timed out; unknown mock host '${host}'`, action: mkAction({ type: 'network' }) };
    }
    const out = shortOnly
      ? ips.join('\n')
      : `;; ANSWER SECTION:\n${host}.\t\t300\tIN\tA\t${ips[0]}`;
    return { nextState: state, output: out, error: null, action: mkAction({ type: 'network' }) };
  }

  if (cmd === 'curl') {
    const headOnly = args.includes('-I');
    const silent = args.includes('-s') || args.includes('-sf');
    const url = args.find((a) => a.startsWith('http://') || a.startsWith('https://')) ?? args.find((a) => !a.startsWith('-'));
    if (!url) {
      return { nextState: state, output: '', error: 'usage: curl [-I] [-s] <url>', action: mkAction({ type: 'network' }) };
    }
    const normalized = url.startsWith('http') ? url : `http://${url}`;
    const res = ops.httpMocks[normalized];
    if (!res) {
      return { nextState: state, output: '', error: `curl: (7) Failed to connect to ${normalized}: simulated host unreachable`, action: mkAction({ type: 'network' }) };
    }
    if (headOnly) {
      const hdrs = Object.entries(res.headers)
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n');
      return { nextState: state, output: `HTTP/1.1 ${res.status} ${res.statusText}\n${hdrs}`, error: null, action: mkAction({ type: 'network' }) };
    }
    const prefix = silent ? '' : `HTTP ${res.status} ${res.statusText}\n`;
    return { nextState: state, output: `${prefix}${res.body}`, error: null, action: mkAction({ type: 'network' }) };
  }

  if (cmd === 'ssh-keygen') {
    const keyPath = '/home/zoo/.ssh/id_ed25519';
    const pubPath = '/home/zoo/.ssh/id_ed25519.pub';
    let nextRoot = state.root;
    const sshDir = getNode(nextRoot, '/home/zoo/.ssh');
    if (!sshDir) {
      nextRoot =
        setNode(nextRoot, '/home/zoo/.ssh', {
          name: '.ssh',
          kind: 'dir',
          owner: 'zoo',
          group: 'keepers',
          mode: 0o700,
          size: 4096,
          modified: 'Dec 09 02:20',
          children: {},
        }) ?? nextRoot;
    }
    nextRoot =
      setNode(nextRoot, keyPath, {
        name: 'id_ed25519',
        kind: 'file',
        owner: 'zoo',
        group: 'keepers',
        mode: 0o600,
        size: 411,
        modified: 'Dec 09 02:20',
        content: '-----BEGIN OPENSSH PRIVATE KEY-----\n(virtual Ed25519 key for sandbox training)\n-----END OPENSSH PRIVATE KEY-----\n',
      }) ?? nextRoot;
    nextRoot =
      setNode(nextRoot, pubPath, {
        name: 'id_ed25519.pub',
        kind: 'file',
        owner: 'zoo',
        group: 'keepers',
        mode: 0o644,
        size: 98,
        modified: 'Dec 09 02:20',
        content: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIMockVirtualKeyForLinuxLab zoo@linux-lab\n',
      }) ?? nextRoot;

    ops.sshKeys.push('ed25519');
    return {
      nextState: { ...state, root: nextRoot, ops },
      output: `Generating public/private ed25519 key pair.\nYour identification has been saved in ${keyPath}\nYour public key has been saved in ${pubPath}`,
      error: null,
      action: mkAction({ type: 'ssh', targetPaths: [keyPath, pubPath] }),
    };
  }

  if (cmd === 'ssh') {
    const target = args.find((a) => !a.startsWith('-')) ?? 'prod-web';
    const cfgNode = getNode(state.root, '/home/zoo/.ssh/config');
    const resolved =
      target === 'prod-web' && cfgNode?.content?.includes('Host prod-web')
        ? 'deploy@10.0.2.50:2222 (resolved via ~/.ssh/config Host prod-web)'
        : target;
    return {
      nextState: state,
      output: `Connected (simulated) to ${resolved} using Ed25519 public-key auth.`,
      error: null,
      action: mkAction({ type: 'ssh' }),
    };
  }

  if (cmd === 'bash') {
    const checkOnly = args.includes('-n');
    const trace = args.includes('-x');
    const scriptIdx = args.findIndex((a) => !a.startsWith('-'));
    const scriptArg = scriptIdx !== -1 ? args[scriptIdx] : undefined;
    const scriptArgs = scriptIdx !== -1 ? args.slice(scriptIdx + 1) : [];
    if (!scriptArg) {
      return { nextState: state, output: '', error: 'usage: bash [-n|-x] <script.sh> [args...]', action: mkAction({ type: 'none' }) };
    }
    const abs = resolvePath(state.cwd, scriptArg, state.users, state.currentUser);
    const node = getNode(state.root, abs);
    if (!node || node.kind !== 'file') {
      return { nextState: state, output: '', error: `bash: ${scriptArg}: No such file or directory`, action: mkAction({ type: 'none' }) };
    }
    const content = node.content ?? '';
    const unquotedMatch = content.match(/^\s*(?:rm|cat|ls|test|\[)\s+[^"\n]*\$[A-Z_a-z]+/m);
    if (checkOnly) {
      return {
        nextState: state,
        output: `bash -n: syntax check passed for ${scriptArg}`,
        error: null,
        action: mkAction({ type: 'text-pipe', targetPaths: [abs] }),
      };
    }
    const rawLines = splitLines(content).filter((l) => l.trim() && !l.trim().startsWith('#'));
    if (unquotedMatch) {
      const traceOut = trace ? rawLines.map((l) => `+ ${l}`).join('\n') + '\n' : '';
      return {
        nextState: state,
        output: traceOut,
        error: `${scriptArg}: word-splitting error on unquoted variable (${unquotedMatch[0].trim()}). Wrap variable in quotes ("$VAR") and verify with shellcheck.`,
        action: mkAction({ type: 'text-pipe', targetPaths: [abs] }),
      };
    }

    // Specialized clean educational runners for bash basics lab scripts
    if (content.includes('for svc in "$@"')) {
      if (scriptArgs.length === 0) {
        return {
          nextState: state,
          output: '',
          error: `Usage: bash ${scriptArg} <service1> [service2...] ($# is 0)`,
          action: mkAction({ type: 'text-pipe', targetPaths: [abs] }),
        };
      }
      const outLines = scriptArgs.map((s) => `Checking service: ${s}`);
      return {
        nextState: state,
        output: outLines.join('\n'),
        error: null,
        action: mkAction({ type: 'text-pipe', targetPaths: [abs] }),
      };
    }

    const vars: Record<string, string> = {};
    const renderedLines: string[] = [];
    for (const l of rawLines) {
      const trimmedLine = l.trim();
      if (trace) renderedLines.push(`+ ${l}`);
      const assign = trimmedLine.match(/^([A-Z_][A-Z0-9_]*)=["']?(.*?)["']?$/);
      if (assign) {
        vars[assign[1]] = assign[2];
        continue;
      }
      const singleEcho = trimmedLine.match(/^echo\s+'([^']*)'$/);
      if (singleEcho) {
        renderedLines.push(singleEcho[1]);
        continue;
      }
      const doubleEcho = trimmedLine.match(/^echo\s+"([^"]*)"$/);
      if (doubleEcho) {
        const expanded = doubleEcho[1].replace(/\$([A-Z_][A-Z0-9_]*)/g, (_, k) => vars[k] ?? '');
        renderedLines.push(expanded);
        continue;
      }
      const bareEcho = trimmedLine.match(/^echo\s+(.+)$/);
      if (bareEcho) {
        renderedLines.push(bareEcho[1].replace(/\$([A-Z_][A-Z0-9_]*)/g, (_, k) => vars[k] ?? ''));
        continue;
      }
      renderedLines.push(`executed: ${trimmedLine}`);
    }
    return {
      nextState: state,
      output: renderedLines.join('\n') || `Script ${scriptArg} completed with exit status 0.`,
      error: null,
      action: mkAction({ type: 'text-pipe', targetPaths: [abs] }),
    };
  }

  if (cmd === 'shellcheck') {
    const fileArg = args.find((a) => !a.startsWith('-'));
    if (!fileArg) {
      return { nextState: state, output: '', error: 'usage: shellcheck <script.sh>', action: mkAction({ type: 'none' }) };
    }
    const abs = resolvePath(state.cwd, fileArg, state.users, state.currentUser);
    const node = getNode(state.root, abs);
    if (!node || node.kind !== 'file') {
      return { nextState: state, output: '', error: `shellcheck: ${fileArg}: does not exist`, action: mkAction({ type: 'none' }) };
    }
    const lines = splitLines(node.content ?? '');
    const findings: string[] = [];
    lines.forEach((line, idx) => {
      if (/^\s*#/.test(line)) return;
      if (/(?:rm|ls|cat|cp|mv|\[)\s+[^"]*\$[A-Z_a-z]+/.test(line)) {
        findings.push(
          `In ${fileArg} line ${idx + 1}:\n${line}\n^-- SC2086 (info): Double quote to prevent globbing and word splitting.`,
        );
      }
      if (/cat\s+\S+\s*\|\s*grep/.test(line)) {
        findings.push(
          `In ${fileArg} line ${idx + 1}:\n${line}\n^-- SC2002 (style): Useless cat. Pass file directly to grep.`,
        );
      }
    });
    if (findings.length > 0) {
      return {
        nextState: state,
        output: '',
        error: findings.join('\n\n'),
        action: mkAction({ type: 'text-pipe', targetPaths: [abs] }),
      };
    }
    return {
      nextState: state,
      output: `shellcheck: ${fileArg} — 0 warnings, 0 errors.`,
      error: null,
      action: mkAction({ type: 'text-pipe', targetPaths: [abs] }),
    };
  }

  if (cmd === 'xargs') {
    const input = pipeInput ?? '';
    const n1 = args.includes('-n1') || args.includes('-n') || true;
    void n1;
    const filtered = args.filter((a) => a !== '-n1' && a !== '-I{}' && a !== '-I' && a !== '{}');
    const targetCmd = filtered[0] ?? 'echo';
    const extraArgs = filtered.slice(1);
    const items = input
      .split(/\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) {
      return { nextState: state, output: '', error: null, action: mkAction({ type: 'text-pipe' }) };
    }
    if (targetCmd === 'echo') {
      return {
        nextState: state,
        output: items.map((item) => [...extraArgs, item].join(' ')).join('\n'),
        error: null,
        action: mkAction({ type: 'text-pipe' }),
      };
    }
    if (targetCmd === 'cat') {
      const contents: string[] = [];
      for (const item of items) {
        const abs = resolvePath(state.cwd, item, state.users, state.currentUser);
        const node = getNode(state.root, abs);
        if (node?.kind === 'file') contents.push(node.content ?? '');
      }
      return { nextState: state, output: contents.join('\n').trimEnd(), error: null, action: mkAction({ type: 'text-pipe' }) };
    }
    return {
      nextState: state,
      output: items.map((item) => `${targetCmd} ${[...extraArgs, item].filter(Boolean).join(' ')}`.trim()).join('\n'),
      error: null,
      action: mkAction({ type: 'text-pipe' }),
    };
  }

  if (cmd === 'chown') {
    const recursive = args.includes('-R');
    const pos = args.filter((a) => !a.startsWith('-'));
    if (pos.length < 2) {
      return { nextState: state, output: '', error: 'usage: chown [-R] owner[:group] file...', action: mkAction({ type: 'chmod' }) };
    }
    const [ownerSpec, ...targets] = pos;
    const [newOwner, newGroup] = ownerSpec.split(':');
    let nextRoot = state.root;
    const updatedPaths: string[] = [];
    const applyOwner = (node: VNode): VNode => {
      const copy: VNode = {
        ...node,
        owner: newOwner || node.owner,
        group: newGroup || node.group,
      };
      if (recursive && node.kind === 'dir' && node.children) {
        copy.children = Object.fromEntries(Object.entries(node.children).map(([k, ch]) => [k, applyOwner(ch)]));
      }
      return copy;
    };
    for (const t of targets) {
      const abs = resolvePath(state.cwd, t, state.users, state.currentUser);
      const node = getNode(nextRoot, abs);
      if (!node) {
        return { nextState: state, output: '', error: `chown: cannot access '${t}': No such file or directory`, action: mkAction({ type: 'chmod' }) };
      }
      if (node.owner === 'root' && state.currentUser !== 'root') {
        return {
          nextState: state,
          output: '',
          error: `chown: changing ownership of '${t}': Operation not permitted (use "sudo chown ...")`,
          action: mkAction({ type: 'chmod' }),
        };
      }
      nextRoot = setNode(nextRoot, abs, applyOwner(node)) ?? nextRoot;
      updatedPaths.push(abs);
    }
    return {
      nextState: { ...state, root: nextRoot },
      output: `changed ownership of ${targets.join(', ')} to ${ownerSpec}`,
      error: null,
      action: mkAction({ type: 'chmod', targetPaths: updatedPaths }),
    };
  }

  if (cmd === 'lsblk') {
    const devs = ops.blockDevices ?? [
      { name: 'vda', size: '64G', type: 'disk', mountpoint: '', fstype: '' },
      { name: '├─vda1', size: '512M', type: 'part', mountpoint: '/boot', fstype: 'vfat' },
      { name: '└─vda2', size: '63.5G', type: 'part', mountpoint: '/', fstype: 'ext4' },
    ];
    const header = 'NAME     SIZE TYPE FSTYPE MOUNTPOINT';
    const rows = devs.map(
      (d) => `${d.name.padEnd(8)} ${d.size.padStart(4)} ${d.type.padEnd(4)} ${d.fstype.padEnd(6)} ${d.mountpoint}`,
    );
    return {
      nextState: state,
      output: [header, ...rows].join('\n'),
      error: null,
      action: mkAction({ type: 'storage' }),
    };
  }

  if (cmd === 'lsof') {
    let portFilter: number | null = null;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a.startsWith('-i:') || (a === '-i' && args[i + 1]?.startsWith(':'))) {
        const raw = a.startsWith('-i:') ? a.slice(3) : args[++i].slice(1);
        portFilter = Number(raw) || null;
      }
    }
    const hits = ops.sockets.filter((s) => portFilter === null || s.port === portFilter);
    if (hits.length === 0) {
      return {
        nextState: state,
        output: portFilter ? `No process listening on port :${portFilter}.` : 'No open network sockets.',
        error: null,
        action: mkAction({ type: 'network' }),
      };
    }
    const header = 'COMMAND      PID  USER   FD   TYPE DEVICE SIZE/OFF NODE NAME';
    const rows = hits.map((s) => {
      const proc = state.processes.find((p) => p.pid === s.pid);
      const user = proc?.user ?? 'zoo';
      return `${s.process.padEnd(10)} ${String(s.pid).padStart(5)}  ${user.padEnd(6)} 14u  IPv4  18420      0t0  TCP ${s.localAddr}:${s.port} (LISTEN)`;
    });
    return {
      nextState: state,
      output: [header, ...rows].join('\n'),
      error: null,
      action: mkAction({ type: 'network' }),
    };
  }

  if (cmd === 'free') {
    const m = ops.memory ?? {
      totalMb: 4096,
      usedMb: 1240,
      freeMb: 920,
      buffCacheMb: 1936,
      availableMb: 2680,
      swapTotalMb: 1024,
      swapUsedMb: 0,
    };
    const human = args.includes('-h');
    const fmt = (mb: number) => (human ? (mb >= 1024 ? `${(mb / 1024).toFixed(1)}Gi` : `${mb}Mi`) : String(mb));
    const lines = [
      '               total        used        free      shared  buff/cache   available',
      `Mem:       ${fmt(m.totalMb).padStart(9)}   ${fmt(m.usedMb).padStart(9)}   ${fmt(m.freeMb).padStart(9)}       128Mi   ${fmt(m.buffCacheMb).padStart(9)}   ${fmt(m.availableMb).padStart(9)}`,
      `Swap:      ${fmt(m.swapTotalMb).padStart(9)}   ${fmt(m.swapUsedMb).padStart(9)}   ${fmt(m.swapTotalMb - m.swapUsedMb).padStart(9)}`,
    ];
    return {
      nextState: state,
      output: lines.join('\n'),
      error: null,
      action: mkAction({ type: 'trace' }),
    };
  }

  if (cmd === 'uptime') {
    const load = ops.loadAvg ?? [0.18, 0.22, 0.19];
    const line =
      ops.uptimeStr ??
      ` 02:14:09 up 14 days,  3:42,  1 user,  load average: ${load.map((n) => n.toFixed(2)).join(', ')}`;
    return { nextState: state, output: line, error: null, action: mkAction({ type: 'trace' }) };
  }

  if (cmd === 'dmesg') {
    let levelFilter = '';
    const lIdx = args.indexOf('-l');
    if (lIdx !== -1 && args[lIdx + 1]) levelFilter = args[lIdx + 1];
    const ring = (ops.kernelRing ?? []).filter((e) => !levelFilter || levelFilter.includes(e.level));
    const rows = ring.map((e) => `[${e.ts.padStart(10)}] ${e.level.toUpperCase().padEnd(4)} ${e.msg}`);
    return {
      nextState: state,
      output: rows.join('\n') || '-- Kernel ring buffer empty --',
      error: null,
      action: mkAction({ type: 'trace' }),
    };
  }

  if (cmd === 'vmstat') {
    const m = ops.memory ?? {
      totalMb: 4096,
      usedMb: 1240,
      freeMb: 920,
      buffCacheMb: 1936,
      availableMb: 2680,
      swapTotalMb: 1024,
      swapUsedMb: 0,
    };
    const highLoad = (ops.loadAvg?.[0] ?? 0.2) > 2;
    const header =
      'procs -----------memory---------- ---swap-- -----io---- -system-- -------cpu-------\n' +
      ' r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st gu';
    const row = highLoad
      ? ` 5  1  ${String(m.swapUsedMb * 1024).padStart(6)} ${String(m.freeMb * 1024).padStart(6)}  84200 620400   12   28   410   190 1420 3810 62 18  8 12  0  0`
      : ` 1  0      0 ${String(m.freeMb * 1024).padStart(6)} 148200 1840000    0    0    12    18  180  340  8  3 88  1  0  0`;
    return { nextState: state, output: `${header}\n${row}`, error: null, action: mkAction({ type: 'trace' }) };
  }

  if (cmd === 'iostat') {
    const highLoad = (ops.loadAvg?.[0] ?? 0.2) > 2;
    const out = [
      'Linux 6.6.67 (zoo-linux-lab) \t12/09/2026 \t_x86_64_\t(4 CPU)',
      '',
      'avg-cpu:  %user   %nice %system %iowait  %steal   %idle',
      highLoad
        ? '          61.40    0.00   18.20   12.10    0.00    8.30'
        : '           7.80    0.00    2.40    0.90    0.00   88.90',
      '',
      'Device            r/s     w/s     rkB/s     wkB/s   await  %util',
      highLoad
        ? 'vda             182.0    94.0   7240.00   3120.00   14.80  78.40'
        : 'vda               4.2     8.1    128.00    240.00    0.65   2.10',
    ].join('\n');
    return { nextState: state, output: out, error: null, action: mkAction({ type: 'trace' }) };
  }

  if (cmd === 'ufw') {
    const sub = args[0] ?? 'status';
    const rules = [...(ops.firewallRules ?? [])];
    if (sub === 'allow' || sub === 'deny') {
      const target = args[1] ?? '';
      const [portStr, protoRaw] = target.split('/');
      const port = Number(portStr);
      if (!Number.isInteger(port) || port <= 0) {
        return { nextState: state, output: '', error: `ERROR: invalid port specification '${target}'`, action: mkAction({ type: 'firewall' }) };
      }
      const proto: 'tcp' | 'udp' = protoRaw === 'udp' ? 'udp' : 'tcp';
      const existing = rules.findIndex((r) => r.port === port && r.proto === proto);
      const entry = { port, proto, action: sub as 'allow' | 'deny', comment: 'user rule' };
      if (existing >= 0) rules[existing] = entry;
      else rules.push(entry);
      ops.firewallRules = rules;
      return {
        nextState: { ...state, ops },
        output: `Rule updated (${sub.toUpperCase()} ${port}/${proto})`,
        error: null,
        action: mkAction({ type: 'firewall' }),
      };
    }
    if (sub === 'enable') {
      return {
        nextState: { ...state, ops },
        output: 'Firewall is active and enabled on system startup',
        error: null,
        action: mkAction({ type: 'firewall' }),
      };
    }
    const lines = [
      'Status: active',
      'To                         Action      From',
      '--                         ------      ----',
      ...rules.map((r) => `${(r.port + '/' + r.proto).padEnd(26)} ${r.action.toUpperCase().padEnd(11)} Anywhere`),
    ];
    return { nextState: state, output: lines.join('\n'), error: null, action: mkAction({ type: 'firewall' }) };
  }

  if (cmd === 'nft') {
    const rules = ops.firewallRules ?? [];
    const ruleLines = rules
      .map(
        (r) =>
          `        ${r.proto} dport ${r.port} ${r.action === 'allow' ? 'accept' : 'drop'} # ${r.comment ?? ''}`,
      )
      .join('\n');
    const out = [
      'table inet filter {',
      '    chain input {',
      '        type filter hook input priority filter; policy drop;',
      '        ct state established,related accept',
      '        iif "lo" accept',
      ruleLines,
      '    }',
      '}',
    ].join('\n');
    return { nextState: state, output: out, error: null, action: mkAction({ type: 'firewall' }) };
  }

  if (cmd === 'unshare') {
    const nsFlags: Array<{ flag: string; type: 'net' | 'pid' | 'mnt' | 'uts' | 'user' | 'ipc' }> = [
      { flag: '--net', type: 'net' },
      { flag: '-n', type: 'net' },
      { flag: '--pid', type: 'pid' },
      { flag: '-p', type: 'pid' },
      { flag: '--mount', type: 'mnt' },
      { flag: '-m', type: 'mnt' },
      { flag: '--uts', type: 'uts' },
      { flag: '-u', type: 'uts' },
      { flag: '--user', type: 'user' },
      { flag: '-U', type: 'user' },
    ];
    const requested = nsFlags.filter((f) => args.includes(f.flag)).map((f) => f.type);
    const types: Array<'net' | 'pid' | 'mnt' | 'uts' | 'user' | 'ipc'> =
      requested.length > 0 ? Array.from(new Set(requested)) : ['uts'];
    const nsList = [...(ops.namespaces ?? [])];
    const created: string[] = [];
    for (const t of types) {
      const id = String(4026532500 + nsList.length * 7);
      nsList.push({
        ns: id,
        type: t,
        nprocs: 1,
        pid: 4320,
        user: state.currentUser,
        command: args.find((a) => !a.startsWith('-')) ?? 'bash (isolated)',
      });
      created.push(`${t}:[${id}]`);
    }
    ops.namespaces = nsList;
    return {
      nextState: { ...state, ops },
      output: `Unshared Linux namespaces (${created.join(', ')}) for isolated sub-environment.`,
      error: null,
      action: mkAction({ type: 'namespace' }),
    };
  }

  if (cmd === 'lsns') {
    let typeFilter = '';
    const tIdx = args.indexOf('-t');
    if (tIdx !== -1 && args[tIdx + 1]) typeFilter = args[tIdx + 1];
    const rows = (ops.namespaces ?? [])
      .filter((n) => !typeFilter || n.type === typeFilter)
      .map(
        (n) =>
          `${n.ns.padEnd(11)} ${n.type.padEnd(6)} ${String(n.nprocs).padStart(6)} ${String(n.pid).padStart(5)} ${n.user.padEnd(6)} ${n.command}`,
      );
    return {
      nextState: state,
      output: ['        NS TYPE   NPROCS   PID USER   COMMAND', ...rows].join('\n'),
      error: null,
      action: mkAction({ type: 'namespace' }),
    };
  }

  if (cmd === 'strace') {
    const target = args.find((a) => !a.startsWith('-') && !a.startsWith('trace='));
    if (!target) {
      return { nextState: state, output: '', error: 'usage: strace [-e trace=file] <program>', action: mkAction({ type: 'trace' }) };
    }
    if (target.includes('zoo-worker')) {
      const hasConf = Boolean(getNode(state.root, '/etc/zoo-worker.conf'));
      if (hasConf) {
        return {
          nextState: state,
          output: [
            'execve("/usr/local/bin/zoo-worker", ["/usr/local/bin/zoo-worker"], 0x7ffd) = 0',
            'openat(AT_FDCWD, "/etc/zoo-worker.conf", O_RDONLY) = 3',
            'read(3, "MODE=production\\n", 4096)        = 16',
            'close(3)                                = 0',
            'write(1, "zoo-worker ready\\n", 17)      = 17',
            'exit_group(0)                           = ?',
            '+++ exited with 0 +++',
          ].join('\n'),
          error: null,
          action: mkAction({ type: 'trace' }),
        };
      }
      return {
        nextState: state,
        output: (ops.straceMocks?.['/usr/local/bin/zoo-worker'] ?? []).join('\n'),
        error: 'strace: traced process exited with status 1 (missing /etc/zoo-worker.conf)',
        action: mkAction({ type: 'trace' }),
      };
    }
    return {
      nextState: state,
      output: [
        `execve("/usr/bin/${basename(target)}", ["${target}"], 0x7ffd) = 0`,
        'brk(NULL)                               = 0x559c1200',
        `openat(AT_FDCWD, "${state.cwd}", O_RDONLY|O_DIRECTORY) = 3`,
        'close(3)                                = 0',
        'exit_group(0)                           = ?',
        '+++ exited with 0 +++',
      ].join('\n'),
      error: null,
      action: mkAction({ type: 'trace' }),
    };
  }

  if (cmd === 'apt') {
    const sub = args[0] ?? 'list';
    const extraPkgs = (ops.env.APT_INSTALLED ?? '').split(',').filter(Boolean);
    const basePkgs = [
      'bash/noble,now 5.2.21-2ubuntu4 amd64 [installed]',
      'coreutils/noble,now 9.4-3ubuntu6 amd64 [installed]',
      'curl/noble,now 8.5.0-2ubuntu10 amd64 [installed]',
      'libssl3t64/noble,now 3.0.13-0ubuntu3 amd64 [installed,automatic]',
      'openssh-client/noble,now 1:9.6p1-3ubuntu13 amd64 [installed]',
      'systemd/noble,now 255.4-1ubuntu8 amd64 [installed]',
    ];
    if (sub === 'list') {
      const all = [...basePkgs, ...extraPkgs.map((p) => `${p}/noble,now 1.7.1 amd64 [installed]`)];
      return {
        nextState: state,
        output: `Listing...\n${all.join('\n')}`,
        error: null,
        action: mkAction({ type: 'storage' }),
      };
    }
    if (sub === 'update') {
      return {
        nextState: state,
        output:
          'Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\n' +
          'Reading package lists... Done\nBuilding dependency tree... Done',
        error: null,
        action: mkAction({ type: 'storage' }),
      };
    }
    if (sub === 'install') {
      const pkg = args.find((a, i) => i > 0 && !a.startsWith('-'));
      if (!pkg) {
        return { nextState: state, output: '', error: 'apt: specify a package name (e.g. apt install jq)', action: mkAction({ type: 'none' }) };
      }
      if (!extraPkgs.includes(pkg)) extraPkgs.push(pkg);
      ops.env.APT_INSTALLED = extraPkgs.join(',');
      return {
        nextState: { ...state, ops },
        output:
          `Reading package lists... Done\nThe following NEW packages will be installed:\n  ${pkg}\n` +
          `Unpacking ${pkg} into global /usr/bin/${pkg} ...\nSetting up ${pkg} ... Done.`,
        error: null,
        action: mkAction({ type: 'storage' }),
      };
    }
    if (sub === 'search') {
      const term = (args[1] ?? '').toLowerCase();
      const catalog = ['jq - lightweight JSON processor', 'ripgrep - recursive line-oriented search', 'nginx - high performance HTTP server', 'postgresql - object-relational SQL database'];
      const hits = catalog.filter((c) => !term || c.toLowerCase().includes(term));
      return { nextState: state, output: hits.join('\n') || 'No matching packages.', error: null, action: mkAction({ type: 'storage' }) };
    }
    return { nextState: state, output: 'usage: apt [list --installed | update | install <pkg> | search <term>]', error: null, action: mkAction({ type: 'none' }) };
  }

  if (cmd === 'dpkg') {
    const out = [
      'Desired=Unknown/Install/Remove/Purge/Hold',
      '|/ Err?=(none)/Reinst-required',
      '||/ Name           Version          Architecture Description',
      '+++-==============-================-============-========================================',
      'ii  bash           5.2.21-2ubuntu4  amd64        GNU Bourne Again SHell',
      'ii  curl           8.5.0-2ubuntu10  amd64        command line tool for transferring data',
      'ii  libssl3t64     3.0.13-0ubuntu3  amd64        Secure Sockets Layer toolkit',
      'ii  systemd        255.4-1ubuntu8   amd64        system and service manager (PID 1)',
    ].join('\n');
    return { nextState: state, output: out, error: null, action: mkAction({ type: 'storage' }) };
  }

  if (cmd === 'ldd') {
    const bin = args[0] ?? '/usr/bin/curl';
    const out = [
      `${bin} dynamic shared libraries (.so):`,
      '\tlinux-vdso.so.1 (0x00007fff42a1b000)',
      '\tlibcurl.so.4 => /usr/lib/x86_64-linux-gnu/libcurl.so.4 (0x00007f9a1c400000)',
      '\tlibssl.so.3 => /usr/lib/x86_64-linux-gnu/libssl.so.3 (0x00007f9a1c120000)',
      '\tlibc.so.6 => /lib/x86_64-linux-gnu/libc.so.6 (0x00007f9a1be00000)',
    ].join('\n');
    return { nextState: state, output: out, error: null, action: mkAction({ type: 'storage' }) };
  }

  if (cmd === 'nano') {
    const fileArg = args.find((a) => !a.startsWith('-'));
    return {
      nextState: state,
      output:
        `GNU nano 7.2 — Beginner-Friendly Terminal Editor${fileArg ? ` (${fileArg})` : ''}\n` +
        `  ^O (Ctrl+O) : Write Out (save file)\n` +
        `  ^X (Ctrl+X) : Exit nano\n` +
        `  ^K / ^U     : Cut line / Paste line\n` +
        `  ^W          : Search text\n` +
        `Tip: '^' in nano footer always stands for the Ctrl key.`,
      error: null,
      action: mkAction({ type: 'more' }),
    };
  }

  if (cmd === 'vim') {
    const fileArg = args.find((a) => !a.startsWith('-'));
    return {
      nextState: state,
      output:
        `VIM — Modal Terminal Editor${fileArg ? ` (${fileArg})` : ''}\n` +
        `  Normal mode  : Default navigation mode (press Esc anytime to return here)\n` +
        `  Insert mode  : Press 'i' to type text\n` +
        `  Command mode : Press ':' then -> :wq (save & quit) | :q! (quit without saving)\n` +
        `Tip: Stuck in vim? Press Esc, type :q!, and hit Enter.`,
      error: null,
      action: mkAction({ type: 'more' }),
    };
  }

  return {
    nextState: state,
    output: '',
    error: `${cmd}: unsupported ops command`,
    action: mkAction({ type: 'none' }),
  };
}

// Keep unused imports clean (dirname is used dynamically if needed later)
void dirname;
