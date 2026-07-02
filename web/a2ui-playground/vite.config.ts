import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      'a2ui-core': path.resolve(__dirname, '../../packages/a2ui-core/src'),
      'a2ui-react': path.resolve(__dirname, '../../packages/a2ui-react/src'),
    },
  },
  server: {
    port: 3000,
    open: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
    },
    fs: {
      allow: [path.resolve(__dirname, '../..')],
    },
    watch: {
      ignored: ['!**/packages/a2ui-core/mock/**'],
    },
  },
});
