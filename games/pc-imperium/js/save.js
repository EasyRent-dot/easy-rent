// PC Imperium – Sicherungs-Code: Spielstand als Text zum Kopieren und Wieder-Einlesen.
// Beim Einlesen wird jedes Feld einzeln geprüft und nur Bekanntes übernommen.
import { PART, CATS, UPGRADES, STARTER } from './data.js';

const sum = t => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h.toString(36); };
const FIELDS = ['money', 'total', 'bag', 'desks', 'ups', 'quest', 'stars', 'rebirths', 'skin', 'skins', 'flags', 'ach', 'st', 'day', 'gift', 'boost', 'hunt', 'v'];

export function packSave(S) {
  const o = {}; FIELDS.forEach(k => { o[k] = S[k]; });
  const t = btoa(JSON.stringify(o));
  return `PCI1-${t}-${sum(t)}`;
}

const num = (v, max = 1e200) => typeof v === 'number' && isFinite(v) && v >= 0 ? Math.min(v, max) : 0;
const int = (v, max) => Math.floor(num(v, max));
const list = (v, ok) => Array.isArray(v) ? [...new Set(v.filter(x => ok.includes(x)))] : [];

export function readSave(code, { skins, ach, quests }) {
  const m = /^PCI1-([A-Za-z0-9+/=]+)-([a-z0-9]+)$/.exec(String(code).replace(/\s+/g, ''));
  if (!m || sum(m[1]) !== m[2]) return null;
  let o; try { o = JSON.parse(atob(m[1])); } catch (e) { return null; }
  if (!o || !Array.isArray(o.desks) || !o.desks.length) return null;
  const desks = o.desks.slice(0, 8).map(d => {
    const r = { ...STARTER };
    for (const c of CATS) if (d && PART[d[c.k]] && PART[d[c.k]].cat === c.k) r[c.k] = d[c.k];
    if (d && int(d.m, 9999)) r.m = int(d.m, 9999);
    if (d && d.w) r.w = 1;
    return r;
  });
  const bag = {}; for (const k in o.bag || {}) if (Object.hasOwn(PART, k) && int(o.bag[k], 9999)) bag[k] = int(o.bag[k], 9999);
  const st = o.st || {}, f = o.flags || {}, g = o.gift || {}, day = v => /^\d{4}-\d\d-\d\d$/.test(v) ? v : '';
  return {
    money: num(o.money), total: num(o.total), bag, desks, ups: list(o.ups, UPGRADES.map(u => u.id)),
    quest: Math.min(quests - 1, int(o.quest, quests) + (int(o.quest, quests) >= 6 && int(o.v, 99) < 4 ? 1 : 0)), stars: int(o.stars, 1e12), rebirths: int(o.rebirths, 1e9),
    skin: skins.includes(o.skin) ? o.skin : 'gamer', skins: list(o.skins, skins), ach: list(o.ach, ach),
    flags: { shop: +!!f.shop, joy: +!!f.joy }, st: { orders: int(st.orders, 1e9), parcels: int(st.parcels, 1e9) },
    gift: { d: day(g.d), n: int(g.n, 1e6) }, boost: num(o.boost, 600), hunt: { d: '', got: [], n: int(o.hunt && o.hunt.n, 1e6) }, day: null, order: null, v: 4
  };
}
