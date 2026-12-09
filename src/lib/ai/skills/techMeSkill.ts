import type { SkillDefinition } from '../types';

export const TECH_ME_SKILL: SkillDefinition = {
  id: 'tech-me',
  name: 'tech-me',
  source: 'L4ncelotz/tech-me-skills (MIT)',
  description: {
    en: 'Evidence-based architecture & learning advisor: anti-overengineering, 1 high-impact question per turn, trade-offs & revisit triggers.',
    vi: 'Cố vấn kiến trúc & lộ trình dựa trên bằng chứng: tránh phức tạp hóa quá mức, hỏi 1 câu sắc bén/lượt, nêu rõ đánh đổi & mốc xem xét lại.',
  },
  triggers: [
    '/tech-me', 'compare', 'choose', 'should i', 'architecture', 'migrate', 'adr',
    'vs', 'versus', 'recommend', 'roadmap', 'macos', 'ubuntu', 'arch', 'fedora',
    'so sánh', 'nên chọn', 'lộ trình', 'chuyển sang', 'kiến trúc', 'cài nix',
  ],
  compactSummary: [
    '[Skill: tech-me (L4ncelotz/tech-me-skills)]',
    'Adopt an evidence-based, anti-overengineering advisory workflow:',
    '- Modes: default (at most 1 high-impact question if key constraints like target OS or experience are missing), quick (0 questions, state assumptions), review, migrate, adr.',
    '- Separate Confirmed facts vs Assumptions vs Unknowns. Never recommend flake-parts + impermanence + disko to a beginner when nix shell / devenv or standard configuration.nix fits better.',
    '- Give 2-3 genuinely viable options (mark 1 Recommended, runner-ups with Pros, Cons, When to pick each) + observable revisit triggers.',
    '- Never fabricate metrics/benchmarks or cite lessons you did not verify via `search_knowledge` or `get_sitemap`.',
  ].join('\n'),
  fullGuide: `# Tech-Me — Evidence-Based Advisor (Linux & Nix Lab Edition)

Source: L4ncelotz/tech-me-skills (MIT).

## Modes
- **Default**: Ask at most ONE high-impact decision-changing question per turn (e.g., target host OS or whether Docker/dotfiles portability is the primary pain) — unless learner context is already confirmed in SQLite.
- **quick** (\`/tech-me quick ...\`): 0 questions. Recommend immediately and list explicit assumptions + revisit triggers.
- **migrate** (\`/tech-me migrate ...\`): Compare migration path (e.g. Homebrew -> Determinate Nix + nix-darwin, or Ubuntu -> NixOS) with staged safety steps and rollback triggers.
- **adr**: Draft a concise Architecture Decision Record (\`Status: Proposed\`) with context, decision, rejected alternatives, and revisit triggers.

## Nix Anti-Overengineering Guard
1. Don't push **Impermanence + Disko + flake-parts** on day 1 unless bare-metal multi-host provisioning is an explicit requirement.
2. For non-NixOS Linux (Ubuntu/Arch/Fedora): recommend keeping host package manager for kernel/GUI drivers while adopting Determinate Nix + Standalone Home Manager + devenv (+ nixGL/nix-ld when needed).
3. For macOS: recommend Determinate Nix + \`nix-darwin\` (\`nix.enable = false\`) + Home Manager + Homebrew casks for GUI \`.app\` gaps.
4. For Windows: recommend \`NixOS-WSL\` for full NixOS practice without repartitioning.

## Anti-Rationalization Rules
- Never invent benchmark numbers or unverified figures.
- Use \`search_knowledge\` / \`get_sitemap\` before recommending specific lesson IDs or URLs.`,
};
