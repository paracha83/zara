import type { Env } from './_auth';

export async function incrementUsageCounter(
  _env: Env,
  _authHeader: string | null,
  _kind: 'voice_seconds' | 'text_calls' | 'images' | 'tts_calls' | 'code_gen',
  _amount = 1
): Promise<{ allowed: boolean }> {
  // TODO: Wire Supabase RPC increment_usage(p_kind, p_amount) once Supabase project is provisioned.
  return { allowed: true };
}
