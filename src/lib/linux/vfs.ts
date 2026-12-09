import type { UserAccount, VNode } from './types';

/**
 * Recursively clones plain/Proxy objects and arrays without native `structuredClone`,
 * which throws `DataCloneError` on Svelte 5 `$state` Proxy objects.
 */
export function deepClone<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (value instanceof Date) {
    return new Date(value.getTime()) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => deepClone(item)) as T;
  }
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(value as Record<string, unknown>)) {
    out[key] = deepClone((value as Record<string, unknown>)[key]);
  }
  return out as T;
}

export function cloneNode(node: VNode): VNode {
  const copy: VNode = {
    name: node.name,
    kind: node.kind,
    owner: node.owner,
    group: node.group,
    mode: node.mode,
    size: node.size,
    modified: node.modified,
  };
  if (node.content !== undefined) {
    copy.content = node.content;
  }
  if (node.children) {
    copy.children = {};
    for (const [key, child] of Object.entries(node.children)) {
      copy.children[key] = cloneNode(child);
    }
  }
  return copy;
}

export function normalizePathSegments(parts: string[]): string[] {
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      stack.pop();
    } else {
      stack.push(part);
    }
  }
  return stack;
}

export function resolvePath(
  cwd: string,
  input: string,
  users: Record<string, UserAccount>,
  currentUser: string,
): string {
  const raw = input.trim();
  if (!raw || raw === '.') return cwd;

  let base = raw;
  if (raw === '~' || raw.startsWith('~/')) {
    const home = users[currentUser]?.home ?? `/home/${currentUser}`;
    base = home + raw.slice(1);
  } else if (raw.startsWith('~')) {
    const slashIdx = raw.indexOf('/');
    const targetUser = slashIdx === -1 ? raw.slice(1) : raw.slice(1, slashIdx);
    const rest = slashIdx === -1 ? '' : raw.slice(slashIdx);
    if (users[targetUser]) {
      base = users[targetUser].home + rest;
    }
  }

  const combined = base.startsWith('/') ? base : `${cwd === '/' ? '' : cwd}/${base}`;
  const normalized = normalizePathSegments(combined.split('/'));
  return normalized.length === 0 ? '/' : `/${normalized.join('/')}`;
}

export function dirname(absPath: string): string {
  if (absPath === '/') return '/';
  const idx = absPath.lastIndexOf('/');
  return idx <= 0 ? '/' : absPath.slice(0, idx);
}

export function basename(absPath: string): string {
  if (absPath === '/') return '/';
  const idx = absPath.lastIndexOf('/');
  return idx === -1 ? absPath : absPath.slice(idx + 1);
}

export function getNode(root: VNode, absPath: string): VNode | null {
  if (absPath === '/') return root;
  const parts = absPath.split('/').filter(Boolean);
  let cur: VNode | undefined = root;
  for (const part of parts) {
    if (!cur || cur.kind !== 'dir' || !cur.children) return null;
    cur = cur.children[part];
  }
  return cur ?? null;
}

export function setNode(root: VNode, absPath: string, node: VNode): VNode | null {
  if (absPath === '/') return null;
  const nextRoot = cloneNode(root);
  const parentPath = dirname(absPath);
  const name = basename(absPath);
  const parent = getNode(nextRoot, parentPath);
  if (!parent || parent.kind !== 'dir') return null;
  if (!parent.children) parent.children = {};
  parent.children[name] = { ...cloneNode(node), name };
  return nextRoot;
}

export function deleteNode(root: VNode, absPath: string): VNode | null {
  if (absPath === '/') return null;
  const nextRoot = cloneNode(root);
  const parent = getNode(nextRoot, dirname(absPath));
  const name = basename(absPath);
  if (!parent || parent.kind !== 'dir' || !parent.children || !parent.children[name]) {
    return null;
  }
  delete parent.children[name];
  return nextRoot;
}

export function globToRegex(pattern: string): RegExp {
  let out = '^';
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '*') {
      out += '.*';
    } else if (ch === '?') {
      out += '.';
    } else {
      out += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  out += '$';
  return new RegExp(out);
}

export function hasGlobChars(str: string): boolean {
  return /[*?]/.test(str);
}

export function expandGlob(
  root: VNode,
  cwd: string,
  pattern: string,
  users: Record<string, UserAccount>,
  currentUser: string,
): string[] {
  if (!hasGlobChars(pattern)) {
    return [pattern];
  }

  let dirPart = '';
  let filePattern = pattern;
  const lastSlash = pattern.lastIndexOf('/');
  if (lastSlash !== -1) {
    dirPart = pattern.slice(0, lastSlash + 1);
    filePattern = pattern.slice(lastSlash + 1);
  }

  const targetDirAbs = dirPart
    ? resolvePath(cwd, dirPart.slice(0, -1) || '/', users, currentUser)
    : cwd;

  const dirNode = getNode(root, targetDirAbs);
  if (!dirNode || dirNode.kind !== 'dir' || !dirNode.children) {
    return [];
  }

  const re = globToRegex(filePattern);
  const includeHidden = filePattern.startsWith('.');
  const matches = Object.keys(dirNode.children)
    .filter((name) => (includeHidden || !name.startsWith('.')) && re.test(name))
    .sort()
    .map((name) => `${dirPart}${name}`);

  return matches;
}

export function formatPermissions(node: VNode): string {
  const prefix = node.kind === 'dir' ? 'd' : '-';
  const bits = [
    (node.mode >> 6) & 7,
    (node.mode >> 3) & 7,
    node.mode & 7,
  ];
  const triads = bits
    .map((b) => `${b & 4 ? 'r' : '-'}${b & 2 ? 'w' : '-'}${b & 1 ? 'x' : '-'}`)
    .join('');
  return `${prefix}${triads}`;
}

export function formatOctal(mode: number): string {
  return (mode & 0o777).toString(8).padStart(3, '0');
}

export function parseChmod(spec: string, currentMode: number): number | null {
  const trimmed = spec.trim();
  if (/^[0-7]{3,4}$/.test(trimmed)) {
    return parseInt(trimmed.slice(-3), 8);
  }

  let mode = currentMode & 0o777;
  const clauses = trimmed.split(',');
  for (const clause of clauses) {
    const match = /^([ugoa]*)([+\-=])([rwx]+)$/.exec(clause.trim());
    if (!match) return null;
    const [, whoRaw, op, permsRaw] = match;
    const who = whoRaw || 'a';
    let permMask = 0;
    if (permsRaw.includes('r')) permMask |= 4;
    if (permsRaw.includes('w')) permMask |= 2;
    if (permsRaw.includes('x')) permMask |= 1;

    let combinedMask = 0;
    if (who.includes('u') || who.includes('a')) combinedMask |= permMask << 6;
    if (who.includes('g') || who.includes('a')) combinedMask |= permMask << 3;
    if (who.includes('o') || who.includes('a')) combinedMask |= permMask;

    let clearScope = 0;
    if (who.includes('u') || who.includes('a')) clearScope |= 7 << 6;
    if (who.includes('g') || who.includes('a')) clearScope |= 7 << 3;
    if (who.includes('o') || who.includes('a')) clearScope |= 7;

    if (op === '+') {
      mode |= combinedMask;
    } else if (op === '-') {
      mode &= ~combinedMask;
    } else if (op === '=') {
      mode = (mode & ~clearScope) | combinedMask;
    }
  }
  return mode & 0o777;
}

export function listPathsUnder(root: VNode, startAbs: string, maxDepth = 4): string[] {
  const startNode = getNode(root, startAbs);
  if (!startNode) return [];
  const out: string[] = [startAbs];

  function walk(node: VNode, path: string, depth: number) {
    if (depth >= maxDepth || node.kind !== 'dir' || !node.children) return;
    for (const name of Object.keys(node.children).sort()) {
      if (name.startsWith('.')) continue;
      const childPath = path === '/' ? `/${name}` : `${path}/${name}`;
      out.push(childPath);
      walk(node.children[name], childPath, depth + 1);
    }
  }

  walk(startNode, startAbs, 0);
  return out;
}
