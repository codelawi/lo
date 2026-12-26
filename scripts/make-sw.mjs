// Writes dist/sw.js: the app itself is saved on first visit, the PDF library when the user asks.
import { readdirSync, statSync, readFileSync, writeFileSync, existsSync, cpSync } from 'node:fs';
import { createHash } from 'node:crypto';
import facts from '../src/content/facts.js';
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
const files = walk('dist').map((f) => f.slice(5)).filter((f) => !/sw\.js$|\.DS_Store$|\.map$|\.htaccess$|^push\/|shot-|\.woff$/.test(f));
const hash = (l) => { const h = createHash('sha1'); l.forEach((f) => h.update(f).update(readFileSync('dist/' + f))); return h.digest('hex').slice(0, 10); };
const lib = files.filter((f) => f.startsWith('library/')), shell = files.filter((f) => !f.startsWith('library/'));
writeFileSync('dist/sw.js', `const SHELL='shell-${hash(shell)}',LIB='library';
const shell=${JSON.stringify(['./', ...shell])},lib=${JSON.stringify(lib)};
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(shell.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{const L=await caches.open(LIB);for(const n of await caches.keys()){if(/^lib-/.test(n)){const o=await caches.open(n);for(const k of await o.keys())if(!await L.match(k))await L.put(k,await o.match(k))}if(/^(shell|lib)-/.test(n)&&n!==SHELL)await caches.delete(n)}const ok=new Set(lib.map(u=>new URL(u,self.registration.scope).href));for(const k of await L.keys())if(!ok.has(k.url))await L.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
if(/\\/(audio|push)\\/|version\\.txt$/.test(new URL(r.url).pathname))return;
if(new URL(r.url).pathname.includes('/library/')){e.respondWith(file(e,r.url.split(/[?#]/)[0]));return}
e.respondWith((async()=>{const hit=await caches.match(r,{ignoreSearch:true});if(hit)return hit;
if(r.mode==='navigate'){const i=await caches.match('./index.html');if(i)return i}
return fetch(r)})())});
// Documents: the website copy when there is internet, the saved copy when there is none or it is too slow
const real=r=>r.status===200&&!/text\\/html/.test(r.headers.get('content-type')||'');
async function file(e,u){const c=await caches.open(LIB),old=await c.match(u);const net=fetch(u,{cache:'no-cache'}).then(r=>{if(!real(r))throw new Error(r.status);const k=r.clone();e.waitUntil(c.put(u,k).catch(()=>{}));return r});net.catch(()=>{});
if(old&&!navigator.onLine)return old;
try{return await(old?Promise.race([net,new Promise((_,no)=>setTimeout(no,6000))]):net)}catch{return old||new Response('Not available',{status:504})}}
// Daily fact: the server only wakes the app, and the fact is picked here from the user's language, with no repeat until all were shown
const FACTS=${JSON.stringify(facts.map(([l, x]) => [l, ...x.split(' || ')]))};
const pref=async(k,v)=>{const c=await caches.open('prefs'),u=new URL('./prefs/'+k,self.registration.scope).href;if(v===undefined){const r=await c.match(u);return r?r.json():null}await c.put(u,new Response(JSON.stringify(v)))};
async function fact(){let i=Math.floor(Math.random()*FACTS.length),lang=(navigator.language||'').startsWith('ar')?'ar':'en';
try{lang=await pref('lang')||lang;let seen=(await pref('seen')||[]).filter(l=>FACTS.some(f=>f[1]===l));if(seen.length>=FACTS.length)seen=seen.slice(-1);const left=FACTS.filter(f=>!seen.includes(f[1]));i=FACTS.indexOf(left[Math.floor(Math.random()*left.length)]);await pref('seen',[...seen,FACTS[i][1]])}catch{}
const ar=lang==='ar',[to,en,a]=FACTS[i];
await self.registration.showNotification(ar?'هل تعلم أن…':'Did you know that…',{body:ar?a+'؟':en[0].toUpperCase()+en.slice(1)+'?',lang,dir:ar?'rtl':'ltr',icon:'./icon-192.png',tag:'fact',renotify:true,data:{to:'learn/'+to}})}
self.addEventListener('push',e=>e.waitUntil(fact()));
self.addEventListener('notificationclick',e=>{e.notification.close();const to=e.notification.data?.to||'learn';e.waitUntil((async()=>{const w=(await self.clients.matchAll({type:'window',includeUncontrolled:true}))[0];if(w){try{await w.focus()}catch{}w.postMessage({go:to});return}await self.clients.openWindow('./#/'+to)})())});
self.addEventListener('message',e=>e.waitUntil((async()=>{if(e.data==='fact')return fact();const p=e.ports[0],c=await caches.open(LIB);
const have=new Set((await c.keys()).map(r=>r.url)),abs=u=>new URL(u,self.registration.scope).href;let n=lib.filter(u=>have.has(abs(u))).length;
if(e.data==='save')for(const u of lib)if(!have.has(abs(u))){try{const r=await fetch(abs(u));if(!real(r))throw 0;await c.put(abs(u),r);p.postMessage({n:++n,total:lib.length})}catch{p.postMessage({n,total:lib.length,error:true,done:true});return}}
p.postMessage({n,total:lib.length,done:true})})()));
`);
console.log(`sw.js: ${shell.length} app files, ${lib.length} library files, ${(files.reduce((a, f) => a + statSync('dist/' + f).size, 0) / 1e6).toFixed(1)} MB`);
// Lesson recordings: online only, so they are added after the lists above and never saved on the device
if (existsSync('audio')) cpSync('audio', 'dist/audio', { recursive: true });
