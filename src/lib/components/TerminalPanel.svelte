<script lang="ts">
  import { formatPrompt } from '../linux/shell';
  import type { LinuxState } from '../linux/types';
  import { getNode } from '../linux/vfs';
  import { appStore } from '../state/store.svelte';

  interface Props {
    linuxState: LinuxState;
    quickCommands?: string[];
    onExecute: (cmd: string) => void;
    onReset: () => void;
  }

  let { linuxState, quickCommands = [], onExecute, onReset }: Props = $props();

  let inputVal = $state('');
  let historyCursor = $state<number>(-1);
  let logEl: HTMLDivElement | null = null;
  let inputEl: HTMLInputElement | null = null;

  const promptText = $derived(formatPrompt(linuxState));
  const cmdHistory = $derived(linuxState.history.map((h) => h.command));

  $effect(() => {
    const count = linuxState.history.length;
    if (count > 0 && logEl) {
      logEl.scrollTop = logEl.scrollHeight;
    }
  });

  function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    const cmd = inputVal.trim();
    if (!cmd) return;
    onExecute(cmd);
    inputVal = '';
    historyCursor = -1;
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const nextIdx =
        historyCursor === -1 ? cmdHistory.length - 1 : Math.max(0, historyCursor - 1);
      historyCursor = nextIdx;
      inputVal = cmdHistory[nextIdx] ?? '';
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyCursor === -1) return;
      const nextIdx = historyCursor + 1;
      if (nextIdx >= cmdHistory.length) {
        historyCursor = -1;
        inputVal = '';
      } else {
        historyCursor = nextIdx;
        inputVal = cmdHistory[nextIdx] ?? '';
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const parts = inputVal.split(/\s+/);
      const prefix = parts[parts.length - 1] ?? '';
      if (!prefix) return;

      if (parts.length === 1) {
        const cmds = [
          'ls', 'pwd', 'cd', 'more', 'cat', 'mkdir', 'mv', 'cp', 'rm', 'rmdir',
          'chmod', 'groups', 'man', 'finger', 'find', 'lpr', 'lpq', 'lprm',
          'df', 'ps', 'grep', 'kill', 'clear', 'help', 'echo',
          'nix', 'nix-shell', 'nix-store', 'nix-collect-garbage',
          'nixos-rebuild', 'darwin-rebuild', 'home-manager', 'direnv', 'devenv',
          'ln', 'readlink', 'which', 'git',
          'head', 'tail', 'wc', 'sort', 'uniq', 'cut', 'sed', 'awk', 'jq',
          'tar', 'du', 'env', 'export', 'systemctl', 'journalctl',
          'crontab', 'ss', 'ip', 'curl', 'dig', 'ssh', 'ssh-keygen',
          'bash', 'shellcheck', 'xargs', 'chown', 'sudo', 'lsblk', 'lsof',
          'free', 'uptime', 'dmesg', 'vmstat', 'iostat', 'ufw', 'nft',
          'unshare', 'lsns', 'strace', 'nh', 'sops', 'disko',
        ];
        const hit = cmds.find((c) => c.startsWith(prefix));
        if (hit) inputVal = `${hit} `;
      } else {
        const dirNode = getNode(linuxState.root, linuxState.cwd);
        const names = Object.keys(dirNode?.children ?? {}).sort();
        const hit = names.find((n) => n.startsWith(prefix));
        if (hit) {
          parts[parts.length - 1] = hit;
          inputVal = parts.join(' ');
        }
      }
    }
  }
</script>

<section
  class="terminal-panel terminal-surface"
  aria-label={appStore.locale === 'vi' ? 'Terminal tương tác Linux' : 'Interactive Linux Terminal'}
>
  <div class="term-header">
    <div class="term-dots" aria-hidden="true">
      <span class="dot coral"></span>
      <span class="dot"></span>
      <span class="dot"></span>
      <span class="term-title mono">{linuxState.currentUser}@{linuxState.hostname}</span>
    </div>

    <div class="term-tools">
      <button
        type="button"
        class="term-btn"
        onclick={() => onExecute('clear')}
      >
        {appStore.locale === 'vi' ? 'Xóa màn hình' : 'Clear'}
      </button>
      <button
        type="button"
        class="term-btn"
        onclick={onReset}
      >
        {appStore.locale === 'vi' ? 'Đặt lại' : 'Reset'}
      </button>
    </div>
  </div>

  {#if quickCommands.length > 0}
    <div class="quick-bar">
      {#each quickCommands as qcmd (qcmd)}
        <button
          type="button"
          class="quick-pill mono"
          onclick={() => {
            onExecute(qcmd);
            inputEl?.focus();
          }}
        >
          {qcmd}
        </button>
      {/each}
    </div>
  {/if}

  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div
    class="term-log mono"
    bind:this={logEl}
    role="region"
    aria-label={appStore.locale === 'vi' ? 'Kết quả lệnh terminal' : 'Terminal output log'}
    onclick={() => inputEl?.focus()}
    onkeydown={() => {}}
  >
    {#if linuxState.history.length === 0}
      <div class="term-welcome">
        {appStore.locale === 'vi'
          ? 'Gõ lệnh bên dưới (vd: ls, pwd, help) hoặc bấm Tab để tự hoàn thành.'
          : 'Type a command below (e.g. ls, pwd, help) — press Tab to autocomplete.'}
      </div>
    {/if}

    {#each linuxState.history as entry (entry.id)}
      <div class="log-entry">
        <div class="log-cmd">
          <span class="prompt">{entry.prompt}</span>
          <span>{entry.command}</span>
        </div>
        {#if entry.output}
          <pre class="log-out">{entry.output}</pre>
        {/if}
        {#if entry.error}
          <pre class="log-err">{entry.error}</pre>
        {/if}
      </div>
    {/each}
  </div>

  <form class="term-form mono" onsubmit={handleSubmit}>
    <label for="linux-terminal-input" class="visually-hidden">
      {appStore.locale === 'vi' ? 'Nhập lệnh Linux' : 'Enter Linux command'}
    </label>
    <span class="prompt" aria-hidden="true">{promptText}</span>
    <input
      id="linux-terminal-input"
      bind:this={inputEl}
      bind:value={inputVal}
      type="text"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      placeholder={appStore.locale === 'vi' ? 'gõ lệnh...' : 'type command...'}
      onkeydown={handleKeydown}
    />
    <button type="submit" class="run-btn">
      {appStore.locale === 'vi' ? 'Chạy' : 'Run'}
    </button>
  </form>
</section>

<style>
  .terminal-panel {
    border-radius: var(--radius-lg);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    box-shadow: var(--shadow-card);
  }

  .term-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 9px 14px;
    background: #11161d;
    border-bottom: 1px solid rgba(237, 242, 246, 0.08);
  }

  .term-dots {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .dot {
    width: 9px;
    height: 9px;
    border-radius: 999px;
    background: rgba(237, 242, 246, 0.2);
  }

  .dot.coral {
    background: #4cc3d1;
  }

  .term-title {
    margin-left: 6px;
    font-size: 0.78rem;
    color: #c7d3de;
    font-weight: 600;
  }

  .term-tools {
    display: flex;
    gap: 6px;
  }

  .term-btn {
    border: 1px solid rgba(237, 242, 246, 0.16);
    background: rgba(237, 242, 246, 0.06);
    color: #edf2f6;
    font-size: 0.74rem;
    font-weight: 600;
    padding: 3px 9px;
    border-radius: 6px;
  }

  .term-btn:hover {
    border-color: #4cc3d1;
    color: #ffffff;
  }

  .quick-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 8px 12px;
    background: #131922;
    border-bottom: 1px solid rgba(237, 242, 246, 0.06);
  }

  .quick-pill {
    border: 1px solid rgba(76, 195, 209, 0.28);
    background: rgba(76, 195, 209, 0.1);
    color: #82dbe5;
    font-size: 0.75rem;
    padding: 2px 8px;
    border-radius: 5px;
  }

  .quick-pill:hover {
    background: rgba(76, 195, 209, 0.22);
    color: #ffffff;
  }

  .term-log {
    padding: 12px 14px;
    min-height: 150px;
    max-height: 230px;
    overflow-y: auto;
    font-size: 0.82rem;
    line-height: 1.5;
    color: #edf2f6;
  }

  .term-welcome {
    color: #96a4b2;
    font-size: 0.8rem;
  }

  .log-entry {
    margin-bottom: 10px;
  }

  .log-cmd {
    display: flex;
    gap: 8px;
    color: #ffffff;
    font-weight: 600;
  }

  .prompt {
    color: #4cc3d1;
    flex-shrink: 0;
  }

  .log-out {
    margin: 4px 0 0;
    white-space: pre-wrap;
    word-break: break-word;
    color: #d6dee6;
  }

  .log-err {
    margin: 4px 0 0;
    white-space: pre-wrap;
    color: #f38b7d;
  }

  .term-form {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px 12px;
    background: #11161d;
    border-top: 1px solid rgba(237, 242, 246, 0.1);
    font-size: 0.84rem;
  }

  .term-form input {
    flex: 1;
    min-width: 0;
    background: transparent;
    border: 0;
    color: #ffffff;
    outline: none;
    font-size: 0.85rem;
  }

  .term-form input::placeholder {
    color: #8492a0;
  }

  .run-btn {
    border: 0;
    background: #0d7a88;
    color: #ffffff;
    font-family: var(--font-sans);
    font-weight: 700;
    font-size: 0.78rem;
    padding: 5px 11px;
    border-radius: 6px;
  }

  .run-btn:hover {
    background: #128f9f;
  }
</style>
