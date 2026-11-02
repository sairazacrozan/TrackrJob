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
 * 1. Environment variable (VITE_SITE_URL or VITE_APP_URL) if set.
 * 2. Window location origin (e.g. http://localhost:5173 during local dev, or https://domain.com in production).
 * 3. Fallback to http://localhost:5173.
 */
export const getAuthRedirectUrl = () => {
  if (import.meta.env?.VITE_SITE_URL) {
    return import.meta.env.VITE_SITE_URL.replace(/\/+$/, '');
  }
  if (import.meta.env?.VITE_APP_URL) {
    return import.meta.env.VITE_APP_URL.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'http://localhost:5173';
};
