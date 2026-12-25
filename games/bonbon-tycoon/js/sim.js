// Bonbon Tycoon – Spielregeln ohne Grafik, damit man sie auch allein testen kann.
import { MASCH, TYPEN, W, GLUECK, AUSBAU, LAGER0, KISTE, STAEDTE, START_PLAETZE, MAX_PLAETZE, umzugAb, sterneFuer, TALENTE, ALBUM, LOOKS, ZIELE, ERFOLGE } from './data.js';

const nullen = o => Object.fromEntries(Object.keys(o).map(k => [k, 0]));
export function neu() {
  return { v: 1, coins: 15, run: 0, total: 0, kirsch: 0, sterne: 0, sterneAlle: 0, runde: 0,
    band: [{ t: 'farbe', l: 1, aus: 0 }, null, null, null], lager: Array(LAGER0).fill(null),
    up: nullen(AUSBAU), tal: nullen(TALENTE), n: 0, best: 1, gesehen: 1, album: {}, auftrag: [], tausch: 0, ziel: 0, erf: {},
    stat: { kisten: 0, verb: 0, tipp: 0, bonbons: 0, gold: 0, auftrag: 0, ballon: 0, zeit: 0 },
    opts: { snd: 1, mus: 1 }, look: 'braun', looks: ['braun'], turbo: 0, tag: '', serie: 0, last: Date.now() };
}
const zahl = (x, d = 0, max = 1e300) => typeof x === 'number' && isFinite(x) && x >= 0 ? Math.min(x, max) : d;
const masch = m => m && MASCH[m.t] && zahl(m.l) >= 1 ? { t: m.t, l: Math.min(99, Math.floor(m.l)), aus: m.aus ? 1 : 0 } : null;
// Gespeicherten Stand prüfen, damit ein kaputter oder alter Stand das Spiel nie stoppt
export function laden(o) {
  const S = neu(); if (!o || typeof o !== 'object') return S;
  for (const k of ['coins', 'run', 'total', 'kirsch', 'sterne', 'sterneAlle', 'n', 'turbo', 'tausch', 'last']) S[k] = zahl(o[k], S[k]);
  for (const k of ['runde', 'ziel', 'serie']) S[k] = Math.floor(zahl(o[k], 0, 1000));
  S.best = Math.max(1, Math.floor(zahl(o.best, 1, 99))); S.gesehen = Math.max(1, Math.floor(zahl(o.gesehen, S.best, 99)));
  for (const [k, D] of [['up', AUSBAU], ['tal', TALENTE]]) for (const i in D) S[k][i] = Math.floor(zahl(o[k] && o[k][i], 0, D[i].max));
  for (const i in S.stat) S.stat[i] = zahl(o.stat && o.stat[i]);
  S.ziel = Math.min(S.ziel, ZIELE.length);
  const f = (a, n) => Array.from({ length: n }, (_, i) => masch(Array.isArray(a) ? a[i] : null));
  S.band = f(o.band, plaetze(S)); S.lager = f(o.lager, lagerplaetze(S));
  if (o.album && typeof o.album === 'object') for (const a of ALBUM) if (o.album[a.m]) S.album[a.m] = 1;
  if (o.erf && typeof o.erf === 'object') ERFOLGE.forEach((_, i) => { if (o.erf[i]) S.erf[i] = 1; });
  if (Array.isArray(o.auftrag)) S.auftrag = o.auftrag.filter(a => a && ALBUM.some(x => x.m === a.m) && zahl(a.n) > 0).slice(0, 3).map(a => ({ m: a.m, n: Math.floor(a.n), h: Math.min(Math.floor(zahl(a.h)), Math.floor(a.n)), k: Math.floor(zahl(a.k, 2, 50)) }));
  for (const k of ['snd', 'mus']) S.opts[k] = o.opts && o.opts[k] === 0 ? 0 : 1;
  S.looks = LOOKS.map(l => l.id).filter(i => i === 'braun' || Array.isArray(o.looks) && o.looks.includes(i)); S.look = S.looks.includes(o.look) ? o.look : 'braun';
  S.tag = typeof o.tag === 'string' && /^\d{4}-\d\d?-\d\d?$/.test(o.tag) ? o.tag : '';
  return S;
}

export const stadt = S => STAEDTE[S.runde % STAEDTE.length];
export const stadtNr = S => S.runde % STAEDTE.length;
export const plaetze = S => Math.min(MAX_PLAETZE, START_PLAETZE + S.up.platz + S.tal.start);
export const lagerplaetze = S => LAGER0 + S.up.lager;
export const kistenStufe = S => 1 + S.up.kiste + S.tal.kiste;
export const kistenPreis = S => { const c = KISTE.c0 * Math.pow(KISTE.k, S.n) * Math.pow(.88, S.tal.rabatt); return c < 1000 ? Math.ceil(c) : c; };
export const frei = S => TYPEN.filter(t => MASCH[t].ab <= S.best);
export const maxStufe = (S, k) => k === 'platz' ? MAX_PLAETZE - START_PLAETZE - S.tal.start : AUSBAU[k].max;
export const preis = (S, k) => S.up[k] >= maxStufe(S, k) ? Infinity : AUSBAU[k].c(S.up[k]);
export const rate = S => .6 * Math.pow(1.12, S.up.tempo) * (stadtNr(S) === 4 ? 1.33 : 1);     // Bonbons pro Sekunde
export const tempo = S => .85 * Math.pow(1.07, S.up.tempo) * (stadtNr(S) === 4 ? 1.33 : 1);   // Plätze pro Sekunde
export const chance = S => GLUECK * (stadtNr(S) === 5 ? 2 : 1);
export const bonus = S => Math.pow(1.2, S.up.zucker) * (1 + .5 * S.tal.ruf) * (1 + .04 * Object.keys(S.album).length) * (1 + .03 * Object.keys(S.erf).length) * Math.pow(3, S.runde);

// Was jede Maschine gerade bewirkt. e: Art, x: Betrag, s: Stärke
export function wirkung(S, band = S.band) {
  const c = stadtNr(S), an = band.map(m => m && !m.aus ? m : null), n = an.filter(Boolean).length;
  let vor = 0; const letzte = an.reduce((a, m, i) => m && m.t !== 'helfer' ? i : a, -1);
  const nachbar = (i, d) => an[i + d] || null;
  return an.map((m, i) => {
    if (!m) return null;
    const v = vor++, nach = n - v - 1;
    let s = 1; const li = nachbar(i, -1), re = nachbar(i, 1);
    if (m.t === 'helfer') return { e: 'helfer', x: W.helfer(m.l), s: 1 };
    let plus = 0; for (const h of [li, re]) if (h && h.t === 'helfer') plus += W.helfer(h.l);
    s += plus;
    const stoer = c !== 3 && ((li && li.t === m.t) || (re && re.t === m.t)); if (stoer) s *= .5;
    if (m.t === 'farbe') return { e: '+', x: W.farbe(m.l) * s, s, stoer, plus };
    if (m.t === 'schoko') s *= c === 2 ? 1.5 : 1; if (m.t === 'brause') s *= c === 1 ? 2 : 1;
    if (m.t === 'streusel') return { e: '*', x: 1 + W.streusel(m.l) * v * s, s, stoer, plus };
    if (m.t === 'brause') return { e: '*', x: 1 + W.brause(m.l) * nach * s, s, stoer, plus };
    if (m.t === 'zwilling') return { e: 'n', x: 1 + W.zwilling(m.l) * s, s, stoer, plus };
    if (m.t === 'glueck') return { e: 'g', x: 1 + (W.glueck(m.l) - 1) * s, s, stoer, plus };
    if (m.t === 'wickel') return i === letzte ? { e: 'w', x: W.wickel(m.l) * s, s, stoer, plus } : { e: 'zu', x: 1, s: 0 };
    return { e: '*', x: 1 + W.schoko(m.l) * s, s, stoer, plus };
  });
}
export const bits = m => { let n = 0; for (; m; m >>= 1) n += m & 1; return n; };
// Durchschnittswert eines Bonbons am Ende des Bandes (ohne Bonus)
export function wert(S, band = S.band) {
  let v = 1, m = 0; const w = wirkung(S, band), p = chance(S);
  w.forEach((x, i) => {
    if (!x) return;
    if (x.e === '+') v += x.x; else if (x.e === '*' || x.e === 'n') v *= x.x; else if (x.e === 'g') v *= 1 + p * (x.x - 1); else if (x.e === 'w') v *= 1 + x.x * bits(m);
    if (x.e !== 'zu') m |= MASCH[band[i].t].bit;
  });
  return { v, m };
}
export const proSek = S => wert(S).v * rate(S) * bonus(S);
export const wegProz = S => .5 + .1 * S.tal.nacht;
export const wegStd = S => 4 + 2 * S.tal.nacht;

// Ein Bonbon läuft durch Maschine i
export function bearbeite(S, b, i, w, rnd = Math.random) {
  const x = w[i], m = S.band[i]; if (!x || !m || x.e === 'zu' || x.e === 'helfer') return false;
  if (x.e === '+') b.v += x.x; else if (x.e === '*') b.v *= x.x;
  else if (x.e === 'n') { const g = Math.floor(x.x), k = g + (rnd() < x.x - g ? 1 : 0); b.n *= k; }
  else if (x.e === 'g') { if (rnd() < chance(S)) { b.v *= x.x; b.gold = 1; } }
  else if (x.e === 'w') b.v *= 1 + x.x * bits(b.m);
  b.m |= MASCH[m.t].bit; return true;
}
export function verdiene(S, v) { S.coins += v; S.run += v; S.total += v; }

export function neueMaschine(S, plus = 0, rnd = Math.random) { const f = frei(S); return { t: f[Math.floor(rnd() * f.length)], l: kistenStufe(S) + plus, aus: 0 }; }
// Maschine ins Lager legen; ist es voll, mit einer gleichen Stufe verbinden. Gibt den Platz zurück oder -1
export function einlagern(S, m) {
  let i = S.lager.indexOf(null); if (i >= 0) { S.lager[i] = m; return i; }
  i = S.lager.findIndex(x => x.l === m.l); if (i < 0) return -1;
  S.lager[i].l++; S.stat.verb++; merkeBest(S, S.lager[i].l); return i;
}
export function kaufeKiste(S, rnd) {
  const c = kistenPreis(S); if (S.coins < c) return -2;
  const m = neueMaschine(S, 0, rnd), i = einlagern(S, m); if (i < 0) return -1;
  S.coins -= c; S.n++; S.stat.kisten++; return i;
}
export function merkeBest(S, l) { if (l > S.best) S.best = l; }
// Ziehen und Loslassen: a und b sind [‚band‘|‚lager‘, Platz]. Ergebnis: 'verb', 'tausch', 'lege' oder ''
export function ziehe(S, a, b) {
  const A = S[a[0]], B = S[b[0]], m = A[a[1]], z = B[b[1]]; if (!m || (A === B && a[1] === b[1]) || b[1] >= B.length) return '';
  if (!z) { B[b[1]] = m; A[a[1]] = null; if (b[0] === 'lager') m.aus = 0; return 'lege'; }
  const beideBand = a[0] === 'band' && b[0] === 'band';
  if (m.l === z.l && (!beideBand || m.t === z.t)) { A[a[1]] = null; z.l++; S.stat.verb++; merkeBest(S, z.l); return 'verb'; }
  B[b[1]] = m; A[a[1]] = z; for (const x of S.lager) if (x) x.aus = 0; return 'tausch';
}
export function lagerVerbinden(S) {   // ein Paar im Lager verbinden (Roboterarm)
  const L = S.lager; let best = null;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (L[i] && L[j] && L[i].l === L[j].l && (!best || L[i].l < L[best[0]].l)) best = [i, j];
  if (!best) return null; L[best[1]] = null; L[best[0]].l++; S.stat.verb++; merkeBest(S, L[best[0]].l); return best;
}
export const verkaufswert = (S, m) => Math.floor(kistenPreis(S) * .4 * Math.pow(2, Math.min(60, m.l - kistenStufe(S))));
// Maschinen unter der Kistenstufe fänden nie wieder einen Partner, deshalb steigen sie mit auf
export function aufsteigen(S) { const q = kistenStufe(S); for (const m of [...S.band, ...S.lager]) if (m && m.l < q) m.l = q; merkeBest(S, q); }
export function baue(S, k) {
  const c = preis(S, k); if (!(S.coins >= c)) return false; S.coins -= c; S.up[k]++;
  if (k === 'platz') S.band.push(null); if (k === 'lager') S.lager.push(null); if (k === 'kiste') aufsteigen(S); return true;
}
export function neuerAuftrag(S, rnd = Math.random) {
  const da = frei(S).reduce((a, t) => a | MASCH[t].bit, 0), schon = S.auftrag.map(a => a.m);
  const l = ALBUM.filter(a => (a.m & ~da) === 0 && !schon.includes(a.m) && bits(a.m) <= Math.max(2, plaetze(S) - 2)); if (!l.length) return null;
  const a = l[Math.floor(rnd() * l.length)], z = bits(a.m); return { m: a.m, n: 5 * Math.round((10 + rnd() * 14 + S.runde * 5) * (a.m & 16 ? 1.8 : 1) / 5), h: 0, k: 1 + Math.ceil(z / 2) };
}
export const auftragGeld = S => Math.max(30, proSek(S) * 150);
export function umzug(S) {
  const g = sterneFuer(S.run, S.runde); if (!g) return 0;
  S.sterne += g; S.sterneAlle += g; S.runde++; S.run = 0; S.coins = 15; S.n = 0; for (const k in S.up) S.up[k] = 0;
  S.band = Array(plaetze(S)).fill(null); S.band[0] = { t: 'farbe', l: kistenStufe(S), aus: 0 }; S.lager = Array(LAGER0).fill(null); S.auftrag = []; return g;
}
export { umzugAb, sterneFuer };
