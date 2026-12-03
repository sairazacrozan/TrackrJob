import { createClient } from '@supabase/supabase-js';

// Public fallback anon credentials (used only if VITE_* env vars are not injected at build time)
const FALLBACK_SUPABASE_URL = 'https://yrtrlxsdtcivgcmrbtnj.supabase.co';
const FALLBACK_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlydHJseHNkdGNpdmdjbXJidG5qIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk4ODAxMjcsImV4cCI6MjEwNTQ1NjEyN30.Kfyo_DZYLm94lbUwLqWz5kiypke5hKGsQhKpJ1jCwbw';

const envUrl = import.meta.env?.VITE_SUPABASE_URL?.trim();
const envAnonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY?.trim();

const supabaseUrl = envUrl || FALLBACK_SUPABASE_URL;
const supabaseAnonKey = envAnonKey || FALLBACK_SUPABASE_ANON_KEY;

/**
 * Safely decodes a JWT payload without verifying signature to verify role !== 'service_role'.
 */
function getJwtRole(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload)?.role || null;
  } catch {
    return null;
  }
}

function validateSupabaseConfig(url, key) {
  if (!url || !key) {
    return 'Missing Supabase configuration: VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is not set.';
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return 'Invalid VITE_SUPABASE_URL: URL must start with https:// or http://.';
    }
  } catch {
    return 'Invalid VITE_SUPABASE_URL format.';
  }
  const role = getJwtRole(key);
  if (role === 'service_role') {
    return 'Security error: A service_role key must never be used in frontend code. Use the public anon key instead.';
  }
  return null;
}

export const supabaseConfigError = validateSupabaseConfig(supabaseUrl, supabaseAnonKey);
export const isSupabaseConfigured = !supabaseConfigError;

if (supabaseConfigError) {
  console.error('[TrackrJob Auth] Configuration Error:', supabaseConfigError);
} else if (!envUrl || !envAnonKey) {
  console.warn(
    '[TrackrJob Auth] VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY env var not detected; using built-in project defaults.'
  );
}

/**
 * Synchronously capture initial URL auth/recovery parameters BEFORE createClient()
 * processes and potentially clears window.location.hash / query params.
 */
export const initialAuthUrlState = (() => {
  if (typeof window === 'undefined') {
    return {
      isRecovery: false,
      tokenHash: null,
      type: null,
      error: null,
      errorDescription: null,
    };
  }

  const hashStr = window.location.hash ? window.location.hash.substring(1) : '';
  const searchStr = window.location.search ? window.location.search.substring(1) : '';
  const hashParams = new URLSearchParams(hashStr);
  const searchParams = new URLSearchParams(searchStr);

  const type = hashParams.get('type') || searchParams.get('type');
  const tokenHash = searchParams.get('token_hash') || hashParams.get('token_hash');
  const error =
    hashParams.get('error') ||
    hashParams.get('error_code') ||
    searchParams.get('error') ||
    searchParams.get('error_code');
  const errorDescription =
    hashParams.get('error_description') || searchParams.get('error_description');

  return {
    isRecovery: type === 'recovery',
    tokenHash,
    type,
    error,
    errorDescription,
  };
})();

export const supabase = createClient(
  supabaseUrl || FALLBACK_SUPABASE_URL,
  supabaseConfigError ? FALLBACK_SUPABASE_ANON_KEY : supabaseAnonKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

// Track early PASSWORD_RECOVERY events that might fire before React mounts its listener
let earlyPasswordRecoveryDetected = initialAuthUrlState.isRecovery;

supabase.auth.onAuthStateChange((event) => {
  if (event === 'PASSWORD_RECOVERY') {
    earlyPasswordRecoveryDetected = true;
  }
});

export const consumeEarlyPasswordRecovery = () => {
  const detected = earlyPasswordRecoveryDetected;
  earlyPasswordRecoveryDetected = false;
  return detected;
};

/**
 * Returns the exact current application origin for authentication redirects.
 * In browser environments, window.location.origin is always preferred so that:
 * - Production (https://trackr-job.vercel.app) redirects back to https://trackr-job.vercel.app
 * - Preview deployments redirect back to their exact preview origin
 * - Local development (http://localhost:5173) redirects back to http://localhost:5173
 */
export const getAuthRedirectUrl = () => {
  let redirectUrl = 'http://localhost:5173';

  if (typeof window !== 'undefined' && window.location?.origin) {
    redirectUrl = window.location.origin;
  } else if (import.meta.env?.VITE_SITE_URL) {
    redirectUrl = import.meta.env.VITE_SITE_URL;
  } else if (import.meta.env?.VITE_APP_URL) {
    redirectUrl = import.meta.env.VITE_APP_URL;
  }

  // Normalize without trailing slash to match Supabase Site URL cleanly
  redirectUrl = redirectUrl.trim().replace(/\/+$/, '');

  if (import.meta.env.DEV) {
    console.log('[TrackrJob Auth] Generated Auth Redirect URL:', redirectUrl);
  }

  return redirectUrl;
};
