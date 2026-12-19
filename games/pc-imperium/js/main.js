// PC Imperium – Spiellogik, Steuerung, Menüs
import { THREE, scene, camera, renderer, render, resize, setQuality, quality, label, scaleLabels, redrawLabels, coins, sparkle, confetti, dust, floatText, updateFx, M, G, glow, add, group } from './gfx.js';
import { RARITY, CATS, CAT, PARTS, PART, STARTER, DESK_PRICE, UPGRADES, RANKS, eur, fmt } from './data.js';
import * as Wd from './world.js';

const $ = id => document.getElementById(id);
const KEY = 'pcimperium3d_v2';
const isTouch = matchMedia('(pointer:coarse)').matches;
const isPC = !isTouch;   // am PC läuft man nur mit W A S D (kein Klicken zum Hinlaufen)
const fresh = () => ({
  money: 150, total: 0, bag: {}, desks: [{ ...STARTER }], ups: [], quest: 0, stars: 0, rebirths: 0,
  skin: 'gamer', skins: [], sound: true, gq: isTouch ? 1 : 2, flags: {}, pos: [...Wd.SPAWN], last: Date.now()
});
let S = fresh();

import { sfx, setSound, audioTick } from './audio.js';

/* ---------- Rechnen ---------- */
const has = u => S.ups.includes(u);
const mult = () => UPGRADES.reduce((m, u) => has(u.id) ? m * u.mult : m, 1) * (1 + 0.25 * S.stars);
const power = d => CATS.reduce((a, c) => a + (d[c.k] ? PART[d[c.k]].power : 0), 0);
const incOf = d => power(d) * 0.25 * mult();
const income = () => S.desks.reduce((a, d) => a + incOf(d), 0);
const rank = () => RANKS.filter(r => S.total >= r[0]).pop()[1];
const bagN = id => S.bag[id] || 0;
const addBag = (id, n = 1) => { S.bag[id] = bagN(id) + n; if (S.bag[id] <= 0) delete S.bag[id]; };
const earn = v => { S.money += v; S.total += v; };
const starGain = () => Math.floor(Math.sqrt(S.total / 1e6)) - S.stars;
// bestes Teil im Rucksack, das besser ist als das eingebaute
const betterInBag = (d, k) => PARTS.filter(p => p.cat === k && bagN(p.id) && p.t > (d[k] ? PART[d[k]].t : -1)).sort((a, b) => b.t - a.t)[0];

/* ---------- Untergrund (für Schritt-Geräusche) ---------- */
const inBox = (b, x, z) => x > b.x1 && x < b.x2 && z > b.z1 && z < b.z2;
function surface(x = P.x, z = P.z) {
  if (inBox(Wd.STUDIO, x, z)) return 'wood';
  if (inBox(Wd.SHOP, x, z)) return 'tile';
  if (Math.hypot(x - 2, z) < 7.6 || Wd.onPath(x, z)) return 'stone';
  return 'grass';
}

/* ---------- Spielfigur & NPCs ---------- */
const SKINS = [
  { id: 'gamer', n: 'Gamer', price: 0, o: { skin: '#f5c9a0', shirt: '#2f7bff', shirt2: '#2563d9', hood: '#2563d9', hoodie: true, pants: '#26324f', hair: '#6b3d1f', hairStyle: 'fluffy', headset: true, glow: '#3fd0ff', shoes: '#ffffff', sole: '#2f7bff', eye: '#3a7bff' } },
  { id: 'katze', n: 'Kätzchen', price: 0, o: { skin: '#ffe0c7', shirt: '#ff8fc0', shirt2: '#ff6fae', hoodie: true, pants: '#7a5cff', hair: '#c9a6ff', hairStyle: 'long', ears: 'cat', eye: '#ff4f9a', lashes: true, shoes: '#ff8fc0', sole: '#ffffff' } },
  { id: 'teddy', n: 'Teddy', price: 0, o: { skin: '#f2c49b', shirt: '#b07a4f', shirt2: '#9a6a43', hood: '#9a6a43', hoodie: true, hairStyle: 'hood', ears: 'bear', hair: '#5a3a1f', pants: '#4a3a2c', shoes: '#f4e6d4', sole: '#9a6a43', eye: '#7a4a22' } },
  { id: 'neon', n: 'Neon', price: 5e3, o: { skin: '#e8b48a', shirt: '#22283c', jacket: '#3a4466', logo: '#3fd0ff', pants: '#141824', hair: '#3fb0ff', hairStyle: 'spiky', glasses: 'visor', glow: '#3fd0ff', shoes: '#1b1f2e', sole: '#3fd0ff', eye: '#3fd0ff' } },
  { id: 'hase', n: 'Häschen', price: 25e3, o: { skin: '#ffe6d2', shirt: '#ffffff', hood: '#ffffff', shirt2: '#ffd1e0', hoodie: true, hairStyle: 'hood', ears: 'bunny', hair: '#f2c14e', pants: '#9ad7ff', shoes: '#ffd1e0', sole: '#ffffff', eye: '#ff6fae', lashes: true } },
  { id: 'ninja', n: 'Ninja', price: 1e5, o: { skin: '#f0c29a', shirt: '#262a38', pants: '#262a38', band: '#e8404f', hair: '#16171c', hairStyle: 'spiky', shoes: '#262a38', sole: '#e8404f', eye: '#e8404f', brows: true, logo: '#e8404f' } },
  { id: 'sonne', n: 'Sonnenschein', price: 5e5, o: { skin: '#c98f62', shirt: '#ffd23f', pants: '#ffffff', hair: '#2a1a10', hairStyle: 'buns', tie: '#ff8a3d', flower: '#ff6b9a', shoes: '#ff8a3d', sole: '#ffffff', eye: '#8a4b1f', lashes: true } },
  { id: 'boss', n: 'Gold-Boss', price: 0, stars: 1, o: { skin: '#f5c9a0', shirt: '#ffffff', jacket: '#e0b23a', pants: '#1b1f2e', hair: '#1b1f27', hairStyle: 'fluffy', glasses: 'shades', crown: true, cape: '#c4213b', shoes: '#1b1f2e', sole: '#ffcf4a', eye: '#3a2a1a' } }
];
const SKIN = Object.fromEntries(SKINS.map(k => [k.id, k]));
const ownsSkin = k => (!k.price && !k.stars) || S.skins.includes(k.id) || (k.stars && S.stars >= k.stars);
let me = Wd.makeChar(SKINS[0].o), meSkin = 'gamer';
function wearSkin(id) {
  if (meSkin === id || !SKIN[id]) return;
  scene.remove(me.g); me = Wd.makeChar(SKIN[id].o); meSkin = id;
  me.g.position.set(P.x, P.y, P.z); me.g.rotation.y = P.face;
}
const P = { x: S.pos[0], y: 0, z: S.pos[1], vy: 0, face: Math.PI, ground: true, path: null, act: null, stepT: 0 };
const nameTag = label(['Du'], { scale: 1.6, w: 256, h: 110, size: 62, bg: 'rgba(47,111,232,.92)' });
scene.add(nameTag);

const kai = Wd.makeChar({ skin: '#c98f62', shirt: '#ff8a3d', pants: '#26324f', cap: '#2f6fe8', capDot: '#ffd84a', hairStyle: 'none', apron: '#ffffff', brows: true, hair: '#2a1a10', eye: '#6b3d1f', shoes: '#2f6fe8' });
kai.g.position.set(Wd.COUNTER[0], 0.155, -6.3);
const kaiTag = label(['Kai', 'Verkäufer'], { scale: 2.6, h: 150, fg2: '#ffd84a' }); kaiTag.position.set(Wd.COUNTER[0], 3.4, -6.3); scene.add(kaiTag);
{ // Klickfläche für Kai und Theke
  const g = group(Wd.COUNTER[0], 0, -5.4);
  add(G.box(10, 3, 3.2), M('#000', { op: 0 }), 0, 1.5, 0, g, { cast: false, recv: false });
  g.traverse(o => o.userData.act = { type: 'shop' });
  Wd.clickables.push(g);
}
const WAY = [[-2, 6], [6, 8], [2, 10], [-4, -3], [8, -3], [10, 4], [-1, -7], [5, -7], [0, 11], [14, 5], [24, 5]];
const npcs = [
  { skin: '#ffd9b8', shirt: '#ff5a8a', pants: '#2b3346', hair: '#f2c14e', hairStyle: 'pony', tie: '#5fd0ff', eye: '#2f9b5a', lashes: true, shoes: '#ffffff', sole: '#ff5a8a' },
  { skin: '#8d5a3b', shirt: '#5fe06a', shirt2: '#47c254', hoodie: true, pants: '#3a4660', hair: '#1b1f27', hairStyle: 'fluffy', eye: '#5a3a1f', shoes: '#ffffff', sole: '#5fe06a' },
  { skin: '#f2c49b', shirt: '#c06bff', pants: '#2a2f3a', cap: '#ff5a8a', capBack: true, hairStyle: 'none', hair: '#4a2a12', eye: '#4a7bff', glasses: 'shades', shoes: '#ffd84a' }
].map((o, i) => { const c = Wd.makeChar(o); const w = WAY[i * 3]; c.g.position.set(w[0], 0, w[1]); return { c, to: WAY[(i * 4 + 1) % WAY.length], wait: i }; });

/* ---------- Schreibtische & Felder ---------- */
const desks = [];
function refreshDesk(i, instant) {
  if (!desks[i]) { desks[i] = Wd.makeDesk(i); desks[i].col.desk = true; if (instant) desks[i].g.scale.setScalar(1); buildGrid(); }
  const d = desks[i];
  Wd.buildPC(d, S.desks[i], true);
  if (instant) d.pc.scale.setScalar(1);
  deskLabel(i, true);
}
// Schild über dem PC: normal nur Name und Verdienst, bei neuen Teilen im Rucksack ein gelber Hinweis
// Der PC, bei dem neue Teile aus dem Rucksack am meisten bringen
function upDesk() {
  let best = -1, gain = 0;
  S.desks.forEach((d, i) => {
    const g = CATS.reduce((a, c) => { const b = betterInBag(d, c.k); return a + (b ? b.power - PART[d[c.k]].power : 0); }, 0);
    if (g > gain) { gain = g; best = i; }
  });
  return best;
}
function deskLabel(i, force) {
  const d = desks[i], up = i === upDesk();
  const key = up + '|' + incOf(S.desks[i]);
  if (!force && d.lkey === key) return;
  d.lkey = key; d.up = up;
  d.lbl.userData.set(up ? [`PC ${i + 1}`, '★ Neue Teile einbauen!'] : [`PC ${i + 1}`, eur(incOf(S.desks[i])) + ' pro Sek.'], { fg2: up ? '#ffd84a' : '#8dff7a', bg: up ? 'rgba(160,90,0,.92)' : undefined });
}
let pads = [];
function refreshPads() {
  pads.forEach(p => scene.remove(p.g));
  for (let i = Wd.clickables.length - 1; i >= 0; i--) if (Wd.clickables[i].userData.act?.type === 'pad') Wd.clickables.splice(i, 1);
  pads = [];
  const n = S.desks.length;
  if (n < 8) {
    const [x, z] = Wd.DESK_POS[n];
    const p = Wd.makePad(x, z + 0.3, 2.6, 1.8, [`Schreibtisch ${n + 1}`, eur(DESK_PRICE[n])]);
    p.buy = { kind: 'desk', price: DESK_PRICE[n], name: `Schreibtisch ${n + 1}` };
    pads.push(p);
  }
  UPGRADES.forEach((u, k) => {
    if (has(u.id) || n < u.req) return;
    const [x, z] = Wd.UPAD[k];
    const p = Wd.makePad(x, z, 2.2, 2.2, [u.n, eur(u.price)]);
    p.buy = { kind: 'up', id: u.id, price: u.price, name: u.n, d: u.d };
    pads.push(p);
  });
  padLook(true);
}
let padKey = '';
function padLook(force) {
  const k = pads.map(p => +(S.money >= p.buy.price)).join('');
  if (k === padKey && !force) return; padKey = k;
  pads.forEach(p => {
    const ok = S.money >= p.buy.price;
    p.lbl.userData.set([p.buy.name, eur(p.buy.price)], { fg2: ok ? '#8dff7a' : '#ff9a9a' });
    p.topMat.color.set(ok ? '#58e04a' : '#8f9a8c'); p.topMat.emissive.set(ok ? '#2bd42b' : '#000000');
    p.im.emissive.set(ok ? '#7dff6b' : '#666666');
  });
}
function applyUps() {
  for (const k in Wd.upg) Wd.upg[k].g.visible = has(k);
  Wd.trimMat.color.set(has('gold') ? '#ffcf4a' : '#2f6fe8');
  Wd.trimMat.metalness = has('gold') ? 1 : 0; Wd.trimMat.roughness = has('gold') ? 0.25 : 0.5;
}
function buyPad(p) {
  const b = p.buy;
  if (S.money < b.price) { toast(`Dir fehlen noch ${eur(b.price - S.money)} für ${b.name}.`, 'bad'); sfx.bad(); return; }
  S.money -= b.price;
  const pos = new THREE.Vector3(p.x, 1, p.z);
  if (b.kind === 'desk') {
    S.desks.push({ ...STARTER }); refreshDesk(S.desks.length - 1);
    toast(`${b.name} gekauft, mit einem PC als Geschenk!`, 'good');
  } else { S.ups.push(b.id); applyUps(); toast(`${b.name}: ${b.d}`, 'good'); S.desks.forEach((_, i) => refreshDesk(i)); }
  confetti(pos); sfx.buy(); refreshPads(); checkQuest(); save();
}

/* ---------- Aufgaben ---------- */
const anyDesk = f => S.desks.some(f);
const ownsPart = f => PARTS.some(p => f(p) && (bagN(p.id) || S.desks.some(d => d[p.cat] === p.id)));
const QUESTS = [
  { t: 'Geh zu Kai in den Laden. Tipp einfach auf ihn!', at: () => Wd.COUNTER, ok: () => S.flags.shop },
  { t: 'Kauf bei Kai eine bessere Grafikkarte.', at: () => Wd.COUNTER, ok: () => ownsPart(p => p.cat === 'gpu' && p.t >= 1) },
  { t: 'Tipp auf deinen PC und bau die Grafikkarte ein.', at: () => Wd.deskSpot(0), ok: () => S.desks[0].gpu !== 'gpu0' },
  { t: 'Lauf auf das grüne Feld und kauf Schreibtisch 2.', at: () => Wd.DESK_POS[1], ok: () => S.desks.length >= 2, r: 100 },
  { t: 'Kauf das RGB-Licht für dein Studio.', at: () => Wd.UPAD[0], ok: () => has('rgb'), r: 300 },
  { t: 'Rüste einen PC komplett auf Stufe 3 auf.', at: null, ok: () => anyDesk(d => CATS.every(c => PART[d[c.k]].t >= 2)), r: 2000 },
  { t: 'Besitze 4 Schreibtische.', at: null, ok: () => S.desks.length >= 4, r: 10000 },
  { t: 'Verdiene insgesamt 1 Mio. €.', at: null, ok: () => S.total >= 1e6, r: 50000 },
  { t: 'Mach einen Neustart an der goldenen Statue.', at: () => Wd.REB, ok: () => S.rebirths >= 1 },
  { t: 'Bau einen Quanten-PC: alle Teile auf Stufe 8.', at: null, ok: () => anyDesk(d => CATS.every(c => PART[d[c.k]].t >= 7)) },
  { t: 'Du bist ein echter PC-Imperator! Bau weiter an deinem Imperium.', at: null, ok: () => false }
];
function checkQuest() {
  let q = QUESTS[S.quest];
  while (q && q.ok()) {
    S.quest++;
    if (q.r) earn(q.r);
    toast(q.r ? `Aufgabe geschafft! Belohnung: ${eur(q.r)}` : 'Aufgabe geschafft!', 'good');
    sfx.win(); confetti(new THREE.Vector3(P.x, P.y + 2.5, P.z), 30);
    q = QUESTS[S.quest];
  }
  drawQuest();
}
// Was soll man als Nächstes tun? Liefert ein Ziel für den Los-Knopf und den Randpfeil.
function nextGoal() {
  const q = QUESTS[S.quest];
  const i = upDesk();
  if (q && q.at && S.quest < 5) {
    const at = q.at();
    if (at === Wd.COUNTER) return { act: { type: 'shop' }, at };
    if (S.quest === 2) return { act: { type: 'desk', i: 0 }, at };
    if (at === Wd.REB) return { act: { type: 'reb' }, at };
    return { walk: at, at };
  }
  if (q && q.at && q.at() === Wd.REB) return { act: { type: 'reb' }, at: Wd.REB };
  if (i >= 0) return { act: { type: 'desk', i }, at: Wd.DESK_POS[i] };
  const pad = pads.filter(p => S.money >= p.buy.price).sort((a, b) => a.buy.price - b.buy.price)[0];
  if (pad) return { walk: [pad.x, pad.z], at: [pad.x, pad.z] };
  if (starGain() >= Math.max(1, S.stars)) return { act: { type: 'reb' }, at: Wd.REB };
  return { act: { type: 'shop' }, at: Wd.COUNTER };
}
function goNext() {
  const g = nextGoal(); sfx.click();
  if (panel) closePanel();
  if (isPC) {   // am PC: nur zeigen, wohin es geht – laufen musst du selbst
    if (g.act && Math.hypot(P.x - actSpot(g.act)[0], P.z - actSpot(g.act)[1]) < 4) { runAct(g.act); return; }
    pcHint(); return;
  }
  if (g.act) doAct(g.act); else walkTo(g.walk[0], g.walk[1] + 0.2);
}
let hintT = 0;
function pcHint() {
  if (performance.now() - hintT < 2500) return; hintT = performance.now();
  toast('Lauf mit W A S D hin – der gelbe Pfeil zeigt dir den Weg.');
}
function drawQuest() {
  const q = QUESTS[S.quest];
  $('qnum').textContent = `Aufgabe ${Math.min(S.quest + 1, QUESTS.length)} von ${QUESTS.length}`;
  $('qtext').textContent = q.t;
  $('qbar').style.width = (S.quest / (QUESTS.length - 1) * 100) + '%';
}
$('quest').onclick = goNext;
// Zielpfeil
const arrow = group();
{
  const am = new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffb800', emissiveIntensity: 2.6, roughness: 0.3 });
  add(new THREE.ConeGeometry(0.55, 0.9, 24), am, 0, 0, 0, arrow, { rx: Math.PI, cast: false });
  add(G.cyl(0.2, 0.2, 0.8, 16), am, 0, 0.8, 0, arrow, { cast: false });
}
const ring = add(G.tor(0.9, 0.06, 40), glow('#ffd84a', 2.5), 0, 0.25, 0, scene, { rx: Math.PI / 2, cast: false });
const marker = add(G.tor(0.45, 0.05, 32), glow('#ffffff', 0.8), 0, 0.22, 0, scene, { rx: Math.PI / 2, cast: false });
marker.visible = false;

/* ---------- Wegfindung (Raster + A*) ---------- */
const B = Wd.BOUNDS, CS = 0.5, GW = Math.ceil((B.x2 - B.x1) / CS), GH = Math.ceil((B.z2 - B.z1) / CS);
const grid = new Uint8Array(GW * GH);
function buildGrid() {
  grid.fill(0);
  const R = 0.5;
  for (const c of Wd.colliders) {
    if (c.top <= 0.45) continue;
    const i1 = Math.max(0, Math.floor((c.x1 - R - B.x1) / CS)), i2 = Math.min(GW - 1, Math.floor((c.x2 + R - B.x1) / CS));
    const j1 = Math.max(0, Math.floor((c.z1 - R - B.z1) / CS)), j2 = Math.min(GH - 1, Math.floor((c.z2 + R - B.z1) / CS));
    for (let j = j1; j <= j2; j++) for (let i = i1; i <= i2; i++) grid[j * GW + i] = 1;
  }
}
const cellOf = (x, z) => [Math.max(0, Math.min(GW - 1, Math.floor((x - B.x1) / CS))), Math.max(0, Math.min(GH - 1, Math.floor((z - B.z1) / CS)))];
const blockedAt = (x, z) => { const [i, j] = cellOf(x, z); return grid[j * GW + i] === 1; };
function nearestFree(i, j) {
  if (!grid[j * GW + i]) return [i, j];
  for (let r = 1; r < 30; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
    const a = i + di, b = j + dj;
    if (a >= 0 && b >= 0 && a < GW && b < GH && !grid[b * GW + a]) return [a, b];
  }
  return [i, j];
}
function findPath(sx, sz, tx, tz) {
  let [si, sj] = cellOf(sx, sz); [si, sj] = nearestFree(si, sj);
  let [ti, tj] = cellOf(tx, tz); const free = nearestFree(ti, tj); const moved = free[0] !== ti || free[1] !== tj; [ti, tj] = free;
  const N = GW * GH, g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const heap = [];
  const push = (f, n) => { heap.push([f, n]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  const h = (i, j) => { const dx = Math.abs(i - ti), dz = Math.abs(j - tj); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
  const s = sj * GW + si, t = tj * GW + ti;
  g[s] = 0; push(h(si, sj), s);
  let found = false, it = 0;
  while (heap.length && it++ < 40000) {
    const [, n] = pop();
    if (closed[n]) continue; closed[n] = 1;
    if (n === t) { found = true; break; }
    const i = n % GW, j = (n / GW) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= GW || b >= GH) continue;
      const m = b * GW + a; if (grid[m] || closed[m]) continue;
      if (di && dj && (grid[j * GW + a] || grid[b * GW + i])) continue;
      const ng = g[n] + (di && dj ? 1.414 : 1);
      if (ng < g[m]) { g[m] = ng; from[m] = n; push(ng + h(a, b), m); }
    }
  }
  if (!found) return null;
  const cells = []; for (let n = t; n !== -1; n = from[n]) cells.push(n);
  cells.reverse();
  const pts = cells.map(n => [B.x1 + (n % GW + 0.5) * CS, B.z1 + (((n / GW) | 0) + 0.5) * CS]);
  if (!moved) pts[pts.length - 1] = [tx, tz];
  // glätten: Punkte überspringen, wenn freie Sicht
  const out = [[sx, sz]];
  let k = 0;
  while (k < pts.length - 1) {
    let best = k + 1;
    for (let m = pts.length - 1; m > k + 1; m--) if (clear(out[out.length - 1], pts[m])) { best = m; break; }
    out.push(pts[best]); k = best;
  }
  return out.slice(1);
}
function clear(a, b) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.25);
  for (let i = 1; i < n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; if (blockedAt(x, z)) return false; }
  return true;
}
function walkTo(x, z, act = null) {
  if (isPC) return;
  const p = findPath(P.x, P.z, x, z);
  if (!p) { if (act) runAct(act); return; }
  P.path = p; P.act = act;
  if (!act) { marker.position.set(p[p.length - 1][0], 0.22, p[p.length - 1][1]); marker.visible = true; marker.scale.setScalar(1.6); }
}
const actSpot = a => a.type === 'shop' ? Wd.COUNTER : a.type === 'desk' ? Wd.deskSpot(a.i) : a.type === 'reb' ? [Wd.REB[0], Wd.REB[1] + 2.6] : [a.x, a.z];
function doAct(a) {
  const [x, z] = actSpot(a);
  if (Math.hypot(P.x - x, P.z - z) < (isPC ? 4 : 1.2)) runAct(a);
  else if (isPC) pcHint();
  else walkTo(x, z, a);
}
function runAct(a) {
  if (a.type === 'shop') openShop();
  else if (a.type === 'desk') openDesk(a.i);
  else if (a.type === 'reb') openReb();
}

/* ---------- Eingabe ---------- */
const keys = {};
let zoom = 1, jumpQ = false;
addEventListener('keydown', e => {
  if (e.key === 'Escape') { closePanel(); return; }
  if (e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (e.code === 'Space') { jumpQ = true; e.preventDefault(); }
  if ((e.code === 'KeyE' || e.code === 'Enter') && near && panel === null) { runAct(near); }
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

const cv = $('c'), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const touches = new Map(); let pinch0 = null, downAt = null;
// Joystick: Finger (oder Maus) gedrückt halten und ziehen = laufen. Kurz tippen = hinlaufen.
const joy = { id: null, on: false, ox: 0, oy: 0, x: 0, y: 0 }, JR = 56;
function joyEnd() { joy.id = null; joy.on = false; joy.x = joy.y = 0; $('joy').hidden = true; }
cv.addEventListener('pointerdown', e => {
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch0 = [Math.hypot(a[0] - b[0], a[1] - b[1]), zoom]; downAt = null; joyEnd(); }
  else if (touches.size === 1) { downAt = [e.clientX, e.clientY, performance.now()]; if (!isPC) { joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; } }
});
cv.addEventListener('pointermove', e => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch0 && touches.size === 2) { const [a, b] = [...touches.values()]; zoom = clampZoom(pinch0[1] * pinch0[0] / Math.max(40, Math.hypot(a[0] - b[0], a[1] - b[1]))); }
  if (joy.id === e.pointerId && touches.size === 1) {
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy, d = Math.hypot(dx, dy);
    if (!joy.on && d > 14) {
      joy.on = true; downAt = null; $('joy').hidden = false;
      if (!S.flags.joy) { S.flags.joy = 1; $('hintJoy').hidden = true; }
    }
    if (joy.on) {
      // Der Joystick wandert mit, wenn der Finger weit wegzieht
      if (d > JR * 1.4) { const k = (d - JR * 1.4) / d; joy.ox += dx * k; joy.oy += dy * k; dx = e.clientX - joy.ox; dy = e.clientY - joy.oy; d = Math.hypot(dx, dy); }
      const m = Math.min(1, d / JR), n = d > 0 ? 1 / d : 0;
      joy.x = dx * n * m; joy.y = dy * n * m;
      $('joy').style.transform = `translate(${joy.ox}px,${joy.oy}px)`;
      $('knob').style.transform = `translate(${joy.x * JR}px,${joy.y * JR}px)`;
    }
  }
  if (!isTouch && !joy.on) cv.style.cursor = pick(e.clientX, e.clientY)?.act ? 'pointer' : 'default';
});
const endPtr = e => {
  touches.delete(e.pointerId);
  if (touches.size < 2) pinch0 = null;
  if (e.pointerId === joy.id) joyEnd();
  if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 12 && performance.now() - downAt[2] < 600) tap(e.clientX, e.clientY);
  downAt = null;
};
cv.addEventListener('pointerup', endPtr);
cv.addEventListener('pointercancel', e => { touches.delete(e.pointerId); pinch0 = null; downAt = null; if (e.pointerId === joy.id) joyEnd(); });
$('jump').addEventListener('pointerdown', e => { e.preventDefault(); jumpQ = true; });
cv.addEventListener('wheel', e => { zoom = clampZoom(zoom * (1 + e.deltaY * 0.001)); e.preventDefault(); }, { passive: false });
const clampZoom = z => Math.min(1.6, Math.max(0.5, z));
function pick(cx, cy) {
  ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(Wd.clickables, true)[0];
  if (hit && hit.object.userData.act) return { act: hit.object.userData.act };
  const p = new THREE.Vector3();
  if (ray.ray.intersectPlane(groundPlane, p)) return { point: p };
  return null;
}
function tap(cx, cy) {
  const r = pick(cx, cy); if (!r) return;
  if (panel !== null) closePanel();
  sfx.click();
  if (r.act) doAct(r.act);
  else if (!isPC) walkTo(Math.max(B.x1 + 0.5, Math.min(B.x2 - 0.5, r.point.x)), Math.max(B.z1 + 0.5, Math.min(B.z2 - 0.5, r.point.z)));
}
$('zin').onclick = () => zoom = clampZoom(zoom - 0.2);
$('zout').onclick = () => zoom = clampZoom(zoom + 0.2);
$('near').onclick = () => { if (near) runAct(near); };
$('bSnd').onclick = () => { S.sound = !S.sound; setSound(S.sound); drawTop(); save(); };
$('bHelp').onclick = () => openHelp();
$('bSkin').onclick = () => openSkins();
// Vollbild: echtes Vollbild, sonst (z. B. iPhone) die Spiele-Webseite drumherum bitten
const inFrame = window.parent !== window;
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
let pseudoFs = false;
function vollbild() {
  const d = document, el = d.documentElement;
  if (inFrame) { parent.postMessage({ zz: 'vollbild', an: !pseudoFs }, '*'); return; }
  if (fsEl()) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
  const rq = el.requestFullscreen || el.webkitRequestFullscreen;
  const fallback = () => { if (inFrame) parent.postMessage({ zz: 'vollbild', an: true }, '*'); };
  if (rq) { try { const r = rq.call(el, { navigationUI: 'hide' }); if (r && r.then) r.then(quer, fallback); } catch (er) { fallback(); } } else fallback();
}
// Im Vollbild auf dem Handy immer quer
function quer() { if (isTouch) try { screen.orientation.lock('landscape').catch(() => {}); } catch (er) {} }
const fsIcon = () => $('bFs').classList.toggle('on', !!fsEl() || pseudoFs);
addEventListener('message', e => { if (e.data && e.data.zz === 'vollbild-status') { pseudoFs = !!e.data.an; fsIcon(); } });
document.addEventListener('fullscreenchange', fsIcon); document.addEventListener('webkitfullscreenchange', fsIcon);
if (!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) && !inFrame) $('bFs').hidden = true;
$('bFs').onclick = vollbild;

/* ---------- Meldungen ---------- */
function toast(t, kind = '') {
  const e = document.createElement('div'); e.className = 'toast ' + kind; e.textContent = t;
  $('toasts').appendChild(e); setTimeout(() => e.remove(), 3500);
  while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
}

/* ---------- Bilder der Teile (SVG) ---------- */
const ART = {
  gpu: c => `<rect x="6" y="20" width="88" height="40" rx="7" fill="#1b1f2e"/><rect x="6" y="20" width="88" height="7" rx="3.5" fill="${c}"/><circle cx="31" cy="44" r="13" fill="#2b3040" stroke="${c}" stroke-width="3"/><circle cx="69" cy="44" r="13" fill="#2b3040" stroke="${c}" stroke-width="3"/><path d="M31 33v22M20 44h22M69 33v22M58 44h22" stroke="#59617a" stroke-width="3" stroke-linecap="round"/><rect x="14" y="60" width="36" height="6" rx="1" fill="#e0b020"/>`,
  cpu: c => `<g stroke="#c9a23a" stroke-width="3">${[30, 40, 50, 60, 70].map(v => `<path d="M${v} 8v10M${v} 66v10M16 ${v - 8}h10M74 ${v - 8}h10"/>`).join('')}</g><rect x="24" y="16" width="52" height="52" rx="7" fill="#d5dae3"/><rect x="33" y="25" width="34" height="34" rx="5" fill="#1b1f2e"/><rect x="40" y="32" width="20" height="20" rx="3" fill="${c}"/>`,
  ram: c => `<rect x="6" y="28" width="88" height="28" rx="4" fill="#1b1f2e"/><rect x="6" y="20" width="88" height="9" rx="4" fill="${c}"/>${[0, 1, 2, 3].map(i => `<rect x="${14 + i * 20}" y="34" width="14" height="14" rx="2" fill="#3a4157"/>`).join('')}<g fill="#e0b020">${Array.from({ length: 14 }, (_, i) => `<rect x="${10 + i * 6}" y="56" width="3.5" height="7"/>`).join('')}</g>`,
  ssd: c => `<rect x="16" y="14" width="68" height="56" rx="8" fill="#2b3040"/><rect x="24" y="22" width="52" height="24" rx="4" fill="${c}"/><circle cx="50" cy="58" r="5" fill="#8a93a6"/><rect x="28" y="28" width="30" height="4" rx="2" fill="#fff" opacity=".6"/>`,
  case: c => `<rect x="26" y="6" width="48" height="72" rx="7" fill="#1b1f2e"/><rect x="32" y="12" width="36" height="50" rx="4" fill="${c}" opacity=".3"/><circle cx="50" cy="26" r="9" fill="none" stroke="${c}" stroke-width="3.5"/><circle cx="50" cy="47" r="9" fill="none" stroke="${c}" stroke-width="3.5"/><rect x="34" y="67" width="32" height="5" rx="2.5" fill="${c}"/>`
};
const art = (p, cls = 'art') => `<div class="${cls}" style="--a:${RARITY[p.t].c};--b:${RARITY[p.t].d}"><svg viewBox="0 0 100 84">${ART[p.cat](p.t ? '#ffffff' : '#8a93a6')}</svg></div>`;
const rar = t => `<span class="rar" style="color:${RARITY[t].d}">${RARITY[t].n} · Stufe ${t + 1}</span>`;

/* ---------- Seitenleiste ---------- */
let panel = null, panelRender = null, focus = null;
function openPanel(kind, title, renderFn, foc) {
  if (!panel) sfx.open();
  panel = kind; panelRender = renderFn; focus = foc;
  $('ptitle').textContent = title; $('panel').hidden = false; document.body.classList.add('open');
  P.path = null; marker.visible = false;
  redraw();
}
function redraw() { if (!panelRender) return; const b = $('pbody'), sc = b.scrollTop; b.innerHTML = panelRender(); b.scrollTop = sc; drawTop(); }
function closePanel() { if (panel) sfx.close(); if (panel === 'skins') wearSkin(S.skin); panel = null; panelRender = null; focus = null; $('panel').hidden = true; document.body.classList.remove('open'); }
$('pclose').onclick = closePanel;

let shopTab = 'gpu';
function openShop() {
  if (!S.flags.shop) { S.flags.shop = 1; checkQuest(); }
  kaiWave = 1.6;
  openPanel('shop', 'Kais PC-Teile Laden', () => {
    const tabs = CATS.map(c => `<button class="tab ${shopTab === c.k ? 'on' : ''}" data-act="tab" data-k="${c.k}"><svg viewBox="0 0 100 84">${ART[c.k](shopTab === c.k ? '#ffd84a' : '#8a93a6')}</svg>${c.n}</button>`).join('');
    const worst = Math.min(...S.desks.map(d => PART[d[shopTab]].t));
    const seen = Math.max(1, ...PARTS.filter(p => S.total + S.money >= p.price * 0.25).map(p => p.t));
    const cards = PARTS.filter(p => p.cat === shopTab).map(p => {
      if (p.t > seen + 1) return `<div class="card lock"><div class="art"><svg viewBox="0 0 100 84"><text x="50" y="56" text-anchor="middle" font-size="44" fill="#fff" font-family="Lilita One">?</text></svg></div><b>???</b><span class="sm">Verdien mehr Geld</span></div>`;
      const can = S.money >= p.price;
      return `<div class="card">${p.t > worst ? '<i class="badge">Upgrade!</i>' : ''}${bagN(p.id) ? `<i class="cnt">${bagN(p.id)}x</i>` : ''}${art(p)}<b>${p.name}</b>${rar(p.t)}<span class="pw">+${fmt(p.power)} Leistung</span>
        <button class="btn ${can ? '' : 'off'}" data-act="buy" data-id="${p.id}">${eur(p.price)}</button></div>`;
    }).join('');
    return `<p class="hint">Kauf Teile und bau sie dann an deinen PCs ein. Je besser die Teile, desto mehr Geld verdienen sie.</p><div class="tabs">${tabs}</div><div class="cards">${cards}</div>`;
  }, { x: Wd.COUNTER[0], y: 1.5, z: -5.2, off: [-5.2, 5.4, 8.6] });
}
let deskI = 0;
function openDesk(i) {
  deskI = i;
  const [x, z] = Wd.DESK_POS[i];
  openPanel('desk', `PC ${i + 1}`, () => {
    const d = S.desks[i];
    const ups = CATS.map(c => betterInBag(d, c.k)).filter(Boolean);
    const rows = CATS.map(c => {
      const p = PART[d[c.k]], b = betterInBag(d, c.k);
      return `<div class="slot">${art(p, 'art sm')}<div class="nm"><b>${p.name}</b>${rar(p.t)}<span class="sm">${c.n} · +${fmt(p.power)} Leistung</span></div>
        ${b ? `<button class="btn" data-act="in" data-id="${b.id}">Einbauen<small>+${fmt(b.power - p.power)}</small></button>` : ''}</div>`;
    }).join('');
    return `<div class="stats"><div><span>Leistung</span><b>${fmt(power(d))}</b></div><div><span>Verdient</span><b>${eur(incOf(d))}/s</b></div></div>
      ${ups.length ? `<button class="btn big" data-act="all">Alle neuen Teile einbauen</button>` : `<div class="tip">Bessere Teile bekommst du bei Kai im Laden.<button class="btn" data-act="goshop">Zum Laden laufen</button></div>`}
      <div class="slots">${rows}</div><p class="hint">Alte Teile verkaufst du beim Einbauen automatisch für die Hälfte.</p>`;
  }, { x: x + 0.9, y: 1.2, z: z, off: [2.4, 4.8, 5.8] });
}
function openReb() {
  openPanel('reb', 'Neustart', () => {
    const g = starGain();
    return `<div class="reb"><div class="bigstar">★ ${S.stars}</div>
      <p>Jeder Imperium-Stern gibt dir <b>für immer +25 %</b> Geld. Im Moment hast du +${S.stars * 25} %.</p>
      <p>Beim Neustart fängst du von vorne an: Geld, Teile, Schreibtische und Upgrades sind weg. Deine Sterne bleiben.</p>
      <p class="gain">${g >= 1 ? `Neustart bringt dir jetzt <b>+${g} ★</b>` : `Nächster Stern bei ${eur(1e6 * (S.stars + 1) ** 2)} Gesamtverdienst. Du hast ${eur(S.total)}.`}</p>
      <button class="btn big gold ${g >= 1 ? '' : 'off'}" data-act="reb">Neustart für +${Math.max(0, g)} ★</button></div>`;
  }, { x: Wd.REB[0], y: 2.6, z: Wd.REB[1], off: [0, 6.5, 10.5] });
}
/* ---------- Skins: kleine 3D-Porträts, mit dem echten Renderer gezeichnet ---------- */
const thumbs = {};
function makeThumbs() {
  const todo = SKINS.filter(k => !thumbs[k.id]); if (!todo.length) return;
  const sz = 200, pr = renderer.getPixelRatio(), cv = renderer.domElement;
  if (cv.width < sz * pr || cv.height < sz * pr) return;
  const sc = new THREE.Scene(); sc.environment = scene.environment; sc.background = new THREE.Color('#dfe9ff');
  sc.add(new THREE.HemisphereLight('#ffffff', '#b9c6e6', 1.3));
  const l = new THREE.DirectionalLight('#fff4e6', 2.2); l.position.set(2, 4, 5); sc.add(l);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 1.85, 5.5); cam.lookAt(0, 1.35, 0);
  const vp = new THREE.Vector4(); renderer.getViewport(vp);
  const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
  const out = document.createElement('canvas'); out.width = out.height = sz * pr; const c2 = out.getContext('2d');
  renderer.setRenderTarget(null); renderer.setViewport(0, 0, sz, sz);
  for (const k of todo) {
    const ch = Wd.makeChar(k.o, sc); ch.g.rotation.y = -0.35; ch.head.rotation.x = 0.06;
    renderer.render(sc, cam);
    c2.drawImage(cv, 0, cv.height - sz * pr, sz * pr, sz * pr, 0, 0, sz * pr, sz * pr);
    thumbs[k.id] = out.toDataURL('image/jpeg', 0.9);
    sc.remove(ch.g);
  }
  renderer.shadowMap.enabled = sm; renderer.setViewport(vp);
  render();
}
let tryOn = null;
function openSkins() {
  makeThumbs(); tryOn = null;
  openPanel('skins', 'Skins', () => {
    const cards = SKINS.map(k => {
      const own = ownsSkin(k), on = S.skin === k.id, sel = (tryOn || S.skin) === k.id;
      const btn = on ? `<button class="btn sec" disabled>Angezogen</button>`
        : own ? `<button class="btn" data-act="wear" data-k="${k.id}">Anziehen</button>`
        : k.stars ? `<button class="btn off" data-act="try" data-k="${k.id}">★ ${k.stars} Stern</button>`
        : `<button class="btn ${S.money >= k.price ? '' : 'off'}" data-act="skinbuy" data-k="${k.id}">${eur(k.price)}</button>`;
      return `<div class="card skin ${sel ? 'sel' : ''} ${own ? '' : 'locked'}" data-act="try" data-k="${k.id}">${on ? '<i class="badge ok">✓</i>' : ''}
        <div class="pic">${thumbs[k.id] ? `<img src="${thumbs[k.id]}" alt="">` : ''}${own ? '' : '<i class="lk">🔒</i>'}</div><b>${k.n}</b>${btn}</div>`;
    }).join('');
    return `<p class="hint">Tipp auf einen Skin, um ihn anzuprobieren.</p><div class="cards">${cards}</div>`;
  }, { x: P.x, y: 1.3, z: P.z, off: [0, 2.2, 7.2] });
}
function openHelp() {
  openPanel('help', 'So spielst du', () => `<div class="help">
    ${isPC ? `<p><b>Laufen:</b> W A S D. <b>Springen:</b> Leertaste.</p>
    <p><b>Nicht sicher, was jetzt?</b> Der gelbe Pfeil zeigt dir das nächste Ziel.</p>
    <p><b>Benutzen:</b> Lauf zu Kai, einem PC oder der goldenen Statue und drück <b>E</b> (oder klick darauf).</p>` : `<p><b>Laufen:</b> Finger auf den Bildschirm legen und ziehen – wie ein Joystick. Oder kurz irgendwohin tippen, dann läuft deine Figur allein hin.</p>
    <p><b>Nicht sicher, was jetzt?</b> Tipp auf die Aufgabe oben. Deine Figur läuft direkt zum nächsten Ziel.</p>
    <p><b>Benutzen:</b> Tipp auf Kai, einen PC oder die goldene Statue. Deine Figur läuft hin.</p>`}
    <p><b>Kaufen:</b> Lauf auf ein grünes Feld, um Schreibtische und Upgrades zu kaufen.</p>
    <p><b>Zoomen:</b> Mausrad, zwei Finger oder die Knöpfe + und −.</p>
    <h3>Grafik</h3><div class="seg">${['Niedrig', 'Mittel', 'Hoch'].map((n, i) => `<button class="${quality.level === i ? 'on' : ''}" data-act="gq" data-k="${i}">${n}</button>`).join('')}</div>
    <p class="hint">Ruckelt das Spiel, stell die Grafik niedriger.</p>
    <h3>Spielstand</h3><p class="hint">Gesamt verdient: ${eur(S.total)} · Sterne: ${S.stars}</p>
    <button class="btn red" data-act="reset">Spielstand löschen</button></div>`);
}
$('pbody').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'tab') { shopTab = b.dataset.k; sfx.click(); }
  if (a === 'try') { const k = SKIN[b.dataset.k]; if (ownsSkin(k)) { if (S.skin !== k.id) { S.skin = k.id; sfx.equip(); } tryOn = null; } else { tryOn = k.id; sfx.pop(); } wearSkin(k.id); }
  if (a === 'wear') { S.skin = b.dataset.k; tryOn = null; wearSkin(S.skin); sfx.equip(); sparkle(new THREE.Vector3(P.x, P.y + 1.5, P.z), '#ffffff', 16, 2); }
  if (a === 'skinbuy') {
    const k = SKIN[b.dataset.k];
    if (S.money < k.price) { toast(`Dir fehlen noch ${eur(k.price - S.money)} für ${k.n}.`, 'bad'); sfx.bad(); tryOn = k.id; wearSkin(k.id); redraw(); return; }
    S.money -= k.price; S.skins.push(k.id); S.skin = k.id; tryOn = null; wearSkin(k.id); sfx.buy();
    confetti(new THREE.Vector3(P.x, P.y + 2, P.z), 30); toast(`Neuer Skin: ${k.n}!`, 'good');
  }
  if (a === 'buy') {
    const p = PART[b.dataset.id];
    if (S.money < p.price) { toast(`Dir fehlen noch ${eur(p.price - S.money)}.`, 'bad'); sfx.bad(); return; }
    S.money -= p.price; addBag(p.id); sfx.buy();
    sparkle(new THREE.Vector3(Wd.COUNTER[0], 2, -4.8), RARITY[p.t].c, 18);
    toast(`${p.name} gekauft! Bau es an einem PC ein.`, 'good'); checkQuest();
  }
  if (a === 'in' || a === 'all') {
    const d = S.desks[deskI];
    const list = a === 'in' ? [PART[b.dataset.id]] : CATS.map(c => betterInBag(d, c.k)).filter(Boolean);
    let back = 0;
    list.forEach(p => { back += Math.round(PART[d[p.cat]].price / 2); addBag(p.id, -1); d[p.cat] = p.id; });
    if (back) earn(back);
    refreshDesk(deskI);
    const pos = desks[deskI].pc.getWorldPosition(new THREE.Vector3()); pos.y += 0.6;
    sparkle(pos, '#8dff7a', 26); confetti(pos, 24); sfx.build();
    toast(`Eingebaut! Altes Teil verkauft: +${eur(back)}`, 'good'); checkQuest();
  }
  if (a === 'goshop') { closePanel(); doAct({ type: 'shop' }); return; }
  if (a === 'reb') {
    if (starGain() < 1) return;
    panelRender = () => `<div class="reb"><p>Wirklich neu starten? Alles außer deinen Sternen wird zurückgesetzt.</p><button class="btn big gold" data-act="reb2">Ja, neu starten</button><button class="btn big sec" data-act="rebno">Abbrechen</button></div>`;
  }
  if (a === 'rebno') { openReb(); return; }
  if (a === 'reb2') {
    const g = starGain(); if (g < 1) return;
    const keep = { skin: S.skin, skins: S.skins, total: S.total, stars: S.stars + g, rebirths: S.rebirths + 1, quest: S.quest, sound: S.sound, gq: S.gq, gqUser: S.gqUser, flags: S.flags, pos: [P.x, P.z] };
    S = Object.assign(fresh(), keep);
    loadWorld(); closePanel(); sfx.win(); confetti(new THREE.Vector3(Wd.REB[0], 5, Wd.REB[1]), 60);
    toast(`Neustart! Du hast jetzt ${S.stars} Sterne: +${S.stars * 25} % Geld.`, 'good'); checkQuest(); save(); return;
  }
  if (a === 'gq') { S.gq = +b.dataset.k; S.gqUser = true; setQuality(S.gq); }
  if (a === 'reset') { panelRender = () => `<div class="reb"><p>Willst du wirklich alles löschen?</p><button class="btn big red" data-act="reset2">Ja, alles löschen</button><button class="btn big sec" data-act="resetno">Abbrechen</button></div>`; }
  if (a === 'resetno') { openHelp(); return; }
  if (a === 'reset2') { S = fresh(); P.x = S.pos[0]; P.z = S.pos[1]; loadWorld(); closePanel(); save(); toast('Neues Spiel gestartet.'); return; }
  redraw(); save();
});

/* ---------- Anzeige oben & Rucksack ---------- */
function drawTop() {
  $('money').textContent = eur(S.money);
  $('inc').textContent = '+' + eur(income()) + ' pro Sek.';
  $('rank').textContent = S.stars ? `${rank()} · ★${S.stars}` : rank();
  $('bSnd').classList.toggle('off', !S.sound);
  const items = PARTS.filter(p => bagN(p.id));
  $('bag').hidden = !items.length;
  $('bagItems').innerHTML = items.map(p => `<div class="bi" title="${p.name}">${art(p, 'art xs')}${bagN(p.id) > 1 ? `<i>${bagN(p.id)}</i>` : ''}</div>`).join('');
}

/* ---------- Nähe-Knopf ---------- */
let near = null;
function findNear() {
  near = null;
  const cands = [{ type: 'shop' }, { type: 'reb' }, ...S.desks.map((_, i) => ({ type: 'desk', i }))];
  for (const a of cands) { const [x, z] = actSpot(a); if (Math.hypot(P.x - x, P.z - z) < 1.8) { near = a; break; } }
  const btn = $('near');
  if (near && panel === null && !P.path) {
    btn.hidden = false;
    btn.textContent = (near.type === 'shop' ? 'Laden öffnen' : near.type === 'desk' ? `PC ${near.i + 1} öffnen` : 'Neustart ansehen') + (isPC ? ' (E)' : '');
  } else btn.hidden = true;
}

/* ---------- Bewegung ---------- */
const R = 0.45;
function physics(dt) {
  let f = 0, s = 0;
  if (keys.KeyW) f += 1;
  if (keys.KeyS) f -= 1;
  if (keys.KeyA) s -= 1;
  if (keys.KeyD) s += 1;
  let mx = 0, mz = 0;
  const sp = 7.5;
  if (joy.on && Math.hypot(joy.x, joy.y) > 0.12) {
    P.path = null; P.act = null; marker.visible = false;
    const m = Math.hypot(joy.x, joy.y), v = sp * Math.min(1, 0.35 + m * 0.75);
    mx = joy.x / m * v; mz = joy.y / m * v;
    if (panel) closePanel();
  } else if (f || s) {
    P.path = null; P.act = null; marker.visible = false;
    const l = Math.hypot(f, s); mx = s / l * sp; mz = -f / l * sp;
    if (panel) closePanel();
  } else if (P.path) {
    const [tx, tz] = P.path[0], dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz);
    const last = P.path.length === 1;
    if (d < (last ? 0.15 : 0.35)) {
      P.path.shift();
      if (!P.path.length) { P.path = null; marker.visible = false; if (P.act) { const a = P.act; P.act = null; runAct(a); } }
    } else {
      const v = last ? Math.min(sp, d * 6 + 1.5) : sp;
      mx = dx / d * v; mz = dz / d * v;
    }
  }
  P.x += mx * dt; P.z += mz * dt;
  for (let it = 0; it < 2; it++) for (const c of Wd.colliders) {
    if (c.top <= P.y + 0.4) continue;
    const cx = Math.max(c.x1, Math.min(P.x, c.x2)), cz = Math.max(c.z1, Math.min(P.z, c.z2));
    const dx = P.x - cx, dz = P.z - cz, d = Math.hypot(dx, dz);
    if (d < R) {
      if (d > 1e-4) { P.x = cx + dx / d * R; P.z = cz + dz / d * R; }
      else { const o = [[P.x - c.x1, -1, 0], [c.x2 - P.x, 1, 0], [P.z - c.z1, 0, -1], [c.z2 - P.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; P.x += o[1] * (o[0] + R); P.z += o[2] * (o[0] + R); }
    }
  }
  P.x = Math.max(B.x1, Math.min(B.x2, P.x)); P.z = Math.max(B.z1, Math.min(B.z2, P.z));
  let gy = 0;
  for (const c of Wd.colliders) if (c.top <= P.y + 0.4 && P.x > c.x1 - 0.1 && P.x < c.x2 + 0.1 && P.z > c.z1 - 0.1 && P.z < c.z2 + 0.1) gy = Math.max(gy, c.top);
  if (jumpQ && P.ground) { P.vy = 10; P.ground = false; sfx.jump(); }
  jumpQ = false;
  P.vy -= 30 * dt; P.y += P.vy * dt;
  if (P.y <= gy) { if (!P.ground && P.vy < -6) { for (let i = 0; i < 5; i++) dust(new THREE.Vector3(P.x, gy + 0.1, P.z)); sfx.land(P.vy < -12); } P.y = gy; P.vy = 0; P.ground = true; }
  else if (P.y > gy + 0.05) P.ground = false;
  const speed = Math.hypot(mx, mz);
  if (speed > 0.1) {
    let d = Math.atan2(mx, mz) - P.face; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    P.face += d * Math.min(1, dt * 14);
    P.stepT += dt; if (P.stepT > 0.18 && P.ground) { P.stepT = 0; sfx.step(surface()); if (surface() === 'grass' || surface() === 'stone') dust(new THREE.Vector3(P.x - mx * 0.03, P.y + 0.05, P.z - mz * 0.03)); }
  } else if (panel === 'skins') {
    let d = Math.sin(T * 0.7) * 0.45 - P.face; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    P.face += d * Math.min(1, dt * 5);
  } else if (panel === 'desk' || panel === 'shop') {
    const fx = focus.x - P.x, fz = focus.z - P.z;
    let d = Math.atan2(fx, fz) - P.face; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    P.face += d * Math.min(1, dt * 8);
  }
  me.g.position.set(P.x, P.y, P.z); me.g.rotation.y = P.face;
  Wd.animChar(me, speed, dt, !P.ground, T);
  nameTag.position.set(P.x, P.y + 3.0, P.z);
}

/* ---------- Kamera ---------- */
const camPos = new THREE.Vector3(30, 45, 60), camLook = new THREE.Vector3(0, 0, 0), wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();
// Ist ein Menü offen, wird das Bild so verschoben, dass das Ziel mitten im freien Bereich steht
const vo = { x: 0, y: 0 };
function viewShift(dt) {
  let tx = 0, ty = 0;
  if (panel) {
    const r = $('panel').getBoundingClientRect();
    if (r.top > innerHeight * 0.25) ty = (innerHeight - r.top) / 2;   // Blatt unten
    else tx = (innerWidth - r.left) / 2;                               // Leiste rechts
  }
  const k = Math.min(1, dt * 6);
  vo.x += (tx - vo.x) * k; vo.y += (ty - vo.y) * k;
  if (Math.abs(vo.x) < 0.5 && Math.abs(vo.y) < 0.5) { if (camera.view && camera.view.enabled) camera.clearViewOffset(); }
  else camera.setViewOffset(innerWidth, innerHeight, vo.x, vo.y, innerWidth, innerHeight);
}
function cameraStep(dt) {
  viewShift(dt);
  if (focus) {
    const o = focus.off;
    // schmale Bildschirme (Handy hochkant): etwas weiter weg
    const free = panel ? $('panel').getBoundingClientRect() : null;
    const fw = free && free.top < innerHeight * 0.25 ? free.left : innerWidth;
    const m = Math.max(1, Math.min(1.5, 560 / Math.max(300, fw)));
    wantLook.set(focus.x, focus.y, focus.z);
    wantPos.set(focus.x + o[0] * m, focus.y + o[1] * m, focus.z + o[2] * m);
  } else {
    const portrait = innerHeight > innerWidth;
    const d = (portrait ? 1.25 : 1) * zoom;
    wantLook.set(P.x, P.y + 1, P.z - 1);
    wantPos.set(P.x, P.y + 13 * d, P.z + 14 * d);
  }
  const k = Math.min(1, dt * (focus ? 4 : 5));
  camPos.lerp(wantPos, k); camLook.lerp(wantLook, k);
  camera.position.copy(camPos); camera.lookAt(camLook);
}

/* ---------- Welt-Animationen ---------- */
let T = 0, kaiWave = 0, coinT = 0, wasInShop = false;
function worldStep(dt) {
  T += dt;
  Wd.animated.forEach(f => f(dt, T));
  // Schreibtische wachsen, PCs ploppen auf, Lüfter drehen
  desks.forEach(d => {
    const s = d.g.scale.x;
    if (s < 1) { const n = Math.min(1, s + dt * 2.2); d.g.scale.setScalar(n < 1 ? n + Math.sin(n * Math.PI) * 0.18 : 1); d.grow = n; if (n >= 1) d.g.scale.setScalar(1); }
    if (d.pc.scale.x < 1) { const n = Math.min(1, d.pc.scale.x + dt * 2.4); d.pc.scale.setScalar(n); }
    d.fans.forEach(f => f.rotation.z += dt * 14);
  });
  if (has('rgb')) Wd.upg.rgb.m.emissive.setHSL((T * 0.12) % 1, 1, 0.5);
  // Münzen aus den PCs
  coinT += dt;
  if (coinT > 2.5) {
    const per = coinT; coinT = 0;
    desks.forEach((d, i) => {
      if (!S.desks[i]) return;
      const p = d.pc.getWorldPosition(new THREE.Vector3()); p.y += 1.3;
      if (p.distanceTo(camera.position) < 45) { coins(p, 3); floatText('+' + eur(incOf(S.desks[i]) * per), p); }
    });
    if (desks.some(d => d.pc.getWorldPosition(new THREE.Vector3()).distanceTo(camera.position) < 30)) sfx.coin();
  }
  // Schilder über PCs nur in der Nähe (außer wenn neue Teile warten)
  desks.forEach((d, i) => {
    const near = Math.hypot(P.x - Wd.DESK_POS[i][0], P.z - Wd.DESK_POS[i][1]) < 9.5;
    d.lbl.visible = d.up || near || panel === 'desk';
  });
  // Markise wird durchsichtig, wenn man im Laden ist (sonst verdeckt sie die Sicht)
  const inShopNow = P.x > 12 && P.x < 32 && P.z < 3 && P.z > -14;
  if (inShopNow && !wasInShop) sfx.chime();
  wasInShop = inShopNow;
  audioTick(dt, { x: P.x, z: P.z, inside: inShopNow || inBox(Wd.STUDIO, P.x, P.z) });
  const inShop = inShopNow || panel === 'shop';
  Wd.awning.mats.forEach(m => {
    m.opacity += ((inShop ? 0 : 1) - m.opacity) * Math.min(1, dt * 6);
    if (m.opacity > 0.985) m.opacity = 1;
    const tr = m.opacity < 1; if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; }
  });
  Wd.awning.g.visible = Wd.awning.mats[0].opacity > 0.04;
  // Kauf-Felder
  pads.forEach(p => { p.icon.rotation.y += dt * 1.6; p.icon.position.y = 1.7 + Math.sin(T * 3) * 0.15; p.topMat.emissiveIntensity = 0.7 + Math.sin(T * 4) * 0.3; });
  // Zielpfeil
  const goal = nextGoal(), at = goal.at;
  arrow.visible = ring.visible = !!at && !panel;
  if (at) { arrow.position.set(at[0], 3.6 + Math.sin(T * 4) * 0.35, at[1]); arrow.rotation.y = T * 2; ring.position.set(at[0], 0.25, at[1]); ring.scale.setScalar(1 + Math.sin(T * 4) * 0.08); }
  if (marker.visible) { marker.scale.setScalar(Math.max(1, marker.scale.x - dt * 3)); }
  // NPCs
  for (const n of npcs) {
    const g = n.c.g;
    if (n.wait > 0) { n.wait -= dt; Wd.animChar(n.c, 0, dt, false, T); continue; }
    const dx = n.to[0] - g.position.x, dz = n.to[1] - g.position.z, d = Math.hypot(dx, dz);
    if (d < 0.3) { n.to = WAY[Math.floor(Math.random() * WAY.length)]; n.wait = 1 + Math.random() * 4; continue; }
    g.position.x += dx / d * 3 * dt; g.position.z += dz / d * 3 * dt;
    let a = Math.atan2(dx, dz) - g.rotation.y; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
    g.rotation.y += a * Math.min(1, dt * 8);
    Wd.animChar(n.c, 3, dt, false, T);
  }
  // Kai
  Wd.animChar(kai, 0, dt, false, T);
  const nearKai = Math.hypot(P.x - Wd.COUNTER[0], P.z - Wd.COUNTER[1]) < 5;
  if (nearKai && !kai.greeted) { kai.greeted = true; kaiWave = 1.6; }
  if (!nearKai) kai.greeted = false;
  if (kaiWave > 0) { kaiWave -= dt; kai.shR.rotation.z = 2.5 + Math.sin(T * 14) * 0.35; kai.shR.rotation.x = 0; }
  kai.head.rotation.y = Math.max(-0.6, Math.min(0.6, Math.atan2(P.x - Wd.COUNTER[0], P.z + 6.3) * 0.6));
  // Kauf-Felder betreten
  let on = null;
  for (const p of pads) if (Math.abs(P.x - p.x) < p.w / 2 + 0.2 && Math.abs(P.z - p.z) < p.d / 2 + 0.2 && P.y < 1) on = p;
  if (on && padLock !== on) { padLock = on; buyPad(on); }
  if (!on) padLock = null;
}
let padLock = null;

/* ---------- Pfeil am Bildschirmrand, wenn das Ziel nicht zu sehen ist ---------- */
const ev = new THREE.Vector3();
function edgeArrow() {
  const el = $('edge'), at = nextGoal().at;
  if (!at || panel) { el.hidden = true; return; }
  ev.set(at[0], 1.2, at[1]).project(camera);
  const behind = ev.z > 1;
  let x = ev.x, y = ev.y;
  if (behind) { x = -x; y = -y; }
  if (!behind && Math.abs(x) < 0.85 && Math.abs(y) < 0.8) { el.hidden = true; return; }
  const m = Math.max(Math.abs(x) / 0.86, Math.abs(y) / 0.78), sx = x / m, sy = y / m;
  el.hidden = false;
  const px = (sx + 1) / 2 * innerWidth, py = (1 - sy) / 2 * innerHeight;
  el.style.transform = `translate(${px}px,${py}px) rotate(${Math.atan2(-sy, sx)}rad)`;
}

/* ---------- Schleife ---------- */
let last = performance.now(), uiT = 0, saveT = 0, qT = 0;
// Automatische Grafik: wird es ruckelig, geht die Qualität runter; läuft es flüssig, einmal hoch
const perf = { t: 0, n: 0, up: false, down: false };
function autoQuality(raw) {
  if (S.gqUser || document.hidden) return;
  perf.t += raw; perf.n++;
  if (perf.t < 3) return;
  const fps = perf.n / perf.t; perf.t = 0; perf.n = 0;
  if (fps < 30 && quality.level > 0) { perf.down = true; S.gq = quality.level - 1; setQuality(S.gq); }
  else if (fps > 57 && !perf.down && !perf.up && quality.level < 2) { perf.up = true; S.gq = quality.level + 1; setQuality(S.gq); }
}
function tick(now) {
  const raw = Math.min((now - last) / 1000, 0.5);
  const dt = Math.min(raw, 0.05); last = now;
  autoQuality(raw);
  earn(income() * dt);
  physics(dt); cameraStep(dt); worldStep(dt); updateFx(dt);
  edgeArrow();
  uiT += dt; if (uiT > 0.2) { uiT = 0; drawTop(); findNear(); padLook(); desks.forEach((_, i) => deskLabel(i)); if (panel === 'shop') { const k = PARTS.map(p => +(S.money >= p.price)).join(''); if (k !== shopKey) { shopKey = k; redraw(); } } }
  qT += dt; if (qT > 1) { qT = 0; checkQuest(); }
  saveT += dt; if (saveT > 5) { saveT = 0; save(); }
  scaleLabels(); render();
  requestAnimationFrame(tick);
}
let shopKey = '';

/* ---------- Speichern ---------- */
function save() { S.pos = [P.x, P.z]; S.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
addEventListener('visibilitychange', () => { if (document.hidden) save(); });
addEventListener('pagehide', save);

function loadWorld() {
  desks.forEach(d => scene.remove(d.g));
  desks.length = 0;
  for (let i = Wd.colliders.length - 1; i >= 0; i--) if (Wd.colliders[i].desk) Wd.colliders.splice(i, 1);
  for (let i = Wd.clickables.length - 1; i >= 0; i--) if (Wd.clickables[i].userData.act?.type === 'desk') Wd.clickables.splice(i, 1);
  S.desks.forEach((_, i) => refreshDesk(i, true));
  refreshPads(); applyUps(); buildGrid(); drawQuest(); drawTop();
  P.x = S.pos[0]; P.z = S.pos[1]; P.y = 0.2; P.path = null;
}

function start(data) {
  let src = data && data.desks ? data : null;
  if (!src) try { src = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (src && src.desks) S = Object.assign(fresh(), src);
  setQuality(S.gq);
  setSound(S.sound);
  if (!SKIN[S.skin]) S.skin = 'gamer';
  wearSkin(S.skin);
  window.claude?.hot?.snapshot?.(() => { S.pos = [P.x, P.z]; return S; });
  Wd.buildShowcase();
  loadWorld();
  const away = Math.min((Date.now() - (S.last || Date.now())) / 1000, 7200);
  if (src && away > 60) { const v = income() * away * 0.5; if (v >= 1) { earn(v); setTimeout(() => toast(`Willkommen zurück! Deine PCs haben ${eur(v)} verdient.`, 'good'), 900); } }
  if (!S.flags.joy) $('hintJoy').hidden = false;
  setTimeout(() => $('hintJoy').hidden = true, 12000);
  checkQuest();
  $('loading').classList.add('gone'); setTimeout(() => $('loading').hidden = true, 700);
  document.fonts?.ready.then(redrawLabels);
  requestAnimationFrame(t => { last = t; tick(t); });
}
window.__pc = { get S() { return S; }, P, walkTo, doAct };
const hot = window.claude?.hot;
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
