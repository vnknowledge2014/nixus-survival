import { getNode } from '../linux/vfs';
import type { LessonDef, QuizDef } from './types';

export const MODULE_6_LESSONS: LessonDef[] = [
  {
    id: 'm6-01-nixos-config',
    moduleId: 6,
    order: 1,
    title: { en: 'Declarative NixOS Configuration', vi: 'Cấu hình NixOS Khai báo' },
    shortTitle: { en: 'NixOS Config', vi: 'Cấu hình NixOS' },
    commands: ['nixos-rebuild', 'configuration.nix'],
    diagramKind: 'nix-generations',
    scenario: 'nixos-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Module 5 applied Nix to single packages, dev shells, and user profiles. Module 6 scales the exact same model to your entire operating system.',
        vi: 'Module 5 dùng Nix cho gói đơn lẻ, dev shell và profile cá nhân. Module 6 mở rộng cùng cơ chế đó để quản lý toàn bộ hệ điều hành.',
      },
      realWorldWhy: {
        en: 'Instead of manually editing dozens of files in `/etc`, one version-controlled `/etc/nixos/configuration.nix` rebuilds your machine reproducibly.',
        vi: 'Thay vì sửa tay rải rác trong `/etc`, chỉ một file `/etc/nixos/configuration.nix` lưu trên Git giúp dựng lại toàn bộ máy chính xác.',
      },
      concepts: ['configuration.nix', 'nixos-rebuild switch', 'system.stateVersion', '/run/current-system'],
    },
    steps: [
      {
        id: 'm6-01-s1',
        title: { en: 'OS as Pure Source Code', vi: 'Hệ điều hành dưới dạng Mã nguồn' },
        badge: { en: 'Declarative', vi: 'Khai báo' },
        narrative: {
          en: 'On NixOS, declare kernel settings, users, systemd units, firewall rules, and packages inside `/etc/nixos/configuration.nix` or `flake.nix`. Avoid editing random files in `/etc` manually.',
          vi: 'Trên NixOS, bạn khai báo kernel, user, service systemd, tường lửa và gói cài đặt trong `/etc/nixos/configuration.nix` (hoặc `flake.nix`). Tránh sửa tay rải rác trong `/etc`.',
        },
        notice: {
          en: 'Follow Ryan Yin’s *NixOS & Flakes Book* as your reference manual for daily-driver Flakes NixOS setups.',
          vi: 'Dùng *NixOS & Flakes Book* của Ryan Yin làm tài liệu chuẩn cho NixOS chạy Flakes hằng ngày.',
        },
      },
      {
        id: 'm6-01-s2',
        title: { en: 'Inspect /etc/nixos/configuration.nix', vi: 'Xem file /etc/nixos/configuration.nix' },
        badge: { en: 'Practice', vi: 'Thực hành' },
        narrative: {
          en: 'The terminal is inside `/etc/nixos`. Print `configuration.nix` to inspect `environment.systemPackages` and `experimental-features`.',
          vi: 'Terminal đang ở thư mục `/etc/nixos`. Hãy đọc `configuration.nix` để xem danh sách gói hệ thống và cấu hình bật Flakes.',
        },
        codeWalkthrough: {
          title: { en: 'Core NixOS configuration.nix layout', vi: 'Cấu trúc file configuration.nix trên NixOS' },
          language: 'nix',
          filename: '/etc/nixos/configuration.nix',
          lines: [
            { line: '{ config, pkgs, ... }:', note: { en: 'NixOS module function receiving evaluated `config` and `pkgs`.', vi: 'Hàm module NixOS nhận vào `config` và bộ gói `pkgs`.' } },
            { line: '  imports = [ ./hardware-configuration.nix ];', note: { en: 'Pulls in auto-detected disk mounts and kernel modules.', vi: 'Nạp file phần cứng và ổ đĩa được quét tự động.' } },
            { line: '  networking.hostName = "linux-lab";', note: { en: 'Declares hostname without editing `/etc/hostname` manually.', vi: 'Khai báo hostname không cần sửa tay `/etc/hostname`.' } },
            { line: '  nix.settings.experimental-features = [ "nix-command" "flakes" ];', note: { en: 'Enables modern `nix` CLI and Flakes globally.', vi: 'Bật CLI `nix` hiện đại và Flakes trên toàn hệ thống.' }, highlight: true },
            { line: '  environment.systemPackages = with pkgs; [ git neovim ripgrep ollama ];', note: { en: 'Installs system-wide CLI packages into `/run/current-system/sw/bin`.', vi: 'Cài các gói dùng chung toàn máy vào `/run/current-system/sw/bin`.' } },
            { line: '  system.stateVersion = "24.11";', note: { en: 'Pins stateful data schema version; rarely changed after install.', vi: 'Cố định phiên bản định dạng dữ liệu trạng thái sau khi cài đặt.' } },
          ],
        },
        task: {
          prompt: { en: 'Print `configuration.nix` with `cat configuration.nix`.', vi: 'Hiển thị `configuration.nix` bằng lệnh `cat configuration.nix`.' },
          suggestedCmd: 'cat configuration.nix',
          hint: { en: 'Run `cat configuration.nix`.', vi: 'Chạy `cat configuration.nix`.' },
          validate: ({ result }) =>
            !result.error && result.output.includes('system.stateVersion'),
        },
      },
      {
        id: 'm6-01-s3',
        title: { en: 'Build & Switch Atomically', vi: 'Biên dịch & Chuyển đổi Nguyên tử' },
        badge: { en: 'Rebuild', vi: 'Kích hoạt' },
        narrative: {
          en: '`nixos-rebuild test` applies changes temporarily without creating a boot entry. `nixos-rebuild switch` builds a permanent generation and updates the `/run/current-system` symlink.',
          vi: '`nixos-rebuild test` chạy thử cấu hình nhưng chưa thêm vào menu khởi động. `nixos-rebuild switch` tạo generation lâu dài và chuyển symlink `/run/current-system`.',
        },
        task: {
          prompt: { en: 'Build and activate a new system generation with `nixos-rebuild switch`.', vi: 'Tạo và kích hoạt generation NixOS mới bằng `nixos-rebuild switch`.' },
          suggestedCmd: 'nixos-rebuild switch',
          hint: { en: 'Run `nixos-rebuild switch`.', vi: 'Chạy `nixos-rebuild switch`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'nixos-rebuild' &&
            (result.nextState.nix?.activeSystemGen ?? 0) >= 44,
        },
      },
    ],
  },
  {
    id: 'm6-02-nixos-generations',
    moduleId: 6,
    order: 2,
    title: { en: 'Atomic Upgrades & Instant Rollback', vi: 'Nâng cấp Nguyên tử & Rollback' },
    shortTitle: { en: 'Generations', vi: 'Generations' },
    commands: ['nixos-rebuild --rollback'],
    diagramKind: 'nix-generations',
    scenario: 'nixos-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'You just created generation 44 with `nixos-rebuild switch`. Now inspect how NixOS versions every build and reverses bad upgrades in seconds.',
        vi: 'Bạn vừa tạo generation 44 bằng `nixos-rebuild switch`. Giờ hãy xem cách NixOS lưu lịch sử phiên bản và khôi phục sự cố chỉ trong vài giây.',
      },
      realWorldWhy: {
        en: 'Broken kernel updates or bad firewall rules never brick your workstation or server — reboot or run `--rollback` to restore the exact prior OS state.',
        vi: 'Cập nhật kernel lỗi hay sai cấu hình tường lửa không thể làm hỏng máy — chỉ cần chọn generation cũ lúc boot hoặc chạy `--rollback`.',
      },
      concepts: ['list-generations', '--rollback', 'atomic symlink switch', 'boot entries'],
    },
    steps: [
      {
        id: 'm6-02-s1',
        title: { en: 'Zero-Fear System Upgrades', vi: 'Nâng cấp hệ thống không còn nỗi sợ' },
        badge: { en: 'Atomic', vi: 'Nguyên tử' },
        narrative: {
          en: 'Every rebuild writes to new store paths in `/nix/store` before flipping `/run/current-system`. A power loss mid-upgrade leaves the active system intact, and GRUB/systemd-boot lists previous generations.',
          vi: 'Mỗi lần rebuild đều ghi vào `store path` mới trước khi đổi symlink `/run/current-system`. Mất điện giữa chừng không làm hỏng máy, và menu boot luôn giữ các generation cũ.',
        },
      },
      {
        id: 'm6-02-s2',
        title: { en: 'List System Generations', vi: 'Xem danh sách System Generations' },
        badge: { en: 'Practice', vi: 'Thực hành' },
        narrative: {
          en: 'List saved NixOS system generations and check which entry carries the active `/run/current-system` symlink.',
          vi: 'Liệt kê danh sách system generation của NixOS và xem mục nào đang giữ nhãn `(current)`.',
        },
        task: {
          prompt: { en: 'List NixOS system generations with `nixos-rebuild list-generations`.', vi: 'Liệt kê các system generation bằng `nixos-rebuild list-generations`.' },
          suggestedCmd: 'nixos-rebuild list-generations',
          hint: { en: 'Run `nixos-rebuild list-generations`.', vi: 'Chạy `nixos-rebuild list-generations`.' },
          validate: ({ result }) =>
            !result.error && result.output.includes('(current)'),
        },
      },
      {
        id: 'm6-02-s3',
        title: { en: 'Roll Back to the Previous Generation', vi: 'Quay ngược về Generation trước đó' },
        badge: { en: 'Rollback', vi: 'Khôi phục' },
        narrative: {
          en: 'Click an older cube in the diagram or run `nixos-rebuild switch --rollback`. Nix switches packages, kernel settings, and systemd units back in one step.',
          vi: 'Bấm vào khối generation cũ trên sơ đồ hoặc chạy `nixos-rebuild switch --rollback`. Hệ thống khôi phục toàn bộ gói, kernel và service systemd trong một bước.',
        },
        task: {
          prompt: { en: 'Roll back the NixOS system generation with `nixos-rebuild switch --rollback`.', vi: 'Khôi phục về generation ngay trước đó bằng `nixos-rebuild switch --rollback`.' },
          suggestedCmd: 'nixos-rebuild switch --rollback',
          hint: { en: 'Run `nixos-rebuild switch --rollback`.', vi: 'Chạy `nixos-rebuild switch --rollback`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'nixos-rebuild' &&
            result.action.nixSubcommand === 'rollback',
        },
      },
    ],
  },
  {
    id: 'm6-03-home-manager',
    moduleId: 6,
    order: 3,
    title: { en: 'Home Manager & Declarative Dotfiles', vi: 'Home Manager & Dotfiles Khai báo' },
    shortTitle: { en: 'Home Manager', vi: 'Home Manager' },
    commands: ['home-manager'],
    diagramKind: 'nix-generations',
    scenario: 'nix-linux-lab',
    bridgeIntro: {
      fromPrev: {
        en: '`configuration.nix` manages system-wide services and root settings. Home Manager applies the same declarative generation model to your `$HOME` dotfiles.',
        vi: '`configuration.nix` lo phần hệ thống, còn Home Manager đưa mô hình khai báo và generation vào thư mục cá nhân `$HOME`.',
      },
      realWorldWhy: {
        en: 'Your shell aliases, `neovim`, `git`, and `direnv` setup stays identical across NixOS, macOS, Ubuntu, and WSL2.',
        vi: 'Cấu hình shell, `neovim`, `git` và `direnv` của bạn đồng nhất y hệt giữa NixOS, macOS, Ubuntu và WSL2.',
      },
      concepts: ['home.nix', 'home-manager switch', 'home-manager generations', 'programs.direnv'],
    },
    steps: [
      {
        id: 'm6-03-s1',
        title: { en: 'Inspect Portable home.nix Configuration', vi: 'Đọc file home.nix đa nền tảng' },
        badge: { en: 'Dotfiles', vi: 'Dotfiles' },
        narrative: {
          en: '**Home Manager** declares `~/.zshrc`, `git`, `neovim`, and CLI tools in `home.nix` across NixOS, macOS, and Ubuntu/Arch/Fedora. Print `~/.config/home-manager/home.nix` first.',
          vi: '**Home Manager** khai báo `~/.zshrc`, `git`, `neovim` và công cụ cá nhân trong `home.nix` dùng chung trên NixOS, macOS và Ubuntu/Arch/Fedora. Hãy đọc `~/.config/home-manager/home.nix`.',
        },
        codeWalkthrough: {
          title: { en: 'Cross-OS portable user configuration in home.nix', vi: 'Cấu hình người dùng di động đa nền tảng trong home.nix' },
          language: 'nix',
          filename: '~/.config/home-manager/home.nix',
          lines: [
            { line: '{ pkgs, ... }:', note: { en: 'Home Manager module signature evaluated on Linux or macOS.', vi: 'Chữ ký module chuẩn của Home Manager trên cả Linux lẫn macOS.' } },
            { line: '  home.username = "zoo";', note: { en: 'Target user account owning managed symlinks.', vi: 'Tên user sở hữu các file symlink.' } },
            { line: '  home.homeDirectory = "/home/zoo";', note: { en: 'Base `$HOME` directory (`/Users/...` on macOS).', vi: 'Thư mục gốc `$HOME` (trên macOS là `/Users/...`).' } },
            { line: '  programs.direnv.enable = true;', note: { en: 'Configures shell hooks automatically across distros.', vi: 'Tự cấu hình hook `direnv` trên mọi distro.' }, highlight: true },
            { line: '  programs.direnv.nix-direnv.enable = true;', note: { en: 'Persists `devShell` evaluation caches.', vi: 'Lưu cache kết quả đánh giá `devShell`.' } },
            { line: '  home.packages = with pkgs; [ ripgrep fd jq devenv ];', note: { en: 'Declarative user CLI tool list.', vi: 'Danh sách công cụ cá nhân khai báo thuần.' } },
          ],
        },
        task: {
          prompt: { en: 'Read `~/.config/home-manager/home.nix` with `cat ~/.config/home-manager/home.nix`.', vi: 'Đọc `home.nix` bằng `cat ~/.config/home-manager/home.nix`.' },
          suggestedCmd: 'cat ~/.config/home-manager/home.nix',
          hint: { en: 'Run `cat ~/.config/home-manager/home.nix`.', vi: 'Chạy `cat ~/.config/home-manager/home.nix`.' },
          validate: ({ result }) => !result.error && result.output.includes('programs.direnv'),
        },
      },
      {
        id: 'm6-03-s2',
        title: { en: 'Switch to a New Home Generation', vi: 'Kích hoạt Home Generation mới' },
        badge: { en: 'Switch', vi: 'Kích hoạt' },
        narrative: {
          en: 'Build `~/.config/home-manager/home.nix`, link dotfiles into `/home/zoo`, and activate a new atomic Home Manager generation.',
          vi: 'Biên dịch `~/.config/home-manager/home.nix`, gắn symlink vào `/home/zoo` và kích hoạt generation Home Manager mới.',
        },
        task: {
          prompt: { en: 'Activate your Home Manager generation with `home-manager switch`.', vi: 'Áp dụng cấu hình cá nhân bằng `home-manager switch`.' },
          suggestedCmd: 'home-manager switch',
          hint: { en: 'Run `home-manager switch`.', vi: 'Chạy `home-manager switch`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'home-manager' &&
            result.output.includes('Activated home-manager generation'),
        },
      },
      {
        id: 'm6-03-s3',
        title: { en: 'Verify the (current) Home Generation', vi: 'Xác nhận Generation (current)' },
        badge: { en: 'Generations', vi: 'Generations' },
        narrative: {
          en: 'Home Manager versions user dotfiles just like NixOS generations. List saved generations and check which carries `(current)`.',
          vi: 'Home Manager lưu phiên bản cấu hình cá nhân giống NixOS. Liệt kê các generation và xem nhãn `(current)`.',
        },
        task: {
          prompt: { en: 'List user generations with `home-manager generations`.', vi: 'Liệt kê các Home Manager generation bằng `home-manager generations`.' },
          suggestedCmd: 'home-manager generations',
          hint: { en: 'Run `home-manager generations`.', vi: 'Chạy `home-manager generations`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'home-manager' &&
            result.output.includes('(current)'),
        },
      },
      {
        id: 'm6-03-s4',
        title: { en: 'Audit Installed Home Packages', vi: 'Kiểm tra các gói trong Home Manager' },
        badge: { en: 'Packages', vi: 'Gói cài đặt' },
        narrative: {
          en: 'Query the exact package manifest linked into your active Home Manager generation using `home-manager packages`.',
          vi: 'Kiểm tra danh sách gói đang hoạt động trong Home Manager generation hiện tại bằng `home-manager packages`.',
        },
        task: {
          prompt: { en: 'Print active Home Manager packages via `home-manager packages`.', vi: 'Liệt kê các gói đang cài bằng `home-manager packages`.' },
          suggestedCmd: 'home-manager packages',
          hint: { en: 'Run `home-manager packages`.', vi: 'Chạy `home-manager packages`.' },
          validate: ({ result }) => !result.error && result.output.includes('ripgrep'),
        },
      },
    ],
  },
  {
    id: 'm6-04-nix-macos',
    moduleId: 6,
    order: 4,
    title: { en: 'Nix on macOS (Determinate + nix-darwin)', vi: 'Nix trên macOS (Determinate + nix-darwin)' },
    shortTitle: { en: 'Nix on macOS', vi: 'Nix trên macOS' },
    commands: ['darwin-rebuild', 'nix.enable = false'],
    diagramKind: 'nix-flake',
    scenario: 'nix-macos-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'On Linux, `nixos-rebuild` manages the OS. On Apple Silicon and Intel Macs, **Determinate Nix** + **nix-darwin** bring the same flake workflow to macOS.',
        vi: 'Trên Linux có `nixos-rebuild`, còn trên macOS, **Determinate Nix** kết hợp **nix-darwin** mang quy trình Flakes tương tự lên máy Mac.',
      },
      realWorldWhy: {
        en: 'Declare Dock settings, macOS defaults, Homebrew casks, and Home Manager together so setting up a new Mac takes one `darwin-rebuild switch` command.',
        vi: 'Khai báo Dock, tùy chọn macOS, Homebrew casks và Home Manager chung một Flake để cài máy Mac mới chỉ với một lệnh.',
      },
      concepts: ['Determinate Nix', 'nix-darwin', 'darwin-rebuild switch', 'nix.enable = false'],
    },
    steps: [
      {
        id: 'm6-04-s1',
        title: { en: 'The Modern macOS Stack', vi: 'Kiến trúc chuẩn Nix trên macOS' },
        badge: { en: 'macOS', vi: 'macOS' },
        narrative: {
          en: 'Install the **Determinate Nix Installer** to mount a persistent `/nix` APFS volume with Flakes enabled. Layer **nix-darwin** on top to declare macOS `defaults`, `launchd`, and Homebrew casks.',
          vi: 'Cài **Determinate Nix Installer** để tạo phân vùng APFS `/nix` bền vững qua cập nhật macOS. Đặt **nix-darwin** bên trên để khai báo `defaults`, `launchd` và Homebrew casks.',
        },
        notice: {
          en: 'Always set `nix.enable = false;` in your `nix-darwin` config when using Determinate Nix. Otherwise both tools fight over `nix-daemon`.',
          vi: 'Bắt buộc đặt `nix.enable = false;` trong cấu hình `nix-darwin` khi dùng Determinate Nix để tránh xung đột quyền quản lý `nix-daemon`.',
        },
      },
      {
        id: 'm6-04-s2',
        title: { en: 'Inspect a macOS Darwin Flake', vi: 'Xem cấu hình Flake cho macOS' },
        badge: { en: 'Practice', vi: 'Thực hành' },
        narrative: {
          en: 'Read `/home/zoo/darwin/flake.nix` to inspect `nix-darwin`, `nix.enable = false;`, Dock defaults, and `homebrew.casks`.',
          vi: 'Đọc `/home/zoo/darwin/flake.nix` để xem cấu hình `nix-darwin`, `nix.enable = false;`, Dock và `homebrew.casks`.',
        },
        codeWalkthrough: {
          title: { en: 'macOS flake.nix with Determinate Nix', vi: 'File flake.nix trên macOS dùng Determinate Nix' },
          language: 'nix',
          filename: '~/darwin/flake.nix',
          lines: [
            { line: 'darwinConfigurations.macbook = nix-darwin.lib.darwinSystem {', note: { en: 'Standard flake output read by `darwin-rebuild switch --flake .`.', vi: 'Output chuẩn được `darwin-rebuild switch --flake .` đọc.' } },
            { line: '  modules = [ ({', note: { en: 'Inline module configuring macOS system options.', vi: 'Module nội tuyến cấu hình các tùy chọn macOS.' } },
            { line: '    nix.enable = false; # Determinate Nix manages daemon', note: { en: 'Crucial! Prevents `nix-darwin` from colliding with Determinate `nix-daemon`.', vi: 'Bắt buộc! Tránh `nix-darwin` xung đột với `nix-daemon` của Determinate.' }, highlight: true },
            { line: '    system.defaults.dock.autohide = true;', note: { en: 'Declaratively sets macOS `defaults` preferences.', vi: 'Khai báo tùy chọn macOS `defaults` bằng code.' } },
            { line: '    homebrew.casks = [ "orbstack" "ghostty" ];', note: { en: 'Still manages GUI `.app` bundles cleanly via Homebrew.', vi: 'Vẫn quản lý các app GUI `.app` gọn gàng qua Homebrew.' } },
          ],
        },
        task: {
          prompt: { en: 'Display `flake.nix` in `/home/zoo/darwin` with `cat flake.nix`.', vi: 'Đọc `flake.nix` tại `/home/zoo/darwin` bằng `cat flake.nix`.' },
          suggestedCmd: 'cat flake.nix',
          hint: { en: 'Run `cat flake.nix`.', vi: 'Chạy `cat flake.nix`.' },
          validate: ({ result }) =>
            !result.error && result.output.includes('nix.enable = false'),
        },
      },
      {
        id: 'm6-04-s3',
        title: { en: 'Switch macOS Configuration', vi: 'Áp dụng cấu hình macOS' },
        badge: { en: 'Darwin', vi: 'Darwin' },
        narrative: {
          en: 'Run `darwin-rebuild switch --flake .` to apply macOS defaults and Home Manager settings together.',
          vi: 'Chạy `darwin-rebuild switch --flake .` để áp dụng đồng thời cấu hình macOS và Home Manager.',
        },
        task: {
          prompt: { en: 'Apply the macOS configuration with `darwin-rebuild switch --flake .`.', vi: 'Kích hoạt cấu hình macOS bằng `darwin-rebuild switch --flake .`.' },
          suggestedCmd: 'darwin-rebuild switch --flake .',
          hint: { en: 'Type `darwin-rebuild switch --flake .`.', vi: 'Gõ `darwin-rebuild switch --flake .`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'darwin-rebuild',
        },
      },
    ],
  },
  {
    id: 'm6-05-nix-linux-distros',
    moduleId: 6,
    order: 5,
    title: { en: 'Nix on Ubuntu, Arch, Fedora & WSL', vi: 'Nix trên Ubuntu, Arch, Fedora & WSL' },
    shortTitle: { en: 'Linux Distros', vi: 'Ubuntu/Arch/WSL' },
    commands: ['nixGL', 'nix-ld', 'devenv'],
    diagramKind: 'nix-store',
    scenario: 'nix-linux-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'You do not have to switch away from Ubuntu, Arch, Fedora, or WSL2 to use Nix daily alongside native packages.',
        vi: 'Bạn không cần bỏ Ubuntu, Arch, Fedora hay WSL2 để tận dụng sức mạnh của Nix song song với trình quản lý gói gốc.',
      },
      realWorldWhy: {
        en: 'Understanding `nixGL`, `nix-ld`, and `devenv` solves the two classic host-library edge cases on non-NixOS Linux and replaces heavy local containers.',
        vi: 'Biết `nixGL`, `nix-ld` và `devenv` giúp bạn xử lý trơn tru driver GPU, binary tải sẵn và môi trường dev trên mọi distro.',
      },
      concepts: ['nixGL', 'nix-ld', 'NixOS-WSL', 'devenv shell'],
    },
    steps: [
      {
        id: 'm6-05-s1',
        title: { en: 'Using Nix Without Switching Your Distro', vi: 'Dùng Nix mà không cần đổi Distro' },
        badge: { en: 'Non-NixOS', vi: 'Linux khác' },
        narrative: {
          en: 'Keep Ubuntu, Debian, Arch, Fedora, or WSL2 as your host OS and install multi-user Nix plus Standalone **Home Manager**. Host `apt`, `pacman`, and `dnf` workflows remain untouched.',
          vi: 'Giữ nguyên Ubuntu, Debian, Arch, Fedora hay WSL2 làm hệ điều hành chính và cài thêm Nix cùng **Home Manager**. Các lệnh `apt`, `pacman`, `dnf` vẫn hoạt động bình thường.',
        },
      },
      {
        id: 'm6-05-s2',
        title: { en: 'Two Must-Know Fixes: nixGL & nix-ld', vi: 'Hai mảnh ghép cần biết: nixGL & nix-ld' },
        badge: { en: 'Caveats', vi: 'Lưu ý' },
        narrative: {
          en: 'Use **nixGL** to wrap Nix-built GUI apps so they read host OpenGL/Vulkan drivers. Install **nix-ld** when unpatched binaries fail with missing `/lib64/ld-linux-x86-64.so.2`.',
          vi: 'Dùng **nixGL** bọc app GUI cài từ Nix để dùng đúng driver OpenGL/Vulkan của máy chủ. Bật **nix-ld** nếu binary tải sẵn báo thiếu `/lib64/ld-linux-x86-64.so.2`.',
        },
        notice: {
          en: 'On Windows, install **NixOS-WSL** to run declarative NixOS with systemd inside WSL2.',
          vi: 'Trên Windows, dùng **NixOS-WSL** để chạy NixOS đầy đủ kèm systemd ngay trong WSL2.',
        },
      },
      {
        id: 'm6-05-s3',
        title: { en: 'Isolated Project Stack with devenv', vi: 'Môi trường dự án cô lập bằng devenv' },
        badge: { en: 'Practice', vi: 'Thực hành' },
        narrative: {
          en: 'Use **devenv** with a declarative `devenv.nix` file instead of heavyweight Docker setups for local web services. Start the project shell now.',
          vi: 'Dùng **devenv** với file `devenv.nix` gọn nhẹ để dựng môi trường dự án thay cho container nặng nề. Hãy mở shell dự án ngay.',
        },
        codeWalkthrough: {
          title: { en: 'Project devenv.nix on Ubuntu/WSL', vi: 'File devenv.nix trên Ubuntu/WSL' },
          language: 'nix',
          filename: '~/project/devenv.nix',
          lines: [
            { line: '{ pkgs, ... }:', note: { en: 'Receives pinned Nixpkgs inside your project shell.', vi: 'Nhận bộ gói Nixpkgs đã khóa cho riêng dự án.' } },
            { line: '  languages.nodejs.enable = true;', note: { en: 'Provides Node.js without touching system `apt` packages.', vi: 'Cung cấp Node.js mà không đụng vào gói `apt` của máy chủ.' } },
            { line: '  languages.python.enable = true;', note: { en: 'Adds isolated Python alongside Node.', vi: 'Thêm Python cô lập chạy song song với Node.' } },
            { line: '  services.postgres.enable = true;', note: { en: 'Declares project-local Postgres without Docker overhead.', vi: 'Khai báo Postgres cục bộ không cần chạy Docker nặng.' }, highlight: true },
          ],
        },
        task: {
          prompt: { en: 'Start the `devenv.nix` shell with `devenv shell`.', vi: 'Mở môi trường `devenv.nix` bằng `devenv shell`.' },
          suggestedCmd: 'devenv shell',
          hint: { en: 'Run `devenv shell`.', vi: 'Chạy `devenv shell`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'devenv',
        },
      },
    ],
  },
  {
    id: 'm6-05b-packaging-overlays',
    moduleId: 6,
    order: 6,
    title: { en: 'Derivations, callPackage, Overlays & Modules', vi: 'Đóng gói (nix build), callPackage & Overlays' },
    shortTitle: { en: 'Packaging & Overlays', vi: 'Đóng gói & Overlays' },
    commands: ['nix build', 'nix why-depends'],
    diagramKind: 'nix-store',
    scenario: 'nix-flake-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'So far you consumed existing packages from `nixpkgs`. Now step behind the curtain to build derivations, customize flags with overlays, and trace closure dependencies.',
        vi: 'Từ đầu tới giờ bạn dùng gói có sẵn từ `nixpkgs`. Giờ hãy tự đóng gói derivation, chỉnh sửa gói bằng overlay và truy vết phụ thuộc closure.',
      },
      realWorldWhy: {
        en: 'Packaging internal company tools with `callPackage` and debugging closure bloat with `nix why-depends` keeps builds small and reproducible.',
        vi: 'Đóng gói công cụ nội bộ bằng `callPackage` và tìm nguyên nhân phình dung lượng với `nix why-depends` là kỹ năng cốt lõi khi dùng Nix lâu dài.',
      },
      concepts: ['mkDerivation', 'callPackage', 'nix build', 'overlays', 'nix why-depends'],
    },
    steps: [
      {
        id: 'm6-05b-s1',
        title: { en: 'From mkDerivation to callPackage', vi: 'Từ mkDerivation đến callPackage' },
        badge: { en: 'Packaging', vi: 'Đóng gói' },
        narrative: {
          en: '`stdenv.mkDerivation` splits builds into 6 phases (`unpack`, `patch`, `configure`, `build`, `install`, `fixup`). Nixpkgs injects dependencies into each recipe with `pkgs.callPackage ./pkg.nix { }`.',
          vi: '`stdenv.mkDerivation` chia quy trình build thành 6 pha cố định (`unpack`, `patch`, `configure`, `build`, `install`, `fixup`). Nixpkgs truyền phụ thuộc cho công thức qua `pkgs.callPackage ./pkg.nix { }`.',
        },
        notice: {
          en: 'Study *Nix Pills* (Chapters 6–14) and *The Nix Hour* after practicing derivations and overlays.',
          vi: 'Hãy đọc *Nix Pills* (chương 6–14) và xem *The Nix Hour* ở giai đoạn này để hiểu sâu cơ chế bên dưới.',
        },
        codeWalkthrough: {
          title: { en: 'Standard callPackage derivation recipe', vi: 'Công thức derivation chuẩn dùng callPackage' },
          language: 'nix',
          filename: 'pkg.nix',
          lines: [
            { line: '{ lib, stdenv, fetchFromGitHub }:', note: { en: 'Arguments auto-injected by `pkgs.callPackage ./pkg.nix { }`.', vi: 'Các tham số được `pkgs.callPackage ./pkg.nix { }` tự truyền vào.' }, highlight: true },
            { line: 'stdenv.mkDerivation {', note: { en: 'Runs the standard 6-phase sandboxed builder.', vi: 'Chạy bộ biên dịch chuẩn gồm 6 pha trong sandbox.' } },
            { line: '  pname = "zoo-tool"; version = "1.0.0";', note: { en: 'Package name & version baked into `/nix/store/<hash>-zoo-tool-1.0.0`.', vi: 'Tên và phiên bản gắn vào đường dẫn `/nix/store`.' } },
            { line: '}', note: { en: 'Patch attributes later with `.overrideAttrs` or overlays.', vi: 'Có thể chỉnh sửa sau bằng `.overrideAttrs` hoặc overlay.' } },
          ],
        },
      },
      {
        id: 'm6-05b-s2',
        title: { en: 'Build & Inspect ./result Symlink', vi: 'Biên dịch & kiểm tra symlink ./result' },
        badge: { en: 'Build', vi: 'Biên dịch' },
        narrative: {
          en: '`nix build` compiles the derivation inside a sandbox into a new `store path`. Nix then creates a `./result` symlink in your current directory.',
          vi: '`nix build` biên dịch derivation trong sandbox vào một `store path` mới. Sau đó Nix tạo symlink `./result` ngay trong thư mục hiện tại.',
        },
        task: {
          prompt: { en: 'Build the default flake package with `nix build`.', vi: 'Biên dịch gói mặc định của Flake bằng `nix build`.' },
          suggestedCmd: 'nix build',
          hint: { en: 'Run `nix build`.', vi: 'Chạy `nix build`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'nix-store' && result.output.includes('./result ->'),
        },
      },
      {
        id: 'm6-05b-s3',
        title: { en: 'Overlays, Modules & Bloat Debugging', vi: 'Overlays, Module tự viết & Gỡ phình dung lượng' },
        badge: { en: 'Debugging', vi: 'Gỡ lỗi' },
        narrative: {
          en: 'Use `.override` to swap inputs, `.overrideAttrs` to patch build flags, and **Overlays** to modify `pkgs` globally. Run `nix why-depends` to inspect which closure chain pulls in a heavy dependency.',
          vi: 'Dùng `.override` để đổi tham số hàm, `.overrideAttrs` để sửa cờ biên dịch, và **Overlays** để ghi đè trên toàn `pkgs`. Chạy `nix why-depends` để truy vết mắt xích làm phình `closure`.',
        },
        task: {
          prompt: { en: 'Trace why `git` depends on `glibc` with `nix why-depends nixpkgs#git nixpkgs#glibc`.', vi: 'Truy vết lý do `git` phụ thuộc `glibc` bằng `nix why-depends nixpkgs#git nixpkgs#glibc`.' },
          suggestedCmd: 'nix why-depends nixpkgs#git nixpkgs#glibc',
          hint: { en: 'Run `nix why-depends nixpkgs#git nixpkgs#glibc`.', vi: 'Chạy `nix why-depends nixpkgs#git nixpkgs#glibc`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'nix-store' && result.output.includes('glibc'),
        },
      },
    ],
  },
  {
    id: 'm6-06-production-nix',
    moduleId: 6,
    order: 7,
    title: { en: 'Advanced Ecosystem (flake-parts, disko, sops, Lix)', vi: 'Hệ sinh thái nâng cao (disko, sops-nix, Lix)' },
    shortTitle: { en: 'Pro Ecosystem', vi: 'Hệ sinh thái Pro' },
    commands: ['flake-parts', 'disko', 'sops-nix'],
    diagramKind: 'nix-flake',
    scenario: 'nixos-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Once single-host builds and custom packages feel natural, production fleets add modular flakes, declarative partitioning, and encrypted secrets.',
        vi: 'Khi đã quen đóng gói và cấu hình từng máy, hệ thống production dùng thêm module hóa Flake, phân vùng ổ cứng khai báo và quản lý secrets mã hóa.',
      },
      realWorldWhy: {
        en: 'Tools like `flake-parts`, `disko`, and `sops-nix` let you provision bare-metal servers end-to-end straight from one audited Git repo.',
        vi: 'Các công cụ như `flake-parts`, `disko` và `sops-nix` giúp cài đặt server trần từ đầu tới cuối chỉ từ một repo Git an toàn.',
      },
      concepts: ['flake-parts', 'disko', 'sops-nix', 'Cachix', 'Lix'],
    },
    steps: [
      {
        id: 'm6-06-s1',
        title: { en: 'Modular Flakes & Bare-Metal Storage', vi: 'Module hóa Flake & Phân vùng ổ cứng' },
        badge: { en: 'Architecture', vi: 'Kiến trúc' },
        narrative: {
          en: '**flake-parts** structures large multi-host flakes with NixOS modules. **Disko** declares GPT partitions, Btrfs/ZFS layouts, and LUKS encryption directly in Nix code.',
          vi: '**flake-parts** tổ chức Flake đa máy theo cấu trúc module chuẩn NixOS. **Disko** khai báo phân vùng GPT, Btrfs/ZFS và mã hóa LUKS ngay bằng code Nix.',
        },
        codeWalkthrough: {
          title: { en: 'Declarative disk layout with disko.nix', vi: 'Khai báo phân vùng ổ đĩa bằng disko.nix' },
          language: 'nix',
          filename: '~/infra/disko.nix',
          lines: [
            { line: '{', note: { en: 'Top-level Disko device configuration.', vi: 'Cấu hình thiết bị Disko cấp cao nhất.' } },
            { line: '  disko.devices.disk.main = {', note: { en: 'Targets the primary NVMe drive declaratively.', vi: 'Khai báo ổ cứng NVMe chính dạng code.' } },
            { line: '    device = "/dev/nvme0n1"; type = "disk";', note: { en: 'Physical block device path for bare-metal installs.', vi: 'Đường dẫn ổ đĩa vật lý khi cài server.' } },
            { line: '    content = { type = "gpt"; partitions = { ESP = { size = "512M"; }; root = { size = "100%"; }; }; };', note: { en: 'Creates EFI boot and root partitions reproducibly.', vi: 'Tạo phân vùng khởi động EFI và phân vùng root tự động.' }, highlight: true },
            { line: '  };', note: { en: 'End of `disk.main` block.', vi: 'Kết thúc khai báo `disk.main`.' } },
            { line: '}', note: { en: 'Applies automatically during `nixos-anywhere` provisioning.', vi: 'Tự động áp dụng khi cài máy từ xa bằng `nixos-anywhere`.' } },
          ],
        },
      },
      {
        id: 'm6-06-s2',
        title: { en: 'Secrets, Impermanence, Caching & Lix', vi: 'Bảo mật Secrets, Impermanence, Cache & Lix' },
        badge: { en: 'Ecosystem', vi: 'Hệ sinh thái' },
        narrative: {
          en: '**sops-nix** and **agenix** decrypt Git-committed secrets with host keys during activation. **Impermanence** clears `/` at boot while **Cachix** shares binary caches and **Lix** provides a community Nix engine.',
          vi: '**sops-nix** và **agenix** giải mã bí mật trong Git lúc kích hoạt hệ thống. **Impermanence** xóa `/` khi khởi động lại, **Cachix** chia sẻ binary cache, còn **Lix** là engine Nix từ cộng đồng.',
        },
        notice: {
          en: 'Add advanced modules only when your workflow needs them. Ask **AI Tutor** with `/tech-me` to evaluate trade-offs first.',
          vi: 'Chỉ thêm các công cụ nâng cao khi thực sự cần thiết. Hãy hỏi **AI Tutor** kèm `/tech-me` để cân nhắc đánh đổi trước.',
        },
      },
      {
        id: 'm6-06-s3',
        title: { en: 'Verify Flake Readiness', vi: 'Kiểm tra sức khỏe Flake hệ thống' },
        badge: { en: 'Practice', vi: 'Thực hành' },
        narrative: {
          en: 'Run `nix flake check` before deploying a configuration to validate schemas and evaluations.',
          vi: 'Chạy `nix flake check` trước khi triển khai cấu hình để kiểm tra lỗi đánh giá và schema.',
        },
        task: {
          prompt: { en: 'Validate all flake outputs with `nix flake check`.', vi: 'Kiểm tra toàn bộ output của Flake bằng `nix flake check`.' },
          suggestedCmd: 'nix flake check',
          hint: { en: 'Run `nix flake check`.', vi: 'Chạy `nix flake check`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'nix-flake' &&
            result.action.nixSubcommand === 'check',
        },
      },
    ],
  },
  {
    id: 'm6-07-determinate-darwin-fix',
    moduleId: 6,
    order: 8,
    title: { en: 'Debugging macOS: Determinate vs nix-darwin', vi: 'Gỡ lỗi macOS: Determinate Nix vs nix-darwin' },
    shortTitle: { en: 'Darwin Debug Fix', vi: 'Sửa lỗi Darwin' },
    commands: ['cd', 'darwin-rebuild', 'sed -i'],
    diagramKind: 'nix-flake',
    scenario: 'nix-module-debug-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'You learned the clean macOS setup in Lesson 4 (`nix.enable = false;`). Now troubleshoot a broken `darwin-broken` repository that forgot that setting.',
        vi: 'Ở Bài 4 bạn đã biết cần `nix.enable = false;` trên macOS. Giờ hãy thực chiến sửa lỗi một repo `darwin-broken` bị xung đột daemon.',
      },
      realWorldWhy: {
        en: 'This daemon conflict is the #1 macOS `nix-darwin` error after installing Determinate Nix — knowing how to read and patch it saves hours.',
        vi: 'Xung đột daemon này là lỗi phổ biến nhất trên macOS khi cài Determinate Nix cùng `nix-darwin` — biết cách đọc lỗi và vá nhanh giúp tiết kiệm rất nhiều thời gian.',
      },
      concepts: ['Determinate Nix', 'nix.enable = false', 'darwin-rebuild switch', 'sed -i'],
    },
    steps: [
      {
        id: 'm6-07-s1',
        title: { en: 'Enter the Broken Darwin Repo', vi: 'Đi vào thư mục Darwin bị lỗi' },
        badge: { en: 'Navigate', vi: 'Điều hướng' },
        narrative: {
          en: 'You are currently in `/home/zoo/infra`. Switch into `~/darwin-broken`, where someone created a new `nix-darwin` flake.',
          vi: 'Bạn đang ở `/home/zoo/infra`. Hãy chuyển vào `~/darwin-broken`, nơi có một flake `nix-darwin` vừa được tạo.',
        },
        task: {
          prompt: { en: 'Change directory into `~/darwin-broken` with `cd ~/darwin-broken`.', vi: 'Di chuyển vào `~/darwin-broken` bằng `cd ~/darwin-broken`.' },
          suggestedCmd: 'cd ~/darwin-broken',
          hint: { en: 'Run `cd ~/darwin-broken`.', vi: 'Chạy `cd ~/darwin-broken`.' },
          validate: ({ result }) => !result.error && result.nextState.cwd === '/home/zoo/darwin-broken',
        },
      },
      {
        id: 'm6-07-s2',
        title: { en: 'Reproduce the Determinate Daemon Conflict', vi: 'Tái hiện lỗi xung đột Determinate Daemon' },
        badge: { en: 'Fix Bug', vi: 'Sửa lỗi' },
        narrative: {
          en: 'Inspect the walkthrough for `darwinConfigurations.macbook`, then run `darwin-rebuild switch` to trigger the daemon conflict error.',
          vi: 'Xem giải thích cấu hình `darwinConfigurations.macbook`, rồi chạy `darwin-rebuild switch` để tái hiện thông báo lỗi xung đột daemon.',
        },
        codeWalkthrough: {
          title: { en: 'Broken darwinConfigurations.macbook in flake.nix', vi: 'Cấu hình lỗi darwinConfigurations.macbook trong flake.nix' },
          language: 'nix',
          filename: '~/darwin-broken/flake.nix',
          lines: [
            { line: '{', note: { en: 'Top-level macOS flake.', vi: 'Flake macOS cấp cao nhất.' } },
            { line: '  outputs = { nix-darwin, ... }: {', note: { en: 'Builds `darwinConfigurations.macbook`.', vi: 'Xây dựng cấu hình `darwinConfigurations.macbook`.' } },
            { line: '    darwinConfigurations.macbook = nix-darwin.lib.darwinSystem {', note: { en: 'Target macOS host profile.', vi: 'Cấu hình máy Mac mục tiêu.' } },
            { line: '      modules = [ ({', note: { en: 'Inline macOS system module.', vi: 'Module hệ thống macOS nội tuyến.' } },
            { line: '        nix.enable = true;', note: { en: 'BUG: Fights Determinate Nix over `nix-daemon`! Must be `false`.', vi: 'LỖI: Đụng độ `nix-daemon` với Determinate Nix! Phải đổi thành `false`.' }, highlight: true },
            { line: '        system.defaults.dock.autohide = true;', note: { en: 'Valid macOS Dock preference.', vi: 'Tùy chọn Dock hợp lệ của macOS.' } },
            { line: '      }) ];', note: { en: 'End of module list.', vi: 'Kết thúc danh sách module.' } },
            { line: '    };', note: { en: 'End of `darwinConfigurations.macbook`.', vi: 'Kết thúc `darwinConfigurations.macbook`.' } },
          ],
        },
        task: {
          prompt: { en: 'Run `darwin-rebuild switch` to diagnose the conflict.', vi: 'Chạy `darwin-rebuild switch` để xem lỗi xung đột.' },
          suggestedCmd: 'darwin-rebuild switch',
          hint: { en: 'Run `darwin-rebuild switch`.', vi: 'Chạy `darwin-rebuild switch`.' },
          challengeKind: 'fix-bug',
          symptom: {
            en: 'Determinate Nix manages `nix-daemon` and `/etc/nix/nix.conf` on macOS, so `nix-darwin` fails when `nix.enable = true;` tries to take over.',
            vi: 'Determinate Nix đã quản lý `nix-daemon` và `/etc/nix/nix.conf` trên macOS, nên `nix-darwin` báo lỗi khi `nix.enable = true;` tìm cách ghi đè.',
          },
          validate: ({ result }) => Boolean(result.error && result.error.includes('nix.enable = false')),
        },
      },
      {
        id: 'm6-07-s3',
        title: { en: 'Patch nix.enable = false with sed -i', vi: 'Sửa nix.enable = false bằng sed -i' },
        badge: { en: 'Patch', vi: 'Vá cấu hình' },
        narrative: {
          en: 'Hand control of `nix-daemon` back to Determinate Nix by replacing `nix.enable = true;` with `nix.enable = false;` in `flake.nix`.',
          vi: 'Trả quyền quản lý `nix-daemon` cho Determinate Nix bằng cách đổi `nix.enable = true;` thành `nix.enable = false;` trong `flake.nix`.',
        },
        task: {
          prompt: {
            en: "Patch `flake.nix` using `sed -i 's/nix.enable = true;/nix.enable = false;/' flake.nix`.",
            vi: "Sửa `flake.nix` bằng `sed -i 's/nix.enable = true;/nix.enable = false;/' flake.nix`.",
          },
          suggestedCmd: "sed -i 's/nix.enable = true;/nix.enable = false;/' flake.nix",
          hint: {
            en: "Run `sed -i 's/nix.enable = true;/nix.enable = false;/' flake.nix`.",
            vi: "Chạy `sed -i 's/nix.enable = true;/nix.enable = false;/' flake.nix`.",
          },
          validate: ({ result }) =>
            !result.error &&
            (getNode(result.nextState.root, '/home/zoo/darwin-broken/flake.nix')?.content?.includes('nix.enable = false;') ?? false),
        },
      },
      {
        id: 'm6-07-s4',
        title: { en: 'Rebuild & Activate macOS Generation', vi: 'Biên dịch & Kích hoạt Generation macOS' },
        badge: { en: 'Verify', vi: 'Xác minh' },
        narrative: {
          en: 'With `nix.enable = false;` in place, run `darwin-rebuild switch` again to verify `launchd` and macOS defaults apply cleanly.',
          vi: 'Sau khi đặt `nix.enable = false;`, chạy lại `darwin-rebuild switch` để xác nhận dịch vụ `launchd` và tùy chọn macOS được kích hoạt thành công.',
        },
        task: {
          prompt: { en: 'Activate the fixed macOS configuration with `darwin-rebuild switch`.', vi: 'Kích hoạt cấu hình macOS đã sửa bằng `darwin-rebuild switch`.' },
          suggestedCmd: 'darwin-rebuild switch',
          hint: { en: 'Run `darwin-rebuild switch`.', vi: 'Chạy `darwin-rebuild switch`.' },
          validate: ({ result }) => !result.error && result.output.includes('Created Generation'),
        },
      },
    ],
  },
  {
    id: 'm6-09-nh-workflow-cleanup',
    moduleId: 6,
    order: 9,
    title: { en: 'Modern Daily Workflow with nh (os, home & clean)', vi: 'Quy trình hiện đại với nh (os, home & clean)' },
    shortTitle: { en: 'Daily Workflow (nh)', vi: 'Quy trình nh' },
    commands: ['nh'],
    diagramKind: 'nix-generations',
    scenario: 'nixos-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'You know `nixos-rebuild`, `home-manager`, and `nix-collect-garbage`. In daily practice, **`nh`** wraps all three with cleaner output and automatic diff previews.',
        vi: 'Bạn đã thành thạo `nixos-rebuild`, `home-manager` và `nix-collect-garbage`. Ngoài thực tế, công cụ **`nh`** gom cả ba lại với giao diện gọn đẹp và tự hiển thị diff.',
      },
      realWorldWhy: {
        en: '`nh os switch`, `nh home switch`, and `nh clean all` form the ergonomics standard across modern NixOS and Home Manager setups.',
        vi: '`nh os switch`, `nh home switch` và `nh clean all` là bộ lệnh chuẩn mượt mà nhất cho quy trình dùng NixOS và Home Manager hằng ngày.',
      },
      concepts: ['nh os switch', 'nh home switch', 'nh clean all'],
    },
    steps: [
      {
        id: 'm6-09-s1',
        title: { en: 'Switch NixOS with nh os switch', vi: 'Chuyển hệ thống với nh os switch' },
        badge: { en: 'nh os', vi: 'nh os' },
        narrative: {
          en: '`nh os switch` replaces long `sudo nixos-rebuild switch --flake ...` invocations, automatically computing package diffs (`nvd`) and activating the new OS generation.',
          vi: '`nh os switch` thay thế cho chuỗi lệnh dài `sudo nixos-rebuild switch --flake ...`, tự động so sánh diff các gói và kích hoạt generation hệ điều hành mới.',
        },
        task: {
          prompt: { en: 'Build and switch NixOS using `nh os switch`.', vi: 'Biên dịch và kích hoạt NixOS bằng `nh os switch`.' },
          suggestedCmd: 'nh os switch',
          hint: { en: 'Run `nh os switch`.', vi: 'Chạy `nh os switch`.' },
          validate: ({ result }) => !result.error && result.output.includes('Created Generation'),
        },
      },
      {
        id: 'm6-09-s2',
        title: { en: 'Switch User Config with nh home switch', vi: 'Cập nhật cấu hình User với nh home switch' },
        badge: { en: 'nh home', vi: 'nh home' },
        narrative: {
          en: 'Next, update your Home Manager generation using the unified `nh` CLI instead of invoking `home-manager switch` separately.',
          vi: 'Tiếp theo, cập nhật Home Manager generation bằng cùng một công cụ `nh` thay cho `home-manager switch`.',
        },
        task: {
          prompt: { en: 'Activate your Home Manager config with `nh home switch`.', vi: 'Kích hoạt cấu hình Home Manager bằng `nh home switch`.' },
          suggestedCmd: 'nh home switch',
          hint: { en: 'Run `nh home switch`.', vi: 'Chạy `nh home switch`.' },
          validate: ({ result }) => !result.error && result.output.includes('Activated home-manager'),
        },
      },
      {
        id: 'm6-09-s3',
        title: { en: 'Prune Generations & Store with nh clean all', vi: 'Dọn dẹp toàn bộ với nh clean all' },
        badge: { en: 'nh clean', vi: 'nh clean' },
        narrative: {
          en: 'Finish your maintenance cycle with `nh clean all` to prune old system/profile generations and run `/nix/store` garbage collection cleanly.',
          vi: 'Khép lại chu trình bảo trì bằng `nh clean all` để dọn các generation cũ và thu hồi không gian `/nix/store` thừa.',
        },
        task: {
          prompt: { en: 'Clean old generations and unreferenced store paths with `nh clean all`.', vi: 'Xóa generation cũ và thu gom rác `/nix/store` bằng `nh clean all`.' },
          suggestedCmd: 'nh clean all',
          hint: { en: 'Run `nh clean all`.', vi: 'Chạy `nh clean all`.' },
          validate: ({ result }) => !result.error && result.output.includes('store paths deleted'),
        },
      },
    ],
  },
];

export const QUIZ_6: QuizDef = {
  id: 'quiz-6',
  moduleId: 6,
  title: { en: 'Quiz 6: NixOS, macOS & Linux Distros', vi: 'Kiểm tra 6: NixOS, macOS & Distros' },
  description: {
    en: 'Test your knowledge of NixOS atomic rollbacks, Home Manager, macOS nix-darwin + Determinate Nix, non-NixOS Linux caveats, and ecosystem tooling.',
    vi: 'Kiểm tra kiến thức về rollback trên NixOS, Home Manager, nix-darwin trên macOS, lưu ý trên Ubuntu/Arch/Fedora và công cụ hệ sinh thái.',
  },
  questions: [
    {
      id: 'q6-1',
      kind: 'input',
      prompt: {
        en: 'Which command builds and activates a new permanent generation on NixOS?',
        vi: 'Lệnh nào biên dịch và kích hoạt một generation hệ điều hành mới lâu dài trên NixOS?',
      },
      placeholder: 'nixos-rebuild ...',
      acceptedPatterns: ['^nixos-rebuild\\s+switch\\s*$'],
      exampleAnswer: 'nixos-rebuild switch',
      explanation: {
        en: '`nixos-rebuild switch` builds the system closure, writes a boot menu entry, and activates systemd units atomically.',
        vi: '`nixos-rebuild switch` tạo generation mới, ghi vào menu khởi động và kích hoạt dịch vụ systemd nguyên tử.',
      },
    },
    {
      id: 'q6-2',
      kind: 'choice',
      prompt: {
        en: 'When pairing Determinate Nix with `nix-darwin` on macOS, what option prevents daemon/config conflicts?',
        vi: 'Khi dùng Determinate Nix cùng `nix-darwin` trên macOS, tùy chọn nào giúp tránh xung đột daemon và `nix.conf`?',
      },
      options: [
        { en: 'nix.enable = false;', vi: 'nix.enable = false;' },
        { en: 'services.openssh.enable = false;', vi: 'services.openssh.enable = false;' },
        { en: 'rm -rf /nix', vi: 'rm -rf /nix' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Setting `nix.enable = false;` lets Determinate Nix manage `/etc/nix/nix.conf` and `nix-daemon` while `nix-darwin` manages macOS defaults and packages.',
        vi: 'Đặt `nix.enable = false;` để Determinate Nix quản lý daemon và `nix.conf`, còn `nix-darwin` tập trung cấu hình macOS và app.',
      },
    },
    {
      id: 'q6-3',
      kind: 'choice',
      prompt: {
        en: 'On Ubuntu, Arch, or Fedora, what wraps Nix-installed GUI apps so OpenGL/Vulkan works with host GPU drivers?',
        vi: 'Trên Ubuntu, Arch hoặc Fedora, công cụ nào bọc app GUI cài qua Nix để dùng đúng driver OpenGL/Vulkan của máy chủ?',
      },
      options: [
        { en: 'nixGL', vi: 'nixGL' },
        { en: 'lpr -P laser', vi: 'lpr -P laser' },
        { en: 'disko', vi: 'disko' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Because `/usr/lib` GPU drivers live outside `/nix/store`, `nixGL` injects the host OpenGL/Vulkan driver paths cleanly at launch.',
        vi: 'Do driver GPU nằm ở `/usr/lib` của distro chủ, `nixGL` nối đúng đường dẫn thư viện đồ họa lúc chạy ứng dụng.',
      },
    },
    {
      id: 'q6-4',
      kind: 'choice',
      prompt: {
        en: 'Why do people pair `nix-ld` with Nix on Arch, Ubuntu, or NixOS?',
        vi: 'Vì sao người dùng thường bật `nix-ld` khi dùng Nix trên Arch, Ubuntu hoặc NixOS?',
      },
      options: [
        { en: 'To let unpatched precompiled binaries (e.g. VS Code servers, cargo/npm binaries) find a dynamic linker', vi: 'Giúp các binary biên dịch sẵn (như VS Code server, tool tải qua npm/cargo) tìm thấy dynamic linker' },
        { en: 'To encrypt SSH keys inside Git repositories', vi: 'Để mã hóa khóa SSH trong kho Git' },
        { en: 'To format Btrfs partitions automatically', vi: 'Để tự động chia phân vùng Btrfs' },
      ],
      correctIndex: 0,
      explanation: {
        en: '`nix-ld` provides a compatibility dynamic linker shim so unpatched Linux ELF binaries execute cleanly.',
        vi: '`nix-ld` tạo cầu nối dynamic linker tương thích để các file ELF chưa patch vẫn chạy mượt mà.',
      },
    },
    {
      id: 'q6-5',
      kind: 'input',
      prompt: {
        en: 'Type the command to apply your user dotfiles and packages managed by Home Manager.',
        vi: 'Gõ lệnh để áp dụng cấu hình dotfiles và gói cá nhân do Home Manager quản lý.',
      },
      placeholder: 'home-manager ...',
      acceptedPatterns: ['^home-manager\\s+switch(\\s+--flake\\s+\\.)?\\s*$'],
      exampleAnswer: 'home-manager switch',
      explanation: {
        en: '`home-manager switch` builds your user generation and links managed dotfiles into `$HOME`.',
        vi: '`home-manager switch` biên dịch generation cá nhân và tạo symlink cho các dotfiles vào `$HOME`.',
      },
    },
    {
      id: 'q6-6',
      kind: 'choice',
      prompt: {
        en: 'Which tool encrypts secrets so you can commit your NixOS/Home Manager repo safely to public Git?',
        vi: 'Công cụ nào mã hóa secrets để bạn yên tâm đẩy repo NixOS/Home Manager lên Git công khai?',
      },
      options: [
        { en: 'sops-nix (or agenix)', vi: 'sops-nix (hoặc agenix)' },
        { en: 'nix-collect-garbage', vi: 'nix-collect-garbage' },
        { en: 'finger', vi: 'finger' },
      ],
      correctIndex: 0,
      explanation: {
        en: '`sops-nix` and `agenix` keep secrets encrypted in Git and decrypt them with host SSH or age keys during activation.',
        vi: '`sops-nix` và `agenix` lưu secrets ở dạng mã hóa trong Git và chỉ giải mã bằng khóa SSH/age lúc kích hoạt máy.',
      },
    },
    {
      id: 'q6-7',
      kind: 'input',
      prompt: {
        en: 'Which Home Manager command lists your past user configuration generations and marks the active one with `(current)`?',
        vi: 'Lệnh Home Manager nào liệt kê các generation cấu hình cá nhân trước đây và đánh dấu bản đang chạy bằng `(current)`?',
      },
      placeholder: 'home-manager ...',
      acceptedPatterns: ['^home-manager\\s+generations\\s*$'],
      exampleAnswer: 'home-manager generations',
      explanation: {
        en: '`home-manager generations` prints every saved user generation with timestamps and highlights the active symlink with `(current)`.',
        vi: '`home-manager generations` liệt kê các generation cá nhân kèm mốc thời gian và đánh dấu bản đang kích hoạt bằng `(current)`.',
      },
    },
    {
      id: 'q6-8',
      kind: 'choice',
      prompt: {
        en: 'How does the `nh` helper simplify daily NixOS and Home Manager workflows?',
        vi: 'Công cụ `nh` đơn giản hóa quy trình NixOS và Home Manager hằng ngày như thế nào?',
      },
      options: [
        {
          en: '`nh os switch`, `nh home switch`, and `nh clean all` wrap OS rebuilds, Home Manager switches, and `nix-collect-garbage -d` in one unified CLI',
          vi: '`nh os switch`, `nh home switch` và `nh clean all` gom thao tác rebuild hệ thống, Home Manager và dọn rác GC vào một CLI thống nhất',
        },
        {
          en: '`nh` converts `/nix/store` into a mutable `/usr/local/bin` folder',
          vi: '`nh` chuyển `/nix/store` thành thư mục `/usr/local/bin` có thể ghi đè trực tiếp',
        },
        {
          en: '`nh` forces `nix.enable = true;` on macOS Determinate Nix setups',
          vi: '`nh` ép buộc bật `nix.enable = true;` trên máy macOS cài Determinate Nix',
        },
      ],
      correctIndex: 0,
      explanation: {
        en: '`nh` provides ergonomic `os`, `home`, and `clean` subcommands with clearer build output and generational cleanup.',
        vi: '`nh` cung cấp các lệnh con `os`, `home` và `clean` gọn gàng, hiển thị diff rõ ràng và dọn generation tiện lợi.',
      },
    },
  ],
};
