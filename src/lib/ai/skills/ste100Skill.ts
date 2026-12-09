import type { SkillDefinition } from '../types';

export const STE100_SKILL: SkillDefinition = {
  id: 'ste100-clarity',
  name: 'ste100-clarity',
  source: 'ASD-STE100 (80% Karpathy Technical Clarity)',
  alwaysAttach: true,
  description: {
    en: 'Applies Andrej Karpathy’s 80% ASD-STE100 rule: short active sentences, exact Nix/Linux terms, zero filler or hedging.',
    vi: 'Áp dụng quy tắc 80% ASD-STE100: câu chủ động ngắn, thuật ngữ nhất quán, không văn phong rào đón kiểu AI.',
  },
  triggers: [
    '/ste',
    '/ste100',
    'ste100',
    'simplified technical english',
    'viết gọn',
    'rõ ràng',
  ],
  compactSummary: [
    '[Skill: ste100-clarity (80% ASD-STE100 Manual Style)]',
    '- Write in active voice and present tense. Keep <= 20 words per procedure sentence and <= 25 words per explanation.',
    '- Put ONE instruction in each sentence. Do not chain 3 clauses into one sentence.',
    '- Keep ONE term per concept (store path, derivation, closure, generation, symlink, flake.lock). Never invent synonyms.',
    '- Omit hedging and AI filler ("It is important to note", "simply", "powerful", "effortlessly", "hope this helps").',
    '- Vietnamese mode: apply equivalent structure (Subject-Verb-Object, <= 25 words/sentence, keep Linux/Nix terms verbatim).',
  ].join('\n'),
  fullGuide: `# 80% ASD-STE100 Technical Writing Rulebook (Adapted for Linux & Nix)

Inspired by Andrej Karpathy's recommendation to go "80% of the way to ASD-STE100" for zero-ambiguity technical explanations.

## 1. Core Sentence Rules
1. **Use active voice:** Say "Nix builds the derivation" instead of "The derivation is built by Nix".
2. **One step, one sentence:** Never stack two distinct terminal actions into one sentence.
3. **Strict length budget:** Procedures <= 20 words; explanations <= 25 words.
4. **Kill filler & hedging:** Ban phrases like "It is worth noting", "simply run", "unlocks superpowers", "let's dive in", or closing fluff.
5. **The 80% escape hatch:** You may use ONE plain analogy to explain an unfamiliar mental model (e.g. comparing \`/nix/store\` generations to Git commits).

## 2. Controlled Linux & Nix Glossary (1 Term = 1 Meaning)
- \`store path\`: The immutable \`/nix/store/<hash>-<name>\` directory.
- \`derivation\`: The \`.drv\` build recipe before execution.
- \`closure\`: A package plus all runtime dependencies in its store tree.
- \`generation\`: One numbered symlink snapshot of a profile or OS configuration.
- \`symlink\`: A symbolic link created with \`ln -s\` or managed by Nix.
- \`flake.lock\`: The JSON lockfile pinning exact revisions for Flake inputs.

## 3. Vietnamese Structural Equivalent
- Viết theo cấu trúc **Chủ ngữ -> Động từ chủ động -> Tân ngữ**, tối đa 25 từ mỗi câu.
- Giữ nguyên thuật ngữ kỹ thuật chuẩn (\`store path\`, \`derivation\`, \`symlink\`, \`flake.lock\`, \`generation\`).
- Không mở đầu hoặc kết thúc bằng câu xã giao thừa thãi.

## 4. Before / After Examples
- **Bad (Slop):** "It's important to remember that Nix has this really awesome feature where it stores everything safely so you can easily roll back later!"
- **Good (80% STE100):** "Nix writes each build to a new \`store path\`. Rollback flips one \`symlink\` back to the previous \`generation\`."`,
};
