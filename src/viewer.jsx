import { useState, useEffect, useLayoutEffect, useRef, Fragment } from 'react';
import { ChevronLeft, ChevronRight, X, ExternalLink, Download, Languages } from 'lucide-react';
import { useT, useStore, docById, modules, forms } from './lib.js';
import { short } from './pages.jsx'; import translated from './content/translated.json';
// from: the lesson ("rdc/what") or form ("form/lema") that opened the page, so its lines can be highlighted
export const openDoc = (d, p = 1, from) => window.dispatchEvent(new CustomEvent('doc', { detail: { d, p, from } }));
const url = (d) => `./library/${d.id}.${d.ext}`; const abs = (x) => new URL(x, document.baseURI).href;
let lib; const pdfjs = () => (lib ??= import('./pdf.js').catch((e) => { lib = null; throw e; }));
const read = async (u, as) => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r[as](); };
const titleOf = (k) => { const [a, b] = k.split('/'); return (a === 'form' ? forms.find((f) => f.id === b) : modules.find((m) => m.id === a)?.lessons.find((l) => l.id === b))?.title; };
const MAX = 5, clamp = (z) => Math.max(1, Math.min(MAX, z));

/* Two fingers (or a trackpad pinch) zoom around the point between them. One finger scrolls as usual. The zoom is a CSS variable, so it follows the fingers without drawing the page again. */
function useZoom(box, open, done) {
  const z = useRef(1), wait = useRef(), cb = useRef(done); cb.current = done;
  const spot = (x, y) => { const a = box.current.firstElementChild.getBoundingClientRect(); return [(x - a.left) / a.width, (y - a.top) / a.height]; };
  const to = useRef((v, x, y, hold) => { const b = box.current, el = b?.firstElementChild; if (!el) return; v = clamp(v); const [u, w] = hold || spot(x, y); z.current = v; b.style.setProperty('--z', v); const c = el.getBoundingClientRect(); b.scrollLeft += c.left + u * c.width - x; b.scrollTop += c.top + w * c.height - y; clearTimeout(wait.current); wait.current = setTimeout(() => cb.current(v), 160); }).current;
  const mid = () => { const r = box.current.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  useEffect(() => { const b = box.current; if (!open || !b) return; let p, tap, drag, g, touch = false; const on = (n, f, o) => { b.addEventListener(n, f, o); return () => b.removeEventListener(n, f, o); };
    const two = (e) => { const [a, c] = e.touches; return { x: (a.clientX + c.clientX) / 2, y: (a.clientY + c.clientY) / 2, d: Math.hypot(a.clientX - c.clientX, a.clientY - c.clientY) || 1 }; };
    const off = [
      on('touchstart', (e) => { touch = true; if (e.touches.length === 2) { e.preventDefault(); p = two(e); p.z = z.current; p.at = spot(p.x, p.y); tap = null; } }, { passive: false }),
      on('touchmove', (e) => { if (!p || e.touches.length !== 2) return; e.preventDefault(); const n = two(e); to(p.z * n.d / p.d, n.x, n.y, p.at); }, { passive: false }),
      on('touchend', (e) => { if (e.touches.length < 2) p = null; }), on('touchcancel', () => { p = null; }),
      on('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); to(z.current * Math.exp(-Math.max(-50, Math.min(50, e.deltaY)) / 100), e.clientX, e.clientY); }, { passive: false }),
      on('gesturestart', (e) => { e.preventDefault(); g = z.current; }), on('gesturechange', (e) => { e.preventDefault(); if (!touch) to(g * e.scale, e.clientX, e.clientY); }),
      on('click', (e) => { if (e.target.closest('button,a') || (!touch && !e.target.closest('.pg'))) return; const n = { t: e.timeStamp, x: e.clientX, y: e.clientY }; if (tap && n.t - tap.t < 320 && Math.hypot(n.x - tap.x, n.y - tap.y) < 30) { tap = null; to(z.current > 1.05 ? 1 : 2, n.x, n.y); } else tap = n; }),
      on('mousedown', (e) => { touch = false; if (e.button || z.current <= 1 || !e.target.closest('.pg')) return; e.preventDefault(); drag = { x: e.clientX, y: e.clientY }; b.classList.add('grab'); })];
    const mv = (e) => { if (!drag) return; b.scrollLeft -= e.clientX - drag.x; b.scrollTop -= e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; }, up = () => { drag = null; b.classList.remove('grab'); }; window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
    return () => { off.forEach((f) => f()); clearTimeout(wait.current); window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); }; }, [open]);
  return { z, by: (k) => to(z.current * k, ...mid()), reset: () => { z.current = 1; clearTimeout(wait.current); box.current?.style.setProperty('--z', 1); cb.current(1); } };
}
// Coordinates and ranges keep their left-to-right order inside Arabic text
const LTR = /([±+-]?[A-Za-z\d.]+°[\w.°'"’”]*(?: (?:M|\d)[\w.°'"’”]*)*|\d+[-–]\d+|\d+ ?[x×] ?\d+)/;
const Ar = ({ s }) => !/[\u0600-\u06ff]/.test(s) ? <bdi dir="ltr" className={s.length < 24 ? 'nb' : undefined}>{s}</bdi> : s.split(LTR).map((x, i) => i % 2 ? <bdi key={i} dir="ltr" className="nb">{x}</bdi> : x);
// The Arabic page: sentences of one paragraph stay together, and the lines the lesson uses are marked
function Arabic({ rows, tables = [], hl }) {
  const on = new Set(hl), start = new Map(tables.map((x) => [x[0].find((c) => c.length)[0], x])), inside = new Set(tables.flat(3));
  const text = (ids) => { const G = []; ids.forEach((i) => { const r = rows[i], g = G.at(-1); if (g && g.k === r[0] && g.b === r[1]) g.a.push(i); else G.push({ k: r[0], b: r[1], a: [i] }); }); return G.map((g) => { const E = g.k === 'h' ? 'h3' : 'p'; return <E key={g.a[0]} className={'k' + g.k}>{g.a.map((i, j) => <Fragment key={i}>{j > 0 && ' '}{on.has(i) ? <mark><Ar s={rows[i][2]} /></mark> : <Ar s={rows[i][2]} />}</Fragment>)}</E>; }); };
  const out = []; let run = []; const flush = () => { if (run.length) out.push(...text(run)); run = []; };
  rows.forEach((_, i) => { if (start.has(i)) { flush(); out.push(<div className="tw" key={'t' + i}><table><tbody>{start.get(i).map((r, n) => <tr key={n}>{r.map((c, k) => <td key={k}>{text(c)}</td>)}</tr>)}</tbody></table></div>); } else if (!inside.has(i)) run.push(i); }); flush();
  return <div className="artx" dir="rtl" lang="ar">{out}</div>;
}
const rowsOn = (html, hl) => { const on = new Set(hl); let i = -1; return html.replace(/<tr>/g, (x) => on.has(++i) ? '<tr class="on">' : x); };

export function Viewer() {
  const t = useT(); const [s, set] = useState(null); const [file, sf] = useState(null); const [tr, st] = useState(null); const [err, se] = useState(false); const [run, sr] = useState(0); const [sharp, sh] = useState(1); const [drawn, sd] = useState(''); const [want, sw] = useStore('doclang', 'en'); const ref = useRef(), box = useRef(), dlg = useRef(), at = useRef('');
  const id = s?.d, d = docById[id], xl = d && d.ext !== 'pdf', zoom = useZoom(box, !!s, sh);
  useEffect(() => { const h = (e) => { if (!docById[e.detail.d]) return; at.current = ''; set(e.detail); }; const c = () => set(null); window.addEventListener('doc', h); window.addEventListener('hashchange', c); return () => { window.removeEventListener('doc', h); window.removeEventListener('hashchange', c); }; }, []);
  // file and tr always carry the id they belong to, so a page is never drawn from the document opened before it
  useEffect(() => { if (!id) return; if (!dlg.current.open) dlg.current.showModal(); let live = true, task; sf(null); se(false); sd(''); zoom.reset();
    (async () => { if (xl) { const sheets = await read(`./sheets/${id}.json`, 'json'); return live && sf({ id, sheets }); }
      const [m, data] = await Promise.all([pdfjs(), read(url(d), 'arrayBuffer')]); if (!live) return; task = m.getDocument({ data, wasmUrl: abs('pdfjs/wasm/'), standardFontDataUrl: abs('pdfjs/fonts/') }); const pdf = await task.promise; if (live) sf({ id, pdf }); })().catch((e) => { if (live) { console.error(e); se(true); } });
    return () => { live = false; task?.destroy(); }; }, [id, run]);
  useEffect(() => { if (!id || !translated[id]) return; let live = true; st(null); read(`./tr/${id}.json`, 'json').then((x) => live && st({ id, x }), (e) => { console.error(e); if (live) st({ id }); }); return () => { live = false; }; }, [id, run]);

  const native = d?.g === 'arabic', has = !!translated[id]?.includes(s?.p), wait = has && tr?.id !== id, x = tr && tr.id === id ? tr.x : null, ar = want === 'ar' && !native && has && !!x; // Arabic is on the screen
  const hl = (s?.from && x?.m[s.from]?.[s.p]) || [], key = s ? `${id}:${s.p}:${ar}` : '';
  const sheet = xl && (ar ? x.s : file?.id === id ? file.sheets : null)?.[s.p - 1]; const ready = xl ? !!sheet : ar || drawn === `${id}:${s?.p}`;
  useEffect(() => { if (ar || wait && want === 'ar' || !file?.pdf || file.id !== id) return; let job, live = true;
    (async () => { const pg = await file.pdf.getPage(Math.min(s.p, file.pdf.numPages)); if (!live || !ref.current) return; const one = pg.getViewport({ scale: 1 }), hold = ref.current.parentElement; hold.style.aspectRatio = `${one.width} / ${one.height}`; const k = hold.clientWidth / one.width, dpr = Math.min(window.devicePixelRatio || 1, 2); let vp = pg.getViewport({ scale: k * dpr }); const big = vp.width * vp.height / 12e6; if (big > 1) vp = pg.getViewport({ scale: k * dpr / Math.sqrt(big) }); /* iPhones refuse larger pictures */
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; job = pg.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: vp }); await job.promise; if (live && ref.current) { ref.current.replaceChildren(c); sd(`${id}:${s.p}`); } })().catch((e) => { if (live && e?.name !== 'RenderingCancelledException') { console.error(e); se(true); } });
    return () => { live = false; job?.cancel(); }; }, [file, id, s?.p, sharp, ar, wait, want]);
  // A page opens at its first highlighted line
  useLayoutEffect(() => { const b = box.current; if (!b || !ready || (s.from && wait)) return; const k = key + s.from; if (at.current === k) return; at.current = k; const m = b.querySelector('mark,.hl,tr.on'); b.scrollTop = m ? b.scrollTop + m.getBoundingClientRect().top - b.getBoundingClientRect().top - Math.min(90, b.clientHeight / 5) : 0; if (!m) b.scrollLeft = 0; });
  if (!s) return null;
  const n = xl ? file?.sheets?.length || translated[id]?.length || 1 : d.n || 1, mv = (k) => { const p = Math.max(1, Math.min(n, s.p + k)); if (p !== s.p) set({ ...s, p }); };
  const head = s.from && titleOf(s.from), fail = err && !ar, open = !fail && !ready;
  const note = want === 'ar' && !native && !wait && !ar ? t('This page has no Arabic version, so the original is shown. The pages used in the lessons are translated. || لا توجد نسخة عربية لهذه الصفحة، فيظهر الأصل. الصفحات المستخدمة في الدروس مترجمة.') : ar ? t('Translation to help you. The English original is the reference. || ترجمة للمساعدة. المرجع هو الأصل الإنجليزي.') : '';
  const keys = (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'ArrowRight') mv(1); if (e.key === 'ArrowLeft') mv(-1); if (e.key === '+' || e.key === '=') zoom.by(1.25); if (e.key === '-') zoom.by(0.8); if (e.key === '0') zoom.reset(); };
  return <dialog ref={dlg} className="viewer" dir="ltr" onClose={(e) => { if (!e.currentTarget.open) set(null); }} onKeyDown={keys} aria-label={short(d.id)}><header><b>{d.g === 'arabic' || d.id === 'uc' ? d.t : short(d.id)}</b><div>{!native && <button className="vlang" onClick={() => sw(want === 'ar' ? 'en' : 'ar')} aria-label={want === 'ar' ? t('Show the file in English || اعرض الملف بالإنجليزية') : t('Show the file in Arabic || اعرض الملف بالعربية')}><Languages size={18} /><span lang={want === 'ar' ? 'en' : 'ar'}>{want === 'ar' ? 'English' : 'العربية'}</span></button>}<a href={xl ? url(d) : `${url(d)}#page=${s.p}`} target="_blank" rel="noreferrer" download={xl ? `${d.t}.${d.ext}` : undefined} aria-label={xl ? t('Download the Excel file || نزّل ملف Excel') : t('Open the full file || افتح الملف كاملاً')}>{xl ? <Download size={18} /> : <ExternalLink size={18} />}</a><button onClick={() => { dlg.current.classList.add('out'); setTimeout(() => set(null), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240); }} aria-label={t('Close || إغلاق')}><X size={20} /></button></div></header>
    <div className="vinfo" dir={t('ltr || rtl')}>{head && !wait && <p>{hl.length > 0 ? <><i />{s.from.startsWith('form/') ? t('Highlighted: used in the form || المظلّل: مستخدم في نموذج') : t('Highlighted: used in the lesson || المظلّل: مستخدم في درس')} <b>{t(head)}</b></> : t('No line on this page is used in this lesson. || لا يوجد في هذه الصفحة سطر مستخدم في هذا الدرس.')}</p>}{note && <p className="muted">{note}</p>}</div>
    <div className="vbox" ref={box}>{fail ? <div className="empty"><p>{navigator.onLine ? t('This file could not be opened. || تعذر فتح هذا الملف.') : t('You are offline and this file is not saved yet. Use “Save all files” in the Library when you are online. || أنت دون اتصال وهذا الملف غير محفوظ بعد. استخدم “حفظ كل الملفات” في المكتبة عند الاتصال.')}</p><button className="btn" onClick={() => sr(run + 1)}>{t('Try again || حاول مرة أخرى')}</button></div>
      : xl ? (sheet ? <div className="xl" dir={ar ? 'rtl' : 'ltr'} key={key}><p className="muted">{sheet[0]} · {t('Text view. Pictures and layout are in the Excel file. || عرض نصي. الصور والتنسيق في ملف Excel.')}</p><div dangerouslySetInnerHTML={{ __html: rowsOn(sheet[1], hl) }} /></div> : null)
      : ar ? <Arabic key={key} rows={x.p[s.p]} tables={x.t?.[s.p]} hl={hl} />
      : <div className="pg" key={id}><div ref={ref} />{ready && hl.flatMap((i) => { const r = x.p[s.p][i][3]; return Array.from({ length: r.length / 4 }, (_, j) => <i key={i + '.' + j} className="hl" style={{ left: r[j * 4] / 10 - 0.4 + '%', top: r[j * 4 + 1] / 10 - 0.15 + '%', width: r[j * 4 + 2] / 10 + 0.8 + '%', height: r[j * 4 + 3] / 10 + 0.3 + '%' }} />); })}</div>}{open && <p className="vload muted">{t('Opening… || جارٍ الفتح…')}</p>}</div>
    <footer><button onClick={() => mv(-1)} disabled={s.p <= 1} aria-label={t('Previous page || الصفحة السابقة')}><ChevronLeft /></button><span>{s.p} / {n}</span><button onClick={() => mv(1)} disabled={s.p >= n} aria-label={t('Next page || الصفحة التالية')}><ChevronRight /></button></footer></dialog>;
}
