// Bonbon Tycoon – Klänge und fröhliche Fabrikmusik, alles im Browser erzeugt.
let vol = { musik: 1, effekte: 1 }, ac, out, mus, on = { snd: 1, mus: 1 }, timer, step = 0, next = 0, ton = 0;
export function start() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { ac = new A(); } catch { return; }
    out = ac.createGain(); out.gain.value = .5 * vol.effekte; out.connect(ac.destination);
    mus = ac.createGain(); mus.gain.value = 0; mus.connect(ac.destination); set(on);
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
}
export function set(o) {
  on = { snd: o.snd, mus: o.mus }; if (!ac) return;
  mus.gain.setTargetAtTime(on.mus ? .11 * vol.musik : 0, ac.currentTime, .4); clearInterval(timer);
  if (on.mus) { next = ac.currentTime + .1; timer = setInterval(musik, 180); }
}
export function volume(v) { vol = v; if (!ac) return; out.gain.setTargetAtTime(.5 * v.effekte, ac.currentTime, .05); mus.gain.setTargetAtTime(on.mus ? .11 * v.musik : 0, ac.currentTime, .05); }
export const stadt = n => { ton = [0, 3, -4, -2, 5, 2][n % 6]; };
export function pause(p) { if (ac) (p ? ac.suspend() : ac.resume()).catch(() => {}); }
function tone(f, t, d, type = 'sine', v = .2, to = 0, dest = out) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.015, d / 4)); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .05);
}
const last = {};
export function play(n, h = 0) {
  if (!ac || !on.snd || ac.state !== 'running') return;
  const t = ac.currentTime; if (t - (last[n] || 0) < .06) return; last[n] = t;
  const seq = (a, d, ty, v, l = .2) => a.forEach((f, i) => tone(f, t + i * d, l, ty, v));
  switch (n) {
    case 'tipp': tone(430 + Math.random() * 60, t, .09, 'sine', .22, 700); break;
    case 'geld': tone(1320, t, .07, 'sine', .035); tone(1760, t + .04, .12, 'sine', .035); break;
    case 'gold': seq([1047, 1319, 1568, 2093], .05, 'sine', .13, .25); break;
    case 'kiste': tone(170, t, .12, 'triangle', .3, 90); tone(520, t + .06, .1, 'triangle', .14, 780); break;
    case 'nimm': tone(500, t, .06, 'sine', .15, 640); break;
    case 'lege': tone(300, t, .09, 'triangle', .24, 190); break;
    case 'verb': { const f = 330 * Math.pow(1.0595, Math.min(24, h * 1.5)); seq([f, f * 1.26, f * 1.5, f * 2], .055, 'triangle', .2, .22); break; }
    case 'kauf': tone(520, t, .09, 'triangle', .2, 760); tone(780, t + .05, .1, 'triangle', .13, 1100); break;
    case 'nein': tone(190, t, .12, 'triangle', .2, 140); break;
    case 'neu': seq([392, 523, 659, 784, 1047], .09, 'triangle', .22, .35); break;
    case 'album': seq([784, 988, 1175, 1568], .08, 'sine', .18, .3); break;
    case 'auftrag': seq([523, 659, 784, 1047, 784, 1047], .08, 'triangle', .2, .25); break;
    case 'pop': tone(700, t, .08, 'sine', .3, 1500); seq([880, 1175], .07, 'sine', .15); break;
    case 'umzug': seq([262, 330, 392, 523, 659, 784, 1047], .12, 'triangle', .2, .5); break;
  }
}
function musik() {   // Walzer aus Spieluhr-Tönen
  if (!ac || ac.state !== 'running' || !on.mus) return; if (next < ac.currentTime) next = ac.currentTime + .05;
  const A = [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14], [7, 11, 17]], M = [12, 0, 16, 19, 0, 16, 17, 0, 21, 19, 0, 0, 16, 14, 12, 14, 0, 7, 9, 0, 12, 11, 0, 0];
  while (next < ac.currentTime + .5) {
    const s = step % 24, ch = A[Math.floor(step / 6) % 8], n = x => 220 * Math.pow(2, (x + ton) / 12), z = Math.floor(step / 24) % 4;
    if (s % 6 === 0) tone(n(ch[0]) / 2, next, .5, 'triangle', .5, 0, mus); if (s % 6 === 2 || s % 6 === 4) for (const x of ch.slice(1)) tone(n(x), next, .22, 'triangle', .13, 0, mus);
    const m = M[(s + z * 6) % 24]; if (m && z !== 3) tone(n(m + (z === 1 ? 5 : 0)), next, .7, 'sine', .3, 0, mus); else if (z === 3 && Math.random() < .4) tone(n(ch[step % 3] + 24), next, .6, 'sine', .14, 0, mus);
    next += .21; step++;
  }
}
