import { LESSON_INDEX, MODULES, QUIZ_INDEX } from '../../curriculum/meta';
import type { SkillDefinition } from '../types';

export function buildSitemapText(): string {
  const lines: string[] = [
    '# Linux & Nix Lab — Site Map & 7-Stage Curriculum Index',
    'Tabs: `#/lesson/<lessonId>/1`, `#/quiz/<quizId>`, `#/roadmap`, `#/ecosystem`, `#/sandbox`, `#/cheatsheet`, `#/progress`',
    '',
    'Modules & Lessons:',
  ];

  for (const mod of MODULES) {
    lines.push(`- Module ${mod.code} (${mod.track}): ${mod.title.en} / ${mod.title.vi} | Quiz: ${mod.quizId}`);
    for (const lid of mod.lessonIds) {
      const l = LESSON_INDEX.find((x) => x.id === lid);
      if (l) {
        lines.push(`  • ${l.id} [cmds: ${l.commands.join(', ')}] — ${l.title.en} (${l.title.vi})`);
      }
    }
  }

  lines.push('');
  lines.push(`Total: ${MODULES.length} modules, ${LESSON_INDEX.length} lessons, ${QUIZ_INDEX.length} quizzes.`);
  lines.push('Linux Ops/SRE & Internals Track (Modules 04B, 04C, 04D / ids 7, 8, 9): Text Pipelines (head/tail/wc/sort/uniq/sed/awk/jq) -> Archives & Systemd/Journalctl -> Safe Bash/ShellCheck/xargs -> Storage & Inodes (df -i/lsblk/sudo chown) -> Port Conflicts (lsof/kill) -> Firewall (ufw/nft) -> Kernel Routing & Namespaces (ip route/netns/unshare/lsns) -> USE Method 60s (uptime/free/vmstat/iostat) -> dmesg & strace.');
  lines.push('Linux Curated Sources (#/ecosystem -> Linux Mastery, 28 sources across L1–L7): Linux Journey, LabEx, linuxcommand.org, LFS101, OverTheWire Bandit, SadServers, MIT Missing Semester, ShellCheck, Linux Upskill Challenge, Wizard Zines, roadmap.sh/linux, ExplainShell, tldr, ArchWiki, Greg’s BashGuide, Debian Handbook, iximiuz Labs, Beej’s Guide to Network Programming, Brendan Gregg Linux Perf, eBPF.io, OSTEP, man7.org, Linux From Scratch, Linux Insides, Linux Kernel Labs, Bootlin, docs.kernel.org, Gentoo Handbook.');
  lines.push('7-Stage Novice->Master Nix Path (Modules 05, 06, 06B / ids 5, 6, 10): Stage 0 (Linux->Nix Bridge) -> Stage 1 (/nix/store, nix run/shell) -> Stage 2 (Nix Language, let..in, builtins, nix repl) -> Stage 3 (Flakes, git add, direnv, devenv, nix develop) -> Stage 4 (Branch A Ubuntu/Arch/Fedora, Branch B macOS nix-darwin + Determinate fix, Branch C NixOS + Home Manager + nh) -> Stage 5 (stdenv.mkDerivation, 6 phases, FOD lib.fakeHash fix, callPackage, Overlays) -> Stage 6 (NixOS module priorities, flake-parts, disko, sops-nix, impermanence, Cachix & VM tests).');
  lines.push('5 Anti-Burnout Guardrails: (1) Defer Nix Pills until Stage 5; (2) Skip flake-parts/disko/impermanence in Month 1; (3) Write configs 10 lines at a time via Search NixOS/MyNixOS; (4) Prefer wiki.nixos.org & Flakes over nixos.wiki & nix-env -i; (5) Always git add new .nix files.');
  lines.push('Ecosystem Hub (`#/ecosystem`): 68 curated resources (28 Linux + 40 Nix/NixOS) including Tour of Nix, Zero to Nix, nix.dev, Noogle, Search NixOS, MyNixOS, Home Manager Option Search, NixOS & Flakes Book, Vimjoyer & Nixmap, LibrePhoenix, The Nix Hour, Nixcademy, FlakeHub, NixOS Discourse, Determinate Docs, nix-darwin, nix-homebrew, nixGL, nix-ld, NixOS-WSL, disko, impermanence, sops-nix, Lix.');
  return lines.join('\n');
}

const SITEMAP_TEXT = buildSitemapText();

export const SITE_KNOWLEDGE_SKILL: SkillDefinition = {
  id: 'site-curriculum',
  name: 'site-curriculum',
  source: 'Linux & Nix Lab Curriculum + SRE/Kernel + Nix Mastery Sitemap',
  description: {
    en: `Complete live sitemap of all ${LESSON_INDEX.length} Linux/SRE & Nix lessons, ${QUIZ_INDEX.length} quizzes, and 68 ecosystem links.`,
    vi: `Sơ đồ toàn bộ trang web gồm ${LESSON_INDEX.length} bài học Linux/SRE & Nix, ${QUIZ_INDEX.length} bài kiểm tra và 68 nguồn học chuẩn.`,
  },
  triggers: [],
  alwaysAttach: true,
  compactSummary: [
    '[Skill: site-curriculum]',
    `Routes: #/lesson/<id>/1 (${LESSON_INDEX.length} lessons across M1-M4 Linux Basics + M04B/04C/04D Linux Ops/SRE/Kernel + M5/M6/M06B Nix Core/Platforms/Derivation & Module Mastery), #/quiz/quiz-1..quiz-10, #/roadmap, #/ecosystem, #/sandbox, #/cheatsheet, #/progress.`,
    'Pedagogy: follow the 7-Stage Novice->Master progression (Stage 0 Bridge -> Stage 1 Store -> Stage 2 Language -> Stage 3 Flakes -> Stage 4 OS Branch -> Stage 5 Packaging/Pills -> Stage 6 Production). Never overwhelm beginners with Nix Pills or impermanence in Month 1.',
    'Copy discipline: be direct and concrete; avoid filler praise ("Great question!", "Let\'s dive in!") or generic marketing metaphors.',
    'ALWAYS call `search_knowledge` or `get_sitemap` before citing lesson IDs or external Linux/Nix URLs.',
  ].join('\n'),
  fullGuide: SITEMAP_TEXT,
};
