// PC Imperium – Spieldaten (vereinfacht: 5 Teile-Arten, 8 Stufen)

export const RARITY = [
  { n: 'Gewöhnlich', c: '#b4bccb', d: '#6d7585' },
  { n: 'Solide',     c: '#5fe06a', d: '#239a35' },
  { n: 'Selten',     c: '#3fb0ff', d: '#1660c9' },
  { n: 'Episch',     c: '#c06bff', d: '#6a23c9' },
  { n: 'Legendär',   c: '#ffc233', d: '#d77a00' },
  { n: 'Mythisch',   c: '#ff5a8a', d: '#c4134f' },
  { n: 'Titan',      c: '#ff7b2e', d: '#b33a00' },
  { n: 'Quanten',    c: '#5ff6ff', d: '#0a8fb8' }
];

export const CATS = [
  { k: 'gpu',  n: 'Grafikkarte',     base: 60, pw: 12, g: 2.7 },
  { k: 'cpu',  n: 'Prozessor',       base: 40, pw: 8,  g: 2.6 },
  { k: 'ram',  n: 'Arbeitsspeicher', base: 20, pw: 4,  g: 2.5 },
  { k: 'ssd',  n: 'Speicher',        base: 15, pw: 3,  g: 2.4 },
  { k: 'case', n: 'Gehäuse',         base: 25, pw: 3,  g: 2.3 }
];
export const CAT = Object.fromEntries(CATS.map(c => [c.k, c]));

const NAMES = {
  gpu:  ['Grafikkarte 2 GB', 'Gaming-Karte 4 GB', 'Gaming-Karte 8 GB', 'Turbo-Karte 12 GB', 'Ultra-Karte 16 GB', 'Ultra-Karte 24 GB', 'Titan-Karte 48 GB', 'Quanten-Karte'],
  cpu:  ['Dual-Core', 'Quad-Core', '6-Kern', '8-Kern', '12-Kern', '16-Kern', '32-Kern Titan', 'Quanten-Prozessor'],
  ram:  ['RAM 4 GB', 'RAM 8 GB', 'RAM 16 GB', 'RAM 32 GB', 'RAM 64 GB', 'RAM 128 GB', 'RAM 256 GB', 'Quanten-RAM'],
  ssd:  ['Festplatte', 'SSD 500 GB', 'SSD 1 TB', 'NVMe 2 TB', 'NVMe 4 TB', 'NVMe 8 TB', 'NVMe 16 TB', 'Quanten-Speicher'],
  case: ['Büro-Gehäuse', 'Midi-Tower', 'Airflow-Tower', 'Glas-Tower', 'RGB-Tower', 'Showcase-Tower', 'Titan-Tower', 'Quanten-Tower']
};

export function nice(x) {
  if (x < 100) return Math.round(x);
  const p = 10 ** (Math.floor(Math.log10(x)) - 1);
  return Math.round(x / p) * p;
}

export const PARTS = [];
for (const c of CATS) for (let t = 0; t < 8; t++) {
  PARTS.push({ id: c.k + t, cat: c.k, t, name: NAMES[c.k][t], price: nice(c.base * 3.3 ** t), power: Math.round(c.pw * c.g ** t) });
}
export const PART = Object.fromEntries(PARTS.map(p => [p.id, p]));

// Jeder neue Schreibtisch kommt mit diesem PC
export const STARTER = { gpu: 'gpu0', cpu: 'cpu0', ram: 'ram0', ssd: 'ssd0', case: 'case0' };

export const DESK_PRICE = [0, 250, 1500, 8000, 40000, 200000, 1000000, 5000000];

// Mitarbeiter: einer pro Schreibtisch. Sein PC verdient mehr, und zwar auch, wenn du nicht da bist.
export const TEAM_X = 1.5;
export const TEAM_PRICE = [1500, 3000, 9000, 40000, 180000, 900000, 5e6, 2.5e7];
export const TEAM = [
  { n: 'Tim',   s: 'Kaffee? Nein danke, ich habe RGB.',  o: { skin: '#f5c9a0', shirt: '#38c6b4', shirt2: '#2aa899', hoodie: true, pants: '#2b3346', hair: '#e0a53a', hairStyle: 'fluffy', headset: true, glow: '#8dff7a', eye: '#2f9b5a', shoes: '#ffffff', sole: '#38c6b4' } },
  { n: 'Aylin', s: 'Ich finde jeden Fehler!',            o: { skin: '#e8b48a', shirt: '#ff8a3d', pants: '#3a4660', hair: '#2a1a10', hairStyle: 'long', eye: '#6b3d1f', lashes: true, shoes: '#ffffff', sole: '#ff8a3d' } },
  { n: 'Noah',  s: 'Noch ein Level, dann Pause.',        o: { skin: '#8d5a3b', shirt: '#7a5cff', shirt2: '#6246e2', hoodie: true, pants: '#26324f', hair: '#1b1f27', hairStyle: 'spiky', headset: true, glow: '#c06bff', eye: '#5a3a1f', shoes: '#ffd84a' } },
  { n: 'Emma',  s: 'Meine Tastatur glüht!',              o: { skin: '#ffe0c7', shirt: '#ff5a8a', pants: '#7a5cff', hair: '#c4562b', hairStyle: 'buns', tie: '#5ff6ff', eye: '#3a7bff', lashes: true, shoes: '#ffffff', sole: '#ff5a8a' } },
  { n: 'Luca',  s: 'Ich habe alles im Griff.',           o: { skin: '#f2c49b', shirt: '#ffd23f', pants: '#2a2f3a', cap: '#ef4b4b', capBack: true, hairStyle: 'none', hair: '#4a2a12', eye: '#2f9b5a', shoes: '#ef4b4b' } },
  { n: 'Hana',  s: 'Pssst, ich rechne gerade.',          o: { skin: '#ffe6d2', shirt: '#ffffff', shirt2: '#c9f0ff', hood: '#9ad7ff', hoodie: true, pants: '#26324f', hair: '#16171c', hairStyle: 'pony', tie: '#9ad7ff', headset: true, glow: '#5ff6ff', eye: '#8a4b1f', lashes: true, shoes: '#9ad7ff' } },
  { n: 'Paul',  s: 'Wer hat meinen Keks gegessen?',      o: { skin: '#ffd9b8', shirt: '#5b8f3f', jacket: '#3a4466', pants: '#6b4a2f', hair: '#8a5a36', hairStyle: 'fluffy', brows: true, eye: '#3a7bff', shoes: '#4a3a2c', sole: '#e9e4da' } },
  { n: 'Zoe',   s: 'Quanten? Meine leichteste Übung.',   o: { skin: '#a86f48', shirt: '#22283c', jacket: '#ff4fd8', logo: '#5ff6ff', pants: '#141824', hair: '#5ff6ff', hairStyle: 'spiky', glasses: 'visor', glow: '#5ff6ff', eye: '#3fd0ff', shoes: '#ff4fd8' } }
];

export const UPGRADES = [
  { id: 'rgb',  n: 'RGB-Licht',     d: 'Alle PCs verdienen x1,25', mult: 1.25, price: 1000,    req: 2 },
  { id: 'ac',   n: 'Klimaanlage',   d: 'Alle PCs verdienen x1,5',  mult: 1.5,  price: 12000,   req: 3 },
  { id: 'neon', n: 'Leuchtschild',  d: 'Alle PCs verdienen x2',    mult: 2,    price: 150000,  req: 5 },
  { id: 'gold', n: 'Gold-Studio',   d: 'Alle PCs verdienen x3',    mult: 3,    price: 3000000, req: 7 },
  { id: 'server', n: 'Server-Turm', d: 'Alle PCs verdienen x4',    mult: 4,    price: 5e7,     req: 8, all: true },
  { id: 'rocket', n: 'PC-Rakete',   d: 'Alle PCs verdienen x10',   mult: 10,   price: 2e9,     req: 8, all: true }
];

// Meister-Stufen: für PCs, die schon komplett aus Quanten-Teilen bestehen (ohne Obergrenze)
export const MASTER = 0.2;   // +20 % für diesen PC pro Stufe
export const masterPrice = lvl => nice(4e8 * 1.5 ** lvl);

// Tagesaufgaben: jeden Tag drei davon
export const DAILY = [
  { k: 'orders',  n: 'Erfüll 2 Kundenaufträge',        m: 2,   q: 6 },
  { k: 'parcels', n: 'Fang 2 Pakete',                  m: 2,   q: 4 },
  { k: 'bought',  n: 'Kauf 5 Teile bei Kai',           m: 5,   q: 0 },
  { k: 'built',   n: 'Bau 5 Teile in deine PCs ein',   m: 5,   q: 0 },
  { k: 'jumps',   n: 'Spring 25 Mal',                  m: 25,  q: 0 },
  { k: 'meters',  n: 'Lauf 400 Meter',                 m: 400, q: 0 },
  { k: 'splash',  n: 'Spring in den Brunnen',          m: 1,   q: 0 },
  { k: 'talk',    n: 'Besuch Kai in seinem Laden',     m: 1,   q: 0 }
];

// Kunden am Auftrags-Stand
export const CUSTOMERS = [
  { n: 'Mia',   s: 'Ich will flüssig zocken!',            o: { skin: '#ffd9b8', shirt: '#38c6b4', shirt2: '#2aa899', hoodie: true, pants: '#2b3346', hair: '#c4562b', hairStyle: 'buns', tie: '#ffd84a', eye: '#2f9b5a', lashes: true, shoes: '#ffffff', sole: '#38c6b4' } },
  { n: 'Ben',   s: 'Mein alter PC ist kaputt.',           o: { skin: '#a86f48', shirt: '#ffd23f', pants: '#3a4660', hair: '#1b1f27', hairStyle: 'spiky', eye: '#5a3a1f', brows: true, shoes: '#ff5a8a' } },
  { n: 'Lena',  s: 'Ich schneide Videos und brauche Power.', o: { skin: '#f2c49b', shirt: '#7a5cff', jacket: '#ff8fc0', pants: '#26324f', hair: '#3a2416', hairStyle: 'long', eye: '#4a7bff', lashes: true, shoes: '#ffffff', sole: '#ff8fc0' } },
  { n: 'Opa Karl', s: 'Damit ich mit den Enkeln spielen kann!', o: { skin: '#ffe0c7', shirt: '#5b8f3f', pants: '#6b4a2f', hair: '#e9ecf2', hairStyle: 'fluffy', brows: true, eye: '#3a7bff', shoes: '#4a3a2c', sole: '#e9e4da' } },
  { n: 'Yuki',  s: 'Heute Abend ist Turnier!',            o: { skin: '#ffe6d2', shirt: '#22283c', shirt2: '#e8404f', hood: '#e8404f', hoodie: true, pants: '#141824', hair: '#16171c', hairStyle: 'pony', tie: '#e8404f', headset: true, glow: '#ff5a8a', eye: '#8a4b1f', lashes: true, shoes: '#e8404f' } }
];

export const RANKS = [
  [0, 'Bastler'], [1e3, 'Schrauber'], [1e4, 'Techniker'], [1e5, 'PC-Profi'],
  [1e6, 'Tech-Boss'], [1e7, 'PC-Magnat'], [1e8, 'PC-Imperator']
];

const SUF = ['', ' Tsd.', ' Mio.', ' Mrd.', ' Bio.', ' Brd.', ' Trio.', ' Trd.', ' Quad.', ' Qrd.', ' Quin.'];
export function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1000) return (n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n)).toString().replace('.', ',');
  let e = Math.min(Math.floor(Math.log10(n) / 3 + 1e-9), SUF.length - 1), v = n / 10 ** (e * 3);
  if (v >= 999.5 && e < SUF.length - 1) { e++; v /= 1000; }   // nicht „1000 Tsd.“, sondern „1,0 Mio.“
  return v.toFixed(v >= 99.95 ? 0 : 1).replace('.', ',') + SUF[e];
}
export const eur = n => fmt(n) + ' €';
