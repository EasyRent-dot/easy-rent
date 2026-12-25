// PC Imperium – Klang: weiche Glocken-Effekte, Schritte je nach Boden, Vögel, Brunnen und leise Musik.
// Alles wird live erzeugt (keine Dateien), mit etwas Hall für einen runden, warmen Klang.
let vol = { musik: 1, effekte: 1 };
let ctx = null, master, sfxBus, musicBus, ambBus, verb, noiseBuf, on = true;
const SCALE = [0, 2, 4, 7, 9];  // Pentatonik: klingt immer harmonisch
const hz = n => 440 * Math.pow(2, (n - 69) / 12);

function impulse(sec, decay) {
  const n = ctx.sampleRate * sec, b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
  return b;
}
function init() {
  if (ctx) return true;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; }
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
  master = ctx.createGain(); master.gain.value = on ? 0.9 : 0;
  master.connect(comp).connect(ctx.destination);
  verb = ctx.createConvolver(); verb.buffer = impulse(2.2, 3.2);
  const vg = ctx.createGain(); vg.gain.value = 0.32; verb.connect(vg).connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = vol.effekte; sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = 0.5 * vol.musik; musicBus.connect(master);
  ambBus = ctx.createGain(); ambBus.gain.value = vol.effekte; ambBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  startAmbience();
  return true;
}
// Erst nach der ersten Berührung darf der Browser Ton abspielen
export function unlock() { if (!init()) return; if (ctx.state === 'suspended') ctx.resume(); }
['pointerdown', 'keydown', 'touchend'].forEach(e => addEventListener(e, unlock, { passive: true }));
export function setSound(v) {
  on = v; if (!ctx) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, 0.08);
}
export function setVolume(v) {
  vol = v; if (!ctx) return;
  sfxBus.gain.setTargetAtTime(v.effekte, ctx.currentTime, 0.05);
  musicBus.gain.setTargetAtTime(0.5 * v.musik, ctx.currentTime, 0.05);
}
const ok = () => on && ctx && ctx.state === 'running';

/* ---------- Bausteine ---------- */
// Ein Ton mit weicher Hüllkurve; wet = Anteil Hall
function note(f, { t = 0, d = 0.25, type = 'sine', v = 0.1, a = 0.005, wet = 0.25, bus = sfxBus, slide = 0, cut = 0, pan = 0, det = 0 } = {}) {
  const s = ctx.currentTime + t, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, s); o.detune.value = det;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), s + d);
  g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(v, s + a); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  let n = o;
  if (cut) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; fl.Q.value = 0.4; n.connect(fl); n = fl; }
  n.connect(g);
  let out = g;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
  out.connect(bus);
  if (wet) { const w = ctx.createGain(); w.gain.value = wet; out.connect(w).connect(verb); }
  o.start(s); o.stop(s + d + 0.05);
}
// Glocke: Grundton plus leiser, schnell verklingender Oberton (klingt wie ein Glockenspiel)
function bell(f, t = 0, v = 0.09, d = 0.7, wet = 0.35, bus = sfxBus) {
  note(f, { t, d, v, wet, bus });
  note(f * 2.756, { t, d: d * 0.35, v: v * 0.25, wet, bus });
  note(f * 5.4, { t, d: d * 0.12, v: v * 0.08, wet, bus });
}
// Gefiltertes Rauschen (Schritte, Wusch, Plätschern)
function noise({ t = 0, d = 0.08, v = 0.1, type = 'bandpass', f = 1000, q = 1, f2 = 0, wet = 0.05, bus = sfxBus } = {}) {
  const s = ctx.currentTime + t, src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuf; src.playbackRate.value = 0.8 + Math.random() * 0.4;
  fl.type = type; fl.frequency.setValueAtTime(f, s); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, s + d);
  g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(v, s + Math.min(0.01, d / 3)); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  src.connect(fl).connect(g).connect(bus);
  if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(verb); }
  src.start(s, Math.random() * 1.5); src.stop(s + d + 0.05);
}

/* ---------- Effekte ---------- */
let lastCoin = 0, coinStep = 0;
export const sfx = {
  click: () => { if (!ok()) return; note(1250, { d: 0.07, v: 0.05, wet: 0.08 }); note(620, { d: 0.05, v: 0.04, wet: 0 }); },
  pop: () => { if (!ok()) return; note(420, { d: 0.12, v: 0.09, slide: 2.4, wet: 0.15 }); },
  open: () => { if (!ok()) return; noise({ d: 0.22, v: 0.05, f: 500, f2: 2200, q: 0.7, wet: 0.1 }); note(660, { t: 0.04, d: 0.16, v: 0.04, slide: 1.5, wet: 0.2 }); },
  close: () => { if (!ok()) return; noise({ d: 0.2, v: 0.045, f: 2200, f2: 500, q: 0.7, wet: 0.1 }); },
  coin: () => {   // leises, immer etwas anderes Klimpern
    if (!ok() || ctx.currentTime - lastCoin < 0.5) return; lastCoin = ctx.currentTime;
    const base = 84 + SCALE[coinStep++ % 5];
    bell(hz(base), 0, 0.035, 0.45); bell(hz(base + 7), 0.07, 0.03, 0.5);
  },
  buy: () => { if (!ok()) return; [72, 76, 79, 84].forEach((n, i) => bell(hz(n), i * 0.06, 0.08, 0.8)); noise({ t: 0.2, d: 0.35, v: 0.025, type: 'highpass', f: 6000, wet: 0.4 }); },
  equip: () => { if (!ok()) return; [79, 81, 84, 86, 88, 91].forEach((n, i) => bell(hz(n), i * 0.045, 0.05, 0.6)); noise({ d: 0.4, v: 0.03, f: 1500, f2: 6000, q: 0.6, wet: 0.4 }); },
  bad: () => { if (!ok()) return; note(330, { d: 0.16, v: 0.08, type: 'triangle', cut: 1400, wet: 0.1 }); note(247, { t: 0.12, d: 0.24, v: 0.08, type: 'triangle', cut: 1200, wet: 0.15 }); },
  jump: () => { if (!ok()) return; note(300, { d: 0.18, v: 0.07, slide: 2.1, wet: 0.12 }); noise({ d: 0.08, v: 0.03, f: 900, wet: 0 }); },
  land: (hard) => { if (!ok()) return; noise({ d: 0.12, v: hard ? 0.12 : 0.06, type: 'lowpass', f: 380, wet: 0 }); note(90, { d: 0.12, v: hard ? 0.1 : 0.05, slide: 0.6, wet: 0 }); },
  win: () => {
    if (!ok()) return;
    [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => bell(hz(n), i * 0.085, 0.07, 0.9));
    [60, 64, 67, 72].forEach(n => note(hz(n), { t: 0.5, d: 1.6, v: 0.025, type: 'triangle', a: 0.08, cut: 2200, wet: 0.5 }));
  },
  deliver: () => { if (!ok()) return; [76, 79, 83, 88, 91].forEach((n, i) => bell(hz(n), i * 0.07, 0.07, 0.9)); noise({ t: 0.1, d: 0.3, v: 0.03, type: 'highpass', f: 6000, wet: 0.4 }); },
  parcel: () => { if (!ok()) return; [84, 88, 91].forEach((n, i) => bell(hz(n), i * 0.12, 0.05, 1, 0.5)); },
  launch: () => { if (!ok()) return; noise({ d: 4.5, v: 0.11, type: 'lowpass', f: 180, f2: 900, q: 0.6, wet: 0.2 }); note(55, { d: 3.5, v: 0.07, slide: 2.2, a: 0.4, wet: 0.1 }); },
  bang: () => { if (!ok()) return; noise({ d: 0.5, v: 0.07, type: 'lowpass', f: 420, f2: 90, q: 0.5, wet: 0.5 }); for (let i = 0; i < 7; i++) noise({ t: 0.18 + Math.random() * 0.7, d: 0.03, v: 0.018, f: 3500 + Math.random() * 2500, q: 2, wet: 0.3 }); },   // Feuerwerk
  chime: () => { if (!ok()) return; bell(hz(88), 0, 0.06, 1.2, 0.5); bell(hz(84), 0.28, 0.06, 1.5, 0.5); },   // Ladentür
  build: () => { if (!ok()) return; [0, 0.09, 0.18].forEach((t, i) => noise({ t, d: 0.05, v: 0.08, f: 2500 + i * 400, q: 3, wet: 0.05 })); [76, 83, 88].forEach((n, i) => bell(hz(n), 0.3 + i * 0.07, 0.06, 0.7)); },
  step: (surf) => {
    if (!ok()) return;
    const r = 0.85 + Math.random() * 0.3;
    if (surf === 'wood') { note(150 * r, { d: 0.07, v: 0.05, wet: 0.05 }); noise({ d: 0.05, v: 0.035, f: 1400 * r, q: 1.5, wet: 0.05 }); }
    else if (surf === 'tile') { noise({ d: 0.04, v: 0.04, f: 3200 * r, q: 2, wet: 0.12 }); note(420 * r, { d: 0.04, v: 0.02, wet: 0.08 }); }
    else if (surf === 'stone') noise({ d: 0.06, v: 0.045, f: 1800 * r, q: 0.9, wet: 0.04 });
    else noise({ d: 0.09, v: 0.04, type: 'lowpass', f: 900 * r, q: 0.5, wet: 0 });
  }
};

/* ---------- Umgebung: Brunnen, Vögel, Musik ---------- */
let water = null, birdT = 2, musicT = 0, bar = 0;
function startAmbience() {
  // Brunnen: weiches, gefiltertes Rauschen, Lautstärke je nach Abstand
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 1300; f1.Q.value = 0.5;
  const f2 = ctx.createBiquadFilter(); f2.type = 'highshelf'; f2.frequency.value = 4000; f2.gain.value = -10;
  water = ctx.createGain(); water.gain.value = 0;
  src.connect(f1).connect(f2).connect(water).connect(ambBus); src.start();
  musicT = ctx.currentTime + 0.3;
}
function bird(pan) {
  const base = 2400 + Math.random() * 1600, n = 2 + Math.floor(Math.random() * 4), t0 = Math.random() * 0.1;
  for (let i = 0; i < n; i++) note(base * (1 + (i % 2) * 0.12), { t: t0 + i * 0.11, d: 0.09, v: 0.018, slide: 1.25 + Math.random() * 0.3, wet: 0.3, bus: ambBus, pan });
}
// Sanfte Akkorde (Cmaj7 – Am7 – Fmaj7 – G6) mit ein paar Glockentönen darüber
const CHORDS = [[48, 55, 59, 64, 67], [45, 52, 55, 60, 64], [41, 48, 52, 57, 64], [43, 50, 55, 59, 64]];
const BEAT = 60 / 80;
function scheduleMusic() {
  if (musicT < ctx.currentTime) musicT = ctx.currentTime + 0.1;   // nach Pause nicht alles auf einmal
  while (musicT < ctx.currentTime + 1.5) {
    const ch = CHORDS[bar % 4], t = musicT - ctx.currentTime, len = BEAT * 4;
    note(hz(ch[0] - 12), { t, d: len, v: 0.05, type: 'sine', a: 0.05, wet: 0.1, bus: musicBus });
    ch.slice(1).forEach((n, i) => note(hz(n), { t: t + i * 0.02, d: len * 1.05, v: 0.013, type: 'triangle', a: 0.4, cut: 1500, wet: 0.45, bus: musicBus, det: (i % 2 ? 6 : -6) }));
    // kleine Melodie: zufällig, aber immer passend zum Akkord
    for (let b = 0; b < 8; b++) {
      if (Math.random() < (b % 2 ? 0.18 : 0.38)) {
        const n = ch[1 + Math.floor(Math.random() * 4)] + 12 + (Math.random() < 0.3 ? 12 : 0);
        bell(hz(n), t + b * BEAT / 2, 0.016, 1.1, 0.55, musicBus);
      }
    }
    musicT += len; bar++;
  }
}
// pro Bild aufrufen: wo ist die Spielfigur?
export function audioTick(dt, s) {
  if (!ctx || ctx.state !== 'running') return;
  if (water) {
    const d = Math.hypot(s.x - 2, s.z), v = on ? Math.max(0, 1 - d / 16) ** 2 * 0.05 : 0;
    water.gain.setTargetAtTime(v, ctx.currentTime, 0.3);
  }
  if (!on) return;
  ambBus.gain.setTargetAtTime((s.inside ? 0.35 : 1) * vol.effekte, ctx.currentTime, 0.5);
  birdT -= dt;
  if (birdT < 0) { birdT = 3 + Math.random() * 6; if (!s.inside) bird(Math.random() * 1.6 - 0.8); }
  scheduleMusic();
}
