/* PC Imperium – Spiellogik, Steuerung und Menüs */
{
  const $ = id => document.getElementById(id);
  const KEY = 'pcimperium3d_v1';
  const fresh = () => ({
    money: 200, bank: 0, total: 0, inv: {}, desks: [{}], ups: [], orders: [], done: 0, best: 0,
    quest: 0, collected: 0, sold: 0, stars: 0, rebirths: 0, sound: true, pos: [2, 14], last: Date.now()
  });
  let S = fresh();

  /* ---------- Ton ---------- */
  let actx = null;
  function beep(f, d = 0.07, type = 'square', v = 0.035) {
    if (!S.sound) return;
    try {
      actx = actx || new AudioContext();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = f; g.gain.value = v;
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d);
      o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + d);
    } catch (e) {}
  }
  const chord = () => { beep(523, .12, 'triangle', .05); setTimeout(() => beep(659, .12, 'triangle', .05), 90); setTimeout(() => beep(784, .2, 'triangle', .05), 180); };

  /* ---------- Rechnen ---------- */
  const has = u => S.ups.includes(u);
  const coolBonus = () => has('ac') ? 1.3 : 1;
  const incMult = () => UPGRADES.reduce((m, u) => has(u.id) && u.mult ? m * u.mult : m, 1) * (1 + 0.25 * S.stars);
  const starGain = () => Math.floor(Math.sqrt(S.total / 1e6)) - S.stars;
  const stOf = i => evalPC(S.desks[i], coolBonus());
  const incOf = st => st.ok ? st.score * 0.15 * incMult() : 0;
  const income = () => S.desks.reduce((a, _, i) => a + incOf(stOf(i)), 0);
  const rank = () => RANKS.filter(r => S.total >= r[0]).pop()[1];
  const invCount = id => S.inv[id] || 0;
  const addInv = (id, n = 1) => { S.inv[id] = invCount(id) + n; if (S.inv[id] <= 0) delete S.inv[id]; };
  function earn(v) { S.money += v; S.total += v; }

  /* ---------- Spielfigur ---------- */
  const me = W.makeChar({ skin: '#f2c49b', shirt: '#2f9bff', pants: '#2a3550', hair: '#5a3a1e', logo: '#ffc21a', headset: true, shoes: '#f4f6f8' });
  const P = { x: 2, y: 0.12, z: 14, vy: 0, face: Math.PI, ground: true };
  const nameTag = W.label(['Du', 'Bastler'], { scale: 2.6, h: 150, fg2: '#ffc21a' });
  W.scene.add(nameTag);

  /* Verkäufer & Spaziergänger */
  const kai = W.makeChar({ skin: '#c98f5e', shirt: '#ff7a1a', pants: '#21345c', cap: '#21345c', logo: '#fff' });
  kai.g.position.set(26.6, 0.12, 0); kai.g.rotation.y = -Math.PI / 2;
  const kaiTag = W.label(['Kai', 'Verkäufer'], { scale: 2.4, h: 150, fg2: '#ffc21a' });
  kaiTag.position.set(26.6, 3.4, 0); W.scene.add(kaiTag);
  const WAY = [[0, 8], [4, 24], [-2, 28], [10, 0], [3, -8], [6, -10], [12, 6], [-3, 0], [8, 18], [20, 3], [21, -3], [0, -6]];
  const OUTFITS = [
    { skin: '#ffd9b8', shirt: '#ff3d7f', pants: '#1b1f27', hair: '#e8c35a' },
    { skin: '#8d5a3b', shirt: '#35d07f', pants: '#3a4660', hair: '#1b1f27' },
    { skin: '#f2c49b', shirt: '#b45cff', pants: '#2a2f3a', cap: '#ff3d7f' },
    { skin: '#e0a878', shirt: '#ffc21a', pants: '#2b4a7a', hair: '#7a3a1a' }
  ];
  const npcs = OUTFITS.map((o, i) => {
    const c = W.makeChar(o); const w = WAY[i * 3 % WAY.length];
    c.g.position.set(w[0], 0.12, w[1]);
    return { c, to: WAY[(i * 5 + 1) % WAY.length], wait: Math.random() * 3 };
  });

  /* ---------- Schreibtische & Felder ---------- */
  const D = [];
  const RGBM = [];
  function refreshDesk(i, instant) {
    if (!D[i]) { D[i] = W.makeDesk(i); if (instant) D[i].g.scale.set(1, 1, 1); }
    const d = D[i], st = stOf(i);
    W.buildPCModel(d, S.desks[i], st);
    if (instant) d.pc.scale.set(1, 1, 1);
    if (st.ok) S.best = Math.max(S.best, st.score);
    if (st.empty) d.lbl.userData.set([`Schreibtisch ${i + 1}`, 'Leer · hier PC bauen'], { fg2: '#cfe0ff' });
    else if (st.ok) d.lbl.userData.set([eur(incOf(st)) + '/s', `Leistung ${st.score}` + (st.hot ? ' · zu heiß!' : '')], { fg: '#7dff6b', fg2: st.hot ? '#ff8a5c' : '#fff' });
    else d.lbl.userData.set(['PC unfertig', st.missing.length ? 'Fehlt: ' + st.missing[0] + (st.missing.length > 1 ? ` +${st.missing.length - 1}` : '') : st.problems[0]], { fg: '#ffc21a', fg2: '#fff' });
  }
  const UPAD = [[-9, -14], [-9, -10.3], [-9, -6.6], [-9, 6.6], [-9, 10.3], [-9, 14]];
  let padList = [];
  function refreshPads() {
    padList.forEach(p => W.removePad(p)); padList = [];
    if (S.desks.length < 8) {
      const i = S.desks.length, [x, z] = W.DESK_POS[i];
      const p = W.makePad(x + 0.6, z, 2.2, 2.6, [`Schreibtisch ${i + 1}`, eur(DESK_PRICE[i])]);
      p.buy = { kind: 'desk', price: DESK_PRICE[i], name: `Schreibtisch ${i + 1}` };
      padList.push(p);
    }
    UPGRADES.forEach((u, k) => {
      if (has(u.id) || S.desks.length < u.req) return;
      const [x, z] = UPAD[k];
      const p = W.makePad(x, z, 2.2, 2.2, [u.n, eur(u.price)]);
      p.buy = { kind: 'up', id: u.id, price: u.price, name: u.n, d: u.d };
      padList.push(p);
    });
    padColors(true);
  }
  let lastAff = '';
  function padColors(force) {
    const k = padList.map(p => S.money >= p.buy.price ? 1 : 0).join('');
    if (k === lastAff && !force) return; lastAff = k;
    padList.forEach(p => {
      const ok = S.money >= p.buy.price;
      p.lbl.userData.set([p.buy.name, eur(p.buy.price)], { fg2: ok ? '#7dff6b' : '#ff8a8a' });
      p.topMat.color.set(ok ? '#4cc93a' : '#8a9a86'); p.topMat.emissive.set(ok ? '#145a0c' : '#111');
    });
  }
  function applyUps() {
    W.rgbStrips.forEach(m => m.visible = has('rgb'));
    W.acGroup.visible = has('ac');
    W.fiberGroup.visible = has('fiber');
    W.solarGroup.visible = has('solar');
    W.neonGroup.visible = has('neon');
    W.colRing.visible = has('auto');
  }
  function buyPad(p) {
    const b = p.buy;
    if (S.money < b.price) { toast(`Zu wenig Geld für ${b.name} (${eur(b.price)})`, 'bad'); beep(140, .15, 'sawtooth', .03); return; }
    S.money -= b.price;
    if (b.kind === 'desk') { S.desks.push({}); refreshDesk(S.desks.length - 1); toast(`${b.name} gekauft! Bau dort einen neuen PC.`); }
    else { S.ups.push(b.id); applyUps(); toast(`${b.name} gekauft: ${b.d}`); S.desks.forEach((_, i) => refreshDesk(i)); }
    chord(); refreshPads(); save();
  }

  /* Ausstellungs-PC im Laden */
  W.buildPCModel(W.showDesk, { case: 'case4', mb: 'mb4', cpu: 'cpu4', ram: 'ram4', gpu: 'gpu5', ssd: 'ssd4', psu: 'psu6', cool: 'cool4' }, { ok: true, hasGpu: true });
  W.showDesk.pc.scale.set(1, 1, 1);
  const showLbl = W.label(['Traum-PC', 'Bau ihn selbst!'], { scale: 2.6, h: 150, fg2: '#ffc21a' });
  showLbl.position.set(20, 3.4, -6); W.scene.add(showLbl);

  /* ---------- Aufgaben ---------- */
  const COUNTER = [22.6, 0];
  const anyOk = f => S.desks.some((_, i) => { const st = stOf(i); return st.ok && (!f || f(st)); });
  const hasAllParts = () => CATS.filter(c => c.need).every(c => PARTS.some(p => p.cat === c.k && invCount(p.id) > 0) || S.desks.some(d => d[c.k]));
  const QUESTS = [
    { t: 'Lauf zum PC-Teile-Laden. Folge dem gelben Pfeil!', at: () => COUNTER, ok: () => Math.hypot(P.x - COUNTER[0], P.z - COUNTER[1]) < 4 },
    { t: 'Kauf bei Kai alle Teile für deinen ersten PC. Tipp: das Starter-Set!', at: () => COUNTER, ok: hasAllParts },
    { t: 'Geh in dein PC-Studio zum Schreibtisch und bau den PC zusammen.', at: () => [W.DESK_POS[0][0] + 2, W.DESK_POS[0][1]], ok: () => anyOk() },
    { t: 'Dein PC verdient Geld! Lauf über den grünen Geldsammler.', at: () => [W.COL.x, W.COL.z], ok: () => S.collected >= 1, r: 50 },
    { t: 'Stell dich auf das grüne Feld und kauf Schreibtisch 2.', at: () => [W.DESK_POS[1][0] + 0.6, W.DESK_POS[1][1]], ok: () => S.desks.length >= 2, r: 100 },
    { t: 'Erfülle einen Kundenauftrag von der Auftragstafel.', at: () => [W.BOARD.x, W.BOARD.z + 2], ok: () => S.done >= 1, r: 200 },
    { t: 'Bau einen PC mit Grafikkarte.', at: () => COUNTER, ok: () => anyOk(st => st.hasGpu), r: 300 },
    { t: 'Kauf ein Studio-Upgrade, z. B. RGB-Beleuchtung.', at: () => UPAD[0], ok: () => S.ups.length >= 1, r: 500 },
    { t: 'Fülle 4 Schreibtische mit laufenden PCs.', at: null, ok: () => S.desks.filter((_, i) => stOf(i).ok).length >= 4, r: 5000 },
    { t: 'Verdiene insgesamt 1 Mio. €.', at: null, ok: () => S.total >= 1e6, r: 50000 },
    { t: 'Bau einen PC mit Leistung 10.000.', at: null, ok: () => S.best >= 10000, r: 500000 },
    { t: 'Werde PC-Imperator: 100 Mio. € verdienen.', at: null, ok: () => S.total >= 1e8 },
    { t: 'Du bist der PC-Imperator! Bau weiter an deinem Imperium.', at: null, ok: () => false }
  ];
  function checkQuest() {
    const q = QUESTS[S.quest];
    if (q && q.ok()) {
      S.quest++;
      if (q.r) { earn(q.r); toast(`Aufgabe geschafft! +${eur(q.r)}`, 'good'); } else toast('Aufgabe geschafft!', 'good');
      chord(); drawQuest();
    }
  }
  function drawQuest() {
    const q = QUESTS[S.quest];
    $('qnum').textContent = `Aufgabe ${Math.min(S.quest + 1, QUESTS.length)} von ${QUESTS.length}`;
    $('qtext').textContent = q.t;
  }
  // Zielpfeil
  const arrow = new THREE.Group();
  const am = new THREE.MeshBasicMaterial({ color: '#ffc21a' });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.3, 4), am); cone.rotation.x = Math.PI; arrow.add(cone);
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1, 0.4), am); stick.position.y = 1.1; arrow.add(stick);
  W.scene.add(arrow);

  /* Aufträge */
  function fillOrders() {
    while (S.orders.length < 3) {
      const o = makeOrder(S.best);
      if (S.orders.some(x => x.who === o.who)) continue;
      S.orders.push(o);
    }
  }
  function newOrder(k) { let o; do o = makeOrder(S.best); while (S.orders.some((x, i) => i !== k && x.who === o.who)); S.orders[k] = o; }
  const fits = (o, st) => st.ok && st.score >= o.min && (!o.gpu || st.hasGpu);

  /* ---------- Eingabe ---------- */
  const keys = {};
  let joy = { x: 0, y: 0 }, jumpQ = false, camYaw = Math.PI * 0.15, camPitch = 0.42, camDist = 12;
  const isTyping = () => !$('modal').hidden;
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('modal').hidden) { closeModal(); return; }
    if (isTyping()) return;
    keys[e.code] = true;
    if (e.code === 'Space') { jumpQ = true; e.preventDefault(); }
    if (e.code === 'KeyE' || e.code === 'Enter') use();
    if (e.code === 'KeyI') openInv();
    if (e.code.startsWith('Arrow')) e.preventDefault();
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  const cv = $('c'), ptrs = {};
  let joyId = null, joyO = null;
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.45 && joyId === null) {
      joyId = e.pointerId; joyO = [e.clientX, e.clientY];
      const j = $('joy'); j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; j.hidden = false;
    } else ptrs[e.pointerId] = [e.clientX, e.clientY];
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId === joyId) {
      let dx = e.clientX - joyO[0], dy = e.clientY - joyO[1];
      const l = Math.hypot(dx, dy), m = 55;
      if (l > m) { dx *= m / l; dy *= m / l; }
      joy = { x: dx / m, y: dy / m };
      $('knob').style.transform = `translate(${dx}px,${dy}px)`;
    } else if (ptrs[e.pointerId]) {
      const [ox, oy] = ptrs[e.pointerId];
      camYaw -= (e.clientX - ox) * 0.006;
      camPitch = Math.min(1.25, Math.max(0.08, camPitch + (e.clientY - oy) * 0.004));
      ptrs[e.pointerId] = [e.clientX, e.clientY];
    }
  });
  const up = e => {
    if (e.pointerId === joyId) { joyId = null; joy = { x: 0, y: 0 }; $('joy').hidden = true; $('knob').style.transform = ''; }
    delete ptrs[e.pointerId];
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { camDist = Math.min(24, Math.max(4, camDist + e.deltaY * 0.01)); e.preventDefault(); }, { passive: false });
  $('bJump').addEventListener('pointerdown', e => { e.preventDefault(); jumpQ = true; });
  $('bUse').addEventListener('click', () => use());
  $('bInv').addEventListener('click', () => openInv());
  $('bHelp').addEventListener('click', () => openHelp());
  $('bSnd').addEventListener('click', () => { S.sound = !S.sound; $('bSnd').textContent = S.sound ? 'Ton an' : 'Ton aus'; });
  $('bZoomIn').addEventListener('click', () => camDist = Math.max(4, camDist - 3));
  $('bZoomOut').addEventListener('click', () => camDist = Math.min(24, camDist + 3));

  /* ---------- Benutzen ---------- */
  function interactables() {
    const list = [
      { x: COUNTER[0], z: COUNTER[1], r: 3, t: 'Laden öffnen', fn: openShop },
      { x: W.BOARD.x, z: W.BOARD.z + 1.8, r: 3.2, t: 'Aufträge ansehen', fn: openBoard },
      { x: W.REB.x, z: W.REB.z, r: 3.2, t: 'Neustart ansehen', fn: openReb }
    ];
    S.desks.forEach((d, i) => {
      const [x, z] = W.DESK_POS[i], st = stOf(i);
      list.push({ x: x + 1.9, z: z, r: 2.4, t: st.empty ? `PC bauen (Tisch ${i + 1})` : `PC bearbeiten (Tisch ${i + 1})`, fn: () => openDesk(i) });
    });
    return list;
  }
  let near = null;
  function findNear() {
    let best = null, bd = 1e9;
    for (const it of interactables()) {
      const d = Math.hypot(P.x - it.x, P.z - it.z);
      if (d < it.r && d < bd) { bd = d; best = it; }
    }
    near = best;
    const pr = $('prompt');
    if (near && $('modal').hidden) { pr.hidden = false; pr.innerHTML = `<kbd>E</kbd> ${near.t}`; $('bUse').hidden = false; $('bUse').textContent = near.t.split(' (')[0]; }
    else { pr.hidden = true; $('bUse').hidden = true; }
  }
  function use() { if (near && $('modal').hidden) { beep(660, .05); near.fn(); } }

  /* ---------- Meldungen ---------- */
  function toast(t, kind = '') {
    const e = document.createElement('div'); e.className = 'toast ' + kind; e.textContent = t;
    $('toasts').appendChild(e); setTimeout(() => e.remove(), 3400);
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
  }
  function floatText(t, wx, wy, wz) {
    const v = new THREE.Vector3(wx, wy, wz).project(W.camera);
    const e = document.createElement('div'); e.className = 'float'; e.textContent = t;
    e.style.left = (v.x + 1) / 2 * innerWidth + 'px'; e.style.top = (1 - v.y) / 2 * innerHeight + 'px';
    document.body.appendChild(e); setTimeout(() => e.remove(), 1200);
  }

  /* ---------- Fenster ---------- */
  let modalRender = null;
  function openModal(title, render) {
    $('mTitle').textContent = title; modalRender = render; $('modal').hidden = false;
    for (const k in keys) keys[k] = false;
    rerender();
  }
  function rerender() { if (modalRender) { const sc = $('mBody').scrollTop; $('mBody').innerHTML = modalRender(); $('mBody').scrollTop = sc; } updateHud(); }
  function closeModal() { $('modal').hidden = true; modalRender = null; }
  $('mClose').addEventListener('click', closeModal);
  $('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });

  const ICONS = {
    case: '<rect x="7" y="2" width="10" height="20" rx="1.5"/><circle cx="12" cy="8" r="2.4" fill="#0003"/><rect x="9" y="15" width="6" height="1.5" fill="#0003"/>',
    mb: '<rect x="3" y="3" width="18" height="18" rx="1.5"/><rect x="6" y="6" width="6" height="6" fill="#0003"/><rect x="14" y="6" width="2" height="12" fill="#0003"/><rect x="6" y="15" width="6" height="2" fill="#0003"/>',
    cpu: '<rect x="5" y="5" width="14" height="14" rx="1.5"/><rect x="9" y="9" width="6" height="6" fill="#0003"/><path d="M8 2v3M12 2v3M16 2v3M8 19v3M12 19v3M16 19v3M2 8h3M2 12h3M2 16h3M19 8h3M19 12h3M19 16h3" stroke="currentColor" stroke-width="1.5"/>',
    ram: '<rect x="2" y="7" width="20" height="9" rx="1"/><rect x="4" y="9" width="3" height="4" fill="#0003"/><rect x="8.5" y="9" width="3" height="4" fill="#0003"/><rect x="13" y="9" width="3" height="4" fill="#0003"/><path d="M4 16v3M8 16v3M12 16v3M16 16v3M20 16v3" stroke="currentColor" stroke-width="1.5"/>',
    gpu: '<rect x="1" y="6" width="22" height="11" rx="1.5"/><circle cx="7.5" cy="11.5" r="3.5" fill="#0003"/><circle cx="16.5" cy="11.5" r="3.5" fill="#0003"/><rect x="3" y="17" width="9" height="2.5"/>',
    ssd: '<rect x="4" y="3" width="16" height="18" rx="2"/><rect x="7" y="6" width="10" height="5" fill="#0003"/><circle cx="12" cy="16" r="2" fill="#0003"/>',
    psu: '<rect x="2" y="5" width="20" height="14" rx="1.5"/><circle cx="9" cy="12" r="4.5" fill="#0003"/><path d="M17 8l-2 4h3l-2 4" stroke="#0005" stroke-width="1.6" fill="none"/>',
    cool: '<circle cx="12" cy="12" r="10"/><path d="M12 12c0-5 4-7 6-5M12 12c5 0 7 4 5 6M12 12c0 5-4 7-6 5M12 12c-5 0-7-4-5-6" stroke="#0004" stroke-width="2.2" fill="none"/>'
  };
  const ico = (k, t) => `<span class="ico" style="color:${RARITY[t ?? 0].c}"><svg viewBox="0 0 24 24" fill="currentColor">${ICONS[k]}</svg></span>`;
  const rar = t => `<span class="rar" style="color:${RARITY[t].c}">${RARITY[t].n} · Stufe ${t + 1}</span>`;

  /* Laden */
  let shopTab = 'case';
  const STARTER = ['case0', 'mb0', 'cpu0', 'ram0', 'ssd0', 'psu0', 'cool0'];
  function openShop() {
    kaiWave = 1.2;
    openModal('PC-Teile Laden', () => {
      const tabs = CATS.map(c => `<button class="tab ${shopTab === c.k ? 'on' : ''}" data-act="tab" data-k="${c.k}">${ico(c.k, 2)}<span>${c.n}</span></button>`).join('')
        + `<button class="tab ${shopTab === 'sell' ? 'on' : ''}" data-act="tab" data-k="sell"><span>Verkaufen</span></button>`;
      let h = `<div class="tabs">${tabs}</div>`;
      if (shopTab === 'sell') {
        const items = PARTS.filter(p => invCount(p.id) > 0);
        h += `<p class="hint">Kai kauft deine übrigen Teile für die Hälfte des Preises zurück.</p>`;
        h += items.length ? items.map(p => row(p, `<span class="own">${invCount(p.id)}x</span><button class="btn" data-act="sellp" data-id="${p.id}">+${eur(Math.round(p.price / 2))}</button>`)).join('')
          : '<p class="empty">Dein Inventar ist leer.</p>';
        return h;
      }
      const sPrice = STARTER.reduce((a, id) => a + PART[id].price, 0);
      if (S.quest <= 2 || !S.desks.some(d => Object.keys(d).length)) h += `<div class="starter"><div><b>Starter-Set</b><span>Alle Teile für einen einfachen PC (ohne Grafikkarte)</span></div><button class="btn" data-act="starter" ${S.money < sPrice ? 'disabled' : ''}>${eur(sPrice)}</button></div>`;
      if (['cpu', 'ram', 'gpu'].includes(shopTab)) h += `<p class="hint">Achtung: Ein Mainboard der Stufe X schafft Teile bis Stufe X+1.</p>`;
      if (shopTab === 'psu') h += `<p class="hint">Das Netzteil muss genug Watt für alle Teile liefern.</p>`;
      if (shopTab === 'cool') h += `<p class="hint">Hitze kommt vom Prozessor und von der Grafikkarte. Ist die Kühlung zu schwach, halbiert sich die Leistung.</p>`;
      const maxT = Math.max(1, ...PARTS.filter(p => S.total + S.money >= p.price * 0.3 || invCount(p.id)).map(p => p.t));
      h += PARTS.filter(p => p.cat === shopTab).map(p => {
        if (p.t > maxT + 1) return `<div class="item locked">${ico(p.cat, p.t)}<div class="nm"><b>???</b>${rar(p.t)}</div><span class="own">verdien mehr, um es zu sehen</span></div>`;
        return row(p, `${invCount(p.id) ? `<span class="own">${invCount(p.id)}x</span>` : ''}<button class="btn" data-act="buy" data-id="${p.id}" ${S.money < p.price ? 'disabled' : ''}>${eur(p.price)}</button>`);
      }).join('');
      return h;
    });
  }
  const row = (p, right) => `<div class="item">${ico(p.cat, p.t)}<div class="nm"><b>${p.name}</b>${rar(p.t)}<span class="st">${partStats(p)}</span></div>${right}</div>`;

  /* Schreibtisch / PC bauen */
  let deskSel = null, deskIdx = 0;
  function openDesk(i) {
    deskIdx = i;
    const st0 = stOf(i);
    deskSel = (CATS.find(c => c.need && !S.desks[i][c.k]) || CATS[0]).k;
    openModal(`Schreibtisch ${i + 1}`, () => {
      const parts = S.desks[i], st = stOf(i);
      const slots = CATS.map(c => {
        const p = parts[c.k] && PART[parts[c.k]];
        return `<button class="slot ${deskSel === c.k ? 'on' : ''} ${!p && c.need ? 'miss' : ''}" data-act="sel" data-k="${c.k}">${ico(c.k, p ? p.t : 0)}<span class="nm"><b>${c.n}</b>${p ? `<span style="color:${RARITY[p.t].c}">${p.name}</span>` : `<span>${c.need ? 'fehlt' : 'leer (freiwillig)'}</span>`}</span></button>`;
      }).join('');
      const cur = parts[deskSel] && PART[parts[deskSel]];
      const mb = parts.mb && PART[parts.mb];
      const opts = PARTS.filter(p => p.cat === deskSel && invCount(p.id) > 0).sort((a, b) => b.t - a.t);
      let right = `<h3>${CAT[deskSel].n}</h3>`;
      if (cur) right += `<div class="item cur">${ico(cur.cat, cur.t)}<div class="nm"><b>${cur.name}</b>${rar(cur.t)}<span class="st">${partStats(cur)}</span></div><button class="btn sec" data-act="out">Ausbauen</button></div>`;
      right += opts.length ? `<p class="sub">Aus deinem Inventar:</p>` + opts.map(p => {
        const bad = mb && ['cpu', 'ram', 'gpu'].includes(p.cat) && p.t > mb.t + 1;
        return `<div class="item">${ico(p.cat, p.t)}<div class="nm"><b>${p.name}</b>${rar(p.t)}<span class="st">${partStats(p)}${bad ? ' · <em>Mainboard zu schwach</em>' : ''}</span></div><span class="own">${invCount(p.id)}x</span><button class="btn" data-act="in" data-id="${p.id}">${cur ? 'Tauschen' : 'Einbauen'}</button></div>`;
      }).join('') : `<p class="empty">Kein ${CAT[deskSel].n} im Inventar. Kauf eins bei Kai im Laden.</p>`;

      const wPct = st.cap ? Math.min(100, st.watt / st.cap * 100) : 0;
      const hPct = st.coolCap ? Math.min(100, st.heat / st.coolCap * 100) : 0;
      let status;
      if (st.empty) status = 'Noch keine Teile eingebaut.';
      else if (st.ok) status = st.hot ? 'Läuft, aber zu heiß: halbe Leistung! Bessere Kühlung einbauen.' : 'PC läuft und verdient Geld!';
      else status = st.missing.length ? 'Fehlt noch: ' + st.missing.join(', ') : st.problems.join(' · ');
      const orders = S.orders.map((o, k) => fits(o, st) ? `<button class="btn gold" data-act="deliver" data-k="${k}">An ${o.who} liefern: +${eur(o.reward)}</button>` : '').join('');
      return `<div class="build">
        <div class="slots"><button class="btn wide" data-act="auto">Beste Teile automatisch einbauen</button>${slots}</div>
        <div class="pick">${right}</div></div>
        <div class="pcstats ${st.ok ? (st.hot ? 'warn' : 'good') : 'bad'}">
          <div class="status">${status}</div>
          <div class="grid4">
            <div><span>Leistung</span><b>${st.score}</b></div>
            <div><span>Einnahmen</span><b>${eur(incOf(st))}/s</b></div>
            <div><span>Strom ${st.watt} / ${st.cap} W</span><i class="bar"><i style="width:${wPct}%;background:${st.watt > st.cap ? '#e2443a' : '#2f9bff'}"></i></i></div>
            <div><span>Hitze ${st.heat} / ${st.coolCap}</span><i class="bar"><i style="width:${hPct}%;background:${st.hot ? '#e2443a' : '#35d07f'}"></i></i></div>
          </div>
          <div class="acts">${orders}${st.ok ? `<button class="btn sec" data-act="sellpc">PC verkaufen: +${eur(st.value)}</button>` : ''}${!st.empty ? `<button class="btn sec" data-act="clear">Alles ausbauen</button>` : ''}</div>
        </div>`;
    });
  }

  /* Auftragstafel */
  function openBoard() {
    fillOrders();
    openModal('Auftragstafel', () => {
      return `<p class="hint">Kunden suchen PCs! Bau einen passenden PC an einem Schreibtisch und liefere ihn dort aus. Aufträge bringen viel mehr Geld als ein normaler Verkauf.</p><div class="orders">` +
        S.orders.map((o, k) => {
          const ok = S.desks.map((_, i) => fits(o, stOf(i)) ? i + 1 : 0).filter(Boolean);
          return `<div class="order"><b>${o.who}</b><span class="kind">sucht: ${o.kind}</span>
          <ul><li>Leistung mindestens <b>${o.min}</b></li><li>${o.gpu ? 'Mit Grafikkarte' : 'Grafikkarte egal'}</li></ul>
          <div class="reward">${eur(o.reward)}</div>
          <span class="fit ${ok.length ? 'y' : ''}">${ok.length ? 'Passt: Schreibtisch ' + ok.join(', ') : 'Noch kein passender PC'}</span>
          <button class="btn sec" data-act="reroll" data-k="${k}">Anderer Auftrag</button></div>`;
        }).join('') + `</div><p class="hint">Erledigte Aufträge: ${S.done}</p>`;
    });
  }

  /* Inventar */
  function openInv() {
    openModal('Inventar', () => {
      const items = PARTS.filter(p => invCount(p.id) > 0);
      return `<p class="hint">Diese Teile hast du dabei. Einbauen kannst du sie an einem Schreibtisch, verkaufen bei Kai im Laden.</p>` +
        (items.length ? items.map(p => row(p, `<span class="own">${invCount(p.id)}x</span>`)).join('') : '<p class="empty">Dein Inventar ist leer. Kauf Teile im Laden!</p>') +
        `<div class="statsline">Gesamt verdient: <b>${eur(S.total)}</b> · Aufträge: <b>${S.done}</b> · Bester PC: <b>${S.best}</b> Leistung · Rang: <b>${rank()}</b> · Sterne: <b>${S.stars}</b></div>
         <button class="btn red" data-act="reset">Spielstand löschen</button>`;
    });
  }
  function openReb() {
    openModal('Neustart', () => {
      const g = starGain();
      return `<div class="reb"><div class="bigstar">★ ${S.stars}</div>
        <p>Du hast <b>${S.stars} Imperium-Sterne</b>. Jeder Stern gibt dauerhaft <b>+25 %</b> auf alle Einnahmen (jetzt: +${S.stars * 25} %).</p>
        <p>Beim Neustart verkaufst du dein ganzes Imperium: Geld, Teile, PCs, Schreibtische und Upgrades sind weg. Die Sterne bleiben für immer.</p>
        <p class="gain">${g >= 1 ? `Neustart bringt dir jetzt <b>+${g} Sterne</b>.` : `Für den nächsten Stern musst du insgesamt ${eur(1e6 * (S.stars + 1) ** 2)} verdient haben (jetzt: ${eur(S.total)}).`}</p>
        <div class="acts"><button class="btn gold" data-act="reb" ${g < 1 ? 'disabled' : ''}>Neustart für +${Math.max(0, g)} ★</button></div></div>`;
    });
  }
  function openHelp() {
    openModal('So spielst du', () => `<div class="help">
      <p><b>Laufen:</b> WASD oder Pfeiltasten · <b>Springen:</b> Leertaste · <b>Rennen:</b> Shift</p>
      <p><b>Kamera drehen:</b> Maus ziehen · <b>Zoomen:</b> Mausrad oder + und −</p>
      <p><b>Benutzen:</b> E · <b>Inventar:</b> I</p>
      <p><b>Handy:</b> Links auf den Bildschirm tippen und ziehen zum Laufen, rechts ziehen dreht die Kamera.</p>
      <h3>Ziel</h3>
      <p>Kauf Teile bei Kai im Laden, bau PCs an deinen Schreibtischen und lass sie Geld verdienen. Sammle das Geld am grünen Geldsammler ein. Mit grünen Feldern kaufst du neue Schreibtische und Upgrades. Rüste deine PCs mit immer besseren Teilen auf und erfülle Kundenaufträge.</p>
      <h3>Neustart</h3><p>Bei der goldenen Säule am Brunnen kannst du ab 1 Mio. € Gesamtverdienst neu starten. Du bekommst Imperium-Sterne, die für immer mehr Geld bringen.</p>
      <h3>Seltenheit</h3><p>${RARITY.map((r, i) => `<span class="rar" style="color:${r.c}">${r.n}</span>`).join(' · ')}</p></div>`);
  }

  $('mBody').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const a = b.dataset.act;
    if (a === 'tab') { shopTab = b.dataset.k; beep(500, .03); }
    if (a === 'buy') { const p = PART[b.dataset.id]; if (S.money >= p.price) { S.money -= p.price; addInv(p.id); beep(880, .06, 'triangle', .05); toast(`Gekauft: ${p.name}`); } }
    if (a === 'starter') {
      const price = STARTER.reduce((s, id) => s + PART[id].price, 0);
      if (S.money >= price) { S.money -= price; STARTER.forEach(id => addInv(id)); chord(); toast('Starter-Set gekauft! Geh jetzt zu deinem Schreibtisch.', 'good'); }
    }
    if (a === 'sellp') { const p = PART[b.dataset.id]; if (invCount(p.id)) { addInv(p.id, -1); earn(Math.round(p.price / 2)); beep(700, .05); } }
    if (a === 'sel') { deskSel = b.dataset.k; beep(500, .03); }
    if (a === 'in') {
      const d = S.desks[deskIdx], id = b.dataset.id;
      if (invCount(id)) { if (d[deskSel]) addInv(d[deskSel]); d[deskSel] = id; addInv(id, -1); beep(980, .06, 'triangle', .05); afterBuild(); }
    }
    if (a === 'out') { const d = S.desks[deskIdx]; addInv(d[deskSel]); delete d[deskSel]; beep(400, .05); afterBuild(); }
    if (a === 'clear') { const d = S.desks[deskIdx]; for (const k in d) addInv(d[k]); S.desks[deskIdx] = {}; afterBuild(); }
    if (a === 'auto') { autoBuild(deskIdx); afterBuild(); }
    if (a === 'sellpc') {
      const st = stOf(deskIdx); if (st.ok) { earn(st.value); S.sold++; S.desks[deskIdx] = {}; chord(); toast(`PC verkauft: +${eur(st.value)}`, 'good'); afterBuild(); }
    }
    if (a === 'deliver') {
      const o = S.orders[+b.dataset.k], st = stOf(deskIdx);
      if (o && fits(o, st)) {
        earn(o.reward); S.done++; S.desks[deskIdx] = {}; S.orders.splice(+b.dataset.k, 1); fillOrders();
        chord(); toast(`${o.who} freut sich über den ${o.kind}! +${eur(o.reward)}`, 'good'); afterBuild();
      }
    }
    if (a === 'reb') {
      modalRender = () => `<p>Bist du sicher? Alles außer deinen Sternen wird zurückgesetzt.</p><div class="acts"><button class="btn gold" data-act="reb2">Ja, neu starten</button><button class="btn sec" data-act="noreb">Abbrechen</button></div>`;
    }
    if (a === 'noreb') { openReb(); return; }
    if (a === 'reb2') {
      const g = starGain(); if (g < 1) return;
      const keep = { total: S.total, stars: S.stars + g, rebirths: S.rebirths + 1, done: S.done, sound: S.sound, quest: Math.max(S.quest, 8), collected: S.collected };
      S = Object.assign(fresh(), keep, { pos: [P.x, P.z] });
      loadWorld(); closeModal(); chord(); toast(`Neustart! Du hast jetzt ${S.stars} Sterne: +${S.stars * 25} % Einnahmen.`, 'good'); save(); return;
    }
    if (a === 'reroll') { newOrder(+b.dataset.k); beep(500, .04); }
    if (a === 'reset') {
      modalRender = () => `<p>Willst du wirklich alles löschen? Dein ganzes Imperium ist dann weg.</p><div class="acts"><button class="btn red" data-act="reset2">Ja, alles löschen</button><button class="btn sec" data-act="noreset">Abbrechen</button></div>`;
    }
    if (a === 'reset2') { try { localStorage.removeItem(KEY); } catch (e) {} S = fresh(); loadWorld(true); closeModal(); toast('Neues Spiel gestartet.'); return; }
    if (a === 'noreset') { openInv(); return; }
    rerender(); save();
  });
  function afterBuild() { refreshDesk(deskIdx); const d = D[deskIdx]; d.pc.scale.set(0.6, 0.6, 0.6); checkQuest(); }
  function autoBuild(i) {
    const d = S.desks[i];
    const better = (k, filter) => PARTS.filter(p => p.cat === k && invCount(p.id) > 0 && (!filter || filter(p))).sort((a, b) => b.t - a.t)[0];
    const swap = (k, p) => { if (!p) return; const cur = d[k] && PART[d[k]]; if (cur && cur.t >= p.t) return; if (cur) addInv(cur.id); d[k] = p.id; addInv(p.id, -1); };
    swap('mb', better('mb'));
    const mb = d.mb && PART[d.mb];
    for (const k of ['case', 'cpu', 'ram', 'gpu', 'ssd', 'psu', 'cool']) swap(k, better(k, p => !mb || !['cpu', 'ram', 'gpu'].includes(k) || p.t <= mb.t + 1));
    beep(980, .08, 'triangle', .05);
  }

  /* ---------- HUD ---------- */
  function updateHud() {
    $('money').textContent = eur(S.money);
    $('inc').textContent = '+' + eur(income()) + ' / Sek.';
    $('rank').textContent = rank();
  }

  /* ---------- Hauptschleife ---------- */
  let last = performance.now(), hudT = 0, saveT = 0, slowT = 0, kaiWave = 0, padLock = null, colLock = false, t0 = 0;
  const v3 = new THREE.Vector3(), v3b = new THREE.Vector3(), v3c = new THREE.Vector3(), ray = new THREE.Raycaster();
  function physics(dt) {
    const free = $('modal').hidden;
    let f = 0, s = 0;
    if (free) {
      if (keys.KeyW || keys.ArrowUp) f += 1;
      if (keys.KeyS || keys.ArrowDown) f -= 1;
      if (keys.KeyA || keys.ArrowLeft) s -= 1;
      if (keys.KeyD || keys.ArrowRight) s += 1;
      f -= joy.y; s += joy.x;
    }
    const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
    const sp = (keys.ShiftLeft || keys.ShiftRight ? 11 : 7.5);
    const mx = (-Math.sin(camYaw) * f + Math.cos(camYaw) * s) * sp;
    const mz = (-Math.cos(camYaw) * f - Math.sin(camYaw) * s) * sp;
    P.x += mx * dt; P.z += mz * dt;
    // Kollision mit Kästen
    const R = 0.5;
    for (let it = 0; it < 2; it++) for (const c of W.colliders) {
      if (!c.on || c.top <= P.y + 0.4) continue;
      const cx = Math.max(c.x1, Math.min(P.x, c.x2)), cz = Math.max(c.z1, Math.min(P.z, c.z2));
      const dx = P.x - cx, dz = P.z - cz, d = Math.hypot(dx, dz);
      if (d < R) {
        if (d > 1e-4) { P.x = cx + dx / d * R; P.z = cz + dz / d * R; }
        else { // drinnen: zur nächsten Kante schieben
          const o = [[P.x - c.x1, -1, 0], [c.x2 - P.x, 1, 0], [P.z - c.z1, 0, -1], [c.z2 - P.z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
          P.x += o[1] * (o[0] + R); P.z += o[2] * (o[0] + R);
        }
      }
    }
    P.x = Math.max(-140, Math.min(140, P.x)); P.z = Math.max(-140, Math.min(140, P.z));
    // Boden finden
    let g = 0;
    for (const c of W.colliders) if (c.on && c.top <= P.y + 0.4 && P.x > c.x1 - 0.15 && P.x < c.x2 + 0.15 && P.z > c.z1 - 0.15 && P.z < c.z2 + 0.15) g = Math.max(g, c.top);
    if (jumpQ && P.ground && free) { P.vy = 11.5; P.ground = false; beep(330, .06, 'sine', .03); }
    jumpQ = false;
    P.vy -= 32 * dt; P.y += P.vy * dt;
    if (P.y <= g) { P.y = g; P.vy = 0; P.ground = true; } else if (P.y > g + 0.05) P.ground = false;
    // Figur drehen & animieren
    const speed = Math.hypot(mx, mz);
    if (speed > 0.1) {
      const target = Math.atan2(mx, mz);
      let d = target - P.face; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      P.face += d * Math.min(1, dt * 12);
    }
    me.g.position.set(P.x, P.y, P.z); me.g.rotation.y = P.face;
    W.animChar(me, speed, dt, !P.ground);
    nameTag.position.set(P.x, P.y + 3.3, P.z);
  }
  function camera(dt) {
    const tx = P.x, ty = P.y + 2.2, tz = P.z;
    const cp = Math.cos(camPitch);
    const dir = v3b.set(Math.sin(camYaw) * cp, Math.sin(camPitch), Math.cos(camYaw) * cp);
    // Kamera nicht hinter Wände/Säulen verstecken
    ray.set(v3c.set(tx, ty, tz), dir); ray.far = camDist;
    const hit = ray.intersectObjects(W.occluders, false)[0];
    const dist = hit ? Math.max(1.5, hit.distance - 0.4) : camDist;
    const want = v3.set(tx + dir.x * dist, ty + dir.y * dist, tz + dir.z * dist);
    W.camera.position.lerp(want, Math.min(1, dt * (hit ? 25 : 10)));
    if (W.camera.position.y < 0.6) W.camera.position.y = 0.6;
    W.camera.lookAt(tx, ty, tz);
    W.sun.position.set(P.x + 30, 50, P.z + 20); W.sun.target.position.set(P.x, 0, P.z);
    const inShop = P.x > W.SHOP.x1 && P.x < W.SHOP.x2 && P.z > W.SHOP.z1 && P.z < W.SHOP.z2;
    W.shopRoof.visible = !inShop;
  }
  function triggers() {
    // Geldsammler
    const onCol = Math.hypot(P.x - W.COL.x, P.z - W.COL.z) < W.COL.r && P.y < 1;
    if (onCol && !colLock) {
      colLock = true;
      if (income() > 0 || S.bank > 0) S.collected++;
      if (S.bank >= 1) {
        const v = S.bank; earn(v); S.bank = 0;
        floatText('+' + eur(v), P.x, P.y + 3, P.z); beep(990, .1, 'triangle', .06); setTimeout(() => beep(1320, .12, 'triangle', .05), 80);
        checkQuest();
      }
    }
    if (!onCol) colLock = false;
    // Kauf-Felder
    let on = null;
    for (const p of padList) if (Math.abs(P.x - p.x) < p.w / 2 + 0.2 && Math.abs(P.z - p.z) < p.d / 2 + 0.2 && P.y < 1) on = p;
    if (on && padLock !== on) { padLock = on; buyPad(on); }
    if (!on) padLock = null;
  }
  function npcStep(dt) {
    for (const n of npcs) {
      const g = n.c.g;
      if (n.wait > 0) { n.wait -= dt; W.animChar(n.c, 0, dt, false); continue; }
      const dx = n.to[0] - g.position.x, dz = n.to[1] - g.position.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { n.to = WAY[Math.floor(Math.random() * WAY.length)]; n.wait = 1 + Math.random() * 4; continue; }
      g.position.x += dx / d * 3.2 * dt; g.position.z += dz / d * 3.2 * dt;
      g.rotation.y = Math.atan2(dx, dz);
      W.animChar(n.c, 3.2, dt, false);
    }
    // Kai winkt
    if (kaiWave > 0) { kaiWave -= dt; kai.shR.rotation.z = 2.6 + Math.sin(t0 * 14) * 0.3; kai.shR.rotation.x = 0; }
    else { kai.shR.rotation.z = 0; const nearKai = Math.hypot(P.x - COUNTER[0], P.z - COUNTER[1]) < 4; if (nearKai && !kai.greeted) { kai.greeted = true; kaiWave = 1.4; } if (!nearKai) kai.greeted = false; }
    kai.head.rotation.y = Math.sin(t0 * 0.7) * 0.3;
  }
  function animWorld(dt, now) {
    t0 += dt;
    // Schreibtische wachsen lassen, PCs aufploppen, RGB pulsieren
    D.forEach((d, i) => {
      const s = d.g.scale.x;
      if (s < 1) { const n = Math.min(1, s + dt * 2.6); const e = n < 1 ? n + Math.sin(n * Math.PI) * 0.15 : 1; d.g.scale.set(e, e, e); if (n >= 1) d.g.scale.set(1, 1, 1); }
      const ps = d.pc.scale.x; if (ps < 1) { const n = Math.min(1, ps + dt * 2.5); d.pc.scale.set(n, n, n); }
    });
    const hue = (t0 * 0.15) % 1;
    if (has('rgb')) W.rgbMat.color.setHSL(hue, 1, 0.55);
    W.fiberLeds.forEach((l, i) => l.material.color.set(Math.sin(t0 * 6 + i * 1.7) > 0 ? '#35d07f' : '#0f3d22'));
    W.colTop.material.emissive.setHSL(0.33, 0.7, S.bank >= 1 ? 0.15 + Math.sin(t0 * 5) * 0.08 : 0.05);
    W.colRing.rotation.z += dt * 2;
    W.rebStar.rotation.y += dt * 1.5; W.rebStar.position.y = 4.4 + Math.sin(t0 * 2) * 0.2;
    W.clouds.forEach(c => { c.position.x += dt * 1.2; if (c.position.x > 160) c.position.x = -160; });
    // Pfeil
    const q = QUESTS[S.quest], at = q && q.at && q.at();
    arrow.visible = !!at && $('modal').hidden;
    if (at) { arrow.position.set(at[0], 4.2 + Math.sin(t0 * 4) * 0.4, at[1]); arrow.rotation.y = t0 * 2; }
    // Felder pulsieren
    padList.forEach(p => { p.top.position.y = 0.12 + Math.sin(t0 * 4) * 0.03; });
  }
  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.1); last = now;
    // Geld verdienen
    const inc = income();
    if (has('auto')) earn(inc * dt); else S.bank += inc * dt;
    physics(dt); camera(dt); triggers(); npcStep(dt); animWorld(dt, now);
    hudT += dt; if (hudT > 0.15) { hudT = 0; updateHud(); findNear(); padColors(); }
    slowT += dt; if (slowT > 0.5) {
      slowT = 0;
      W.colLbl.userData.set([eur(S.bank), has('auto') ? 'Auto-Sammler aktiv' : 'Geldsammler'], { fg: '#7dff6b' });
      nameTag.userData.set(['Du', S.stars ? `${rank()} ★${S.stars}` : rank()]);
      checkQuest();
    }
    saveT += dt; if (saveT > 5) { saveT = 0; save(); }
    W.scaleLabels();
    W.renderer.render(W.scene, W.camera);
    requestAnimationFrame(tick);
  }

  /* ---------- Speichern & Laden ---------- */
  function save() {
    S.pos = [P.x, P.z]; S.last = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  }
  addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  addEventListener('pagehide', save);

  function loadWorld(reset) {
    D.forEach(d => W.scene.remove(d.g)); D.length = 0;
    W.colliders.forEach((c, i) => { if (c.desk !== undefined) c.on = false; });
    for (let i = W.colliders.length - 1; i >= 0; i--) if (W.colliders[i].desk !== undefined) W.colliders.splice(i, 1);
    S.desks.forEach((_, i) => refreshDesk(i, true));
    refreshPads(); applyUps(); fillOrders(); drawQuest();
    P.x = S.pos[0]; P.z = S.pos[1]; P.y = 0.12; P.vy = 0;
    if (reset) { P.x = 2; P.z = 14; }
    $('bSnd').textContent = S.sound ? 'Ton an' : 'Ton aus';
    updateHud();
  }

  function start(data) {
    let src = data && data.desks ? data : null;
    if (!src) try { src = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (src && src.desks) S = Object.assign(fresh(), src);
    window.claude?.hot?.snapshot?.(() => { S.pos = [P.x, P.z]; return S; });
    loadWorld();
    const away = Math.min((Date.now() - (S.last || Date.now())) / 1000, 7200);
    if (src && away > 60) {
      const v = income() * away * 0.5;
      if (v >= 1) { S.bank += v; setTimeout(() => toast(`Willkommen zurück! Deine PCs haben ${eur(v)} verdient. Hol es am Geldsammler ab.`, 'good'), 600); }
    }
    if (!src) setTimeout(openHelp, 400);
    W.camera.position.set(P.x + 6, 8, P.z + 10);
    $('loading').hidden = true;
    if (document.fonts) document.fonts.ready.then(() => W.redrawLabels());
    requestAnimationFrame(t => { last = t; tick(t); });
  }
  window.__pc = { get S() { return S; }, P, use, openShop, openDesk };
  const hot = window.claude?.hot;
  hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
