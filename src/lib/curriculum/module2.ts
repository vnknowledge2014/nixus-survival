import { formatOctal, getNode } from '../linux/vfs';
import type { LessonDef, QuizDef } from './types';

export const MODULE_2_LESSONS: LessonDef[] = [
  {
    id: 'm2-01-pathnames',
    moduleId: 2,
    order: 1,
    title: { en: 'Absolute & Relative Pathnames', vi: 'Đường dẫn tuyệt đối & tương đối' },
    shortTitle: { en: 'Pathnames', vi: 'Đường dẫn' },
    commands: ['/', '..', '.'],
    diagramKind: 'filesystem',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm2-01-s1',
        title: { en: 'Two Ways to Address Any File', vi: 'Hai cách gọi địa chỉ mọi file' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'An **absolute pathname** starts with `/` and gives the full GPS address from root (`/`). A **relative pathname** starts from wherever `cwd` is currently standing.',
          vi: '**Đường dẫn tuyệt đối** luôn bắt đầu bằng `/` và ghi đầy đủ từ gốc. **Đường dẫn tương đối** tính từ vị trí hiện tại (`cwd`) bạn đang đứng.',
        },
        visualFocus: { highlightPaths: ['/home/zoo/animals/cats', '/home/zoo/notes.txt'] },
      },
      {
        id: 'm2-01-s2',
        title: { en: 'Use an Absolute Path', vi: 'Dùng đường dẫn tuyệt đối' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Absolute paths work identically no matter where you are standing. List `/home/zoo/animals/cats` using its full path starting with `/`.',
          vi: 'Đường dẫn tuyệt đối chạy đúng bất kể bạn đang ở đâu. Hãy liệt kê `/home/zoo/animals/cats` bằng đường dẫn đầy đủ bắt đầu từ `/`.',
        },
        task: {
          prompt: { en: 'List `/home/zoo/animals/cats` via its absolute path.', vi: 'Liệt kê `/home/zoo/animals/cats` bằng đường dẫn tuyệt đối.' },
          suggestedCmd: 'ls /home/zoo/animals/cats',
          hint: { en: 'Run `ls /home/zoo/animals/cats`.', vi: 'Chạy `ls /home/zoo/animals/cats`.' },
          validate: ({ rawCommand, result }) =>
            !result.error &&
            rawCommand.includes('/home/zoo/animals/cats') &&
            result.output.includes('cheetah'),
        },
      },
      {
        id: 'm2-01-s3',
        title: { en: 'Hop Upward via Relative Path', vi: 'Nhảy lên bằng đường dẫn tương đối' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'From `/home/zoo/animals`, `..` points up to `/home/zoo`. Use a relative path `../notes.txt` to inspect `notes.txt` in the parent folder.',
          vi: 'Từ `/home/zoo/animals`, `..` trỏ lên `/home/zoo`. Dùng đường dẫn tương đối `../notes.txt` để đọc `notes.txt` ở thư mục cha.',
        },
        task: {
          prompt: { en: 'Inspect `../notes.txt` with `more`.', vi: 'Xem `../notes.txt` bằng `more`.' },
          suggestedCmd: 'more ../notes.txt',
          hint: { en: 'Run `more ../notes.txt`.', vi: 'Chạy `more ../notes.txt`.' },
          validate: ({ rawCommand, result }) =>
            !result.error &&
            rawCommand.includes('../notes.txt') &&
            result.output.includes('Morning rounds'),
        },
      },
      {
        id: 'm2-01-s4',
        title: { en: 'What Single Dot (.) Means', vi: 'Ý nghĩa dấu chấm đơn (.)' },
        badge: { en: 'TAKEAWAY', vi: 'LƯU Ý' },
        narrative: {
          en: 'While `..` means parent directory, a single dot `.` means **right here** (current directory) — super useful as the destination of `cp` or start of `find`.',
          vi: 'Nếu `..` là thư mục cha thì một dấu chấm `.` nghĩa là **ngay tại đây** — rất tiện khi làm đích đến cho `cp` hoặc điểm xuất phát cho `find`.',
        },
      },
    ],
  },
  {
    id: 'm2-02-cp',
    moduleId: 2,
    order: 2,
    title: { en: 'Copy Files (cp)', vi: 'Sao chép tập tin (cp)' },
    shortTitle: { en: 'Copy (cp)', vi: 'Sao chép (cp)' },
    commands: ['cp'],
    diagramKind: 'filesystem',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm2-02-s1',
        title: { en: 'Duplicate Without Removing the Original', vi: 'Nhân bản mà vẫn giữ bản gốc' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'Unlike `mv`, `cp source destination` creates an independent duplicate while leaving the original file untouched.',
          vi: 'Khác với `mv`, lệnh `cp nguồn đích` tạo một bản sao độc lập và giữ nguyên tập tin gốc.',
        },
      },
      {
        id: 'm2-02-s2',
        title: { en: 'Copy lion to lion_backup', vi: 'Sao chép lion sang lion_backup' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Make a backup copy of `lion` named `lion_backup` inside the current directory.',
          vi: 'Tạo một bản sao dự phòng của `lion` đặt tên là `lion_backup` ngay trong thư mục hiện tại.',
        },
        task: {
          prompt: { en: 'Copy `lion` to `lion_backup`.', vi: 'Sao chép `lion` thành `lion_backup`.' },
          suggestedCmd: 'cp lion lion_backup',
          hint: { en: 'Run `cp lion lion_backup`.', vi: 'Chạy `cp lion lion_backup`.' },
          validate: ({ result }) =>
            !result.error &&
            getNode(result.nextState.root, '/home/zoo/animals/lion') !== null &&
            getNode(result.nextState.root, '/home/zoo/animals/lion_backup')?.kind === 'file',
        },
      },
      {
        id: 'm2-02-s3',
        title: { en: 'Copy Into Another Folder', vi: 'Sao chép sang thư mục khác' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'When the destination is an existing folder (or `.`), `cp` keeps the original filename automatically. Copy `../schedule.txt` right into `.` (here).',
          vi: 'Khi đích là thư mục có sẵn (hoặc `.`), `cp` tự động giữ nguyên tên file. Hãy chép `../schedule.txt` vào `.` (ngay tại đây).',
        },
        task: {
          prompt: { en: 'Copy `../schedule.txt` into the current directory `.`.', vi: 'Sao chép `../schedule.txt` vào thư mục hiện tại `.`.' },
          suggestedCmd: 'cp ../schedule.txt .',
          hint: { en: 'Run `cp ../schedule.txt .`.', vi: 'Chạy `cp ../schedule.txt .`.' },
          validate: ({ result }) =>
            !result.error && getNode(result.nextState.root, '/home/zoo/animals/schedule.txt')?.kind === 'file',
        },
      },
      {
        id: 'm2-02-s4',
        title: { en: 'Directories Need -r Later', vi: 'Thư mục cần cờ -r' },
        badge: { en: 'TAKEAWAY', vi: 'LƯU Ý' },
        narrative: {
          en: 'Plain `cp` only copies files. In Module 4 you will unlock `cp -r` to clone entire directory trees recursively.',
          vi: '`cp` thông thường chỉ chép file đơn lẻ. Sang Module 4 bạn sẽ dùng `cp -r` để nhân bản cả cây thư mục.',
        },
      },
    ],
  },
  {
    id: 'm2-03-rm',
    moduleId: 2,
    order: 3,
    title: { en: 'Remove Files (rm)', vi: 'Xóa tập tin (rm)' },
    shortTitle: { en: 'Remove (rm)', vi: 'Xóa (rm)' },
    commands: ['rm'],
    diagramKind: 'filesystem',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm2-03-s1',
        title: { en: 'No Recycle Bin in Unix', vi: 'Không có Thùng rác trong Unix' },
        badge: { en: 'WARNING', vi: 'CẢNH BÁO' },
        narrative: {
          en: '`rm` (Remove) unlinks a file immediately and permanently. There is no graphical Trash bin or easy Undo button.',
          vi: 'Lệnh `rm` (Remove) xóa tập tin ngay lập tức và vĩnh viễn. Trong shell không có Thùng rác hay nút Hoàn tác.',
        },
        notice: {
          en: 'Good habit: run `ls` on a pattern before running `rm` on it!',
          vi: 'Thói quen vàng: luôn kiểm tra bằng `ls` trước khi truyền tên hay wildcard vào `rm`!',
        },
      },
      {
        id: 'm2-03-s2',
        title: { en: 'Remove a File Safely', vi: 'Xóa một file thử nghiệm' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Let’s remove `aardvark` from `/home/zoo/animals` and watch its isometric block fade from the enclosure tray.',
          vi: 'Hãy xóa tập tin `aardvark` khỏi `/home/zoo/animals` và quan sát khối isometric của nó biến mất khỏi khay.',
        },
        task: {
          prompt: { en: 'Delete the file `aardvark`.', vi: 'Xóa tập tin `aardvark`.' },
          suggestedCmd: 'rm aardvark',
          hint: { en: 'Run `rm aardvark`.', vi: 'Chạy `rm aardvark`.' },
          validate: ({ result }) =>
            !result.error && getNode(result.nextState.root, '/home/zoo/animals/aardvark') === null,
        },
      },
      {
        id: 'm2-03-s3',
        title: { en: 'Why rm Refuses Directories', vi: 'Vì sao rm từ chối thư mục' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'By design, plain `rm` protects you from wiping a whole folder by mistake. Run `rm temp_cage` to see Linux guard it.',
          vi: 'Theo thiết kế an toàn, `rm` thường sẽ từ chối xóa thư mục để tránh xóa nhầm cả kho dữ liệu. Thử chạy `rm temp_cage` để thấy cơ chế bảo vệ này.',
        },
        task: {
          prompt: { en: 'Attempt `rm temp_cage` to observe the directory safeguard.', vi: 'Thử chạy `rm temp_cage` để thấy cảnh báo bảo vệ thư mục.' },
          suggestedCmd: 'rm temp_cage',
          hint: { en: 'Run `rm temp_cage`.', vi: 'Chạy `rm temp_cage`.' },
          validate: ({ rawCommand, result }) =>
            result.error !== null && rawCommand.trim() === 'rm temp_cage',
        },
      },
      {
        id: 'm2-03-s4',
        title: { en: 'Next: Empty Folders with rmdir', vi: 'Tiếp theo: Xóa thư mục rỗng bằng rmdir' },
        badge: { en: 'TAKEAWAY', vi: 'TỔNG KẾT' },
        narrative: {
          en: 'To delete directories, Linux separates safe empty removal (`rmdir`) from recursive tree deletion (`rm -r`).',
          vi: 'Để xóa thư mục, Linux tách riêng lệnh an toàn cho thư mục rỗng (`rmdir`) với lệnh xóa cả cây (`rm -r`).',
        },
      },
    ],
  },
  {
    id: 'm2-04-rmdir',
    moduleId: 2,
    order: 4,
    title: { en: 'Remove Empty Directory (rmdir)', vi: 'Xóa thư mục rỗng (rmdir)' },
    shortTitle: { en: 'Remove Dir (rmdir)', vi: 'Xóa TM (rmdir)' },
    commands: ['rmdir'],
    diagramKind: 'filesystem',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm2-04-s1',
        title: { en: 'Safety First Directory Removal', vi: 'Xóa thư mục an toàn tuyệt đối' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: '`rmdir` refuses to delete any folder that still holds files or subfolders. That makes it the safest way to clean up empty cages.',
          vi: '`rmdir` kiên quyết từ chối nếu thư mục vẫn còn file hoặc thư mục con bên trong. Nhờ vậy đây là cách dọn thư mục trống an toàn nhất.',
        },
      },
      {
        id: 'm2-04-s2',
        title: { en: 'Test Guard on Non-Empty Folder', vi: 'Kiểm tra khi thư mục còn dữ liệu' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: '`primates` still holds `chimp` and `baboon`. Run `rmdir primates` to confirm Linux stops you with `Directory not empty`.',
          vi: '`primates` vẫn đang chứa `chimp` và `baboon`. Chạy `rmdir primates` để kiểm chứng Linux chặn lại với lỗi `Directory not empty`.',
        },
        task: {
          prompt: { en: 'Try `rmdir primates` on a populated directory.', vi: 'Thử chạy `rmdir primates` trên thư mục đang có dữ liệu.' },
          suggestedCmd: 'rmdir primates',
          hint: { en: 'Run `rmdir primates`.', vi: 'Chạy `rmdir primates`.' },
          validate: ({ result }) =>
            Boolean(result.error && result.error.includes('not empty')) &&
            getNode(result.nextState.root, '/home/zoo/animals/primates') !== null,
        },
      },
      {
        id: 'm2-04-s3',
        title: { en: 'Remove the Empty temp_cage', vi: 'Xóa thư mục rỗng temp_cage' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: '`temp_cage` has zero items inside. Run `rmdir temp_cage` to cleanly remove it.',
          vi: 'Thư mục `temp_cage` đang hoàn toàn trống rỗng. Chạy `rmdir temp_cage` để xóa gọn.',
        },
        task: {
          prompt: { en: 'Remove the empty `temp_cage` directory.', vi: 'Xóa thư mục rỗng `temp_cage`.' },
          suggestedCmd: 'rmdir temp_cage',
          hint: { en: 'Run `rmdir temp_cage`.', vi: 'Chạy `rmdir temp_cage`.' },
          validate: ({ result }) =>
            !result.error && getNode(result.nextState.root, '/home/zoo/animals/temp_cage') === null,
        },
      },
      {
        id: 'm2-04-s4',
        title: { en: 'Emptying Before rmdir', vi: 'Làm rỗng trước khi rmdir' },
        badge: { en: 'TAKEAWAY', vi: 'LƯU Ý' },
        narrative: {
          en: 'Hidden dotfiles like `.DS_Store` also count as non-empty! Check with `ls -a` whenever `rmdir` complains.',
          vi: 'Cả file ẩn như `.DS_Store` cũng khiến `rmdir` báo chưa rỗng! Hãy kiểm tra bằng `ls -a` khi gặp lỗi này.',
        },
      },
    ],
  },
  {
    id: 'm2-05-file-security',
    moduleId: 2,
    order: 5,
    title: { en: 'File Security Model', vi: 'Mô hình bảo mật tập tin' },
    shortTitle: { en: 'Security Model', vi: 'Bảo mật file' },
    commands: ['ls -l', 'rwx'],
    diagramKind: 'permissions',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm2-05-s1',
        title: { en: 'Three Audiences, Three Bits', vi: 'Ba đối tượng, ba quyền hạn' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'Every Linux file splits permissions into three triads: **Owner (`u`)**, **Group (`g`)**, and **Others (`o`)** — each granting **Read (`r`)**, **Write (`w`)**, and **Execute (`x`)**.',
          vi: 'Mỗi file Linux chia quyền thành 3 nhóm: **Chủ sở hữu (`u`)**, **Nhóm (`g`)**, và **Người khác (`o`)** — mỗi nhóm có 3 bit **Đọc (`r`)**, **Ghi (`w`)**, **Thực thi (`x`)**.',
        },
        visualFocus: { chmodTarget: '/home/zoo/animals/lion' },
      },
      {
        id: 'm2-05-s2',
        title: { en: 'Decoding Binary Weights: 4, 2, 1', vi: 'Giải mã trọng số 4, 2, 1' },
        badge: { en: 'OCTAL MATH', vi: 'SỐ BÁT PHÂN' },
        narrative: {
          en: 'Each bit has a numeric value: `r = 4`, `w = 2`, `x = 1`. Sum a triad to get one digit — e.g. `rwx` = `4+2+1` = `7`, `r-x` = `4+0+1` = `5`.',
          vi: 'Mỗi bit mang một giá trị: `r = 4`, `w = 2`, `x = 1`. Cộng lại thành một chữ số — ví dụ `rwx` = `4+2+1` = `7`, `r-x` = `4+0+1` = `5`.',
        },
        visualFocus: { chmodTarget: '/home/zoo/scripts/feed.sh' },
        notice: {
          en: 'Try clicking any cube in the 3×3 isometric permission grid — it runs a real `chmod` toggle!',
          vi: 'Hãy thử bấm vào từng khối lập phương trong ma trận 3×3 bên cạnh — nó sẽ chạy lệnh `chmod` thật!',
        },
      },
      {
        id: 'm2-05-s3',
        title: { en: 'Inspect File Modes with ls -l', vi: 'Xem chuỗi quyền bằng ls -l' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Run `ls -l lion` to examine the 10-character mode string (`-` for file, `d` for directory, followed by `u`, `g`, `o`).',
          vi: 'Chạy `ls -l lion` để đọc chuỗi quyền 10 ký tự (`-` là file, `d` là thư mục, tiếp theo là `u`, `g`, `o`).',
        },
        visualFocus: { chmodTarget: '/home/zoo/animals/lion' },
        task: {
          prompt: { en: 'Inspect the permissions of `lion` with `ls -l`.', vi: 'Xem quyền truy cập của `lion` bằng `ls -l`.' },
          suggestedCmd: 'ls -l lion',
          hint: { en: 'Run `ls -l lion`.', vi: 'Chạy `ls -l lion`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'ls' && result.output.includes('lion') && result.output.includes('-rw-'),
        },
      },
      {
        id: 'm2-05-s4',
        title: { en: 'Files vs Directories', vi: 'Ý nghĩa quyền trên Thư mục' },
        badge: { en: 'TAKEAWAY', vi: 'LƯU Ý' },
        narrative: {
          en: 'On a directory, `x` does not mean "run a program" — it grants permission to `cd` into and traverse that folder!',
          vi: 'Trên thư mục, bit `x` không phải để "chạy chương trình" — mà là quyền được `cd` bước vào và đi qua thư mục đó!',
        },
      },
    ],
  },
  {
    id: 'm2-06-chmod',
    moduleId: 2,
    order: 6,
    title: { en: 'Change Permissions (chmod)', vi: 'Thay đổi phân quyền (chmod)' },
    shortTitle: { en: 'Chmod', vi: 'Phân quyền (chmod)' },
    commands: ['chmod'],
    diagramKind: 'permissions',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm2-06-s1',
        title: { en: 'Two Notations: Octal & Symbolic', vi: 'Hai cách viết: Số bát phân & Ký hiệu' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: '`chmod` accepts either 3 octal digits (`chmod 750 lion`) to set all 9 bits at once, or symbolic modifiers (`chmod u+x lion`) to flip specific bits.',
          vi: '`chmod` nhận 3 chữ số bát phân (`chmod 750 lion`) để đặt toàn bộ 9 bit cùng lúc, hoặc ký hiệu (`chmod u+x lion`) để bật/tắt từng bit.',
        },
        visualFocus: { chmodTarget: '/home/zoo/animals/lion' },
      },
      {
        id: 'm2-06-s2',
        title: { en: 'Lock Down With Octal 750', vi: 'Đặt quyền 750 bằng số bát phân' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Set `lion` to `750` (`rwxr-x---`): full access for you (`7`), read+execute for `keepers` (`5`), zero access for others (`0`).',
          vi: 'Đặt quyền cho `lion` thành `750` (`rwxr-x---`): chủ sở hữu toàn quyền (`7`), nhóm đọc+chạy (`5`), người ngoài bị khóa hoàn toàn (`0`).',
        },
        visualFocus: { chmodTarget: '/home/zoo/animals/lion' },
        task: {
          prompt: { en: 'Set `lion` permissions to octal `750`.', vi: 'Đặt quyền của `lion` thành mã bát phân `750`.' },
          suggestedCmd: 'chmod 750 lion',
          hint: { en: 'Run `chmod 750 lion`.', vi: 'Chạy `chmod 750 lion`.' },
          validate: ({ result }) => {
            const node = getNode(result.nextState.root, '/home/zoo/animals/lion');
            return !result.error && node !== null && formatOctal(node.mode) === '750';
          },
        },
      },
      {
        id: 'm2-06-s3',
        title: { en: 'Symbolic Tweak: Remove Owner x', vi: 'Chỉnh bằng ký hiệu: Bỏ quyền x' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: '`lion` is a text card, not a script. Remove the execute bit from everyone using `chmod a-x lion` and watch the 3×3 cubes drop!',
          vi: '`lion` là file ghi chú chứ không phải script. Hãy gỡ bit `x` của mọi nhóm bằng `chmod a-x lion` và xem các khối `x` hạ xuống!',
        },
        visualFocus: { chmodTarget: '/home/zoo/animals/lion' },
        task: {
          prompt: { en: 'Remove execute permission from all groups on `lion`.', vi: 'Gỡ quyền thực thi (`x`) khỏi mọi nhóm trên `lion`.' },
          suggestedCmd: 'chmod a-x lion',
          hint: { en: 'Run `chmod a-x lion` (results in `640`).', vi: 'Chạy `chmod a-x lion` (kết quả là `640`).' },
          validate: ({ result }) => {
            const node = getNode(result.nextState.root, '/home/zoo/animals/lion');
            return !result.error && node !== null && (node.mode & 0o111) === 0;
          },
        },
      },
      {
        id: 'm2-06-s4',
        title: { en: 'Common Recipes', vi: 'Các công thức phổ biến' },
        badge: { en: 'RECAP', vi: 'TỔNG KẾT' },
        narrative: {
          en: 'Memorize three defaults: `644` for public text files, `600` for private secrets, and `755` for scripts and directories.',
          vi: 'Hãy nhớ 3 mức kinh điển: `644` cho file đọc công khai, `600` cho khóa bí mật cá nhân, và `755` cho script hoặc thư mục.',
        },
      },
    ],
  },
  {
    id: 'm2-07-wildcards',
    moduleId: 2,
    order: 7,
    title: { en: 'Wildcards (* and ?)', vi: 'Ký tự đại diện (* và ?)' },
    shortTitle: { en: 'Wildcards', vi: 'Đại diện (* ?)' },
    commands: ['*', '?'],
    diagramKind: 'filesystem',
    scenario: 'animals-dir',
    steps: [
      {
        id: 'm2-07-s1',
        title: { en: 'The Shell Expands Before Commands Run', vi: 'Shell bung mẫu trước khi chạy lệnh' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'Wildcards let one short pattern match dozens of filenames at once. `*` matches **zero or more** characters; `?` matches **exactly one** character.',
          vi: 'Ký tự đại diện giúp một mẫu ngắn khớp hàng loạt tên file cùng lúc. `*` khớp **0 hoặc nhiều** ký tự; `?` khớp **đúng 1** ký tự.',
        },
      },
      {
        id: 'm2-07-s2',
        title: { en: 'Match Everything Starting With c', vi: 'Khớp mọi tên bắt đầu bằng c' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Run `ls c*` to highlight every animal and enclosure in `/home/zoo/animals` starting with `c` in blush coral.',
          vi: 'Chạy `ls c*` để tô sáng mọi con vật và chuồng trong `/home/zoo/animals` bắt đầu bằng chữ `c`.',
        },
        task: {
          prompt: { en: 'List all entries starting with `c` using `*`.', vi: 'Liệt kê mọi mục bắt đầu bằng `c` dùng dấu `*`.' },
          suggestedCmd: 'ls c*',
          hint: { en: 'Run `ls c*`.', vi: 'Chạy `ls c*`.' },
          validate: ({ rawCommand, result }) =>
            !result.error &&
            rawCommand.includes('*') &&
            (result.action.matchedPaths?.length ?? 0) >= 2,
        },
      },
      {
        id: 'm2-07-s3',
        title: { en: 'Exact-Length Match With ?', vi: 'Khớp đúng độ dài bằng ?' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Each `?` stands for one single letter. Run `ls ???` to match ONLY 3-letter names (`cat` and `dog`) while skipping `lion` and `cats`.',
          vi: 'Mỗi dấu `?` đại diện cho đúng 1 chữ cái. Chạy `ls ???` để lọc CHỈ các tên dài đúng 3 ký tự (`cat`, `dog`) và bỏ qua `lion`, `cats`.',
        },
        task: {
          prompt: { en: 'Match strictly 3-character names using `???`.', vi: 'Tìm đúng các tên dài 3 ký tự bằng `???`.' },
          suggestedCmd: 'ls ???',
          hint: { en: 'Run `ls ???`.', vi: 'Chạy `ls ???`.' },
          validate: ({ rawCommand, result }) =>
            !result.error &&
            rawCommand.includes('???') &&
            result.output.includes('cat') &&
            result.output.includes('dog') &&
            !result.output.includes('lion'),
        },
      },
      {
        id: 'm2-07-s4',
        title: { en: 'Golden Rule Before rm *', vi: 'Nguyên tắc vàng trước rm *' },
        badge: { en: 'TAKEAWAY', vi: 'LƯU Ý' },
        narrative: {
          en: 'Always test a wildcard with `ls <pattern>` first. Running `rm *` by typo deletes every single file in the folder instantly!',
          vi: 'Luôn kiểm tra mẫu bằng `ls <mẫu>` trước. Gõ nhầm `rm *` sẽ thổi bay sạch mọi file trong thư mục tức thì!',
        },
      },
    ],
  },
  {
    id: 'm2-08-groups',
    moduleId: 2,
    order: 8,
    title: { en: 'Group Memberships (groups)', vi: 'Thành viên nhóm (groups)' },
    shortTitle: { en: 'Groups', vi: 'Nhóm (groups)' },
    commands: ['groups'],
    diagramKind: 'pager',
    scenario: 'home-root',
    steps: [
      {
        id: 'm2-08-s1',
        title: { en: 'Why Groups Matter', vi: 'Vì sao cần Nhóm người dùng' },
        badge: { en: 'CONCEPT', vi: 'KHÁI NIỆM' },
        narrative: {
          en: 'Sharing files with teammates without opening them to the entire world relies on Linux **groups** — the middle triad (`g`) in `ls -l`.',
          vi: 'Chia sẻ file cho đồng đội mà không mở toang cho người ngoài dựa vào **groups** — bộ 3 bit ở giữa (`g`) trong `ls -l`.',
        },
      },
      {
        id: 'm2-08-s2',
        title: { en: 'Check Your Own Groups', vi: 'Kiểm tra các nhóm của chính mình' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Run `groups` to see every team (`keepers`, `staff`, `animals`) that your `zoo` account belongs to.',
          vi: 'Chạy `groups` để xem tất cả các nhóm (`keepers`, `staff`, `animals`) mà tài khoản `zoo` đang tham gia.',
        },
        task: {
          prompt: { en: 'Print your current group memberships.', vi: 'In danh sách nhóm của tài khoản hiện tại.' },
          suggestedCmd: 'groups',
          hint: { en: 'Run `groups`.', vi: 'Chạy `groups`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'groups' && result.output.includes('keepers'),
        },
      },
      {
        id: 'm2-08-s3',
        title: { en: 'Inspect Another Colleague', vi: 'Kiểm tra nhóm của đồng nghiệp' },
        badge: { en: 'TRY IT', vi: 'THỰC HÀNH' },
        narrative: {
          en: 'Pass a username to `groups` to inspect whether you share a group with them. Check `vet` now!',
          vi: 'Truyền tên người dùng vào `groups` để xem bạn có chung nhóm với họ không. Thử kiểm tra tài khoản `vet`!',
        },
        task: {
          prompt: { en: 'Check which groups `vet` belongs to.', vi: 'Xem các nhóm của người dùng `vet`.' },
          suggestedCmd: 'groups vet',
          hint: { en: 'Run `groups vet`.', vi: 'Chạy `groups vet`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'groups' && result.output.includes('medical'),
        },
      },
      {
        id: 'm2-08-s4',
        title: { en: 'Module 2 Complete!', vi: 'Hoàn thành Module 2!' },
        badge: { en: 'RECAP', vi: 'TỔNG KẾT' },
        narrative: {
          en: 'Because both `zoo` and `vet` share the `keepers` group, group-readable (`r--`) files stay accessible between them while staying private from outsiders.',
          vi: 'Vì cả `zoo` và `vet` đều thuộc nhóm `keepers`, các file mở quyền nhóm (`r--`) sẽ chia sẻ được cho nhau mà vẫn an toàn trước người ngoài.',
        },
      },
    ],
  },
];

export const QUIZ_2: QuizDef = {
  id: 'quiz-2',
  moduleId: 2,
  title: { en: 'Quiz 2: Files, Permissions & Wildcards', vi: 'Kiểm tra 2: Phân quyền & Ký tự đại diện' },
  description: {
    en: 'Verify your mastery of pathnames, copy/delete safety, chmod math, and shell wildcards.',
    vi: 'Kiểm tra kiến thức về đường dẫn, sao chép/xóa an toàn, tính mã chmod và wildcard.',
  },
  questions: [
    {
      id: 'q2-1',
      kind: 'input',
      prompt: {
        en: 'Which command copies `bear` to `bear_copy`?',
        vi: 'Lệnh nào sao chép tập tin `bear` thành `bear_copy`?',
      },
      acceptedPatterns: ['^cp\\s+bear\\s+bear_copy$'],
      exampleAnswer: 'cp bear bear_copy',
      explanation: {
        en: '`cp source dest` creates a duplicate without removing the original.',
        vi: '`cp nguồn đích` tạo bản sao mới mà vẫn giữ nguyên tập tin gốc.',
      },
    },
    {
      id: 'q2-2',
      kind: 'input',
      prompt: {
        en: 'Which command safely removes an EMPTY directory named `temp_cage`?',
        vi: 'Lệnh nào xóa an toàn một thư mục RỖNG tên là `temp_cage`?',
      },
      acceptedPatterns: ['^rmdir\\s+temp_cage$'],
      exampleAnswer: 'rmdir temp_cage',
      explanation: {
        en: '`rmdir` refuses to remove populated folders, preventing accidental data loss.',
        vi: '`rmdir` từ chối xóa nếu bên trong còn dữ liệu, giúp tránh xóa nhầm.',
      },
    },
    {
      id: 'q2-3',
      kind: 'choice',
      prompt: {
        en: 'What permission string corresponds to `chmod 750`?',
        vi: 'Mã `chmod 750` tương ứng với chuỗi quyền nào sau đây?',
      },
      options: [
        { en: '-rwxr-x---', vi: '-rwxr-x---' },
        { en: '-rwxrw-r--', vi: '-rwxrw-r--' },
        { en: '-rw-r-xr--', vi: '-rw-r-xr--' },
      ],
      correctIndex: 0,
      explanation: {
        en: '7 = 4+2+1 (`rwx`), 5 = 4+1 (`r-x`), 0 = `---`.',
        vi: '7 = 4+2+1 (`rwx`), 5 = 4+1 (`r-x`), 0 = `---`.',
      },
    },
    {
      id: 'q2-4',
      kind: 'input',
      prompt: {
        en: 'Which command lists all files in the current directory that are exactly 3 characters long?',
        vi: 'Lệnh nào liệt kê mọi file trong thư mục hiện tại có tên dài ĐÚNG 3 ký tự?',
      },
      acceptedPatterns: ['^ls\\s+\\?\\?\\?$'],
      exampleAnswer: 'ls ???',
      explanation: {
        en: 'Each `?` matches exactly one single character.',
        vi: 'Mỗi dấu `?` khớp chính xác một ký tự.',
      },
    },
    {
      id: 'q2-5',
      kind: 'input',
      prompt: {
        en: 'Which command lists which groups user `ranger` belongs to?',
        vi: 'Lệnh nào kiểm tra tài khoản `ranger` thuộc các nhóm nào?',
      },
      acceptedPatterns: ['^groups\\s+ranger$'],
      exampleAnswer: 'groups ranger',
      explanation: {
        en: '`groups <username>` displays all group names assigned to that account.',
        vi: '`groups <tên_user>` in ra danh sách các nhóm của người dùng đó.',
      },
    },
  ],
};
