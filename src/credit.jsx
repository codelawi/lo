import { useT } from './lib.js';
// The developer's name, kept as numbers so a simple find-and-replace in a copied build does not remove it
const S = (a) => String.fromCharCode(...a); export const DEV = S([77, 111, 97, 116, 104, 32, 72, 105, 106, 97, 122, 105]), DEV_AR = S([1605, 1593, 1575, 1584, 32, 1581, 1580, 1575, 1586, 1610]);
export const useDev = () => useT()(`${DEV} || ${DEV_AR}`);
const tile = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='300' height='210'><g font-family='sans-serif' font-size='13' font-weight='600' fill='#14263a'><text transform='translate(20 120) rotate(-24)'>${DEV}</text><text transform='translate(170 205) rotate(-24)'>LO Academy</text></g></svg>`)}")`;
export const Watermark = () => <div className="wmark" aria-hidden="true" style={{ backgroundImage: tile }} />;
export const Credit = () => { const t = useT(); return <a className="credit" href="#/about">{t('Developed by || تطوير')} <b>{useDev()}</b></a>; };
export const sign = () => { try { console.log(`%cLO Academy%c\n© 2026 ${DEV}. Designed and developed by ${DEV}.`, 'font:700 18px sans-serif;color:#0a6ebd', 'font:13px sans-serif'); document.documentElement.setAttribute('data-developer', DEV); } catch { /* ignore */ } };
