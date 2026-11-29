import type { EmotionType } from '../../types/database';

export interface EmotionMeta {
  id: EmotionType;
  label: string;
  dotClass: string;
  chipClass: string;
  glowColor: string;
}

export const EMOTION_LIST: EmotionMeta[] = [
  {
    id: 'calm',
    label: 'Calm',
    dotClass: 'bg-accent-teal',
    chipClass: 'border-accent-teal/50 text-accent-teal',
    glowColor: 'rgba(94, 234, 212, 0.35)',
  },
  {
    id: 'happy',
    label: 'Happy',
    dotClass: 'bg-primary',
    chipClass: 'border-primary/60 text-primary',
    glowColor: 'rgba(63, 208, 224, 0.45)',
  },
  {
    id: 'excited',
    label: 'Excited',
    dotClass: 'bg-accent-skills',
    chipClass: 'border-accent-skills/60 text-accent-skills',
    glowColor: 'rgba(52, 211, 153, 0.45)',
  },
  {
    id: 'caring',
    label: 'Caring',
    dotClass: 'bg-primary',
    chipClass: 'border-primary/50 text-on-primary-container',
    glowColor: 'rgba(63, 208, 224, 0.35)',
  },
  {
    id: 'sad',
    label: 'Sad',
    dotClass: 'bg-accent-settings',
    chipClass: 'border-accent-settings/50 text-accent-settings',
    glowColor: 'rgba(203, 213, 225, 0.25)',
  },
  {
    id: 'surprised',
    label: 'Surprised',
    dotClass: 'bg-accent-teal',
    chipClass: 'border-outline text-primary',
    glowColor: 'rgba(94, 234, 212, 0.5)',
  },
  {
    id: 'serious',
    label: 'Serious',
    dotClass: 'bg-accent-character',
    chipClass: 'border-accent-character/60 text-accent-character',
    glowColor: 'rgba(248, 113, 113, 0.3)',
  },
];

export function getEmotionMeta(emotion: string | null | undefined): EmotionMeta {
  const found = EMOTION_LIST.find((e) => e.id === emotion);
  return found ?? EMOTION_LIST[0];
}
