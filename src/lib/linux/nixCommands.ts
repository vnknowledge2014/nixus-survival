import type { LinuxState, NixFlakeInput, NixGeneration, NixStoreEntry, NixSystemState, VisualAction, VNode } from './types';
import { deepClone, getNode, resolvePath, setNode } from './vfs';

export interface NixExecOutput {
  nextState: LinuxState;
  output: string;
  error: string | null;
  action: VisualAction;
}

interface CatalogPkg {
  name: string;
  version: string;
  hash: string;
  narSizeKb: number;
  closureSizeMb: number;
  references: string[];
  description: string;
  runOutput?: string;
}

const NIXPKGS_CATALOG: Record<string, CatalogPkg> = {
  glibc: {
    name: 'glibc',
    version: '2.40-66',
    hash: '3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q',
    narSizeKb: 31200,
    closureSizeMb: 31.2,
    references: [],
    description: 'GNU C Library',
  },
  bash: {
    name: 'bash',
    version: '5.2p37',
    hash: '9k4m1n7v2c8x5z0q3w6e8r1t4y7u9i2o',
    narSizeKb: 2480,
    closureSizeMb: 33.7,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'GNU Bourne-Again SHell',
  },
  hello: {
    name: 'hello',
    version: '2.12.1',
    hash: 'a8c5x9r2t4y6u1i3o7p0l2k4j6h8g9f1',
    narSizeKb: 260,
    closureSizeMb: 31.5,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Program that produces a familiar, friendly greeting',
    runOutput: 'Hello, world! (executed purely from /nix/store)',
  },
  cowsay: {
    name: 'cowsay',
    version: '3.8.4',
    hash: 'b7n2m4k9j1h6g3f8d5s2a0q4w8e1r5t9',
    narSizeKb: 180,
    closureSizeMb: 48.2,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Configurable talking cow in ASCII',
    runOutput: ' _________\n< Nix runs! >\n ---------\n        \\   ^__^\n         \\  (oo)\\_______',
  },
  ripgrep: {
    name: 'ripgrep',
    version: '14.1.1',
    hash: 'c4f9d2s6a1q8w3e7r5t0y2u9i4o6p1l8',
    narSizeKb: 4820,
    closureSizeMb: 36.1,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Fast line-oriented search tool (rg)',
    runOutput: 'ripgrep 14.1.1 (reproducible store binary)',
  },
  fd: {
    name: 'fd',
    version: '10.2.0',
    hash: 'd1g7h3j9k5l2m8n4b6v0c3x7z1a5s9f2',
    narSizeKb: 2890,
    closureSizeMb: 34.1,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Simple, fast, and user-friendly alternative to find',
  },
  jq: {
    name: 'jq',
    version: '1.7.1',
    hash: 'e5r2t8y4u1i7o3p9l6k2j8h4g0f5d1s7',
    narSizeKb: 1210,
    closureSizeMb: 32.4,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Lightweight and flexible command-line JSON processor',
    runOutput: 'jq-1.7.1',
  },
  git: {
    name: 'git',
    version: '2.47.1',
    hash: 'f8u3i6o9p2l5k8j1h4g7f0d3s6a9q2w5',
    narSizeKb: 22400,
    closureSizeMb: 78.4,
    references: [
      '/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66',
      '/nix/store/9k4m1n7v2c8x5z0q3w6e8r1t4y7u9i2o-bash-5.2p37',
    ],
    description: 'Distributed version control system',
  },
  neovim: {
    name: 'neovim',
    version: '0.10.3',
    hash: 'g2w6e9r3t7y1u4i8o0p5l9k3j7h1g4f8',
    narSizeKb: 29400,
    closureSizeMb: 92.6,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Vim-fork focused on extensibility and usability',
  },
  tmux: {
    name: 'tmux',
    version: '3.5a',
    hash: 'h4y8u2i6o0p3l7k1j5h9g2f6d0s4a8q2',
    narSizeKb: 1840,
    closureSizeMb: 35.9,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Terminal multiplexer',
  },
  htop: {
    name: 'htop',
    version: '3.3.0',
    hash: 'i6o1p5l9k3j7h2g6f0d4s8a2q6w0e4r8',
    narSizeKb: 760,
    closureSizeMb: 32.0,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Interactive process viewer',
  },
  nodejs: {
    name: 'nodejs',
    version: '22.12.0',
    hash: 'j8l2k6j0h4g8f3d7s1a5q9w3e7r1t5y9',
    narSizeKb: 58200,
    closureSizeMb: 112.4,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Event-driven I/O runtime for JavaScript',
    runOutput: 'v22.12.0',
  },
  rustc: {
    name: 'rustc',
    version: '1.84.0',
    hash: 'k1m5n9b3v7c1x5z9a3s7d1f5g9h3j7k1',
    narSizeKb: 142000,
    closureSizeMb: 280.5,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Safe, concurrent, practical systems language compiler',
  },
  python3: {
    name: 'python3',
    version: '3.12.8',
    hash: 'l3p7o1i5u9y3t7r1e5w9q3a7s1d5f9g3',
    narSizeKb: 64100,
    closureSizeMb: 128.0,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'High-level dynamically-typed programming language',
    runOutput: 'Python 3.12.8',
  },
  ollama: {
    name: 'ollama',
    version: '0.6.2',
    hash: 'm5n9b3v7c1x5z9q3w7e1r5t9y3u7i1o5',
    narSizeKb: 96400,
    closureSizeMb: 215.2,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Get up and running with large language models locally',
    runOutput: 'ollama version is 0.6.2',
  },
  devenv: {
    name: 'devenv',
    version: '1.4.1',
    hash: 'n7b1v5c9x3z7a1s5d9f3g7h1j5k9l3p7',
    narSizeKb: 38200,
    closureSizeMb: 94.0,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Fast, declarative, reproducible developer environments',
  },
  alejandra: {
    name: 'alejandra',
    version: '3.1.0',
    hash: 'p1q2r3s4t5u6v7w8x9y0z1a2b3c4d5e6',
    narSizeKb: 4200,
    closureSizeMb: 35.4,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Uncompromising Nix Code Formatter',
  },
  nh: {
    name: 'nh',
    version: '3.8.0',
    hash: 'q7w8e9r0t1y2u3i4o5p6a7s8d9f0g1h2',
    narSizeKb: 6400,
    closureSizeMb: 39.8,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Yet another Nix CLI helper (nh os / nh home / nh clean)',
  },
  sops: {
    name: 'sops',
    version: '3.9.2',
    hash: 'r2t4y6u8i0o2p4a6s8d0f2g4h6j8k0l2',
    narSizeKb: 9800,
    closureSizeMb: 41.2,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Simple and flexible tool for managing encrypted secrets',
  },
  disko: {
    name: 'disko',
    version: '1.11.0',
    hash: 's3d5f7g9h1j3k5l7z9x1c3v5b7n9m1q3',
    narSizeKb: 2100,
    closureSizeMb: 36.8,
    references: ['/nix/store/3y2v7q8k1m0f8p1j4n6c9b2d3w7z5x0q-glibc-2.40-66'],
    description: 'Declarative disk partitioning and formatting using Nix',
  },
};

function makeStoreEntry(pkg: CatalogPkg, referencedByProfile = false): NixStoreEntry {
  return {
    hash: pkg.hash,
    name: pkg.name,
    version: pkg.version,
    storePath: `/nix/store/${pkg.hash}-${pkg.name}-${pkg.version}`,
    narSizeKb: pkg.narSizeKb,
    references: [...pkg.references],
    referencedByProfile,
    closureSizeMb: pkg.closureSizeMb,
    description: pkg.description,
  };
}

export function createDefaultNixState(
  platform: NixSystemState['platform'] = 'nixos',
): NixSystemState {
  const store: Record<string, NixStoreEntry> = {};
  for (const baseName of ['glibc', 'bash', 'hello', 'ripgrep', 'git', 'neovim']) {
    const pkg = NIXPKGS_CATALOG[baseName];
    const inProfile = baseName === 'git' || baseName === 'ripgrep';
    const entry = makeStoreEntry(pkg, inProfile);
    store[entry.storePath] = entry;
  }

  const flakeInputs: NixFlakeInput[] = [
    {
      name: 'nixpkgs',
      url: 'github:NixOS/nixpkgs/nixos-24.11',
      rev: 'a3b4c5d6e7f8901234567890abcdef1234567890',
      lastModified: '2026-12-01',
      narHash: 'sha256-9kR4m8P1xQ7vL2nT6wZ0yB5cF3hJ8dN1eG4sK2uV9aM=',
    },
    {
      name: 'home-manager',
      url: 'github:nix-community/home-manager/release-24.11',
      rev: 'b7e8f9a0c1d2345678901234abcdef5678901234',
      lastModified: '2026-12-03',
      narHash: 'sha256-3tW6r9Y2uI5oP8aS1dF4gH7jK0lZ3xC6vB9nM2qE5wR=',
    },
  ];

  if (platform === 'macos') {
    flakeInputs.push({
      name: 'nix-darwin',
      url: 'github:LnL7/nix-darwin/nix-darwin-24.11',
      rev: 'd4c3b2a1f0e9876543210987fedcba6543210987',
      lastModified: '2026-12-04',
      narHash: 'sha256-7pL2k9J4h1G8f5D3s6A0q9W2e5R8t1Y4u7I0o3P6l9K=',
    });
  }

  return {
    platform,
    store,
    profilePackages: ['git', 'ripgrep'],
    profileGenerations: [
      {
        id: 1,
        createdAt: '2026-12-01 09:00',
        label: 'Initial profile (git)',
        packages: ['git'],
        storePath: '/nix/var/nix/profiles/per-user/zoo/profile-1-link',
      },
      {
        id: 2,
        createdAt: '2026-12-05 14:20',
        label: 'Added ripgrep',
        packages: ['git', 'ripgrep'],
        storePath: '/nix/var/nix/profiles/per-user/zoo/profile-2-link',
      },
    ],
    activeProfileGen: 2,
    systemGenerations: [
      {
        id: 41,
        createdAt: '2026-11-24 10:15',
        label: platform === 'macos' ? 'nix-darwin 24.11-base' : 'NixOS 24.11 (Vicuna)',
        packages: ['git', 'vim', 'openssh'],
        kernel: platform === 'macos' ? 'darwin-24.1' : '6.6.63',
        storePath: '/nix/store/sys41-system-24.11',
      },
      {
        id: 42,
        createdAt: '2026-12-01 18:40',
        label: platform === 'macos' ? 'nix-darwin + homebrew bridge' : 'NixOS 24.11 + pipewire',
        packages: ['git', 'neovim', 'ripgrep', 'openssh'],
        kernel: platform === 'macos' ? 'darwin-24.1' : '6.6.65',
        storePath: '/nix/store/sys42-system-24.11',
      },
      {
        id: 43,
        createdAt: '2026-12-08 08:30',
        label: platform === 'macos' ? 'nix-darwin + Determinate Nix' : 'NixOS 24.11 + flakes + ollama',
        packages: ['git', 'neovim', 'ripgrep', 'ollama', 'openssh'],
        kernel: platform === 'macos' ? 'darwin-24.2' : '6.6.67',
        storePath: '/nix/store/sys43-system-24.11',
      },
    ],
    activeSystemGen: 43,
    homeGenerations: [
      {
        id: 11,
        createdAt: '2026-12-02 11:10',
        label: 'zsh + git dotfiles',
        packages: ['ripgrep', 'fd', 'jq'],
        storePath: '/nix/store/hm11-home-manager-generation',
      },
      {
        id: 12,
        createdAt: '2026-12-07 16:45',
        label: 'zsh + neovim + direnv',
        packages: ['ripgrep', 'fd', 'jq', 'neovim', 'tmux'],
        storePath: '/nix/store/hm12-home-manager-generation',
      },
    ],
    activeHomeGen: 12,
    flakeInputs,
    activeDevShell: [],
    ephemeralShellPkgs: [],
    direnvAllowed: false,
    devenvActiveServices: [],
    symlinks: {
      '/home/zoo/.nix-profile': '/nix/var/nix/profiles/per-user/zoo/profile-2-link',
      '/run/current-system': '/nix/store/sys43-system-24.11',
    },
    gitUntracked: [],
  };
}

function ensureNix(state: LinuxState): NixSystemState {
  return state.nix ? deepClone(state.nix) : createDefaultNixState('nixos');
}

function parsePkgRef(ref: string): string {
  const cleaned = ref.replace(/^nixpkgs#/, '').trim();
  return cleaned;
}

function realizePkg(nix: NixSystemState, pkgName: string, markProfile = false): NixStoreEntry | null {
  const pkg = NIXPKGS_CATALOG[pkgName];
  if (!pkg) return null;
  const existing = Object.values(nix.store).find((e) => e.name === pkgName);
  if (existing) {
    if (markProfile) existing.referencedByProfile = true;
    return existing;
  }
  const entry = makeStoreEntry(pkg, markProfile);
  nix.store[entry.storePath] = entry;
  return entry;
}

function sha256HexSync(input: string): string {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  const bytes = Array.from(new TextEncoder().encode(input));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bitLen / Math.pow(2, i * 8)) & 0xff);

  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Array<number>(64).fill(0);
  for (let off = 0; off < bytes.length; off += 64) {
    for (let i = 0; i < 16; i++) {
      const b = off + i * 4;
      w[i] = ((bytes[b] << 24) | (bytes[b + 1] << 16) | (bytes[b + 2] << 8) | bytes[b + 3]) >>> 0;
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + s1 + ch + K[i] + w[i]) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (s0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }
  return H.map((x) => x.toString(16).padStart(8, '0')).join('');
}

function nixStoreHash32(seed: string): string {
  const hex = sha256HexSync(seed);
  const alphabet = '0123456789abcdfghijklmnpqrsvwxyz';
  let out = '';
  for (let i = 0; i < 32; i++) {
    const val = parseInt(hex.slice((i * 2) % 62, ((i * 2) % 62) + 2), 16);
    out += alphabet[val % alphabet.length];
  }
  return out;
}

function evalSimpleNixCondition(condRaw: string): boolean | null {
  const c = condRaw.trim();
  if (c === 'true') return true;
  if (c === 'false') return false;
  const eq = c.match(/^(.+?)\s*(==|!=)\s*(.+)$/);
  if (eq) {
    const l = eq[1].trim();
    const r = eq[3].trim();
    return eq[2] === '==' ? l === r : l !== r;
  }
  const cmp = c.match(/^(-?\d+)\s*(>=|<=|>|<)\s*(-?\d+)$/);
  if (cmp) {
    const a = Number(cmp[1]);
    const b = Number(cmp[3]);
    if (cmp[2] === '>') return a > b;
    if (cmp[2] === '<') return a < b;
    if (cmp[2] === '>=') return a >= b;
    return a <= b;
  }
  return null;
}

function evalSimpleNixExpr(expr: string): { ok: true; value: string } | { ok: false; err: string } {
  const trimmed = expr.trim();
  if (!trimmed) return { ok: false, err: 'error: empty Nix expression' };

  // assert cond; body
  const assertMatch = trimmed.match(/^assert\s+(.+?)\s*;\s*(.+)$/);
  if (assertMatch) {
    const ok = evalSimpleNixCondition(assertMatch[1]);
    if (ok === false) return { ok: false, err: `error: assertion failed: ${assertMatch[1]}` };
    if (ok === true) return evalSimpleNixExpr(assertMatch[2]);
  }

  // Conditional: if cond then a else b
  const ifMatch = trimmed.match(/^if\s+(.+?)\s+then\s+(.+?)\s+else\s+(.+)$/);
  if (ifMatch) {
    const condBool = evalSimpleNixCondition(ifMatch[1]);
    if (condBool !== null) {
      return evalSimpleNixExpr(condBool ? ifMatch[2] : ifMatch[3]);
    }
  }

  // Integer arithmetic: "a + b" or "a * b"
  const mathMatch = trimmed.match(/^(-?\d+)\s*([+\-*])\s*(-?\d+)$/);
  if (mathMatch) {
    const a = Number(mathMatch[1]);
    const b = Number(mathMatch[3]);
    const op = mathMatch[2];
    const res = op === '+' ? a + b : op === '-' ? a - b : a * b;
    return { ok: true, value: String(res) };
  }

  // builtins.hashString "sha256" "..."
  const hashMatch = trimmed.match(/^builtins\.hashString\s+"sha256"\s+"([^"]*)"$/);
  if (hashMatch) {
    return { ok: true, value: `"${sha256HexSync(hashMatch[1])}"` };
  }

  // (derivation { name = "..."; system = "..."; builder = "..."; }).outPath
  const drvOut = trimmed.match(/^\(\s*derivation\s*\{([^}]*)\}\s*\)\.outPath$/);
  if (drvOut) {
    const nameMatch = drvOut[1].match(/name\s*=\s*"([^"]+)"/);
    const drvName = nameMatch?.[1] ?? 'pkg';
    const hash32 = nixStoreHash32(trimmed);
    return { ok: true, value: `"/nix/store/${hash32}-${drvName}"` };
  }

  // Multi-binding or single-binding let: let a = 6; b = 7; in ...
  const multiLet = trimmed.match(/^let\s+(.+?)\s+in\s+(.+)$/);
  if (multiLet) {
    const [, bindingsRaw, bodyRaw] = multiLet;
    const bindings = bindingsRaw
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
    const fnMap = new Map<string, string>();
    let body = bodyRaw.trim();
    let matchedAny = false;

    for (const binding of bindings) {
      const m = binding.match(/^([a-zA-Z_][\w-]*)\s*=\s*(.+)$/);
      if (!m) continue;
      matchedAny = true;
      const [, varName, valRaw] = m;
      const valTrim = valRaw.trim();
      if (valTrim.includes(':')) {
        fnMap.set(varName, valTrim);
      } else {
        body = body.replace(new RegExp(`\\$\\{${varName}\\}`, 'g'), () =>
          valTrim.replace(/^"|"$/g, ''),
        );
        body = body.replace(new RegExp(`toString\\s+${varName}`, 'g'), () => `"${valTrim}"`);
        body = body.replace(new RegExp(`\\b${varName}\\b`, 'g'), valTrim);
      }
    }

    // Apply function calls in let body if any fn bindings exist
    if (fnMap.size > 0) {
      for (const [fnName, fnDef] of fnMap.entries()) {
        // Curried two-arg lambda: a: b: a + b -> fnName X Y
        const curried = fnDef.match(/^([a-zA-Z_][\w-]*)\s*:\s*([a-zA-Z_][\w-]*)\s*:\s*(.+)$/);
        if (curried) {
          const [, p1, p2, fnBody] = curried;
          const callRe = new RegExp(`^${fnName}\\s+(\\S+)\\s+(\\S+)$`);
          const cm = body.match(callRe);
          if (cm) {
            body = fnBody
              .replace(new RegExp(`\\b${p1}\\b`, 'g'), cm[1])
              .replace(new RegExp(`\\b${p2}\\b`, 'g'), cm[2]);
          }
        }
        // Destructuring lambda: { host ? "localhost", port, ... }: ... -> fnName { ... }
        const destruct = fnDef.match(/^\{([^}]*)\}\s*:\s*(.+)$/);
        if (destruct) {
          const [, formalStr, fnBody] = destruct;
          const callRe = new RegExp(`^${fnName}\\s+\\{([^}]*)\\}$`);
          const cm = body.match(callRe);
          if (cm) {
            const actuals: Record<string, string> = {};
            for (const pair of cm[1].split(';').map((s) => s.trim()).filter(Boolean)) {
              const kv = pair.match(/^([a-zA-Z_][\w-]*)\s*=\s*(.+)$/);
              if (kv) actuals[kv[1]] = kv[2].trim();
            }
            let outBody = fnBody.trim();
            for (const fItem of formalStr.split(',').map((s) => s.trim()).filter((s) => s && s !== '...')) {
              const fm = fItem.match(/^([a-zA-Z_][\w-]*)(?:\s*\?\s*(.+))?$/);
              if (fm) {
                const key = fm[1];
                const resolved = actuals[key] ?? fm[2]?.trim() ?? '""';
                outBody = outBody.replace(new RegExp(`toString\\s+${key}`, 'g'), () => resolved.replace(/^"|"$/g, ''));
                outBody = outBody.replace(new RegExp(`\\$\\{${key}\\}`, 'g'), () => resolved.replace(/^"|"$/g, ''));
                outBody = outBody.replace(new RegExp(`\\b${key}\\b`, 'g'), resolved);
              }
            }
            outBody = outBody.replace(/\$\{([^}]+)\}/g, (_, inner) => inner.trim().replace(/^"|"$/g, ''));
            body = outBody;
          }
        }
      }
    }

    if (matchedAny) {
      body = body.replace(/\$\{("[^"]*")\}/g, '$1').trim();
      if (body.includes('" + "')) {
        const parts = body.split('" + "').map((s) => s.replace(/^"|"$/g, ''));
        return { ok: true, value: `"${parts.join('')}"` };
      }
      if (body !== trimmed) {
        return evalSimpleNixExpr(body);
      }
      return { ok: true, value: body };
    }
  }

  // rec { ... } recursive attribute set
  const recMatch = trimmed.match(/^rec\s*\{([\s\S]*)\}(?:\.([a-zA-Z_][\w-]*))?$/);
  if (recMatch) {
    const pairs = recMatch[1].split(';').map((s) => s.trim()).filter(Boolean);
    const rawMap: Record<string, string> = {};
    for (const pair of pairs) {
      const m = pair.match(/^([a-zA-Z_][\w-]*)\s*=\s*(.+)$/);
      if (m) rawMap[m[1]] = m[2].trim();
    }
    const resolved: Record<string, string> = {};
    for (const [k, vRaw] of Object.entries(rawMap)) {
      let v = vRaw;
      for (const [otherK, otherVal] of Object.entries(rawMap)) {
        v = v.replace(new RegExp(`\\$\\{${otherK}\\}`, 'g'), otherVal.replace(/^"|"$/g, ''));
      }
      resolved[k] = v;
    }
    if (recMatch[2]) {
      const field = resolved[recMatch[2]];
      return field ? { ok: true, value: field } : { ok: false, err: `error: attribute '${recMatch[2]}' missing` };
    }
    const formatted = Object.entries(resolved)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k} = ${v};`)
      .join(' ');
    return { ok: true, value: `{ ${formatted} }` };
  }

  // Attribute merge ({ a = 1; } // { a = 2; }).a or without selector
  const mergeMatch = trimmed.match(/^\(?\{([^}]*)\}\s*\/\/\s*\{([^}]*)\}\)?(?:\.([a-zA-Z_][\w-]*))?$/);
  if (mergeMatch) {
    const merged: Record<string, string> = {};
    for (const chunk of [mergeMatch[1], mergeMatch[2]]) {
      for (const pair of chunk.split(';').map((s) => s.trim()).filter(Boolean)) {
        const kv = pair.match(/^([a-zA-Z_][\w-]*)\s*=\s*(.+)$/);
        if (kv) merged[kv[1]] = kv[2].trim();
      }
    }
    if (mergeMatch[3]) {
      const hit = merged[mergeMatch[3]];
      return hit ? { ok: true, value: hit } : { ok: false, err: `error: attribute '${mergeMatch[3]}' missing` };
    }
    const formatted = Object.entries(merged)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k} = ${v};`)
      .join(' ');
    return { ok: true, value: `{ ${formatted} }` };
  }

  // List concatenation: [ "a" ] ++ [ "b" ]
  const concatMatch = trimmed.match(/^\[([^\]]*)\]\s*\+\+\s*\[([^\]]*)\]$/);
  if (concatMatch) {
    const combined = `${concatMatch[1].trim()} ${concatMatch[2].trim()}`.trim();
    return { ok: true, value: combined ? `[ ${combined} ]` : '[ ]' };
  }

  // builtins.map (x: x * 10) [ 1 2 3 ]
  const mapMatch = trimmed.match(/^builtins\.map\s*\(\s*([a-zA-Z_][\w-]*)\s*:\s*([^)]+)\)\s*\[([^\]]*)\]$/);
  if (mapMatch) {
    const [, param, fnBody, inner] = mapMatch;
    const tokens = inner.match(/"[^"]*"|\S+/g) ?? [];
    const results: string[] = [];
    for (const tok of tokens) {
      const subst = fnBody.replace(new RegExp(`\\b${param}\\b`, 'g'), tok);
      const r = evalSimpleNixExpr(subst);
      if (!r.ok) return r;
      results.push(r.value);
    }
    return { ok: true, value: results.length > 0 ? `[ ${results.join(' ')} ]` : '[ ]' };
  }

  // builtins.length [ ... ] / head / tail
  const lenMatch = trimmed.match(/^builtins\.(length|head|tail)\s*\[([^\]]*)\]$/);
  if (lenMatch) {
    const [, fnName, inner] = lenMatch;
    const tokens = inner.match(/"[^"]*"|\S+/g) ?? [];
    if (fnName === 'length') return { ok: true, value: String(tokens.length) };
    if (fnName === 'head') {
      const headVal = tokens[0];
      return headVal !== undefined
        ? { ok: true, value: headVal }
        : { ok: false, err: "error: 'head' called on an empty list" };
    }
    return { ok: true, value: tokens.length > 1 ? `[ ${tokens.slice(1).join(' ')} ]` : '[ ]' };
  }

  // Simple lambda application: (x: x + 1) 41
  const lambdaApp = trimmed.match(/^\(\s*([a-zA-Z_][\w-]*)\s*:\s*([^)]+)\)\s+("[^"]*"|-?\d+|true|false)$/);
  if (lambdaApp) {
    const [, param, body, argVal] = lambdaApp;
    const subst = body.replace(new RegExp(`\\b${param}\\b`, 'g'), argVal).trim();
    return evalSimpleNixExpr(subst);
  }

  // Attrset field access: { a = 1; b = "hi"; }.a
  const attrAccess = trimmed.match(/^\{([^}]*)\}\s*\.([a-zA-Z_][\w-]*)$/);
  if (attrAccess) {
    const [, body, key] = attrAccess;
    const pairs = body.split(';').map((s) => s.trim()).filter(Boolean);
    for (const pair of pairs) {
      const m = pair.match(/^([a-zA-Z_][\w-]*)\s*=\s*(.+)$/);
      if (m && m[1] === key) {
        return { ok: true, value: m[2].trim() };
      }
    }
    return { ok: false, err: `error: attribute '${key}' missing` };
  }

  // builtins.attrNames { ... }
  const attrNames = trimmed.match(/^builtins\.attrNames\s*\{([^}]*)\}$/);
  if (attrNames) {
    const keys = attrNames[1]
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((pair) => pair.split('=')[0]?.trim())
      .filter(Boolean)
      .sort()
      .map((k) => `"${k}"`);
    return { ok: true, value: `[ ${keys.join(' ')} ]` };
  }

  // String or literal
  if (/^"[^"]*"$/.test(trimmed) || /^(true|false|null|-?\d+(?:\.\d+)?)$/.test(trimmed) || /^\[.*\]$/.test(trimmed)) {
    return { ok: true, value: trimmed };
  }

  // Fallback symbolic representation for valid Nix-looking attrsets/functions
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    return { ok: true, value: trimmed };
  }
  if (trimmed.includes(':')) {
    return { ok: true, value: '<LAMBDA>' };
  }

  return { ok: false, err: `error: syntax error or unsupported expression '${trimmed}' in simulated evaluator` };
}

function writeVfsFile(state: LinuxState, absPath: string, content: string): LinuxState {
  const name = absPath.split('/').filter(Boolean).pop() ?? 'file';
  const node: VNode = {
    name,
    kind: 'file',
    owner: state.currentUser,
    group: 'keepers',
    mode: 0o644,
    size: content.length,
    modified: 'Dec 08 12:00',
    content,
  };
  const updatedRoot = setNode(state.root, absPath, node);
  return updatedRoot ? { ...state, root: updatedRoot } : state;
}

const STARTER_FLAKE = `{
  description = "Reproducible project flake";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-24.11";
  };

  outputs = { self, nixpkgs }:
    let
      system = "x86_64-linux";
      pkgs = nixpkgs.legacyPackages.\${system};
    in {
      devShells.\${system}.default = pkgs.mkShell {
        packages = [ pkgs.nodejs pkgs.rustc pkgs.ripgrep ];
      };
    };
}
`;

export function runNixCommand(
  cmd: string,
  args: string[],
  rawCommand: string,
  state: LinuxState,
): NixExecOutput {
  const mkAction = (partial: Partial<VisualAction>): VisualAction => ({
    type: 'nix-store',
    rawCommand,
    cwd: state.cwd,
    ...partial,
  });

  const nix = ensureNix(state);

  if (cmd === 'nix') {
    const sub = args[0] ?? '';
    if (sub === '--version' || sub === '-V') {
      return {
        nextState: state,
        output: 'nix (Nix) 2.24.10 — Determinate / Purely Functional Package Manager',
        error: null,
        action: mkAction({ type: 'nix-store', nixSubcommand: 'version' }),
      };
    }

    if (!sub || sub === '--help') {
      return {
        nextState: state,
        output:
          'nix (virtual Nix 2.24 CLI)\n' +
          'Subcommands: path-info, store ls, shell, run, eval, search, flake, develop, profile',
        error: null,
        action: mkAction({ type: 'nix-store', nixSubcommand: 'help' }),
      };
    }

    if (sub === 'path-info') {
      const targetArg = args.find((a) => !a.startsWith('-') && a !== 'path-info');
      const pkgName = targetArg ? parsePkgRef(targetArg) : null;
      const entries = Object.values(nix.store);
      if (pkgName) {
        const hit = entries.find((e) => e.name === pkgName || e.storePath.includes(pkgName)) ?? realizePkg(nix, pkgName);
        if (!hit) {
          return {
            nextState: state,
            output: '',
            error: `error: path or package '${targetArg}' does not exist in virtual /nix/store`,
            action: mkAction({ type: 'nix-store', nixSubcommand: 'path-info' }),
          };
        }
        return {
          nextState: { ...state, nix },
          output:
            `${hit.storePath}\n` +
            `  narSize    : ${hit.narSizeKb} KiB\n` +
            `  closureSize: ${hit.closureSizeMb.toFixed(1)} MiB\n` +
            `  references : ${hit.references.length > 0 ? hit.references.join(', ') : '(none - root store path)'}`,
          error: null,
          action: mkAction({ type: 'nix-store', nixSubcommand: 'path-info', nixStorePaths: [hit.storePath] }),
        };
      }
      return {
        nextState: { ...state, nix },
        output: entries.map((e) => `${e.storePath} (${e.narSizeKb} KiB)`).join('\n'),
        error: null,
        action: mkAction({ type: 'nix-store', nixSubcommand: 'path-info', nixStorePaths: entries.map((e) => e.storePath) }),
      };
    }

    if (sub === 'store' && args[1] === 'ls') {
      const entries = Object.values(nix.store);
      return {
        nextState: { ...state, nix },
        output: entries.map((e) => `${e.storePath}`).join('\n'),
        error: null,
        action: mkAction({ type: 'nix-store', nixSubcommand: 'store ls', nixStorePaths: entries.map((e) => e.storePath) }),
      };
    }

    if (sub === 'shell' || sub === 'run') {
      const pkgRefs = args.slice(1).filter((a) => !a.startsWith('-'));
      if (pkgRefs.length === 0) {
        return {
          nextState: state,
          output: '',
          error: `usage: nix ${sub} nixpkgs#<package>`,
          action: mkAction({ type: 'nix-shell', nixSubcommand: sub }),
        };
      }
      const realized: NixStoreEntry[] = [];
      for (const ref of pkgRefs) {
        const name = parsePkgRef(ref);
        const entry = realizePkg(nix, name);
        if (!entry) {
          return {
            nextState: state,
            output: '',
            error: `error: flake 'flake:nixpkgs' does not provide attribute 'packages.x86_64-linux.${name}'`,
            action: mkAction({ type: 'nix-shell', nixSubcommand: sub }),
          };
        }
        realized.push(entry);
      }

      if (sub === 'shell') {
        for (const r of realized) {
          if (!nix.ephemeralShellPkgs.includes(r.name)) {
            nix.ephemeralShellPkgs.push(r.name);
          }
        }
        return {
          nextState: { ...state, nix },
          output:
            `Realized into /nix/store without mutating global OS:\n` +
            realized.map((r) => `  + ${r.storePath}/bin`).join('\n') +
            `\nActive ephemeral PATH additions: ${nix.ephemeralShellPkgs.join(', ')}`,
          error: null,
          action: mkAction({
            type: 'nix-shell',
            nixSubcommand: 'shell',
            nixStorePaths: realized.map((r) => r.storePath),
          }),
        };
      }

      const first = realized[0];
      const catalog = NIXPKGS_CATALOG[first.name];
      const execLine = catalog?.runOutput ?? `${first.name} ${first.version} executed cleanly from ${first.storePath}`;
      return {
        nextState: { ...state, nix },
        output: `[nix run -> ${first.storePath}/bin/${first.name}]\n${execLine}`,
        error: null,
        action: mkAction({
          type: 'nix-shell',
          nixSubcommand: 'run',
          nixStorePaths: [first.storePath],
        }),
      };
    }

    if (sub === 'repl') {
      const exprFlagIdx = args.indexOf('--expr');
      if (exprFlagIdx !== -1) {
        const expr = args.slice(exprFlagIdx + 1).join(' ');
        const evalRes = evalSimpleNixExpr(expr);
        if (!evalRes.ok) {
          return { nextState: state, output: '', error: evalRes.err, action: mkAction({ type: 'nix-eval', nixSubcommand: 'repl' }) };
        }
        return {
          nextState: { ...state, nix },
          output: `Nix 2.24.10\nnix-repl> ${expr}\n${evalRes.value}`,
          error: null,
          action: mkAction({ type: 'nix-eval', nixSubcommand: 'repl' }),
        };
      }
      return {
        nextState: { ...state, nix },
        output:
          `Welcome to Nix 2.24.10 REPL. Loaded flake inputs & <nixpkgs>.\n` +
          `nix-repl> :p pkgs.hello.pname\n"hello"\n` +
          `nix-repl> builtins.attrNames { a = 1; b = 2; }\n[ "a" "b" ]\n` +
          `Tip: run "nix eval --expr '...'" or "nix repl --expr '...'" to evaluate directly.`,
        error: null,
        action: mkAction({ type: 'nix-eval', nixSubcommand: 'repl' }),
      };
    }

    if (sub === 'fmt') {
      const targetFiles = ['flake.nix', 'configuration.nix', 'default.nix', 'home.nix'].filter((f) =>
        Boolean(getNode(state.root, resolvePath(state.cwd, f, state.users, state.currentUser))),
      );
      return {
        nextState: { ...state, nix },
        output: `Formatted ${targetFiles.length > 0 ? targetFiles.join(', ') : '*.nix'} cleanly via nixfmt / alejandra.`,
        error: null,
        action: mkAction({ type: 'nix-flake', nixSubcommand: 'fmt' }),
      };
    }

    if (sub === 'eval') {
      const exprFlagIdx = args.indexOf('--expr');
      const expr = exprFlagIdx !== -1 ? args.slice(exprFlagIdx + 1).join(' ') : args.slice(1).join(' ');
      const evalRes = evalSimpleNixExpr(expr);
      if (!evalRes.ok) {
        return {
          nextState: state,
          output: '',
          error: evalRes.err,
          action: mkAction({ type: 'nix-eval', nixSubcommand: 'eval' }),
        };
      }
      return {
        nextState: { ...state, nix },
        output: evalRes.value,
        error: null,
        action: mkAction({ type: 'nix-eval', nixSubcommand: 'eval' }),
      };
    }

    if (sub === 'search') {
      const term = (args[2] ?? args[1] ?? '').toLowerCase();
      const matches = Object.values(NIXPKGS_CATALOG).filter(
        (p) => !term || p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term),
      );
      if (matches.length === 0) {
        return {
          nextState: state,
          output: 'No results found in virtual nixpkgs catalog.',
          error: null,
          action: mkAction({ type: 'nix-store', nixSubcommand: 'search' }),
        };
      }
      return {
        nextState: state,
        output: matches
          .map((p) => `* legacyPackages.x86_64-linux.${p.name} (${p.version})\n  ${p.description}`)
          .join('\n'),
        error: null,
        action: mkAction({ type: 'nix-store', nixSubcommand: 'search' }),
      };
    }

    if (sub === 'develop') {
      const flakeAbs = resolvePath(state.cwd, 'flake.nix', state.users, state.currentUser);
      const flakeNode = getNode(state.root, flakeAbs);
      if (!flakeNode) {
        return {
          nextState: state,
          output: '',
          error: `error: path '${state.cwd}' does not contain a 'flake.nix'`,
          action: mkAction({ type: 'nix-flake', nixSubcommand: 'develop' }),
        };
      }
      const shellPkgs = ['nodejs', 'rustc', 'ripgrep'];
      for (const name of shellPkgs) {
        realizePkg(nix, name);
      }
      nix.activeDevShell = shellPkgs;
      return {
        nextState: { ...state, nix },
        output:
          `Entered flake devShell (.#default):\n` +
          `  Pinned inputs: ${nix.flakeInputs.map((i) => `${i.name}@${i.rev.slice(0, 7)}`).join(', ')}\n` +
          `  Dev tools    : ${shellPkgs.join(', ')}`,
        error: null,
        action: mkAction({ type: 'nix-flake', nixSubcommand: 'develop' }),
      };
    }

    if (sub === 'flake') {
      const fSub = args[1] ?? 'metadata';
      if (fSub === 'init') {
        const flakeAbs = resolvePath(state.cwd, 'flake.nix', state.users, state.currentUser);
        const updated = writeVfsFile(state, flakeAbs, STARTER_FLAKE);
        return {
          nextState: { ...updated, nix },
          output: `wrote: ${flakeAbs}`,
          error: null,
          action: mkAction({ type: 'nix-flake', nixSubcommand: 'init', targetPaths: [flakeAbs] }),
        };
      }

      if (fSub === 'metadata') {
        const lines = nix.flakeInputs.map(
          (i) => `├───${i.name}: ${i.url} (${i.rev.slice(0, 7)}, ${i.lastModified})`,
        );
        return {
          nextState: { ...state, nix },
          output: `Resolved URL:  path:${state.cwd}\nInputs:\n${lines.join('\n')}`,
          error: null,
          action: mkAction({ type: 'nix-flake', nixSubcommand: 'metadata' }),
        };
      }

      if (fSub === 'show') {
        const osOut =
          nix.platform === 'macos'
            ? '├───darwinConfigurations\n│   └───macbook: Darwin configuration\n'
            : '├───nixosConfigurations\n│   └───linux-lab: NixOS configuration\n';
        return {
          nextState: { ...state, nix },
          output:
            `path:${state.cwd}\n` +
            `├───devShells\n│   └───x86_64-linux.default: development environment 'nix-shell'\n` +
            osOut +
            `└───packages\n    └───x86_64-linux.default: package 'app-0.1.0'`,
          error: null,
          action: mkAction({ type: 'nix-flake', nixSubcommand: 'show' }),
        };
      }

      if (fSub === 'check') {
        const untracked = nix.gitUntracked ?? [];
        if (untracked.length > 0) {
          return {
            nextState: state,
            output: '',
            error: `error: Path '${untracked[0]}' in the Git working tree is untracked! Flakes ignore untracked files until staged — run "git add ${untracked[0]}".`,
            action: mkAction({ type: 'nix-flake', nixSubcommand: 'check' }),
          };
        }
        return {
          nextState: { ...state, nix },
          output: 'evaluating flake outputs...\nchecking devShells.default... OK\nchecking packages.default... OK\nAll flake checks passed.',
          error: null,
          action: mkAction({ type: 'nix-flake', nixSubcommand: 'check' }),
        };
      }

      if (fSub === 'update') {
        const updatedInputs = nix.flakeInputs.map((inp, idx) => ({
          ...inp,
          rev: idx === 0 ? 'f9e8d7c6b5a432109876543210fedcba98765432' : inp.rev,
          lastModified: '2026-12-08',
        }));
        nix.flakeInputs = updatedInputs;
        const lockAbs = resolvePath(state.cwd, 'flake.lock', state.users, state.currentUser);
        const lockJson = JSON.stringify(
          {
            version: 7,
            nodes: Object.fromEntries(
              updatedInputs.map((i) => [
                i.name,
                { locked: { rev: i.rev, narHash: i.narHash, type: 'github' } },
              ]),
            ),
          },
          null,
          2,
        );
        const nextVfs = writeVfsFile(state, lockAbs, lockJson + '\n');
        return {
          nextState: { ...nextVfs, nix },
          output:
            `warning: updating lock file '${lockAbs}':\n` +
            `• Updated input 'nixpkgs':\n` +
            `    'github:NixOS/nixpkgs/nixos-24.11' -> rev f9e8d7c (2026-12-08)`,
          error: null,
          action: mkAction({ type: 'nix-flake', nixSubcommand: 'update', targetPaths: [lockAbs] }),
        };
      }

      return {
        nextState: state,
        output: '',
        error: `nix flake: unknown subcommand '${fSub}' (try init, metadata, show, check, update)`,
        action: mkAction({ type: 'nix-flake', nixSubcommand: fSub }),
      };
    }

    if (sub === 'profile') {
      const pSub = args[1] ?? 'list';
      if (pSub === 'list') {
        const rows = nix.profilePackages.map((name, i) => {
          const entry = Object.values(nix.store).find((e) => e.name === name);
          return `Name:               ${name}\nFlake attribute:    legacyPackages.x86_64-linux.${name}\nStore paths:        ${entry?.storePath ?? `/nix/store/...-${name}`}\nIndex:              ${i}`;
        });
        return {
          nextState: { ...state, nix },
          output: rows.length > 0 ? rows.join('\n\n') : '(profile is empty)',
          error: null,
          action: mkAction({
            type: 'nix-profile',
            nixSubcommand: 'list',
            nixGeneration: nix.activeProfileGen,
          }),
        };
      }

      if (pSub === 'install') {
        const ref = args[2];
        if (!ref) {
          return {
            nextState: state,
            output: '',
            error: 'usage: nix profile install nixpkgs#<pkg>',
            action: mkAction({ type: 'nix-profile', nixSubcommand: 'install' }),
          };
        }
        const pkgName = parsePkgRef(ref);
        const entry = realizePkg(nix, pkgName, true);
        if (!entry) {
          return {
            nextState: state,
            output: '',
            error: `error: package '${pkgName}' not found in nixpkgs`,
            action: mkAction({ type: 'nix-profile', nixSubcommand: 'install' }),
          };
        }
        if (!nix.profilePackages.includes(pkgName)) {
          nix.profilePackages.push(pkgName);
        }
        const nextGenId = nix.profileGenerations[nix.profileGenerations.length - 1].id + 1;
        nix.profileGenerations.push({
          id: nextGenId,
          createdAt: '2026-12-08 23:35',
          label: `Installed ${pkgName}`,
          packages: [...nix.profilePackages],
          storePath: `/nix/var/nix/profiles/per-user/zoo/profile-${nextGenId}-link`,
        });
        nix.activeProfileGen = nextGenId;
        return {
          nextState: { ...state, nix },
          output: `Installed '${pkgName}' (${entry.storePath}).\nSwitched ~/.nix-profile -> generation ${nextGenId}.`,
          error: null,
          action: mkAction({
            type: 'nix-profile',
            nixSubcommand: 'install',
            nixGeneration: nextGenId,
            nixStorePaths: [entry.storePath],
          }),
        };
      }

      if (pSub === 'remove') {
        const pkgName = parsePkgRef(args[2] ?? '');
        if (!nix.profilePackages.includes(pkgName)) {
          return {
            nextState: state,
            output: '',
            error: `nix profile remove: '${pkgName}' is not in active profile`,
            action: mkAction({ type: 'nix-profile', nixSubcommand: 'remove' }),
          };
        }
        nix.profilePackages = nix.profilePackages.filter((p) => p !== pkgName);
        const nextGenId = nix.profileGenerations[nix.profileGenerations.length - 1].id + 1;
        nix.profileGenerations.push({
          id: nextGenId,
          createdAt: '2026-12-08 23:36',
          label: `Removed ${pkgName}`,
          packages: [...nix.profilePackages],
          storePath: `/nix/var/nix/profiles/per-user/zoo/profile-${nextGenId}-link`,
        });
        nix.activeProfileGen = nextGenId;
        for (const entry of Object.values(nix.store)) {
          if (entry.name === pkgName) entry.referencedByProfile = false;
        }
        return {
          nextState: { ...state, nix },
          output: `Removed '${pkgName}' from generation ${nextGenId} (store entry kept until GC).`,
          error: null,
          action: mkAction({ type: 'nix-profile', nixSubcommand: 'remove', nixGeneration: nextGenId }),
        };
      }

      if (pSub === 'rollback') {
        const prevIdx = nix.profileGenerations.findIndex((g) => g.id === nix.activeProfileGen) - 1;
        if (prevIdx < 0) {
          return {
            nextState: state,
            output: '',
            error: 'nix profile rollback: already at earliest generation',
            action: mkAction({ type: 'nix-profile', nixSubcommand: 'rollback' }),
          };
        }
        const prevGen = nix.profileGenerations[prevIdx];
        nix.activeProfileGen = prevGen.id;
        nix.profilePackages = [...prevGen.packages];
        return {
          nextState: { ...state, nix },
          output: `Switched profile symlink to generation ${prevGen.id} (${prevGen.label}).`,
          error: null,
          action: mkAction({
            type: 'nix-profile',
            nixSubcommand: 'rollback',
            nixGeneration: prevGen.id,
          }),
        };
      }
    }

    if (sub === 'build') {
      const defNode = getNode(state.root, resolvePath(state.cwd, 'default.nix', state.users, state.currentUser));
      const flakeNode = getNode(state.root, resolvePath(state.cwd, 'flake.nix', state.users, state.currentUser));
      const combinedNix = `${defNode?.content ?? ''}\n${flakeNode?.content ?? ''}`;
      if (combinedNix.includes('lib.fakeHash') || combinedNix.includes('sha256-AAAA')) {
        return {
          nextState: state,
          output: '',
          error:
            `error: hash mismatch in fixed-output derivation '/nix/store/f0d123-source.drv':\n` +
            `  specified: sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=\n` +
            `  got:       sha256-mG9vN2xQ8rT1wK4zB7cP3yH6dJ0eL5aF2uI8oX9nS0M=\n` +
            `Hint: update default.nix to use the 'got:' SRI hash and re-run nix build.`,
          action: mkAction({ type: 'nix-derivation', nixSubcommand: 'build' }),
        };
      }
      const targetArg = args.find((a) => !a.startsWith('-') && a !== 'build') ?? '.#default';
      const pkgName = targetArg === '.#default' || targetArg === '.' ? 'hello' : parsePkgRef(targetArg);
      const entry = realizePkg(nix, pkgName) ?? Object.values(nix.store)[0];
      nix.symlinks = {
        ...(nix.symlinks ?? {}),
        [`${state.cwd}/result`]: entry.storePath,
      };
      return {
        nextState: { ...state, nix },
        output:
          `[1/6 unpackPhase] -> [2/6 patchPhase] -> [3/6 configurePhase] -> [4/6 buildPhase] -> [5/6 checkPhase] -> [6/6 installPhase]\n` +
          `built ${entry.storePath}\ncreated symlink ./result -> ${entry.storePath}`,
        error: null,
        action: mkAction({ type: 'nix-store', nixSubcommand: 'build', nixStorePaths: [entry.storePath] }),
      };
    }

    if (sub === 'why-depends') {
      const fromPkg = parsePkgRef(args[1] ?? 'git');
      const toPkg = parsePkgRef(args[2] ?? 'glibc');
      const fromEntry = Object.values(nix.store).find((e) => e.name === fromPkg) ?? realizePkg(nix, fromPkg);
      const toEntry = Object.values(nix.store).find((e) => e.name === toPkg) ?? realizePkg(nix, toPkg);
      if (!fromEntry || !toEntry) {
        return {
          nextState: state,
          output: '',
          error: `error: package '${!fromEntry ? fromPkg : toPkg}' not found in virtual /nix/store`,
          action: mkAction({ type: 'nix-store', nixSubcommand: 'why-depends' }),
        };
      }
      const bashEntry = Object.values(nix.store).find((e) => e.name === 'bash');
      const chain =
        fromEntry.name === 'git' && toEntry.name === 'glibc' && bashEntry
          ? `${fromEntry.storePath}\n└───${bashEntry.storePath}\n    └───${toEntry.storePath}`
          : `${fromEntry.storePath}\n└───${toEntry.storePath}`;
      return {
        nextState: { ...state, nix },
        output: chain,
        error: null,
        action: mkAction({
          type: 'nix-store',
          nixSubcommand: 'why-depends',
          nixStorePaths: [fromEntry.storePath, toEntry.storePath],
        }),
      };
    }

    return {
      nextState: state,
      output: '',
      error: `nix: unsupported subcommand '${sub}' in virtual shell`,
      action: mkAction({ type: 'nix-store', nixSubcommand: sub }),
    };
  }

  if (cmd === 'ln') {
    const symbolic = args.includes('-s') || args.includes('-sf');
    const paths = args.filter((a) => !a.startsWith('-'));
    if (!symbolic || paths.length < 2) {
      return {
        nextState: state,
        output: '',
        error: 'usage: ln -s <target> <link_name>',
        action: mkAction({ type: 'ln' }),
      };
    }
    const [targetRaw, linkRaw] = paths;
    const targetAbs = resolvePath(state.cwd, targetRaw, state.users, state.currentUser);
    const linkAbs = resolvePath(state.cwd, linkRaw, state.users, state.currentUser);
    nix.symlinks = { ...(nix.symlinks ?? {}), [linkAbs]: targetAbs };
    return {
      nextState: { ...state, nix },
      output: `Created symlink ${linkRaw} -> ${targetAbs}`,
      error: null,
      action: mkAction({ type: 'ln', sourcePath: targetAbs, destPath: linkAbs }),
    };
  }

  if (cmd === 'readlink') {
    const canonical = args.includes('-f');
    const targetRaw = args.find((a) => !a.startsWith('-'));
    if (!targetRaw) {
      return {
        nextState: state,
        output: '',
        error: 'usage: readlink [-f] <symlink>',
        action: mkAction({ type: 'readlink' }),
      };
    }
    const abs = resolvePath(state.cwd, targetRaw, state.users, state.currentUser);
    const resolved = nix.symlinks?.[abs];
    if (resolved) {
      return {
        nextState: state,
        output: resolved,
        error: null,
        action: mkAction({ type: 'readlink', targetPaths: [abs, resolved] }),
      };
    }
    if (canonical && getNode(state.root, abs)) {
      return {
        nextState: state,
        output: abs,
        error: null,
        action: mkAction({ type: 'readlink', targetPaths: [abs] }),
      };
    }
    return {
      nextState: state,
      output: '',
      error: `readlink: ${targetRaw}: not a symbolic link`,
      action: mkAction({ type: 'readlink' }),
    };
  }

  if (cmd === 'which') {
    const bin = args[0];
    if (!bin) {
      return { nextState: state, output: '', error: 'usage: which <command>', action: mkAction({ type: 'which' }) };
    }
    const entry = Object.values(nix.store).find((e) => e.name === bin);
    if (entry && (nix.ephemeralShellPkgs.includes(bin) || nix.activeDevShell.includes(bin) || nix.profilePackages.includes(bin))) {
      return {
        nextState: state,
        output: `${entry.storePath}/bin/${bin}`,
        error: null,
        action: mkAction({ type: 'which', nixStorePaths: [entry.storePath] }),
      };
    }
    const builtinsList = new Set(['ls', 'cd', 'pwd', 'cat', 'mkdir', 'rm', 'mv', 'cp', 'chmod', 'grep', 'find', 'git']);
    if (builtinsList.has(bin) || nix.profilePackages.includes(bin)) {
      const storeHit = Object.values(nix.store).find((e) => e.name === bin);
      return {
        nextState: state,
        output: storeHit ? `${storeHit.storePath}/bin/${bin}` : `/usr/bin/${bin}`,
        error: null,
        action: mkAction({ type: 'which' }),
      };
    }
    return {
      nextState: state,
      output: '',
      error: `which: no ${bin} in ($PATH)`,
      action: mkAction({ type: 'which' }),
    };
  }

  if (cmd === 'git') {
    const gSub = args[0] ?? 'status';
    const untracked = [...(nix.gitUntracked ?? [])];
    if (gSub === 'status') {
      return {
        nextState: { ...state, nix },
        output:
          untracked.length > 0
            ? `On branch main\nUntracked files (ignored by Nix Flakes until staged!):\n  ${untracked.join('\n  ')}\nRun "git add <file>" to make them visible to Nix.`
            : 'On branch main\nnothing to commit, working tree clean (all .nix files visible to Flakes)',
        error: null,
        action: mkAction({ type: 'git', nixSubcommand: 'status' }),
      };
    }
    if (gSub === 'add') {
      const target = args[1] ?? '.';
      if (target === '.' || target === '-A') {
        nix.gitUntracked = [];
      } else {
        nix.gitUntracked = untracked.filter((f) => f !== target);
      }
      return {
        nextState: { ...state, nix },
        output: `Staged '${target}' in Git index (now visible to nix flake evaluation).`,
        error: null,
        action: mkAction({ type: 'git', nixSubcommand: 'add' }),
      };
    }
    return {
      nextState: state,
      output: 'git (virtual): supported subcommands: status, add <file>',
      error: null,
      action: mkAction({ type: 'git', nixSubcommand: gSub }),
    };
  }

  if (cmd === 'nix-shell') {
    const pIdx = args.indexOf('-p');
    const runIdx = args.indexOf('--run');
    const pkgNames: string[] = [];
    if (pIdx !== -1) {
      for (let i = pIdx + 1; i < args.length; i++) {
        if (args[i].startsWith('-')) break;
        pkgNames.push(args[i]);
      }
    }
    if (pkgNames.length === 0) {
      return {
        nextState: state,
        output: '',
        error: 'usage: nix-shell -p <pkg1> [pkg2...] [--run "<cmd>"]',
        action: mkAction({ type: 'nix-shell' }),
      };
    }
    const paths: string[] = [];
    for (const name of pkgNames) {
      const entry = realizePkg(nix, name);
      if (!entry) {
        return {
          nextState: state,
          output: '',
          error: `error: undefined variable '${name}' in nixpkgs`,
          action: mkAction({ type: 'nix-shell' }),
        };
      }
      paths.push(entry.storePath);
      if (!nix.ephemeralShellPkgs.includes(name)) nix.ephemeralShellPkgs.push(name);
    }
    const runCmd = runIdx !== -1 ? args[runIdx + 1] : null;
    return {
      nextState: { ...state, nix },
      output: runCmd
        ? `[nix-shell -p ${pkgNames.join(' ')}] $ ${runCmd}\nExecuted '${runCmd}' with isolated PATH.`
        : `Entered [nix-shell:${state.cwd}]$ with packages: ${pkgNames.join(', ')}`,
      error: null,
      action: mkAction({ type: 'nix-shell', nixStorePaths: paths }),
    };
  }

  if (cmd === 'nix-store') {
    const target = args.find((a) => !a.startsWith('-'));
    const entry =
      (target && Object.values(nix.store).find((e) => e.storePath.includes(target) || e.name === target)) ||
      Object.values(nix.store).find((e) => e.name === 'git');
    if (!entry) {
      return {
        nextState: state,
        output: '',
        error: 'nix-store: specify a store path or package name (e.g. git)',
        action: mkAction({ type: 'nix-store' }),
      };
    }
    if (args.includes('--tree')) {
      const treeLines = [entry.storePath, ...entry.references.map((r) => `+---${r}`)];
      return {
        nextState: { ...state, nix },
        output: treeLines.join('\n'),
        error: null,
        action: mkAction({ type: 'nix-store', nixSubcommand: '--tree', nixStorePaths: [entry.storePath] }),
      };
    }
    return {
      nextState: { ...state, nix },
      output: [entry.storePath, ...entry.references].join('\n'),
      error: null,
      action: mkAction({ type: 'nix-store', nixSubcommand: '--references', nixStorePaths: [entry.storePath] }),
    };
  }

  if (cmd === 'nix-collect-garbage') {
    const deleteOld = args.includes('-d') || args.includes('--delete-old');
    const keepSet = new Set(['glibc', 'bash', ...nix.profilePackages, ...nix.activeDevShell, ...nix.ephemeralShellPkgs]);
    const removed: NixStoreEntry[] = [];
    let freedKb = 0;
    for (const [path, entry] of Object.entries(nix.store)) {
      if (!keepSet.has(entry.name) && (!entry.referencedByProfile || deleteOld)) {
        removed.push(entry);
        freedKb += entry.narSizeKb;
        delete nix.store[path];
      }
    }
    if (deleteOld) {
      nix.profileGenerations = nix.profileGenerations.filter((g) => g.id === nix.activeProfileGen);
      nix.systemGenerations = nix.systemGenerations.filter((g) => g.id === nix.activeSystemGen);
    }
    const freedMb = Number((freedKb / 1024).toFixed(1));
    nix.lastFreedMb = freedMb;
    return {
      nextState: { ...state, nix },
      output:
        (deleteOld ? 'removing old generations...\n' : '') +
        `finding garbage collector roots...\ndeleting unused store paths (${removed.length} paths)...\n` +
        `${removed.length} store paths deleted, ${freedMb} MiB freed`,
      error: null,
      action: mkAction({ type: 'nix-gc', nixSubcommand: deleteOld ? '-d' : 'collect' }),
    };
  }

  if (cmd === 'nixos-rebuild' || cmd === 'darwin-rebuild') {
    const isDarwin = cmd === 'darwin-rebuild';
    const actionType: VisualAction['type'] = isDarwin ? 'darwin-rebuild' : 'nixos-rebuild';
    const sub = args[0] ?? 'switch';

    if (isDarwin && (sub === 'switch' || sub === 'build')) {
      const cwdFlake = getNode(state.root, resolvePath(state.cwd, 'flake.nix', state.users, state.currentUser));
      if (cwdFlake?.content?.includes('nix.enable = true')) {
        return {
          nextState: state,
          output: '',
          error:
            `error: Determinate Nix manages nix-daemon on macOS; nix-darwin's nix.enable = true conflicts.\n` +
            `Hint: set "nix.enable = false;" in ${state.cwd}/flake.nix before running darwin-rebuild switch.`,
          action: mkAction({ type: 'nix-module', nixSubcommand: sub }),
        };
      }
    }

    if (sub === 'list-generations') {
      const lines = nix.systemGenerations.map((g) => {
        const cur = g.id === nix.activeSystemGen ? ' (current)' : '';
        return `${String(g.id).padStart(4, ' ')}   ${g.createdAt}   ${g.label}${cur}`;
      });
      return {
        nextState: { ...state, nix },
        output: lines.join('\n'),
        error: null,
        action: mkAction({ type: actionType, nixSubcommand: 'list-generations', nixGeneration: nix.activeSystemGen }),
      };
    }

    if (args.includes('--rollback')) {
      const curIdx = nix.systemGenerations.findIndex((g) => g.id === nix.activeSystemGen);
      if (curIdx <= 0) {
        return {
          nextState: state,
          output: '',
          error: `${cmd}: no earlier system generation available to rollback`,
          action: mkAction({ type: actionType, nixSubcommand: 'rollback' }),
        };
      }
      const prev = nix.systemGenerations[curIdx - 1];
      nix.activeSystemGen = prev.id;
      return {
        nextState: { ...state, nix },
        output:
          `rolling back system profile...\n` +
          `updating /run/current-system -> ${prev.storePath}\n` +
          `Activated Generation ${prev.id}: ${prev.label}`,
        error: null,
        action: mkAction({ type: actionType, nixSubcommand: 'rollback', nixGeneration: prev.id }),
      };
    }

    const nextGenId = nix.systemGenerations[nix.systemGenerations.length - 1].id + 1;
    const newGen: NixGeneration = {
      id: nextGenId,
      createdAt: '2026-12-08 23:40',
      label: isDarwin
        ? 'nix-darwin switch (--flake .)'
        : sub === 'test'
          ? 'NixOS 24.11 (ephemeral test activation)'
          : 'NixOS 24.11 (atomic switch)',
      packages: ['git', 'neovim', 'ripgrep', 'ollama', 'direnv'],
      kernel: isDarwin ? 'darwin-24.2' : '6.6.67',
      storePath: `/nix/store/sys${nextGenId}-system-24.11`,
    };
    nix.systemGenerations.push(newGen);
    nix.activeSystemGen = nextGenId;

    return {
      nextState: { ...state, nix },
      output:
        `building the system configuration...\n` +
        (isDarwin ? `setting up launchd services & /etc/nix...\n` : `activating systemd units & bootloader entries...\n`) +
        `Created Generation ${nextGenId} -> ${newGen.storePath}`,
      error: null,
      action: mkAction({ type: actionType, nixSubcommand: sub, nixGeneration: nextGenId }),
    };
  }

  if (cmd === 'home-manager') {
    const sub = args[0] ?? 'switch';
    if (sub === 'generations') {
      return {
        nextState: { ...state, nix },
        output: nix.homeGenerations
          .map((g) => `${g.createdAt} : id ${g.id} -> ${g.storePath}${g.id === nix.activeHomeGen ? ' (current)' : ''}`)
          .join('\n'),
        error: null,
        action: mkAction({ type: 'home-manager', nixSubcommand: 'generations', nixGeneration: nix.activeHomeGen }),
      };
    }
    if (sub === 'packages') {
      const active = nix.homeGenerations.find((g) => g.id === nix.activeHomeGen);
      return {
        nextState: { ...state, nix },
        output: (active?.packages ?? []).join('\n'),
        error: null,
        action: mkAction({ type: 'home-manager', nixSubcommand: 'packages', nixGeneration: nix.activeHomeGen }),
      };
    }
    const nextId = nix.homeGenerations[nix.homeGenerations.length - 1].id + 1;
    nix.homeGenerations.push({
      id: nextId,
      createdAt: '2026-12-08 23:42',
      label: 'home.nix declarative dotfiles',
      packages: ['ripgrep', 'fd', 'jq', 'neovim', 'tmux', 'git'],
      storePath: `/nix/store/hm${nextId}-home-manager-generation`,
    });
    nix.activeHomeGen = nextId;
    return {
      nextState: { ...state, nix },
      output:
        `Creating home file links in /home/${state.currentUser}...\n` +
        `Starting Home Manager systemd/user services...\n` +
        `Activated home-manager generation ${nextId}.`,
      error: null,
      action: mkAction({ type: 'home-manager', nixSubcommand: 'switch', nixGeneration: nextId }),
    };
  }

  if (cmd === 'direnv') {
    const sub = args[0] ?? 'status';
    if (sub === 'allow') {
      nix.direnvAllowed = true;
      nix.activeDevShell = ['nodejs', 'rustc', 'ripgrep'];
      return {
        nextState: { ...state, nix },
        output: `direnv: loading ${state.cwd}/.envrc (use flake)\ndirenv: nix-direnv cached devShell loaded.`,
        error: null,
        action: mkAction({ type: 'nix-flake', nixSubcommand: 'direnv-allow' }),
      };
    }
    return {
      nextState: { ...state, nix },
      output: `direnv: Found RC allowed=${nix.direnvAllowed ? 'true' : 'false'}`,
      error: null,
      action: mkAction({ type: 'nix-flake', nixSubcommand: 'direnv-status' }),
    };
  }

  if (cmd === 'devenv') {
    const sub = args[0] ?? 'shell';
    if (sub === 'init') {
      const devenvPath = resolvePath(state.cwd, 'devenv.nix', state.users, state.currentUser);
      const content = `{ pkgs, ... }:\n{\n  languages.nodejs.enable = true;\n  services.postgres.enable = true;\n}\n`;
      const nextVfs = writeVfsFile(state, devenvPath, content);
      return {
        nextState: { ...nextVfs, nix },
        output: `Creating ${devenvPath}, .envrc, and devenv.yaml`,
        error: null,
        action: mkAction({ type: 'devenv', nixSubcommand: 'init', targetPaths: [devenvPath] }),
      };
    }
    if (sub === 'up') {
      nix.devenvActiveServices = ['postgres:5432', 'redis:6379'];
      return {
        nextState: { ...state, nix },
        output: `Starting processes via process-compose:\n  ✓ postgres:5432 ready\n  ✓ redis:6379 ready`,
        error: null,
        action: mkAction({ type: 'devenv', nixSubcommand: 'up' }),
      };
    }
    realizePkg(nix, 'devenv');
    nix.activeDevShell = ['nodejs', 'python3', 'devenv'];
    return {
      nextState: { ...state, nix },
      output: `Building devenv shell...\nEntered isolated dev environment (nodejs, python3, postgres client).`,
      error: null,
      action: mkAction({ type: 'devenv', nixSubcommand: 'shell' }),
    };
  }

  if (cmd === 'nh') {
    const sub = args[0] ?? 'os';
    const action = args[1] ?? 'switch';
    if (sub === 'clean') {
      return runNixCommand('nix-collect-garbage', ['-d'], rawCommand, state);
    }
    if (sub === 'home') {
      return runNixCommand('home-manager', ['switch'], rawCommand, state);
    }
    return runNixCommand('nixos-rebuild', [action === 'test' ? 'test' : 'switch'], rawCommand, state);
  }

  if (cmd === 'sops') {
    const decrypt = args.includes('-d') || args.includes('--decrypt');
    const fileArg = args.find((a) => !a.startsWith('-')) ?? 'secrets.yaml';
    const abs = resolvePath(state.cwd, fileArg, state.users, state.currentUser);
    const node = getNode(state.root, abs);
    if (!node || node.kind !== 'file') {
      return { nextState: state, output: '', error: `sops: ${fileArg}: no such file`, action: mkAction({ type: 'nix-module' }) };
    }
    return {
      nextState: { ...state, nix },
      output: decrypt
        ? `[sops age key verified]\ndb_password: super-secret-zoo-pass # (decrypted cleanly via age private key, never stored plain in /nix/store)`
        : `Encrypted ${fileArg} with age public key; safe to commit to Git and reference via config.sops.secrets.`,
      error: null,
      action: mkAction({ type: 'nix-module', targetPaths: [abs] }),
    };
  }

  if (cmd === 'disko') {
    const dryRun = args.includes('--dry-run');
    const fileArg = args.find((a) => a.endsWith('.nix')) ?? 'disko.nix';
    const abs = resolvePath(state.cwd, fileArg, state.users, state.currentUser);
    const node = getNode(state.root, abs);
    if (!node || node.kind !== 'file') {
      return { nextState: state, output: '', error: `disko: ${fileArg}: schema file not found`, action: mkAction({ type: 'storage' }) };
    }
    return {
      nextState: { ...state, nix },
      output:
        `[disko ${dryRun ? '--dry-run ' : ''}plan validated from ${fileArg}]\n` +
        `  Disk /dev/nvme0n1 (GPT)\n` +
        `  ├── part 1 ESP  : 512M vfat  -> /boot\n` +
        `  └── part 2 root : 100% btrfs -> / (ready for nixos-install)`,
      error: null,
      action: mkAction({ type: 'storage', targetPaths: [abs] }),
    };
  }

  return {
    nextState: state,
    output: '',
    error: `${cmd}: command not supported`,
    action: mkAction({ type: 'none' }),
  };
}
