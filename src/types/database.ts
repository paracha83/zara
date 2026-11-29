export type GlobalGender = 'male' | 'female' | 'auto';
export type CharacterGender = 'male' | 'female';
export type GrammarGender = 'masculine' | 'feminine';
export type LanguageStyle = 'urdu' | 'hindi' | 'english' | 'mix';
export type ListeningMode = 'tap' | 'push_to_talk';
export type EmotionType =
  | 'calm'
  | 'happy'
  | 'excited'
  | 'sad'
  | 'caring'
  | 'surprised'
  | 'serious';

export interface QuizAnswers {
  q1?: string;
  q2?: string;
  q3?: string;
}

export interface Profile {
  id: string;
  display_name: string;
  whatsapp_number: string;
  email?: string;
  calls_user_by: string;
  quiz_answers: QuizAnswers;
  onboarding_step: number;
  onboarding_completed: boolean;
  global_gender: GlobalGender;
  keep_updated: boolean;
  music_on: boolean;
  listening_mode: ListeningMode;
  noise_filter: boolean;
  wake_word_enabled?: boolean;
  launch_at_startup?: boolean;
  ui_language: LanguageStyle;
  voice_speed: number;
  volume: number;
  emotion_intensity: number;
  active_character_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Character {
  id: string;
  owner_id: string | null;
  is_system: boolean;
  name: string;
  gender: CharacterGender;
  grammar_gender: GrammarGender;
  voice_name: string;
  look_id: 'short_bob' | 'wavy_hair' | 'straight_hair';
  age: number;
  vibe: string;
  personality: string;
  language_style: LanguageStyle;
  speaking_speed: number;
  emotions: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  character_id: string | null;
  mode: 'single' | 'roundtable';
  title: string;
  started_at: string;
  ended_at: string | null;
}

export interface Message {
  id: string;
  conversation_id: string;
  user_id: string;
  character_id: string | null;
  speaker_name?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  emotion: EmotionType | null;
  sources?: Array<{ title: string; uri: string }>;
  created_at: string;
}

export interface MemoryItem {
  id: string;
  user_id: string;
  character_id: string | null;
  category: 'profile' | 'preference' | 'date' | 'note';
  title?: string;
  content: string;
  source: 'user' | 'assistant';
  created_at: string;
  updated_at: string;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  icon: string;
  version: number;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserSkill {
  user_id: string;
  skill_id: string;
  enabled: boolean;
  approved_version: number;
}

export interface Reminder {
  id: string;
  user_id: string;
  text: string;
  remind_at: string;
  done: boolean;
  created_at: string;
}

export interface UserFile {
  id: string;
  user_id: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  text_preview?: string;
  created_at: string;
}

export interface GeneratedItem {
  id: string;
  user_id: string;
  conversation_id: string | null;
  kind: 'code' | 'image';
  title: string;
  content: string | null;
  storage_path: string | null;
  created_at: string;
}

export interface AppConfigVoices {
  female: string[];
  male: string[];
}
