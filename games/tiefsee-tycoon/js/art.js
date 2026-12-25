// Tiefsee Tycoon – alles Gezeichnete. Jede Figur steht mit den Füßen auf (0,0).
import { FISH } from './data.js';
export const INK = '#0b2f3a';
const TAU = Math.PI * 2;

// Farben mischen: mix('#rrggbb', '#rrggbb', 0..1)
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const memo = new Map();
export function mix(a, b, t) {
  t = Math.round(Math.max(0, Math.min(1, t)) * 50) / 50;
  const k = a + b + t; let r = memo.get(k); if (r) return r;
  const x = hx(a), y = hx(b);
  r = '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
  if (memo.size > 4000) memo.clear(); memo.set(k, r); return r;
}
export const dark = (c, t = .25) => mix(c, '#0a1c33', t), light = (c, t = .35) => mix(c, '#ffffff', t);
export const el = (c, x, y, rx, ry = rx, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); };
export const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const fill = (c, f) => { c.fillStyle = f; c.fill(); };
const line = (c, f, w) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };

export function eyes(c, x, y, d, r, look = 0, blink = 0, lid = 0) {
  for (const s of [-1, 1]) {
    if (blink) { c.beginPath(); c.moveTo(x + s * d - r, y); c.quadraticCurveTo(x + s * d, y + r * .8, x + s * d + r, y); line(c, INK, r * .45); continue; }
    el(c, x + s * d, y, r); fill(c, '#fff');
    el(c, x + s * d + look * r * .3, y + r * .1, r * .6); fill(c, INK);
    el(c, x + s * d + look * r * .3 + r * .2, y - r * .2, r * .22); fill(c, '#fff');
  }
}
const smile = (c, x, y, w) => { c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y + w * 1.1, x + w, y); line(c, INK, 1.8); };
// Körper mit Schatten unten und Licht oben (path zeichnet die Form)
function body(c, path, col, top, h) {
  path(); fill(c, col); c.save(); c.clip();
  c.fillStyle = dark(col, .22); c.fillRect(-60, top + h * .66, 120, h);
  c.fillStyle = light(col, .4); el(c, -h * .22, top + h * .2, h * .26, h * .12, -.4); c.fill();
  c.restore(); path(); line(c, dark(col, .5), 1.6);
}

export const KINDS = ['#ff6b4a', '#b678ff', '#4fc98a', '#ffc145', '#ff8fb8'];
// Arbeiter: 0 Krabbe, 1 Krake, 2 Schildkröte, 3 Kugelfisch, 4 Axolotl. p = Laufphase, dig = gräbt gerade
export function worker(c, kind, p, dig = 0, blink = 0, hat = 0) {
  const col = KINDS[kind], w = Math.sin(p * TAU), b = Math.abs(w) * 1.6, leg = dark(col, .3);
  c.save(); c.translate(0, -b);
  if (kind === 0) {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * 9, -8); c.quadraticCurveTo(s * (15 + i), -10 + i * 2, s * (13 + i * 2.4), b + Math.sin(p * TAU + i * 2) * 1.6 - 1); line(c, leg, 2.4); }
    for (const s of [-1, 1]) {
      const a = dig ? Math.sin(p * TAU * 2 + s) * 5 : 0;
      c.beginPath(); c.moveTo(s * 11, -12); c.lineTo(s * 18, -18 + a); line(c, leg, 3.4);
      el(c, s * 20, -22 + a, 6, 5.4, s * .5); fill(c, col); line(c, dark(col, .5), 1.5);
      c.beginPath(); c.moveTo(s * 20, -22 + a); c.lineTo(s * 23, -29 + a); c.lineTo(s * 17, -28 + a); c.closePath(); fill(c, dark(col, .5));
    }
    body(c, () => el(c, 0, -11, 14, 9.5), col, -20, 19);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 5, -18); c.lineTo(s * 5, -23); line(c, leg, 2.4); }
    eyes(c, 0, -24, 5, 4, 1, blink); smile(c, 1, -11, 4);
  } else if (kind === 1) {
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 4.5, -10); c.quadraticCurveTo(i * 7, -4, i * 6 + Math.sin(p * TAU + i) * 2.4, b - 1); line(c, i % 2 ? col : leg, 5); }
    if (dig) { c.beginPath(); c.moveTo(10, -12); c.quadraticCurveTo(20, -20, 20 + Math.sin(p * 12) * 3, -8); line(c, col, 4.5); }
    body(c, () => { c.beginPath(); c.moveTo(-12, -9); c.bezierCurveTo(-17, -34, 17, -34, 12, -9); c.quadraticCurveTo(0, -4, -12, -9); }, col, -28, 23);
    eyes(c, 1.5, -16, 5, 4, 1, blink); smile(c, 2, -9.5, 3);
  } else if (kind === 2) {
    for (const s of [-1, 1]) { el(c, s * 8 + Math.sin(p * TAU + s) * 2.4, -2 + b, 4.5, 3.4); fill(c, dark('#8fe0a8', .15)); }
    el(c, 15, -13, 7, 6.6); fill(c, '#9be8b2'); line(c, '#2a7a55', 1.5);
    body(c, () => { c.beginPath(); c.moveTo(-14, -5); c.bezierCurveTo(-14, -27, 12, -27, 12, -5); c.closePath(); }, col, -22, 17);
    for (const [x, y] of [[-6, -10], [3, -11], [-1, -17]]) { el(c, x, y, 3, 2.4); fill(c, dark(col, .25)); }
    if (blink) { c.beginPath(); c.moveTo(14, -14); c.lineTo(19, -14); line(c, INK, 1.8); } else { el(c, 17, -15, 3); fill(c, '#fff'); el(c, 18, -15, 1.8); fill(c, INK); }
    c.beginPath(); c.arc(17, -11, 2.5, .2, 1.8); line(c, INK, 1.5);
  } else if (kind === 3) {
    c.translate(0, -3 + Math.sin(p * TAU * .5) * 1.5);
    for (let i = 0; i < 11; i++) { const a = Math.PI + i / 10 * Math.PI * 1.0; c.beginPath(); c.moveTo(Math.cos(a) * 12, -13 + Math.sin(a) * 11); c.lineTo(Math.cos(a) * 17, -13 + Math.sin(a) * 16); line(c, dark(col, .4), 2.4); }
    c.beginPath(); c.moveTo(-12, -13); c.lineTo(-20, -18 + w * 2); c.lineTo(-20, -8 - w * 2); c.closePath(); fill(c, dark(col, .2));
    body(c, () => el(c, 0, -13, 13.5, 12.5), col, -26, 25);
    c.save(); el(c, 0, -13, 12.8, 11.8); c.clip(); el(c, 2, -3, 12, 8); fill(c, '#fff4dc'); c.restore();
    eyes(c, 3, -17, 5, 4.2, 1, blink); el(c, 4, -9, 2.6, 2); fill(c, INK);
    el(c, -3, -11, 4.5, 2.8, .5 + w * .4); fill(c, dark(col, .25));
  } else {
    for (const s of [-1, 1]) { el(c, s * 5 + Math.sin(p * TAU + s * 1.5) * 3, -2 + b, 3.6, 3); fill(c, leg); }
    c.beginPath(); c.moveTo(-8, -8); c.quadraticCurveTo(-20, -10, -22, -18 + w * 2); c.quadraticCurveTo(-14, -20, -6, -15); fill(c, dark(col, .12));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * 9 + 2, -17); c.lineTo(s * (17 + (i === 1 ? 2 : 0)) + 2, -25 + i * 6 + w); line(c, '#e0457f', 2.6); }
    body(c, () => { c.beginPath(); c.moveTo(-9, -4); c.bezierCurveTo(-13, -30, 17, -30, 13, -10); c.quadraticCurveTo(9, -1, -9, -4); }, col, -25, 22);
    eyes(c, 3, -16, 6, 3, 1, blink); smile(c, 3, -11.5, 3.5);
  }
  if (hat) {
    const y = [-27, -25, -21, -25, -23][kind], x = kind === 2 ? 14 : 1;
    c.translate(x, y);
    el(c, 0, 0, 10, 3); fill(c, '#1f3f7a'); rr(c, -8, -8, 16, 8, 4); fill(c, '#fff'); c.fillStyle = '#1f3f7a'; c.fillRect(-8, -3, 16, 3); el(c, 0, -4, 2.2); fill(c, '#ffc928');
  }
  c.restore();
}

// Beute-Klümpchen
export function loot(c, col, s = 1) {
  c.save(); c.scale(s, s);
  for (const [x, y, r] of [[-5, -4, 5], [5, -4, 5], [0, -9, 5.4]]) {
    c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + x; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); fill(c, col); line(c, dark(col, .4), 1.1);
    c.beginPath(); c.moveTo(x - r * .4, y - r * .5); c.lineTo(x + r * .2, y - r * .6); line(c, '#ffffffcc', 1.5);
  }
  c.restore();
}

// Fisch schaut nach rechts, Mitte (0,0), etwa 60 breit. id = Index in FISH
export function fish(c, id, t, sil = 0) {
  const f = FISH[id], a = sil ? '#1c4c5b' : f.c1, b = sil ? '#1c4c5b' : f.c2, d = sil ? '#163f4c' : dark(a, .3), w = Math.sin(t * 7), o = sil ? '#163f4c' : dark(a, .55);
  const eye = (x, y, r = 4.4) => { if (sil) return; el(c, x, y, r); fill(c, '#fff'); el(c, x + r * .25, y, r * .58); fill(c, INK); el(c, x + r * .45, y - r * .3, r * .22); fill(c, '#fff'); };
  const tail = (x, h, l) => { c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x - l * .5, -h * .3, x - l, -h + w * 3); c.quadraticCurveTo(x - l * .6, 0, x - l, h + w * 3); c.quadraticCurveTo(x - l * .5, h * .3, x, 0); fill(c, d); };
  const inside = (p, fn) => { p(); fill(c, a); c.save(); c.clip(); if (!sil) fn(); c.restore(); p(); line(c, o, 1.6); };
  c.save(); c.lineJoin = 'round';
  switch (f.form) {
    case 'oval': case 'king': {
      tail(-16, 13, 15); c.beginPath(); c.moveTo(-8, -10); c.quadraticCurveTo(0, -24, 12, -11); fill(c, d);
      inside(() => el(c, 2, 0, 21, 13.5), () => { c.fillStyle = b; c.fillRect(-30, 5, 60, 20); el(c, -6, 0, 3, 14, .2); fill(c, b); el(c, 6, -8, 9, 3, -.2); fill(c, '#ffffff66'); });
      el(c, 2, 4, 6, 3.4, .5 + w * .3); fill(c, d); eye(14, -3);
      if (f.form === 'king') { c.beginPath(); c.moveTo(-3, -13); c.lineTo(-6, -25); c.lineTo(0, -19); c.lineTo(5, -27); c.lineTo(9, -19); c.lineTo(15, -24); c.lineTo(13, -11); c.closePath(); fill(c, sil ? a : '#ff5c7a'); line(c, o, 1.4); }
      break;
    }
    case 'disc':
      tail(-14, 11, 13); c.beginPath(); c.moveTo(-10, -12); c.quadraticCurveTo(-6, -34, 6, -16); c.moveTo(-10, 12); c.quadraticCurveTo(-6, 34, 6, 16); fill(c, d);
      inside(() => { c.beginPath(); c.moveTo(24, 0); c.bezierCurveTo(12, -26, -18, -24, -17, 0); c.bezierCurveTo(-18, 24, 12, 26, 24, 0); }, () => { c.fillStyle = b; for (const x of [-12, 0, 11]) c.fillRect(x, -30, 5, 60); });
      eye(14.5, -3, 3.8); break;
    case 'puff':
      for (let i = 0; i < 16; i++) { const g = i / 16 * TAU; c.beginPath(); c.moveTo(Math.cos(g) * 17, Math.sin(g) * 16); c.lineTo(Math.cos(g) * 24, Math.sin(g) * 23); line(c, d, 2.4); }
      tail(-17, 8, 10); inside(() => el(c, 0, 0, 19, 18), () => { el(c, 3, 13, 18, 12); fill(c, b); for (const [x, y] of [[-8, -9], [2, -12], [-12, 0]]) { el(c, x, y, 2.4); fill(c, d); } });
      eye(5, -5, 5); eye(15, -5, 4.4); if (!sil) { el(c, 12, 4, 3, 2.4); fill(c, INK); } break;
    case 'eel':
      c.beginPath(); for (let i = 0; i <= 20; i++) { const x = 24 - i * 2.9, y = Math.sin(t * 6 + i * .45) * (2 + i * .28); i ? c.lineTo(x, y) : c.moveTo(x, y); } line(c, o, 15); line(c, a, 12);
      if (!sil) { c.setLineDash([4, 9]); line(c, b, 4); c.setLineDash([]); }
      { const y = Math.sin(t * 6) * 2; el(c, 25, y, 8.5, 7.5); fill(c, a); eye(27, y - 2, 3.6); } break;
    case 'ray': {
      c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-28, w * 5, -40, w * 3); line(c, d, 3);
      const y = Math.sin(t * 4) * 9;
      inside(() => { c.beginPath(); c.moveTo(24, 0); c.quadraticCurveTo(12, -8, -4, -24 + y); c.quadraticCurveTo(-6, -8, -16, 0); c.quadraticCurveTo(-6, 8, -4, 22 - y); c.quadraticCurveTo(12, 8, 24, 0); }, () => { for (const [x, q] of [[-3, -10], [4, -4], [-7, 3], [3, 7]]) { el(c, x, q, 2.6); fill(c, b); } c.fillStyle = '#ffffff33'; c.fillRect(-20, -30, 50, 26); });
      eye(14, -4, 3.2); eye(15, 4, 3.2); break;
    }
    case 'jelly':
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 6, 0); c.bezierCurveTo(i * 6 + Math.sin(t * 3 + i) * 7, 12, i * 6 - Math.sin(t * 3 + i) * 7, 20, i * 6 + Math.sin(t * 3 + i + 1) * 5, 30); line(c, i % 2 ? b : a, 3); }
      inside(() => { const s = 1 + w * .04; c.beginPath(); c.moveTo(-19 * s, 2); c.bezierCurveTo(-21 * s, -28, 21 * s, -28, 19 * s, 2); c.quadraticCurveTo(10, 7, 0, 2); c.quadraticCurveTo(-10, 7, -19 * s, 2); }, () => { el(c, -6, -12, 7, 4, -.5); fill(c, '#ffffff88'); el(c, 0, 4, 20, 5); fill(c, b); });
      eye(-1, -6, 3.6); eye(9, -6, 3.6); break;
    case 'shark': case 'narwhal': case 'whale': {
      const big = f.form === 'whale' ? 1.18 : 1; c.scale(big, big); tail(-24, 13, 13);
      if (f.form === 'shark') { c.beginPath(); c.moveTo(-6, -9); c.lineTo(-7, -23); c.lineTo(8, -9); fill(c, d); }
      if (f.form === 'narwhal') { c.beginPath(); c.moveTo(24, -6); c.lineTo(46, -13); c.lineTo(25, -1); c.closePath(); fill(c, sil ? a : '#fff2cf'); line(c, o, 1.2); }
      inside(() => { c.beginPath(); c.moveTo(-26, 0); c.bezierCurveTo(-12, -16, 28, -20, 29, 0); c.bezierCurveTo(28, 15, -10, 13, -26, 0); }, () => { el(c, 6, 13, 28, 10); fill(c, b); if (f.form === 'whale') for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(24 - i * 6, 5); c.lineTo(18 - i * 6, 14); line(c, d, 1.2); } el(c, 4, -10, 14, 3); fill(c, '#ffffff44'); });
      c.beginPath(); c.moveTo(2, 6); c.quadraticCurveTo(-2, 18, -11, 17 + w * 2); c.quadraticCurveTo(-6, 11, -7, 6); fill(c, d); eye(19, -3, 3.6);
      if (f.form === 'whale' && !sil) { c.beginPath(); c.moveTo(6, -14); c.quadraticCurveTo(4, -22, -2, -23); c.moveTo(6, -14); c.quadraticCurveTo(8, -22, 14, -23); line(c, '#ffffffcc', 2.4); }
      break;
    }
    case 'squid':
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-6, i * 3); c.quadraticCurveTo(-20, i * 6 + Math.sin(t * 5 + i) * 5, -31, i * 5); line(c, i % 2 ? d : a, 3.6); }
      c.beginPath(); c.moveTo(14, -7); c.lineTo(20, -18); c.lineTo(28, 0); c.lineTo(20, 18); c.lineTo(14, 7); fill(c, d);
      inside(() => { c.beginPath(); c.moveTo(30, 0); c.bezierCurveTo(16, -13, -10, -15, -10, 0); c.bezierCurveTo(-10, 15, 16, 13, 30, 0); }, () => { el(c, 14, 5, 10, 3); fill(c, b); el(c, 12, -6, 8, 2.4); fill(c, '#ffffff66'); });
      eye(-2, -4, 4.4); eye(-1, 5, 4.4); break;
    case 'angler':
      tail(-16, 10, 12); c.beginPath(); c.moveTo(4, -15); c.quadraticCurveTo(12, -34, 25, -22); line(c, d, 2.4);
      if (!sil) { c.globalAlpha = .35 + w * .1; el(c, 26, -20, 11); fill(c, b); c.globalAlpha = 1; } el(c, 26, -20, 4.5); fill(c, b);
      inside(() => el(c, 0, 0, 20, 17), () => { el(c, 14, 7, 13, 8); fill(c, INK); c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(4 + i * 4, 1); c.lineTo(6 + i * 4, 6); c.lineTo(8 + i * 4, 1); c.fill(); } });
      eye(7, -7, 5); break;
  }
  c.restore();
}

export function pelican(c, p, load, col, blink) {
  const w = Math.sin(p * TAU), b = Math.abs(w) * 2;
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 4, -10); c.lineTo(s * 4 + w * s * 5, 0); c.lineTo(s * 4 + w * s * 5 + 5, 0); line(c, '#e98a1c', 2.6); }
  c.save(); c.translate(0, -b);
  c.beginPath(); c.moveTo(-12, -18); c.lineTo(-23, -22); c.lineTo(-15, -12); fill(c, '#c9dbe2');
  body(c, () => { c.beginPath(); c.moveTo(-15, -17); c.bezierCurveTo(-14, -31, 8, -28, 9, -18); c.bezierCurveTo(9, -6, -12, -5, -15, -17); }, '#ffffff', -28, 21);
  c.beginPath(); c.moveTo(3, -20); c.quadraticCurveTo(10, -28, 6, -38); line(c, '#8fa9b3', 9.6); line(c, '#fff', 7);
  el(c, 7, -40, 7, 6.4); fill(c, '#fff'); line(c, '#8fa9b3', 1.4);
  const s = load ? 9 : 3.5; // der Schnabelsack füllt sich
  c.beginPath(); c.moveTo(11, -41); c.lineTo(31, -37); c.quadraticCurveTo(22, -36 + s * 1.7, 12, -36); c.closePath(); fill(c, load ? col : '#ffb648'); line(c, '#c96f12', 1.4);
  c.beginPath(); c.moveTo(11, -42); c.lineTo(32, -37.5); line(c, '#e98a1c', 3);
  if (blink) { c.beginPath(); c.moveTo(6, -41); c.lineTo(10, -41); line(c, INK, 1.7); } else { el(c, 8.5, -42, 1.9); fill(c, INK); }
  el(c, -4, -18, 8, 5, .25 + w * .1); fill(c, '#dfeaee'); line(c, '#8fa9b3', 1.3);
  rr(c, 1, -49, 12, 4.6, 2); fill(c, '#1f6fae'); el(c, 3, -48.5, 3); fill(c, '#1f6fae');
  c.restore();
}

export function submarine(c, t, fillK, col, moving) {
  c.save();
  c.translate(-27, 4); c.save(); c.scale(moving ? Math.cos(t * 26) : 1, 1); el(c, 0, 0, 3, 10); fill(c, '#b98313'); c.restore(); c.translate(27, -4);
  rr(c, -9, -29, 19, 14, [7, 7, 0, 0]); fill(c, '#e8a814'); line(c, '#8a5a08', 1.6);
  c.beginPath(); c.moveTo(3, -29); c.lineTo(3, -37); c.lineTo(11, -37); line(c, '#8a5a08', 4.4); line(c, '#ffd75a', 2);
  const p = () => rr(c, -27, -17, 55, 37, 18);
  p(); fill(c, '#ffc928'); c.save(); c.clip(); c.fillStyle = '#e39a10'; c.fillRect(-30, 9, 62, 20); c.fillStyle = '#fff1a6'; rr(c, -17, -14, 30, 5, 3); c.fill(); c.fillStyle = '#ff6b4a'; c.fillRect(-30, 5, 62, 4); c.restore(); p(); line(c, '#8a5a08', 2);
  el(c, 2, -2, 12.5); fill(c, '#0c4a63'); c.save(); el(c, 2, -2, 12.5); c.clip();
  if (fillK > 0) { c.fillStyle = col; const y = 11 - 25 * Math.min(1, fillK); c.fillRect(-12, y, 30, 40); c.fillStyle = '#ffffff55'; c.fillRect(-12, y, 30, 2.5); }
  c.restore(); el(c, 2, -2, 12.5); line(c, '#fff3c4', 3); c.beginPath(); c.arc(2, -2, 8, 3.5, 4.4); line(c, '#ffffffaa', 2.4);
  c.restore();
}

export function chest(c, open, col, pulse = 0) {
  c.save(); c.scale(1 + pulse * .08, 1 - pulse * .08);
  if (open) { c.save(); c.translate(0, -19); loot(c, col, 1.15); c.translate(-9, 3); loot(c, col, .8); c.translate(18, 0); loot(c, col, .8); c.restore(); }
  rr(c, -18, -19, 36, 19, 3); fill(c, '#a8612e'); c.fillStyle = '#7f431b'; c.fillRect(-18, -7, 36, 5); rr(c, -18, -19, 36, 19, 3); line(c, '#4b2409', 1.8);
  c.fillStyle = '#ffc928'; c.fillRect(-13, -19, 4, 19); c.fillRect(9, -19, 4, 19); rr(c, -4, -16, 8, 9, 2); fill(c, '#ffe07a'); line(c, '#8a5a08', 1.2);
  if (!open) { c.beginPath(); c.moveTo(-19, -18); c.quadraticCurveTo(-17, -30, 0, -30); c.quadraticCurveTo(17, -30, 19, -18); c.closePath(); fill(c, '#c37a3e'); line(c, '#4b2409', 1.8); }
  c.restore();
}

// Schatz-Ader an der Wand; k = wie heftig gerade gegraben wird
export function vein(c, col, seed) {
  c.save();
  c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-26, -26, -12, -34); c.quadraticCurveTo(0, -50, 14, -44); c.quadraticCurveTo(26, -40, 26, 0); c.closePath(); fill(c, '#33586a'); c.save(); c.clip(); c.fillStyle = '#24424f'; c.fillRect(-30, -12, 60, 14); el(c, -6, -36, 14, 5, -.6); fill(c, '#4a7488'); c.restore();
  let r = seed * 97 + 13; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const [x, y, s] of [[-13, -10, 8], [-3, -23, 9], [12, -13, 9], [11, -32, 7], [0, -6, 6]]) {
    const n = 5 + Math.floor(rnd() * 2), q = rnd() * 6;
    c.beginPath(); for (let i = 0; i < n; i++) { const a = q + i / n * TAU, d = s * (.8 + rnd() * .35); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath();
    fill(c, col); line(c, dark(col, .45), 1.4); el(c, x - s * .25, y - s * .35, s * .3, s * .18, -.5); fill(c, '#ffffffb0');
  }
  c.restore();
}

// Pflanzen je nach Bucht: 0 Koralle, 1 Kelp, 2 Eiskristall, 3 Feuerkoralle, 4 Säule
export function plant(c, theme, h, col, t) {
  const s = Math.sin(t) * 4;
  if (theme === 1) {
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-8 + s, -h * .3, 9 - s, -h * .6, s * 1.6, -h); line(c, dark(col, .3), 4);
    for (let i = 1; i < 7; i++) { const y = -h * i / 7; el(c, (i % 2 ? 6 : -6) + s * i / 7, y, 8, 3.2, i % 2 ? -.5 : .5); fill(c, col); }
  } else if (theme === 2) {
    for (const [x, k, w] of [[-9, .6, 6], [7, .7, 6], [0, 1, 8]]) { c.beginPath(); c.moveTo(x - w, 0); c.lineTo(x - w * .7, -h * k * .8); c.lineTo(x, -h * k); c.lineTo(x + w * .7, -h * k * .75); c.lineTo(x + w, 0); fill(c, col); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, -h * k); c.lineTo(x + w * .7, -h * k * .75); c.lineTo(x + w, 0); fill(c, dark(col, .22)); }
  } else if (theme === 5) { // Leuchtpilz
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s, -h * .4, s * .6, -h * .75); line(c, light(col, .55), 6); c.save(); c.translate(s * .6, -h * .72);
    c.beginPath(); c.moveTo(-15, 2); c.bezierCurveTo(-15, -20, 15, -20, 15, 2); c.closePath(); fill(c, col); for (const [x, y, r] of [[-6, -6, 2.6], [4, -9, 3], [8, -2, 1.9]]) { el(c, x, y, r); fill(c, light(col, .7)); } c.restore();
  } else if (theme === 6) { // Lutscher
    c.beginPath(); c.moveTo(0, 0); c.lineTo(s * .5, -h * .7); line(c, '#fff6fb', 4.5); c.save(); c.translate(s * .5, -h * .78); el(c, 0, 0, 13); fill(c, col); c.beginPath(); for (let i = 0; i < 26; i++) { const a = i * .5, r = i * .45; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } line(c, light(col, .75), 3); c.restore();
  } else if (theme === 7) { // Sternblume
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-s, -h * .5, s, -h * .8); line(c, dark(col, .45), 3.5); c.save(); c.translate(s, -h * .82); c.rotate(s * .05); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - TAU / 4, r = i % 2 ? 5.5 : 14; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); fill(c, col); line(c, light(col, .5), 1.5); c.restore();
  } else if (theme === 4) {
    c.fillStyle = col; c.fillRect(-7, -h, 14, h); c.fillStyle = dark(col, .25); c.fillRect(1, -h, 6, h); c.fillStyle = light(col, .3); c.fillRect(-10, -h - 5, 20, 6); c.fillStyle = dark(col, .1); c.fillRect(-10, -5, 20, 5);
  } else {
    const br = (x, y, a, l, w) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); line(c, col, w); if (l > h * .16) { br(X, Y, a - .5, l * .68, w * .75); br(X, Y, a + .45, l * .68, w * .75); } else { el(c, X, Y, w * .62); fill(c, light(col, .35)); } };
    br(0, 0, -Math.PI / 2 + s * .01, h * .4, theme === 3 ? 5 : 7);
  }
}

// Blase mit Schatz
export function bubble(c, r, t, big) {
  el(c, 0, 0, r + Math.sin(t * 5) * .8, r - Math.sin(t * 5) * .8); c.fillStyle = big ? '#fff6c855' : '#ffffff22'; c.fill(); line(c, big ? '#fff2b0' : '#ffffff88', big ? 2.6 : 1.2);
  c.beginPath(); c.arc(0, 0, r * .72, 3.5, 4.5); line(c, '#ffffffdd', Math.max(1, r * .1));
}
export function coin(c, r) { el(c, 0, 0, r); fill(c, '#ffc928'); line(c, '#b27a00', r * .16); el(c, 0, 0, r * .66); line(c, '#e8a000', r * .12); c.beginPath(); c.arc(0, 0, r * .8, 3.6, 4.5); line(c, '#fff6cf', r * .16); }
export function pearl(c, r) { el(c, 0, 0, r); const g = c.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(.6, '#f3dcf2'); g.addColorStop(1, '#b89ad6'); fill(c, g); }

// Wahrzeichen am Horizont
export function landmark(c, theme, w) {
  const f = (col, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); fill(c, col); };
  if (theme === 0) {
    c.beginPath(); c.ellipse(0, 0, w * .5, w * .13, 0, Math.PI, TAU); fill(c, '#f6dfa0'); c.beginPath(); c.ellipse(w * .06, -2, w * .3, w * .17, 0, Math.PI, TAU); fill(c, '#58b56a');
    c.beginPath(); c.moveTo(-w * .2, -w * .08); c.quadraticCurveTo(-w * .2, -w * .28, -w * .08, -w * .42); line(c, '#8d6036', w * .035);
    for (const a of [-2.9, -2.2, -.9, -.2, .5, 2.7]) { c.beginPath(); c.moveTo(-w * .08, -w * .42); c.quadraticCurveTo(-w * .08 + Math.cos(a) * w * .14, -w * .47 + Math.sin(a) * w * .09, -w * .08 + Math.cos(a) * w * .21, -w * .36 + Math.sin(a) * w * .08); line(c, '#2f9455', w * .04); }
  } else if (theme === 1) {
    for (const [x, k] of [[-.35, .7], [-.15, 1], [.08, .8], [.3, 1.05], [.46, .6]]) f('#3e8d77', [w * (x - .13), 0], [w * x, -w * .42 * k], [w * (x + .13), 0]);
  } else if (theme === 2) {
    f('#eaf8ff', [-w * .5, 0], [-w * .28, -w * .3], [-w * .12, -w * .22], [w * .06, -w * .46], [w * .3, -w * .2], [w * .5, 0]); f('#a9cfee', [w * .06, -w * .46], [w * .3, -w * .2], [w * .5, 0], [w * .1, 0]);
  } else if (theme === 3) {
    f('#4a2140', [-w * .55, 0], [-w * .12, -w * .42], [w * .12, -w * .42], [w * .55, 0]); f('#ff7a3d', [-w * .12, -w * .42], [w * .12, -w * .42], [w * .06, -w * .3], [w * .02, -w * .14], [-w * .03, -w * .32]);
    c.save(); c.globalAlpha *= .5; for (const [x, y, r] of [[0, -.54, .1], [.1, -.66, .13], [.02, -.8, .16]]) { el(c, w * x, w * y, w * r); fill(c, '#8f5a70'); } c.restore();
  } else if (theme === 5) { // Mondinsel mit Leuchtturm
    c.beginPath(); c.ellipse(0, 0, w * .5, w * .15, 0, Math.PI, TAU); fill(c, '#3b4f94'); f('#e9ecff', [-w * .07, -w * .1], [-w * .045, -w * .44], [w * .045, -w * .44], [w * .07, -w * .1]); f('#6b7fd1', [-w * .058, -w * .26], [-w * .05, -w * .35], [w * .05, -w * .35], [w * .058, -w * .26]);
    c.save(); c.globalAlpha *= .3; f('#fff6c8', [0, -w * .49], [w * .7, -w * .62], [w * .7, -w * .36]); c.restore(); f('#ffe27a', [-w * .035, -w * .44], [-w * .035, -w * .53], [w * .035, -w * .53], [w * .035, -w * .44]); f('#c4405e', [-w * .06, -w * .53], [0, -w * .6], [w * .06, -w * .53]);
  } else if (theme === 6) { // Törtchen-Berge
    for (const [x, k, a, b] of [[-.27, .8, '#d98b45', '#ff9fce'], [.27, .7, '#c77a3a', '#8fe6d2'], [0, 1.15, '#e0a05a', '#fff4f8']]) { f(a, [w * (x - .15 * k), 0], [w * (x - .2 * k), -w * .2 * k], [w * (x + .2 * k), -w * .2 * k], [w * (x + .15 * k), 0]); c.beginPath(); c.ellipse(w * x, -w * .2 * k, w * .22 * k, w * .1 * k, 0, 0, TAU); c.ellipse(w * x, -w * .29 * k, w * .14 * k, w * .09 * k, 0, 0, TAU); fill(c, b); el(c, w * x, -w * .4 * k, w * .035); fill(c, '#e5304f'); }
  } else if (theme === 7) { // Sternentor
    c.save(); el(c, 0, -w * .26, w * .27); c.save(); c.clip(); c.fillStyle = '#ff8ae2'; c.globalAlpha *= .35; c.fillRect(-w, -w, w * 2, w * 2); c.restore(); el(c, 0, -w * .26, w * .27); line(c, '#8a6bff', w * .06); el(c, 0, -w * .26, w * .27); line(c, '#c9bfff', w * .02); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; el(c, Math.cos(a) * w * .27, -w * .26 + Math.sin(a) * w * .27, w * .035); fill(c, '#ffe27a'); } f('#3a2a86', [-w * .3, 0], [-w * .2, -w * .08], [w * .2, -w * .08], [w * .3, 0]); c.restore();
  } else {
    f('#c78fc4', [-w * .3, 0], [-w * .3, -w * .24], [w * .3, -w * .24], [w * .3, 0]); f('#e6b3d6', [-w * .36, -w * .24], [0, -w * .42], [w * .36, -w * .24]);
    c.fillStyle = '#5b3f8e'; for (let i = 0; i < 5; i++) c.fillRect(-w * .25 + i * w * .11, -w * .2, w * .055, w * .2);
  }
}

// Fundstücke, Mitte (0,0), etwa 40 hoch
export function relic(c, i, sil = 0) {
  const g = sil ? '#1c4c5b' : '#ffc928', d = sil ? '#163f4c' : '#8a5a08', k = (x, o = d, w = 1.8) => { fill(c, sil ? '#1c4c5b' : x); line(c, sil ? '#163f4c' : o, w); };
  c.save(); c.lineJoin = 'round';
  const poly = (...p) => { c.beginPath(); p.forEach(([x, y], n) => n ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
  switch (i) {
    case 0: { const s = () => { c.beginPath(); c.moveTo(0, -11); c.lineTo(0, 17); c.moveTo(-10, -6); c.lineTo(10, -6); c.moveTo(-16, 5); c.quadraticCurveTo(-13, 18, 0, 18); c.quadraticCurveTo(13, 18, 16, 5); c.moveTo(4.5, -15); c.arc(0, -15, 4.5, 0, TAU); }; s(); line(c, sil ? '#163f4c' : '#2c4753', 8); s(); line(c, sil ? '#1c4c5b' : '#8fb0b9', 4.5); break; }
    case 1: el(c, 0, 0, 18); k(g); el(c, 0, 0, 13); k('#fff8e0', d, 1); if (!sil) { poly([0, -11], [4, 0], [-4, 0]); fill(c, '#e5304f'); poly([0, 11], [4, 0], [-4, 0]); fill(c, '#33586a'); el(c, 0, 0, 2); fill(c, g); } break;
    case 2: c.beginPath(); c.arc(-11, -6, 6, 0, TAU); c.moveTo(17, -6); c.arc(11, -6, 6, 0, TAU); line(c, sil ? '#163f4c' : '#8c4a22', 3.4); c.beginPath(); c.moveTo(-6, -17); c.quadraticCurveTo(-4, -10, -12, -4); c.quadraticCurveTo(-14, 10, -5, 18); c.lineTo(5, 18); c.quadraticCurveTo(14, 10, 12, -4); c.quadraticCurveTo(4, -10, 6, -17); c.closePath(); k('#d9824a', '#6e3513'); if (!sil) { c.fillStyle = '#fff0d0'; c.fillRect(-11.5, 0, 23, 3.4); } rr(c, -8, -20, 16, 4.5, 2); k('#c06a34', '#6e3513'); break;
    case 3: c.rotate(-.5); rr(c, -20, -5, 15, 10, 2); k(g); rr(c, -6, -6.5, 13, 13, 2); k('#a8612e', '#4b2409'); rr(c, 6, -8, 14, 16, 2); k(g); if (!sil) { el(c, 20, 0, 2.5, 7.5); fill(c, '#bdf3ff'); } break;
    case 4: { const s = () => { c.beginPath(); c.moveTo(0, 20); c.lineTo(0, -18); c.moveTo(-11, -15); c.quadraticCurveTo(-11, -2, 0, -2); c.quadraticCurveTo(11, -2, 11, -15); }; s(); line(c, d, 7); s(); line(c, g, 4); for (const x of [-11, 0, 11]) { poly([x - 4.5, -13 - (x ? 0 : 3)], [x, -21 - (x ? 0 : 1)], [x + 4.5, -13 - (x ? 0 : 3)]); k(g, d, 1.2); } break; }
    case 5: rr(c, -16, 8, 32, 9, 4); k('#c98a3a', '#5d3a0c'); el(c, 0, -3, 15); k('#e0a850', '#5d3a0c'); el(c, 0, -2, 8.5); k('#0c4a63', '#5d3a0c', 2.6); if (!sil) { c.beginPath(); c.arc(0, -2, 5.5, 3.5, 4.6); line(c, '#ffffffcc', 2); } break;
    case 6: poly([-17, 13], [-19, -8], [-9, 1], [0, -16], [9, 1], [19, -8], [17, 13]); k(g); if (!sil) for (const [x, q] of [[-9, '#e5304f'], [0, '#35e0d0'], [9, '#e5304f']]) { el(c, x, 8, 2.7); fill(c, q); } break;
    default: poly([-11, -15], [11, -15], [2, 0], [11, 15], [-11, 15], [-2, 0]); k('#dff6ff', '#5d3a0c', 1.4); if (!sil) { poly([-6, -8], [6, -8], [0, 0]); fill(c, '#ffd27a'); poly([-9, 14], [9, 14], [0, 6]); fill(c, '#ffd27a'); } for (const y of [-19, 15]) { rr(c, -14, y, 28, 5, 2); k('#a8612e', '#4b2409'); }
  }
  c.restore();
}
