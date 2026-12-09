import { getNode } from '../linux/vfs';
import type { LessonDef, QuizDef } from './types';

export const MODULE_7_LESSONS: LessonDef[] = [
  {
    id: 'm7-01-text-pipelines',
    moduleId: 7,
    order: 1,
    title: { en: 'Text Pipelines (head, tail, wc, sort, uniq)', vi: 'Xử lý văn bản & Log (head, tail, sort, uniq)' },
    shortTitle: { en: 'Text Pipelines', vi: 'Đường ống Text' },
    commands: ['head', 'tail', 'wc', 'sort', 'uniq'],
    diagramKind: 'process-pipe',
    scenario: 'linux-ops-lab',
    steps: [
      {
        id: 'm7-01-s1',
        title: { en: 'Filter Large Logs Step by Step', vi: 'Lọc file log lớn từng bước' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'Inspecting log files line by line with `cat` floods your screen. UNIX tools like `head`, `tail`, `sort`, `uniq`, and `wc` compose small transforms through pipes `|`.',
          vi: 'Mở file log lớn bằng `cat` sẽ tràn màn hình. Bộ lệnh UNIX `head`, `tail`, `sort`, `uniq` và `wc` nối với nhau qua `|` để tóm tắt dữ liệu nhanh chóng.',
        },
        notice: {
          en: '`uniq` collapses adjacent duplicates only. Run `sort` before `uniq -c` to count global occurrences accurately.',
          vi: '`uniq` chỉ gộp các dòng trùng đứng cạnh nhau. Luôn chạy `sort` trước `uniq -c` để đếm chính xác toàn bộ file.',
        },
      },
      {
        id: 'm7-01-s2',
        title: { en: 'Preview Top Log Lines', vi: 'Xem nhanh vài dòng đầu' },
        badge: { en: 'Practice', vi: 'Thực hành' },
        narrative: {
          en: 'Inspect the first 3 entries of `access.log` without loading the entire file.',
          vi: 'Xem 3 dòng đầu tiên của `access.log` bằng `head`.',
        },
        task: {
          prompt: { en: 'Print the top 3 lines of `access.log` with `head -n 3 access.log`.', vi: 'In 3 dòng đầu của `access.log` bằng `head -n 3 access.log`.' },
          suggestedCmd: 'head -n 3 access.log',
          hint: { en: 'Run `head -n 3 access.log`.', vi: 'Chạy `head -n 3 access.log`.' },
          validate: ({ result }) =>
            !result.error && result.output.includes('10.0.2.10') && result.output.split('\n').length <= 3,
        },
      },
      {
        id: 'm7-01-s3',
        title: { en: 'Sort & Count Matching Lines', vi: 'Sắp xếp & đếm tần suất lặp' },
        badge: { en: 'Pipeline', vi: 'Đường ống' },
        narrative: {
          en: 'Chain `sort` into `uniq -c` to see how many identical request records exist in `access.log`.',
          vi: 'Nối `sort` sang `uniq -c` để đếm số lần lặp của từng dòng trong `access.log`.',
        },
        task: {
          prompt: { en: 'Count identical lines via `sort access.log | uniq -c`.', vi: 'Đếm tần suất dòng bằng `sort access.log | uniq -c`.' },
          suggestedCmd: 'sort access.log | uniq -c',
          hint: { en: 'Run `sort access.log | uniq -c`.', vi: 'Chạy `sort access.log | uniq -c`.' },
          validate: ({ result }) => !result.error && result.output.includes('/api/animals'),
        },
      },
      {
        id: 'm7-01-s4',
        title: { en: 'Count Total Log Lines', vi: 'Đếm tổng số dòng' },
        badge: { en: 'Count', vi: 'Thống kê' },
        narrative: {
          en: 'Use `wc -l` to verify how many total records `access.log` contains.',
          vi: 'Dùng `wc -l` để đếm tổng số dòng ghi nhận trong `access.log`.',
        },
        task: {
          prompt: { en: 'Count lines in `access.log` with `wc -l access.log`.', vi: 'Đếm tổng số dòng bằng `wc -l access.log`.' },
          suggestedCmd: 'wc -l access.log',
          hint: { en: 'Run `wc -l access.log`.', vi: 'Chạy `wc -l access.log`.' },
          validate: ({ result }) => !result.error && result.output.trim().startsWith('8'),
        },
      },
    ],
  },
  {
    id: 'm7-02-sed-awk-jq',
    moduleId: 7,
    order: 2,
    title: { en: 'Data Wrangling (sed, awk, jq)', vi: 'Biến đổi dữ liệu (sed, awk, jq)' },
    shortTitle: { en: 'sed, awk & jq', vi: 'sed, awk & jq' },
    commands: ['awk', 'sed -i', 'jq'],
    diagramKind: 'process-pipe',
    scenario: 'linux-ops-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'You just filtered and counted whole log lines with `head`, `sort`, and `uniq -c`. Now extract specific fields (`awk`), edit configs in place (`sed -i`), and query structured JSON (`jq`).',
        vi: 'Ở bài trước bạn đã đếm và sắp xếp nguyên dòng log bằng `head`, `sort`, `uniq -c`. Bài này tiến thêm một bước: tách từng cột (`awk`), vá file cấu hình trực tiếp (`sed -i`) và lọc JSON (`jq`).',
      },
      realWorldWhy: {
        en: 'SRE incidents mix plain-text Nginx logs, `.env` configs, and JSON APIs. Mastering these three CLI transforms avoids ad-hoc Python scripts during live outages.',
        vi: 'Sự cố thực tế luôn đan xen log dạng cột, file `.env` và JSON từ API. Thành thạo bộ ba này giúp bạn xử lý dữ liệu ngay trên terminal không cần viết script rườm rà.',
      },
      concepts: ['awk column splitting ($1, $2)', 'sed -i in-place regex', 'jq -r JSON filtering'],
      prereqHint: {
        en: 'Recall how `|` passes stdout between filters from `m7-01-text-pipelines`.',
        vi: 'Nhớ lại cách dấu `|` nối đầu ra giữa các lệnh từ bài `m7-01-text-pipelines`.',
      },
    },
    steps: [
      {
        id: 'm7-02-s1',
        title: { en: 'Column Extraction, Stream Edits & JSON', vi: 'Tách cột, sửa hàng loạt & đọc JSON' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: '`awk` slices tabular logs into columns (`$1`, `$2`). `sed -i` patches configuration values directly in scripts, while `jq` extracts structured fields from JSON API responses.',
          vi: '`awk` tách văn bản theo cột (`$1`, `$2`). `sed -i` sửa nhanh file cấu hình bằng script, còn `jq` lọc dữ liệu JSON trả về từ API.',
        },
        codeWalkthrough: {
          title: { en: 'Three Core CLI Transforms (sed, awk, jq)', vi: 'Ba mẫu biến đổi cốt lõi (sed, awk, jq)' },
          language: 'bash',
          filename: 'wrangle.sh',
          lines: [
            {
              line: "awk '{print $2}' access.log",
              note: {
                en: 'Split each line on whitespace and print field `$2` (the URL path).',
                vi: 'Tách từng dòng theo khoảng trắng và chỉ in ra cột `$2` (đường dẫn API).',
              },
              highlight: true,
            },
            {
              line: "sed -i 's/DEBUG=true/DEBUG=false/' deploy.env",
              note: {
                en: '`-i` edits `deploy.env` in place using an `s/old/new/` regex substitution.',
                vi: 'Cờ `-i` ghi đè trực tiếp vào `deploy.env` theo mẫu thay thế `s/cũ/mới/`.',
              },
            },
            {
              line: `jq -r '.[] | select(.status=="running") | .name' services.json`,
              note: {
                en: 'Unpack the JSON array (`.[]`), keep running objects, and print raw (`-r`) names.',
                vi: 'Duyệt mảng JSON (`.[]`), lọc các mục `running` và xuất tên thuần không ngoặc kép (`-r`).',
              },
              highlight: true,
            },
          ],
        },
      },
      {
        id: 'm7-02-s2',
        title: { en: 'Extract Request Paths With awk', vi: 'Trích xuất cột bằng awk' },
        badge: { en: 'Practice', vi: 'Thực hành' },
        narrative: {
          en: 'Each line in `access.log` has IP (`$1`), route (`$2`), status (`$3`), and latency (`$4`). Extract column `$2` across all lines.',
          vi: 'Mỗi dòng trong `access.log` gồm IP (`$1`), route (`$2`), mã trạng thái (`$3`). Hãy tách riêng cột `$2`.',
        },
        task: {
          prompt: { en: "Print column 2 of `access.log` with `awk '{print $2}' access.log`.", vi: "In cột 2 của `access.log` bằng `awk '{print $2}' access.log`." },
          suggestedCmd: "awk '{print $2}' access.log",
          hint: { en: "Run `awk '{print $2}' access.log`.", vi: "Chạy `awk '{print $2}' access.log`." },
          validate: ({ result }) => !result.error && result.output.includes('/api/animals'),
        },
      },
      {
        id: 'm7-02-s3',
        title: { en: 'Patch Config Files With sed -i', vi: 'Sửa file cấu hình bằng sed -i' },
        badge: { en: 'Edit', vi: 'Chỉnh sửa' },
        narrative: {
          en: '`deploy.env` currently has `DEBUG=true`. Disable debug mode in place without opening an interactive text editor.',
          vi: 'File `deploy.env` đang để `DEBUG=true`. Hãy đổi sang `DEBUG=false` trực tiếp không cần mở trình soạn thảo.',
        },
        task: {
          prompt: { en: "Update `deploy.env` via `sed -i 's/DEBUG=true/DEBUG=false/' deploy.env`.", vi: "Đổi `DEBUG=false` bằng `sed -i 's/DEBUG=true/DEBUG=false/' deploy.env`." },
          suggestedCmd: "sed -i 's/DEBUG=true/DEBUG=false/' deploy.env",
          hint: { en: "Run `sed -i 's/DEBUG=true/DEBUG=false/' deploy.env`.", vi: "Chạy `sed -i 's/DEBUG=true/DEBUG=false/' deploy.env`." },
          validate: ({ result }) =>
            !result.error && (getNode(result.nextState.root, '/home/zoo/ops/deploy.env')?.content?.includes('DEBUG=false') ?? false),
        },
      },
      {
        id: 'm7-02-s4',
        title: { en: 'Filter JSON Services With jq', vi: 'Lọc JSON bằng jq' },
        badge: { en: 'JSON', vi: 'JSON' },
        narrative: {
          en: '`services.json` lists service objects with `name`, `port`, and `status`. Filter running services and print raw service names.',
          vi: '`services.json` chứa danh sách service kèm `status`. Hãy lọc các service đang `running` và xuất tên dạng chuỗi thuần (`-r`).',
        },
        task: {
          prompt: { en: `Run \`jq -r '.[] | select(.status=="running") | .name' services.json\`.`, vi: `Chạy \`jq -r '.[] | select(.status=="running") | .name' services.json\`.` },
          suggestedCmd: `jq -r '.[] | select(.status=="running") | .name' services.json`,
          hint: { en: `Use \`jq -r '.[] | select(.status=="running") | .name' services.json\`.`, vi: `Gõ \`jq -r '.[] | select(.status=="running") | .name' services.json\`.` },
          validate: ({ result }) =>
            !result.error && result.output.includes('nginx') && !result.output.includes('worker'),
        },
      },
    ],
  },
  {
    id: 'm7-03-archives-env',
    moduleId: 7,
    order: 3,
    title: { en: 'Archives, Disk Usage & Environment (tar, du, env)', vi: 'Đóng gói, Dung lượng & Biến môi trường' },
    shortTitle: { en: 'tar, du & env', vi: 'tar, du & env' },
    commands: ['du -sh', 'tar', 'export', 'env'],
    diagramKind: 'disk',
    scenario: 'linux-ops-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Once you know how to inspect and patch configs (`sed`, `jq`), you need to spot bloated folders (`du -sh`), package backups (`tar`), and configure process environments (`export`, `env`).',
        vi: 'Sau khi biết đọc và sửa cấu hình (`sed`, `jq`), bước tiếp theo là khoanh vùng thư mục nặng (`du -sh`), nén backup (`tar`) và truyền biến môi trường cho ứng dụng (`export`, `env`).',
      },
      realWorldWhy: {
        en: 'Before rotating full log directories or shipping diagnostic bundles off a failing host, engineers verify directory sizes, archive safely with `tar`, and confirm runtime variables.',
        vi: 'Trước khi dọn log đầy đĩa hoặc gửi gói dữ liệu lỗi về phân tích, kỹ sư luôn đo dung lượng bằng `du -sh`, nén bằng `tar` và kiểm tra biến môi trường `env`.',
      },
      concepts: ['du -sh directory summary', 'tar -czvf gzip bundles', 'export child process env'],
      prereqHint: {
        en: 'Pairs with `df -h` (partition level) from Module 04 by zooming into individual folders.',
        vi: 'Bổ sung cho `df -h` (mức phân vùng) ở Module 04 bằng cách soi chi tiết từng thư mục.',
      },
    },
    steps: [
      {
        id: 'm7-03-s1',
        title: { en: 'Disk Auditing, Backups & Process Env', vi: 'Kiểm tra thư mục, nén backup & biến môi trường' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'Use `du -sh` to find which folder consumes disk space inside a mount point. Bundle logs cleanly with `tar`, and pass runtime configuration via `export` and `env`.',
          vi: 'Dùng `du -sh` tìm thư mục chiếm chỗ trong phân vùng. Nén bản sao lưu bằng `tar` và cấu hình biến môi trường cho tiến trình bằng `export` và `env`.',
        },
      },
      {
        id: 'm7-03-s2',
        title: { en: 'Measure Directory Usage', vi: 'Đo dung lượng thư mục' },
        badge: { en: 'Disk', vi: 'Ổ đĩa' },
        narrative: {
          en: '`df -h` shows partition totals, while `du -sh` measures the exact folder you stand in.',
          vi: '`df -h` xem tổng phân vùng, còn `du -sh` đo dung lượng cụ thể của thư mục hiện tại.',
        },
        task: {
          prompt: { en: 'Check human-readable total size of `.` with `du -sh .`.', vi: 'Kiểm tra tổng dung lượng thư mục hiện tại bằng `du -sh .`.' },
          suggestedCmd: 'du -sh .',
          hint: { en: 'Run `du -sh .`.', vi: 'Chạy `du -sh .`.' },
          validate: ({ result }) => !result.error && result.action.type === 'archive' && result.output.trim().length > 0,
        },
      },
      {
        id: 'm7-03-s3',
        title: { en: 'Bundle & Compress Directory', vi: 'Đóng gói thư mục thành .tar.gz' },
        badge: { en: 'Archive', vi: 'Nén file' },
        narrative: {
          en: 'Create a gzip-compressed tarball named `logs.tar.gz` containing the `logs` directory (`c` create, `z` gzip, `v` verbose, `f` file).',
          vi: 'Tạo file nén `logs.tar.gz` chứa thư mục `logs` (`c` tạo, `z` gzip, `v` liệt kê, `f` chỉ định tên file).',
        },
        codeWalkthrough: {
          title: { en: 'Anatomy of tar Flags', vi: 'Giải nghĩa từng cờ của lệnh tar' },
          language: 'bash',
          filename: 'backup-logs.sh',
          lines: [
            {
              line: 'tar -czvf logs.tar.gz logs',
              note: {
                en: '`-c` creates an archive, `-z` compresses with gzip, `-v` prints paths, `-f` sets the output filename.',
                vi: '`-c` tạo gói mới, `-z` nén gzip, `-v` in danh sách file, `-f` chỉ định tên file xuất.',
              },
              highlight: true,
            },
            {
              line: 'tar -tzf logs.tar.gz',
              note: {
                en: 'Replace `-c` with `-t` to inspect archive contents safely without extracting yet.',
                vi: 'Đổi `-c` thành `-t` để xem trước danh sách file bên trong mà chưa giải nén.',
              },
            },
          ],
        },
        task: {
          prompt: { en: 'Create `logs.tar.gz` with `tar -czvf logs.tar.gz logs`.', vi: 'Tạo gói nén bằng `tar -czvf logs.tar.gz logs`.' },
          suggestedCmd: 'tar -czvf logs.tar.gz logs',
          hint: { en: 'Run `tar -czvf logs.tar.gz logs`.', vi: 'Chạy `tar -czvf logs.tar.gz logs`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'archive' && Boolean(getNode(result.nextState.root, '/home/zoo/ops/logs.tar.gz')),
        },
      },
      {
        id: 'm7-03-s4',
        title: { en: 'Export Environment Variables', vi: 'Thiết lập biến môi trường' },
        badge: { en: 'Env', vi: 'Biến Env' },
        narrative: {
          en: 'Child processes inherit variables marked with `export`. Set `NODE_ENV=production` in the active shell environment.',
          vi: 'Các tiến trình con kế thừa biến được đánh dấu bằng `export`. Hãy đặt `NODE_ENV=production` trong shell.',
        },
        task: {
          prompt: { en: 'Set `NODE_ENV=production` via `export NODE_ENV=production`.', vi: 'Đặt biến `NODE_ENV=production` bằng `export NODE_ENV=production`.' },
          suggestedCmd: 'export NODE_ENV=production',
          hint: { en: 'Run `export NODE_ENV=production`.', vi: 'Chạy `export NODE_ENV=production`.' },
          validate: ({ result }) =>
            !result.error && result.nextState.ops?.env.NODE_ENV === 'production',
        },
      },
    ],
  },
  {
    id: 'm7-03b-boot-packages-libs',
    moduleId: 7,
    order: 4,
    title: { en: 'Linux Boot Sequence, apt & Shared Libraries (.so)', vi: 'Chu trình Boot, Trình quản lý gói (apt) & Thư viện .so' },
    shortTitle: { en: 'Boot, apt & .so Libs', vi: 'Boot, apt & Thư viện .so' },
    commands: ['ps -p 1', 'apt', 'dpkg', 'ldd'],
    diagramKind: 'linux-internals',
    scenario: 'linux-boot-pkg-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Before diving into `systemctl` and daemons, see **how Linux starts from power-on (`PID 1`)** and **how traditional package managers (`apt`/`dnf`/`pacman`) install `.so` libraries** into `/usr`.',
        vi: 'Trước khi điều khiển dịch vụ `systemctl`, hãy nắm rõ **Linux khởi động từ khi bật nguồn tới `PID 1` ra sao** và **trình quản lý gói truyền thống (`apt`/`dnf`/`pacman`) cài phần mềm vào `/usr` như thế nào**.',
      },
      realWorldWhy: {
        en: 'Understanding `PID 1 systemd` demystifies every boot failure — and seeing mutable `/usr/lib/*.so` explains *both* traditional Linux sysadmin and why Nix invented `/nix/store`.',
        vi: 'Hiểu `PID 1 systemd` giúp xử lý mọi sự cố khởi động — đồng thời thấy cơ chế thư viện dùng chung `/usr/lib/*.so` giải thích luôn lý do Nix tạo ra `/nix/store`.',
      },
      concepts: ['UEFI → Kernel → initramfs → PID 1', 'apt / dnf / pacman', 'ldd shared .so', 'Global /usr vs /nix/store'],
    },
    steps: [
      {
        id: 'm7-03b-s1',
        title: { en: 'From Power-On to systemd (PID 1)', vi: 'Từ bật nguồn đến Tiến trình gốc PID 1 (systemd)' },
        badge: { en: 'Boot Flow', vi: 'Chuỗi Boot' },
        narrative: {
          en: 'Linux boots in 4 clear steps: **(1) UEFI/BIOS** checks hardware → **(2) Bootloader** (GRUB / systemd-boot) loads Kernel + initramfs → **(3) Linux Kernel** mounts root `/` → **(4) Kernel starts `PID 1` (`/sbin/init` / `systemd`)**, ancestor of all services. Inspect `PID 1` now.',
          vi: 'Linux khởi động qua 4 bước: **(1) UEFI/BIOS** kiểm tra phần cứng → **(2) Bootloader** nạp Kernel + initramfs → **(3) Kernel** gắn phân vùng `/` → **(4) Kernel bật `PID 1` (`systemd`)**, tiến trình cha của mọi dịch vụ. Kiểm tra ngay `PID 1`.',
        },
        codeWalkthrough: {
          title: { en: '4-Stage Linux Boot Pipeline & Package Comparison', vi: 'Chuỗi khởi động 4 pha & So sánh Quản lý gói' },
          language: 'output',
          filename: 'boot-and-pkg-map',
          lines: [
            { line: 'UEFI/BIOS -> GRUB/systemd-boot -> Kernel + initramfs -> PID 1 systemd', note: { en: 'All system daemons (`nginx`, `sshd`, `api`) fork from PID 1.', vi: 'Mọi dịch vụ nền đều là tiến trình con sinh ra từ PID 1.' }, highlight: true },
            { line: 'Debian/Ubuntu: apt / dpkg  |  Fedora: dnf  |  Arch: pacman  |  Alpine: apk', note: { en: 'Distro package managers write binaries into shared `/usr/bin` & `/usr/lib`.', vi: 'Các trình quản lý gói truyền thống giải nén vào chung `/usr/bin` & `/usr/lib`.' } },
            { line: 'Dynamic .so (`ldd`) in /usr/lib  vs  Hash-isolated closures in /nix/store', note: { en: 'Overwriting shared `/usr/lib/libssl.so` can break older apps (Dependency Hell).', vi: 'Đè lên `/usr/lib/libssl.so` dùng chung có thể làm hỏng app cũ (lỗi Dependency Hell).' }, highlight: true },
          ],
        },
        task: {
          prompt: { en: 'Verify `PID 1` init supervisor with `ps -p 1`.', vi: 'Kiểm tra tiến trình gốc `PID 1` bằng `ps -p 1`.' },
          suggestedCmd: 'ps -p 1',
          hint: { en: 'Run `ps -p 1`.', vi: 'Chạy `ps -p 1`.' },
          validate: ({ result }) => !result.error && result.output.includes('systemd'),
        },
      },
      {
        id: 'm7-03b-s2',
        title: { en: 'Traditional Package Managers (apt, dnf, pacman)', vi: 'Trình quản lý gói Truyền thống (apt, dnf, pacman)' },
        badge: { en: 'Packages', vi: 'Quản lý gói' },
        narrative: {
          en: 'On classic distros you install software via repositories (`apt` on Ubuntu/Debian, `dnf` on Fedora, `pacman` on Arch, `apk` on Alpine), writing files into global `/usr`. List installed packages with `apt list --installed`.',
          vi: 'Trên distro truyền thống bạn cài phần mềm qua kho (`apt` trên Ubuntu/Debian, `dnf` trên Fedora, `pacman` trên Arch, `apk` trên Alpine), đặt thẳng file vào `/usr`. Xem danh sách gói đang cài bằng `apt list --installed`.',
        },
        task: {
          prompt: { en: 'List installed distro packages via `apt list --installed`.', vi: 'Liệt kê gói đã cài qua `apt` bằng `apt list --installed`.' },
          suggestedCmd: 'apt list --installed',
          hint: { en: 'Run `apt list --installed`.', vi: 'Chạy `apt list --installed`.' },
          validate: ({ result }) => !result.error && result.output.includes('curl'),
        },
      },
      {
        id: 'm7-03b-s3',
        title: { en: 'Inspect Dynamic Shared Libraries (.so) With ldd', vi: 'Soi Thư viện Dùng chung (.so) bằng ldd' },
        badge: { en: 'Dynamic Linker', vi: 'Thư viện .so' },
        narrative: {
          en: 'Linux binaries reuse shared `.so` libraries like `libcurl.so.4` and `libssl.so.3` inside `/usr/lib`. Trace what `/usr/bin/curl` dynamically links against using `ldd`.',
          vi: 'File thực thi Linux thường dùng chung thư viện động `.so` (như `libcurl.so.4`, `libssl.so.3`) trong `/usr/lib`. Dùng `ldd` để xem các thư viện mà `/usr/bin/curl` phụ thuộc.',
        },
        task: {
          prompt: { en: 'Inspect shared `.so` dependencies with `ldd /usr/bin/curl`.', vi: 'Kiểm tra thư viện `.so` của `curl` bằng `ldd /usr/bin/curl`.' },
          suggestedCmd: 'ldd /usr/bin/curl',
          hint: { en: 'Run `ldd /usr/bin/curl`.', vi: 'Chạy `ldd /usr/bin/curl`.' },
          validate: ({ result }) => !result.error && result.output.includes('libssl.so'),
        },
      },
      {
        id: 'm7-03b-s4',
        title: { en: 'Install Packages & Contrast With /nix/store', vi: 'Cài gói apt & Đối chiếu với /nix/store' },
        badge: { en: 'Contrast', vi: 'Đối chiếu' },
        narrative: {
          en: '`apt install jq` mutates shared `/usr/bin` globally (great for single-version hosts, tricky when two projects need incompatible versions — the exact problem Nix solves). Install `jq` now.',
          vi: '`apt install jq` ghi trực tiếp vào `/usr/bin` dùng chung (tiện cho máy một phiên bản, nhưng khó xoay sở khi 2 app cần bản thư viện khác nhau — chính là lý do Nix ra đời). Cài thử `jq` bằng `apt`.',
        },
        task: {
          prompt: { en: 'Install `jq` into global `/usr/bin` via `apt install jq`.', vi: 'Cài `jq` bằng trình quản lý gói truyền thống `apt install jq`.' },
          suggestedCmd: 'apt install jq',
          hint: { en: 'Run `apt install jq`.', vi: 'Chạy `apt install jq`.' },
          validate: ({ result }) =>
            !result.error && (result.nextState.ops?.env.APT_INSTALLED?.includes('jq') ?? false),
        },
      },
    ],
  },
  {
    id: 'm7-04-systemd-journalctl',
    moduleId: 7,
    order: 5,
    title: { en: 'Services & Logs (systemctl, journalctl)', vi: 'Dịch vụ nền & Nhật ký (systemctl, journalctl)' },
    shortTitle: { en: 'systemd & journal', vi: 'systemd & Log' },
    commands: ['systemctl', 'journalctl'],
    diagramKind: 'process-pipe',
    scenario: 'linux-ops-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Environment variables and `.conf` files you edited earlier feed directly into `systemd` units—the init supervisor (`PID 1`) that starts, restarts, and logs every daemon.',
        vi: 'Các file cấu hình và biến môi trường vừa học sẽ được `systemd` (tiến trình gốc `PID 1`) nạp khi khởi chạy và ghi nhật ký cho mọi dịch vụ nền.',
      },
      realWorldWhy: {
        en: 'Whether you debug Ubuntu, Debian, Fedora, Arch, or NixOS servers, `systemctl` and `journalctl` are the universal control plane for crashed APIs and background workers.',
        vi: 'Dù vận hành Ubuntu, Debian, Fedora, Arch hay NixOS, `systemctl` và `journalctl` luôn là bộ công cụ chuẩn để chẩn đoán service bị treo hoặc thoát đột ngột.',
      },
      concepts: ['systemd unit files', 'systemctl status/restart', 'journalctl -u -p filtering'],
      prereqHint: {
        en: 'Think of `systemd` as the parent manager supervising the processes you saw in `ps aux`.',
        vi: 'Hãy hình dung `systemd` là trình quản lý cha giám sát các tiến trình bạn từng xem bằng `ps aux`.',
      },
    },
    steps: [
      {
        id: 'm7-04-s1',
        title: { en: 'Manage Daemon Lifecycles', vi: 'Quản lý vòng đời tiến trình nền' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: '`systemd` launches background services, restarts crashed workers, and captures logs inside the binary journal. Both `Ubuntu`/`Arch` and `NixOS` rely on `systemctl` and `journalctl`.',
          vi: '`systemd` quản lý các dịch vụ chạy nền và ghi nhật ký tập trung. Cả Ubuntu, Arch lẫn NixOS đều dùng `systemctl` và `journalctl`.',
        },
        codeWalkthrough: {
          title: { en: 'Inside a systemd Service Unit', vi: 'Cấu trúc một file systemd Unit chuẩn' },
          language: 'conf',
          filename: '/etc/systemd/system/api.service',
          lines: [
            {
              line: '[Unit]',
              note: { en: 'Unit metadata and boot ordering dependencies.', vi: 'Khai báo mô tả và thứ tự phụ thuộc khi khởi động.' },
            },
            {
              line: 'After=network-online.target',
              note: { en: 'Wait until network interfaces are up before starting the API.', vi: 'Đợi mạng sẵn sàng trước khi khởi chạy API.' },
            },
            {
              line: '[Service]',
              note: { en: 'Runtime settings for the supervised background process.', vi: 'Cấu hình thực thi cho tiến trình chạy nền.' },
            },
            {
              line: 'EnvironmentFile=/srv/app/app.conf',
              note: {
                en: 'Loads `PORT=...` and runtime variables before executing the binary.',
                vi: 'Nạp các biến như `PORT=...` từ file cấu hình trước khi chạy ứng dụng.',
              },
              highlight: true,
            },
            {
              line: 'ExecStart=/usr/bin/node /srv/app/server.js',
              note: { en: 'Exact binary and arguments monitored by `systemd`.', vi: 'Đường dẫn tuyệt đối của tiến trình do `systemd` giám sát.' },
              highlight: true,
            },
            {
              line: 'Restart=on-failure',
              note: { en: 'Automatically restarts the process when it exits non-zero.', vi: 'Tự động khởi động lại nếu tiến trình thoát với mã lỗi khác 0.' },
            },
            {
              line: '[Install]',
              note: { en: 'Controls which target enables this unit on boot (`systemctl enable`).', vi: 'Xác định target kích hoạt cùng hệ thống khi dùng `systemctl enable`.' },
            },
            {
              line: 'WantedBy=multi-user.target',
              note: { en: 'Attach unit to normal non-graphical multi-user server boot.', vi: 'Gắn service vào chế độ khởi động máy chủ đa người dùng.' },
            },
          ],
        },
      },
      {
        id: 'm7-04-s2',
        title: { en: 'Check Service Health', vi: 'Kiểm tra trạng thái Service' },
        badge: { en: 'Practice', vi: 'Thực hành' },
        narrative: {
          en: 'Inspect whether `api.service` is active, enabled at boot, and which PID and memory footprint it owns.',
          vi: 'Kiểm tra `api.service` có đang hoạt động ổn định, PID nào chạy và cổng mạng tương ứng.',
        },
        task: {
          prompt: { en: 'Inspect `api.service` with `systemctl status api.service`.', vi: 'Xem trạng thái `api.service` bằng `systemctl status api.service`.' },
          suggestedCmd: 'systemctl status api.service',
          hint: { en: 'Run `systemctl status api.service`.', vi: 'Chạy `systemctl status api.service`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'systemd' && result.output.includes('active (running)'),
        },
      },
      {
        id: 'm7-04-s3',
        title: { en: 'Query Unit Logs in journalctl', vi: 'Truy vấn log theo service' },
        badge: { en: 'Logs', vi: 'Nhật ký' },
        narrative: {
          en: 'Filter system logs strictly to `nginx.service` using `-u` and limit line count with `-n`.',
          vi: 'Lọc nhật ký riêng của `nginx.service` bằng cờ `-u` và giới hạn số dòng với `-n`.',
        },
        task: {
          prompt: { en: 'View the latest logs for Nginx with `journalctl -u nginx.service -n 5`.', vi: 'Xem log mới nhất của Nginx bằng `journalctl -u nginx.service -n 5`.' },
          suggestedCmd: 'journalctl -u nginx.service -n 5',
          hint: { en: 'Run `journalctl -u nginx.service -n 5`.', vi: 'Chạy `journalctl -u nginx.service -n 5`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'journal' && result.output.includes('nginx.service'),
        },
      },
    ],
  },
  {
    id: 'm7-04b-networking-fundamentals',
    moduleId: 7,
    order: 6,
    title: { en: 'Linux Networking Foundations: IP, Loopback, Ports, TCP/UDP & DNS', vi: 'Nền tảng Mạng Linux: IP, Loopback, Port, TCP/UDP & DNS' },
    shortTitle: { en: 'Network Basics', vi: 'Nền tảng Mạng' },
    commands: ['ip addr', 'ss -tln', 'cat /etc/hosts', 'cat /etc/resolv.conf'],
    diagramKind: 'stream',
    scenario: 'linux-ops-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Before using `ss -tulpn`, `dig`, and `curl` to triage APIs, lock in the core networking vocabulary: IPv4/CIDR, `127.0.0.1` vs `0.0.0.0`, ports (`0–65535`), TCP vs UDP, and `/etc/hosts` vs DNS.',
        vi: 'Trước khi dùng `ss -tulpn`, `dig` và `curl` gỡ lỗi API, hãy nắm chắc nền tảng mạng: IPv4/CIDR, `127.0.0.1` vs `0.0.0.0`, cổng Port (`0–65535`), TCP vs UDP và `/etc/hosts` vs DNS.',
      },
      realWorldWhy: {
        en: 'Most "connection refused" errors come from confusing `127.0.0.1` (local loopback only) with `0.0.0.0` (all interfaces), or missing DNS entries.',
        vi: 'Phần lớn lỗi "connection refused" bắt nguồn từ việc nhầm `127.0.0.1` (chỉ nội bộ máy) với `0.0.0.0` (mọi card mạng), hoặc sai tên miền DNS.',
      },
      concepts: ['IPv4 & CIDR (/24)', '127.0.0.1 vs 0.0.0.0', 'Ports & TCP/UDP', '/etc/hosts → /etc/resolv.conf'],
    },
    steps: [
      {
        id: 'm7-04b-s1',
        title: { en: 'IP Addresses, Loopback (127.0.0.1) & CIDR (/24)', vi: 'Địa chỉ IP, Loopback (127.0.0.1) & CIDR (/24)' },
        badge: { en: 'IP & CIDR', vi: 'IP & CIDR' },
        narrative: {
          en: 'Every Linux host has network interfaces: **`lo` (`127.0.0.1`)** is loopback for internal process-to-process talk, while **`eth0` (`10.0.2.15/24`)** faces the network (`/24` means the first 24 bits identify the subnet). Inspect both via `ip addr`.',
          vi: 'Mọi máy Linux có các giao diện mạng: **`lo` (`127.0.0.1`)** là mạng vòng lặp nội bộ trong máy, còn **`eth0` (`10.0.2.15/24`)** nối ra ngoài (`/24` nghĩa là 24 bit đầu là địa chỉ mạng con). Kiểm tra bằng `ip addr`.',
        },
        task: {
          prompt: { en: 'Inspect loopback and network interface IPs with `ip addr`.', vi: 'Xem IP loopback và card mạng bằng `ip addr`.' },
          suggestedCmd: 'ip addr',
          hint: { en: 'Run `ip addr`.', vi: 'Chạy `ip addr`.' },
          validate: ({ result }) =>
            !result.error && result.output.includes('127.0.0.1') && result.output.includes('10.0.2.15/24'),
        },
      },
      {
        id: 'm7-04b-s2',
        title: { en: 'Ports (0–65535), 0.0.0.0 & TCP vs UDP', vi: 'Cổng Port (0–65535), 0.0.0.0 & TCP vs UDP' },
        badge: { en: 'Ports & Sockets', vi: 'Cổng & Socket' },
        narrative: {
          en: 'An IP reaches the **host**; a **port** (`1–65535`, e.g. SSH `22`, DNS `53`, HTTP `80`, HTTPS `443`, Postgres `5432`) reaches a specific **process**. **TCP** guarantees ordered delivery; **UDP** trades guarantees for low-latency packets (DNS/QUIC). Check open TCP ports via `ss -tln`.',
          vi: 'IP dẫn tới đúng **máy**, còn **Port** (`1–65535`, VD: SSH `22`, DNS `53`, HTTP `80`, Postgres `5432`) dẫn tới đúng **ứng dụng**. **TCP** bảo đảm tin cậy theo thứ tự; **UDP** nhẹ và nhanh cho DNS/stream. Xem cổng TCP đang mở với `ss -tln`.',
        },
        task: {
          prompt: { en: 'List listening TCP sockets numerically with `ss -tln`.', vi: 'Liệt kê cổng TCP đang lắng nghe bằng `ss -tln`.' },
          suggestedCmd: 'ss -tln',
          hint: { en: 'Run `ss -tln`.', vi: 'Chạy `ss -tln`.' },
          validate: ({ result }) => !result.error && result.output.includes(':8080'),
        },
      },
      {
        id: 'm7-04b-s3',
        title: { en: 'Local Hostname Lookup First: /etc/hosts', vi: 'Ưu tiên Tra cứu Cục bộ: /etc/hosts' },
        badge: { en: 'Name Lookup', vi: 'Phân giải Tên' },
        narrative: {
          en: 'Before sending a DNS packet over the network, Linux checks **`/etc/hosts`** for static IP-to-hostname mappings like `127.0.0.1 localhost`.',
          vi: 'Trước khi gửi truy vấn DNS ra ngoài mạng, Linux luôn đọc **`/etc/hosts`** trước để ánh xạ nhanh tên máy như `127.0.0.1 localhost`.',
        },
        task: {
          prompt: { en: 'Read local hostname overrides in `/etc/hosts` via `cat /etc/hosts`.', vi: 'Xem bảng ánh xạ tên máy nội bộ bằng `cat /etc/hosts`.' },
          suggestedCmd: 'cat /etc/hosts',
          hint: { en: 'Run `cat /etc/hosts`.', vi: 'Chạy `cat /etc/hosts`.' },
          validate: ({ result }) => !result.error && result.output.includes('localhost'),
        },
      },
      {
        id: 'm7-04b-s4',
        title: { en: 'DNS Resolver Settings: /etc/resolv.conf', vi: 'Máy chủ DNS hệ thống: /etc/resolv.conf' },
        badge: { en: 'DNS Config', vi: 'Cấu hình DNS' },
        narrative: {
          en: 'When a domain is not in `/etc/hosts`, the C library queries the `nameserver` IPs listed in `/etc/resolv.conf` (usually over UDP port `53`).',
          vi: 'Khi tên miền không có trong `/etc/hosts`, hệ thống gửi truy vấn tới các máy chủ `nameserver` ghi trong `/etc/resolv.conf` (mặc định qua UDP cổng `53`).',
        },
        task: {
          prompt: { en: 'Inspect configured DNS servers via `cat /etc/resolv.conf`.', vi: 'Xem danh sách máy chủ DNS trong `/etc/resolv.conf` bằng `cat /etc/resolv.conf`.' },
          suggestedCmd: 'cat /etc/resolv.conf',
          hint: { en: 'Run `cat /etc/resolv.conf`.', vi: 'Chạy `cat /etc/resolv.conf`.' },
          validate: ({ result }) => !result.error && result.output.includes('nameserver'),
        },
      },
    ],
  },
  {
    id: 'm7-05-networking-http',
    moduleId: 7,
    order: 7,
    title: { en: 'Networking & API Debugging (ip, ss, dig, curl)', vi: 'Kiểm tra Mạng, Cổng & API (ss, dig, curl)' },
    shortTitle: { en: 'Networking & curl', vi: 'Mạng & HTTP' },
    commands: ['ip addr', 'ss -tulpn', 'dig', 'curl'],
    diagramKind: 'stream',
    scenario: 'linux-ops-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Once `systemctl status` confirms a service is running, verify that it actually bound a listening socket (`ss`), resolves DNS (`dig`), and answers HTTP health checks (`curl`).',
        vi: 'Khi `systemctl status` báo service đã chạy, bạn cần xác minh tiến trình thực sự đã mở cổng (`ss`), phân giải đúng DNS (`dig`) và phản hồi HTTP (`curl`).',
      },
      realWorldWhy: {
        en: '"The daemon is active, why does the browser time out?" Layer-by-layer checks isolate interface IP, port binding, DNS, and HTTP status codes in seconds.',
        vi: '"Service vẫn chạy sao người dùng không vào được?" Kiểm tra theo từng tầng mạng giúp khoanh vùng ngay lỗi nằm ở card mạng, cổng lắng nghe, DNS hay tầng ứng dụng HTTP.',
      },
      concepts: ['ip addr interfaces', 'ss -tulpn sockets', 'dig +short DNS', 'curl HTTP health checks'],
      prereqHint: {
        en: 'Connects the `Port: 8080` metadata you saw in `systemctl status api.service` to real kernel sockets.',
        vi: 'Nối thông tin `Port: 8080` trong `systemctl status api.service` với socket thực tế ở tầng kernel.',
      },
    },
    steps: [
      {
        id: 'm7-05-s1',
        title: { en: 'Layer-by-Layer Network Checks', vi: 'Kiểm tra mạng theo từng lớp' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'Troubleshoot servers from bottom to top: inspect interfaces (`ip addr`), confirm listening sockets (`ss -tulpn`), verify DNS (`dig`), then test HTTP responses (`curl`).',
          vi: 'Gỡ lỗi mạng từ tầng thấp lên cao: kiểm tra IP (`ip addr`), cổng đang lắng nghe (`ss -tulpn`), DNS (`dig`), rồi gọi thử API (`curl`).',
        },
        notice: {
          en: 'Modern Linux uses `ip` and `ss` instead of deprecated `ifconfig` and `netstat`.',
          vi: 'Linux hiện đại dùng `ip` và `ss` thay cho `ifconfig` và `netstat` đã lỗi thời.',
        },
      },
      {
        id: 'm7-05-s2',
        title: { en: 'Inspect Listening Ports With ss', vi: 'Xem cổng đang mở bằng ss' },
        badge: { en: 'Sockets', vi: 'Cổng TCP' },
        narrative: {
          en: 'List TCP/UDP listening sockets without DNS lookup delays (`-t` TCP, `-u` UDP, `-l` listening, `-p` process, `-n` numeric ports).',
          vi: 'Liệt kê các cổng TCP/UDP đang mở kèm tên tiến trình nắm giữ bằng `ss -tulpn`.',
        },
        codeWalkthrough: {
          title: { en: 'Reading ss -tulpn Socket Output', vi: 'Cách đọc bảng kết quả ss -tulpn' },
          language: 'output',
          filename: 'ss -tulpn',
          lines: [
            {
              line: 'Netid State  Local Address:Port   Process',
              note: {
                en: 'Protocol, socket state, bound IP:port, and owning user-space process.',
                vi: 'Giao thức, trạng thái socket, địa chỉ IP:cổng lắng nghe và tiến trình sở hữu.',
              },
            },
            {
              line: 'tcp   LISTEN 0.0.0.0:8080         users:(("node",pid=1820))',
              note: {
                en: '`0.0.0.0:8080` accepts traffic on all interfaces; `pid=1820` identifies the backend process.',
                vi: '`0.0.0.0:8080` nhận kết nối từ mọi card mạng; `pid=1820` là PID tiến trình đang giữ cổng.',
              },
              highlight: true,
            },
            {
              line: 'tcp   LISTEN 127.0.0.1:5432       users:(("postgres",pid=620))',
              note: {
                en: '`127.0.0.1:5432` binds loopback only so Postgres is never exposed externally.',
                vi: '`127.0.0.1:5432` chỉ mở trên loopback nội bộ, tránh lộ database ra ngoài Internet.',
              },
            },
          ],
        },
        task: {
          prompt: { en: 'List active server ports with `ss -tulpn`.', vi: 'Liệt kê các cổng đang lắng nghe bằng `ss -tulpn`.' },
          suggestedCmd: 'ss -tulpn',
          hint: { en: 'Run `ss -tulpn`.', vi: 'Chạy `ss -tulpn`.' },
          validate: ({ result }) => !result.error && result.output.includes(':8080'),
        },
      },
      {
        id: 'm7-05-s3',
        title: { en: 'Test DNS Resolution', vi: 'Kiểm tra phân giải tên miền DNS' },
        badge: { en: 'DNS', vi: 'DNS' },
        narrative: {
          en: 'Query the IP address behind `nixos.org` cleanly for scripts using `dig +short`.',
          vi: 'Truy vấn địa chỉ IP của `nixos.org` dạng ngắn gọn bằng `dig +short`.',
        },
        task: {
          prompt: { en: 'Resolve `nixos.org` with `dig +short nixos.org`.', vi: 'Tra IP của `nixos.org` bằng `dig +short nixos.org`.' },
          suggestedCmd: 'dig +short nixos.org',
          hint: { en: 'Run `dig +short nixos.org`.', vi: 'Chạy `dig +short nixos.org`.' },
          validate: ({ result }) => !result.error && result.output.trim() === '138.201.32.77',
        },
      },
      {
        id: 'm7-05-s4',
        title: { en: 'Probe Health Endpoints via curl', vi: 'Kiểm tra endpoint HTTP bằng curl' },
        badge: { en: 'HTTP', vi: 'HTTP' },
        narrative: {
          en: 'Query the local API health endpoint quietly (`-s`) without printing progress bars.',
          vi: 'Gọi kiểm tra sức khỏe API nội bộ ở chế độ im lặng (`-s`).',
        },
        task: {
          prompt: { en: 'Fetch `http://localhost:8080/health` with `curl -s http://localhost:8080/health`.', vi: 'Kiểm tra sức khỏe API bằng `curl -s http://localhost:8080/health`.' },
          suggestedCmd: 'curl -s http://localhost:8080/health',
          hint: { en: 'Run `curl -s http://localhost:8080/health`.', vi: 'Chạy `curl -s http://localhost:8080/health`.' },
          validate: ({ result }) => !result.error && result.output.includes('"ok"'),
        },
      },
    ],
  },
  {
    id: 'm7-06-ssh-cron',
    moduleId: 7,
    order: 8,
    title: { en: 'Remote Access & Scheduled Jobs (ssh, crontab)', vi: 'Truy cập từ xa SSH & Lập lịch Cron' },
    shortTitle: { en: 'SSH & Cron', vi: 'SSH & Cron' },
    commands: ['ssh-keygen', 'ssh', 'crontab -l'],
    diagramKind: 'pager',
    scenario: 'linux-ops-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'After verifying local ports and HTTP endpoints, step outward to remote administration via Ed25519 SSH keys (`~/.ssh/config`) and unattended scheduled jobs (`crontab`).',
        vi: 'Sau khi kiểm tra mạng và API nội bộ, bài này chuyển sang thao tác máy chủ từ xa qua khóa SSH Ed25519 (`~/.ssh/config`) và kiểm toán lịch chạy nền (`crontab`).',
      },
      realWorldWhy: {
        en: 'Hardened cloud VMs block password auth completely, relying on key-based SSH configs, while silent nighttime backup failures almost always trace back to minimal `$PATH` inside `cron`.',
        vi: 'Server thật đều khóa mật khẩu để dùng SSH key và alias cấu hình sẵn, còn các lỗi tác vụ chạy đêm thường bắt nguồn từ việc `cron` thiếu biến `$PATH`.',
      },
      concepts: ['Ed25519 SSH keys', '~/.ssh/config host aliases', '5-field cron schedule', 'cron minimal $PATH'],
      prereqHint: {
        en: 'Builds on `export`/`env` from `m7-03`—remember `cron` does NOT load your `.bashrc` environment.',
        vi: 'Liên hệ với `export`/`env` ở `m7-03`—lưu ý `cron` không tự nạp biến môi trường từ `.bashrc`.',
      },
    },
    steps: [
      {
        id: 'm7-06-s1',
        title: { en: 'Passwordless Keys & Automated Jobs', vi: 'Xác thực khóa Ed25519 & Tác vụ định kỳ' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'Production servers disable password logins in favor of `ed25519` key pairs and `~/.ssh/config` host aliases. Background maintenance runs via `cron` or systemd timers.',
          vi: 'Server thật tắt đăng nhập mật khẩu để dùng khóa `ed25519` và bí danh trong `~/.ssh/config`. Tác vụ định kỳ chạy qua `cron` hoặc systemd timer.',
        },
        notice: {
          en: '`cron` executes with a minimal `$PATH`. Redirect logs explicitly (`>> file.log 2>&1`) and use full binary paths.',
          vi: '`cron` chạy với `$PATH` rất tối giản. Luôn ghi rõ đường dẫn file log (`>> file.log 2>&1`) và đường dẫn tuyệt đối của lệnh.',
        },
      },
      {
        id: 'm7-06-s2',
        title: { en: 'Generate an Ed25519 Key Pair', vi: 'Tạo cặp khóa SSH Ed25519' },
        badge: { en: 'Security', vi: 'Bảo mật' },
        narrative: {
          en: 'Generate a modern Ed25519 SSH key pair inside `~/.ssh/` (`id_ed25519` private `0600`, `id_ed25519.pub` public `0644`).',
          vi: 'Tạo cặp khóa SSH Ed25519 trong `~/.ssh/` gồm khóa bí mật `0600` và khóa công khai `0644`.',
        },
        task: {
          prompt: { en: 'Generate an Ed25519 key pair with `ssh-keygen -t ed25519`.', vi: 'Tạo cặp khóa bằng `ssh-keygen -t ed25519`.' },
          suggestedCmd: 'ssh-keygen -t ed25519',
          hint: { en: 'Run `ssh-keygen -t ed25519`.', vi: 'Chạy `ssh-keygen -t ed25519`.' },
          validate: ({ result }) =>
            !result.error && (result.nextState.ops?.sshKeys.includes('ed25519') ?? false),
        },
      },
      {
        id: 'm7-06-s3',
        title: { en: 'Connect Using ~/.ssh/config Alias', vi: 'Kết nối bằng alias trong ~/.ssh/config' },
        badge: { en: 'Practice', vi: 'Thực hành' },
        narrative: {
          en: '`~/.ssh/config` already defines `Host prod-web` (user `deploy`, port `2222`). Connect using its short alias.',
          vi: 'File `~/.ssh/config` đã cấu hình sẵn `Host prod-web`. Hãy kết nối trực tiếp bằng tên ngắn đó.',
        },
        codeWalkthrough: {
          title: { en: 'Annotated ~/.ssh/config Block', vi: 'Giải thích cấu hình ~/.ssh/config' },
          language: 'conf',
          filename: '~/.ssh/config',
          lines: [
            {
              line: 'Host prod-web',
              note: { en: 'Short alias typed after `ssh prod-web`.', vi: 'Tên bí danh ngắn gọn để gõ `ssh prod-web`.' },
              highlight: true,
            },
            {
              line: '  HostName 10.0.2.50',
              note: { en: 'Actual IP address or DNS hostname of the remote server.', vi: 'Địa chỉ IP hoặc tên miền thật của máy chủ đích.' },
            },
            {
              line: '  User deploy',
              note: { en: 'Remote login user (`deploy` instead of your local `zoo` username).', vi: 'Tài khoản đăng nhập trên máy đích (thay vì user `zoo` cục bộ).' },
            },
            {
              line: '  Port 2222',
              note: { en: 'Custom SSH port overriding default port `22`.', vi: 'Cổng SSH tùy chỉnh thay cho cổng mặc định `22`.' },
            },
            {
              line: '  IdentityFile ~/.ssh/id_ed25519',
              note: { en: 'Specific private key offered for this host (`chmod 600` required).', vi: 'Đường dẫn khóa bí mật dùng cho host này (bắt buộc quyền `600`).' },
              highlight: true,
            },
          ],
        },
        task: {
          prompt: { en: 'Connect to the configured host alias via `ssh prod-web`.', vi: 'Kết nối qua alias bằng `ssh prod-web`.' },
          suggestedCmd: 'ssh prod-web',
          hint: { en: 'Run `ssh prod-web`.', vi: 'Chạy `ssh prod-web`.' },
          validate: ({ result }) => !result.error && result.output.includes('deploy@10.0.2.50:2222'),
        },
      },
      {
        id: 'm7-06-s4',
        title: { en: 'Inspect Scheduled Cron Jobs', vi: 'Kiểm tra lịch chạy Cron' },
        badge: { en: 'Cron', vi: 'Lập lịch' },
        narrative: {
          en: 'Print the user crontab schedule (`minute hour day-of-month month day-of-week command`).',
          vi: 'Hiển thị các lịch chạy tự động trong bảng cron hiện tại.',
        },
        task: {
          prompt: { en: 'List scheduled cron jobs with `crontab -l`.', vi: 'Xem danh sách cron hiện tại bằng `crontab -l`.' },
          suggestedCmd: 'crontab -l',
          hint: { en: 'Run `crontab -l`.', vi: 'Chạy `crontab -l`.' },
          validate: ({ result }) => !result.error && result.output.includes('backup-zoo.sh'),
        },
      },
    ],
  },
  {
    id: 'm7-07-incident-lab',
    moduleId: 7,
    order: 9,
    title: { en: 'Incident Debugging Lab (SadServers Style)', vi: 'Thực chiến Gỡ lỗi Sự cố (kiểu SadServers)' },
    shortTitle: { en: 'Incident Debug Lab', vi: 'Thực chiến Gỡ lỗi' },
    commands: ['journalctl', 'sed -i', 'systemctl restart', 'curl'],
    diagramKind: 'process-pipe',
    scenario: 'linux-incident-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Now combine every Module 04B skill (`journalctl`, `sed -i`, `systemctl`, `curl`, `jq`) inside a broken production environment modeled after SadServers.',
        vi: 'Giờ hãy kết hợp toàn bộ kỹ năng của Module 04B (`journalctl`, `sed -i`, `systemctl`, `curl`, `jq`) để xử lý một server đang gặp sự cố thật theo phong cách SadServers.',
      },
      realWorldWhy: {
        en: 'Production alerts rarely point to the line of config that broke. Disciplined SRE triage moves from evidence (`journalctl -p err`) to targeted fix (`sed -i`), service restart, and end-to-end health verification.',
        vi: 'Cảnh báo lúc sự cố hiếm khi chỉ thẳng dòng cấu hình sai. Quy trình SRE chuẩn luôn đi từ thu thập bằng chứng (`journalctl -p err`) → vá đúng chỗ (`sed -i`) → khởi động lại → kiểm chứng end-to-end.',
      },
      concepts: ['Root-cause triage', 'Config repair via sed -i', 'systemd recovery', 'End-to-end HTTP verification'],
      prereqHint: {
        en: 'Draws directly on `m7-02` (`sed -i`, `jq`), `m7-04` (`systemctl`, `journalctl`), and `m7-05` (`curl`).',
        vi: 'Vận dụng trực tiếp `m7-02` (`sed -i`, `jq`), `m7-04` (`systemctl`, `journalctl`) và `m7-05` (`curl`).',
      },
    },
    steps: [
      {
        id: 'm7-07-s1',
        title: { en: 'Diagnose & Recover a Failed API', vi: 'Chẩn đoán & khôi phục API bị sập' },
        badge: { en: 'Scenario', vi: 'Sự cố' },
        narrative: {
          en: 'Alert: `api.service` is down and nothing listens on port `8080`. Follow standard SRE steps: read error logs -> patch the config -> restart the service -> verify HTTP health.',
          vi: 'Cảnh báo: `api.service` đã sập và không có tiến trình nào mở cổng `8080`. Quy trình chuẩn: xem log lỗi -> sửa file cấu hình -> khởi động lại service -> xác minh API.',
        },
        notice: {
          en: 'Never guess blindly during an outage. Read `journalctl -p err` first.',
          vi: 'Không đoán mò khi hệ thống lỗi. Luôn đọc `journalctl -p err` đầu tiên.',
        },
      },
      {
        id: 'm7-07-s2',
        title: { en: 'Step 1: Inspect Error Logs', vi: 'Bước 1: Đọc log lỗi của api.service' },
        badge: { en: 'Triage', vi: 'Khoanh vùng' },
        narrative: {
          en: 'Filter `journalctl` for `api.service` error priority entries to locate the exact misconfiguration.',
          vi: 'Lọc các dòng lỗi mức `err` của `api.service` trong `journalctl` để tìm nguyên nhân gốc.',
        },
        task: {
          prompt: { en: 'Query error logs with `journalctl -u api.service -p err`.', vi: 'Xem log lỗi bằng `journalctl -u api.service -p err`.' },
          suggestedCmd: 'journalctl -u api.service -p err',
          hint: { en: 'Run `journalctl -u api.service -p err`.', vi: 'Chạy `journalctl -u api.service -p err`.' },
          challengeKind: 'fix-bug',
          symptom: {
            en: '`api.service` is in `failed` state and HTTP health checks return `503 Service Unavailable`.',
            vi: '`api.service` đang ở trạng thái `failed` và mọi request kiểm tra sức khỏe trả về `503 Service Unavailable`.',
          },
          validate: ({ result }) => !result.error && result.output.includes('PORT=badport'),
        },
      },
      {
        id: 'm7-07-s3',
        title: { en: 'Step 2: Patch /srv/app/app.conf', vi: 'Bước 2: Sửa lỗi PORT trong app.conf' },
        badge: { en: 'Fix', vi: 'Khắc phục' },
        narrative: {
          en: 'The log reports `PORT=badport` inside `/srv/app/app.conf`. Fix it to `PORT=8080` in place using `sed -i`.',
          vi: 'Log chỉ rõ `/srv/app/app.conf` bị gán sai `PORT=badport`. Dùng `sed -i` sửa lại thành `PORT=8080`.',
        },
        codeWalkthrough: {
          title: { en: 'Broken Config File Causing Crash Loop', vi: 'File cấu hình lỗi khiến dịch vụ sập' },
          language: 'conf',
          filename: '/srv/app/app.conf',
          lines: [
            {
              line: 'APP_NAME=zoo-api',
              note: { en: 'Application identifier used in telemetry headers.', vi: 'Tên định danh ứng dụng trong metadata phản hồi.' },
            },
            {
              line: 'PORT=badport',
              note: {
                en: 'Invalid non-numeric port string causes `api.service` to exit with status `1/FAILURE`. Change to `PORT=8080`.',
                vi: 'Giá trị không phải số làm `api.service` thoát với mã lỗi `1/FAILURE`. Cần sửa thành `PORT=8080`.',
              },
              highlight: true,
            },
            {
              line: 'LOG_LEVEL=info',
              note: { en: 'Standard runtime log verbosity.', vi: 'Mức độ chi tiết của nhật ký vận hành.' },
            },
          ],
        },
        task: {
          prompt: { en: "Fix `/srv/app/app.conf` via `sed -i 's/PORT=badport/PORT=8080/' /srv/app/app.conf`.", vi: "Sửa file cấu hình bằng `sed -i 's/PORT=badport/PORT=8080/' /srv/app/app.conf`." },
          suggestedCmd: "sed -i 's/PORT=badport/PORT=8080/' /srv/app/app.conf",
          hint: { en: "Run `sed -i 's/PORT=badport/PORT=8080/' /srv/app/app.conf`.", vi: "Chạy `sed -i 's/PORT=badport/PORT=8080/' /srv/app/app.conf`." },
          challengeKind: 'fix-bug',
          symptom: {
            en: '`journalctl` pinpointed `FATAL: invalid PORT=badport in /srv/app/app.conf`.',
            vi: '`journalctl` chỉ rõ lỗi `FATAL: invalid PORT=badport in /srv/app/app.conf`.',
          },
          validate: ({ result }) =>
            !result.error && (getNode(result.nextState.root, '/srv/app/app.conf')?.content?.includes('PORT=8080') ?? false),
        },
      },
      {
        id: 'm7-07-s4',
        title: { en: 'Step 3: Restart api.service', vi: 'Bước 3: Khởi động lại api.service' },
        badge: { en: 'Recover', vi: 'Khởi động lại' },
        narrative: {
          en: 'Now that `/srv/app/app.conf` specifies `PORT=8080`, restart `api.service` so systemd binds port `8080`.',
          vi: 'Sau khi sửa `PORT=8080`, khởi động lại `api.service` để systemd mở lại cổng `8080`.',
        },
        task: {
          prompt: { en: 'Restart the daemon with `systemctl restart api.service`.', vi: 'Khởi động lại service bằng `systemctl restart api.service`.' },
          suggestedCmd: 'systemctl restart api.service',
          hint: { en: 'Run `systemctl restart api.service`.', vi: 'Chạy `systemctl restart api.service`.' },
          challengeKind: 'fix-bug',
          symptom: {
            en: 'Config on disk is patched, yet `api.service` remains `failed` until `systemd` restarts the unit.',
            vi: 'File trên đĩa đã sửa nhưng `api.service` vẫn ở trạng thái `failed` cho tới khi `systemd` khởi động lại tiến trình.',
          },
          validate: ({ result }) =>
            !result.error && result.nextState.ops?.services['api.service']?.activeState === 'active',
        },
      },
      {
        id: 'm7-07-s5',
        title: { en: 'Step 4: Verify HTTP Health via jq', vi: 'Bước 4: Xác minh API trả về ok' },
        badge: { en: 'Verify', vi: 'Xác minh' },
        narrative: {
          en: 'Confirm end-to-end recovery by querying `http://localhost:8080/health` and extracting `.status` with `jq -r`.',
          vi: 'Gọi `http://localhost:8080/health` và dùng `jq -r` xác nhận trường `.status` đã trả về `ok`.',
        },
        task: {
          prompt: { en: 'Verify health JSON via `curl -s http://localhost:8080/health | jq -r .status`.', vi: 'Kiểm tra trạng thái API bằng `curl -s http://localhost:8080/health | jq -r .status`.' },
          suggestedCmd: 'curl -s http://localhost:8080/health | jq -r .status',
          hint: { en: 'Run `curl -s http://localhost:8080/health | jq -r .status`.', vi: 'Chạy `curl -s http://localhost:8080/health | jq -r .status`.' },
          validate: ({ result }) => !result.error && result.output.trim() === 'ok',
        },
      },
    ],
  },
];

export const QUIZ_7: QuizDef = {
  id: 'quiz-7',
  moduleId: 7,
  title: { en: 'Quiz 7: Modern Linux Ops & SRE Debugging', vi: 'Kiểm tra 7: Linux Ops & Gỡ lỗi Thực chiến' },
  description: {
    en: 'Verify your mastery of text pipelines, sed/awk/jq, tar/du, systemd/journalctl, ss/curl, SSH Ed25519 keys, and incident recovery.',
    vi: 'Kiểm tra kiến thức về đường ống text, sed/awk/jq, tar/du, systemd/journalctl, ss/curl, khóa SSH và xử lý sự cố server.',
  },
  questions: [
    {
      id: 'q7-1',
      kind: 'choice',
      prompt: {
        en: 'Why do you run `sort` before `uniq -c` when counting repeated lines in a log file?',
        vi: 'Vì sao phải chạy `sort` trước `uniq -c` khi muốn đếm số lần lặp của từng dòng trong file log?',
      },
      options: [
        { en: '`uniq` only merges identical lines that are adjacent to each other', vi: '`uniq` chỉ gộp được các dòng giống nhau nằm liền kề nhau' },
        { en: '`uniq` fails unless the file is compressed first', vi: '`uniq` yêu cầu file phải được nén trước' },
        { en: '`sort` automatically converts text into JSON', vi: '`sort` tự động chuyển file sang định dạng JSON' },
      ],
      correctIndex: 0,
      explanation: {
        en: '`uniq` scans sequentially and compares neighboring lines only, so sorting groups matching lines together first.',
        vi: '`uniq` chỉ so sánh từng cặp dòng liền kề nên cần `sort` gom các dòng giống nhau lại với nhau trước.',
      },
    },
    {
      id: 'q7-2',
      kind: 'input',
      prompt: {
        en: 'Write the `jq` command to extract the `.status` field from `services.json` (via stdin) as a raw, unquoted string.',
        vi: 'Viết lệnh dùng `jq` in trường `.status` dạng chuỗi thuần (raw, không có ngoặc kép) từ đầu vào chuẩn.',
      },
      placeholder: 'jq -r .status',
      acceptedPatterns: ['^jq\\s+-r\\s+["\']?\\.status["\']?\\s*$'],
      exampleAnswer: 'jq -r .status',
      explanation: {
        en: 'The `-r` (`--raw-output`) flag outputs unquoted strings cleanly for shell scripts.',
        vi: 'Cờ `-r` (`--raw-output`) bỏ dấu ngoặc kép để tiện gán biến trong script bash.',
      },
    },
    {
      id: 'q7-3',
      kind: 'input',
      prompt: {
        en: 'Type the command to filter systemd journal logs for `api.service` errors (`err` priority).',
        vi: 'Gõ lệnh lọc log mức lỗi `err` riêng của `api.service` trong journal.',
      },
      placeholder: 'journalctl -u api.service -p err',
      acceptedPatterns: ['^journalctl\\s+-u\\s+api(\\.service)?\\s+-p\\s+err\\s*$'],
      exampleAnswer: 'journalctl -u api.service -p err',
      explanation: {
        en: '`-u <unit>` isolates logs by unit and `-p err` filters error priority and above.',
        vi: '`-u <unit>` lọc theo dịch vụ và `-p err` giữ lại các dòng từ mức lỗi trở lên.',
      },
    },
    {
      id: 'q7-4',
      kind: 'input',
      prompt: {
        en: 'Type the modern command (replacing `netstat -tulpn`) to list listening TCP/UDP sockets with process names and PIDs.',
        vi: 'Gõ lệnh hiện đại (thay cho `netstat -tulpn`) để xem các cổng TCP/UDP đang lắng nghe kèm tiến trình.',
      },
      placeholder: 'ss -tulpn',
      acceptedPatterns: ['^ss\\s+-[tulnp]+\\s*$'],
      exampleAnswer: 'ss -tulpn',
      explanation: {
        en: '`ss -tulpn` queries kernel socket state directly without DNS delay (`-n`).',
        vi: '`ss -tulpn` đọc thẳng trạng thái socket từ kernel và tắt phân giải DNS (`-n`) nên rất nhanh.',
      },
    },
    {
      id: 'q7-5',
      kind: 'choice',
      prompt: {
        en: 'Which key algorithm is the modern default recommendation for `ssh-keygen`?',
        vi: 'Thuật toán khóa nào được khuyến nghị làm mặc định khi tạo SSH key mới bằng `ssh-keygen`?',
      },
      options: [
        { en: 'ed25519', vi: 'ed25519' },
        { en: 'telnet-plain', vi: 'telnet-plain' },
        { en: 'dsa-1024', vi: 'dsa-1024' },
      ],
      correctIndex: 0,
      explanation: {
        en: '`ssh-keygen -t ed25519` generates compact, fast, high-security keys.',
        vi: '`ssh-keygen -t ed25519` tạo khóa ngắn gọn, tốc độ xác thực nhanh và độ an toàn cao.',
      },
    },
    {
      id: 'q7-6',
      kind: 'choice',
      prompt: {
        en: 'Why can a working shell script fail when scheduled inside `cron`?',
        vi: 'Vì sao một script chạy tay bình thường đôi khi lại thất bại khi đưa vào `cron`?',
      },
      options: [
        { en: '`cron` runs with a minimal `$PATH` and misses shell login environment variables', vi: '`cron` chạy với `$PATH` rất tối giản và thiếu các biến môi trường trong `.bashrc`' },
        { en: '`cron` only executes Ruby files', vi: '`cron` chỉ chạy được file Ruby' },
        { en: '`cron` deletes files inside `/home`', vi: '`cron` tự động xóa file trong `/home`' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Always set `PATH`, use explicit binary paths, or switch to systemd timers for full unit environment logging.',
        vi: 'Cần khai báo rõ `PATH`, đường dẫn đầy đủ của lệnh, hoặc dùng systemd timer để kiểm soát môi trường và log.',
      },
    },
  ],
};
