import type { SkillDefinition } from '../types';
import { DIAGRAM_DESIGN_SKILL } from './diagramDesignSkill';
import { GRILL_ME_SKILL } from './grillMeSkill';
import { SITE_KNOWLEDGE_SKILL } from './siteKnowledgeSkill';
import { STE100_SKILL } from './ste100Skill';
import { TECH_ME_SKILL } from './techMeSkill';

export const SKILLS: SkillDefinition[] = [
  SITE_KNOWLEDGE_SKILL,
  STE100_SKILL,
  GRILL_ME_SKILL,
  TECH_ME_SKILL,
  DIAGRAM_DESIGN_SKILL,
];

export function getSkillById(id: string): SkillDefinition | undefined {
  return SKILLS.find((s) => s.id === id);
}

const EXPLICIT_SLASH_SKILLS: Array<{ pattern: RegExp; skillId: string }> = [
  { pattern: /(?:^|\s)\/grill-me(?=$|[\s,.:;!?])/i, skillId: 'grill-me' },
  { pattern: /(?:^|\s)\/ste(?:100)?(?=$|[\s,.:;!?])/i, skillId: 'ste100-clarity' },
  { pattern: /(?:^|\s)\/tech-me(?=$|[\s,.:;!?])/i, skillId: 'tech-me' },
  { pattern: /(?:^|\s)\/diagram(?=$|[\s,.:;!?])/i, skillId: 'diagram-design' },
];

export function selectSkillsForPrompt(userText: string, enabledSkillIds: string[]): SkillDefinition[] {
  const lower = userText.toLowerCase();
  const enabledSet = new Set(enabledSkillIds);
  const explicitSet = new Set(
    EXPLICIT_SLASH_SKILLS.filter((entry) => entry.pattern.test(userText)).map((entry) => entry.skillId),
  );
  const selected: SkillDefinition[] = [];

  for (const skill of SKILLS) {
    const isExplicit = explicitSet.has(skill.id);
    if (skill.id !== 'site-curriculum' && !isExplicit && !enabledSet.has(skill.id)) continue;
    if (isExplicit || skill.alwaysAttach) {
      selected.push(skill);
      continue;
    }
    if (skill.triggers.some((t) => lower.includes(t))) {
      selected.push(skill);
    }
  }

  return selected;
}
