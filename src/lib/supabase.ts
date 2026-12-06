// ============================================================================
// SPORTXTREME EVENTS — Centralized Supabase Client
// ============================================================================

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '../config/app-mode';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

let client: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  if (client) return client;

  if (isSupabaseConfigured()) {
    try {
      client = createClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
        realtime: {
          params: {
            eventsPerSecond: 10,
          },
        },
      });
      return client;
    } catch (err) {
      console.warn('[SPORTXTREME] Supabase client initialization error, falling back to local engine:', err);
      return null;
    }
  }

  return null;
};

export const supabase = getSupabaseClient();
