import { createDefaultNixState } from './nixCommands';
import { createDefaultOpsState } from './opsCommands';
import type { DiskMount, LinuxState, PrintJob, ProcessEntry, UserAccount, VNode } from './types';
import { deepClone } from './vfs';

function makeFile(
  name: string,
  content: string,
  opts: Partial<Pick<VNode, 'owner' | 'group' | 'mode' | 'modified'>> = {},
): VNode {
  return {
    name,
    kind: 'file',
    owner: opts.owner ?? 'zoo',
    group: opts.group ?? 'keepers',
    mode: opts.mode ?? 0o644,
    size: content.length,
    modified: opts.modified ?? 'Dec 08 09:30',
    content,
  };
}

function makeDir(
  name: string,
  children: Record<string, VNode>,
  opts: Partial<Pick<VNode, 'owner' | 'group' | 'mode' | 'modified'>> = {},
): VNode {
  return {
    name,
    kind: 'dir',
    owner: opts.owner ?? 'zoo',
    group: opts.group ?? 'keepers',
    mode: opts.mode ?? 0o755,
    size: 4096,
    modified: opts.modified ?? 'Dec 08 09:00',
    children,
  };
}

const DEFAULT_USERS: Record<string, UserAccount> = {
  zoo: {
    username: 'zoo',
    uid: 1000,
    gid: 100,
    home: '/home/zoo',
    fullName: 'Zoo Keeper',
    shell: '/bin/bash',
    groups: ['keepers', 'staff', 'animals'],
    office: 'North Gate Pavillion',
    plan: 'Morning feeding rounds & enclosure audit.',
  },
  ranger: {
    username: 'ranger',
    uid: 1001,
    gid: 100,
    home: '/home/ranger',
    fullName: 'Park Ranger',
    shell: '/bin/bash',
    groups: ['keepers', 'rangers'],
    office: 'Safari Trail Post 2',
    plan: 'Inspecting savannah perimeter fences.',
  },
  vet: {
    username: 'vet',
    uid: 1002,
    gid: 101,
    home: '/home/vet',
    fullName: 'Dr. Maya Chen (Zoo Vet)',
    shell: '/bin/bash',
    groups: ['medical', 'keepers'],
    office: 'Clinic Wing B',
    plan: 'Vaccinations for primates and reptiles.',
  },
};

const DEFAULT_PROCESSES: ProcessEntry[] = [
  { pid: 1, ppid: 0, user: 'root', cpu: 0.0, mem: 0.1, stat: 'Ss', tty: '?', time: '0:04', command: '/sbin/init' },
  { pid: 214, ppid: 1, user: 'root', cpu: 0.1, mem: 0.3, stat: 'Ss', tty: '?', time: '0:01', command: '/usr/sbin/sshd' },
  { pid: 342, ppid: 214, user: 'zoo', cpu: 0.0, mem: 0.2, stat: 'Ss', tty: 'pts/0', time: '0:00', command: '-bash' },
  { pid: 812, ppid: 1, user: 'zoo', cpu: 0.4, mem: 0.8, stat: 'S', tty: 'pts/0', time: '0:12', command: 'feed_monitor --zone=all' },
  { pid: 1205, ppid: 1, user: 'ranger', cpu: 0.2, mem: 0.5, stat: 'S', tty: '?', time: '0:08', command: 'gate_sensor_daemon' },
  { pid: 4092, ppid: 342, user: 'zoo', cpu: 94.2, mem: 4.5, stat: 'R', tty: 'pts/0', time: '4:19', command: 'runaway_backup --loop' },
];

const DEFAULT_DISKS: DiskMount[] = [
  { filesystem: '/dev/sda1', sizeKb: 20480000, usedKb: 7372800, availKb: 13107200, mount: '/' },
  { filesystem: '/dev/sdb1', sizeKb: 40960000, usedKb: 18432000, availKb: 22528000, mount: '/home' },
  { filesystem: '/dev/sdc1', sizeKb: 10240000, usedKb: 8704000, availKb: 1536000, mount: '/var' },
  { filesystem: 'tmpfs', sizeKb: 2097152, usedKb: 131072, availKb: 1966080, mount: '/tmp' },
];

export function createBaseZooState(): LinuxState {
  const root: VNode = makeDir(
    '/',
    {
      home: makeDir(
        'home',
        {
          zoo: makeDir('zoo', {
            '.bashrc': makeFile('.bashrc', 'export PATH=/usr/local/bin:/usr/bin:/bin\nPS1="zoo> "\n', {
              mode: 0o644,
            }),
            '.zoo_secret': makeFile('.zoo_secret', 'Backup key: GIRAFFE-77\n', {
              mode: 0o600,
            }),
            'notes.txt': makeFile(
              'notes.txt',
              'Morning rounds:\n1. Check lion enclosure\n2. Refill elephant water trough\n3. Log primate weights\n4. Inspect gorilla glass\n5. Clean reptile heat lamps\n6. Update tiger feeding chart\n7. Sweep aviary walkway\n8. Lock night gates at 18:00\n',
            ),
            'schedule.txt': makeFile(
              'schedule.txt',
              '07:00 Lion feeding\n08:30 Elephant bath\n10:00 Primates enrichment\n14:00 Reptile misting\n16:30 Tiger training\n',
            ),
            'diet.txt': makeFile(
              'diet.txt',
              'lion: meat 8kg\nelephant: hay 120kg\ngorilla: greens 14kg\ntiger: meat 7kg\nzebra: grass 22kg\n',
            ),
            scripts: makeDir('scripts', {
              'feed.sh': makeFile('feed.sh', '#!/bin/bash\necho "Feeding complete for all zones."\n', {
                mode: 0o755,
              }),
            }),
            animals: makeDir('animals', {
              aardvark: makeFile('aardvark', 'Species: Orycteropus afer\nZone: Nocturnal House\nDiet: Termites & ants\n'),
              bear: makeFile('bear', 'Species: Ursus arctos\nZone: Forest Ridge\nDiet: Salmon, berries, honey\n'),
              cat: makeFile('cat', 'Species: Felis catus (barn cat)\nZone: Stable\nDiet: Kibble\n'),
              dog: makeFile('dog', 'Species: Lycaon pictus\nZone: Savannah East\nDiet: Meat\n'),
              elephant: makeFile('elephant', 'Species: Loxodonta africana\nZone: Watering Hole\nDiet: Hay, fruit, bark\n'),
              gorilla: makeFile('gorilla', 'Species: Gorilla gorilla\nZone: Canopy Dome\nDiet: Bamboo shoots, greens\n'),
              lion: makeFile('lion', 'Species: Panthera leo\nZone: Savannah Rock\nDiet: Beef & poultry\n'),
              monkey: makeFile('monkey', 'Species: Macaca mulatta\nZone: Treetop Walk\nDiet: Fruit, seeds\n'),
              tiger: makeFile('tiger', 'Species: Panthera tigris\nZone: Bamboo Creek\nDiet: Venison\n'),
              zebra: makeFile('zebra', 'Species: Equus quagga\nZone: Grasslands\nDiet: Grass & hay\n'),
              temp_cage: makeDir('temp_cage', {}),
              archive: makeDir('archive', {
                'census_2025.txt': makeFile('census_2025.txt', 'Total residents: 142\n'),
              }),
              primates: makeDir('primates', {
                chimp: makeFile('chimp', 'Species: Pan troglodytes\nGroup: Alpha troop\n'),
                baboon: makeFile('baboon', 'Species: Papio anubis\nGroup: Cliff troop\n'),
              }),
              cats: makeDir('cats', {
                cheetah: makeFile('cheetah', 'Species: Acinonyx jubatus\nTop speed: 110 km/h\n'),
                leopard: makeFile('leopard', 'Species: Panthera pardus\nHabitat: Acacia trees\n'),
              }),
              reptiles: makeDir('reptiles', {
                cobra: makeFile('cobra', 'Species: Ophiophagus hannah\nEnclosure: Glass Terrarium 2\n', {
                  mode: 0o640,
                }),
                iguana: makeFile('iguana', 'Species: Iguana iguana\nEnclosure: Sun Lamp 1\n'),
              }),
            }),
          }),
          ranger: makeDir(
            'ranger',
            {
              'report.txt': makeFile('report.txt', 'Perimeter check: all fences secure.\n', {
                owner: 'ranger',
                group: 'rangers',
              }),
              'patrol.log': makeFile('patrol.log', '06:00 North gate clear\n12:00 River crossing clear\n', {
                owner: 'ranger',
                group: 'rangers',
              }),
            },
            { owner: 'ranger', group: 'rangers' },
          ),
          vet: makeDir(
            'vet',
            {
              'meds.txt': makeFile('meds.txt', 'Primate vitamin D3 dosage: 400 IU\n', {
                owner: 'vet',
                group: 'medical',
                mode: 0o640,
              }),
            },
            { owner: 'vet', group: 'medical' },
          ),
        },
        { owner: 'root', group: 'root' },
      ),
      etc: makeDir(
        'etc',
        {
          passwd: makeFile(
            'passwd',
            'root:x:0:0:root:/root:/bin/bash\nzoo:x:1000:100:Zoo Keeper:/home/zoo:/bin/bash\nranger:x:1001:100:Park Ranger:/home/ranger:/bin/bash\nvet:x:1002:101:Dr. Maya Chen:/home/vet:/bin/bash\n',
            { owner: 'root', group: 'root' },
          ),
          nixos: makeDir(
            'nixos',
            {
              'configuration.nix': makeFile(
                'configuration.nix',
                '{ config, pkgs, ... }:\n{\n  imports = [ ./hardware-configuration.nix ];\n  networking.hostName = "linux-lab";\n  nix.settings.experimental-features = [ "nix-command" "flakes" ];\n  environment.systemPackages = with pkgs; [ git neovim ripgrep ollama ];\n  system.stateVersion = "24.11";\n}\n',
                { owner: 'root', group: 'root' },
              ),
              'flake.nix': makeFile(
                'flake.nix',
                '{\n  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-24.11";\n  outputs = { nixpkgs, ... }: {\n    nixosConfigurations.linux-lab = nixpkgs.lib.nixosSystem {\n      system = "x86_64-linux";\n      modules = [ ./configuration.nix ];\n    };\n  };\n}\n',
                { owner: 'root', group: 'root' },
              ),
            },
            { owner: 'root', group: 'root' },
          ),
        },
        { owner: 'root', group: 'root' },
      ),
      tmp: makeDir('tmp', {}, { owner: 'root', group: 'root', mode: 0o777 }),
    },
    { owner: 'root', group: 'root' },
  );

  const printQueues: Record<string, PrintJob[]> = {
    lp: [],
    laser: [],
  };

  return {
    currentUser: 'zoo',
    hostname: 'linux-lab',
    cwd: '/home/zoo/animals',
    root,
    users: deepClone(DEFAULT_USERS),
    processes: deepClone(DEFAULT_PROCESSES),
    printQueues,
    nextJobId: 101,
    disks: deepClone(DEFAULT_DISKS),
    history: [],
    lastAction: {
      type: 'none',
      rawCommand: '',
      cwd: '/home/zoo/animals',
    },
    nix: createDefaultNixState('nixos'),
    ops: createDefaultOpsState(false),
  };
}

function withHomeProjectDirs(base: LinuxState, extras: Record<string, VNode>): LinuxState {
  const rootCopy = deepClone(base.root);
  const zoo = rootCopy.children?.home?.children?.zoo;
  if (zoo?.children) {
    Object.assign(zoo.children, extras);
  }
  return { ...base, root: rootCopy };
}

export function createScenario(scenario: string): LinuxState {
  const base = createBaseZooState();

  switch (scenario) {
    case 'home-root':
      return {
        ...base,
        cwd: '/home/zoo',
        lastAction: { type: 'none', rawCommand: '', cwd: '/home/zoo' },
      };

    case 'animals-dir':
    case 'default':
      return base;

    case 'mkdir-clean':
      return {
        ...base,
        cwd: '/home/zoo/animals',
      };

    case 'spooler-empty':
      return {
        ...base,
        cwd: '/home/zoo',
        lastAction: { type: 'none', rawCommand: '', cwd: '/home/zoo' },
      };

    case 'spooler-queued':
      return {
        ...base,
        cwd: '/home/zoo',
        printQueues: {
          lp: [
            { id: 101, printer: 'lp', owner: 'zoo', file: 'notes.txt', sizeBytes: 248, status: 'active' },
            { id: 102, printer: 'lp', owner: 'zoo', file: 'schedule.txt', sizeBytes: 152, status: 'queued' },
          ],
          laser: [
            { id: 103, printer: 'laser', owner: 'ranger', file: 'report.txt', sizeBytes: 196, status: 'active' },
          ],
        },
        nextJobId: 104,
        lastAction: { type: 'lpq', rawCommand: '', cwd: '/home/zoo', printer: 'lp' },
      };

    case 'process-lab':
      return {
        ...base,
        cwd: '/home/zoo',
        lastAction: { type: 'ps', rawCommand: '', cwd: '/home/zoo' },
      };

    case 'nix-store-lab':
      return {
        ...base,
        cwd: '/home/zoo',
        nix: createDefaultNixState('nixos'),
        lastAction: { type: 'nix-store', rawCommand: '', cwd: '/home/zoo' },
      };

    case 'nix-bridge-lab': {
      const seeded = withHomeProjectDirs(base, {
        project: makeDir('project', {
          'flake.nix': makeFile(
            'flake.nix',
            '{\n  description = "Bridge practice repo";\n  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-24.11";\n  outputs = { self, nixpkgs }: { };\n}\n',
          ),
          'extra.nix': makeFile('extra.nix', '{ pkgs }: [ pkgs.ripgrep pkgs.fd ]\n'),
        }),
      });
      const nixBridge = createDefaultNixState('nixos');
      nixBridge.gitUntracked = ['extra.nix'];
      return {
        ...seeded,
        cwd: '/home/zoo/project',
        nix: nixBridge,
        lastAction: { type: 'nix-store', rawCommand: '', cwd: '/home/zoo/project' },
      };
    }

    case 'nix-flake-lab': {
      const seeded = withHomeProjectDirs(base, {
        project: makeDir('project', {
          'flake.nix': makeFile(
            'flake.nix',
            '{\n  description = "Dev shell & app flake";\n  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-24.11";\n  outputs = { self, nixpkgs }: {\n    devShells.x86_64-linux.default = nixpkgs.legacyPackages.x86_64-linux.mkShell {\n      packages = with nixpkgs.legacyPackages.x86_64-linux; [ nodejs rustc ripgrep ];\n    };\n  };\n}\n',
          ),
          'flake.lock': makeFile(
            'flake.lock',
            '{\n  "version": 7,\n  "nodes": {\n    "nixpkgs": { "locked": { "rev": "a3b4c5d6e7f8" } }\n  }\n}\n',
          ),
          '.envrc': makeFile('.envrc', 'use flake\n'),
        }),
      });
      return {
        ...seeded,
        cwd: '/home/zoo/project',
        nix: createDefaultNixState('nixos'),
        lastAction: { type: 'nix-flake', rawCommand: '', cwd: '/home/zoo/project' },
      };
    }

    case 'nixos-lab':
      return {
        ...base,
        cwd: '/etc/nixos',
        nix: createDefaultNixState('nixos'),
        lastAction: { type: 'nixos-rebuild', rawCommand: '', cwd: '/etc/nixos', nixGeneration: 43 },
      };

    case 'nix-macos-lab': {
      const seeded = withHomeProjectDirs(base, {
        darwin: makeDir('darwin', {
          'flake.nix': makeFile(
            'flake.nix',
            '{\n  inputs = {\n    nixpkgs.url = "github:NixOS/nixpkgs/nixos-24.11";\n    nix-darwin.url = "github:LnL7/nix-darwin";\n    home-manager.url = "github:nix-community/home-manager";\n  };\n  outputs = { nix-darwin, home-manager, ... }: {\n    darwinConfigurations.macbook = nix-darwin.lib.darwinSystem {\n      modules = [ ({\n        nix.enable = false; # Determinate Nix manages daemon\n        system.defaults.dock.autohide = true;\n        homebrew.casks = [ "orbstack" "ghostty" ];\n      }) ];\n    };\n  };\n}\n',
          ),
        }),
      });
      return {
        ...seeded,
        hostname: 'macbook-pro',
        cwd: '/home/zoo/darwin',
        nix: createDefaultNixState('macos'),
        lastAction: { type: 'darwin-rebuild', rawCommand: '', cwd: '/home/zoo/darwin', nixGeneration: 43 },
      };
    }

    case 'nix-linux-lab': {
      const seeded = withHomeProjectDirs(base, {
        '.config': makeDir('.config', {
          'home-manager': makeDir('home-manager', {
            'home.nix': makeFile(
              'home.nix',
              '{ pkgs, ... }:\n{\n  home.username = "zoo";\n  home.homeDirectory = "/home/zoo";\n  home.stateVersion = "24.11";\n  programs.direnv.enable = true;\n  programs.direnv.nix-direnv.enable = true;\n  home.packages = with pkgs; [ ripgrep fd jq devenv ];\n}\n',
            ),
          }),
        }),
        project: makeDir('project', {
          'devenv.nix': makeFile(
            'devenv.nix',
            '{ pkgs, ... }:\n{\n  languages.nodejs.enable = true;\n  languages.python.enable = true;\n  services.postgres.enable = true;\n}\n',
          ),
        }),
      });
      return {
        ...seeded,
        hostname: 'ubuntu-nix',
        cwd: '/home/zoo/project',
        nix: createDefaultNixState('ubuntu'),
        lastAction: { type: 'home-manager', rawCommand: '', cwd: '/home/zoo/project', nixGeneration: 12 },
      };
    }

    case 'linux-ops-lab': {
      const seeded = withHomeProjectDirs(base, {
        '.ssh': makeDir(
          '.ssh',
          {
            config: makeFile(
              'config',
              'Host prod-web\n  HostName 10.0.2.50\n  User deploy\n  Port 2222\n  IdentityFile ~/.ssh/id_ed25519\n',
              { mode: 0o600 },
            ),
          },
          { mode: 0o700 },
        ),
        ops: makeDir('ops', {
          'access.log': makeFile(
            'access.log',
            [
              '10.0.2.10 /api/animals 200 14ms',
              '10.0.2.11 /api/animals 200 18ms',
              '10.0.2.12 /health 200 3ms',
              '10.0.2.10 /api/animals 200 12ms',
              '10.0.2.15 /admin 403 2ms',
              '10.0.2.11 /health 200 4ms',
              '10.0.2.18 /missing 404 5ms',
              '10.0.2.10 /api/animals 200 11ms',
            ].join('\n') + '\n',
          ),
          'services.json': makeFile(
            'services.json',
            JSON.stringify(
              [
                { name: 'nginx', port: 80, status: 'running' },
                { name: 'api', port: 8080, status: 'running' },
                { name: 'worker', port: 9090, status: 'stopped' },
              ],
              null,
              2,
            ) + '\n',
          ),
          'deploy.env': makeFile('deploy.env', 'APP_NAME=zoo-web\nDEBUG=true\nPORT=8080\n'),
          logs: makeDir('logs', {
            'backup.log': makeFile('backup.log', '2026-12-09 02:00 Backup OK (42 files)\n'),
          }),
        }),
      });
      if (seeded.root.children?.etc?.children) {
        seeded.root.children.etc.children['hosts'] = makeFile(
          'hosts',
          '127.0.0.1 localhost\n10.0.2.50 prod-web\n',
          { owner: 'root', group: 'root' },
        );
        seeded.root.children.etc.children['resolv.conf'] = makeFile(
          'resolv.conf',
          'nameserver 1.1.1.1\nnameserver 8.8.8.8\n',
          { owner: 'root', group: 'root' },
        );
      }
      return {
        ...seeded,
        cwd: '/home/zoo/ops',
        ops: createDefaultOpsState(false),
        lastAction: { type: 'systemd', rawCommand: '', cwd: '/home/zoo/ops' },
      };
    }

    case 'linux-foundations-lab': {
      const rootCopy = deepClone(base.root);
      if (rootCopy.children) {
        if (rootCopy.children.etc?.children) {
          rootCopy.children.etc.children['os-release'] = makeFile(
            'os-release',
            'PRETTY_NAME="Ubuntu 24.04 LTS (Linux 6.8)"\nNAME="Ubuntu"\nID=ubuntu\nVERSION_ID="24.04"\nHOME_URL="https://ubuntu.com/"\n',
            { owner: 'root', group: 'root' },
          );
        }
        rootCopy.children.proc = makeDir(
          'proc',
          {
            version: makeFile('version', 'Linux version 6.8.12-linux-lab (gcc 13.2.0)\n', { owner: 'root', group: 'root' }),
          },
          { owner: 'root', group: 'root' },
        );
      }
      return {
        ...base,
        root: rootCopy,
        cwd: '/home/zoo',
        ops: createDefaultOpsState(false),
        lastAction: { type: 'none', rawCommand: '', cwd: '/home/zoo' },
      };
    }

    case 'linux-fhs-lab': {
      const rootCopy = deepClone(base.root);
      if (rootCopy.children) {
        rootCopy.children.bin = makeDir('bin', { bash: makeFile('bash', '(ELF binary /bin/bash)\n', { owner: 'root', group: 'root', mode: 0o755 }), ls: makeFile('ls', '(ELF binary /bin/ls)\n', { owner: 'root', group: 'root', mode: 0o755 }) }, { owner: 'root', group: 'root' });
        rootCopy.children.boot = makeDir('boot', { 'vmlinuz-6.8': makeFile('vmlinuz-6.8', '(compressed Linux kernel)\n', { owner: 'root', group: 'root' }), 'initrd.img-6.8': makeFile('initrd.img-6.8', '(initial RAM disk)\n', { owner: 'root', group: 'root' }) }, { owner: 'root', group: 'root' });
        rootCopy.children.dev = makeDir('dev', { null: makeFile('null', '(black hole character device)\n', { owner: 'root', group: 'root', mode: 0o666 }), sda: makeFile('sda', '(primary block disk)\n', { owner: 'root', group: 'root', mode: 0o660 }), tty0: makeFile('tty0', '(virtual console)\n', { owner: 'root', group: 'root', mode: 0o620 }), zero: makeFile('zero', '(infinite zero stream)\n', { owner: 'root', group: 'root', mode: 0o666 }) }, { owner: 'root', group: 'root' });
        if (rootCopy.children.etc?.children) {
          rootCopy.children.etc.children['hostname'] = makeFile('hostname', 'linux-lab\n', { owner: 'root', group: 'root' });
          rootCopy.children.etc.children['hosts'] = makeFile('hosts', '127.0.0.1 localhost\n', { owner: 'root', group: 'root' });
          rootCopy.children.etc.children['os-release'] = makeFile('os-release', 'PRETTY_NAME="Ubuntu 24.04 LTS"\nID=ubuntu\n', { owner: 'root', group: 'root' });
          rootCopy.children.etc.children['resolv.conf'] = makeFile('resolv.conf', 'nameserver 1.1.1.1\n', { owner: 'root', group: 'root' });
        }
        rootCopy.children.proc = makeDir('proc', { uptime: makeFile('uptime', '1245120.42 4892104.11\n', { owner: 'root', group: 'root' }), meminfo: makeFile('meminfo', 'MemTotal:        4194304 kB\nMemAvailable:    3102400 kB\n', { owner: 'root', group: 'root' }) }, { owner: 'root', group: 'root' });
        rootCopy.children.root = makeDir('root', { 'admin-notes.txt': makeFile('admin-notes.txt', 'Root home is /root (not /home/root).\n', { owner: 'root', group: 'root', mode: 0o600 }) }, { owner: 'root', group: 'root', mode: 0o700 });
        rootCopy.children.sys = makeDir('sys', { class: makeDir('class', { net: makeDir('net', { eth0: makeFile('eth0', 'up\n', { owner: 'root', group: 'root' }) }, { owner: 'root', group: 'root' }) }, { owner: 'root', group: 'root' }) }, { owner: 'root', group: 'root' });
        rootCopy.children.usr = makeDir('usr', { bin: makeDir('bin', { curl: makeFile('curl', '(ELF binary)\n', { owner: 'root', group: 'root', mode: 0o755 }) }, { owner: 'root', group: 'root' }) }, { owner: 'root', group: 'root' });
        rootCopy.children.var = makeDir('var', { log: makeDir('log', { syslog: makeFile('syslog', 'Dec 09 08:00:01 linux-lab systemd[1]: Reached target Multi-User System.\n', { owner: 'root', group: 'root' }) }, { owner: 'root', group: 'root' }) }, { owner: 'root', group: 'root' });
      }
      return {
        ...base,
        root: rootCopy,
        cwd: '/',
        ops: createDefaultOpsState(false),
        lastAction: { type: 'none', rawCommand: '', cwd: '/' },
      };
    }

    case 'linux-boot-pkg-lab': {
      const fhs = createScenario('linux-fhs-lab');
      if (fhs.root.children?.etc?.children) {
        fhs.root.children.etc.children['apt'] = makeDir('apt', {
          'sources.list': makeFile('sources.list', 'deb http://archive.ubuntu.com/ubuntu noble main universe\n', { owner: 'root', group: 'root' }),
        }, { owner: 'root', group: 'root' });
      }
      return {
        ...fhs,
        cwd: '/home/zoo',
        processes: [
          { pid: 1, ppid: 0, user: 'root', cpu: 0.1, mem: 0.2, stat: 'Ss', tty: '?', time: '0:05', command: '/sbin/init (systemd)' },
          ...base.processes.filter((p) => p.pid !== 1),
        ],
        lastAction: { type: 'systemd', rawCommand: '', cwd: '/home/zoo' },
      };
    }

    case 'linux-bash-basics-lab': {
      const seeded = withHomeProjectDirs(base, {
        scripts: makeDir('scripts', {
          'hello.sh': makeFile(
            'hello.sh',
            '#!/usr/bin/env bash\nNAME="zoo"\necho \'Single quote stays literal: $NAME\'\necho "Double quote expands: $NAME"\n',
            { mode: 0o644 },
          ),
          'loop.sh': makeFile(
            'loop.sh',
            '#!/usr/bin/env bash\nif [ "$#" -eq 0 ]; then exit 1; fi\nfor svc in "$@"; do echo "Checking service: $svc"; done\n',
            { mode: 0o755 },
          ),
        }),
      });
      return {
        ...seeded,
        cwd: '/home/zoo/scripts',
        ops: createDefaultOpsState(false),
        lastAction: { type: 'text-pipe', rawCommand: '', cwd: '/home/zoo/scripts' },
      };
    }

    case 'nix-intro-lab': {
      const seeded = withHomeProjectDirs(base, {
        'imperative-vs-declarative.txt': makeFile(
          'imperative-vs-declarative.txt',
          'IMPERATIVE (apt / bash / brew): Run sequential commands that mutate shared /usr state step by step.\nDECLARATIVE (Nix / NixOS): Describe the exact desired end state as pure data; Nix builds isolated hashes into /nix/store.\n',
        ),
        'sample-config.nix': makeFile(
          'sample-config.nix',
          '{ hostname = "zoo-web"; enable = true; ports = [ 80 443 ]; }\n',
        ),
      });
      return {
        ...seeded,
        cwd: '/home/zoo',
        nix: createDefaultNixState('nixos'),
        lastAction: { type: 'nix-store', rawCommand: '', cwd: '/home/zoo' },
      };
    }

    case 'linux-incident-lab': {
      const rootCopy = deepClone(base.root);
      if (rootCopy.children) {
        rootCopy.children.srv = makeDir(
          'srv',
          {
            app: makeDir('app', {
              'app.conf': makeFile('app.conf', 'APP_NAME=zoo-api\nPORT=badport\nLOG_LEVEL=info\n'),
              'README.md': makeFile(
                'README.md',
                '# Incident Runbook\n`api.service` failed to boot. Inspect `journalctl -u api.service -p err`, fix `/srv/app/app.conf` (PORT=8080), restart `api.service`, and verify `curl -s http://localhost:8080/health`.\n',
              ),
            }),
          },
          { owner: 'root', group: 'root' },
        );
      }
      return {
        ...base,
        root: rootCopy,
        cwd: '/srv/app',
        ops: createDefaultOpsState(true),
        lastAction: { type: 'systemd', rawCommand: '', cwd: '/srv/app' },
      };
    }

    case 'linux-shell-debug-lab': {
      const seeded = withHomeProjectDirs(base, {
        scripts: makeDir('scripts', {
          'deploy-check.sh': makeFile(
            'deploy-check.sh',
            '#!/usr/bin/env bash\nTARGET_DIR="/home/zoo/animals"\necho "Checking deployment target"\nls $TARGET_DIR\n',
          ),
          'targets.txt': makeFile('targets.txt', 'animals/lions\nanimals/monkeys\nops/deploy.env\n'),
          'clean.sh': makeFile(
            'clean.sh',
            '#!/usr/bin/env bash\nset -euo pipefail\nTARGET="animals"\necho "Verified $TARGET"\n',
          ),
        }),
      });
      return {
        ...seeded,
        cwd: '/home/zoo/scripts',
        ops: createDefaultOpsState(false),
        lastAction: { type: 'text-pipe', rawCommand: '', cwd: '/home/zoo/scripts' },
      };
    }

    case 'linux-storage-inode-lab': {
      const ops = createDefaultOpsState(false);
      ops.inodes = [{ filesystem: '/dev/vda2', total: 4194304, used: 4194304, mounted: '/' }];
      const rootCopy = deepClone(base.root);
      if (rootCopy.children?.tmp?.children !== undefined) {
        rootCopy.children.tmp.children['cache-shards'] = makeDir('cache-shards', {
          'shard-001.tmp': makeFile('shard-001.tmp', '0'),
          'shard-002.tmp': makeFile('shard-002.tmp', '0'),
          'shard-003.tmp': makeFile('shard-003.tmp', '0'),
        });
      }
      if (rootCopy.children?.srv === undefined && rootCopy.children) {
        rootCopy.children.srv = makeDir(
          'srv',
          {
            app: makeDir(
              'app',
              {
                'README.md': makeFile('README.md', 'Owned by root until sudo chown fixes it.\n', {
                  owner: 'root',
                  group: 'root',
                }),
              },
              { owner: 'root', group: 'root' },
            ),
          },
          { owner: 'root', group: 'root' },
        );
      }
      return {
        ...base,
        root: rootCopy,
        cwd: '/home/zoo',
        ops,
        lastAction: { type: 'storage', rawCommand: '', cwd: '/home/zoo' },
      };
    }

    case 'linux-port-conflict-lab': {
      const ops = createDefaultOpsState(true);
      ops.sockets = [
        { proto: 'tcp', localAddr: '0.0.0.0', port: 22, process: 'sshd', pid: 214 },
        { proto: 'tcp', localAddr: '0.0.0.0', port: 80, process: 'nginx', pid: 410 },
        { proto: 'tcp', localAddr: '0.0.0.0', port: 8080, process: 'python3', pid: 2499 },
        { proto: 'tcp', localAddr: '127.0.0.1', port: 5432, process: 'postgres', pid: 620 },
      ];
      ops.journal.unshift({
        timestamp: 'Dec 09 02:18:10',
        unit: 'api.service',
        priority: 'err',
        message: 'listen tcp :8080: bind: address already in use',
      });
      const procs = [
        ...base.processes,
        { pid: 2499, ppid: 1, user: 'zoo', cpu: 3.1, mem: 1.8, stat: 'S+', tty: 'pts/0', time: '0:04', command: 'python3 -m http.server 8080' },
      ];
      const rootCopy = deepClone(base.root);
      if (rootCopy.children) {
        rootCopy.children.srv = makeDir('srv', {
          app: makeDir('app', {
            'app.conf': makeFile('app.conf', 'APP_NAME=zoo-api\nPORT=8080\nLOG_LEVEL=info\n'),
          }),
        });
      }
      return {
        ...base,
        root: rootCopy,
        processes: procs,
        cwd: '/srv/app',
        ops,
        lastAction: { type: 'network', rawCommand: '', cwd: '/srv/app' },
      };
    }

    case 'linux-perf-trace-lab': {
      const ops = createDefaultOpsState(false);
      ops.loadAvg = [4.85, 3.92, 2.41];
      ops.uptimeStr = ' 02:19:44 up 14 days,  3:48,  1 user,  load average: 4.85, 3.92, 2.41';
      ops.memory = {
        totalMb: 4096,
        usedMb: 3420,
        freeMb: 112,
        buffCacheMb: 564,
        availableMb: 480,
        swapTotalMb: 1024,
        swapUsedMb: 412,
      };
      ops.kernelRing = [
        { ts: '1.142100', level: 'info', msg: 'EXT4-fs (vda2): mounted filesystem.' },
        { ts: '842.901122', level: 'warn', msg: 'page allocation failure: order:0, mode:0x40dc0(GFP_KERNEL)' },
        { ts: '843.112004', level: 'err', msg: 'Out of memory: Killed process 2991 (batch-import) total-vm:2410200kB' },
      ];
      return {
        ...base,
        cwd: '/home/zoo',
        ops,
        lastAction: { type: 'trace', rawCommand: '', cwd: '/home/zoo' },
      };
    }

    case 'linux-netns-firewall-lab': {
      const ops = createDefaultOpsState(false);
      ops.firewallRules = [
        { port: 22, proto: 'tcp', action: 'allow', comment: 'OpenSSH' },
        { port: 80, proto: 'tcp', action: 'allow', comment: 'Nginx HTTP' },
        { port: 9090, proto: 'tcp', action: 'deny', comment: 'metrics internal' },
      ];
      return {
        ...base,
        cwd: '/home/zoo',
        ops,
        lastAction: { type: 'firewall', rawCommand: '', cwd: '/home/zoo' },
      };
    }

    case 'nix-derivation-lab': {
      const seeded = withHomeProjectDirs(base, {
        'pkg-lab': makeDir('pkg-lab', {
          'default.nix': makeFile(
            'default.nix',
            '{\n  pkgs ? import <nixpkgs> {},\n}:\npkgs.stdenv.mkDerivation {\n  pname = "zoo-hello";\n  version = "0.1.0";\n  src = ./.;\n  sha256 = lib.fakeHash;\n}\n',
          ),
          'flake.nix': makeFile(
            'flake.nix',
            '{\n  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-24.11";\n  outputs = { self, nixpkgs }: {\n    packages.x86_64-linux.default = (import ./default.nix { pkgs = nixpkgs.legacyPackages.x86_64-linux; });\n  };\n}\n',
          ),
        }),
      });
      return {
        ...seeded,
        cwd: '/home/zoo/pkg-lab',
        nix: createDefaultNixState('nixos'),
        lastAction: { type: 'nix-derivation', rawCommand: '', cwd: '/home/zoo/pkg-lab' },
      };
    }

    case 'nix-module-debug-lab': {
      const seeded = withHomeProjectDirs(base, {
        infra: makeDir('infra', {
          'flake.nix': makeFile(
            'flake.nix',
            '{\n  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-24.11";\n  outputs = { self, nixpkgs, ... }: {\n    nixosConfigurations.server = nixpkgs.lib.nixosSystem {\n      modules = [ ./configuration.nix ./untracked-mod.nix ];\n    };\n  };\n}\n',
          ),
          'configuration.nix': makeFile(
            'configuration.nix',
            '{ lib, pkgs, ... }:\n{\n  services.openssh.enable = true;\n  nix.settings.experimental-features = [ "nix-command" "flakes" ];\n  services.nginx.enable = lib.mkDefault true;\n}\n',
          ),
          'untracked-mod.nix': makeFile('untracked-mod.nix', '{ ... }:\n{ networking.firewall.allowedTCPPorts = [ 80 443 ]; }\n'),
          'disko.nix': makeFile(
            'disko.nix',
            '{\n  disko.devices.disk.main = {\n    device = "/dev/nvme0n1";\n    type = "disk";\n    content = { type = "gpt"; partitions = { ESP = { size = "512M"; }; root = { size = "100%"; }; }; };\n  };\n}\n',
          ),
          'secrets.yaml': makeFile('secrets.yaml', 'db_password: ENC[AES256_GCM,data:MockEncryptedValue==,tag:demo]\n'),
        }),
        'darwin-broken': makeDir('darwin-broken', {
          'flake.nix': makeFile(
            'flake.nix',
            '{\n  outputs = { nix-darwin, ... }: {\n    darwinConfigurations.macbook = nix-darwin.lib.darwinSystem {\n      modules = [ ({\n        nix.enable = true;\n        system.defaults.dock.autohide = true;\n      }) ];\n    };\n  };\n}\n',
          ),
        }),
      });
      const nixMod = createDefaultNixState('nixos');
      nixMod.gitUntracked = ['untracked-mod.nix'];
      return {
        ...seeded,
        cwd: '/home/zoo/infra',
        nix: nixMod,
        lastAction: { type: 'nix-module', rawCommand: '', cwd: '/home/zoo/infra' },
      };
    }

    case 'nix-eval-repl-lab': {
      const seeded = withHomeProjectDirs(base, {
        'nix-lang': makeDir('nix-lang', {
          'expr.nix': makeFile('expr.nix', 'let a = 6; b = 7; in a * b\n'),
          'overlay.nix': makeFile('overlay.nix', 'final: prev: {\n  zoo-cli = prev.ripgrep;\n}\n'),
        }),
      });
      return {
        ...seeded,
        cwd: '/home/zoo/nix-lang',
        nix: createDefaultNixState('nixos'),
        lastAction: { type: 'nix-eval', rawCommand: '', cwd: '/home/zoo/nix-lang' },
      };
    }

    default:
      return base;
  }
}
