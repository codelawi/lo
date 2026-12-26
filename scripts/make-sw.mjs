// Writes dist/sw.js: the app itself is saved on first visit, the PDF library when the user asks.
import { readdirSync, statSync, readFileSync, writeFileSync, existsSync, cpSync } from 'node:fs';
import { createHash } from 'node:crypto';
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
const files = walk('dist').map((f) => f.slice(5)).filter((f) => !/sw\.js$|\.DS_Store$|\.map$|\.htaccess$|shot-|\.woff$/.test(f));
const hash = (l) => { const h = createHash('sha1'); l.forEach((f) => h.update(f).update(readFileSync('dist/' + f))); return h.digest('hex').slice(0, 10); };
const lib = files.filter((f) => f.startsWith('library/')), shell = files.filter((f) => !f.startsWith('library/'));
writeFileSync('dist/sw.js', `const SHELL='shell-${hash(shell)}',LIB='library';
const shell=${JSON.stringify(['./', ...shell])},lib=${JSON.stringify(lib)};
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(shell.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{const L=await caches.open(LIB);for(const n of await caches.keys()){if(/^lib-/.test(n)){const o=await caches.open(n);for(const k of await o.keys())if(!await L.match(k))await L.put(k,await o.match(k))}if(/^(shell|lib)-/.test(n)&&n!==SHELL)await caches.delete(n)}const ok=new Set(lib.map(u=>new URL(u,self.registration.scope).href));for(const k of await L.keys())if(!ok.has(k.url))await L.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
if(new URL(r.url).pathname.includes('/audio/'))return;
if(new URL(r.url).pathname.includes('/library/')){e.respondWith(file(e,r.url.split(/[?#]/)[0]));return}
e.respondWith((async()=>{const hit=await caches.match(r,{ignoreSearch:true});if(hit)return hit;
if(r.mode==='navigate'){const i=await caches.match('./index.html');if(i)return i}
return fetch(r)})())});
// Documents: the website copy when there is internet, the saved copy when there is none or it is too slow
const real=r=>r.status===200&&!/text\\/html/.test(r.headers.get('content-type')||'');
async function file(e,u){const c=await caches.open(LIB),old=await c.match(u);const net=fetch(u,{cache:'no-cache'}).then(r=>{if(!real(r))throw new Error(r.status);const k=r.clone();e.waitUntil(c.put(u,k).catch(()=>{}));return r});net.catch(()=>{});
if(old&&!navigator.onLine)return old;
try{return await(old?Promise.race([net,new Promise((_,no)=>setTimeout(no,6000))]):net)}catch{return old||new Response('Not available',{status:504})}}
self.addEventListener('message',e=>e.waitUntil((async()=>{const p=e.ports[0],c=await caches.open(LIB);
const have=new Set((await c.keys()).map(r=>r.url)),abs=u=>new URL(u,self.registration.scope).href;let n=lib.filter(u=>have.has(abs(u))).length;
if(e.data==='save')for(const u of lib)if(!have.has(abs(u))){try{const r=await fetch(abs(u));if(!real(r))throw 0;await c.put(abs(u),r);p.postMessage({n:++n,total:lib.length})}catch{p.postMessage({n,total:lib.length,error:true,done:true});return}}
p.postMessage({n,total:lib.length,done:true})})()));
`);
console.log(`sw.js: ${shell.length} app files, ${lib.length} library files, ${(files.reduce((a, f) => a + statSync('dist/' + f).size, 0) / 1e6).toFixed(1)} MB`);
// Lesson recordings: online only, so they are added after the lists above and never saved on the device
if (existsSync('audio')) cpSync('audio', 'dist/audio', { recursive: true });
