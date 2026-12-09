import { describe, expect, it } from 'vitest';
import { runShellCommand } from './shell';
import { getNode } from './vfs';
import { createScenario } from './zooPreset';

describe('Virtual Nix, Flakes, NixOS, macOS & Linux Distro Shell Engine', () => {
  it('supports nix path-info, nix-store --tree, nix shell, nix run, and nix eval', () => {
    let st = createScenario('nix-store-lab');

    const info = runShellCommand(st, 'nix path-info nixpkgs#hello');
    expect(info.error).toBeNull();
    expect(info.output).toContain('/nix/store/');
    expect(info.output).toContain('narSize');

    const tree = runShellCommand(st, 'nix-store -q --tree git');
    expect(tree.error).toBeNull();
    expect(tree.output).toContain('glibc');

    const runRes = runShellCommand(st, 'nix run nixpkgs#cowsay');
    expect(runRes.error).toBeNull();
    expect(runRes.output).toContain('cowsay');

    st = runShellCommand(st, 'nix shell nixpkgs#jq').nextState;
    expect(st.nix?.ephemeralShellPkgs).toContain('jq');

    const evalRes = runShellCommand(st, 'nix eval --expr "let x = 21; in x * 2"');
    expect(evalRes.error).toBeNull();
    expect(evalRes.output.trim()).toBe('42');
  });

  it('supports nix flake metadata, show, update, develop, and direnv allow', () => {
    let st = createScenario('nix-flake-lab');

    expect(runShellCommand(st, 'nix flake metadata').output).toContain('nixpkgs');
    expect(runShellCommand(st, 'nix flake show').output).toContain('devShells');

    st = runShellCommand(st, 'nix flake update').nextState;
    const lockContent = getNode(st.root, '/home/zoo/project/flake.lock')?.content ?? '';
    expect(lockContent).toContain('f9e8d7c6b5a4');

    st = runShellCommand(st, 'nix develop').nextState;
    expect(st.nix?.activeDevShell).toContain('nodejs');

    st = runShellCommand(st, 'direnv allow').nextState;
    expect(st.nix?.direnvAllowed).toBe(true);
  });

  it('supports profile generations, garbage collection, nixos-rebuild, darwin-rebuild, home-manager, and devenv', () => {
    let st = createScenario('nix-store-lab');
    const initialGen = st.nix!.activeProfileGen;
    st = runShellCommand(st, 'nix profile install nixpkgs#htop').nextState;
    expect(st.nix!.activeProfileGen).toBe(initialGen + 1);
    expect(st.nix!.profilePackages).toContain('htop');

    st = runShellCommand(st, 'nix profile rollback').nextState;
    expect(st.nix!.activeProfileGen).toBe(initialGen);

    const gc = runShellCommand(st, 'nix-collect-garbage -d');
    expect(gc.error).toBeNull();
    expect(gc.output).toContain('MiB freed');

    // NixOS rebuild + rollback
    let osSt = createScenario('nixos-lab');
    const osGen = osSt.nix!.activeSystemGen;
    osSt = runShellCommand(osSt, 'nixos-rebuild switch').nextState;
    expect(osSt.nix!.activeSystemGen).toBe(osGen + 1);
    osSt = runShellCommand(osSt, 'nixos-rebuild switch --rollback').nextState;
    expect(osSt.nix!.activeSystemGen).toBe(osGen);

    // macOS darwin-rebuild
    let macSt = createScenario('nix-macos-lab');
    const macGen = macSt.nix!.activeSystemGen;
    macSt = runShellCommand(macSt, 'darwin-rebuild switch --flake .').nextState;
    expect(macSt.nix!.activeSystemGen).toBe(macGen + 1);

    // Home Manager & devenv on non-NixOS Linux
    let linSt = createScenario('nix-linux-lab');
    const hmGen = linSt.nix!.activeHomeGen;
    linSt = runShellCommand(linSt, 'home-manager switch').nextState;
    expect(linSt.nix!.activeHomeGen).toBe(hmGen + 1);

    linSt = runShellCommand(linSt, 'devenv init').nextState;
    expect(getNode(linSt.root, '/home/zoo/project/devenv.nix')).not.toBeNull();
  });

  it('supports Stage 0 bridge commands (readlink, ln -s, which, git) and Stage 5 packaging (nix build, nix why-depends)', () => {
    let brSt = createScenario('nix-bridge-lab');

    const rl = runShellCommand(brSt, 'readlink -f ~/.nix-profile');
    expect(rl.error).toBeNull();
    expect(rl.output).toContain('/nix/var/nix/profiles/');
    expect(rl.output).toContain('profile-');

    brSt = runShellCommand(brSt, 'ln -s /nix/store/demo ~/demo-link').nextState;
    expect(brSt.nix?.symlinks?.['/home/zoo/demo-link']).toBe('/nix/store/demo');

    const wGit = runShellCommand(brSt, 'which git');
    expect(wGit.error).toBeNull();
    expect(wGit.output).toContain('/bin/git');

    const gsBefore = runShellCommand(brSt, 'git status');
    expect(gsBefore.output).toContain('extra.nix');

    brSt = runShellCommand(brSt, 'git add extra.nix').nextState;
    expect(brSt.nix?.gitUntracked).toHaveLength(0);
    expect(runShellCommand(brSt, 'git status').output).toContain('working tree clean');

    let pkgSt = createScenario('nix-flake-lab');
    const buildRes = runShellCommand(pkgSt, 'nix build .#default');
    expect(buildRes.error).toBeNull();
    expect(buildRes.output).toContain('created symlink ./result');
    pkgSt = buildRes.nextState;
    expect(pkgSt.nix?.symlinks?.['/home/zoo/project/result']).toContain('/nix/store/');

    const wd = runShellCommand(pkgSt, 'nix why-depends nixpkgs#git nixpkgs#glibc');
    expect(wd.error).toBeNull();
    expect(wd.output).toContain('git');
    expect(wd.output).toContain('glibc');
  });

  it('executes nix flake, nix profile, and nixos-rebuild cleanly on recursively Proxied LinuxState ($state simulation)', () => {
    const wrapProxy = <T>(val: T): T => {
      if (val === null || typeof val !== 'object') return val;
      if (Array.isArray(val)) {
        return new Proxy(val.map((item) => wrapProxy(item)), {}) as unknown as T;
      }
      const cloned: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        cloned[k] = wrapProxy(v);
      }
      return new Proxy(cloned, {}) as T;
    };

    const flakeProxy = wrapProxy(createScenario('nix-flake-lab'));
    expect(() => structuredClone(flakeProxy)).toThrow();

    const metaRes = runShellCommand(flakeProxy, 'nix flake metadata');
    expect(metaRes.error).toBeNull();
    expect(metaRes.output).toContain('nixpkgs');

    const updateRes = runShellCommand(wrapProxy(metaRes.nextState), 'nix flake update');
    expect(updateRes.error).toBeNull();
    expect(getNode(updateRes.nextState.root, '/home/zoo/project/flake.lock')?.content).toContain(
      'f9e8d7c6b5a4',
    );

    const storeProxy = wrapProxy(createScenario('nix-store-lab'));
    const profRes = runShellCommand(storeProxy, 'nix profile install nixpkgs#htop');
    expect(profRes.error).toBeNull();
    expect(profRes.nextState.nix?.profilePackages).toContain('htop');
  });

  it('supports extended Nix evaluation, FOD lib.fakeHash debugging, module/darwin conflicts, nh, sops, and disko', () => {
    const evalSt = createScenario('nix-eval-repl-lab');
    const letRes = runShellCommand(evalSt, "nix eval --expr 'let a = 6; b = 7; in a * b'");
    expect(letRes.error).toBeNull();
    expect(letRes.output.trim()).toBe('42');
    const lenRes = runShellCommand(evalSt, 'nix eval --expr \'builtins.length [ "a" "b" "c" ]\'');
    expect(lenRes.output.trim()).toBe('3');
    expect(runShellCommand(evalSt, 'nix repl').output).toContain('Nix 2.24');

    let drvSt = createScenario('nix-derivation-lab');
    const fodErr = runShellCommand(drvSt, 'nix build');
    expect(fodErr.error).toContain('hash mismatch');
    expect(fodErr.error).toContain('sha256-mG9vN2xQ8rT1wK4zB7cP3yH6dJ0eL5aF2uI8oX9nS0M=');
    drvSt = runShellCommand(
      drvSt,
      "sed -i 's/lib.fakeHash/\"sha256-mG9vN2xQ8rT1wK4zB7cP3yH6dJ0eL5aF2uI8oX9nS0M=\"/' default.nix",
    ).nextState;
    const drvOk = runShellCommand(drvSt, 'nix build');
    expect(drvOk.error).toBeNull();
    expect(drvOk.output).toContain('[1/6 unpackPhase]');
    expect(drvOk.output).toContain('./result ->');

    let modSt = createScenario('nix-module-debug-lab');
    expect(runShellCommand(modSt, 'nix flake check').error).toContain('untracked');
    modSt = runShellCommand(modSt, 'git add untracked-mod.nix').nextState;
    expect(runShellCommand(modSt, 'nix flake check').error).toBeNull();
    expect(runShellCommand(modSt, 'sops -d secrets.yaml').output).toContain('age key verified');
    expect(runShellCommand(modSt, 'disko --mode disko --dry-run disko.nix').output).toContain('btrfs');
    expect(runShellCommand(modSt, 'nh os switch').output).toContain('Created Generation');

    modSt = runShellCommand(modSt, 'cd ~/darwin-broken').nextState;
    expect(runShellCommand(modSt, 'darwin-rebuild switch').error).toContain('nix.enable = false');
  });

  it('evaluates full Nix config language concepts (nix --version, lambdas, currying, destructuring, rec, //, assert, derivation.outPath, sha256)', () => {
    const st = createScenario('nix-intro-lab');
    expect(runShellCommand(st, 'nix --version').output).toContain('Nix');
    expect(runShellCommand(st, "nix eval --expr '(x: x * 2) 21'").output.trim()).toBe('42');
    expect(runShellCommand(st, "nix eval --expr 'let add = a: b: a + b; in add 15 27'").output.trim()).toBe('42');
    expect(
      runShellCommand(
        st,
        `nix eval --expr 'let mkUrl = { host ? "localhost", port, ... }: "\${host}:\${toString port}"; in mkUrl { port = 8080; extra = true; }'`,
      ).output.trim(),
    ).toBe('"localhost:8080"');
    expect(
      runShellCommand(st, `nix eval --expr 'let env = "prod"; in if env == "prod" then 8443 else 8080'`).output.trim(),
    ).toBe('8443');
    expect(
      runShellCommand(st, `nix eval --expr 'rec { ver = "24.11"; tag = "nixos-\${ver}"; }'`).output,
    ).toContain('nixos-24.11');
    expect(
      runShellCommand(st, `nix eval --expr '({ port = 80; host = "0.0.0.0"; } // { port = 443; }).port'`).output.trim(),
    ).toBe('443');
    expect(
      runShellCommand(st, `nix eval --expr 'let boom = builtins.throw "never runs"; ok = 42; in ok'`).output.trim(),
    ).toBe('42');
    expect(
      runShellCommand(st, `nix eval --expr 'let port = 443; in assert port > 0; port'`).output.trim(),
    ).toBe('443');
    expect(
      runShellCommand(
        st,
        `nix eval --expr '(derivation { name = "zoo-app"; system = "x86_64-linux"; builder = "/bin/sh"; }).outPath'`,
      ).output,
    ).toContain('-zoo-app');
    expect(
      runShellCommand(st, `nix eval --expr 'builtins.hashString "sha256" "nix-config"'`).output.trim().length,
    ).toBeGreaterThanOrEqual(64);
  });
});
