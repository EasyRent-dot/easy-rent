// Bonbon Tycoon – Bedienung, Zeichnen, Speichern. Regeln stehen in sim.js, Inhalte in data.js, Bilder in art.js.
import * as D from './data.js';
import * as G from './sim.js';
import * as A from './art.js';
import * as snd from './audio.js';
const { MASCH, TYPEN, ALBUM, AUSBAU, TALENTE, STAEDTE, ZIELE, ERFOLGE, LOOKS } = D;
const KEY = 'bonbon_tycoon_v1', $ = i => document.getElementById(i), root = document.documentElement, W2 = Math.PI * 2;
let roh = null, S; try { roh = JSON.parse(localStorage.getItem(KEY)); } catch {}
S = G.laden(roh);
const save = () => { S.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const ruhig = () => root.hasAttribute('data-zz-ruhig') || matchMedia('(prefers-reduced-motion:reduce)').matches;
const dunkel = () => root.dataset.zz === 'dark';

// ---------- Zahlen ----------
const E = ['', 'Tsd', 'Mio', 'Mrd', 'Bio', 'Brd', 'Trio', 'Trd', 'Quad', 'Qrd', 'Quin', 'Qnrd', 'Sext', 'Sxrd', 'Sept', 'Sprd', 'Okt', 'Okrd'];
function z(n, k = 1) {
  if (!isFinite(n)) return '∞'; if (n < 1000) return (n < 100 && k && n % 1 > .05 ? n.toFixed(1) : String(Math.floor(n + 1e-6))).replace('.', ',');
  let e = Math.floor(Math.log10(n) / 3 + 1e-9), m = n / Math.pow(1000, e); if (m >= 999.95) { m /= 1000; e++; }
  const s = e < E.length ? E[e] : String.fromCharCode(97 + Math.floor((e - E.length) / 26) % 26, 97 + (e - E.length) % 26);
  return (m < 10 ? m.toFixed(2) : m < 100 ? m.toFixed(1) : m.toFixed(0)).replace('.', ',') + ' ' + s;
}
const ganz = n => n < 1e6 ? Math.floor(n).toLocaleString('de-DE') : z(n);
const dauer = s => s < 60 ? `${Math.ceil(s)} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min`;
const ic = i => `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${i}"/></svg>`;
const geld = n => `${ic('geld')}${z(n)}`, kir = n => `${ic('kirsch')}${n}`;

// ---------- Kleine Bilder in Menüs ----------
const male = (c, w, h, f) => { const p = Math.min(3, devicePixelRatio || 1); c.width = w * p; c.height = h * p; const x = c.getContext('2d'); x.scale(p, p); f(x); };
function bilder(el) {
  el.querySelectorAll('canvas[data-b]').forEach(c => male(c, 62, 48, x => { x.translate(31, 25); x.scale(1.4, 1.4); const st = G.stadt(S); A.bonbon(x, +c.dataset.b, st.form, st.farbe); if (c.dataset.zu) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = dunkel() ? '#6d4759' : '#d9bcc0'; x.fillRect(-40, -40, 80, 80); } }));
  el.querySelectorAll('canvas[data-m]').forEach(c => { const g = c.dataset.g ? 1.6 : .55; male(c, 108 * g, 122 * g, x => { x.scale(g, g); x.translate(52, 117); x.scale(.95, .95); A.maschine(x, { t: c.dataset.m, l: +c.dataset.l || 1 }, 2, 0, 0, { schild: !!c.dataset.l }); }); });
  el.querySelectorAll('canvas[data-stadt]').forEach(c => male(c, 380, 120, x => A.wand(x, 380, 120, STAEDTE[c.dataset.stadt % 6], [{ y: 112, h: 108 }], dunkel(), 120)));
  el.querySelectorAll('canvas[data-look]').forEach(c => male(c, 62, 48, x => { x.translate(0, 24); bandstrich(x, () => { x.beginPath(); x.moveTo(6, 0); x.lineTo(56, 0); }, 18, 0, c.dataset.look); }));
}
const bo = (m, zu) => `<canvas data-b="${m}" ${zu ? 'data-zu="1"' : ''} aria-hidden="true"></canvas>`;
const ma = (t, l, g) => `<canvas data-m="${t}" ${l ? `data-l="${l}"` : ''} ${g ? 'data-g="1"' : ''} aria-hidden="true"></canvas>`;
const zutaten = m => TYPEN.filter(t => MASCH[t].bit & m).map(t => MASCH[t].n);

// ---------- Aufbau der Fläche ----------
const cv = $('cv'), cx = cv.getContext('2d'), bg = document.createElement('canvas');
let B = { W: 0, H: 0 }, w = [];
const flach = matchMedia('(max-width:899px) and (max-height:520px) and (orientation:landscape)'), RW = 216;   // Handy quer: Lager rechts neben dem Band
function layout() {
  const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
  const p = Math.min(2, devicePixelRatio || 1); cv.width = W * p; cv.height = H * p;
  const q = flach.matches, nL = S.lager.length, chips = $('chips').childElementCount ? 36 : 0, bw = q ? W - RW : W;
  const ls = q ? 4 : W >= 620 ? nL : Math.ceil(nL / Math.ceil(nL / 6)), lz = Math.ceil(nL / ls), lg = q ? Math.min(50, (H - 74) / lz) : Math.min(78, (W - 16) / ls, H * .17 / Math.min(lz, 1.6)), lh = q ? 0 : lz * (lg + 2) + 14;
  const n = S.band.length + 2, oben = (q ? 46 : 62) + chips, frei = H - lh - oben - 6; let best = null;
  for (let k = 3; k <= Math.min(n, 10); k++) { const r = Math.ceil(n / k), c = Math.min(bw / (k + .72), frei / (r * 1.3), 150); if (!best || c > best.c * 1.001) best = { k, r, c }; }
  const { k, r, c } = best, rh = Math.min(frei / r, c * 1.55), u = c / 112, x0 = (bw - k * c) / 2, y0 = oben + (frei - r * rh) / 2, ze = [];
  for (let i = 0; i < n; i++) { const re = Math.floor(i / k), sp = i % k; ze.push({ x: x0 + (re % 2 ? k - 1 - sp : sp) * c + c / 2, y: y0 + (re + 1) * rh - 27 * u, re, li: re % 2 ? -1 : 1 }); }
  const lx = q ? bw + (RW - ls * lg) / 2 : (W - ls * lg) / 2, ly = q ? 4 : H - lh + 12, la = S.lager.map((_, i) => ({ x: lx + (i % ls + .5) * lg, y: ly + (Math.floor(i / ls) + .5) * (lg + 2) }));
  B = { W, H, p, c, u, rh, ze, la, lg, bw, q, ly: q ? H : H - lh, n, reihen: Array.from({ length: r }, (_, i) => ({ y: y0 + (i + 1) * rh - 27 * u, h: rh })) };
  hintergrund();
}
function hintergrund() {
  if (!B.W) return; bg.width = cv.width; bg.height = cv.height; const c = bg.getContext('2d'); c.scale(B.p, B.p);
  A.wand(c, B.bw, B.H, G.stadt(S), B.reihen, dunkel(), B.ly);
  if (B.q) { c.save(); c.translate(B.bw, 0); c.beginPath(); c.rect(0, 0, B.W - B.bw, B.H); c.clip(); A.regal(c, B.W - B.bw, -12, B.H + 12, dunkel()); c.restore(); } else A.regal(c, B.W, B.ly, B.H - B.ly, dunkel());
  for (const l of B.la) { c.fillStyle = '#00000030'; A.rr(c, l.x - B.lg / 2 + 3, l.y - B.lg / 2 + 2, B.lg - 6, B.lg - 3, 12); c.fill(); }
}
// Punkt auf dem Band: s = 0 Zuckermaschine, 1…n Plätze, n+1 Lieferwagen
function punkt(s) {
  const i = Math.max(0, Math.min(B.n - 2, Math.floor(s))), f = Math.min(1, s - i), a = B.ze[i], b = B.ze[i + 1];
  if (a.re === b.re) return [a.x + (b.x - a.x) * f, a.y];
  const e = a.li * B.c * .42, r = B.c * .32, h = (b.y - a.y) / 2;
  if (f < .25) return [a.x + e * f * 4, a.y]; if (f > .75) return [b.x + e * (1 - f) * 4, b.y];
  const g = (f - .25) * 2 * Math.PI; return [a.x + e + a.li * Math.sin(g) * r, a.y + h - Math.cos(g) * h];
}
function bandweg(c, d) {
  c.beginPath(); const a = B.ze[0]; c.moveTo(a.x - B.c * .3, a.y + d);
  for (let i = 0; i < B.n - 1; i++) {
    const p = B.ze[i], q = B.ze[i + 1]; if (p.re === q.re) { c.lineTo(q.x, q.y + d); continue; }
    const e = p.x + p.li * B.c * .42; c.lineTo(e, p.y + d); c.ellipse(e, (p.y + q.y) / 2 + d, B.c * .32, (q.y - p.y) / 2, 0, -Math.PI / 2, Math.PI / 2, p.li < 0); c.lineTo(q.x, q.y + d);
  }
  const l = B.ze[B.n - 1]; c.lineTo(l.x + l.li * B.c * .3, l.y + d);
}
function bandstrich(c, weg, br, t, look) {
  const L = LOOKS.find(l => l.id === look) || LOOKS[0]; c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  weg(); c.lineWidth = br + 5; c.strokeStyle = '#3a1a2b'; c.stroke(); c.lineWidth = br; c.strokeStyle = L.a === 'regen' ? '#fff' : L.a; c.stroke(); c.lineCap = 'butt'; const q = br * .55;
  if (L.a === 'regen') { ['#ff4d6d', '#ff9d2e', '#ffd84a', '#35c285', '#3f8cff', '#9b5cff'].forEach((f, i) => { c.setLineDash([q, q * 5]); c.lineDashOffset = -t - i * q; c.strokeStyle = f; c.stroke(); }); }
  else { c.setLineDash([q * .8, q * 1.5]); c.lineDashOffset = -t; c.strokeStyle = L.b; c.lineWidth = br * .72; c.stroke(); }
  c.restore();
}

// ---------- Spielzustand auf der Fläche ----------
let bon = [], akt = {}, zAkt = 0, lAkt = 0, vorrat = 0, bandT = 0, fl = [], teil = [], T = 0, zieh = null, ballon = null, ballonIn = 45, summe = 0, summeT = 0, letztTipp = 0, wahl = null, armT = 0, kaufT = 0;
const neuB = () => { bon.push({ s: 0, i: 1, v: 1, n: 1, m: 0, gold: 0 }); zAkt = 1; };
const neuW = () => { w = G.wirkung(S); };
const sprite = new Map();
function bild(m, gold) {   // gezeichnete Bonbons merken, das spart viel Zeit
  const st = G.stadtNr(S), r = Math.ceil(B.u * 26 * B.p), k = `${st}.${m}.${gold}.${r}`; let b = sprite.get(k);
  if (!b) { if (sprite.size > 300) sprite.clear(); b = document.createElement('canvas'); b.width = b.height = r * 2; const c = b.getContext('2d'); c.translate(r, r); c.scale(B.u * B.p, B.u * B.p); A.bonbon(c, m, STAEDTE[st].form, STAEDTE[st].farbe, gold); sprite.set(k, b); }
  return b;
}
const turbo = () => S.turbo > Date.now();
function schwebe(x, y, t, f = '#fff', g = 20) { if (fl.length < 24) fl.push({ x, y, t, f, g, a: 1 }); }
function funken(x, y, n, F = ['#ffc928', '#ff4d6d', '#2f8fe8', '#fff']) { if (ruhig()) return; for (let i = 0; i < n && teil.length < 160; i++) { const a = Math.random() * W2, v = 60 + Math.random() * 170; teil.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, a: 1, f: F[i % F.length], r: 2.5 + Math.random() * 3.5 }); } }
function abliefern(b) {
  const g = b.v * b.n * G.bonus(S) * (turbo() ? 2 : 1); G.verdiene(S, g); S.stat.bonbons += b.n; if (b.gold) { S.stat.gold += b.n; snd.play('gold'); }
  lAkt = 1; summe += g; const l = B.ze[B.n - 1];
  if (b.gold) { schwebe(l.x, l.y - 95 * B.u, '+' + z(g), '#ffd84a', 24); funken(l.x, l.y - 50 * B.u, 10, ['#ffd84a', '#fff']); summe = 0; summeT = 0; }
  else if (summeT > .7) { schwebe(l.x, l.y - 90 * B.u, '+' + z(summe)); snd.play('geld'); summe = 0; summeT = 0; }
  if (!S.album[b.m]) { const a = ALBUM.find(x => x.m === b.m); if (a) { S.album[b.m] = 1; snd.play('album'); funken(l.x, l.y - 50 * B.u, 24); toast(`Neu im Album: ${a.n}! Alles bringt 4 % mehr.`, b.m); neu(); } }
  for (const a of S.auftrag) if (a.m === b.m && a.h < a.n) { a.h = Math.min(a.n, a.h + b.n); if (a.h >= a.n) { toast('Auftrag fertig! Hol dir die Belohnung.', a.m); snd.play('album'); neu(); } }
}
function schritt(dt) {
  T += dt; S.stat.zeit += dt; const v = G.tempo(S), n = S.band.length;
  vorrat += dt * G.rate(S); while (vorrat >= 1) { vorrat--; if (bon.length < 220) neuB(); }
  bandT += dt * v * B.c; zAkt = Math.max(0, zAkt - dt * 2.4); lAkt = Math.max(0, lAkt - dt * 2.4); summeT += dt;
  for (const k in akt) akt[k] = Math.max(0, akt[k] - dt * 2.2);
  for (const b of bon) { b.s += dt * v; while (b.i <= n && b.s >= b.i) { if (G.bearbeite(S, b, b.i - 1, w)) akt[b.i - 1] = 1; b.i++; } if (b.s >= n + 1) { abliefern(b); b.weg = 1; } }
  if (bon.some(b => b.weg)) bon = bon.filter(b => !b.weg);
  if (S.up.arm && !(zieh && zieh.von[0] === 'lager')) { armT += dt; if (armT > 4.6 - .8 * S.up.arm) { armT = 0; const r = G.lagerVerbinden(S); if (r) verbunden('lager', r[0]); } }
  if (S.tal.kauf) { kaufT += dt; if (kaufT > 3.4 - .9 * S.tal.kauf) { kaufT = 0; if (G.kistenPreis(S) < S.coins * .1) { const i = G.kaufeKiste(S); if (i >= 0) { einAnim('lager', i); pruefeBest(); } } } }
  if (ballon) { ballon.x += dt * ballon.v; ballon.y = ballon.y0 + Math.sin(T * 1.3) * 12; if (ballon.x > B.bw + 50) ballon = null; }
  else if ((ballonIn -= dt) < 0) { ballonIn = (80 + Math.random() * 50) / (1 + .35 * S.tal.ballon); ballon = { x: -40, y0: 90 + Math.random() * Math.max(30, (B.ly - 210) * .5), y: 0, v: B.W / 13 }; }
  for (const f of fl) { f.y -= dt * 42; f.a -= dt * .85; } fl = fl.filter(f => f.a > 0);
  for (const t of teil) { t.x += t.vx * dt; t.y += t.vy * dt; t.vy += 520 * dt; t.a -= dt * 1.5; } teil = teil.filter(t => t.a > 0);
}
const pop = {}; function einAnim(o, i) { pop[o + i] = T; }
function popF(o, i) { const a = pop[o + i]; if (a === undefined) return 1; const d = (T - a) * 4.2; if (d >= 1 || ruhig()) return 1; return .4 + .6 * d + Math.sin(d * Math.PI) * .28; }
const ort = (o, i) => o === 'band' ? { x: B.ze[i + 1].x, y: B.ze[i + 1].y - 50 * B.u } : B.la[i];
function verbunden(o, i) { einAnim(o, i); const p = ort(o, i), m = S[o][i]; funken(p.x, p.y, 14); snd.play('verb', m.l); neuW(); pruefeBest(); neu(); }

// ---------- Zeichnen ----------
function effekt(i) {   // kurzer Text am Band und ob etwas nicht stimmt
  const x = w[i], m = S.band[i]; if (!m) return null; if (m.aus) return ['Aus', 1]; if (!x) return null;
  if (x.e === 'helfer') return ['+' + Math.round(x.x * 100) + ' %', 0]; if (x.e === '+') return ['+' + z(x.x), x.stoer]; if (x.e === 'zu') return ['Zu früh', 1];
  if (x.e === 'w') { let b = 0; for (let j = 0; j < i; j++) if (S.band[j] && !S.band[j].aus && w[j] && w[j].e !== 'zu') b |= MASCH[S.band[j].t].bit; return ['×' + z(1 + x.x * G.bits(b)), x.stoer]; }
  return ['×' + z(x.x), x.stoer];
}
function zeichne() {
  const c = cx; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); c.setTransform(B.p, 0, 0, B.p, 0, 0);
  const u = B.u, st = G.stadt(S), br = 21 * u;
  bandstrich(c, () => bandweg(c, br * .62), br, bandT, S.look);
  // Bonbons hinter den Maschinen
  const r = Math.ceil(u * 26 * B.p) / B.p;
  for (const b of bon) { const [x, y] = punkt(b.s); const im = bild(b.m, b.gold), k = Math.min(3, b.n); for (let j = k - 1; j >= 0; j--) c.drawImage(im, x - r - j * 6 * u, y - r - 10 * u - j * 5 * u, r * 2, r * 2); }
  // Zuckermaschine und Lieferwagen
  let p = B.ze[0]; c.save(); c.translate(p.x, p.y); c.scale(u * .98, u * .98); A.zucker(c, T, zAkt, st.akzent); c.restore();
  p = B.ze[B.n - 1]; c.save(); c.translate(p.x, p.y); c.scale(u * p.li, u); A.laster(c, T, lAkt, st.akzent); c.restore();
  // Plätze am Band
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const ziel = zieh && zieh.weit ? feld(zieh.x, zieh.y) : null;
  for (let i = 0; i < S.band.length; i++) {
    const q = B.ze[i + 1], m = S.band[i], heb = ziel && ziel[0] === 'band' && ziel[1] === i;
    if (heb || (!m && zieh && zieh.weit)) { c.fillStyle = heb ? '#ffc928c0' : '#ffffff80'; A.rr(c, q.x - 47 * u, q.y - 116 * u, 94 * u, 114 * u, 16 * u); c.fill(); }
    if (!m) { c.setLineDash([9 * u, 7 * u]); c.lineWidth = 3; c.strokeStyle = dunkel() ? '#ffffff80' : '#3a1a2b70'; A.rr(c, q.x - 34 * u, q.y - 88 * u, 68 * u, 70 * u, 14 * u); c.stroke(); c.setLineDash([]); c.fillStyle = c.strokeStyle; c.font = `800 ${34 * u}px "Baloo 2",sans-serif`; c.fillText('+', q.x, q.y - 50 * u); continue; }
    if (zieh && zieh.weit && zieh.von[0] === 'band' && zieh.von[1] === i) continue;
    const f = popF('band', i); c.save(); c.translate(q.x, q.y); c.scale(u * f, u * f); A.maschine(c, m, T, akt[i] || 0, i); c.restore();
    const e = effekt(i); if (e) { c.font = `800 ${Math.max(11.5, 15 * u)}px "Baloo 2",sans-serif`; const b = c.measureText(e[0]).width + 12, h = Math.max(15, 19 * u); c.fillStyle = e[1] ? '#d81f45' : '#fffaf4'; A.rr(c, q.x - b / 2, q.y + 13 * u - h / 2, b, h, h / 2); c.fill(); c.fillStyle = e[1] ? '#fff' : '#3a1a2b'; c.fillText(e[0], q.x, q.y + 14 * u); }
    if (zieh && zieh.weit && !m.aus) passt(c, m, 'band', i, q.x, q.y - 55 * u, 50 * u);
  }
  // Lager
  const lu = B.lg / 128;
  S.lager.forEach((m, i) => {
    const q = B.la[i]; if (ziel && ziel[0] === 'lager' && ziel[1] === i) { c.fillStyle = '#ffc928a0'; A.rr(c, q.x - B.lg / 2 + 3, q.y - B.lg / 2 + 2, B.lg - 6, B.lg - 3, 12); c.fill(); }
    if (!m || (zieh && zieh.weit && zieh.von[0] === 'lager' && zieh.von[1] === i)) return;
    const f = popF('lager', i); c.save(); c.translate(q.x - 2, q.y + B.lg * .44); c.scale(lu * f, lu * f); A.maschine(c, m, T, 0, i + 5); c.restore();
    if (zieh && zieh.weit) passt(c, m, 'lager', i, q.x, q.y, B.lg * .44);
  });
  if (ballon) { c.save(); c.translate(ballon.x, ballon.y); A.ballon(c, T); c.restore(); }
  for (const t of teil) { c.globalAlpha = Math.min(1, t.a * 1.6); c.fillStyle = t.f; c.beginPath(); c.arc(t.x, t.y, t.r, 0, W2); c.fill(); } c.globalAlpha = 1;
  for (const f of fl) { c.globalAlpha = Math.min(1, f.a * 2); c.font = `800 ${f.g}px "Baloo 2",sans-serif`; c.lineWidth = 5; c.strokeStyle = '#3a1a2b'; c.lineJoin = 'round'; const x = Math.min(B.bw - 45, Math.max(45, f.x)); c.strokeText(f.t, x, f.y); c.fillStyle = f.f; c.fillText(f.t, x, f.y); } c.globalAlpha = 1;
  if (zieh && zieh.weit) { const m = S[zieh.von[0]][zieh.von[1]]; if (m) { const s = Math.max(u, .62); c.save(); c.translate(zieh.x, zieh.y + 34 * s - (zieh.finger ? 26 : 0)); c.scale(s * 1.1, s * 1.1); A.maschine(c, { ...m, aus: 0 }, T, .3, 1); c.restore(); } }
  else hand(c);
}
function passt(c, m, o, i, x, y, r) {   // leuchtender Ring: hier kann man verbinden
  const v = zieh.von, a = S[v[0]][v[1]]; if (!a || (v[0] === o && v[1] === i) || a.l !== m.l || (o === 'band' && v[0] === 'band' && a.t !== m.t)) return;
  c.lineWidth = 5; c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, y, r + Math.sin(T * 7) * 3, 0, W2); c.stroke(); c.lineWidth = 2.5; c.strokeStyle = '#19a974'; c.stroke();
}
function hand(c) {   // zeigt am Anfang, wie man zieht
  let a, b; if (S.ziel === 1) { const i = S.lager.findIndex(Boolean), j = S.band.indexOf(null); if (i < 0 || j < 0) return; a = ort('lager', i); b = ort('band', j); }
  else if (S.ziel === 2 && !S.stat.verb) { const P = [...S.lager.map((m, i) => ['lager', i, m]), ...S.band.map((m, i) => ['band', i, m])].filter(x => x[2]); for (const x of P) for (const y of P) if (!a && x !== y && x[0] === 'lager' && x[2].l === y[2].l) { a = ort(x[0], x[1]); b = ort(y[0], y[1]); } if (!a) return; }
  else if (S.ziel === 3 && S.stat.tipp < 10) { a = b = { x: B.ze[0].x + 12, y: B.ze[0].y - 30 * B.u }; } else return;
  const f = (T % 2) / 2, g = Math.min(1, Math.max(0, (f - .15) / .6)), e = g * g * (3 - 2 * g), x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e + (a === b ? Math.sin(T * 8) * 4 : 0);
  c.save(); c.globalAlpha = f > .85 ? (1 - f) / .15 : 1; c.translate(x, y); c.rotate(-.35); c.lineWidth = 3; c.strokeStyle = '#3a1a2b'; c.fillStyle = '#fff'; c.lineJoin = 'round';
  c.beginPath(); c.roundRect(-5, 0, 11, 26, 5.5); c.fill(); c.stroke(); c.beginPath(); c.roundRect(-5, 17, 27, 21, 8); c.fill(); c.stroke(); c.fillRect(-3.4, 12, 7.800, 14); c.restore();
}

// ---------- Ziehen und Tippen ----------
function feld(x, y) {
  let b = null, d = 1e9; if (B.q ? x < B.bw : y < B.ly) { for (let i = 0; i < S.band.length; i++) { const q = B.ze[i + 1], e = Math.hypot((x - q.x), (y - q.y + 50 * B.u) * .8); if (e < d) { d = e; b = ['band', i]; } } return d < B.c * .62 ? b : null; }
  B.la.forEach((q, i) => { const e = Math.hypot(x - q.x, y - q.y); if (e < d) { d = e; b = ['lager', i]; } }); return d < B.lg * .75 ? b : null;
}
const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => {
  snd.start(); if (zieh) return; const [x, y] = xy(e); infoZu(); if (panelAuf()) { panel(false); return; }
  if (ballon && Math.hypot(x - ballon.x, y - ballon.y - 12) < 48) return ballonAuf();
  const q = B.ze[0]; if (Math.abs(x - q.x) < B.c * .5 && y > q.y - 125 * B.u && y < q.y + 25 * B.u) return tippZucker();
  const f = feld(x, y); if (!f || !S[f[0]][f[1]]) return; e.preventDefault();
  zieh = { von: f, x, y, x0: x, y0: y, weit: false, id: e.pointerId, finger: e.pointerType !== 'mouse' }; try { cv.setPointerCapture(e.pointerId); } catch {}
});
cv.addEventListener('pointermove', e => { if (!zieh || e.pointerId !== zieh.id) return; [zieh.x, zieh.y] = xy(e); if (!zieh.weit && Math.hypot(zieh.x - zieh.x0, zieh.y - zieh.y0) > 9) { zieh.weit = true; cv.classList.add('zieh'); snd.play('nimm'); } });
function loslassen(e, ab) {
  if (!zieh || e.pointerId !== zieh.id) return; const d = zieh; zieh = null; cv.classList.remove('zieh'); if (ab) return;
  if (!d.weit) return zeigeInfo(d.von); const n = feld(d.x, d.y); if (!n) return;
  const r = G.ziehe(S, d.von, n); if (!r) return; if (r === 'verb') return verbunden(n[0], n[1]);
  einAnim(n[0], n[1]); snd.play('lege'); neuW(); neu();
}
cv.addEventListener('pointerup', e => loslassen(e)); cv.addEventListener('pointercancel', e => loslassen(e, true)); cv.addEventListener('contextmenu', e => e.preventDefault());
function tippZucker() { if (T - letztTipp < .32) return; letztTipp = T; S.stat.tipp++; snd.play('tipp'); if (bon.length < 260) neuB(); }
function ballonAuf() {
  const b = ballon, r = Math.random(); ballon = null; S.stat.ballon++; snd.play('pop'); funken(b.x, b.y, 26);
  if (r < .2) { S.kirsch += 2; schwebe(b.x, b.y, '+2 Kirschen', '#ffb3c0'); }
  else if (r < .4) { S.turbo = Math.max(Date.now(), S.turbo) + 60000; schwebe(b.x, b.y, '1 min doppelt!', '#d9c8ff'); }
  else if (r < .62 && S.lager.includes(null)) { const m = G.neueMaschine(S, 1), i = G.einlagern(S, m); einAnim('lager', i); schwebe(b.x, b.y, MASCH[m.t].n + '!', '#ffe9a6'); }
  else { const g = Math.max(20, G.proSek(S) * 90); G.verdiene(S, g); schwebe(b.x, b.y, '+' + z(g), '#ffd84a', 24); } neu();
}

// ---------- Karte zu einer Maschine ----------
function zeigeInfo(f) { wahl = f; info(); snd.play('nimm'); }
function infoZu() { wahl = null; $('info').hidden = true; }
let sicher = 0;
function info() {
  if (!wahl) return; const [o, i] = wahl, m = S[o][i], el = $('info'); if (!m) return infoZu(); const M = MASCH[m.t], x = o === 'band' ? w[i] : null; let h = '';
  if (o === 'lager') h = '<p>Zieh sie ans Band, damit sie arbeitet. Oder zieh sie auf eine Maschine mit derselben Zahl.</p>';
  else if (m.aus) h = '<p class="warn">Macht gerade Pause.</p>';
  else if (x) { const e = effekt(i); h = `<p class="${x.e === 'zu' ? 'warn' : 'gut'}">${x.e === 'zu' ? 'Nach ihr kommt noch eine Maschine. Zieh sie ganz ans Ende.' : x.e === 'helfer' ? `Nachbarn arbeiten ${Math.round(x.x * 100)} % stärker.` : `Wirkung gerade: ${e[0]}${x.e === 'g' ? ` bei jedem ${Math.round(1 / G.chance(S))}. Bonbon` : ''}`}</p>`; if (x.stoer) h += '<p class="warn">Daneben steht die gleiche Sorte. Dadurch wirkt sie nur halb so stark.</p>'; if (x.plus) h += `<p class="gut">Ein Lehrling hilft: +${Math.round(x.plus * 100)} %.</p>`; }
  el.innerHTML = `<div class="kopf">${ma(m.t, m.l)}<div><h3>${M.n} · Stufe ${m.l}</h3><p>${M.text}</p></div><button class="ic" data-a="infozu" aria-label="Schließen"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>${h}<p>${M.tipp}</p>
    <div class="zwei">${o === 'band' ? `<button class="btn g" data-a="aus">${m.aus ? 'Weiterarbeiten' : 'Pause machen'}</button>` : `<button class="btn g" data-a="ansband" ${S.band.includes(null) ? '' : 'disabled'}>Ans Band</button>`}<button class="btn g" data-a="verkauf">${sicher ? 'Wirklich weg?' : `Verkaufen ${geld(G.verkaufswert(S, m))}`}</button></div>`;
  el.hidden = false; bilder(el);
}
$('info').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || !wahl) return; const [o, i] = wahl, m = S[o][i], a = b.dataset.a; if (a !== 'verkauf') sicher = 0; if (!m) return infoZu();
  if (a === 'infozu') infoZu(); else if (a === 'aus') { m.aus = m.aus ? 0 : 1; neuW(); info(); neu(); snd.play('lege'); }
  else if (a === 'ansband') { const j = S.band.indexOf(null); if (j >= 0) { G.ziehe(S, ['lager', i], ['band', j]); einAnim('band', j); neuW(); neu(); infoZu(); snd.play('lege'); } }
  else if (a === 'verkauf') { if (!sicher) { sicher = 1; info(); setTimeout(() => { sicher = 0; if (wahl) info(); }, 2500); return; } sicher = 0; S.coins += G.verkaufswert(S, m); S[o][i] = null; neuW(); infoZu(); neu(); snd.play('geld'); }
});

// ---------- Kiste ----------
function kiste() {
  const i = G.kaufeKiste(S); if (i === -2) return snd.play('nein'), false; if (i === -1) { toast('Dein Lager ist voll. Verbinde Maschinen mit gleicher Zahl.'); snd.play('nein'); return false; }
  einAnim('lager', i); snd.play('kiste'); pruefeBest(); neuW(); neu(); return true;
}
let halt; const stopp = () => { clearTimeout(halt); halt = 0; };
function halten(f) { stopp(); if (!f()) return; let d = 380; const w = () => { halt = setTimeout(() => { if (f()) { d = Math.max(90, d * .8); w(); } }, d); }; w(); }
$('bKiste').addEventListener('pointerdown', e => { snd.start(); e.preventDefault(); halten(kiste); });
$('bKiste').addEventListener('click', e => { if (e.detail === 0) kiste(); });
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, stopp);
{ const c = $('kbild').getContext('2d'); c.scale(2, 2); c.lineJoin = 'round'; c.lineWidth = 2.4; c.strokeStyle = '#3a1a2b'; c.fillStyle = '#d9914f'; A.rr(c, 5, 15, 34, 24, 4); c.fill(); c.stroke(); c.fillStyle = '#f0b06e'; A.rr(c, 3, 9, 38, 10, 4); c.fill(); c.stroke(); c.fillStyle = '#ffc928'; c.fillRect(18.500, 10, 7, 28); c.strokeRect(18.500, 9, 7, 30); }

// Neue Maschinen werden frei, wenn man eine höhere Stufe baut
function pruefeBest() {
  if (S.best <= S.gesehen) return; const l = TYPEN.filter(t => MASCH[t].ab > S.gesehen && MASCH[t].ab <= S.best); S.gesehen = S.best; if (!l.length) return; save(); neu();
  l.forEach(t => fenster(`<h2>Neue Maschine!</h2>${ma(t, 0, 1)}<h2>${MASCH[t].n}</h2><p>${MASCH[t].text}</p><p class="gut">${MASCH[t].tipp}</p><button class="btn v" data-w="ok">Super!</button>`, null, 'neu'));
}

// ---------- Fenster und Meldungen ----------
const reihe = []; let fensterDa = null;
function fenster(html, cb, ton) { reihe.push([html, cb, ton]); if (!fensterDa) naechstes(); }
function naechstes() { fensterDa = reihe.shift() || null; const m = $('modal'); m.hidden = !fensterDa; if (!fensterDa) return; const b = m.firstElementChild; b.innerHTML = fensterDa[0]; bilder(b); if (fensterDa[2]) snd.play(fensterDa[2]); const k = b.querySelector('[data-w]'); k && k.focus({ preventScroll: true }); zieh = null; }
$('modal').addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (!b) return; snd.start(); const cb = fensterDa && fensterDa[1]; naechstes(); cb && cb(b.dataset.w); });
function toast(t, m) { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = (m ? bo(m) : '') + `<span>${t}</span>`; bilder(d); $('toasts').append(d); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => { d.classList.add('weg'); setTimeout(() => d.remove(), 300); }, 3200); }

// ---------- Menüs ----------
const TABS = [['ausbau', 'Ausbau'], ['auftrag', 'Aufträge'], ['album', 'Album'], ['laden', 'Laden'], ['umzug', 'Umzug'], ['mehr', 'Mehr']];
let tab = 'ausbau', altHTML = '', albumWahl = 0, unten = false;
$('tabs').innerHTML = TABS.map(([k, n]) => `<button data-t="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#t-${k}"/></svg>${n}<em hidden></em></button>`).join('');
const schmal = matchMedia('(max-width:899px)'), panelAuf = () => schmal.matches && $('panel').classList.contains('auf');
function panel(auf) { $('panel').classList.toggle('auf', auf); if (auf) infoZu(); neu(); }
$('tabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; snd.start(); snd.play('nimm'); if (schmal.matches && panelAuf() && tab === b.dataset.t) return panel(false); tab = b.dataset.t; altHTML = ''; if (tab !== 'album') albumWahl = 0; if (schmal.matches) panel(true); neu(); $('sicht').scrollTop = 0; });
$('pzu').onclick = () => panel(false);
const heute = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const erfNeu = () => ERFOLGE.map((e, i) => !S.erf[i] && e[2](S) >= e[3] ? i : -1).filter(i => i >= 0);
const zl = (c, art, x, a = '') => `<button class="btn ${art}" data-c="${c}" ${a} ${x}>`;
const HTML = {
  ausbau() {
    const wt = { zucker: 'Wert ×' + z(Math.pow(1.2, S.up.zucker)), tempo: z(G.rate(S)) + ' Bonbons/s', platz: S.band.length + ' Plätze', kiste: 'Kisten: Stufe ' + G.kistenStufe(S), lager: S.lager.length + ' Plätze', arm: S.up.arm ? 'alle ' + z(4.6 - .8 * S.up.arm) + ' s' : 'noch keiner' };
    return Object.keys(AUSBAU).map(k => { const c = G.preis(S, k), f = c === Infinity; return `<div class="k"><div class="t"><h3>${AUSBAU[k].n}</h3><p>${AUSBAU[k].t}</p><small>${wt[k]}</small></div>${f ? '<button class="btn" disabled>Fertig</button>' : zl(c, '', `data-a="bau" data-k="${k}"`) + geld(c) + '</button>'}</div>`; }).join('') +
      `<h3 class="sub">Deine Maschinen</h3><div class="gitter">${TYPEN.map(t => MASCH[t].ab <= S.best ? `<button class="wm" data-a="masch" data-k="${t}">${ma(t)}${MASCH[t].n}</button>` : `<button class="zu" disabled>Bau eine Stufe ${MASCH[t].ab}</button>`).join('')}</div>`;
  },
  auftrag() {
    const warte = Math.max(0, Math.ceil((S.tausch - Date.now()) / 1000));
    return `<p class="lead">Stell genau diese Bonbons her. Der Knopf „Band einstellen“ schickt Maschinen, die nicht dazugehören, in die Pause.</p>` + S.auftrag.map((a, i) => { const al = ALBUM.find(x => x.m === a.m), fertig = a.h >= a.n;
      return `<div class="k" style="flex-wrap:wrap">${bo(a.m)}<div class="t"><h3>${a.n} × ${al.n}</h3><p>${zutaten(a.m).join(' + ')}</p><div class="bar"><i style="width:${a.h / a.n * 100}%"></i></div><small>${a.h} von ${a.n}</small></div>
      <div class="zwei" style="width:100%;margin:0">${fertig ? `<button class="btn y" style="grid-column:1/3" data-a="abholen" data-k="${i}">Belohnung holen: ${kir(a.k + S.tal.gunst)} ${geld(G.auftragGeld(S))}</button>` : `<button class="btn" data-a="stelle" data-k="${a.m}">Band einstellen</button><button class="btn g" data-a="tausch" data-k="${i}" ${warte ? 'disabled' : ''}>${warte ? `Tauschen in ${warte} s` : 'Tauschen'}</button>`}</div>${fertig ? '' : `<small style="width:100%">Belohnung: ${a.k + S.tal.gunst} Kirschen und ${z(G.auftragGeld(S))} Münzen</small>`}</div>`; }).join('');
  },
  album() {
    const n = Object.keys(S.album).length, a = albumWahl && ALBUM.find(x => x.m === albumWahl), da = G.frei(S).reduce((x, t) => x | MASCH[t].bit, 0), kann = a && !(a.m & ~da);
    return `<p class="lead">${n} von ${ALBUM.length} entdeckt. Jedes Bonbon im Album bringt 4 % mehr Münzen, zusammen +${n * 4} %.</p>${a ? `<div class="k" style="flex-wrap:wrap">${bo(a.m, !S.album[a.m])}<div class="t"><h3>${S.album[a.m] ? a.n : 'Noch unbekannt'}</h3><p>${kann ? 'Zutaten: ' + zutaten(a.m).join(' + ') : 'Dafür fehlt dir noch eine Maschine.'}</p></div>${kann ? `<button class="btn v" data-a="stelle" data-k="${a.m}">Band einstellen</button>` : ''}</div>` : ''}
    <div class="gitter">${ALBUM.map(x => { const d = S.album[x.m]; return `<button data-a="alb" data-k="${x.m}" class="${d ? '' : 'zu'} ${albumWahl === x.m ? 'an' : ''}">${bo(x.m, !d)}${d ? x.n : '???'}</button>`; }).join('')}</div>`;
  },
  laden() {
    const an = turbo();
    return `<p class="lead">Kirschen bekommst du für Aufträge, Ziele, Erfolge und aus Ballons.</p>
      <div class="k"><div class="t"><h3>Doppelschicht</h3><p>10 Minuten lang bringt jedes Bonbon doppelt so viel.</p>${an ? `<small>läuft noch ${dauer((S.turbo - Date.now()) / 1000)}</small>` : ''}</div>${kk(5, 'data-a="turbo"')}</div>
      <div class="k"><div class="t"><h3>Zeitsprung</h3><p>Sofort so viel verdienen wie in 1 Stunde: ${z(G.proSek(S) * 3600)} Münzen.</p></div>${kk(10, 'data-a="sprung"')}</div>
      <h3 class="sub">Wunschkiste</h3><p class="lead">Such dir die Maschine selbst aus. Sie ist eine Stufe besser als aus der Kiste und kostet 4 Kirschen.</p><div class="gitter">${G.frei(S).map(t => `<button class="wm" data-a="wunsch" data-k="${t}">${ma(t, G.kistenStufe(S) + 1)}${MASCH[t].n}</button>`).join('')}</div>
      <h3 class="sub">Bandfarben</h3>${LOOKS.map(l => `<div class="k"><canvas data-look="${l.id}"></canvas><div class="t"><h3>${l.n}</h3></div>${S.looks.includes(l.id) ? `<button class="btn g" data-a="look" data-k="${l.id}" ${S.look === l.id ? 'disabled' : ''}>${S.look === l.id ? 'Benutzt' : 'Nehmen'}</button>` : kk(l.c, `data-a="lkauf" data-k="${l.id}"`)}</div>`).join('')}`;
  },
  umzug() {
    const st = G.stadt(S), nx = STAEDTE[(S.runde + 1) % 6], ab = G.umzugAb(S.runde), g = G.sterneFuer(S.run, S.runde), p = Math.min(1, S.run / ab);
    return `<div class="stadt"><canvas data-stadt="${S.runde % 6}"></canvas><div><h3>${st.n}${S.runde >= 6 ? ` · ${Math.floor(S.runde / 6) + 1}. Besuch` : ''}</h3><p>${st.regel}</p></div></div>
      <div class="stadt"><canvas data-stadt="${(S.runde + 1) % 6}"></canvas><div><h3>Nächste Stadt: ${nx.n}</h3><p>${nx.regel} Alle Bonbons sind dort dreimal so viel wert.</p>
      ${g ? `<p class="gut" style="margin:8px 0">Du bekommst ${g} Goldrezepte. Je mehr du vorher verdienst, desto mehr werden es.</p><button class="btn y v" data-a="umzug">Umziehen ${ic('rezept')}+${g}</button>` : `<div class="bar"><i style="width:${p * 100}%"></i></div><p style="margin-top:4px">In dieser Stadt verdient: ${z(S.run)} von ${z(ab)}</p>`}
      <p style="margin-top:10px">Beim Umzug fangen Münzen, Maschinen und Ausbau neu an. Album, Kirschen, freie Maschinen, Erfolge und Talente nimmst du mit.</p></div></div>
      <h3 class="sub">Talente</h3><p class="lead">Du hast ${S.sterne} Goldrezepte. Talente bleiben für immer.</p>${Object.keys(TALENTE).map(k => { const t = TALENTE[k], l = S.tal[k], c = t.c(l), voll = l >= t.max || (k === 'start' && S.up.platz + l >= D.MAX_PLAETZE - D.START_PLAETZE); return `<div class="k"><div class="t"><h3>${t.n}</h3><p>${t.t}</p><small>Stufe ${l} von ${t.max}</small></div><button class="btn y" data-a="talent" data-k="${k}" ${voll || S.sterne < c ? 'disabled' : ''}>${voll ? 'Fertig' : ic('rezept') + c}</button></div>`; }).join('')}`;
  },
  mehr() {
    const da = S.tag !== heute(), n = 3 + Math.min(7, folge());
    return `<div class="k"><div class="t"><h3>Tagesgeschenk</h3><p>${da ? 'Dein Geschenk für heute ist da!' : 'Morgen gibt es das nächste.'}</p><small>${S.serie} ${S.serie === 1 ? 'Tag' : 'Tage'} in Folge</small></div><button class="btn y" data-a="geschenk" ${da ? '' : 'disabled'}>${da ? kir(n) : 'Geholt'}</button></div>
      <h3 class="sub">Erfolge</h3><p class="lead">${Object.keys(S.erf).length} von ${ERFOLGE.length}. Jeder bringt 3 Kirschen und dauerhaft 3 % mehr Münzen.</p>${ERFOLGE.map((e, i) => [e, i, S.erf[i] ? 2 : e[2](S) >= e[3] ? 0 : 1]).sort((a, b) => a[2] - b[2]).map(([e, i, s]) => `<div class="k"><div class="t"><h3>${e[0]}</h3><p>${e[1]}</p>${s === 1 ? `<div class="bar"><i style="width:${Math.min(100, Math.floor(e[2](S) / e[3] * 50) * 2)}%"></i></div>` : ''}</div>${s === 0 ? `<button class="btn y" data-a="erf" data-k="${i}">Holen</button>` : s === 2 ? '<small class="gut">Geschafft</small>' : ''}</div>`).join('')}
      <h3 class="sub">Zahlen</h3><div class="k"><dl style="width:100%"><dt>Bonbons verkauft</dt><dd>${ganz(S.stat.bonbons / 10 | 0)}${S.stat.bonbons >= 10 ? '0' : ''}</dd><dt>Höchste Stufe</dt><dd>${S.best}</dd><dt>Maschinen verbunden</dt><dd>${ganz(S.stat.verb)}</dd><dt>Kisten gekauft</dt><dd>${ganz(S.stat.kisten)}</dd><dt>Umzüge</dt><dd>${S.runde}</dd><dt>Spielzeit</dt><dd>${dauer(Math.floor(S.stat.zeit / 60) * 60 || 1)}</dd></dl></div>
      <button class="btn g v" data-a="set">Ton, Aussehen und Vollbild</button><div style="height:10px"></div><button class="btn g v" data-a="konto">Spielstand und Anmelden</button><div style="height:22px"></div><button class="btn g v" data-a="reset">Neu anfangen</button>`;
  }
};
const kk = (n, x) => `<button class="btn" data-ki="${n}" ${x}>${kir(n)}</button>`;
function folge() { const d = new Date(); d.setDate(d.getDate() - 1); return S.tag === `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` ? S.serie + 1 : 1; }
let gedrueckt = false; addEventListener('pointerdown', () => { gedrueckt = true; }, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { setTimeout(() => { gedrueckt = false; }, 30); }, true);
let alt = ''; const neu = () => { alt = ''; };
function menue(sofort) {
  if (gedrueckt && !sofort) return; if (schmal.matches && !panelAuf()) { altHTML = ''; return; }
  const h = HTML[tab](); if (h !== altHTML) { altHTML = h; const s = $('sicht'), y = s.scrollTop; s.innerHTML = h; bilder(s); s.scrollTop = y; $('ptitel').textContent = TABS.find(t => t[0] === tab)[1]; } leisten();
}
const leisten = () => { for (const b of $('sicht').querySelectorAll('[data-c],[data-ki]')) b.classList.toggle('arm', b.dataset.c ? +b.dataset.c > S.coins : +b.dataset.ki > S.kirsch); };
const zahle = n => { if (S.kirsch < n) { toast('Dafür fehlen dir Kirschen.'); snd.play('nein'); return false; } S.kirsch -= n; snd.play('kauf'); return true; };
function bauen(k) { if (!G.baue(S, k)) { snd.play('nein'); return false; } snd.play('kauf'); if (k === 'platz' || k === 'lager') { layout(); neuW(); } if (k === 'kiste') { neuW(); pruefeBest(); } menue(true); return true; }
$('sicht').addEventListener('pointerdown', e => { const b = e.target.closest('[data-a=bau]'); if (!b || e.pointerType !== 'mouse') return; snd.start(); halten(() => bauen(b.dataset.k)); });
let letzterZeiger = ''; addEventListener('pointerdown', e => { letzterZeiger = e.pointerType; }, true);
$('sicht').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; snd.start(); const a = b.dataset.a, k = b.dataset.k;
  if (a === 'bau') { if (e.detail === 0 || letzterZeiger !== 'mouse') bauen(k); return; }
  if (a === 'masch') return fenster(`${ma(k, 0, 1)}<h2>${MASCH[k].n}</h2><p>${MASCH[k].text}</p><p class="gut">${MASCH[k].tipp}</p><button class="btn v" data-w="ok">Alles klar</button>`);
  if (a === 'alb') { albumWahl = albumWahl === +k ? 0 : +k; snd.play('nimm'); if (albumWahl) $('sicht').scrollTop = 0; }
  else if (a === 'stelle') return einstellen(+k);
  else if (a === 'tausch') { S.auftrag.splice(+k, 1); S.tausch = Date.now() + 60000; auftraege(); snd.play('lege'); }
  else if (a === 'abholen') { const q = S.auftrag[k]; if (!q || q.h < q.n) return; const g = G.auftragGeld(S); G.verdiene(S, g); S.kirsch += q.k + S.tal.gunst; S.stat.auftrag++; S.auftrag.splice(+k, 1); auftraege(); snd.play('auftrag'); toast(`+${q.k + S.tal.gunst} Kirschen und +${z(g)} Münzen`); save(); }
  else if (a === 'turbo') { if (zahle(5)) S.turbo = Math.max(Date.now(), S.turbo) + 600000; }
  else if (a === 'sprung') { if (zahle(10)) { const g = G.proSek(S) * 3600; G.verdiene(S, g); toast(`+${z(g)} Münzen`); } }
  else if (a === 'wunsch') { const m = { t: k, l: G.kistenStufe(S) + 1, aus: 0 }; if (!S.lager.includes(null) && !S.lager.some(x => x.l === m.l)) return toast('Dein Lager ist voll.'), snd.play('nein'); if (zahle(4)) { const i = G.einlagern(S, m); einAnim('lager', i); pruefeBest(); toast(`${MASCH[k].n} liegt im Lager.`); } }
  else if (a === 'lkauf') { if (zahle(LOOKS.find(l => l.id === k).c)) { S.looks.push(k); S.look = k; } } else if (a === 'look') { S.look = k; snd.play('lege'); }
  else if (a === 'talent') { const t = TALENTE[k], c = t.c(S.tal[k]); if (S.sterne < c || S.tal[k] >= t.max) return; S.sterne -= c; S.tal[k]++; snd.play('neu'); if (k === 'kiste') { G.aufsteigen(S); pruefeBest(); } while (S.band.length < G.plaetze(S)) S.band.push(null); layout(); neuW(); save(); }
  else if (a === 'umzug') return fenster(`<h2>Nach ${STAEDTE[(S.runde + 1) % 6].n} umziehen?</h2><p>Münzen, Maschinen und Ausbau fangen neu an. Dafür bekommst du</p><p class="gross">${G.sterneFuer(S.run, S.runde)} Goldrezepte</p><button class="btn y v" data-w="ja">Umziehen</button><div style="height:8px"></div><button class="btn g v" data-w="">Noch bleiben</button>`, x => { if (x === 'ja') umziehen(); });
  else if (a === 'geschenk') { if (S.tag === heute()) return; S.serie = folge(); const n = 3 + Math.min(7, S.serie); S.kirsch += n; S.tag = heute(); snd.play('auftrag'); toast(`+${n} Kirschen. Bis morgen!`); save(); }
  else if (a === 'erf') { if (S.erf[k] || ERFOLGE[k][2](S) < ERFOLGE[k][3]) return; S.erf[k] = 1; S.kirsch += 3; snd.play('auftrag'); }
  else if (a === 'set' || a === 'konto') { save(); return ZZ.oeffnen(a); }
  else if (a === 'reset') return fenster('<h2>Wirklich neu anfangen?</h2><p>Deine ganze Fabrik geht verloren: Album, Kirschen, Talente, alles.</p><button class="btn g v" data-w="">Behalten</button><div style="height:8px"></div><button class="btn v" data-w="ja">Alles löschen</button>', x => { if (x === 'ja') { const o = S.opts; S = G.laden({}); S.opts = o; bon = []; layout(); neuW(); auftraege(); save(); snd.stadt(0); menue(true); } });
  gedrueckt = false; menue(true); neu();
});
function einstellen(m) {
  const fehlt = TYPEN.filter(t => MASCH[t].bit & m && !S.band.some(x => x && x.t === t)); if (fehlt.length) { toast(`Am Band fehlt: ${fehlt.map(t => MASCH[t].n).join(', ')}`); snd.play('nein'); return; }
  for (const x of S.band) if (x) x.aus = MASCH[x.t].bit && !(MASCH[x.t].bit & m) ? 1 : 0; neuW(); neu(); snd.play('lege'); if (schmal.matches) panel(false);
  if (G.wert(S).m !== m) toast('Die Wickelmaschine muss ganz am Ende stehen.'); else toast(`Das Band macht jetzt: ${ALBUM.find(a => a.m === m && S.album[m])?.n || 'etwas Neues'}`, m);
}
function auftraege() { while (S.auftrag.length < 3) { const a = G.neuerAuftrag(S); if (!a) break; S.auftrag.push(a); } }
function umziehen() {
  const g = G.umzug(S); if (!g) return; bon = []; fl = []; ballon = null; auftraege(); sprite.clear(); layout(); neuW(); snd.stadt(S.runde); save(); altHTML = ''; menue(true); $('sicht').scrollTop = 0; const st = G.stadt(S);
  fenster(`<h2>Willkommen: ${st.n}!</h2><div class="stadt"><canvas data-stadt="${S.runde % 6}" style="width:100%;height:120px"></canvas></div><p><b>${st.regel}</b></p><p class="gross">+${g} Goldrezepte</p><p>Such dir gleich ein Talent aus.</p><button class="btn y v" data-w="ok">Los geht’s</button>`, null, 'umzug'); neu();
}

// ---------- Kopfzeile, Ziel, Hinweise ----------
$('ziel').onclick = () => {
  const q = ZIELE[S.ziel]; if (!q) return; snd.start(); const [a, b] = q[1](S);
  if (a >= b) { S.kirsch += q[2]; S.ziel++; snd.play('auftrag'); funken(B.W / 2, 40, 22); if (S.ziel === ZIELE.length) toast('Alle Ziele geschafft. Du bist ein echter Bonbon-Tycoon!'); save(); neu(); }
};
$('chips').addEventListener('click', e => { if (!e.target.closest('[data-a=alle]')) return; for (const m of S.band) if (m) m.aus = 0; neuW(); neu(); snd.play('lege'); });
let kpAlt = '', chipsDa = false;
function anzeige() {
  $('geld').textContent = z(S.coins, 0); $('rate').textContent = z(G.proSek(S) * (turbo() ? 2 : 1)) + '/s'; $('kirsch').textContent = ganz(S.kirsch); $('hStern').hidden = !S.sterneAlle; $('stern').textContent = S.sterne;
  const c = G.kistenPreis(S), kp = geld(c < 1000 ? Math.ceil(c) : c); if (kp !== kpAlt) $('kpreis').innerHTML = kpAlt = kp; $('bKiste').classList.toggle('arm', S.coins < c); $('bKiste').classList.toggle('ruf', S.ziel === 0 && !S.stat.kisten); $('kstufe').textContent = `Zufällig, Stufe ${G.kistenStufe(S)}`;
  const q = ZIELE[S.ziel], el = $('ziel'); el.hidden = !q;
  if (q) { const [a, b] = q[1](S), f = a >= b, h = `<span class="q">${f ? 'Geschafft! Hol dir deine Belohnung' : q[0]}${b > 1 && !f ? ` (${ganz(Math.min(a, b))}/${b})` : ''}<i style="--p:${Math.min(100, a / b * 100)}%"></i></span><span class="pp">+${kir(q[2])}</span>`; if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } el.classList.toggle('da', f); }
  const aus = S.band.some(m => m && m.aus); let ch = ''; if (turbo()) ch += `<span class="tu">Doppelt, noch ${dauer((S.turbo - Date.now()) / 1000)}</span>`;
  if (aus) { const m = G.wert(S).m; ch += `<span>Macht gerade ${bo(m)}</span><button data-a="alle">Alle einschalten</button>`; }
  if ($('chips').dataset.h !== ch) { $('chips').innerHTML = ch; $('chips').dataset.h = ch; bilder($('chips')); if (!!ch !== chipsDa) { chipsDa = !!ch; layout(); } }
  const pk = { auftrag: S.auftrag.some(a => a.h >= a.n), umzug: G.sterneFuer(S.run, S.runde) > 0 || Object.keys(TALENTE).some(k => S.tal[k] < TALENTE[k].max && S.sterne >= TALENTE[k].c(S.tal[k])), mehr: S.tag !== heute() || erfNeu().length > 0, ausbau: Object.keys(AUSBAU).some(k => G.preis(S, k) <= S.coins) };
  for (const b of $('tabs').children) { const an = b.dataset.t === tab && (!schmal.matches || panelAuf()); b.classList.toggle('an', an); b.setAttribute('aria-expanded', an); b.querySelector('em').hidden = !pk[b.dataset.t] || an; }
}

// ---------- Ablauf ----------
function weg(sek, zeigen) {   // Verdienst, während niemand da war
  const s = Math.min(sek, G.wegStd(S) * 3600), g = s > 120 || zeigen ? G.proSek(S) * s * G.wegProz(S) : G.proSek(S) * s; if (!(g > 0)) return; G.verdiene(S, g);
  if (zeigen && g >= 1) fenster(`<h2>Willkommen zurück!</h2><p>Deine Fabrik hat ${dauer(s)} weitergearbeitet${sek > s + 60 ? ' und dann Pause gemacht' : ''}.</p><p class="gross">+${z(g)}</p><p>Münzen verdient. Ohne dich arbeitet sie mit ${Math.round(G.wegProz(S) * 100)} % Kraft, höchstens ${G.wegStd(S)} Stunden.</p><button class="btn v" data-w="ok">Einsammeln</button>`, null, 'auftrag');
}
let vor = 0, uiT = 1, menT = 1, spT = 0;
function bildlauf(t) {
  requestAnimationFrame(bildlauf); const dt = Math.min(.1, (t - vor) / 1000 || 0); vor = t; if (!B.W) return;
  if (!fensterDa) schritt(dt); zeichne();
  if ((uiT += dt) > .2 || !alt) { uiT = 0; if (!alt) menT = 1; alt = 'x'; anzeige(); } if ((menT += dt) > .5 && !gedrueckt) { menT = 0; menue(); } if ((spT += dt) > 8) { spT = 0; save(); }
}
let versteckt = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) { versteckt = Date.now(); save(); snd.pause(true); stopp(); } else { snd.pause(false); if (versteckt) { const s = (Date.now() - versteckt) / 1000; versteckt = 0; if (s > 1) weg(s, s > 120); } } });
addEventListener('pagehide', save);
new ResizeObserver(() => { layout(); if (B.W) zeichne(); }).observe(cv);
flach.addEventListener('change', layout);
new MutationObserver(() => { hintergrund(); altHTML = ''; neu(); }).observe(root, { attributes: true, attributeFilter: ['data-zz'] });
addEventListener('keydown', e => { if (e.target.matches('input,textarea') || e.ctrlKey || e.metaKey) return; if (e.key === 'k' && !fensterDa) kiste(); else if (e.key === ' ' && !e.target.closest('button') && !fensterDa) { e.preventDefault(); snd.start(); tippZucker(); } else if (e.key === 'Escape') { infoZu(); if (panelAuf()) panel(false); } });
$('bSet').innerHTML = ZZ.zahnrad; $('bSet').onclick = () => { snd.start(); save(); ZZ.oeffnen(); }; $('bVoll').onclick = () => ZZ.vollbild();
snd.set(S.opts); snd.stadt(S.runde);
ZZ.spiel({ klang: snd.volume, an(k) { snd.start(); if (k !== 'mus') S.opts.snd = 1; if (k !== 'sfx') S.opts.mus = 1; snd.set(S.opts); } });
auftraege(); neuW(); layout();
if (roh) { const s = (Date.now() - S.last) / 1000; if (s > 60) weg(s, true); }
document.fonts.ready.then(() => { altHTML = ''; neu(); });
requestAnimationFrame(bildlauf);
