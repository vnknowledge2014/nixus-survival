import type { BilingualText, LinuxResourceEntry } from './types';

export interface LinuxLearningStage {
  stage: number;
  code: string;
  timeframe: BilingualText;
  title: BilingualText;
  goal: BilingualText;
  checkpoint: BilingualText;
  lessonId: string;
}

export const LINUX_LEARNING_STAGES: LinuxLearningStage[] = [
  {
    stage: 1,
    code: 'Stage L1',
    timeframe: { en: 'Days 1–5', vi: 'Ngày 1–5' },
    title: { en: 'Foundations & Mental Model', vi: 'Nền tảng & Tư duy Hệ thống' },
    goal: {
      en: 'Learn directory hierarchy, file permissions (`chmod`), pipes (`|`), and shell navigation without memorizing flags blindly.',
      vi: 'Nắm cây thư mục, phân quyền (`chmod`), ống dẫn (`|`) và điều hướng shell có hệ thống.',
    },
    checkpoint: {
      en: 'Complete Modules 01–04 and finish Linux Journey Basics.',
      vi: 'Hoàn tất Modules 01–04 trong app và phần Basics của Linux Journey.',
    },
    lessonId: 'm1-00a-what-is-linux',
  },
  {
    stage: 2,
    code: 'Stage L2',
    timeframe: { en: 'Week 2', vi: 'Tuần 2' },
    title: { en: 'Muscle Memory via Wargames', vi: 'Phản xạ lệnh thực chiến' },
    goal: {
      en: 'Practice SSH logins, weird filenames, `find`, permissions, and hidden files under real shell puzzles.',
      vi: 'Rèn phản xạ SSH, xử lý tên file lạ, `find` và phân quyền qua bài giải đố terminal.',
    },
    checkpoint: {
      en: 'Reach Level 15 in OverTheWire Bandit.',
      vi: 'Vượt qua Level 15 của OverTheWire Bandit.',
    },
    lessonId: 'm7-06-ssh-cron',
  },
  {
    stage: 3,
    code: 'Stage L3',
    timeframe: { en: 'Week 3', vi: 'Tuần 3' },
    title: { en: 'Developer Tooling & Text Pipelines', vi: 'Công cụ Lập trình & Xử lý Text' },
    goal: {
      en: 'Wrangle logs and API payloads using `head`, `sort | uniq -c`, `sed -i`, `awk`, `jq`, and lint scripts via ShellCheck.',
      vi: 'Xử lý log và JSON bằng `head`, `sort | uniq -c`, `sed -i`, `awk`, `jq` và rà lỗi script qua ShellCheck.',
    },
    checkpoint: {
      en: 'Build a one-liner extracting active JSON fields and counting top log endpoints.',
      vi: 'Viết được chuỗi pipe tách cột log và lọc JSON tự động.',
    },
    lessonId: 'm7-02-sed-awk-jq',
  },
  {
    stage: 4,
    code: 'Stage L4',
    timeframe: { en: 'Week 4', vi: 'Tuần 4' },
    title: { en: 'Sysadmin, Storage, Systemd & Firewalls', vi: 'Quản trị, Lưu trữ, Systemd & Firewall' },
    goal: {
      en: 'Manage `systemd` units, inspect `df -i` inodes & `lsblk`, resolve `:8080` port conflicts (`lsof`), and configure `ufw`/`nft`.',
      vi: 'Quản lý `systemd`, kiểm tra inode `df -i` & `lsblk`, gỡ xung đột cổng (`lsof`) và cấu hình firewall `ufw`/`nft`.',
    },
    checkpoint: {
      en: 'Complete Modules 04B–04C and Linux Upskill Challenge tasks cleanly.',
      vi: 'Hoàn tất Modules 04B–04C và tự tin xử lý phân quyền, storage, port và firewall.',
    },
    lessonId: 'm8-04-port-conflict-triage',
  },
  {
    stage: 5,
    code: 'Stage L5',
    timeframe: { en: 'Week 5', vi: 'Tuần 5' },
    title: { en: 'Networking, Containers & Namespaces', vi: 'Định tuyến Mạng, Container & Namespaces' },
    goal: {
      en: 'Trace routing tables (`ip route`), isolate network stacks (`ip netns`), and inspect kernel namespaces (`unshare`, `lsns`).',
      vi: 'Đọc bảng định tuyến (`ip route`), cô lập stack mạng (`ip netns`) và tìm hiểu bản chất container qua `unshare` + `lsns`.',
    },
    checkpoint: {
      en: 'Complete Modules `m9-01`–`m9-02`, iximiuz Labs, and Beej Socket foundations.',
      vi: 'Hoàn thành `m9-01`, `m9-02`, bài lab trên iximiuz và nắm vững TCP/IP & namespaces.',
    },
    lessonId: 'm9-01-routing-netns',
  },
  {
    stage: 6,
    code: 'Stage L6',
    timeframe: { en: 'Week 6', vi: 'Tuần 6' },
    title: { en: 'Performance, USE Method & Syscall Tracing', vi: 'Hiệu năng, USE Method & Truy vết Syscall' },
    goal: {
      en: 'Run Brendan Gregg’s 60-second checklist (`uptime`, `free`, `vmstat`, `iostat`, `dmesg`) and pinpoint `ENOENT` crashes via `strace`.',
      vi: 'Thực hành 60 giây chuẩn đoán hiệu năng (`uptime`, `free`, `vmstat`, `iostat`, `dmesg`) và bắt lỗi `ENOENT` bằng `strace`.',
    },
    checkpoint: {
      en: 'Resolve all Module 04D labs including missing config root-cause via `strace`.',
      vi: 'Vượt qua toàn bộ Module 04D và tự tìm file cấu hình thiếu qua dấu vết syscall.',
    },
    lessonId: 'm9-05-strace-missing-config',
  },
  {
    stage: 7,
    code: 'Stage L7',
    timeframe: { en: 'Mastery', vi: 'Chuyên sâu' },
    title: { en: 'OS Theory, Kernel Internals & Distro Craft', vi: 'Nguyên lý HĐH, Nhân Linux & Tự Build Distro' },
    goal: {
      en: 'Bridge practical SRE skills with OSTEP OS theory, eBPF observability, Linux kernel internals, Debian/Gentoo handbooks, and LFS.',
      vi: 'Nối thực hành SRE với nguyên lý hệ điều hành OSTEP, eBPF, Linux Insides, Gentoo/Debian và hành trình Linux From Scratch.',
    },
    checkpoint: {
      en: 'Read man7 syscall pages directly and map container/systemd behavior to kernel mechanisms.',
      vi: 'Đọc hiểu tài liệu `man7.org` và giải thích được container/systemd ở tầng kernel.',
    },
    lessonId: 'm9-04-kernel-ring-dmesg',
  },
];

export const LINUX_RESOURCES: LinuxResourceEntry[] = [
  {
    id: 'lres-linux-journey',
    title: 'Linux Journey (Conceptual Roadmap)',
    url: 'https://linuxjourney.com/',
    category: 'foundations',
    level: 'beginner',
    format: 'Interactive Guide',
    recommendedOrder: 1,
    relatedLessonId: 'm1-00a-what-is-linux',
    summary: {
      en: 'Bite-sized visual chapters covering Command Line, Permissions, Processes, Devices, Filesystem, Networking, and Kernel basics.',
      vi: 'Trang học chia chương ngắn gọn về Command Line, Phân quyền, Tiến trình, Mạng và Kernel cho người mới.',
    },
    whyItMatters: {
      en: 'Builds clear conceptual maps before forcing flag memorization.',
      vi: 'Giúp hiểu bản chất từng thành phần trước khi lao vào gõ nhiều lệnh.',
    },
  },
  {
    id: 'lres-labex-linuxjourney',
    title: 'LabEx Linux Journey (Browser VM Labs)',
    url: 'https://labex.io/linuxjourney',
    category: 'foundations',
    level: 'beginner',
    format: 'Cloud Sandbox',
    recommendedOrder: 2,
    relatedLessonId: 'm2-06-chmod',
    summary: {
      en: 'Interactive continuation of Linux Journey paired with cloud terminal sandboxes and automated step checks.',
      vi: 'Phiên bản nâng cấp có kèm máy ảo Linux chạy trên trình duyệt để thực hành trực tiếp từng bài Linux Journey.',
    },
    whyItMatters: {
      en: 'Bridges reading straight into hands-on Ubuntu/container shells.',
      vi: 'Biến phần lý thuyết của Linux Journey thành bài thực hành kiểm tra tự động.',
    },
  },
  {
    id: 'lres-tlcl',
    title: 'LinuxCommand.org & The Linux Command Line (TLCL)',
    url: 'https://linuxcommand.org/',
    category: 'foundations',
    level: 'beginner',
    format: 'Free Book',
    relatedLessonId: 'm7-01-text-pipelines',
    summary: {
      en: 'William Shotts’ classic free book teaching shell fundamentals, I/O redirection, regular expressions, and solid Bash scripting.',
      vi: 'Cuốn sách kinh điển miễn phí của William Shotts dạy nền tảng shell, I/O redirection, regex và viết script Bash bài bản.',
    },
    whyItMatters: {
      en: 'Explains shell expansions, quoting, and script structure cleanly.',
      vi: 'Giải thích rất cặn kẽ cơ chế shell expansion, dấu nháy và cách viết script.',
    },
  },
  {
    id: 'lres-lfs101',
    title: 'Linux Foundation — Introduction to Linux (LFS101)',
    url: 'https://training.linuxfoundation.org/training/introduction-to-linux/',
    category: 'foundations',
    level: 'beginner',
    format: 'Official Course',
    relatedLessonId: 'm1-02-directory-structure',
    summary: {
      en: 'Free vendor-neutral curriculum maintained by The Linux Foundation covering boot flow, package managers, and graphical/CLI workflows.',
      vi: 'Khóa học miễn phí chuẩn ngành từ Linux Foundation bao quát quy trình khởi động, quản lý gói và thao tác hệ thống.',
    },
    whyItMatters: {
      en: 'Strong structured syllabus spanning Debian, Fedora, and openSUSE conventions.',
      vi: 'Cung cấp bức tranh chuẩn mực giữa nhiều nhánh Debian, Red Hat và SUSE.',
    },
  },
  {
    id: 'lres-overthewire-bandit',
    title: 'OverTheWire: Bandit Wargame',
    url: 'https://overthewire.org/wargames/bandit/',
    category: 'wargames',
    level: 'beginner',
    format: 'SSH Puzzle Game',
    recommendedOrder: 3,
    relatedLessonId: 'm7-06-ssh-cron',
    summary: {
      en: '34-level SSH wargame where each flag requires combining `find`, permissions, `grep`, `sort`, `uniq`, SSH keys, and pipes.',
      vi: 'Trò chơi giải đố qua SSH gồm 34 màn buộc bạn phối hợp `find`, phân quyền, `grep`, `sort`, `uniq` và SSH.',
    },
    whyItMatters: {
      en: 'Turns raw commands into automatic muscle memory faster than passive reading.',
      vi: 'Biến kiến thức lệnh rời rạc thành phản xạ thực chiến cực nhanh.',
    },
  },
  {
    id: 'lres-sadservers',
    title: 'SadServers — "LeetCode for Linux Debugging"',
    url: 'https://sadservers.com/',
    category: 'wargames',
    level: 'intermediate',
    format: 'Live Broken VMs',
    recommendedOrder: 4,
    relatedLessonId: 'm7-07-incident-lab',
    summary: {
      en: 'Hands-on troubleshooting labs with misconfigured Linux servers (broken Nginx, full disk, wrong ports, crashed systemd units).',
      vi: 'Kho phòng lab máy chủ Linux đang gặp sự cố thật (sập Nginx, đầy ổ đĩa, sai cổng, lỗi systemd) để bạn tự gỡ.',
    },
    whyItMatters: {
      en: 'Directly trains production SRE incident triage skills.',
      vi: 'Luyện đúng kỹ năng xử lý sự cố server lúc 2 giờ sáng của kỹ sư SRE/DevOps.',
    },
  },
  {
    id: 'lres-missing-semester',
    title: 'MIT — The Missing Semester of Your CS Education',
    url: 'https://missing.csail.mit.edu/',
    category: 'tooling',
    level: 'intermediate',
    format: 'MIT Lectures',
    relatedLessonId: 'm7-02-sed-awk-jq',
    summary: {
      en: 'MIT course focused on practical developer mastery: shell tools, `sed`/`awk`, Vim, tmux, Git, debugging, and profiling.',
      vi: 'Giáo trình nổi tiếng của MIT dạy kỹ năng thực chiến: shell, `sed`/`awk`, Vim, tmux, Git và công cụ gỡ lỗi.',
    },
    whyItMatters: {
      en: 'Fills the practical CLI & automation gap most CS curricula overlook.',
      vi: 'Lấp đúng khoảng trống thao tác terminal chuyên nghiệp cho lập trình viên.',
    },
  },
  {
    id: 'lres-shellcheck',
    title: 'ShellCheck (Static Bash Linter)',
    url: 'https://www.shellcheck.net/',
    category: 'tooling',
    level: 'intermediate',
    format: 'Online Linter',
    relatedLessonId: 'm7-03-archives-env',
    summary: {
      en: 'Analyzes Bash/sh scripts statically and flags unquoted variables, broken loops, and subtle POSIX portability bugs.',
      vi: 'Công cụ kiểm tra tĩnh giúp phát hiện lỗi quên ngoặc kép, vòng lặp sai và bẫy POSIX trong script Bash.',
    },
    whyItMatters: {
      en: 'Prevents dangerous quoting bugs before running automation scripts.',
      vi: 'Chặn đứng các lỗi script nguy hiểm trước khi chạy trên máy thật hoặc CI.',
    },
  },
  {
    id: 'lres-linux-upskill',
    title: 'Linux Upskill Challenge (20-Day Sysadmin Track)',
    url: 'https://linuxupskillchallenge.org/',
    category: 'sysadmin',
    level: 'intermediate',
    format: '20-Lesson Track',
    relatedLessonId: 'm7-04-systemd-journalctl',
    summary: {
      en: 'Practical 4-week daily curriculum managing real headless cloud servers: SSH hardening, firewalls, Nginx, cron, and logs.',
      vi: 'Giáo trình 20 ngày quản trị VPS Linux thật: siết bảo mật SSH, tường lửa, Nginx, cron và xử lý log.',
    },
    whyItMatters: {
      en: 'Transitions learners smoothly from desktop commands to cloud server operations.',
      vi: 'Giúp chuyển từ dùng lệnh cá nhân sang vận hành máy chủ thực tế.',
    },
  },
  {
    id: 'lres-wizard-zines',
    title: 'Julia Evans — Wizard Zines (Linux, Strace, Networking)',
    url: 'https://wizardzines.com/',
    category: 'sysadmin',
    level: 'intermediate',
    format: 'Visual Zines',
    relatedLessonId: 'm7-05-networking-http',
    summary: {
      en: 'Illustrated deep-dives into how Linux networking, DNS, `curl`, `strace`, processes, and terminals work under the hood.',
      vi: 'Bộ ấn phẩm minh họa nổi tiếng giải thích sâu về mạng Linux, DNS, `curl`, `strace` và tiến trình rất dễ nhớ.',
    },
    whyItMatters: {
      en: 'Makes low-level kernel and network diagnostics visual and approachable.',
      vi: 'Biến các công cụ gỡ lỗi hệ thống phức tạp thành sơ đồ dễ hiểu.',
    },
  },
  {
    id: 'lres-roadmap-sh-linux',
    title: 'roadmap.sh — Linux Interactive Roadmap',
    url: 'https://roadmap.sh/linux',
    category: 'sysadmin',
    level: 'beginner',
    format: 'Interactive Map',
    relatedLessonId: 'm7-04-systemd-journalctl',
    summary: {
      en: 'Structured community skill tree covering Linux basics, boot process, storage, systemd, containers, networking, and security.',
      vi: 'Bản đồ kỹ năng Linux có cấu trúc từ cơ bản đến khởi động, ổ đĩa, systemd, mạng và bảo mật.',
    },
    whyItMatters: {
      en: 'Great high-level checklist to spot blind spots across admin skills.',
      vi: 'Hữu ích để đối chiếu xem bản thân còn thiếu mảnh ghép quản trị nào.',
    },
  },
  {
    id: 'lres-explainshell',
    title: 'ExplainShell (CLI Command Deconstructor)',
    url: 'https://explainshell.com/',
    category: 'reference',
    level: 'beginner',
    format: 'Web Parser',
    relatedLessonId: 'm3-02-man',
    summary: {
      en: 'Paste any complex Linux pipeline or flags and inspect exact matching sections extracted from official `man` pages.',
      vi: 'Dán bất kỳ chuỗi lệnh dài hay pipeline nào để xem giải nghĩa từng cờ trích trực tiếp từ `man` page.',
    },
    whyItMatters: {
      en: 'Safest habit before running unfamiliar one-liners found online.',
      vi: 'Thói quen an toàn nhất trước khi copy-paste lệnh dài từ Internet.',
    },
  },
  {
    id: 'lres-tldr',
    title: 'tldr pages (Practical Command Examples)',
    url: 'https://tldr.sh/',
    category: 'reference',
    level: 'beginner',
    format: 'Concise Examples',
    relatedLessonId: 'm7-03-archives-env',
    summary: {
      en: 'Community-maintained cheatsheets focusing strictly on 5–8 practical CLI examples instead of 1,000-line manuals.',
      vi: 'Tài liệu rút gọn chỉ gồm 5–8 ví dụ thực tế hay dùng nhất cho mỗi lệnh thay vì trang `man` dài hàng nghìn dòng.',
    },
    whyItMatters: {
      en: 'Complements `man` pages with fast, real-world flag combinations.',
      vi: 'Bổ trợ cực tốt cho `man` khi bạn cần nhớ nhanh tổ hợp cờ `tar` hay `ss`.',
    },
  },
  {
    id: 'lres-archwiki',
    title: 'ArchWiki (Deep Linux Reference Manual)',
    url: 'https://wiki.archlinux.org/',
    category: 'reference',
    level: 'advanced',
    format: 'Technical Wiki',
    relatedLessonId: 'm7-05-networking-http',
    summary: {
      en: 'Widely regarded as the clearest cross-distro wiki covering systemd, filesystems, networking, SSH, and audio/GPU stacks.',
      vi: 'Bộ wiki kỹ thuật chi tiết và chuẩn xác bậc nhất về systemd, filesystem, mạng, SSH và driver Linux (dùng được cho mọi distro).',
    },
    whyItMatters: {
      en: 'Go-to deep reference regardless of whether you run Ubuntu, Arch, or NixOS.',
      vi: 'Nguồn tra cứu chuyên sâu đáng tin cậy ngay cả khi bạn không dùng Arch Linux.',
    },
  },
  {
    id: 'lres-greg-bash-guide',
    title: "Greg's Wiki BashGuide & Pitfalls",
    url: 'https://mywiki.wooledge.org/BashGuide',
    category: 'shell',
    level: 'intermediate',
    format: 'Authoritative Guide',
    recommendedOrder: 15,
    relatedLessonId: 'm8-01-safe-bash-shellcheck',
    summary: {
      en: 'The gold-standard guide to safe Bash scripting: word splitting, quoting (`"$VAR"`), arrays, parameter expansion, and why parsing `ls` breaks.',
      vi: 'Tài liệu chuẩn mực nhất về viết Bash an toàn: trích dẫn `"$VAR"`, tránh tách từ sai, xử lý mã lỗi và bẫy ShellCheck.',
    },
    whyItMatters: {
      en: 'Eliminates subtle production script bugs before automation destroys files.',
      vi: 'Loại bỏ hoàn toàn lỗi script ngầm do quên ngoặc kép hay tách chuỗi khi triển khai thực tế.',
    },
  },
  {
    id: 'lres-debian-handbook',
    title: "The Debian Administrator's Handbook",
    url: 'https://www.debian-handbook.info/',
    category: 'distro',
    level: 'intermediate',
    format: 'Free Complete Book',
    relatedLessonId: 'm8-02-sudo-chown-lsblk',
    summary: {
      en: 'Thorough, free sysadmin manual covering APT/dpkg packaging, systemd initialization, RAID/LVM storage, security updates, and Apache/Nginx Ops.',
      vi: 'Sách hoàn chỉnh miễn phí về quản trị server Debian/Ubuntu: APT, systemd, phân vùng ổ đĩa, firewall và bảo mật hệ thống.',
    },
    whyItMatters: {
      en: 'Bridges desktop usage and reliable production server maintenance on Debian-family distros.',
      vi: 'Cầu nối bài bản từ người dùng Linux thông thường sang vận hành server Ubuntu/Debian ổn định.',
    },
  },
  {
    id: 'lres-iximiuz-labs',
    title: 'iximiuz Labs (Containers & Linux Internals)',
    url: 'https://labs.iximiuz.com/',
    category: 'sysadmin',
    level: 'intermediate',
    format: 'Interactive Playgrounds',
    recommendedOrder: 16,
    relatedLessonId: 'm9-02-namespaces-containers',
    summary: {
      en: 'Browser-based interactive labs tearing apart Linux namespaces, cgroups, container runtimes, network bridges, and Docker/Kubernetes internals.',
      vi: 'Phòng lab tương tác trực tiếp trên trình duyệt giải phẫu Linux namespaces, cgroups, veth bridge và kiến trúc container.',
    },
    whyItMatters: {
      en: 'Shows you step-by-step how containers are simply isolated Linux processes using `unshare` and `cgroups`.',
      vi: 'Giúp bạn hiểu container thực chất chỉ là tiến trình Linux được cô lập bằng `unshare` và `cgroups`.',
    },
  },
  {
    id: 'lres-beej-network',
    title: "Beej's Guide to Network Programming",
    url: 'https://beej.us/guide/bgnet/',
    category: 'network',
    level: 'intermediate',
    format: 'Free Classic Book',
    recommendedOrder: 17,
    relatedLessonId: 'm9-01-routing-netns',
    summary: {
      en: 'Accessible, witty classic explaining IPv4/IPv6, TCP/UDP sockets, DNS resolution, byte ordering, `bind()`, `listen()`, and port exhaustion.',
      vi: 'Cuốn sách kinh điển dễ đọc giải thích tận gốc socket TCP/UDP, DNS, `bind()`/`listen()` và nguyên nhân lỗi Address Already In Use.',
    },
    whyItMatters: {
      en: 'Turns mysterious `ss`, `lsof -i`, and socket binding failures into crystal-clear OS mechanics.',
      vi: 'Giúp bạn nhìn thấu bản chất socket đằng sau các lệnh `ss`, `lsof -i` và xung đột cổng.',
    },
  },
  {
    id: 'lres-brendan-gregg-perf',
    title: 'Brendan Gregg Linux Performance & USE Method',
    url: 'https://www.brendangregg.com/linuxperf.html',
    category: 'performance',
    level: 'advanced',
    format: 'Methodologies & Checklists',
    recommendedOrder: 18,
    relatedLessonId: 'm9-03-use-method-60s',
    summary: {
      en: 'Comprehensive map of Linux kernel performance tools, the Utilization–Saturation–Errors (USE) Method, flame graphs, and 60-second server checklists.',
      vi: 'Bản đồ công cụ phân tích hiệu năng Linux kinh điển, phương pháp USE (Utilization–Saturation–Errors) và checklist 60 giây đầu tiên.',
    },
    whyItMatters: {
      en: 'Industry-standard systematic playbook so you check `uptime`, `dmesg`, `vmstat`, `iostat`, and `free` in the right order.',
      vi: 'Quy trình chuẩn SRE giúp chẩn đoán nghẽn CPU/RAM/I/O có phương pháp thay vì đoán mò.',
    },
  },
  {
    id: 'lres-ebpf-intro',
    title: 'eBPF.io (Programmable Kernel Observability)',
    url: 'https://ebpf.io/what-is-ebpf/',
    category: 'performance',
    level: 'advanced',
    format: 'Architecture Portal',
    relatedLessonId: 'm9-03-use-method-60s',
    summary: {
      en: 'Official portal explaining how modern Linux kernels safely execute sandboxed bytecode hooks for zero-overhead tracing, profiling, and security.',
      vi: 'Cổng chính thức giải thích cơ chế eBPF gắn probe an toàn vào nhân Linux để trace mạng, syscall và hiệu năng không tốn overhead.',
    },
    whyItMatters: {
      en: 'Next evolutionary step beyond `strace` and `tcpdump` for production Kubernetes/SRE observability.',
      vi: 'Bước tiến hiện đại nối tiếp `strace` và `tcpdump` trong vận hành Kubernetes/SRE quy mô lớn.',
    },
  },
  {
    id: 'lres-ostep',
    title: 'OSTEP (Operating Systems: Three Easy Pieces)',
    url: 'https://pages.cs.wisc.edu/~remzi/OSTEP/',
    category: 'kernel',
    level: 'intermediate',
    format: 'University Textbook (Free PDF)',
    recommendedOrder: 19,
    relatedLessonId: 'm9-04-kernel-ring-dmesg',
    summary: {
      en: 'Renowned free university textbook breaking down OS architecture into three pillars: Virtualization (CPU/memory), Concurrency, and Persistence (filesystems/inodes).',
      vi: 'Giáo trình đại học miễn phí nổi tiếng chia HĐH thành 3 mảnh ghép: Ảo hóa (CPU/RAM), Tương tranh và Bền vững (Filesystem/Inode).',
    },
    whyItMatters: {
      en: 'Explains why virtual memory, OOM Killer, copy-on-write fork, and inodes behave the way they do.',
      vi: 'Giải thích tường tận cơ chế bộ nhớ ảo, OOM Killer và lý do đĩa còn GB trống vẫn hết inode.',
    },
  },
  {
    id: 'lres-man7',
    title: 'man7.org (Linux man-pages Upstream)',
    url: 'https://man7.org/linux/man-pages/',
    category: 'reference',
    level: 'advanced',
    format: 'Upstream C / Syscall Manuals',
    relatedLessonId: 'm9-05-strace-missing-config',
    summary: {
      en: 'Michael Kerrisk’s canonical Linux manual pages covering Section 2 system calls (`openat`, `clone`, `epoll`), Section 3 glibc, Section 5 formats, and Section 7 overviews (`namespaces`, `capabilities`).',
      vi: 'Trang tra cứu chính gốc toàn bộ System Call Section 2 (`openat`, `clone`), thư viện chuẩn Section 3 và tổng quan kernel Section 7.',
    },
    whyItMatters: {
      en: 'Direct companion whenever `strace` returns `-1 ENOENT`, `EACCES`, or unfamiliar errno codes.',
      vi: 'Tài liệu tra cứu trực tiếp mỗi khi `strace` trả mã lỗi `ENOENT`, `EACCES` hay hành vi syscall lạ.',
    },
  },
  {
    id: 'lres-lfs',
    title: 'Linux From Scratch (LFS Book)',
    url: 'https://www.linuxfromscratch.org/',
    category: 'distro',
    level: 'advanced',
    format: 'Step-by-Step Build Book',
    relatedLessonId: 'm10-01-stdenv-derivations',
    summary: {
      en: 'Guided manual teaching how a complete Linux distro is bootstrapped cleanly from source tarballs: cross-toolchain, glibc, binutils, gcc, systemd, and kernel.',
      vi: 'Sách hướng dẫn tự biên dịch toàn bộ hệ điều hành Linux từ mã nguồn: cross-compiler, glibc, coreutils, systemd và kernel.',
    },
    whyItMatters: {
      en: 'Demystifies dynamic linking (`glibc`), `/nix/store` bootstraps, and why Nix automates what LFS does manually.',
      vi: 'Hiểu sâu bản chất liên kết động glibc và lý do Nix cách mạng hóa việc đóng gói phần mềm so với build tay.',
    },
  },
  {
    id: 'lres-linux-insides',
    title: 'Linux Insides (Bootloader to Syscalls)',
    url: 'https://0xax.gitbooks.io/linux-insides/content/',
    category: 'kernel',
    level: 'advanced',
    format: 'Deep Kernel Book',
    relatedLessonId: 'm9-04-kernel-ring-dmesg',
    summary: {
      en: 'Detailed walkthrough of how the Linux kernel boots from BIOS/UEFI through protected/long mode, memory paging, interrupts, and syscall dispatch.',
      vi: 'Chuỗi bài giải mã từng bước khởi động của nhân Linux từ UEFI, paging bộ nhớ ảo, ngắt phần cứng đến bảng syscall.',
    },
    whyItMatters: {
      en: 'Ideal bridge for engineers wanting concrete kernel internals rather than high-level abstractions.',
      vi: 'Tài liệu chuyên sâu giúp kỹ sư nhìn rõ kernel hoạt động ra sao ngay trước thời điểm `PID 1` khởi chạy.',
    },
  },
  {
    id: 'lres-kernel-labs',
    title: 'Linux Kernel Teaching (University Labs)',
    url: 'https://linux-kernel-labs.github.io/',
    category: 'kernel',
    level: 'advanced',
    format: 'Lectures + QEMU Labs',
    relatedLessonId: 'm9-04-kernel-ring-dmesg',
    summary: {
      en: 'Structured university course and hands-on QEMU exercises covering kernel modules, system calls, character devices, memory mapping, and filesystems.',
      vi: 'Bài giảng và lab thực hành với QEMU về kernel module, xử lý ngắt, character device và bộ nhớ ảo trong nhân Linux.',
    },
    whyItMatters: {
      en: 'Hands-on bridge between reading kernel theory and modifying/debugging real kernel modules.',
      vi: 'Cầu nối thực hành tuyệt vời giữa việc đọc lý thuyết kernel và viết/gỡ lỗi driver thật.',
    },
  },
  {
    id: 'lres-bootlin',
    title: 'Bootlin Embedded Linux & Kernel Docs',
    url: 'https://bootlin.com/docs/',
    category: 'kernel',
    level: 'advanced',
    format: 'Slides + Elixir Cross-Ref',
    relatedLessonId: 'm9-04-kernel-ring-dmesg',
    summary: {
      en: 'Freely licensed slide decks and Elixir source cross-references on Linux device trees, kernel debugging (`kprobes`, `ftrace`), Buildroot, and Yocto.',
      vi: 'Bộ tài liệu nguồn mở từ kỹ sư nhân Linux: gỡ lỗi kernel (`ftrace`, `kprobes`), Buildroot, hệ thống nhúng và tra mã nguồn Elixir.',
    },
    whyItMatters: {
      en: 'Concise visual engineering slides written by active upstream Linux kernel maintainers.',
      vi: 'Slide cô đọng, trực quan do chính các maintainer của nhân Linux biên soạn.',
    },
  },
  {
    id: 'lres-kernel-org',
    title: 'The Linux Kernel Documentation (docs.kernel.org)',
    url: 'https://docs.kernel.org/',
    category: 'kernel',
    level: 'advanced',
    format: 'Official Upstream Docs',
    relatedLessonId: 'm9-02-namespaces-containers',
    summary: {
      en: 'Authoritative upstream kernel specification for `cgroups v2`, `/proc` sysctls, networking stack tunables, filesystems, and security LSMs.',
      vi: 'Đặc tả chính gốc từ cây mã nguồn kernel cho `cgroup v2`, tham số `/proc/sys`, mạng, filesystem và phân hệ bảo mật.',
    },
    whyItMatters: {
      en: 'Primary source of truth when tuning sysctls or verifying exact `cgroup v2` memory limits.',
      vi: 'Nguồn chân lý cao nhất khi tinh chỉnh `/proc/sys` hoặc giới hạn tài nguyên `cgroup v2`.',
    },
  },
  {
    id: 'lres-gentoo-handbook',
    title: 'Gentoo Handbook (Source-Based Meta-Distro)',
    url: 'https://wiki.gentoo.org/wiki/Handbook:Main_Page',
    category: 'distro',
    level: 'advanced',
    format: 'Distro Architecture Guide',
    recommendedOrder: 20,
    relatedLessonId: 'm6-05-nix-linux-distros',
    summary: {
      en: 'Iconic walkthrough explaining USE flags, Portage overlays, partition layouts, bootloaders, and kernel configuration choices step-by-step.',
      vi: 'Cẩm nang nổi tiếng về USE flags, cấu trúc overlay, phân vùng ổ đĩa, initramfs và biên dịch tùy biến hệ thống.',
    },
    whyItMatters: {
      en: 'Deeply clarifies why Nix builds packages from source descriptions + binary caches while giving you Gentoo-level customizability without multi-hour recompiles.',
      vi: 'Giúp hiểu mối liên hệ trực tiếp với overlays của Nix: tùy biến sâu như Gentoo nhưng có binary cache tức thì.',
    },
  },
];
