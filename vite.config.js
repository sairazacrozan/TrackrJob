import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true, // Prevents Vite from silently switching ports (e.g. to 5174), preserving Supabase redirect URLs
    host: true,       // Binds to all network interfaces (localhost, 127.0.0.1, LAN IP)
  },
});
