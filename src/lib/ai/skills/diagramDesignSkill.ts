import type { SkillDefinition } from '../types';

export const DIAGRAM_DESIGN_SKILL: SkillDefinition = {
  id: 'diagram-design',
  name: 'diagram-design',
  source: 'cathrynlavery/diagram-design (MIT)',
  description: {
    en: 'Editorial SVG schematic design rules: 4/10 density, max 9 nodes, max 2 glacial teal focal blocks, orthogonal corridor connectors.',
    vi: 'Chuẩn vẽ sơ đồ kỹ thuật biên tập: mật độ 4/10, tối đa 9 khối, tối đa 2 điểm nhấn xanh ngọc, mũi tên vuông góc không cắt khối.',
  },
  triggers: [
    'diagram', 'draw', 'visualize', 'visual', 'chart', 'flow', 'architecture', 'graph',
    'sơ đồ', 'vẽ', 'minh họa', 'kiến trúc', 'trực quan', '/diagram',
  ],
  compactSummary: [
    '[Skill: diagram-design (cathrynlavery/diagram-design)]',
    'When the user asks for a diagram or visual explanation, call `render_diagram` with a concise DiagramSpec:',
    '- Target density 4/10: max 9 nodes, max 12 edges, max 2 `focal` nodes (glacial teal accent).',
    '- Choose visualType from: architecture | flowchart | layer-stack | dependency | steps | timeline.',
    '- Keep node labels <= 4 words, sublabels <= 5 words (path/command only), edge labels <= 3 active-verb words, callout <= 18 words.',
    '- Keep graph direction clean left-to-right (layer rank) or top-to-bottom (layer-stack) so connectors never cross boxes.',
  ].join('\n'),
  fullGuide: `# Diagram Design Editorial Spec (Nordic Slate & Glacial Teal)

Source: cathrynlavery/diagram-design (MIT).

## 1. Philosophy
- The highest-quality move is usually deletion.
- Two concepts that always travel together are ONE node.
- Target density: 4/10. Above 9 nodes, split into overview + detail.
- Accent (\`role: "focal"\`) is editorial, not a flag: maximum 2 focal nodes per diagram.

## 2. Visual Type Selection
- \`architecture\`: Components + zones (e.g. macOS Determinate Nix + nix-darwin + Home Manager).
- \`flowchart\`: Branching decision logic (e.g. choosing NixOS vs Standalone Home Manager vs devenv).
- \`layer-stack\`: Stacked abstraction layers (Kernel -> Nix Store -> NixOS/Darwin -> Home Manager -> DevShell).
- \`dependency\`: DAG / closure graph (e.g. \`git\` -> \`bash\` -> \`glibc\` inside \`/nix/store\`).
- \`steps\`: Short ordered method (3-6 stages).
- \`timeline\`: Generations & atomic rollback sequence.

## 3. Connector & Label Hygiene
- Apply 80% ASD-STE100 conciseness: node labels <= 4 words (noun/verb), sublabels <= 5 words (path/command only), edge labels <= 3 active-verb words (\`pins\`, \`builds\`, \`symlinks\`), callout <= 18 words with zero hedging.
- Orthogonal right-angle connectors routed through corridor gutters only; edge labels on opaque paper masks.
- Accessible SVG contract: \`role="img"\`, descriptive \`<title>\`, one-sentence \`<desc>\`.`,
};
