import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSystemPrompt } from './buildSystemPrompt';
import type { Character, MemoryItem } from '../../types/database';

const baseChar: Character = {
  id: 'c1',
  owner_id: 'u1',
  is_system: false,
  name: 'Zara',
  gender: 'female',
  grammar_gender: 'feminine',
  voice_name: 'Kore',
  look_id: 'wavy_hair',
  age: 24,
  vibe: 'Calm',
  personality: 'Warm late-night listener',
  language_style: 'mix',
  speaking_speed: 1.0,
  emotions: ['khushi', 'hamdardi'],
  is_active: true,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

test('buildSystemPrompt enforces feminine Urdu/Hindi grammar and includes memories', () => {
  const memories: MemoryItem[] = [
    {
      id: 'm1',
      user_id: 'u1',
      character_id: null,
      category: 'preference',
      content: 'Prefers chai over coffee',
      source: 'user',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    },
  ];
  const prompt = buildSystemPrompt({
    character: baseChar,
    profile: {
      display_name: 'Aarav',
      calls_user_by: 'Dost',
      quiz_answers: { q1: 'Late at night', q2: 'Often', q3: 'Someone to listen' },
      emotion_intensity: 0.7,
    },
    memories,
  });

  assert.match(prompt, /Call the user "Dost"/);
  assert.match(prompt, /feminine grammar/i);
  assert.match(prompt, /Prefers chai over coffee/);
  assert.match(prompt, /Never claim to be a human/);
});

test('buildSystemPrompt enforces masculine grammar when overridden', () => {
  const prompt = buildSystemPrompt({
    character: baseChar,
    profile: {
      display_name: 'Aarav',
      calls_user_by: 'Aarav',
      quiz_answers: {},
      emotion_intensity: 0.6,
    },
    memories: [],
    grammarGenderOverride: 'masculine',
  });

  assert.match(prompt, /masculine grammar/i);
});

test('buildSystemPrompt includes realistic Pakistani Urdu delivery rules for urdu style', () => {
  const prompt = buildSystemPrompt({
    character: {
      ...baseChar,
      language_style: 'urdu',
    },
    profile: {
      display_name: 'Hamza',
      calls_user_by: 'Hamza',
      quiz_answers: {},
      emotion_intensity: 0.8,
    },
    memories: [],
  });

  assert.match(prompt, /Pakistani Urdu/i);
  assert.match(prompt, /spokenText/i);
  assert.match(prompt, /Voice realism & Urdu delivery/i);
});

test('buildSystemPrompt includes structured Brain memory context and autonomous reflection', () => {
  const prompt = buildSystemPrompt({
    character: baseChar,
    profile: {
      display_name: 'Hassan',
      calls_user_by: 'Hassan',
      quiz_answers: {},
      emotion_intensity: 0.75,
    },
    memories: [
      {
        id: 'm-1',
        user_id: 'u1',
        character_id: null,
        category: 'profile',
        title: 'City',
        content: 'Lives in Karachi',
        source: 'assistant',
        created_at: '2026-11-29T00:00:00Z',
        updated_at: '2026-11-29T00:00:00Z',
      },
    ],
    brainThought: 'Hassan likes building interactive voice apps late at night.',
  });

  assert.match(prompt, /Autonomous Brain & Continuous Memory/i);
  assert.match(prompt, /Identity & Profile:/);
  assert.match(prompt, /City: Lives in Karachi/);
  assert.match(prompt, /Current Brain Reflection.*Hassan likes building/i);
});
