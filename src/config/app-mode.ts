// ============================================================================
// SPORTXTREME EVENTS — Application Execution Mode Configuration
// Explicit 'demo' | 'live' switch — ZERO silent fallback when 'live' fails
// ============================================================================

export type AppMode = 'demo' | 'live';

export interface ModeEnvInput {
  VITE_APP_MODE?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  VITE_ENABLE_DEMO_TOOLS?: string;
  DEV?: boolean;
  MODE?: string;
}

const getRawEnv = (): ModeEnvInput => ({
  VITE_APP_MODE: import.meta.env.VITE_APP_MODE,
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  VITE_ENABLE_DEMO_TOOLS: import.meta.env.VITE_ENABLE_DEMO_TOOLS,
  DEV: import.meta.env.DEV,
  MODE: import.meta.env.MODE,
});

export const DEFAULT_CHAMPIONSHIP_ID =
  import.meta.env.VITE_CHAMPIONSHIP_ID || 'c1000000-0000-0000-0000-000000000001';

export const isSupabaseConfiguredIn = (env: ModeEnvInput): boolean => {
  const supabaseUrl = (env.VITE_SUPABASE_URL || '').trim();
  const supabaseKey = (env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
  return Boolean(
    supabaseUrl &&
    supabaseKey &&
    supabaseUrl.startsWith('http') &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseKey.includes('your_public_anon_key') &&
    supabaseKey.length > 10
  );
};

export const isSupabaseConfigured = (): boolean => isSupabaseConfiguredIn(getRawEnv());

/**
 * Resolves explicit mode WITHOUT silently degrading 'live' to 'demo' on missing/bad config.
 */
export const resolveAppMode = (env: ModeEnvInput): AppMode => {
  return (env.VITE_APP_MODE || '').trim().toLowerCase() === 'live' ? 'live' : 'demo';
};

export const getAppMode = (): AppMode => resolveAppMode(getRawEnv());

export const isLiveMode = (): boolean => getAppMode() === 'live';
export const isDemoMode = (): boolean => getAppMode() === 'demo';

/**
 * Returns non-null configuration error when Live Mode is requested without valid Supabase credentials.
 */
export const getLiveModeConfigError = (env: ModeEnvInput = getRawEnv()): string | null => {
  if (resolveAppMode(env) !== 'live') return null;
  if (!isSupabaseConfiguredIn(env)) {
    return 'LIVE MODE CONFIGURATION ERROR: VITE_APP_MODE=live is set, but valid VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY are missing. Silent fallback to Demo Mode is disabled.';
  }
  return null;
};

/**
 * Restricts unauthenticated Demo Controller & one-click Demo Admin/Umpire login helpers
 * to local dev/test environments or explicit VITE_ENABLE_DEMO_TOOLS=true opt-in.
 */
export const isDemoToolsAllowed = (env: ModeEnvInput = getRawEnv()): boolean => {
  if (resolveAppMode(env) === 'live') return false;
  return Boolean(env.DEV || env.MODE === 'test' || env.VITE_ENABLE_DEMO_TOOLS === 'true');
};
