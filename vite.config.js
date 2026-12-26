import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Worker files are renamed .mjs -> .js because many web hosts send the wrong type for .mjs
const mark = '/*! LO Academy. (c) 2026 Moath Hijazi. Designed and developed by Moath Hijazi. */\n';
// Writes the developer's name at the top of every built script and style file
const stamp = { name: 'stamp', enforce: 'post', generateBundle(_, b) { for (const f of Object.values(b)) { if (f.type === 'chunk') f.code = mark + f.code; else if (/\.(css|js)$/.test(f.fileName) && typeof f.source === 'string') f.source = mark + f.source; } } };
export default defineConfig({ base: './', plugins: [react(), stamp], worker: { format: 'es' }, build: { target: 'es2020', cssTarget: ['safari16', 'chrome111'], chunkSizeWarningLimit: 2500, rollupOptions: { output: { assetFileNames: (a) => /\.mjs$/.test(a.names?.[0] || a.name || '') ? 'assets/[name]-[hash].js' : 'assets/[name]-[hash][extname]' } } } });
