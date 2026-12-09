import type { ExperienceLevel, OsTarget, RoadmapStepRecord } from '../db/repository';

export interface SmartRoadmapInput {
  osTarget: OsTarget;
  experienceLevel: ExperienceLevel;
  goals: string;
  completedLessons: string[];
  locale: 'vi' | 'en';
}

export interface GeneratedRoadmap {
  title: string;
  osTarget: OsTarget;
  experienceLevel: ExperienceLevel;
  summary: string;
  steps: Omit<RoadmapStepRecord, 'id' | 'roadmapId' | 'position'>[];
}

export function generateSmartRoadmap(input: SmartRoadmapInput): GeneratedRoadmap {
  const { osTarget, experienceLevel, goals, completedLessons, locale } = input;
  const doneSet = new Set(completedLessons);
  const statusFor = (lessonId: string | null): RoadmapStepRecord['status'] =>
    lessonId && doneSet.has(lessonId) ? 'done' : 'pending';

  const vi = locale === 'vi';
  const steps: Omit<RoadmapStepRecord, 'id' | 'roadmapId' | 'position'>[] = [];

  // Stage 0: Linux Foundations & Nix Bridge
  if (experienceLevel === 'beginner') {
    const s0 = vi ? 'Stage 0 · Nền tảng Linux & Cầu nối Nix (2–3 ngày)' : 'Stage 0 · Linux Foundations & Nix Bridge (2–3 days)';
    steps.push(
      {
        phase: s0,
        title: vi ? 'Linux là gì? Kernel, Distro, FHS & Phân quyền chmod' : 'What Is Linux? Kernel, FHS Map & chmod',
        rationale: vi
          ? 'Nắm bản chất Kernel/Distro/Shell và hệ thống tệp thật (/etc, /proc, /dev) trước khi thực hành quyền và pipe.'
          : 'Understand Kernel vs Distro vs Shell and the real Linux filesystem (/etc, /proc, /dev) before mastering chmod.',
        lessonId: 'm1-00a-what-is-linux',
        resourceUrl: 'https://linuxjourney.com/',
        resourceTitle: 'Linux Journey',
        commandHint: 'uname -a && cat /etc/os-release',
        estMinutes: 20,
        status: statusFor('m1-00a-what-is-linux'),
        notes: '',
      },
      {
        phase: s0,
        title: vi ? 'Ôn điều hướng, phân quyền chmod & pipe Linux' : 'Linux Files, Permissions (chmod) & Pipes',
        rationale: vi
          ? 'Hoàn tất nền tảng Linux Survival trước khi làm việc với symlink và /nix/store chỉ-đọc.'
          : 'Solidify Linux files, permissions, and pipes before working with read-only Nix stores.',
        lessonId: 'm2-06-chmod',
        resourceUrl: null,
        resourceTitle: null,
        commandHint: 'chmod 750 lion && ps aux | grep zoo',
        estMinutes: 25,
        status: statusFor('m2-06-chmod'),
        notes: '',
      },
      {
        phase: s0,
        title: vi ? 'Xử lý log & sửa sự cố server (sed, awk, systemd)' : 'Log Pipelines, systemd & Incident Triage',
        rationale: vi
          ? 'Làm chủ đường ống text, journalctl, ss và gỡ lỗi thực chiến trước khi bước vào Nix.'
          : 'Practice text pipelines, journalctl, ss sockets, and SadServers-style recovery.',
        lessonId: 'm7-07-incident-lab',
        resourceUrl: 'https://sadservers.com/',
        resourceTitle: 'SadServers / OverTheWire Bandit',
        commandHint: 'journalctl -u api.service -p err',
        estMinutes: 30,
        status: statusFor('m7-07-incident-lab'),
        notes: '',
      },
      {
        phase: s0,
        title: vi ? 'Nix là gì? 3 tầng nghĩa & Tư duy Khai báo' : 'What Is Nix? 3 Meanings & Declarative Configs',
        rationale: vi
          ? 'Phân tách rõ Ngôn ngữ Nix, Trình quản lý gói Nix và Nixpkgs/NixOS trước khi học lệnh cài đặt.'
          : 'Separate Nix Language, Nix Package Manager, and Nixpkgs/NixOS before touching profiles or flakes.',
        lessonId: 'm5-00a-what-is-nix',
        resourceUrl: 'https://zero-to-nix.com/',
        resourceTitle: 'Zero to Nix',
        commandHint: 'nix --version && cat imperative-vs-declarative.txt',
        estMinutes: 20,
        status: statusFor('m5-00a-what-is-nix'),
        notes: '',
      },
      {
        phase: s0,
        title: vi ? 'Symlink (ln -s / readlink), $PATH & bẫy git add' : 'Symlinks, $PATH (which) & the git add Rule',
        rationale: vi
          ? 'Nắm 3 mảnh ghép Linux Survival chưa dạy để tránh 90% lỗi tuần đầu dùng Flakes.'
          : 'Close the exact Linux-to-Nix gap: symlink chains, PATH order, and Git-tracked Flake visibility.',
        lessonId: 'm5-00-linux-nix-bridge',
        resourceUrl: null,
        resourceTitle: null,
        commandHint: 'readlink -f ~/.nix-profile && git add extra.nix',
        estMinutes: 20,
        status: statusFor('m5-00-linux-nix-bridge'),
        notes: '',
      },
    );
  } else if (experienceLevel === 'linux_ok') {
    const s0 = vi ? 'Stage 0 · Bản chất Nix & Cầu nối sang Linux (1 ngày)' : 'Stage 0 · What Is Nix & Linux Bridge (1 day)';
    steps.push(
      {
        phase: s0,
        title: vi ? 'Nix là gì? 3 Tầng nghĩa & Tư duy Khai báo' : 'What Is Nix? 3 Meanings & Declarative Thinking',
        rationale: vi
          ? 'Phân biệt Ngôn ngữ Cấu hình Nix vs Trình quản lý gói Nix vs Nixpkgs/NixOS và đối chiếu với apt/Docker.'
          : 'Contrast declarative Nix configs vs imperative apt/brew workflows and learn all 3 layers of Nix.',
        lessonId: 'm5-00a-what-is-nix',
        resourceUrl: 'https://zero-to-nix.com/',
        resourceTitle: 'Zero to Nix',
        commandHint: 'nix --version',
        estMinutes: 15,
        status: statusFor('m5-00a-what-is-nix'),
        notes: '',
      },
      {
        phase: s0,
        title: vi ? 'Kiểm tra Symlink, $PATH & Git tracking cho Flakes' : 'Verify Symlinks, $PATH & Git Flake Visibility',
        rationale: vi
          ? 'Nhắc nhanh quy tắc symlink của profile Nix và lý do Flakes bỏ qua file chưa git add.'
          : 'Confirm how Nix chains symlinks and why Flakes ignore untracked Git files.',
        lessonId: 'm5-00-linux-nix-bridge',
        resourceUrl: null,
        resourceTitle: null,
        commandHint: 'which git && git status',
        estMinutes: 15,
        status: statusFor('m5-00-linux-nix-bridge'),
        notes: '',
      },
    );
  }

  // Stage 1: Novice (/nix/store & Ephemeral tools)
  const s1 = vi ? 'Stage 1 · Novice — /nix/store & Shell tạm (Tuần 1)' : 'Stage 1 · Novice — /nix/store & Ephemeral Tools (Week 1)';
  steps.push(
    {
      phase: s1,
      title: vi ? 'Hiểu /nix/store, Hash & Cây phụ thuộc Closure' : 'Immutable /nix/store & Dependency Closures',
      rationale: vi
        ? 'Thấy cách các phiên bản thư viện sống song song không xung đột và cài bằng Determinate Nix.'
        : 'See how hash isolation removes dependency conflicts and install cleanly via Determinate Nix.',
      lessonId: 'm5-01-nix-store',
      resourceUrl: 'https://zero-to-nix.com/',
      resourceTitle: 'Zero to Nix',
      commandHint: 'nix path-info nixpkgs#hello && nix-store -q --tree git',
      estMinutes: 20,
      status: statusFor('m5-01-nix-store'),
      notes: '',
    },
    {
      phase: s1,
      title: vi ? 'Chạy tool tạm (nix run / nix shell) không làm bẩn máy' : 'Run Tools Safely Without Global Install',
      rationale: vi
        ? 'Tránh dùng nix-env -i; chạy thử công cụ tức thì mà vẫn giữ $PATH hệ thống sạch sẽ.'
        : 'Avoid legacy nix-env -i; test apps cleanly via nix run and ephemeral nix shell.',
      lessonId: 'm5-02-nix-shell-run',
      resourceUrl: 'https://vimjoyer.com/',
      resourceTitle: 'Vimjoyer & Nixmap',
      commandHint: 'nix run nixpkgs#cowsay',
      estMinutes: 15,
      status: statusFor('m5-02-nix-shell-run'),
      notes: '',
    },
  );

  // Stage 2: Apprentice (Pure Nix Configuration Language)
  const s2 = vi ? 'Stage 2 · Apprentice — Ngôn ngữ Cấu hình Nix (Tuần 2)' : 'Stage 2 · Apprentice — Nix Configuration Language (Week 2)';
  steps.push(
    {
      phase: s2,
      title: vi ? 'Kiểu dữ liệu, Path, List không dấu phẩy & Attrsets' : 'Nix Data Types, Paths, Lists & Attribute Sets',
      rationale: vi
        ? 'Xem Nix như JSON có thêm hàm và đánh giá lười; chạy thật trên Rust WASM & tra hàm Noogle.'
        : 'Master primitive types, whitespace lists, semicolon attrsets, and Noogle library search.',
      lessonId: 'm5-03-nix-language',
      resourceUrl: 'https://nixcloud.io/tour/',
      resourceTitle: 'A Tour of Nix',
      commandHint: 'nix eval --expr \'{ int = 42; ok = true; empty = null; name = "nix"; }\'',
      estMinutes: 25,
      status: statusFor('m5-03-nix-language'),
      notes: '',
    },
    {
      phase: s2,
      title: vi ? 'Hàm Lambda, Currying & Giải mã { pkgs, lib, ... }:' : 'Nix Lambdas, Currying & { pkgs, lib, ... }:',
      rationale: vi
        ? 'Đọc thông suốt chữ ký đầu mọi file configuration.nix / flake.nix cùng map, filter và từ khóa rec / // / laziness.'
        : 'Decode module function signatures, currying, shallow merges //, and call-by-need laziness into derivations.',
      lessonId: 'm5-03b-nix-functions',
      resourceUrl: 'https://noogle.dev/',
      resourceTitle: 'Noogle Function Search',
      commandHint: 'nix eval --expr \'(x: x * 2) 21\'',
      estMinutes: 30,
      status: statusFor('m5-03b-nix-functions'),
      notes: '',
    },
  );

  // Stage 3: Practitioner (Flakes & Dev Shells)
  const s3 = vi ? 'Stage 3 · Practitioner — Flakes & Dev Shells (Tuần 3–4)' : 'Stage 3 · Practitioner — Flakes & Dev Shells (Weeks 3–4)';
  steps.push(
    {
      phase: s3,
      title: vi ? 'Khai báo flake.nix & Ghim commit với flake.lock' : 'Reproducible flake.nix & flake.lock',
      rationale: vi
        ? 'Chuẩn hóa cấu hình dự án với inputs khóa SHA-256 và lệnh nix flake metadata / show / update.'
        : 'Lock exact dependency commits and inspect standardized outputs across teammates.',
      lessonId: 'm5-04-flakes-intro',
      resourceUrl: 'https://nixos-and-flakes.thiscute.world/',
      resourceTitle: 'NixOS & Flakes Book',
      commandHint: 'nix flake metadata && nix flake show',
      estMinutes: 25,
      status: statusFor('m5-04-flakes-intro'),
      notes: '',
    },
    {
      phase: s3,
      title: vi ? 'Tự động hóa dự án bằng nix develop, direnv & devenv' : 'Automate Per-Project Environments (direnv & devenv)',
      rationale: vi
        ? 'Tự kích hoạt compiler + Postgres/Redis ngay khi cd vào thư mục dự án, thay thế Docker nặng nề.'
        : 'Auto-load toolchains on cd with nix-direnv or run project services cleanly with devenv.',
      lessonId: 'm5-05-dev-shells',
      resourceUrl: 'https://devenv.sh/',
      resourceTitle: 'devenv.sh',
      commandHint: 'nix develop && direnv allow',
      estMinutes: 25,
      status: statusFor('m5-05-dev-shells'),
      notes: '',
    },
  );

  // Stage 4: Builder (OS Branching + Home Manager)
  const s4 =
    osTarget === 'macos'
      ? vi ? 'Stage 4 · Builder — Nhánh macOS (Tháng 2)' : 'Stage 4 · Builder — macOS Branch (Month 2)'
      : osTarget === 'nixos' || osTarget === 'wsl'
        ? vi ? `Stage 4 · Builder — Nhánh ${osTarget.toUpperCase()} (Tháng 2)` : `Stage 4 · Builder — ${osTarget.toUpperCase()} Branch (Month 2)`
        : vi ? `Stage 4 · Builder — Nhánh Linux (${osTarget.toUpperCase()})` : `Stage 4 · Builder — Non-NixOS Linux (${osTarget.toUpperCase()})`;

  if (osTarget === 'macos') {
    steps.push(
      {
        phase: s4,
        title: vi ? 'Determinate Nix + nix-darwin (nhớ nix.enable = false)' : 'Determinate Nix + nix-darwin Setup',
        rationale: vi
          ? 'Khai báo Dock, bàn phím, launchd và Homebrew Casks (nix-homebrew) sống sót qua các đợt update macOS.'
          : 'Declare macOS defaults, launchd services, and GUI casks cleanly without daemon conflicts.',
        lessonId: 'm6-04-nix-macos',
        resourceUrl: 'https://docs.determinate.systems/',
        resourceTitle: 'Determinate Nix Docs',
        commandHint: 'darwin-rebuild switch --flake .',
        estMinutes: 30,
        status: statusFor('m6-04-nix-macos'),
        notes: '',
      },
      {
        phase: s4,
        title: vi ? 'Tích hợp Home Manager & Rollback cá nhân' : 'Integrate Home Manager & Profile Rollbacks',
        rationale: vi
          ? 'Quản lý Zsh, Git, Neovim và thử rollback generation đầu tiên.'
          : 'Manage portable user dotfiles and practice instant generation rollback.',
        lessonId: 'm6-03-home-manager',
        resourceUrl: 'https://home-manager-options.extranix.com/',
        resourceTitle: 'Home Manager Option Search',
        commandHint: 'home-manager switch',
        estMinutes: 25,
        status: statusFor('m6-03-home-manager'),
        notes: '',
      },
    );
  } else if (osTarget === 'nixos' || osTarget === 'wsl') {
    steps.push(
      {
        phase: s4,
        title: vi ? 'Cấu hình NixOS khai báo & Tách module' : 'Declarative NixOS Config & Modularization',
        rationale: vi
          ? 'Dùng MyNixOS + Official Wiki (wiki.nixos.org) để tự viết configuration.nix theo Flakes.'
          : 'Author clean Flake-based NixOS configurations verified via MyNixOS and wiki.nixos.org.',
        lessonId: 'm6-01-nixos-config',
        resourceUrl: 'https://mynixos.com/',
        resourceTitle: 'MyNixOS Explorer',
        commandHint: 'nixos-rebuild switch',
        estMinutes: 30,
        status: statusFor('m6-01-nixos-config'),
        notes: '',
      },
      {
        phase: s4,
        title: vi ? 'Thực hành Atomic Rollback, Home Manager & GC' : 'Practice Atomic Rollback, Home Manager & GC',
        rationale: vi
          ? 'Chủ động test rollback hệ thống và dọn rác store an toàn với nix-collect-garbage -d.'
          : 'Verify safe recovery with nixos-rebuild switch --rollback and clean up old store paths.',
        lessonId: 'm6-02-nixos-generations',
        resourceUrl: osTarget === 'wsl' ? 'https://nix-community.github.io/NixOS-WSL/' : 'https://wiki.nixos.org/',
        resourceTitle: osTarget === 'wsl' ? 'NixOS-WSL Docs' : 'Official NixOS Wiki',
        commandHint: 'nixos-rebuild switch --rollback && nix-collect-garbage -d',
        estMinutes: 25,
        status: statusFor('m6-02-nixos-generations'),
        notes: '',
      },
    );
  } else {
    steps.push(
      {
        phase: s4,
        title: vi ? `Standalone Home Manager trên ${osTarget.toUpperCase()}` : `Standalone Home Manager on ${osTarget.toUpperCase()}`,
        rationale: vi
          ? 'Giữ nguyên distro hiện tại (apt/pacman/dnf) và mang toàn bộ dotfiles + CLI lên Home Manager.'
          : 'Keep your familiar host distro while managing portable dotfiles declaratively.',
        lessonId: 'm6-03-home-manager',
        resourceUrl: 'https://home-manager-options.extranix.com/',
        resourceTitle: 'Home Manager Option Search',
        commandHint: 'home-manager switch',
        estMinutes: 25,
        status: statusFor('m6-03-home-manager'),
        notes: '',
      },
      {
        phase: s4,
        title: vi ? 'Xử lý GUI & Binary ngoài với nixGL và nix-ld' : 'Bridge Host GPUs & Binaries (nixGL & nix-ld)',
        rationale: vi
          ? 'Giải quyết triệt để lỗi OpenGL/Vulkan và dynamic linker trên Linux FHS.'
          : 'Fix OpenGL driver paths and unpatched ELF binaries cleanly on FHS distros.',
        lessonId: 'm6-05-nix-linux-distros',
        resourceUrl: osTarget === 'arch' ? 'https://wiki.archlinux.org/title/Nix' : 'https://github.com/nix-community/nixGL',
        resourceTitle: osTarget === 'arch' ? 'ArchWiki: Nix' : 'nixGL Wrapper',
        commandHint: 'devenv shell',
        estMinutes: 25,
        status: statusFor('m6-05-nix-linux-distros'),
        notes: '',
      },
    );
  }

  // Stage 5: Engineer (Packaging, Overlays & Nix Pills)
  const s5 = vi ? 'Stage 5 · Engineer — Đóng gói, Overlays & Nix Pills (Tháng 3–4)' : 'Stage 5 · Engineer — Packaging, Overlays & Nix Pills (Months 3–4)';
  steps.push(
    {
      phase: s5,
      title: vi ? 'Viết Derivation (nix build), Gỡ lỗi Hash FOD & Overlays' : 'stdenv.mkDerivation, FOD Hash Fix, callPackage & Overlays',
      rationale: vi
        ? 'Biên dịch gói 6 phase chuẩn stdenv, sửa lỗi lib.fakeHash, dùng callPackage/overlays và gỡ phình closure.'
        : 'Package custom tools with mkDerivation/callPackage, fix FOD lib.fakeHash mismatches, and trace closures.',
      lessonId: 'm10-02-fod-fakehash-fix',
      resourceUrl: 'https://nixos.org/guides/nix-pills/',
      resourceTitle: 'Nix Pills (Deep Dive)',
      commandHint: 'nix build && nix why-depends nixpkgs#git nixpkgs#glibc',
      estMinutes: 35,
      status: statusFor('m10-02-fod-fakehash-fix'),
      notes: '',
    },
    {
      phase: s5,
      title: vi ? 'Truy vết Kernel (strace), USE Method & Namespaces' : 'Linux Kernel Internals, USE Method & strace Triage',
      rationale: vi
        ? 'Chẩn đoán bottleneck CPU/RAM/I/O trong 60 giây và hiểu namespace container trước khi scale hạ tầng Nix.'
        : 'Run Brendan Gregg 60s triage (vmstat/iostat) and diagnose missing configs via strace.',
      lessonId: 'm9-05-strace-missing-config',
      resourceUrl: 'https://www.brendangregg.com/linuxperf.html',
      resourceTitle: 'Brendan Gregg Linux Perf',
      commandHint: 'strace /usr/local/bin/zoo-worker',
      estMinutes: 30,
      status: statusFor('m9-05-strace-missing-config'),
      notes: '',
    },
  );

  // Stage 6: Master (Production, Multi-Host, Security)
  const s6 = vi ? 'Stage 6 · Master — Production, Disko & Bảo mật (Tháng 5+)' : 'Stage 6 · Master — Production, Disko & Security (Month 5+)';
  steps.push(
    {
      phase: s6,
      title: vi ? 'Độ ưu tiên Module NixOS, flake-parts, disko & sops-nix' : 'Module Priorities, flake-parts, disko & sops-nix Secrets',
      rationale: vi
        ? 'Hợp nhất cấu hình bằng lib.mkDefault/mkForce, chia ổ đĩa khai báo disko và mã hóa secrets với sops-nix.'
        : 'Master module priority merging, modular flake-parts, declarative disk layouts, and age-encrypted secrets.',
      lessonId: 'm10-06-disko-sops-impermanence',
      resourceUrl: 'https://nixcademy.com/',
      resourceTitle: 'Nixcademy Production Guides',
      commandHint: 'disko --mode disko --dry-run disko.nix && sops -d secrets.yaml',
      estMinutes: 35,
      status: statusFor('m10-06-disko-sops-impermanence'),
      notes: '',
    },
    {
      phase: s6,
      title: vi ? 'Binary Cache Cachix, Closure Audit & VM Integration Tests' : 'Cachix Binary Cache, Closure Size & VM Tests',
      rationale: vi
        ? 'Tối ưu runtime closure bằng nix why-depends, đẩy build cache lên Cachix và kiểm thử tự động VM.'
        : 'Audit dependency trees with nix why-depends, share builds on Cachix, and run NixOS VM tests.',
      lessonId: 'm10-07-cachix-closure-vm-tests',
      resourceUrl: 'https://nixcademy.com/',
      resourceTitle: 'Nixcademy Production Guides',
      commandHint: 'nix path-info git && nix why-depends nixpkgs#git nixpkgs#glibc',
      estMinutes: 30,
      status: statusFor('m10-07-cachix-closure-vm-tests'),
      notes: '',
    },
  );

  const goalSuffix = goals.trim() ? ` (${goals.trim().slice(0, 46)})` : '';
  return {
    title: vi
      ? `Lộ trình 7 chặng · ${osTarget.toUpperCase()}${goalSuffix}`
      : `7-Stage ${osTarget.toUpperCase()} Mastery Path${goalSuffix}`,
    osTarget,
    experienceLevel,
    summary: vi
      ? `Thiết kế theo cấu trúc 7 chặng (Stage 0 → Stage 6) tổng hợp từ Zero to Nix, Tour of Nix, Nixmap, NixOS & Flakes Book, Nix Pills và Nixcademy cho ${osTarget.toUpperCase()}.`
      : `Structured 7-stage Novice-to-Master path synthesized from Zero to Nix, Tour of Nix, Nixmap, NixOS & Flakes Book, Nix Pills, and Nixcademy for ${osTarget.toUpperCase()}.`,
    steps,
  };
}
