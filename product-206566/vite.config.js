import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/demo-fabricfold-morphology-inverse-designer/',
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
