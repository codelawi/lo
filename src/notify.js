import { useEffect, useState } from 'react';
import { load, save, toast, standalone, isIOS } from './lib.js';
// Daily "Did you know" notification. The server keeps only the address of the device and its time zone.
const api = './push/'; const subs = new Set(); let on = null; const tell = (v) => { on = v; subs.forEach((f) => f(v)); };
const able = () => import.meta.env.PROD && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// iPhone allows notifications only after the app is on the Home Screen
const needsInstall = () => isIOS() && !standalone();
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const post = async (s, active) => { const r = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: s.endpoint, on: active, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' }) }); if (!r.ok) throw new Error(r.status); };
const subscribe = async (g) => {
  const r = await fetch(api, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); const key = bytes((await r.json()).key);
  let s = await g.pushManager.getSubscription(); const old = s?.options.applicationServerKey;
  if (old && String(new Uint8Array(old)) !== String(key)) { await s.unsubscribe(); s = null; } // the server has a new key
  s ??= await g.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }); await post(s, true); save('pushday', new Date().toDateString());
};
// The service worker cannot read the app's settings, so the language is left where it can
export const tellLang = (lang) => { if ('caches' in window) caches.open('prefs').then((c) => c.put('./prefs/lang', new Response(JSON.stringify(lang)))).catch(() => {}); };
export async function startNotify(go) {
  if (!('serviceWorker' in navigator)) return; navigator.serviceWorker.addEventListener('message', (e) => { if (typeof e.data?.go === 'string') go(e.data.go); });
  if (!able()) return tell(false);
  try { const g = await navigator.serviceWorker.ready, s = await g.pushManager.getSubscription(), ok = !!s && Notification.permission === 'granted'; tell(ok);
    // once a day, so the server always has the right address and time zone
    if (ok && load('pushday', '') !== new Date().toDateString()) await subscribe(g); } catch { /* no internet: next time */ }
}
async function turnOn(ar) {
  if (needsInstall()) { window.dispatchEvent(new CustomEvent('install-help')); return toast(ar ? 'على iPhone ثبّت التطبيق أولاً ثم فعّل الإشعارات منه' : 'On iPhone, install the app first, then turn this on inside it'); }
  if (!able()) return toast(ar ? 'هذا المتصفح لا يدعم الإشعارات' : 'This browser does not support notifications');
  if (await Notification.requestPermission() !== 'granted') return toast(ar ? 'الإشعارات محظورة. اسمح بها من إعدادات الجهاز أو المتصفح' : 'Notifications are blocked. Allow them in your device or browser settings');
  tell(true);
  try { const g = await navigator.serviceWorker.ready; await subscribe(g); g.active.postMessage('fact'); toast(ar ? 'تم التفعيل. ستصلك معلومة كل يوم' : 'Done. You will get one fact a day'); }
  catch { tell(false); toast(ar ? 'تعذر التفعيل. تحقق من الإنترنت وحاول مجدداً' : 'That did not work. Check your internet and try again'); }
}
async function turnOff() {
  tell(false); try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) { await post(s, false).catch(() => {}); await s.unsubscribe(); } } catch { /* already off */ }
}
export function useNotify() {
  const [v, set] = useState(on); useEffect(() => { set(on); subs.add(set); return () => subs.delete(set); }, []);
  const ar = document.documentElement.lang === 'ar';
  return { on: !!v, offer: v === false && able() && !needsInstall() && Notification.permission !== 'denied', set: (x) => x ? turnOn(ar) : turnOff() };
}
