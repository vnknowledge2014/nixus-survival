import type { LessonDef, QuizDef } from './types';

export const MODULE_9_LESSONS: LessonDef[] = [
  {
    id: 'm9-01-routing-netns',
    moduleId: 9,
    order: 1,
    title: { en: 'Kernel Routing & Network Namespaces (ip route, ip netns)', vi: 'Định tuyến Nhân & Network Namespaces (ip route, ip netns)' },
    shortTitle: { en: 'Routing & netns', vi: 'Định tuyến & netns' },
    commands: ['ip route', 'ip netns'],
    diagramKind: 'linux-internals',
    scenario: 'linux-netns-firewall-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Module 04C verified local sockets (`lsof`) and packet filters (`ufw`/`nft`). Module 04D opens the Linux kernel itself: starting with how packets pick an interface (`ip route`) and how isolated virtual network stacks (`ip netns`) work.',
        vi: 'Module 04C đã giải quyết socket (`lsof`) và tường lửa (`ufw`/`nft`). Module 04D đi thẳng vào nhân Linux: bắt đầu từ bảng định tuyến (`ip route`) và cơ chế tách ngăn xếp mạng ảo (`ip netns`).',
      },
      realWorldWhy: {
        en: 'Every Kubernetes Pod and Docker container gets its own isolated network namespace with its own routing table and loopback device. Inspecting `ip route` and `ip netns` turns container networking from magic into ordinary Linux primitives.',
        vi: 'Mỗi Pod Kubernetes hay container Docker đều sở hữu một network namespace riêng kèm bảng định tuyến và cổng loopback riêng. Hiểu `ip route` và `ip netns` giúp bạn gỡ lỗi mạng container cực nhanh.',
      },
      concepts: ['Kernel routing table', 'ip route get longest-prefix lookup', 'Network namespaces (ip netns)'],
      prereqHint: {
        en: 'Extends `ip addr` from Module 04B (`m7-05-networking-http`).',
        vi: 'Mở rộng từ `ip addr` trong Module 04B (`m7-05-networking-http`).',
      },
    },
    steps: [
      {
        id: 'm9-01-s1',
        title: { en: 'Packet Decisions & Isolated Network Stacks', vi: 'Cách nhân chọn đường đi gói tin & Cô lập mạng' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'When an application opens a connection, the kernel consults the routing table (`ip route`) using longest-prefix match to choose an outgoing interface and gateway. With `ip netns`, Linux creates completely separate network tables, routes, and sockets per namespace.',
          vi: 'Khi ứng dụng gửi gói tin, nhân Linux tra bảng định tuyến (`ip route`) theo tiền tố dài nhất để chọn card mạng và gateway. Còn `ip netns` tạo hẳn một ngăn xếp mạng riêng biệt với bộ định tuyến và socket độc lập.',
        },
      },
      {
        id: 'm9-01-s2',
        title: { en: 'Step 1: Inspect the Kernel Routing Table', vi: 'Bước 1: Xem bảng định tuyến của nhân' },
        badge: { en: 'Routing', vi: 'Định tuyến' },
        narrative: {
          en: 'Print the main IPv4 routing table using `ip route` to find the local subnet (`10.0.2.0/24`) and the `default` gateway (`10.0.2.2`).',
          vi: 'In bảng định tuyến IPv4 bằng `ip route` để xác định mạng cục bộ (`10.0.2.0/24`) và cổng ra mặc định (`10.0.2.2`).',
        },
        task: {
          prompt: { en: 'Display the kernel routing table with `ip route`.', vi: 'Xem bảng định tuyến hiện tại bằng `ip route`.' },
          suggestedCmd: 'ip route',
          hint: { en: 'Run `ip route`.', vi: 'Chạy `ip route`.' },
          validate: ({ result }) => !result.error && result.output.includes('default via 10.0.2.2'),
        },
      },
      {
        id: 'm9-01-s3',
        title: { en: 'Step 2: Trace Exact Route Selection for 1.1.1.1', vi: 'Bước 2: Hỏi nhân đường đi tới 1.1.1.1' },
        badge: { en: 'Lookup', vi: 'Truy vấn' },
        narrative: {
          en: 'Instead of guessing which interface handles an external IP on multi-homed servers, ask the kernel directly with `ip route get 1.1.1.1`.',
          vi: 'Trên máy có nhiều card mạng, đừng đoán mò đường ra Internet—hãy hỏi trực tiếp nhân Linux bằng `ip route get 1.1.1.1`.',
        },
        task: {
          prompt: { en: 'Resolve the kernel route to `1.1.1.1` via `ip route get 1.1.1.1`.', vi: 'Kiểm tra tuyến đường tới `1.1.1.1` bằng `ip route get 1.1.1.1`.' },
          suggestedCmd: 'ip route get 1.1.1.1',
          hint: { en: 'Run `ip route get 1.1.1.1`.', vi: 'Chạy `ip route get 1.1.1.1`.' },
          validate: ({ result }) => !result.error && result.output.includes('eth0'),
        },
      },
      {
        id: 'm9-01-s4',
        title: { en: 'Step 3: Create an Isolated Network Namespace', vi: 'Bước 3: Tạo một Network Namespace cô lập' },
        badge: { en: 'Namespace', vi: 'Cô lập' },
        narrative: {
          en: 'Create a named network namespace called `sandbox` with `sudo ip netns add sandbox`. Inside `sandbox`, processes see zero host interfaces until linked via `veth` pairs.',
          vi: 'Tạo một network namespace mới tên `sandbox` bằng `sudo ip netns add sandbox`. Bên trong `sandbox`, tiến trình không nhìn thấy cổng mạng của máy chủ gốc.',
        },
        task: {
          prompt: { en: 'Create network namespace `sandbox` with `sudo ip netns add sandbox`.', vi: 'Tạo namespace mạng mới bằng `sudo ip netns add sandbox`.' },
          suggestedCmd: 'sudo ip netns add sandbox',
          hint: { en: 'Run `sudo ip netns add sandbox`.', vi: 'Chạy `sudo ip netns add sandbox`.' },
          validate: ({ result }) => !result.error && result.output.includes('sandbox'),
        },
      },
      {
        id: 'm9-01-s5',
        title: { en: 'Step 4: List Active Network Namespaces', vi: 'Bước 4: Liệt kê các Network Namespaces' },
        badge: { en: 'Verify', vi: 'Xác minh' },
        narrative: {
          en: 'Confirm the newly created `sandbox` namespace appears alongside the host `default` namespace.',
          vi: 'Kiểm tra namespace `sandbox` vừa tạo đã xuất hiện cùng namespace `default` của máy chủ.',
        },
        task: {
          prompt: { en: 'List configured network namespaces with `ip netns list`.', vi: 'Liệt kê các network namespace bằng `ip netns list`.' },
          suggestedCmd: 'ip netns list',
          hint: { en: 'Run `ip netns list`.', vi: 'Chạy `ip netns list`.' },
          validate: ({ result }) => !result.error && result.output.includes('sandbox'),
        },
      },
    ],
  },
  {
    id: 'm9-02-namespaces-containers',
    moduleId: 9,
    order: 2,
    title: { en: 'Linux Namespaces & Container Foundations (lsns, unshare)', vi: 'Linux Namespaces & Bản chất Container (lsns, unshare)' },
    shortTitle: { en: 'Namespaces & Containers', vi: 'Namespaces & Container' },
    commands: ['lsns', 'unshare'],
    diagramKind: 'linux-internals',
    scenario: 'linux-netns-firewall-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Network namespaces (`ip netns`) isolate only one aspect of a process. Containers combine **seven** Linux kernel namespaces plus `cgroups v2` so a process believes it owns an entire OS.',
        vi: 'Network namespace (`ip netns`) chỉ tách riêng phần mạng. Một container hoàn chỉnh kết hợp **7 loại namespace** trong nhân Linux cùng `cgroup v2` để tiến trình tưởng như đang chạy trên máy riêng.',
      },
      realWorldWhy: {
        en: 'Understanding `lsns` and `unshare` strips away the mystery of Docker, Podman, and systemd sandboxing—containers are ordinary host processes viewed through kernel isolation boundaries.',
        vi: 'Thực hành `lsns` và `unshare` giúp bạn nắm bản chất Docker, Podman và sandbox của systemd: container thực chất vẫn là tiến trình Linux thông thường được ngăn vách ở tầng nhân.',
      },
      concepts: ['7 Linux namespaces', 'lsns kernel namespace table', 'unshare --net isolation'],
      prereqHint: {
        en: 'Builds directly on `ip netns` from `m9-01-routing-netns`.',
        vi: 'Mở rộng trực tiếp từ `ip netns` ở bài `m9-01-routing-netns`.',
      },
    },
    steps: [
      {
        id: 'm9-02-s1',
        title: { en: 'Containers = Namespaces + cgroups', vi: 'Container = Namespaces + cgroups' },
        badge: { en: 'Architecture', vi: 'Kiến trúc' },
        narrative: {
          en: 'Unlike virtual machines, containers share the host Linux kernel. **Namespaces** isolate what a process can *see* (files, PIDs, sockets, hostnames), while **cgroups** restrict how much CPU and RAM it can *use*.',
          vi: 'Khác với máy ảo VM, container dùng chung một nhân Linux với máy chủ. **Namespaces** giới hạn những gì tiến trình *nhìn thấy* (file, PID, mạng, hostname), còn **cgroups** giới hạn tài nguyên CPU/RAM nó được *tiêu thụ*.',
        },
        notice: {
          en: 'Nix build sandboxes also use Linux namespaces (`mnt`, `net`, `pid`, `user`) so derivations cannot read network secrets or host `/usr/lib`.',
          vi: 'Sandbox biên dịch của Nix cũng dùng chính Linux namespaces (`mnt`, `net`, `pid`, `user`) để chặn build đọc mạng hay thư viện ngoài ý muốn.',
        },
      },
      {
        id: 'm9-02-s2',
        title: { en: 'Step 1: List Active Kernel Namespaces', vi: 'Bước 1: Liệt kê các Namespace đang chạy' },
        badge: { en: 'Inspect', vi: 'Kiểm tra' },
        narrative: {
          en: 'Run `lsns` to inspect every active namespace ID (`NS`), its `TYPE`, attached process count (`NPROCS`), and root `PID`.',
          vi: 'Chạy `lsns` để xem mã `NS`, phân loại `TYPE`, số tiến trình tham gia (`NPROCS`) và `PID` gốc của từng namespace.',
        },
        codeWalkthrough: {
          title: { en: 'The 7 Linux Namespaces Backing Containers', vi: '7 Linux Namespaces tạo nên Container' },
          language: 'conf',
          filename: 'man 7 namespaces',
          lines: [
            {
              line: 'mnt    (Mount)   -> private filesystem mount tree',
              note: { en: 'Gives a container its own `/` rootfs without touching host mounts.', vi: 'Cấp cây thư mục `/` riêng cho container mà không lộ mount của máy chủ.' },
              highlight: true,
            },
            {
              line: 'pid    (PID)     -> independent PID 1 process numbering',
              note: { en: 'Lets the container entry process become `PID 1` inside its sandbox.', vi: 'Cho phép tiến trình chính bên trong container mang số hiệu `PID 1` riêng.' },
              highlight: true,
            },
            {
              line: 'net    (Network) -> isolated NICs, routes, ports & nft rules',
              note: { en: 'Provides dedicated loopback, IPs, and port tables (`:8080` per container).', vi: 'Tách biệt card mạng, bảng định tuyến, firewall và dải cổng riêng.' },
              highlight: true,
            },
            {
              line: 'ipc    (IPC)     -> isolated SysV / POSIX shared memory',
              note: { en: 'Prevents processes across containers from reading each other’s IPC queues.', vi: 'Ngăn tiến trình giữa các container dùng chung bộ nhớ chia sẻ IPC.' },
            },
            {
              line: 'uts    (UTS)     -> isolated hostname & NIS domain name',
              note: { en: 'Allows each container to set its own `hostname` cleanly.', vi: 'Cho phép mỗi container đặt một `hostname` độc lập.' },
            },
            {
              line: 'user   (User)    -> maps container UID 0 to unprivileged host UID',
              note: { en: 'Enables rootless containers where inside-root has zero host privilege.', vi: 'Ánh xạ `UID 0` trong container sang user thường ngoài máy chủ (rootless).' },
            },
            {
              line: 'cgroup (Cgroup)  -> hides host /sys/fs/cgroup hierarchy',
              note: { en: 'Virtualizes visible CPU/RAM control-group paths inside the container.', vi: 'Ảo hóa cây `/sys/fs/cgroup` để container chỉ thấy giới hạn của chính nó.' },
            },
          ],
        },
        task: {
          prompt: { en: 'Display active system namespaces with `lsns`.', vi: 'Liệt kê các namespace trong nhân bằng `lsns`.' },
          suggestedCmd: 'lsns',
          hint: { en: 'Run `lsns`.', vi: 'Chạy `lsns`.' },
          validate: ({ result }) => !result.error && result.output.includes('NS') && result.output.includes('TYPE'),
        },
      },
      {
        id: 'm9-02-s3',
        title: { en: 'Step 2: Spawn an Isolated Network Subshell (unshare)', vi: 'Bước 2: Tách namespace mạng bằng unshare' },
        badge: { en: 'Isolate', vi: 'Cô lập' },
        narrative: {
          en: 'Use `unshare` to detach a new process (`bash`) into a brand-new `net` namespace without needing Docker installed.',
          vi: 'Dùng `unshare` để tách một phiên `bash` mới vào một `net` namespace hoàn toàn mới mà không cần cài Docker.',
        },
        task: {
          prompt: { en: 'Unshare a fresh network namespace via `sudo unshare --net bash`.', vi: 'Tách namespace mạng mới bằng `sudo unshare --net bash`.' },
          suggestedCmd: 'sudo unshare --net bash',
          hint: { en: 'Run `sudo unshare --net bash`.', vi: 'Chạy `sudo unshare --net bash`.' },
          validate: ({ result }) => !result.error && result.output.includes('net:'),
        },
      },
      {
        id: 'm9-02-s4',
        title: { en: 'Step 3: Filter Namespaces by Type', vi: 'Bước 3: Lọc namespace theo loại (-t net)' },
        badge: { en: 'Verify', vi: 'Xác minh' },
        narrative: {
          en: 'Query `lsns -t net` to inspect all network namespaces side-by-side and confirm the newly unshared environment appears.',
          vi: 'Chạy `lsns -t net` để xem riêng các network namespace và xác nhận môi trường vừa tách đã được ghi nhận.',
        },
        task: {
          prompt: { en: 'Filter network namespaces with `lsns -t net`.', vi: 'Lọc các network namespace bằng `lsns -t net`.' },
          suggestedCmd: 'lsns -t net',
          hint: { en: 'Run `lsns -t net`.', vi: 'Chạy `lsns -t net`.' },
          validate: ({ result }) => !result.error && result.output.includes('net'),
        },
      },
    ],
  },
  {
    id: 'm9-03-use-method-60s',
    moduleId: 9,
    order: 3,
    title: { en: '60-Second Performance Triage & USE Method (uptime, vmstat, iostat)', vi: 'Chẩn đoán Hiệu năng 60 Giây & USE Method (uptime, vmstat, iostat)' },
    shortTitle: { en: 'USE Method (60s)', vi: 'Hiệu năng 60s (USE)' },
    commands: ['uptime', 'vmstat', 'iostat'],
    diagramKind: 'linux-internals',
    scenario: 'linux-perf-trace-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Once you know how namespaces partition processes, the next SRE superpower is diagnosing *why* a server feels sluggish using Brendan Gregg’s **USE Method** (Utilization, Saturation, Errors).',
        vi: 'Sau khi nắm cách cô lập tiến trình, kỹ năng SRE cốt lõi tiếp theo là tìm ra *vì sao* máy chủ bị chậm theo phương pháp **USE** của Brendan Gregg (Utilization, Saturation, Errors).',
      },
      realWorldWhy: {
        en: 'During a production slowdown, SSHing in and guessing blindly wastes precious minutes. Running a fixed 60-second checklist separates CPU starvation, memory swapping, and disk I/O saturation immediately.',
        vi: 'Khi hệ thống giật lag, đoán mò sẽ tốn nhiều thời gian quý giá. Đi đúng danh sách kiểm tra 60 giây giúp tách bạch ngay nút cổ chai nằm ở CPU, RAM/swap hay độ trễ ổ đĩa.',
      },
      concepts: ['USE Method (Utilization, Saturation, Errors)', 'Load average (1m/5m/15m)', 'vmstat si/so swap & wa', 'iostat -xz await & %util'],
      prereqHint: {
        en: 'Pairs with `free -h` and `ps aux` from `m8-06-oom-incident-triage`.',
        vi: 'Kết hợp chặt với `free -h` và `ps aux` từ bài `m8-06-oom-incident-triage`.',
      },
    },
    steps: [
      {
        id: 'm9-03-s1',
        title: { en: 'Systematic Bottleneck Triage in 60 Seconds', vi: 'Quy trình khoanh vùng nghẽn cổ chai trong 60 giây' },
        badge: { en: 'Methodology', vi: 'Phương pháp' },
        narrative: {
          en: 'Every hardware resource (CPU, Memory, Disk, Network) is checked along three axes: **Utilization** (% busy), **Saturation** (queued waiting work), and **Errors** (kernel/hardware faults). Start broad with `uptime`, then drill into `vmstat` and `iostat -xz`.',
          vi: 'Mỗi tài nguyên phần cứng (CPU, RAM, Đĩa, Mạng) đều được soi qua 3 chỉ số: **Utilization** (% bận), **Saturation** (hàng đợi chờ) và **Errors** (lỗi). Bắt đầu từ tổng quan bằng `uptime`, rồi đi sâu vào `vmstat` và `iostat -xz`.',
        },
      },
      {
        id: 'm9-03-s2',
        title: { en: 'Step 1: Check System Load Averages (uptime)', vi: 'Bước 1: Xem tải hệ thống trung bình (uptime)' },
        badge: { en: 'Load Avg', vi: 'Tải hệ thống' },
        narrative: {
          en: 'Run `uptime` first to read the 1-, 5-, and 15-minute load averages. On Linux, load average counts runnable CPU tasks *plus* uninterruptible disk I/O (`D`-state) tasks.',
          vi: 'Chạy `uptime` đầu tiên để xem load average 1, 5 và 15 phút. Trên Linux, con số này tính cả tiến trình chờ CPU lẫn tiến trình đang kẹt chờ đọc ghi đĩa (`D`-state).',
        },
        codeWalkthrough: {
          title: { en: 'Brendan Gregg’s 60-Second Linux Triage Checklist', vi: 'Checklist 60 giây chuẩn đoán Linux của Brendan Gregg' },
          language: 'bash',
          filename: '60s-triage.sh',
          lines: [
            {
              line: 'uptime                # 1. Load averages (CPU + uninterruptible I/O)',
              note: { en: 'Compare 1m vs 5m vs 15m to see if load is rising or falling.', vi: 'So sánh 1p, 5p, 15p để biết tải đang tăng vọt hay đang hạ nhiệt.' },
              highlight: true,
            },
            {
              line: 'dmesg -T | tail       # 2. Recent kernel errors / OOM kills',
              note: { en: 'Spot hardware resets, driver errors, or OOM killer terminations early.', vi: 'Phát hiện sớm lỗi phần cứng, driver hoặc tiến trình vừa bị OOM giết.' },
            },
            {
              line: 'vmstat 1              # 3. Run queue (r), swap (si/so), CPU wa%',
              note: { en: 'Check CPU saturation (`r > cores`), swapping (`si/so`), and I/O wait (`wa`).', vi: 'Xem hàng đợi CPU (`r`), hoạt động swap (`si/so`) và tỷ lệ chờ đĩa (`wa`).' },
              highlight: true,
            },
            {
              line: 'mpstat -P ALL 1       # 4. Per-CPU balance (single-thread bottleneck)',
              note: { en: 'Reveals if one core sits at 100% while other cores sit idle.', vi: 'Nhận diện tình trạng một nhân CPU quá tải 100% trong khi các nhân khác rảnh.' },
            },
            {
              line: 'pidstat 1             # 5. Per-process CPU breakdown over time',
              note: { en: 'Pinpoints which specific PID drives CPU usage without `top` flicker.', vi: 'Chỉ rõ PID nào đang đốt CPU theo từng giây.' },
            },
            {
              line: 'iostat -xz 1          # 6. Disk throughput, await latency, %util',
              note: { en: 'Checks block device saturation (`%util`) and read/write queue delay (`await`).', vi: 'Đo độ bão hòa ổ đĩa (`%util`) và độ trễ phục vụ (`await` ms).' },
              highlight: true,
            },
            {
              line: 'free -m               # 7. Available memory & page cache headroom',
              note: { en: 'Verifies true `available` RAM before OOM occurs.', vi: 'Kiểm tra RAM khả dụng thực (`available`) và mức dùng page cache.' },
            },
            {
              line: 'sar -n DEV 1          # 8. NIC rx/tx throughput & interface saturation',
              note: { en: 'Checks whether network links are hitting bandwidth caps.', vi: 'Xem card mạng có chạm trần băng thông rx/tx hay không.' },
            },
            {
              line: 'sar -n TCP,ETCP 1     # 9. TCP active/passive opens & retransmits',
              note: { en: 'Rising `retrans/s` exposes packet loss or congested links.', vi: 'Chỉ số `retrans/s` tăng cao báo hiệu rớt gói hoặc nghẽn mạng.' },
            },
            {
              line: 'top                   # 10. Overall live process & memory overview',
              note: { en: 'Final interactive overview once specific subsystems are ruled in/out.', vi: 'Tổng hợp trực quan sau khi đã khoanh vùng xong từng phân hệ.' },
            },
          ],
        },
        task: {
          prompt: { en: 'Check the 1/5/15-minute load averages with `uptime`.', vi: 'Xem chỉ số tải trung bình 1/5/15 phút bằng `uptime`.' },
          suggestedCmd: 'uptime',
          hint: { en: 'Run `uptime`.', vi: 'Chạy `uptime`.' },
          validate: ({ result }) => !result.error && result.output.includes('4.85'),
        },
      },
      {
        id: 'm9-03-s3',
        title: { en: 'Step 2: Inspect CPU Queue, Swap & iowait (vmstat)', vi: 'Bước 2: Soi hàng đợi CPU, Swap & iowait (vmstat)' },
        badge: { en: 'VM & CPU', vi: 'CPU & RAM' },
        narrative: {
          en: 'Run `vmstat` to view runnable processes (`r`), blocked I/O (`b`), swap-in/out (`si`, `so`), and CPU time spent waiting on disk (`wa`).',
          vi: 'Chạy `vmstat` để đọc số tiến trình chờ CPU (`r`), chờ I/O (`b`), lưu lượng swap vào/ra (`si`, `so`) và phần trăm CPU kẹt chờ đĩa (`wa`).',
        },
        task: {
          prompt: { en: 'Inspect virtual memory and scheduler stats with `vmstat`.', vi: 'Kiểm tra hàng đợi CPU và hoạt động swap bằng `vmstat`.' },
          suggestedCmd: 'vmstat',
          hint: { en: 'Run `vmstat`.', vi: 'Chạy `vmstat`.' },
          validate: ({ result }) => !result.error && result.output.includes('si   so'),
        },
      },
      {
        id: 'm9-03-s4',
        title: { en: 'Step 3: Measure Disk Latency & Saturation (iostat -xz)', vi: 'Bước 3: Đo độ trễ & độ bão hòa ổ đĩa (iostat -xz)' },
        badge: { en: 'Disk I/O', vi: 'Đĩa I/O' },
        narrative: {
          en: '`vmstat` showed `wa = 12%` and swap activity. Confirm whether block device `vda` is saturated by checking `await` latency and `%util` with `iostat -xz`.',
          vi: '`vmstat` cho thấy `wa = 12%` và đang swap. Kiểm tra thêm ổ đĩa `vda` có bị quá tải không thông qua độ trễ `await` và `%util` bằng `iostat -xz`.',
        },
        task: {
          prompt: { en: 'Inspect extended block I/O statistics with `iostat -xz`.', vi: 'Xem thông số I/O chi tiết của ổ đĩa bằng `iostat -xz`.' },
          suggestedCmd: 'iostat -xz',
          hint: { en: 'Run `iostat -xz`.', vi: 'Chạy `iostat -xz`.' },
          validate: ({ result }) => !result.error && result.output.includes('%util'),
        },
      },
    ],
  },
  {
    id: 'm9-04-kernel-ring-dmesg',
    moduleId: 9,
    order: 4,
    title: { en: 'Kernel Ring Buffer & Severity Filtering (dmesg)', vi: 'Bộ đệm Vòng Kernel & Lọc Mức độ Lỗi (dmesg)' },
    shortTitle: { en: 'Kernel Ring (dmesg)', vi: 'Kernel Ring (dmesg)' },
    commands: ['dmesg'],
    diagramKind: 'linux-internals',
    scenario: 'linux-perf-trace-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'Step 2 of the 60-second checklist asks `dmesg` for kernel-level clues. Here you examine the kernel ring buffer across boot events, `warn` page-allocation pressure, and `err` OOM kills.',
        vi: 'Bước 2 trong checklist 60 giây là đọc `dmesg`. Bài này đi sâu vào bộ đệm vòng (ring buffer) của nhân từ lúc mount ổ đĩa, cảnh báo thiếu trang nhớ (`warn`) tới lỗi OOM (`err`).',
      },
      realWorldWhy: {
        en: 'Filesystems remounting read-only (`EXT4-fs error`), NVMe timeouts, NIC link flaps, and OOM kills happen below systemd services—only the kernel ring buffer logs them.',
        vi: 'Các sự cố như ổ `EXT4` tự chuyển chỉ-đọc, đứt kết nối card mạng hay cấp phát bộ nhớ thất bại xảy ra dưới tầng kernel—chỉ có `dmesg` mới lưu dấu vết.',
      },
      concepts: ['Kernel ring buffer', 'Log severity levels (info, warn, err)', 'Page allocation failures'],
      prereqHint: {
        en: 'Complements `journalctl` (userspace services) with raw kernel messages.',
        vi: 'Bổ sung cho `journalctl` (log dịch vụ userspace) bằng thông điệp trực tiếp từ nhân Linux.',
      },
    },
    steps: [
      {
        id: 'm9-04-s1',
        title: { en: 'How the Kernel Ring Buffer Works', vi: 'Cơ chế hoạt động của Kernel Ring Buffer' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'The kernel writes boot, driver, filesystem, and memory diagnostics into a fixed-size circular memory buffer (`ring buffer`) before userspace logging even starts. Filter entries cleanly by severity using `dmesg -l <level>`.',
          vi: 'Nhân Linux ghi mọi thông báo khởi động, driver, filesystem và bộ nhớ vào một vùng đệm vòng (`ring buffer`) kích thước cố định trước cả khi các dịch vụ userspace chạy. Dùng `dmesg -l <mức>` để lọc nhanh các cảnh báo nghiêm trọng.',
        },
      },
      {
        id: 'm9-04-s2',
        title: { en: 'Step 1: Read the Full Kernel Ring Buffer', vi: 'Bước 1: Đọc toàn bộ bộ đệm vòng kernel' },
        badge: { en: 'Inspect', vi: 'Kiểm tra' },
        narrative: {
          en: 'Print all buffered kernel messages with `dmesg` to observe the timeline from `EXT4-fs` root mount up to runtime memory alerts.',
          vi: 'In toàn bộ thông điệp đang lưu trong `dmesg` để theo dõi dòng thời gian từ lúc mount phân vùng `EXT4-fs` tới khi phát sinh cảnh báo bộ nhớ.',
        },
        task: {
          prompt: { en: 'Read the kernel ring buffer using `dmesg`.', vi: 'Đọc toàn bộ bộ đệm vòng kernel bằng `dmesg`.' },
          suggestedCmd: 'dmesg',
          hint: { en: 'Run `dmesg`.', vi: 'Chạy `dmesg`.' },
          validate: ({ result }) => !result.error && result.output.includes('EXT4-fs'),
        },
      },
      {
        id: 'm9-04-s3',
        title: { en: 'Step 2: Filter Kernel Warnings (-l warn)', vi: 'Bước 2: Lọc cảnh báo mức warn (-l warn)' },
        badge: { en: 'Warnings', vi: 'Cảnh báo' },
        narrative: {
          en: 'Before the OOM kill fired, the kernel warned about memory pressure. Isolate warning-level entries with `dmesg -l warn`.',
          vi: 'Trước khi OOM xảy ra, nhân đã phát cảnh báo thiếu bộ nhớ. Hãy lọc riêng các dòng mức `warn` bằng `dmesg -l warn`.',
        },
        task: {
          prompt: { en: 'Filter warning-level kernel entries via `dmesg -l warn`.', vi: 'Lọc thông điệp cảnh báo của nhân bằng `dmesg -l warn`.' },
          suggestedCmd: 'dmesg -l warn',
          hint: { en: 'Run `dmesg -l warn`.', vi: 'Chạy `dmesg -l warn`.' },
          validate: ({ result }) => !result.error && result.output.includes('page allocation failure'),
        },
      },
      {
        id: 'm9-04-s4',
        title: { en: 'Step 3: Isolate Critical Kernel Errors (-l err)', vi: 'Bước 3: Tách riêng lỗi nghiêm trọng (-l err)' },
        badge: { en: 'Errors', vi: 'Lỗi nhân' },
        narrative: {
          en: 'Now filter strictly to `err` severity (`dmesg -l err`) to isolate the fatal OOM kill record without boot noise.',
          vi: 'Giờ lọc riêng mức lỗi `err` (`dmesg -l err`) để nhìn thẳng dòng sự cố OOM mà không bị lẫn thông báo khởi động.',
        },
        task: {
          prompt: { en: 'Filter error-level kernel messages with `dmesg -l err`.', vi: 'Lọc riêng lỗi mức `err` bằng `dmesg -l err`.' },
          suggestedCmd: 'dmesg -l err',
          hint: { en: 'Run `dmesg -l err`.', vi: 'Chạy `dmesg -l err`.' },
          validate: ({ result }) => !result.error && result.output.includes('Out of memory'),
        },
      },
    ],
  },
  {
    id: 'm9-05-strace-missing-config',
    moduleId: 9,
    order: 5,
    title: { en: 'Syscall Tracing & Silent Crash Repair (strace)', vi: 'Truy vết Syscall & Sửa lỗi Ứng dụng Thoát ngầm (strace)' },
    shortTitle: { en: 'Syscall Trace (strace)', vi: 'Truy vết (strace)' },
    commands: ['strace', '>'],
    diagramKind: 'linux-internals',
    scenario: 'linux-perf-trace-lab',
    bridgeIntro: {
      fromPrev: {
        en: 'When neither `journalctl` nor `dmesg` explains why a compiled binary exits immediately with code 1, drop to the system-call boundary between userspace and the kernel using `strace`.',
        vi: 'Khi cả `journalctl` lẫn `dmesg` đều không nói rõ vì sao một chương trình biên dịch sẵn vừa chạy đã thoát mã lỗi 1, hãy đứng ngay ranh giới giao tiếp với nhân bằng `strace`.',
      },
      realWorldWhy: {
        en: 'Third-party binaries often hide hardcoded `/etc/...` config paths or permissions failures behind generic errors. One `strace` trace shows the exact `openat(...) = -1 ENOENT` call in seconds.',
        vi: 'Nhiều file binary bên thứ ba tự tìm đường dẫn `/etc/...` cứng bên trong mã nguồn và báo lỗi chung chung khi thiếu file. Chỉ một lần chạy `strace` là lộ ngay dòng `openat(...) = -1 ENOENT`.',
      },
      concepts: ['Userspace-kernel syscall boundary', 'openat() & -1 ENOENT', 'exit_group(0) clean exit'],
      prereqHint: {
        en: 'Combines I/O redirection (`>` from Module 03) with Section 2 Linux syscalls.',
        vi: 'Kết hợp chuyển hướng `>` (Module 03) với kỹ năng đọc System Call Section 2.',
      },
    },
    steps: [
      {
        id: 'm9-05-s1',
        title: { en: 'Crossing the Userspace–Kernel Syscall Boundary', vi: 'Quan sát ranh giới Syscall giữa Ứng dụng và Nhân' },
        badge: { en: 'Concept', vi: 'Khái niệm' },
        narrative: {
          en: 'Every binary—whether C, Rust, Go, or Python—must ask the Linux kernel via **syscalls** (`execve`, `openat`, `read`, `write`, `exit_group`) to touch files or sockets. `strace` prints every syscall and its return value (`>= 0` success, `-1 ERRNO` failure).',
          vi: 'Mọi chương trình—dù viết bằng C, Rust, Go hay Python—đều phải nhờ nhân Linux qua **syscall** (`execve`, `openat`, `read`, `write`, `exit_group`) để mở file hay socket. `strace` ghi lại từng lệnh gọi và mã trả về (`>= 0` thành công, `-1 ERRNO` lỗi).',
        },
      },
      {
        id: 'm9-05-s2',
        title: { en: 'Step 1: Trace /usr/local/bin/zoo-worker', vi: 'Bước 1: Truy vết syscall của zoo-worker' },
        badge: { en: 'Trace', vi: 'Truy vết' },
        narrative: {
          en: '`/usr/local/bin/zoo-worker` exits immediately with status `1`. Run `strace /usr/local/bin/zoo-worker` to see which file syscall fails with `-1 ENOENT`.',
          vi: '`/usr/local/bin/zoo-worker` thoát ngay lập tức với mã trạng thái `1`. Chạy `strace /usr/local/bin/zoo-worker` để bắt đúng syscall mở file đang trả về `-1 ENOENT`.',
        },
        codeWalkthrough: {
          title: { en: 'Reading an ENOENT Failure in strace', vi: 'Đọc dấu vết lỗi ENOENT trong strace' },
          language: 'output',
          filename: 'strace /usr/local/bin/zoo-worker',
          lines: [
            {
              line: 'execve("/usr/local/bin/zoo-worker", ["/usr/local/bin/zoo-worker"], 0x7ffd) = 0',
              note: { en: 'Kernel loaded the executable binary cleanly (`= 0`).', vi: 'Nhân đã nạp và khởi chạy file thực thi thành công (`= 0`).' },
            },
            {
              line: 'brk(NULL)                               = 0x55a8b000',
              note: { en: 'Initial heap memory boundary check.', vi: 'Khởi tạo ranh giới vùng nhớ heap ban đầu.' },
            },
            {
              line: 'openat(AT_FDCWD, "/etc/zoo-worker.conf", O_RDONLY) = -1 ENOENT (No such file or directory)',
              note: {
                en: 'ROOT CAUSE: worker tries opening `/etc/zoo-worker.conf` read-only, returning `-1 ENOENT` (Error NO ENTry).',
                vi: 'NGUYÊN NHÂN GỐC: tiến trình tìm mở `/etc/zoo-worker.conf` nhưng file chưa tồn tại (`-1 ENOENT`).',
              },
              highlight: true,
            },
            {
              line: 'exit_group(1)                           = ?',
              note: { en: 'Worker aborts all threads with exit status `1` because config is missing.', vi: 'Ứng dụng thoát toàn bộ với mã lỗi `1` vì thiếu file cấu hình.' },
            },
          ],
        },
        task: {
          prompt: { en: 'Trace system calls made by `/usr/local/bin/zoo-worker` with `strace`.', vi: 'Truy vết syscall của binary bằng `strace /usr/local/bin/zoo-worker`.' },
          suggestedCmd: 'strace /usr/local/bin/zoo-worker',
          hint: { en: 'Run `strace /usr/local/bin/zoo-worker`.', vi: 'Chạy `strace /usr/local/bin/zoo-worker`.' },
          challengeKind: 'fix-bug',
          symptom: {
            en: '`/usr/local/bin/zoo-worker` aborts at startup with exit status `1` due to a missing config file.',
            vi: '`/usr/local/bin/zoo-worker` vừa chạy đã thoát với mã lỗi `1` do thiếu file cấu hình.',
          },
          validate: ({ result }) =>
            result.output.includes('ENOENT') ||
            Boolean(result.error && result.error.includes('/etc/zoo-worker.conf')),
        },
      },
      {
        id: 'm9-05-s3',
        title: { en: 'Step 2: Create /etc/zoo-worker.conf', vi: 'Bước 2: Tạo file /etc/zoo-worker.conf bị thiếu' },
        badge: { en: 'Fix', vi: 'Khắc phục' },
        narrative: {
          en: '`strace` caught `openat(..., "/etc/zoo-worker.conf", O_RDONLY) = -1 ENOENT`. Create `/etc/zoo-worker.conf` containing `MODE=production` using output redirection `>`.',
          vi: '`strace` đã chỉ rõ file bị thiếu là `/etc/zoo-worker.conf`. Hãy tạo file này với nội dung `MODE=production` bằng toán tử chuyển hướng `>`.',
        },
        task: {
          prompt: { en: 'Write `/etc/zoo-worker.conf` via `echo MODE=production > /etc/zoo-worker.conf`.', vi: 'Tạo file cấu hình bằng `echo MODE=production > /etc/zoo-worker.conf`.' },
          suggestedCmd: 'echo MODE=production > /etc/zoo-worker.conf',
          hint: { en: 'Run `echo MODE=production > /etc/zoo-worker.conf`.', vi: 'Chạy `echo MODE=production > /etc/zoo-worker.conf`.' },
          challengeKind: 'fix-bug',
          symptom: {
            en: '`/etc/zoo-worker.conf` does not exist yet on disk (`ENOENT`).',
            vi: 'File `/etc/zoo-worker.conf` hiện chưa tồn tại trên hệ thống (`ENOENT`).',
          },
          validate: ({ result }) => !result.error && result.action.type === 'redirect',
        },
      },
      {
        id: 'm9-05-s4',
        title: { en: 'Step 3: Re-Trace & Confirm Clean Exit (0)', vi: 'Bước 3: Chạy lại strace & Xác nhận thoát mã 0' },
        badge: { en: 'Verify', vi: 'Xác minh' },
        narrative: {
          en: 'Re-run `strace /usr/local/bin/zoo-worker` to confirm `openat` returns file descriptor `3`, reads `MODE=production`, and exits cleanly with `+++ exited with 0 +++`.',
          vi: 'Chạy lại `strace /usr/local/bin/zoo-worker` để thấy `openat` trả về file descriptor `3`, đọc được `MODE=production` và kết thúc gọn với `+++ exited with 0 +++`.',
        },
        task: {
          prompt: { en: 'Verify the fix with `strace /usr/local/bin/zoo-worker`.', vi: 'Xác minh lại bằng `strace /usr/local/bin/zoo-worker`.' },
          suggestedCmd: 'strace /usr/local/bin/zoo-worker',
          hint: { en: 'Run `strace /usr/local/bin/zoo-worker`.', vi: 'Chạy `strace /usr/local/bin/zoo-worker`.' },
          validate: ({ result }) => !result.error && result.output.includes('exited with 0'),
        },
      },
    ],
  },
];

export const QUIZ_9: QuizDef = {
  id: 'quiz-9',
  moduleId: 9,
  title: { en: 'Quiz 9: Kernel Internals, Namespaces & USE Performance', vi: 'Kiểm tra 9: Nhân Linux, Namespaces & Hiệu năng USE' },
  description: {
    en: 'Verify your mastery of kernel routing, network and container namespaces (unshare/lsns), the 60-second USE checklist, dmesg ring filtering, and strace debugging.',
    vi: 'Kiểm tra kiến thức về định tuyến nhân, namespace mạng & container (unshare/lsns), phương pháp hiệu năng 60 giây USE, lọc dmesg và truy vết syscall với strace.',
  },
  questions: [
    {
      id: 'q9-1',
      kind: 'input',
      prompt: {
        en: 'Write the `ip` command that asks the kernel routing table exactly how packets will reach `1.1.1.1`.',
        vi: 'Viết lệnh `ip` để hỏi trực tiếp bảng định tuyến của nhân xem gói tin tới `1.1.1.1` sẽ đi qua card mạng và gateway nào.',
      },
      placeholder: 'ip route get 1.1.1.1',
      acceptedPatterns: ['^ip\\s+(r|route)\\s+get\\s+1\\.1\\.1\\.1\\s*$'],
      exampleAnswer: 'ip route get 1.1.1.1',
      explanation: {
        en: '`ip route get <ip>` performs an actual kernel route lookup and prints the selected interface, next-hop gateway, and source IP.',
        vi: '`ip route get <ip>` tra cứu trực tiếp bảng định tuyến trong nhân và trả về card mạng, gateway kế tiếp cùng IP nguồn được chọn.',
      },
    },
    {
      id: 'q9-2',
      kind: 'choice',
      prompt: {
        en: 'Which pair of Linux kernel mechanisms forms the foundation of containers like Docker and Podman?',
        vi: 'Cặp cơ chế nào trong nhân Linux tạo nên nền tảng của container như Docker hay Podman?',
      },
      options: [
        {
          en: 'Namespaces (isolating visibility: `mnt`, `pid`, `net`, `user`, `ipc`, `uts`, `cgroup`) + cgroups (limiting CPU/RAM)',
          vi: 'Namespaces (cô lập tầm nhìn: `mnt`, `pid`, `net`, `user`, `ipc`, `uts`, `cgroup`) + cgroups (giới hạn CPU/RAM)',
        },
        {
          en: 'Running a separate bootloader and hardware BIOS per container',
          vi: 'Chạy riêng một bootloader và BIOS phần cứng cho từng container',
        },
        {
          en: 'Converting shell scripts into `.tar.gz` archives via `crontab`',
          vi: 'Nén các script thành file `.tar.gz` qua `crontab`',
        },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Containers share the host Linux kernel; namespaces isolate what processes see (`lsns`, `unshare`) while cgroups enforce CPU, memory, and I/O quotas.',
        vi: 'Container dùng chung nhân Linux với máy chủ: namespaces tách tầm nhìn (`lsns`, `unshare`) còn cgroups giới hạn tài nguyên CPU, RAM và I/O.',
      },
    },
    {
      id: 'q9-3',
      kind: 'choice',
      prompt: {
        en: 'During a 60-second USE Method check, what do rising `si` and `so` numbers in `vmstat` tell you?',
        vi: 'Trong quy trình kiểm tra 60 giây USE, việc cột `si` và `so` trong `vmstat` tăng cao cho biết điều gì?',
      },
      options: [
        {
          en: 'Physical RAM is exhausted and the kernel is actively swapping memory pages to and from disk',
          vi: 'RAM vật lý đang căng thẳng và nhân Linux phải liên tục đẩy/nạp trang nhớ qua swap trên đĩa',
        },
        {
          en: 'All network sockets have switched to UDP mode',
          vi: 'Mọi socket mạng đã chuyển sang giao thức UDP',
        },
        {
          en: 'The filesystem has run out of `vfat` boot space',
          vi: 'Phân vùng khởi động `vfat` đã hết dung lượng',
        },
      ],
      correctIndex: 0,
      explanation: {
        en: '`si` (swap-in) and `so` (swap-out) measure kilobytes/sec moving between RAM and swap space—sustained non-zero values indicate memory saturation.',
        vi: '`si` (swap-in) và `so` (swap-out) đo lượng bộ nhớ di chuyển giữa RAM và đĩa swap—giá trị khác 0 kéo dài báo hiệu thiếu RAM nghiêm trọng.',
      },
    },
    {
      id: 'q9-4',
      kind: 'input',
      prompt: {
        en: 'Type the command to filter kernel ring buffer entries strictly to warning (`warn`) severity.',
        vi: 'Gõ lệnh lọc bộ đệm vòng kernel để chỉ xem các thông điệp mức cảnh báo (`warn`).',
      },
      placeholder: 'dmesg -l warn',
      acceptedPatterns: ['^dmesg\\s+-l\\s+warn\\s*$'],
      exampleAnswer: 'dmesg -l warn',
      explanation: {
        en: '`dmesg -l warn` filters the kernel ring buffer by log level (`warn`), surfacing memory allocation warnings or driver resets without info spam.',
        vi: '`dmesg -l warn` lọc thông điệp từ nhân Linux theo mức `warn`, giúp phát hiện nhanh cảnh báo bộ nhớ hoặc lỗi driver.',
      },
    },
    {
      id: 'q9-5',
      kind: 'input',
      prompt: {
        en: 'Write the command to trace live system calls executed by `/usr/local/bin/zoo-worker` when diagnosing a silent startup crash.',
        vi: 'Viết lệnh truy vết các system call trực tiếp của `/usr/local/bin/zoo-worker` khi cần tìm nguyên nhân tự thoát lúc khởi động.',
      },
      placeholder: 'strace /usr/local/bin/zoo-worker',
      acceptedPatterns: ['^strace\\s+(?:-e\\s+\\S+\\s+)?/usr/local/bin/zoo-worker\\s*$'],
      exampleAnswer: 'strace /usr/local/bin/zoo-worker',
      explanation: {
        en: '`strace` intercepts kernel syscalls (`openat`, `read`, `exit_group`), exposing exact missing-file errors such as `-1 ENOENT`.',
        vi: '`strace` theo dõi từng syscall (`openat`, `read`, `exit_group`), chỉ ra ngay lỗi thiếu file như `-1 ENOENT`.',
      },
    },
  ],
};
