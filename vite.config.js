import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Worker files are renamed .mjs -> .js because many web hosts send the wrong type for .mjs
export default defineConfig({ base: './', plugins: [react()], build: { target: 'es2020', cssTarget: ['safari16', 'chrome111'], chunkSizeWarningLimit: 2500, rollupOptions: { output: { assetFileNames: (a) => /\.mjs$/.test(a.names?.[0] || a.name || '') ? 'assets/[name]-[hash].js' : 'assets/[name]-[hash][extname]' } } } });
