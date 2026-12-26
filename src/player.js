import { useSyncExternalStore } from 'react';
import { modules, load, save, split } from './lib.js';
import times from './content/audio.json';
// One player for the whole app. It uses the recordings, because phones stop the device voice when the screen locks.
export const order = modules.flatMap((m) => m.lessons.map((l) => `${m.id}/${l.id}`));
const by = Object.fromEntries(modules.flatMap((m, mi) => m.lessons.map((l, i) => [`${m.id}/${l.id}`, { m, l, i, mi }])));
export const lessonOf = (id) => by[id];
export const lenOf = (id, lang) => times.len[id][lang === 'ar' ? 0 : 1];
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];
const file = (id, lang) => `audio/${lang}/${id.replace('/', '-')}.m4a?v=${times.v}`;

const a = new Audio(); a.preload = 'none';
const mem = () => load('aud', {}); // { pos: { 'ar:rdc/what': 31 }, done: { 'rdc/what': 1 }, last: ['rdc/what', 'ar'] }
const put = (f) => { const m = { pos: {}, done: {}, ...mem() }; m.pos = { ...m.pos }; m.done = { ...m.done }; f(m); save('aud', m); };
const first = () => { const [id, lang] = mem().last || []; return by[id] ? { id, lang, at: mem().pos?.[`${lang}:${id}`] || 0 } : { id: null, lang: 'ar', at: 0 }; };
let s = { st: 'pause', q: [], sleep: null, vol: 1, ...first() }; const subs = new Set();
const set = (x) => { s = { ...s, ...x }; subs.forEach((f) => f()); };
export const usePlayer = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => s);
export const canVolume = (() => { const v = a.volume; a.volume = 0.5; const ok = a.volume === 0.5; a.volume = v; return ok; })(); // iPhone leaves the volume to its side buttons
export const canCast = typeof a.webkitShowPlaybackTargetPicker === 'function'; export const cast = () => a.webkitShowPlaybackTargetPicker();

let want = false, loaded = '', using = '', saved = 0, next = null; // next: the following lesson, fetched early so a locked phone does not wait for the network
const keep = () => { if (!s.id) return; saved = Date.now(); put((m) => { const k = `${s.lang}:${s.id}`; if (s.at > 2) m.pos[k] = Math.floor(s.at); else delete m.pos[k]; m.last = [s.id, s.lang]; }); };
const drop = () => { if (next?.url) URL.revokeObjectURL(next.url); next = null; };
export const upNext = (x = s) => x.q[0] || order[order.indexOf(x.id) + 1] || null;
const early = () => { const id = upNext(), k = id && `${s.lang}:${id}`; if (!id || next?.k === k) return; drop(); const n = next = { k }; fetch(file(id, s.lang)).then((r) => r.ok ? r.blob() : null).then((b) => { if (b && next === n) n.url = URL.createObjectURL(b); }, () => { if (next === n) next = null; }); };
// iPhone: keep playing with the silent switch on, and in the background
const session = (x) => { try { if (navigator.audioSession) navigator.audioSession.type = x; } catch { /* older phone */ } };
const ms = navigator.mediaSession;
const where = () => { try { const d = Number.isFinite(a.duration) ? a.duration : lenOf(s.id, s.lang); ms?.setPositionState?.({ duration: d, position: Math.min(s.at, d), playbackRate: a.playbackRate || 1 }); } catch { /* not supported */ } };
const card = () => { if (!ms || !window.MediaMetadata) return; const { m, l } = by[s.id]; ms.metadata = new MediaMetadata({ title: split(l.title)[s.lang], artist: split(m.title)[s.lang], album: 'LO Academy', artwork: [{ src: new URL(`art/${m.id}.jpg`, document.baseURI).href, sizes: '512x512', type: 'image/jpeg' }] }); };
if (ms) for (const [k, f] of [['play', () => resume()], ['pause', () => pause()], ['stop', () => pause()], ['nexttrack', () => skip(1)], ['previoustrack', () => skip(-1)], ['seekbackward', (e) => jump(-(e.seekOffset || 15))], ['seekforward', (e) => jump(e.seekOffset || 30)], ['seekto', (e) => seek(e.seekTime)]]) try { ms.setActionHandler(k, f); } catch { /* not supported */ }

const fail = () => { set({ st: navigator.onLine ? 'error' : 'off' }); keep(); };
const run = () => { const mine = loaded; want = true; a.playbackRate = load('speed', 1); set({ st: 'wait' }); a.play().catch((e) => { if (e?.name === 'AbortError' || mine !== loaded) return; if (e?.name === 'NotAllowedError') { want = false; set({ st: 'pause' }); } else fail(); }); };
export function play(id, lang, at) {
  const k = `${lang}:${id}`; window.dispatchEvent(new Event('audio-on')); session('playback');
  if (loaded === k && !a.error) { if (at !== undefined) seek(at); else if (a.ended) a.currentTime = 0; return run(); }
  if (s.id && loaded) keep(); const len = lenOf(id, lang), old = at ?? mem().pos?.[k] ?? 0, from = old < len - 4 ? old : 0;
  loaded = k; const u = next?.k === k && next.url; if (next && !u) drop(); next = null; const last = using; using = u || '';
  a.src = u || file(id, lang); a.defaultPlaybackRate = load('speed', 1); if (from) { a.currentTime = from; a.addEventListener('loadedmetadata', () => { if (loaded === k && a.currentTime < from - 1) a.currentTime = from; }, { once: true }); }
  if (last) URL.revokeObjectURL(last);
  set({ id, lang, at: from, q: s.q.filter((x) => x !== id) }); keep(); card(); run();
}
export const pause = () => { want = false; a.pause(); set({ st: 'pause' }); keep(); };
export const resume = (lang = s.lang) => s.id && play(s.id, lang);
export const toggle = (id, lang) => s.id === id && s.lang === lang && busy(s) ? pause() : play(id, lang);
export const busy = (x) => x.st === 'play' || x.st === 'wait';
export const seek = (v) => { const x = Math.max(0, Math.min(v, lenOf(s.id, s.lang) - 0.5)); set({ at: x }); if (loaded) a.currentTime = x; where(); if (!busy(s)) keep(); };
export const jump = (d) => s.id && seek(s.at + d);
export function skip(n) {
  if (n < 0) { const p = order[order.indexOf(s.id) - 1]; return s.at > 5 || !p ? seek(0) : play(p, s.lang, 0); }
  const x = upNext(); if (x) play(x, s.lang);
}
export const enqueue = (ids, now) => { const x = ids.filter((i) => i !== s.id), rest = s.q.filter((i) => !x.includes(i)); set({ q: now ? [...x, ...rest] : [...rest, ...x] }); };
export const unqueue = (id) => set({ q: s.q.filter((x) => x !== id) }); export const clearQueue = () => set({ q: [] });
export const mark = (id, on) => put((m) => { if (on) { m.done[id] = 1; delete m.pos['ar:' + id]; delete m.pos['en:' + id]; } else delete m.done[id]; });
// sleep: minutes, 'end' for the end of this lesson, or null
export const sleepIn = (x) => set({ sleep: typeof x === 'number' ? { at: Date.now() + x * 60000, n: x } : x ? { n: 'end' } : null });
export const volume = (v) => { a.volume = v; set({ vol: v }); };
export const close = () => { pause(); a.removeAttribute('src'); a.load(); loaded = ''; drop(); session('ambient'); if (ms) { ms.metadata = null; ms.playbackState = 'none'; } put((m) => { delete m.last; }); set({ id: null, q: [], sleep: null, at: 0 }); };

a.addEventListener('playing', () => { set({ st: 'play' }); if (ms) ms.playbackState = 'playing'; where(); });
a.addEventListener('waiting', () => { if (want) set({ st: 'wait' }); });
a.addEventListener('pause', () => { if (a.ended || !want || a.readyState === 0) { if (ms && !want) ms.playbackState = 'paused'; return; } want = false; set({ st: 'pause' }); if (ms) ms.playbackState = 'paused'; keep(); }); // a phone call, or headphones pulled out
a.addEventListener('timeupdate', () => {
  if (!loaded || a.readyState === 0) return; set({ at: a.currentTime });
  if (busy(s) && s.sleep?.at && Date.now() >= s.sleep.at) { set({ sleep: null }); return pause(); }
  if (want && lenOf(s.id, s.lang) - a.currentTime < 30 && s.sleep?.n !== 'end') early(); if (Date.now() - saved > 5000) keep();
});
a.addEventListener('ended', () => {
  const id = s.id, stop = s.sleep?.n === 'end' || s.sleep?.at && Date.now() >= s.sleep.at, n = upNext(); set({ at: 0 }); keep(); mark(id, true);
  if (n && !stop) return play(n, s.lang); want = false; set({ st: 'pause', sleep: null }); if (ms) ms.playbackState = 'paused';
});
a.addEventListener('ratechange', where); a.addEventListener('error', () => { if (loaded && a.getAttribute('src')) fail(); });
window.addEventListener('lo', (e) => { if (e.detail === 'speed') a.playbackRate = a.defaultPlaybackRate = load('speed', 1); });
window.addEventListener('online', () => { if (want && s.st === 'off') play(s.id, s.lang); }); window.addEventListener('pagehide', () => { if (s.id && loaded) keep(); });
