/* PC Imperium – Spieldaten: Teile, Preise, Aufträge, Ausbau-Felder */

const RARITY = [
  { n: 'Gewöhnlich', c: '#a7b0bf' },
  { n: 'Solide',     c: '#59d45a' },
  { n: 'Selten',     c: '#2f9bff' },
  { n: 'Episch',     c: '#b45cff' },
  { n: 'Legendär',   c: '#ffb020' },
  { n: 'Mythisch',   c: '#ff4d6d' },
  { n: 'Titan',      c: '#ff7a1a' },
  { n: 'Quanten',    c: '#5ff2ff' }
];

const CATS = [
  { k: 'case', n: 'Gehäuse',         need: true,  base: 20 },
  { k: 'mb',   n: 'Mainboard',       need: true,  base: 30 },
  { k: 'cpu',  n: 'Prozessor',       need: true,  base: 40 },
  { k: 'ram',  n: 'Arbeitsspeicher', need: true,  base: 15 },
  { k: 'gpu',  n: 'Grafikkarte',     need: false, base: 60 },
  { k: 'ssd',  n: 'Speicher',        need: true,  base: 15 },
  { k: 'psu',  n: 'Netzteil',        need: true,  base: 20 },
  { k: 'cool', n: 'Kühlung',         need: true,  base: 10 }
];
const CAT = Object.fromEntries(CATS.map(c => [c.k, c]));

const PART_NAMES = {
  case: ['Standard-Gehäuse', 'Midi-Tower', 'Airflow-Tower', 'Glas-Tower RGB', 'Big-Tower Pro', 'Showcase-Tower', 'Titan-Tower', 'Quanten-Gehäuse'],
  mb:   ['Basis-Mainboard', 'Office-Board', 'Gaming-Board', 'Pro-Board', 'Extreme-Board', 'Elite-Board', 'Titan-Board', 'Quanten-Board'],
  cpu:  ['Dual-Core 2,4 GHz', 'Quad-Core 3,2 GHz', '6-Kern 3,8 GHz', '8-Kern 4,4 GHz', '12-Kern 5,0 GHz', '16-Kern 5,6 GHz', '32-Kern Titan', 'Quanten-Prozessor'],
  ram:  ['RAM 4 GB', 'RAM 8 GB', 'RAM 16 GB', 'RAM 32 GB RGB', 'RAM 64 GB RGB', 'RAM 128 GB', 'RAM 256 GB', 'Quanten-RAM 1 TB'],
  gpu:  ['Einsteiger-Karte 2 GB', 'Gaming-Karte 4 GB', 'Gaming-Karte 8 GB', 'Turbo-Karte 12 GB', 'Ultra-Karte 16 GB', 'Ultra-Karte 24 GB', 'Titan-Karte 48 GB', 'Quanten-Grafikkarte'],
  ssd:  ['Festplatte 500 GB', 'SSD 500 GB', 'SSD 1 TB', 'NVMe 2 TB', 'NVMe 4 TB', 'NVMe 8 TB', 'NVMe 16 TB', 'Quanten-Speicher'],
  psu:  ['Netzteil 300 W', 'Netzteil 400 W', 'Netzteil 550 W', 'Netzteil 750 W', 'Netzteil 1000 W', 'Netzteil 1300 W', 'Netzteil 1600 W', 'Fusions-Netzteil 3000 W'],
  cool: ['Standard-Lüfter', 'Turm-Kühler', 'Doppel-Turm-Kühler', 'Wasserkühlung 240', 'Wasserkühlung 360', 'Custom-Wasserkreislauf', 'Stickstoff-Kühlung', 'Quanten-Kühlung']
};

const PSU_W  = [300, 400, 550, 750, 1000, 1300, 1600, 3000];
const COOL_C = [90, 140, 200, 280, 400, 560, 800, 1200];

function nice(x) {
  if (x < 100) return Math.round(x);
  const p = 10 ** (Math.floor(Math.log10(x)) - 1);
  return Math.round(x / p) * p;
}

const PARTS = [];
for (const c of CATS) {
  for (let t = 0; t < 8; t++) {
    const p = { id: c.k + t, cat: c.k, t, name: PART_NAMES[c.k][t], price: nice(c.base * 3.4 ** t), score: 0, watt: 0 };
    if (c.k === 'cpu') { p.score = Math.round(10 * 2.6 ** t); p.watt = Math.round(50 * 1.3 ** t); }
    if (c.k === 'gpu') { p.score = Math.round(12 * 2.75 ** t); p.watt = Math.round(80 * 1.4 ** t); }
    if (c.k === 'ram') { p.score = Math.round(4 * 2.5 ** t); p.watt = 5; }
    if (c.k === 'ssd') { p.score = Math.round(3 * 2.4 ** t); p.watt = 5; }
    if (c.k === 'mb')  { p.watt = 25; }
    if (c.k === 'cool'){ p.watt = 5; p.cool = COOL_C[t]; }
    if (c.k === 'psu') { p.cap = PSU_W[t]; }
    PARTS.push(p);
  }
}
const PART = Object.fromEntries(PARTS.map(p => [p.id, p]));

/* Kurzer Text, was ein Teil kann */
function partStats(p) {
  switch (p.cat) {
    case 'cpu': case 'gpu': return `Leistung +${p.score} · ${p.watt} W`;
    case 'ram': case 'ssd': return `Leistung +${p.score}`;
    case 'mb':   return `Für Teile bis Stufe ${p.t + 2}`;
    case 'psu':  return `Liefert ${p.cap} W`;
    case 'cool': return `Kühlt ${p.cool} Hitze`;
    case 'case': return p.t >= 3 ? `Glasfenster · Kühlung +${p.t * 8} %` : `Kühlung +${p.t * 8} %`;
  }
  return '';
}

/* PC bewerten: Leistung, Strom, Hitze, was fehlt */
function evalPC(parts, coolBonus) {
  const P = k => parts[k] ? PART[parts[k]] : null;
  const missing = CATS.filter(c => c.need && !parts[c.k]).map(c => c.n);
  const problems = [];
  const mb = P('mb');
  if (mb) for (const k of ['cpu', 'ram', 'gpu']) {
    const p = P(k);
    if (p && p.t > mb.t + 1) problems.push(`Mainboard zu schwach für ${CAT[k].n}`);
  }
  let watt = 0, score = 0, value = 0;
  for (const k in parts) { const p = PART[parts[k]]; if (!p) continue; watt += p.watt; score += p.score; value += p.price; }
  const psu = P('psu'), cap = psu ? psu.cap : 0;
  if (psu && watt > cap) problems.push('Netzteil zu schwach');
  const cpu = P('cpu'), gpu = P('gpu'), cool = P('cool'), cs = P('case');
  const heat = (cpu ? cpu.watt : 0) + (gpu ? gpu.watt * 0.5 : 0);
  const coolCap = cool ? Math.round(cool.cool * (1 + (cs ? cs.t * 0.08 : 0)) * coolBonus) : 0;
  const hot = cool && heat > coolCap;
  if (hot) score *= 0.5;
  const ok = missing.length === 0 && problems.length === 0;
  const empty = Object.keys(parts).length === 0;
  return { ok, empty, missing, problems, hot, watt, cap, heat: Math.round(heat), coolCap, score: Math.round(score), value: Math.round(value * 1.25), hasGpu: !!gpu };
}

/* Schreibtische: Preis für Nr. 1..8 */
const DESK_PRICE = [0, 300, 1500, 8000, 40000, 200000, 1000000, 5000000];

/* Ausbau-Felder im Studio */
const UPGRADES = [
  { id: 'rgb',   n: 'RGB-Beleuchtung', d: 'Einnahmen x1,25',          price: 1500,    req: 2, mult: 1.25 },
  { id: 'ac',    n: 'Klimaanlage',      d: 'Alle PCs +30 % Kühlung',  price: 4000,    req: 2 },
  { id: 'auto',  n: 'Auto-Sammler',     d: 'Geld kommt sofort zu dir', price: 12000,  req: 3 },
  { id: 'fiber', n: 'Glasfaser',        d: 'Einnahmen x1,5',           price: 25000,   req: 3, mult: 1.5 },
  { id: 'solar', n: 'Solardach',        d: 'Einnahmen x1,5',           price: 150000,  req: 5, mult: 1.5 },
  { id: 'neon',  n: 'Leuchtreklame',    d: 'Einnahmen x2',             price: 1000000, req: 6, mult: 2 }
];

const RANKS = [
  [0, 'Bastler'], [1e3, 'Schrauber'], [1e4, 'Techniker'], [1e5, 'PC-Profi'],
  [1e6, 'Tech-Unternehmer'], [1e7, 'PC-Magnat'], [1e8, 'PC-Imperator']
];

const CUSTOMERS = ['Lisa', 'Ben', 'Mia', 'Jonas', 'Emma', 'Paul', 'Lea', 'Finn', 'Sophie', 'Noah', 'Hanna', 'Elias', 'Lina', 'Luca', 'Ida', 'Tom'];

function pcKind(score, gpu) {
  if (score >= 3000) return gpu ? 'KI-Rechner' : 'Server';
  if (score >= 600) return gpu ? 'Profi-Gaming-PC' : 'Workstation';
  if (score >= 120) return gpu ? 'Gaming-PC' : 'Schul-PC';
  return gpu ? 'Einsteiger-Gaming-PC' : 'Büro-PC';
}

/* Auftrag passend zum Können des Spielers */
function makeOrder(best) {
  const base = Math.max(17, best);
  const min = Math.max(15, Math.round(base * (0.55 + Math.random() * 0.75)));
  const gpu = min > 35 && Math.random() < 0.6;
  const t = Math.max(0, Math.log(min / 29) / Math.log(2.6));
  const reward = nice(min * 9 * 1.31 ** t * (1.6 + Math.random() * 0.5) * (gpu ? 1.15 : 1));
  return { who: CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)], kind: pcKind(min, gpu), min, gpu, reward };
}

/* Zahlen auf Deutsch */
const SUF = ['', ' Tsd.', ' Mio.', ' Mrd.', ' Bio.', ' Brd.', ' Trio.'];
function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1000) return (n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n)).toString().replace('.', ',');
  const e = Math.min(Math.floor(Math.log10(n) / 3), SUF.length - 1);
  return (n / 10 ** (e * 3)).toFixed(2).replace('.', ',') + SUF[e];
}
const eur = n => fmt(n) + ' €';
