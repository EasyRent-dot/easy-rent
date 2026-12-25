// Bonbon Tycoon – alles Gezeichnete. Maschinen sind 100 Einheiten breit, y = 0 ist die Oberkante des Bandes, nach oben negativ.
import { MASCH } from './data.js';
const INK = '#3a1a2b';
const TAU = Math.PI * 2;
export function hell(hex, d) {   // Farbe heller (d>0) oder dunkler (d<0)
  const n = parseInt(hex.slice(1), 16), z = d > 0 ? 255 : 0, a = Math.abs(d);
  return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (z - v) * a).toString(16).padStart(2, '0')).join('');
}
export function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
const F = (c, f) => { c.fillStyle = f; c.fill(); };
const S = (c, w = 3, f = INK) => { c.lineWidth = w; c.strokeStyle = f; c.stroke(); };
const FS = (c, f, w) => { F(c, f); S(c, w); };
const kreis = (c, x, y, r, f, w = 3) => { c.beginPath(); c.arc(x, y, r, 0, TAU); if (f) F(c, f); if (w) S(c, w); };
// Kasten mit Licht von links oben
function kasten(c, x, y, w, h, r, f) {
  rr(c, x, y, w, h, r); F(c, f); c.save(); c.clip();
  c.fillStyle = hell(f, -.16); c.fillRect(x + w * .72, y, w * .3, h); c.fillRect(x, y + h - 7, w, 7);
  c.fillStyle = hell(f, .38); rr(c, x + 5, y + 4.5, w * .5, 5, 3); c.fill(); c.restore(); rr(c, x, y, w, h, r); S(c);
}
function augen(c, x, y, t, k, a, r = 7.5, d = 19) {   // Glubschaugen, blinzeln ab und zu
  const zu = ((t * .37 + k * 1.7) % 4.2) < .13, gx = Math.sin(t * .5 + k * 2) * 1.8, gy = a > .1 ? 2.4 : .6;
  for (const s of [-1, 1]) {
    const X = x + s * d / 2;
    if (zu) { c.beginPath(); c.moveTo(X - r, y); c.quadraticCurveTo(X, y + 4, X + r, y); S(c, 3); continue; }
    kreis(c, X, y, r, '#fff', 2.6); kreis(c, X + gx, y + gy, r * .5, INK, 0); kreis(c, X + gx - 1.3, y + gy - 1.5, r * .17, '#fff', 0);
  }
}
const mund = (c, x, y, a) => { c.beginPath(); if (a > .15) { c.ellipse(x, y + 1, 4.5, 2 + a * 3.5, 0, 0, TAU); F(c, INK); } else { c.moveTo(x - 5, y); c.quadraticCurveTo(x, y + 5, x + 5, y); S(c, 2.6); } };
function beine(c, f) {
  for (const s of [-1, 1]) { rr(c, s * 38 - 5, -50, 10, 53, 3); FS(c, hell(f, -.28), 2.6); rr(c, s * 38 - 9, 0, 18, 7, 3); FS(c, hell(f, -.42), 2.6); }
}
const welle = (c, x0, x1, y, h, t) => { c.lineTo(x0, y); for (let i = 0; i <= 8; i++) { const x = x0 + (x1 - x0) * i / 8; c.lineTo(x, y + Math.sin(t * 3 + i * 1.3) * h); } };

const Z = {
  farbe(c, t, a, k, f) {
    beine(c, f); kasten(c, -44, -58, 88, 26, 9, f);
    // Glastopf mit Farbe
    c.beginPath(); c.moveTo(-31, -104); c.lineTo(31, -104); c.lineTo(35, -58); c.lineTo(-35, -58); c.closePath(); F(c, '#fff6f4'); c.save(); c.clip();
    c.beginPath(); welle(c, -38, 38, -92 + a * 5, 1.8, t); c.lineTo(38, -50); c.lineTo(-38, -50); F(c, f); c.fillStyle = hell(f, -.18); c.fillRect(17, -88, 24, 40);
    for (let i = 0; i < 4; i++) kreis(c, -20 + i * 13, -62 - (t * 9 + i * 8) % 26, 2 + i % 2, hell(f, .45), 0);
    c.fillStyle = '#ffffffb0'; rr(c, -26, -97, 6, 30, 3); c.fill(); c.restore();
    c.beginPath(); c.moveTo(-31, -104); c.lineTo(31, -104); c.lineTo(35, -58); c.lineTo(-35, -58); c.closePath(); S(c);
    rr(c, -36, -110, 72, 9, 4.5); FS(c, hell(f, .2)); augen(c, 0, -78, t, k, a); mund(c, 0, -65, a);
    rr(c, -8, -36, 16, 9 + a * 4, 3); FS(c, '#ffd9d2', 2.6);
    if (a > .05) { c.beginPath(); c.ellipse(0, -20 + (1 - a) * 8, 5, 7, 0, 0, TAU); F(c, f); }
  },
  schoko(c, t, a, k, f) {
    beine(c, '#c9775a'); kasten(c, -44, -60, 88, 28, 9, '#f2c9a0');
    // Brunnen aus drei Schalen
    for (const [y, w] of [[-62, 40], [-83, 28], [-101, 16]]) {
      c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(-w + 3, y + 13, -w * .4, y + 14); c.lineTo(w * .4, y + 14); c.quadraticCurveTo(w - 3, y + 13, w, y); c.closePath(); FS(c, '#e8b98c');
      c.beginPath(); c.moveTo(-w - 2, y - 2); c.lineTo(w + 2, y - 2);
      for (let i = 0; i <= 6; i++) { const x = w + 2 - (2 * w + 4) * i / 6; c.quadraticCurveTo(x + w / 6, y + 7 + Math.sin(t * 4 + i * 2 + y) * 3, x, y + 2); } c.closePath(); FS(c, f, 2.6);
    }
    c.beginPath(); c.moveTo(-16, -103); c.quadraticCurveTo(0, -119 - Math.sin(t * 5) * 2, 16, -103); FS(c, hell(f, .12), 2.6);
    augen(c, 0, -47, t, k, a, 6.5, 17); 
    rr(c, -13, -36, 26, 7, 3); FS(c, '#d99a74', 2.6);
    if (a > .05) { c.beginPath(); c.moveTo(-9, -29); c.lineTo(9, -29); c.lineTo(8, -29 + 24 * Math.min(1, a * 1.6)); c.quadraticCurveTo(0, -24 + 24 * Math.min(1, a * 1.6), -8, -29 + 24 * Math.min(1, a * 1.6)); F(c, f); }
  },
  streusel(c, t, a, k, f) {
    beine(c, f); kasten(c, -44, -56, 88, 24, 9, f);
    c.save(); c.translate(0, -60); c.rotate(Math.sin(t * 34) * .09 * a);
    c.beginPath(); c.moveTo(-20, 4); c.lineTo(-29, -30); c.quadraticCurveTo(-29, -36, -22, -36); c.lineTo(22, -36); c.quadraticCurveTo(29, -36, 29, -30); c.lineTo(20, 4); c.closePath(); F(c, '#fffaf0'); c.save(); c.clip();
    const B = ['#ff4d6d', '#2f8fe8', '#19a974', '#7a5cff', '#ffb400'];
    for (let i = 0; i < 26; i++) { c.save(); c.translate(-24 + (i * 17) % 49, -24 + (i * 11) % 28); c.rotate(i * 1.9); c.fillStyle = B[i % 5]; rr(c, -4, -1.6, 8, 3.2, 1.6); c.fill(); c.restore(); }
    c.fillStyle = '#ffffffb0'; rr(c, -23, -32, 5, 27, 3); c.fill(); c.restore();
    c.beginPath(); c.moveTo(-20, 4); c.lineTo(-29, -30); c.quadraticCurveTo(-29, -36, -22, -36); c.lineTo(22, -36); c.quadraticCurveTo(29, -36, 29, -30); c.lineTo(20, 4); c.closePath(); S(c);
    c.beginPath(); c.moveTo(-26, -36); c.quadraticCurveTo(0, -60, 26, -36); c.closePath(); FS(c, hell(f, .15)); for (const x of [-9, 0, 9]) kreis(c, x, -42 - (x ? 0 : 3), 1.7, INK, 0);
    augen(c, 0, -18, t, k, a); mund(c, 0, -5, a); c.restore();
    rr(c, -16, -35, 32, 7, 3); FS(c, hell(f, .4), 2.6);
    if (a > .05) for (let i = 0; i < 7; i++) { c.save(); c.translate(-13 + i * 4.4, -26 + ((1 - a) * 40 + i * 7) % 22); c.rotate(i + t * 6); c.fillStyle = B[i % 5]; rr(c, -3.5, -1.4, 7, 2.8, 1.4); c.fill(); c.restore(); }
  },
  helfer(c, t, a, k, f) {
    // kleiner Roboter, der beiden Nachbarn zuarbeitet
    const w = Math.sin(t * 5 + k);
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(s * 24, -46); c.quadraticCurveTo(s * 42, -40 + w * s * 5, s * 43, -62 + w * s * 8); S(c, 10); S(c, 5, hell(f, .3));
      kreis(c, s * 43, -65 + w * s * 8, 7, '#ffd24a', 2.6);
    }
    rr(c, -20, -10, 13, 14, 4); FS(c, hell(f, -.35), 2.6); rr(c, 7, -10, 13, 14, 4); FS(c, hell(f, -.35), 2.6);
    kasten(c, -26, -54, 52, 46, 12, f); rr(c, -13, -38, 26, 17, 5); FS(c, '#fff', 2.6);
    c.beginPath(); c.moveTo(-6, -29.5); c.lineTo(-1, -25); c.lineTo(7, -34); S(c, 3.4, '#19a974');
    c.beginPath(); c.moveTo(0, -92); c.lineTo(0, -102); S(c, 3); kreis(c, 0, -105, 5, a > .1 || w > .6 ? '#ffe066' : '#ff4d6d', 2.6);
    kasten(c, -30, -92, 60, 40, 15, hell(f, .16)); rr(c, -23, -84, 46, 25, 11); FS(c, '#e9f6ff', 2.6); augen(c, 0, -73, t, k, 0, 6.5, 19); mund(c, 0, -65, 0);
  },
  zwilling(c, t, a, k, f) {
    beine(c, f); const p = Math.sin(Math.min(1, a) * Math.PI) * 13;
    for (const s of [-1, 1]) { rr(c, s * 15 - 10, -40 + p, 20, 13, 4); FS(c, '#ffd24a', 2.6); rr(c, s * 15 - 4, -48, 8, 10 + p, 1); FS(c, '#e8e2ff', 2.2); }
    kasten(c, -44, -90, 88, 46, 13, f);
    for (const s of [-1, 1]) { rr(c, s * 22 - 13, -109, 26, 21, [11, 11, 3, 3]); FS(c, hell(f, .28)); rr(c, s * 22 - 8, -104, 5, 9, 2.5); F(c, '#fff'); }
    augen(c, 0, -71, t, k, a, 8.5, 23); mund(c, 0, -56, a);
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 27, -59, 4.5, 3, 0, 0, TAU); F(c, '#ffffff50'); }
  },
  brause(c, t, a, k, f) {
    beine(c, f); kasten(c, -44, -56, 88, 24, 9, f);
    kreis(c, 0, -79, 28, '#eafcff', 0); c.save(); c.beginPath(); c.arc(0, -79, 28, 0, TAU); c.clip(); c.beginPath(); welle(c, -30, 30, -88, 2.2, t); c.lineTo(30, -48); c.lineTo(-30, -48); F(c, hell(f, .35));
    for (let i = 0; i < 9; i++) kreis(c, -21 + (i * 19) % 43 + Math.sin(t * 2 + i) * 2, -52 - (t * (13 + i % 3 * 6) + i * 9) % 38, 2 + i % 3, '#ffffffcc', 0);
    c.restore(); kreis(c, 0, -79, 28); c.beginPath(); c.arc(0, -79, 21, 3.5, 4.4); S(c, 4.5, '#ffffffd0');
    rr(c, -13, -113, 26, 10, 4); FS(c, hell(f, -.12)); augen(c, 0, -76, t, k, a); mund(c, 0, -63, a);
    c.beginPath(); c.moveTo(-10, -36); c.lineTo(10, -36); c.lineTo(16, -26); c.lineTo(-16, -26); c.closePath(); FS(c, '#d6f6fb', 2.6);
    if (a > .05) for (let i = 0; i < 6; i++) kreis(c, -13 + i * 5.2, -21 + ((1 - a) * 34 + i * 6) % 19, 1.8 + i % 3, i % 2 ? '#fff' : hell(f, .3), 0);
  },
  glueck(c, t, a, k, f) {
    beine(c, f); kasten(c, -44, -54, 88, 22, 9, f);
    const B = ['#ff4d6d', '#fff6dc', '#2f8fe8', '#ffc928', '#7a5cff', '#fff6dc', '#19a974', '#ffc928'], d = t * .5 + (1 - Math.pow(1 - Math.min(1, a), 3)) * 5;
    c.save(); c.translate(0, -79); kreis(c, 0, 0, 31, '#ffc928'); c.rotate(-d);
    B.forEach((b, i) => { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 25, i * TAU / 8, (i + 1) * TAU / 8); c.closePath(); F(c, b); }); c.restore();
    kreis(c, 0, -79, 25, null, 2.4); for (let i = 0; i < 8; i++) kreis(c, Math.cos(i * TAU / 8) * 28, -79 + Math.sin(i * TAU / 8) * 28, 1.9, (Math.floor(t * 4) + i) % 2 ? '#fff' : '#e08a00', 0);
    kreis(c, 0, -79, 14, '#fff6dc', 2.6); augen(c, 0, -81, t, k, a, 4.6, 11); c.beginPath(); c.moveTo(-3.5, -73); c.quadraticCurveTo(0, -69.5, 3.5, -73); S(c, 2);
    c.beginPath(); c.moveTo(-7, -115); c.lineTo(7, -115); c.lineTo(0, -101); c.closePath(); FS(c, '#e5263f', 2.6);
    rr(c, -13, -34, 26, 7, 3); FS(c, '#ffe9a6', 2.6);
  },
  wickel(c, t, a, k, f) {
    beine(c, f); kasten(c, -44, -72, 88, 40, 11, f); const d = t * .8 + a * 7;
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 21, -90); kreis(c, 0, 0, 19, '#fff'); c.save(); c.beginPath(); c.arc(0, 0, 17.5, 0, TAU); c.clip(); c.rotate(d * s);
      for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 18, i * TAU / 6, (i + .5) * TAU / 6); c.closePath(); F(c, s < 0 ? '#ff4d6d' : '#18b5c9'); } c.restore(); kreis(c, 0, 0, 6, '#ffd24a', 2.6); c.restore();
    }
    augen(c, 0, -57, t, k, a, 7, 18); mund(c, 0, -45, a);
    const p = Math.sin(Math.min(1, a) * Math.PI) * 9;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 26, -34); c.lineTo(s * (26 - p), -21); c.lineTo(s * (18 - p), -14); S(c, 8); S(c, 4, '#ffe0c2'); }
  }
};
export function stufenFarbe(l) { return l < 5 ? '#ffffff' : l < 10 ? '#ffd24a' : l < 15 ? '#7fe3ff' : l < 20 ? '#ff9ad0' : l < 30 ? '#b79bff' : '#8dffb0'; }
// t: Zeit, a: 1 → 0 nach dem Arbeiten, o: {aus, schild}
export function maschine(c, m, t, a = 0, k = 0, o = {}) {
  c.save(); c.lineJoin = c.lineCap = 'round'; if (m.aus) { c.globalAlpha *= .5; t = 1.3; a = 0; }
  if (a > 0) { const q = Math.sin(a * 9) * a * .05; c.scale(1 + q, 1 - q); }
  Z[m.t](c, t, a, k, MASCH[m.t].farbe); c.restore();
  if (o.schild !== false) {
    const s = String(m.l), w = Math.max(27, 15 + s.length * 11), f = stufenFarbe(m.l);
    c.save(); c.translate(36, -103); rr(c, -w / 2, -13, w, 26, 13); FS(c, f, 3); c.fillStyle = INK; c.font = '800 20px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 2); c.restore();
  }
}
export function zucker(c, t, a, farbe) {   // Zuckermaschine am Anfang des Bandes
  c.save(); c.lineJoin = c.lineCap = 'round'; const q = Math.sin(a * 9) * a * .07; c.scale(1 + q, 1 - q);
  beine(c, farbe); kasten(c, -42, -62, 84, 32, 10, farbe);
  c.beginPath(); c.moveTo(-40, -104); c.lineTo(40, -104); c.lineTo(23, -60); c.lineTo(-23, -60); c.closePath(); FS(c, '#fff');
  c.beginPath(); c.moveTo(-37, -100); c.quadraticCurveTo(-18, -120 - Math.sin(t * 2) * 2, 0, -108); c.quadraticCurveTo(18, -122, 37, -100); c.closePath(); FS(c, '#fff', 2.6);
  for (let i = 0; i < 6; i++) kreis(c, -24 + i * 9.5, -98 + (i * 7) % 11, 1.4, '#e8cfd8', 0);
  augen(c, 0, -83, t, 9, a, 7.5, 18); mund(c, 0, -70, a);
  c.fillStyle = '#fff'; c.font = '800 19px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Tippen', 0, -44);
  rr(c, -13, -32, 26, 8, 3); FS(c, '#ffe3ea', 2.6); c.restore();
}
export function laster(c, t, a, farbe) {   // Lieferwagen am Ende des Bandes
  c.save(); c.lineJoin = c.lineCap = 'round'; c.translate(0, Math.sin(a * 12) * a * 3);
  c.beginPath(); c.moveTo(16, -52); c.lineTo(33, -52); c.quadraticCurveTo(44, -50, 45, -34); c.lineTo(46, -4); c.lineTo(14, -4); c.closePath(); FS(c, farbe);
  c.beginPath(); c.moveTo(22, -46); c.lineTo(32, -46); c.quadraticCurveTo(38, -45, 39, -31); c.lineTo(22, -31); c.closePath(); FS(c, '#dff5ff', 2.6);
  kasten(c, -47, -82, 65, 78, 8, '#fff7ee'); c.save(); rr(c, -47, -82, 65, 78, 8); c.clip();
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-47 + i * 26, -82); c.lineTo(-34 + i * 26, -82); c.lineTo(-47 + i * 26, -66); c.lineTo(-60 + i * 26, -66); c.closePath(); F(c, farbe); } c.restore(); rr(c, -47, -82, 65, 78, 8); S(c);
  c.save(); c.translate(-14.5, -38); c.scale(.95, .95); bonbon(c, 67, 'rund', farbe); c.restore();
  for (const x of [-28, 28]) { kreis(c, x, -1, 10, '#4a2b3a'); kreis(c, x, -1, 4, '#ffd24a', 2); } c.restore();
}

// ---------- Bonbons: rund 26 Einheiten groß, Mittelpunkt 0,0 ----------
function umriss(c, form, r = 12) {
  c.beginPath();
  if (form === 'kissen') c.roundRect(-r, -r * .88, r * 2, r * 1.76, r * .55);
  else if (form === 'herz') { c.moveTo(0, r); c.bezierCurveTo(-r * 1.7, -r * .1, -r * .9, -r * 1.35, 0, -r * .45); c.bezierCurveTo(r * .9, -r * 1.35, r * 1.7, -r * .1, 0, r); }
  else if (form === 'stern') { for (let i = 0; i < 10; i++) { const w = i * Math.PI / 5 - Math.PI / 2, R = i % 2 ? r * .68 : r * 1.16; c.lineTo(Math.cos(w) * R, Math.sin(w) * R); } c.closePath(); }
  else if (form === 'blume') { for (let i = 0; i < 5; i++) { const w = i * TAU / 5 - Math.PI / 2; c.moveTo(Math.cos(w) * r * .58 + r * .55, Math.sin(w) * r * .58); c.arc(Math.cos(w) * r * .58, Math.sin(w) * r * .58, r * .55, 0, TAU); } }
  else c.arc(0, 0, r, 0, TAU);
}
export function bonbon(c, m, form, farbe, gold = 0) {
  c.save(); c.lineJoin = c.lineCap = 'round';
  if (m & 16) { c.save(); c.translate(6.5, -5.5); c.scale(.8, .8); eins(c, m & ~64, form, farbe, gold); c.restore(); c.translate(-3.5, 2.5); c.scale(.9, .9); }
  eins(c, m, form, farbe, gold); c.restore();
}
function eins(c, m, form, farbe, gold) {
  const basis = gold ? '#ffcf33' : m & 1 ? farbe : '#fff4ea', r = 12;
  if (m & 64) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 9, 0); c.lineTo(s * 21, -9); c.quadraticCurveTo(s * 17, 0, s * 21, 9); c.closePath(); FS(c, m & 1 || gold ? hell(basis, .35) : '#ffd0da', 2); }
  umriss(c, form, r); if (form === 'blume') S(c, 4); F(c, basis); c.save(); c.clip();
  c.fillStyle = hell(basis, -.13); c.beginPath(); c.arc(5, 6, 13, 0, TAU); c.arc(-3, -3, 12, 0, TAU, true); c.fill();
  if (m & 1 && !gold) { c.beginPath(); c.arc(0, 0, 6, .4, 4.2); S(c, 2.4, hell(basis, .5)); }
  if (m & 2) { c.beginPath(); c.moveTo(-16, 1); for (let i = 0; i < 5; i++) c.quadraticCurveTo(-16 + i * 6.4 + 3.2, i % 2 ? -3 : 6, -16 + (i + 1) * 6.4, 1); c.lineTo(16, 16); c.lineTo(-16, 16); F(c, '#6b3519'); c.beginPath(); c.arc(-3, 6, 6, 2.2, 3.2); S(c, 1.8, '#a9683f'); }
  if (m & 4) { const B = ['#ffb400', '#2f8fe8', '#19a974', '#ff4d6d', '#fff']; [[-6, -5, .5], [3, -7, 2], [7, 0, 1], [-2, 1, 2.6], [-7, 5, 1.5], [3, 6, .2]].forEach(([x, y, w], i) => { c.save(); c.translate(x, y); c.rotate(w); c.fillStyle = B[i % 5]; rr(c, -3, -1.2, 6, 2.4, 1.2); c.fill(); c.restore(); }); }
  if (m & 64) { c.fillStyle = '#ffffff70'; c.rotate(.5); c.fillRect(-7, -20, 4, 40); c.fillRect(3, -20, 4, 40); }
  c.restore(); if (form !== 'blume') { umriss(c, form, r); S(c, 2.2); }
  c.beginPath(); c.ellipse(-5, -6, 3.2, 1.9, -.7, 0, TAU); F(c, '#ffffffcc');
  if (m & 8) for (const [x, y, q] of [[-10, -9, 3], [-3, -14, 2.2], [6, -12, 3.4], [12, -5, 2]]) kreis(c, x, y, q, '#dffaff', 1.5);
  if (m & 32) { c.save(); c.translate(5, 5); c.beginPath(); for (let i = 0; i < 10; i++) { const w = i * Math.PI / 5 - Math.PI / 2, R = i % 2 ? 2.8 : 6; c.lineTo(Math.cos(w) * R, Math.sin(w) * R); } c.closePath(); FS(c, '#ffe066', 1.7); c.restore(); }
}

// ---------- Hintergrund ----------
export function wand(c, W, H, st, reihen, dunkel, boden) {
  const d = x => dunkel ? hell(x, -.62) : x;
  c.fillStyle = d(st.wand); c.fillRect(0, 0, W, H);
  // Kacheln
  c.strokeStyle = d(st.wand2); c.lineWidth = 2; const k = 38;
  c.beginPath(); for (let y = 0, j = 0; y < boden; y += k, j++) for (let x = -k + (j % 2) * k / 2; x < W + k; x += k) { c.moveTo(x, y); c.quadraticCurveTo(x + k / 2, y + k * .8, x + k, y); } c.stroke();
  // Fenster mit Blick auf die Stadt
  for (const r of reihen) {
    const h = r.h * .78, w = Math.min(h * 1.15, 120), n = Math.max(2, Math.floor(W / (w * 1.8)));
    for (let i = 0; i < n; i++) {
      const x = W * (i + .5) / n - w / 2, y = r.y - h - r.h * .1;
      c.save(); c.beginPath(); c.roundRect(x, y, w, h, [w / 2, w / 2, 6, 6]); c.fillStyle = dunkel ? '#1d1f4d' : st.himmel; c.fill(); c.save(); c.clip();
      if (dunkel || st.himmel < '#5') { c.fillStyle = '#fff6c9'; for (let s = 0; s < 7; s++) c.fillRect(x + (s * 37 + i * 13) % w, y + (s * 23 + r.y) % (h * .6), 2.4, 2.4); }
      else { c.fillStyle = '#ffffffb0'; c.beginPath(); const cx = x + w * (.3 + (i * .37) % .5), cy = y + h * .36; c.arc(cx, cy, w * .1, 0, TAU); c.arc(cx + w * .12, cy - 3, w * .13, 0, TAU); c.arc(cx + w * .25, cy, w * .09, 0, TAU); c.fill(); }
      c.fillStyle = d(st.huegel); c.beginPath(); c.ellipse(x + w * .25, y + h * 1.05, w * .55, h * .4, 0, 0, TAU); c.fill(); c.fillStyle = d(hell(st.huegel, -.12)); c.beginPath(); c.ellipse(x + w * .85, y + h * 1.1, w * .5, h * .38, 0, 0, TAU); c.fill();
      c.restore(); c.beginPath(); c.roundRect(x, y, w, h, [w / 2, w / 2, 6, 6]); c.lineWidth = 5; c.strokeStyle = d('#fffaf4'); c.stroke(); c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h * .55); c.lineTo(x + w, y + h * .55); c.lineWidth = 3; c.stroke(); c.restore();
    }
  }
}
export function regal(c, W, y, h, dunkel) {   // Lager unten
  c.fillStyle = dunkel ? '#2a1522' : '#6b3a4a'; c.fillRect(0, y, W, h); c.fillStyle = dunkel ? '#43233a' : '#8a4e60'; c.fillRect(0, y, W, 7); c.fillStyle = '#00000026'; c.fillRect(0, y + 7, W, 5);
}
export function ballon(c, t) {
  c.save(); c.lineJoin = 'round'; c.rotate(Math.sin(t * 1.6) * .08);
  c.beginPath(); c.moveTo(-9, 22); c.lineTo(-12, 36); c.moveTo(9, 22); c.lineTo(12, 36); S(c, 2);
  c.beginPath(); c.ellipse(0, -4, 25, 29, 0, 0, TAU); F(c, '#ff4d6d'); c.save(); c.clip(); c.fillStyle = '#fff3e6'; c.beginPath(); c.ellipse(0, -4, 9, 29, 0, 0, TAU); c.fill(); c.fillStyle = '#00000018'; c.fillRect(13, -40, 20, 80); c.restore(); c.beginPath(); c.ellipse(0, -4, 25, 29, 0, 0, TAU); S(c);
  rr(c, -14, 34, 28, 22, 4); FS(c, '#ffc928'); c.fillStyle = '#7a5cff'; c.fillRect(-3, 35, 6, 20); c.fillRect(-13, 42, 26, 5); rr(c, -14, 34, 28, 22, 4); S(c); c.restore();
}
