// ============================================================================
// SPORTXTREME EVENTS — Application Execution Mode Configuration
// ============================================================================

export type AppMode = 'demo' | 'live';

const modeEnv = import.meta.env.VITE_APP_MODE;
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = (): boolean => {
  return Boolean(
    supabaseUrl &&
    supabaseKey &&
    supabaseUrl.startsWith('http') &&
    !supabaseUrl.includes('your-project-id') &&
    supabaseKey.length > 10
  );
};

export const getAppMode = (): AppMode => {
  // If explicitly requested 'live' and Supabase is configured, use live
  if (modeEnv === 'live' && isSupabaseConfigured()) {
    return 'live';
  }
  // Otherwise default to safe, self-contained demo mode
  return 'demo';
};

export const isLiveMode = (): boolean => getAppMode() === 'live';
export const isDemoMode = (): boolean => getAppMode() === 'demo';
