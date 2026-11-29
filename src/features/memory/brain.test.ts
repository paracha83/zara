import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractHeuristicMemories,
  formatBrainMemoryContext,
  ingestMemoryCandidates,
  upsertMemoryList,
} from './brain';
import type { MemoryItem } from '../../types/database';

function makeMemory(overrides: Partial<MemoryItem> = {}): MemoryItem {
  const now = '2026-11-29T00:00:00Z';
  return {
    id: 'm1',
    user_id: 'u1',
    character_id: null,
    category: 'preference',
    title: 'Tea',
    content: 'Prefers cardamom chai at night',
    source: 'assistant',
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

test('upsertMemoryList creates new memory and avoids exact/near duplicates', () => {
  const initial = [makeMemory()];
  const dup = upsertMemoryList(
    initial,
    {
      category: 'preference',
      title: 'Remembered',
      content: 'Prefers cardamom chai at night.',
      source: 'assistant',
    },
    'u1'
  );
  assert.equal(dup.action, 'updated');
  assert.equal(dup.memories.length, 1);

  const fresh = upsertMemoryList(
    dup.memories,
    {
      category: 'profile',
      title: 'City',
      content: 'Lives in Lahore',
      source: 'assistant',
    },
    'u1'
  );
  assert.equal(fresh.action, 'created');
  assert.equal(fresh.memories.length, 2);
});

test('upsertMemoryList updates existing named profile/preference category instead of duplicating', () => {
  const initial = [
    makeMemory({ id: 'm-city', category: 'profile', title: 'City', content: 'Lives in Karachi' }),
  ];
  const updated = upsertMemoryList(
    initial,
    { category: 'profile', title: 'City', content: 'Moved to Islamabad' },
    'u1'
  );
  assert.equal(updated.action, 'updated');
  assert.equal(updated.memories.length, 1);
  assert.equal(updated.memories[0].content, 'Moved to Islamabad');
});

test('extractHeuristicMemories captures explicit remember requests, preferences, and birthdays', () => {
  const hits = extractHeuristicMemories(
    'Yaad rakhna: kal subah 9 baje client call hai. Mujhe green tea pasand hai. My birthday is May 12.'
  );
  assert.ok(hits.some((h) => h.category === 'note' && h.content.includes('client call')));
  assert.ok(hits.some((h) => h.category === 'preference' && h.content.includes('green tea')));
  assert.ok(hits.some((h) => h.category === 'date' && h.content.includes('May 12')));
});

test('ingestMemoryCandidates & formatBrainMemoryContext organize brain context cleanly', () => {
  const { memories, changedItems } = ingestMemoryCandidates(
    [],
    [
      { category: 'profile', title: 'Name', content: 'Hassan' },
      { category: 'preference', title: 'Work Style', content: 'Builds apps late at night' },
    ],
    'u1'
  );
  assert.equal(changedItems.length, 2);

  const formatted = formatBrainMemoryContext({
    memories,
    brainThought: 'Hassan enjoys focused late-night building sessions.',
  });
  assert.match(formatted, /Identity & Profile:/);
  assert.match(formatted, /Name: Hassan/);
  assert.match(formatted, /Preferences & Habits:/);
  assert.match(formatted, /Current Brain Reflection.*Hassan enjoys/i);
});
