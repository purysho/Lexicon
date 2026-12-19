import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({ mode }) => ({
  base: mode === 'desktop' ? './' : '/Lexicon/',
  plugins: [react()],
  build: { outDir: mode === 'desktop' ? 'dist-desktop' : 'dist', emptyOutDir: true },
  define: { __LEXICON_VERSION__: JSON.stringify('1.0.0') }
}));
