import type { BilingualText, DiagramKind, ModuleId, ModuleMeta } from './types';

export interface LessonMeta {
  id: string;
  moduleId: ModuleId;
  order: number;
  title: BilingualText;
  shortTitle: BilingualText;
  commands: string[];
  diagramKind: DiagramKind;
}

export interface QuizMeta {
  id: string;
  moduleId: ModuleId;
  title: BilingualText;
}

export const MODULES: ModuleMeta[] = [
  {
    id: 1,
    track: 'linux',
    code: '01',
    title: { en: 'What Is Linux, FHS & Basics', vi: 'Bản chất Linux, FHS & Cơ bản' },
    subtitle: {
      en: 'What Linux is (Kernel/Distro/Shell), real FHS (/etc, /proc, /dev), directory tree, listing, reading, creating, moving, and navigating.',
      vi: 'Linux là gì (Kernel/Distro/Shell), bản đồ FHS thật (/etc, /proc, /dev), liệt kê, xem file, tạo/di chuyển và điều hướng.',
    },
    lessonIds: [
      'm1-00a-what-is-linux',
      'm1-00b-linux-fhs-map',
      'm1-01-intro',
      'm1-02-directory-structure',
      'm1-03-ls',
      'm1-04-more',
      'm1-05-mkdir',
      'm1-06-mv',
      'm1-07-cd',
      'm1-08-pwd',
    ],
    quizId: 'quiz-1',
  },
  {
    id: 2,
    track: 'linux',
    code: '02',
    title: { en: 'Files, Permissions & Wildcards', vi: 'Tập tin, Phân quyền & Ký tự đại diện' },
    subtitle: {
      en: 'Pathnames, copying, deleting safely, rwx security bits, wildcards, and groups.',
      vi: 'Đường dẫn, sao chép, xóa an toàn, quyền rwx, ký tự đại diện và nhóm.',
    },
    lessonIds: [
      'm2-01-pathnames',
      'm2-02-cp',
      'm2-03-rm',
      'm2-04-rmdir',
      'm2-05-file-security',
      'm2-06-chmod',
      'm2-07-wildcards',
      'm2-08-groups',
    ],
    quizId: 'quiz-2',
  },
  {
    id: 3,
    track: 'linux',
    code: '03',
    title: { en: 'Users, Search, I/O Streams & Spoolers', vi: 'Người dùng, Tìm kiếm, Luồng I/O & Hàng đợi' },
    subtitle: {
      en: 'Home shortcuts, man pages, UID 0 / id / getent, find, cat, stdin/stdout/stderr (0/1/2 & 2>&1), and print spoolers.',
      vi: 'Thư mục nhà, man pages, tài khoản & root (id/getent), find, cat, 3 luồng I/O (2>/dev/null & 2>&1) và hàng đợi in.',
    },
    lessonIds: [
      'm3-01-home-dirs',
      'm3-02-man',
      'm3-03-users-identity',
      'm3-04-find',
      'm3-05-cat',
      'm3-06-redirect',
      'm3-06b-io-streams-fd',
      'm3-07-print-queues-legacy',
    ],
    quizId: 'quiz-3',
  },
  {
    id: 4,
    track: 'linux',
    code: '04',
    title: { en: 'Trees, Processes & Pipes', vi: 'Cây thư mục, Tiến trình & Đường ống' },
    subtitle: {
      en: 'Recursive tree ops, disk usage, process monitoring, pipes, grep, and kill signals.',
      vi: 'Thao tác đệ quy, dung lượng đĩa, tiến trình, ống dẫn pipe, grep và kill.',
    },
    lessonIds: [
      'm4-01-cp-r',
      'm4-02-df',
      'm4-03-rm-r',
      'm4-04-ps',
      'm4-05-pipe',
      'm4-06-grep',
      'm4-07-kill',
    ],
    quizId: 'quiz-4',
  },
  {
    id: 7,
    track: 'linux',
    code: '04B',
    title: { en: 'Boot, Packages, Networking & SRE Debugging', vi: 'Boot, Quản lý gói, Mạng & Gỡ lỗi SRE' },
    subtitle: {
      en: 'Text pipelines (sed/awk/jq), tar/du, boot (PID 1) & apt/ldd .so libs, systemd, IP/Port/DNS foundations, ss/curl/dig, SSH & incident recovery.',
      vi: 'Đường ống text (sed/awk/jq), tar/du, boot (PID 1) & apt/.so, systemd, nền tảng IP/Port/DNS, mạng ss/curl/dig, SSH & sửa lỗi server.',
    },
    lessonIds: [
      'm7-01-text-pipelines',
      'm7-02-sed-awk-jq',
      'm7-03-archives-env',
      'm7-03b-boot-packages-libs',
      'm7-04-systemd-journalctl',
      'm7-04b-networking-fundamentals',
      'm7-05-networking-http',
      'm7-06-ssh-cron',
      'm7-07-incident-lab',
    ],
    quizId: 'quiz-7',
  },
  {
    id: 8,
    track: 'linux',
    code: '04C',
    title: { en: 'Bash Scripting, Editors, Storage & Firewalls', vi: 'Bash Scripting, Soạn thảo, Lưu trữ & Tường lửa' },
    subtitle: {
      en: 'Bash fundamentals & nano/vim editors, ShellCheck quoting, xargs, sudo/chown/lsblk, inodes (df -i), lsof port triage, ufw/nft & OOM triage.',
      vi: 'Nhập môn Bash & nano/vim, ShellCheck, xargs, sudo/chown/lsblk, cạn inode (df -i), xung đột cổng lsof, tường lửa ufw/nft & OOM Killer.',
    },
    lessonIds: [
      'm8-00-bash-basics-editors',
      'm8-01-safe-bash-shellcheck',
      'm8-02-sudo-chown-lsblk',
      'm8-03-inode-exhaustion',
      'm8-04-port-conflict-triage',
      'm8-05-firewall-ufw-nft',
      'm8-06-oom-incident-triage',
    ],
    quizId: 'quiz-8',
  },
  {
    id: 9,
    track: 'linux',
    code: '04D',
    title: { en: 'Kernel Internals, Namespaces & USE Performance', vi: 'Nhân Linux, Namespaces & Hiệu năng USE' },
    subtitle: {
      en: 'Kernel routing (ip route/netns), Linux namespaces (lsns/unshare), 60s USE Method (uptime/vmstat/iostat), dmesg & syscall debugging (strace).',
      vi: 'Định tuyến & netns, Linux namespaces tạo nên container (lsns/unshare), USE Method 60s (uptime/vmstat/iostat), dmesg & truy vết syscall strace.',
    },
    lessonIds: [
      'm9-01-routing-netns',
      'm9-02-namespaces-containers',
      'm9-03-use-method-60s',
      'm9-04-kernel-ring-dmesg',
      'm9-05-strace-missing-config',
    ],
    quizId: 'quiz-9',
  },
  {
    id: 5,
    track: 'nix',
    code: '05',
    title: { en: 'What Is Nix, Config Language, Store & Flakes', vi: 'Bản chất Nix, Ngôn ngữ Cấu hình, Store & Flakes' },
    subtitle: {
      en: 'What Nix is (3 meanings + declarative), /nix/store, full Nix config programming language (types, lambdas/{pkgs,...}:, rec/operators, laziness→derivation in Rust WASM), Flakes, direnv/devenv & GC.',
      vi: 'Nix là gì (3 tầng nghĩa), /nix/store, trọn bộ ngôn ngữ lập trình cấu hình Nix (chạy thật trên Rust WASM), Flakes, direnv/devenv & GC.',
    },
    lessonIds: [
      'm5-00a-what-is-nix',
      'm5-00-linux-nix-bridge',
      'm5-01-nix-store',
      'm5-02-nix-shell-run',
      'm5-03-nix-language',
      'm5-03b-nix-functions',
      'm5-07-nix-lang-deep',
      'm5-03c-nix-lazy-derivations',
      'm5-04-flakes-intro',
      'm5-08-flake-anatomy-check',
      'm5-05-dev-shells',
      'm5-06-profiles-gc',
    ],
    quizId: 'quiz-5',
  },
  {
    id: 6,
    track: 'nix',
    code: '06',
    title: { en: 'NixOS, macOS & Linux Distros', vi: 'NixOS, macOS & Các Distro Linux' },
    subtitle: {
      en: 'Declarative NixOS, atomic rollbacks, cross-OS Home Manager, macOS nix-darwin + Determinate fix, Ubuntu/Arch/WSL, and nh daily workflow.',
      vi: 'NixOS khai báo, rollback tức thì, Home Manager đa OS, nix-darwin (macOS) + sửa lỗi Determinate, Ubuntu/Arch/WSL và quy trình nh.',
    },
    lessonIds: [
      'm6-01-nixos-config',
      'm6-02-nixos-generations',
      'm6-03-home-manager',
      'm6-04-nix-macos',
      'm6-05-nix-linux-distros',
      'm6-05b-packaging-overlays',
      'm6-06-production-nix',
      'm6-07-determinate-darwin-fix',
      'm6-09-nh-workflow-cleanup',
    ],
    quizId: 'quiz-6',
  },
  {
    id: 10,
    track: 'nix',
    code: '06B',
    title: { en: 'Nix Mastery & Production Engineering', vi: 'Làm chủ Nix & Kỹ thuật Production' },
    subtitle: {
      en: 'stdenv.mkDerivation 6 phases, FOD lib.fakeHash fix, callPackage & Overlays, NixOS module priorities, flake-parts, disko/sops-nix & Cachix/VM tests.',
      vi: 'Đóng gói stdenv 6 pha, gỡ lỗi FOD lib.fakeHash, callPackage & Overlays, độ ưu tiên module NixOS, flake-parts, disko/sops-nix & Cachix/test VM.',
    },
    lessonIds: [
      'm10-01-stdenv-derivations',
      'm10-02-fod-fakehash-fix',
      'm10-03-callpackage-overlays',
      'm10-04-nixos-modules-priorities',
      'm10-05-flake-parts-architecture',
      'm10-06-disko-sops-impermanence',
      'm10-07-cachix-closure-vm-tests',
    ],
    quizId: 'quiz-10',
  },
];

export const LESSON_INDEX: LessonMeta[] = [
  // Module 1 (10)
  { id: 'm1-00a-what-is-linux', moduleId: 1, order: 1, title: { en: 'What Is Linux? Kernel, Distros, Terminal & Shell', vi: 'Linux là gì? Kernel, Distro, Terminal & Shell' }, shortTitle: { en: 'What Is Linux?', vi: 'Linux là gì?' }, commands: ['uname -a', 'cat /etc/os-release', 'echo $SHELL'], diagramKind: 'filesystem' },
  { id: 'm1-00b-linux-fhs-map', moduleId: 1, order: 2, title: { en: 'Real Linux Filesystem Map (FHS)', vi: 'Bản đồ Hệ thống Tệp Linux thật (FHS)' }, shortTitle: { en: 'Real FHS Map', vi: 'Bản đồ FHS thật' }, commands: ['ls /', 'ls /etc', 'cat /proc/uptime', 'ls /dev'], diagramKind: 'filesystem' },
  { id: 'm1-01-intro', moduleId: 1, order: 3, title: { en: 'Module 1 Introduction', vi: 'Nhập môn Linux & Lệnh đầu tiên' }, shortTitle: { en: 'Introduction', vi: 'Nhập môn' }, commands: ['ls'], diagramKind: 'filesystem' },
  { id: 'm1-02-directory-structure', moduleId: 1, order: 4, title: { en: 'Directory Structure', vi: 'Cấu trúc cây thư mục' }, shortTitle: { en: 'Directory Tree', vi: 'Cây thư mục' }, commands: ['/', 'ls'], diagramKind: 'filesystem' },
  { id: 'm1-03-ls', moduleId: 1, order: 5, title: { en: 'List Directory (ls)', vi: 'Liệt kê thư mục (ls)' }, shortTitle: { en: 'List (ls)', vi: 'Liệt kê (ls)' }, commands: ['ls', 'ls -l', 'ls -a'], diagramKind: 'filesystem' },
  { id: 'm1-04-more', moduleId: 1, order: 6, title: { en: 'View File Contents (more)', vi: 'Xem nội dung file (more)' }, shortTitle: { en: 'View (more)', vi: 'Xem file (more)' }, commands: ['more'], diagramKind: 'pager' },
  { id: 'm1-05-mkdir', moduleId: 1, order: 7, title: { en: 'Create Directory (mkdir)', vi: 'Tạo thư mục mới (mkdir)' }, shortTitle: { en: 'Create (mkdir)', vi: 'Tạo (mkdir)' }, commands: ['mkdir'], diagramKind: 'filesystem' },
  { id: 'm1-06-mv', moduleId: 1, order: 8, title: { en: 'Move & Rename (mv)', vi: 'Di chuyển & Đổi tên (mv)' }, shortTitle: { en: 'Move (mv)', vi: 'Di chuyển (mv)' }, commands: ['mv'], diagramKind: 'filesystem' },
  { id: 'm1-07-cd', moduleId: 1, order: 9, title: { en: 'Change Directory (cd)', vi: 'Chuyển thư mục (cd)' }, shortTitle: { en: 'Navigate (cd)', vi: 'Chuyển (cd)' }, commands: ['cd', '..'], diagramKind: 'filesystem' },
  { id: 'm1-08-pwd', moduleId: 1, order: 10, title: { en: 'Current Location (pwd)', vi: 'Vị trí hiện tại (pwd)' }, shortTitle: { en: 'Location (pwd)', vi: 'Vị trí (pwd)' }, commands: ['pwd'], diagramKind: 'filesystem' },

  // Module 2 (8)
  { id: 'm2-01-pathnames', moduleId: 2, order: 1, title: { en: 'Absolute & Relative Pathnames', vi: 'Đường dẫn tuyệt đối & tương đối' }, shortTitle: { en: 'Pathnames', vi: 'Đường dẫn' }, commands: ['/', '..', '.'], diagramKind: 'filesystem' },
  { id: 'm2-02-cp', moduleId: 2, order: 2, title: { en: 'Copy Files (cp)', vi: 'Sao chép tập tin (cp)' }, shortTitle: { en: 'Copy (cp)', vi: 'Sao chép (cp)' }, commands: ['cp'], diagramKind: 'filesystem' },
  { id: 'm2-03-rm', moduleId: 2, order: 3, title: { en: 'Remove Files (rm)', vi: 'Xóa tập tin (rm)' }, shortTitle: { en: 'Remove (rm)', vi: 'Xóa (rm)' }, commands: ['rm'], diagramKind: 'filesystem' },
  { id: 'm2-04-rmdir', moduleId: 2, order: 4, title: { en: 'Remove Empty Directory (rmdir)', vi: 'Xóa thư mục rỗng (rmdir)' }, shortTitle: { en: 'Remove Dir (rmdir)', vi: 'Xóa TM (rmdir)' }, commands: ['rmdir'], diagramKind: 'filesystem' },
  { id: 'm2-05-file-security', moduleId: 2, order: 5, title: { en: 'File Security Model', vi: 'Mô hình bảo mật tập tin' }, shortTitle: { en: 'Security Model', vi: 'Bảo mật file' }, commands: ['ls -l', 'rwx'], diagramKind: 'permissions' },
  { id: 'm2-06-chmod', moduleId: 2, order: 6, title: { en: 'Change Permissions (chmod)', vi: 'Thay đổi phân quyền (chmod)' }, shortTitle: { en: 'Chmod', vi: 'Phân quyền (chmod)' }, commands: ['chmod'], diagramKind: 'permissions' },
  { id: 'm2-07-wildcards', moduleId: 2, order: 7, title: { en: 'Wildcards (* and ?)', vi: 'Ký tự đại diện (* và ?)' }, shortTitle: { en: 'Wildcards', vi: 'Đại diện (* ?)' }, commands: ['*', '?'], diagramKind: 'filesystem' },
  { id: 'm2-08-groups', moduleId: 2, order: 8, title: { en: 'Group Memberships (groups)', vi: 'Thành viên nhóm (groups)' }, shortTitle: { en: 'Groups', vi: 'Nhóm (groups)' }, commands: ['groups'], diagramKind: 'pager' },

  // Module 3 (8)
  { id: 'm3-01-home-dirs', moduleId: 3, order: 1, title: { en: 'Home Directories (~)', vi: 'Thư mục nhà (~)' }, shortTitle: { en: 'Home (~)', vi: 'Thư mục nhà (~)' }, commands: ['~', '~userid'], diagramKind: 'filesystem' },
  { id: 'm3-02-man', moduleId: 3, order: 2, title: { en: 'Manual Pages (man)', vi: 'Trang hướng dẫn (man)' }, shortTitle: { en: 'Manual (man)', vi: 'Hướng dẫn (man)' }, commands: ['man', 'man -k'], diagramKind: 'pager' },
  { id: 'm3-03-users-identity', moduleId: 3, order: 3, title: { en: 'Users, Root (UID 0) & /etc/passwd (id, getent)', vi: 'Tài khoản, Root (UID 0) & /etc/passwd (id, getent)' }, shortTitle: { en: 'Users & UID 0', vi: 'User & UID 0' }, commands: ['id', 'getent', 'finger'], diagramKind: 'pager' },
  { id: 'm3-04-find', moduleId: 3, order: 4, title: { en: 'Find Files (find)', vi: 'Tìm kiếm tập tin (find)' }, shortTitle: { en: 'Find (find)', vi: 'Tìm kiếm (find)' }, commands: ['find', '-name'], diagramKind: 'filesystem' },
  { id: 'm3-05-cat', moduleId: 3, order: 5, title: { en: 'Concatenate Files (cat)', vi: 'Nối & In file (cat)' }, shortTitle: { en: 'Cat (cat)', vi: 'In file (cat)' }, commands: ['cat'], diagramKind: 'pager' },
  { id: 'm3-06-redirect', moduleId: 3, order: 6, title: { en: 'Redirect Output (> and >>)', vi: 'Chuyển hướng đầu ra (> & >>)' }, shortTitle: { en: 'Redirect (>)', vi: 'Chuyển hướng (>)' }, commands: ['>', '>>'], diagramKind: 'stream' },
  { id: 'm3-06b-io-streams-fd', moduleId: 3, order: 7, title: { en: 'I/O Streams (0 stdin / 1 stdout / 2 stderr), 2>&1 & /dev/null', vi: '3 Luồng I/O (0/1/2), 2>&1 & /dev/null' }, shortTitle: { en: 'I/O Streams (0/1/2)', vi: 'Luồng I/O (0/1/2)' }, commands: ['2>', '2>&1', '/dev/null'], diagramKind: 'stream' },
  { id: 'm3-07-print-queues-legacy', moduleId: 3, order: 8, title: { en: 'Print Queues & Unix Spooler Heritage (lpr, lpq, lprm)', vi: 'Hàng đợi In ấn & Di sản Unix Spooler (lpr, lpq, lprm)' }, shortTitle: { en: 'Spoolers (lpr/lpq)', vi: 'Hàng đợi In (lpr)' }, commands: ['lpr', 'lpq', 'lprm'], diagramKind: 'spooler' },

  // Module 4 (7)
  { id: 'm4-01-cp-r', moduleId: 4, order: 1, title: { en: 'Copy Directory Tree (cp -r)', vi: 'Sao chép cả cây thư mục (cp -r)' }, shortTitle: { en: 'Copy Tree (cp -r)', vi: 'Chép cây (cp -r)' }, commands: ['cp -r'], diagramKind: 'filesystem' },
  { id: 'm4-02-df', moduleId: 4, order: 2, title: { en: 'Disk Space Usage (df)', vi: 'Kiểm tra dung lượng đĩa (df)' }, shortTitle: { en: 'Disk Space (df)', vi: 'Dung lượng (df)' }, commands: ['df', 'df -h'], diagramKind: 'disk' },
  { id: 'm4-03-rm-r', moduleId: 4, order: 3, title: { en: 'Remove Directory Tree (rm -r)', vi: 'Xóa cả cây thư mục (rm -r)' }, shortTitle: { en: 'Remove Tree (rm -r)', vi: 'Xóa cây (rm -r)' }, commands: ['rm -r'], diagramKind: 'filesystem' },
  { id: 'm4-04-ps', moduleId: 4, order: 4, title: { en: 'Process Status (ps)', vi: 'Theo dõi tiến trình (ps)' }, shortTitle: { en: 'Processes (ps)', vi: 'Tiến trình (ps)' }, commands: ['ps', 'ps aux'], diagramKind: 'process-pipe' },
  { id: 'm4-05-pipe', moduleId: 4, order: 5, title: { en: 'Pipe Output (|)', vi: 'Đường ống dữ liệu (|)' }, shortTitle: { en: 'Pipe (|)', vi: 'Ống dẫn (|)' }, commands: ['|'], diagramKind: 'process-pipe' },
  { id: 'm4-06-grep', moduleId: 4, order: 6, title: { en: 'Pattern Matching (grep)', vi: 'Lọc mẫu văn bản (grep)' }, shortTitle: { en: 'Search (grep)', vi: 'Lọc mẫu (grep)' }, commands: ['grep', '-i'], diagramKind: 'process-pipe' },
  { id: 'm4-07-kill', moduleId: 4, order: 7, title: { en: 'Terminate Process (kill)', vi: 'Kết thúc tiến trình (kill)' }, shortTitle: { en: 'Kill (kill)', vi: 'Dừng PID (kill)' }, commands: ['kill', 'kill -9'], diagramKind: 'process-pipe' },

  // Module 04B: Modern Linux Ops & SRE Debugging (id: 7, 9)
  { id: 'm7-01-text-pipelines', moduleId: 7, order: 1, title: { en: 'Text Pipelines (head, tail, wc, sort, uniq)', vi: 'Xử lý văn bản & Log (head, tail, sort, uniq)' }, shortTitle: { en: 'Text Pipelines', vi: 'Đường ống Text' }, commands: ['head', 'tail', 'wc', 'sort', 'uniq'], diagramKind: 'process-pipe' },
  { id: 'm7-02-sed-awk-jq', moduleId: 7, order: 2, title: { en: 'Data Wrangling (sed, awk, jq)', vi: 'Biến đổi dữ liệu (sed, awk, jq)' }, shortTitle: { en: 'sed, awk & jq', vi: 'sed, awk & jq' }, commands: ['awk', 'sed -i', 'jq'], diagramKind: 'process-pipe' },
  { id: 'm7-03-archives-env', moduleId: 7, order: 3, title: { en: 'Archives, Disk Usage & Environment (tar, du, env)', vi: 'Đóng gói, Dung lượng & Biến môi trường' }, shortTitle: { en: 'tar, du & env', vi: 'tar, du & env' }, commands: ['du -sh', 'tar', 'export', 'env'], diagramKind: 'disk' },
  { id: 'm7-03b-boot-packages-libs', moduleId: 7, order: 4, title: { en: 'Linux Boot Sequence, apt & Shared Libraries (.so)', vi: 'Chu trình Boot, Trình quản lý gói (apt) & Thư viện .so' }, shortTitle: { en: 'Boot, apt & .so Libs', vi: 'Boot, apt & Thư viện .so' }, commands: ['ps -p 1', 'apt', 'dpkg', 'ldd'], diagramKind: 'linux-internals' },
  { id: 'm7-04-systemd-journalctl', moduleId: 7, order: 5, title: { en: 'Services & Logs (systemctl, journalctl)', vi: 'Dịch vụ nền & Nhật ký (systemctl, journalctl)' }, shortTitle: { en: 'systemd & journal', vi: 'systemd & Log' }, commands: ['systemctl', 'journalctl'], diagramKind: 'process-pipe' },
  { id: 'm7-04b-networking-fundamentals', moduleId: 7, order: 6, title: { en: 'Linux Networking Foundations: IP, Loopback, Ports, TCP/UDP & DNS', vi: 'Nền tảng Mạng Linux: IP, Loopback, Port, TCP/UDP & DNS' }, shortTitle: { en: 'Network Basics', vi: 'Nền tảng Mạng' }, commands: ['ip addr', 'ss -tln', 'cat /etc/hosts', 'cat /etc/resolv.conf'], diagramKind: 'stream' },
  { id: 'm7-05-networking-http', moduleId: 7, order: 7, title: { en: 'Networking & API Debugging (ip, ss, dig, curl)', vi: 'Kiểm tra Mạng, Cổng & API (ss, dig, curl)' }, shortTitle: { en: 'Networking & curl', vi: 'Mạng & HTTP' }, commands: ['ip addr', 'ss -tulpn', 'dig', 'curl'], diagramKind: 'stream' },
  { id: 'm7-06-ssh-cron', moduleId: 7, order: 8, title: { en: 'Remote Access & Scheduled Jobs (ssh, crontab)', vi: 'Truy cập từ xa SSH & Lập lịch Cron' }, shortTitle: { en: 'SSH & Cron', vi: 'SSH & Cron' }, commands: ['ssh-keygen', 'ssh', 'crontab -l'], diagramKind: 'pager' },
  { id: 'm7-07-incident-lab', moduleId: 7, order: 9, title: { en: 'Incident Debugging Lab (SadServers Style)', vi: 'Thực chiến Gỡ lỗi Sự cố (kiểu SadServers)' }, shortTitle: { en: 'Incident Debug Lab', vi: 'Thực chiến Gỡ lỗi' }, commands: ['journalctl', 'sed -i', 'systemctl restart', 'curl'], diagramKind: 'process-pipe' },

  // Module 04C: Safe Bash, Storage, Ports & Firewalls (id: 8, 7)
  { id: 'm8-00-bash-basics-editors', moduleId: 8, order: 1, title: { en: 'Bash Scripting Fundamentals & Terminal Editors (nano, vim)', vi: 'Nhập môn Bash Scripting & Soạn thảo Terminal (nano, vim)' }, shortTitle: { en: 'Bash Basics & Editors', vi: 'Bash & Soạn thảo' }, commands: ['nano', 'vim', 'cat', 'bash', 'chmod'], diagramKind: 'pager' },
  { id: 'm8-01-safe-bash-shellcheck', moduleId: 8, order: 2, title: { en: 'Safe Bash, ShellCheck & Exit Codes ($?, xargs)', vi: 'Bash An toàn, ShellCheck & Mã thoát ($?, xargs)' }, shortTitle: { en: 'Safe Bash & Lint', vi: 'Bash & ShellCheck' }, commands: ['shellcheck', 'echo $?', 'xargs'], diagramKind: 'process-pipe' },
  { id: 'm8-02-sudo-chown-lsblk', moduleId: 8, order: 3, title: { en: 'Privilege Escalation, Ownership & Block Devices (sudo, chown, lsblk)', vi: 'Quyền quản trị, Chủ sở hữu & Ổ đĩa (sudo, chown, lsblk)' }, shortTitle: { en: 'sudo, chown & lsblk', vi: 'sudo, chown & lsblk' }, commands: ['sudo', 'chown', 'lsblk'], diagramKind: 'disk' },
  { id: 'm8-03-inode-exhaustion', moduleId: 8, order: 4, title: { en: 'Inode Exhaustion Troubleshooting (df -i)', vi: 'Xử lý cạn kiệt Inode (df -i)' }, shortTitle: { en: 'Inode Exhaustion', vi: 'Cạn kiệt Inode' }, commands: ['df -i', 'rm -r'], diagramKind: 'disk' },
  { id: 'm8-04-port-conflict-triage', moduleId: 8, order: 5, title: { en: 'Port Conflict Triage (lsof, kill -9, systemctl)', vi: 'Gỡ xung đột Cổng mạng (lsof, kill -9, systemctl)' }, shortTitle: { en: 'Port Conflicts', vi: 'Xung đột Cổng' }, commands: ['lsof', 'kill -9', 'systemctl start'], diagramKind: 'process-pipe' },
  { id: 'm8-05-firewall-ufw-nft', moduleId: 8, order: 6, title: { en: 'Host Firewalls: ufw & nftables Ruleset', vi: 'Tường lửa Máy chủ: ufw & nftables' }, shortTitle: { en: 'Firewall (ufw/nft)', vi: 'Tường lửa (ufw/nft)' }, commands: ['ufw', 'nft'], diagramKind: 'linux-internals' },
  { id: 'm8-06-oom-incident-triage', moduleId: 8, order: 7, title: { en: 'OOM Killer Incident Triage (dmesg, free, ps)', vi: 'Chẩn đoán sự cố OOM Killer (dmesg, free, ps)' }, shortTitle: { en: 'OOM Incident Triage', vi: 'Gỡ lỗi OOM Killer' }, commands: ['dmesg', 'free', 'ps'], diagramKind: 'linux-internals' },

  // Module 04D: Kernel Internals, Namespaces & USE Performance (id: 9, 5)
  { id: 'm9-01-routing-netns', moduleId: 9, order: 1, title: { en: 'Kernel Routing & Network Namespaces (ip route, ip netns)', vi: 'Định tuyến Nhân & Network Namespaces (ip route, ip netns)' }, shortTitle: { en: 'Routing & netns', vi: 'Định tuyến & netns' }, commands: ['ip route', 'ip netns'], diagramKind: 'linux-internals' },
  { id: 'm9-02-namespaces-containers', moduleId: 9, order: 2, title: { en: 'Linux Namespaces & Container Foundations (lsns, unshare)', vi: 'Linux Namespaces & Bản chất Container (lsns, unshare)' }, shortTitle: { en: 'Namespaces & Containers', vi: 'Namespaces & Container' }, commands: ['lsns', 'unshare'], diagramKind: 'linux-internals' },
  { id: 'm9-03-use-method-60s', moduleId: 9, order: 3, title: { en: '60-Second Performance Triage & USE Method (uptime, vmstat, iostat)', vi: 'Chẩn đoán Hiệu năng 60 Giây & USE Method (uptime, vmstat, iostat)' }, shortTitle: { en: 'USE Method (60s)', vi: 'Hiệu năng 60s (USE)' }, commands: ['uptime', 'vmstat', 'iostat'], diagramKind: 'linux-internals' },
  { id: 'm9-04-kernel-ring-dmesg', moduleId: 9, order: 4, title: { en: 'Kernel Ring Buffer & Severity Filtering (dmesg)', vi: 'Bộ đệm Vòng Kernel & Lọc Mức độ Lỗi (dmesg)' }, shortTitle: { en: 'Kernel Ring (dmesg)', vi: 'Kernel Ring (dmesg)' }, commands: ['dmesg'], diagramKind: 'linux-internals' },
  { id: 'm9-05-strace-missing-config', moduleId: 9, order: 5, title: { en: 'Syscall Tracing & Silent Crash Repair (strace)', vi: 'Truy vết Syscall & Sửa lỗi Ứng dụng Thoát ngầm (strace)' }, shortTitle: { en: 'Syscall Trace (strace)', vi: 'Truy vết (strace)' }, commands: ['strace', '>'], diagramKind: 'linux-internals' },

  // Module 5: What Is Nix, Config Language, Store & Flakes (12)
  { id: 'm5-00a-what-is-nix', moduleId: 5, order: 1, title: { en: 'What Is Nix? 3 Meanings & Declarative Thinking', vi: 'Nix là gì? 3 Tầng nghĩa & Tư duy Khai báo' }, shortTitle: { en: 'What Is Nix?', vi: 'Nix là gì?' }, commands: ['cat', 'nix --version', 'nix eval'], diagramKind: 'nix-store' },
  { id: 'm5-00-linux-nix-bridge', moduleId: 5, order: 2, title: { en: 'Linux-to-Nix Bridge (Symlinks, $PATH & Git)', vi: 'Cầu nối Linux → Nix (Symlink, $PATH & Git)' }, shortTitle: { en: 'Nix Bridge', vi: 'Cầu nối Nix' }, commands: ['ln -s', 'readlink', 'which', 'git add'], diagramKind: 'nix-store' },
  { id: 'm5-01-nix-store', moduleId: 5, order: 3, title: { en: 'The Immutable /nix/store', vi: 'Kho bất biến /nix/store & Hash' }, shortTitle: { en: '/nix/store', vi: 'Kho /nix/store' }, commands: ['nix path-info', 'nix-store'], diagramKind: 'nix-store' },
  { id: 'm5-02-nix-shell-run', moduleId: 5, order: 4, title: { en: 'Ephemeral Apps (nix shell & run)', vi: 'Chạy gói tức thì (nix shell & run)' }, shortTitle: { en: 'nix shell / run', vi: 'Shell tạm (nix)' }, commands: ['nix shell', 'nix run', 'nix-shell'], diagramKind: 'nix-store' },
  { id: 'm5-03-nix-language', moduleId: 5, order: 5, title: { en: 'Nix Language 1: Types, Paths, Lists & Attribute Sets', vi: 'Ngôn ngữ Nix 1: Kiểu dữ liệu, Path, List & Attrsets' }, shortTitle: { en: 'Nix Types & Attrsets', vi: 'Kiểu & Attrset Nix' }, commands: ['nix eval', 'nix search'], diagramKind: 'nix-store' },
  { id: 'm5-03b-nix-functions', moduleId: 5, order: 6, title: { en: 'Nix Language 2: Functions, Currying & { pkgs, lib, ... }:', vi: 'Ngôn ngữ Nix 2: Hàm Lambda, Currying & { pkgs, lib, ... }:' }, shortTitle: { en: 'Functions & Patterns', vi: 'Hàm & { pkgs, ... }:' }, commands: ['nix eval'], diagramKind: 'nix-store' },
  { id: 'm5-07-nix-lang-deep', moduleId: 5, order: 7, title: { en: 'Nix Language 3: let/rec/inherit/with, Operators & Strings', vi: 'Ngôn ngữ Nix 3: let/rec/inherit/with, Toán tử // ++ or & Chuỗi' }, shortTitle: { en: 'Operators, rec & REPL', vi: 'Toán tử, rec & REPL' }, commands: ['nix eval', 'nix repl'], diagramKind: 'nix-store' },
  { id: 'm5-03c-nix-lazy-derivations', moduleId: 5, order: 8, title: { en: 'Nix Language 4: Lazy Evaluation, assert & Config → Derivation', vi: 'Ngôn ngữ Nix 4: Đánh giá Lười, assert & Config → Derivation' }, shortTitle: { en: 'Laziness & Derivation', vi: 'Lười & Derivation' }, commands: ['nix eval'], diagramKind: 'nix-derivation' },
  { id: 'm5-04-flakes-intro', moduleId: 5, order: 9, title: { en: 'Reproducible Flakes & flake.lock', vi: 'Flakes & Khóa phiên bản flake.lock' }, shortTitle: { en: 'Nix Flakes', vi: 'Nix Flakes' }, commands: ['nix flake', 'flake.lock'], diagramKind: 'nix-flake' },
  { id: 'm5-08-flake-anatomy-check', moduleId: 5, order: 10, title: { en: 'Flake Anatomy, Checks & Formatting', vi: 'Giải phẫu Flake, Kiểm tra & Định dạng' }, shortTitle: { en: 'Flake Check & Fmt', vi: 'Check & Format Flake' }, commands: ['nix flake check', 'git add', 'nix fmt'], diagramKind: 'nix-flake' },
  { id: 'm5-05-dev-shells', moduleId: 5, order: 11, title: { en: 'Dev Workflow: nix develop, direnv & devenv', vi: 'Môi trường Dev: nix develop, direnv & devenv' }, shortTitle: { en: 'Dev Shells & devenv', vi: 'Dev Shells & devenv' }, commands: ['nix develop', 'direnv', 'devenv'], diagramKind: 'nix-flake' },
  { id: 'm5-06-profiles-gc', moduleId: 5, order: 12, title: { en: 'Profile Generations, Rollback & Store GC', vi: 'Profile, Rollback & Dọn rác /nix/store' }, shortTitle: { en: 'Profiles & GC', vi: 'Profile & Dọn rác' }, commands: ['nix profile', 'nix-collect-garbage'], diagramKind: 'nix-generations' },

  // Module 6: NixOS, macOS & Linux Distros (9)
  { id: 'm6-01-nixos-config', moduleId: 6, order: 1, title: { en: 'Declarative NixOS Configuration', vi: 'Cấu hình NixOS Khai báo' }, shortTitle: { en: 'NixOS Config', vi: 'Cấu hình NixOS' }, commands: ['nixos-rebuild', 'configuration.nix'], diagramKind: 'nix-generations' },
  { id: 'm6-02-nixos-generations', moduleId: 6, order: 2, title: { en: 'Atomic Upgrades & Instant Rollback', vi: 'Nâng cấp Nguyên tử & Rollback' }, shortTitle: { en: 'Generations', vi: 'Generations' }, commands: ['nixos-rebuild --rollback'], diagramKind: 'nix-generations' },
  { id: 'm6-03-home-manager', moduleId: 6, order: 3, title: { en: 'Home Manager & Declarative Dotfiles', vi: 'Home Manager & Dotfiles Khai báo' }, shortTitle: { en: 'Home Manager', vi: 'Home Manager' }, commands: ['home-manager'], diagramKind: 'nix-generations' },
  { id: 'm6-04-nix-macos', moduleId: 6, order: 4, title: { en: 'Nix on macOS (Determinate + nix-darwin)', vi: 'Nix trên macOS (Determinate + nix-darwin)' }, shortTitle: { en: 'Nix on macOS', vi: 'Nix trên macOS' }, commands: ['darwin-rebuild', 'nix.enable = false'], diagramKind: 'nix-flake' },
  { id: 'm6-05-nix-linux-distros', moduleId: 6, order: 5, title: { en: 'Nix on Ubuntu, Arch, Fedora & WSL', vi: 'Nix trên Ubuntu, Arch, Fedora & WSL' }, shortTitle: { en: 'Linux Distros', vi: 'Ubuntu/Arch/WSL' }, commands: ['nixGL', 'nix-ld', 'devenv'], diagramKind: 'nix-store' },
  { id: 'm6-05b-packaging-overlays', moduleId: 6, order: 6, title: { en: 'Derivations, callPackage, Overlays & Modules', vi: 'Đóng gói (nix build), callPackage & Overlays' }, shortTitle: { en: 'Packaging & Overlays', vi: 'Đóng gói & Overlays' }, commands: ['nix build', 'nix why-depends'], diagramKind: 'nix-store' },
  { id: 'm6-06-production-nix', moduleId: 6, order: 7, title: { en: 'Advanced Ecosystem (flake-parts, disko, sops, Lix)', vi: 'Hệ sinh thái nâng cao (disko, sops-nix, Lix)' }, shortTitle: { en: 'Pro Ecosystem', vi: 'Hệ sinh thái Pro' }, commands: ['flake-parts', 'disko', 'sops-nix'], diagramKind: 'nix-flake' },
  { id: 'm6-07-determinate-darwin-fix', moduleId: 6, order: 8, title: { en: 'Debugging macOS: Determinate vs nix-darwin', vi: 'Gỡ lỗi macOS: Determinate Nix vs nix-darwin' }, shortTitle: { en: 'Darwin Debug Fix', vi: 'Sửa lỗi Darwin' }, commands: ['cd', 'darwin-rebuild', 'sed -i'], diagramKind: 'nix-flake' },
  { id: 'm6-09-nh-workflow-cleanup', moduleId: 6, order: 9, title: { en: 'Modern Daily Workflow with nh (os, home & clean)', vi: 'Quy trình hiện đại với nh (os, home & clean)' }, shortTitle: { en: 'Daily Workflow (nh)', vi: 'Quy trình nh' }, commands: ['nh'], diagramKind: 'nix-generations' },

  // Module 06B: Nix Mastery & Production Engineering (id: 10, 7)
  { id: 'm10-01-stdenv-derivations', moduleId: 10, order: 1, title: { en: 'stdenv.mkDerivation & 6 Build Phases', vi: 'stdenv.mkDerivation & 6 Pha Build Chuẩn' }, shortTitle: { en: 'stdenv & Phases', vi: 'stdenv & 6 Pha' }, commands: ['cat', 'nix eval'], diagramKind: 'nix-derivation' },
  { id: 'm10-02-fod-fakehash-fix', moduleId: 10, order: 2, title: { en: 'Fixed-Output Derivations & SRI Hash Debugging', vi: 'Fixed-Output Derivation & Sửa lỗi Hash SRI' }, shortTitle: { en: 'FOD & Hash Fix', vi: 'FOD & Sửa Hash' }, commands: ['nix build', 'sed -i'], diagramKind: 'nix-derivation' },
  { id: 'm10-03-callpackage-overlays', moduleId: 10, order: 3, title: { en: 'callPackage, Overlays & Fixed-Point Overrides', vi: 'callPackage, Overlays & Ghi đè Điểm bất động' }, shortTitle: { en: 'callPackage & Overlays', vi: 'callPackage & Overlays' }, commands: ['cat', 'nix eval', 'nix search'], diagramKind: 'nix-derivation' },
  { id: 'm10-04-nixos-modules-priorities', moduleId: 10, order: 4, title: { en: 'NixOS Module System, Options & Priorities', vi: 'Hệ thống Module NixOS, Options & Độ ưu tiên' }, shortTitle: { en: 'NixOS Modules', vi: 'Module NixOS' }, commands: ['cat', 'nixos-rebuild test'], diagramKind: 'nix-module-merge' },
  { id: 'm10-05-flake-parts-architecture', moduleId: 10, order: 5, title: { en: 'Scalable Flake Architecture with flake-parts', vi: 'Kiến trúc Flake Lớn với flake-parts' }, shortTitle: { en: 'flake-parts', vi: 'flake-parts' }, commands: ['cat', 'nix flake show', 'nix fmt'], diagramKind: 'nix-module-merge' },
  { id: 'm10-06-disko-sops-impermanence', moduleId: 10, order: 6, title: { en: 'Bare-Metal Ops: disko, sops-nix & Impermanence', vi: 'Hạ tầng Bare-Metal: disko, sops-nix & Impermanence' }, shortTitle: { en: 'disko, sops & Impermanence', vi: 'disko & sops-nix' }, commands: ['cat', 'disko', 'sops'], diagramKind: 'nix-module-merge' },
  { id: 'm10-07-cachix-closure-vm-tests', moduleId: 10, order: 7, title: { en: 'Closures, Cachix Binary Caches & NixOS VM Tests', vi: 'Closure, Binary Cache Cachix & Test VM NixOS' }, shortTitle: { en: 'Cachix, Closure & Tests', vi: 'Cachix, Closure & Test' }, commands: ['nix path-info', 'nix why-depends', 'nix-store'], diagramKind: 'nix-derivation' },
];

export const QUIZ_INDEX: QuizMeta[] = [
  { id: 'quiz-1', moduleId: 1, title: { en: 'Quiz 1: Navigation & Files', vi: 'Kiểm tra 1: Điều hướng & File' } },
  { id: 'quiz-2', moduleId: 2, title: { en: 'Quiz 2: Security & Wildcards', vi: 'Kiểm tra 2: Phân quyền & Đại diện' } },
  { id: 'quiz-3', moduleId: 3, title: { en: 'Quiz 3: Search, I/O & Printing', vi: 'Kiểm tra 3: Tìm kiếm, I/O & In' } },
  { id: 'quiz-4', moduleId: 4, title: { en: 'Quiz 4: Trees, Pipes & Signals', vi: 'Kiểm tra 4: Cây, Pipe & Tín hiệu' } },
  { id: 'quiz-7', moduleId: 7, title: { en: 'Quiz 7: Modern Linux Ops & SRE Debugging', vi: 'Kiểm tra 7: Linux Ops & Gỡ lỗi Thực chiến' } },
  { id: 'quiz-8', moduleId: 8, title: { en: 'Quiz 8: Safe Bash, Storage, Ports & Firewalls', vi: 'Kiểm tra 8: Bash An toàn, Lưu trữ, Cổng & Tường lửa' } },
  { id: 'quiz-9', moduleId: 9, title: { en: 'Quiz 9: Kernel Internals, Namespaces & USE Performance', vi: 'Kiểm tra 9: Nhân Linux, Namespaces & Hiệu năng USE' } },
  { id: 'quiz-5', moduleId: 5, title: { en: 'Quiz 5: Nix Store, Language & Flakes', vi: 'Kiểm tra 5: Nix Store & Flakes' } },
  { id: 'quiz-6', moduleId: 6, title: { en: 'Quiz 6: NixOS, macOS & Linux Distros', vi: 'Kiểm tra 6: NixOS, macOS & Distros' } },
  { id: 'quiz-10', moduleId: 10, title: { en: 'Quiz 10: Nix Mastery & Production Engineering', vi: 'Kiểm tra 10: Làm chủ Nix & Kỹ thuật Production' } },
];

export function getLessonMeta(id: string): LessonMeta | undefined {
  return LESSON_INDEX.find((l) => l.id === id);
}

export function getQuizMeta(id: string): QuizMeta | undefined {
  return QUIZ_INDEX.find((q) => q.id === id);
}
