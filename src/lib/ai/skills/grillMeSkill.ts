import type { SkillDefinition } from '../types';

export const GRILL_ME_SKILL: SkillDefinition = {
  id: 'grill-me',
  name: 'grill-me',
  source: 'Interactive Decision-Tree Roadmap Interview',
  description: {
    en: 'Interviews the learner one question at a time with clickable choice cards, then saves a custom SQLite roadmap that restructures the workspace.',
    vi: 'Phỏng vấn người học từng câu một (kèm thẻ chọn nhanh), rồi lưu Lộ trình vào SQLite để tái cơ cấu thẳng giao diện học.',
  },
  triggers: [
    '/grill-me',
    'grill-me',
    'grill me',
    'phỏng vấn',
    'interview',
    'thiết kế lộ trình',
    'tạo lộ trình',
    'design roadmap',
    'tái cơ cấu',
    'cá nhân hóa lộ trình',
  ],
  compactSummary: [
    '[Skill: grill-me (1-Question-at-a-Time Roadmap Architect)]',
    'Goal: Interview the learner along a short 4-branch decision tree to design a custom SQLite Roadmap that restructures the sidebar and lesson flow.',
    '- STRICT RULE: Ask ONLY ONE question per turn. NEVER dump multiple questions at once.',
    '- Inspect existing answers in chat history + `get_learner_context` first so you never re-ask known facts.',
    '- Use `ask_learner_question` with 2-4 crisp options (put the recommended option first with `recommended: true`, include `step_hint` like "1/4"). Keep each question <= 20 words.',
    '- Branches to resolve: (1) Target OS [macOS / NixOS / Ubuntu-Arch-Fedora / WSL2], (2) Linux & Git readiness, (3) Primary Goal [DevShells / Home Manager / Full NixOS / Packaging], (4) Daily pace & constraints.',
    '- Once 3-4 branches are resolved (or user already specified all details): call `update_learner_profile`, call `search_knowledge` or `get_sitemap` to verify exact lesson IDs, then call `create_or_update_roadmap` with 6-12 tailored steps (mixing verified `lesson_id` steps, Sandbox `command_hint` tasks, and curated `resource_url` refs).',
  ].join('\n'),
  fullGuide: `# /grill-me — Decision-Tree Interview Protocol

Use \`/grill-me\` whenever the user asks you to interview them, tailor a study plan, or restructure the workspace around their goals.

## Decision Tree (Ask ONE question per turn)
Walk these dependencies in order, skipping branches the user already answered:

1. **Step 1/4 — Platform:** Which machine runs Nix? (macOS Apple Silicon/Intel, NixOS bare-metal/VM, Ubuntu/Arch/Fedora desktop, or Windows WSL2).
2. **Step 2/4 — Foundation:** Are permissions (\`chmod\`), \`symlinks\` (\`ln -s\`), \`$PATH\`, and \`git add\` already automatic, or should Stage 0 start first?
3. **Step 3/4 — Primary Outcome:** Project dev environments (\`flake.nix\` + \`direnv\` / \`devenv\`), portable dotfiles (\`Home Manager\`), declarative OS (\`nix-darwin\` / \`nixos-rebuild\`), or packaging/CI builds?
4. **Step 4/4 — Pace & Depth:** Fast 15-minute daily survival path vs full engineer path covering \`mkDerivation\`, Overlays, and Nix Pills.

## Tool Contract
- Prefer \`ask_learner_question\` so the UI renders one-click choice cards with your recommended answer marked.
- After asking via \`ask_learner_question\`, wait for the learner's reply before advancing to the next branch.
- Before calling \`create_or_update_roadmap\`, ALWAYS verify exact lesson IDs via \`get_sitemap\` or \`search_knowledge\`. Never fabricate lesson IDs or URLs.
- Include realistic Sandbox \`command_hint\` strings and external \`resource_url\` items so every phase feels complete inside the restructured Sidebar.`,
};
