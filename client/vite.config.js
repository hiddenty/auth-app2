import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // npm run dev: forward API calls to the Express server, so the browser sees
    // one origin and the session cookie just works (no CORS setup needed).
    proxy: { '/api': process.env.API_URL ?? 'http://localhost:4000' },
  },
});
