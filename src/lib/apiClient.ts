import { supabase } from './supabase';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }
  return headers;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface AiTextResponse {
  text: string;
  spokenText?: string;
  emotion?: string;
  memoryToSave?: string | null;
  sources?: Array<{ title: string; uri: string }>;
  modelUsed?: string;
}

export async function callAiText(payload: {
  mode?: 'chat' | 'code_gen' | 'roundtable';
  prompt: string;
  systemInstruction?: string;
  history?: Array<{ role: string; content: string }>;
  thinkingMode?: boolean;
  useWebSearch?: boolean;
  participants?: Array<{
    id: string;
    name: string;
    vibe: string;
    personality: string;
    language_style: string;
  }>;
}): Promise<AiTextResponse> {
  return postJson<AiTextResponse>('/api/ai-text', payload);
}

export async function callAiCodeGen(prompt: string): Promise<{
  title: string;
  html: string;
  summary: string;
}> {
  return postJson('/api/ai-text', { mode: 'code_gen', prompt });
}

export async function callAiRoundTable(payload: {
  prompt: string;
  systemInstruction?: string;
  thinkingMode?: boolean;
  participants: Array<{
    id: string;
    name: string;
    vibe: string;
    personality: string;
    language_style: string;
  }>;
}): Promise<{ speaker_character_id: string; text: string; spokenText?: string; emotion: string }> {
  return postJson('/api/ai-text', { mode: 'roundtable', ...payload });
}

export async function callAiTts(payload: {
  text: string;
  voiceName: string;
  style?: string;
  languageStyle?: string;
  speakingSpeed?: number;
}): Promise<{ audioBase64: string; mimeType: string }> {
  return postJson('/api/ai-tts', payload);
}

export async function callAiImage(payload: {
  prompt: string;
  style?: string;
  aspectRatio?: '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
}): Promise<{ imageDataUrl: string; caption?: string }> {
  return postJson('/api/ai-image', payload);
}

export async function getLiveTokenConfig(): Promise<{
  mode: string;
  wsPath: string;
  model: string;
}> {
  return postJson('/api/live-token', {});
}
