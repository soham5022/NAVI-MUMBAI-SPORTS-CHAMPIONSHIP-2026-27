// ============================================================================
// SPORTXTREME EVENTS — Centralized Supabase Client (Public Key Only)
// Never embeds DB passwords or service_role keys; never silently falls back in Live Mode
// ============================================================================

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getLiveModeConfigError, isLiveMode, isSupabaseConfigured } from '../config/app-mode';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

let client: SupabaseClient | null = null;
let initErrorMessage: string | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  if (client) return client;

  const configError = getLiveModeConfigError();
  if (configError) {
    initErrorMessage = configError;
    return null;
  }

  if (isSupabaseConfigured()) {
    try {
      client = createClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
        realtime: {
          params: {
            eventsPerSecond: 10,
          },
        },
      });
      initErrorMessage = null;
      return client;
    } catch (err: any) {
      initErrorMessage = err?.message || 'Supabase client initialization error.';
      console.error('[SPORTXTREME] Supabase client initialization failed:', initErrorMessage);
      return null;
    }
  }

  return null;
};

/**
 * Strict getter for Live Mode operations — throws explicit error instead of silent fallback
 */
export const requireSupabaseClient = (): SupabaseClient => {
  if (!isLiveMode()) {
    throw new Error('MODE_ERROR: Supabase client requested while VITE_APP_MODE is not set to live.');
  }
  const instance = getSupabaseClient();
  if (!instance) {
    throw new Error(
      initErrorMessage ||
        'CONFIGURATION_ERROR: Supabase client is unavailable in Live Mode. Verify VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.'
    );
  }
  return instance;
};

/**
 * Creates an isolated client instance (e.g., for dual-client integration tests)
 */
export const createIsolatedSupabaseClient = (
  url: string,
  publishableOrAnonKey: string
): SupabaseClient => {
  return createClient(url, publishableOrAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
};

export const supabase = getSupabaseClient();
