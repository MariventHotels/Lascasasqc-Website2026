import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Reuse the preserved image library while page-by-page React conversion is underway.
  publicDir: '../images',
  server: { port: 5173 },
});
