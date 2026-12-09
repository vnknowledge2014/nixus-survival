import { describe, expect, it } from 'vitest';
import { runShellCommand } from './shell';
import { getNode } from './vfs';
import { createScenario } from './zooPreset';

describe('Modern Linux Ops & SRE Virtual Shell Engine', () => {
  it('handles head, tail, wc, sort | uniq -c, awk, sed -i, and jq pipelines', () => {
    let st = createScenario('linux-ops-lab');

    const headRes = runShellCommand(st, 'head -n 2 access.log');
    expect(headRes.error).toBeNull();
    expect(headRes.output.split('\n')).toHaveLength(2);

    const wcRes = runShellCommand(st, 'wc -l access.log');
    expect(wcRes.output.trim().startsWith('8')).toBe(true);

    const pipeRes = runShellCommand(st, "awk '{print $2}' access.log | sort | uniq -c");
    expect(pipeRes.error).toBeNull();
    expect(pipeRes.output).toContain('/api/animals');

    st = runShellCommand(st, "sed -i 's/DEBUG=true/DEBUG=false/' deploy.env").nextState;
    expect(getNode(st.root, '/home/zoo/ops/deploy.env')?.content).toContain('DEBUG=false');

    const jqRes = runShellCommand(st, `jq -r '.[] | select(.status=="running") | .name' services.json`);
    expect(jqRes.error).toBeNull();
    expect(jqRes.output.split('\n')).toEqual(['nginx', 'api']);
  });

  it('supports tar archives, du -sh, export/env, ssh-keygen, ssh config aliases, ip, dig, and crontab', () => {
    let st = createScenario('linux-ops-lab');

    const duRes = runShellCommand(st, 'du -sh .');
    expect(duRes.error).toBeNull();
    expect(duRes.output.length).toBeGreaterThan(0);

    st = runShellCommand(st, 'tar -czvf logs.tar.gz logs').nextState;
    expect(getNode(st.root, '/home/zoo/ops/logs.tar.gz')).not.toBeNull();
    expect(runShellCommand(st, 'tar -tzf logs.tar.gz').output).toContain('logs/backup.log');

    st = runShellCommand(st, 'export APP_STAGE=prod').nextState;
    expect(runShellCommand(st, 'env').output).toContain('APP_STAGE=prod');

    st = runShellCommand(st, 'ssh-keygen -t ed25519').nextState;
    expect(getNode(st.root, '/home/zoo/.ssh/id_ed25519.pub')).not.toBeNull();
    expect(runShellCommand(st, 'ssh prod-web').output).toContain('deploy@10.0.2.50:2222');

    expect(runShellCommand(st, 'ip addr').output).toContain('10.0.2.15/24');
    expect(runShellCommand(st, 'dig +short nixos.org').output.trim()).toBe('138.201.32.77');
    expect(runShellCommand(st, 'crontab -l').output).toContain('backup-zoo.sh');
  });

  it('reproduces full SadServers-style incident triage & service recovery', () => {
    let st = createScenario('linux-incident-lab');

    const beforeStatus = runShellCommand(st, 'systemctl status api.service');
    expect(beforeStatus.output).toContain('failed');

    const logs = runShellCommand(st, 'journalctl -u api.service -p err');
    expect(logs.error).toBeNull();
    expect(logs.output).toContain('PORT=badport');

    // Restarting before fixing config stays failed
    const prematurelyRestart = runShellCommand(st, 'systemctl restart api.service');
    expect(prematurelyRestart.error).toContain('invalid PORT=badport');

    // Patch config and restart service
    st = runShellCommand(st, "sed -i 's/PORT=badport/PORT=8080/' /srv/app/app.conf").nextState;
    const recovered = runShellCommand(st, 'systemctl restart api.service');
    expect(recovered.error).toBeNull();
    expect(recovered.output).toContain('active/running');
    st = recovered.nextState;

    const ssOut = runShellCommand(st, 'ss -tulpn');
    expect(ssOut.output).toContain(':8080');

    const healthCheck = runShellCommand(st, 'curl -s http://localhost:8080/health | jq -r .status');
    expect(healthCheck.error).toBeNull();
    expect(healthCheck.output.trim()).toBe('ok');
  });

  it('executes systemctl, sed -i, awk, jq, and lpr cleanly on recursively Proxied LinuxState ($state simulation)', () => {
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

    const incProxy = wrapProxy(createScenario('linux-incident-lab'));
    expect(() => structuredClone(incProxy)).toThrow();

    const stStatus = runShellCommand(incProxy, 'systemctl status api.service');
    expect(stStatus.error).toBeNull();
    expect(stStatus.output).toContain('failed');

    const sedRes = runShellCommand(
      wrapProxy(stStatus.nextState),
      "sed -i 's/PORT=badport/PORT=8080/' /srv/app/app.conf",
    );
    expect(sedRes.error).toBeNull();

    const restartRes = runShellCommand(wrapProxy(sedRes.nextState), 'systemctl restart api.service');
    expect(restartRes.error).toBeNull();
    expect(restartRes.output).toContain('active/running');

    const opsProxy = wrapProxy(createScenario('linux-ops-lab'));
    const awkRes = runShellCommand(opsProxy, "awk '{print $2}' access.log | sort | uniq -c");
    expect(awkRes.error).toBeNull();
    expect(awkRes.output).toContain('/api/animals');

    const jqRes = runShellCommand(
      wrapProxy(awkRes.nextState),
      `jq -r '.[] | select(.status=="running") | .name' services.json`,
    );
    expect(jqRes.error).toBeNull();
    expect(jqRes.output.split('\n')).toEqual(['nginx', 'api']);

    const zooProxy = wrapProxy(createScenario('home-root'));
    const lprRes = runShellCommand(zooProxy, 'lpr notes.txt');
    expect(lprRes.error).toBeNull();
    expect(lprRes.output).toContain("Queued on 'lp'");
  });

  it('supports deep Linux SRE commands (shellcheck, sudo, chown, df -i, lsof + kill, ufw, unshare, lsns, vmstat, strace, $? )', () => {
    let shSt = createScenario('linux-shell-debug-lab');
    const scErr = runShellCommand(shSt, 'shellcheck deploy-check.sh');
    expect(scErr.error).toContain('SC2086');
    const exitAfterErr = runShellCommand(scErr.nextState, 'echo $?');
    expect(exitAfterErr.output.trim()).toBe('1');
    const scOk = runShellCommand(exitAfterErr.nextState, 'shellcheck clean.sh');
    expect(scOk.error).toBeNull();
    const xargsOut = runShellCommand(scOk.nextState, 'cat targets.txt | xargs echo');
    expect(xargsOut.output).toContain('animals/lions');

    let stoSt = createScenario('linux-storage-inode-lab');
    expect(runShellCommand(stoSt, 'df -i').output).toContain('100%');
    stoSt = runShellCommand(stoSt, 'rm -r /tmp/cache-shards').nextState;
    expect(runShellCommand(stoSt, 'df -i').output).toContain('4%');
    const chownFail = runShellCommand(stoSt, 'chown zoo:keepers /srv/app/README.md');
    expect(chownFail.error).toContain('sudo chown');
    const sudoChown = runShellCommand(stoSt, 'sudo chown zoo:keepers /srv/app/README.md');
    expect(sudoChown.error).toBeNull();
    expect(runShellCommand(sudoChown.nextState, 'lsblk').output).toContain('ext4');

    let portSt = createScenario('linux-port-conflict-lab');
    expect(runShellCommand(portSt, 'lsof -i :8080').output).toContain('2499');
    expect(runShellCommand(portSt, 'systemctl start api.service').error).toContain('2499');
    portSt = runShellCommand(portSt, 'kill -9 2499').nextState;
    const startOk = runShellCommand(portSt, 'systemctl start api.service');
    expect(startOk.error).toBeNull();
    expect(startOk.output).toContain('Activated api.service');

    let netSt = createScenario('linux-netns-firewall-lab');
    netSt = runShellCommand(netSt, 'ufw allow 8080/tcp').nextState;
    expect(runShellCommand(netSt, 'nft list ruleset').output).toContain('8080');
    netSt = runShellCommand(netSt, 'unshare --net bash').nextState;
    expect(runShellCommand(netSt, 'lsns -t net').output).toContain('net');

    let perfSt = createScenario('linux-perf-trace-lab');
    expect(runShellCommand(perfSt, 'uptime').output).toContain('4.85');
    expect(runShellCommand(perfSt, 'free -h').output).toContain('Swap:');
    expect(runShellCommand(perfSt, 'vmstat').output).toContain('si   so');
    expect(runShellCommand(perfSt, 'iostat -xz').output).toContain('%util');
    expect(runShellCommand(perfSt, 'dmesg -l err').output).toContain('Out of memory');
    const trFail = runShellCommand(perfSt, 'strace /usr/local/bin/zoo-worker');
    expect(trFail.error).toContain('/etc/zoo-worker.conf');
    perfSt = runShellCommand(perfSt, 'echo MODE=production > /etc/zoo-worker.conf').nextState;
    const trOk = runShellCommand(perfSt, 'strace /usr/local/bin/zoo-worker');
    expect(trOk.error).toBeNull();
    expect(trOk.output).toContain('exited with 0');
  });

  it('supports boot/pkg fundamentals (ps -p 1, apt, dpkg, ldd) and bash scripting basics (nano, vim, quoting, $@ loops)', () => {
    let bp = createScenario('linux-boot-pkg-lab');
    expect(runShellCommand(bp, 'ps -p 1').output).toContain('systemd');
    expect(runShellCommand(bp, 'apt list --installed').output).toContain('curl');
    expect(runShellCommand(bp, 'dpkg -l').output).toContain('bash');
    expect(runShellCommand(bp, 'ldd /usr/bin/curl').output).toContain('libssl.so');
    bp = runShellCommand(bp, 'apt install jq').nextState;
    expect(bp.ops?.env.APT_INSTALLED).toContain('jq');

    let bs = createScenario('linux-bash-basics-lab');
    expect(runShellCommand(bs, 'nano --help').output).toContain('Ctrl+O');
    expect(runShellCommand(bs, 'vim --help').output).toContain(':wq');
    const helloOut = runShellCommand(bs, 'bash hello.sh');
    expect(helloOut.error).toBeNull();
    expect(helloOut.output).toContain('Single quote stays literal: $NAME');
    expect(helloOut.output).toContain('Double quote expands: zoo');
    const loopOut = runShellCommand(bs, 'bash loop.sh api db worker');
    expect(loopOut.error).toBeNull();
    expect(loopOut.output).toContain('Checking service: worker');
  });
});
