// Tiefsee Tycoon – Anzeige, Eingabe, Speichern.
import * as D from './data.js';
import { Game, fresh, clean, pack, unpack } from './sim.js';
import * as A from './art.js';
import * as snd from './audio.js';
import { runDive } from './dive.js';

const $ = id => document.getElementById(id), KEY = 'tiefsee_tycoon_v1';
const { mix, el, rr, INK } = A;
const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const pp = n => `<span class="pp">${svg('pearl')}${n}</span>`;

// ---- Zahlen ----
const SUF = ['', ' Tsd', ' Mio', ' Mrd', ' Bio', ' Brd', ' Trio', ' Trd', ' Qua', ' Qrd', ' Qui', ' Qnd', ' Sex', ' Sxd'];
export function fmt(n) {
  if (!(n > 0)) return '0';
  if (n < 10) return (Math.round(n * 10) / 10).toLocaleString('de-DE');
  if (n < 1e4) return Math.floor(n).toLocaleString('de-DE');
  let e = Math.floor(Math.log10(n) / 3 + 1e-9), v = n / Math.pow(1000, e); if (v >= 999.5) { e++; v /= 1000; }
  const s = v.toLocaleString('de-DE', { maximumFractionDigits: v < 10 ? 2 : v < 100 ? 1 : 0 });
  return e < SUF.length ? s + SUF[e] : `${s}e${e * 3}`;
}
const time = s => { s = Math.ceil(s); return s >= 3600 ? `${Math.floor(s / 3600)} Std ${Math.floor(s % 3600 / 60)} Min` : s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`; };
const pct = x => `${Math.round(x * 100).toLocaleString('de-DE')} %`;
const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ---- Spielstand ----
let S; try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch { S = null; }
const isNew = !S; S = S || fresh();
let frozen = false;
function save() { if (frozen) return; S.t = Date.now(); S.box = G.box; S.dock = G.dock + G.sub.load + G.car.reduce((a, q) => a + q.load, 0); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
const G = new Game(S, onEvent);
const th = () => D.BAYS[S.n % D.BAYS.length];

// ---- Welt: Maße ----
const cv = $('cv'), c = cv.getContext('2d');
let W = 0, H = 0, dpr = 1, X0 = 0, CW = 0, scroll = 0, vel = 0, target = null;
const SEA = 214, Y0 = 344, FH = 136, SH = 84, BW = 92;
const fy = i => Y0 + i * FH, worldH = () => fy(S.st.length + 1) + 70, maxScroll = () => Math.max(0, worldH() - H);
const mx = () => X0 + SH, mw = () => CW - SH - 8;
function size() {
  dpr = Math.min(2.5, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  CW = Math.min(W, 780); X0 = (W - CW) / 2; rooms.clear(); scroll = Math.min(scroll, maxScroll());
}
const rooms = new Map();
let T = 0, fx = [], hits = [], swim = [], bubs = [], amb = [], nextFish = 25, nextBub = 45, soldFx = 0, mile = {}, holdKey = null;
const parts = Array.from({ length: 46 }, (_, i) => ({ x: (i * 137.5) % 997 / 997, y: (i * 71.3) % 991 / 991, r: 1 + i % 4, s: 8 + i % 7 * 5 }));
for (let i = 0; i < 9; i++) amb.push({ id: 0, x: Math.random(), y: 300 + Math.random() * 1800, v: (.02 + Math.random() * .03) * (i % 2 ? 1 : -1), s: .4 + Math.random() * .5, k: i });

const font = (s, w = 800) => `${w} ${s}px Grandstander,"Trebuchet MS",sans-serif`;
function text(t, x, y, s, col, al = 'left', w = 800, out = 0) {
  c.font = font(s, w); c.textAlign = al; c.textBaseline = 'middle';
  if (out) { c.strokeStyle = out; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeText(t, x, y); }
  c.fillStyle = col; c.fillText(t, x, y);
}
const hit = (x, y, w, h, fn, k) => hits.push({ x, y, w, h, fn, k });

// Ausbau-Knopf in der Welt
function upBtn(k, x, y, w, h) {
  const n = G.amount(k), co = G.cost(k, n), ok = S.coins >= co, l = G.slot(k).l, rab = G.skill(k, 'rabatt') > 1;
  const pr = holdKey === 'u' + k ? 2 : 0;
  rr(c, x, y + 4, w, h, 13); c.fillStyle = ok ? '#b23a1b' : '#527985'; c.fill();
  rr(c, x, y + pr, w, h, 13); c.fillStyle = ok ? '#ff6b4a' : '#8fb0b9'; c.fill();
  const a = G.prevMile(k), b = G.nextMile(k), col = ok ? '#fff' : '#0b2f3a';
  text(`Stufe ${l}`, x + w / 2, y + 13 + pr, 14, col, 'center', 700);
  c.font = font(16); const s = fmt(co), tw = Math.min(w - 26, c.measureText(s).width);
  c.save(); c.translate(x + w / 2 - tw / 2 - 2, y + 31 + pr); A.coin(c, 7); c.restore();
  c.font = font(c.measureText(s).width > w - 26 ? 13.5 : 16); c.textAlign = 'left'; c.fillStyle = col; c.fillText(s, x + w / 2 - tw / 2 + 9, y + 32 + pr, w - 24);
  if (n > 1) { rr(c, x + w - 34, y - 9 + pr, 38, 18, 8); c.fillStyle = INK; c.fill(); text('+' + n, x + w - 15, y + 1 + pr, 13, '#fff', 'center'); }
  if (rab) { rr(c, x - 4, y - 9 + pr, 24, 18, 8); c.fillStyle = '#0f8f63'; c.fill(); text('%', x + 8, y + 1 + pr, 13, '#fff', 'center'); }
  if (b) { rr(c, x + 9, y + h - 11 + pr, w - 18, 5, 3); c.fillStyle = '#0b2f3a44'; c.fill(); const q = Math.max(.02, (l - a) / (b - a)); rr(c, x + 9, y + h - 11 + pr, (w - 18) * q, 5, 3); c.fillStyle = ok ? '#ffe27a' : '#e9f8f6'; c.fill(); }
  hit(x - 4, y - 6, w + 8, h + 12, () => buy(k), 'u' + k);
}
// Bullauge mit Kapitän; darunter Preis oder Zustand
function porthole(k, x, y, r) {
  const s = G.slot(k), cp = s.cap, kind = capKind(k);
  el(c, x, y, r + 4); c.fillStyle = cp ? D.RAR[cp.r].col : '#3d6775'; c.fill(); el(c, x, y, r); c.fillStyle = cp ? '#bfeef0' : '#0d3b4b'; c.fill();
  if (cp) {
    c.save(); el(c, x, y, r); c.clip(); c.translate(x - (kind === 2 ? 7 : 0), y + r * .95); c.scale(r / 21, r / 21); A.worker(c, kind, 0, 0, blink(x), 1); c.restore();
    if (cp.on > 0) { c.beginPath(); c.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cp.on / (D.SKILL_T * (1 + G.R('schule')))); c.strokeStyle = '#ffe14d'; c.lineWidth = 5; c.stroke(); tagTxt(time(cp.on), x, y + r + 9, '#ffc928', '#4a3000'); }
    else if (cp.cd > 0) { c.save(); el(c, x, y, r); c.clip(); c.beginPath(); c.moveTo(x, y); c.arc(x, y, r + 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cp.cd / D.SKILL_CD); c.closePath(); c.fillStyle = '#0b2f3a99'; c.fill(); c.restore(); }
    else { const p = 1 + Math.sin(T * 4) * .06; c.save(); c.translate(x + r * .8, y - r * .75); c.scale(p, p); el(c, 0, 0, 9); c.fillStyle = '#ffc928'; c.fill(); c.beginPath(); c.moveTo(1.5, -6); c.lineTo(-4, 1); c.lineTo(-.5, 1); c.lineTo(-1.5, 6); c.lineTo(4, -1); c.lineTo(.5, -1); c.closePath(); c.fillStyle = '#7a4b00'; c.fill(); c.restore(); }
  } else {
    const co = G.hireCost(k), ok = S.coins >= co;
    c.save(); c.translate(x, y + 5); c.globalAlpha = ok ? 1 : .55; el(c, 0, 0, 12, 3.6); c.fillStyle = '#6fb2c4'; c.fill(); rr(c, -9, -10, 18, 10, 5); c.fillStyle = '#e9f8f6'; c.fill(); c.fillStyle = '#6fb2c4'; c.fillRect(-9, -4, 18, 4); c.restore();
    tagTxt(fmt(co), x, y + r + 9, ok ? '#ffc928' : '#c9dfe3', ok ? '#4a3000' : '#0b2f3a');
  }
  hit(x - r - 7, y - r - 7, r * 2 + 14, r * 2 + 26, () => capTap(k), 'c' + k);
}
function tagTxt(t, x, y, bg, col) { c.font = font(13); const w = c.measureText(t).width + 12; rr(c, x - w / 2, y - 8, w, 17, 8); c.fillStyle = bg; c.fill(); text(t, x, y + 1, 13, col, 'center'); }
const blink = s => ((T + s * .37) % 4.3) < .13;
const capKind = k => k === 'lift' ? 1 : k === 'ship' ? 3 : (D.STATIONS[k].kind + 2) % 5;

// Fester Hintergrund einer Station, einmal gezeichnet und dann wiederverwendet
function room(i) {
  const w = mw(), key = `${i}|${w}|${S.n % D.BAYS.length}`; let r = rooms.get(key); if (r) return r;
  const o = document.createElement('canvas'), h = FH; o.width = Math.ceil((w + 8) * dpr); o.height = Math.ceil(h * dpr);
  const q = o.getContext('2d'); q.scale(dpr, dpr); q.translate(4, 0);
  const st = D.STATIONS[i], b = th(), base = mix(mix(b.top, b.mid, .4 + i * .05), '#ffffff', .12), H2 = FH - 14, d = Math.min(1, i / 14);
  rr(q, -3, 3, w + 6, H2 + 2, 26); q.fillStyle = mix(b.rock, '#041520', .25 + d * .3); q.fill();
  rr(q, 0, 0, w, H2, 24); q.fillStyle = mix('#d8e8ea', b.mid, .35 + d * .25); q.fill();
  q.save(); rr(q, 6, 6, w - 12, H2 - 12, 19); q.clip();
  const g = q.createLinearGradient(0, 0, 0, H2); g.addColorStop(0, mix(base, b.deep, .15 + d * .35)); g.addColorStop(1, mix(base, '#ffffff', .12)); q.fillStyle = g; q.fillRect(0, 0, w, H2);
  // Lampenlicht und Rückwand
  for (let x = w * .3; x < w - BW; x += 150) { const l = q.createRadialGradient(x, 8, 4, x, 8, 110); l.addColorStop(0, '#fff7c866'); l.addColorStop(1, '#fff7c800'); q.fillStyle = l; q.fillRect(x - 110, 0, 220, H2); rr(q, x - 13, 4, 26, 7, 3); q.fillStyle = '#fff3b0'; q.fill(); }
  let r0 = i * 91 + 7; const rnd = () => (r0 = (r0 * 16807) % 2147483647) / 2147483647;
  for (let x = 74; x < w - BW - 60; x += 46 + rnd() * 34) { q.save(); q.globalAlpha = .34; q.translate(x, H2 - 24); A.plant(q, S.n % D.BAYS.length, 26 + rnd() * 26, rnd() < .5 ? b.plant : b.plant2, rnd() * 6); q.restore(); }
  q.fillStyle = mix('#e8cf98', b.mid, .12 + d * .3); q.fillRect(0, H2 - 25, w, 30); q.fillStyle = mix('#c9a968', b.mid, .2 + d * .3); q.fillRect(0, H2 - 14, w, 16);
  for (let x = 12; x < w; x += 26 + rnd() * 30) { el(q, x, H2 - 19 + rnd() * 5, 3 + rnd() * 3, 1.8); q.fillStyle = '#ffffff55'; q.fill(); }
  q.restore();
  q.save(); rr(q, 6, 6, w - 12, H2 - 12, 19); q.clip(); q.translate(w - BW - 42, H2 - 22); A.vein(q, st.col, i + 1); q.restore();
  rr(q, 6, 6, w - 12, H2 - 12, 19); q.strokeStyle = '#ffffff30'; q.lineWidth = 2; q.stroke();
  for (const [x, y] of [[13, 13], [w - 13, 13], [13, H2 - 13], [w - 13, H2 - 13]]) { el(q, x - (x < 20 ? 6 : -6), y - (y < 20 ? 6 : -6), 2.4); q.fillStyle = '#ffffff80'; q.fill(); }
  rooms.set(key, o); return o;
}

function drawStation(i) {
  const y = fy(i), x = mx(), w = mw(), st = D.STATIONS[i], s = S.st[i], g = y + FH - 14 - 22;
  c.drawImage(room(i), x - 4, y, w + 8, FH);
  hit(x, y, w, FH - 14, () => work(i), 's' + i);
  const x1 = x + 62, x2 = x + w - BW - 72;
  // Arbeiter: hin (0-.35), graben (.35-.65), zurück (.65-1)
  const auto = !!s.cap, on = G.skill(i, 'tempo') > 1 || G.skill(i, 'last') > 1;
  G.wk[i].forEach((q, j) => {
    const t = Math.max(0, q.t), a = t < .35 ? t / .35 : t < .65 ? 1 : 1 - (t - .65) / .35, dig = t >= .35 && t < .65, back = t >= .65, idle = q.t < 0;
    const lx = x1 + (idle ? j * 15 : 0) + (x2 - x1 - j * 6) * a, ph = idle ? T * .3 : dig ? T * 2 : t * 9;
    c.save(); c.translate(lx, g + (j % 2) * 5); 
    if (on) { c.globalAlpha = .4; el(c, 0, -12, 22); c.fillStyle = '#fff2a0'; c.fill(); c.globalAlpha = 1; }
    el(c, 0, 1, 13, 3); c.fillStyle = '#0b2f3a33'; c.fill();
    c.save(); if (back) c.scale(-1, 1); A.worker(c, st.kind, ph, dig, blink(i * 3 + j)); c.restore();
    if (back) { c.translate(0, -31 + Math.sin(ph * 6) * 1); A.loot(c, st.col, .9); }
    c.restore();
    if (dig && Math.random() < .08) fx.push({ k: 'chip', x: x + w - BW - 58, y: g - 14, vx: -20 - Math.random() * 30, vy: -40 - Math.random() * 30, col: st.col, t: 0, d: .6 });
    if (idle && !auto && j === 0) { const p = Math.sin(T * 5) * 3; tagTxt('Tippen!', Math.max(lx, x1 + 14), g - 44 + p, '#fff', INK); }
  });
  c.save(); c.translate(x + 30, g + 6); A.chest(c, G.box[i] > 0, st.col, mile['b' + i] || 0); c.restore();
  if (G.box[i] > 0) text(fmt(G.box[i]), x + 30, g + 15, 13, '#fff', 'center', 800, '#0b2f3a');
  porthole(i, x + 30, y + 31, 19);
  text(st.n, x + 60, y + 20, 15.5, '#fff', 'left', 800, '#0b2f3acc');
  upBtn(i, x + w - BW - 6, y + 34, BW - 6, 54);
  const m = mile['m' + i]; if (m > 0) { c.globalAlpha = Math.min(1, m); rr(c, x, y, w, FH - 14, 24); c.strokeStyle = '#ffe14d'; c.lineWidth = 6; c.stroke(); c.globalAlpha = 1; }
}
// Fortschritt der Seekarte: jede Größenordnung zählt gleich viel, sonst stünde der Balken fast immer bei null
const chart = () => { const g = D.bayGoal(S.n); return S.bay >= g ? 1 : Math.min(.99, Math.log10(1 + S.bay) / Math.log10(g)); };
function drawNext() {
  const i = S.st.length, y = fy(i), x = mx(), w = mw(), b = th(), cx = x + w / 2;
  rr(c, x, y, w, FH - 14, 24); c.fillStyle = mix(b.rock, b.deep, .4); c.fill(); c.setLineDash([10, 9]); c.strokeStyle = '#ffffff66'; c.lineWidth = 2.5; c.stroke(); c.setLineDash([]);
  if (G.canOpen()) {
    const st = D.STATIONS[i], ok = S.coins >= st.open, bw = Math.min(210, w - 30);
    text(st.n, cx, y + 30, 19, '#fff', 'center'); 
    rr(c, cx - bw / 2, y + 56, bw, 48, 14); c.fillStyle = ok ? '#a87300' : '#3d6470'; c.fill(); rr(c, cx - bw / 2, y + 52, bw, 48, 14); c.fillStyle = ok ? '#ffc928' : '#6f939d'; c.fill();
    const t = `Bauen: ${fmt(st.open)}`; c.font = font(17); const tw = c.measureText(t).width; text(t, cx + 11, y + 77, 17, ok ? '#4a3000' : '#0b2f3a', 'center'); c.save(); c.translate(cx - tw / 2 - 3, y + 76); A.coin(c, 9); c.restore();
    hit(x, y, w, FH - 14, () => { if (!G.open()) deny(st.open); }, 'open');
  } else {
    const g = D.bayGoal(S.n), k = Math.min(1, S.bay / g), nb = D.BAYS[(S.n + 1) % D.BAYS.length].n;
    text(k >= 1 ? 'Die Seekarte ist fertig!' : 'Tiefer geht es hier nicht', cx, y + 26, 17, '#fff', 'center');
    text(k >= 1 ? `Tippe für die Reise: ${nb}` : `Seekarte für ${nb}: ${fmt(S.bay)} von ${fmt(g)}`, cx, y + 52, 14.5, '#d9f3f5', 'center', 700);
    rr(c, x + 24, y + 74, w - 48, 16, 8); c.fillStyle = '#0008'; c.fill(); const kl = chart(); if (kl > .04) { rr(c, x + 24, y + 74, (w - 48) * kl, 16, 8); c.fillStyle = '#ffc928'; c.fill(); }
    hit(x, y, w, FH - 14, () => tab('reise', 1), 'goal');
  }
}

function drawSea(top) {
  const b = th();
  if (top < SEA) {
    const g = c.createLinearGradient(0, 0, 0, SEA); g.addColorStop(0, b.sky[0]); g.addColorStop(1, b.sky[1]); c.fillStyle = g; c.fillRect(0, 0, W, SEA + 6);
    const sx = X0 + CW * .8, sy = 92; for (const [r, a] of [[64, .16], [46, .3], [29, 1]]) { c.globalAlpha = a; el(c, sx, sy, r); c.fillStyle = b.sun; c.fill(); } c.globalAlpha = 1;
    c.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { const x = ((i * 271 + T * (4 + i)) % (W + 240)) - 120, y = 80 + (i * 47) % 74, s = .55 + (i % 3) * .25; c.globalAlpha = S.n % D.BAYS.length === 3 ? .25 : .8; el(c, x, y, 46 * s, 12 * s); c.fill(); el(c, x - 14 * s, y - 9 * s, 18 * s); c.fill(); el(c, x + 12 * s, y - 6 * s, 15 * s); c.fill(); } c.globalAlpha = 1;
    c.save(); c.translate(X0 + CW * .3, SEA); A.landmark(c, S.n % D.BAYS.length, 150); c.restore();
    if (X0 > 150) { c.save(); c.globalAlpha = .75; c.translate(X0 * .4, SEA); A.landmark(c, S.n % D.BAYS.length, 110); c.restore(); }
  }
  // Wasser: Farbe je nach Tiefe
  const y0 = Math.max(SEA, top), D0 = fy(9), col = y => { const k = (y - SEA) / D0; return k < .4 ? mix(b.top, b.mid, k / .4) : mix(b.mid, b.deep, (k - .4) / .6); };
  const g = c.createLinearGradient(0, y0, 0, top + H); for (let i = 0; i <= 3; i++) g.addColorStop(i / 3, col(y0 + (top + H - y0) * i / 3)); c.fillStyle = g; c.fillRect(0, y0, W, top + H - y0);
  if (top < 1000) for (let i = 0; i < 7; i++) { const x = (i + .5) * W / 7 + Math.sin(T * .3 + i * 2) * 24, l = 520 + i % 3 * 190, q = c.createLinearGradient(0, SEA, 0, SEA + l); q.addColorStop(0, '#ffffff38'); q.addColorStop(1, '#ffffff00'); c.fillStyle = q; c.beginPath(); c.moveTo(x - 14, SEA); c.lineTo(x + 20, SEA); c.lineTo(x + 90, SEA + l); c.lineTo(x - 10, SEA + l); c.fill(); }
  // Riff an den Seiten
  for (let i = Math.floor((top - 300) / 120); i <= (top + H) / 120 + 1; i++) if (i > 1) for (const s of [0, 1]) {
    const y = SEA + i * 120 + s * 60, r = 70 + (i * 53 + s * 31) % 50, d = Math.min(1, (y - SEA) / D0), ex = Math.max(8, X0 - 26); if (y < SEA + 160) continue;
    c.fillStyle = mix(b.rock, b.deep, d * .8); el(c, s ? W + 24 - ex * .3 + ex * .3 : -24, y, ex * .72 + r * .3, r); c.fill();
    if (X0 > 60 && i % 2 === s) { c.save(); c.translate(s ? W - ex * .55 : ex * .55, y - r * .3); A.plant(c, S.n % D.BAYS.length, 50 + r * .4, mix(i % 3 ? b.plant : b.plant2, b.mid, .2 + d * .4), T * .8 + i); c.restore(); }
  }
  for (const f of amb) { const y = f.y % (worldH() - 340) + 320; if (y < top - 40 || y > top + H + 40) continue; c.save(); c.globalAlpha = .3; c.translate(f.x * (W + 120) - 60, y); c.scale(f.v > 0 ? f.s : -f.s, f.s); A.fish(c, (S.n % D.BAYS.length) * 6 + f.k % 4, T + f.k); c.restore(); }
  c.fillStyle = '#ffffff'; for (const p of parts) { const y = top + ((p.y * H - T * p.s - top * .4) % H + H) % H; if (y < SEA + 8) continue; c.globalAlpha = .12 + (p.r % 3) * .06; el(c, p.x * W, y, p.r); c.fill(); } c.globalAlpha = 1;
}
function wave() { c.beginPath(); c.moveTo(0, SEA + 14); for (let x = 0; x <= W + 12; x += 12) c.lineTo(x, SEA + Math.sin(x * .045 + T * 1.6) * 3 + Math.sin(x * .02 - T) * 2); c.lineTo(W, SEA + 14); c.closePath(); c.fillStyle = mix(th().top, '#ffffff', .25); c.globalAlpha = .75; c.fill(); c.globalAlpha = 1; }

function drawShip() {
  const x = mx() + 2, w = mw() - 2, dk = 206, by = Math.sin(T * 1.1) * 1.5;
  c.save(); c.translate(0, by);
  // Aufbau hinten
  rr(c, x + w * .42, dk - 52, w * .24, 54, 6); c.fillStyle = '#e8f3f4'; c.fill(); c.fillStyle = '#c4dbdf'; c.fillRect(x + w * .42, dk - 14, w * .24, 14); rr(c, x + w * .4, dk - 60, w * .28, 11, 5); c.fillStyle = '#1f6fae'; c.fill();
  for (let i = 0; i < 3; i++) { el(c, x + w * (.47 + i * .07), dk - 33, 6.5); c.fillStyle = '#1f6fae'; c.fill(); el(c, x + w * (.47 + i * .07), dk - 33, 4.4); c.fillStyle = '#9fe4f0'; c.fill(); }
  // Marktstand
  const kx = x + w - 62; c.fillStyle = '#a8612e'; c.fillRect(kx - 26, dk - 24, 62, 24); c.fillStyle = '#7f431b'; c.fillRect(kx - 26, dk - 6, 62, 6); c.fillStyle = '#7f431b'; c.fillRect(kx - 24, dk - 58, 4, 40); c.fillRect(kx + 30, dk - 58, 4, 40);
  for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(kx - 26 + i * 10.4, dk - 70); c.lineTo(kx - 15.6 + i * 10.4, dk - 70); c.lineTo(kx - 14 + i * 11 - 1, dk - 52); c.arc(kx - 20 + i * 11, dk - 52, 5.5, 0, Math.PI); c.closePath(); c.fillStyle = i % 2 ? '#fff' : '#ff6b4a'; c.fill(); }
  c.save(); c.translate(kx + 5, dk - 36); c.scale(1 + (mile.sale || 0) * .25, 1 + (mile.sale || 0) * .25); A.coin(c, 11); c.restore();
  // Rumpf
  const hull = () => { c.beginPath(); c.moveTo(x - 4, dk); c.lineTo(x + w + 4, dk); c.quadraticCurveTo(x + w, 312, x + w - 40, 322); c.lineTo(x + 26, 322); c.quadraticCurveTo(x - 2, 312, x - 4, dk); };
  hull(); c.fillStyle = '#1d5f86'; c.fill(); c.save(); hull(); c.clip(); c.fillStyle = '#ff6b4a'; c.fillRect(x - 10, 300, w + 20, 30); c.fillStyle = '#17506f'; c.fillRect(x - 10, 286, w + 20, 14); c.fillStyle = '#fff'; c.fillRect(x - 10, dk, w + 20, 9); c.restore();
  // Haufen an Bord
  if (G.dock > 0) { const n = Math.min(4, 1 + Math.floor(Math.log10(1 + G.dock / G.shipCap()) * 3)); for (let i = 0; i < n; i++) { c.save(); c.translate(x + 26 + (i % 2) * 22, dk - Math.floor(i / 2) * 15); A.loot(c, D.STATIONS[Math.min(S.st.length - 1, (i * 2 + S.st.length - 1) % S.st.length)].col, 1.3); c.restore(); } text(fmt(G.dock), x + 38, dk - 47, 13, '#fff', 'center', 800, '#0b2f3a'); }
  // Pelikane
  G.car.forEach((q, j) => {
    const idle = q.t < 0, t = Math.max(0, q.t), go = t < .5, a = idle ? 0 : go ? t / .5 : 1 - (t - .5) / .5, px = x + 74 + (idle ? j * 13 : 0) + (kx - 44 - x - 74) * a;
    c.save(); c.translate(px, dk); if (!idle && !go) c.scale(-1, 1); A.pelican(c, idle ? 0 : t * 7, q.load > 0, '#ff9db0', blink(j * 5)); c.restore();
    if (idle && !S.ship.cap && G.dock > 0 && j === 0) tagTxt('Tippen!', px + 8, dk - 66 + Math.sin(T * 5) * 3, '#fff', INK);
  });
  hit(x, 110, w, dk - 110, () => { if (G.tap('ship')) snd.play('tap'); else if (S.ship.cap) capTap('ship'); }, 'ship');
  c.restore();
  // Bullaugen und Ausbau am Rumpf
  const half = w / 2, nk = G.neck();
  [['lift', x + 6, 'U-Boot'], ['ship', x + half + 4, 'Hafen']].forEach(([k, q, n]) => {
    const bw = Math.min(BW - 6, half - 58);
    porthole(k, q + 25, 246, 17); upBtn(k, q + 50, 236, bw, 54);
    if (nk === k) tagTxt('Engpass', q + 50 + bw / 2, 223 + Math.sin(T * 4), '#ffe14d', '#5a1200'); else text(n, q + 50, 224, 14.5, '#fff', 'left', 800);
  });
}
function drawSub() {
  const x = X0 + SH / 2, b = G.sub, y = b.y < 0 ? SEA + 32 + (b.y + 1) * (fy(0) + 78 - SEA - 32) : fy(b.y) + 78, bot = fy(S.st.length - 1) + 100;
  c.strokeStyle = '#ffffff30'; c.lineWidth = 3; c.setLineDash([2, 12]); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, SEA + 20); c.lineTo(x, bot); c.stroke(); c.setLineDash([]);
  for (let i = 0; i < S.st.length; i++) { const q = fy(i) + 92; c.fillStyle = '#0b2f3a55'; rr(c, X0 + SH - 14, q, 18, 8, 3); c.fill(); }
  const mov = b.st === 'down' || b.st === 'up'; if (mov && Math.random() < .25) fx.push({ k: 'bub', x: x - 26 + Math.random() * 14, y: y + 6, vx: -6, vy: -26, r: 2 + Math.random() * 3, t: 0, d: 1.1 });
  hit(X0, SEA - 10, SH, bot - SEA + 40, () => { if (G.tap('lift')) snd.play('tap'); else if (S.lift.cap) capTap('lift'); }, 'sub');
  c.save(); c.translate(x, y + (mov ? 0 : Math.sin(T * 2) * 2.5)); if (G.skill('lift', 'tempo') > 1 || G.skill('lift', 'last') > 1) { c.globalAlpha = .35; el(c, 0, 0, 42); c.fillStyle = '#fff2a0'; c.fill(); c.globalAlpha = 1; }
  A.submarine(c, T, b.load / G.liftCap(), D.STATIONS[Math.max(0, Math.round(b.y))].col, mov); c.restore();
  if (b.st === 'dock' && !S.lift.cap && !(b.load > 0) && G.box.some(v => v > 0)) tagTxt('Tippen!', x, y - 50 + Math.sin(T * 5) * 3, '#fff', INK);
}

function draw() {
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineCap = 'round'; hits = [];
  const top = scroll; c.save(); c.translate(0, -top);
  drawSea(top);
  // Meeresboden
  const fl = fy(S.st.length + 1) + 6; if (top + H > fl) { c.fillStyle = mix('#d8bb7a', th().deep, .35 + Math.min(.4, S.st.length * .03)); c.beginPath(); c.moveTo(0, fl + 90); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, fl + 14 + Math.sin(x * .02) * 8); c.lineTo(W, fl + 400); c.lineTo(0, fl + 400); c.fill(); }
  const a = Math.max(0, Math.floor((top - Y0) / FH)), z = Math.min(S.st.length - 1, Math.floor((top + H - Y0) / FH));
  for (let i = a; i <= z; i++) drawStation(i);
  if (z >= S.st.length - 1) drawNext();
  if (top < SEA + 20) wave();
  if (top < 340) drawShip();
  drawSub();
  for (const b of bubs) { const x = b.x + Math.sin(b.t * 1.6) * 12; c.save(); c.translate(x, b.y); if (b.k === 'pearl') A.pearl(c, 13); else if (b.k === 'boost') text('×2', 0, 2, 22, '#fff', 'center', 800, '#c4401f'); else A.coin(c, 14); A.bubble(c, 28, T, 1); c.restore(); hit(x - 34, b.y - 34, 68, 68, () => pop(b), 'bub'); }
  for (const f of swim) {
    const r = D.FISH[f.id].r; c.save(); c.translate(f.x, f.y + Math.sin(f.t * 2) * 7);
    c.globalAlpha = .5; const q = c.createRadialGradient(0, 0, 8, 0, 0, 48); q.addColorStop(0, ['#ffffff', '#9fd0ff', '#eaa8ff', '#ffe27a'][r]); q.addColorStop(1, '#ffffff00'); c.fillStyle = q; c.fillRect(-50, -50, 100, 100); c.globalAlpha = 1;
    c.scale(f.v > 0 ? 1.08 : -1.08, 1.08); A.fish(c, f.id, f.t); c.restore();
    if (f.need > 1) for (let i = 0; i < f.need; i++) { el(c, f.x + (i - (f.need - 1) / 2) * 11, f.y - 38, 4); c.fillStyle = i < f.got ? '#ffc928' : '#ffffffaa'; c.fill(); }
    hit(f.x - 40, f.y - 34, 80, 68, () => tapFish(f), 'fish');
  }
  for (const f of fx) {
    const k = f.t / f.d; c.globalAlpha = Math.max(0, 1 - k * k);
    if (f.k === 'txt') text(f.s, f.x, f.y - k * 46, f.z || 18, f.col, 'center', 800, '#0b2f3a');
    else if (f.k === 'ring') { el(c, f.x, f.y, 10 + k * f.r); c.strokeStyle = f.col; c.lineWidth = 4 * (1 - k) + 1; c.stroke(); }
    else if (f.k === 'bub') { A.el(c, f.x, f.y, f.r); c.strokeStyle = '#ffffffaa'; c.lineWidth = 1.2; c.stroke(); }
    else { c.fillStyle = f.col; c.beginPath(); c.moveTo(f.x - 4, f.y); c.lineTo(f.x, f.y - 5); c.lineTo(f.x + 4, f.y); c.lineTo(f.x, f.y + 4); c.fill(); }
    c.globalAlpha = 1;
  }
  c.restore();
}
const say = (s, x, y, col = '#fff', z) => fx.push({ k: 'txt', s, x, y, col, z, t: 0, d: 1.3 });
function burst(x, y, col, n = 14) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 60 + Math.random() * 130; fx.push({ k: 'chip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, col: Array.isArray(col) ? col[i % col.length] : col, t: 0, d: .8 + Math.random() * .4 }); } fx.push({ k: 'ring', x, y, r: 60, col: '#fff', t: 0, d: .5 }); }

// ---- Aktionen ----
let lastDeny = 0;
function deny(co) { snd.play('no'); const n = performance.now(); if (n - lastDeny < 1500) return; lastDeny = n; const r = G.rate(), t = (co - S.coins) / r; toast(r > 0 && t < 36e3 ? `Noch ${time(t)} sparen` : 'Dafür fehlen noch Münzen'); }
const posOf = k => k === 'lift' ? [mx() + 90, 240] : k === 'ship' ? [mx() + mw() * .75, 240] : [mx() + mw() - BW / 2 - 6, fy(k) + 30];
function buy(k) { const n = G.amount(k), co = G.cost(k, n); if (G.upgrade(k, n)) { snd.play('up'); ui(); return true; } deny(co); return false; }
function work(i) { if (G.tap(i)) { snd.play('tap'); fx.push({ k: 'ring', x: mx() + 62, y: fy(i) + 90, r: 30, col: '#fff', t: 0, d: .35 }); } }
function capTap(k) {
  const cp = G.slot(k).cap;
  if (!cp) { if (!G.hire(k)) deny(G.hireCost(k)); return; }
  if (G.use(k)) return;
  toast(cp.on > 0 ? `${D.SKILLS[cp.s].n} läuft noch ${time(cp.on)}` : `${D.CAP_NAMES[cp.f]} ist in ${time(cp.cd)} wieder bereit`);
}
function tapFish(f) {
  f.got++; fx.push({ k: 'ring', x: f.x, y: f.y, r: 34, col: '#fff', t: 0, d: .3 }); snd.play('tap');
  if (f.got < f.need) { f.x += f.v * .25; return; }
  swim.splice(swim.indexOf(f), 1); const r = G.catchFish(f.id), F = D.FISH[f.id]; snd.play('fish'); burst(f.x, f.y, [F.c1, F.c2, '#fff']);
  say(F.n, f.x, f.y - 20, '#fff', 20); if (r.p) say(`+${r.p} Perlen`, f.x, f.y + 6, '#f8dcff');
  if (r.neu) toast(`Neu im Aquarium: ${F.n}! +${pct(D.RAR[F.r].bonus)} Einnahmen`, 1); else if (r.up) toast(`${F.n} ist jetzt Stufe ${G.fishLv(f.id)}!`, 1);
  ui();
}
function pop(b) {
  bubs.splice(bubs.indexOf(b), 1); G.count('bub'); snd.play('pop'); burst(b.x, b.y, ['#fff', '#bdf3ff']);
  if (b.k === 'pearl') { const n = 1 + Math.floor(Math.random() * 3); S.pearls += n; say(`+${n} Perlen`, b.x + 20, b.y, '#f8dcff', 20); }
  else if (b.k === 'boost') { S.boost = Math.max(S.boost, Math.min(600, S.boost + 60)); say('60 s doppelt!', b.x + 40, b.y, '#ffe27a', 20); }
  else { const v = Math.max(20, G.rate(false) * 60, G.flow * 90); G.earn(v); say('+' + fmt(v), b.x + 30, b.y, '#ffe27a', 22); }
  ui();
}
function onEvent(e, k, v) {
  if (e === 'sold') { mile.sale = 1; const n = performance.now(); if (scroll < 200 && n > soldFx) { soldFx = n + 600; say('+' + fmt(k), mx() + mw() - 56, 128, '#ffe27a'); if (!S.ship.cap) snd.play('coin'); } }
  else if (e === 'drop') mile['b' + k] = 1;
  else if (e === 'up') { const [x, y] = posOf(k); if (v) { snd.play('mile'); if (typeof k === 'number') mile['m' + k] = 1.6; burst(x, y, ['#ffe14d', '#ff6b4a', '#fff'], 20);
    const m = typeof k === 'number' ? (D.WORKERS.includes(v) ? 'Neuer Arbeiter!' : 'Doppelte Ladung!') : k === 'ship' ? 'Neuer Pelikan!' : '+10 % Tempo!'; say(m, Math.min(x, W - 80), y - 8, '#ffe27a', 19); } }
  else if (e === 'open') { snd.play('open'); burst(mx() + mw() / 2, fy(k) + 60, [D.STATIONS[k].col, '#fff', '#ffe14d'], 30); toast(`${D.STATIONS[k].n} ist eröffnet!`, 1); go(fy(k) - H * .4); }
  else if (e === 'hire') { const cp = G.slot(k).cap; snd.play('hire'); if (cp.r > 1 || (!S.n && slots().filter(q => G.slot(q).cap).length < 4)) capModal(k, cp); else toast(`${D.CAP_NAMES[cp.f]} ist an Bord: ${D.SKILLS[cp.s].n}`); }
  else if (e === 'skill') { const cp = G.slot(k).cap; if (!S.res.auto || cp.s === 'rabatt') { snd.play('skill'); const [x, y] = posOf(k); say(D.SKILLS[cp.s].n + '!', x - 50, y, '#ffe27a', 20); } }
  else if (e === 'quest') { snd.play('pearl'); toast(`Ziel geschafft! +${k} Perlen`, 1); }
  else if (e === 'res') snd.play('mile');
  else if (e === 'ach') { snd.play('open'); toast(`Erfolg: ${k.n} ${v}! +${D.ACH_P[v - 1]} Perlen`, 1); }
  if (e !== 'sold' && e !== 'drop' && e !== 'load' && e !== 'dock') ui();
}

// ---- Eingabe auf der Welt ----
const world = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top + scroll]; };
const at = (x, y) => { for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h; } };
let ptr = null, rep = 0;
const endHold = () => { clearTimeout(rep); rep = 0; holdKey = null; };
cv.addEventListener('pointerdown', e => {
  if (ptr) return; snd.start(); const [x, y] = world(e), h = at(x, y); ptr = { id: e.pointerId, y: e.clientY, x: e.clientX, s: scroll, h, mv: 0, ly: e.clientY, lt: e.timeStamp }; vel = 0; target = null;
  try { cv.setPointerCapture(e.pointerId); } catch {}
  if (h && h.k[0] === 'u' && h.k !== 'sub') { holdKey = h.k; const loop = () => { ptr && (ptr.held = 1); if (h.fn() && holdKey) rep = setTimeout(loop, 95); }; rep = setTimeout(loop, 420); }
  else if (h && (h.k === 'fish' || h.k === 'bub')) { h.fn(); ptr.held = 1; }
});
cv.addEventListener('pointermove', e => {
  if (!ptr || e.pointerId !== ptr.id) { if (e.pointerType === 'mouse') { const [x, y] = world(e); cv.classList.toggle('point', !!at(x, y)); } return; }
  const d = e.clientY - ptr.y; if (!ptr.mv && Math.hypot(d, e.clientX - ptr.x) > 9) { ptr.mv = 1; endHold(); }
  if (ptr.mv) { scroll = clampS(ptr.s - d); const dt = Math.max(1, e.timeStamp - ptr.lt); vel = vel * .4 + (ptr.ly - e.clientY) / dt * 1000 * .6; ptr.ly = e.clientY; ptr.lt = e.timeStamp; }
});
const up = e => { if (!ptr || e.pointerId !== ptr.id) return; const p = ptr; ptr = null; endHold(); if (e.type === 'pointerup' && !p.mv && !p.held && p.h) p.h.fn(); if (e.timeStamp - p.lt > 90) vel = 0; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); target = null; vel = 0; scroll = clampS(scroll + e.deltaY * (e.deltaMode ? 30 : 1)); }, { passive: false });
cv.addEventListener('keydown', e => { const d = { ArrowDown: 140, ArrowUp: -140, PageDown: H * .8, PageUp: -H * .8, Home: -1e6, End: 1e6 }[e.key]; if (d) { e.preventDefault(); go((target ?? scroll) + d); } });
const clampS = v => Math.max(0, Math.min(maxScroll(), v)), go = v => { vel = 0; target = clampS(v); };

// ---- Seitenleiste ----
const TABS = [['betrieb', 'Betrieb'], ['crew', 'Crew'], ['forsch', 'Forschung'], ['aqua', 'Fische'], ['reise', 'Reise'], ['mehr', 'Extras']];
let cur = 'betrieb', open = false; const wide = matchMedia('(min-width:900px)');
$('tabs').innerHTML = TABS.map(([k, n]) => `<button data-tab="${k}">${svg(k)}${n}</button>`).join('');
function tab(k, force) {
  if (!wide.matches && open && cur === k && !force) open = false; else { open = true; cur = k; }
  $('panel').classList.toggle('open', open); $('view').scrollTop = 0; lastHTML = ''; $('ptitle').textContent = { aqua: 'Aquarium', reise: D.BAYS[S.n % D.BAYS.length].n, crew: 'Deine Crew' }[cur] || TABS.find(t => t[0] === cur)[1]; ui();
}
$('tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { snd.start(); snd.play('tap'); tab(b.dataset.tab); } };
$('pclose').onclick = () => { open = false; $('panel').classList.remove('open'); ui(); };
wide.addEventListener('change', () => { lastHTML = ''; ui(); });

const btn = (a, h, ok, cl = '') => `<button class="btn ${cl}" data-a="${a}" ${ok ? '' : 'disabled'}>${h}</button>`;
const slots = () => ['lift', 'ship', ...S.st.keys()];
const nameOf = k => k === 'lift' ? 'U-Boot' : k === 'ship' ? 'Hafen' : D.STATIONS[k].n;
const VIEW = {
  betrieb() {
    const nk = G.neck(), m = G.mineRate(true), v = G.value();
    let h = `<p>${nk === 'lift' ? 'Das <b>U-Boot</b> kommt nicht hinterher. Bau es aus!' : nk === 'ship' ? 'Der <b>Hafen</b> kommt nicht hinterher. Bau ihn aus!' : nk === 'mine' ? 'U-Boot und Hafen haben noch Platz. Bau deine <b>Stationen</b> aus!' : 'Stell überall Kapitäne ein, dann läuft alles von selbst.'}</p>`;
    for (const k of slots()) {
      const n = G.amount(k), co = G.cost(k, n), l = G.slot(k).l, a = G.prevMile(k), b = G.nextMile(k);
      const r = k === 'lift' ? G.liftRate() : k === 'ship' ? G.shipRate() : G.stRate(k);
      const bonus = !b ? '' : typeof k === 'number' ? (D.WORKERS.includes(b) ? 'neuer Arbeiter' : 'doppelte Ladung') : k === 'ship' ? 'neuer Pelikan' : '+10 % Tempo';
      h += `<div class="row ${nk === k ? 'neck' : ''}"><canvas data-p="${typeof k === 'number' ? 'w' + D.STATIONS[k].kind : k}"></canvas><div><b>${nameOf(k)}</b><small>Stufe ${l} · ${fmt(r * v)}/s</small>${b ? `<small>Stufe ${b}: ${bonus}</small><div class="lv"><i style="width:${(l - a) / (b - a) * 100}%"></i></div>` : ''}</div>${btn('up:' + k, `+${n}<br>${fmt(co)}`, S.coins >= co)}</div>`;
    }
    return h;
  },
  crew() {
    let h = '<p>Ein Kapitän lässt seinen Bereich von selbst laufen und hat eine Fähigkeit. Tippe auf sein Bullauge, um sie zu starten.</p>';
    for (const k of slots()) {
      const cp = G.slot(k).cap;
      if (!cp) { const co = G.hireCost(k); h += `<div class="row"><canvas data-p="hat"></canvas><div><b>${nameOf(k)}</b><small>Noch kein Kapitän</small></div>${btn('hire:' + k, `Einstellen<br>${fmt(co)}`, S.coins >= co)}</div>`; continue; }
      const R = D.RAR[cp.r];
      h += `<div class="row"><canvas data-p="c${capKind(k)}"></canvas><div><b>${D.CAP_NAMES[cp.f]}</b><small>${nameOf(k)} · <span style="color:${R.col}">${R.n}</span></small><small>${D.SKILLS[cp.s].n}: ${D.SKILLS[cp.s].d(D.CAP_POW[cp.r])}</small></div><div style="display:grid;gap:7px">${btn('use:' + k, cp.on > 0 ? `aktiv ${time(cp.on)}` : cp.cd > 0 ? time(cp.cd) : 'Starten', !(cp.on > 0 || cp.cd > 0), 'y')}${btn('roll:' + k, `<small>Tauschen</small>${pp(D.REROLL)}`, S.pearls >= D.REROLL, 'w')}</div></div>`;
    }
    return h;
  },
  forsch() {
    return '<p>Forschung kostet Perlen und bleibt für immer, auch in neuen Buchten.</p>' + D.RESEARCH.map(r => {
      const l = S.res[r.id] || 0, co = D.resCost(r, l), mxd = l >= r.max;
      return `<div class="row" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${r.n}</b><small>${r.d}</small><small class="r">${mxd ? 'Fertig erforscht' : `Nächste Stufe: ${r.u}`} · ${l}/${r.max}</small><div class="lv"><i style="width:${l / r.max * 100}%"></i></div></div>${mxd ? '' : btn('res:' + r.id, pp(co), S.pearls >= co)}</div>`;
    }).join('');
  },
  aqua() {
    if (sub.aqua === 'f2') return seg('aqua') + `<p>In den Tauchgängen liegen Truhen mit Fundstücken. Mehrfach gefunden werden sie stärker. ${Object.keys(S.rel).length} von ${D.RELICS.length} gefunden.</p>` + D.RELICS.map((r, i) => {
      const n = S.rel[i] || 0, l = G.relLv(i), nx = D.RELIC_LV[l];
      return `<div class="row" style="grid-template-columns:50px minmax(0,1fr)"><canvas data-p="r${i}${n ? '' : 's'}"></canvas><div><b>${n ? r.n : '???'}</b><small>${n ? `+${pct(l * r.per)} ${r.u}` : 'Noch nicht gefunden'}</small><div class="stars" style="justify-content:flex-start">${D.RELIC_LV.map((_, q) => `<i class="${q < l ? 'on' : ''}"></i>`).join('')}<small style="margin-left:6px">${n ? nx ? `${n}/${nx}` : 'Meister!' : ''}</small></div></div></div>`; }).join('');
    let h = seg('aqua') + `<p>Tippe vorbeischwimmende Fische an. Alle zusammen bringen <b>+${pct(G.fishBonus())}</b> Einnahmen. ${Object.keys(S.fish).length} von ${D.FISH.length} Arten entdeckt.</p>`;
    D.BAYS.forEach((b, j) => {
      if (j > S.n + 1) return; const lock = j > S.n; h += `<h3>${lock ? 'Unbekannte Bucht' : b.n}</h3><div class="dex">`;
      D.FISH.forEach((f, i) => { if (f.bay !== j) return; const n = S.fish[i] || 0, lv = G.fishLv(i), nx = D.FISH_LV[lv];
        h += `<div class="${n ? '' : 'no'}"><canvas data-p="f${i}${n ? '' : 's'}"></canvas>${n ? f.n : '???'}<small style="color:${D.RAR[f.r].col}">${D.RAR[f.r].n}</small>${n ? `<div class="stars">${D.FISH_LV.map((_, q) => `<i class="${q < lv ? 'on' : ''}"></i>`).join('')}</div><small>${nx ? `${n}/${nx} gefangen` : 'Meister!'}</small>` : ''}</div>`; });
      h += '</div>';
    });
    return h;
  },
  reise() {
    const g = D.bayGoal(S.n), st = G.starsFor(), nx = D.BAYS[(S.n + 1) % D.BAYS.length];
    return `<div class="route">${D.BAYS.map((b, i) => `<div class="${i === S.n % D.BAYS.length ? 'on' : i < S.n ? 'was' : ''}" style="background:linear-gradient(${b.sky[0]} 20%,${b.top} 34%,${b.deep})" lang="de">${b.n}</div>`).join('')}</div>
    <div class="big"><small>Verdient in dieser Bucht</small><b class="n">${fmt(S.bay)}</b><div class="bar"><i style="width:${chart() * 100}%"></i></div><small>Ziel für die Seekarte: ${fmt(g)}</small></div>
    <div class="big"><b>Weiter nach: ${nx.n}</b><p style="margin:6px 0;color:var(--mute);font-size:15px">Stationen, Münzen und Kapitäne bleiben zurück. Perlen, Forschung und Fische kommen mit. In der neuen Bucht gibt es ${Math.min(15, D.bayStations(S.n + 1))} Stationen${S.n + 1 < D.BAYS.length ? ' und neue Fische' : ''}.</p>
    <p style="margin:0 0 10px;font-size:15px">${st ? `Du bekommst <b>${st} Seesterne</b>. Je mehr du vorher verdienst, desto mehr werden es.` : `Jeder Seestern bringt für immer +${pct(G.starPer())} Einnahmen.`}</p>${btn('sail', st ? `Segel setzen: +${st} Seesterne` : 'Seekarte noch nicht fertig', !!st)}</div>
    <div class="big"><dl><dt>Deine Seesterne</dt><dd>${S.stars}</dd><dt>Bonus durch Seesterne</dt><dd>+${pct(S.stars * G.starPer())}</dd><dt>Reisen</dt><dd>${S.n}</dd></dl></div>`;
  },
  mehr() {
    daily(); const g = giftNow();
    if (sub.mehr === 'e2') return seg('mehr') + `<p>Jede geschaffte Stufe bringt für immer <b>+${pct(D.ACH_BONUS)}</b> Einnahmen. Zusammen sind es jetzt <b>+${pct(G.achBonus())}</b>.</p>` + [...D.ACH].sort((a, b) => G.achReady(b) - G.achReady(a)).map(a => {
      const l = S.ach[a.id] || 0, mx = l >= a.t.length, n = a.t[Math.min(l, a.t.length - 1)], v = Math.min(n, G.achVal(a.id));
      return `<div class="row" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${a.n}</b><small>${mx ? 'Alle Stufen geschafft!' : a.d(fmt(n))}</small>${mx ? '' : `<small class="r">${fmt(v)} von ${fmt(n)}</small><div class="lv"><i style="width:${a.id === 'total' ? Math.log10(1 + v) / Math.log10(n) * 100 : v / n * 100}%"></i></div>`}<div class="stars" style="justify-content:flex-start">${a.t.map((_, q) => `<i class="${q < l ? 'on' : ''}"></i>`).join('')}</div></div>${mx ? '' : btn('ach:' + a.id, pp('+' + D.ACH_P[l]), G.achReady(a), 'y')}</div>`; }).join('');
    return seg('mehr') + `<h3>Doppelte Einnahmen</h3><div class="row"><canvas data-p="x2"></canvas><div><b>10 Minuten ×2</b><small>${S.boost > 0 ? `läuft noch ${time(S.boost)}` : 'Alle Verkäufe zählen doppelt'}</small></div>${btn('x2', pp(BOOST_P), S.pearls >= BOOST_P && S.boost < 600, 'y')}</div>
    <h3>Tägliche Schatztruhe</h3><div class="row"><canvas data-p="chest"></canvas><div><b>Tag ${g.n}</b><small>${g.ok ? 'Deine Truhe ist bereit' : 'Morgen gibt es die nächste'}</small></div>${btn('gift', g.ok ? pp('+' + g.p) : 'Abgeholt', g.ok, 'y')}</div>
    <h3>Heute zu tun</h3>${S.day.t.map((t, i) => { const q = D.DAILY[t], a = Math.min(q.n, Math.floor(S.day.c[q.k] || 0)), dn = a >= q.n; return `<div class="row" style="grid-template-columns:minmax(0,1fr) auto"><div><b>${q.d}</b><small>${a} von ${q.n}</small><div class="lv"><i style="width:${a / q.n * 100}%"></i></div></div>${btn('day:' + i, S.day.got[i] ? 'Fertig' : pp('+5'), dn && !S.day.got[i], 'y')}</div>`; }).join('')}
    <h3>Statistik</h3><div class="big"><dl><dt>Insgesamt verdient</dt><dd>${fmt(S.total)}</dd><dt>Spielzeit</dt><dd>${time(S.stats.play)}</dd><dt>Fische gefangen</dt><dd>${fmt(S.stats.fish)}</dd><dt>Schatzblasen</dt><dd>${fmt(S.stats.bub)}</dd><dt>Ausbaustufen</dt><dd>${fmt(S.stats.ups)}</dd><dt>Bester Tauchgang</dt><dd>${S.best} Perlen</dd></dl></div>
    <h3>Einstellungen</h3><div class="two">${btn('zz', 'Lautstärke, Dark Mode …', 1, 'y')}${btn('zzk', 'Anmelden / Konto', 1, 'y')}${btn('snd', S.opts.snd ? 'Klänge: an' : 'Klänge: aus', 1, 'w')}${btn('mus', S.opts.mus ? 'Musik: an' : 'Musik: aus', 1, 'w')}${btn('code', 'Spielstand sichern', 1, 'w')}${btn('reset', 'Neu anfangen', 1, 'w')}</div>`;
  }
};
// Reiter mit zwei Seiten
const SUBS = { aqua: [['f1', 'Fische'], ['f2', 'Fundstücke']], mehr: [['e1', 'Täglich'], ['e2', 'Erfolge']] }, sub = { aqua: 'f1', mehr: 'e1' }, BOOST_P = 15;
const seg = k => `<div class="seg">${SUBS[k].map(([a, n]) => `<button class="${sub[k] === a ? 'on' : ''}" data-a="sub:${k}:${a}" aria-pressed="${sub[k] === a}">${n}${a === 'e2' && D.ACH.some(x => G.achReady(x)) ? '<i></i>' : ''}</button>`).join('')}</div>`;
let lastHTML = '', down = false;
$('view').addEventListener('pointerdown', () => { down = true; }); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => { down = false; }, 0));
function panel() {
  if (down || !(wide.matches || open)) return; const h = VIEW[cur](); if (h === lastHTML) return; lastHTML = h;
  const v = $('view'), f = document.activeElement, a = f && v.contains(f) && f.dataset.a; v.innerHTML = h; v.querySelectorAll('canvas[data-p]').forEach(icon);
  if (a) { const b = v.querySelector(`[data-a="${a}"]`); if (b) b.focus({ preventScroll: true }); }
}
const icons = new Map();
function icon(o) { // kleine Bilder in der Leiste, einmal gezeichnet
  const p = o.dataset.p, f = p[0] === 'f', w = f ? 84 : 50, h = f ? 60 : 50, s = 2; o.width = w * s; o.height = h * s; let im = icons.get(p);
  if (!im) { im = document.createElement('canvas'); im.width = o.width; im.height = o.height; paint(im.getContext('2d'), p, w, h, s); icons.set(p, im); }
  o.getContext('2d').drawImage(im, 0, 0);
}
function paint(q, p, w, h, s) {
  q.scale(s, s); q.translate(w / 2, h / 2);
  if (p[0] === 'f') { const i = parseInt(p.slice(1)), fm = D.FISH[i].form; q.translate(fm === 'ray' ? 6 : fm === 'eel' ? 4 : fm === 'narwhal' ? -7 : 0, fm === 'jelly' ? -6 : fm === 'king' ? 5 : 2); q.scale(1.02, 1.02); A.fish(q, i, .3, p.endsWith('s')); }
  else if (p[0] === 'w' || /^c\d/.test(p)) { const k = +p[1]; q.translate(k === 2 ? -3 : 0, 19); q.scale(1.02, 1.02); A.worker(q, k, 0, 0, 0, p[0] === 'c'); }
  else if (p === 'lift') { q.scale(.78, .78); q.translate(1, 6); A.submarine(q, 0, .5, '#ff9db0', 0); }
  else if (p === 'ship') { q.translate(-5, 23); q.scale(.9, .9); A.pelican(q, 0, 1, '#ff9db0', 0); }
  else if (p === 'chest') { q.translate(0, 20); q.scale(1.2, 1.2); A.chest(q, 0, '#ffd23f'); }
  else if (p[0] === 'r') A.relic(q, parseInt(p.slice(1)), p.endsWith('s'));
  else if (p === 'x2') { el(q, 0, 0, 21); q.fillStyle = '#ff6b4a'; q.fill(); q.strokeStyle = '#8c2f18'; q.lineWidth = 2; q.stroke(); q.font = font(19); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff'; q.fillText('×2', 0, 1.5); }
  else { q.globalAlpha = .5; q.translate(0, 6); el(q, 0, 0, 17, 5); q.fillStyle = '#3d7d92'; q.fill(); rr(q, -13, -15, 26, 15, 7); q.fillStyle = '#9cc7cf'; q.fill(); q.fillStyle = '#3d7d92'; q.fillRect(-13, -5, 26, 5); }
}
$('view').onclick = e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; down = false; snd.start(); const [a, r, r2] = b.dataset.a.split(':'), k = r === 'lift' || r === 'ship' ? r : +r;
  if (a === 'up') buy(k); else if (a === 'hire') G.hire(k); else if (a === 'roll') { const cp = G.slot(k).cap; if (cp.r > 1) ask('Kapitän wirklich tauschen?', `${D.CAP_NAMES[cp.f]} ist ${D.RAR[cp.r].n}. Der neue Kapitän kann schwächer sein.`, 'Tauschen', () => G.reroll(k)); else G.reroll(k); }
  else if (a === 'sub') { sub[r] = r2; $('view').scrollTop = 0; } else if (a === 'ach') G.achClaim(r); else if (a === 'x2') { if (S.pearls >= BOOST_P && S.boost < 600) { S.pearls -= BOOST_P; addBoost(); } } else if (a === 'use') G.use(k); else if (a === 'res') G.research(r);
  else if (a === 'sail') sailAsk(); else if (a === 'gift') gift(); else if (a === 'day') { if (!S.day.got[k]) { S.day.got[k] = 1; S.pearls += 5; snd.play('pearl'); toast('+5 Perlen', 1); } }
  else if (a === 'snd' || a === 'mus') { S.opts[a] = S.opts[a] ? 0 : 1; snd.set(S.opts); } else if (a === 'zz' || a === 'zzk') { save(); ZZ.oeffnen(a === 'zzk' ? 'konto' : 'set'); } else if (a === 'code') codeModal(); else if (a === 'reset') ask('Wirklich neu anfangen?', 'Alles geht verloren: Stationen, Perlen, Fische und Seesterne.', 'Alles löschen', () => replace(fresh()));
  ui(); save();
};
function addBoost() { S.boost = Math.min(1200, S.boost + 600); snd.play('skill'); toast('Doppelte Einnahmen für 10 Minuten!', 1); }
function replace(n) { frozen = true; n.opts = { ...S.opts }; n.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} location.reload(); }

// ---- Tägliches ----
function daily() {
  const d = today(); if (S.day && S.day.d === d) return;
  let r = [...d].reduce((a, x) => (a * 31 + x.charCodeAt(0)) >>> 0, 7); const p = D.DAILY.map((_, i) => i), t = []; while (t.length < 3) { r = (r * 16807 + 11) % 2147483647; t.push(p.splice(r % p.length, 1)[0]); }
  S.day = { d, t, c: {}, got: [0, 0, 0] };
}
function giftNow() {
  const d = today(), y = new Date(); y.setDate(y.getDate() - 1); const ok = S.gift.d !== d, n = ok ? (S.gift.d === today(y) ? S.gift.n + 1 : 1) : S.gift.n; return { ok, n, p: D.GIFT[Math.min(n, 7) - 1] };
}
function gift() { const g = giftNow(); if (!g.ok) return; S.gift = { d: today(), n: g.n }; S.pearls += g.p; snd.play('open'); toast(`Truhe geöffnet: +${g.p} Perlen`, 1); }

// ---- Fenster ----
function modal(h, acts, p, after) {
  const m = $('modal'), b = m.firstElementChild; b.innerHTML = h + `<div class="acts">${acts.map((a, i) => `<button class="btn ${a[2] || ''}" data-i="${i}">${a[0]}</button>`).join('')}</div>`; m.hidden = false;
  const cn = b.querySelector('canvas'); if (cn && p) { cn.width = 450; cn.height = 360; const q = cn.getContext('2d'); q.scale(3, 3); p(q); }
  b.onclick = e => { const t = e.target.closest('[data-i]'); if (!t) return; snd.start(); const a = acts[t.dataset.i]; if (!(a[1] && a[1]() === false)) { if (b.contains(t)) m.hidden = true; nextModal(); } ui(); }; if (after) after(b); b.querySelector('.btn').focus({ preventScroll: true });
}
let diving = null; const queue = []; const later = f => { if ($('modal').hidden && !diving) f(); else queue.push(f); }, nextModal = () => { if ($('modal').hidden && !diving && queue.length) queue.shift()(); };
addEventListener('keydown', e => { if (e.key !== 'Escape' || $('modal').hidden) return; const l = $('modal').querySelectorAll('.acts .btn'); (l.length > 1 ? [...l].find(x => x.classList.contains('w')) || l[0] : l[0]).click(); });
const ask = (t, p, y, fn) => later(() => modal(`<h2>${t}</h2><p>${p}</p>`, [['Abbrechen', null, 'w'], [y, fn]]));
function capModal(k, cp) {
  const R = D.RAR[cp.r];
  later(() => modal(`<canvas></canvas><h2>${D.CAP_NAMES[cp.f]}</h2><p><b style="color:${R.col}">${R.n}</b> · übernimmt: ${nameOf(k)}</p><p><b>${D.SKILLS[cp.s].n}:</b> ${D.SKILLS[cp.s].d(D.CAP_POW[cp.r])} für ${time(D.SKILL_T * (1 + G.R('schule')))}. Tippe dafür auf das Bullauge.</p>`, [['An Bord!']], q => {
    q.translate(75, 60); el(q, 0, 0, 54); q.fillStyle = R.col; q.fill(); el(q, 0, 0, 47); q.fillStyle = '#bfeef0'; q.fill(); q.save(); el(q, 0, 0, 47); q.clip(); const kd = capKind(k); q.translate(kd === 2 ? -9 : 0, 34); q.scale(2, 2); A.worker(q, kd, 0, 0, 0, 1); q.restore();
  }));
}
function sailAsk() {
  const s = G.starsFor(), nb = D.BAYS[(S.n + 1) % D.BAYS.length].n; if (!s) return;
  later(() => modal(`<h2>Auf nach: ${nb}</h2><div class="n">${svg('star')}+${s}</div><p>Stationen, Münzen und Kapitäne bleiben zurück. Perlen, Forschung und Fische nimmst du mit.</p>`, [['Noch bleiben', null, 'w'], ['Segel setzen', () => { G.sail(); snd.setBay(S.n); snd.play('sail'); rooms.clear(); swim = []; bubs = []; fx = []; mile = {}; scroll = 0; target = null; vel = 0; tab('reise', 1); if (!wide.matches) { open = false; $('panel').classList.remove('open'); } toast(`Willkommen: ${nb}!`, 1); save(); if (window.ADS) ADS.mid(); }]]));
}
function codeModal() {
  save(); later(() => modal('<h2>Spielstand sichern</h2><p>Kopiere den Code und füge ihn auf einem anderen Gerät hier ein.</p><textarea id="code" spellcheck="false" aria-label="Sicherungs-Code"></textarea><p id="cmsg"></p>', [
    ['Kopieren', () => { const t = $('code'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => { $('cmsg').textContent = 'Kopiert!'; }, () => { $('cmsg').textContent = 'Bitte den markierten Code selbst kopieren.'; }); return false; }],
    ['Code laden', () => { const n = unpack($('code').value); if (!n) { $('cmsg').textContent = 'Dieser Code stimmt nicht. Hast du ihn ganz kopiert?'; return false; } replace(n); }, 'y'], ['Schließen', null, 'w']], null, () => { $('code').value = pack(S); }));
}
function toast(t, gold) { const b = $('toasts'), d = document.createElement('div'); d.className = 'toast' + (gold ? ' gold' : ''); d.textContent = t; b.append(d); while (b.children.length > 3) b.firstChild.remove(); setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 400); }, 2600); }

// ---- Tauchgang ----
const DIVE_CD = 480e3;
const diveLeft = () => Math.min(DIVE_CD, Math.max(0, S.diveAt + DIVE_CD - Date.now())) / 1000;
$('bDive').onclick = () => {
  snd.start(); const l = diveLeft(); if (l > 0) return toast(`Die Taucherin ruht sich noch ${time(l)} aus`);
  later(() => modal('<h2>Tauchgang</h2><p>Führe die Taucherin mit dem Finger, der Maus oder den Pfeiltasten. Sammle Perlen und Münzen und weiche den Quallen aus. Manchmal liegt unten eine Schatztruhe mit einem Fundstück.</p>', [['Später', null, 'w'], ['Abtauchen', dive]]));
};
function dive() {
  $('dive').hidden = false; S.diveAt = Date.now(); const h = $('dhud');
  const loot = !S.stats.dive || Math.random() < .65; diving = runDive($('dcv'), S.n, th(), i => { h.innerHTML = i ? `<span>${[0, 1, 2].map(k => `<svg viewBox="0 0 24 24" class="${k < i.hearts ? '' : 'x'}"><use href="#i-heart"/></svg>`).join('')}</span><span>${i.left} s</span>${pp(i.pts)}` : ''; }, snd.play, (pts, gold, hearts, found) => {
    diving = null; $('dive').hidden = true; const p = Math.round(Math.min(15, Math.max(pts ? 1 : 0, Math.floor(pts / 5)) + (hearts === 3 ? 2 : 0)) * (1 + G.R('perle'))), rl = found ? G.findRelic() : null, m = Math.max(30, G.rate(false) * 45, G.flow * 45) * (gold + pts / 10); const rec = pts > S.best; S.best = Math.max(S.best, pts); S.pearls += p; G.earn(m); G.count('dive'); save();
    later(() => modal(`<h2>${hearts > 0 ? 'Gut getaucht!' : 'Autsch, Quallen!'}</h2><p>${pts} Perlen eingesammelt${rec ? ', das ist dein Rekord' : ''}.${hearts === 3 ? ' Kein einziger Treffer: 2 Perlen extra!' : ''}</p><div class="n">${svg('pearl')}+${p}</div><div class="n">${svg('coin')}+${fmt(m)}</div>`, [['Einsammeln']]));
    if (rl) later(() => { snd.play('open'); const r = D.RELICS[rl.i]; modal(`<canvas></canvas><h2>${rl.neu ? 'Neues Fundstück!' : rl.up ? 'Fundstück verstärkt!' : 'Fundstück!'}</h2><p><b>${r.n}</b> · Stufe ${G.relLv(rl.i)}</p><p>+${pct(G.relLv(rl.i) * r.per)} ${r.u}${D.RELIC_LV[G.relLv(rl.i)] ? `. Nächste Stufe bei ${S.rel[rl.i]}/${D.RELIC_LV[G.relLv(rl.i)]}` : ''}</p>`, [['Super!']], q => { q.translate(75, 60); el(q, 0, 0, 52); q.fillStyle = '#ffe27a66'; q.fill(); q.scale(2.1, 2.1); A.relic(q, rl.i); }); });
  }, loot);
}

// ---- Kopfzeile, Ziel, Punkte ----
const AMT = [1, 10, 'next', 'max'], amtN = { 1: '×1', 10: '×10', next: 'Bonus', max: 'Max' };
$('amt').onclick = () => { S.opts.amt = AMT[(AMT.indexOf(S.opts.amt) + 1) % 4]; if (S.opts.amt === 'next') toast('Kauft bis zum nächsten Stufen-Bonus'); snd.start(); snd.play('tap'); ui(); };
// Lautstärke, Dark Mode, Vollbild und Konto stecken im gemeinsamen Menü (assets/zz.js)
$('bSnd').innerHTML = ZZ.zahnrad;
$('bSnd').onclick = () => { snd.start(); save(); ZZ.oeffnen(); };
ZZ.spiel({ klang: snd.volume, an(k) { snd.start(); if (k !== 'mus') S.opts.snd = 1; if (k !== 'sfx') S.opts.mus = 1; snd.set(S.opts); } });
$('bJump').onclick = () => go(scroll > maxScroll() * .5 ? 0 : 1e9);
$('quest').onclick = () => { snd.start(); if (G.claim()) { ui(); save(); return; } const q = G.quest(); if (q.t === 'res') tab('forsch', 1); else if (q.t === 'sail') tab('reise', 1); else if (q.t === 'kinds') tab('aqua', 1); else if (q.t === 'dive' || q.t === 'relic') $('bDive').click(); else if (typeof q.i === 'number') go(fy(Math.min(q.i, S.st.length)) - H * .45); else if (q.t === 'fish' || q.t === 'bub') toast(q.t === 'fish' ? 'Fische schwimmen ab und zu durchs Bild' : 'Schatzblasen steigen ab und zu auf'); else go(0); };
function qText(q) {
  if (q.d) return q.d; const n = q.n, s = typeof q.i === 'number' ? D.STATIONS[q.i].n : '';
  return { lvl: `Bringe „${s}“ auf Stufe ${n}`, cap: q.i === 'lift' ? 'Stell einen Kapitän fürs U-Boot ein' : q.i === 'ship' ? 'Stell einen Kapitän für den Hafen ein' : `Stell einen Kapitän ein: ${s}`, open: `Baue die Station „${s}“`, lift: `Bringe das U-Boot auf Stufe ${n}`, ship: `Bringe den Hafen auf Stufe ${n}`, fish: n > 1 ? `Fange ${n} Fische` : 'Fange einen vorbeischwimmenden Fisch', res: 'Erforsche eine Verbesserung', skill: n > 1 ? `Nutze ${n} Kapitäns-Fähigkeiten` : 'Tippe auf ein Bullauge mit Blitz', bub: `Zerplatze ${n} Schatzblasen`, dive: 'Mache einen Tauchgang', kinds: `Entdecke ${n} Fischarten`, relic: `Finde ${n} Fundstücke beim Tauchen`, ups: `Kaufe ${n} Ausbaustufen`, sail: `Reise nach: ${D.BAYS[(n || 0) % D.BAYS.length].n}` }[q.t];
}
// Werbung gibt es nur dort, wo die Plattform window.ADS bereitstellt (siehe cg.js), sonst bleibt alles unsichtbar
const ads = () => window.ADS && ADS.ready(); let nextOffer = 0;
$('boost').onclick = () => {
  if (!ads() || S.boost > 0) return; snd.start(); nextOffer = Date.now() + 600e3;
  later(() => modal('<h2>Doppelte Einnahmen</h2><p>Schau ein kurzes Video und verdiene 10 Minuten lang doppelt.</p>', [['Nein danke', null, 'y'], ['▶ Video ansehen', () => ADS.reward(addBoost), 'y']]));
};
const set = (id, v) => { const e = $(id); if (e.textContent !== v) { e.textContent = v; return true; } };
let lastQ = '', lastP = S.pearls;
function hud() {
  set('coins', fmt(S.coins)); set('rate', `${fmt(S.lift.cap && S.ship.cap ? Math.max(G.rate(), 0) : G.flow)}/s`); set('pearls', fmt(S.pearls)); set('stars', String(S.stars)); $('hStar').hidden = !S.stars || W < 340;
  if (S.pearls > lastP) { const e = $('hPearl'); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } lastP = S.pearls;
  const offer = !(S.boost > 0) && ads() && S.stats.play > 300 && Date.now() > nextOffer; $('boost').hidden = !(S.boost > 0) && !offer; $('boost').classList.toggle('offer', offer); set('boost', offer ? '▶ ×2' : `×2 noch ${time(S.boost)}`);
}
function ui() {
  hud(); const q = G.quest(), [a, b] = G.questNow(q), dn = a >= b;
  const h = `<span class="q">${dn ? 'Geschafft! Tippe für deine Belohnung' : qText(q) + (b > 1 ? ` (${Math.floor(a)}/${b})` : '')}<i style="--p:${Math.min(100, a / b * 100)}%"></i></span>${pp('+' + q.p)}`;
  if (h !== lastQ) { lastQ = h; $('quest').innerHTML = h; $('quest').classList.toggle('done', dn); }
  set('amt', amtN[S.opts.amt]);
  const dl = diveLeft(); $('bDive').classList.toggle('off', dl > 0); $('bDive').lastElementChild.textContent = dl > 0 ? time(dl) : '';
  const dw = scroll <= maxScroll() * .5; $('bJump').firstElementChild.innerHTML = `<use href="#i-${dw ? 'down' : 'up'}"/>`; $('bJump').setAttribute('aria-label', dw ? 'Nach unten' : 'Nach oben'); $('bJump').hidden = maxScroll() < 60;
  daily(); const dot = { crew: slots().some(k => !G.slot(k).cap && S.coins >= G.hireCost(k)), forsch: D.RESEARCH.some(r => (S.res[r.id] || 0) < r.max && S.pearls >= D.resCost(r, S.res[r.id] || 0)), reise: G.starsFor() > 0, mehr: giftNow().ok || D.ACH.some(x => G.achReady(x)) || S.day.t.some((t, i) => !S.day.got[i] && (S.day.c[D.DAILY[t].k] || 0) >= D.DAILY[t].n) };
  for (const e of $('tabs').children) { const k = e.dataset.tab, on = k === cur && (wide.matches || open); e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); e.classList.toggle('dot', !!dot[k] && !on); }
  panel();
}

// ---- Vollbild (über die Zockerzone-Seite oder selbst) ----
const inFrame = ZZ.imPortal; let voll = false;
$('bFull').onclick = () => {
  if (inFrame) return parent.postMessage({ zz: 'vollbild', an: !voll }, '*');
  const d = document, e = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const f = e.requestFullscreen || e.webkitRequestFullscreen; if (f) { const r = f.call(e); if (r && r.catch) r.catch(() => {}); } }
};
addEventListener('message', e => { if (e.source === parent && e.data && e.data.zz === 'vollbild-status') voll = !!e.data.an; });

// ---- Ablauf ----
const twice = v => { G.earn(v); snd.play('open'); toast(`Verdoppelt: +${fmt(v)}`, 1); };
function away(sec) {
  if (sec < 5) return; const o = G.offline(sec); S.diveAt = Math.min(S.diveAt, Date.now()); if (!(o.c > 0)) return; G.earn(o.c); if (sec < 90) return;
  later(() => modal(`<canvas></canvas><h2>Willkommen zurück!</h2><p>Deine Crew hat ${time(o.t)} ohne dich weitergearbeitet${sec > o.max ? ' (mehr geht mit der Forschung „Nachtschicht“)' : ''}.</p><div class="n">${svg('coin')}+${fmt(o.c)}</div>`, [['Einsammeln', () => snd.play('coin'), ads() ? 'y' : 'w'], [`Verdoppeln ${pp(10)}`, () => { if (S.pearls < 10) { toast('Dafür fehlen noch Perlen'); return false; } S.pearls -= 10; twice(o.c); }, 'y'], ...(ads() ? [['▶ Verdoppeln', () => ADS.reward(() => twice(o.c)), 'y']] : [])], q => { q.translate(75, 74); q.scale(1.9, 1.9); A.submarine(q, 0, .8, '#ffd23f', 0); }));
}
function spawn(dt) {
  if ((nextFish -= dt) <= 0 && !swim.length && S.stats.sold > 2) {
    nextFish = (26 + Math.random() * 22) / (1 + G.R('koeder')); const pool = D.FISH.map((f, i) => ({ f, i })).filter(o => o.f.bay === S.n % D.BAYS.length); let x = Math.random() * pool.reduce((a, o) => a + D.RAR[o.f.r].w, 0), o; for (o of pool) if ((x -= D.RAR[o.f.r].w) <= 0) break;
    const l = Math.random() < .5, lo = Math.max(scroll + 90, Y0 + 40), hi = Math.max(lo + 40, scroll + H - 90); swim.push({ id: o.i, x: l ? -50 : W + 50, y: lo + Math.random() * (hi - lo), v: (l ? 1 : -1) * (46 + o.f.r * 13) * Math.max(1, W / 700), t: 0, got: 0, need: D.RAR[o.f.r].taps });
  }
  if ((nextBub -= dt) <= 0 && S.stats.sold > 5) { nextBub = (75 + Math.random() * 50) / (1 + G.R('blase')); const r = Math.random(); bubs.push({ k: r < .5 ? 'coin' : r < .75 ? 'boost' : 'pearl', x: X0 + SH + 40 + Math.random() * (CW - SH - 150), y: scroll + H + 40, t: 0 }); }
}
let prev = performance.now(), wall = Date.now(), uiT = 0, saveT = 0;
function frame(now) {
  requestAnimationFrame(frame); if (window.PAUSED) { prev = now; wall = Date.now(); return; }
  const w = Date.now(), real = (w - wall) / 1000; wall = w; let dt = Math.min(.25, Math.max(0, (now - prev) / 1000)), gt = Math.min(5, Math.max(0, (now - prev) / 1000)); prev = now;   // die Spielwelt holt kurze Hänger nach
  if (real > 5) away(real);
  T += dt; if (real > 5) gt = 0; for (let t = gt; t > 1e-6;) { const s = Math.min(.1, t); G.step(s); t -= s; }
  if (!diving) {
    if (target !== null) { scroll += (target - scroll) * (1 - Math.exp(-dt * 7)); if (Math.abs(target - scroll) < 1) { scroll = target; target = null; } }
    else if (!ptr && Math.abs(vel) > 8) { const b = scroll; scroll = clampS(scroll + vel * dt); vel *= Math.exp(-dt * 3.2); if (b === scroll) vel = 0; }
    spawn(dt);
    for (const f of swim) { f.t += dt; f.x += f.v * dt; } swim = swim.filter(f => f.x > -70 && f.x < W + 70);
    for (const b of bubs) { b.t += dt; b.y -= 52 * dt; } bubs = bubs.filter(b => b.y > Math.max(SEA - 10, scroll - 60));
    for (const f of amb) { f.x += f.v * dt; if (f.x > 1.1) f.x = -.1; if (f.x < -.1) f.x = 1.1; }
    for (const f of fx) { f.t += dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; if (f.k === 'chip') f.vy += 260 * dt; } } fx = fx.filter(f => f.t < f.d); if (fx.length > 220) fx.splice(0, fx.length - 220);
    for (const k in mile) if ((mile[k] -= dt * (k[0] === 'm' ? 1 : 5)) <= 0) delete mile[k];
    draw();
  }
  if ((uiT -= dt) <= 0) { uiT = .25; ui(); }
  if ((saveT -= dt) <= 0) { saveT = 5; save(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); snd.pause(document.hidden); });
addEventListener('pagehide', save); new ResizeObserver(size).observe(cv);
size(); snd.set(S.opts); snd.setBay(S.n); tab('betrieb', 1); open = wide.matches; $('panel').classList.toggle('open', open);
if (!isNew && S.t) away(Math.max(0, (Date.now() - S.t) / 1000));
if (S.stats.play > 90 && giftNow().ok) { const g = giftNow(); later(() => modal(`<canvas></canvas><h2>Tägliche Schatztruhe</h2><p>Tag ${g.n}. Komm morgen wieder, dann wird sie größer.</p><div class="n">${svg('pearl')}+${g.p}</div>`, [['Öffnen', gift, 'y']], q => { q.translate(75, 100); q.scale(2.7, 2.7); A.chest(q, 0, '#ffd23f'); })); }
ui(); requestAnimationFrame(frame); if (document.fonts) document.fonts.ready.then(() => { lastHTML = ''; });
if (new URLSearchParams(location.search).has('test')) window.__t = { G, S, ui, size, set scroll(v) { scroll = v; }, get scroll() { return scroll; }, get hits() { return hits; }, fish(i) { swim.push({ id: i, x: W * .6, y: scroll + H * .55, v: 30, t: 0, got: 0, need: D.RAR[D.FISH[i].r].taps }); }, bub(k) { bubs.push({ k, x: W * .4, y: scroll + H * .6, t: 0 }); } };
