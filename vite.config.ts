import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base lets the same build work on GitHub Pages project sites
// (https://<user>.github.io/<repo>/) and on localhost.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
  },
});
