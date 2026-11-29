import type { MemoryItem, Reminder } from '../../types/database';

export interface MemoryCandidate {
  category: MemoryItem['category'];
  title?: string;
  content: string;
  source?: 'user' | 'assistant';
  characterId?: string | null;
}

const GENERIC_TITLES = new Set([
  '',
  'note',
  'remembered',
  'memory',
  'brain',
  'auto',
  'general',
  'info',
]);

export function normalizeMemoryText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenOverlapScore(a: string, b: string): number {
  const wordsA = new Set(normalizeMemoryText(a).split(' ').filter((w) => w.length > 2));
  const wordsB = new Set(normalizeMemoryText(b).split(' ').filter((w) => w.length > 2));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  let shared = 0;
  for (const w of wordsA) {
    if (wordsB.has(w)) shared += 1;
  }
  return shared / Math.min(wordsA.size, wordsB.size);
}

export function sanitizeMemoryCandidate(
  input: Partial<MemoryCandidate>
): MemoryCandidate | null {
  const rawContent = String(input.content ?? '').replace(/\s+/g, ' ').trim();
  if (rawContent.length < 4) return null;

  const catRaw = String(input.category || 'note').toLowerCase();
  const category: MemoryItem['category'] = (
    ['profile', 'preference', 'date', 'note'].includes(catRaw) ? catRaw : 'note'
  ) as MemoryItem['category'];

  const rawTitle = String(input.title ?? '').replace(/\s+/g, ' ').trim();
  const title = rawTitle || category.toUpperCase();

  return {
    category,
    title: title.slice(0, 60),
    content: rawContent.slice(0, 320),
    source: input.source === 'user' ? 'user' : 'assistant',
    characterId: input.characterId ?? null,
  };
}

export function upsertMemoryList(
  existing: MemoryItem[],
  candidateInput: Partial<MemoryCandidate>,
  userId: string
): {
  memories: MemoryItem[];
  savedItem: MemoryItem | null;
  action: 'created' | 'updated' | 'skipped';
} {
  const candidate = sanitizeMemoryCandidate(candidateInput);
  if (!candidate) {
    return { memories: existing, savedItem: null, action: 'skipped' };
  }

  const now = new Date().toISOString();
  const normCandidateContent = normalizeMemoryText(candidate.content);
  const normCandidateTitle = normalizeMemoryText(candidate.title || '');
  const hasSpecificTitle = !GENERIC_TITLES.has(normCandidateTitle);

  const matchIndex = existing.findIndex((item) => {
    const normExistingContent = normalizeMemoryText(item.content);
    if (!normExistingContent) return false;
    if (normExistingContent === normCandidateContent) return true;
    if (
      normExistingContent.includes(normCandidateContent) ||
      normCandidateContent.includes(normExistingContent)
    ) {
      return true;
    }
    if (tokenOverlapScore(item.content, candidate.content) >= 0.8) {
      return true;
    }
    const normExistingTitle = normalizeMemoryText(item.title || '');
    if (
      hasSpecificTitle &&
      normExistingTitle === normCandidateTitle &&
      item.category === candidate.category &&
      ['profile', 'preference', 'date'].includes(candidate.category)
    ) {
      return true;
    }
    return false;
  });

  if (matchIndex !== -1) {
    const prev = existing[matchIndex];
    const nextContent =
      candidate.content.length >= prev.content.length ||
      normalizeMemoryText(prev.title || '') === normCandidateTitle
        ? candidate.content
        : prev.content;

    const updated: MemoryItem = {
      ...prev,
      title: hasSpecificTitle ? candidate.title : prev.title,
      content: nextContent,
      updated_at: now,
    };

    const nextList = [
      updated,
      ...existing.filter((_, idx) => idx !== matchIndex),
    ];
    return { memories: nextList, savedItem: updated, action: 'updated' };
  }

  const created: MemoryItem = {
    id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    user_id: userId,
    character_id: candidate.characterId ?? null,
    category: candidate.category,
    title: candidate.title,
    content: candidate.content,
    source: candidate.source ?? 'assistant',
    created_at: now,
    updated_at: now,
  };

  return {
    memories: [created, ...existing],
    savedItem: created,
    action: 'created',
  };
}

export function ingestMemoryCandidates(
  existing: MemoryItem[],
  candidates: Array<Partial<MemoryCandidate>>,
  userId: string
): {
  memories: MemoryItem[];
  changedItems: MemoryItem[];
} {
  let next = existing;
  const changedItems: MemoryItem[] = [];

  for (const cand of candidates) {
    const res = upsertMemoryList(next, cand, userId);
    next = res.memories;
    if (res.savedItem && (res.action === 'created' || res.action === 'updated')) {
      if (!changedItems.some((m) => m.id === res.savedItem!.id)) {
        changedItems.push(res.savedItem);
      }
    }
  }

  return { memories: next, changedItems };
}

/**
 * Lightweight, high-precision heuristic memory extraction so explicit facts,
 * preferences, dates, and "remember this" requests are captured immediately
 * even before async brain reflection completes.
 */
export function extractHeuristicMemories(userText: string): MemoryCandidate[] {
  const clean = userText.replace(/\s+/g, ' ').trim();
  if (clean.length < 6) return [];

  const found: MemoryCandidate[] = [];

  // Explicit remember requests in English, Roman Urdu/Hindi, or Urdu script
  const explicitMatch = clean.match(
    /(?:remember\s+(?:that|this)?|yaad\s+rakh(?:na|o|lo|iye)?|note\s+(?:kar|down)|یاد\s+رکھ(?:نا|و|یں))\s*[:\-]?\s*(.+)/i
  );
  if (explicitMatch && explicitMatch[1]?.trim().length >= 4) {
    found.push({
      category: 'note',
      title: 'Remembered Note',
      content: explicitMatch[1].trim(),
      source: 'assistant',
    });
  }

  // Location / city patterns
  const cityMatch = clean.match(
    /(?:i\s+live\s+in|i'?m\s+from|main\s+([a-zA-Z\u0600-\u06FF]+)\s+(?:mein|me|se)\s+(?:rehta|rehti|hoon|hun)|mein\s+([a-zA-Z\u0600-\u06FF]+)\s+se\s+hoon)\b(?:\s+([a-zA-Z\u0600-\u06FF\s]{2,30}))?/i
  );
  if (cityMatch) {
    const cityVal = (cityMatch[1] || cityMatch[2] || cityMatch[3] || '').trim();
    if (cityVal.length >= 2 && cityVal.length <= 32) {
      found.push({
        category: 'profile',
        title: 'Location',
        content: `Lives in / from ${cityVal}`,
        source: 'assistant',
      });
    }
  }

  // Preferences (like / love / favorite / pasand)
  const prefMatch = clean.match(
    /(?:my\s+fav(?:ou)?rite\s+([a-zA-Z\s]{2,20})\s+is\s+([^.!?]+)|mujhe\s+([^.!?]{3,45}?)\s+(?:(?:bohat|bahut|zyada|kaafi)\s+)?pasand\s+(?:hai|hain))/i
  );
  if (prefMatch) {
    if (prefMatch[1] && prefMatch[2]) {
      found.push({
        category: 'preference',
        title: `Favorite ${prefMatch[1].trim()}`,
        content: `Favorite ${prefMatch[1].trim()}: ${prefMatch[2].trim()}`,
        source: 'assistant',
      });
    } else if (prefMatch[3]) {
      const cleanedPref = prefMatch[3]
        .replace(/\s+(?:bohat|bahut|zyada|kaafi)$/i, '')
        .trim();
      if (cleanedPref.length >= 2) {
        found.push({
          category: 'preference',
          title: 'Likes & Interests',
          content: `Likes ${cleanedPref}`,
          source: 'assistant',
        });
      }
    }
  }

  // Important dates / birthdays / deadlines
  const dateMatch = clean.match(
    /(?:my\s+birthday\s+is\s+(?:on\s+)?([^.!?]+)|meri\s+birthday\s+([^.!?]+)\s+(?:ko\s+)?hai)/i
  );
  if (dateMatch) {
    const when = (dateMatch[1] || dateMatch[2] || '').trim();
    if (when.length >= 3) {
      found.push({
        category: 'date',
        title: 'Birthday',
        content: `User birthday: ${when}`,
        source: 'assistant',
      });
    }
  }

  return found;
}

export function formatBrainMemoryContext(params: {
  memories: MemoryItem[];
  brainThought?: string;
  reminders?: Reminder[];
}): string {
  const { memories, brainThought, reminders = [] } = params;
  const sorted = [...memories].sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  );

  const buckets: Record<MemoryItem['category'], MemoryItem[]> = {
    profile: [],
    preference: [],
    date: [],
    note: [],
  };

  for (const m of sorted.slice(0, 32)) {
    buckets[m.category]?.push(m);
  }

  const lines: string[] = [];
  const pushSection = (heading: string, items: MemoryItem[]) => {
    if (items.length === 0) return;
    lines.push(`${heading}:`);
    for (const m of items) {
      const label = m.title && !GENERIC_TITLES.has(normalizeMemoryText(m.title)) ? `${m.title}: ` : '';
      lines.push(`- ${label}${m.content}`);
    }
  };

  pushSection('Identity & Profile', buckets.profile);
  pushSection('Preferences & Habits', buckets.preference);
  pushSection('Important Dates & Plans', buckets.date);
  pushSection('Learned Notes & Context', buckets.note);

  const pendingReminders = reminders.filter((r) => !r.done).slice(0, 5);
  if (pendingReminders.length > 0) {
    lines.push('Active Reminders:');
    for (const r of pendingReminders) {
      lines.push(`- ${r.text}`);
    }
  }

  if (brainThought?.trim()) {
    lines.push(`Current Brain Reflection (your recent inner thought): ${brainThought.trim()}`);
  }

  return lines.length > 0 ? lines.join('\n') : '- No saved memories yet.';
}
