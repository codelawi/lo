// Tiny local server for the built app. Only this computer can reach it.
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { join, normalize, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist'), port = Number(process.env.PORT) || 4180;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.woff': 'font/woff', '.m4a': 'audio/mp4' };
createServer((q, s) => {
  try {
    let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p.endsWith('/')) p += 'index.html';
    const f = join(root, p); if (!f.startsWith(root)) throw 0;
    const st = statSync(f); if (!st.isFile()) throw 0;
    const head = { 'Content-Type': types[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes' };
    // Players ask for one part of a recording when the user moves the slider
    const r = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''), a = r ? +r[1] : 0, b = r && r[2] ? Math.min(+r[2], st.size - 1) : st.size - 1;
    if (r && a > b) { s.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); s.end(); return; }
    s.writeHead(r ? 206 : 200, { ...head, 'Content-Length': b - a + 1, ...(r && { 'Content-Range': `bytes ${a}-${b}/${st.size}` }) }); createReadStream(f, { start: a, end: Math.max(a, b) }).pipe(s);
  } catch { s.writeHead(404); s.end('Not found'); }
}).on('error', (e) => { console.log(e.code === 'EADDRINUSE' ? 'LO Academy is already running.' : e.message); process.exit(e.code === 'EADDRINUSE' ? 0 : 1); })
  .listen(port, '127.0.0.1', () => console.log(`LO Academy: http://localhost:${port}  (close this window to stop)`));
