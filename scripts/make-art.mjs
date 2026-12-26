// Draws the covers of the audio library: public/art/*.jpg. Run it again only when a subject or its colour changes: node scripts/make-art.mjs
import { chromium } from 'playwright-core'; import { mkdirSync, readFileSync } from 'node:fs';
const codes = {}; for (const f of ['modules1', 'modules2', 'modules3']) (await import(`../src/content/${f}.js`)).default.forEach((m) => (codes[m.id] = m.code));
const tone = Object.fromEntries([...readFileSync('src/audio.jsx', 'utf8').match(/TONE = \{([^}]*)\}/)[1].matchAll(/(\w+): '(#\w+)'/g)].map((x) => [x[1], x[2]]));
const rings = (c, o) => [250, 214, 178, 142, 106].map((r) => `<path d="M256 ${256 - r}A${r} ${r} 0 0 0 256 ${256 + r}" fill="none" stroke="${c}" stroke-width="13" opacity="${o}"/>`).join('');
const mark = '<g transform="translate(256 256) scale(.5) translate(-256 -256)" fill="none" stroke="#0a2540" stroke-width="34" stroke-linecap="round"><path d="M176 256h160"/><circle cx="136" cy="256" r="44"/><circle cx="376" cy="256" r="44"/><path d="M256 176v-40M256 376v-40"/></g>';
const svg = (body, a, b) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="512" height="512" fill="url(#g)"/>${body}</svg>`;
const text = (c) => `<text x="270" y="256" dominant-baseline="central" text-anchor="middle" font-family="Helvetica Neue,Arial" font-weight="800" fill="#fff" font-size="${c.length < 3 ? 210 : c.length < 4 ? 170 : c.length < 5 ? 134 : c.length < 6 ? 112 : 78}">${c}</text>`;
const waves = [170, 206, 242].map((r) => `<path d="M${256 + r * 0.5} ${256 - r * 0.866}A${r} ${r} 0 0 1 ${256 + r * 0.5} ${256 + r * 0.866}" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/>`).join('');
mkdirSync('public/art', { recursive: true }); const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 512, height: 512 } });
const shot = async (n, s) => { await p.setContent(`<body style="margin:0">${s}`); await p.screenshot({ path: `public/art/${n}.jpg`, type: 'jpeg', quality: 86 }); };
await shot('cover', svg(rings('#fff', 1) + waves + `<circle cx="256" cy="256" r="92" fill="#f5c842"/>${mark}`, '#0d1b2a', '#050a10'));
for (const id in codes) await shot(id, svg(rings('#fff', 0.16) + text(codes[id]), `color-mix(in srgb, ${tone[id]}, #fff 24%)`, tone[id])); await b.close();
