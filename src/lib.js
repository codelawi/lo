import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { flushSync } from 'react-dom';
import m1 from './content/modules1.js'; import m2 from './content/modules2.js'; import m3 from './content/modules3.js';
import missions from './content/missions.js'; import quiz from './content/quiz.js'; import glossary from './content/glossary.js';
import scenarios, { levels } from './content/levels.js'; import forms from './content/forms.js'; import docs from './content/docs.json'; import stops from './content/journey.js';
const all = Object.fromEntries([...m1, ...m2, ...m3].map((m) => [m.id, m]));
export const modules = ['start', 'vosocc', 'icms', 'rdc', 'ucc', 'scc', 'team', 'excon', 'field', 'comm', 'host', 'system'].map((k) => all[k]);
export { missions, quiz, glossary, scenarios, levels, forms, docs };
export const docById = Object.fromEntries(docs.map((d) => [d.id, d]));
export const lessonCount = modules.reduce((a, m) => a + m.lessons.length, 0);

export const split = (s) => { const [en, ar] = String(s ?? '').split(' || '); return { en, ar: ar ?? en }; };
export const Lang = createContext('en'); export const useLang = () => useContext(Lang);
export const useT = () => { const l = useLang(); return useCallback((s) => split(s)[l], [l]); };

const P = 'lo:';
export const load = (k, d) => { try { const v = localStorage.getItem(P + k); return v == null ? d : JSON.parse(v); } catch { return d; } };
export const save = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); window.dispatchEvent(new CustomEvent('lo', { detail: k })); return true; } catch { return false; } };
export function useStore(k, d) {
  const [v, set] = useState(() => load(k, d));
  useEffect(() => { set(load(k, d)); const h = (e) => e.detail === k && set(load(k, d)); window.addEventListener('lo', h); return () => window.removeEventListener('lo', h); }, [k]);
  return [v, (n) => save(k, typeof n === 'function' ? n(load(k, d)) : n)];
}
export const backup = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(P)) o[k] = localStorage.getItem(k); } return JSON.stringify({ app: 'lo-academy', saved: new Date().toISOString(), data: o }, null, 1); };
export const restore = (txt) => { const o = JSON.parse(txt); if (o.app !== 'lo-academy' || typeof o.data !== 'object') throw new Error('bad'); const good = Object.entries(o.data).filter(([k, v]) => k.startsWith(P) && typeof v === 'string'); good.forEach(([, v]) => JSON.parse(v)); Object.keys(localStorage).filter((k) => k.startsWith(P)).forEach((k) => localStorage.removeItem(k)); good.forEach(([k, v]) => localStorage.setItem(k, v)); };

/* ---------- navigation: pushes slide in, going back slides out, tabs cross-fade ---------- */
const cur = () => location.hash.replace(/^#\/?/, '') || 'home'; const parts = (h) => h.split('/').map((x) => { try { return decodeURIComponent(x); } catch { return x; } });
const stack = [cur()], pos = {}; let mine = false; if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const sheetOpen = () => document.querySelector('dialog[open]');
export function useRoute() {
  const [r, set] = useState(() => parts(cur()));
  useEffect(() => { const h = () => {
    const from = stack[stack.length - 1], to = cur(); if (from === to) return; pos[from] = window.scrollY; const popped = stack[stack.length - 2] === to; if (popped) stack.pop(); else stack.push(to);
    const df = from.split('/').length, dt = to.split('/').length, tab = dt === 1 && df === 1; const kind = popped || dt < df ? 'back' : tab ? 'tab' : 'fwd'; const swipe = popped && !mine; mine = false; document.documentElement.dataset.nav = kind;
    const apply = () => { flushSync(() => set(parts(to))); window.scrollTo(0, kind === 'back' ? pos[to] || 0 : 0); };
    // the phone already animates its own edge swipe, so do not animate twice
    if (!document.startViewTransition || swipe && matchMedia('(pointer: coarse)').matches || sheetOpen() || matchMedia('(prefers-reduced-motion: reduce)').matches) apply(); else { const v = document.startViewTransition(apply); v.ready.catch(() => {}); v.finished.catch(() => {}); }
  }; window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h); }, []);
  return r;
}
export const parentOf = (r) => r[0] === 'practice' && r.length > 1 ? 'practice' : r.length > 1 && r[0] !== 'search' ? r.slice(0, -1).join('/') : ['forms', 'quick', 'log', 'glossary', 'library', 'mission'].includes(r[0]) ? 'more' : 'home';
export const back = (r) => { mine = true; haptic(); const p = parentOf(r); if (stack.length > 1 && (stack[stack.length - 2] === p || r[0] === 'search')) history.back(); else location.hash = '#/' + p; };
export const go = (p) => { location.hash = '#/' + p; };
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- search ---------- */
export const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}.\-]+/gu, ' ').trim();
const stem = (w) => /[\u0600-\u06ff]/.test(w) ? w.replace(/^(وال|بال|لل|ال)(?=.{3,})/, '') : w.length > 4 ? w.replace(/(es|s)$/, '') : w;
// Arabic words mapped to English, so an Arabic search also finds the English files
const AR_EN = { جمارك: 'customs', هجره: 'immigration', مطار: 'airport', فرز: 'triage', ضحايا: 'victim', ضحيه: 'victim', تكليف: 'assignment', قطاع: 'sector', قطاعات: 'sector', اخلاء: 'evacuation', امن: 'security', سلامه: 'safety', اعلام: 'media', خرائط: 'map', خريطه: 'map', وقود: 'fuel', احاطه: 'briefing', اجتماع: 'meeting', تقرير: 'report', تقارير: 'report', نموذج: 'form', تبرعات: 'donation', كلاب: 'dog', طبي: 'medical', مستشفي: 'hospital', علامات: 'marking', علامه: 'marking', اشارات: 'signal', اشاره: 'signal', تعبئه: 'mobilisation', تصنيف: 'classification', لوجستيات: 'logistics', اتصالات: 'communications', راديو: 'radio', مترجم: 'interpreter', مترجمين: 'interpreter', نقل: 'transport', معدات: 'equipment', تاشيرات: 'visa', جوازات: 'passport', متوفين: 'deceased', احياء: 'live', زلزال: 'earthquake', تمرين: 'exercise', تمارين: 'exercise', مغادره: 'departure', وصول: 'arrival', تخطيط: 'planning', اهداف: 'objectives', مناوبات: 'shift', موظفين: 'staff', موظفو: 'staff', طائرات: 'aircraft', مسيره: 'drone', فراغات: 'void', مبني: 'structure', عسكري: 'military', جيش: 'military', اغلاق: 'closing', تسليم: 'handover', لوحه: 'dashboard', موقع: 'worksite', رمز: 'identification', تنسيق: 'coordination', قاعده: 'base', عمليات: 'operations', مسؤوليات: 'responsibilit', مدير: 'manager', تاكيد: 'confirm', مواد: 'material', خطره: 'hazard', اخشاب: 'timber', مواعيد: 'schedule' };
const flat = (x) => Array.isArray(x) ? x.map(flat).join(' ') : typeof x === 'string' ? x : '';
let index, pages, loading;
const build = () => {
  const out = []; const add = (kind, title, sub, to, body) => out.push({ kind, title, sub, to, nt: norm(title), nb: norm(title + ' ' + sub + ' ' + body), body });
  modules.forEach((m) => m.lessons.forEach((l) => add('lesson', l.title, m.title, `learn/${m.id}/${l.id}`, flat(l.b.map((b) => b.slice(1))) + ' ' + m.code)));
  glossary.forEach(([a, en, ar, d]) => add('term', `${a}: ${en} || ${a}: ${ar}`, d, 'glossary', en + ' ' + ar));
  forms.forEach((f) => add('form', f.title, `Appendix ${f.no} || الملحق ${f.no}`, `forms/${f.id}`, flat(f.s)));
  missions.forEach((m) => m.phases.forEach((p, i) => add('check', p.t, m.title, `mission/${m.id}`, flat(p.items.map((x) => x[0])))));
  scenarios.forEach((s) => add('scenario', s.title, s.intro, `practice/scenario/${s.id}`, flat(s.steps.map((x) => x.q))));
  stops.forEach((s) => add('stop', s.t, s.s, 'map', flat(Object.values(s.r).map((x) => x.slice(2)))));
  return out;
};
export const loadPages = () => pages ? Promise.resolve(pages) : (loading ??= fetch('./pages.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((p) => (pages = p.map(([d, n, t]) => ({ d, n, t, nt: norm(t) })))).catch((e) => { loading = null; throw e; }));
export function search(q) {
  index ??= build(); const words = norm(q).split(' ').filter((w) => w.length > 1 || /\d/.test(w)).map(stem); if (!words.length) return { lessons: [], pages: [] };
  const score = (nt, nb, ws) => { let s = 0; for (const w of ws) { const inT = nt.includes(w), at = nb.indexOf(w); if (!inT && at < 0) return 0; s += inT ? 12 : Math.min(6, nb.split(w).length - 1); } return s; };
  const lessons = index.map((x) => ({ ...x, s: score(x.nt, x.nb, words) })).filter((x) => x.s).sort((a, b) => b.s - a.s).slice(0, 24);
  const enWords = words.map((w) => { const k = Object.keys(AR_EN).find((a) => stem(a) === w || a === w); return k ? AR_EN[k] : w; });
  let pg = []; if (pages) { const phrase = enWords.join(' '); pg = pages.map((p) => { let s = 0; for (const w of enWords) { const c = p.nt.split(w).length - 1; if (!c) return null; s += Math.min(8, c); } if (enWords.length > 1 && p.nt.includes(phrase)) s += 15; if (docById[p.d].st) s /= 4; if (/^(table of contents|contents|acronyms|abbreviations)|contents abbreviations/.test(p.nt.slice(0, 400))) s /= 4; return { ...p, s, w: enWords }; }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 40); }
  return { lessons, pages: pg };
}
export const snippet = (t, words) => { const low = t.toLowerCase(); let i = Math.min(...words.map((w) => { const k = low.indexOf(w); return k < 0 ? 1e9 : k; })); if (i === 1e9) i = 0; const a = Math.max(0, i - 70); return (a ? '…' : '') + t.slice(a, a + 230) + '…'; };
export const dms = (s) => { // accepts 33°59'51.0"S or 33 59 51 S or -33.99
  const m = String(s).trim().toUpperCase().replace(/,/g, '.').match(/^([NSEW])?\s*(-?\d+(?:\.\d+)?)(?:[°\s]+(\d+(?:\.\d+)?))?(?:['′’\s]+(\d+(?:\.\d+)?))?[\s"″”'′’°]*([NSEW])?$/); if (!m) return null;
  const mm = +(m[3] || 0), ss = +(m[4] || 0); if (mm >= 60 || ss >= 60) return null; const d = +m[2], h = m[1] || m[5];
  const v = (Math.abs(d) + mm / 60 + ss / 3600) * (d < 0 || h === 'S' || h === 'W' ? -1 : 1); return { v, h };
};

// Progress like 3 / 10. In Arabic it is written with a word, because a slash reads backwards there
export const useOf = () => { const l = useLang(); return (a, b) => l === 'ar' ? `${a} من ${b}` : `${a} / ${b}`; };

/* ---------- small phone-like helpers ---------- */
export const haptic = (ms = 6) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };
export const ask = (title, body, ok, cancel) => new Promise((done) => window.dispatchEvent(new CustomEvent('ask', { detail: { title, body, ok, cancel, done } })));
export const toast = (text, action) => window.dispatchEvent(new CustomEvent('toast', { detail: { text, action } }));
let promptEvent = null; const installSubs = new Set(); const tell = () => installSubs.forEach((f) => f());
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptEvent = e; tell(); }); window.addEventListener('appinstalled', () => { promptEvent = null; tell(); });
export const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export function useInstall() { const [, r] = useState(0); useEffect(() => { const f = () => r((x) => x + 1); installSubs.add(f); return () => installSubs.delete(f); }, []);
  return { hidden: standalone(), start: async () => { if (promptEvent) { const e = promptEvent; promptEvent = null; await e.prompt(); await e.userChoice; tell(); return; } window.dispatchEvent(new CustomEvent('install-help')); } }; }
/* scenario n opens only when the one before it is at 100% */
export const isOpen = (sc, i) => i === 0 || sc[scenarios[i].id] === 100 || sc[scenarios[i - 1].id] === 100;
