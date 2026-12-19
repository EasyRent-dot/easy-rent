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

export const UPGRADES = [
  { id: 'rgb',  n: 'RGB-Licht',     d: 'Alle PCs verdienen x1,25', mult: 1.25, price: 1000,    req: 2 },
  { id: 'ac',   n: 'Klimaanlage',   d: 'Alle PCs verdienen x1,5',  mult: 1.5,  price: 12000,   req: 3 },
  { id: 'neon', n: 'Leuchtschild',  d: 'Alle PCs verdienen x2',    mult: 2,    price: 150000,  req: 5 },
  { id: 'gold', n: 'Gold-Studio',   d: 'Alle PCs verdienen x3',    mult: 3,    price: 3000000, req: 7 }
];

export const RANKS = [
  [0, 'Bastler'], [1e3, 'Schrauber'], [1e4, 'Techniker'], [1e5, 'PC-Profi'],
  [1e6, 'Tech-Boss'], [1e7, 'PC-Magnat'], [1e8, 'PC-Imperator']
];

const SUF = ['', ' Tsd.', ' Mio.', ' Mrd.', ' Bio.', ' Brd.', ' Trio.'];
export function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1000) return (n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n)).toString().replace('.', ',');
  const e = Math.min(Math.floor(Math.log10(n) / 3), SUF.length - 1);
  return (n / 10 ** (e * 3)).toFixed(e > 0 && n / 10 ** (e * 3) >= 100 ? 0 : 1).replace('.', ',') + SUF[e];
}
export const eur = n => fmt(n) + ' €';
