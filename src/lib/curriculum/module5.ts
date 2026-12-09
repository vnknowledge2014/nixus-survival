import type { LessonDef, QuizDef } from './types';

export const MODULE_5_LESSONS: LessonDef[] = [
  {
    id: 'm5-00a-what-is-nix',
    moduleId: 5,
    order: 1,
    title: { en: 'What Is Nix? 3 Meanings & Declarative Thinking', vi: 'Nix là gì? 3 Tầng nghĩa & Tư duy Khai báo' },
    shortTitle: { en: 'What Is Nix?', vi: 'Nix là gì?' },
    commands: ['cat', 'nix --version', 'nix eval'],
    diagramKind: 'nix-store',
    scenario: 'nix-intro-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Before learning Nix commands or symlinks, anchor the big picture: **what is Nix**, why is it also a **configuration programming language**, and what problem does it solve compared to `apt` or Docker?',
        vi: 'Trước khi học symlink hay các lệnh Nix, hãy nắm bức tranh gốc: **Nix là gì**, vì sao nó là **ngôn ngữ lập trình cấu hình**, và nó giải quyết bài toán gì mà `apt` hay Docker truyền thống vấp phải?',
      },
      realWorldWhy: {
        en: 'Separating the 3 meanings of "Nix" (Language · Package Manager · Nixpkgs/NixOS) eliminates 90% of beginner confusion.',
        vi: 'Phân tách rạch ròi 3 tầng nghĩa của chữ "Nix" (Ngôn ngữ · Trình quản lý gói · Kho Nixpkgs/HĐH NixOS) giúp người mới không còn bị choáng ngợp.',
      },
      concepts: ['Nix Language (DSL)', 'Declarative vs Imperative', 'Package Manager', 'Nixpkgs & NixOS'],
    },
    steps: [
      {
        id: 'm5-00a-s1',
        title: { en: '3 Meanings of the Word "Nix"', vi: '3 Tầng nghĩa của chữ "Nix"' },
        badge: { en: 'Big Picture', vi: 'Tổng quan' },
        narrative: {
          en: 'When people say **"Nix"**, they mean 3 distinct layers working together: **(1) Nix the Language** (a pure, lazy config programming language), **(2) Nix the Package Manager & Builder** (evaluates Nix code into sandboxed builds in `/nix/store`), and **(3) Nixpkgs & NixOS** (a repo of 100,000+ recipes and an entire Linux OS configured by Nix code).',
          vi: 'Chữ **"Nix"** thực chất gộp **3 lớp riêng biệt**: **(1) Ngôn ngữ Nix** (ngôn ngữ lập trình cấu hình thuần khiết), **(2) Trình quản lý gói & bộ build Nix** (biên dịch code Nix trong sandbox thành thư mục `/nix/store`), và **(3) Kho Nixpkgs & HĐH NixOS** (hơn 100.000 gói và cả một distro Linux cấu hình hoàn toàn bằng code Nix).',
        },
        notice: {
          en: 'Unlike YAML or JSON, Nix is a **programming language**: you can write variables, functions, conditions, and imports directly inside your config.',
          vi: 'Khác YAML hay JSON tĩnh, Nix là một **ngôn ngữ lập trình cấu hình**: bạn viết được biến, hàm, điều kiện và import ngay trong file config.',
        },
        codeWalkthrough: {
          title: { en: 'Imperative Shell Script vs Declarative Nix Config', vi: 'Kịch bản Mệnh lệnh (Imperative) vs Khai báo (Declarative)' },
          language: 'nix',
          filename: '~/sample-config.nix',
          lines: [
            { line: '# Bash/apt (Imperative): step-by-step recipe — state drifts over time', note: { en: 'Running `apt install` + editing `/etc` depends on prior history of the machine.', vi: 'Chạy `apt install` + sửa tay `/etc` phụ thuộc lịch sử máy trước đó (dễ trôi cấu hình).' } },
            { line: '{', note: { en: 'Opens a pure Nix configuration attribute set (like an immutable object).', vi: 'Mở một attribute set Nix thuần (giống object bất biến mô tả cấu hình).' } },
            { line: '  hostname = "zoo-web";', note: { en: 'Declares desired final hostname as pure data.', vi: 'Khai báo tên máy mong muốn ở trạng thái cuối.' }, highlight: true },
            { line: '  enable = true;', note: { en: 'Toggles feature declaratively instead of manually enabling/disabling services.', vi: 'Bật/tắt tính năng bằng giá trị logic thay vì chạy chuỗi lệnh bật/tắt dịch vụ.' } },
            { line: '  ports = [ 80 443 ];', note: { en: 'Space-separated list (no commas!) specifying open ports.', vi: 'Danh sách cách nhau bằng dấu cách (không dấu phẩy!) khai báo các cổng mở.' } },
            { line: '}', note: { en: 'Nix diffs desired config vs `/nix/store` and produces reproducible generations.', vi: 'Nix đối chiếu cấu hình này để dựng ra môi trường giống hệt nhau trên mọi máy.' } },
          ],
        },
      },
      {
        id: 'm5-00a-s2',
        title: { en: 'Imperative vs Declarative Thinking', vi: 'Tư duy Mệnh lệnh vs Khai báo' },
        badge: { en: 'Mental Model', vi: 'Tư duy gốc' },
        narrative: {
          en: 'Traditional tools (`apt`, `brew`, Ansible scripts) are **imperative**: they run mutations one after another. Nix is **declarative**: you write *what* the system should look like in `.nix` files, and Nix builds an isolated result.',
          vi: 'Công cụ truyền thống (`apt`, `brew`, script Bash) mang tính **mệnh lệnh** (làm từng bước lên OS đang chạy). Nix mang tính **khai báo**: bạn mô tả *trạng thái cuối cùng* bằng file `.nix`, phần dựng môi trường do Nix tự động bảo đảm.',
        },
        task: {
          prompt: { en: 'Read the comparison note with `cat imperative-vs-declarative.txt`.', vi: 'Đọc bảng đối chiếu tư duy bằng `cat imperative-vs-declarative.txt`.' },
          suggestedCmd: 'cat imperative-vs-declarative.txt',
          hint: { en: 'Run `cat imperative-vs-declarative.txt`.', vi: 'Chạy `cat imperative-vs-declarative.txt`.' },
          validate: ({ result }) => !result.error && result.output.includes('DECLARATIVE'),
        },
      },
      {
        id: 'm5-00a-s3',
        title: { en: 'Where Nix Runs (Not Just NixOS!)', vi: 'Nix chạy ở đâu? (Không chỉ NixOS!)' },
        badge: { en: 'Cross-Platform', vi: 'Đa nền tảng' },
        narrative: {
          en: 'You **do not** need to wipe your OS to use Nix. The Nix package manager installs cleanly on Ubuntu, Arch, Fedora, WSL2, and macOS (Determinate Nix + `nix-darwin`) without breaking host tools. NixOS is simply a Linux distro built entirely from Nix.',
          vi: 'Bạn **không cần cài lại máy sang NixOS** mới dùng được Nix. Trình quản lý gói Nix chạy trực tiếp trên Ubuntu, Arch, Fedora, WSL2 và macOS mà không đụng chạm gói sẵn có. NixOS chỉ là bước xa hơn: một distro Linux dựng hoàn toàn bằng Nix.',
        },
        task: {
          prompt: { en: 'Check the installed Nix CLI version with `nix --version`.', vi: 'Kiểm tra phiên bản trình quản lý gói Nix bằng `nix --version`.' },
          suggestedCmd: 'nix --version',
          hint: { en: 'Run `nix --version`.', vi: 'Chạy `nix --version`.' },
          validate: ({ result }) => !result.error && result.output.includes('Nix'),
        },
      },
      {
        id: 'm5-00a-s4',
        title: { en: 'Run Your First Real Nix Expression', vi: 'Chạy biểu thức Cấu hình Nix Thật đầu tiên' },
        badge: { en: 'Rust WASM', vi: 'Rust WASM' },
        narrative: {
          en: 'Try editing and running a real Nix configuration object below using our embedded **Rust WASM Nix evaluator**, then evaluate one in the CLI terminal as well.',
          vi: 'Hãy thử sửa và bấm chạy ngay biểu thức cấu hình Nix thật bằng bộ thông dịch **Rust WASM** bên dưới, rồi chạy kiểm chứng lại trên terminal.',
        },
        nixEvalExercise: {
          label: { en: 'First Declarative Nix Config', vi: 'Cấu hình Nix Khai báo Đầu tiên' },
          initialCode: `{
  hostname = "zoo-web";
  enable = true;
  ports = [ 80 443 ];
}`,
          expectedContains: 'hostname = "zoo-web";',
        },
        task: {
          prompt: {
            en: `Evaluate a config attrset via \`nix eval --expr '{ hostname = "zoo-web"; enable = true; }'\`.`,
            vi: `Đánh giá một cấu hình attrset bằng \`nix eval --expr '{ hostname = "zoo-web"; enable = true; }'\`.`,
          },
          suggestedCmd: `nix eval --expr '{ hostname = "zoo-web"; enable = true; }'`,
          hint: { en: `Run \`nix eval --expr '{ hostname = "zoo-web"; enable = true; }'\`.`, vi: `Chạy \`nix eval --expr '{ hostname = "zoo-web"; enable = true; }'\`.` },
          validate: ({ result }) => !result.error && result.output.includes('zoo-web'),
        },
      },
    ],
  },
  {
    id: 'm5-00-linux-nix-bridge',
    moduleId: 5,
    order: 2,
    title: { en: 'Linux-to-Nix Bridge (Symlinks, $PATH & Git)', vi: 'Cầu nối Linux → Nix (Symlink, $PATH & Git)' },
    shortTitle: { en: 'Nix Bridge', vi: 'Cầu nối Nix' },
    commands: ['ln -s', 'readlink', 'which', 'git add'],
    diagramKind: 'nix-store',
    scenario: 'nix-bridge-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Now that you understand the 3 layers of Nix, bridge your Linux fundamentals (`$PATH`, files) into the two Linux mechanics Nix leans on heavily: symbolic links and Git.',
        vi: 'Sau khi nắm 3 tầng nghĩa của Nix, hãy nối kiến thức Linux sẵn có sang hai cơ chế Nix dùng liên tục: symlink (`ln -s`) và Git.',
      },
      realWorldWhy: {
        en: 'Ninety percent of early Nix frustration comes from missing symlinks, unexpected `$PATH` shadowing, or Git ignoring untracked `.nix` files.',
        vi: '90% lỗi nhập môn Nix xuất phát từ việc chưa hiểu symlink, `$PATH` bị đè hoặc Git bỏ qua file `.nix` chưa track.',
      },
      concepts: ['ln -s', 'readlink -f', '$PATH', 'git add'],
    },
    steps: [
      {
        id: 'm5-00-s1',
        title: { en: 'The Missing Bridge After Linux Basics', vi: '5 mảnh ghép còn thiếu sau Linux cơ bản' },
        badge: { en: 'Bridge', vi: 'Cầu nối' },
        narrative: {
          en: 'Linux Survival teaches files, permissions, and pipes. Nix adds **symbolic links** (`ln -s`), `$PATH` order (`which`), daemon permissions, and **Git tracking**. Master these first to avoid common errors.',
          vi: 'Các bài Linux cơ bản dạy file, phân quyền và pipe. Nix dùng thêm **symlink** (`ln -s`), thứ tự `$PATH` (`which`) và **Git**. Hãy nắm 3 khái niệm này trước.',
        },
        notice: {
          en: '`~/.nix-profile` and `/run/current-system` are symlink chains. Each chain points into a read-only `store path` in `/nix/store`.',
          vi: '`~/.nix-profile` và `/run/current-system` đều là chuỗi symlink. Mỗi chuỗi trỏ tới một `store path` chỉ-đọc trong `/nix/store`.',
        },
      },
      {
        id: 'm5-00-s2',
        title: { en: 'Create & Trace a Symlink', vi: 'Tạo và truy vết một Symlink' },
        badge: { en: 'Symlinks', vi: 'Symlink' },
        narrative: {
          en: 'A symlink points to another file or directory. Trace `/home/zoo/.nix-profile` with `readlink -f` to find the active generation.',
          vi: 'Symlink trỏ từ đường dẫn này sang đường dẫn khác. Hãy chạy `readlink -f` trên `/home/zoo/.nix-profile` để xem generation đang chạy.',
        },
        task: {
          prompt: { en: 'Resolve the real target path of `/home/zoo/.nix-profile`.', vi: 'Tìm đường dẫn thật phía sau symlink `/home/zoo/.nix-profile`.' },
          suggestedCmd: 'readlink -f ~/.nix-profile',
          hint: { en: 'Run `readlink -f ~/.nix-profile`.', vi: 'Chạy `readlink -f ~/.nix-profile`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'readlink' && result.output.includes('profile-'),
        },
      },
      {
        id: 'm5-00-s3',
        title: { en: 'Check $PATH Priority with which', vi: 'Kiểm tra thứ tự $PATH bằng which' },
        badge: { en: '$PATH', vi: '$PATH' },
        narrative: {
          en: 'When Nix activates a shell or profile, it prepends `/nix/store/.../bin` to `$PATH`. Inspect which `git` binary your shell runs first.',
          vi: 'Khi mở shell Nix, hệ thống chèn `/nix/store/.../bin` lên đầu `$PATH`. Hãy kiểm tra shell đang gọi file `git` ở đâu.',
        },
        task: {
          prompt: { en: 'Find the active `git` binary path with `which git`.', vi: 'Kiểm tra đường dẫn thực thi của `git` bằng `which git`.' },
          suggestedCmd: 'which git',
          hint: { en: 'Run `which git`.', vi: 'Chạy `which git`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'which' && result.output.includes('/nix/store/'),
        },
      },
      {
        id: 'm5-00-s4',
        title: { en: 'Avoid the #1 Flakes Pitfall (git add)', vi: 'Tránh bẫy số 1 của Flakes (git add)' },
        badge: { en: 'Git trap', vi: 'Bẫy Git' },
        narrative: {
          en: 'Inside a Git repository, Nix Flakes ignore untracked files to keep builds deterministic. Run `git status` to see `extra.nix`, then stage it with `git add extra.nix`.',
          vi: 'Trong repo Git, Nix Flakes bỏ qua file chưa theo dõi (untracked) để bảo đảm build thuần khiết. Hãy thêm `extra.nix` vào Git bằng `git add`.',
        },
        codeWalkthrough: {
          title: { en: 'Minimal flake.nix inside a Git repo', vi: 'File flake.nix tối giản trong repo Git' },
          language: 'nix',
          filename: '~/project/flake.nix',
          lines: [
            { line: '{', note: { en: 'Top-level attribute set describing the flake.', vi: 'Attribute set cấp cao nhất mô tả Flake.' } },
            { line: '  description = "Bridge practice repo";', note: { en: 'Human-readable summary shown by `nix flake metadata`.', vi: 'Mô tả ngắn hiển thị khi chạy `nix flake metadata`.' } },
            { line: '  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-24.11";', note: { en: 'Pins the upstream Nixpkgs channel branch.', vi: 'Khai báo nhánh nguồn Nixpkgs dùng để tải gói.' } },
            { line: '  outputs = { self, nixpkgs }: { };', note: { en: 'Only Git-tracked files (`git add`) exist inside `self`.', vi: 'Chỉ file đã được `git add` mới xuất hiện trong `self`.' }, highlight: true },
            { line: '}', note: { en: 'Closing brace of the flake attribute set.', vi: 'Dấu đóng attribute set của Flake.' } },
          ],
        },
        task: {
          prompt: { en: 'Stage `extra.nix` with `git add extra.nix` so Flakes read it.', vi: 'Chạy `git add extra.nix` để Flakes đọc được file này.' },
          suggestedCmd: 'git add extra.nix',
          hint: { en: 'Run `git add extra.nix`.', vi: 'Chạy `git add extra.nix`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'git' &&
            !(result.nextState.nix?.gitUntracked?.includes('extra.nix') ?? false),
        },
      },
    ],
  },
  {
    id: 'm5-01-nix-store',
    moduleId: 5,
    order: 3,
    title: { en: 'The Immutable /nix/store', vi: 'Kho bất biến /nix/store & Hash' },
    shortTitle: { en: '/nix/store', vi: 'Kho /nix/store' },
    commands: ['nix path-info', 'nix-store'],
    diagramKind: 'nix-store',
    scenario: 'nix-store-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Earlier you traced `~/.nix-profile` with `readlink -f`. Those symlinks ultimately resolve into `/nix/store`.',
        vi: 'Ở bài trước bạn đã truy vết `~/.nix-profile` bằng `readlink -f`. Chuỗi symlink đó cuối cùng đều trỏ vào `/nix/store`.',
      },
      realWorldWhy: {
        en: 'Content-hashed store paths eliminate "dependency hell" so multiple versions of libraries and runtimes coexist side by side.',
        vi: 'Đường dẫn gắn mã hash giúp chấm dứt xung đột thư viện, cho phép nhiều phiên bản cùng chạy song song an toàn.',
      },
      concepts: ['/nix/store', 'input-hash', 'nix path-info', 'closure'],
    },
    steps: [
      {
        id: 'm5-01-s1',
        title: { en: 'Why Traditional /usr/bin Conflicts', vi: 'Vì sao /usr/bin truyền thống dễ xung đột' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'Upgrading one library in `/usr/lib` can break another package expecting an older version. Nix gives every package build its own read-only `store path` inside `/nix/store`.',
          vi: 'Nâng cấp thư viện dùng chung trong `/usr/lib` dễ làm hỏng phần mềm cần bản cũ. Nix cấp cho mỗi bản build một `store path` chỉ-đọc riêng trong `/nix/store`.',
        },
        notice: {
          en: 'Each `store path` starts with a 32-character hash computed from its source, compiler flags, and dependencies.',
          vi: 'Mỗi `store path` bắt đầu bằng mã hash 32 ký tự tính từ mã nguồn, cờ biên dịch và mọi phụ thuộc.',
        },
      },
      {
        id: 'm5-01-s2',
        title: { en: 'Inspect a Store Path', vi: 'Kiểm tra một đường dẫn Store' },
        badge: { en: 'Practice', vi: 'Thực hành' },
        narrative: {
          en: 'Different dependency hashes generate distinct paths. Multiple Python or OpenSSL versions run side-by-side without overwriting each other.',
          vi: 'Hash khác nhau tạo ra đường dẫn khác nhau. Nhiều phiên bản Python hoặc OpenSSL chạy song song không ghi đè nhau.',
        },
        task: {
          prompt: { en: 'Query store metadata for `nixpkgs#hello` with `nix path-info`.', vi: 'Xem thông tin `store path` của `nixpkgs#hello` bằng `nix path-info`.' },
          suggestedCmd: 'nix path-info nixpkgs#hello',
          hint: { en: 'Run `nix path-info nixpkgs#hello`.', vi: 'Chạy `nix path-info nixpkgs#hello`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'nix-store' &&
            result.output.includes('/nix/store/') &&
            result.output.includes('hello'),
        },
      },
      {
        id: 'm5-01-s3',
        title: { en: 'Trace Dependency Closures', vi: 'Truy vết cây phụ thuộc Closure' },
        badge: { en: 'Graph', vi: 'Đồ thị' },
        narrative: {
          en: 'A **closure** is one `store path` plus all runtime store paths it references, such as `glibc` and `bash`. Nix copies full closures between machines without missing libraries.',
          vi: '**Closure** gồm một `store path` và toàn bộ các đường dẫn phụ thuộc khi chạy như `glibc`, `bash`. Nix sao chép cả closure giữa các máy nên không bao giờ thiếu thư viện.',
        },
        task: {
          prompt: { en: 'Print the `closure` dependency tree of `git` with `nix-store -q --tree`.', vi: 'In cây `closure` của `git` bằng `nix-store -q --tree`.' },
          suggestedCmd: 'nix-store -q --tree git',
          hint: { en: 'Run `nix-store -q --tree git`.', vi: 'Chạy `nix-store -q --tree git`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'nix-store' &&
            result.output.includes('glibc'),
        },
      },
    ],
  },
  {
    id: 'm5-02-nix-shell-run',
    moduleId: 5,
    order: 4,
    title: { en: 'Ephemeral Apps (nix shell & run)', vi: 'Chạy gói tức thì (nix shell & run)' },
    shortTitle: { en: 'nix shell / run', vi: 'Shell tạm (nix)' },
    commands: ['nix shell', 'nix run', 'nix-shell'],
    diagramKind: 'nix-store',
    scenario: 'nix-store-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Now that you see how `/nix/store` isolates every package by hash, you can borrow tools temporarily without installing them globally.',
        vi: 'Sau khi hiểu `/nix/store` tách biệt mọi gói theo mã hash, bạn có thể mượn công cụ dùng tạm mà không làm bẩn máy.',
      },
      realWorldWhy: {
        en: 'Run CLIs like `jq`, `cowsay`, or database clients once in CI or on production hosts without leaving stray binaries behind.',
        vi: 'Chạy nhanh `jq`, `cowsay` hay công cụ kiểm tra trên server/CI mà không cần cài vĩnh viễn.',
      },
      concepts: ['nix run', 'nix shell', 'nix-shell -p', 'ephemeral $PATH'],
    },
    steps: [
      {
        id: 'm5-02-s1',
        title: { en: 'Borrow Tools Without Polluting OS', vi: 'Dùng thử tool không làm bẩn hệ thống' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'Do not pollute global system packages for a one-time tool. Use `nix run` to execute any package directly from `/nix/store`.',
          vi: 'Không cần cài vĩnh viễn công cụ chỉ dùng một lần. Hãy dùng `nix run` để chạy trực tiếp ứng dụng từ `/nix/store`.',
        },
        notice: {
          en: 'When you exit an ephemeral shell, Nix removes temporary packages from your active `$PATH`.',
          vi: 'Khi bạn thoát shell tạm, Nix giữ nguyên `$PATH` toàn cục sạch như ban đầu.',
        },
      },
      {
        id: 'm5-02-s2',
        title: { en: 'One-Shot Execution with nix run', vi: 'Chạy một lần bằng nix run' },
        badge: { en: 'Practice', vi: 'Thực hành' },
        narrative: {
          en: 'Run `cowsay` directly from `nixpkgs` without adding it to your profile.',
          vi: 'Chạy `cowsay` từ `nixpkgs` mà không thêm gói này vào profile cá nhân.',
        },
        task: {
          prompt: { en: 'Run `nixpkgs#cowsay` once with `nix run`.', vi: 'Chạy `nixpkgs#cowsay` một lần bằng `nix run`.' },
          suggestedCmd: 'nix run nixpkgs#cowsay',
          hint: { en: 'Run `nix run nixpkgs#cowsay`.', vi: 'Chạy `nix run nixpkgs#cowsay`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'nix-shell' &&
            result.output.includes('cowsay'),
        },
      },
      {
        id: 'm5-02-s3',
        title: { en: 'Temporary Multi-Tool Shell', vi: 'Mở shell tạm nhiều công cụ' },
        badge: { en: 'Practice', vi: 'Thực hành' },
        narrative: {
          en: '`nix shell nixpkgs#jq` opens a subshell with `jq` in `$PATH`. Older tutorials use `nix-shell -p jq` without Flakes.',
          vi: '`nix shell nixpkgs#jq` mở subshell và đưa `jq` vào `$PATH`. Tài liệu cũ không dùng Flakes sẽ viết `nix-shell -p jq`.',
        },
        task: {
          prompt: { en: 'Start a temporary shell containing `nixpkgs#jq` with `nix shell`.', vi: 'Mở shell tạm chứa `nixpkgs#jq` bằng `nix shell`.' },
          suggestedCmd: 'nix shell nixpkgs#jq',
          hint: { en: 'Run `nix shell nixpkgs#jq`.', vi: 'Chạy `nix shell nixpkgs#jq`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'nix-shell' &&
            (result.nextState.nix?.ephemeralShellPkgs.includes('jq') ?? false),
        },
      },
    ],
  },
  {
    id: 'm5-03-nix-language',
    moduleId: 5,
    order: 5,
    title: { en: 'Nix Language 1: Types, Paths, Lists & Attribute Sets', vi: 'Ngôn ngữ Nix 1: Kiểu dữ liệu, Path, List & Attrsets' },
    shortTitle: { en: 'Nix Types & Attrsets', vi: 'Kiểu & Attrset Nix' },
    commands: ['nix eval', 'nix search'],
    diagramKind: 'nix-store',
    scenario: 'nix-store-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Ephemeral shells download derivations defined in `nixpkgs`. Now learn the **Nix configuration language** systematically — starting with its data types and attribute sets.',
        vi: 'Các shell tạm đều tải gói được định nghĩa trong `nixpkgs`. Giờ hãy học **ngôn ngữ lập trình cấu hình Nix** bài bản — bắt đầu từ hệ kiểu dữ liệu, path, list và attribute set.',
      },
      realWorldWhy: {
        en: 'Mastering Nix syntax syntax rules (whitespace lists without commas, semicolons in attrsets, `path` vs `string`) lets you read and write `configuration.nix` without syntax errors.',
        vi: 'Nắm chắc cú pháp nền (list không dấu phẩy, attrset kết thúc bằng `;`, phân biệt `path` và `string`) giúp bạn viết file cấu hình không còn báo lỗi lặt vặt.',
      },
      concepts: ['primitive types', 'path literals (./x)', 'whitespace lists', 'attribute sets (;)'],
    },
    steps: [
      {
        id: 'm5-03-s1',
        title: { en: 'Config Language vs JSON/YAML', vi: 'Ngôn ngữ Cấu hình Nix vs JSON/YAML' },
        badge: { en: 'Syntax', vi: 'Cú pháp' },
        narrative: {
          en: 'Think of the Nix language as **"JSON with functions, path types, and lazy evaluation"**. Every config setting uses `key = value;` (with semicolons, not commas or YAML indentation).',
          vi: 'Hãy hình dung Nix như **"JSON có thêm hàm, kiểu đường dẫn và đánh giá lười"**. Mọi cấu hình đều viết dạng `key = value;` kết thúc bằng dấu chấm phẩy `;` (không phụ thuộc thụt đầu dòng như YAML).',
        },
        notice: {
          en: 'Search official Nix `lib` and `builtins` functions by signature at **Noogle** (`noogle.dev`).',
          vi: 'Tra cứu hàm `lib` và `builtins` theo tên hoặc chữ ký kiểu tại **Noogle** (`noogle.dev`).',
        },
        codeWalkthrough: {
          title: { en: 'JSON / YAML vs Nix attribute syntax', vi: 'So sánh cú pháp JSON và Nix config' },
          language: 'nix',
          filename: 'types.nix',
          lines: [
            { line: '{', note: { en: 'Opens an attribute set (analogous to a JSON object / Nix module config).', vi: 'Mở một attribute set (tương tự JSON object để khai báo cấu hình).' } },
            { line: '  count = 42; ratio = 1.5; ok = true; empty = null;', note: { en: 'Primitives: `int`, `float`, `bool`, and `null` ended with `;`.', vi: 'Kiểu cơ bản: số nguyên, số thực, boolean (`true`/`false`) và `null` kết thúc bằng `;`.' }, highlight: true },
            { line: '  pkgFile = ./default.nix;', note: { en: '`path` literal (no quotes!) triggers Nix to copy the file into `/nix/store`.', vi: 'Kiểu `path` (không ngoặc kép!) giúp Nix tự sao chép file vào `/nix/store`.' } },
            { line: '  tools = [ "git" "ripgrep" ];', note: { en: '`list` elements use **spaces** — `[ "a", "b" ]` is a syntax error!', vi: 'Phần tử của `list` cách nhau bằng **dấu cách** — viết dấu phẩy sẽ báo lỗi!' } },
            { line: '}', note: { en: 'Nested paths allow dot shorthand: `services.nginx.enable = true;`', vi: 'Hỗ trợ viết gọn bằng dấu chấm: `services.nginx.enable = true;`.' } },
          ],
        },
      },
      {
        id: 'm5-03-s2',
        title: { en: 'Primitive Types & First-Class Paths', vi: 'Kiểu cơ bản & Kiểu Path đặc biệt' },
        badge: { en: 'Rust WASM', vi: 'Rust WASM' },
        narrative: {
          en: 'Nix separates **strings** (`"./app"`) from **paths** (`./app` without quotes). Unquoted paths must contain at least one `/` (e.g. `./file.nix`) and resolve relative to the current file.',
          vi: 'Nix phân biệt rạch ròi **chuỗi** (`"./app"`) với **path** (`./app` không có dấu ngoặc). Path bắt buộc chứa ít nhất một dấu `/` (như `./file.nix`) và tự đối chiếu theo vị trí file.',
        },
        nixEvalExercise: {
          label: { en: 'Try Nix Primitive Types & Path in Rust WASM', vi: 'Thử Kiểu cơ bản & Path trên Rust WASM' },
          initialCode: `{
  int = 42;
  ratio = 1.5;
  ok = true;
  empty = null;
  name = "nix";
  cfgPath = ./configuration.nix;
}`,
          expectedContains: 'cfgPath = ./configuration.nix;',
        },
        task: {
          prompt: {
            en: `Evaluate a typed attrset via \`nix eval --expr '{ int = 42; ok = true; empty = null; name = "nix"; }'\`.`,
            vi: `Đánh giá một attrset đủ kiểu dữ liệu bằng \`nix eval --expr '{ int = 42; ok = true; empty = null; name = "nix"; }'\`.`,
          },
          suggestedCmd: `nix eval --expr '{ int = 42; ok = true; empty = null; name = "nix"; }'`,
          hint: { en: `Run \`nix eval --expr '{ int = 42; ok = true; empty = null; name = "nix"; }'\`.`, vi: `Chạy \`nix eval --expr '{ int = 42; ok = true; empty = null; name = "nix"; }'\`.` },
          validate: ({ result }) => !result.error && result.action.type === 'nix-eval' && result.output.includes('42'),
        },
      },
      {
        id: 'm5-03-s3',
        title: { en: 'Whitespace-Separated Lists (No Commas!)', vi: 'List cách nhau bằng Dấu cách (Không dùng phẩy!)' },
        badge: { en: 'Lists', vi: 'Danh sách' },
        narrative: {
          en: 'Remember the #1 Nix beginner trap: lists use spaces `[ "git" "ripgrep" "neovim" ]` (commas are syntax errors inside lists), while attribute sets use `;`. Test `builtins.length` below.',
          vi: 'Lỗi người mới hay gặp nhất: danh sách dùng khoảng trắng `[ "git" "ripgrep" "neovim" ]` (không dùng dấu phẩy `,`), còn attribute set kết mỗi dòng bằng `;`. Hãy thử đếm bằng `builtins.length`.',
        },
        nixEvalExercise: {
          label: { en: 'Lists Without Commas (Rust WASM)', vi: 'Danh sách không dấu phẩy (Rust WASM)' },
          initialCode: `let
  tools = [ "git" "ripgrep" "neovim" ];
in {
  count = builtins.length tools;
  first = builtins.head tools;
}`,
          expectedContains: 'count = 3;',
        },
        task: {
          prompt: {
            en: `Count items in a Nix list via \`nix eval --expr 'builtins.length [ "git" "ripgrep" "neovim" ]'\`.`,
            vi: `Đếm số phần tử trong list Nix bằng \`nix eval --expr 'builtins.length [ "git" "ripgrep" "neovim" ]'\`.`,
          },
          suggestedCmd: `nix eval --expr 'builtins.length [ "git" "ripgrep" "neovim" ]'`,
          hint: { en: `Run \`nix eval --expr 'builtins.length [ "git" "ripgrep" "neovim" ]'\`.`, vi: `Chạy \`nix eval --expr 'builtins.length [ "git" "ripgrep" "neovim" ]'\`.` },
          validate: ({ result }) => !result.error && result.output.trim() === '3',
        },
      },
      {
        id: 'm5-03-s4',
        title: { en: 'Nested Config Paths & Nixpkgs Attrset', vi: 'Đường dẫn lồng nhau & Tra cứu Nixpkgs' },
        badge: { en: 'Nixpkgs', vi: 'Nixpkgs' },
        narrative: {
          en: 'All 100,000+ Nixpkgs packages live inside one giant lazy attribute set. Search the catalog for `ollama` to see its attribute path.',
          vi: 'Toàn bộ hơn 100.000 gói của Nixpkgs đều nằm trong một attribute set khổng lồ đánh giá lười. Hãy tìm đường dẫn thuộc tính của `ollama`.',
        },
        task: {
          prompt: { en: 'Search `nixpkgs` for package `ollama` with `nix search`.', vi: 'Tìm gói `ollama` trong `nixpkgs` bằng `nix search`.' },
          suggestedCmd: 'nix search nixpkgs ollama',
          hint: { en: 'Run `nix search nixpkgs ollama`.', vi: 'Chạy `nix search nixpkgs ollama`.' },
          validate: ({ result }) =>
            !result.error && result.output.toLowerCase().includes('ollama'),
        },
      },
    ],
  },
  {
    id: 'm5-03b-nix-functions',
    moduleId: 5,
    order: 6,
    title: { en: 'Nix Language 2: Functions, Currying & { pkgs, lib, ... }:', vi: 'Ngôn ngữ Nix 2: Hàm Lambda, Currying & { pkgs, lib, ... }:' },
    shortTitle: { en: 'Functions & Patterns', vi: 'Hàm & { pkgs, ... }:' },
    commands: ['nix eval'],
    diagramKind: 'nix-store',
    scenario: 'nix-eval-repl-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Data types describe static values. Functions turn Nix from static JSON into a **programmable config language** — starting with that mysterious `{ pkgs, lib, ... }:` header.',
        vi: 'Kiểu dữ liệu mới chỉ là giá trị tĩnh. **Hàm (Function)** biến Nix từ file config tĩnh thành ngôn ngữ lập trình thực thụ — giải mã luôn dòng `{ pkgs, lib, ... }:` quen thuộc ở đầu mọi file NixOS/Flake.',
      },
      realWorldWhy: {
        en: 'Every NixOS module, Home Manager `home.nix`, `flake.nix` outputs, and Overlays is a Nix function. Reading arguments effortlessly unlocks the entire ecosystem.',
        vi: 'Mọi module NixOS, `home.nix`, `outputs` của Flake và Overlay đều chỉ là hàm Nix. Đọc thông suốt chữ ký hàm là hiểu 80% mã nguồn hệ sinh thái Nix.',
      },
      concepts: ['arg: body lambda', 'currying a: b:', '{ a ? default, ... }@args:', 'builtins.map / filter'],
    },
    steps: [
      {
        id: 'm5-03b-s1',
        title: { en: 'Anonymous Lambda Functions (x: body)', vi: 'Hàm vô danh một tham số (x: body)' },
        badge: { en: 'Lambda', vi: 'Hàm Lambda' },
        narrative: {
          en: 'Functions in Nix do not have `def` or `function` keywords — they are written as **`arg: body`** and applied with whitespace: `(x: x * 2) 21`. Bind one with `let double = x: x * 2;`.',
          vi: 'Hàm trong Nix không dùng từ khóa `def` hay `function` mà viết gọn là **`arg: body`** và gọi bằng dấu cách: `(x: x * 2) 21`. Gán tên bằng `let double = x: x * 2;`.',
        },
        nixEvalExercise: {
          label: { en: 'Lambda Function Evaluation (Rust WASM)', vi: 'Chạy Hàm Lambda (Rust WASM)' },
          initialCode: `let
  double = x: x * 2;
in double 21`,
          expectedContains: '42',
        },
        task: {
          prompt: { en: `Evaluate \`(x: x * 2) 21\` using \`nix eval --expr\`.`, vi: `Tính \`(x: x * 2) 21\` bằng \`nix eval --expr\`.` },
          suggestedCmd: `nix eval --expr '(x: x * 2) 21'`,
          hint: { en: `Run \`nix eval --expr '(x: x * 2) 21'\`.`, vi: `Chạy \`nix eval --expr '(x: x * 2) 21'\`.` },
          validate: ({ result }) => !result.error && result.output.trim() === '42',
        },
      },
      {
        id: 'm5-03b-s2',
        title: { en: 'Why Multiple Args Are Nested Functions (Currying)', vi: 'Hàm nhiều tham số bằng Currying (a: b: ...)' },
        badge: { en: 'Currying', vi: 'Currying' },
        narrative: {
          en: 'Strictly speaking, every Nix function takes **exactly one argument**. Multi-argument functions return another function (`a: b: a + b`), letting you write partial application like `addTen = add 10;` or overlays (`final: prev: ...`).',
          vi: 'Thực chất mỗi hàm Nix chỉ nhận **đúng 1 tham số**. Hàm 2 tham số thực chất là hàm trả về hàm con (`a: b: a + b`), nhờ đó hỗ trợ áp dụng từng phần (`add 10`) và cấu trúc Overlay (`final: prev: ...`).',
        },
        nixEvalExercise: {
          label: { en: 'Currying & Partial Application (Rust WASM)', vi: 'Currying & Áp dụng từng phần (Rust WASM)' },
          initialCode: `let
  add = a: b: a + b;
  addTen = add 10;
in {
  sum = add 15 27;
  partial = addTen 5;
}`,
          expectedContains: 'sum = 42;',
        },
        task: {
          prompt: { en: `Evaluate curried \`let add = a: b: a + b; in add 15 27\`.`, vi: `Chạy hàm curry \`let add = a: b: a + b; in add 15 27\`.` },
          suggestedCmd: `nix eval --expr 'let add = a: b: a + b; in add 15 27'`,
          hint: { en: `Run \`nix eval --expr 'let add = a: b: a + b; in add 15 27'\`.`, vi: `Chạy \`nix eval --expr 'let add = a: b: a + b; in add 15 27'\`.` },
          validate: ({ result }) => !result.error && result.output.trim() === '42',
        },
      },
      {
        id: 'm5-03b-s3',
        title: { en: 'Decoding { pkgs, lib, ... }@args:', vi: 'Giải mã dòng đầu { pkgs, lib, ... }@args:' },
        badge: { en: 'Destructuring', vi: 'Giải cấu trúc' },
        narrative: {
          en: 'Line 1 of almost every NixOS/Flake file is a function taking **one attribute set** and destructuring keys: **commas `,`** separate parameter names, `? default` gives fallback values, **`...`** ignores extra keys, and **`@args`** captures the full attrset.',
          vi: 'Dòng đầu của hầu hết mọi file NixOS/Flake là một hàm nhận **một attribute set** rồi bóc tách khóa: **dấu phẩy `,`** tách tham số, `? val` đặt giá trị mặc định, **`...`** bỏ qua trường dư và **`@args`** giữ nguyên set gốc.',
        },
        codeWalkthrough: {
          title: { en: 'Anatomy of a NixOS module header', vi: 'Giải phẫu từng ký hiệu của chữ ký module NixOS' },
          language: 'nix',
          filename: 'configuration.nix',
          lines: [
            { line: '{ pkgs', note: { en: 'Required attribute key injected by NixOS module evaluator.', vi: 'Khóa `pkgs` bắt buộc truyền vào từ hệ thống NixOS.' } },
            { line: ', lib ? pkgs.lib', note: { en: 'Optional parameter with `?` default fallback if omitted (comma separates formals!).', vi: 'Tham số tùy chọn kèm `?` mặc định (lưu ý tham số hàm dùng dấu phẩy `,`!).' }, highlight: true },
            { line: ', ...', note: { en: 'Ellipsis ignores unused extra attributes like `config` or `options`.', vi: 'Dấu `...` cho phép bỏ qua các khóa dư như `config`, `inputs` mà không báo lỗi.' } },
            { line: '}@inputs:', note: { en: '`@inputs:` binds the whole input attrset while `:` ends the function header.', vi: '`@inputs:` giữ toàn bộ attrset đầu vào; dấu `:` mở thân hàm cấu hình.' } },
          ],
        },
        nixEvalExercise: {
          label: { en: 'Destructured Config Function with ? & ...', vi: 'Hàm Giải cấu trúc với ? & ...' },
          initialCode: `let
  mkUrl = { host ? "localhost", port, ... }@args:
    "\${host}:\${toString port}";
in mkUrl { port = 8080; extra = true; }`,
          expectedContains: '"localhost:8080"',
        },
        task: {
          prompt: {
            en: `Test destructuring + defaults: \`nix eval --expr 'let mkUrl = { host ? "localhost", port, ... }: "\${host}:\${toString port}"; in mkUrl { port = 8080; extra = true; }'\`.`,
            vi: `Thử giải cấu trúc kèm mặc định: \`nix eval --expr 'let mkUrl = { host ? "localhost", port, ... }: "\${host}:\${toString port}"; in mkUrl { port = 8080; extra = true; }'\`.`,
          },
          suggestedCmd: `nix eval --expr 'let mkUrl = { host ? "localhost", port, ... }: "\${host}:\${toString port}"; in mkUrl { port = 8080; extra = true; }'`,
          hint: { en: 'Run the `mkUrl` command above to see `host` default to `"localhost"` while ignoring `extra`.', vi: 'Chạy lệnh `mkUrl` ở trên để xem `host` nhận mặc định `"localhost"` và bỏ qua `extra`.' },
          validate: ({ result }) => !result.error && result.output.trim() === '"localhost:8080"',
        },
      },
      {
        id: 'm5-03b-s4',
        title: { en: 'Transforming Configs With map & filter', vi: 'Biến đổi danh sách với builtins.map & filter' },
        badge: { en: 'Higher-Order', vi: 'Hàm bậc cao' },
        narrative: {
          en: 'Because lambdas are first-class values, you transform lists of packages, firewall ports, or hosts purely via `builtins.map` and `builtins.filter` without mutable loops.',
          vi: 'Do hàm là giá trị hạng nhất, bạn biến đổi danh sách gói, port hay máy chủ hoàn toàn thuần khiết qua `builtins.map` và `builtins.filter` thay cho vòng lặp.',
        },
        nixEvalExercise: {
          label: { en: 'Filter + Map Pipeline in Rust WASM', vi: 'Chuỗi Filter + Map trên Rust WASM' },
          initialCode: `let
  ports = builtins.filter (p: p > 100) [ 22 80 8080 8443 ];
in builtins.map (p: p + 1) ports`,
          expectedContains: '8081',
        },
        task: {
          prompt: {
            en: `Double numbers with \`nix eval --expr 'builtins.map (x: x * 10) [ 1 2 3 ]'\`.`,
            vi: `Ánh xạ nhân 10 danh sách bằng \`nix eval --expr 'builtins.map (x: x * 10) [ 1 2 3 ]'\`.`,
          },
          suggestedCmd: `nix eval --expr 'builtins.map (x: x * 10) [ 1 2 3 ]'`,
          hint: { en: `Run \`nix eval --expr 'builtins.map (x: x * 10) [ 1 2 3 ]'\`.`, vi: `Chạy \`nix eval --expr 'builtins.map (x: x * 10) [ 1 2 3 ]'\`.` },
          validate: ({ result }) => !result.error && result.output.includes('10') && result.output.includes('30'),
        },
      },
    ],
  },
  {
    id: 'm5-07-nix-lang-deep',
    moduleId: 5,
    order: 7,
    title: { en: 'Nix Language 3: let/rec/inherit/with, Operators & Strings', vi: 'Ngôn ngữ Nix 3: let/rec/inherit/with, Toán tử // ++ or & Chuỗi' },
    shortTitle: { en: 'Operators, rec & REPL', vi: 'Toán tử, rec & REPL' },
    commands: ['nix eval', 'nix repl'],
    diagramKind: 'nix-store',
    scenario: 'nix-eval-repl-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'You know Nix types and functions. Now master the core configuration keywords (`let`, `rec`, `inherit`, `with`) and merge operators (`//`, `++`, `?`, `or`) found in every real codebase.',
        vi: 'Bạn đã nắm kiểu dữ liệu và hàm Nix. Giờ hãy làm chủ các từ khóa cấu hình cốt lõi (`let`, `rec`, `inherit`, `with`) cùng toán tử gộp (`//`, `++`, `?`, `or`) gặp mỗi ngày.',
      },
      realWorldWhy: {
        en: "Merging defaults (`//`), exposing `with pkgs;`, and writing multiline shell scripts cleanly (`'' ... ''`) are essential for NixOS modules and Flakes.",
        vi: "Gộp cấu hình (`//`), mở rộng `with pkgs;` và viết script nhiều dòng (`'' ... ''`) là kỹ năng cốt lõi khi viết module NixOS và Flake.",
      },
      concepts: ['rec / inherit', 'with scope', '// & ++ & ?', "multiline ''...'' & nix repl"],
    },
    steps: [
      {
        id: 'm5-07-s1',
        title: { en: 'let ... in & Mandatory-else Conditionals', vi: 'let ... in & Rẽ nhánh if / then / else' },
        badge: { en: 'Bindings', vi: 'Gán biến' },
        narrative: {
          en: '`let ... in` defines immutable local variables, and `if ... then ... else ...` is always an expression (never a statement), so the `else` branch is **mandatory**.',
          vi: '`let ... in` khai báo biến cục bộ bất biến, còn `if ... then ... else ...` luôn là biểu thức trả về giá trị nên **bắt buộc** phải có nhánh `else`.',
        },
        nixEvalExercise: {
          label: { en: 'let..in + if..then..else + inherit (Rust WASM)', vi: 'let..in + if..then..else + inherit' },
          initialCode: `let
  env = "prod";
  port = if env == "prod" then 8443 else 8080;
in { inherit env port; }`,
          expectedContains: 'port = 8443;',
        },
        task: {
          prompt: {
            en: `Evaluate \`let env = "prod"; in if env == "prod" then 8443 else 8080\` via \`nix eval --expr\`.`,
            vi: `Đánh giá biểu thức điều kiện bằng \`nix eval --expr 'let env = "prod"; in if env == "prod" then 8443 else 8080'\`.`,
          },
          suggestedCmd: `nix eval --expr 'let env = "prod"; in if env == "prod" then 8443 else 8080'`,
          hint: { en: `Run \`nix eval --expr 'let env = "prod"; in if env == "prod" then 8443 else 8080'\`.`, vi: `Chạy \`nix eval --expr 'let env = "prod"; in if env == "prod" then 8443 else 8080'\`.` },
          validate: ({ result }) => !result.error && result.output.trim() === '8443',
        },
      },
      {
        id: 'm5-07-s2',
        title: { en: 'Self-Referencing rec { ... } & inherit', vi: 'rec { ... } Tự tham chiếu & inherit' },
        badge: { en: 'rec & inherit', vi: 'rec & inherit' },
        narrative: {
          en: 'In a normal `{ a = 1; b = a; }`, `b` cannot see sibling keys. Prefix **`rec`** to let keys reference each other (common in `mkDerivation` `version` + `src`), and use **`inherit x;`** as shorthand for `x = x;`.',
          vi: 'Trong `{ a = 1; b = a; }` bình thường, `b` không nhìn thấy `a`. Thêm **`rec`** để các trường tham chiếu lẫn nhau (rất hay gặp ở `version` trong đóng gói), và dùng **`inherit x;`** viết tắt cho `x = x;`.',
        },
        nixEvalExercise: {
          label: { en: 'Recursive rec + inherit (Rust WASM)', vi: 'rec + inherit trong Rust WASM' },
          initialCode: `let port = 5432;
in rec {
  inherit port;
  release = "24.11";
  tag = "nixos-\${release}";
}`,
          expectedContains: 'tag = "nixos-24.11";',
        },
        task: {
          prompt: {
            en: `Evaluate \`rec { ver = "24.11"; tag = "nixos-\${ver}"; }\` via \`nix eval --expr\`.`,
            vi: `Chạy \`nix eval --expr 'rec { ver = "24.11"; tag = "nixos-\${ver}"; }'\`.`,
          },
          suggestedCmd: `nix eval --expr 'rec { ver = "24.11"; tag = "nixos-\${ver}"; }'`,
          hint: { en: `Run \`nix eval --expr 'rec { ver = "24.11"; tag = "nixos-\${ver}"; }'\`.`, vi: `Chạy \`nix eval --expr 'rec { ver = "24.11"; tag = "nixos-\${ver}"; }'\`.` },
          validate: ({ result }) => !result.error && result.output.includes('nixos-24.11'),
        },
      },
      {
        id: 'm5-07-s3',
        title: { en: 'with Scope & Merge Operators (//, ++, ?, or)', vi: 'with, Gộp Attrset (//), List (++), ? & or' },
        badge: { en: 'Operators', vi: 'Toán tử' },
        narrative: {
          en: '`with pkgs; [ git fd ]` brings `pkgs` attributes into list scope; **`//`** merges two attrsets (right wins shallowly); **`++`** concatenates lists; **`?`** tests if a key exists; and **`cfg.port or 80`** supplies a safe fallback.',
          vi: '`with pkgs; [ git fd ]` đưa thuộc tính của `pkgs` vào phạm vi; **`//`** gộp hai attrset (vế phải ghi đè nông); **`++`** nối list; **`?`** kiểm tra khóa; còn **`.port or 80`** lấy giá trị dự phòng.',
        },
        nixEvalExercise: {
          label: { en: 'Config Merge //, ++, ? & or Fallback', vi: 'Gộp //, nối ++, kiểm tra ? & fallback or' },
          initialCode: `let
  base = { port = 80; host = "0.0.0.0"; };
  merged = base // { port = 443; };
in {
  hasPort = merged ? port;
  tlsPort = merged.tlsPort or 8443;
  port = merged.port;
  pkgs = [ "git" ] ++ [ "curl" ];
}`,
          expectedContains: 'hasPort = true;',
        },
        task: {
          prompt: {
            en: `Override \`port\` cleanly with \`//\`: \`nix eval --expr '({ port = 80; host = "0.0.0.0"; } // { port = 443; }).port'\`.`,
            vi: `Gộp ghi đè \`port\` bằng \`//\`: \`nix eval --expr '({ port = 80; host = "0.0.0.0"; } // { port = 443; }).port'\`.`,
          },
          suggestedCmd: `nix eval --expr '({ port = 80; host = "0.0.0.0"; } // { port = 443; }).port'`,
          hint: { en: `Run \`nix eval --expr '({ port = 80; host = "0.0.0.0"; } // { port = 443; }).port'\`.`, vi: `Chạy \`nix eval --expr '({ port = 80; host = "0.0.0.0"; } // { port = 443; }).port'\`.` },
          validate: ({ result }) => !result.error && result.output.trim() === '443',
        },
      },
      {
        id: 'm5-07-s4',
        title: { en: 'Interpolation "${...}" & Indented Multiline \'\'...\'\'', vi: 'Nội suy "${...}" & Chuỗi nhiều dòng \'\'...\'\'' },
        badge: { en: 'Strings', vi: 'Chuỗi Nix' },
        narrative: {
          en: "Embed values inside strings with **`\"\${expr}\"`** (for example `\"\${pkgs.hello}/bin/hello\"`), and use **double single-quotes `'' ... ''`** to write clean multiline config blocks with automatic common-indent stripping.",
          vi: "Chèn biểu thức vào chuỗi bằng **`\"\${expr}\"`** (VD: `\"\${pkgs.hello}/bin/hello\"`), và dùng cặp **`'' ... ''`** để viết file cấu hình hoặc script nhiều dòng mà Nix tự cắt khoảng trắng thụt lề chung.",
        },
        nixEvalExercise: {
          label: { en: 'Indented Multiline String \'\'...\'\' (Rust WASM)', vi: 'Chuỗi nhiều dòng \'\'...\'\' (Rust WASM)' },
          initialCode: `let
  user = "zoo";
  sshConf = ''
    Host prod
      User \${user}
      Port 2222
  '';
in sshConf`,
          expectedContains: 'User zoo',
        },
        task: {
          prompt: {
            en: `Evaluate string interpolation via \`nix eval --expr 'let user = "zoo"; in "home=/home/\${user}"'\`.`,
            vi: `Thử nội suy chuỗi bằng \`nix eval --expr 'let user = "zoo"; in "home=/home/\${user}"'\`.`,
          },
          suggestedCmd: `nix eval --expr 'let user = "zoo"; in "home=/home/\${user}"'`,
          hint: { en: `Run \`nix eval --expr 'let user = "zoo"; in "home=/home/\${user}"'\`.`, vi: `Chạy \`nix eval --expr 'let user = "zoo"; in "home=/home/\${user}"'\`.` },
          validate: ({ result }) => !result.error && result.output.trim() === '"home=/home/zoo"',
        },
      },
      {
        id: 'm5-07-s5',
        title: { en: 'Explore Live With nix repl', vi: 'Thử nghiệm tương tác với nix repl' },
        badge: { en: 'REPL', vi: 'REPL' },
        narrative: {
          en: 'When debugging complex `flake.nix` attributes or `pkgs` overrides, open `nix repl` to inspect values, load flakes with `:lf .`, and test `builtins` live.',
          vi: 'Khi gỡ lỗi `flake.nix` hoặc override phức tạp, hãy mở `nix repl` để tra cứu thuộc tính, nạp flake bằng `:lf .` và thử `builtins` trực tiếp.',
        },
        codeWalkthrough: {
          title: { en: 'Pure bindings & overlays (expr.nix & overlay.nix)', vi: 'Biến lười & overlay thuần khiết' },
          language: 'nix',
          filename: '~/nix-lang/expr.nix',
          lines: [
            { line: 'let a = 6; b = 7; in a * b', note: { en: 'Order of bindings inside `let` does not matter.', vi: 'Thứ tự khai báo trong `let` không quan trọng.' } },
            { line: 'final: prev: { zoo-cli = prev.ripgrep; }', note: { en: 'Overlays (`overlay.nix`) are just curried functions returning an attrset.', vi: 'Overlay (`overlay.nix`) chỉ là hàm curry trả về attrset.' }, highlight: true },
          ],
        },
        task: {
          prompt: { en: 'Launch the interactive Nix evaluator session with `nix repl`.', vi: 'Mở phiên đánh giá tương tác bằng `nix repl`.' },
          suggestedCmd: 'nix repl',
          hint: { en: 'Run `nix repl`.', vi: 'Chạy `nix repl`.' },
          validate: ({ result }) => !result.error && result.output.includes('Nix 2.24'),
        },
      },
    ],
  },
  {
    id: 'm5-03c-nix-lazy-derivations',
    moduleId: 5,
    order: 8,
    title: { en: 'Nix Language 4: Lazy Evaluation, assert & Config → Derivation', vi: 'Ngôn ngữ Nix 4: Đánh giá Lười, assert & Config → Derivation' },
    shortTitle: { en: 'Laziness & Derivation', vi: 'Lười & Derivation' },
    commands: ['nix eval'],
    diagramKind: 'nix-derivation',
    scenario: 'nix-eval-repl-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Why can Nixpkgs hold 100,000+ packages in a single attribute set without your RAM exploding? Because Nix evaluates everything **lazily (call-by-need)** until a `derivation` output is requested.',
        vi: 'Vì sao Nixpkgs chứa hơn 100.000 gói trong một attrset mà RAM máy không tràn? Vì Nix **đánh giá lười (lazy evaluation)** mọi biểu thức cho tới khi cần một `derivation` thực sự.',
      },
      realWorldWhy: {
        en: 'Seeing how pure Nix code evaluates to a `.drv` blueprint (Instantiate) and only then builds into `/nix/store/<hash>` (Realise) completes your Nix mental model.',
        vi: 'Nhìn trọn vẹn 3 bước **Code Nix → Derivation (`.drv`) → `/nix/store`** giúp bạn hiểu tận gốc cách Nix vận hành khi build hoặc gặp lỗi.',
      },
      concepts: ['call-by-need laziness', 'assert guard', 'derivation builtin', 'eval → instantiate → realise'],
    },
    steps: [
      {
        id: 'm5-03c-s1',
        title: { en: 'Call-by-Need Laziness (Unused Thunks Never Run)', vi: 'Đánh giá Lười: Thunk không dùng sẽ không chạy' },
        badge: { en: 'Laziness', vi: 'Đánh giá lười' },
        narrative: {
          en: 'Every binding in Nix starts as an unevaluated **thunk**. Even if `boom = builtins.throw "crash";` sits inside your `let` block, as long as the output expression does not demand `boom`, Nix **never evaluates it**. Click `Trace` below to verify!',
          vi: 'Mỗi biến trong Nix ban đầu chỉ là một **thunk** (lời hứa chưa tính). Dù bạn đặt `boom = builtins.throw "crash";` trong `let`, nếu đầu ra không dùng `boom` thì Nix **bỏ qua hoàn toàn**. Bấm thử nút `Trace` bên dưới!',
        },
        nixEvalExercise: {
          label: { en: 'Genuine Call-by-Need Laziness Proof (Rust WASM)', vi: 'Chứng minh Lazy Evaluation thật (Rust WASM)' },
          initialCode: `let
  boom = builtins.throw "unreachable crash";
  a = 6;
  b = 7;
in a * b`,
          expectedContains: '42',
        },
        task: {
          prompt: {
            en: `Prove unused \`builtins.throw\` stays unevaluated via \`nix eval --expr 'let boom = builtins.throw "never runs"; ok = 42; in ok'\`.`,
            vi: `Chứng minh \`builtins.throw\` không chạy khi không dùng: \`nix eval --expr 'let boom = builtins.throw "never runs"; ok = 42; in ok'\`.`,
          },
          suggestedCmd: `nix eval --expr 'let boom = builtins.throw "never runs"; ok = 42; in ok'`,
          hint: { en: `Run \`nix eval --expr 'let boom = builtins.throw "never runs"; ok = 42; in ok'\`.`, vi: `Chạy \`nix eval --expr 'let boom = builtins.throw "never runs"; ok = 42; in ok'\`.` },
          validate: ({ result }) => !result.error && result.output.trim() === '42',
        },
      },
      {
        id: 'm5-03c-s2',
        title: { en: 'Purity & Configuration Guards with assert', vi: 'Tính thuần khiết & Kiểm tra ràng buộc assert' },
        badge: { en: 'Validation', vi: 'Kiểm tra' },
        narrative: {
          en: 'Pure Nix expressions cannot make random network calls or overwrite global files — identical inputs always yield identical outputs. Use **`assert cond; body`** to validate configuration invariants before building.',
          vi: 'Biểu thức Nix thuần khiết không thể gọi mạng bừa bãi hay sửa file hệ thống — cùng đầu vào luôn cho cùng kết quả. Dùng **`assert đk; biểu_thức`** để chặn cấu hình sai từ sớm.',
        },
        nixEvalExercise: {
          label: { en: 'Config Validation with assert (Rust WASM)', vi: 'Kiểm tra cấu hình với assert (Rust WASM)' },
          initialCode: `let
  port = 443;
in assert port > 0; {
  status = "valid";
  inherit port;
}`,
          expectedContains: 'port = 443;',
        },
        task: {
          prompt: {
            en: `Validate a port with \`nix eval --expr 'let port = 443; in assert port > 0; port'\`.`,
            vi: `Kiểm tra điều kiện \`assert\` bằng \`nix eval --expr 'let port = 443; in assert port > 0; port'\`.`,
          },
          suggestedCmd: `nix eval --expr 'let port = 443; in assert port > 0; port'`,
          hint: { en: `Run \`nix eval --expr 'let port = 443; in assert port > 0; port'\`.`, vi: `Chạy \`nix eval --expr 'let port = 443; in assert port > 0; port'\`.` },
          validate: ({ result }) => !result.error && result.output.trim() === '443',
        },
      },
      {
        id: 'm5-03c-s3',
        title: { en: 'From Nix Config Code to derivation Store Path', vi: 'Từ Code Cấu hình Nix ra Derivation & /nix/store' },
        badge: { en: 'Derivation', vi: 'Derivation' },
        narrative: {
          en: 'Here is the bridge between Nix-the-language and Nix-the-package-manager: calling the built-in **`derivation { name, system, builder }`** turns a declarative attrset into an immutable build blueprint with a content-hashed `outPath` in `/nix/store`.',
          vi: 'Đây chính là cầu nối giữa **Ngôn ngữ Nix** và **Trình quản lý gói Nix**: hàm dựng sẵn **`derivation { name, system, builder }`** biến một attrset mô tả thành bản thiết kế bất biến kèm đường dẫn `outPath` băm vào `/nix/store`.',
        },
        nixEvalExercise: {
          label: { en: 'Real derivation OutPath Computation (Rust WASM)', vi: 'Tính OutPath Derivation thật (Rust WASM)' },
          initialCode: `let
  drv = derivation {
    name = "zoo-app";
    system = "x86_64-linux";
    builder = "/bin/sh";
  };
in { inherit (drv) type name outPath drvPath; }`,
          expectedContains: '-zoo-app',
        },
        task: {
          prompt: {
            en: `Compute the deterministic \`outPath\` via \`nix eval --expr '(derivation { name = "zoo-app"; system = "x86_64-linux"; builder = "/bin/sh"; }).outPath'\`.`,
            vi: `Tính đường dẫn \`outPath\` bằng \`nix eval --expr '(derivation { name = "zoo-app"; system = "x86_64-linux"; builder = "/bin/sh"; }).outPath'\`.`,
          },
          suggestedCmd: `nix eval --expr '(derivation { name = "zoo-app"; system = "x86_64-linux"; builder = "/bin/sh"; }).outPath'`,
          hint: { en: `Run \`nix eval --expr '(derivation { name = "zoo-app"; system = "x86_64-linux"; builder = "/bin/sh"; }).outPath'\`.`, vi: `Chạy \`nix eval --expr '(derivation { name = "zoo-app"; system = "x86_64-linux"; builder = "/bin/sh"; }).outPath'\`.` },
          validate: ({ result }) => !result.error && result.output.includes('/nix/store/') && result.output.includes('-zoo-app'),
        },
      },
      {
        id: 'm5-03c-s4',
        title: { en: 'The 3-Stage Nix Pipeline: Eval → .drv → /nix/store', vi: 'Chu trình 3 pha: Eval → .drv → /nix/store' },
        badge: { en: 'Architecture', vi: 'Kiến trúc' },
        narrative: {
          en: 'Remember how every `nix build` or `nixos-rebuild` runs: **(1) Evaluate** `.nix` code into a derivation attrset, **(2) Instantiate** a cryptographic `.drv` plan on disk, and **(3) Realise** it inside an isolated build sandbox into `/nix/store`.',
          vi: 'Mọi lệnh `nix build` hay `nixos-rebuild` đều chạy qua 3 pha: **(1) Evaluate** (đánh giá code `.nix`), **(2) Instantiate** (ghi bản kế hoạch `.drv` gắn hash), và **(3) Realise** (build trong sandbox ra `/nix/store`).',
        },
        nixEvalExercise: {
          label: { en: 'Cryptographic SHA-256 Digest in Rust WASM', vi: 'Băm SHA-256 trong Rust WASM' },
          initialCode: `builtins.hashString "sha256" "nix-config"`,
          expectedContains: '"',
        },
        task: {
          prompt: {
            en: `Compute a pure cryptographic digest with \`nix eval --expr 'builtins.hashString "sha256" "nix-config"'\`.`,
            vi: `Tính mã băm SHA-256 thuần khiết bằng \`nix eval --expr 'builtins.hashString "sha256" "nix-config"'\`.`,
          },
          suggestedCmd: `nix eval --expr 'builtins.hashString "sha256" "nix-config"'`,
          hint: { en: `Run \`nix eval --expr 'builtins.hashString "sha256" "nix-config"'\`.`, vi: `Chạy \`nix eval --expr 'builtins.hashString "sha256" "nix-config"'\`.` },
          validate: ({ result }) => !result.error && result.output.trim().length >= 64,
        },
      },
    ],
  },
  {
    id: 'm5-04-flakes-intro',
    moduleId: 5,
    order: 9,
    title: { en: 'Reproducible Flakes & flake.lock', vi: 'Flakes & Khóa phiên bản flake.lock' },
    shortTitle: { en: 'Nix Flakes', vi: 'Nix Flakes' },
    commands: ['nix flake', 'flake.lock'],
    diagramKind: 'nix-flake',
    scenario: 'nix-flake-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Pure Nix expressions still need pinned inputs so builds never drift over time. Flakes pair `flake.nix` with `flake.lock`.',
        vi: 'Biểu thức Nix thuần vẫn cần khóa nguồn đầu vào để bản build không bị trôi theo thời gian. Flakes giải quyết việc này bằng `flake.nix` và `flake.lock`.',
      },
      realWorldWhy: {
        en: 'Committing `flake.lock` guarantees your laptop, teammates, and CI build from the exact same `nixpkgs` Git revision.',
        vi: 'Commit `flake.lock` đảm bảo máy cá nhân, đồng đội và CI luôn dùng đúng một commit `nixpkgs` duy nhất.',
      },
      concepts: ['flake.nix', 'flake.lock', 'inputs', 'outputs'],
    },
    steps: [
      {
        id: 'm5-04-s1',
        title: { en: 'Inputs, Outputs & Hermetic Lockfile', vi: 'Inputs, Outputs & Khóa kín flake.lock' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'Legacy Nix read mutable `nix-channel` state, so builds differed across machines. **Flakes** pair `flake.nix` (`inputs` and `outputs`) with `flake.lock` to pin Git commits and SHA-256 hashes.',
          vi: 'Nix cũ dùng `nix-channel` dễ lệch giữa các máy. **Flakes** chuẩn hóa bằng `flake.nix` (`inputs`, `outputs`) và `flake.lock` để khóa commit Git lẫn mã SHA-256.',
        },
        notice: {
          en: 'Use Flakes as the default format for new projects and OS configurations.',
          vi: 'Hãy chọn Flakes làm chuẩn mặc định cho dự án mới và cấu hình hệ điều hành.',
        },
      },
      {
        id: 'm5-04-s2',
        title: { en: 'Inspect Pinned Flake Inputs', vi: 'Xem các Input đã ghim' },
        badge: { en: 'Practice', vi: 'Thực hành' },
        narrative: {
          en: 'The current directory `/home/zoo/project` contains `flake.nix` and `flake.lock`. Inspect the locked revision and source URL of its inputs.',
          vi: 'Thư mục `/home/zoo/project` chứa sẵn `flake.nix` và `flake.lock`. Hãy kiểm tra revision đã khóa của các inputs.',
        },
        codeWalkthrough: {
          title: { en: 'Project flake.nix structure', vi: 'Cấu trúc file flake.nix của dự án' },
          language: 'nix',
          filename: '~/project/flake.nix',
          lines: [
            { line: '{', note: { en: 'Every flake evaluates to an attribute set.', vi: 'Mỗi Flake đều là một attribute set.' } },
            { line: '  description = "Dev shell & app flake";', note: { en: 'Metadata summary displayed in flake inspection tools.', vi: 'Chuỗi mô tả hiển thị khi kiểm tra Flake.' } },
            { line: '  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-24.11";', note: { en: 'Declared dependency whose exact commit lives in `flake.lock`.', vi: 'Nguồn phụ thuộc có commit chính xác được ghim trong `flake.lock`.' }, highlight: true },
            { line: '  outputs = { self, nixpkgs }: {', note: { en: 'Function receiving resolved inputs and returning outputs.', vi: 'Hàm nhận các inputs đã khóa và trả về các output chuẩn.' } },
            { line: '    devShells.x86_64-linux.default = nixpkgs.legacyPackages.x86_64-linux.mkShell { ... };', note: { en: 'Standard output consumed by `nix develop` and `nix flake show`.', vi: 'Output chuẩn mà `nix develop` và `nix flake show` đọc vào.' } },
            { line: '  };', note: { en: 'End of `outputs` attribute set.', vi: 'Kết thúc khối `outputs`.' } },
            { line: '}', note: { en: 'End of `flake.nix`.', vi: 'Kết thúc file `flake.nix`.' } },
          ],
        },
        task: {
          prompt: { en: 'Display locked inputs and revisions with `nix flake metadata`.', vi: 'Xem danh sách inputs và mã revision đã khóa bằng `nix flake metadata`.' },
          suggestedCmd: 'nix flake metadata',
          hint: { en: 'Run `nix flake metadata`.', vi: 'Chạy `nix flake metadata`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'nix-flake' &&
            result.output.includes('nixpkgs'),
        },
      },
      {
        id: 'm5-04-s3',
        title: { en: 'Preview Declared Outputs', vi: 'Xem danh sách Outputs' },
        badge: { en: 'Outputs', vi: 'Đầu ra' },
        narrative: {
          en: '`nix flake show` prints the standard schema exported by `flake.nix`: `devShells`, `packages`, `nixosConfigurations`, or `darwinConfigurations`.',
          vi: '`nix flake show` liệt kê các output chuẩn của Flake: `devShells`, `packages`, `nixosConfigurations` hoặc `darwinConfigurations`.',
        },
        task: {
          prompt: { en: 'List the exported outputs with `nix flake show`.', vi: 'Liệt kê các outputs của Flake hiện tại bằng `nix flake show`.' },
          suggestedCmd: 'nix flake show',
          hint: { en: 'Run `nix flake show`.', vi: 'Chạy `nix flake show`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'nix-flake' &&
            result.output.includes('devShells'),
        },
      },
      {
        id: 'm5-04-s4',
        title: { en: 'Update flake.lock Intentionally', vi: 'Cập nhật flake.lock có chủ đích' },
        badge: { en: 'Update', vi: 'Cập nhật' },
        narrative: {
          en: 'Pinned dependencies stay frozen until you act. Run `nix flake update` to write newer upstream commits into `flake.lock`.',
          vi: 'Các gói đã khóa giữ nguyên cho tới khi bạn chủ động đổi. Chạy `nix flake update` để cập nhật `flake.lock` lên commit mới.',
        },
        task: {
          prompt: { en: 'Update pinned revisions in `flake.lock` with `nix flake update`.', vi: 'Cập nhật `flake.lock` sang phiên bản mới bằng `nix flake update`.' },
          suggestedCmd: 'nix flake update',
          hint: { en: 'Run `nix flake update`.', vi: 'Chạy `nix flake update`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'nix-flake' &&
            result.action.nixSubcommand === 'update',
        },
      },
    ],
  },
  {
    id: 'm5-08-flake-anatomy-check',
    moduleId: 5,
    order: 10,
    title: { en: 'Flake Anatomy, Checks & Formatting', vi: 'Giải phẫu Flake, Kiểm tra & Định dạng' },
    shortTitle: { en: 'Flake Check & Fmt', vi: 'Check & Format Flake' },
    commands: ['nix flake check', 'git add', 'nix fmt'],
    diagramKind: 'nix-flake',
    scenario: 'nix-module-debug-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'You now understand Flakes (`inputs`, `outputs`, `flake.lock`). Apply them inside a multi-module repo and fix the classic untracked-Git-file pitfall.',
        vi: 'Bạn đã nắm cấu trúc Flakes (`inputs`, `outputs`, `flake.lock`). Giờ hãy áp dụng vào repo đa module và xử lý lỗi kinh điển do quên `git add`.',
      },
      realWorldWhy: {
        en: 'Running `nix flake check` and `nix fmt` in CI catches broken NixOS modules, missing Git files, and formatting drift before deployment.',
        vi: 'Chạy `nix flake check` và `nix fmt` trong CI giúp phát hiện module lỗi, file chưa `git add` và sai định dạng trước khi deploy.',
      },
      concepts: ['nix flake check', 'untracked Git file', 'git add', 'nix fmt'],
    },
    steps: [
      {
        id: 'm5-08-s1',
        title: { en: 'Diagnose Flake Evaluation Failure', vi: 'Chẩn đoán lỗi đánh giá Flake' },
        badge: { en: 'Debug Bug', vi: 'Sửa lỗi' },
        narrative: {
          en: 'Inside `/home/zoo/infra`, `flake.nix` imports `./untracked-mod.nix`. Run `nix flake check` to observe why a fresh file fails evaluation inside a Git repo.',
          vi: 'Trong `/home/zoo/infra`, file `flake.nix` đã import `./untracked-mod.nix`. Hãy chạy `nix flake check` để xem vì sao file mới tạo lại làm Flake báo lỗi.',
        },
        codeWalkthrough: {
          title: { en: 'infra/flake.nix inputs & outputs', vi: 'Phần inputs & outputs trong infra/flake.nix' },
          language: 'nix',
          filename: '~/infra/flake.nix',
          lines: [
            { line: '{', note: { en: 'Root attribute set of the infrastructure flake.', vi: 'Attribute set gốc của Flake hạ tầng.' } },
            { line: '  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-24.11";', note: { en: 'Declares pinned Nixpkgs input.', vi: 'Khai báo nguồn `nixpkgs` được ghim phiên bản.' } },
            { line: '  outputs = { self, nixpkgs, ... }: {', note: { en: 'Passes resolved inputs into system configuration builders.', vi: 'Truyền các inputs đã giải mã vào hàm dựng cấu hình.' } },
            { line: '    nixosConfigurations.server = nixpkgs.lib.nixosSystem {', note: { en: 'Defines NixOS host `server` checked by `nix flake check`.', vi: 'Định nghĩa máy chủ `server` để `nix flake check` kiểm tra.' } },
            { line: '      modules = [ ./configuration.nix ./untracked-mod.nix ];', note: { en: 'Fails if `untracked-mod.nix` is not staged in Git!', vi: 'Sẽ lỗi nếu `untracked-mod.nix` chưa được stage vào Git!' }, highlight: true },
            { line: '    };', note: { en: 'End of `nixosConfigurations.server`.', vi: 'Kết thúc cấu hình `server`.' } },
            { line: '  };', note: { en: 'End of `outputs`.', vi: 'Kết thúc khối `outputs`.' } },
            { line: '}', note: { en: 'End of `flake.nix`.', vi: 'Kết thúc `flake.nix`.' } },
          ],
        },
        task: {
          prompt: { en: 'Reproduce the untracked-file failure with `nix flake check`.', vi: 'Tái hiện lỗi file chưa theo dõi bằng `nix flake check`.' },
          suggestedCmd: 'nix flake check',
          hint: { en: 'Run `nix flake check` to see the exact Git untracked error.', vi: 'Chạy `nix flake check` để xem thông báo lỗi untracked từ Git.' },
          challengeKind: 'fix-bug',
          symptom: {
            en: 'Flakes ignore untracked Git files! Even though `untracked-mod.nix` exists on disk, Nix hides it until Git tracks it.',
            vi: 'Flakes bỏ qua file chưa track trong Git! Dù `untracked-mod.nix` nằm trên ổ đĩa, Nix sẽ ẩn nó tới khi bạn chạy `git add`.',
          },
          validate: ({ result }) => Boolean(result.error && result.error.includes('untracked')),
        },
      },
      {
        id: 'm5-08-s2',
        title: { en: 'Stage the Missing Module in Git', vi: 'Stage module còn thiếu vào Git' },
        badge: { en: 'Fix Git', vi: 'Sửa Git' },
        narrative: {
          en: 'Make `untracked-mod.nix` visible to Nix Flake evaluation by staging it in the Git index.',
          vi: 'Đưa `untracked-mod.nix` vào Git index để bộ đánh giá Nix Flakes nhìn thấy file này.',
        },
        task: {
          prompt: { en: 'Stage `untracked-mod.nix` with `git add untracked-mod.nix`.', vi: 'Thêm file vào Git index bằng `git add untracked-mod.nix`.' },
          suggestedCmd: 'git add untracked-mod.nix',
          hint: { en: 'Run `git add untracked-mod.nix`.', vi: 'Chạy `git add untracked-mod.nix`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'git' &&
            !(result.nextState.nix?.gitUntracked?.includes('untracked-mod.nix') ?? false),
        },
      },
      {
        id: 'm5-08-s3',
        title: { en: 'Re-Verify All Flake Outputs', vi: 'Kiểm tra lại toàn bộ Flake Outputs' },
        badge: { en: 'Verify', vi: 'Xác minh' },
        narrative: {
          en: 'Now that `untracked-mod.nix` is tracked by Git, re-run `nix flake check` to verify every output evaluates cleanly.',
          vi: 'Khi `untracked-mod.nix` đã được Git theo dõi, chạy lại `nix flake check` để xác nhận toàn bộ output đều hợp lệ.',
        },
        task: {
          prompt: { en: 'Confirm all checks pass with `nix flake check`.', vi: 'Xác nhận Flake vượt qua mọi kiểm tra bằng `nix flake check`.' },
          suggestedCmd: 'nix flake check',
          hint: { en: 'Run `nix flake check`.', vi: 'Chạy `nix flake check`.' },
          validate: ({ result }) => !result.error && result.output.includes('All flake checks passed'),
        },
      },
      {
        id: 'm5-08-s4',
        title: { en: 'Format Nix Code With nix fmt', vi: 'Định dạng code Nix bằng nix fmt' },
        badge: { en: 'Format', vi: 'Định dạng' },
        narrative: {
          en: 'Flakes expose a `formatter` output (usually `alejandra` or `nixfmt-rfc-style`). Run `nix fmt` to keep `.nix` files consistently formatted.',
          vi: 'Flake hỗ trợ output `formatter` (thường là `alejandra` hoặc `nixfmt-rfc-style`). Chạy `nix fmt` để định dạng đồng nhất các file `.nix`.',
        },
        task: {
          prompt: { en: 'Format the Nix files in `/home/zoo/infra` with `nix fmt`.', vi: 'Định dạng các file Nix trong `/home/zoo/infra` bằng `nix fmt`.' },
          suggestedCmd: 'nix fmt',
          hint: { en: 'Run `nix fmt`.', vi: 'Chạy `nix fmt`.' },
          validate: ({ result }) => !result.error && result.output.includes('Formatted'),
        },
      },
    ],
  },
  {
    id: 'm5-05-dev-shells',
    moduleId: 5,
    order: 11,
    title: { en: 'Dev Workflow: nix develop, direnv & devenv', vi: 'Môi trường Dev: nix develop, direnv & devenv' },
    shortTitle: { en: 'Dev Shells & devenv', vi: 'Dev Shells & devenv' },
    commands: ['nix develop', 'direnv', 'devenv'],
    diagramKind: 'nix-flake',
    scenario: 'nix-flake-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Once your flake passes `nix flake check`, put it to work daily: enter `devShells`, automate loading with `direnv`, and start managed local databases with `devenv`.',
        vi: 'Khi Flake đã vượt qua `nix flake check`, hãy đưa vào quy trình hằng ngày: vào `devShell`, tự động nạp với `direnv` và bật dịch vụ dự án bằng `devenv`.',
      },
      realWorldWhy: {
        en: 'Replaces manual `brew`/`apt` installs and heavy `docker-compose` dev stacks with instant, reproducible project environments.',
        vi: 'Thay thế cài tay `brew`/`apt` và `docker-compose` rườm rà bằng môi trường lập trình đồng nhất tức thì cho cả team.',
      },
      concepts: ['nix develop', 'mkShell', 'direnv allow', 'devenv init & up'],
    },
    steps: [
      {
        id: 'm5-05-s1',
        title: { en: 'Enter the Project devShell With nix develop', vi: 'Vào devShell dự án với nix develop' },
        badge: { en: 'Shell', vi: 'Shell' },
        narrative: {
          en: 'Enter `/home/zoo/project`’s pinned toolchain (`nodejs`, `rustc`, `ripgrep`) directly without installing compilers globally.',
          vi: 'Nạp ngay bộ công cụ đã khóa của `/home/zoo/project` (`nodejs`, `rustc`, `ripgrep`) mà không làm bẩn `$PATH` hệ thống.',
        },
        codeWalkthrough: {
          title: { en: 'devShells & .envrc pairing', vi: 'Ghép devShells trong flake.nix với .envrc' },
          language: 'nix',
          filename: '~/project/flake.nix',
          lines: [
            { line: 'devShells.x86_64-linux.default = nixpkgs.legacyPackages.x86_64-linux.mkShell {', note: { en: 'Defines the default development shell for `nix develop`.', vi: 'Định nghĩa dev shell mặc định cho lệnh `nix develop`.' } },
            { line: '  packages = with nixpkgs.legacyPackages.x86_64-linux; [ nodejs rustc ripgrep ];', note: { en: 'Injects pinned binaries onto `$PATH` inside the shell.', vi: 'Chèn đúng phiên bản các gói đã khóa vào `$PATH` của shell.' }, highlight: true },
            { line: '};', note: { en: 'Pairs with `.envrc` containing `use flake` for `direnv`.', vi: 'Kết hợp với file `.envrc` ghi `use flake` để `direnv` tự nạp.' } },
          ],
        },
        task: {
          prompt: { en: 'Activate the flake dev shell with `nix develop`.', vi: 'Kích hoạt `devShell` của flake bằng `nix develop`.' },
          suggestedCmd: 'nix develop',
          hint: { en: 'Run `nix develop`.', vi: 'Chạy `nix develop`.' },
          validate: ({ result }) =>
            !result.error && (result.nextState.nix?.activeDevShell.length ?? 0) > 0,
        },
      },
      {
        id: 'm5-05-s2',
        title: { en: 'Automate Shell Activation With direnv', vi: 'Tự động nạp môi trường bằng direnv' },
        badge: { en: 'direnv', vi: 'direnv' },
        narrative: {
          en: '`.envrc` already contains `use flake`. Authorize it once with `direnv allow` so `nix-direnv` caches and reloads the `devShell` automatically on `cd`.',
          vi: 'File `.envrc` đã ghi `use flake`. Cấp quyền một lần bằng `direnv allow` để `nix-direnv` lưu cache `devShell` và tự động nạp mỗi khi bạn `cd` vào thư mục.',
        },
        task: {
          prompt: { en: 'Trust `.envrc` with `direnv allow`.', vi: 'Cấp quyền cho `.envrc` bằng `direnv allow`.' },
          suggestedCmd: 'direnv allow',
          hint: { en: 'Run `direnv allow`.', vi: 'Chạy `direnv allow`.' },
          validate: ({ result }) =>
            !result.error && Boolean(result.nextState.nix?.direnvAllowed),
        },
      },
      {
        id: 'm5-05-s3',
        title: { en: 'Scaffold Managed Services With devenv init', vi: 'Khởi tạo dịch vụ nền với devenv init' },
        badge: { en: 'devenv', vi: 'devenv' },
        narrative: {
          en: 'When a project needs PostgreSQL or Redis alongside language runtimes, `devenv init` scaffolds clean `devenv.nix` modules.',
          vi: 'Khi dự án cần thêm PostgreSQL hoặc Redis, `devenv init` tạo sẵn `devenv.nix` với cú pháp khai báo gọn nhẹ.',
        },
        task: {
          prompt: { en: 'Initialize `devenv.nix` in the project with `devenv init`.', vi: 'Khởi tạo `devenv.nix` trong dự án bằng `devenv init`.' },
          suggestedCmd: 'devenv init',
          hint: { en: 'Run `devenv init`.', vi: 'Chạy `devenv init`.' },
          validate: ({ result }) => !result.error && result.output.includes('devenv.nix'),
        },
      },
      {
        id: 'm5-05-s4',
        title: { en: 'Boot Local Services With devenv up', vi: 'Khởi chạy dịch vụ cục bộ với devenv up' },
        badge: { en: 'Services', vi: 'Dịch vụ' },
        narrative: {
          en: 'Start the declared services (`postgres` and `redis`) natively via `process-compose` using `devenv up`.',
          vi: 'Khởi chạy các dịch vụ đã khai báo (`postgres` và `redis`) trực tiếp qua `process-compose` bằng `devenv up`.',
        },
        task: {
          prompt: { en: 'Launch local project services with `devenv up`.', vi: 'Chạy các dịch vụ dự án bằng `devenv up`.' },
          suggestedCmd: 'devenv up',
          hint: { en: 'Run `devenv up`.', vi: 'Chạy `devenv up`.' },
          validate: ({ result }) => !result.error && result.output.includes('postgres:5432 ready'),
        },
      },
    ],
  },
  {
    id: 'm5-06-profiles-gc',
    moduleId: 5,
    order: 12,
    title: { en: 'Profile Generations, Rollback & Store GC', vi: 'Profile, Rollback & Dọn rác /nix/store' },
    shortTitle: { en: 'Profiles & GC', vi: 'Profile & Dọn rác' },
    commands: ['nix profile', 'nix-collect-garbage'],
    diagramKind: 'nix-generations',
    scenario: 'nix-store-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Project dev shells stay inside a repository, while your user profile manages daily CLI tools with versioned symlinks and safe garbage collection.',
        vi: 'Dev shell chỉ gắn với từng repo, còn user profile quản lý công cụ CLI toàn tài khoản qua generation symlink và dọn rác GC an toàn.',
      },
      realWorldWhy: {
        en: 'Understanding how GC roots protect active generations prevents accidental breakage while freeing gigabytes of old builds.',
        vi: 'Hiểu cơ chế GC root giúp bạn tự tin rollback tức thì lẫn giải phóng hàng GB ổ đĩa một cách an toàn.',
      },
      concepts: ['nix profile list/install/remove', 'nix profile rollback', 'GC roots', 'nix-collect-garbage -d'],
    },
    steps: [
      {
        id: 'm5-06-s1',
        title: { en: 'Inspect Active Profile Packages', vi: 'Liệt kê các gói trong Profile' },
        badge: { en: 'Inspect', vi: 'Kiểm tra' },
        narrative: {
          en: '`~/.nix-profile` is a versioned symlink pointer. List packages currently linked into your active profile generation.',
          vi: '`~/.nix-profile` là symlink phiên bản hóa. Hãy liệt kê mọi gói đang được gắn vào generation profile hiện tại.',
        },
        task: {
          prompt: { en: 'Inspect installed profile packages with `nix profile list`.', vi: 'Liệt kê các gói trong profile bằng `nix profile list`.' },
          suggestedCmd: 'nix profile list',
          hint: { en: 'Run `nix profile list`.', vi: 'Chạy `nix profile list`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'nix-profile' &&
            result.action.nixSubcommand === 'list' &&
            result.output.includes('git'),
        },
      },
      {
        id: 'm5-06-s2',
        title: { en: 'Install Into New Generation', vi: 'Cài gói tạo Generation mới' },
        badge: { en: 'Install', vi: 'Cài đặt' },
        narrative: {
          en: 'Install `htop` into your user profile. Nix creates generation 3 and switches `~/.nix-profile` atomically without overwriting prior generations.',
          vi: 'Cài `htop` vào user profile. Nix tạo generation 3 và chuyển symlink `~/.nix-profile` sang bản mới mà giữ nguyên các bản cũ.',
        },
        task: {
          prompt: { en: 'Install `nixpkgs#htop` with `nix profile install nixpkgs#htop`.', vi: 'Cài `nixpkgs#htop` bằng `nix profile install nixpkgs#htop`.' },
          suggestedCmd: 'nix profile install nixpkgs#htop',
          hint: { en: 'Run `nix profile install nixpkgs#htop`.', vi: 'Chạy `nix profile install nixpkgs#htop`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'nix-profile' &&
            (result.nextState.nix?.profilePackages.includes('htop') ?? false),
        },
      },
      {
        id: 'm5-06-s3',
        title: { en: 'Remove Without Deleting Store Paths', vi: 'Gỡ khỏi Profile mà chưa xóa Store' },
        badge: { en: 'Remove', vi: 'Gỡ gói' },
        narrative: {
          en: 'Remove `htop` from your active profile. Notice `/nix/store` keeps `htop` intact because generation 3 still references it as a GC root.',
          vi: 'Gỡ `htop` khỏi profile đang dùng. Kho `/nix/store` vẫn giữ nguyên `htop` vì generation 3 còn giữ tham chiếu GC root.',
        },
        task: {
          prompt: { en: 'Remove `htop` with `nix profile remove htop`.', vi: 'Gỡ `htop` bằng `nix profile remove htop`.' },
          suggestedCmd: 'nix profile remove htop',
          hint: { en: 'Run `nix profile remove htop`.', vi: 'Chạy `nix profile remove htop`.' },
          validate: ({ result }) =>
            !result.error &&
            result.action.type === 'nix-profile' &&
            result.action.nixSubcommand === 'remove' &&
            !(result.nextState.nix?.profilePackages.includes('htop') ?? true),
        },
      },
      {
        id: 'm5-06-s4',
        title: { en: 'Instant Rollback to Previous Generation', vi: 'Rollback tức thì về Generation trước' },
        badge: { en: 'Rollback', vi: 'Khôi phục' },
        narrative: {
          en: 'Flip `~/.nix-profile` back to the prior generation instantly with zero re-download.',
          vi: 'Lật symlink `~/.nix-profile` về generation ngay trước đó tức thì mà không cần tải lại gói.',
        },
        task: {
          prompt: { en: 'Restore the prior profile generation with `nix profile rollback`.', vi: 'Quay về generation ngay trước đó bằng `nix profile rollback`.' },
          suggestedCmd: 'nix profile rollback',
          hint: { en: 'Run `nix profile rollback`.', vi: 'Chạy `nix profile rollback`.' },
          validate: ({ prevState, result }) =>
            !result.error &&
            result.action.type === 'nix-profile' &&
            result.action.nixSubcommand === 'rollback' &&
            result.nextState.nix?.activeProfileGen !== prevState.nix?.activeProfileGen,
        },
      },
      {
        id: 'm5-06-s5',
        title: { en: 'Delete Old Generations & Collect Store Garbage', vi: 'Xóa Generation cũ & Thu gom rác Store' },
        badge: { en: 'GC Cleanup', vi: 'Dọn rác GC' },
        narrative: {
          en: 'Run `nix-collect-garbage -d` to prune old generations and reclaim every unreachable path in `/nix/store`.',
          vi: 'Chạy `nix-collect-garbage -d` để xóa liên kết generation cũ trước, rồi dọn sạch mọi đường dẫn `/nix/store` không còn được dùng.',
        },
        task: {
          prompt: { en: 'Remove old generations and collect unreferenced store paths with `nix-collect-garbage -d`.', vi: 'Xóa generation cũ và thu gom rác `/nix/store` bằng `nix-collect-garbage -d`.' },
          suggestedCmd: 'nix-collect-garbage -d',
          hint: { en: 'Run `nix-collect-garbage -d`.', vi: 'Chạy `nix-collect-garbage -d`.' },
          validate: ({ result }) =>
            !result.error && result.action.type === 'nix-gc' && result.output.includes('store paths deleted'),
        },
      },
    ],
  },
];

export const QUIZ_5: QuizDef = {
  id: 'quiz-5',
  moduleId: 5,
  title: { en: 'Quiz 5: Nix Store, Language & Flakes', vi: 'Kiểm tra 5: Nix Store & Flakes' },
  description: {
    en: 'Verify your understanding of /nix/store immutability, ephemeral shells, pure Nix expressions, Flakes, and GC roots.',
    vi: 'Kiểm tra kiến thức về tính bất biến của /nix/store, shell tạm, ngôn ngữ hàm Nix, Flakes và cơ chế dọn rác GC.',
  },
  questions: [
    {
      id: 'q5-1',
      kind: 'choice',
      prompt: {
        en: 'Why can two incompatible versions of OpenSSL coexist safely in `/nix/store`?',
        vi: 'Vì sao hai phiên bản OpenSSL xung đột nhau vẫn có thể tồn tại an toàn cùng lúc trong `/nix/store`?',
      },
      options: [
        { en: 'Nix runs every package inside a separate Docker VM', vi: 'Nix chạy mỗi gói bên trong một máy ảo Docker riêng' },
        { en: 'Each package lives at `/nix/store/<input-hash>-<name>-<ver>` and never shares mutable `/usr/lib` paths', vi: 'Mỗi gói nằm tại `/nix/store/<input-hash>-<name>-<ver>` riêng biệt và không dùng chung `/usr/lib`' },
        { en: 'Nix renames the binary extension automatically', vi: 'Nix tự động đổi phần mở rộng tên file' },
      ],
      correctIndex: 1,
      explanation: {
        en: 'Content/input-addressed hashing ensures every distinct dependency graph gets its own immutable store directory.',
        vi: 'Mã hash tính từ toàn bộ đầu vào và phụ thuộc đảm bảo mỗi biến thể có một thư mục bất biến riêng.',
      },
    },
    {
      id: 'q5-2',
      kind: 'input',
      prompt: {
        en: 'Write the Flakes CLI command to run `cowsay` once from `nixpkgs` without permanently installing it.',
        vi: 'Viết lệnh Flakes CLI để chạy thử `cowsay` từ `nixpkgs` một lần mà không cài vĩnh viễn.',
      },
      placeholder: 'nix ...',
      acceptedPatterns: ['^nix\\s+run\\s+nixpkgs#cowsay\\s*$'],
      exampleAnswer: 'nix run nixpkgs#cowsay',
      explanation: {
        en: '`nix run nixpkgs#<pkg>` realizes the derivation (if needed) and runs its default binary immediately.',
        vi: '`nix run nixpkgs#<pkg>` tải/build gói vào store nếu chưa có rồi chạy thẳng file thực thi của nó.',
      },
    },
    {
      id: 'q5-3',
      kind: 'choice',
      prompt: {
        en: 'Which file pins exact Git commit revisions and SHA-256 hashes for all inputs of a Flake?',
        vi: 'Tập tin nào ghim chính xác mã commit Git và mã hash SHA-256 cho mọi đầu vào của Flake?',
      },
      options: [
        { en: 'flake.lock', vi: 'flake.lock' },
        { en: '.bashrc', vi: '.bashrc' },
        { en: '/etc/fstab', vi: '/etc/fstab' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Commit `flake.lock` alongside `flake.nix` so CI and teammates resolve identical Nixpkgs commits.',
        vi: 'Hãy commit `flake.lock` cùng với `flake.nix` để CI và đồng đội build từ cùng một trạng thái Nixpkgs.',
      },
    },
    {
      id: 'q5-4',
      kind: 'input',
      prompt: {
        en: 'Which command advances `flake.lock` to newer upstream revisions?',
        vi: 'Lệnh nào cập nhật `flake.lock` lên phiên bản mới nhất từ upstream?',
      },
      placeholder: 'nix flake ...',
      acceptedPatterns: ['^nix\\s+flake\\s+update\\s*$'],
      exampleAnswer: 'nix flake update',
      explanation: {
        en: '`nix flake update` updates all inputs in `flake.lock` intentionally without touching unrelated OS state.',
        vi: '`nix flake update` chỉ cập nhật lockfile một cách có chủ đích và có thể rollback qua Git.',
      },
    },
    {
      id: 'q5-5',
      kind: 'choice',
      prompt: {
        en: 'What web tool acts like "Hoogle for Nix" so you can search `lib` and `builtins` functions?',
        vi: 'Công cụ web nào đóng vai trò như "Hoogle cho Nix" để tra cứu các hàm `lib` và `builtins`?',
      },
      options: [
        { en: 'Noogle (noogle.dev)', vi: 'Noogle (noogle.dev)' },
        { en: 'crontab.guru', vi: 'crontab.guru' },
        { en: 'caniuse.com', vi: 'caniuse.com' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Noogle (`noogle.dev`) indexes Nixpkgs `lib` and `builtins` by name, docs, and type signature.',
        vi: 'Noogle (`noogle.dev`) lập chỉ mục toàn bộ thư viện hàm `lib` và `builtins` của Nix theo tên và chữ ký kiểu.',
      },
    },
    {
      id: 'q5-6',
      kind: 'input',
      prompt: {
        en: 'Type the command to delete old profile/system generations AND reclaim unreferenced `/nix/store` disk space.',
        vi: 'Gõ lệnh xóa các generation cũ VÀ dọn sạch đường dẫn `/nix/store` không còn được tham chiếu.',
      },
      placeholder: 'nix-collect-garbage ...',
      acceptedPatterns: ['^nix-collect-garbage\\s+(-d|--delete-old)\\s*$'],
      exampleAnswer: 'nix-collect-garbage -d',
      explanation: {
        en: 'Adding `-d` removes old generations first so their unique store dependencies become unreachable and eligible for deletion.',
        vi: 'Cờ `-d` xóa liên kết các generation cũ trước, biến những gói chỉ riêng chúng dùng thành rác có thể thu hồi.',
      },
    },
    {
      id: 'q5-7',
      kind: 'input',
      prompt: {
        en: 'Inside a Git repo, `nix flake check` fails because `untracked-mod.nix` is untracked. Type the command to make it visible to Flakes.',
        vi: 'Trong repo Git, `nix flake check` báo lỗi vì `untracked-mod.nix` chưa được theo dõi. Gõ lệnh giúp Flake đọc được file này.',
      },
      placeholder: 'git add ...',
      acceptedPatterns: ['^git\\s+add\\s+(untracked-mod\\.nix|\\.|--all|-A)\\s*$'],
      exampleAnswer: 'git add untracked-mod.nix',
      explanation: {
        en: 'Flakes only evaluate Git-tracked files in a Git repository; staging with `git add` lets `nix flake check` succeed.',
        vi: 'Flake chỉ đọc các file đã theo dõi trong Git repo; stage bằng `git add` giúp `nix flake check` đánh giá thành công.',
      },
    },
    {
      id: 'q5-8',
      kind: 'choice',
      prompt: {
        en: 'Which statement accurately pairs Nix expression evaluation (`let ... in`, `builtins`) with reproducible dev environments (`direnv`, `devenv`)?',
        vi: 'Nhận định nào mô tả chính xác sự kết hợp giữa biểu thức Nix (`let ... in`, `builtins`) và môi trường dev (`direnv`, `devenv`)?',
      },
      options: [
        {
          en: '`let ... in` and `builtins` evaluate pure immutable values (`nix eval`), while `direnv allow` auto-loads a `devShell` and `devenv up` starts local services like Postgres',
          vi: '`let ... in` và `builtins` tính toán giá trị bất biến thuần khiết (`nix eval`), còn `direnv allow` tự nạp `devShell` và `devenv up` bật dịch vụ như Postgres',
        },
        {
          en: '`let ... in` mutates `/etc/passwd` directly, while `devenv` compiles a new Linux kernel on every `cd`',
          vi: '`let ... in` sửa trực tiếp `/etc/passwd`, còn `devenv` biên dịch lại kernel Linux mỗi lần `cd`',
        },
        {
          en: '`builtins.length` overwrites `flake.lock`, while `direnv allow` deletes `/nix/store`',
          vi: '`builtins.length` ghi đè `flake.lock`, còn `direnv allow` xóa sạch `/nix/store`',
        },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Pure Nix expressions (`let ... in`, `builtins`) declare immutable values, while `direnv` + `devenv` automate shell entry and managed project services.',
        vi: 'Biểu thức Nix thuần (`let ... in`, `builtins`) khai báo giá trị bất biến, còn `direnv` + `devenv` tự động hóa nạp shell và chạy dịch vụ dự án.',
      },
    },
    {
      id: 'q5-9',
      kind: 'choice',
      prompt: {
        en: 'Which statement accurately describes the 3 meanings of "Nix" and the header `{ pkgs, lib, ... }:`?',
        vi: 'Phát biểu nào mô tả đúng 3 tầng nghĩa của "Nix" và ý nghĩa phần đầu `{ pkgs, lib, ... }:`?',
      },
      options: [
        {
          en: 'Nix is (1) a lazy functional config language, (2) a sandboxed package manager into `/nix/store`, and (3) Nixpkgs/NixOS; `{ pkgs, lib, ... }:` is a single-argument function destructuring an attribute set',
          vi: 'Nix gồm (1) ngôn ngữ cấu hình hàm lười, (2) trình quản lý gói build vào `/nix/store`, và (3) kho Nixpkgs/HĐH NixOS; `{ pkgs, lib, ... }:` là hàm một tham số giải cấu trúc attribute set',
        },
        {
          en: 'Nix is only a Linux distribution, and lists must separate elements with commas `[ "a", "b" ]`',
          vi: 'Nix chỉ là một bản distro Linux, và danh sách bắt buộc ngăn cách bằng dấu phẩy `[ "a", "b" ]`',
        },
        {
          en: '`...` automatically deletes all untracked files in `/home`',
          vi: '`...` tự động xóa mọi file chưa track trong `/home`',
        },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Every Nix module header `{ pkgs, lib, ... }:` is a pure function receiving one attribute set (comma-separated formal args, `...` ignoring extra keys), while Nix lists use whitespace `[ "a" "b" ]`.',
        vi: 'Chữ ký `{ pkgs, lib, ... }:` là một hàm nhận duy nhất một attribute set (tham số hàm cách bằng `,` và `...` bỏ qua khóa dư), còn list Nix cách nhau bằng dấu cách `[ "a" "b" ]`.',
      },
    },
  ],
};
