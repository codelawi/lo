// Sounds and vibration. Every sound is made in code, so there are no audio files and it works offline.
const on = (k) => { try { return localStorage.getItem('lo:' + k) !== 'false'; } catch { return true; } };
// tone: [frequency, start, length, loudness, wave, glide to]   vib: Android pattern in ms   ticks: iPhone taps at these times
const F = {
  tap: { s: [[1150, 0, 0.035, 0.1, 'sine', 800]], vib: 6, ticks: [0] },
  tab: { s: [[660, 0, 0.05, 0.12, 'sine', 740]], vib: 6, ticks: [0] },
  push: { s: [[520, 0, 0.07, 0.09, 'sine', 720]], vib: 6, ticks: [0] },
  back: { s: [[720, 0, 0.07, 0.09, 'sine', 500]], vib: 6, ticks: [0] },
  on: { s: [[620, 0, 0.05, 0.12], [930, 0.05, 0.09, 0.12]], vib: 10, ticks: [0] },
  off: { s: [[760, 0, 0.05, 0.1], [520, 0.05, 0.08, 0.1]], vib: 6, ticks: [0] },
  select: { s: [[880, 0, 0.05, 0.11, 'triangle']], vib: 7, ticks: [0] },
  sheet: { n: [[500, 1400, 0, 0.13, 0.2]], vib: 6, ticks: [0] },
  flip: { n: [[1800, 700, 0, 0.1, 0.2]], vib: 6, ticks: [0] },
  alert: { s: [[587, 0, 0.12, 0.13, 'triangle'], [440, 0.11, 0.18, 0.13, 'triangle']], vib: [12, 60, 12], ticks: [0, 110] },
  good: { s: [[659, 0, 0.1, 0.14, 'triangle'], [988, 0.09, 0.24, 0.14, 'triangle']], vib: [10, 50, 14], ticks: [0, 90] },
  mid: { s: [[587, 0, 0.1, 0.13, 'triangle'], [587, 0.13, 0.14, 0.11, 'triangle']], vib: [14, 60, 14], ticks: [0, 130] },
  bad: { s: [[233, 0, 0.13, 0.16, 'triangle'], [175, 0.12, 0.26, 0.17, 'triangle']], vib: [28, 50, 28, 50, 28], ticks: [0, 80, 160] },
  win: { s: [[523, 0, 0.14, 0.13, 'triangle'], [659, 0.1, 0.14, 0.13, 'triangle'], [784, 0.2, 0.14, 0.13, 'triangle'], [1047, 0.3, 0.55, 0.15, 'triangle'], [1319, 0.3, 0.5, 0.06]], vib: [12, 70, 12, 70, 12, 70, 45], ticks: [0, 100, 200, 300] },
  low: { s: [[494, 0, 0.14, 0.12, 'triangle'], [392, 0.14, 0.3, 0.12, 'triangle']], vib: [20, 70, 20], ticks: [0, 140] },
  tick: { s: [[1400, 0, 0.025, 0.07, 'square']], vib: 5, ticks: [0] },
  drive: { s: [[392, 0, 0.09, 0.1, 'triangle', 440], [523, 0.08, 0.12, 0.1, 'triangle']], vib: [8, 50, 8], ticks: [0] },
  fly: { n: [[250, 1500, 0, 1.5, 0.24]], vib: [10, 40, 16, 40, 24], ticks: [0, 120, 240] },
  arrive: { s: [[784, 0, 0.09, 0.12, 'triangle'], [1175, 0.08, 0.2, 0.1, 'triangle']], vib: 14, ticks: [0] },
};
let ctx, noise, rest, last = 0;
function audio() {
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null; // browsers allow sound only after the first touch
  if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* older phone */ } ctx = new A({ latencyHint: 'interactive' }); }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  clearTimeout(rest); rest = setTimeout(() => ctx.suspend().catch(() => {}), 8000); // sleep when unused, to save battery
  return ctx;
}
const shape = (c, t, len, vol) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.008, len / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(c.destination); return g; };
function play(f, step) {
  const c = audio(); if (!c) return; const t0 = c.currentTime + 0.005, up = 2 ** (step / 12);
  for (const [hz, at, len, vol, wave = 'sine', to] of f.s || []) { const o = c.createOscillator(); o.type = wave; o.frequency.setValueAtTime(hz * up, t0 + at); if (to) o.frequency.exponentialRampToValueAtTime(to * up, t0 + at + len); o.connect(shape(c, t0 + at, len, vol)); o.start(t0 + at); o.stop(t0 + at + len + 0.02); }
  for (const [a, b, at, len, vol] of f.n || []) { // soft air sound for sheets, cards and the plane
    if (!noise) { noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(), t = t0 + at; s.buffer = noise; q.type = 'bandpass'; q.Q.value = 0.9; q.frequency.setValueAtTime(a, t); q.frequency.exponentialRampToValueAtTime(b, t + len * 0.6); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(q).connect(g).connect(c.destination); s.start(t); s.stop(t + len + 0.02);
  }
}
// iPhones have no vibration command for websites, but they tap when a system switch changes. So change a hidden one.
let sw; const iosTap = () => { if (!sw) { sw = document.createElement('label'); sw.className = 'hsw'; sw.setAttribute('aria-hidden', 'true'); sw.style.display = 'none'; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; sw.append(i); document.body.append(sw); } sw.click(); };
export const canBuzz = () => matchMedia('(pointer: coarse)').matches;
export function feel(name = 'tap', step = 0) {
  const f = F[name] || F.tap; last = performance.now();
  if (on('sound')) try { play(f, step); } catch { /* never let a sound stop the app */ }
  if (on('buzz') && canBuzz()) try { if (navigator.vibrate) navigator.vibrate(f.vib); else f.ticks.forEach((ms) => ms ? setTimeout(iosTap, ms) : iosTap()); } catch { /* not supported */ }
  last = performance.now(); // starting the audio the first time can be slow
}
// Anything pressed that did not already make its own sound gets a light one
window.addEventListener('click', (e) => {
  const el = e.target.closest?.('a,button,summary,input[type=checkbox]'); if (!el || el.closest('.hsw') || performance.now() - last < 60) return;
  if (el.matches('.play')) return; // the horn signals play their own sound
  if (el.matches('input')) return feel(el.checked ? 'on' : 'off');
  feel(el.closest('.tabs,.side-nav') ? 'tab' : el.matches('a') ? 'push' : 'tap');
});
