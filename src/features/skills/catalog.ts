import type { Skill, UserSkill } from '../../types/database';

export const DEFAULT_SKILLS_CATALOG: Skill[] = [
  {
    id: 'web_development',
    name: 'Web Development',
    description: 'Generate responsive UI, debug code, and scaffold components.',
    icon: 'code',
    version: 2,
    is_available: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-02-01T00:00:00Z',
  },
  {
    id: 'graphic_design',
    name: 'Graphic Design',
    description: 'Craft layouts, color palettes, and brand visual direction.',
    icon: 'palette',
    version: 1,
    is_available: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'image_generation',
    name: 'Image Generation',
    description: 'Create custom illustrations, banners, and holographic assets.',
    icon: 'image',
    version: 1,
    is_available: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'web_search',
    name: 'Web Search',
    description: 'Look up live facts, documentation, and current events.',
    icon: 'travel_explore',
    version: 1,
    is_available: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'files',
    name: 'Files',
    description: 'Read, summarize, and organize local project documents.',
    icon: 'folder_open',
    version: 1,
    is_available: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'reminders',
    name: 'Reminders',
    description: 'Schedule voice check-ins and in-app follow-up reminders.',
    icon: 'notifications_active',
    version: 1,
    is_available: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
];

export const EXTRA_PLUGIN_SKILLS: Skill[] = [
  {
    id: 'deep_research',
    name: 'Deep Analysis',
    description: 'High-thinking multi-step reasoning for complex architecture & plans.',
    icon: 'neurology',
    version: 1,
    is_available: true,
    created_at: '2026-02-01T00:00:00Z',
    updated_at: '2026-02-01T00:00:00Z',
  },
];

export function hasPendingSkillUpdate(skill: Skill, userSkill: UserSkill | undefined): boolean {
  if (!userSkill) return false;
  return skill.version > userSkill.approved_version;
}

export function getPendingSkillUpdates(
  catalog: Skill[],
  userSkills: UserSkill[]
): Skill[] {
  const map = new Map(userSkills.map((u) => [u.skill_id, u]));
  return catalog.filter((s) => hasPendingSkillUpdate(s, map.get(s.id)));
}
