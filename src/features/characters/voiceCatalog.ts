import type {
  AppConfigVoices,
  Character,
  CharacterGender,
  GlobalGender,
  GrammarGender,
} from '../../types/database';

export const DEFAULT_VOICES: AppConfigVoices = {
  female: ['Kore', 'Aoede', 'Leda', 'Zephyr'],
  male: ['Puck', 'Charon', 'Fenrir', 'Orus'],
};

export interface VoiceOption {
  name: string;
  gender: CharacterGender;
  tagline: string;
}

export const VOICE_CATALOG: VoiceOption[] = [
  { name: 'Kore', gender: 'female', tagline: 'Warm, grounded & intimate' },
  { name: 'Aoede', gender: 'female', tagline: 'Melodic, expressive & gentle' },
  { name: 'Leda', gender: 'female', tagline: 'Clear, poised & thoughtful' },
  { name: 'Zephyr', gender: 'female', tagline: 'Bright, airy & effortless' },
  { name: 'Puck', gender: 'male', tagline: 'Witty, lively & conversational' },
  { name: 'Charon', gender: 'male', tagline: 'Deep, calm & resonant' },
  { name: 'Fenrir', gender: 'male', tagline: 'Confident, focused & steady' },
  { name: 'Orus', gender: 'male', tagline: 'Warm, composed & reassuring' },
];

export function getVoicesForGender(
  gender: CharacterGender,
  configVoices: AppConfigVoices = DEFAULT_VOICES
): string[] {
  const list = gender === 'male' ? configVoices.male : configVoices.female;
  if (list && list.length > 0) return list;
  return DEFAULT_VOICES[gender];
}

export function getGrammarGender(gender: CharacterGender): GrammarGender {
  return gender === 'male' ? 'masculine' : 'feminine';
}

export function resolveEffectiveVoice(
  character: Pick<Character, 'gender' | 'voice_name'>,
  globalGender: GlobalGender,
  configVoices: AppConfigVoices = DEFAULT_VOICES
): { gender: CharacterGender; voiceName: string; grammarGender: GrammarGender } {
  if (globalGender === 'auto') {
    const validForGender = getVoicesForGender(character.gender, configVoices);
    const voiceName = validForGender.includes(character.voice_name)
      ? character.voice_name
      : validForGender[0];
    return {
      gender: character.gender,
      voiceName,
      grammarGender: getGrammarGender(character.gender),
    };
  }

  const targetGender: CharacterGender = globalGender;
  const voices = getVoicesForGender(targetGender, configVoices);
  const voiceName =
    character.gender === targetGender && voices.includes(character.voice_name)
      ? character.voice_name
      : voices[0];

  return {
    gender: targetGender,
    voiceName,
    grammarGender: getGrammarGender(targetGender),
  };
}

export interface ApplyToAllInput {
  characters: Character[];
  template: Pick<
    Character,
    | 'gender'
    | 'voice_name'
    | 'language_style'
    | 'speaking_speed'
    | 'emotions'
    | 'personality'
  >;
  overrideGenderAndVoice: boolean;
}

export function applyCharacterSettingsToAll({
  characters,
  template,
  overrideGenderAndVoice,
}: ApplyToAllInput): Character[] {
  const now = new Date().toISOString();
  return characters.map((char) => {
    if (char.is_system) {
      return char;
    }
    const nextGender = overrideGenderAndVoice ? template.gender : char.gender;
    const validVoices = getVoicesForGender(nextGender);
    const nextVoice = overrideGenderAndVoice
      ? validVoices.includes(template.voice_name)
        ? template.voice_name
        : validVoices[0]
      : char.voice_name;

    return {
      ...char,
      gender: nextGender,
      grammar_gender: getGrammarGender(nextGender),
      voice_name: nextVoice,
      language_style: template.language_style,
      speaking_speed: template.speaking_speed,
      emotions: [...template.emotions],
      updated_at: now,
    };
  });
}
