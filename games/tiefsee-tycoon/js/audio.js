// Tiefsee Tycoon – kleine Klänge und ruhige Musik, alles im Browser erzeugt.
let vol = { musik: 1, effekte: 1 };
let ac, out, mus, on = { snd: 1, mus: 1 }, timer, step = 0, next = 0;
const ROOT = [0, -4, 3, -2, 5, -5, 7, -7];
let bay = 0;
export function start() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { ac = new A(); } catch { return; }
    out = ac.createGain(); out.gain.value = .5 * vol.effekte; out.connect(ac.destination);
    mus = ac.createGain(); mus.gain.value = 0; mus.connect(ac.destination);
    set(on);
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
}
export function set(o) {
  on = { snd: o.snd, mus: o.mus }; if (!ac) return;
  mus.gain.setTargetAtTime(on.mus ? .13 * vol.musik : 0, ac.currentTime, .4);
  clearInterval(timer); if (on.mus) { next = ac.currentTime + .1; timer = setInterval(music, 200); }
}
export function volume(v) { vol = v; if (!ac) return; out.gain.setTargetAtTime(.5 * v.effekte, ac.currentTime, .05); mus.gain.setTargetAtTime(on.mus ? .13 * v.musik : 0, ac.currentTime, .05); }
export const setBay = n => { bay = n % ROOT.length; };
export function pause(p) { if (ac) (p ? ac.suspend() : ac.resume()).catch(() => {}); }
function tone(f, t, d, type = 'sine', v = .2, to = 0, dest = out) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.02, d / 4)); g.gain.exponentialRampToValueAtTime(.0008, t + d);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .05);
}
const last = {};
export function play(n) {
  if (!ac || !on.snd || ac.state !== 'running') return;
  const t = ac.currentTime; if (t - (last[n] || 0) < .07) return; last[n] = t;
  const seq = (a, d, type, v, l = .22) => a.forEach((f, i) => tone(f, t + i * d, l, type, v));
  switch (n) {
    case 'tap': tone(320, t, .1, 'sine', .22, 520); break;
    case 'up': tone(520, t, .09, 'triangle', .2, 760); tone(780, t + .05, .1, 'triangle', .13, 1100); break;
    case 'coin': tone(1180, t, .09, 'sine', .06); tone(1570, t + .05, .16, 'sine', .06); break;
    case 'no': tone(190, t, .12, 'triangle', .2, 140); break;
    case 'mile': seq([523, 659, 784, 1047], .07, 'triangle', .2); break;
    case 'open': seq([392, 523, 659, 784, 1047], .09, 'triangle', .22, .35); break;
    case 'hire': seq([587, 740, 880], .1, 'square', .06, .2); break;
    case 'skill': tone(260, t, .4, 'sawtooth', .07, 1040); break;
    case 'pop': tone(700, t, .08, 'sine', .3, 1500); break;
    case 'fish': seq([880, 1175, 1480], .06, 'sine', .2, .2); break;
    case 'pearl': seq([1319, 1760], .08, 'sine', .15, .3); break;
    case 'hurt': tone(300, t, .25, 'square', .1, 90); break;
    case 'sail': seq([262, 330, 392, 523, 659, 784], .13, 'triangle', .2, .5); break;
  }
}
function music() {
  if (!ac || ac.state !== 'running' || !on.mus) return;
  if (next < ac.currentTime) next = ac.currentTime + .05;
  while (next < ac.currentTime + .5) {
    const r = 196 * Math.pow(2, ROOT[bay] / 12), ch = [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [7, 11, 14, 17]][Math.floor(step / 16) % 4], n = x => r * Math.pow(2, x / 12);
    if (step % 16 === 0) { tone(n(ch[0]) / 2, next, 5, 'sine', .5, 0, mus); ch.slice(1).forEach(x => tone(n(x), next, 5.2, 'triangle', .1, 0, mus)); }
    if ([0, 3, 6, 10, 13].includes(step % 16) && Math.random() < .75) tone(n(ch[Math.floor(Math.random() * 4)] + 12), next, 1.1, 'sine', .22, 0, mus);
    next += .32; step++;
  }
}
