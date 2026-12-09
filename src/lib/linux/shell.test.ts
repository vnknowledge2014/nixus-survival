import { describe, expect, it } from 'vitest';
import { createScenario } from './zooPreset';
import { runShellCommand } from './shell';
import { formatOctal, formatPermissions, getNode, parseChmod, resolvePath } from './vfs';

describe('Virtual Linux VFS & Shell Engine', () => {
  it('resolves relative, .., ~, and ~userid paths accurately', () => {
    const st = createScenario('animals-dir');
    expect(resolvePath(st.cwd, '..', st.users, st.currentUser)).toBe('/home/zoo');
    expect(resolvePath(st.cwd, '../..', st.users, st.currentUser)).toBe('/home');
    expect(resolvePath(st.cwd, '~', st.users, st.currentUser)).toBe('/home/zoo');
    expect(resolvePath(st.cwd, '~ranger/report.txt', st.users, st.currentUser)).toBe(
      '/home/ranger/report.txt',
    );
  });

  it('supports ls, ls -a, ls -l, pwd, and cd', () => {
    let st = createScenario('animals-dir');
    expect(runShellCommand(st, 'pwd').output).toBe('/home/zoo/animals');

    const lsOut = runShellCommand(st, 'ls').output;
    expect(lsOut).toContain('lion');
    expect(lsOut).toContain('primates/');

    st = runShellCommand(st, 'cd primates').nextState;
    expect(st.cwd).toBe('/home/zoo/animals/primates');
    expect(runShellCommand(st, 'ls').output).toContain('chimp');

    const hidden = runShellCommand(st, 'cd ~ && ls -a').output;
    expect(hidden).toContain('.bashrc');
    expect(hidden).toContain('.zoo_secret');

    const longOut = runShellCommand(st, 'ls -l ~/scripts/feed.sh').output;
    expect(longOut).toContain('-rwxr-xr-x');
  });

  it('supports mkdir, mv, cp, cp -r, rm, rm -r, and rmdir validation', () => {
    let st = createScenario('animals-dir');
    st = runShellCommand(st, 'mkdir birds').nextState;
    expect(getNode(st.root, '/home/zoo/animals/birds')?.kind).toBe('dir');

    st = runShellCommand(st, 'mv cat kitty').nextState;
    expect(getNode(st.root, '/home/zoo/animals/cat')).toBeNull();
    expect(getNode(st.root, '/home/zoo/animals/kitty')?.kind).toBe('file');

    st = runShellCommand(st, 'cp dog pup').nextState;
    expect(getNode(st.root, '/home/zoo/animals/dog')?.kind).toBe('file');
    expect(getNode(st.root, '/home/zoo/animals/pup')?.kind).toBe('file');

    // cp without -r fails on directories
    expect(runShellCommand(st, 'cp primates primates_bak').error).toContain('-r');
    st = runShellCommand(st, 'cp -r primates primates_bak').nextState;
    expect(getNode(st.root, '/home/zoo/animals/primates_bak/chimp')).not.toBeNull();

    // rmdir refuses non-empty directories, succeeds on empty ones
    expect(runShellCommand(st, 'rmdir primates_bak').error).toContain('not empty');
    st = runShellCommand(st, 'rmdir temp_cage').nextState;
    expect(getNode(st.root, '/home/zoo/animals/temp_cage')).toBeNull();

    // rm -r removes populated tree
    st = runShellCommand(st, 'rm -r primates_bak').nextState;
    expect(getNode(st.root, '/home/zoo/animals/primates_bak')).toBeNull();
  });

  it('parses symbolic and octal chmod modes accurately', () => {
    expect(parseChmod('750', 0o644)).toBe(0o750);
    expect(parseChmod('u+x,go-w', 0o666)).toBe(0o744);
    expect(parseChmod('o=r', 0o750)).toBe(0o754);

    let st = createScenario('animals-dir');
    st = runShellCommand(st, 'chmod 750 lion').nextState;
    const lion = getNode(st.root, '/home/zoo/animals/lion')!;
    expect(formatOctal(lion.mode)).toBe('750');
    expect(formatPermissions(lion)).toBe('-rwxr-x---');
  });

  it('expands * and ? wildcards and runs find -name', () => {
    const st = createScenario('animals-dir');
    const starOut = runShellCommand(st, 'ls c*').output;
    expect(starOut).toContain('cat');
    expect(starOut).not.toContain('lion');

    const qOut = runShellCommand(st, 'ls ???').output;
    expect(qOut).toContain('cat');
    expect(qOut).toContain('dog');
    expect(qOut).not.toContain('lion');

    const findOut = runShellCommand(st, 'find . -name "*cat*"').output;
    expect(findOut).toContain('./cat');
    expect(findOut).toContain('./cats');
  });

  it('supports cat, >, >>, man, finger, groups, df, lpr/lpq/lprm, ps | grep, and kill', () => {
    let st = createScenario('home-root');
    st = runShellCommand(st, 'cat diet.txt > summary.txt').nextState;
    st = runShellCommand(st, 'echo "panda: bamboo 15kg" >> summary.txt').nextState;
    const summary = getNode(st.root, '/home/zoo/summary.txt')?.content ?? '';
    expect(summary).toContain('lion: meat');
    expect(summary).toContain('panda: bamboo');

    expect(runShellCommand(st, 'groups').output).toContain('keepers');
    expect(runShellCommand(st, 'man -k permission').output).toContain('chmod');
    expect(runShellCommand(st, 'finger ranger').output).toContain('Park Ranger');
    expect(runShellCommand(st, 'df -h').output).toContain('/home');

    // Printer spooler lifecycle
    st = runShellCommand(st, 'lpr -P laser notes.txt').nextState;
    expect(runShellCommand(st, 'lpq -P laser').output).toContain('notes.txt');
    st = runShellCommand(st, 'lprm -P laser 101').nextState;
    expect(runShellCommand(st, 'lpq -P laser').output).toContain('no entries');

    // Pipeline and kill
    const piped = runShellCommand(st, 'ps aux | grep runaway');
    expect(piped.output).toContain('4092');
    expect(piped.action.type).toBe('pipe');
    expect(piped.action.pipeStages).toHaveLength(2);

    st = runShellCommand(st, 'kill -9 4092').nextState;
    expect(st.processes.some((p) => p.pid === 4092)).toBe(false);
  });

  it('supports foundational Linux inspection & I/O stream redirections (uname, id, getent, 2>, 2>/dev/null, 2>&1)', () => {
    const fSt = createScenario('linux-foundations-lab');
    expect(runShellCommand(fSt, 'uname -a').output).toContain('Linux');
    expect(runShellCommand(fSt, 'cat /etc/os-release').output).toContain('Ubuntu');
    expect(runShellCommand(fSt, 'echo $SHELL').output.trim()).toBe('/bin/bash');

    let st = createScenario('animals-dir');
    expect(runShellCommand(st, 'id').output).toContain('uid=1000(zoo)');
    expect(runShellCommand(st, 'getent passwd zoo').output).toContain('/home/zoo:/bin/bash');

    const errRedir = runShellCommand(st, 'cat missing_animal 2> errors.log');
    expect(errRedir.error).toBeNull();
    expect(getNode(errRedir.nextState.root, '/home/zoo/animals/errors.log')?.content).toContain('No such file');
    expect(runShellCommand(errRedir.nextState, 'echo $?').output.trim()).toBe('1');

    const devNull = runShellCommand(st, 'cat missing_animal 2>/dev/null');
    expect(devNull.error).toBeNull();
    expect(devNull.action.destPath).toBe('/dev/null');

    const merged = runShellCommand(st, 'cat lion missing_animal > report.log 2>&1');
    expect(merged.error).toBeNull();
    const reportBody = getNode(merged.nextState.root, '/home/zoo/animals/report.log')?.content ?? '';
    expect(reportBody).toContain('Panthera leo');
    expect(reportBody).toContain('No such file');
  });
});
