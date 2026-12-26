import { createRoot } from 'react-dom/client';
import { useEffect, useLayoutEffect, useState, Component } from 'react';
import { Home, GraduationCap, ClipboardCheck, Target, FileText, Library, Search, BookA, NotebookPen, Zap, Languages, Ellipsis, Map as MapI, ChevronLeft, Download } from 'lucide-react';
import '@fontsource/ibm-plex-sans/latin-400.css'; import '@fontsource/ibm-plex-sans/latin-500.css'; import '@fontsource/ibm-plex-sans/latin-600.css'; import '@fontsource/ibm-plex-sans/latin-700.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'; import '@fontsource/ibm-plex-sans-arabic/arabic-500.css'; import '@fontsource/ibm-plex-sans-arabic/arabic-600.css'; import '@fontsource/ibm-plex-sans-arabic/arabic-700.css';
import './style.css'; import './ios.css'; import './intro.css';
import { Lang, useRoute, useStore, split, go, back, feel, toast, useInstall } from './lib.js';
import { Journey } from './journey.jsx'; import { Overlays } from './ui.jsx'; import { Intro, About } from './intro.jsx'; import { Watermark, Credit, sign } from './credit.jsx';
import * as P from './pages.jsx'; import { Practice } from './practice.jsx'; import { Forms, Log } from './forms.jsx'; import { LibraryPage, SearchPage } from './library.jsx'; import { Viewer } from './viewer.jsx';

const NAV = [['home', Home, 'Home || الرئيسية'], ['learn', GraduationCap, 'Learn || التعلّم'], ['map', MapI, 'Mission map || خريطة المهمة'], ['mission', ClipboardCheck, 'Checklists || قوائم المهام'], ['practice', Target, 'Practice || التدريب'], ['forms', FileText, 'Forms || النماذج'], ['quick', Zap, 'Quick tools || أدوات سريعة'], ['log', NotebookPen, 'My log || سجلي'], ['glossary', BookA, 'Glossary || المصطلحات'], ['library', Library, 'Library || المكتبة']];
class Safe extends Component { state = { e: null }; static getDerivedStateFromError(e) { return { e }; } componentDidUpdate(p) { if (p.k !== this.props.k && this.state.e) this.setState({ e: null }); }
  render() { return this.state.e ? <div className="empty"><h2>{split('This page could not open || تعذر فتح هذه الصفحة')[this.props.lang]}</h2><button className="btn" onClick={() => { go('home'); location.reload(); }}>{split('Go to Home || العودة إلى الرئيسية')[this.props.lang]}</button></div> : this.props.children; } }
const TABS = [['home', Home, 'Home || الرئيسية'], ['learn', GraduationCap, 'Learn || التعلّم'], ['map', MapI, 'Map || الخريطة'], ['practice', Target, 'Practice || التدريب'], ['more', Ellipsis, 'More || المزيد']];
const TAB_OF = { mission: 'more', forms: 'more', quick: 'more', log: 'more', glossary: 'more', library: 'more', search: 'more', about: 'more' };
function App() {
  const [lang, setLang] = useStore('lang', (navigator.language || 'en').startsWith('ar') ? 'ar' : 'en'); const r = useRoute(); const [q, setQ] = useState(''); const [big, setBig] = useState(true); const [title, setTitle] = useState(''); const t = (s) => split(s)[lang]; const ins = useInstall(); const [sound, setSound] = useStore('sound', true);
  const VIEWS = { home: P.HomePage, learn: P.Learn, map: Journey, mission: P.Mission, practice: Practice, forms: Forms, quick: P.Quick, log: Log, glossary: P.Glossary, library: LibraryPage, search: SearchPage, more: P.More, about: About }; const page = VIEWS[r[0]] ? r[0] : 'home', V = VIEWS[page]; const root = ['home', 'learn', 'map', 'practice', 'more'].includes(page) && r.length === 1; const tab = TAB_OF[page] || page;
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; }, [lang]);
  useLayoutEffect(() => { const d = document.documentElement.dataset; d.page = page; d.read = page === 'learn' && r.length === 3 || page === 'forms' && r.length === 3 ? '1' : ''; if (page !== 'search') setQ(''); else setQ(r.slice(1).join('/')); }, [r]);
  // the large title shrinks into the bar when it scrolls away
  useEffect(() => { const f = () => { const h = document.querySelector('main h1:not(.vh)'); setTitle(h?.innerText || ''); setBig(!h || h.getBoundingClientRect().bottom > 52); }; f(); const k = setTimeout(f, 60); addEventListener('scroll', f, { passive: true }); return () => { clearTimeout(k); removeEventListener('scroll', f); }; }, [r, lang]);
  const tap = (k) => (e) => { feel('tab'); if (r[0] === k && r.length === 1) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); } };
  return <Lang.Provider value={lang}><a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main').focus(); }}>{t('Skip to content || انتقل إلى المحتوى')}</a>
    <header className={'top' + (big ? '' : ' small')}><a className="brand" href="#/home"><span className="flag">LO</span><b>{t('LO Academy || أكاديمية ضابط الارتباط')}</b></a>
      {!root && <button className="backb" onClick={() => back(r)}><ChevronLeft size={26} className="flip" />{t('Back || رجوع')}</button>}<span className="ttl" aria-hidden="true">{title}</span>
      <form className="find" role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) go('search/' + encodeURIComponent(q.trim())); }}><Search size={18} /><input type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search lessons and all files || ابحث في الدروس وكل الملفات')} aria-label={t('Search || بحث')} /></form>
      <a className="sicon" href="#/search" aria-label={t('Search || بحث')}><Search size={22} /></a><button className="lang" onClick={() => { feel('select'); setLang(lang === 'ar' ? 'en' : 'ar'); }} lang={lang === 'ar' ? 'en' : 'ar'} aria-label={lang === 'ar' ? 'English' : 'العربية'}><Languages size={18} /><span>{lang === 'ar' ? 'English' : 'العربية'}</span></button></header>
    <nav className="side-nav" aria-label={t('Main || الرئيسية')}>{NAV.map(([k, I, l]) => <a key={k} href={'#/' + k} aria-current={page === k ? 'page' : undefined}><I size={20} /><span>{t(l)}</span></a>)}{!ins.hidden && <button onClick={ins.start}><Download size={20} /><span>{t('Install the app || ثبّت التطبيق')}</span></button>}<label className="snd"><span>{t('Sounds || الأصوات')}</span><input type="checkbox" role="switch" className="sw" checked={sound} onChange={(e) => setSound(e.target.checked)} /></label><Credit /></nav>
    <main id="main" tabIndex="-1"><Safe k={r.join('/')} lang={lang}><V r={r} key={page} /></Safe>{page !== 'map' && page !== 'about' && <Credit />}</main>
    <nav className="tabs" aria-label={t('Tabs || التبويبات')}>{TABS.map(([k, I, l]) => <a key={k} href={'#/' + k} onClick={tap(k)} aria-current={tab === k ? 'page' : undefined}><I size={24} /><span>{t(l)}</span></a>)}</nav>
    <Viewer /><Overlays /><Watermark /><Intro /></Lang.Provider>;
}
document.addEventListener('touchstart', () => {}, { passive: true }); // lets iPhone show pressed states
sign(); createRoot(document.getElementById('root')).render(<App />);
if ('serviceWorker' in navigator && import.meta.env.PROD) { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('./sw.js').then((g) => document.addEventListener('visibilitychange', () => { if (!document.hidden) g.update().catch(() => {}); })).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; const ar = document.documentElement.lang === 'ar'; toast(ar ? 'يتوفر إصدار جديد' : 'A new version is ready', [ar ? 'تحديث' : 'Refresh', () => location.reload()]); }); }
