/* Vite's settings: React, and relative addresses (base './') so the built site (dist/) works from
   any folder, on GitHub Pages, at a custom domain or as a Claude artifact. */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './'
});
