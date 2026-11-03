import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://yrtrlxsdtcivgcmrbtnj.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlydHJseHNkdGNpdmdjbXJidG5qIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk4ODAxMjcsImV4cCI6MjEwNTQ1NjEyN30.Kfyo_DZYLm94lbUwLqWz5kiypke5hKGsQhKpJ1jCwbw';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

/**
 * Returns the exact current application URL for authentication redirects.
 * Dynamically resolves:
 * 1. Environment variable (VITE_SITE_URL or VITE_APP_URL) if explicitly set.
 * 2. Window location origin (e.g. http://localhost:5173 or http://127.0.0.1:5173 during local dev, or https://domain.com in production).
 * 3. Fallback to http://localhost:5173.
 *
 * Logs the generated redirect URL in development for debugging.
 */
export const getAuthRedirectUrl = () => {
  let redirectUrl = 'http://localhost:5173';

  if (import.meta.env?.VITE_SITE_URL) {
    redirectUrl = import.meta.env.VITE_SITE_URL.replace(/\/+$/, '');
  } else if (import.meta.env?.VITE_APP_URL) {
    redirectUrl = import.meta.env.VITE_APP_URL.replace(/\/+$/, '');
  } else if (typeof window !== 'undefined' && window.location?.origin) {
    redirectUrl = window.location.origin;
  }

  // Ensure trailing slash is removed for clean matching in Supabase allowlist
  redirectUrl = redirectUrl.replace(/\/+$/, '');

  // Log during development for debugging (Task 2)
  if (import.meta.env.DEV) {
    console.log('[TrackrJob Auth] Generated Password Recovery Redirect URL:', redirectUrl);
  }

  return redirectUrl;
};
