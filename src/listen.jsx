import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Headphones, LoaderCircle, WifiOff } from 'lucide-react';
import { useT, useLang, useStore } from './lib.js';
import times from './content/audio.json'; import speech from './content/speech.json';
// The device's own voice reads the lesson. Without one, a recording is played: those stay on the website, are never saved with the app, and need internet
const SPEED = [1, 1.25, 1.5, 0.75];
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function Listen({ id, title }) {
  const t = useT(), lang = useLang(), v = useVoice(lang), [rec, sr] = useState(false), own = speech[id] && v !== undefined;
  if (!times.len[id]) return null; const dev = own && v && !rec;
  return <>{dev ? <Device key={id + lang} parts={speech[id][lang]} v={v} lang={lang} /> : <Player key={id + lang} id={id} lang={lang} title={title} />}
    {own && (v ? <div className="lsw" role="group" aria-label={t('Voice || الصوت')}><button aria-pressed={!rec} onClick={() => sr(false)}>{t('Device voice || صوت الجهاز')}</button><button aria-pressed={rec} onClick={() => sr(true)}>{t('Recording || التسجيل')}</button></div> : <p className="lno">{t('This device has no English voice, so the recording is used. || لا يوجد صوت عربي على هذا الجهاز، لذلك يُستخدم التسجيل.')}</p>)}</>;
}
// The best voice on this device: undefined = still looking, null = none
const S = window.speechSynthesis;
function pick(l) {
  const V = (S?.getVoices() || []).filter((x) => x.lang.toLowerCase().startsWith(l) && (navigator.onLine || x.localService));
  const pt = (x) => (/natural|premium|enhanced|neural|siri/i.test(x.name) ? 8 : 0) + (/google/i.test(x.name) ? 4 : 0) + (/samantha|daniel|majed|maged|tarik|laila/i.test(x.name) ? 3 : 0) + (/^en.(us|gb)/i.test(x.lang) ? 1 : 0) + (x.default ? 1 : 0);
  return V.sort((a, b) => pt(b) - pt(a))[0] || null;
}
function useVoice(l) {
  const [v, set] = useState(() => (S ? pick(l) || undefined : null));
  useEffect(() => { if (!S) return; const f = () => set((o) => pick(l) || o); f(); S.addEventListener?.('voiceschanged', f); const w = setTimeout(() => set((o) => pick(l) || o || null), 1500); return () => { S.removeEventListener?.('voiceschanged', f); clearTimeout(w); }; }, [l]);
  return v;
}
function Device({ parts, v, lang }) {
  const t = useT(), run = useRef({ n: 0 }); const [on, son] = useState(false), [i, si] = useState(0), [bad, sb] = useState(false), [sp, ssp] = useStore('speed', 1);
  const stop = () => { const r = run.current; r.n++; clearTimeout(r.w); clearTimeout(r.g); const busy = S.speaking || S.pending; if (busy) S.cancel(); return busy; };
  useEffect(() => { addEventListener('pagehide', stop); return () => { removeEventListener('pagehide', stop); stop(); }; }, []);
  const from = (k, rate = sp) => {
    const busy = stop(), r = run.current, me = r.n; son(true); sb(false);
    const fail = () => { if (r.n === me) { stop(); son(false); sb(true); } };
    const next = (j, again) => {
      if (r.n !== me) return; if (j >= parts.length) { son(false); si(0); return; } si(j);
      const [text, speed, gap, en] = parts[j], u = r.u = new SpeechSynthesisUtterance(text), w = en && lang === 'ar' ? pick('en') || v : v; u.voice = w; u.lang = w.lang; u.rate = speed * rate;
      u.onend = () => { if (r.n === me) r.w = setTimeout(() => next(j + 1), gap / rate); }; u.onerror = fail; u.onstart = () => clearTimeout(r.g);
      // Some browsers silently skip a line: ask once more, then say so
      clearTimeout(r.g); r.g = setTimeout(() => { if (r.n !== me) return; if (again) return fail(); u.onend = u.onerror = null; S.cancel(); r.w = setTimeout(() => next(j, true), 150); }, 4000); S.speak(u);
    };
    si(k); if (busy) r.w = setTimeout(() => next(k), 150); else next(k); // Chrome loses a line that comes right after a stop
  };
  const open = on || i > 0;
  return <div className="listen" role="group" aria-label={t('Listen to the lesson || استمع إلى الدرس')}>
    <button className="lp" onClick={() => { if (on) { stop(); son(false); } else from(i); }} aria-label={on ? t('Pause || إيقاف مؤقت') : t('Listen to the lesson || استمع إلى الدرس')}>{on ? <Pause size={22} /> : <Play size={22} />}</button>
    {open && !bad ? <><input type="range" dir="ltr" min="0" max={parts.length - 1} value={i} onChange={(e) => { const k = +e.target.value; si(k); if (on) { stop(); run.current.w = setTimeout(() => from(k), 300); } }} style={{ '--p': (i / (parts.length - 1)) * 100 + '%' }} aria-label={t('Position || الموضع')} /><bdi dir="ltr" className="lt">{i + 1} / {parts.length}</bdi><button className="ls" onClick={() => { const x = SPEED[(SPEED.indexOf(sp) + 1) % 4]; ssp(x); if (on) from(i, x); }} aria-label={t('Speed || السرعة') + ' ' + sp}><bdi dir="ltr">{sp}×</bdi></button></>
      : <div className="lx" role="status"><b><Headphones size={16} />{bad ? t('The device voice stopped || توقف صوت الجهاز') : t('Listen to the lesson || استمع إلى الدرس')}</b><span>{bad ? t('Try again, or choose Recording. || حاول مجدداً أو اختر التسجيل.') : <bdi>{v.name}</bdi>}</span></div>}
  </div>;
}
function Player({ id, lang, title }) {
  const t = useT(), el = useRef(null); const [st, set] = useState('idle'), [at, sat] = useState(0), [sp, ssp] = useStore('speed', 1); const len = times.len[id][lang === 'ar' ? 0 : 1], src = `audio/${lang}/${id.replace('/', '-')}.m4a?v=${times.v}`;
  useEffect(() => { const a = el.current; return () => { a.pause(); a.removeAttribute('src'); a.load(); session('ambient'); if (navigator.mediaSession) navigator.mediaSession.metadata = null; }; }, []);
  useEffect(() => { el.current.defaultPlaybackRate = el.current.playbackRate = sp; }, [sp]);
  const fail = (e) => { if (e?.name === 'AbortError') return; const a = el.current; if (!a) return; if (a.currentTime) sat(a.currentTime); set(navigator.onLine ? 'error' : 'off'); };
  const toggle = () => {
    const a = el.current; if (st === 'play' || st === 'wait') { a.pause(); return set('pause'); }
    if (!navigator.onLine && st !== 'pause') return set('off');
    session('playback'); if (!a.getAttribute('src') || a.error) { a.src = src; a.currentTime = at; } if (a.ended || at >= len) a.currentTime = 0; a.playbackRate = sp; set('wait');
    if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title, artist: 'LO Academy' });
    a.play().catch(fail);
  };
  const seek = (v) => { sat(v); const a = el.current; if (a.getAttribute('src')) a.currentTime = v; };
  const busy = st === 'play' || st === 'wait', bad = st === 'off' || st === 'error', open = st !== 'idle' && !bad;
  return <div className={'listen' + (open ? ' open' : '')} role="group" aria-label={t('Listen to the lesson || استمع إلى الدرس')}>
    <audio ref={el} preload="none" onPlaying={() => set('play')} onWaiting={() => set((x) => x === 'pause' ? x : 'wait')} onPause={() => set((x) => x === 'play' ? 'pause' : x)} onEnded={() => { set('pause'); sat(0); session('ambient'); }} onError={() => el.current?.getAttribute('src') && fail()} onTimeUpdate={(e) => sat(e.target.currentTime)} />
    <button className="lp" onClick={toggle} aria-label={busy ? t('Pause || إيقاف مؤقت') : t('Listen to the lesson || استمع إلى الدرس')}>{st === 'wait' ? <LoaderCircle size={22} className="turn" /> : busy ? <Pause size={22} /> : <Play size={22} />}</button>
    {open ? <><input type="range" dir="ltr" min="0" max={len} step="1" value={Math.min(at, len)} onChange={(e) => seek(+e.target.value)} style={{ '--p': (at / len) * 100 + '%' }} aria-label={t('Position || الموضع')} aria-valuetext={clock(at)} /><bdi dir="ltr" className="lt">{clock(at)} / {clock(len)}</bdi><button className="ls" onClick={() => ssp(SPEED[(SPEED.indexOf(sp) + 1) % 4])} aria-label={t('Speed || السرعة') + ' ' + sp}><bdi dir="ltr">{sp}×</bdi></button></>
      : <div className="lx" role="status">{bad ? <><b><WifiOff size={16} />{st === 'off' ? t('Listening needs internet || الاستماع يحتاج إلى اتصال بالإنترنت') : t('The recording did not open || لم يُفتح التسجيل')}</b><span>{st === 'off' ? t('The rest of the lesson works offline. || بقية الدرس تعمل دون اتصال.') : t('Check the connection, then press play again. || تحقق من الاتصال ثم اضغط تشغيل مجدداً.')}</span></> : <><b><Headphones size={16} />{t('Listen to the lesson || استمع إلى الدرس')}</b><span><bdi dir="ltr">{clock(len)}</bdi> · {t('needs internet || يحتاج إلى اتصال')}</span></>}</div>}
  </div>;
}
// iPhone: play even when the silent switch is on, then give the sound back to the app
const session = (x) => { try { if (navigator.audioSession) navigator.audioSession.type = x; } catch { /* older phone */ } };
