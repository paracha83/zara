import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCharacterSettingsToAll,
  getGrammarGender,
  getVoicesForGender,
  resolveEffectiveVoice,
} from './voiceCatalog';
import type { Character } from '../../types/database';

const makeChar = (overrides: Partial<Character>): Character => ({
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
  personality: 'Warm companion',
  language_style: 'mix',
  speaking_speed: 1.0,
  emotions: ['khushi', 'hamdardi'],
  is_active: true,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  ...overrides,
});

test('getVoicesForGender returns gender-filtered voices', () => {
  assert.deepEqual(getVoicesForGender('female'), ['Kore', 'Aoede', 'Leda', 'Zephyr']);
  assert.deepEqual(getVoicesForGender('male'), ['Puck', 'Charon', 'Fenrir', 'Orus']);
});

test('getGrammarGender maps male->masculine and female->feminine', () => {
  assert.equal(getGrammarGender('male'), 'masculine');
  assert.equal(getGrammarGender('female'), 'feminine');
});

test('resolveEffectiveVoice respects auto vs male/female global override', () => {
  const zara = makeChar({ gender: 'female', voice_name: 'Aoede' });
  assert.deepEqual(resolveEffectiveVoice(zara, 'auto'), {
    gender: 'female',
    voiceName: 'Aoede',
    grammarGender: 'feminine',
  });
  assert.deepEqual(resolveEffectiveVoice(zara, 'male'), {
    gender: 'male',
    voiceName: 'Puck',
    grammarGender: 'masculine',
  });
});

test('applyCharacterSettingsToAll updates owned characters and leaves system characters untouched', () => {
  const owned = makeChar({ id: 'c1', is_system: false, gender: 'female', voice_name: 'Kore' });
  const systemChar = makeChar({
    id: 'sys-1',
    owner_id: null,
    is_system: true,
    name: 'Sufi Baba',
    gender: 'male',
    grammar_gender: 'masculine',
    voice_name: 'Charon',
    language_style: 'urdu',
  });

  const updated = applyCharacterSettingsToAll({
    characters: [owned, systemChar],
    template: {
      gender: 'male',
      voice_name: 'Fenrir',
      language_style: 'english',
      speaking_speed: 1.2,
      emotions: ['josh'],
      personality: 'Focused',
    },
    overrideGenderAndVoice: true,
  });

  assert.equal(updated[0].gender, 'male');
  assert.equal(updated[0].grammar_gender, 'masculine');
  assert.equal(updated[0].voice_name, 'Fenrir');
  assert.equal(updated[0].language_style, 'english');
  assert.equal(updated[0].speaking_speed, 1.2);
  // System character remains unchanged
  assert.equal(updated[1].gender, 'male');
  assert.equal(updated[1].voice_name, 'Charon');
  assert.equal(updated[1].language_style, 'urdu');
});
