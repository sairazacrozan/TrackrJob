import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://yrtrlxsdtcivgcmrbtnj.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlydHJseHNkdGNpdmdjbXJidG5qIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk4ODAxMjcsImV4cCI6MjEwNTQ1NjEyN30.Kfyo_DZYLm94lbUwLqWz5kiypke5hKGsQhKpJ1jCwbw';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
