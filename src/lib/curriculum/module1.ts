import { getNode } from '../linux/vfs';
import type { LessonDef, QuizDef } from './types';

export const MODULE_1_LESSONS: LessonDef[] = [
  {
    id: 'm1-00a-what-is-linux',
    moduleId: 1,
    order: 1,
    title: { en: 'What Is Linux? Kernel, Distros, Terminal & Shell', vi: 'Linux là gì? Kernel, Distro, Terminal & Shell' },
    shortTitle: { en: 'What Is Linux?', vi: 'Linux là gì?' },
    commands: ['uname -a', 'cat /etc/os-release', 'echo $SHELL'],
    diagramKind: 'filesystem',
    scenario: 'linux-foundations-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Welcome to **Linux & Nix Lab**. Before memorizing terminal commands, build the mental map of **what Linux actually is** and how Kernel, Distro, Terminal, and Shell fit together.',
        vi: 'Chào mừng đến với **Linux & Nix Lab**. Trước khi học thuộc lệnh, hãy nắm vững bức tranh gốc: **Linux thực chất là gì**, và Kernel, Distro, Terminal khác gì nhau.',
      },
      realWorldWhy: {
        en: 'Linux runs ~96% of cloud servers, containers, Android phones, and supercomputers. Understanding the layers lets you move effortlessly across Ubuntu, Arch, Fedora, or NixOS.',
        vi: 'Linux vận hành hầu hết máy chủ cloud, container, Android và hệ thống DevOps/SRE. Hiểu đúng kiến trúc 4 tầng giúp bạn dùng mượt mọi bản Linux từ Ubuntu, Arch đến NixOS.',
      },
      concepts: ['Linux Kernel', 'GNU/Userspace', 'Linux Distros', 'Terminal vs Shell ($SHELL)'],
    },
    steps: [
      {
        id: 'm1-00a-s1',
        title: { en: '4 Layers: Hardware → Kernel → OS Distro → Shell', vi: '4 Lớp: Phần cứng → Kernel → Distro → Shell' },
        badge: { en: 'BIG PICTURE', vi: 'BỨC TRANH LỚN' },
        narrative: {
          en: 'Strictly speaking, **Linux** is the **Kernel** — the core program managing CPU, RAM, disks, and hardware devices. Pairing the Kernel with system tools, libraries, and a package manager creates a **Distribution (Distro)** such as Ubuntu, Debian, Fedora, Arch, Alpine, or NixOS.',
          vi: 'Nói chính xác, **Linux** là **Kernel (Nhân)** — phần mềm lõi điều phối CPU, RAM, ổ đĩa và thiết bị. Ghép Kernel cùng bộ công cụ hệ thống (GNU/coreutils) và trình quản lý gói tạo thành một **Bản phân phối (Distro)** như Ubuntu, Debian, Fedora, Arch, Alpine hay NixOS.',
        },
        notice: {
          en: '**Terminal** is the window app drawing text on your screen; **Shell** (`bash`, `zsh`, `fish`) is the command interpreter program running inside it.',
          vi: '**Terminal** chỉ là cửa sổ hiển thị chữ; còn **Shell** (`bash`, `zsh`, `fish`) mới là chương trình đọc và thực thi lệnh bạn gõ bên trong.',
        },
        codeWalkthrough: {
          title: { en: 'The 4 layers of a running Linux machine', vi: 'Kiến trúc 4 tầng của một hệ thống Linux' },
          language: 'output',
          filename: 'linux-stack',
          lines: [
            { line: '[4] Terminal Emulator  -> Window/UI (Ghostty, iTerm2, GNOME Terminal)', note: { en: 'Only draws characters and sends keyboard keystrokes.', vi: 'Chỉ làm nhiệm vụ vẽ ký tự lên màn hình và truyền phím gõ.' } },
            { line: '[3] Shell (/bin/bash)  -> Command interpreter parsing commands & pipes', note: { en: 'Reads your commands, expands `$VARS`/`*`, and launches programs.', vi: 'Phiên dịch lệnh, mở rộng `$VAR`/`*` rồi gọi chương trình thực thi.' }, highlight: true },
            { line: '[2] Userspace / Distro -> Coreutils (`ls`), systemd, package manager (`apt`/`nix`)', note: { en: 'Distros differ mainly in init/package tools and release cadence.', vi: 'Các Distro khác nhau chủ yếu ở trình quản lý gói và triết lý cấu hình.' } },
            { line: '[1] Linux Kernel       -> Manages CPU, RAM, Filesystems, Network & Hardware', note: { en: 'Shared foundation underneath Ubuntu, Arch, Fedora, Android & NixOS.', vi: 'Nền tảng chung bên dưới cả Ubuntu, Arch, Fedora, Android lẫn NixOS.' }, highlight: true },
          ],
        },
      },
      {
        id: 'm1-00a-s2',
        title: { en: 'Inspect the Live Linux Kernel', vi: 'Kiểm tra Nhân Linux đang chạy' },
        badge: { en: 'KERNEL', vi: 'NHÂN HỆ THỐNG' },
        narrative: {
          en: 'Query the active Linux kernel version and CPU architecture directly from the terminal using `uname -a`.',
          vi: 'Hỏi hệ điều hành phiên bản Kernel Linux và kiến trúc CPU đang chạy bằng lệnh `uname -a`.',
        },
        task: {
          prompt: { en: 'Print the kernel name, release, and architecture with `uname -a`.', vi: 'In thông tin kernel và kiến trúc CPU bằng `uname -a`.' },
          suggestedCmd: 'uname -a',
          hint: { en: 'Type `uname -a` and press Enter.', vi: 'Gõ `uname -a` rồi nhấn Enter.' },
          validate: ({ result }) => !result.error && result.output.includes('Linux'),
        },
      },
      {
        id: 'm1-00a-s3',
        title: { en: 'Identify Your Linux Distribution', vi: 'Xác định Bản phân phối (Distro)' },
        badge: { en: 'DISTRO', vi: 'DISTRO' },
        narrative: {
          en: 'Every modern Linux distribution publishes its name and version inside `/etc/os-release`. Read it to see which distro sits above the kernel.',
          vi: 'Mọi distro Linux hiện đại đều khai báo danh tính trong file chuẩn `/etc/os-release`. Hãy đọc file này để xem distro nào đang chạy phía trên kernel.',
        },
        task: {
          prompt: { en: 'Read distro metadata via `cat /etc/os-release`.', vi: 'Đọc thông tin distro bằng `cat /etc/os-release`.' },
          suggestedCmd: 'cat /etc/os-release',
          hint: { en: 'Run `cat /etc/os-release`.', vi: 'Chạy `cat /etc/os-release`.' },
          validate: ({ result }) => !result.error && result.output.includes('PRETTY_NAME'),
        },
      },
      {
        id: 'm1-00a-s4',
        title: { en: 'Verify Your Active Command Shell', vi: 'Kiểm tra Shell đang thông dịch lệnh' },
        badge: { en: 'SHELL', vi: 'SHELL' },
        narrative: {
          en: 'Print the `$SHELL` environment variable to see which shell binary parses your commands and scripts.',
          vi: 'In biến môi trường `$SHELL` để kiểm tra chương trình shell mặc định đang lắng nghe lệnh của bạn.',
        },
        task: {
          prompt: { en: 'Display your default shell path with `echo $SHELL`.', vi: 'Xem đường dẫn shell mặc định bằng `echo $SHELL`.' },
          suggestedCmd: 'echo $SHELL',
          hint: { en: 'Run `echo $SHELL`.', vi: 'Chạy `echo $SHELL`.' },
          validate: ({ result }) => !result.error && result.output.includes('/bash'),
        },
      },
    ],
  },
  {
    id: 'm1-00b-linux-fhs-map',
    moduleId: 1,
    order: 2,
    title: { en: 'Real Linux Filesystem Map (FHS)', vi: 'Bản đồ Hệ thống Tệp Linux thật (FHS)' },
    shortTitle: { en: 'Real FHS Map', vi: 'Bản đồ FHS thật' },
    commands: ['ls /', 'ls /etc', 'cat /proc/uptime', 'ls /dev'],
    diagramKind: 'filesystem',
    scenario: 'linux-fhs-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Before exploring our playful `/home/zoo` practice tree, see the **real Linux root `/` directory standard (FHS)** shared across Ubuntu, Arch, Fedora, and Debian.',
        vi: 'Trước khi vào khu thực hành `/home/zoo`, hãy nắm **cấu trúc thư mục gốc `/` thật theo chuẩn FHS** mà mọi server Ubuntu, Debian, Arch, Fedora đều tuân theo.',
      },
      realWorldWhy: {
        en: 'When an app breaks in production, knowing that configs live in `/etc`, logs live in `/var/log`, and kernel telemetry lives in `/proc` saves minutes of blind searching.',
        vi: 'Khi server gặp sự cố, biết chắc file cấu hình nằm ở `/etc`, log nằm ở `/var/log` và thông số kernel nằm ở `/proc` giúp bạn đi thẳng tới đúng chỗ.',
      },
      concepts: ['/etc (configs)', '/var (logs/state)', '/proc & /sys (kernel RAM)', '/dev (devices)'],
    },
    steps: [
      {
        id: 'm1-00b-s1',
        title: { en: 'Everything Lives Under One Root (/)', vi: 'Cây thư mục Thống nhất từ Gốc (/)' },
        badge: { en: 'FHS MAP', vi: 'BẢN ĐỒ FHS' },
        narrative: {
          en: 'Linux has no `C:` or `D:` drives. Every physical disk, virtual filesystem, and hardware device mounts under `/`. List `/` first to survey the real root layout.',
          vi: 'Linux không chia ổ `C:`, `D:`. Mọi phân vùng ổ đĩa và thiết bị đều gắn vào chung một gốc `/`. Hãy liệt kê `/` để quan sát bản đồ chuẩn FHS.',
        },
        codeWalkthrough: {
          title: { en: 'Standard Linux Root Directories (FHS)', vi: 'Chức năng các thư mục chuẩn dưới /' },
          language: 'output',
          filename: '/ (Filesystem Hierarchy Standard)',
          lines: [
            { line: '/bin   /usr   -> User binaries (`ls`, `bash`, `curl`)', note: { en: 'Executable programs installed by the OS or package manager.', vi: 'Chứa các file chương trình thực thi cài cho hệ thống.' } },
            { line: '/etc          -> System configuration text files (`hosts`, `nginx`, `nixos`)', note: { en: 'Almost all server configuration files live under `/etc`.', vi: 'Nơi tập trung hầu hết file cấu hình hệ thống.' }, highlight: true },
            { line: '/var          -> Variable runtime data & logs (`/var/log/syslog`)', note: { en: 'Growing files such as logs, databases, and caches.', vi: 'Dữ liệu thay đổi liên tục: nhật ký log, database, cache.' } },
            { line: '/home  /root  -> Personal user folders (`/home/zoo`) vs Admin home (`/root`)', note: { en: 'Notice `root` has its own `/root` home outside `/home`.', vi: 'Lưu ý tài khoản `root` có nhà riêng tại `/root` chứ không nằm trong `/home`.' } },
            { line: '/dev  /proc   -> Virtual files exposing hardware devices & live Kernel RAM', note: { en: '"Everything is a file": reading `/proc` queries the kernel live!', vi: '"Mọi thứ đều là file": đọc `/proc` là hỏi trực tiếp RAM của Kernel!' }, highlight: true },
          ],
        },
        task: {
          prompt: { en: 'List the standard top-level directories under `/` using `ls /`.', vi: 'Liệt kê các thư mục chuẩn ở gốc hệ thống bằng `ls /`.' },
          suggestedCmd: 'ls /',
          hint: { en: 'Run `ls /`.', vi: 'Chạy `ls /`.' },
          validate: ({ result }) =>
            !result.error && result.output.includes('etc') && result.output.includes('proc'),
        },
      },
      {
        id: 'm1-00b-s2',
        title: { en: 'Inspect /etc (System Configurations)', vi: 'Khám phá /etc (Nơi chứa File Cấu hình)' },
        badge: { en: 'CONFIGS', vi: 'CẤU HÌNH' },
        narrative: {
          en: 'Unlike Windows Registry, Linux stores configuration as plain text files inside `/etc` (`hosts`, `passwd`, `os-release`, `nixos/configuration.nix`).',
          vi: 'Thay vì Registry đóng kín, Linux lưu hầu hết cấu hình dạng file văn bản thuần trong `/etc` (`hosts`, `passwd`, `os-release`, `nixos/configuration.nix`).',
        },
        task: {
          prompt: { en: 'List system config files inside `/etc` with `ls /etc`.', vi: 'Xem các file cấu hình trong `/etc` bằng `ls /etc`.' },
          suggestedCmd: 'ls /etc',
          hint: { en: 'Run `ls /etc`.', vi: 'Chạy `ls /etc`.' },
          validate: ({ result }) => !result.error && result.output.includes('passwd'),
        },
      },
      {
        id: 'm1-00b-s3',
        title: { en: 'Read Live Kernel Telemetry via /proc', vi: 'Đọc dữ liệu Kernel sống qua /proc' },
        badge: { en: 'KERNEL FS', vi: 'FILE ẢO KERNEL' },
        narrative: {
          en: '`/proc` and `/sys` do not occupy disk sectors — the Linux Kernel generates their files on the fly in RAM! Reading `/proc/uptime` reads live uptime seconds straight from kernel memory.',
          vi: '`/proc` và `/sys` không tốn dung lượng ổ cứng — Linux Kernel tự sinh chúng trực tiếp trong RAM! Khi bạn mở `/proc/uptime`, bạn đang đọc số giây chạy máy trực tiếp từ bộ nhớ nhân.',
        },
        task: {
          prompt: { en: 'Read live kernel uptime from `/proc/uptime` via `cat /proc/uptime`.', vi: 'Đọc thời gian hoạt động từ kernel bằng `cat /proc/uptime`.' },
          suggestedCmd: 'cat /proc/uptime',
          hint: { en: 'Run `cat /proc/uptime`.', vi: 'Chạy `cat /proc/uptime`.' },
          validate: ({ result }) => !result.error && result.output.includes('.42'),
        },
      },
      {
        id: 'm1-00b-s4',
        title: { en: 'Why Linux Says "Everything Is a File" (/dev)', vi: 'Hiểu câu nói "Mọi thứ đều là File" (/dev)' },
        badge: { en: 'DEVICES', vi: 'THIẾT BỊ' },
        narrative: {
          en: 'In Linux, even disks (`/dev/sda`), consoles (`/dev/tty0`), and the data-discard sink (`/dev/null`) appear as paths inside `/dev` so standard read/write tools work uniformly.',
          vi: 'Trên Linux, ngay cả ổ đĩa (`/dev/sda`), màn hình console (`/dev/tty0`) và hố đen bỏ qua dữ liệu (`/dev/null`) đều hiện thành file trong `/dev` để mọi công cụ đọc/ghi dùng chung một giao diện.',
        },
        task: {
          prompt: { en: 'List device nodes inside `/dev` using `ls /dev`.', vi: 'Liệt kê các thiết bị ảo trong `/dev` bằng `ls /dev`.' },
          suggestedCmd: 'ls /dev',
          hint: { en: 'Run `ls /dev`.', vi: 'Chạy `ls /dev`.' },
          validate: ({ result }) => !result.error && result.output.includes('null'),
        },
      },
    ],
  },
  {
    id: 'm1-01-intro',
    moduleId: 1,
    order: 3,
    title: { en: 'Module 1 Introduction', vi: 'Nhập môn Linux & Lệnh đầu tiên' },
    shortTitle: { en: 'Introduction', vi: 'Nhập môn' },
    commands: ['ls'],
    diagramKind: 'filesystem',
    scenario: 'animals-dir',
    bridgeIntro: {
      fromPrev: {
        en: 'You now understand what Linux is (Kernel + Distro + Shell) and the global `/` FHS map. Now step into your personal practice folder `/home/zoo/animals` to master everyday file manipulation.',
        vi: 'Bạn đã nắm bản chất Linux (Kernel + Distro + Shell) và bản đồ FHS `/` toàn cục. Giờ hãy bước vào thư mục thực hành `/home/zoo/animals` để rèn phản xạ gõ lệnh.',
      },
      realWorldWhy: {
        en: 'Command fluency starts cleanly inside a safe `/home` sandbox where you can create, rename, and explore without risk.',
        vi: 'Sự thuần thục bắt đầu trong thư mục cá nhân `/home`, nơi bạn thoải mái thử nghiệm lệnh mà không sợ ảnh hưởng tới hệ thống.',
      },
      concepts: ['Case-sensitive commands', 'Flags & arguments', 'ls', 'pwd'],
    },
    steps: [
      {
        id: 'm1-01-s1',
        title: { en: 'Welcome to the Zoo Shell', vi: 'Chào mừng đến Zoo Shell' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'A Linux terminal is a conversation with the operating system: you type a short command, press Enter, and the system updates files or prints an answer.',
          vi: 'Terminal Linux là nơi bạn trò chuyện trực tiếp với hệ điều hành: bạn gõ một lệnh ngắn, nhấn Enter, và hệ thống cập nhật file hoặc trả kết quả ngay.',
        },
        notice: {
          en: 'Unlike the old static simulator, every command you run here mutates a real in-browser Linux filesystem and updates the isometric diagram live.',
          vi: 'Khác với bản mô phỏng tĩnh cũ, mọi lệnh bạn gõ ở đây đều tác động lên hệ thống file Linux thật trong trình duyệt và cập nhật sơ đồ 3D theo thời gian thực.',
        },
      },
      {
        id: 'm1-01-s2',
        title: { en: 'Command Anatomy', vi: 'Cấu trúc một lệnh Linux' },
        badge: { en: 'SYNTAX', vi: 'CÚ PHÁP' },
        narrative: {
          en: 'Commands follow a simple pattern: `command` followed by optional `-flags` and `arguments`. Everything in Linux is case-sensitive — `LS` is not `ls`.',
          vi: 'Mọi lệnh đều tuân theo mẫu gọn nhẹ: `lệnh` + `-tùy_chọn` (tùy chọn) + `đối_số`. Linux phân biệt chữ hoa và thường — gõ `LS` sẽ báo lỗi không tìm thấy lệnh.',
        },
        visualFocus: { highlightPaths: ['/home/zoo/animals'] },
      },
      {
        id: 'm1-01-s3',
        title: { en: 'Look Around First', vi: 'Quan sát xung quanh trước' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'You are currently standing inside `/home/zoo/animals`. Run `ls` to list every animal file and enclosure folder around you.',
          vi: 'Bạn đang đứng bên trong thư mục `/home/zoo/animals`. Hãy chạy lệnh `ls` để liệt kê toàn bộ tập tin thú và chuồng trại xung quanh.',
        },
        task: {
          prompt: { en: 'List the contents of your current folder.', vi: 'Liệt kê nội dung thư mục hiện tại.' },
          suggestedCmd: 'ls',
          hint: { en: 'Type `ls` and press Enter.', vi: 'Gõ `ls` rồi nhấn Enter.' },
          validate: ({ result }) => !result.error && result.action.type === 'ls',
        },
      },
      {
        id: 'm1-01-s4',
        title: { en: 'Check Your Current Path', vi: 'Kiểm tra vị trí hiện tại' },
        badge: { en: 'NAVIGATE', vi: 'ĐIỀU HƯỚNG' },
        narrative: {
          en: 'Before creating or deleting anything, verify where you are standing with `pwd` (Print Working Directory).',
          vi: 'Trước khi tạo hay xóa bất kỳ thứ gì, hãy kiểm tra mình đang đứng ở đâu bằng lệnh `pwd` (Print Working Directory).',
        },
        task: {
          prompt: { en: 'Print the full working directory path.', vi: 'In ra đường dẫn đầy đủ nơi bạn đang đứng.' },
          suggestedCmd: 'pwd',
          hint: { en: 'Type `pwd` and press Enter.', vi: 'Gõ `pwd` rồi nhấn Enter.' },
          validate: ({ result }) => !result.error && result.action.type === 'pwd',
        },
      },
    ],
  },
  {
    id: 'm1-02-directory-structure',
    moduleId: 1,
    order: 4,
    title: { en: 'Directory Structure', vi: 'Cấu trúc cây thư mục' },
    shortTitle: { en: 'Directory Tree', vi: 'Cây thư mục' },
    commands: ['/', 'ls'],
    diagramKind: 'filesystem',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm1-02-s1',
        title: { en: 'The Upside-Down Tree', vi: 'Cây thư mục lộn ngược' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'Linux organizes every folder and file under a single root named `/` (forward slash). There are no drive letters like `C:` or `D:`.',
          vi: 'Linux sắp xếp mọi thư mục và tập tin dưới một gốc duy nhất gọi là `/` (dấu gạch chéo thuận). Không hề có khái niệm ổ đĩa `C:` hay `D:`.',
        },
        visualFocus: { highlightPaths: ['/home/zoo', '/home/zoo/animals'] },
      },
      {
        id: 'm1-02-s2',
        title: { en: 'Branches Under /home/zoo', vi: 'Các nhánh dưới /home/zoo' },
        badge: { en: 'STRUCTURE', vi: 'CẤU TRÚC' },
        narrative: {
          en: 'Inside `/home/zoo`, the `animals` folder holds animal files alongside sub-enclosures (`primates`, `cats`, `reptiles`). Directories end with `/` when listed.',
          vi: 'Bên trong `/home/zoo`, thư mục `animals` chứa các file con thú cùng các chuồng con (`primates`, `cats`, `reptiles`). Thư mục luôn có dấu `/` ở cuối khi liệt kê.',
        },
        visualFocus: {
          highlightPaths: [
            '/home/zoo/animals/primates',
            '/home/zoo/animals/cats',
            '/home/zoo/animals/reptiles',
          ],
        },
      },
      {
        id: 'm1-02-s3',
        title: { en: 'Peek Inside a Subfolder', vi: 'Nhìn vào một nhánh con' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'You do not have to walk into a folder just to see what is inside. Pass `primates` as an argument to `ls`.',
          vi: 'Bạn không cần bước vào trong thư mục chỉ để xem bên trong có gì. Hãy truyền tên `primates` làm đối số cho lệnh `ls`.',
        },
        task: {
          prompt: { en: 'List the contents of `primates` without moving into it.', vi: 'Liệt kê nội dung trong `primates` mà không cần chuyển vào đó.' },
          suggestedCmd: 'ls primates',
          hint: { en: 'Run `ls primates`.', vi: 'Chạy lệnh `ls primates`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'ls' && result.output.includes('chimp'),
        },
      },
      {
        id: 'm1-02-s4',
        title: { en: 'Inspect the Parent Home Folder', vi: 'Xem thư mục cha' },
        badge: { en: 'EXPLORE', vi: 'KHÁM PHÁ' },
        narrative: {
          en: 'Every directory also connects upward to its parent folder via `/home/zoo` or `..`. Peek inside `/home/zoo` now.',
          vi: 'Mỗi thư mục đều nối ngược lên thư mục cha như `/home/zoo` hay `..`. Hãy xem thử bên trong `/home/zoo` có những gì.',
        },
        task: {
          prompt: { en: 'List the contents of `/home/zoo`.', vi: 'Liệt kê nội dung của `/home/zoo`.' },
          suggestedCmd: 'ls /home/zoo',
          hint: { en: 'Run `ls /home/zoo` or `ls ..`.', vi: 'Chạy `ls /home/zoo` hoặc `ls ..`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'ls' && result.output.includes('notes.txt'),
        },
      },
    ],
  },
  {
    id: 'm1-03-ls',
    moduleId: 1,
    order: 5,
    title: { en: 'List Directory (ls)', vi: 'Liệt kê thư mục (ls)' },
    shortTitle: { en: 'List (ls)', vi: 'Liệt kê (ls)' },
    commands: ['ls', 'ls -l', 'ls -a'],
    diagramKind: 'filesystem',
    scenario: 'home-root',
    steps: [
      {
        id: 'm1-03-s1',
        title: { en: 'Beyond Plain Filenames', vi: 'Không chỉ có tên file' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'By default `ls` shows only visible filenames. Adding single-letter flags unlocks permissions, file sizes, timestamps, and hidden configuration files.',
          vi: 'Mặc định `ls` chỉ hiện tên file thường. Thêm các cờ (flag) một chữ cái sẽ mở khóa quyền truy cập, dung lượng, ngày sửa và cả file ẩn.',
        },
      },
      {
        id: 'm1-03-s2',
        title: { en: 'Long Format with -l', vi: 'Chi tiết đầy đủ với -l' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Try `ls -l` to inspect one item per line: mode bits (`-rw-r--r--`), owner (`zoo`), group (`keepers`), byte size, and modified time.',
          vi: 'Thử chạy `ls -l` để xem từng dòng chi tiết: chuỗi quyền (`-rw-r--r--`), chủ sở hữu (`zoo`), nhóm (`keepers`), kích thước byte và giờ chỉnh sửa.',
        },
        task: {
          prompt: { en: 'Display the long listing of `/home/zoo`.', vi: 'Hiển thị danh sách chi tiết của `/home/zoo`.' },
          suggestedCmd: 'ls -l',
          hint: { en: 'Run `ls -l`.', vi: 'Chạy `ls -l`.' },
          validate: ({ rawCommand, result }) =>
            !result.error &&
            result.action.type === 'ls' &&
            rawCommand.includes('-l') &&
            result.output.includes('keepers'),
        },
      },
      {
        id: 'm1-03-s3',
        title: { en: 'Reveal Hidden Dotfiles (-a)', vi: 'Hé lộ file ẩn với -a' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Files whose names start with a dot (like `.bashrc`) stay hidden from plain `ls` to keep directories clean. Add `-a` (all) to reveal them.',
          vi: 'Các file bắt đầu bằng dấu chấm (như `.bashrc`) được giấu khỏi lệnh `ls` thường để thư mục gọn gàng. Thêm `-a` (all) để hiện toàn bộ.',
        },
        notice: {
          en: 'You can combine flags together: `ls -la` means both long format and all hidden files!',
          vi: 'Bạn có thể ghép nhiều cờ lại với nhau: `ls -la` vừa xem chi tiết vừa hiện cả file ẩn!',
        },
        task: {
          prompt: { en: 'Reveal hidden files in `/home/zoo`.', vi: 'Hiển thị các tập tin ẩn trong `/home/zoo`.' },
          suggestedCmd: 'ls -a',
          hint: { en: 'Run `ls -a` or `ls -la`.', vi: 'Chạy `ls -a` hoặc `ls -la`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'ls' && result.output.includes('.bashrc'),
        },
      },
      {
        id: 'm1-03-s4',
        title: { en: 'Combine -l and -a', vi: 'Kết hợp -l và -a' },
        badge: { en: 'POWER FLAG', vi: 'GHÉP CỜ' },
        narrative: {
          en: 'Run `ls -la` to inspect permissions and sizes of both normal and hidden files in a single glance.',
          vi: 'Chạy `ls -la` để xem cùng lúc phân quyền và dung lượng của cả file thường lẫn file ẩn.',
        },
        task: {
          prompt: { en: 'Run combined long + hidden listing.', vi: 'Chạy lệnh liệt kê chi tiết kèm file ẩn.' },
          suggestedCmd: 'ls -la',
          hint: { en: 'Type `ls -la`.', vi: 'Gõ `ls -la`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'ls' &&
            result.output.includes('.zoo_secret') &&
            result.output.includes('keepers'),
        },
      },
    ],
  },
  {
    id: 'm1-04-more',
    moduleId: 1,
    order: 6,
    title: { en: 'View File Contents (more)', vi: 'Xem nội dung file (more)' },
    shortTitle: { en: 'View (more)', vi: 'Xem file (more)' },
    commands: ['more'],
    diagramKind: 'pager',
    scenario: 'home-root',
    steps: [
      {
        id: 'm1-04-s1',
        title: { en: 'Reading Text Inside Files', vi: 'Đọc văn bản bên trong tập tin' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: '`ls` only tells you filenames exist. To read what is written inside a text file one screenful at a time, Unix introduced `more`.',
          vi: '`ls` chỉ cho biết tên file đang tồn tại. Để đọc nội dung bên trong từng trang màn hình, Unix cung cấp lệnh `more`.',
        },
        visualFocus: { pagerFile: '/home/zoo/notes.txt' },
      },
      {
        id: 'm1-04-s2',
        title: { en: 'Open notes.txt with more', vi: 'Mở notes.txt bằng more' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'In real terminals, Space advances a page and `q` quits. Here in our interactive viewer, run `more notes.txt` to inspect the morning keeper checklist.',
          vi: 'Trên terminal thật, phím Space lật trang tiếp theo và `q` để thoát. Tại đây, hãy chạy `more notes.txt` để mở danh sách kiểm tra buổi sáng.',
        },
        task: {
          prompt: { en: 'Read `notes.txt` using `more`.', vi: 'Đọc file `notes.txt` bằng lệnh `more`.' },
          suggestedCmd: 'more notes.txt',
          hint: { en: 'Run `more notes.txt`.', vi: 'Chạy `more notes.txt`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'more' && result.output.includes('lion enclosure'),
        },
      },
      {
        id: 'm1-04-s3',
        title: { en: 'Read an Animal Card', vi: 'Đọc thẻ thông tin thú' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'You can pass a subpath directly to `more` without leaving `/home/zoo`. Inspect `animals/lion`.',
          vi: 'Bạn có thể truyền đường dẫn con thẳng vào `more` mà không cần rời `/home/zoo`. Hãy xem thử `animals/lion`.',
        },
        task: {
          prompt: { en: 'View the contents of `animals/lion`.', vi: 'Xem nội dung file `animals/lion`.' },
          suggestedCmd: 'more animals/lion',
          hint: { en: 'Type `more animals/lion`.', vi: 'Gõ `more animals/lion`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'more' && result.output.includes('Panthera leo'),
        },
      },
      {
        id: 'm1-04-s4',
        title: { en: 'Directories Are Not Text Files', vi: 'Thư mục không phải file văn bản' },
        badge: { en: 'TAKEAWAY', vi: 'LƯU Ý' },
        narrative: {
          en: '`more` expects a regular file. Trying `more animals` returns `Is a directory` because folders hold entries rather than text lines.',
          vi: '`more` chỉ đọc file văn bản. Nếu chạy `more animals`, hệ thống báo `Is a directory` vì thư mục chứa danh sách mục con chứ không chứa chữ.',
        },
        notice: {
          en: 'Use `ls` for directories, and `more` or `cat` for text files.',
          vi: 'Dùng `ls` cho thư mục, và dùng `more` hoặc `cat` cho tập tin văn bản.',
        },
      },
    ],
  },
  {
    id: 'm1-05-mkdir',
    moduleId: 1,
    order: 7,
    title: { en: 'Create Directory (mkdir)', vi: 'Tạo thư mục mới (mkdir)' },
    shortTitle: { en: 'Create (mkdir)', vi: 'Tạo (mkdir)' },
    commands: ['mkdir'],
    diagramKind: 'filesystem',
    scenario: 'mkdir-clean',
    steps: [
      {
        id: 'm1-05-s1',
        title: { en: 'Building New Enclosures', vi: 'Xây thêm chuồng mới' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'To organize files cleanly, create new folders with `mkdir` (Make Directory). In the diagram, a new folder extrudes as an elevated isometric tray.',
          vi: 'Để sắp xếp file gọn gàng, ta tạo thư mục mới bằng `mkdir` (Make Directory). Trên sơ đồ, thư mục mới sẽ nhô lên thành một khay isometric nổi bật.',
        },
      },
      {
        id: 'm1-05-s2',
        title: { en: 'Create the birds Folder', vi: 'Tạo thư mục birds' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'You are inside `/home/zoo/animals`. Create a `birds` directory for winged residents and watch it appear on the Zoo grid.',
          vi: 'Bạn đang ở trong `/home/zoo/animals`. Hãy tạo thư mục `birds` cho khu vực chim và quan sát nó mọc lên trên sơ đồ.',
        },
        task: {
          prompt: { en: 'Create a directory named `birds`.', vi: 'Tạo thư mục mới tên là `birds`.' },
          suggestedCmd: 'mkdir birds',
          hint: { en: 'Run `mkdir birds`.', vi: 'Chạy `mkdir birds`.' },
          validate: ({ result }) =>
            !result.error && getNode(result.nextState.root, '/home/zoo/animals/birds')?.kind === 'dir',
        },
      },
      {
        id: 'm1-05-s3',
        title: { en: 'Nested Creation with -p', vi: 'Tạo lồng nhiều cấp với -p' },
        badge: { en: 'FLAG -P', vi: 'CỜ -P' },
        narrative: {
          en: 'Normally `mkdir` fails if the parent directory does not exist yet. Passing `-p` builds any missing parent folders automatically.',
          vi: 'Thông thường `mkdir` sẽ báo lỗi nếu thư mục cha chưa có. Thêm `-p` giúp tạo luôn cả chuỗi thư mục cha còn thiếu trong một lần.',
        },
        task: {
          prompt: { en: 'Create nested `aquatic/otters` in one command.', vi: 'Tạo lồng `aquatic/otters` chỉ với một lệnh.' },
          suggestedCmd: 'mkdir -p aquatic/otters',
          hint: { en: 'Run `mkdir -p aquatic/otters`.', vi: 'Chạy `mkdir -p aquatic/otters`.' },
          validate: ({ result }) =>
            !result.error &&
            getNode(result.nextState.root, '/home/zoo/animals/aquatic/otters')?.kind === 'dir',
        },
      },
      {
        id: 'm1-05-s4',
        title: { en: 'Naming Rules', vi: 'Quy tắc đặt tên' },
        badge: { en: 'TAKEAWAY', vi: 'LƯU Ý' },
        narrative: {
          en: 'Avoid spaces in Linux folder names (`sea_otters` instead of `sea otters`), because spaces split arguments unless quoted.',
          vi: 'Tránh dùng dấu cách khi đặt tên thư mục Linux (dùng `sea_otters` thay vì `sea otters`), vì dấu cách tách câu lệnh thành nhiều đối số.',
        },
      },
    ],
  },
  {
    id: 'm1-06-mv',
    moduleId: 1,
    order: 8,
    title: { en: 'Move & Rename (mv)', vi: 'Di chuyển & Đổi tên (mv)' },
    shortTitle: { en: 'Move (mv)', vi: 'Di chuyển (mv)' },
    commands: ['mv'],
    diagramKind: 'filesystem',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm1-06-s1',
        title: { en: 'One Command, Two Jobs', vi: 'Một lệnh, hai công dụng' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'In Linux, renaming a file and moving a file to another directory are the exact same operation (`mv source destination`).',
          vi: 'Trong Linux, đổi tên file và di chuyển file sang thư mục khác đều dùng chung một lệnh `mv nguồn đích`.',
        },
        notice: {
          en: 'If `destination` is an existing folder, `mv` places the item inside it. Otherwise, `mv` renames the item to `destination`.',
          vi: 'Nếu `đích` là một thư mục có sẵn, `mv` sẽ dời file vào bên trong. Nếu không, `mv` đổi tên file thành `đích`.',
        },
      },
      {
        id: 'm1-06-s2',
        title: { en: 'Rename cat to kitty', vi: 'Đổi tên cat thành kitty' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Look at `cat` in `/home/zoo/animals`. Rename it to `kitty` without leaving the folder.',
          vi: 'Nhìn vào tập tin `cat` trong `/home/zoo/animals`. Hãy đổi tên nó thành `kitty` ngay tại chỗ.',
        },
        task: {
          prompt: { en: 'Rename `cat` to `kitty`.', vi: 'Đổi tên `cat` thành `kitty`.' },
          suggestedCmd: 'mv cat kitty',
          hint: { en: 'Run `mv cat kitty`.', vi: 'Chạy `mv cat kitty`.' },
          validate: ({ result }) =>
            !result.error &&
            getNode(result.nextState.root, '/home/zoo/animals/cat') === null &&
            getNode(result.nextState.root, '/home/zoo/animals/kitty')?.kind === 'file',
        },
      },
      {
        id: 'm1-06-s3',
        title: { en: 'Move kitty Into cats/', vi: 'Chuyển kitty vào cats/' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Since `cats` is an existing directory, `mv kitty cats/` relocates the file right inside the `cats` enclosure.',
          vi: 'Vì `cats` đã là một thư mục tồn tại, chạy `mv kitty cats/` sẽ dời thẳng `kitty` vào bên trong chuồng `cats`.',
        },
        task: {
          prompt: { en: 'Move `kitty` into the `cats` directory.', vi: 'Di chuyển `kitty` vào thư mục `cats`.' },
          suggestedCmd: 'mv kitty cats/',
          hint: { en: 'Run `mv kitty cats/` or `mv kitty cats`.', vi: 'Chạy `mv kitty cats/`.' },
          validate: ({ result }) =>
            !result.error &&
            getNode(result.nextState.root, '/home/zoo/animals/kitty') === null &&
            getNode(result.nextState.root, '/home/zoo/animals/cats/kitty')?.kind === 'file',
        },
      },
      {
        id: 'm1-06-s4',
        title: { en: 'Watch Out for Overwrites', vi: 'Cẩn thận khi ghi đè' },
        badge: { en: 'TAKEAWAY', vi: 'LƯU Ý' },
        narrative: {
          en: 'If a file with the destination name already exists, `mv` silently overwrites it! Always double-check with `ls` first.',
          vi: 'Nếu đích đến là một file đã tồn tại, `mv` sẽ âm thầm ghi đè lên nó! Hãy luôn kiểm tra bằng `ls` trước khi dời.',
        },
      },
    ],
  },
  {
    id: 'm1-07-cd',
    moduleId: 1,
    order: 9,
    title: { en: 'Change Directory (cd)', vi: 'Chuyển thư mục (cd)' },
    shortTitle: { en: 'Navigate (cd)', vi: 'Chuyển (cd)' },
    commands: ['cd', '..'],
    diagramKind: 'filesystem',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm1-07-s1',
        title: { en: 'Moving Through the Tree', vi: 'Di chuyển xuyên cây thư mục' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'Use `cd` (Change Directory) to move your active pointer (`cwd`) into another folder. Watch the charcoal `cwd` pin jump across the diagram!',
          vi: 'Dùng `cd` (Change Directory) để dời con trỏ vị trí (`cwd`) sang thư mục khác. Hãy để ý ghim đánh dấu `cwd` nhảy trên sơ đồ!',
        },
      },
      {
        id: 'm1-07-s2',
        title: { en: 'Step Into primates', vi: 'Bước vào thư mục primates' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Descend one level into the `primates` enclosure. Notice the terminal prompt updates immediately to show your new path.',
          vi: 'Đi xuống một cấp vào chuồng `primates`. Dấu nhắc terminal lập tức cập nhật đường dẫn mới.',
        },
        task: {
          prompt: { en: 'Change into the `primates` directory.', vi: 'Chuyển vào thư mục `primates`.' },
          suggestedCmd: 'cd primates',
          hint: { en: 'Type `cd primates`.', vi: 'Gõ `cd primates`.' },
          validate: ({ result }) => !result.error && result.nextState.cwd === '/home/zoo/animals/primates',
        },
      },
      {
        id: 'm1-07-s3',
        title: { en: 'Climb Back Up with ..', vi: 'Leo ngược lên bằng ..' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Two dots (`..`) always mean the parent directory one level above. Run `cd ..` to climb back out to `/home/zoo/animals`.',
          vi: 'Hai dấu chấm (`..`) luôn đại diện cho thư mục cha ngay phía trên. Chạy `cd ..` để quay ngược về `/home/zoo/animals`.',
        },
        task: {
          prompt: { en: 'Move up one directory level using `..`.', vi: 'Lùi lên một cấp thư mục bằng `..`.' },
          suggestedCmd: 'cd ..',
          hint: { en: 'Type `cd ..`.', vi: 'Gõ `cd ..`.' },
          validate: ({ result }) => !result.error && result.nextState.cwd === '/home/zoo/animals',
        },
      },
      {
        id: 'm1-07-s4',
        title: { en: 'Bare cd Means Home', vi: 'cd đứng một mình là Về nhà' },
        badge: { en: 'SHORTCUT', vi: 'PHÍM TẮT' },
        narrative: {
          en: 'If you ever get lost deep in the filesystem, running `cd` with no arguments warps you straight back to `/home/zoo`.',
          vi: 'Nếu bị lạc giữa cây thư mục sâu, chỉ cần gõ `cd` không tham số để dịch chuyển thẳng về nhà `/home/zoo`.',
        },
      },
    ],
  },
  {
    id: 'm1-08-pwd',
    moduleId: 1,
    order: 10,
    title: { en: 'Current Location (pwd)', vi: 'Vị trí hiện tại (pwd)' },
    shortTitle: { en: 'Location (pwd)', vi: 'Vị trí (pwd)' },
    commands: ['pwd'],
    diagramKind: 'filesystem',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm1-08-s1',
        title: { en: 'Your GPS in the Shell', vi: 'Định vị GPS trong Shell' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'Some terminals show only the final folder name in the prompt (`reptiles>`), hiding whether you are under `/home/zoo` or `/tmp`. `pwd` gives the full truth.',
          vi: 'Nhiều terminal chỉ hiện tên thư mục cuối (`reptiles>`), dễ khiến bạn nhầm bối cảnh. `pwd` luôn trả về đường dẫn tuyệt đối từ gốc `/`.',
        },
      },
      {
        id: 'm1-08-s2',
        title: { en: 'Walk Into reptiles and Check', vi: 'Đi vào reptiles rồi kiểm tra' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'First move into `reptiles` using `cd reptiles`.',
          vi: 'Trước tiên hãy đi vào `reptiles` bằng lệnh `cd reptiles`.',
        },
        task: {
          prompt: { en: 'Navigate to `reptiles`.', vi: 'Di chuyển vào `reptiles`.' },
          suggestedCmd: 'cd reptiles',
          hint: { en: 'Type `cd reptiles`.', vi: 'Gõ `cd reptiles`.' },
          validate: ({ result }) => !result.error && result.nextState.cwd === '/home/zoo/animals/reptiles',
        },
      },
      {
        id: 'm1-08-s3',
        title: { en: 'Print Working Directory', vi: 'In đường dẫn làm việc' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Now ask Linux for the complete path from `/` down to your current folder.',
          vi: 'Bây giờ hãy hỏi Linux đường dẫn đầy đủ tính từ `/` xuống tới thư mục hiện tại.',
        },
        task: {
          prompt: { en: 'Run `pwd` while inside `reptiles`.', vi: 'Chạy `pwd` khi đang đứng trong `reptiles`.' },
          suggestedCmd: 'pwd',
          hint: { en: 'Type `pwd` and press Enter.', vi: 'Gõ `pwd` rồi nhấn Enter.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'pwd' &&
            result.output.trim() === '/home/zoo/animals/reptiles',
        },
      },
      {
        id: 'm1-08-s4',
        title: { en: 'Module 1 Complete!', vi: 'Hoàn thành Module 1!' },
        badge: { en: 'RECAP', vi: 'TỔNG KẾT' },
        narrative: {
          en: 'You now master 6 essential tools: `ls`, `more`, `mkdir`, `mv`, `cd`, and `pwd`. Put them to the test in Quiz 1!',
          vi: 'Bạn đã nắm 6 công cụ nền tảng: `ls`, `more`, `mkdir`, `mv`, `cd`, và `pwd`. Hãy thử sức ngay ở Quiz 1!',
        },
      },
    ],
  },
];

export const QUIZ_1: QuizDef = {
  id: 'quiz-1',
  moduleId: 1,
  title: { en: 'Quiz 1: Navigation & Basics', vi: 'Kiểm tra 1: Điều hướng & Cơ bản' },
  description: {
    en: 'Test your recall of Module 1 commands without hints. Type the exact command or choose the right answer.',
    vi: 'Kiểm tra khả năng ghi nhớ lệnh Module 1 không cần gợi ý. Gõ lệnh chính xác hoặc chọn đáp án đúng.',
  },
  questions: [
    {
      id: 'q1-1',
      kind: 'input',
      prompt: {
        en: 'Which command lists files in the current directory, including hidden dotfiles?',
        vi: 'Lệnh nào liệt kê các tập tin trong thư mục hiện tại, bao gồm cả file ẩn bắt đầu bằng dấu chấm?',
      },
      placeholder: 'e.g. ls ...',
      acceptedPatterns: ['^ls\\s+(-a|-la|-al)$'],
      exampleAnswer: 'ls -a',
      explanation: {
        en: '`ls -a` (or `ls -la`) includes dotfiles such as `.bashrc` that regular `ls` hides.',
        vi: '`ls -a` (hoặc `ls -la`) hiển thị cả những tập tin ẩn như `.bashrc` mà `ls` thường bỏ qua.',
      },
    },
    {
      id: 'q1-2',
      kind: 'input',
      prompt: {
        en: 'Which command displays the full path of your current working directory?',
        vi: 'Lệnh nào in ra đường dẫn tuyệt đối của thư mục bạn đang đứng?',
      },
      acceptedPatterns: ['^pwd$'],
      exampleAnswer: 'pwd',
      explanation: {
        en: '`pwd` stands for Print Working Directory.',
        vi: '`pwd` là viết tắt của Print Working Directory.',
      },
    },
    {
      id: 'q1-3',
      kind: 'input',
      prompt: {
        en: 'Which command creates a new directory named `birds`?',
        vi: 'Lệnh nào tạo một thư mục mới tên là `birds`?',
      },
      acceptedPatterns: ['^mkdir(\\s+-p)?\\s+birds$'],
      exampleAnswer: 'mkdir birds',
      explanation: {
        en: '`mkdir birds` creates the directory `birds` inside the current directory.',
        vi: '`mkdir birds` tạo thư mục `birds` ngay trong thư mục hiện tại.',
      },
    },
    {
      id: 'q1-4',
      kind: 'input',
      prompt: {
        en: 'Which command renames file `cat` to `kitty`?',
        vi: 'Lệnh nào đổi tên tập tin `cat` thành `kitty`?',
      },
      acceptedPatterns: ['^mv\\s+cat\\s+kitty$'],
      exampleAnswer: 'mv cat kitty',
      explanation: {
        en: '`mv` serves both for moving files into directories and renaming them in place.',
        vi: '`mv` vừa dùng để di chuyển sang thư mục khác vừa dùng để đổi tên tập tin tại chỗ.',
      },
    },
    {
      id: 'q1-5',
      kind: 'choice',
      prompt: {
        en: 'What does running `cd ..` always do?',
        vi: 'Chạy lệnh `cd ..` luôn thực hiện việc gì?',
      },
      options: [
        { en: 'Moves one directory up to the parent folder', vi: 'Lùi lên một cấp về thư mục cha' },
        { en: 'Returns to the root directory `/`', vi: 'Quay thẳng về thư mục gốc `/`' },
        { en: 'Lists the previous two directories', vi: 'Liệt kê hai thư mục gần nhất' },
      ],
      correctIndex: 0,
      explanation: {
        en: '`..` always refers to the parent directory immediately above your current folder.',
        vi: '`..` luôn trỏ tới thư mục cha nằm ngay phía trên thư mục hiện tại.',
      },
    },
    {
      id: 'q1-6',
      kind: 'input',
      prompt: {
        en: 'Which command lets you view text file `notes.txt` one page at a time?',
        vi: 'Lệnh nào cho phép bạn xem nội dung tập tin văn bản `notes.txt` từng trang?',
      },
      acceptedPatterns: ['^more\\s+notes\\.txt$'],
      exampleAnswer: 'more notes.txt',
      explanation: {
        en: '`more notes.txt` paginates text file content safely.',
        vi: '`more notes.txt` hiển thị nội dung tập tin văn bản theo từng trang.',
      },
    },
    {
      id: 'q1-7',
      kind: 'choice',
      prompt: {
        en: 'Which layer manages CPU, RAM, and exposes `/proc` virtual files — and which FHS directory stores system configuration files?',
        vi: 'Thành phần nào điều phối CPU, RAM và sinh ra cây ảo `/proc` — và thư mục chuẩn FHS nào chứa các file cấu hình hệ thống?',
      },
      options: [
        { en: 'The Linux Kernel manages hardware + `/proc`; `/etc` stores configuration files', vi: 'Linux Kernel quản lý phần cứng + `/proc`; thư mục `/etc` chứa file cấu hình' },
        { en: 'The Terminal Emulator manages RAM; `/tmp` stores permanent OS configs', vi: 'Terminal Emulator quản lý RAM; `/tmp` lưu cấu hình vĩnh viễn của OS' },
        { en: 'GNOME Desktop manages CPU; `/var` holds kernel binaries', vi: 'Giao diện Desktop quản lý CPU; `/var` chứa file nhị phân kernel' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'The Linux Kernel abstracts hardware and exposes `/proc`/`/sys` in RAM, while `/etc` holds system configuration files across Linux distributions.',
        vi: 'Linux Kernel điều phối phần cứng và tạo `/proc`/`/sys` trong RAM, còn `/etc` lưu toàn bộ cấu hình hệ thống trên mọi bản distro.',
      },
    },
  ],
};
