import type { BilingualText, NixResourceEntry } from './types';

export interface PlatformGuideRow {
  id: 'macos' | 'nixos' | 'ubuntu' | 'arch' | 'fedora' | 'wsl';
  name: string;
  installer: string;
  stack: string;
  installCmd: string;
  caveat: BilingualText;
  recommendedLessonId: string;
}

export const PLATFORM_MATRIX: PlatformGuideRow[] = [
  {
    id: 'macos',
    name: 'macOS (Apple Silicon & Intel)',
    installer: 'Determinate Nix Installer',
    stack: 'Determinate Nix + nix-darwin + Home Manager (+ nix-homebrew)',
    installCmd: 'curl --proto \'=https\' --tlsv1.2 -sSf -L https://install.determinate.systems/nix | sh -s -- install',
    caveat: {
      en: 'Set `nix.enable = false;` inside nix-darwin so Determinate Nix keeps clean ownership of /etc/nix and upgrades across macOS updates.',
      vi: 'Đặt `nix.enable = false;` trong cấu hình nix-darwin để Determinate Nix giữ quyền quản lý daemon ổn định qua các bản cập nhật macOS.',
    },
    recommendedLessonId: 'm6-04-nix-macos',
  },
  {
    id: 'nixos',
    name: 'NixOS (Full Declarative OS)',
    installer: 'Official NixOS ISO / Disko',
    stack: 'NixOS + Flakes + Home Manager module (+ sops-nix / impermanence)',
    installCmd: 'sudo nixos-rebuild switch --flake .#hostname',
    caveat: {
      en: 'Enable Flakes in configuration.nix (`experimental-features = [ "nix-command" "flakes" ]`) and test risky changes with `nixos-rebuild test` first.',
      vi: 'Bật Flakes trong configuration.nix (`experimental-features = [ "nix-command" "flakes" ]`) và dùng `nixos-rebuild test` trước với các thay đổi mạng/boot.',
    },
    recommendedLessonId: 'm6-01-nixos-config',
  },
  {
    id: 'ubuntu',
    name: 'Ubuntu & Debian (Non-NixOS)',
    installer: 'Determinate Nix (multi-user)',
    stack: 'Nix + Standalone Home Manager + devenv / nix-direnv (+ nixGL)',
    installCmd: 'nix run home-manager/master -- switch --flake .#user',
    caveat: {
      en: 'Keep apt for system daemons/drivers; wrap OpenGL/Vulkan GUI apps installed via Nix with `nixGL` and avoid polluting global PATH.',
      vi: 'Giữ apt cho dịch vụ nền & driver máy chủ; bọc app đồ họa Nix bằng `nixGL` để dùng đúng driver OpenGL/Vulkan.',
    },
    recommendedLessonId: 'm6-05-nix-linux-distros',
  },
  {
    id: 'arch',
    name: 'Arch Linux (Rolling + Nix)',
    installer: 'Determinate Nix or pacman -S nix',
    stack: 'Nix + Standalone Home Manager + nix-ld (AUR) + devenv',
    installCmd: 'curl --proto \'=https\' --tlsv1.2 -sSf -L https://install.determinate.systems/nix | sh -s -- install',
    caveat: {
      en: 'Pair with `nix-ld` if running unpatched precompiled binaries and `nixGL` for desktop OpenGL/Vulkan apps alongside pacman.',
      vi: 'Kết hợp `nix-ld` (AUR) cho binary chưa patch và `nixGL` cho ứng dụng đồ họa song song với pacman.',
    },
    recommendedLessonId: 'm6-05-nix-linux-distros',
  },
  {
    id: 'fedora',
    name: 'Fedora & RHEL-family (SELinux)',
    installer: 'Determinate Nix Installer',
    stack: 'Determinate Nix (SELinux-aware) + Standalone Home Manager + devenv',
    installCmd: 'curl --proto \'=https\' --tlsv1.2 -sSf -L https://install.determinate.systems/nix | sh -s -- install',
    caveat: {
      en: 'Determinate Nix handles Fedora SELinux file contexts around `/nix` cleanly out of the box without disabling SELinux.',
      vi: 'Bộ cài Determinate Nix xử lý sẵn ngữ cảnh SELinux cho `/nix` trên Fedora mà không cần tắt SELinux.',
    },
    recommendedLessonId: 'm6-05-nix-linux-distros',
  },
  {
    id: 'wsl',
    name: 'Windows WSL2 (NixOS-WSL)',
    installer: 'NixOS-WSL tarball / Ubuntu WSL + Determinate',
    stack: 'NixOS-WSL (systemd enabled) + Flakes + Home Manager',
    installCmd: 'wsl --import NixOS .\\NixOS nixos-wsl.tar.gz --version 2',
    caveat: {
      en: 'Use official `nix-community/NixOS-WSL` for a full declarative NixOS environment inside Windows with native systemd support.',
      vi: 'Dùng `nix-community/NixOS-WSL` để chạy trọn vẹn NixOS khai báo bên trong Windows với systemd bật sẵn.',
    },
    recommendedLessonId: 'm6-05-nix-linux-distros',
  },
];

export const NIX_RESOURCES: NixResourceEntry[] = [
  // Core Nix & Language
  {
    id: 'res-zero-to-nix',
    title: 'Zero to Nix',
    url: 'https://zero-to-nix.com/',
    category: 'core',
    level: 'beginner',
    platforms: ['All', 'NixOS', 'macOS', 'Linux'],
    recommendedOrder: 1,
    relatedLessonId: 'm5-00a-what-is-nix',
    summary: {
      en: 'Modern, approachable conceptual primer on Nix, derivations, Flakes, and the unified `nix` CLI.',
      vi: 'Tài liệu nhập môn hiện đại, dễ hiểu nhất về Nix, derivation, Flakes và bộ lệnh `nix` mới.',
    },
    whyItMatters: {
      en: 'Best first stop: skips legacy channel baggage and gives clean mental models fast.',
      vi: 'Điểm xuất phát lý tưởng: bỏ qua phần lịch sử rối rắm và xây dựng tư duy nền tảng rất nhanh.',
    },
  },
  {
    id: 'res-nix-dev',
    title: 'nix.dev — Official Guides & Tutorials',
    url: 'https://nix.dev/',
    category: 'core',
    level: 'beginner',
    platforms: ['All', 'NixOS', 'macOS', 'Linux'],
    recommendedOrder: 2,
    relatedLessonId: 'm5-03-nix-language',
    summary: {
      en: 'Official community-maintained, opinionated task guides for reproducible builds, packaging, and Nix language basics.',
      vi: 'Cổng hướng dẫn chính thức theo hướng thực hành: học ngôn ngữ Nix, đóng gói phần mềm và tái lập môi trường.',
    },
    whyItMatters: {
      en: 'Bridges quickstart intuition with real packaging patterns and best practices.',
      vi: 'Cầu nối hoàn hảo từ nhập môn sang kỹ thuật đóng gói thực chiến.',
    },
  },
  {
    id: 'res-nix-manual',
    title: 'Nix Reference Manual',
    url: 'https://nix.dev/manual/nix/stable/',
    category: 'core',
    level: 'intermediate',
    platforms: ['All'],
    relatedLessonId: 'm5-01-nix-store',
    summary: {
      en: 'Authoritative specification for the Nix store, derivations, `nix.conf` settings, builtins, and CLI flags.',
      vi: 'Tài liệu đặc tả chính thức cho Nix store, derivation, cấu hình `nix.conf`, `builtins` và toàn bộ CLI.',
    },
    whyItMatters: {
      en: 'Primary source when debugging flags, sandboxing, or evaluator internals.',
      vi: 'Tài liệu tra cứu gốc khi cần xác minh chính xác từng cờ lệnh hay thiết lập sandbox.',
    },
  },
  {
    id: 'res-noogle',
    title: 'Noogle — Nix Function Search',
    url: 'https://noogle.dev/',
    category: 'core',
    level: 'intermediate',
    platforms: ['All'],
    relatedLessonId: 'm5-03-nix-language',
    summary: {
      en: 'API & type-signature search engine ("Hoogle for Nix") covering `pkgs.lib` and `builtins`.',
      vi: 'Công cụ tìm kiếm hàm ("Hoogle cho Nix") bao phủ toàn bộ `pkgs.lib` và `builtins` kèm ví dụ.',
    },
    whyItMatters: {
      en: 'Saves hours when reading unfamiliar flakes or searching helpers like `lib.mkIf` or `lib.mapAttrs`.',
      vi: 'Tiết kiệm hàng giờ khi đọc code Flake lạ hoặc tìm hàm hỗ trợ như `lib.mkIf`, `lib.mapAttrs`.',
    },
  },
  {
    id: 'res-nix-pills',
    title: 'Nix Pills',
    url: 'https://nixos.org/guides/nix-pills/',
    category: 'core',
    level: 'advanced',
    platforms: ['All'],
    recommendedOrder: 6,
    relatedLessonId: 'm5-01-nix-store',
    summary: {
      en: 'Classic deep-dive tutorial building derivations, `stdenv`, and Nixpkgs internals from scratch.',
      vi: 'Loạt bài chuyên sâu kinh điển tự xây dựng derivation, `stdenv` và lõi Nixpkgs từ con số 0.',
    },
    whyItMatters: {
      en: 'Read after you already use Nix/Flakes comfortably to master how builds work under the hood.',
      vi: 'Nên đọc sau khi đã dùng quen Nix/Flakes để hiểu tận gốc cơ chế vận hành bên dưới.',
    },
  },
  {
    id: 'res-nixpkgs-manual',
    title: 'Nixpkgs Manual',
    url: 'https://nixos.org/manual/nixpkgs/stable/',
    category: 'core',
    level: 'advanced',
    platforms: ['All'],
    relatedLessonId: 'm5-03-nix-language',
    summary: {
      en: 'Complete packaging reference for `stdenv.mkDerivation`, overlays, cross-compilation, and language builders.',
      vi: 'Tài liệu đóng gói toàn diện cho `stdenv.mkDerivation`, overlays, cross-compile và builder từng ngôn ngữ.',
    },
    whyItMatters: {
      en: 'Essential whenever packaging custom Python, Rust, Node, or C/C++ software.',
      vi: 'Không thể thiếu khi tự đóng gói phần mềm Python, Rust, Node hoặc C/C++ riêng.',
    },
  },
  {
    id: 'res-lix',
    title: 'Lix (Community Nix Implementation)',
    url: 'https://lix.systems/',
    category: 'core',
    level: 'intermediate',
    platforms: ['NixOS', 'macOS', 'Linux'],
    relatedLessonId: 'm6-06-production-nix',
    summary: {
      en: 'Community-driven fork of C++ Nix focused on cleaner codebase, sharper error messages, and compatibility.',
      vi: 'Bản triển khai Nix C++ do cộng đồng dẫn dắt, chú trọng thông báo lỗi rõ ràng, hiệu năng và tính ổn định.',
    },
    whyItMatters: {
      en: 'Drop-in replacement option supported on NixOS, macOS, and standard Linux distros.',
      vi: 'Lựa chọn thay thế tương thích trực tiếp trên cả NixOS, macOS và Linux thông thường.',
    },
  },

  // Flakes & Dev Environments
  {
    id: 'res-nixos-flakes-book',
    title: 'NixOS & Flakes Book (Ryan Yin)',
    url: 'https://nixos-and-flakes.thiscute.world/',
    category: 'flakes',
    level: 'beginner',
    platforms: ['NixOS', 'Linux', 'macOS'],
    recommendedOrder: 3,
    relatedLessonId: 'm5-04-flakes-intro',
    summary: {
      en: 'Comprehensive, Flakes-first community handbook covering NixOS desktop, Home Manager, module system, and overlays.',
      vi: 'Sách cộng đồng xuất sắc dạy NixOS và Home Manager theo chuẩn Flakes ngay từ ngày đầu, rất chi tiết và thực tế.',
    },
    whyItMatters: {
      en: 'Widely considered the #1 modern step-by-step book for real-world Flakes workflows.',
      vi: 'Được cộng đồng đánh giá là cuốn sách Flakes hiện đại dễ theo dõi nhất hiện nay.',
    },
  },
  {
    id: 'res-flake-parts',
    title: 'flake-parts',
    url: 'https://flake.parts/',
    category: 'flakes',
    level: 'intermediate',
    platforms: ['All'],
    relatedLessonId: 'm6-06-production-nix',
    summary: {
      en: 'Modular framework for organizing multi-system and multi-host Nix Flakes cleanly using the NixOS module system.',
      vi: 'Framework chia module cho `flake.nix` lớn (đa hệ điều hành, monorepo) theo đúng chuẩn module của NixOS.',
    },
    whyItMatters: {
      en: 'Keeps complex repositories maintainable without giant nested `let ... in` blocks.',
      vi: 'Giúp repo nhiều cấu hình luôn gọn gàng, tránh file `flake.nix` phình to khó bảo trì.',
    },
  },
  {
    id: 'res-nix-direnv',
    title: 'nix-direnv',
    url: 'https://github.com/nix-community/nix-direnv',
    category: 'flakes',
    level: 'beginner',
    platforms: ['NixOS', 'macOS', 'Linux'],
    recommendedOrder: 4,
    relatedLessonId: 'm5-05-dev-shells',
    summary: {
      en: 'Fast, persistent `direnv` integration that caches `nix develop` / `nix-shell` roots and auto-loads on `cd`.',
      vi: 'Tiện ích tích hợp `direnv` siêu nhanh, cache môi trường Flake và tự nạp khi bạn `cd` vào dự án.',
    },
    whyItMatters: {
      en: 'Turns project switching into zero-friction workflow and prevents GC from wiping cached dev shells.',
      vi: 'Chuyển dự án mượt mà không cần gõ lại lệnh mỗi ngày và bảo vệ shell khỏi bị GC xóa nhầm.',
    },
  },
  {
    id: 'res-devenv',
    title: 'devenv.sh',
    url: 'https://devenv.sh/',
    category: 'flakes',
    level: 'beginner',
    platforms: ['macOS', 'Linux', 'NixOS'],
    relatedLessonId: 'm5-05-dev-shells',
    summary: {
      en: 'Developer-friendly wrapper over Nix providing typed languages, background services (Postgres/Redis), and pre-commit hooks.',
      vi: 'Lớp công cụ thân thiện xây trên Nix giúp bật nhanh ngôn ngữ, service nền (Postgres/Redis) và git hooks.',
    },
    whyItMatters: {
      en: 'Ideal replacement for heavy local Docker Compose setups across macOS and Linux.',
      vi: 'Giải pháp thay thế Docker Compose cục bộ gọn nhẹ trên cả macOS và Linux.',
    },
  },
  {
    id: 'res-devbox',
    title: 'Jetify Devbox & Nixhub',
    url: 'https://www.jetify.com/devbox',
    category: 'flakes',
    level: 'beginner',
    platforms: ['macOS', 'Linux', 'WSL'],
    relatedLessonId: 'm5-05-dev-shells',
    summary: {
      en: 'Instant, isolated Nix-powered project shells configured via `devbox.json` without writing Nix language syntax.',
      vi: 'Tạo môi trường dự án cô lập chạy bằng Nix thông qua `devbox.json` mà chưa cần học ngay cú pháp ngôn ngữ Nix.',
    },
    whyItMatters: {
      en: 'Great team on-ramp for developers migrating from Homebrew, nvm, or pyenv.',
      vi: 'Bước đệm tuyệt vời cho team chuyển từ Homebrew, nvm hay pyenv sang hệ sinh thái Nix.',
    },
  },
  {
    id: 'res-cachix',
    title: 'Cachix Binary Cache',
    url: 'https://www.cachix.org/',
    category: 'flakes',
    level: 'intermediate',
    platforms: ['All'],
    relatedLessonId: 'm6-06-production-nix',
    summary: {
      en: 'Hosted binary caching for Nix derivations so CI builds once and teammates download prebuilt store paths.',
      vi: 'Dịch vụ binary cache giúp CI build một lần rồi máy cá nhân tải thẳng gói đã biên dịch.',
    },
    whyItMatters: {
      en: 'Eliminates redundant local compilation in CI/CD and custom Flake workflows.',
      vi: 'Triệt tiêu tình trạng biên dịch lại tốn thời gian trong CI/CD và repo dùng overlay tùy chỉnh.',
    },
  },

  // Nix for macOS
  {
    id: 'res-determinate-nix',
    title: 'Determinate Nix Installer & Docs',
    url: 'https://docs.determinate.systems/',
    category: 'macos',
    level: 'beginner',
    platforms: ['macOS', 'Linux', 'Fedora', 'Ubuntu', 'Arch'],
    recommendedOrder: 1,
    relatedLessonId: 'm6-04-nix-macos',
    summary: {
      en: 'Recommended cross-platform installer enabling Flakes by default, surviving macOS updates cleanly, with clean uninstall.',
      vi: 'Bộ cài đặt được khuyên dùng hàng đầu: bật sẵn Flakes, chịu được cập nhật macOS và hỗ trợ gỡ sạch sẽ.',
    },
    whyItMatters: {
      en: 'Prevents classic `/nix` APFS volume breakage after macOS Sequoia/Sonoma point updates.',
      vi: 'Tránh lỗi mất phân vùng `/nix` thường gặp sau mỗi lần nâng cấp macOS.',
    },
  },
  {
    id: 'res-nix-darwin',
    title: 'nix-darwin (LnL7/nix-darwin)',
    url: 'https://github.com/LnL7/nix-darwin',
    category: 'macos',
    level: 'intermediate',
    platforms: ['macOS'],
    relatedLessonId: 'm6-04-nix-macos',
    summary: {
      en: 'NixOS-style module system for macOS: configures Dock, keyboard repeat, launchd daemons, Touch ID sudo, and Homebrew.',
      vi: 'Hệ thống module kiểu NixOS dành riêng cho macOS: quản lý Dock, bàn phím, `launchd`, Touch ID sudo và Homebrew.',
    },
    whyItMatters: {
      en: 'Makes setting up a brand-new MacBook reproducible with `darwin-rebuild switch --flake .`.',
      vi: 'Biến việc cài lại một chiếc MacBook mới tinh thành một lệnh `darwin-rebuild switch --flake .`.',
    },
  },
  {
    id: 'res-nix-homebrew',
    title: 'nix-homebrew',
    url: 'https://github.com/zhaofengli/nix-homebrew',
    category: 'macos',
    level: 'intermediate',
    platforms: ['macOS'],
    relatedLessonId: 'm6-04-nix-macos',
    summary: {
      en: 'Declaratively installs and manages Homebrew itself inside `nix-darwin` for GUI macOS casks.',
      vi: 'Cài đặt và quản lý luôn Homebrew ngay bên trong `nix-darwin` để đồng bộ các ứng dụng GUI `.app` của macOS.',
    },
    whyItMatters: {
      en: 'Solves GUI `.app` / Spotlight / Mac App Store gaps cleanly on macOS.',
      vi: 'Lấp khoảng trống các app GUI/casks trên macOS một cách đồng bộ cùng Nix.',
    },
  },
  {
    id: 'res-macos-starters',
    title: 'nix-macos-starter & Davis Haupt Guide',
    url: 'https://davi.sh/blog/2024/01/nix-darwin/',
    category: 'macos',
    level: 'beginner',
    platforms: ['macOS'],
    relatedLessonId: 'm6-04-nix-macos',
    summary: {
      en: 'Clean walkthroughs and starter templates wiring Determinate Nix, `nix-darwin`, Home Manager, and Homebrew together.',
      vi: 'Hướng dẫn thực tế và template khởi đầu nối Determinate Nix, `nix-darwin`, Home Manager và Homebrew.',
    },
    whyItMatters: {
      en: 'Provides battle-tested repository layouts including the `nix.enable = false` rule.',
      vi: 'Cung cấp cấu trúc repo thực chiến chuẩn mực kèm hướng dẫn tránh xung đột daemon.',
    },
  },

  // NixOS
  {
    id: 'res-nixos-wiki',
    title: 'Official NixOS Wiki',
    url: 'https://wiki.nixos.org/',
    category: 'nixos',
    level: 'beginner',
    platforms: ['NixOS', 'Linux'],
    recommendedOrder: 2,
    relatedLessonId: 'm6-01-nixos-config',
    summary: {
      en: 'Official community-maintained wiki (`wiki.nixos.org`, superseding the legacy wiki) for desktop, GPU, Wayland, and server recipes.',
      vi: 'Wiki chính thức mới (`wiki.nixos.org`) chứa hướng dẫn cấu hình GPU, Wayland, GNOME/Hyprland, Docker và dịch vụ trên NixOS.',
    },
    whyItMatters: {
      en: 'Always prefer `wiki.nixos.org` over the outdated `nixos.wiki` domain.',
      vi: 'Luôn ưu tiên tra cứu `wiki.nixos.org` thay vì tên miền cũ `nixos.wiki`.',
    },
  },
  {
    id: 'res-search-nixos',
    title: 'Search NixOS (Packages & Options)',
    url: 'https://search.nixos.org/',
    category: 'nixos',
    level: 'beginner',
    platforms: ['All'],
    recommendedOrder: 1,
    relatedLessonId: 'm6-01-nixos-config',
    summary: {
      en: 'Official search index for 100,000+ Nixpkgs packages, NixOS `services.*` options, and Flakes.',
      vi: 'Cổng tìm kiếm chính thức hơn 100.000 gói Nixpkgs và toàn bộ tùy chọn cấu hình `services.*` của NixOS.',
    },
    whyItMatters: {
      en: 'First place to look up exact option names before editing `configuration.nix`.',
      vi: 'Nơi đầu tiên để kiểm tra tên option chính xác trước khi sửa `configuration.nix`.',
    },
  },
  {
    id: 'res-nixos-manual',
    title: 'NixOS Official Manual',
    url: 'https://nixos.org/manual/nixos/stable/',
    category: 'nixos',
    level: 'intermediate',
    platforms: ['NixOS'],
    relatedLessonId: 'm6-02-nixos-generations',
    summary: {
      en: 'Complete reference covering installation, systemd integration, bootloaders, networking, and NixOS modules.',
      vi: 'Tài liệu hướng dẫn chính thức từ cài đặt, systemd, bootloader, mạng đến tự viết NixOS module.',
    },
    whyItMatters: {
      en: 'Authoritative specification for production NixOS hosts and rollback mechanics.',
      vi: 'Nguồn tham khảo chuẩn xác cho quản trị máy chủ NixOS và cơ chế rollback.',
    },
  },
  {
    id: 'res-nixos-hardware',
    title: 'nixos-hardware Profiles',
    url: 'https://github.com/NixOS/nixos-hardware',
    category: 'nixos',
    level: 'beginner',
    platforms: ['NixOS'],
    relatedLessonId: 'm6-01-nixos-config',
    summary: {
      en: 'Curated Flake hardware modules for ThinkPad, Framework, Dell XPS, Apple Silicon, Raspberry Pi, and NVIDIA/AMD quirks.',
      vi: 'Thư viện module Flake tối ưu sẵn phần cứng cho ThinkPad, Framework, Dell XPS, Raspberry Pi, NVIDIA/AMD.',
    },
    whyItMatters: {
      en: 'Fixes power management, fingerprint readers, and thermal throttling with a single import.',
      vi: 'Khắc phục pin, cảm biến vân tay và quạt tản nhiệt chỉ bằng một dòng import.',
    },
  },
  {
    id: 'res-disko',
    title: 'Disko — Declarative Disk Partitioning',
    url: 'https://github.com/nix-community/disko',
    category: 'nixos',
    level: 'advanced',
    platforms: ['NixOS'],
    relatedLessonId: 'm6-06-production-nix',
    summary: {
      en: 'Declarative partitioning and formatting in Nix (GPT, Btrfs subvolumes, ZFS, LUKS, RAID) for one-command installs.',
      vi: 'Khai báo phân vùng ổ cứng hoàn toàn bằng Nix (GPT, Btrfs, ZFS, mã hóa LUKS) để cài máy chỉ với một lệnh.',
    },
    whyItMatters: {
      en: 'Eliminates manual `parted`/`mkfs` commands when provisioning laptops or bare-metal servers.',
      vi: 'Loại bỏ hoàn toàn bước chia ổ thủ công bằng `parted`/`mkfs` khi dựng máy mới.',
    },
  },
  {
    id: 'res-impermanence',
    title: 'Impermanence (Ephemeral Root)',
    url: 'https://github.com/nix-community/impermanence',
    category: 'nixos',
    level: 'advanced',
    platforms: ['NixOS'],
    relatedLessonId: 'm6-06-production-nix',
    summary: {
      en: 'Wipe `/` (`tmpfs` or blank Btrfs snapshot) on every reboot while explicitly bind-mounting declared persistent directories.',
      vi: 'Xóa sạch phân vùng `/` sau mỗi lần khởi động lại và chỉ giữ đúng các thư mục trạng thái được khai báo.',
    },
    whyItMatters: {
      en: 'Guarantees zero hidden state drift on long-lived workstations and servers.',
      vi: 'Đảm bảo hệ thống không bao giờ tích tụ file rác hay lệch cấu hình âm thầm theo thời gian.',
    },
  },
  {
    id: 'res-sops-nix',
    title: 'sops-nix & agenix (Declarative Secrets)',
    url: 'https://github.com/Mic92/sops-nix',
    category: 'nixos',
    level: 'intermediate',
    platforms: ['NixOS', 'macOS', 'Linux'],
    relatedLessonId: 'm6-06-production-nix',
    summary: {
      en: 'Atomic secret provisioning using Mozilla SOPS + age/PGP keys so encrypted API keys and passwords can live in Git.',
      vi: 'Quản lý secrets (mật khẩu, token API) đã mã hóa ngay trong Git nhờ SOPS và age/SSH key.',
    },
    whyItMatters: {
      en: 'Keeps `/nix/store` world-readable without ever leaking plaintext secrets.',
      vi: 'Khắc phục nhược điểm `/nix/store` mọi user đều đọc được khi cần quản lý mật khẩu/token.',
    },
  },

  // Non-NixOS Linux & WSL
  {
    id: 'res-home-manager',
    title: 'Home Manager Manual & Option Search',
    url: 'https://nix-community.github.io/home-manager/',
    category: 'linux-distros',
    level: 'beginner',
    platforms: ['NixOS', 'macOS', 'Ubuntu', 'Arch', 'Fedora', 'WSL'],
    recommendedOrder: 1,
    relatedLessonId: 'm6-03-home-manager',
    summary: {
      en: 'Official manual for standalone and module-based Home Manager (`programs.*`, `home.file`, XDG, systemd user units).',
      vi: 'Tài liệu chính thức cho Home Manager (cả bản độc lập trên Ubuntu/Arch/macOS lẫn module trong NixOS).',
    },
    whyItMatters: {
      en: 'Unified dotfiles layer that lets your setup travel across Linux distros and macOS unchanged.',
      vi: 'Lớp cấu hình đồng nhất giúp bộ dotfiles của bạn chạy y hệt giữa Ubuntu, Arch, NixOS và macOS.',
    },
  },
  {
    id: 'res-nixgl',
    title: 'nixGL — GPU Drivers on Non-NixOS Linux',
    url: 'https://github.com/nix-community/nixGL',
    category: 'linux-distros',
    level: 'intermediate',
    platforms: ['Ubuntu', 'Arch', 'Fedora', 'Debian'],
    relatedLessonId: 'm6-05-nix-linux-distros',
    summary: {
      en: 'Wrapper bridging OpenGL and Vulkan drivers from host Linux `/usr/lib` into Nix-built GUI applications.',
      vi: 'Trình bọc giúp app GUI cài từ Nix (Alacritty, Kitty, Firefox) dùng đúng driver OpenGL/Vulkan trên Ubuntu/Arch/Fedora.',
    },
    whyItMatters: {
      en: 'Solves GPU acceleration & missing GL library errors on every non-NixOS Linux distribution.',
      vi: 'Giải quyết triệt để lỗi mất tăng tốc GPU hoặc thiếu thư viện OpenGL trên Linux không phải NixOS.',
    },
  },
  {
    id: 'res-nix-ld',
    title: 'nix-ld — Run Unpatched Precompiled Binaries',
    url: 'https://github.com/nix-community/nix-ld',
    category: 'linux-distros',
    level: 'intermediate',
    platforms: ['NixOS', 'Arch', 'Ubuntu', 'Fedora'],
    relatedLessonId: 'm6-05-nix-linux-distros',
    summary: {
      en: 'Dynamic linker shim allowing standard downloaded Linux ELF binaries, VS Code remote servers, and LSPs to run cleanly.',
      vi: 'Cầu nối dynamic linker cho phép chạy trực tiếp các file binary tải sẵn, VS Code Server hoặc LSP mà không cần patch.',
    },
    whyItMatters: {
      en: 'Prevents the infamous `No such file or directory` error on `/lib64/ld-linux-x86-64.so.2`.',
      vi: 'Chấm dứt lỗi kinh điển `No such file or directory` với `/lib64/ld-linux-x86-64.so.2`.',
    },
  },
  {
    id: 'res-nixos-wsl',
    title: 'NixOS-WSL (Windows Subsystem for Linux)',
    url: 'https://nix-community.github.io/NixOS-WSL/',
    category: 'linux-distros',
    level: 'beginner',
    platforms: ['WSL', 'Windows'],
    relatedLessonId: 'm6-05-nix-linux-distros',
    summary: {
      en: 'Run authentic declarative NixOS inside Windows WSL2 with systemd, VS Code integration, and instant rollbacks.',
      vi: 'Chạy hệ điều hành NixOS thật trong Windows WSL2 với systemd, tích hợp VS Code và khả năng rollback tức thì.',
    },
    whyItMatters: {
      en: 'Fastest zero-risk way to practice full `nixos-rebuild` on a Windows workstation.',
      vi: 'Cách nhanh và an toàn nhất để thực hành `nixos-rebuild` ngay trên máy Windows.',
    },
  },
  {
    id: 'res-arch-wiki-nix',
    title: 'ArchWiki — Nix Package Manager',
    url: 'https://wiki.archlinux.org/title/Nix',
    category: 'linux-distros',
    level: 'intermediate',
    platforms: ['Arch'],
    relatedLessonId: 'm6-05-nix-linux-distros',
    summary: {
      en: 'Arch-specific tips covering `nix-daemon.service`, user groups (`nix-users`), multi-user sandbox, and AUR coexistence.',
      vi: 'Hướng dẫn chuyên biệt cho Arch Linux: bật `nix-daemon.service`, cấu hình nhóm `nix-users`, sandbox và dùng chung AUR.',
    },
    whyItMatters: {
      en: 'Essential troubleshooting checklist if installing Nix via `pacman` instead of Determinate.',
      vi: 'Danh sách kiểm tra cực hữu ích nếu bạn cài Nix trực tiếp qua `pacman` trên Arch.',
    },
  },

  // Tooling & Curated Hubs
  {
    id: 'res-awesome-nix',
    title: 'Awesome Nix (nix-community)',
    url: 'https://github.com/nix-community/awesome-nix',
    category: 'tooling',
    level: 'beginner',
    platforms: ['All'],
    relatedLessonId: 'm6-06-production-nix',
    summary: {
      en: 'Community directory of high-quality Nix libraries, language builders (`crane`, `dream2nix`), deployment tools, and articles.',
      vi: 'Danh sách chọn lọc các thư viện Nix chất lượng cao, tool triển khai (`deploy-rs`, `colmena`) và bài viết hay.',
    },
    whyItMatters: {
      en: 'Saves you from reinventing builders when packaging specialized ecosystems.',
      vi: 'Giúp tìm nhanh thư viện có sẵn thay vì tự viết từ đầu cho từng ngôn ngữ.',
    },
  },
  {
    id: 'res-nh-cli',
    title: 'nh — Yet Another Nix Helper',
    url: 'https://github.com/nix-community/nh',
    category: 'tooling',
    level: 'intermediate',
    platforms: ['NixOS', 'macOS', 'Linux'],
    relatedLessonId: 'm6-02-nixos-generations',
    summary: {
      en: 'Modern Rust wrapper around `nixos-rebuild`, `darwin-rebuild`, `home-manager`, and `nix gc` with readable output diffs (`nvd`).',
      vi: 'Công cụ CLI bằng Rust thay thế lệnh rebuild/dọn rác với bảng so sánh diff gói nâng cấp cực kỳ dễ đọc.',
    },
    whyItMatters: {
      en: 'Shows exactly which package versions changed between two generations before switching.',
      vi: 'Hiển thị rõ từng gói tăng/giảm phiên bản giữa 2 generation ngay trong terminal.',
    },
  },

  // Interactive Tools, Search Portals, Video & Community
  {
    id: 'res-tour-of-nix',
    title: 'A Tour of Nix (nixcloud)',
    url: 'https://nixcloud.io/tour/',
    category: 'community',
    level: 'beginner',
    platforms: ['All'],
    recommendedOrder: 2,
    relatedLessonId: 'm5-03-nix-language',
    summary: {
      en: 'Interactive browser sandbox running real Nix exercises across data types, attribute sets, let..in, currying, and recursion.',
      vi: 'Bài tập tương tác trực tiếp trên trình duyệt giúp luyện cú pháp ngôn ngữ hàm Nix, attribute sets và đệ quy.',
    },
    whyItMatters: {
      en: 'Ideal hands-on bridge after Linux basics before reading multi-file flakes.',
      vi: 'Cầu nối thực hành lý tưởng ở Stage 2 trước khi viết Flake nhiều file.',
    },
  },
  {
    id: 'res-mynixos',
    title: 'MyNixOS — Visual Options & Modules Browser',
    url: 'https://mynixos.com/',
    category: 'community',
    level: 'beginner',
    platforms: ['NixOS', 'macOS', 'Linux'],
    relatedLessonId: 'm6-01-nixos-config',
    summary: {
      en: 'Clean visual explorer for NixOS options, Home Manager modules, and nix-darwin options in one index.',
      vi: 'Trình duyệt trực quan gộp chung toàn bộ options của NixOS, Home Manager và nix-darwin vào một nơi.',
    },
    whyItMatters: {
      en: 'Lets beginners inspect types, default values, and examples instead of blindly copying dotfiles.',
      vi: 'Giúp người mới tự tra cứu kiểu dữ liệu và giá trị mặc định thay vì copy dotfiles mù quáng.',
    },
  },
  {
    id: 'res-hm-option-search',
    title: 'Home Manager Option Search',
    url: 'https://home-manager-options.extranix.com/',
    category: 'linux-distros',
    level: 'beginner',
    platforms: ['NixOS', 'macOS', 'Ubuntu', 'Arch', 'Fedora', 'WSL'],
    relatedLessonId: 'm6-03-home-manager',
    summary: {
      en: 'Dedicated instant search index for thousands of Home Manager `programs.*` and `services.*` options.',
      vi: 'Cổng tìm kiếm tức thì hàng nghìn tùy chọn `programs.*` và `services.*` của Home Manager.',
    },
    whyItMatters: {
      en: 'Fastest way to check exact keys when configuring zsh, git, neovim, or direnv in `home.nix`.',
      vi: 'Tìm ngay tên key chuẩn khi cấu hình zsh, git, neovim hay direnv trong `home.nix`.',
    },
  },
  {
    id: 'res-vimjoyer-nixmap',
    title: 'Vimjoyer & Nixmap',
    url: 'https://vimjoyer.com/',
    category: 'community',
    level: 'beginner',
    platforms: ['NixOS', 'Linux', 'macOS'],
    recommendedOrder: 3,
    relatedLessonId: 'm5-04-flakes-intro',
    summary: {
      en: 'Focused visual YouTube guides and the Nixmap interactive dependency curriculum covering Flakes, SOPS, and NixOS pitfalls.',
      vi: 'Kênh video ngắn gọn, trực quan kèm bản đồ học Nixmap về Flakes, devShell, SOPS và các lỗi hay gặp.',
    },
    whyItMatters: {
      en: 'Clarifies mental models in 8-minute walkthroughs without overwhelming beginners.',
      vi: 'Truyền tải trực quan trong 8 phút giúp người học nắm mô hình tư duy rất nhanh.',
    },
  },
  {
    id: 'res-librephoenix',
    title: 'LibrePhoenix (Modular NixOS & Home Manager)',
    url: 'https://librephoenix.com/',
    category: 'community',
    level: 'intermediate',
    platforms: ['NixOS', 'Linux'],
    relatedLessonId: 'm6-03-home-manager',
    summary: {
      en: 'Step-by-step video series and blog showing how to organize clean modular NixOS + Home Manager Git repositories.',
      vi: 'Chuỗi video và bài viết chi tiết cách tách nhỏ và quản lý dotfiles NixOS + Home Manager bằng Git sạch sẽ.',
    },
    whyItMatters: {
      en: 'Bridges single-file `configuration.nix` beginners into clean multi-module desktop setups.',
      vi: 'Giúp người học chuyển mượt từ một file `configuration.nix` sang kiến trúc module gọn gàng.',
    },
  },
  {
    id: 'res-nix-hour',
    title: 'The Nix Hour (Tweag YouTube Series)',
    url: 'https://www.youtube.com/playlist?list=PLyzwHTVJlRc8yjlx4VR4LU5A5O44og9in',
    category: 'community',
    level: 'advanced',
    platforms: ['All'],
    relatedLessonId: 'm6-05b-packaging-overlays',
    summary: {
      en: 'Weekly engineering deep-dives on Nixpkgs internals, closure shrinking (`nix why-depends`), `lib`, and debugging infinite recursion.',
      vi: 'Chuỗi tọa đàm chuyên sâu hàng tuần về lõi Nixpkgs, tối ưu dung lượng closure và gỡ lỗi infinite recursion.',
    },
    whyItMatters: {
      en: 'Unmatched resource when transitioning into custom packaging and Nixpkgs contributions.',
      vi: 'Nguồn học không đối thủ ở Stage 5–6 khi bước vào đóng gói và đóng góp Nixpkgs.',
    },
  },
  {
    id: 'res-nixcademy',
    title: 'Nixcademy — Production Nix Training',
    url: 'https://nixcademy.com/',
    category: 'community',
    level: 'advanced',
    platforms: ['NixOS', 'Linux'],
    relatedLessonId: 'm6-06-production-nix',
    summary: {
      en: 'Technical deep-dive articles and training on NixOS VM integration tests, cross-compilation, and enterprise Nix architectures.',
      vi: 'Kho bài viết chuyên sâu về NixOS trong production, kiểm thử VM tích hợp và cross-compilation.',
    },
    whyItMatters: {
      en: 'Essential reference for CI-verified NixOS servers and `pkgs.testers.runNixOSTest`.',
      vi: 'Tài liệu thực chiến cho hệ thống server NixOS có kiểm thử tự động trước khi deploy.',
    },
  },
  {
    id: 'res-flakehub',
    title: 'FlakeHub (Determinate Systems Registry)',
    url: 'https://flakehub.com/',
    category: 'flakes',
    level: 'intermediate',
    platforms: ['All'],
    relatedLessonId: 'm5-04-flakes-intro',
    summary: {
      en: 'Searchable Flake registry with semantic versioning and clean `flake.nix` dependency pinning.',
      vi: 'Kho đăng ký và tìm kiếm Nix Flakes hỗ trợ semantic versioning chuẩn xác cho đội ngũ phát triển.',
    },
    whyItMatters: {
      en: 'Simplifies discovering trusted community flakes with stable SemVer constraints.',
      vi: 'Dễ dàng tìm và ghim các Flake cộng đồng theo đúng phiên bản ổn định.',
    },
  },
  {
    id: 'res-nixos-discourse',
    title: 'NixOS Discourse (Official Forum)',
    url: 'https://discourse.nixos.org/',
    category: 'community',
    level: 'beginner',
    platforms: ['All'],
    relatedLessonId: 'm6-01-nixos-config',
    summary: {
      en: 'Official community forum for Q&A, release announcements, RFC discussions, and maintainer troubleshooting.',
      vi: 'Diễn đàn chính thức của cộng đồng NixOS để hỏi đáp lỗi kỹ thuật, đọc RFC và theo dõi các bản phát hành.',
    },
    whyItMatters: {
      en: 'Best canonical place to search real solutions when hitting an error message.',
      vi: 'Nơi tìm câu trả lời chuẩn xác nhất từ maintainer khi gặp lỗi cấu hình thực tế.',
    },
  },
];

export interface LearningStageDef {
  stage: number;
  code: string;
  timeframe: BilingualText;
  title: BilingualText;
  goal: BilingualText;
  checkpoint: BilingualText;
  lessonId: string;
}

export const LEARNING_STAGES: LearningStageDef[] = [
  {
    stage: 0,
    code: 'Stage 0',
    timeframe: { en: '2–3 days', vi: '2–3 ngày' },
    title: { en: 'Linux Survival → Nix Bridge', vi: 'Cầu nối từ Linux Survival sang Nix' },
    goal: {
      en: 'Master symlinks (`ln -s`, `readlink -f`), `$PATH` order (`which`), daemon permissions, and `git add` so Flakes never ignore new files.',
      vi: 'Nắm vững symlink (`ln -s`, `readlink -f`), thứ tự `$PATH` (`which`) và quy tắc `git add` để Flakes không bỏ sót file mới.',
    },
    checkpoint: {
      en: 'Trace `~/.nix-profile` with `readlink -f` and stage a new `.nix` file with `git add`.',
      vi: 'Truy vết `~/.nix-profile` bằng `readlink -f` và stage được file `.nix` qua `git add`.',
    },
    lessonId: 'm5-00-linux-nix-bridge',
  },
  {
    stage: 1,
    code: 'Stage 1',
    timeframe: { en: 'Week 1', vi: 'Tuần 1' },
    title: { en: 'Novice: /nix/store & Risk-Free Tools', vi: 'Novice: Kho /nix/store & Chạy gói an toàn' },
    goal: {
      en: 'Understand hash-isolated `/nix/store` closures, install Determinate Nix, and use `nix run` / `nix shell` without polluting global `$PATH`.',
      vi: 'Hiểu kho bất biến `/nix/store`, cài Determinate Nix và dùng `nix run` / `nix shell` không làm bẩn `$PATH`.',
    },
    checkpoint: {
      en: 'Explain why two Python/OpenSSL versions coexist and trace runtime dependencies with `nix-store -q --tree`.',
      vi: 'Giải thích được vì sao nhiều phiên bản Python/OpenSSL sống chung trong store và xem cây phụ thuộc.',
    },
    lessonId: 'm5-01-nix-store',
  },
  {
    stage: 2,
    code: 'Stage 2',
    timeframe: { en: 'Week 2', vi: 'Tuần 2' },
    title: { en: 'Apprentice: Pure Nix Language', vi: 'Apprentice: Ngôn ngữ hàm thuần khiết Nix' },
    goal: {
      en: 'Read attribute sets, `let ... in`, `inherit`, lazy evaluation, `{ pkgs, ... }:` functions, and look up helpers on Noogle & Tour of Nix.',
      vi: 'Đọc hiểu attribute set, `let ... in`, đánh giá lười, hàm `{ pkgs, ... }:` và tra hàm chuẩn trên Noogle / Tour of Nix.',
    },
    checkpoint: {
      en: 'Read a 40-line `flake.nix` and identify attribute bindings, `let` scope, and function arguments.',
      vi: 'Đọc một file `flake.nix` 40 dòng và chỉ rõ từng phần hàm, biến cục bộ và tham số.',
    },
    lessonId: 'm5-03-nix-language',
  },
  {
    stage: 3,
    code: 'Stage 3',
    timeframe: { en: 'Weeks 3–4', vi: 'Tuần 3–4' },
    title: { en: 'Practitioner: Flakes & Dev Shells', vi: 'Practitioner: Flakes & Môi trường Dev tái lập' },
    goal: {
      en: 'Pin inputs with `flake.nix` + `flake.lock`, auto-load environments via `nix-direnv`, or run database stacks with `devenv`.',
      vi: 'Ghim phiên bản bằng `flake.nix` + `flake.lock`, tự nạp môi trường bằng `nix-direnv` hoặc `devenv`.',
    },
    checkpoint: {
      en: 'Wrap a real repo with `flake.nix`, run `nix flake check`, and enter `devShell` automatically on `cd`.',
      vi: 'Đưa một repo thật vào `flake.nix`, chạy `nix flake check` pass và tự bật shell khi `cd`.',
    },
    lessonId: 'm5-04-flakes-intro',
  },
  {
    stage: 4,
    code: 'Stage 4',
    timeframe: { en: 'Month 2', vi: 'Tháng 2' },
    title: { en: 'Builder: OS Branching & Home Manager', vi: 'Builder: Chọn nhánh OS & Home Manager' },
    goal: {
      en: 'Pick one branch: Ubuntu/Arch/Fedora (`nixGL` + `nix-ld` + Home Manager), macOS (`nix-darwin` with `nix.enable = false`), or NixOS/WSL.',
      vi: 'Chọn đúng 1 nhánh: Ubuntu/Arch/Fedora (`nixGL` + `nix-ld` + Home Manager), macOS (`nix-darwin`), hoặc NixOS/WSL.',
    },
    checkpoint: {
      en: 'Manage personal dotfiles in Git, apply with one command, and verify an atomic rollback.',
      vi: 'Quản lý cấu hình cá nhân trong Git, áp dụng 1 lệnh và thực hành rollback thành công.',
    },
    lessonId: 'm6-03-home-manager',
  },
  {
    stage: 5,
    code: 'Stage 5',
    timeframe: { en: 'Months 3–4', vi: 'Tháng 3–4' },
    title: { en: 'Engineer: Packaging, Overlays & Nix Pills', vi: 'Engineer: Đóng gói, Overlays & Nix Pills' },
    goal: {
      en: 'Write `stdenv.mkDerivation` builds, use `callPackage`, `.overrideAttrs`, Overlays, custom modules, `nix why-depends`, and read *Nix Pills*.',
      vi: 'Đóng gói bằng `mkDerivation`, dùng `callPackage`, Overlays, viết module riêng, gỡ phình closure và đọc *Nix Pills*.',
    },
    checkpoint: {
      en: 'Package one CLI tool with `nix build` and write an overlay or custom NixOS module option.',
      vi: 'Tự đóng gói được 1 công cụ CLI bằng `nix build` và viết thành công một overlay hoặc module.',
    },
    lessonId: 'm6-05b-packaging-overlays',
  },
  {
    stage: 6,
    code: 'Stage 6',
    timeframe: { en: 'Month 5+', vi: 'Tháng 5+' },
    title: { en: 'Master: Production Multi-Host & Security', vi: 'Master: Production đa máy, Disko & Bảo mật' },
    goal: {
      en: 'Organize multi-host monorepos with `flake-parts`, partition via `disko`, encrypt secrets via `sops-nix`, test VMs, and cache via Cachix.',
      vi: 'Tổ chức monorepo đa máy với `flake-parts`, chia ổ bằng `disko`, mã hóa bí mật `sops-nix` và kiểm thử VM.',
    },
    checkpoint: {
      en: 'Deploy a reproducible host from scratch with encrypted secrets, binary cache CI, and passing VM tests.',
      vi: 'Triển khai một máy chủ tái lập hoàn chỉnh kèm `sops-nix`, binary cache và NixOS VM test pass.',
    },
    lessonId: 'm6-06-production-nix',
  },
];

export const ANTI_BURNOUT_RULES: BilingualText[] = [
  {
    en: 'Save Nix Pills for Stage 5 — learn practical store and flake habits in Weeks 1–4 first.',
    vi: 'Để dành Nix Pills tới Stage 5 — hãy dùng thành thạo store và Flake ở 4 tuần đầu trước.',
  },
  {
    en: 'Skip flake-parts, disko, and impermanence in Month 1; add complexity only when a concrete pain justifies it.',
    vi: 'Khoan dùng flake-parts, disko hay impermanence trong tháng đầu; chỉ thêm công cụ khi thực sự gặp vấn đề cần giải quyết.',
  },
  {
    en: 'Write your own config 10 lines at a time using Search NixOS and MyNixOS instead of cloning 3,000-line dotfiles.',
    vi: 'Tự viết cấu hình từng 10 dòng một qua Search NixOS và MyNixOS thay vì sao chép repo 3.000 dòng.',
  },
  {
    en: 'Prefer wiki.nixos.org and Flakes CLI (nix run / nix develop) over outdated nixos.wiki articles and nix-env -i.',
    vi: 'Ưu tiên tài liệu mới wiki.nixos.org và bộ lệnh Flakes (nix run / nix develop) thay cho nixos.wiki cũ và nix-env -i.',
  },
  {
    en: 'Remember git add: whenever a Flake complains a new .nix file does not exist, stage it in Git first.',
    vi: 'Luôn nhớ git add: hễ thêm file .nix mới mà Flake báo không tìm thấy, 90% do bạn chưa stage file đó vào Git.',
  },
];

