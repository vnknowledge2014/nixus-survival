<script lang="ts">
  import type { LinuxState } from '../../linux/types';
  import { appStore } from '../../state/store.svelte';

  interface Props {
    linuxState: LinuxState;
    onRunCommand?: (cmd: string) => void;
  }

  let { linuxState, onRunCommand }: Props = $props();
  const vi = $derived(appStore.locale === 'vi');
  const activeGen = $derived(linuxState.nix?.activeSystemGen ?? 43);
</script>

<svg
  class="iso-svg"
  viewBox="0 0 720 410"
  role="img"
  aria-label={vi
    ? 'Sơ đồ NixOS Module Merging: hợp nhất các module theo độ ưu tiên mkDefault, default, mkForce'
    : 'NixOS Module System diagram: merging configuration modules by priority mkDefault, normal, mkForce'}
>
  <title>
    {vi
      ? 'Hệ thống Module NixOS, Độ ưu tiên Option & Disko/Sops'
      : 'NixOS Module System, Option Priorities & Flake-Parts Merge'}
  </title>

  <text x="28" y="34" class="svg-sans" font-size="14" font-weight="700" fill="var(--ink)">
    {vi ? 'HỢP NHẤT MODULE NIXOS & ĐỘ ƯU TIÊN OPTION' : 'NIXOS MODULE MERGE & OPTION PRIORITY ENGINE'}
  </text>
  <text x="28" y="54" class="svg-mono" font-size="11" fill="var(--muted)">
    {vi
      ? 'Mọi module đều có chữ ký { config, lib, pkgs, ... }: hợp nhất thành cấu hình tối hậu'
      : 'Declarative fixed-point fix(evalModules) resolving options without order bugs'}
  </text>

  <!-- Left stack: Modules -->
  <g transform="translate(28, 78)">
    <rect x="0" y="0" width="194" height="44" rx="8" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.4" />
    <text x="14" y="19" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">configuration.nix</text>
    <text x="14" y="35" class="svg-mono" font-size="9.5" fill="var(--muted)">services.nginx · ssh</text>

    <rect x="0" y="56" width="194" height="44" rx="8" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.4" />
    <text x="14" y="75" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">flake-parts · perSystem</text>
    <text x="14" y="91" class="svg-mono" font-size="9.5" fill="var(--muted)">devShells · packages</text>

    <rect x="0" y="112" width="194" height="44" rx="8" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.4" />
    <text x="14" y="131" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">disko.nix (GPT/Btrfs)</text>
    <text x="14" y="147" class="svg-mono" font-size="9.5" fill="var(--muted)">impermanence root reset</text>

    <rect x="0" y="168" width="194" height="44" rx="8" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.4" />
    <text x="14" y="187" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">sops-nix (age secrets)</text>
    <text x="14" y="203" class="svg-mono" font-size="9.5" fill="var(--muted)">ENC -> /run/secrets/*</text>
  </g>

  <!-- Convergence lines -->
  <path d="M 224 100 L 266 155 M 224 156 L 266 175 M 224 212 L 266 198 M 224 268 L 266 225" stroke="var(--ink)" stroke-width="1.5" fill="none" />

  <!-- Center Focal: Priority Resolution -->
  <g transform="translate(268, 76)">
    <rect x="6" y="6" width="212" height="218" rx="12" fill="url(#coral-hatch)" stroke="var(--ink)" stroke-width="1.4" />
    <rect x="0" y="0" width="212" height="218" rx="12" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.8" />
    <rect x="0" y="0" width="212" height="34" rx="12" fill="var(--accent-fill)" stroke="var(--ink)" stroke-width="1.6" />
    <text x="106" y="22" text-anchor="middle" class="svg-mono" font-size="11.5" font-weight="700" fill="#1F1F1F">
      {vi ? 'PHÂN GIẢI ĐỘ ƯU TIÊN' : 'PRIORITY RESOLVER'}
    </text>

    <rect x="14" y="48" width="184" height="42" rx="6" fill="var(--paper-card)" stroke="var(--rule-strong)" stroke-width="1.1" />
    <text x="24" y="65" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--muted)">lib.mkDefault (1000)</text>
    <text x="24" y="81" class="svg-mono" font-size="9.5" fill="var(--soft)">{vi ? 'Giá trị gợi ý dễ ghi đè' : 'Low priority fallback'}</text>

    <rect x="14" y="100" width="184" height="42" rx="6" fill="var(--paper-card)" stroke="var(--rule-strong)" stroke-width="1.1" />
    <text x="24" y="117" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--ink)">Normal Value (100)</text>
    <text x="24" y="133" class="svg-mono" font-size="9.5" fill="var(--muted)">{vi ? 'Khai báo chuẩn của bạn' : 'Standard option assignment'}</text>

    <rect x="14" y="152" width="184" height="48" rx="6" fill="var(--accent-blush)" stroke="var(--accent)" stroke-width="1.4" />
    <text x="24" y="170" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--accent)">lib.mkForce (50)</text>
    <text x="24" y="187" class="svg-mono" font-size="9.5" fill="var(--ink)">{vi ? 'Thắng tuyệt đối (số nhỏ thắng)' : 'Lower integer overrides'}</text>
  </g>

  <!-- Arrow Center -> Right -->
  <line x1="484" y1="184" x2="520" y2="184" stroke="var(--ink)" stroke-width="1.8" />
  <polygon points="514,179 523,184 514,189" fill="var(--ink)" />

  <!-- Right Box: Final Atomic Generation -->
  <g transform="translate(524, 92)">
    <rect x="0" y="0" width="168" height="186" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.6" />
    <rect x="0" y="0" width="168" height="34" rx="10" fill="var(--sage-tint)" stroke="var(--sage)" stroke-width="1.4" />
    <text x="84" y="22" text-anchor="middle" class="svg-mono" font-size="11.5" font-weight="700" fill="var(--sage)">
      FINAL SYSTEM
    </text>

    <text x="16" y="60" class="svg-mono" font-size="11" font-weight="700" fill="var(--ink)">
      Generation #{activeGen}
    </text>
    <text x="16" y="80" class="svg-mono" font-size="9.5" fill="var(--muted)">systemd units merged</text>
    <text x="16" y="98" class="svg-mono" font-size="9.5" fill="var(--muted)">/run/current-system</text>
    <text x="16" y="116" class="svg-mono" font-size="9.5" fill="var(--muted)">/etc/static symlinks</text>

    <rect x="14" y="132" width="140" height="38" rx="6" fill="var(--paper-card)" stroke="var(--rule-strong)" stroke-width="1" />
    <text x="84" y="155" text-anchor="middle" class="svg-mono" font-size="10" font-weight="700" fill="var(--accent)">
      Atomic Rollback Ready
    </text>
  </g>

  <!-- Bottom Action Strip -->
  <g transform="translate(28, 320)">
    <rect x="0" y="0" width="664" height="64" rx="10" fill="var(--paper-card)" stroke="var(--rule-strong)" stroke-width="1.2" />
    <text x="16" y="24" class="svg-sans" font-size="11.5" font-weight="700" fill="var(--muted)">
      {vi ? 'KIỂM TRA MODULE & HẠ TẦNG:' : 'VERIFY MERGED MODULES & INFRA:'}
    </text>
    {#if onRunCommand}
      <g class="diag-btn" role="button" tabindex="0" onclick={() => onRunCommand?.('nixos-rebuild test')} onkeydown={(e) => e.key === 'Enter' && onRunCommand?.('nixos-rebuild test')}>
        <rect x="16" y="32" width="160" height="24" rx="6" fill="var(--paper-elevated)" stroke="var(--ink)" stroke-width="1.2" />
        <text x="96" y="48" text-anchor="middle" class="svg-mono" font-size="10.5" font-weight="700" fill="var(--accent)">nixos-rebuild test</text>
      </g>
      <g class="diag-btn" role="button" tabindex="0" onclick={() => onRunCommand?.('disko --mode disko --dry-run disko.nix')} onkeydown={(e) => e.key === 'Enter' && onRunCommand?.('disko --mode disko --dry-run disko.nix')}>
        <rect x="186" y="32" width="194" height="24" rx="6" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1.1" />
        <text x="283" y="48" text-anchor="middle" class="svg-mono" font-size="10.5" font-weight="600" fill="var(--ink)">disko --dry-run</text>
      </g>
      <g class="diag-btn" role="button" tabindex="0" onclick={() => onRunCommand?.('sops -d secrets.yaml')} onkeydown={(e) => e.key === 'Enter' && onRunCommand?.('sops -d secrets.yaml')}>
        <rect x="390" y="32" width="160" height="24" rx="6" fill="var(--paper-elevated)" stroke="var(--rule-strong)" stroke-width="1.1" />
        <text x="470" y="48" text-anchor="middle" class="svg-mono" font-size="10.5" font-weight="600" fill="var(--ink)">sops -d secrets.yaml</text>
      </g>
    {:else}
      <text x="16" y="48" class="svg-mono" font-size="11" fill="var(--ink)">nixos-rebuild test · disko --dry-run · sops -d</text>
    {/if}
  </g>
</svg>

<style>
  .svg-mono {
    font-family: var(--font-mono);
  }
  .svg-sans {
    font-family: var(--font-sans);
  }
  .diag-btn {
    cursor: pointer;
  }
  .diag-btn:hover rect {
    stroke: var(--accent);
    fill: var(--accent-tint);
  }
</style>
