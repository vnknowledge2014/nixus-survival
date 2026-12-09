import { getNode } from '../linux/vfs';
import type { LessonDef, QuizDef } from './types';

export const MODULE_4_LESSONS: LessonDef[] = [
  {
    id: 'm4-01-cp-r',
    moduleId: 4,
    order: 1,
    title: { en: 'Copy Directory Tree (cp -r)', vi: 'Sao chép cây thư mục (cp -r)' },
    shortTitle: { en: 'Copy Tree (cp -r)', vi: 'Chép cây (cp -r)' },
    commands: ['cp -r'],
    diagramKind: 'filesystem',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm4-01-s1',
        title: { en: 'Cloning Entire Subtrees', vi: 'Nhân bản nguyên cả nhánh thư mục' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'Earlier you copied single files with `cp`. To duplicate an entire folder along with every file and subfolder nested inside it, add the `-r` (recursive) flag.',
          vi: 'Trước đây bạn đã sao chép từng file lẻ bằng `cp`. Để nhân bản trọn vẹn một thư mục kèm toàn bộ file và thư mục con bên trong, hãy thêm cờ `-r` (đệ quy).',
        },
      },
      {
        id: 'm4-01-s2',
        title: { en: 'Why Plain cp Stops', vi: 'Tại sao cp thường dừng lại' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Run `cp primates primates_bak` first to see how `cp` refuses to copy directories without `-r`.',
          vi: 'Thử chạy `cp primates primates_bak` trước để thấy `cp` từ chối chép thư mục khi thiếu cờ `-r`.',
        },
        task: {
          prompt: { en: 'Run `cp primates primates_bak` to see the recursive guard.', vi: 'Chạy `cp primates primates_bak` để thấy cảnh báo cần `-r`.' },
          suggestedCmd: 'cp primates primates_bak',
          hint: { en: 'Run `cp primates primates_bak`.', vi: 'Chạy `cp primates primates_bak`.' },
          validate: ({ rawCommand, result }) =>
            Boolean(result.error && result.error.includes('-r')) &&
            rawCommand.trim() === 'cp primates primates_bak',
        },
      },
      {
        id: 'm4-01-s3',
        title: { en: 'Duplicate primates Recursively', vi: 'Sao chép đệ quy primates' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Now add `-r`: run `cp -r primates primates_bak` and verify both `chimp` and `baboon` exist inside the cloned branch.',
          vi: 'Bây giờ thêm `-r`: chạy `cp -r primates primates_bak` và kiểm tra cả `chimp` lẫn `baboon` đã xuất hiện trong nhánh mới.',
        },
        task: {
          prompt: { en: 'Copy the entire `primates` directory to `primates_bak` with `-r`.', vi: 'Sao chép toàn bộ thư mục `primates` sang `primates_bak` bằng `-r`.' },
          suggestedCmd: 'cp -r primates primates_bak',
          hint: { en: 'Run `cp -r primates primates_bak`.', vi: 'Chạy `cp -r primates primates_bak`.' },
          validate: ({ result }) =>
            !result.error &&
            getNode(result.nextState.root, '/home/zoo/animals/primates_bak/chimp') !== null &&
            getNode(result.nextState.root, '/home/zoo/animals/primates_bak/baboon') !== null,
        },
      },
      {
        id: 'm4-01-s4',
        title: { en: 'Quick Backup Pattern', vi: 'Mẫu sao lưu nhanh trước khi sửa' },
        badge: { en: 'TAKEAWAY', vi: 'MẸO HAY' },
        narrative: {
          en: 'Running `cp -r folder folder_backup` before risky edits takes one second and saves hours of recovery.',
          vi: 'Chạy `cp -r thu_muc thu_muc_backup` trước mỗi lần chỉnh sửa lớn chỉ mất một giây nhưng cứu nguy rất nhiều.',
        },
      },
    ],
  },
  {
    id: 'm4-02-df',
    moduleId: 4,
    order: 2,
    title: { en: 'Disk Space Usage (df)', vi: 'Kiểm tra dung lượng đĩa (df)' },
    shortTitle: { en: 'Disk Space (df)', vi: 'Dung lượng (df)' },
    commands: ['df', 'df -h'],
    diagramKind: 'disk',
    scenario: 'home-root',
    steps: [
      {
        id: 'm4-02-s1',
        title: { en: 'Watching Filesystem Capacity', vi: 'Theo dõi sức chứa phân vùng đĩa' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'Before creating huge backups with `cp -r`, check available space across mounted disks with `df` (Disk Free). Look at `/var` at 85% in the isometric storage columns.',
          vi: 'Trước khi sao lưu khối lượng lớn bằng `cp -r`, hãy xem chỗ trống trên các phân vùng bằng `df` (Disk Free). Hãy để ý cột `/var` đang đầy tới 85%.',
        },
      },
      {
        id: 'm4-02-s2',
        title: { en: 'Raw Kilobyte Output', vi: 'Xem số liệu kilobyte thô' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Run plain `df` first to see exact 1K-block counts across `/`, `/home`, `/var`, and `/tmp`.',
          vi: 'Chạy `df` nguyên bản trước để xem chính xác số khối 1K trên từng phân vùng `/`, `/home`, `/var`, `/tmp`.',
        },
        task: {
          prompt: { en: 'Inspect disk usage with `df`.', vi: 'Kiểm tra dung lượng đĩa với `df`.' },
          suggestedCmd: 'df',
          hint: { en: 'Run `df`.', vi: 'Chạy `df`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'df' && result.output.includes('/var'),
        },
      },
      {
        id: 'm4-02-s3',
        title: { en: 'Human-Readable Units (-h)', vi: 'Đơn vị dễ đọc cho người (-h)' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Converting 20,480,000 blocks in your head is slow. Pass `-h` (`df -h`) to format sizes cleanly in `G` and `M`.',
          vi: 'Nhẩm 20,480,000 block trong đầu rất rối mắt. Thêm cờ `-h` (`df -h`) để đổi ngay sang đơn vị `G` và `M` trực quan.',
        },
        task: {
          prompt: { en: 'Display disk space in human-readable units.', vi: 'Hiển thị dung lượng đĩa theo đơn vị G/M dễ đọc.' },
          suggestedCmd: 'df -h',
          hint: { en: 'Run `df -h`.', vi: 'Chạy `df -h`.' },
          validate: ({ rawCommand, result }) =>
            !result.error &&
            result.action.type === 'df' &&
            rawCommand.includes('-h') &&
            result.output.includes('G'),
        },
      },
    ],
  },
  {
    id: 'm4-03-rm-r',
    moduleId: 4,
    order: 3,
    title: { en: 'Remove Directory Tree (rm -r)', vi: 'Xóa cả cây thư mục (rm -r)' },
    shortTitle: { en: 'Remove Tree (rm -r)', vi: 'Xóa cây (rm -r)' },
    commands: ['rm -r'],
    diagramKind: 'filesystem',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm4-03-s1',
        title: { en: 'The Nuclear Option', vi: 'Lựa chọn xóa đệ quy toàn phần' },
        badge: { en: 'WARNING', vi: 'CẢNH BÁO' },
        narrative: {
          en: 'Whereas `rmdir` stops on non-empty directories, `rm -r` dives down and deletes every file and subfolder inside the target directory.',
          vi: 'Nếu `rmdir` dừng lại khi gặp thư mục có dữ liệu, thì `rm -r` sẽ lặn xuống xóa sạch mọi tập tin và thư mục con bên trong.',
        },
        notice: {
          en: 'Triple-check the path before hitting Enter on `rm -r` — especially avoid trailing typos around `/` or `*`!',
          vi: 'Kiểm tra kỹ đường dẫn ba lần trước khi nhấn Enter với `rm -r` — đặc biệt cẩn thận khi gõ gần `/` hoặc `*`!',
        },
      },
      {
        id: 'm4-03-s2',
        title: { en: 'Inspect archive Before Deleting', vi: 'Kiểm tra archive trước khi xóa' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'First peek inside `archive` with `ls archive` to verify what you are about to delete (`census_2025.txt`).',
          vi: 'Trước tiên hãy nhìn vào `archive` bằng `ls archive` để biết chắc bên trong đang chứa gì (`census_2025.txt`).',
        },
        task: {
          prompt: { en: 'Check the contents of `archive` before removal.', vi: 'Kiểm tra nội dung thư mục `archive` trước khi xóa.' },
          suggestedCmd: 'ls archive',
          hint: { en: 'Run `ls archive`.', vi: 'Chạy `ls archive`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'ls' && result.output.includes('census_2025.txt'),
        },
      },
      {
        id: 'm4-03-s3',
        title: { en: 'Remove the archive Subtree', vi: 'Xóa toàn bộ nhánh archive' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Now delete `archive` along with `census_2025.txt` in a single recursive command.',
          vi: 'Giờ hãy xóa `archive` kèm `census_2025.txt` bên trong bằng một lệnh đệ quy duy nhất.',
        },
        task: {
          prompt: { en: 'Recursively remove the `archive` directory.', vi: 'Xóa đệ quy thư mục `archive`.' },
          suggestedCmd: 'rm -r archive',
          hint: { en: 'Run `rm -r archive`.', vi: 'Chạy `rm -r archive`.' },
          validate: ({ result }) =>
            !result.error && getNode(result.nextState.root, '/home/zoo/animals/archive') === null,
        },
      },
    ],
  },
  {
    id: 'm4-04-ps',
    moduleId: 4,
    order: 4,
    title: { en: 'Process Status (ps)', vi: 'Theo dõi tiến trình (ps)' },
    shortTitle: { en: 'Processes (ps)', vi: 'Tiến trình (ps)' },
    commands: ['ps', 'ps aux'],
    diagramKind: 'process-pipe',
    scenario: 'process-lab',
    steps: [
      {
        id: 'm4-04-s1',
        title: { en: 'Programs Running in Memory', vi: 'Các chương trình đang chạy trong RAM' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'Every running program in Linux is a **process** identified by a unique integer **PID** (Process ID). Notice PID `4092` burning 94.2% CPU on the isometric process rail!',
          vi: 'Mỗi chương trình đang chạy trên Linux là một **tiến trình** mang mã số nguyên duy nhất **PID**. Hãy nhìn PID `4092` đang ngốn tới 94.2% CPU trên thanh tiến trình!',
        },
      },
      {
        id: 'm4-04-s2',
        title: { en: 'Take a Process Snapshot (ps aux)', vi: 'Chụp ảnh các tiến trình (ps aux)' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Run `ps aux` to view every user’s processes, CPU%, memory%, state (`R` running, `S` sleeping), and exact command.',
          vi: 'Chạy `ps aux` để xem tiến trình của mọi người dùng, %CPU, %MEM, trạng thái (`R` đang chạy, `S` đang ngủ) và tên lệnh.',
        },
        task: {
          prompt: { en: 'List all running processes with `ps aux`.', vi: 'Liệt kê toàn bộ tiến trình đang chạy với `ps aux`.' },
          suggestedCmd: 'ps aux',
          hint: { en: 'Run `ps aux`.', vi: 'Chạy `ps aux`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'ps' && result.output.includes('4092'),
        },
      },
      {
        id: 'm4-04-s3',
        title: { en: 'Reading Key Columns', vi: 'Đọc các cột quan trọng' },
        badge: { en: 'TAKEAWAY', vi: 'PHÂN TÍCH' },
        narrative: {
          en: 'Look at `PID` when you need to stop a hung task, and `%CPU` / `STAT` (`R` vs `S`) to spot runaway loops.',
          vi: 'Hãy chú ý cột `PID` để nhắm đúng tiến trình cần dừng, và cột `%CPU` / `STAT` để phát hiện tiến trình bị treo hoặc lặp vô hạn.',
        },
      },
    ],
  },
  {
    id: 'm4-05-pipe',
    moduleId: 4,
    order: 5,
    title: { en: 'Pipe Output (|)', vi: 'Đường ống dữ liệu (|)' },
    shortTitle: { en: 'Pipe (|)', vi: 'Ống dẫn (|)' },
    commands: ['|'],
    diagramKind: 'process-pipe',
    scenario: 'process-lab',
    steps: [
      {
        id: 'm4-05-s1',
        title: { en: 'The Unix Philosophy in One Symbol', vi: 'Triết lý Unix gói trong một ký tự' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'The vertical bar `|` (pipe) plugs the stdout stream of the left command directly into the stdin of the right command — without creating any temporary files.',
          vi: 'Dấu gạch đứng `|` (pipe) cắm thẳng đầu ra của lệnh bên trái vào đầu vào của lệnh bên phải — không cần tạo file tạm trung gian.',
        },
        visualFocus: {
          pipeDemo: {
            cmd: 'ps aux | grep zoo',
            stages: [
              {
                label: 'ps aux (6 rows)',
                lines: [
                  'root       1  0.0  Ss  /sbin/init',
                  'zoo      342  0.0  Ss  -bash',
                  'zoo      812  0.4  S   feed_monitor',
                  'zoo     4092 94.2  R   runaway_backup',
                ],
              },
              {
                label: 'grep zoo (3 matched)',
                lines: [
                  'zoo      342  0.0  Ss  -bash',
                  'zoo      812  0.4  S   feed_monitor',
                  'zoo     4092 94.2  R   runaway_backup',
                ],
              },
            ],
          },
        },
      },
      {
        id: 'm4-05-s2',
        title: { en: 'Filter ps aux Through grep', vi: 'Lọc ps aux qua grep bằng ống dẫn' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Pipe `ps aux` into `grep zoo` so only processes owned by `zoo` exit the conveyor gate.',
          vi: 'Truyền đầu ra `ps aux` qua ống `|` sang `grep zoo` để chỉ giữ lại các tiến trình thuộc quyền `zoo`.',
        },
        task: {
          prompt: { en: 'Pipe `ps aux` into `grep zoo`.', vi: 'Dẫn `ps aux` qua ống `|` vào `grep zoo`.' },
          suggestedCmd: 'ps aux | grep zoo',
          hint: { en: 'Run `ps aux | grep zoo`.', vi: 'Chạy `ps aux | grep zoo`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'pipe' &&
            result.output.includes('4092') &&
            !result.output.includes('/sbin/init'),
        },
      },
      {
        id: 'm4-05-s3',
        title: { en: 'Pipe Any Text Stream', vi: 'Ống dẫn hoạt động với mọi luồng chữ' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Test another pipeline: stream `diet.txt` with `cat` and filter lines containing `meat`.',
          vi: 'Thử một ống dẫn khác: xuất `diet.txt` bằng `cat` rồi lọc các dòng có chữ `meat`.',
        },
        task: {
          prompt: { en: 'Pipe `cat diet.txt` into `grep meat`.', vi: 'Nối `cat diet.txt` qua `|` tới `grep meat`.' },
          suggestedCmd: 'cat diet.txt | grep meat',
          hint: { en: 'Run `cat diet.txt | grep meat`.', vi: 'Chạy `cat diet.txt | grep meat`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'pipe' &&
            result.output.includes('lion: meat') &&
            !result.output.includes('zebra'),
        },
      },
    ],
  },
  {
    id: 'm4-06-grep',
    moduleId: 4,
    order: 6,
    title: { en: 'Pattern Matching (grep)', vi: 'Lọc mẫu văn bản (grep)' },
    shortTitle: { en: 'Search (grep)', vi: 'Lọc mẫu (grep)' },
    commands: ['grep', '-i'],
    diagramKind: 'process-pipe',
    scenario: 'home-root',
    steps: [
      {
        id: 'm4-06-s1',
        title: { en: 'Line-by-Line Search Engine', vi: 'Công cụ lọc từng dòng văn bản' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: '`find` searches for **filenames** in directories. `grep` searches for **text lines inside files** (or coming through a pipe).',
          vi: '`find` tìm kiếm **tên file** trong cây thư mục. Còn `grep` soi **nội dung từng dòng bên trong file** (hoặc luồng từ pipe).',
        },
      },
      {
        id: 'm4-06-s2',
        title: { en: 'Search Inside diet.txt', vi: 'Tìm trực tiếp trong diet.txt' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'When given a filename directly, `grep` doesn’t even need `cat |`. Search `diet.txt` for `lion`.',
          vi: 'Khi truyền thẳng tên file, `grep` không cần `cat |`. Hãy lọc chữ `lion` trong `diet.txt`.',
        },
        task: {
          prompt: { en: 'Search for `lion` inside `diet.txt`.', vi: 'Tìm dòng chứa `lion` trong `diet.txt`.' },
          suggestedCmd: 'grep lion diet.txt',
          hint: { en: 'Run `grep lion diet.txt`.', vi: 'Chạy `grep lion diet.txt`.' },
          validate: ({ result }) =>
            !result.error && result.output.includes('lion: meat') && !result.output.includes('tiger'),
        },
      },
      {
        id: 'm4-06-s3',
        title: { en: 'Case-Insensitive Search (-i) & Line Numbers (-n)', vi: 'Bỏ qua hoa/thường (-i) & Số dòng (-n)' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'By default `grep` is case-sensitive. Add `-i` to match regardless of uppercase/lowercase (`MEAT` matches `meat`).',
          vi: 'Mặc định `grep` phân biệt chữ hoa/thường. Thêm `-i` để tìm không phân biệt hoa thường (`MEAT` vẫn khớp `meat`).',
        },
        task: {
          prompt: { en: 'Search `diet.txt` for `MEAT` case-insensitively with `-i`.', vi: 'Tìm `MEAT` trong `diet.txt` không phân biệt hoa thường bằng `-i`.' },
          suggestedCmd: 'grep -i MEAT diet.txt',
          hint: { en: 'Run `grep -i MEAT diet.txt`.', vi: 'Chạy `grep -i MEAT diet.txt`.' },
          validate: ({ rawCommand, result }) =>
            !result.error &&
            rawCommand.includes('-i') &&
            result.output.includes('lion: meat') &&
            result.output.includes('tiger: meat'),
        },
      },
      {
        id: 'm4-06-s4',
        title: { en: 'Useful Flags: -v and -n', vi: 'Cờ hữu ích: -v và -n' },
        badge: { en: 'TAKEAWAY', vi: 'MẸO HAY' },
        narrative: {
          en: 'Remember `-n` to print line numbers and `-v` to invert the match (hide noisy lines matching a word).',
          vi: 'Nhớ thêm `-n` để hiện số thứ tự dòng, và `-v` để lọc đảo ngược (loại bỏ các dòng nhiễu chứa từ khóa).',
        },
      },
    ],
  },
  {
    id: 'm4-07-kill',
    moduleId: 4,
    order: 7,
    title: { en: 'Terminate Process (kill)', vi: 'Kết thúc tiến trình (kill)' },
    shortTitle: { en: 'Kill (kill)', vi: 'Dừng PID (kill)' },
    commands: ['kill', 'kill -9'],
    diagramKind: 'process-pipe',
    scenario: 'process-lab',
    steps: [
      {
        id: 'm4-07-s1',
        title: { en: 'Sending Signals to a PID', vi: 'Gửi tín hiệu tới một PID' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: '`kill` sends a signal to a Process ID (`PID`). Polite `kill <pid>` sends `SIGTERM` (ask to clean up and exit); `kill -9 <pid>` sends `SIGKILL` (kernel force-stops it immediately).',
          vi: '`kill` gửi tín hiệu tới mã tiến trình (`PID`). `kill <pid>` gửi `SIGTERM` (xin thoát nhẹ nhàng); `kill -9 <pid>` gửi `SIGKILL` (nhân Linux ép dừng ngay lập tức).',
        },
      },
      {
        id: 'm4-07-s2',
        title: { en: 'Locate the Runaway Backup PID', vi: 'Tìm PID của tiến trình bị treo' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Combine what you learned: filter `ps aux` through `grep runaway` to isolate the runaway task’s PID.',
          vi: 'Kết hợp kiến thức vừa học: lọc `ps aux` qua `grep runaway` để lấy đúng mã PID của tiến trình đang ngốn CPU.',
        },
        task: {
          prompt: { en: 'Find the runaway process using a pipe and `grep`.', vi: 'Tìm tiến trình `runaway` bằng ống dẫn và `grep`.' },
          suggestedCmd: 'ps aux | grep runaway',
          hint: { en: 'Run `ps aux | grep runaway`.', vi: 'Chạy `ps aux | grep runaway`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'pipe' && result.output.includes('4092'),
        },
      },
      {
        id: 'm4-07-s3',
        title: { en: 'Force Stop PID 4092 With kill -9', vi: 'Ép dừng PID 4092 bằng kill -9' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'The backup script is stuck in an infinite loop. Send `kill -9 4092` and watch PID `4092` clear from the process rail!',
          vi: 'Script sao lưu đang lặp vô tận. Gửi lệnh `kill -9 4092` và xem PID `4092` được giải phóng khỏi thanh tiến trình!',
        },
        task: {
          prompt: { en: 'Terminate PID `4092` with `kill -9 4092`.', vi: 'Kết thúc PID `4092` bằng `kill -9 4092`.' },
          suggestedCmd: 'kill -9 4092',
          hint: { en: 'Run `kill -9 4092`.', vi: 'Chạy `kill -9 4092`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'kill' &&
            !result.nextState.processes.some((p) => p.pid === 4092),
        },
      },
      {
        id: 'm4-07-s4',
        title: { en: 'Congratulations — Full Course Complete!', vi: 'Chúc mừng — Hoàn tất toàn khóa!' },
        badge: { en: 'FINISH', vi: 'HOÀN THÀNH' },
        narrative: {
          en: 'You now know all 4 modules of Linux Survival! Take Quiz 4, or jump into the Sandbox tab to experiment freely.',
          vi: 'Bạn đã đi hết cả 4 Module của Linux Survival! Hãy thử sức với Quiz 4 hoặc chuyển sang tab Sandbox để tự do thử nghiệm.',
        },
      },
    ],
  },
];

export const QUIZ_4: QuizDef = {
  id: 'quiz-4',
  moduleId: 4,
  title: { en: 'Quiz 4: Trees, Processes & Pipes', vi: 'Kiểm tra 4: Cây thư mục, Tiến trình & Pipe' },
  description: {
    en: 'Final check covering recursive copy/delete, df, ps, pipes, grep, and process signals.',
    vi: 'Bài kiểm tra cuối khóa về thao tác đệ quy, df, ps, đường ống pipe, grep và tín hiệu kill.',
  },
  questions: [
    {
      id: 'q4-1',
      kind: 'input',
      prompt: {
        en: 'Which command copies an entire directory tree `cats` to `cats_copy`?',
        vi: 'Lệnh nào sao chép toàn bộ cây thư mục `cats` sang `cats_copy`?',
      },
      acceptedPatterns: ['^cp\\s+(-r|-R)\\s+cats\\s+cats_copy$'],
      exampleAnswer: 'cp -r cats cats_copy',
      explanation: {
        en: '`-r` (recursive) instructs `cp` to traverse subdirectories and copy everything inside.',
        vi: 'Cờ `-r` (đệ quy) yêu cầu `cp` đi qua mọi thư mục con để sao chép toàn bộ.',
      },
    },
    {
      id: 'q4-2',
      kind: 'input',
      prompt: {
        en: 'Which command reports filesystem disk space usage in human-readable units (GB/MB)?',
        vi: 'Lệnh nào báo cáo dung lượng đĩa theo đơn vị dễ đọc (GB/MB)?',
      },
      acceptedPatterns: ['^df\\s+-h$'],
      exampleAnswer: 'df -h',
      explanation: {
        en: '`df -h` prints Total, Used, Available, and Use% in readable powers of 1024.',
        vi: '`df -h` hiển thị dung lượng tổng, đã dùng, còn trống và % sử dụng theo đơn vị G/M.',
      },
    },
    {
      id: 'q4-3',
      kind: 'input',
      prompt: {
        en: 'Write a pipeline that filters `ps aux` output to show only lines matching `zoo`.',
        vi: 'Viết lệnh đường ống lọc đầu ra `ps aux` chỉ giữ lại các dòng khớp `zoo`.',
      },
      acceptedPatterns: ['^ps\\s+aux\\s*\\|\\s*grep\\s+zoo$'],
      exampleAnswer: 'ps aux | grep zoo',
      explanation: {
        en: '`|` connects `ps aux` stdout directly into `grep zoo` stdin.',
        vi: 'Toán tử `|` nối đầu ra `ps aux` sang đầu vào của `grep zoo`.',
      },
    },
    {
      id: 'q4-4',
      kind: 'choice',
      prompt: {
        en: 'What is the difference between `kill 4092` and `kill -9 4092`?',
        vi: 'Điểm khác nhau giữa `kill 4092` và `kill -9 4092` là gì?',
      },
      options: [
        { en: '`kill` sends SIGTERM (graceful shutdown); `kill -9` sends SIGKILL (immediate force stop)', vi: '`kill` gửi SIGTERM (thoát êm đẹp); `kill -9` gửi SIGKILL (ép dừng tức thì)' },
        { en: '`kill -9` restarts the process 9 times', vi: '`kill -9` khởi động lại tiến trình 9 lần' },
        { en: '`kill -9` only works on print queues', vi: '`kill -9` chỉ dùng được cho hàng đợi in' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Always try graceful `SIGTERM` first when possible, and reserve `SIGKILL (-9)` for frozen processes.',
        vi: 'Nên ưu tiên `SIGTERM` trước để chương trình lưu trạng thái, chỉ dùng `SIGKILL (-9)` khi tiến trình treo cứng.',
      },
    },
    {
      id: 'q4-5',
      kind: 'input',
      prompt: {
        en: 'Which command recursively deletes a non-empty directory `archive` and everything inside it?',
        vi: 'Lệnh nào xóa đệ quy một thư mục đang có dữ liệu tên `archive` cùng toàn bộ file con?',
      },
      acceptedPatterns: ['^rm\\s+(-r|-rf|-fr)\\s+archive$'],
      exampleAnswer: 'rm -r archive',
      explanation: {
        en: '`rm -r` recursively unlinks all contents inside a directory tree.',
        vi: '`rm -r` xóa đệ quy mọi nội dung nằm trong cây thư mục.',
      },
    },
  ],
};
