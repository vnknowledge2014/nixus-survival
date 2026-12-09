import { getNode } from '../linux/vfs';
import type { LessonDef, QuizDef } from './types';

export const MODULE_10_LESSONS: LessonDef[] = [
  {
    id: 'm10-01-stdenv-derivations',
    moduleId: 10,
    order: 1,
    title: {
      en: 'stdenv.mkDerivation & 6 Build Phases',
      vi: 'stdenv.mkDerivation & 6 Pha Build Chuẩn',
    },
    shortTitle: {
      en: 'stdenv & Phases',
      vi: 'stdenv & 6 Pha',
    },
    commands: ['cat', 'nix eval'],
    diagramKind: 'nix-derivation',
    scenario: 'nix-derivation-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'In Module 6 you ran `nix build` on existing flakes. Now you open `default.nix` to see how `stdenv.mkDerivation` actually turns pure Nix expressions into reproducible `/nix/store` packages.',
        vi: 'Ở Module 6 bạn đã chạy `nix build` trên Flake có sẵn. Giờ bạn sẽ mở `default.nix` để hiểu cách `stdenv.mkDerivation` biến biểu thức Nix thuần khiết thành gói trong `/nix/store`.',
      },
      realWorldWhy: {
        en: 'Whenever an internal service or upstream C/Rust tool is missing from `nixpkgs`, production engineers write `stdenv.mkDerivation` recipes so CI runners and developer laptops compile identical binaries.',
        vi: 'Khi công cụ nội bộ hoặc phần mềm mới chưa có trên `nixpkgs`, kỹ sư hạ tầng viết công thức `stdenv.mkDerivation` để CI và máy cá nhân biên dịch ra binary giống nhau từng bit.',
      },
      concepts: [
        'stdenv.mkDerivation',
        'pname / version / src',
        '6 stdenv phases',
        'builtins.attrNames',
      ],
      prereqHint: {
        en: 'Builds on Module 5 (`nix eval`, attribute sets) and Module 6 (`nix build`).',
        vi: 'Nối tiếp Module 5 (`nix eval`, attribute set) và Module 6 (`nix build`).',
      },
    },
    steps: [
      {
        id: 'm10-01-s1',
        title: {
          en: 'Anatomy of a stdenv Derivation',
          vi: 'Cấu trúc một Derivation chuẩn stdenv',
        },
        badge: { en: 'Packaging', vi: 'Đóng gói' },
        narrative: {
          en: 'Inspect `default.nix` in `/home/zoo/pkg-lab`. Every `stdenv.mkDerivation` build executes 6 sequential phases inside an isolated sandbox: `unpackPhase` -> `patchPhase` -> `configurePhase` -> `buildPhase` -> `checkPhase` -> `installPhase` (plus `fixupPhase`).',
          vi: 'Đọc `default.nix` trong `/home/zoo/pkg-lab`. Mọi gói dùng `stdenv.mkDerivation` đều chạy 6 pha tuần tự trong sandbox cô lập: `unpackPhase` -> `patchPhase` -> `configurePhase` -> `buildPhase` -> `checkPhase` -> `installPhase` (và `fixupPhase`).',
        },
        codeWalkthrough: {
          title: {
            en: 'default.nix — stdenv.mkDerivation Anatomy',
            vi: 'default.nix — Giải phẫu stdenv.mkDerivation',
          },
          language: 'nix',
          filename: 'default.nix',
          lines: [
            {
              line: '{ pkgs ? import <nixpkgs> {} }:',
              note: {
                en: 'Function header accepting `pkgs` (injected cleanly by `flake.nix` or `callPackage`).',
                vi: 'Hàm nhận tham số `pkgs` (được `flake.nix` hoặc `callPackage` truyền vào).',
              },
            },
            {
              line: 'pkgs.stdenv.mkDerivation {',
              highlight: true,
              note: {
                en: 'Wraps low-level `derivation` with GCC/Clang toolchain and the 6 phases (`unpackPhase` -> `installPhase`).',
                vi: 'Bọc `derivation` gốc cùng trình biên dịch và 6 pha chuẩn (`unpackPhase` -> `installPhase`).',
              },
            },
            {
              line: '  pname = "zoo-hello";',
              highlight: true,
              note: {
                en: 'Canonical package name; combined with `version` to name `/nix/store/<hash>-zoo-hello-0.1.0`.',
                vi: 'Tên gói chuẩn; ghép với `version` để tạo đường dẫn `/nix/store/<hash>-zoo-hello-0.1.0`.',
              },
            },
            {
              line: '  version = "0.1.0";',
              note: {
                en: 'Package version string; changing it recomputes the `.drv` input hash.',
                vi: 'Chuỗi phiên bản; thay đổi giá trị này sẽ làm đổi mã hash `.drv`.',
              },
            },
            {
              line: '  src = ./.;',
              note: {
                en: 'Pure local source directory copied read-only into `/nix/store` before `unpackPhase`.',
                vi: 'Thư mục mã nguồn cục bộ được chép dạng chỉ-đọc vào `/nix/store` trước `unpackPhase`.',
              },
            },
            {
              line: '  sha256 = lib.fakeHash;',
              highlight: true,
              note: {
                en: 'Source integrity checksum verified by Nix before any build phase is allowed to run.',
                vi: 'Mã kiểm tra toàn vẹn đầu vào mà Nix đối chiếu trước khi cho chạy các pha build.',
              },
            },
          ],
        },
        task: {
          prompt: {
            en: 'Print `default.nix` with `cat default.nix` to inspect the derivation recipe.',
            vi: 'Hiển thị `default.nix` bằng `cat default.nix` để xem công thức đóng gói.',
          },
          suggestedCmd: 'cat default.nix',
          hint: {
            en: 'Run `cat default.nix`.',
            vi: 'Chạy `cat default.nix`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('stdenv.mkDerivation'),
        },
      },
      {
        id: 'm10-01-s2',
        title: {
          en: 'Evaluate Pure Derivation Bindings',
          vi: 'Đánh giá Biến cục bộ trong Derivation',
        },
        badge: { en: 'Eval', vi: 'Đánh giá' },
        narrative: {
          en: 'Before Nix launches a compiler, it evaluates pure Nix expressions (`let ... in ...`) to compute metadata, URLs, and build flags without touching disk or network.',
          vi: 'Trước khi gọi trình biên dịch, Nix đánh giá biểu thức thuần (`let ... in ...`) để tính tên gói, URL và cờ biên dịch mà không chạm tới ổ đĩa hay mạng.',
        },
        task: {
          prompt: {
            en: 'Evaluate the `pname` binding using `nix eval --expr \'let pname = "zoo-hello"; version = "0.1.0"; in pname\'`.',
            vi: 'Tính giá trị biến `pname` bằng `nix eval --expr \'let pname = "zoo-hello"; version = "0.1.0"; in pname\'`.',
          },
          suggestedCmd: 'nix eval --expr \'let pname = "zoo-hello"; version = "0.1.0"; in pname\'',
          hint: {
            en: 'Run `nix eval --expr \'let pname = "zoo-hello"; version = "0.1.0"; in pname\'`.',
            vi: 'Chạy `nix eval --expr \'let pname = "zoo-hello"; version = "0.1.0"; in pname\'`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('zoo-hello'),
        },
      },
      {
        id: 'm10-01-s3',
        title: {
          en: 'Inspect Derivation Attribute Keys',
          vi: 'Kiểm tra Các Thuộc tính của Derivation',
        },
        badge: { en: 'Introspect', vi: 'Nội soi' },
        narrative: {
          en: '`stdenv.mkDerivation` consumes an attribute set containing metadata (`pname`, `version`) and dependency lists (`nativeBuildInputs` for build tools vs `buildInputs` for runtime libraries). List attribute keys with `builtins.attrNames`.',
          vi: '`stdenv.mkDerivation` nhận một attribute set chứa metadata (`pname`, `version`) và danh sách phụ thuộc (`nativeBuildInputs` cho công cụ build và `buildInputs` cho thư viện chạy). Dùng `builtins.attrNames` để liệt kê khóa.',
        },
        task: {
          prompt: {
            en: 'Inspect attribute keys with `nix eval --expr \'builtins.attrNames { pname = 1; version = 2; buildInputs = 3; }\'`.',
            vi: 'Liệt kê các khóa bằng `nix eval --expr \'builtins.attrNames { pname = 1; version = 2; buildInputs = 3; }\'`.',
          },
          suggestedCmd: "nix eval --expr 'builtins.attrNames { pname = 1; version = 2; buildInputs = 3; }'",
          hint: {
            en: "Run `nix eval --expr 'builtins.attrNames { pname = 1; version = 2; buildInputs = 3; }'`.",
            vi: "Chạy `nix eval --expr 'builtins.attrNames { pname = 1; version = 2; buildInputs = 3; }'`.",
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('"buildInputs"'),
        },
      },
    ],
  },
  {
    id: 'm10-02-fod-fakehash-fix',
    moduleId: 10,
    order: 2,
    title: {
      en: 'Fixed-Output Derivations & SRI Hash Debugging',
      vi: 'Fixed-Output Derivation & Sửa lỗi Hash SRI',
    },
    shortTitle: {
      en: 'FOD & Hash Fix',
      vi: 'FOD & Sửa Hash',
    },
    commands: ['nix build', 'sed -i'],
    diagramKind: 'nix-derivation',
    scenario: 'nix-derivation-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'You spotted `sha256 = lib.fakeHash;` inside `default.nix` in Lesson 1. Now you will trigger the build failure it causes and patch it with the real SRI hash.',
        vi: 'Ở bài trước bạn thấy dòng `sha256 = lib.fakeHash;` trong `default.nix`. Bây giờ bạn sẽ chạy build để xem lỗi mismatch và thay bằng mã hash SRI thật.',
      },
      realWorldWhy: {
        en: 'Nix disables internet access inside build sandboxes to guarantee reproducibility. Fixed-Output Derivations (FODs like `fetchFromGitHub`) are granted network access solely because Nix verifies their output against an exact cryptographic SRI hash.',
        vi: 'Nix cắt mạng hoàn toàn trong sandbox khi build để bảo đảm tái lập. Fixed-Output Derivation (FOD như `fetchFromGitHub`) là ngoại lệ duy nhất được phép tải mạng vì Nix kiểm chứng kết quả bằng mã băm SRI chính xác.',
      },
      concepts: [
        'Fixed-Output Derivation (FOD)',
        'lib.fakeHash',
        'SRI sha256-...=',
        'Sandbox Network Isolation',
      ],
      prereqHint: {
        en: 'Uses `sed -i` from Module 04B (`m7-02`) together with `nix build`.',
        vi: 'Kết hợp `sed -i` từ Module 04B (`m7-02`) cùng với `nix build`.',
      },
    },
    steps: [
      {
        id: 'm10-02-s1',
        title: {
          en: 'Trigger the FOD Hash Mismatch',
          vi: 'Gặp lỗi Lệch Hash của Fixed-Output Derivation',
        },
        badge: { en: 'Debug', vi: 'Gỡ lỗi' },
        narrative: {
          en: 'Packagers intentionally start with `lib.fakeHash` (all-zero `sha256-AAAA...=`) so Nix downloads the source once inside the FOD sandbox and reports the real `got:` SRI hash. Run `nix build` to capture the mismatch.',
          vi: 'Người đóng gói thường đặt tạm `lib.fakeHash` (`sha256-AAAA...=`) để Nix tải mã nguồn trong FOD và báo lại giá trị `got:` thật. Hãy chạy `nix build` để đọc mã hash thật.',
        },
        codeWalkthrough: {
          title: {
            en: 'Fixed-Output Derivation (FOD) Hash Flow',
            vi: 'Luồng kiểm chứng Hash của Fixed-Output Derivation',
          },
          language: 'nix',
          filename: 'fod-example.nix',
          lines: [
            {
              line: 'src = pkgs.fetchFromGitHub {',
              highlight: true,
              note: {
                en: 'Produces an FOD: network access is permitted ONLY because the output hash is known upfront.',
                vi: 'Tạo FOD: chỉ được phép truy cập mạng vì đầu ra đã được khóa trước bằng mã hash.',
              },
            },
            {
              line: '  owner = "zoo-org"; repo = "zoo-hello";',
              note: {
                en: 'Source coordinates; Nix checks the resulting bytes rather than trusting the remote server.',
                vi: 'Tọa độ tải mã nguồn; Nix kiểm tra nội dung tải về thay vì tin tưởng mù quáng server.',
              },
            },
            {
              line: '  rev = "v0.1.0";',
              note: {
                en: 'Immutable Git tag or commit SHA.',
                vi: 'Thẻ Git hoặc mã commit SHA cố định.',
              },
            },
            {
              line: '  hash = lib.fakeHash;',
              highlight: true,
              note: {
                en: 'Placeholder `sha256-AAAA...=`: causes a deterministic `hash mismatch` printing `got: sha256-...=`.',
                vi: 'Giá trị giả `sha256-AAAA...=`: cố tình gây `hash mismatch` để lộ mã `got: sha256-...=`.',
              },
            },
            {
              line: '};',
              note: {
                en: 'Once patched with the `got:` SRI hash, future builds are verified and cached in `/nix/store`.',
                vi: 'Sau khi thay bằng mã SRI ở dòng `got:`, các lần build sau được kiểm chứng và cache an toàn.',
              },
            },
          ],
        },
        task: {
          challengeKind: 'fix-bug',
          symptom: {
            en: 'Fixed-Output Derivation placeholder `lib.fakeHash` causes a deterministic hash mismatch on `nix build`!',
            vi: 'Giá trị tạm `lib.fakeHash` trong Fixed-Output Derivation gây lỗi lệch mã băm (hash mismatch) khi chạy `nix build`!',
          },
          prompt: {
            en: 'Run `nix build` to inspect the deterministic `hash mismatch` and reveal the real `got:` SRI hash.',
            vi: 'Chạy `nix build` để xem thông báo lỗi `hash mismatch` và lấy chuỗi hash SRI thật ở dòng `got:`.',
          },
          suggestedCmd: 'nix build',
          hint: {
            en: 'Run `nix build`.',
            vi: 'Chạy `nix build`.',
          },
          validate: ({ result }) =>
            Boolean(result.error && result.error.includes('hash mismatch')),
        },
      },
      {
        id: 'm10-02-s2',
        title: {
          en: 'Patch default.nix With the Real SRI Hash',
          vi: 'Cập nhật default.nix Bằng Mã Hash SRI Thật',
        },
        badge: { en: 'Fix', vi: 'Sửa lỗi' },
        narrative: {
          en: 'Nix printed `got: sha256-mG9vN2xQ8rT1wK4zB7cP3yH6dJ0eL5aF2uI8oX9nS0M=`. Replace `lib.fakeHash` in `default.nix` with that quoted SRI string using `sed -i`.',
          vi: 'Nix vừa báo `got: sha256-mG9vN2xQ8rT1wK4zB7cP3yH6dJ0eL5aF2uI8oX9nS0M=`. Hãy dùng `sed -i` thay `lib.fakeHash` trong `default.nix` bằng chuỗi hash SRI trong ngoặc kép.',
        },
        task: {
          prompt: {
            en: 'Patch `default.nix` via `sed -i \'s/lib.fakeHash/"sha256-mG9vN2xQ8rT1wK4zB7cP3yH6dJ0eL5aF2uI8oX9nS0M="/\' default.nix`.',
            vi: 'Cập nhật `default.nix` bằng `sed -i \'s/lib.fakeHash/"sha256-mG9vN2xQ8rT1wK4zB7cP3yH6dJ0eL5aF2uI8oX9nS0M="/\' default.nix`.',
          },
          suggestedCmd:
            'sed -i \'s/lib.fakeHash/"sha256-mG9vN2xQ8rT1wK4zB7cP3yH6dJ0eL5aF2uI8oX9nS0M="/\' default.nix',
          hint: {
            en: 'Run `sed -i \'s/lib.fakeHash/"sha256-mG9vN2xQ8rT1wK4zB7cP3yH6dJ0eL5aF2uI8oX9nS0M="/\' default.nix`.',
            vi: 'Chạy `sed -i \'s/lib.fakeHash/"sha256-mG9vN2xQ8rT1wK4zB7cP3yH6dJ0eL5aF2uI8oX9nS0M="/\' default.nix`.',
          },
          validate: ({ result }) =>
            !result.error &&
            (getNode(result.nextState.root, '/home/zoo/pkg-lab/default.nix')?.content?.includes(
              'sha256-mG9vN2xQ8rT1wK4zB7cP3yH6dJ0eL5aF2uI8oX9nS0M=',
            ) ??
              false),
        },
      },
      {
        id: 'm10-02-s3',
        title: {
          en: 'Verify All 6 stdenv Phases Succeed',
          vi: 'Xác minh 6 Pha stdenv Biên dịch Thành công',
        },
        badge: { en: 'Verify', vi: 'Xác minh' },
        narrative: {
          en: 'Now re-run `nix build`. With the verified SRI hash in place, Nix runs all 6 `stdenv` phases cleanly inside the sandbox and links `./result` into `/nix/store`.',
          vi: 'Chạy lại `nix build`. Khi mã hash SRI đã khớp, Nix chạy mượt cả 6 pha `stdenv` trong sandbox và tạo symlink `./result` trỏ vào `/nix/store`.',
        },
        task: {
          prompt: {
            en: 'Re-run `nix build` and verify the 6 phases and `./result` symlink.',
            vi: 'Chạy lại `nix build` và kiểm tra đủ 6 pha cùng symlink `./result`.',
          },
          suggestedCmd: 'nix build',
          hint: {
            en: 'Run `nix build`.',
            vi: 'Chạy `nix build`.',
          },
          validate: ({ result }) =>
            !result.error &&
            result.output.includes('[1/6 unpackPhase]') &&
            result.output.includes('./result ->'),
        },
      },
    ],
  },
  {
    id: 'm10-03-callpackage-overlays',
    moduleId: 10,
    order: 3,
    title: {
      en: 'callPackage, Overlays & Fixed-Point Overrides',
      vi: 'callPackage, Overlays & Ghi đè Điểm bất động',
    },
    shortTitle: {
      en: 'callPackage & Overlays',
      vi: 'callPackage & Overlays',
    },
    commands: ['cat', 'nix eval', 'nix search'],
    diagramKind: 'nix-derivation',
    scenario: 'nix-eval-repl-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Once you can build a standalone derivation, you need to wire dependencies automatically (`callPackage`) and customize upstream `nixpkgs` packages globally using overlays.',
        vi: 'Khi đã đóng gói được một derivation riêng lẻ, bước tiếp theo là tiêm phụ thuộc tự động (`callPackage`) và tùy biến toàn cục các gói từ `nixpkgs` bằng overlays.',
      },
      realWorldWhy: {
        en: 'Engineering teams patch upstream C/Rust libraries, inject security backports, or enable custom compile flags across an entire fleet without forking `nixpkgs` by stacking `final: prev:` overlays.',
        vi: 'Các đội kỹ thuật vá thư viện gốc, thêm cờ biên dịch hoặc gắn tên alias nội bộ trên toàn bộ hệ thống mà không cần fork `nixpkgs` nhờ cơ chế overlay `final: prev:`.',
      },
      concepts: [
        'pkgs.callPackage',
        'final: prev: Fixed Point',
        '.override vs .overrideAttrs',
        'nixpkgs.overlays',
      ],
    },
    steps: [
      {
        id: 'm10-03-s1',
        title: {
          en: 'Inspect Fixed-Point Overlays & callPackage',
          vi: 'Hiểu Cơ chế Overlay Điểm bất động & callPackage',
        },
        badge: { en: 'Overlays', vi: 'Overlays' },
        narrative: {
          en: 'Inspect `overlay.nix` in `/home/zoo/nix-lang`. Nix evaluates overlays as a lazy fixed point (`final: prev:`): `prev` sees the layer before your overlay, while `final` sees the fully-merged package set.',
          vi: 'Đọc `overlay.nix` trong `/home/zoo/nix-lang`. Nix tính overlay theo điểm bất động lười (`final: prev:`): `prev` là tầng gói ngay trước overlay này, còn `final` là tập gói hoàn chỉnh sau khi gộp tất cả overlay.',
        },
        codeWalkthrough: {
          title: {
            en: 'Overlays, callPackage & Overrides',
            vi: 'Overlays, callPackage & Cơ chế Override',
          },
          language: 'nix',
          filename: 'overlay.nix',
          lines: [
            {
              line: 'final: prev: {',
              highlight: true,
              note: {
                en: 'Two-argument curried function: `final` = final merged `pkgs`; `prev` = previous `pkgs` layer.',
                vi: 'Hàm hai tham số dạng curry: `final` = `pkgs` sau cùng; `prev` = `pkgs` ở lớp ngay trước đó.',
              },
            },
            {
              line: '  zoo-cli = prev.ripgrep;',
              highlight: true,
              note: {
                en: 'Reference `prev` when modifying or aliasing an existing attribute to avoid infinite recursion!',
                vi: 'Luôn lấy gói gốc từ `prev` khi sửa hoặc đặt tên lại để tránh lỗi đệ quy vô hạn (infinite recursion)!',
              },
            },
            {
              line: '  # my-pkg = final.callPackage ./pkg.nix { };',
              note: {
                en: '`callPackage` inspects `./pkg.nix` args (`stdenv`, `openssl`, ...) and auto-injects them from `final`.',
                vi: '`callPackage` đọc các tham số của `./pkg.nix` và tự động lấy từ `final` để truyền vào.',
              },
            },
            {
              line: '  # custom-rg = prev.ripgrep.overrideAttrs (old: { doCheck = false; });',
              highlight: true,
              note: {
                en: '`.overrideAttrs` patches `mkDerivation` attributes (`src`, `patches`, `doCheck`); `.override` swaps `callPackage` inputs.',
                vi: '`.overrideAttrs` sửa thuộc tính của `mkDerivation` (`src`, `patches`, `doCheck`); còn `.override` đổi tham số đầu vào của `callPackage`.',
              },
            },
            {
              line: '}',
              note: {
                en: 'Attach via `nixpkgs.overlays = [ (import ./overlay.nix) ];` in NixOS or Flakes.',
                vi: 'Kích hoạt trong NixOS hoặc Flake qua `nixpkgs.overlays = [ (import ./overlay.nix) ];`.',
              },
            },
          ],
        },
        task: {
          prompt: {
            en: 'Print `overlay.nix` with `cat overlay.nix`.',
            vi: 'Đọc `overlay.nix` bằng `cat overlay.nix`.',
          },
          suggestedCmd: 'cat overlay.nix',
          hint: {
            en: 'Run `cat overlay.nix`.',
            vi: 'Chạy `cat overlay.nix`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('final: prev:'),
        },
      },
      {
        id: 'm10-03-s2',
        title: {
          en: 'Practice Lambda Application',
          vi: 'Thực hành Gọi Hàm Lambda Thuần',
        },
        badge: { en: 'Lambda', vi: 'Hàm Lambda' },
        narrative: {
          en: '`final: prev: { ... }` and `callPackage` are built entirely on Nix single-argument lambdas (`param: body`). Evaluate a lambda application directly with `nix eval`.',
          vi: 'Cả `final: prev: { ... }` lẫn `callPackage` đều xây trên hàm một tham số (`param: body`) của Nix. Hãy thử gọi một lambda trực tiếp bằng `nix eval`.',
        },
        task: {
          prompt: {
            en: 'Apply the lambda `(x: x + 1) 41` with `nix eval --expr \'(x: x + 1) 41\'`.',
            vi: 'Thực thi hàm `(x: x + 1) 41` bằng `nix eval --expr \'(x: x + 1) 41\'`.',
          },
          suggestedCmd: "nix eval --expr '(x: x + 1) 41'",
          hint: {
            en: "Run `nix eval --expr '(x: x + 1) 41'`.",
            vi: "Chạy `nix eval --expr '(x: x + 1) 41'`.",
          },
          validate: ({ result }) =>
            !result.error && result.output.trim() === '42',
        },
      },
      {
        id: 'm10-03-s3',
        title: {
          en: 'Verify Target Attribute Before Overlaying',
          vi: 'Kiểm tra Thuộc tính Gốc Trước khi Overlay',
        },
        badge: { en: 'Lookup', vi: 'Tra cứu' },
        narrative: {
          en: '`overlay.nix` aliases `prev.ripgrep` to `zoo-cli`. Confirm the exact attribute name and version of `ripgrep` exposed in `nixpkgs`.',
          vi: '`overlay.nix` gán `zoo-cli = prev.ripgrep`. Hãy kiểm tra đúng tên thuộc tính và phiên bản của `ripgrep` trong `nixpkgs`.',
        },
        task: {
          prompt: {
            en: 'Search `nixpkgs` for `ripgrep` via `nix search nixpkgs ripgrep`.',
            vi: 'Tìm gói `ripgrep` trong `nixpkgs` bằng `nix search nixpkgs ripgrep`.',
          },
          suggestedCmd: 'nix search nixpkgs ripgrep',
          hint: {
            en: 'Run `nix search nixpkgs ripgrep`.',
            vi: 'Chạy `nix search nixpkgs ripgrep`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('ripgrep'),
        },
      },
    ],
  },
  {
    id: 'm10-04-nixos-modules-priorities',
    moduleId: 10,
    order: 4,
    title: {
      en: 'NixOS Module System, Options & Priorities',
      vi: 'Hệ thống Module NixOS, Options & Độ ưu tiên',
    },
    shortTitle: {
      en: 'NixOS Modules',
      vi: 'Module NixOS',
    },
    commands: ['cat', 'nixos-rebuild test'],
    diagramKind: 'nix-module-merge',
    scenario: 'nix-module-debug-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Overlays merge packages; the NixOS module system merges system configuration (`options` + `config`) across dozens of files without colliding.',
        vi: 'Overlay gộp các gói phần mềm; còn hệ thống module NixOS gộp cấu hình hệ điều hành (`options` + `config`) từ hàng chục file mà không xung đột.',
      },
      realWorldWhy: {
        en: 'Real NixOS fleets share baseline security profiles (`openssh`, `firewall`) while allowing per-host overrides. Mastering priority numbers (`mkForce` `50` < normal `100` < `mkDefault` `1000`) eliminates conflicting option errors.',
        vi: 'Hệ thống server NixOS thực tế dùng chung module chuẩn (`openssh`, `firewall`) nhưng vẫn cho phép từng máy ghi đè linh hoạt. Nắm vững độ ưu tiên (`mkForce` `50` < mặc định `100` < `mkDefault` `1000`) giúp tránh lỗi định nghĩa trùng.',
      },
      concepts: [
        'options & config',
        'lib.mkDefault (1000)',
        'Normal priority (100)',
        'lib.mkForce (50)',
        'lib.mkIf',
      ],
    },
    steps: [
      {
        id: 'm10-04-s1',
        title: {
          en: 'Inspect Priority Merging in configuration.nix',
          vi: 'Xem Quy tắc Gộp & Độ ưu tiên trong configuration.nix',
        },
        badge: { en: 'Modules', vi: 'Modules' },
        narrative: {
          en: 'Inspect `/home/zoo/infra/configuration.nix`. In NixOS, lower priority numbers win: `lib.mkForce` (`50`) overrides standard assignments (`100`), while `lib.mkDefault` (`1000`) yields politely to any normal assignment.',
          vi: 'Đọc `/home/zoo/infra/configuration.nix`. Trong NixOS, số ưu tiên nhỏ hơn sẽ thắng: `lib.mkForce` (`50`) thắng gán thường (`100`), còn `lib.mkDefault` (`1000`) tự nhường quyền nếu có gán thường khác.',
        },
        codeWalkthrough: {
          title: {
            en: 'NixOS Module Merge & Priority Levels',
            vi: 'Cơ chế Gộp Module & Bậc Độ ưu tiên NixOS',
          },
          language: 'nix',
          filename: 'configuration.nix',
          lines: [
            {
              line: '{ lib, pkgs, ... }:',
              note: {
                en: 'Module arguments injected by `evalModules` (`lib`, `pkgs`, `config`, `options`).',
                vi: 'Các tham số được `evalModules` truyền vào mọi module NixOS (`lib`, `pkgs`, `config`, `options`).',
              },
            },
            {
              line: '  services.openssh.enable = true;',
              note: {
                en: 'Standard assignment has priority `100`; errors if another module also sets `false` at `100`.',
                vi: 'Gán trực tiếp mang độ ưu tiên `100`; sẽ báo lỗi nếu module khác cũng gán `false` ở mức `100`.',
              },
            },
            {
              line: '  nix.settings.experimental-features = [ "nix-command" "flakes" ];',
              note: {
                en: 'List and attrset options merge across modules automatically instead of overwriting.',
                vi: 'Kiểu danh sách và attrset được gộp nối lại giữa các module thay vì ghi đè.',
              },
            },
            {
              line: '  services.nginx.enable = lib.mkDefault true;',
              highlight: true,
              note: {
                en: '`lib.mkDefault` sets priority `1000`: acts as a soft default that any host file (`100`) overrides cleanly.',
                vi: '`lib.mkDefault` đặt ưu tiên `1000`: làm giá trị mặc định mềm để máy cụ thể (`100`) dễ dàng ghi đè.',
              },
            },
            {
              line: '  # services.nginx.enable = lib.mkForce false;',
              highlight: true,
              note: {
                en: '`lib.mkForce` sets priority `50`: emergency override beating both `1000` and normal `100`.',
                vi: '`lib.mkForce` đặt ưu tiên `50`: ép ghi đè thắng cả `1000` lẫn `100`.',
              },
            },
            {
              line: '  # config = lib.mkIf cfg.enable { ... };',
              note: {
                en: 'Custom modules declare typed `options` with `lib.mkOption` and guard definitions via `lib.mkIf`.',
                vi: 'Module tự viết khai báo kiểu bằng `lib.mkOption` và kích hoạt có điều kiện qua `lib.mkIf`.',
              },
            },
          ],
        },
        task: {
          prompt: {
            en: 'Inspect `configuration.nix` with `cat configuration.nix`.',
            vi: 'Xem nội dung `configuration.nix` bằng `cat configuration.nix`.',
          },
          suggestedCmd: 'cat configuration.nix',
          hint: {
            en: 'Run `cat configuration.nix`.',
            vi: 'Chạy `cat configuration.nix`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('lib.mkDefault'),
        },
      },
      {
        id: 'm10-04-s2',
        title: {
          en: 'Safely Test Merged Modules (nixos-rebuild test)',
          vi: 'Chạy Thử Module Đã Gộp (nixos-rebuild test)',
        },
        badge: { en: 'Test', vi: 'Thử nghiệm' },
        narrative: {
          en: 'Run `nixos-rebuild test` to evaluate and merge all modules and activate services immediately without writing a permanent boot menu entry—a classic safety habit for SSH or firewall edits.',
          vi: 'Chạy `nixos-rebuild test` để gộp toàn bộ module và kích hoạt dịch vụ ngay mà chưa ghi vào menu boot—thói quen an toàn khi chỉnh SSH hoặc tường lửa.',
        },
        task: {
          prompt: {
            en: 'Evaluate and activate the test generation with `nixos-rebuild test`.',
            vi: 'Biên dịch và chạy thử cấu hình bằng `nixos-rebuild test`.',
          },
          suggestedCmd: 'nixos-rebuild test',
          hint: {
            en: 'Run `nixos-rebuild test`.',
            vi: 'Chạy `nixos-rebuild test`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('Created Generation'),
        },
      },
      {
        id: 'm10-04-s3',
        title: {
          en: 'Verify Active Generation Pointer',
          vi: 'Xác nhận Generation Đang Hoạt động',
        },
        badge: { en: 'Verify', vi: 'Kiểm chứng' },
        narrative: {
          en: 'List system generations to confirm the newly merged configuration is marked `(current)`.',
          vi: 'Liệt kê danh sách system generation để xác nhận bản cấu hình vừa gộp đang giữ nhãn `(current)`.',
        },
        task: {
          prompt: {
            en: 'List generations with `nixos-rebuild list-generations`.',
            vi: 'Xem danh sách generation bằng `nixos-rebuild list-generations`.',
          },
          suggestedCmd: 'nixos-rebuild list-generations',
          hint: {
            en: 'Run `nixos-rebuild list-generations`.',
            vi: 'Chạy `nixos-rebuild list-generations`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('(current)'),
        },
      },
    ],
  },
  {
    id: 'm10-05-flake-parts-architecture',
    moduleId: 10,
    order: 5,
    title: {
      en: 'Scalable Flake Architecture with flake-parts',
      vi: 'Kiến trúc Flake Lớn với flake-parts',
    },
    shortTitle: {
      en: 'flake-parts',
      vi: 'flake-parts',
    },
    commands: ['cat', 'nix flake show', 'nix fmt'],
    diagramKind: 'nix-module-merge',
    scenario: 'nix-flake-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Now bring Lesson 4’s NixOS module merging (`options`/`config`) directly into `flake.nix` itself using `flake-parts`.',
        vi: 'Giờ hãy đem cơ chế gộp module của Bài 4 áp dụng thẳng cho chính `flake.nix` thông qua `flake-parts`.',
      },
      realWorldWhy: {
        en: 'Hand-wiring `x86_64-linux` and `aarch64-darwin` outputs across `packages`, `devShells`, `checks`, and `nixosConfigurations` quickly gets messy. `flake-parts` splits huge monorepo flakes into clean, modular files.',
        vi: 'Tự lặp lại cấu hình cho `x86_64-linux` và `aarch64-darwin` ở cả `packages`, `devShells`, `checks` rất rối. `flake-parts` chia Flake lớn thành các file module nhỏ gọn, tách bạch.',
      },
      concepts: [
        'flake-parts.lib.mkFlake',
        'perSystem',
        'flake.nixosConfigurations',
        'nix flake show',
        'nix fmt',
      ],
    },
    steps: [
      {
        id: 'm10-05-s1',
        title: {
          en: 'From Raw Flake Outputs to flake-parts',
          vi: 'Từ Flake Thủ công sang Kiến trúc flake-parts',
        },
        badge: { en: 'Architecture', vi: 'Kiến trúc' },
        narrative: {
          en: 'Read `/home/zoo/project/flake.nix`, which hardcodes `devShells.x86_64-linux.default`. Compare it with `flake-parts`: `perSystem` automatically generates outputs for every architecture in `systems`, while `flake.*` holds host-wide outputs like `nixosConfigurations`.',
          vi: 'Đọc `/home/zoo/project/flake.nix` đang viết cứng `devShells.x86_64-linux.default`. Trong `flake-parts`, khối `perSystem` tự sinh output cho mọi kiến trúc trong `systems`, còn `flake.*` chứa các output toàn cục như `nixosConfigurations`.',
        },
        codeWalkthrough: {
          title: {
            en: 'Mapping Multi-System Flakes to flake-parts',
            vi: 'Chuyển Đổi Flake Đa Kiến trúc sang flake-parts',
          },
          language: 'nix',
          filename: 'flake-parts-pattern.nix',
          lines: [
            {
              line: 'outputs = inputs@{ flake-parts, ... }: flake-parts.lib.mkFlake { inherit inputs; } {',
              highlight: true,
              note: {
                en: 'Boots the NixOS module evaluator for your flake, enabling `imports = [ ./dev.nix ./hosts.nix ];`.',
                vi: 'Khởi chạy bộ gộp module NixOS cho Flake, cho phép tách file qua `imports = [ ./dev.nix ./hosts.nix ];`.',
              },
            },
            {
              line: '  systems = [ "x86_64-linux" "aarch64-linux" "aarch64-darwin" ];',
              note: {
                en: 'Supported target systems declared once in one place.',
                vi: 'Khai báo danh sách kiến trúc CPU/OS mục tiêu một lần duy nhất.',
              },
            },
            {
              line: '  perSystem = { pkgs, system, ... }: {',
              highlight: true,
              note: {
                en: 'Evaluated once per system: emits `devShells.<system>.*`, `packages.<system>.*`, `checks.<system>.*`, and `formatter.<system>`.',
                vi: 'Chạy tự động cho từng kiến trúc: xuất ra `devShells.<system>.*`, `packages.<system>.*`, `checks.<system>.*`, `formatter.<system>`.',
              },
            },
            {
              line: '    devShells.default = pkgs.mkShell { packages = [ pkgs.nodejs pkgs.rustc ]; };',
              note: {
                en: 'No manual `nixpkgs.legacyPackages.${system}` repetition needed inside `perSystem`!',
                vi: 'Không cần lặp lại `nixpkgs.legacyPackages.${system}` thủ công bên trong `perSystem`!',
              },
            },
            {
              line: '    formatter = pkgs.nixfmt-rfc-style;',
              note: {
                en: 'Binds the standard formatter executed by `nix fmt`.',
                vi: 'Khai báo trình định dạng code chuẩn cho lệnh `nix fmt`.',
              },
            },
            {
              line: '  }; flake.nixosConfigurations.linux-lab = inputs.nixpkgs.lib.nixosSystem { ... }; }',
              highlight: true,
              note: {
                en: 'System-independent top-level attributes (`nixosConfigurations`, `darwinConfigurations`, `overlays`) live under `flake.*`.',
                vi: 'Các output độc lập kiến trúc (`nixosConfigurations`, `darwinConfigurations`, `overlays`) đặt dưới `flake.*`.',
              },
            },
          ],
        },
        task: {
          prompt: {
            en: 'Inspect `flake.nix` with `cat flake.nix`.',
            vi: 'Xem cấu trúc `flake.nix` bằng `cat flake.nix`.',
          },
          suggestedCmd: 'cat flake.nix',
          hint: {
            en: 'Run `cat flake.nix`.',
            vi: 'Chạy `cat flake.nix`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('devShells'),
        },
      },
      {
        id: 'm10-05-s2',
        title: {
          en: 'Inspect the Flake Output Schema',
          vi: 'Kiểm tra Cây Output của Flake',
        },
        badge: { en: 'Schema', vi: 'Schema' },
        narrative: {
          en: 'Inspect the flake output tree with `nix flake show` to see how per-system attributes (`devShells.x86_64-linux.default`, `packages.x86_64-linux.default`) sit alongside `nixosConfigurations`.',
          vi: 'Chạy `nix flake show` để thấy rõ cây output chia theo từng hệ thống (`devShells.x86_64-linux.default`, `packages.x86_64-linux.default`) nằm cạnh `nixosConfigurations`.',
        },
        task: {
          prompt: {
            en: 'Display all flake outputs with `nix flake show`.',
            vi: 'Hiển thị cây output của Flake bằng `nix flake show`.',
          },
          suggestedCmd: 'nix flake show',
          hint: {
            en: 'Run `nix flake show`.',
            vi: 'Chạy `nix flake show`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('devShells'),
        },
      },
      {
        id: 'm10-05-s3',
        title: {
          en: 'Format Nix Code Declaratively (nix fmt)',
          vi: 'Định dạng Mã Nix Chuẩn Hóa (nix fmt)',
        },
        badge: { en: 'Format', vi: 'Định dạng' },
        narrative: {
          en: 'Because Flakes can export `formatter.<system>`, teams run `nix fmt` without installing global formatters or arguing over indentation.',
          vi: 'Nhờ Flakes xuất ra `formatter.<system>`, cả đội chỉ cần chạy `nix fmt` để chuẩn hóa code mà không cần cài thêm công cụ thủ công.',
        },
        task: {
          prompt: {
            en: 'Format the Nix files in the flake using `nix fmt`.',
            vi: 'Định dạng các file Nix trong dự án bằng `nix fmt`.',
          },
          suggestedCmd: 'nix fmt',
          hint: {
            en: 'Run `nix fmt`.',
            vi: 'Chạy `nix fmt`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('Formatted'),
        },
      },
    ],
  },
  {
    id: 'm10-06-disko-sops-impermanence',
    moduleId: 10,
    order: 6,
    title: {
      en: 'Bare-Metal Ops: disko, sops-nix & Impermanence',
      vi: 'Hạ tầng Bare-Metal: disko, sops-nix & Impermanence',
    },
    shortTitle: {
      en: 'disko, sops & Impermanence',
      vi: 'disko & sops-nix',
    },
    commands: ['cat', 'disko', 'sops'],
    diagramKind: 'nix-module-merge',
    scenario: 'nix-module-debug-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'You can modularize Flakes and OS configs. Now declare the physical disk layout underneath (`disko`), wipe root drift on every boot (`impermanence`), and handle secrets securely (`sops-nix`).',
        vi: 'Bạn đã biết tổ chức Flake và module OS. Giờ hãy khai báo phân vùng ổ cứng bằng code (`disko`), xóa rác root mỗi lần khởi động (`impermanence`) và giải mã bí mật an toàn (`sops-nix`).',
      },
      realWorldWhy: {
        en: 'Production servers and workstations require zero-manual-partitioning bare-metal installs and leak-proof secret management. Plaintext passwords in `.nix` files end up world-readable (`0444`) inside `/nix/store`.',
        vi: 'Máy chủ production cần cài đặt từ ổ trắng không chạm tay và bảo vệ bí mật tuyệt đối. Mật khẩu dạng văn bản thuần viết trong file `.nix` sẽ bị lộ công khai (`0444`) bên trong `/nix/store`.',
      },
      concepts: [
        'disko.devices',
        'GPT / ESP / Btrfs',
        'Impermanence (/persist)',
        'sops-nix (age)',
        '/nix/store 0444 hazard',
      ],
    },
    steps: [
      {
        id: 'm10-06-s1',
        title: {
          en: 'Declarative Disk Layout & Impermanence',
          vi: 'Phân vùng Khai báo & Nguyên lý Impermanence',
        },
        badge: { en: 'Storage', vi: 'Lưu trữ' },
        narrative: {
          en: 'Inspect `disko.nix` in `/home/zoo/infra`. `disko` defines partitions and filesystems in Nix so `nixos-anywhere` provisions bare-metal servers automatically. Paired with **Impermanence**, the root filesystem resets to an empty Btrfs/tmpfs snapshot every reboot while `/nix` and `/persist` keep declared state.',
          vi: 'Đọc `disko.nix` trong `/home/zoo/infra`. `disko` khai báo phân vùng và hệ thống file bằng Nix để dựng máy bare-metal tự động. Khi ghép với **Impermanence**, phân vùng `/` tự quay về trạng thái trắng sạch mỗi lần reboot, chỉ giữ lại `/nix` và `/persist`.',
        },
        codeWalkthrough: {
          title: {
            en: 'disko.nix + Impermanence Persistence Pattern',
            vi: 'Mô hình disko.nix + Impermanence',
          },
          language: 'nix',
          filename: 'disko.nix',
          lines: [
            {
              line: 'disko.devices.disk.main = {',
              highlight: true,
              note: {
                en: 'Declares disk `main` inside the NixOS module tree; `disko` turns this into reproducible `parted` + `mkfs` steps.',
                vi: 'Khai báo ổ đĩa `main` ngay trong cây module; `disko` tự chuyển thành các bước chia đĩa `parted` + `mkfs`.',
              },
            },
            {
              line: '  device = "/dev/nvme0n1"; type = "disk";',
              note: {
                en: 'Target NVMe block device (or `/dev/disk/by-id/...` in production to prevent drive reordering).',
                vi: 'Thiết bị NVMe đích (ngoài thực tế nên dùng `/dev/disk/by-id/...` để tránh đổi tên ổ đĩa).',
              },
            },
            {
              line: '  content = { type = "gpt"; partitions = {',
              note: {
                en: 'Modern UEFI GPT partition table.',
                vi: 'Bảng phân vùng GPT chuẩn UEFI hiện đại.',
              },
            },
            {
              line: '    ESP = { size = "512M"; };',
              note: {
                en: '512 MiB FAT32 EFI System Partition mounted at `/boot`.',
                vi: 'Phân vùng khởi động EFI FAT32 dung lượng 512 MiB gắn tại `/boot`.',
              },
            },
            {
              line: '    root = { size = "100%"; };',
              highlight: true,
              note: {
                en: 'Btrfs root volume hosting subvolumes (`@` ephemeral root, `@nix` for `/nix`, `@persist` for `/persist`).',
                vi: 'Phân vùng Btrfs chứa các subvolume (`@` cho `/` tạm, `@nix` cho `/nix`, `@persist` cho `/persist`).',
              },
            },
            {
              line: '  }; }; # + environment.persistence."/persist".directories = [ "/var/lib/postgresql" ];',
              highlight: true,
              note: {
                en: 'Impermanence ("Erase Your Darlings"): `/` resets at boot so forgotten files in `/etc` or `/var` never accumulate drift.',
                vi: 'Impermanence: `/` bị xóa sạch khi khởi động lại, giúp hệ thống không bao giờ tích tụ rác cấu hình ngoài ý muốn.',
              },
            },
          ],
        },
        task: {
          prompt: {
            en: 'Inspect `disko.nix` with `cat disko.nix`.',
            vi: 'Đọc `disko.nix` bằng `cat disko.nix`.',
          },
          suggestedCmd: 'cat disko.nix',
          hint: {
            en: 'Run `cat disko.nix`.',
            vi: 'Chạy `cat disko.nix`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('disko.devices'),
        },
      },
      {
        id: 'm10-06-s2',
        title: {
          en: 'Dry-Run the Disko Partition Plan',
          vi: 'Kiểm tra Thử Kế hoạch Chia đĩa Disko',
        },
        badge: { en: 'Dry-Run', vi: 'Chạy thử' },
        narrative: {
          en: 'Before letting `disko` format a live NVMe drive, validate the partitioning and Btrfs filesystem plan with `--dry-run`.',
          vi: 'Trước khi chạy thật trên ổ NVMe, luôn kiểm tra lại kế hoạch chia phân vùng và định dạng Btrfs bằng `--dry-run`.',
        },
        task: {
          prompt: {
            en: 'Preview the disk plan using `disko --mode disko --dry-run disko.nix`.',
            vi: 'Xem trước kế hoạch phân vùng bằng `disko --mode disko --dry-run disko.nix`.',
          },
          suggestedCmd: 'disko --mode disko --dry-run disko.nix',
          hint: {
            en: 'Run `disko --mode disko --dry-run disko.nix`.',
            vi: 'Chạy `disko --mode disko --dry-run disko.nix`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('btrfs'),
        },
      },
      {
        id: 'm10-06-s3',
        title: {
          en: 'Decrypt Encrypted Secrets Safely With sops',
          vi: 'Giải mã Secrets An toàn Bằng sops',
        },
        badge: { en: 'Secrets', vi: 'Bảo mật' },
        narrative: {
          en: '**Security Rule**: Everything evaluated into `/nix/store` is world-readable (`0444`), so plain secrets MUST NEVER enter `.nix` expressions or `/nix/store`. Instead, commit encrypted `secrets.yaml` to Git and let `sops-nix` decrypt it into RAM (`/run/secrets/`) using the host `age` private key.',
          vi: '**Nguyên tắc bảo mật**: Mọi file trong `/nix/store` đều có quyền đọc công khai (`0444`), nên KHÔNG BAO GIỜ được đưa mật khẩu thô vào code `.nix` hay `/nix/store`. Hãy mã hóa `secrets.yaml` rồi lưu vào Git, để `sops-nix` giải mã vào RAM (`/run/secrets/`) bằng khóa riêng `age`.',
        },
        notice: {
          en: 'Plaintext strings or `builtins.readFile ./secret.txt` copy secrets into world-readable `/nix/store` and binary caches!',
          vi: 'Chuỗi mật khẩu thô hoặc `builtins.readFile ./secret.txt` sẽ chép thẳng bí mật lên `/nix/store` và binary cache!',
        },
        task: {
          prompt: {
            en: 'Verify local age-key decryption of `secrets.yaml` with `sops -d secrets.yaml`.',
            vi: 'Kiểm tra giải mã `secrets.yaml` bằng khóa age qua lệnh `sops -d secrets.yaml`.',
          },
          suggestedCmd: 'sops -d secrets.yaml',
          hint: {
            en: 'Run `sops -d secrets.yaml`.',
            vi: 'Chạy `sops -d secrets.yaml`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('age key verified'),
        },
      },
    ],
  },
  {
    id: 'm10-07-cachix-closure-vm-tests',
    moduleId: 10,
    order: 7,
    title: {
      en: 'Closures, Cachix Binary Caches & NixOS VM Tests',
      vi: 'Closure, Binary Cache Cachix & Test VM NixOS',
    },
    shortTitle: {
      en: 'Cachix, Closure & Tests',
      vi: 'Cachix, Closure & Test',
    },
    commands: ['nix path-info', 'nix why-depends', 'nix-store'],
    diagramKind: 'nix-derivation',
    scenario: 'nix-store-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'You now know how to package, overlay, modularize, partition, and encrypt secrets. The final production pillar is speed and confidence: slim closures, Cachix binary caches, and real QEMU VM tests.',
        vi: 'Bạn đã nắm trọn quy trình đóng gói, overlay, module hóa, chia đĩa và bảo mật secrets. Mảnh ghép cuối để vận hành production là tối ưu dung lượng closure, cache nhị phân Cachix và test VM QEMU.',
      },
      realWorldWhy: {
        en: 'CI pipelines push compiled store closures to Cachix so teammates download artifacts in seconds instead of compiling Rust/C++ for 30 minutes, while `pkgs.testers.nixosTest` boots real headless QEMU VMs to verify systemd services before release.',
        vi: 'Pipeline CI đẩy closure đã build lên Cachix để cả đội tải về trong vài giây thay vì biên dịch lại hàng chục phút, còn `pkgs.testers.nixosTest` khởi chạy máy ảo QEMU thật để kiểm thử service systemd trước khi deploy.',
      },
      concepts: [
        'narSize vs closureSize',
        'nix why-depends',
        'Cachix Substituters',
        'pkgs.testers.nixosTest',
      ],
    },
    steps: [
      {
        id: 'm10-07-s1',
        title: {
          en: 'Measure Closure Size & Share via Cachix',
          vi: 'Đo Dung lượng Closure & Chia sẻ qua Cachix',
        },
        badge: { en: 'Cachix', vi: 'Cachix' },
        narrative: {
          en: 'Before pushing build artifacts to **Cachix** (`cachix push my-team ./result`) or shipping a container, inspect `narSize` (package alone) vs `closureSize` (package plus all transitive runtime paths downloaded from binary caches).',
          vi: 'Trước khi đẩy gói lên **Cachix** (`cachix push my-team ./result`) hoặc đóng container, hãy kiểm tra `narSize` (riêng gói đó) so với `closureSize` (tổng dung lượng cả cây phụ thuộc cần tải từ cache).',
        },
        codeWalkthrough: {
          title: {
            en: 'Cachix Binary Cache Substituters Configuration',
            vi: 'Cấu hình Binary Cache Substituters với Cachix',
          },
          language: 'nix',
          filename: 'cachix.nix',
          lines: [
            {
              line: 'nix.settings = {',
              note: {
                en: 'Configures Nix daemon binary cache behavior (also usable via `nixConfig` inside `flake.nix`).',
                vi: 'Cấu hình bộ tải cache của Nix daemon (có thể đặt trong `nixConfig` của `flake.nix`).',
              },
            },
            {
              line: '  substituters = [ "https://cache.nixos.org" "https://zoo-team.cachix.org" ];',
              highlight: true,
              note: {
                en: 'Nix queries each substituter by `/nix/store/<hash>` before falling back to local compilation.',
                vi: 'Nix tra cứu `/nix/store/<hash>` tại các server cache này trước khi tự biên dịch tại máy.',
              },
            },
            {
              line: '  trusted-public-keys = [',
              note: {
                en: 'Public Ed25519 keys verifying NAR signatures so unprivileged users can safely trust cached paths.',
                vi: 'Khóa công khai Ed25519 xác thực chữ ký file NAR tải từ cache.',
              },
            },
            {
              line: '    "cache.nixos.org-1:6NCHdD59X431o0gWypbMrAURkbJ16ZPMQFGspcDShjY="',
              note: {
                en: 'Official Hydra cache key; append your team Cachix key below it.',
                vi: 'Khóa chính thức của Hydra; thêm khóa Cachix của đội bạn ngay bên dưới.',
              },
            },
            {
              line: '  ]; }; # CI runs: cachix push zoo-team ./result',
              highlight: true,
              note: {
                en: 'CI signs and uploads the entire closure once so developer machines hydrate `./result` instantaneously.',
                vi: 'CI ký số và đẩy cả closure lên một lần để máy lập trình viên tải xuống tức thì.',
              },
            },
          ],
        },
        task: {
          prompt: {
            en: 'Inspect the `narSize` and `closureSize` of `git` with `nix path-info git`.',
            vi: 'Xem `narSize` và `closureSize` của `git` bằng `nix path-info git`.',
          },
          suggestedCmd: 'nix path-info git',
          hint: {
            en: 'Run `nix path-info git`.',
            vi: 'Chạy `nix path-info git`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('closureSize'),
        },
      },
      {
        id: 'm10-07-s2',
        title: {
          en: 'Trace Closure Bloat With nix why-depends',
          vi: 'Truy vết Nguyên nhân Phình Closure Bằng nix why-depends',
        },
        badge: { en: 'Audit', vi: 'Kiểm toán' },
        narrative: {
          en: 'When a server image or CLI tool unexpectedly pulls a 200 MiB compiler or GUI library, `nix why-depends` reveals the exact store reference chain linking the two paths.',
          vi: 'Khi image server bỗng dưng kéo theo trình biên dịch hoặc thư viện đồ họa hàng trăm MiB, `nix why-depends` chỉ ra chính xác chuỗi tham chiếu nối hai đường dẫn.',
        },
        task: {
          prompt: {
            en: 'Trace why `nixpkgs#git` pulls in `nixpkgs#glibc` using `nix why-depends nixpkgs#git nixpkgs#glibc`.',
            vi: 'Truy vết chuỗi phụ thuộc từ `nixpkgs#git` đến `nixpkgs#glibc` bằng `nix why-depends nixpkgs#git nixpkgs#glibc`.',
          },
          suggestedCmd: 'nix why-depends nixpkgs#git nixpkgs#glibc',
          hint: {
            en: 'Run `nix why-depends nixpkgs#git nixpkgs#glibc`.',
            vi: 'Chạy `nix why-depends nixpkgs#git nixpkgs#glibc`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('glibc'),
        },
      },
      {
        id: 'm10-07-s3',
        title: {
          en: 'Inspect Full Store Tree & Run QEMU VM Integration Tests',
          vi: 'Xem Cây Store Đầy đủ & Kiểm thử VM QEMU (nixosTest)',
        },
        badge: { en: 'VM Tests', vi: 'Test VM' },
        narrative: {
          en: 'Print the full closure tree of `git` with `nix-store -q --tree git`. In CI, `pkgs.testers.nixosTest` boots real headless QEMU NixOS virtual machines from these closures and runs Python integration assertions against live systemd units.',
          vi: 'In cây phụ thuộc đầy đủ của `git` bằng `nix-store -q --tree git`. Trên CI, `pkgs.testers.nixosTest` khởi động máy ảo QEMU NixOS thật từ chính closure đó và chạy script Python kiểm tra từng service systemd.',
        },
        codeWalkthrough: {
          title: {
            en: 'pkgs.testers.nixosTest — Headless QEMU VM Integration Testing',
            vi: 'pkgs.testers.nixosTest — Kiểm thử Tích hợp Trên Máy ảo QEMU',
          },
          language: 'nix',
          filename: 'vm-test.nix',
          lines: [
            {
              line: 'pkgs.testers.nixosTest {',
              highlight: true,
              note: {
                en: 'Builds a derivation that boots ephemeral QEMU/KVM VMs inside the Nix sandbox; wire it into `checks.<system>` for `nix flake check`.',
                vi: 'Tạo derivation khởi chạy máy ảo QEMU/KVM ngay trong sandbox; gắn vào `checks.<system>` để chạy cùng `nix flake check`.',
              },
            },
            {
              line: '  name = "zoo-api-vm-test";',
              note: {
                en: 'Test suite identifier visible in `nix flake check` output.',
                vi: 'Tên bộ test hiển thị khi chạy `nix flake check`.',
              },
            },
            {
              line: '  nodes.machine = { pkgs, ... }: {',
              highlight: true,
              note: {
                en: 'Declares virtual NixOS node(s)—you can even spin up `server` + `client` VMs connected over virtual networking.',
                vi: 'Khai báo các máy ảo NixOS (có thể dựng đồng thời cả `server` và `client` nối mạng ảo với nhau).',
              },
            },
            {
              line: '    services.nginx.enable = true;',
              note: {
                en: 'Reuses your exact production NixOS modules inside the test VM.',
                vi: 'Dùng lại đúng các module NixOS production bên trong máy ảo kiểm thử.',
              },
            },
            {
              line: '  };',
              note: {
                en: 'Closes the `nodes.machine` NixOS module definition.',
                vi: 'Kết thúc phần khai báo cấu hình cho node `machine`.',
              },
            },
            {
              line: '  testScript = \'\'machine.wait_for_unit("nginx.service"); machine.succeed("curl -sf http://localhost")\'\'; }',
              highlight: true,
              note: {
                en: 'Python test driver waiting for systemd readiness and asserting real HTTP/socket responses end-to-end.',
                vi: 'Script Python chờ systemd khởi động xong unit và xác thực phản hồi HTTP/socket thực tế.',
              },
            },
          ],
        },
        task: {
          prompt: {
            en: 'Print the store dependency tree of `git` with `nix-store -q --tree git`.',
            vi: 'In cây phụ thuộc store của `git` bằng `nix-store -q --tree git`.',
          },
          suggestedCmd: 'nix-store -q --tree git',
          hint: {
            en: 'Run `nix-store -q --tree git`.',
            vi: 'Chạy `nix-store -q --tree git`.',
          },
          validate: ({ result }) =>
            !result.error && result.output.includes('git'),
        },
      },
    ],
  },
];

export const QUIZ_10: QuizDef = {
  id: 'quiz-10',
  moduleId: 10,
  title: {
    en: 'Quiz 10: Nix Mastery & Production Engineering',
    vi: 'Kiểm tra 10: Làm chủ Nix & Kỹ thuật Production',
  },
  description: {
    en: 'Test your mastery of stdenv derivations, Fixed-Output Derivations (lib.fakeHash), overlays, NixOS module priorities, flake-parts, disko/sops-nix, closures, and VM tests.',
    vi: 'Kiểm tra kiến thức về stdenv derivation, Fixed-Output Derivation (lib.fakeHash), overlays, độ ưu tiên module NixOS, flake-parts, disko/sops-nix, closure và test VM.',
  },
  questions: [
    {
      id: 'q10-1',
      kind: 'choice',
      prompt: {
        en: 'Why does Nix grant network access ONLY to Fixed-Output Derivations (such as `fetchFromGitHub` patched from `lib.fakeHash` to an SRI hash)?',
        vi: 'Vì sao Nix chỉ cấp quyền truy cập mạng cho Fixed-Output Derivation (như `fetchFromGitHub` sau khi đổi `lib.fakeHash` thành mã hash SRI)?',
      },
      options: [
        {
          en: 'Because Nix verifies the downloaded output matches the declared cryptographic hash (`outputHash`), guaranteeing identical content',
          vi: 'Vì Nix kiểm chứng nội dung tải về khớp tuyệt đối với mã băm khai báo (`outputHash`), bảo đảm tính bất biến',
        },
        {
          en: 'Because `lib.fakeHash` disables sandbox filesystem permissions for every `stdenv.mkDerivation` phase',
          vi: 'Vì `lib.fakeHash` tắt toàn bộ sandbox phân quyền cho mọi pha của `stdenv.mkDerivation`',
        },
        {
          en: 'Because FODs bypass `/nix/store` and install directly into `/usr/local/bin`',
          vi: 'Vì FOD bỏ qua `/nix/store` và cài thẳng vào `/usr/local/bin`',
        },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Regular build phases run offline in a sandbox; FODs are allowed to fetch from the network only because Nix strictly validates the resulting bytes against the pinned SRI hash.',
        vi: 'Các pha build thông thường bị cắt mạng; riêng FOD được tải từ mạng vì Nix đối chiếu chặt chẽ dữ liệu tải về với mã hash SRI đã ghim.',
      },
    },
    {
      id: 'q10-2',
      kind: 'choice',
      prompt: {
        en: 'In a Nixpkgs overlay `final: prev: { ... }`, why should you reference `prev` (e.g. `prev.ripgrep.overrideAttrs`) when modifying an existing package?',
        vi: 'Trong overlay `final: prev: { ... }` của Nixpkgs, vì sao bạn phải dùng `prev` (vd: `prev.ripgrep.overrideAttrs`) khi chỉnh sửa một gói có sẵn?',
      },
      options: [
        {
          en: '`prev` points to the package definition before your overlay, preventing infinite recursion when overriding the same attribute name',
          vi: '`prev` trỏ đến định nghĩa ở tầng trước overlay này, tránh vòng lặp đệ quy vô hạn khi ghi đè cùng tên gói',
        },
        {
          en: '`prev` disables binary caches so the package always compiles locally',
          vi: '`prev` tắt binary cache để gói luôn biên dịch lại từ đầu',
        },
        {
          en: '`final` can only evaluate integers while `prev` evaluates strings',
          vi: '`final` chỉ tính được số nguyên còn `prev` chỉ dùng cho chuỗi',
        },
      ],
      correctIndex: 0,
      explanation: {
        en: '`final` represents the fully fixed-point merged package set; reading `final.ripgrep` while defining `ripgrep` loops endlessly, whereas `prev.ripgrep` reads the previous layer cleanly.',
        vi: '`final` là tập gói sau khi gộp tất cả overlay; gọi `final.ripgrep` ngay bên trong định nghĩa `ripgrep` sẽ lặp vô hạn, nên phải lấy bản gốc từ `prev.ripgrep`.',
      },
    },
    {
      id: 'q10-3',
      kind: 'choice',
      prompt: {
        en: 'One NixOS module sets `services.nginx.enable = lib.mkDefault true;` and another sets `services.nginx.enable = false;`. What value wins after module merging?',
        vi: 'Một module NixOS đặt `services.nginx.enable = lib.mkDefault true;` và module khác đặt `services.nginx.enable = false;`. Giá trị nào sẽ thắng sau khi gộp module?',
      },
      options: [
        {
          en: '`false`, because normal definitions have priority `100` which beats `lib.mkDefault` (priority `1000`)',
          vi: '`false`, vì gán thường mang độ ưu tiên `100`, thắng `lib.mkDefault` (độ ưu tiên `1000`)',
        },
        {
          en: '`true`, because `lib.mkDefault` has priority `50` and overrides everything',
          vi: '`true`, vì `lib.mkDefault` có độ ưu tiên `50` và ghi đè mọi thứ',
        },
        {
          en: 'NixOS fails with an error because boolean options can never appear in two modules',
          vi: 'NixOS báo lỗi vì tùy chọn boolean không bao giờ được xuất hiện ở hai module',
        },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Lower priority numbers win in NixOS modules: `lib.mkForce` (`50`) < normal assignment (`100`) < `lib.mkDefault` (`1000`).',
        vi: 'Số ưu tiên nhỏ hơn sẽ thắng trong module NixOS: `lib.mkForce` (`50`) < gán thường (`100`) < `lib.mkDefault` (`1000`).',
      },
    },
    {
      id: 'q10-4',
      kind: 'choice',
      prompt: {
        en: 'In `flake-parts`, where do architecture-specific outputs (`devShells`, `packages`, `formatter`) belong versus host-wide outputs (`nixosConfigurations`)?',
        vi: 'Trong `flake-parts`, các output theo từng kiến trúc (`devShells`, `packages`, `formatter`) và output toàn hệ thống (`nixosConfigurations`) được đặt ở đâu?',
      },
      options: [
        {
          en: 'Architecture-specific outputs go inside `perSystem`, while `nixosConfigurations` and `overlays` live under top-level `flake.*`',
          vi: 'Output theo kiến trúc đặt trong `perSystem`, còn `nixosConfigurations` và `overlays` đặt ở cấp `flake.*`',
        },
        {
          en: 'Both `nixosConfigurations` and `devShells` must go inside `default.nix` with `lib.fakeHash`',
          vi: 'Cả `nixosConfigurations` lẫn `devShells` đều phải đặt trong `default.nix` kèm `lib.fakeHash`',
        },
        {
          en: '`perSystem` only configures Btrfs partitions for `disko`',
          vi: '`perSystem` chỉ dùng để chia phân vùng Btrfs cho `disko`',
        },
      ],
      correctIndex: 0,
      explanation: {
        en: '`flake-parts` iterates `perSystem` across every platform listed in `systems` (`x86_64-linux`, `aarch64-darwin`, etc.) while preserving `flake.*` for system-independent definitions.',
        vi: '`flake-parts` tự động chạy khối `perSystem` cho từng nền tảng trong `systems`, còn `flake.*` giữ các khai báo độc lập kiến trúc.',
      },
    },
    {
      id: 'q10-5',
      kind: 'input',
      prompt: {
        en: 'Type the command to test-decrypt `secrets.yaml` using your `age` private key (remembering plaintext secrets must NEVER enter world-readable `/nix/store`).',
        vi: 'Gõ lệnh giải mã thử `secrets.yaml` bằng khóa riêng `age` (nhớ rằng secrets thô KHÔNG BAO GIỜ được đưa vào `/nix/store` công khai).',
      },
      placeholder: 'sops -d secrets.yaml',
      acceptedPatterns: [
        '^sops\\s+(-d|--decrypt)\\s+secrets\\.yaml\\s*$',
        '^sops\\s+secrets\\.yaml\\s+(-d|--decrypt)\\s*$',
      ],
      exampleAnswer: 'sops -d secrets.yaml',
      explanation: {
        en: '`sops -d secrets.yaml` verifies decryption locally. In NixOS, `sops-nix` keeps encrypted files in Git and decrypts them directly into tmpfs `/run/secrets/` at activation—never copying plain secrets into `/nix/store` (`0444`).',
        vi: '`sops -d secrets.yaml` kiểm tra giải mã cục bộ. Trên NixOS, `sops-nix` chỉ lưu bản mã hóa trên Git và giải mã thẳng vào RAM `/run/secrets/` lúc kích hoạt, tuyệt đối không chép vào `/nix/store` (`0444`).',
      },
    },
    {
      id: 'q10-6',
      kind: 'input',
      prompt: {
        en: 'Type the command to inspect the exact reference chain explaining why `nixpkgs#git` pulls `nixpkgs#glibc` into its closure.',
        vi: 'Gõ lệnh truy vết chuỗi tham chiếu giải thích vì sao `nixpkgs#git` kéo theo `nixpkgs#glibc` trong closure.',
      },
      placeholder: 'nix why-depends nixpkgs#git nixpkgs#glibc',
      acceptedPatterns: [
        '^nix\\s+why-depends\\s+(nixpkgs#)?git\\s+(nixpkgs#)?glibc\\s*$',
      ],
      exampleAnswer: 'nix why-depends nixpkgs#git nixpkgs#glibc',
      explanation: {
        en: '`nix why-depends` reveals transitive closure references so you can shrink bloated images before caching them via Cachix or verifying them in `pkgs.testers.nixosTest` QEMU VMs.',
        vi: '`nix why-depends` chỉ ra mắt xích tham chiếu gây phình closure để bạn cắt gọn trước khi đẩy lên Cachix hoặc chạy test trong máy ảo QEMU `pkgs.testers.nixosTest`.',
      },
    },
  ],
};
