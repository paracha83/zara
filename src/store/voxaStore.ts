import { create } from 'zustand';
import {
  applyCharacterSettingsToAll,
  getGrammarGender,
  getVoicesForGender,
} from '../features/characters/voiceCatalog';
import {
  DEFAULT_SKILLS_CATALOG,
  EXTRA_PLUGIN_SKILLS,
} from '../features/skills/catalog';
import {
  ingestMemoryCandidates,
  upsertMemoryList,
  type MemoryCandidate,
} from '../features/memory/brain';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  Character,
  CharacterGender,
  EmotionType,
  GeneratedItem,
  GlobalGender,
  LanguageStyle,
  MemoryItem,
  Message,
  Profile,
  QuizAnswers,
  Reminder,
  Skill,
  UserFile,
  UserSkill,
} from '../types/database';

const STORAGE_KEY = 'voxa_app_state_v1';

const SYSTEM_CHARACTERS: Character[] = [
  {
    id: 'sys-sufi-baba',
    owner_id: null,
    is_system: true,
    name: 'Sufi Baba',
    gender: 'male',
    grammar_gender: 'masculine',
    voice_name: 'Charon',
    look_id: 'straight_hair',
    age: 58,
    vibe: 'Poetic',
    personality:
      'Deep, slow, soulful Qawwali-inspired poetic mentor speaking Urdu/Punjabi-flavoured wisdom.',
    language_style: 'urdu',
    speaking_speed: 0.9,
    emotions: ['calm', 'caring', 'serious'],
    is_active: false,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'sys-meera',
    owner_id: null,
    is_system: true,
    name: 'Meera',
    gender: 'female',
    grammar_gender: 'feminine',
    voice_name: 'Aoede',
    look_id: 'short_bob',
    age: 26,
    vibe: 'Playful',
    personality: 'Playful, fast, warm creative partner who keeps momentum light.',
    language_style: 'mix',
    speaking_speed: 1.1,
    emotions: ['happy', 'excited', 'surprised'],
    is_active: false,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
];

function createDefaultZara(ownerId: string): Character {
  const now = new Date().toISOString();
  return {
    id: 'char-zara-default',
    owner_id: ownerId,
    is_system: false,
    name: 'Zara',
    gender: 'female',
    grammar_gender: 'feminine',
    voice_name: 'Kore',
    look_id: 'wavy_hair',
    age: 24,
    vibe: 'Calm',
    personality:
      'Empathetic, calm late-night companion who speaks naturally in Roman Urdu and English.',
    language_style: 'mix',
    speaking_speed: 1.0,
    emotions: ['khushi', 'hamdardi', 'calm'],
    is_active: true,
    created_at: now,
    updated_at: now,
  };
}

function createInitialProfile(id = 'local-user'): Profile {
  const now = new Date().toISOString();
  return {
    id,
    display_name: '',
    whatsapp_number: '',
    email: '',
    calls_user_by: '',
    quiz_answers: {},
    onboarding_step: 1,
    onboarding_completed: false,
    global_gender: 'auto',
    keep_updated: true,
    music_on: false,
    listening_mode: 'tap',
    noise_filter: true,
    wake_word_enabled: true,
    launch_at_startup: false,
    ui_language: 'mix',
    voice_speed: 1.0,
    volume: 0.8,
    emotion_intensity: 0.75,
    active_character_id: null,
    created_at: now,
    updated_at: now,
  };
}

function createDefaultMemories(userId: string, name = 'Aarav', nickname = 'Dost'): MemoryItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'mem-1',
      user_id: userId,
      character_id: null,
      category: 'profile',
      title: 'Name',
      content: name,
      source: 'user',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'mem-2',
      user_id: userId,
      character_id: null,
      category: 'profile',
      title: 'Nickname',
      content: `${name} (prefers ${nickname})`,
      source: 'user',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'mem-3',
      user_id: userId,
      character_id: null,
      category: 'preference',
      title: 'Preferences',
      content: 'Late-night deep focus, Roman Urdu + English mix',
      source: 'assistant',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'mem-4',
      user_id: userId,
      character_id: null,
      category: 'date',
      title: 'Important Dates',
      content: 'Product launch review — Dec 14',
      source: 'user',
      created_at: now,
      updated_at: now,
    },
  ];
}

function createDefaultUserSkills(userId: string): UserSkill[] {
  return DEFAULT_SKILLS_CATALOG.map((s) => ({
    user_id: userId,
    skill_id: s.id,
    enabled: s.id !== 'files',
    // Keep web_development at version 1 so the Updates review card is showcased
    approved_version: s.id === 'web_development' ? 1 : s.version,
  }));
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

export interface OnboardingDraft {
  displayName: string;
  whatsappCountry: string;
  whatsappNumber: string;
  email: string;
  gender: CharacterGender;
  voiceName: string;
  lookId: 'short_bob' | 'wavy_hair' | 'straight_hair';
  assistantName: string;
  age: number;
  vibe: string;
  callsUserBy: string;
  quizAnswers: QuizAnswers;
}

interface VoxaState {
  isAuthenticated: boolean;
  pendingOtpEmail: string | null;
  profile: Profile;
  draft: OnboardingDraft;
  characters: Character[];
  messages: Message[];
  memories: MemoryItem[];
  skillsCatalog: Skill[];
  userSkills: UserSkill[];
  reminders: Reminder[];
  userFiles: UserFile[];
  generatedItems: GeneratedItem[];
  currentEmotion: EmotionType;
  thinkingMode: boolean;
  brainThought: string;
  toast: ToastMessage | null;

  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  clearToast: () => void;
  setThinkingMode: (enabled: boolean) => void;
  setCurrentEmotion: (emotion: EmotionType) => void;
  setBrainThought: (thought: string) => void;

  updateDraft: (patch: Partial<OnboardingDraft>) => void;
  requestOtp: (input: {
    displayName: string;
    whatsappCountry: string;
    whatsappNumber: string;
    email: string;
  }) => Promise<void>;
  verifyOtpCode: (code: string) => Promise<void>;
  signInDemoAccount: (email?: string) => void;
  loadDemoWorkspace: () => void;
  signOut: () => Promise<void>;

  setOnboardingStep: (step: number) => void;
  confirmAssistantCharacterFromDraft: () => void;
  completeOnboarding: () => void;

  setGlobalGender: (gender: GlobalGender) => void;
  toggleMusic: () => void;
  updateProfileSettings: (patch: Partial<Profile>) => void;

  createCharacter: (input: Partial<Character>) => Character;
  updateCharacter: (id: string, patch: Partial<Character>) => void;
  deleteCharacter: (id: string) => boolean;
  duplicateCharacter: (id: string) => Character | null;
  setActiveCharacter: (id: string) => void;
  applyToAll: (
    templateId: string,
    overrideGenderAndVoice: boolean
  ) => number;

  addMemory: (input: {
    category: MemoryItem['category'];
    title?: string;
    content: string;
    source?: 'user' | 'assistant';
    characterId?: string | null;
  }) => { savedItem: MemoryItem | null; action: 'created' | 'updated' | 'skipped' };
  ingestBrainMemories: (candidates: Array<Partial<MemoryCandidate>>) => MemoryItem[];
  updateMemory: (id: string, content: string, title?: string) => void;
  deleteMemory: (id: string) => void;
  clearAllMemories: () => void;

  toggleSkill: (skillId: string) => void;
  approveAllSkillUpdates: () => void;
  addCatalogSkill: (skill: Skill) => void;

  addMessage: (msg: Omit<Message, 'id' | 'created_at' | 'user_id' | 'conversation_id'>) => void;
  clearMessages: () => void;

  addReminder: (text: string, remindAt?: string) => void;
  toggleReminder: (id: string) => void;
  addUserFile: (file: Omit<UserFile, 'id' | 'user_id' | 'created_at'>) => void;
  addGeneratedItem: (item: Omit<GeneratedItem, 'id' | 'user_id' | 'created_at'>) => void;

  exportUserData: () => string;
  deleteAccount: () => void;
}

function loadPersistedState(): Partial<VoxaState> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<VoxaState>;
  } catch {
    return null;
  }
}

function persistState(state: VoxaState) {
  try {
    const snapshot = {
      isAuthenticated: state.isAuthenticated,
      profile: state.profile,
      draft: state.draft,
      characters: state.characters,
      messages: state.messages,
      memories: state.memories,
      skillsCatalog: state.skillsCatalog,
      userSkills: state.userSkills,
      reminders: state.reminders,
      userFiles: state.userFiles,
      generatedItems: state.generatedItems,
      currentEmotion: state.currentEmotion,
      thinkingMode: state.thinkingMode,
      brainThought: state.brainThought,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage quota errors
  }
}

const persisted = typeof window !== 'undefined' ? loadPersistedState() : null;
const initialUserId = persisted?.profile?.id || 'local-user';

const initialDraft: OnboardingDraft = persisted?.draft ?? {
  displayName: '',
  whatsappCountry: 'PK +92',
  whatsappNumber: '',
  email: '',
  gender: 'female',
  voiceName: 'Kore',
  lookId: 'wavy_hair',
  assistantName: 'ZARA',
  age: 24,
  vibe: 'Calm',
  callsUserBy: '',
  quizAnswers: {},
};

const defaultSeedMessages: Message[] = [
  {
    id: 'msg-seed-1',
    conversation_id: 'conv-1',
    user_id: initialUserId,
    character_id: 'char-zara-default',
    speaker_name: 'Zara',
    role: 'assistant',
    content:
      'Assalam-o-Alaikum! Main ready hoon. Aaj kis cheez par baat karni hai — coding, design, ya bas halka phulka waqt guzarna hai?',
    emotion: 'calm',
    created_at: new Date().toISOString(),
  },
];

export const useVoxaStore = create<VoxaState>((set, get) => ({
  isAuthenticated: persisted?.isAuthenticated ?? false,
  pendingOtpEmail: null,
  profile: persisted?.profile ?? createInitialProfile(initialUserId),
  draft: initialDraft,
  characters: persisted?.characters ?? [...SYSTEM_CHARACTERS],
  messages: persisted?.messages ?? defaultSeedMessages,
  memories: persisted?.memories ?? createDefaultMemories(initialUserId),
  skillsCatalog: persisted?.skillsCatalog ?? [
    ...DEFAULT_SKILLS_CATALOG,
    ...EXTRA_PLUGIN_SKILLS.filter(() => false),
  ],
  userSkills: persisted?.userSkills ?? createDefaultUserSkills(initialUserId),
  reminders: persisted?.reminders ?? [
    {
      id: 'rem-1',
      user_id: initialUserId,
      text: 'Review VOXA final prototype checklist',
      remind_at: new Date(Date.now() + 3600_000).toISOString(),
      done: false,
      created_at: new Date().toISOString(),
    },
  ],
  userFiles: persisted?.userFiles ?? [],
  generatedItems: persisted?.generatedItems ?? [],
  currentEmotion: persisted?.currentEmotion ?? 'calm',
  thinkingMode: persisted?.thinkingMode ?? false,
  brainThought: persisted?.brainThought ?? '',
  toast: null,

  showToast: (text, tone = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    set({ toast: { id, text, tone } });
    setTimeout(() => {
      if (get().toast?.id === id) {
        set({ toast: null });
      }
    }, 3400);
  },

  clearToast: () => set({ toast: null }),

  setThinkingMode: (enabled) => {
    set({ thinkingMode: enabled });
    persistState(get());
  },

  setCurrentEmotion: (emotion) => {
    set({ currentEmotion: emotion });
    persistState(get());
  },

  setBrainThought: (thought) => {
    const clean = thought.trim();
    if (!clean) return;
    set({ brainThought: clean });
    persistState(get());
  },

  updateDraft: (patch) => {
    set((s) => ({ draft: { ...s.draft, ...patch } }));
    persistState(get());
  },

  requestOtp: async ({ displayName, whatsappCountry, whatsappNumber, email }) => {
    const normalizedPhone = `${whatsappCountry} ${whatsappNumber}`.trim();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          data: {
            display_name: displayName.trim(),
            whatsapp_number: normalizedPhone,
          },
        },
      });
      if (error) throw new Error(error.message);
    }

    set((s) => ({
      pendingOtpEmail: email.trim(),
      draft: {
        ...s.draft,
        displayName: displayName.trim(),
        whatsappCountry,
        whatsappNumber: whatsappNumber.trim(),
        email: email.trim(),
        callsUserBy: s.draft.callsUserBy || displayName.trim(),
      },
      profile: {
        ...s.profile,
        display_name: displayName.trim(),
        whatsapp_number: normalizedPhone,
        email: email.trim(),
      },
    }));
    persistState(get());
  },

  verifyOtpCode: async (code) => {
    const email = get().pendingOtpEmail || get().draft.email;
    const cleanCode = code.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      throw new Error('Please enter the 6-digit verification code.');
    }

    let userId = get().profile.id;
    if (isSupabaseConfigured && supabase && email) {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: cleanCode,
        type: 'email',
      });
      if (error) throw new Error(error.message);
      if (data.user?.id) {
        userId = data.user.id;
      }
    }

    set((s) => ({
      isAuthenticated: true,
      pendingOtpEmail: null,
      profile: {
        ...s.profile,
        id: userId,
        display_name: s.draft.displayName || s.profile.display_name || 'Aarav',
        whatsapp_number:
          `${s.draft.whatsappCountry} ${s.draft.whatsappNumber}`.trim() ||
          s.profile.whatsapp_number,
        email: email || s.profile.email,
        onboarding_step: Math.max(s.profile.onboarding_step, 3),
        updated_at: new Date().toISOString(),
      },
    }));
    persistState(get());
  },

  signInDemoAccount: (email) => {
    const state = get();
    const userId = state.profile.id || 'local-user';
    const hasOwned = state.characters.some((c) => !c.is_system);
    const chars = hasOwned
      ? state.characters
      : [createDefaultZara(userId), ...SYSTEM_CHARACTERS];
    const activeChar = chars.find((c) => c.is_active) || chars[0];

    set((s) => ({
      isAuthenticated: true,
      characters: chars,
      profile: {
        ...s.profile,
        id: userId,
        display_name: s.profile.display_name || 'Aarav',
        whatsapp_number: s.profile.whatsapp_number || 'PK +92 300 4128950',
        email: email || s.profile.email || 'aarav@voxa.ai',
        calls_user_by: s.profile.calls_user_by || 'Dost',
        onboarding_completed: true,
        onboarding_step: 9,
        active_character_id: activeChar?.id ?? null,
      },
    }));
    persistState(get());
  },

  loadDemoWorkspace: () => {
    const state = get();
    if (state.profile.onboarding_completed && state.characters.some((c) => !c.is_system)) {
      if (!state.isAuthenticated) {
        set({ isAuthenticated: true });
        persistState(get());
      }
      return;
    }
    const userId = 'local-user';
    const zara = createDefaultZara(userId);
    set({
      isAuthenticated: true,
      profile: {
        ...createInitialProfile(userId),
        display_name: 'Aarav',
        whatsapp_number: 'PK +92 300 4128950',
        email: 'aarav@voxa.ai',
        calls_user_by: 'Dost',
        quiz_answers: {
          q1: 'Late at night',
          q2: 'Sometimes',
          q3: 'Someone to listen',
        },
        onboarding_step: 9,
        onboarding_completed: true,
        active_character_id: zara.id,
      },
      characters: [zara, ...SYSTEM_CHARACTERS],
      memories: createDefaultMemories(userId, 'Aarav Khan', 'Dost'),
      userSkills: createDefaultUserSkills(userId),
      messages: defaultSeedMessages,
    });
    persistState(get());
  },

  signOut: async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    set({ isAuthenticated: false });
    persistState(get());
  },

  setOnboardingStep: (step) => {
    set((s) => ({
      profile: {
        ...s.profile,
        onboarding_step: step,
        updated_at: new Date().toISOString(),
      },
    }));
    persistState(get());
  },

  confirmAssistantCharacterFromDraft: () => {
    const s = get();
    const userId = s.profile.id || 'local-user';
    const cleanName = s.draft.assistantName.trim() || 'Zara';
    const formattedName =
      cleanName.charAt(0).toUpperCase() + cleanName.slice(1).toLowerCase();

    const existingOwned = s.characters.find((c) => !c.is_system);
    const now = new Date().toISOString();
    let updatedCharacters: Character[];
    let activeId: string;

    if (existingOwned) {
      activeId = existingOwned.id;
      updatedCharacters = s.characters.map((c) =>
        c.id === existingOwned.id
          ? {
              ...c,
              name: formattedName,
              gender: s.draft.gender,
              grammar_gender: getGrammarGender(s.draft.gender),
              voice_name: s.draft.voiceName,
              look_id: s.draft.lookId,
              age: Math.max(18, s.draft.age),
              vibe: s.draft.vibe,
              is_active: true,
              updated_at: now,
            }
          : { ...c, is_active: false }
      );
    } else {
      const newChar: Character = {
        id: `char-${Date.now()}`,
        owner_id: userId,
        is_system: false,
        name: formattedName,
        gender: s.draft.gender,
        grammar_gender: getGrammarGender(s.draft.gender),
        voice_name: s.draft.voiceName,
        look_id: s.draft.lookId,
        age: Math.max(18, s.draft.age),
        vibe: s.draft.vibe,
        personality: `${s.draft.vibe} voice companion speaking naturally in Urdu, Hindi, and English.`,
        language_style: 'mix',
        speaking_speed: 1.0,
        emotions: ['khushi', 'hamdardi', 'calm'],
        is_active: true,
        created_at: now,
        updated_at: now,
      };
      activeId = newChar.id;
      updatedCharacters = [newChar, ...s.characters.map((c) => ({ ...c, is_active: false }))];
    }

    set({
      characters: updatedCharacters,
      profile: {
        ...s.profile,
        active_character_id: activeId,
        calls_user_by: s.draft.callsUserBy || s.profile.display_name || 'Dost',
        updated_at: now,
      },
    });
    persistState(get());
  },

  completeOnboarding: () => {
    const s = get();
    const userId = s.profile.id || 'local-user';
    const userName = s.profile.display_name || s.draft.displayName || 'Aarav';
    const nickname = s.draft.callsUserBy || s.profile.calls_user_by || userName;
    const memories = createDefaultMemories(userId, userName, nickname);
    const activeChar = s.characters.find((c) => c.is_active) || s.characters[0];

    set({
      memories,
      profile: {
        ...s.profile,
        calls_user_by: nickname,
        quiz_answers: s.draft.quizAnswers,
        onboarding_step: 9,
        onboarding_completed: true,
        active_character_id: activeChar?.id ?? s.profile.active_character_id,
        updated_at: new Date().toISOString(),
      },
      messages: [
        {
          id: `msg-welcome-${Date.now()}`,
          conversation_id: 'conv-1',
          user_id: userId,
          character_id: activeChar?.id ?? null,
          speaker_name: activeChar?.name ?? 'Zara',
          role: 'assistant',
          content: `Hey ${nickname}! Main ${activeChar?.name ?? 'Zara'} hoon — ab hum dono jab chahein baat kar sakte hain.`,
          emotion: 'happy',
          created_at: new Date().toISOString(),
        },
      ],
    });
    persistState(get());
  },

  setGlobalGender: (global_gender) => {
    set((s) => ({
      profile: {
        ...s.profile,
        global_gender,
        updated_at: new Date().toISOString(),
      },
    }));
    persistState(get());
  },

  toggleMusic: () => {
    set((s) => ({
      profile: {
        ...s.profile,
        music_on: !s.profile.music_on,
        updated_at: new Date().toISOString(),
      },
    }));
    persistState(get());
  },

  updateProfileSettings: (patch) => {
    set((s) => ({
      profile: {
        ...s.profile,
        ...patch,
        updated_at: new Date().toISOString(),
      },
    }));
    persistState(get());
  },

  createCharacter: (input) => {
    const s = get();
    const now = new Date().toISOString();
    const gender: CharacterGender = input.gender === 'male' ? 'male' : 'female';
    const validVoices = getVoicesForGender(gender);
    const voiceName =
      input.voice_name && validVoices.includes(input.voice_name)
        ? input.voice_name
        : validVoices[0];

    const newChar: Character = {
      id: `char-${Date.now()}`,
      owner_id: s.profile.id || 'local-user',
      is_system: false,
      name: input.name?.trim() || 'Nova',
      gender,
      grammar_gender: getGrammarGender(gender),
      voice_name: voiceName,
      look_id: input.look_id || 'wavy_hair',
      age: Math.max(18, input.age ?? 25),
      vibe: input.vibe || 'Calm',
      personality:
        input.personality || 'Thoughtful, expressive holographic AI companion.',
      language_style: input.language_style || 'mix',
      speaking_speed: input.speaking_speed ?? 1.0,
      emotions: input.emotions ?? ['khushi', 'hamdardi'],
      is_active: false,
      created_at: now,
      updated_at: now,
    };

    set({ characters: [newChar, ...s.characters] });
    persistState(get());
    return newChar;
  },

  updateCharacter: (id, patch) => {
    const now = new Date().toISOString();
    set((s) => ({
      characters: s.characters.map((c) => {
        if (c.id !== id || c.is_system) return c;
        const nextGender = patch.gender ?? c.gender;
        const voices = getVoicesForGender(nextGender);
        const nextVoice =
          patch.voice_name && voices.includes(patch.voice_name)
            ? patch.voice_name
            : voices.includes(c.voice_name)
              ? c.voice_name
              : voices[0];
        return {
          ...c,
          ...patch,
          gender: nextGender,
          grammar_gender: getGrammarGender(nextGender),
          voice_name: nextVoice,
          age: Math.max(18, patch.age ?? c.age),
          updated_at: now,
        };
      }),
    }));
    persistState(get());
  },

  deleteCharacter: (id) => {
    const s = get();
    const target = s.characters.find((c) => c.id === id);
    if (!target || target.is_system) return false;
    const ownedCount = s.characters.filter((c) => !c.is_system).length;
    if (ownedCount <= 1) return false;

    const remaining = s.characters.filter((c) => c.id !== id);
    let nextActiveId = s.profile.active_character_id;
    if (target.is_active) {
      const next = remaining.find((c) => !c.is_system) || remaining[0];
      nextActiveId = next?.id ?? null;
      if (next) {
        remaining.forEach((c) => {
          c.is_active = c.id === next.id;
        });
      }
    }
    set({
      characters: remaining,
      profile: { ...s.profile, active_character_id: nextActiveId },
    });
    persistState(get());
    return true;
  },

  duplicateCharacter: (id) => {
    const s = get();
    const source = s.characters.find((c) => c.id === id);
    if (!source) return null;
    const now = new Date().toISOString();
    const copy: Character = {
      ...source,
      id: `char-${Date.now()}`,
      owner_id: s.profile.id || 'local-user',
      is_system: false,
      is_active: false,
      name: `${source.name} (Copy)`,
      created_at: now,
      updated_at: now,
    };
    set({ characters: [copy, ...s.characters] });
    persistState(get());
    return copy;
  },

  setActiveCharacter: (id) => {
    set((s) => ({
      characters: s.characters.map((c) => ({ ...c, is_active: c.id === id })),
      profile: {
        ...s.profile,
        active_character_id: id,
        updated_at: new Date().toISOString(),
      },
    }));
    persistState(get());
  },

  applyToAll: (templateId, overrideGenderAndVoice) => {
    const s = get();
    const template = s.characters.find((c) => c.id === templateId);
    if (!template) return 0;

    const nextChars = applyCharacterSettingsToAll({
      characters: s.characters,
      template,
      overrideGenderAndVoice,
    });
    const updatedCount = nextChars.filter((c) => !c.is_system).length;
    set({ characters: nextChars });
    persistState(get());
    return updatedCount;
  },

  addMemory: ({ category, title, content, source = 'user', characterId = null }) => {
    const userId = get().profile.id || 'local-user';
    const result = upsertMemoryList(
      get().memories,
      { category, title, content, source, characterId },
      userId
    );
    if (result.action !== 'skipped') {
      set({ memories: result.memories });
      persistState(get());
    }
    return { savedItem: result.savedItem, action: result.action };
  },

  ingestBrainMemories: (candidates) => {
    if (!candidates || candidates.length === 0) return [];
    const userId = get().profile.id || 'local-user';
    const { memories, changedItems } = ingestMemoryCandidates(
      get().memories,
      candidates,
      userId
    );
    if (changedItems.length > 0) {
      set({ memories });
      persistState(get());
    }
    return changedItems;
  },

  updateMemory: (id, content, title) => {
    const now = new Date().toISOString();
    set((s) => ({
      memories: s.memories.map((m) =>
        m.id === id
          ? { ...m, content: content.trim(), title: title ?? m.title, updated_at: now }
          : m
      ),
    }));
    persistState(get());
  },

  deleteMemory: (id) => {
    set((s) => ({ memories: s.memories.filter((m) => m.id !== id) }));
    persistState(get());
  },

  clearAllMemories: () => {
    set({ memories: [], brainThought: '' });
    persistState(get());
  },

  toggleSkill: (skillId) => {
    const s = get();
    const exists = s.userSkills.some((u) => u.skill_id === skillId);
    const userSkills = exists
      ? s.userSkills.map((u) =>
          u.skill_id === skillId ? { ...u, enabled: !u.enabled } : u
        )
      : [
          ...s.userSkills,
          {
            user_id: s.profile.id || 'local-user',
            skill_id: skillId,
            enabled: true,
            approved_version: 1,
          },
        ];
    set({ userSkills });
    persistState(get());
  },

  approveAllSkillUpdates: () => {
    const s = get();
    const versionMap = new Map(s.skillsCatalog.map((k) => [k.id, k.version]));
    set({
      userSkills: s.userSkills.map((u) => ({
        ...u,
        approved_version: versionMap.get(u.skill_id) ?? u.approved_version,
      })),
    });
    persistState(get());
  },

  addCatalogSkill: (skill) => {
    const s = get();
    const inCatalog = s.skillsCatalog.some((k) => k.id === skill.id);
    const skillsCatalog = inCatalog ? s.skillsCatalog : [...s.skillsCatalog, skill];
    const hasUserSkill = s.userSkills.some((u) => u.skill_id === skill.id);
    const userSkills = hasUserSkill
      ? s.userSkills.map((u) =>
          u.skill_id === skill.id ? { ...u, enabled: true } : u
        )
      : [
          ...s.userSkills,
          {
            user_id: s.profile.id || 'local-user',
            skill_id: skill.id,
            enabled: true,
            approved_version: skill.version,
          },
        ];
    set({ skillsCatalog, userSkills });
    persistState(get());
  },

  addMessage: (msg) => {
    const s = get();
    const newMsg: Message = {
      ...msg,
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      user_id: s.profile.id || 'local-user',
      conversation_id: 'conv-1',
      created_at: new Date().toISOString(),
    };
    set({ messages: [...s.messages, newMsg] });
    persistState(get());
  },

  clearMessages: () => {
    set({ messages: [] });
    persistState(get());
  },

  addReminder: (text, remindAt) => {
    const item: Reminder = {
      id: `rem-${Date.now()}`,
      user_id: get().profile.id || 'local-user',
      text,
      remind_at: remindAt || new Date(Date.now() + 3600_000).toISOString(),
      done: false,
      created_at: new Date().toISOString(),
    };
    set((s) => ({ reminders: [item, ...s.reminders] }));
    persistState(get());
  },

  toggleReminder: (id) => {
    set((s) => ({
      reminders: s.reminders.map((r) =>
        r.id === id ? { ...r, done: !r.done } : r
      ),
    }));
    persistState(get());
  },

  addUserFile: (file) => {
    const item: UserFile = {
      ...file,
      id: `file-${Date.now()}`,
      user_id: get().profile.id || 'local-user',
      created_at: new Date().toISOString(),
    };
    set((s) => ({ userFiles: [item, ...s.userFiles] }));
    persistState(get());
  },

  addGeneratedItem: (item) => {
    const created: GeneratedItem = {
      ...item,
      id: `gen-${Date.now()}`,
      user_id: get().profile.id || 'local-user',
      created_at: new Date().toISOString(),
    };
    set((s) => ({ generatedItems: [created, ...s.generatedItems] }));
    persistState(get());
  },

  exportUserData: () => {
    const s = get();
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        profile: s.profile,
        characters: s.characters.filter((c) => !c.is_system),
        memories: s.memories,
        messages: s.messages,
        reminders: s.reminders,
        generatedItems: s.generatedItems,
      },
      null,
      2
    );
  },

  deleteAccount: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({
      isAuthenticated: false,
      pendingOtpEmail: null,
      profile: createInitialProfile('local-user'),
      characters: [...SYSTEM_CHARACTERS],
      messages: [],
      memories: [],
      brainThought: '',
      reminders: [],
      userFiles: [],
      generatedItems: [],
    });
  },
}));
