// Tiefsee Tycoon – Spiellogik ohne Grafik (läuft auch in Node für Tests).
import * as D from './data.js';

export const fresh = () => ({
  v: 1, coins: 0, bay: 0, total: 0, n: 0, stars: 0, pearls: 0,
  st: [{ l: 1, cap: null }], lift: { l: 1, cap: null }, ship: { l: 1, cap: null },
  res: {}, fish: {}, rel: {}, ach: {}, top: 1, box: [], dock: 0, q: 0, qb: {}, boost: 0,
  stats: { work: 0, trip: 0, sold: 0, fish: 0, bub: 0, ups: 0, skill: 0, dive: 0, res: 0, sail: 0, play: 0, relic: 0 },
  day: null, gift: { d: '', n: 0 }, diveAt: 0, best: 0, opts: { snd: 1, mus: 1, amt: 1 }, seen: {}, t: 0
});

export class Game {
  constructor(state, on = () => {}) {
    this.S = state; this.on = on; this.resetRun();
  }
  resetRun() {
    this.box = this.S.st.map((_, i) => this.S.box[i] || 0); // Kisten an den Stationen (bleiben beim Neuladen erhalten)
    this.wk = this.S.st.map(() => []);          // Arbeiter: Fortschritt 0..1, -1 = wartet
    this.dock = this.S.dock || 0;               // Haufen am Schiff
    this.sub = { y: -1, st: 'dock', t: 0, load: 0, k: 0 };
    this.car = [];
    this.recent = 0; this.flow = 0;
  }

  // ---- Werte ----
  R(id) { const r = D.RESEARCH.find(x => x.id === id); let v = (this.S.res[id] || 0) * r.per; D.RELICS.forEach((q, i) => { if (q.r === id) v += this.relLv(i) * q.per; }); return v; }
  relLv(i) { const c = this.S.rel[i] || 0; return D.RELIC_LV.filter(x => c >= x).length; }
  relCount() { return Object.values(this.S.rel).reduce((a, b) => a + b, 0); }
  findRelic(rnd = Math.random) { // seltener doppelt, solange noch welche fehlen
    const miss = D.RELICS.map((_, i) => i).filter(i => !this.S.rel[i]), i = miss.length && rnd() < .5 ? miss[Math.floor(rnd() * miss.length)] : Math.floor(rnd() * D.RELICS.length);
    const b = this.relLv(i); this.S.rel[i] = (this.S.rel[i] || 0) + 1; this.count('relic'); return { i, neu: this.S.rel[i] === 1, up: this.relLv(i) > b };
  }
  // ---- Erfolge ----
  achVal(id) { const S = this.S; return id === 'total' ? S.total : id === 'kinds' ? Object.keys(S.fish).length : id === 'relic' ? this.relCount() : id === 'best' ? S.best : id === 'top' ? S.top : S.stats[id] || 0; }
  achReady(a) { const l = this.S.ach[a.id] || 0; return l < a.t.length && this.achVal(a.id) >= a.t[l]; }
  achClaim(id) { const a = D.ACH.find(x => x.id === id); if (!a || !this.achReady(a)) return 0; const l = this.S.ach[id] || 0, p = D.ACH_P[l]; this.S.ach[id] = l + 1; this.S.pearls += p; this.on('ach', a, l + 1); return p; }
  achBonus() { return Object.values(this.S.ach).reduce((a, b) => a + b, 0) * D.ACH_BONUS; }
  slot(k) { return k === 'lift' ? this.S.lift : k === 'ship' ? this.S.ship : this.S.st[k]; }
  skill(k, typ) { const c = this.slot(k).cap; return c && c.s === typ && c.on > 0 ? D.CAP_POW[c.r] : 1; }
  mile(l) { let m = 1; for (const x of D.X2) if (l >= x) m *= 2; return m; }
  workers(i) { const l = this.S.st[i].l; return 1 + D.WORKERS.filter(x => l >= x).length; }
  carriers() { return 1 + D.CARRIERS.filter(x => this.S.ship.l >= x).length; }
  load(i, l = this.S.st[i].l) { return D.STATIONS[i].load * l * this.mile(l) * (1 + this.R('schere')) * this.skill(i, 'last'); }
  tWork(i) { return D.T_WORK / (1 + this.R('flosse')) / this.skill(i, 'tempo'); }
  liftCap(l = this.S.lift.l) { return D.LIFT.cap * Math.pow(D.LIFT.up, l - 1) * (1 + this.R('bauch')) * this.skill('lift', 'last'); }
  liftSpeed() { return (1 + Math.min(2, Math.floor(this.S.lift.l / 10) * .1)) * (1 + this.R('prop')) * this.skill('lift', 'tempo'); }
  tripTime(n = this.S.st.length) { return ((n + 1) * D.T_FLOOR * 1.6 + n * D.T_LOAD + D.T_DOCK) / this.liftSpeed(); }
  shipCap(l = this.S.ship.l) { return D.SHIP.cap * Math.pow(D.SHIP.up, l - 1) * (1 + this.R('kran')) * this.skill('ship', 'last'); }
  tCarry() { return D.T_CARRY / this.skill('ship', 'tempo'); }
  fishLv(i) { const c = this.S.fish[i] || 0; return D.FISH_LV.filter(x => c >= x).length; }
  fishBonus() { return D.FISH.reduce((a, f, i) => a + this.fishLv(i) * D.RAR[f.r].bonus, 0); }
  value() { // Münzen pro Schatz-Einheit
    return (1 + this.S.stars * this.starPer()) * (1 + this.fishBonus()) * (1 + this.achBonus()) * (1 + this.R('handel')) * (this.S.boost > 0 ? 2 : 1);
  }
  starPer() { return .25 + this.R('stern'); }
  stRate(i) { return this.workers(i) * this.load(i) / this.tWork(i); }
  liftRate() { return this.liftCap() / this.tripTime(); }
  shipRate() { return this.carriers() * this.shipCap() / this.tCarry(); }
  mineRate(auto) { return this.S.st.reduce((a, s, i) => a + (!auto || s.cap ? this.stRate(i) : 0), 0); }
  rate(auto = true) {
    if (auto && (!this.S.lift.cap || !this.S.ship.cap)) return 0;
    return Math.min(this.mineRate(auto), this.liftRate(), this.shipRate()) * this.value();
  }
  // Was bremst gerade?
  neck() {
    const m = this.mineRate(true), l = this.liftRate(), s = this.shipRate();
    if (!this.S.lift.cap || !this.S.ship.cap || !m) return null;
    return l < m * .97 && l <= s ? 'lift' : s < m * .97 && s < l ? 'ship' : 'mine';
  }

  // ---- Kosten ----
  base(k) { return k === 'lift' ? [D.LIFT.cost, D.LIFT.grow] : k === 'ship' ? [D.SHIP.cost, D.SHIP.grow] : [D.STATIONS[k].cost, D.GROW]; }
  cost(k, n = 1) {
    const [c, g] = this.base(k), l = this.slot(k).l;
    return c * Math.pow(g, l - 1) * (Math.pow(g, n) - 1) / (g - 1) * (1 - this.R('spar')) / this.skill(k, 'rabatt');
  }
  maxBuy(k) {
    const [c, g] = this.base(k), l = this.slot(k).l, u = c * Math.pow(g, l - 1) * (1 - this.R('spar')) / this.skill(k, 'rabatt');
    let n = Math.max(0, Math.floor(Math.log(this.S.coins * (g - 1) / u + 1) / Math.log(g) + 1e-9));
    while (n > 1 && this.cost(k, n) > this.S.coins) n--;   // Rundungsfehler bei sehr großen Zahlen
    return n;
  }
  amount(k) { // eingestellte Menge: 1, 10, 'next' (bis zum Meilenstein), 'max'
    const a = this.S.opts.amt, l = this.slot(k).l;
    if (a === 'max') return Math.max(1, this.maxBuy(k));
    if (a === 'next') return (this.nextMile(k) || l + 10) - l;
    return a;
  }
  miles(k) {
    return k === 'lift' ? Array.from({ length: 20 }, (_, i) => (i + 1) * 10)
      : k === 'ship' ? D.CARRIERS : [...D.WORKERS, ...D.X2].sort((a, b) => a - b);
  }
  nextMile(k) { const l = this.slot(k).l; return this.miles(k).find(x => x > l) || 0; }
  prevMile(k) { const l = this.slot(k).l; return this.miles(k).filter(x => x <= l).pop() || 1; }
  hireCost(k) { return k === 'lift' ? D.LIFT.hire : k === 'ship' ? D.SHIP.hire : D.STATIONS[k].hire; }

  // ---- Aktionen ----
  pay(c) { if (!(this.S.coins >= c)) return false; this.S.coins -= c; return true; }
  upgrade(k, n = this.amount(k)) {
    if (!this.pay(this.cost(k, n))) return false;
    const s = this.slot(k), m = this.nextMile(k);
    s.l += n; this.count('ups', n); if (typeof k === 'number') this.S.top = Math.max(this.S.top, s.l);
    this.on('up', k, m && s.l >= m ? m : 0);
    return true;
  }
  canOpen() { return this.S.st.length < D.bayStations(this.S.n); }
  open() {
    const i = this.S.st.length;
    if (!this.canOpen() || !this.pay(D.STATIONS[i].open)) return false;
    this.S.st.push({ l: 1, cap: null }); this.box.push(0); this.wk.push([]);
    this.on('open', i); return true;
  }
  roll(rnd = Math.random) {
    let x = rnd() * D.CAP_W.reduce((a, b) => a + b, 0), r = 0;
    while (r < 3 && (x -= D.CAP_W[r]) > 0) r++;
    return { s: ['tempo', 'last', 'rabatt'][Math.floor(rnd() * 3)], r, f: Math.floor(rnd() * D.CAP_NAMES.length), on: 0, cd: 0 };
  }
  hire(k) {
    const s = this.slot(k);
    if (s.cap || !this.pay(this.hireCost(k))) return false;
    s.cap = this.roll();
    if (s.cap.s === 'rabatt' && this.S.stats.skill < 1) s.cap.s = 'tempo'; // die ersten sind leicht zu verstehen
    this.on('hire', k); return true;
  }
  reroll(k) {
    const s = this.slot(k);
    if (!s.cap || this.S.pearls < D.REROLL) return false;
    this.S.pearls -= D.REROLL;
    const old = s.cap; let c;
    do c = this.roll(); while (c.s === old.s && c.r === old.r && c.f === old.f);
    if (c.r < old.r && Math.random() < .5) c.r = old.r;   // etwas Glück gegen Frust
    c.cd = old.cd; s.cap = c; this.on('hire', k); return true;
  }
  use(k) {
    const c = this.slot(k).cap;
    if (!c || c.cd > 0 || c.on > 0) return false;
    c.on = D.SKILL_T * (1 + this.R('schule')); this.count('skill'); this.on('skill', k); return true;
  }
  research(id) {
    const r = D.RESEARCH.find(x => x.id === id), l = this.S.res[id] || 0, c = D.resCost(r, l);
    if (l >= r.max || this.S.pearls < c) return false;
    this.S.pearls -= c; this.S.res[id] = l + 1; this.count('res'); this.on('res', id); return true;
  }
  catchFish(i) {
    const b = this.fishLv(i), neu = !this.S.fish[i];
    this.S.fish[i] = (this.S.fish[i] || 0) + 1; this.count('fish');
    const up = this.fishLv(i) > b, p = neu ? D.RAR[D.FISH[i].r].pearls : up ? Math.ceil(D.RAR[D.FISH[i].r].pearls / 2) : 0;
    this.S.pearls += p; return { neu, up, p };
  }
  earn(c) { this.S.coins += c; this.S.bay += c; this.S.total += c; }
  count(k, n = 1) {
    this.S.stats[k] += n; this.S.qb[k] = (this.S.qb[k] || 0) + n;
    if (this.S.day) this.S.day.c[k] = (this.S.day.c[k] || 0) + n;
  }
  // Tippen, solange noch kein Kapitän da ist
  tap(k) {
    if (k === 'lift') { if (this.sub.st === 'dock' && !(this.sub.load > 0)) { this.sub.go = 1; return true } return false }
    if (k === 'ship') { this.carGo = (this.carGo || 0); if (this.dock > 0 && !this.S.ship.cap) { this.carGo = this.carriers(); return true } return false }
    const w = this.wk[k]; let any = false;
    for (const x of w) if (x.t < 0) { x.t = 0; any = true; }
    return any;
  }

  // ---- Reise in die nächste Bucht ----
  starsFor(b = this.S.bay) { const g = D.bayGoal(this.S.n); return b < g ? 0 : 6 + 6 * this.S.n + Math.floor(5 * Math.log10(b / g)); }
  sail() {
    const s = this.starsFor(); if (!s) return false;
    const S = this.S;
    S.stars += s; S.n++; S.pearls += 10 + 5 * S.n; S.bay = 0; S.box = []; S.dock = 0; S.st = [{ l: 1, cap: null }]; S.lift = { l: 1, cap: null }; S.ship = { l: 1, cap: null };
    S.coins = S.res.start ? 60 * Math.pow(12, S.res.start) : 0;
    this.count('sail'); this.resetRun(); this.on('sail', s); return s;
  }

  // ---- Ziele ----
  quest() {
    const q = D.QUESTS[this.S.q];
    if (q) return q;
    const e = this.S.q - D.QUESTS.length, c = Math.floor(e / 4);
    return [{ t: 'fish', n: 10 + c * 2, rel: 1, p: 6 }, { t: 'ups', n: 150 + c * 25, rel: 1, p: 6 }, { t: 'bub', n: 5 + c, rel: 1, p: 6 }, { t: 'skill', n: 10 + c * 2, rel: 1, p: 6 }][e % 4];
  }
  questNow(q = this.quest()) {
    const S = this.S;
    switch (q.t) {
      case 'lvl': return [S.st[q.i] ? S.st[q.i].l : 0, q.n];
      case 'open': return [S.st.length > q.i ? 1 : 0, 1];
      case 'cap': return [this.slot(q.i) && this.slot(q.i).cap ? 1 : 0, 1];
      case 'lift': case 'ship': return [S[q.t].l, q.n];
      case 'kinds': return [Object.keys(S.fish).length, q.n];
      case 'relic': return [this.relCount(), q.n];
      default: return [q.rel ? S.qb[q.t] || 0 : S.stats[q.t], q.n];
    }
  }
  questDone() { const [a, b] = this.questNow(); return a >= b; }
  claim() {
    if (!this.questDone()) return 0;
    const p = this.quest().p; this.S.pearls += p; this.S.q++; this.S.qb = {}; this.on('quest', p); return p;
  }

  // ---- Ablauf ----
  step(dt) {
    const S = this.S; S.stats.play += dt; if (S.boost > 0) S.boost = Math.max(0, S.boost - dt);
    const cdK = 1 + this.S.res.schule * .1 || 1;
    for (const k of [...S.st.keys(), 'lift', 'ship']) {
      const c = this.slot(k).cap; if (!c) continue;
      if (c.on > 0) { c.on -= dt; if (c.on <= 0) { c.on = 0; c.cd = D.SKILL_CD / cdK; } }
      else if (c.cd > 0) c.cd = Math.max(0, c.cd - dt);
      else if (S.res.auto && c.s !== 'rabatt') this.use(k);
    }
    // Arbeiter
    for (let i = 0; i < S.st.length; i++) {
      const w = this.wk[i], n = this.workers(i), auto = !!S.st[i].cap, T = this.tWork(i);
      while (w.length < n) w.push({ t: auto ? -w.length * .22 - .001 : -1 });
      for (const x of w) {
        if (x.t < 0) { if (!auto) continue; if (x.t === -1) x.t = 0; }
        x.t += dt / T; if (x.t < 0) continue;
        if (x.t >= 1) {
          const g = Math.floor(x.t); this.box[i] += this.load(i) * g; this.count('work', g);
          x.t = auto ? x.t - g : -1; this.on('drop', i);
        }
      }
    }
    this.stepSub(dt);
    // Pelikane
    const n = this.carriers(), auto = !!S.ship.cap, T = this.tCarry();
    while (this.car.length < n) this.car.push({ t: -1, load: 0, w: this.car.length * T * .2 });
    for (const c of this.car) {
      if (c.w > 0) { c.w -= dt; continue; }
      if (c.t < 0) {
        if (this.dock > 0 && (auto || this.carGo > 0)) { if (!auto) this.carGo--; c.load = Math.min(this.dock, this.shipCap()); this.dock -= c.load; if (this.dock < 1e-6) this.dock = 0; c.t = 0; }
        else { this.carGo = this.dock > 0 ? this.carGo : 0; continue; }
      }
      const b = c.t; c.t += dt / T;
      if (b < .5 && c.t >= .5) { const v = c.load * this.value(); c.load = 0; this.earn(v); this.recent += v; this.count('sold'); this.on('sold', v); }
      if (c.t >= 1) c.t = -1;
    }
    const a = 1 - Math.exp(-dt / 12); this.flow += (this.recent / dt - this.flow) * a; this.recent = 0;
  }
  stepSub(dt) {
    const b = this.sub, S = this.S, v = this.liftSpeed(), cap = this.liftCap();
    let left = dt, guard = 60;
    while (left > 1e-9 && guard--) {
      if (b.st === 'dock') {
        if (b.load > 0) { // ausladen
          const d = Math.min(left, b.t); b.t -= d; left -= d;
          if (b.t <= 1e-9) { this.dock += b.load; b.load = 0; this.count('trip'); this.on('dock'); }
        } else if ((S.lift.cap && this.box.some(x => x > 0)) || b.go) { b.go = 0; b.st = 'down'; b.k = 0; }
        else return;
      } else if (b.st === 'down') {
        const d = Math.min(left * v / D.T_FLOOR, b.k - b.y); b.y += d; left -= d * D.T_FLOOR / v;
        if (b.k - b.y < 1e-6) { b.y = b.k; b.st = 'load'; b.t = this.box[b.k] > 0 ? D.T_LOAD / v : 0; }
      } else if (b.st === 'load') {
        const d = Math.min(left, b.t); b.t -= d; left -= d;
        if (b.t <= 1e-9) {
          const x = Math.min(this.box[b.k], cap - b.load);
          if (x > 0) { this.box[b.k] -= x; if (this.box[b.k] < 1e-6) this.box[b.k] = 0; b.load += x; this.on('load', b.k); }
          if (b.k + 1 < S.st.length && b.load < cap * .9999) { b.k++; b.st = 'down'; } else b.st = 'up';
        }
      } else {
        const sp = v / D.T_FLOOR / .6, d = Math.min(left * sp, b.y + 1); b.y -= d; left -= d / sp;
        if (b.y <= -1 + 1e-6) { b.y = -1; b.st = 'dock'; b.t = D.T_DOCK / v; }
      }
    }
  }
  // Verdienst, während das Spiel zu war
  offline(sec) {
    const max = (4 + this.R('nacht')) * 3600, t = Math.min(sec, max);
    const boost = Math.min(this.S.boost, t); // Restlicher Bonus zählt mit
    const b0 = this.S.boost; this.S.boost = 0;
    for (const k of [...this.S.st.keys(), 'lift', 'ship']) { const c = this.slot(k).cap; if (c) { if (c.on > 0) { c.on = 0; c.cd = D.SKILL_CD; } c.cd = Math.max(0, c.cd - sec); } }
    const c = this.rate(true) * (t + boost) * .6;
    this.S.boost = Math.max(0, b0 - sec); return { c, t, max };
  }
}

// Spielstand prüfen: nur Bekanntes übernehmen
export function clean(o) {
  const f = fresh(); if (!o || typeof o !== 'object' || !Array.isArray(o.st) || !o.st.length) return null;
  const num = (v, m = 1e290) => typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(v, m) : 0, int = (v, m) => Math.floor(num(v, m));
  const cap = c => c && D.SKILLS[c.s] ? { s: c.s, r: int(c.r, 3), f: int(c.f, D.CAP_NAMES.length - 1), on: num(c.on, 200), cd: num(c.cd, 600) } : null;
  const slot = s => ({ l: Math.max(1, int(s && s.l, 3000)), cap: cap(s && s.cap) });
  for (const k of ['coins', 'bay', 'total', 't', 'diveAt', 'best']) f[k] = num(o[k]);
  f.boost = num(o.boost, 3600);
  for (const k of ['n', 'stars', 'pearls', 'q']) f[k] = int(o[k], 1e9);
  f.n = Math.min(f.n, 60);
  f.st = o.st.slice(0, D.bayStations(f.n)).map(slot); f.lift = slot(o.lift); f.ship = slot(o.ship);
  for (const r of D.RESEARCH) { const l = int(o.res && o.res[r.id], r.max); if (l) f.res[r.id] = l; }
  D.FISH.forEach((_, i) => { const c = int(o.fish && o.fish[i], 1e6); if (c) f.fish[i] = c; });
  D.RELICS.forEach((_, i) => { const c = int(o.rel && o.rel[i], 1e6); if (c) f.rel[i] = c; });
  for (const a of D.ACH) { const l = int(o.ach && o.ach[a.id], a.t.length); if (l) f.ach[a.id] = l; }
  f.top = Math.max(1, int(o.top, 3000), ...f.st.map(s => s.l)); f.box = f.st.map((_, i) => num(o.box && o.box[i])); f.dock = num(o.dock);
  for (const k in f.stats) { f.stats[k] = num(o.stats && o.stats[k], 1e15); const q = num(o.qb && o.qb[k], 1e15); if (q) f.qb[k] = q; }
  const day = v => /^\d{4}-\d\d-\d\d$/.test(v) ? v : '';
  if (o.gift) f.gift = { d: day(o.gift.d), n: int(o.gift.n, 1e6) };
  if (o.day && day(o.day.d) && Array.isArray(o.day.t)) {
    f.day = { d: o.day.d, t: o.day.t.slice(0, 3).map(x => int(x, D.DAILY.length - 1)), c: {}, got: [0, 1, 2].map(i => o.day.got && o.day.got[i] ? 1 : 0) };
    for (const x of D.DAILY) f.day.c[x.k] = num(o.day.c && o.day.c[x.k], 1e9);
  }
  if (o.opts) f.opts = { snd: +!!o.opts.snd, mus: +!!o.opts.mus, amt: [1, 10, 'next', 'max'].includes(o.opts.amt) ? o.opts.amt : 1 };
  if (o.seen) for (const k of ['hold', 'neck', 'skill']) if (o.seen[k]) f.seen[k] = 1;
  return f;
}
const sum = t => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h.toString(36); };
export const pack = S => { const t = btoa(JSON.stringify(S)); return `TST1-${t}-${sum(t)}`; };
export function unpack(code) {
  const m = /^TST1-([A-Za-z0-9+/=]+)-([a-z0-9]+)$/.exec(String(code).replace(/\s+/g, ''));
  if (!m || sum(m[1]) !== m[2]) return null;
  try { return clean(JSON.parse(atob(m[1]))); } catch { return null; }
}
