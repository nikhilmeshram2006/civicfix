import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const isValidEnvValue = (val, placeholderPrefix) =>
  Boolean(val && typeof val === 'string' && val.trim().length > 0 && !val.includes(placeholderPrefix));

export const isSupabaseConfigured =
  isValidEnvValue(supabaseUrl, 'your_project') &&
  isValidEnvValue(supabaseUrl, 'your-project-ref') &&
  isValidEnvValue(supabaseKey, 'your_publishable') &&
  isValidEnvValue(supabaseKey, 'your-supabase-publishable');

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;
