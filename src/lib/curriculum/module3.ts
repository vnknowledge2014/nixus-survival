import { getNode } from '../linux/vfs';
import type { LessonDef, QuizDef } from './types';

export const MODULE_3_LESSONS: LessonDef[] = [
  {
    id: 'm3-01-home-dirs',
    moduleId: 3,
    order: 1,
    title: { en: 'Home Directories (~)', vi: 'Thư mục nhà (~)' },
    shortTitle: { en: 'Home (~)', vi: 'Thư mục nhà (~)' },
    commands: ['~', '~userid'],
    diagramKind: 'filesystem',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm3-01-s1',
        title: { en: 'Tilde Shorthand (~)', vi: 'Ký hiệu dấu ngã (~)' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'Writing `/home/zoo` repeatedly gets tedious. The shell expands `~` automatically into your home path, and `~userid` into another user’s home directory.',
          vi: 'Gõ đi gõ lại `/home/zoo` rất mất công. Shell tự động mở rộng `~` thành thư mục nhà của bạn, và `~userid` thành thư mục nhà của đồng nghiệp.',
        },
        visualFocus: { highlightPaths: ['/home/zoo', '/home/ranger'] },
      },
      {
        id: 'm3-01-s2',
        title: { en: 'Warp Home With ~', vi: 'Về nhà nhanh với ~' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'You start in `/home/zoo/animals`. Jump straight to `/home/zoo` using `cd ~`.',
          vi: 'Bạn đang đứng ở `/home/zoo/animals`. Nhảy thẳng về `/home/zoo` bằng lệnh `cd ~`.',
        },
        task: {
          prompt: { en: 'Change directory to `~`.', vi: 'Chuyển thư mục về `~`.' },
          suggestedCmd: 'cd ~',
          hint: { en: 'Run `cd ~`.', vi: 'Chạy `cd ~`.' },
          validate: ({ rawCommand, result }) =>
            !result.error && rawCommand.includes('~') && result.nextState.cwd === '/home/zoo',
        },
      },
      {
        id: 'm3-01-s3',
        title: { en: 'Peek at Ranger’s Home (~ranger)', vi: 'Xem nhà đồng nghiệp (~ranger)' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Use `~ranger` to list the Park Ranger’s home directory without needing to type `/home/ranger`.',
          vi: 'Dùng `~ranger` để liệt kê thư mục nhà của Kiểm lâm mà không phải gõ `/home/ranger`.',
        },
        task: {
          prompt: { en: 'List the contents of `~ranger`.', vi: 'Liệt kê nội dung của `~ranger`.' },
          suggestedCmd: 'ls ~ranger',
          hint: { en: 'Run `ls ~ranger`.', vi: 'Chạy `ls ~ranger`.' },
          validate: ({ rawCommand, result }) =>
            !result.error &&
            rawCommand.includes('~ranger') &&
            result.output.includes('report.txt'),
        },
      },
      {
        id: 'm3-01-s4',
        title: { en: 'Combine ~ With Subpaths', vi: 'Kết hợp ~ với đường dẫn con' },
        badge: { en: 'TAKEAWAY', vi: 'MẸO HAY' },
        narrative: {
          en: 'You can attach subpaths directly onto tilde — e.g. `cat ~ranger/report.txt` or `ls ~/scripts` works from anywhere in the filesystem.',
          vi: 'Bạn có thể nối thêm đường dẫn con vào sau dấu ngã — ví dụ `cat ~ranger/report.txt` hay `ls ~/scripts` luôn chạy đúng từ mọi vị trí.',
        },
      },
    ],
  },
  {
    id: 'm3-02-man',
    moduleId: 3,
    order: 2,
    title: { en: 'Manual Pages (man)', vi: 'Trang hướng dẫn (man)' },
    shortTitle: { en: 'Manual (man)', vi: 'Hướng dẫn (man)' },
    commands: ['man', 'man -k'],
    diagramKind: 'pager',
    scenario: 'home-root',
    steps: [
      {
        id: 'm3-02-s1',
        title: { en: 'Built-In Linux Encyclopedia', vi: 'Bách khoa toàn thư có sẵn trên Linux' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'You never need to memorize every flag. `man <command>` opens the official manual page (`NAME`, `SYNOPSIS`, `DESCRIPTION`) right inside the shell.',
          vi: 'Bạn không bao giờ cần học thuộc lòng mọi tùy chọn. `man <lệnh>` mở trang tài liệu chính thức ngay trong terminal.',
        },
      },
      {
        id: 'm3-02-s2',
        title: { en: 'Read the Manual for chmod', vi: 'Mở hướng dẫn lệnh chmod' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Look up the syntax and flag overview for `chmod` using `man chmod`.',
          vi: 'Tra cứu cú pháp và mô tả của lệnh `chmod` bằng `man chmod`.',
        },
        task: {
          prompt: { en: 'Open the manual page for `chmod`.', vi: 'Mở trang hướng dẫn của lệnh `chmod`.' },
          suggestedCmd: 'man chmod',
          hint: { en: 'Run `man chmod`.', vi: 'Chạy `man chmod`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'man' && result.output.includes('chmod'),
        },
      },
      {
        id: 'm3-02-s3',
        title: { en: 'Search by Keyword With man -k', vi: 'Tìm lệnh theo từ khóa với man -k' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Forgot the command name? Run `man -k <keyword>` (same as `apropos`) to scan every manual summary matching that topic.',
          vi: 'Quên mất tên lệnh? Chạy `man -k <từ_khóa>` để quét toàn bộ danh mục tài liệu khớp chủ đề đó.',
        },
        task: {
          prompt: { en: 'Search manual pages for the keyword `print`.', vi: 'Tìm trang hướng dẫn theo từ khóa `print`.' },
          suggestedCmd: 'man -k print',
          hint: { en: 'Run `man -k print`.', vi: 'Chạy `man -k print`.' },
          validate: ({ rawCommand, result }) =>
            !result.error &&
            result.action.type === 'man' &&
            rawCommand.includes('-k') &&
            result.output.includes('lpr'),
        },
      },
      {
        id: 'm3-02-s4',
        title: { en: 'Manual Sections Tip', vi: 'Mẹo đọc trang man' },
        badge: { en: 'TAKEAWAY', vi: 'LƯU Ý' },
        narrative: {
          en: 'In `SYNOPSIS`, items inside `[brackets]` are optional flags, while bare arguments without brackets are required.',
          vi: 'Trong mục `SYNOPSIS`, những phần nằm trong ngoặc vuông `[...]` là tùy chọn không bắt buộc, còn đối số ngoài ngoặc là bắt buộc.',
        },
      },
    ],
  },
  {
    id: 'm3-03-users-identity',
    moduleId: 3,
    order: 3,
    title: { en: 'Users, Root (UID 0) & /etc/passwd (id, getent)', vi: 'Tài khoản, Root (UID 0) & /etc/passwd (id, getent)' },
    shortTitle: { en: 'Users & UID 0', vi: 'User & UID 0' },
    commands: ['id', 'getent', 'finger'],
    diagramKind: 'pager',
    scenario: 'home-root',
    bridgeIntro: {
      fromPrev: {
        en: 'After `man` help pages, inspect Linux’s multi-user security boundary: how user accounts, `UID 0` (`root`), and groups govern who owns files and services.',
        vi: 'Sau trang hướng dẫn `man`, hãy nắm mô hình bảo mật đa người dùng của Linux: cách tài khoản, `UID 0` (`root`) và `/etc/passwd` kiểm soát hệ thống.',
      },
      realWorldWhy: {
        en: 'Every security audit checks `id`, `/etc/passwd`, and `/etc/group` (legacy servers also used `finger`). Knowing `UID 0` vs unprivileged UIDs prevents accidental `root` damage.',
        vi: 'Mọi thao tác quản trị đều đụng tới `id` và `/etc/passwd`. Phân biệt rõ quyền tối thượng `UID 0` (`root`) với user thường giúp bạn tránh thao tác nguy hiểm.',
      },
      concepts: ['UID 0 (root)', 'id', 'getent passwd', '/etc/passwd vs /etc/shadow'],
    },
    steps: [
      {
        id: 'm3-03-s1',
        title: { en: 'Multi-User Security & Root (UID 0)', vi: 'Mô hình Đa người dùng & Root (UID 0)' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'Linux enforces strict multi-user isolation using numeric **UIDs**. Regular accounts start around `UID 1000`, while **`root` (`UID 0`)** holds unrestricted system privileges. Account metadata lives in readable `/etc/passwd` (password hashes stay private inside `/etc/shadow`).',
          vi: 'Linux tách quyền bằng mã số **UID**. Tài khoản thường bắt đầu quanh `UID 1000`, còn **`root` (`UID 0`)** có toàn quyền hệ thống. Thông tin tài khoản nằm trong `/etc/passwd` (mật khẩu băm giấu kín trong `/etc/shadow`).',
        },
        codeWalkthrough: {
          title: { en: 'Reading a line of /etc/passwd', vi: 'Giải phẫu một dòng trong /etc/passwd' },
          language: 'conf',
          filename: '/etc/passwd',
          lines: [
            { line: 'root:x:0:0:root:/root:/bin/bash', note: { en: '`UID 0`, `GID 0`, home `/root`, default shell `/bin/bash`.', vi: '`UID 0` (quản trị tối cao), `GID 0`, nhà `/root`, shell `/bin/bash`.' } },
            { line: 'zoo:x:1000:100:Zoo Keeper:/home/zoo:/bin/bash', note: { en: 'username : shadowed-pw(`x`) : UID(`1000`) : primary GID(`100`) : description : home : login shell.', vi: 'tên_user : cờ_mật_khẩu(`x`) : UID(`1000`) : GID_chính(`100`) : mô_tả : thư_mục_nhà : shell.' }, highlight: true },
          ],
        },
      },
      {
        id: 'm3-03-s2',
        title: { en: 'Inspect Your Identity & UID/GID With id', vi: 'Kiểm tra UID, GID & Nhóm bằng id' },
        badge: { en: 'IDENTITY', vi: 'DANH TÍNH' },
        narrative: {
          en: 'Run `id` to print your active username, numeric UID, primary GID, and every supplementary group you belong to.',
          vi: 'Chạy `id` để xem tên tài khoản hiện tại, mã số UID, GID chính và toàn bộ các nhóm phụ của bạn.',
        },
        task: {
          prompt: { en: 'Display your numeric UID, GID, and groups with `id`.', vi: 'In thông tin UID, GID và nhóm hiện tại bằng `id`.' },
          suggestedCmd: 'id',
          hint: { en: 'Run `id`.', vi: 'Chạy `id`.' },
          validate: ({ result }) => !result.error && result.output.includes('uid=1000(zoo)'),
        },
      },
      {
        id: 'm3-03-s3',
        title: { en: 'Query User Records via getent passwd', vi: 'Truy vấn hồ sơ tài khoản bằng getent passwd' },
        badge: { en: 'DATABASE', vi: 'HỒ SƠ' },
        narrative: {
          en: '`getent passwd <user>` queries both local `/etc/passwd` and network directory services cleanly to look up a user’s UID, home folder, and shell.',
          vi: '`getent passwd <user>` là chuẩn hiện đại để tra UID, thư mục nhà và shell của một user từ `/etc/passwd` hoặc LDAP/NSS.',
        },
        task: {
          prompt: { en: 'Look up `zoo` via `getent passwd zoo`.', vi: 'Tra cứu tài khoản `zoo` bằng `getent passwd zoo`.' },
          suggestedCmd: 'getent passwd zoo',
          hint: { en: 'Run `getent passwd zoo`.', vi: 'Chạy `getent passwd zoo`.' },
          validate: ({ result }) => !result.error && result.output.includes('/home/zoo:/bin/bash'),
        },
      },
      {
        id: 'm3-03-s4',
        title: { en: 'Historical Note: Classic finger Tool', vi: 'Đối chiếu lịch sử: Lệnh finger' },
        badge: { en: 'HISTORY', vi: 'LỊCH SỬ' },
        narrative: {
          en: 'Classic 1990s multi-user Unix labs used `finger` to inspect staff offices and `.plan` files (most modern servers omit it for privacy in favor of `id`/`getent`). Inspect `vet` once for familiarity.',
          vi: 'Hệ thống Unix thập niên 1990 hay dùng lệnh `finger` xem văn phòng và kế hoạch nhân viên (server hiện đại thay bằng `id`/`getent`). Thử tra nhanh `finger vet` để nhận biết.',
        },
        task: {
          prompt: { en: 'Inspect user details for `vet` with `finger vet`.', vi: 'Xem hồ sơ lịch sử của `vet` bằng `finger vet`.' },
          suggestedCmd: 'finger vet',
          hint: { en: 'Run `finger vet`.', vi: 'Chạy `finger vet`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'finger' && result.output.includes('Maya Chen'),
        },
      },
    ],
  },
  {
    id: 'm3-04-find',
    moduleId: 3,
    order: 4,
    title: { en: 'Find Files (find)', vi: 'Tìm kiếm tập tin (find)' },
    shortTitle: { en: 'Find (find)', vi: 'Tìm kiếm (find)' },
    commands: ['find', '-name'],
    diagramKind: 'filesystem',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm3-04-s1',
        title: { en: 'Deep Recursive Tree Search', vi: 'Tìm kiếm đệ quy sâu vào mọi nhánh' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: '`ls` only checks one directory level. `find <start_dir> -name "<pattern>"` walks every nested subfolder automatically until it locates matches.',
          vi: '`ls` chỉ nhìn một tầng thư mục. Lệnh `find <điểm_bắt_đầu> -name "<mẫu>"` tự động đi sâu qua mọi thư mục con để tìm đúng file.',
        },
        notice: {
          en: 'Always wrap wildcards inside quotes (`"c*"`) so `find` evaluates them inside subdirectories rather than the shell expanding them early.',
          vi: 'Luôn bọc mẫu có `*` hoặc `?` trong dấu ngoặc kép (`"c*"`) để `find` tự tìm trong thư mục con thay vì để shell bung sớm.',
        },
      },
      {
        id: 'm3-04-s2',
        title: { en: 'Locate chimp Deep Inside the Tree', vi: 'Tìm chimp nằm sâu trong nhánh con' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'From `/home/zoo/animals`, search downward from `.` for a file named `chimp`.',
          vi: 'Từ `/home/zoo/animals`, tìm từ `.` trở xuống file mang tên `chimp`.',
        },
        task: {
          prompt: { en: 'Find the path to `chimp` starting from `.`.', vi: 'Tìm đường dẫn tới `chimp` bắt đầu từ `.`.' },
          suggestedCmd: 'find . -name "chimp"',
          hint: { en: 'Run `find . -name "chimp"`.', vi: 'Chạy `find . -name "chimp"`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'find' && result.output.includes('./primates/chimp'),
        },
      },
      {
        id: 'm3-04-s3',
        title: { en: 'Wildcard Search Across Folders', vi: 'Tìm theo ký tự đại diện xuyên thư mục' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Find every entry in any subfolder whose name starts with `c` (`cat`, `cats`, `cheetah`, `cobra`, `chimp`, `census_2025.txt`) and watch them light up!',
          vi: 'Tìm tất cả các mục ở mọi tầng thư mục có tên bắt đầu bằng chữ `c` và xem chúng đồng loạt phát sáng trên sơ đồ!',
        },
        task: {
          prompt: { en: 'Find all entries matching `"c*"` under `.`.', vi: 'Tìm mọi mục khớp `"c*"` từ `.` trở xuống.' },
          suggestedCmd: 'find . -name "c*"',
          hint: { en: 'Run `find . -name "c*"`.', vi: 'Chạy `find . -name "c*"`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'find' &&
            result.output.includes('./cats/cheetah') &&
            result.output.includes('./reptiles/cobra'),
        },
      },
      {
        id: 'm3-04-s4',
        title: { en: 'Filter by Type With -type', vi: 'Lọc theo loại bằng -type' },
        badge: { en: 'TAKEAWAY', vi: 'MẸO HAY' },
        narrative: {
          en: 'Add `-type f` for regular files only, or `-type d` to list only directories.',
          vi: 'Thêm `-type f` nếu chỉ muốn tìm file thường, hoặc `-type d` nếu chỉ muốn lọc thư mục.',
        },
      },
    ],
  },
  {
    id: 'm3-05-cat',
    moduleId: 3,
    order: 5,
    title: { en: 'Concatenate Files (cat)', vi: 'Nối & In file (cat)' },
    shortTitle: { en: 'Cat (cat)', vi: 'In file (cat)' },
    commands: ['cat'],
    diagramKind: 'pager',
    scenario: 'home-root',
    steps: [
      {
        id: 'm3-05-s1',
        title: { en: 'Why Is It Called cat?', vi: 'Vì sao lệnh lại tên là cat?' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: '`cat` stands for **conCATenate** — chaining one or more files together in order and streaming them straight to standard output without pausing.',
          vi: '`cat` viết tắt của **conCATenate** — nối một hoặc nhiều tập tin nối tiếp nhau và tuôn thẳng ra màn hình mà không dừng chờ.',
        },
      },
      {
        id: 'm3-05-s2',
        title: { en: 'Stream a Short File', vi: 'In nhanh một file ngắn' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Print `schedule.txt` directly to the terminal using `cat`.',
          vi: 'In thẳng nội dung `schedule.txt` ra terminal bằng lệnh `cat`.',
        },
        task: {
          prompt: { en: 'Display `schedule.txt` with `cat`.', vi: 'Hiển thị `schedule.txt` bằng `cat`.' },
          suggestedCmd: 'cat schedule.txt',
          hint: { en: 'Run `cat schedule.txt`.', vi: 'Chạy `cat schedule.txt`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'cat' && result.output.includes('Lion feeding'),
        },
      },
      {
        id: 'm3-05-s3',
        title: { en: 'Glue Two Files Together', vi: 'Ghép nối hai tập tin liên tiếp' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Pass two filenames (`cat schedule.txt diet.txt`) to merge their output sequentially into one stream.',
          vi: 'Truyền hai tên file (`cat schedule.txt diet.txt`) để ghép nội dung của chúng thành một luồng liên tục.',
        },
        task: {
          prompt: { en: 'Concatenate `schedule.txt` and `diet.txt`.', vi: 'Nối `schedule.txt` và `diet.txt` bằng `cat`.' },
          suggestedCmd: 'cat schedule.txt diet.txt',
          hint: { en: 'Run `cat schedule.txt diet.txt`.', vi: 'Chạy `cat schedule.txt diet.txt`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'cat' &&
            result.output.includes('Lion feeding') &&
            result.output.includes('elephant: hay'),
        },
      },
      {
        id: 'm3-05-s4',
        title: { en: 'cat Feeds > and |', vi: 'cat là nguồn cấp cho > và |' },
        badge: { en: 'TAKEAWAY', vi: 'LIÊN KẾT' },
        narrative: {
          en: 'On its own `cat` prints to your screen, but next you will redirect its output into a brand-new merged file using `>`!',
          vi: 'Đứng một mình thì `cat` in ra màn hình, nhưng ngay bài sau bạn sẽ chuyển hướng dòng dữ liệu đó sang một file mới tinh bằng `>`!',
        },
      },
    ],
  },
  {
    id: 'm3-06-redirect',
    moduleId: 3,
    order: 6,
    title: { en: 'Redirect Output (> and >>)', vi: 'Chuyển hướng đầu ra (> & >>)' },
    shortTitle: { en: 'Redirect (>)', vi: 'Chuyển hướng (>)' },
    commands: ['>', '>>'],
    diagramKind: 'stream',
    scenario: 'home-root',
    steps: [
      {
        id: 'm3-06-s1',
        title: { en: 'Diverting Standard Output', vi: 'Bẻ hướng dòng xuất chuẩn (stdout)' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'Normally a command’s output prints on screen. Adding `> file` saves it into a file instead (overwriting existing text), while `>> file` appends safely to the end.',
          vi: 'Bình thường đầu ra lệnh in lên màn hình. Thêm `> file` sẽ chuyển hướng dòng chữ đó vào tập tin (ghi đè file cũ), còn `>> file` nối tiếp vào cuối file.',
        },
      },
      {
        id: 'm3-06-s2',
        title: { en: 'Merge Files Into daily_log.txt (>)', vi: 'Ghi gộp vào daily_log.txt (>)' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Redirect the output of `cat schedule.txt diet.txt` into a new file named `daily_log.txt` using `>`.',
          vi: 'Chuyển hướng đầu ra của `cat schedule.txt diet.txt` vào file mới `daily_log.txt` bằng toán tử `>`.',
        },
        task: {
          prompt: { en: 'Save `cat schedule.txt diet.txt` output to `daily_log.txt`.', vi: 'Lưu kết quả `cat schedule.txt diet.txt` vào `daily_log.txt`.' },
          suggestedCmd: 'cat schedule.txt diet.txt > daily_log.txt',
          hint: { en: 'Run `cat schedule.txt diet.txt > daily_log.txt`.', vi: 'Chạy `cat schedule.txt diet.txt > daily_log.txt`.' },
          validate: ({ result }) => {
            const log = getNode(result.nextState.root, '/home/zoo/daily_log.txt');
            return !result.error && log !== null && (log.content ?? '').includes('Lion feeding');
          },
        },
      },
      {
        id: 'm3-06-s3',
        title: { en: 'Append a Line Safely (>>)', vi: 'Nối thêm dòng an toàn (>>)' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'If you used `>` again, you would wipe `daily_log.txt`! Use `>>` to append `"19:00 Night gate check"` onto the bottom.',
          vi: 'Nếu dùng `>` lần nữa bạn sẽ xóa sạch `daily_log.txt`! Hãy dùng `>>` để nối thêm `"19:00 Night gate check"` vào cuối file.',
        },
        task: {
          prompt: { en: 'Append a line to `daily_log.txt` using `>>`.', vi: 'Nối thêm một dòng vào `daily_log.txt` bằng `>>`.' },
          suggestedCmd: 'echo "19:00 Night gate check" >> daily_log.txt',
          hint: { en: 'Run `echo "19:00 Night gate check" >> daily_log.txt`.', vi: 'Chạy `echo "19:00 Night gate check" >> daily_log.txt`.' },
          validate: ({ result }) => {
            const log = getNode(result.nextState.root, '/home/zoo/daily_log.txt');
            const body = log?.content ?? '';
            return (
              !result.error &&
              result.action.redirectMode === 'append' &&
              body.includes('Lion feeding') &&
              body.includes('Night gate check')
            );
          },
        },
      },
      {
        id: 'm3-06-s4',
        title: { en: 'Single > vs Double >>', vi: 'Nhớ kỹ > đơn vs >> kép' },
        badge: { en: 'TAKEAWAY', vi: 'LƯU Ý' },
        narrative: {
          en: 'One `>` creates or truncates; two `>>` preserves prior lines and appends at the tail.',
          vi: 'Một dấu `>` tạo mới hoặc ghi đè sạch; hai dấu `>>` giữ nguyên dữ liệu cũ và viết nối xuống cuối.',
        },
      },
    ],
  },
  {
    id: 'm3-06b-io-streams-fd',
    moduleId: 3,
    order: 7,
    title: { en: 'I/O Streams (0 stdin / 1 stdout / 2 stderr), 2>&1 & /dev/null', vi: '3 Luồng I/O (0/1/2), 2>&1 & /dev/null' },
    shortTitle: { en: 'I/O Streams (0/1/2)', vi: 'Luồng I/O (0/1/2)' },
    commands: ['2>', '2>&1', '/dev/null'],
    diagramKind: 'stream',
    scenario: 'animals-dir',
    bridgeIntro: {
      fromPrev: {
        en: 'You used `>` to redirect normal text. Wait until a failing command still prints errors on screen even after `>`! Here is why: Linux splits **normal output (`1 stdout`)** and **errors (`2 stderr`)** into separate file descriptors.',
        vi: 'Bạn vừa dùng `>` để chuyển hướng kết quả. Nhưng tại sao có lúc dùng `>` rồi mà dòng lỗi vẫn hiện ra màn hình? Vì Linux tách riêng **đầu ra thường (`1 stdout`)** và **đầu ra lỗi (`2 stderr`)**.',
      },
      realWorldWhy: {
        en: 'Every cron job (`> job.log 2>&1`), noisy `find` search (`2>/dev/null`), and Unix pipeline relies on file descriptors `0`, `1`, and `2`.',
        vi: 'Mọi tác vụ `cron` (`> job.log 2>&1`), lệnh tìm kiếm (`2>/dev/null`) và đường ống pipe đều vận hành dựa trên bộ số `0`, `1`, `2` này.',
      },
      concepts: ['FD 0/1/2', '2> error redirect', '2>/dev/null silence', '> file 2>&1 merge'],
    },
    steps: [
      {
        id: 'm3-06b-s1',
        title: { en: 'File Descriptors 0 (stdin), 1 (stdout), 2 (stderr)', vi: '3 Kênh Chuẩn: 0 (stdin), 1 (stdout), 2 (stderr)' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'Every running Linux process opens three standard channels: **`0` = `stdin`** (keyboard/input), **`1` = `stdout`** (normal output, default for `>`), and **`2` = `stderr`** (error messages). That is why `>` captures `1` while leaving `2` on screen.',
          vi: 'Mỗi tiến trình Linux mở sẵn 3 kênh dữ liệu đánh số: **`0` = `stdin`** (đầu vào), **`1` = `stdout`** (kết quả chuẩn, mặc định của `>`), và **`2` = `stderr`** (thông báo lỗi). Do đó `>` chỉ bắt kênh `1`, còn lỗi ở kênh `2` vẫn hiện trên màn hình.',
        },
        codeWalkthrough: {
          title: { en: 'Common I/O Redirection Recipes', vi: 'Các mẫu chuyển hướng I/O thường gặp' },
          language: 'bash',
          filename: 'streams-cheatsheet.sh',
          lines: [
            { line: 'cmd > out.txt          # redirects FD 1 (stdout) only', note: { en: 'Shorthand for `1> out.txt`; errors on FD 2 still show in terminal.', vi: 'Viết tắt của `1> out.txt`; lỗi trên kênh 2 vẫn hiện ra màn hình.' } },
            { line: 'cmd 2> errors.log      # redirects FD 2 (stderr) only', note: { en: 'Captures error messages into a separate log file.', vi: 'Tách riêng dòng báo lỗi vào file `errors.log`.' }, highlight: true },
            { line: 'cmd 2>/dev/null        # silences stderr into /dev/null', note: { en: 'Discards noisy permission/missing warnings cleanly.', vi: 'Vứt bỏ các cảnh báo thừa vào hố đen `/dev/null`.' } },
            { line: 'cmd > all.log 2>&1     # sends BOTH stdout (1) & stderr (2) to all.log', note: { en: 'Order matters: point `1` to `all.log` first, then send `2` where `1` goes!', vi: 'Chú ý thứ tự: trỏ `1` vào `all.log` trước, rồi mới nối `2` vào chỗ của `1` (`2>&1`)!' }, highlight: true },
          ],
        },
      },
      {
        id: 'm3-06b-s2',
        title: { en: 'Capture Only Error Output With 2>', vi: 'Tách riêng luồng lỗi bằng 2>' },
        badge: { en: 'STDERR', vi: 'LUỒNG LỖI' },
        narrative: {
          en: 'Run `cat` on a nonexistent file `missing_animal` and catch the `stderr` error message inside `errors.log` using `2>`.',
          vi: 'Thử đọc file không tồn tại `missing_animal` và hứng dòng báo lỗi ở kênh `2` vào `errors.log` bằng `2>`.',
        },
        task: {
          prompt: { en: 'Redirect `stderr` to `errors.log` via `cat missing_animal 2> errors.log`.', vi: 'Chuyển hướng lỗi vào `errors.log` bằng `cat missing_animal 2> errors.log`.' },
          suggestedCmd: 'cat missing_animal 2> errors.log',
          hint: { en: 'Run `cat missing_animal 2> errors.log`.', vi: 'Chạy `cat missing_animal 2> errors.log`.' },
          validate: ({ result }) => {
            const errFile = getNode(result.nextState.root, '/home/zoo/animals/errors.log');
            return !result.error && Boolean(errFile?.content?.includes('No such file'));
          },
        },
      },
      {
        id: 'm3-06b-s3',
        title: { en: 'Silence Noisy Errors via /dev/null', vi: 'Loại bỏ thông báo rác qua /dev/null' },
        badge: { en: '/DEV/NULL', vi: '/DEV/NULL' },
        narrative: {
          en: 'Remember `/dev/null` from Module 01? Sending `2>/dev/null` discards permission warnings or missing-file noise without creating a junk file.',
          vi: 'Nhớ thiết bị `/dev/null` ở Module 01 chứ? Ghi `2>/dev/null` giúp vứt bỏ ngay mọi cảnh báo phiền nhiễu mà không sinh file rác.',
        },
        task: {
          prompt: { en: 'Discard `stderr` output cleanly via `cat missing_animal 2>/dev/null`.', vi: 'Triệt tiêu thông báo lỗi bằng `cat missing_animal 2>/dev/null`.' },
          suggestedCmd: 'cat missing_animal 2>/dev/null',
          hint: { en: 'Run `cat missing_animal 2>/dev/null`.', vi: 'Chạy `cat missing_animal 2>/dev/null`.' },
          validate: ({ result }) => !result.error && result.action.destPath === '/dev/null',
        },
      },
      {
        id: 'm3-06b-s4',
        title: { en: 'Combine stdout & stderr With 2>&1', vi: 'Gộp chung stdout & stderr bằng > file 2>&1' },
        badge: { en: 'MERGE', vi: 'GỘP LUỒNG' },
        narrative: {
          en: 'Read both valid `lion` and missing `missing_animal`, sending BOTH normal data and error output together into `report.log` via `> report.log 2>&1`.',
          vi: 'Đọc cùng lúc file đúng `lion` và file thiếu `missing_animal`, gộp cả kết quả chuẩn lẫn báo lỗi vào chung `report.log` bằng `> report.log 2>&1`.',
        },
        task: {
          prompt: { en: 'Save both `stdout` and `stderr` with `cat lion missing_animal > report.log 2>&1`.', vi: 'Lưu cả `stdout` và `stderr` vào `report.log` bằng `cat lion missing_animal > report.log 2>&1`.' },
          suggestedCmd: 'cat lion missing_animal > report.log 2>&1',
          hint: { en: 'Run `cat lion missing_animal > report.log 2>&1`.', vi: 'Chạy `cat lion missing_animal > report.log 2>&1`.' },
          validate: ({ result }) => {
            const rep = getNode(result.nextState.root, '/home/zoo/animals/report.log')?.content ?? '';
            return !result.error && rep.includes('Panthera leo') && rep.includes('No such file');
          },
        },
      },
    ],
  },
  {
    id: 'm3-07-print-queues-legacy',
    moduleId: 3,
    order: 8,
    title: { en: 'Print Queues & Unix Spooler Heritage (lpr, lpq, lprm)', vi: 'Hàng đợi In ấn & Di sản Unix Spooler (lpr, lpq, lprm)' },
    shortTitle: { en: 'Spoolers (lpr/lpq)', vi: 'Hàng đợi In (lpr)' },
    commands: ['lpr', 'lpq', 'lprm'],
    diagramKind: 'spooler',
    scenario: 'spooler-queued',
    bridgeIntro: {
      fromPrev: {
        en: 'Before moving to process management in Module 04, practice the classic BSD **print spooler trio (`lpr`, `lpq`, `lprm`)** — an early example of asynchronous background job queues in Unix.',
        vi: 'Trước khi sang tiến trình ở Module 04, hãy thực hành gọn bộ ba lệnh **hàng đợi in BSD (`lpr`, `lpq`, `lprm`)** — ví dụ kinh điển của hàng đợi tác vụ nền trên Unix.',
      },
      realWorldWhy: {
        en: 'Modern Linux prints via CUPS (`lp`/`lpstat`), while servers use background job queues. Learning `lpr -P` / `lpq -P` / `lprm -P` completes classic Unix literacy in one lesson.',
        vi: 'Linux hiện đại dùng CUPS/hàng đợi dịch vụ nền, nhưng bộ lệnh cổ điển `lpr`/`lpq`/`lprm` giúp bạn hiểu cơ chế xếp hàng tác vụ chỉ trong 1 bài gọn nhẹ.',
      },
      concepts: ['lpr -P submit job', 'lpq -P inspect queue', 'lprm -P cancel job', 'CUPS queue model'],
    },
    steps: [
      {
        id: 'm3-07-s1',
        title: { en: 'Asynchronous Spool Queues (lpr -P)', vi: 'Gửi phiếu việc vào Hàng đợi (lpr -P)' },
        badge: { en: 'SUBMIT', vi: 'GỬI VIỆC' },
        narrative: {
          en: 'Your shell never blocks waiting for slow hardware: `lpr -P <printer> <file>` drops a numbered Job Ticket into a spooler queue and returns control immediately. Submit `diet.txt` to `laser`.',
          vi: 'Shell không bao giờ đứng chờ thiết bị chậm: `lpr -P <máy_in> <file>` chỉ thả phiếu có số Job ID vào hàng đợi rồi trả quyền gõ ngay. Hãy gửi `diet.txt` sang máy `laser`.',
        },
        task: {
          prompt: { en: 'Queue `diet.txt` on printer `laser` via `lpr -P laser diet.txt`.', vi: 'Gửi `diet.txt` vào hàng đợi máy `laser` bằng `lpr -P laser diet.txt`.' },
          suggestedCmd: 'lpr -P laser diet.txt',
          hint: { en: 'Run `lpr -P laser diet.txt`.', vi: 'Chạy `lpr -P laser diet.txt`.' },
          validate: ({ result }) =>
            !result.error && result.nextState.printQueues.laser.some((j) => j.file === 'diet.txt'),
        },
      },
      {
        id: 'm3-07-s2',
        title: { en: 'Inspect Active & Waiting Jobs (lpq)', vi: 'Kiểm tra trạng thái Hàng đợi (lpq)' },
        badge: { en: 'QUEUE', vi: 'HÀNG ĐỢI' },
        narrative: {
          en: '`lpq -P laser` lists which job is printing (`active`), which jobs wait behind it, and their numeric Job IDs.',
          vi: '`lpq -P laser` hiển thị việc nào đang chạy (`active`), việc nào đang xếp hàng chờ và mã Job ID từng việc.',
        },
        task: {
          prompt: { en: 'Inspect the `laser` print queue with `lpq -P laser`.', vi: 'Kiểm tra hàng đợi máy in `laser` bằng `lpq -P laser`.' },
          suggestedCmd: 'lpq -P laser',
          hint: { en: 'Run `lpq -P laser`.', vi: 'Chạy `lpq -P laser`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'lpq' &&
            result.action.printer === 'laser' &&
            result.output.includes('diet.txt'),
        },
      },
      {
        id: 'm3-07-s3',
        title: { en: 'Cancel a Queued Job by ID (lprm)', vi: 'Hủy việc trong Hàng đợi theo ID (lprm)' },
        badge: { en: 'CANCEL', vi: 'HỦY LỆNH' },
        narrative: {
          en: 'Cancel job `103` (`report.txt`) on printer `laser` using `lprm -P laser 103`, watching your `diet.txt` job promote automatically.',
          vi: 'Hủy phiếu `103` (`report.txt`) trên máy `laser` bằng `lprm -P laser 103`, quan sát file `diet.txt` lập tức được đẩy lên in.',
        },
        task: {
          prompt: { en: 'Remove job `103` from `laser` with `lprm -P laser 103`.', vi: 'Hủy việc `103` trên máy `laser` bằng `lprm -P laser 103`.' },
          suggestedCmd: 'lprm -P laser 103',
          hint: { en: 'Run `lprm -P laser 103`.', vi: 'Chạy `lprm -P laser 103`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'lprm' &&
            !result.nextState.printQueues.laser.some((j) => j.id === 103),
        },
      },
      {
        id: 'm3-07-s4',
        title: { en: 'Module 3 Complete!', vi: 'Hoàn thành Module 3!' },
        badge: { en: 'RECAP', vi: 'TỔNG KẾT' },
        narrative: {
          en: 'Notice how `-P` stays consistent across `lpr`, `lpq`, and `lprm` — just as modern CUPS (`lp`/`lpstat`) and background job managers rely on queue names and IDs.',
          vi: 'Lưu ý sự nhất quán của cờ `-P` trên cả `lpr`, `lpq`, `lprm` — tiền thân cho tư duy quản lý hàng đợi trên CUPS và các hệ thống job queue hiện đại.',
        },
      },
    ],
  },
];

export const QUIZ_3: QuizDef = {
  id: 'quiz-3',
  moduleId: 3,
  title: { en: 'Quiz 3: Users, Search & Printing', vi: 'Kiểm tra 3: Tìm kiếm, I/O & In' },
  description: {
    en: 'Check your recall of tilde expansion, man pages, find, redirection operators, and print queues.',
    vi: 'Kiểm tra lại ký hiệu ~, tra cứu man, tìm file với find, chuyển hướng > / >> và bộ lệnh in.',
  },
  questions: [
    {
      id: 'q3-1',
      kind: 'input',
      prompt: {
        en: 'What shorthand refers to user `ranger`’s home directory?',
        vi: 'Ký hiệu rút gọn nào trỏ tới thư mục nhà của tài khoản `ranger`?',
      },
      acceptedPatterns: ['^~ranger/?$'],
      exampleAnswer: '~ranger',
      explanation: {
        en: '`~username` expands to that user’s home directory (`/home/ranger`).',
        vi: '`~tên_user` mở rộng thành thư mục nhà của người dùng đó (`/home/ranger`).',
      },
    },
    {
      id: 'q3-2',
      kind: 'input',
      prompt: {
        en: 'Which command searches manual summaries by keyword (for example, `copy`)?',
        vi: 'Lệnh nào tìm các trang hướng dẫn theo từ khóa (ví dụ từ `copy`)?',
      },
      acceptedPatterns: ['^man\\s+-k\\s+copy$'],
      exampleAnswer: 'man -k copy',
      explanation: {
        en: '`man -k <keyword>` searches command descriptions when you forget the exact command name.',
        vi: '`man -k <từ_khóa>` tìm theo mô tả khi bạn không nhớ chính xác tên lệnh.',
      },
    },
    {
      id: 'q3-3',
      kind: 'choice',
      prompt: {
        en: 'What is the key difference between `>` and `>>`?',
        vi: 'Sự khác biệt cốt lõi giữa `>` và `>>` là gì?',
      },
      options: [
        { en: '`>` overwrites the target file; `>>` appends to the end', vi: '`>` ghi đè toàn bộ file đích; `>>` nối thêm vào cuối file' },
        { en: '`>` sends output to a printer; `>>` sends to email', vi: '`>` gửi ra máy in; `>>` gửi ra mạng' },
        { en: 'They behave identically unless `-f` is used', vi: 'Hai toán tử giống hệt nhau trừ khi thêm cờ `-f`' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Use `>>` whenever you want to keep existing lines in log files.',
        vi: 'Hãy dùng `>>` khi cần giữ lại các dòng cũ trong file nhật ký.',
      },
    },
    {
      id: 'q3-4',
      kind: 'input',
      prompt: {
        en: 'Which command cancels print job `102` on printer `laser`?',
        vi: 'Lệnh nào hủy việc in mã `102` trên máy in `laser`?',
      },
      acceptedPatterns: ['^lprm\\s+(-P\\s*laser\\s+102|102\\s+-P\\s*laser)$'],
      exampleAnswer: 'lprm -P laser 102',
      explanation: {
        en: 'Use `lprm -P <printer> <job_id>` to remove a job from a specific queue.',
        vi: 'Dùng `lprm -P <máy_in> <job_id>` để rút lệnh khỏi đúng hàng đợi.',
      },
    },
    {
      id: 'q3-5',
      kind: 'input',
      prompt: {
        en: 'Which command searches recursively inside `.` for files named `cobra`?',
        vi: 'Lệnh nào tìm đệ quy từ `.` trở xuống file mang tên `cobra`?',
      },
      acceptedPatterns: ['^find\\s+\\.\\s+-name\\s+["\']?cobra["\']?$'],
      exampleAnswer: 'find . -name "cobra"',
      explanation: {
        en: '`find <path> -name "<pattern>"` traverses nested subdirectories automatically.',
        vi: '`find <đường_dẫn> -name "<mẫu>"` tự động quét mọi thư mục con.',
      },
    },
    {
      id: 'q3-6',
      kind: 'choice',
      prompt: {
        en: 'Which pattern discards standard error (`stderr`) cleanly AND which command inspects your UID/GID (`0` = `root`)?',
        vi: 'Mẫu nào bỏ qua luồng báo lỗi (`stderr`) an toàn VÀ lệnh nào kiểm tra mã UID/GID (`0` = `root`)?',
      },
      options: [
        { en: '`2>/dev/null` discards stderr; `id` inspects UID/GID', vi: '`2>/dev/null` bỏ qua luồng lỗi stderr; `id` kiểm tra UID/GID' },
        { en: '`>> /tmp` discards stderr; `lpr` inspects UID', vi: '`>> /tmp` hủy stderr; `lpr` kiểm tra UID' },
        { en: '`0>/dev/null` merges errors; `man -k` changes UID', vi: '`0>/dev/null` gộp lỗi; `man -k` đổi UID' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'File descriptor `2` is `stderr` (so `2>/dev/null` silences errors), while `id` displays UID (`0` for `root`), GID, and groups.',
        vi: 'Kênh `2` là `stderr` (nên `2>/dev/null` triệt tiêu dòng lỗi), còn `id` in ra UID (`0` là `root`), GID và danh sách nhóm.',
      },
    },
  ],
};
