import type { LessonDef, QuizDef } from './types';

export const MODULE_8_LESSONS: LessonDef[] = [
  {
    id: 'm8-00-bash-basics-editors',
    moduleId: 8,
    order: 1,
    title: { en: 'Bash Scripting Fundamentals & Terminal Editors (nano, vim)', vi: 'Nhập môn Bash Scripting & Soạn thảo Terminal (nano, vim)' },
    shortTitle: { en: 'Bash Basics & Editors', vi: 'Bash & Soạn thảo' },
    commands: ['nano', 'vim', 'cat', 'bash', 'chmod'],
    diagramKind: 'pager',
    scenario: 'linux-bash-basics-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Before auditing Bash scripts with `shellcheck`, learn how to **edit text files in terminal (`nano`/`vim`)** and write basic scripts cleanly: shebang `#!/usr/bin/env bash`, variables, quoting (`\'...\'` vs `"..."`), conditionals, and `for` loops.',
        vi: 'Trước khi dùng `shellcheck` kiểm lỗi, hãy nắm vững cách **sửa file cấu hình trực tiếp trên terminal (`nano`/`vim`)** và viết kịch bản Bash cơ bản: shebang, biến, dấu nháy `\' \'` vs `" "`, `if` và vòng lặp `for`.',
      },
      realWorldWhy: {
        en: 'Over SSH there is no VS Code window. Knowing how to edit `/etc` safely in `nano` (or save & quit `vim` `:wq` / `:q!`) and script repeatable automation is core Linux craft.',
        vi: 'Khi SSH vào server thật không có giao diện đồ họa, bạn cần biết sửa file bằng `nano` (hoặc thoát `vim` bằng `:wq` / `:q!`) và viết script Bash tự động hóa sạch sẽ.',
      },
      concepts: ['nano Ctrl+O/X & vim :wq/:q!', 'shebang #!/usr/bin/env bash', 'Single vs Double quotes', 'if / for / $@ args'],
    },
    steps: [
      {
        id: 'm8-00-s1',
        title: { en: 'Editing Configs on Servers: nano vs vim', vi: 'Sửa file trên Terminal: nano vs vim' },
        badge: { en: 'Editors', vi: 'Soạn thảo' },
        narrative: {
          en: '**`nano`** stays directly in edit mode (`Ctrl+O` saves, `Ctrl+X` exits). **`vim`** is modal: starts in **Normal mode** (navigation), press `i` for **Insert mode** (typing), and press `Esc` then `:wq` (save & quit) or `:q!` (quit without saving). Inspect `nano --help`.',
          vi: '**`nano`** dễ dùng ngay cho người mới (`Ctrl+O` lưu, `Ctrl+X` thoát). **`vim`** chia 3 chế độ: **Normal** (di chuyển), nhấn `i` để sang **Insert** (gõ chữ), rồi nhấn `Esc` + `:wq` (lưu & thoát) hoặc `:q!` (thoát bỏ sửa). Xem tóm tắt với `nano --help`.',
        },
        codeWalkthrough: {
          title: { en: 'Quick survival keys for nano and vim', vi: 'Phím sinh tồn cho nano & vim trên server' },
          language: 'output',
          filename: 'terminal-editors',
          lines: [
            { line: 'nano <file>  -> Ctrl+O (Save) | Ctrl+X (Exit) | Ctrl+K (Cut line)', note: { en: 'Notice `^X` at the bottom of nano means hold `Ctrl + X`.', vi: 'Ký hiệu `^X` ở chân màn hình nano nghĩa là bấm `Ctrl + X`.' }, highlight: true },
            { line: 'vim <file>   -> i (Insert mode) -> type -> Esc -> :wq (Save & Quit)', note: { en: 'Press `Esc` anytime to return to Normal mode before running `:` commands.', vi: 'Luôn nhấn `Esc` về Normal mode trước khi gõ `:wq` hoặc `:q!`.' } },
            { line: 'vim abort    -> Esc -> :q! (Discard edits and force quit)', note: { en: 'Saves you immediately when trapped inside `vim` or `git commit`.', vi: 'Cứu nguy tức thì nếu lỡ kẹt trong `vim` khi chạy `git commit`!' }, highlight: true },
          ],
        },
        task: {
          prompt: { en: 'Print `nano` keyboard controls with `nano --help`.', vi: 'Xem bảng phím tắt `nano` bằng `nano --help`.' },
          suggestedCmd: 'nano --help',
          hint: { en: 'Run `nano --help`.', vi: 'Chạy `nano --help`.' },
          validate: ({ result }) => !result.error && result.output.includes('Ctrl+O'),
        },
      },
      {
        id: 'm8-00-s2',
        title: { en: 'Script Anatomy & Shebang (#!/usr/bin/env bash)', vi: 'Cấu trúc Script & Dòng Shebang' },
        badge: { en: 'Shebang', vi: 'Shebang' },
        narrative: {
          en: 'Line 1 (`#!/usr/bin/env bash`) tells the kernel which interpreter runs the file. Variable assignments have **no spaces around `=`** (`NAME="zoo"`). Read `hello.sh` first.',
          vi: 'Dòng 1 (`#!/usr/bin/env bash`) báo cho kernel trình thông dịch cần gọi. Phép gán biến Bash **không được có khoảng trắng quanh `=`** (`NAME="zoo"`). Đọc thử `hello.sh`.',
        },
        task: {
          prompt: { en: 'Inspect `hello.sh` with `cat hello.sh`.', vi: 'Đọc nội dung `hello.sh` bằng `cat hello.sh`.' },
          suggestedCmd: 'cat hello.sh',
          hint: { en: 'Run `cat hello.sh`.', vi: 'Chạy `cat hello.sh`.' },
          validate: ({ result }) => !result.error && result.output.includes('#!/usr/bin/env bash'),
        },
      },
      {
        id: 'm8-00-s3',
        title: { en: 'Variables & Quoting: Single vs Double Quotes', vi: 'Biến & Dấu nháy: Đơn (\'...\') vs Kép ("...")' },
        badge: { en: 'Quoting', vi: 'Dấu nháy' },
        narrative: {
          en: '**Single quotes `\'$NAME\'`** preserve text strictly literally (`$NAME` stays `$NAME`), while **double quotes `"$NAME"`** expand variables safely (`$NAME` → `zoo`). Watch both execute via `bash hello.sh`.',
          vi: '**Nháy đơn `\'$NAME\'`** giữ nguyên chữ thô (`$NAME` vẫn là `$NAME`), còn **nháy kép `"$NAME"`** bung giá trị biến an toàn (`$NAME` → `zoo`). Chạy `bash hello.sh` để thấy khác biệt.',
        },
        task: {
          prompt: { en: 'Execute `hello.sh` with `bash hello.sh`.', vi: 'Chạy thử `hello.sh` bằng `bash hello.sh`.' },
          suggestedCmd: 'bash hello.sh',
          hint: { en: 'Run `bash hello.sh`.', vi: 'Chạy `bash hello.sh`.' },
          validate: ({ result }) =>
            !result.error &&
            result.output.includes('Single quote stays literal: $NAME') &&
            result.output.includes('Double quote expands: zoo'),
        },
      },
      {
        id: 'm8-00-s4',
        title: { en: 'Conditionals (if), for Loops & Arguments ($@)', vi: 'Rẽ nhánh (if), Vòng lặp for & Tham số $@' },
        badge: { en: 'Control Flow', vi: 'Điều khiển' },
        narrative: {
          en: '`loop.sh` checks argument count `$#` using `if [ "$#" -eq 0 ]` and iterates over all passed CLI arguments with `for svc in "$@";`. Run it with three services!',
          vi: '`loop.sh` kiểm tra số tham số `$#` qua `if [ "$#" -eq 0 ]` rồi duyệt toàn bộ đối số truyền vào bằng `for svc in "$@";`. Hãy truyền 3 tên dịch vụ vào chạy thử.',
        },
        task: {
          prompt: { en: 'Loop over `api db worker` via `bash loop.sh api db worker`.', vi: 'Chạy vòng lặp qua 3 tham số: `bash loop.sh api db worker`.' },
          suggestedCmd: 'bash loop.sh api db worker',
          hint: { en: 'Run `bash loop.sh api db worker`.', vi: 'Chạy `bash loop.sh api db worker`.' },
          validate: ({ result }) =>
            !result.error &&
            result.output.includes('Checking service: api') &&
            result.output.includes('Checking service: worker'),
        },
      },
      {
        id: 'm8-00-s5',
        title: { en: 'Grant Executable Bit (chmod 755)', vi: 'Cấp quyền Thực thi để chạy trực tiếp (chmod 755)' },
        badge: { en: 'Permissions', vi: 'Phân quyền' },
        narrative: {
          en: 'Notice `hello.sh` currently has mode `644`. Grant execute permission (`chmod 755 hello.sh`) so it can run directly as `./hello.sh` via its shebang!',
          vi: 'File `hello.sh` đang có quyền `644` (chưa chạy trực tiếp được). Cấp quyền thực thi bằng `chmod 755 hello.sh` để gọi thẳng `./hello.sh` nhờ dòng shebang!',
        },
        task: {
          prompt: { en: 'Set executable permissions with `chmod 755 hello.sh`.', vi: 'Cấp quyền chạy bằng `chmod 755 hello.sh`.' },
          suggestedCmd: 'chmod 755 hello.sh',
          hint: { en: 'Run `chmod 755 hello.sh`.', vi: 'Chạy `chmod 755 hello.sh`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'chmod' &&
            Boolean(result.action.targetPaths?.some((p) => p.endsWith('hello.sh'))),
        },
      },
    ],
  },
  {
    id: 'm8-01-safe-bash-shellcheck',
    moduleId: 8,
    order: 2,
    title: { en: 'Safe Bash, ShellCheck & Exit Codes ($?, xargs)', vi: 'Bash An toàn, ShellCheck & Mã thoát ($?, xargs)' },
    shortTitle: { en: 'Safe Bash & Lint', vi: 'Bash & ShellCheck' },
    commands: ['shellcheck', 'echo $?', 'xargs'],
    diagramKind: 'process-pipe',
    scenario: 'linux-shell-debug-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'In Module 04B you assembled fast CLI pipelines and repaired a broken config. Module 04C starts with making automation scripts safe: linting with `shellcheck`, checking exit codes (`$?`), and feeding lines safely through `xargs`.',
        vi: 'Ở Module 04B bạn đã làm quen đường ống CLI và sửa lỗi dịch vụ. Module 04C bắt đầu bằng kỹ năng viết script an toàn: rà lỗi tĩnh bằng `shellcheck`, kiểm tra mã thoát `$?` và truyền tham số qua `xargs`.',
      },
      realWorldWhy: {
        en: 'An unquoted `$TARGET_DIR` containing a space or wildcard can turn `rm -rf $TARGET_DIR/*` into a catastrophic wipe. Static linting catches quoting traps before code hits production.',
        vi: 'Chỉ một biến `$TARGET_DIR` thiếu ngoặc kép khi chứa khoảng trắng cũng có thể biến `rm -rf $TARGET_DIR/*` thành thảm họa xóa nhầm. Lint tĩnh giúp chặn lỗi trước khi chạy thật.',
      },
      concepts: ['SC2086 unquoted expansion', 'Exit code $? (0 vs non-zero)', 'set -euo pipefail', 'xargs stdin-to-args'],
      prereqHint: {
        en: 'Builds directly on pipes `|` and `cat` from Modules 03–04B.',
        vi: 'Nối tiếp kiến thức đường ống `|` và `cat` từ Modules 03–04B.',
      },
    },
    steps: [
      {
        id: 'm8-01-s1',
        title: { en: 'Why Unquoted Bash Variables Break', vi: 'Vì sao biến Bash thiếu ngoặc kép gây lỗi' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'When Bash expands `$VAR` without double quotes, it performs word splitting and filename globbing. `shellcheck` analyzes scripts statically to flag bugs like `SC2086`, while `$?` exposes the last command exit code (`0` = success, non-zero = failure).',
          vi: 'Khi Bash mở rộng `$VAR` không có ngoặc kép, nó tự tách từ theo khoảng trắng và bung wildcard. `shellcheck` kiểm tra tĩnh để bắt các bẫy như `SC2086`, còn `$?` cho biết mã thoát lệnh trước (`0` = thành công, khác `0` = lỗi).',
        },
        notice: {
          en: 'Start production scripts with `set -euo pipefail` so undefined variables and failed pipeline stages abort immediately instead of limping onward.',
          vi: 'Luôn thêm `set -euo pipefail` ở đầu script vận hành để dừng ngay khi gặp biến rỗng hoặc lỗi giữa đường ống.',
        },
      },
      {
        id: 'm8-01-s2',
        title: { en: 'Step 1: Catch SC2086 With shellcheck', vi: 'Bước 1: Bắt lỗi SC2086 bằng shellcheck' },
        badge: { en: 'Lint', vi: 'Kiểm tra tĩnh' },
        narrative: {
          en: 'Inspect `deploy-check.sh` using `shellcheck`. Notice how the unquoted variable `$TARGET_DIR` triggers warning `SC2086` and exits with a non-zero status.',
          vi: 'Kiểm tra `deploy-check.sh` bằng `shellcheck`. Biến `$TARGET_DIR` không đặt trong ngoặc kép sẽ kích hoạt cảnh báo `SC2086` và trả về mã thoát khác 0.',
        },
        codeWalkthrough: {
          title: { en: 'Buggy Unquoted Line vs Safe Quoted Line', vi: 'Dòng lỗi thiếu ngoặc kép vs Dòng chuẩn' },
          language: 'bash',
          filename: 'deploy-check.sh',
          lines: [
            {
              line: '#!/usr/bin/env bash',
              note: { en: 'Portable shebang resolving `bash` from `$PATH`.', vi: 'Khai báo trình thông dịch `bash` tìm qua `$PATH`.' },
            },
            {
              line: 'TARGET_DIR="/home/zoo/animals"',
              note: { en: 'Assignment quotes safely, but expansion still needs quotes.', vi: 'Khi gán đã có ngoặc kép, nhưng lúc gọi biến vẫn phải bọc lại.' },
            },
            {
              line: 'ls $TARGET_DIR',
              note: {
                en: 'BUG (`SC2086`): unquoted `$TARGET_DIR` splits on spaces and expands globs.',
                vi: 'LỖI (`SC2086`): `$TARGET_DIR` thiếu ngoặc kép sẽ bị tách từ khi đường dẫn có dấu cách.',
              },
              highlight: true,
            },
            {
              line: '# Safe fix: ls "$TARGET_DIR"',
              note: {
                en: 'Double quotes keep the entire path as one single argument.',
                vi: 'Bọc trong `"$TARGET_DIR"` giữ nguyên toàn bộ chuỗi thành một tham số duy nhất.',
              },
            },
          ],
        },
        task: {
          prompt: { en: 'Lint the buggy script with `shellcheck deploy-check.sh`.', vi: 'Chạy linter lên file lỗi bằng `shellcheck deploy-check.sh`.' },
          suggestedCmd: 'shellcheck deploy-check.sh',
          hint: { en: 'Run `shellcheck deploy-check.sh`.', vi: 'Chạy `shellcheck deploy-check.sh`.' },
          challengeKind: 'fix-bug',
          symptom: {
            en: '`deploy-check.sh` contains an unquoted path variable that fails CI static checks.',
            vi: '`deploy-check.sh` chứa biến đường dẫn không bọc ngoặc kép khiến bước kiểm tra CI báo lỗi.',
          },
          validate: ({ result }) => Boolean(result.error && result.error.includes('SC2086')),
        },
      },
      {
        id: 'm8-01-s3',
        title: { en: 'Step 2: Read the Exit Status ($?)', vi: 'Bước 2: Kiểm tra mã thoát ($?)' },
        badge: { en: 'Exit Code', vi: 'Mã thoát' },
        narrative: {
          en: '`shellcheck deploy-check.sh` returned a failure exit status. Print `$?` immediately so you can verify how shells and CI pipelines detect errors programmatically.',
          vi: '`shellcheck deploy-check.sh` vừa trả về mã thoát lỗi. Hãy in giá trị `$?` để xem shell và CI nhận biết thất bại như thế nào.',
        },
        task: {
          prompt: { en: 'Print the previous exit code via `echo $?`.', vi: 'In mã thoát của lệnh vừa chạy bằng `echo $?`.' },
          suggestedCmd: 'echo $?',
          hint: { en: 'Run `echo $?`.', vi: 'Chạy `echo $?`.' },
          validate: ({ result }) => !result.error && result.output.trim() === '1',
        },
      },
      {
        id: 'm8-01-s4',
        title: { en: 'Step 3: Verify a Hardened Script', vi: 'Bước 3: Xác minh script đã chuẩn hóa' },
        badge: { en: 'Verify', vi: 'Xác minh' },
        narrative: {
          en: 'Compare with `clean.sh`, which uses `set -euo pipefail` and double-quoted `"$TARGET"`. Run `shellcheck` on `clean.sh` to confirm zero warnings.',
          vi: 'Kiểm tra `clean.sh`—file đã bật `set -euo pipefail` và bọc `"$TARGET"` cẩn thận—để xác nhận đạt `0 warnings`.',
        },
        task: {
          prompt: { en: 'Verify `clean.sh` passes linting with `shellcheck clean.sh`.', vi: 'Kiểm tra `clean.sh` không có cảnh báo bằng `shellcheck clean.sh`.' },
          suggestedCmd: 'shellcheck clean.sh',
          hint: { en: 'Run `shellcheck clean.sh`.', vi: 'Chạy `shellcheck clean.sh`.' },
          validate: ({ result }) => !result.error && result.output.includes('0 warnings'),
        },
      },
      {
        id: 'm8-01-s5',
        title: { en: 'Step 4: Convert Stdin Lines Into Args (xargs)', vi: 'Bước 4: Chuyển stdin thành tham số (xargs)' },
        badge: { en: 'Pipeline', vi: 'Đường ống' },
        narrative: {
          en: 'Instead of parsing filenames inside fragile `for f in $(cat ...)` loops, pipe line lists cleanly into `xargs`. Test turning `targets.txt` entries into `echo` arguments.',
          vi: 'Thay vì dùng vòng lặp `for f in $(cat ...)` dễ vỡ, hãy dẫn luồng văn bản qua `xargs`. Thử truyền danh sách trong `targets.txt` sang `echo`.',
        },
        task: {
          prompt: { en: 'Pipe `targets.txt` through `xargs` with `cat targets.txt | xargs echo`.', vi: 'Đưa danh sách `targets.txt` qua `xargs` bằng `cat targets.txt | xargs echo`.' },
          suggestedCmd: 'cat targets.txt | xargs echo',
          hint: { en: 'Run `cat targets.txt | xargs echo`.', vi: 'Chạy `cat targets.txt | xargs echo`.' },
          validate: ({ result }) => !result.error && result.output.includes('animals/lions'),
        },
      },
    ],
  },
  {
    id: 'm8-02-sudo-chown-lsblk',
    moduleId: 8,
    order: 3,
    title: { en: 'Privilege Escalation, Ownership & Block Devices (sudo, chown, lsblk)', vi: 'Quyền quản trị, Chủ sở hữu & Ổ đĩa (sudo, chown, lsblk)' },
    shortTitle: { en: 'sudo, chown & lsblk', vi: 'sudo, chown & lsblk' },
    commands: ['sudo', 'chown', 'lsblk'],
    diagramKind: 'disk',
    scenario: 'linux-storage-inode-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Clean scripts still fail with `Operation not permitted` when files belong to `root` or sit on unfamiliar storage mounts. Next you learn least-privilege elevation (`sudo`), ownership repair (`chown`), and block device mapping (`lsblk`).',
        vi: 'Dù script viết chuẩn, hệ thống vẫn báo `Operation not permitted` nếu file thuộc về `root` hoặc nằm trên phân vùng khác. Bài này dạy leo quyền có kiểm soát (`sudo`), đổi chủ sở hữu (`chown`) và soi ổ đĩa (`lsblk`).',
      },
      realWorldWhy: {
        en: 'Before editing `/etc` or fixing app data directories after a root-run deployment, engineers audit `sudo -l`, fix ownership with `chown`, and verify physical disks via `lsblk`.',
        vi: 'Sau khi deploy nhầm bằng `root` hoặc gắn thêm ổ đĩa mới trên cloud, kỹ sư luôn kiểm tra quyền qua `sudo -l`, trả lại owner bằng `chown` và đối chiếu phân vùng bằng `lsblk`.',
      },
      concepts: ['sudo -l policy audit', 'chown user:group', 'lsblk disk/partition tree'],
      prereqHint: {
        en: 'Extends `chmod` and file ownership from Module 02.',
        vi: 'Mở rộng kiến thức phân quyền `chmod` và chủ sở hữu tập tin từ Module 02.',
      },
    },
    steps: [
      {
        id: 'm8-02-s1',
        title: { en: 'Least Privilege & Block Storage Layout', vi: 'Nguyên tắc quyền tối thiểu & Sơ đồ khối đĩa' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'Never run your daily shell as `root`. Use `sudo -l` to check permitted admin binaries, `sudo chown` to transfer ownership of root-created files back to service users, and `lsblk` to inspect disks, partitions, and mountpoints.',
          vi: 'Không làm việc thường xuyên dưới tài khoản `root`. Dùng `sudo -l` xem danh sách lệnh được phép nâng quyền, `sudo chown` trả lại quyền sở hữu file, và `lsblk` để đọc cây ổ đĩa vật lý.',
        },
      },
      {
        id: 'm8-02-s2',
        title: { en: 'Step 1: Audit Allowed sudo Rules', vi: 'Bước 1: Kiểm tra quyền sudo được cấp' },
        badge: { en: 'Audit', vi: 'Kiểm toán' },
        narrative: {
          en: 'Before elevating privileges on an unfamiliar host, check which commands your account is authorized to run via `sudo -l`.',
          vi: 'Trước khi chạy lệnh quản trị trên máy chủ mới, hãy liệt kê các lệnh bạn được cấp quyền qua `sudo -l`.',
        },
        task: {
          prompt: { en: 'Inspect your sudo permissions with `sudo -l`.', vi: 'Kiểm tra danh sách quyền sudo bằng `sudo -l`.' },
          suggestedCmd: 'sudo -l',
          hint: { en: 'Run `sudo -l`.', vi: 'Chạy `sudo -l`.' },
          validate: ({ result }) => !result.error && result.output.includes('NOPASSWD'),
        },
      },
      {
        id: 'm8-02-s3',
        title: { en: 'Step 2: Fix Root-Owned File Ownership', vi: 'Bước 2: Sửa quyền sở hữu file của root' },
        badge: { en: 'Ownership', vi: 'Sở hữu' },
        narrative: {
          en: '`/srv/app/README.md` is owned by `root:root`, blocking non-root updates. Reassign ownership to `zoo:keepers` using `sudo chown`.',
          vi: 'File `/srv/app/README.md` đang thuộc `root:root` nên tài khoản `zoo` không sửa được. Hãy chuyển quyền sở hữu sang `zoo:keepers` bằng `sudo chown`.',
        },
        task: {
          prompt: { en: 'Change ownership via `sudo chown zoo:keepers /srv/app/README.md`.', vi: 'Đổi chủ sở hữu bằng `sudo chown zoo:keepers /srv/app/README.md`.' },
          suggestedCmd: 'sudo chown zoo:keepers /srv/app/README.md',
          hint: { en: 'Run `sudo chown zoo:keepers /srv/app/README.md`.', vi: 'Chạy `sudo chown zoo:keepers /srv/app/README.md`.' },
          validate: ({ result }) => !result.error && result.output.includes('changed ownership'),
        },
      },
      {
        id: 'm8-02-s4',
        title: { en: 'Step 3: Inspect Disks & Partitions With lsblk', vi: 'Bước 3: Xem ổ đĩa & phân vùng bằng lsblk' },
        badge: { en: 'Storage', vi: 'Lưu trữ' },
        narrative: {
          en: 'List block devices to see how physical disks split into partitions, filesystems (`vfat`, `ext4`), and OS mountpoints.',
          vi: 'Liệt kê thiết bị khối để xem ổ đĩa vật lý chia thành phân vùng, định dạng (`vfat`, `ext4`) và điểm gắn kết như thế nào.',
        },
        codeWalkthrough: {
          title: { en: 'Understanding lsblk Partitions & Mountpoints', vi: 'Đọc bảng phân vùng & mountpoint từ lsblk' },
          language: 'output',
          filename: 'lsblk',
          lines: [
            {
              line: 'NAME     SIZE TYPE FSTYPE MOUNTPOINT',
              note: { en: 'Device name, capacity, block type (`disk` vs `part`), filesystem format, and mount path.', vi: 'Tên thiết bị, dung lượng, loại (`disk` hay `part`), định dạng và thư mục gắn.' },
            },
            {
              line: 'vda       64G disk',
              note: { en: 'Raw 64 GB virtual block device (`vda`); unformatted parent disk.', vi: 'Ổ đĩa ảo 64 GB gốc (`vda`); chưa gắn trực tiếp vào cây thư mục.' },
            },
            {
              line: '├─vda1   512M part vfat   /boot',
              note: { en: 'FAT32 (`vfat`) boot/EFI partition holding kernel images and bootloader entries.', vi: 'Phân vùng khởi động EFI (`vfat`) 512 MB gắn vào `/boot`.' },
            },
            {
              line: '└─vda2  63.5G part ext4   /',
              note: { en: 'Primary Linux `ext4` root partition mounted at `/` holding OS and `/srv/app`.', vi: 'Phân vùng chính định dạng `ext4` gắn tại `/` chứa toàn bộ hệ thống.' },
              highlight: true,
            },
          ],
        },
        task: {
          prompt: { en: 'Inspect attached disks and mountpoints with `lsblk`.', vi: 'Kiểm tra cây ổ đĩa và phân vùng bằng `lsblk`.' },
          suggestedCmd: 'lsblk',
          hint: { en: 'Run `lsblk`.', vi: 'Chạy `lsblk`.' },
          validate: ({ result }) => !result.error && result.output.includes('ext4'),
        },
      },
    ],
  },
  {
    id: 'm8-03-inode-exhaustion',
    moduleId: 8,
    order: 4,
    title: { en: 'Inode Exhaustion Troubleshooting (df -i)', vi: 'Xử lý cạn kiệt Inode (df -i)' },
    shortTitle: { en: 'Inode Exhaustion', vi: 'Cạn kiệt Inode' },
    commands: ['df -i', 'rm -r'],
    diagramKind: 'disk',
    scenario: 'linux-storage-inode-lab',
    bridgeIntro: {
      fromPrev: {
        en: '`lsblk` showed `/dev/vda2` formatted as `ext4` mounted on `/`. Every file on `ext4` consumes one **inode** metadata slot—and running out of inodes breaks writes even with gigabytes free.',
        vi: '`lsblk` cho thấy `/` dùng hệ thống tập tin `ext4`. Mỗi file trên `ext4` chiếm một **inode** lưu siêu dữ liệu—khi hết inode, hệ thống báo đầy đĩa dù dung lượng GB vẫn còn rất nhiều.',
      },
      realWorldWhy: {
        en: 'Millions of tiny session cookies, cache shards, or failed mail queue files exhaust the fixed inode table silently. Knowing `df -i` saves hours of confusion when `df -h` looks healthy.',
        vi: 'Hàng triệu file cache hoặc session nhỏ xíu có thể lấp kín bảng inode. Kiểm tra `df -i` giúp bạn tìm đúng thủ phạm thay vì bối rối nhìn `df -h` còn trống hàng chục GB.',
      },
      concepts: ['Inode table limits', 'df -i vs df -h', 'Cleaning small-file storms'],
      prereqHint: {
        en: 'Contrasts directly with `df -h` (byte capacity) from Module 04.',
        vi: 'Đối chiếu trực tiếp với `df -h` (dung lượng byte) đã học ở Module 04.',
      },
    },
    steps: [
      {
        id: 'm8-03-s1',
        title: { en: 'Why Free Gigabytes Still Fail Writes', vi: 'Vì sao còn nhiều GB trống vẫn không ghi được file' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'On `ext4`, each file or directory needs one **inode** storing owner, permissions, timestamps, and block pointers. Even 0-byte files use an inode, so millions of tiny temp files hit `100%` `IUse%` while byte usage stays low.',
          vi: 'Trên `ext4`, mỗi tập tin hoặc thư mục cần đúng một **inode** chứa thông tin phân quyền, chủ sở hữu và con trỏ dữ liệu. Ngay cả file 0 byte vẫn tốn một inode, nên hàng loạt file rác nhỏ sẽ đẩy `IUse%` lên `100%`.',
        },
      },
      {
        id: 'm8-03-s2',
        title: { en: 'Step 1: Check Filesystem Inode Usage', vi: 'Bước 1: Kiểm tra tỷ lệ sử dụng Inode' },
        badge: { en: 'Diagnose', vi: 'Chẩn đoán' },
        narrative: {
          en: 'Writing new logs fails with `No space left on device`, even though `df -h` shows free gigabytes. Run `df -i` to inspect inode capacity on `/dev/vda2`.',
          vi: 'Ghi log mới báo `No space left on device` dù `df -h` vẫn còn trống rất nhiều. Hãy chạy `df -i` để kiểm tra bảng inode trên `/dev/vda2`.',
        },
        codeWalkthrough: {
          title: { en: 'Reading df -i Inode Counters', vi: 'Giải nghĩa các cột của df -i' },
          language: 'output',
          filename: 'df -i',
          lines: [
            {
              line: 'Filesystem        Inodes    IUsed    IFree IUse% Mounted on',
              note: { en: 'Total allocated inode slots, used slots, free slots, percentage, and mount path.', vi: 'Tổng số inode được cấp, số đã dùng, còn trống, tỷ lệ % và điểm gắn.' },
            },
            {
              line: '/dev/vda2        4194304  4194304        0  100% /',
              note: {
                en: '`IFree = 0` (`100%`) means no new files can be created anywhere under `/`.',
                vi: '`IFree = 0` (`100%`) nghĩa là không thể tạo thêm bất kỳ file mới nào trên `/`.',
              },
              highlight: true,
            },
          ],
        },
        task: {
          prompt: { en: 'Inspect inode utilization with `df -i`.', vi: 'Kiểm tra tỷ lệ dùng inode bằng `df -i`.' },
          suggestedCmd: 'df -i',
          hint: { en: 'Run `df -i`.', vi: 'Chạy `df -i`.' },
          challengeKind: 'fix-bug',
          symptom: {
            en: 'Creating any file fails with `No space left on device` despite `df -h` reporting >60% free disk bytes.',
            vi: 'Mọi thao tác tạo file mới đều lỗi `No space left on device` dù `df -h` vẫn báo trống hơn 60% dung lượng.',
          },
          validate: ({ result }) => !result.error && result.output.includes('100%'),
        },
      },
      {
        id: 'm8-03-s3',
        title: { en: 'Step 2: Remove the Small-File Cache Storm', vi: 'Bước 2: Dọn thư mục cache chứa đầy file nhỏ' },
        badge: { en: 'Remediate', vi: 'Khắc phục' },
        narrative: {
          en: 'Investigation points to `/tmp/cache-shards` flooded with orphaned temporary shards. Delete the directory tree recursively to free those inodes.',
          vi: 'Truy vết phát hiện `/tmp/cache-shards` chứa hàng loạt file tạm mồ côi. Xóa đệ quy thư mục này để giải phóng toàn bộ inode bị kẹt.',
        },
        task: {
          prompt: { en: 'Delete `/tmp/cache-shards` recursively with `rm -r /tmp/cache-shards`.', vi: 'Xóa đệ quy thư mục rác bằng `rm -r /tmp/cache-shards`.' },
          suggestedCmd: 'rm -r /tmp/cache-shards',
          hint: { en: 'Run `rm -r /tmp/cache-shards`.', vi: 'Chạy `rm -r /tmp/cache-shards`.' },
          validate: ({ result }) => !result.error && result.action.type === 'rm',
        },
      },
      {
        id: 'm8-03-s4',
        title: { en: 'Step 3: Verify Inodes Dropped Back to Normal', vi: 'Bước 3: Xác minh Inode đã được giải phóng' },
        badge: { en: 'Verify', vi: 'Xác minh' },
        narrative: {
          en: 'Re-run `df -i` to confirm `IUse%` dropped cleanly back down to healthy levels (~`4%`).',
          vi: 'Chạy lại `df -i` để chắc chắn tỷ lệ `IUse%` đã giảm mạnh về mức an toàn (~`4%`).',
        },
        task: {
          prompt: { en: 'Verify freed inodes with `df -i`.', vi: 'Kiểm tra lại bảng inode bằng `df -i`.' },
          suggestedCmd: 'df -i',
          hint: { en: 'Run `df -i`.', vi: 'Chạy `df -i`.' },
          validate: ({ result }) => !result.error && result.output.includes('4%'),
        },
      },
    ],
  },
  {
    id: 'm8-04-port-conflict-triage',
    moduleId: 8,
    order: 5,
    title: { en: 'Port Conflict Triage (lsof, kill -9, systemctl)', vi: 'Gỡ xung đột Cổng mạng (lsof, kill -9, systemctl)' },
    shortTitle: { en: 'Port Conflicts', vi: 'Xung đột Cổng' },
    commands: ['lsof', 'kill -9', 'systemctl start'],
    diagramKind: 'process-pipe',
    scenario: 'linux-port-conflict-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Once disk space and file permissions are healthy, another classic outage stops daemons from booting: another process already claimed the TCP port (`EADDRINUSE`).',
        vi: 'Khi ổ đĩa và phân quyền đã thông suốt, lỗi kinh điển tiếp theo khiến service không bật được là cổng TCP đã bị tiến trình khác chiếm giữ (`address already in use`).',
      },
      realWorldWhy: {
        en: 'Ad-hoc dev servers (`python3 -m http.server`) or orphaned workers often squat on `:8080`, preventing `api.service` from starting after a deploy. `lsof -i` exposes the exact squatter PID.',
        vi: 'Một server test chạy tay (`python3 -m http.server`) hoặc tiến trình treo bỏ quên rất hay chiếm mất cổng `:8080`, làm `api.service` lỗi khi deploy. `lsof -i` giúp chỉ mặt đúng PID thủ phạm.',
      },
      concepts: ['EADDRINUSE port bind failure', 'lsof -i :<port>', 'kill -9 squatter PID', 'systemd service recovery'],
      prereqHint: {
        en: 'Combines `kill -9` (Module 04) with `systemctl` and port checks (Module 04B).',
        vi: 'Kết hợp `kill -9` (Module 04) với `systemctl` và kiểm tra cổng (Module 04B).',
      },
    },
    steps: [
      {
        id: 'm8-04-s1',
        title: { en: 'Diagnosing "Address Already in Use"', vi: 'Chẩn đoán lỗi "Address Already in Use"' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'Only one process can `bind()` a given IP and TCP port (`0.0.0.0:8080`) at once unless socket reuse applies. When `systemctl start api.service` fails with `bind: address already in use`, locate the squatter PID with `lsof -i :8080`, terminate it, then start the service cleanly.',
          vi: 'Chỉ một tiến trình được phép giữ cặp IP và cổng TCP (`0.0.0.0:8080`) tại một thời điểm. Khi `systemctl start api.service` báo `bind: address already in use`, hãy dùng `lsof -i :8080` tìm PID chiếm cổng, dừng nó rồi bật lại dịch vụ.',
        },
      },
      {
        id: 'm8-04-s2',
        title: { en: 'Step 1: Find Who Holds Port 8080', vi: 'Bước 1: Tìm tiến trình đang giữ cổng 8080' },
        badge: { en: 'Triage', vi: 'Khoanh vùng' },
        narrative: {
          en: 'Query open Internet sockets filtered strictly to port `8080` using `lsof -i :8080` and note the squatter PID.',
          vi: 'Truy vấn các socket mạng đang mở riêng trên cổng `8080` bằng `lsof -i :8080` để lấy mã PID chiếm chỗ.',
        },
        task: {
          prompt: { en: 'Identify the process bound to port `8080` via `lsof -i :8080`.', vi: 'Tìm tiến trình đang chiếm cổng `8080` bằng `lsof -i :8080`.' },
          suggestedCmd: 'lsof -i :8080',
          hint: { en: 'Run `lsof -i :8080`.', vi: 'Chạy `lsof -i :8080`.' },
          challengeKind: 'fix-bug',
          symptom: {
            en: '`api.service` refuses to start with `listen tcp :8080: bind: address already in use`.',
            vi: '`api.service` không thể khởi động và báo lỗi `listen tcp :8080: bind: address already in use`.',
          },
          validate: ({ result }) => !result.error && result.output.includes('2499'),
        },
      },
      {
        id: 'm8-04-s3',
        title: { en: 'Step 2: Terminate Rogue PID 2499', vi: 'Bước 2: Dừng tiến trình chiếm cổng (PID 2499)' },
        badge: { en: 'Clear Port', vi: 'Giải phóng cổng' },
        narrative: {
          en: '`lsof` shows `python3` at PID `2499` holding `:8080`. Force-stop PID `2499` with `kill -9` to release the listening socket.',
          vi: '`lsof` chỉ ra `python3` (PID `2499`) đang giữ cổng `:8080`. Hãy ép dừng PID `2499` bằng `kill -9` để trả lại cổng.',
        },
        task: {
          prompt: { en: 'Kill squatter PID `2499` with `kill -9 2499`.', vi: 'Kết thúc tiến trình chiếm cổng bằng `kill -9 2499`.' },
          suggestedCmd: 'kill -9 2499',
          hint: { en: 'Run `kill -9 2499`.', vi: 'Chạy `kill -9 2499`.' },
          validate: ({ result }) => !result.error && result.action.type === 'kill',
        },
      },
      {
        id: 'm8-04-s4',
        title: { en: 'Step 3: Start api.service Cleanly', vi: 'Bước 3: Khởi động lại api.service' },
        badge: { en: 'Recover', vi: 'Khôi phục' },
        narrative: {
          en: 'Now that port `8080` is free, start `api.service` through `systemctl` and confirm it enters `active/running`.',
          vi: 'Khi cổng `8080` đã trống, hãy khởi chạy `api.service` qua `systemctl` và xác nhận dịch vụ lên trạng thái `active/running`.',
        },
        task: {
          prompt: { en: 'Start the API daemon with `systemctl start api.service`.', vi: 'Khởi động dịch vụ bằng `systemctl start api.service`.' },
          suggestedCmd: 'systemctl start api.service',
          hint: { en: 'Run `systemctl start api.service`.', vi: 'Chạy `systemctl start api.service`.' },
          validate: ({ result }) => !result.error && result.output.includes('Activated api.service'),
        },
      },
    ],
  },
  {
    id: 'm8-05-firewall-ufw-nft',
    moduleId: 8,
    order: 6,
    title: { en: 'Host Firewalls: ufw & nftables Ruleset', vi: 'Tường lửa Máy chủ: ufw & nftables' },
    shortTitle: { en: 'Firewall (ufw/nft)', vi: 'Tường lửa (ufw/nft)' },
    commands: ['ufw', 'nft'],
    diagramKind: 'linux-internals',
    scenario: 'linux-netns-firewall-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Your `api.service` now listens cleanly on `:8080`, yet external requests can still be dropped if the host firewall blocks inbound traffic. Here you bridge high-level `ufw` rules to kernel `nftables`.',
        vi: 'Dù `api.service` đã lắng nghe cổng `:8080`, lưu lượng từ ngoài vẫn bị chặn nếu tường lửa chưa mở cổng. Bài này nối lệnh `ufw` thân thiện với bảng lọc gói `nftables` thực sự trong nhân.',
      },
      realWorldWhy: {
        en: 'Production hosts use a default-drop inbound policy so unapproved ports stay dark. Knowing both `ufw` for quick ops and `nft list ruleset` for low-level verification prevents silent packet drops.',
        vi: 'Máy chủ thật luôn áp dụng chính sách chặn mặc định (`policy drop`) cho chiều vào. Biết mở cổng bằng `ufw` và đối chiếu bằng `nft list ruleset` giúp bạn không bị kẹt mạng khó hiểu.',
      },
      concepts: ['Default-drop input policy', 'ufw allow <port>/tcp', 'nftables inet filter chains', 'Stateful established,related accept'],
      prereqHint: {
        en: 'Follows socket binding (`ss`, `lsof`) by inspecting the kernel packet filter sitting in front of those ports.',
        vi: 'Tiếp nối kiểm tra socket (`ss`, `lsof`) bằng việc soi lớp lọc gói tin đứng chắn trước các cổng đó.',
      },
    },
    steps: [
      {
        id: 'm8-05-s1',
        title: { en: 'ufw Frontend vs Kernel nftables', vi: 'Lớp giao diện ufw vs Nhân nftables' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'On modern Debian/Ubuntu/NixOS systems, Netfilter uses `nftables` (`nft`) in the kernel (`iptables` is legacy). Tools like `ufw` provide concise syntax while compiling down to `nft` chains underneath.',
          vi: 'Trên Linux hiện đại, tầng lọc mạng nhân sử dụng `nftables` (`nft`), thay thế cho `iptables` cũ. Công cụ như `ufw` giúp viết luật ngắn gọn nhưng bên dưới vẫn biên dịch thành các chuỗi rule trong `nft`.',
        },
        notice: {
          en: 'Never enable a default-drop firewall before ensuring SSH (`22/tcp`) is explicitly allowed, or you will lock yourself out of remote servers.',
          vi: 'Luôn mở sẵn cổng SSH (`22/tcp`) trước khi kích hoạt chính sách chặn mặc định để tránh tự khóa chính mình khỏi VPS.',
        },
      },
      {
        id: 'm8-05-s2',
        title: { en: 'Step 1: Check Active ufw Rules', vi: 'Bước 1: Xem trạng thái tường lửa ufw' },
        badge: { en: 'Inspect', vi: 'Kiểm tra' },
        narrative: {
          en: 'Verify whether `ufw` is active and which ports (`22/tcp`, `80/tcp`, `9090/tcp`) currently have explicit allow or deny rules.',
          vi: 'Kiểm tra `ufw` đã bật chưa và các cổng nào (`22/tcp`, `80/tcp`, `9090/tcp`) đang được cho phép hoặc chặn.',
        },
        task: {
          prompt: { en: 'Display current firewall status with `ufw status`.', vi: 'Xem danh sách luật tường lửa hiện tại bằng `ufw status`.' },
          suggestedCmd: 'ufw status',
          hint: { en: 'Run `ufw status`.', vi: 'Chạy `ufw status`.' },
          validate: ({ result }) => !result.error && result.output.includes('Status: active'),
        },
      },
      {
        id: 'm8-05-s3',
        title: { en: 'Step 2: Allow Port 8080/tcp Through ufw', vi: 'Bước 2: Mở cổng 8080/tcp qua ufw' },
        badge: { en: 'Allow Rule', vi: 'Mở cổng' },
        narrative: {
          en: 'Port `8080/tcp` is missing from the allowlist. Add an explicit allow rule using `sudo ufw allow 8080/tcp`.',
          vi: 'Cổng `8080/tcp` chưa có trong danh sách cho phép nên gói tin đến bị rơi. Hãy thêm luật mở cổng bằng `sudo ufw allow 8080/tcp`.',
        },
        task: {
          prompt: { en: 'Allow inbound API traffic via `sudo ufw allow 8080/tcp`.', vi: 'Cho phép lưu lượng TCP vào cổng 8080 bằng `sudo ufw allow 8080/tcp`.' },
          suggestedCmd: 'sudo ufw allow 8080/tcp',
          hint: { en: 'Run `sudo ufw allow 8080/tcp`.', vi: 'Chạy `sudo ufw allow 8080/tcp`.' },
          validate: ({ result }) => !result.error && result.output.includes('8080/tcp'),
        },
      },
      {
        id: 'm8-05-s4',
        title: { en: 'Step 3: Inspect the Live nftables Ruleset', vi: 'Bước 3: Đối chiếu bảng luật nftables trong nhân' },
        badge: { en: 'Kernel', vi: 'Tầng nhân' },
        narrative: {
          en: 'Read the active kernel packet filter directly with `sudo nft list ruleset` to confirm `tcp dport 8080 accept` sits inside `table inet filter`.',
          vi: 'Đọc thẳng bộ lọc gói tin ở tầng kernel bằng `sudo nft list ruleset` để xác nhận `tcp dport 8080 accept` đã nằm trong `table inet filter`.',
        },
        codeWalkthrough: {
          title: { en: 'Anatomy of table inet filter & Default Drop', vi: 'Cấu trúc table inet filter & Chính sách Drop mặc định' },
          language: 'conf',
          filename: 'nft list ruleset',
          lines: [
            {
              line: 'table inet filter {',
              note: { en: '`inet` family filters both IPv4 and IPv6 packets in one unified table.', vi: 'Nhóm `inet` xử lý đồng thời cả IPv4 và IPv6 trong một bảng duy nhất.' },
            },
            {
              line: '    chain input {',
              note: { en: 'Evaluates packets destined for local processes on this host.', vi: 'Kiểm tra mọi gói tin đi vào chính máy chủ này.' },
            },
            {
              line: '        type filter hook input priority filter; policy drop;',
              note: {
                en: 'Default `policy drop;` silently drops every packet not explicitly accepted below.',
                vi: 'Chính sách `policy drop;` mặc định hủy mọi gói tin nếu không khớp luật `accept` bên dưới.',
              },
              highlight: true,
            },
            {
              line: '        ct state established,related accept',
              note: { en: 'Allows return packets for connections we already initiated (stateful firewall).', vi: 'Cho phép gói phản hồi của các kết nối hợp lệ đã thiết lập sẵn.' },
            },
            {
              line: '        iif "lo" accept',
              note: { en: 'Always permits internal loopback (`127.0.0.1`) communication.', vi: 'Luôn cho phép giao tiếp nội bộ qua giao diện loopback (`lo`).' },
            },
            {
              line: '        tcp dport 8080 accept # user rule',
              note: {
                en: 'New rule inserted by `ufw allow 8080/tcp` permitting inbound API traffic.',
                vi: 'Luật mới do `ufw allow 8080/tcp` tạo ra, mở đường cho lưu lượng vào cổng `8080`.',
              },
              highlight: true,
            },
          ],
        },
        task: {
          prompt: { en: 'Inspect the kernel filter ruleset via `sudo nft list ruleset`.', vi: 'Xem bảng luật nftables đang chạy bằng `sudo nft list ruleset`.' },
          suggestedCmd: 'sudo nft list ruleset',
          hint: { en: 'Run `sudo nft list ruleset`.', vi: 'Chạy `sudo nft list ruleset`.' },
          validate: ({ result }) => !result.error && result.output.includes('8080'),
        },
      },
    ],
  },
  {
    id: 'm8-06-oom-incident-triage',
    moduleId: 8,
    order: 7,
    title: { en: 'OOM Killer Incident Triage (dmesg, free, ps)', vi: 'Chẩn đoán sự cố OOM Killer (dmesg, free, ps)' },
    shortTitle: { en: 'OOM Incident Triage', vi: 'Gỡ lỗi OOM Killer' },
    commands: ['dmesg', 'free', 'ps'],
    diagramKind: 'linux-internals',
    scenario: 'linux-perf-trace-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'You have handled script bugs, permissions, inodes, ports, and firewalls. To finish Module 04C, investigate the hardest silent killer: the Linux **OOM Killer** terminating memory-hungry processes at the kernel level.',
        vi: 'Bạn đã xử lý xong lỗi script, phân quyền, inode, xung đột cổng và tường lửa. Bài cuối Module 04C tập trung vào nguyên nhân sập tiến trình im lặng nhất: nhân Linux kích hoạt **OOM Killer** khi cạn RAM.',
      },
      realWorldWhy: {
        en: 'When the kernel sends `SIGKILL` during out-of-memory pressure, the victim application gets zero chance to print an error stacktrace. Only kernel logs (`dmesg`) and memory counters (`free -h`) tell the truth.',
        vi: 'Khi kernel bắn `SIGKILL` vì hết RAM, tiến trình nạn nhân không kịp ghi dòng log lỗi nào. Chỉ có `dmesg`, `free -h` và `ps` mới tiết lộ sự thật.',
      },
      concepts: ['Kernel OOM Killer (oom_score)', 'dmesg -l err', 'free -h available vs free + swap', 'ps aux live process check'],
      prereqHint: {
        en: 'Prepares you directly for Module 04D kernel internals and the 60-second performance checklist.',
        vi: 'Là bước đệm trực tiếp sang Module 04D về nhân Linux và quy trình chẩn đoán hiệu năng 60 giây.',
      },
    },
    steps: [
      {
        id: 'm8-06-s1',
        title: { en: 'Why Processes Disappear Without App Logs', vi: 'Vì sao tiến trình biến mất không để lại log' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'When RAM and swap saturate, the Linux kernel **OOM (Out Of Memory) Killer** picks the process with the highest `oom_score` and sends uncatchable `SIGKILL`. Triage starts in `dmesg -l err`, followed by `free -h` memory headroom and `ps aux`.',
          vi: 'Khi RAM và swap bị vắt kiệt, **OOM Killer** trong nhân Linux chọn tiến trình có `oom_score` cao nhất và gửi tín hiệu `SIGKILL` cưỡng bức. Quy trình xử lý bắt đầu từ `dmesg -l err`, kiểm tra `free -h` và rà soát `ps aux`.',
        },
      },
      {
        id: 'm8-06-s2',
        title: { en: 'Step 1: Confirm OOM Kill in Kernel Logs', vi: 'Bước 1: Tìm dấu vết OOM Kill trong dmesg' },
        badge: { en: 'Triage', vi: 'Khoanh vùng' },
        narrative: {
          en: 'The nightly `batch-import` job vanished mid-run without writing an error log. Query kernel error messages with `dmesg -l err`.',
          vi: 'Tác vụ `batch-import` biến mất giữa chừng mà không ghi lỗi vào log ứng dụng. Hãy đọc thông báo lỗi từ nhân Linux bằng `dmesg -l err`.',
        },
        task: {
          prompt: { en: 'Filter kernel error logs with `dmesg -l err`.', vi: 'Lọc thông điệp lỗi mức `err` của nhân bằng `dmesg -l err`.' },
          suggestedCmd: 'dmesg -l err',
          hint: { en: 'Run `dmesg -l err`.', vi: 'Chạy `dmesg -l err`.' },
          challengeKind: 'fix-bug',
          symptom: {
            en: '`batch-import` exited abruptly mid-job with exit code 137 (`128 + 9`) and no application stacktrace.',
            vi: 'Tiến trình `batch-import` bị ngắt đột ngột với mã thoát 137 (`128 + 9`) mà không để lại stacktrace.',
          },
          validate: ({ result }) => !result.error && result.output.includes('Out of memory'),
        },
      },
      {
        id: 'm8-06-s3',
        title: { en: 'Step 2: Inspect Memory & Swap Pressure', vi: 'Bước 2: Kiểm tra áp lực RAM và Swap' },
        badge: { en: 'Memory', vi: 'Bộ nhớ' },
        narrative: {
          en: 'Check RAM and swap utilization with `free -h`. Pay attention to `available` (reclaimable memory) and non-zero `Swap` usage rather than raw `free`.',
          vi: 'Kiểm tra tình trạng RAM và swap bằng `free -h`. Chú ý cột `available` (RAM thực tế còn dùng được) và phần `Swap` đã bị đẩy ra đĩa.',
        },
        task: {
          prompt: { en: 'Inspect memory and swap usage via `free -h`.', vi: 'Xem bảng RAM và swap bằng `free -h`.' },
          suggestedCmd: 'free -h',
          hint: { en: 'Run `free -h`.', vi: 'Chạy `free -h`.' },
          validate: ({ result }) => !result.error && result.output.includes('Swap:'),
        },
      },
      {
        id: 'm8-06-s4',
        title: { en: 'Step 3: Audit Remaining Running Processes', vi: 'Bước 3: Rà soát các tiến trình còn lại' },
        badge: { en: 'Verify', vi: 'Xác minh' },
        narrative: {
          en: 'Run `ps aux` to confirm `batch-import` (PID `2991`) is gone and inspect which active tasks are consuming CPU or memory right now.',
          vi: 'Chạy `ps aux` để xác nhận `batch-import` (PID `2991`) không còn chạy và kiểm tra tiến trình nào đang chiếm nhiều CPU/RAM hiện tại.',
        },
        task: {
          prompt: { en: 'List running processes and resource share with `ps aux`.', vi: 'Liệt kê toàn bộ tiến trình và mức dùng tài nguyên bằng `ps aux`.' },
          suggestedCmd: 'ps aux',
          hint: { en: 'Run `ps aux`.', vi: 'Chạy `ps aux`.' },
          validate: ({ result }) => !result.error && result.action.type === 'ps',
        },
      },
    ],
  },
];

export const QUIZ_8: QuizDef = {
  id: 'quiz-8',
  moduleId: 8,
  title: { en: 'Quiz 8: Safe Bash, Storage, Ports & Firewalls', vi: 'Kiểm tra 8: Bash An toàn, Lưu trữ, Cổng & Tường lửa' },
  description: {
    en: 'Verify your mastery of ShellCheck quoting, exit codes, sudo/chown/lsblk, inode exhaustion, port conflict triage, ufw/nftables, and OOM diagnostics.',
    vi: 'Kiểm tra kiến thức về ShellCheck, mã thoát $?, sudo/chown/lsblk, cạn kiệt inode, xử lý xung đột cổng, tường lửa ufw/nftables và sự cố OOM Killer.',
  },
  questions: [
    {
      id: 'q8-1',
      kind: 'choice',
      prompt: {
        en: 'What bug does ShellCheck warning `SC2086` flag in `ls $TARGET_DIR`?',
        vi: 'Cảnh báo `SC2086` của ShellCheck trong lệnh `ls $TARGET_DIR` phát hiện lỗi gì?',
      },
      options: [
        {
          en: 'Unquoted variable expansion risks word splitting and globbing; wrap it as `"$TARGET_DIR"`',
          vi: 'Biến thiếu ngoặc kép dễ bị tách từ và bung wildcard; cần bọc lại thành `"$TARGET_DIR"`',
        },
        {
          en: '`ls` cannot read directory paths stored in variables',
          vi: '`ls` không thể đọc đường dẫn lưu trong biến môi trường',
        },
        {
          en: 'Bash scripts must always run as `root` via `sudo`',
          vi: 'Script Bash bắt buộc phải chạy bằng quyền `root` qua `sudo`',
        },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Unquoted `$VAR` breaks if the value contains spaces or `*` wildcards. Always double-quote variable expansions (`"$VAR"`).',
        vi: 'Biến `$VAR` không bọc ngoặc kép sẽ tách thành nhiều tham số nếu giá trị chứa dấu cách hoặc ký tự `*`. Luôn viết `"$VAR"`.',
      },
    },
    {
      id: 'q8-2',
      kind: 'input',
      prompt: {
        en: 'Type the command to audit which commands your user is permitted to execute via `sudo`.',
        vi: 'Gõ lệnh để kiểm tra danh sách các lệnh mà tài khoản hiện tại được phép chạy qua `sudo`.',
      },
      placeholder: 'sudo -l',
      acceptedPatterns: ['^sudo\\s+-l\\s*$'],
      exampleAnswer: 'sudo -l',
      explanation: {
        en: '`sudo -l` prints the allowed (and forbidden) commands configured in `/etc/sudoers` for the current user.',
        vi: '`sudo -l` hiển thị các quyền được phép (như `NOPASSWD`) cấu hình trong `/etc/sudoers` cho tài khoản của bạn.',
      },
    },
    {
      id: 'q8-3',
      kind: 'input',
      prompt: {
        en: 'When `df -h` shows free gigabytes yet new files fail with `No space left on device`, which command checks inode exhaustion?',
        vi: 'Khi `df -h` vẫn còn nhiều GB trống nhưng không tạo được file mới, dùng lệnh nào để kiểm tra cạn kiệt inode?',
      },
      placeholder: 'df -i',
      acceptedPatterns: ['^df\\s+-i\\s*$'],
      exampleAnswer: 'df -i',
      explanation: {
        en: '`df -i` reports `Inodes`, `IUsed`, `IFree`, and `IUse%` per mounted filesystem.',
        vi: '`df -i` hiển thị tổng inode, số đã dùng, còn trống và tỷ lệ `IUse%` trên từng phân vùng.',
      },
    },
    {
      id: 'q8-4',
      kind: 'input',
      prompt: {
        en: 'Write the command to find the exact PID listening on TCP port `8080` during a port conflict.',
        vi: 'Viết lệnh tìm chính xác PID đang chiếm dụng cổng TCP `8080` khi xảy ra xung đột cổng.',
      },
      placeholder: 'lsof -i :8080',
      acceptedPatterns: ['^lsof\\s+-i\\s*:8080\\s*$', '^lsof\\s+-i:8080\\s*$'],
      exampleAnswer: 'lsof -i :8080',
      explanation: {
        en: '`lsof -i :8080` filters open network files to port `8080`, revealing the process command, user, and PID.',
        vi: '`lsof -i :8080` lọc danh sách socket mạng theo đúng cổng `8080`, trả về tên tiến trình và PID nắm giữ.',
      },
    },
    {
      id: 'q8-5',
      kind: 'choice',
      prompt: {
        en: 'In `nft list ruleset`, what does `policy drop;` on `chain input` mean?',
        vi: 'Trong đầu ra `nft list ruleset`, dòng `policy drop;` trên `chain input` có ý nghĩa gì?',
      },
      options: [
        {
          en: 'Any inbound packet not matching an explicit `accept` rule is silently dropped by default',
          vi: 'Mọi gói tin đi vào không khớp với luật `accept` nào bên dưới sẽ bị chặn mặc định',
        },
        {
          en: 'All outbound DNS traffic is disabled permanently',
          vi: 'Mọi truy vấn DNS đi ra ngoài đều bị khóa vĩnh viễn',
        },
        {
          en: 'The firewall ruleset is disabled until reboot',
          vi: 'Tường lửa đang tạm tắt cho đến khi khởi động lại máy',
        },
      ],
      correctIndex: 0,
      explanation: {
        en: 'A default-drop `input` chain enforces allowlist security: only explicitly allowed ports (`22`, `80`, `8080`) and `established,related` replies pass.',
        vi: 'Chính sách `policy drop;` đảm bảo nguyên tắc whitelist: chỉ các cổng được mở rõ ràng (`22`, `80`, `8080`) và gói phản hồi hợp lệ mới được đi qua.',
      },
    },
    {
      id: 'q8-6',
      kind: 'input',
      prompt: {
        en: 'Write the command to inspect kernel error logs when checking whether the OOM Killer terminated a process.',
        vi: 'Viết lệnh lọc nhật ký mức lỗi của nhân Linux để kiểm tra xem OOM Killer có vừa tiêu diệt tiến trình nào không.',
      },
      placeholder: 'dmesg -l err',
      acceptedPatterns: ['^dmesg\\s+-l\\s+err\\s*$'],
      exampleAnswer: 'dmesg -l err',
      explanation: {
        en: '`dmesg -l err` filters the kernel ring buffer to error-level entries, immediately revealing `Out of memory: Killed process ...`.',
        vi: '`dmesg -l err` lọc bộ đệm vòng kernel theo mức `err`, hiện ngay dòng `Out of memory: Killed process ...` nếu có OOM.',
      },
    },
  ],
};
