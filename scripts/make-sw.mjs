// Writes dist/sw.js: the app itself is saved on first visit, the PDF library when the user asks.
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
const files = walk('dist').map((f) => f.slice(5)).filter((f) => !/sw\.js$|\.DS_Store$|\.map$|\.htaccess$|shot-|\.woff$/.test(f));
const hash = (l) => { const h = createHash('sha1'); l.forEach((f) => h.update(f).update(readFileSync('dist/' + f))); return h.digest('hex').slice(0, 10); };
const lib = files.filter((f) => f.startsWith('library/')), shell = files.filter((f) => !f.startsWith('library/'));
writeFileSync('dist/sw.js', `const SHELL='shell-${hash(shell)}',LIB='lib-${hash(lib)}';
const shell=${JSON.stringify(['./', ...shell])},lib=${JSON.stringify(lib)};
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(shell.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>/^(shell|lib)-/.test(n)&&n!==SHELL&&n!==LIB).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
e.respondWith((async()=>{const hit=await caches.match(r,{ignoreSearch:true});if(hit)return hit;
if(r.mode==='navigate'){const i=await caches.match('./index.html');if(i&&!/library\\//.test(r.url))return i}
const res=await fetch(r);if(res.status===200&&/\\/library\\//.test(r.url)){const c=await caches.open(LIB);c.put(r.url,res.clone())}return res})())});
self.addEventListener('message',e=>e.waitUntil((async()=>{const p=e.ports[0],c=await caches.open(LIB);
const have=new Set((await c.keys()).map(r=>r.url)),abs=u=>new URL(u,self.registration.scope).href;let n=lib.filter(u=>have.has(abs(u))).length;
if(e.data==='save')for(const u of lib)if(!have.has(abs(u))){try{const r=await fetch(abs(u));if(r.status!==200)throw 0;await c.put(abs(u),r);p.postMessage({n:++n,total:lib.length})}catch{p.postMessage({n,total:lib.length,error:true,done:true});return}}
p.postMessage({n,total:lib.length,done:true})})()));
`);
console.log(`sw.js: ${shell.length} app files, ${lib.length} library files, ${(files.reduce((a, f) => a + statSync('dist/' + f).size, 0) / 1e6).toFixed(1)} MB`);
