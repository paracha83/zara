export const ENV = {
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL ?? '',
  SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '',
} as const;

export const isSupabaseConfigured =
  Boolean(ENV.SUPABASE_URL.trim()) && Boolean(ENV.SUPABASE_ANON_KEY.trim());
