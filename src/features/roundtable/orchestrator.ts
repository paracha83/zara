import type { Character, EmotionType } from '../../types/database';

export interface RoundTableTurn {
  speaker_character_id: string;
  speaker_name: string;
  text: string;
  emotion: EmotionType;
}

export function getNextRoundTableSpeaker(
  participants: Character[],
  lastSpeakerId: string | null,
  manualCharacterId?: string | null
): Character | null {
  if (participants.length === 0) return null;
  if (manualCharacterId) {
    const manual = participants.find((c) => c.id === manualCharacterId);
    if (manual) return manual;
  }
  if (!lastSpeakerId) return participants[0];
  const idx = participants.findIndex((c) => c.id === lastSpeakerId);
  if (idx === -1) return participants[0];
  return participants[(idx + 1) % participants.length];
}

export function getSpeakerColorClass(index: number): string {
  const colors = ['text-primary', 'text-accent-skills', 'text-accent-character', 'text-accent-teal'];
  return colors[index % colors.length];
}
