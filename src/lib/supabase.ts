import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { ENV, isSupabaseConfigured } from './env';

let client: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  client = createClient(ENV.SUPABASE_URL, ENV.SUPABASE_ANON_KEY);
}

export const supabase = client;
export { isSupabaseConfigured };

export function getSupabaseClient(): SupabaseClient {
  if (!client) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.'
    );
  }
  return client;
}
