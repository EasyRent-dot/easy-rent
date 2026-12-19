/* PC Imperium – 3D-Welt: Szene, Figuren, Gebäude, Schreibtische, Kauf-Felder */

const W = {};
{
  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#8fd3ff');
  scene.fog = new THREE.Fog('#8fd3ff', 70, 170);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);

  const hemi = new THREE.HemisphereLight('#eaf6ff', '#6b8f4e', 0.75);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff4dc', 0.85);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 140;
  sun.shadow.bias = -0.0006;
  scene.add(sun, sun.target);

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  /* ---------- Helfer ---------- */
  const matCache = {};
  function mat(color, opt = {}) {
    const key = color + JSON.stringify(opt);
    if (!matCache[key]) matCache[key] = new THREE.MeshLambertMaterial(Object.assign({ color }, opt));
    return matCache[key];
  }
  const colliders = [], occluders = [];
  // Box mit Unterkante y; registriert optional einen Kollisionskörper
  function box(w, h, d, x, y, z, color, o = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat || mat(color, o.m));
    m.position.set(x, y + h / 2, z);
    m.castShadow = o.cast !== false;
    m.receiveShadow = true;
    (o.parent || scene).add(m);
    if (o.occ) occluders.push(m);
    if (o.collide) colliders.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, top: y + h, on: true });
    return m;
  }
  function cyl(rt, rb, h, x, y, z, color, seg = 12, parent = scene) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color));
    m.position.set(x, y + h / 2, z);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  const FONT = '"Lilita One", "Arial Black", sans-serif';

  /* Schild-Sprite mit Text, lässt sich neu zeichnen */
  const labels = [];
  function label(lines, o = {}) {
    const w = o.w || 512, h = o.h || 160;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const tex = new THREE.CanvasTexture(c);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    const s = o.scale || 3;
    spr.scale.set(s, s * h / w, 1);
    spr.userData.base = [s, s * h / w];
    spr.renderOrder = 5;
    let cur = null;
    spr.userData.set = (ls, opt = {}) => {
      const k = JSON.stringify([ls, opt]);
      if (k === cur) return; cur = k;
      const g = c.getContext('2d');
      g.clearRect(0, 0, w, h);
      const bg = opt.bg || o.bg || 'rgba(20,28,45,.78)';
      if (bg !== 'none') { g.fillStyle = bg; rr(g, 4, 4, w - 8, h - 8, 26); g.fill(); }
      const n = ls.length, big = o.size || 58;
      ls.forEach((t, i) => {
        const first = i === 0;
        const size = first ? big : big * 0.62;
        g.font = `${size}px ${FONT}`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        const y = n === 1 ? h / 2 + 3 : h / 2 + (i - (n - 1) / 2) * (big * 0.92) + 3;
        g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.35)';
        if (bg === 'none') g.strokeText(t, w / 2, y, w - 30);
        g.fillStyle = (first ? opt.fg || o.fg : opt.fg2 || o.fg2) || '#fff';
        g.fillText(t, w / 2, y, w - 30);
      });
      tex.needsUpdate = true;
    };
    spr.userData.set(lines);
    spr.userData.redraw = () => { const k = cur; cur = null; const [ls, op] = JSON.parse(k); spr.userData.set(ls, op); };
    labels.push(spr);
    return spr;
  }
  W.redrawLabels = () => labels.forEach(l => l.userData.redraw());
  // Schilder in der Nähe verkleinern, damit sie nicht den Blick verdecken
  const wp = new THREE.Vector3();
  W.scaleLabels = () => {
    for (const l of labels) {
      l.getWorldPosition(wp);
      const f = Math.min(1, Math.max(0.25, wp.distanceTo(camera.position) / 13));
      const [a, b] = l.userData.base;
      l.scale.set(a * f, b * f, 1);
    }
  };

  /* ---------- Boden & Wege ---------- */
  const grassTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6cc24a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = Math.random() < .5 ? '#62b843' : '#78cc55';
      g.fillRect(Math.random() * w, Math.random() * h, 3, 6);
    }
  });
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(60, 60);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ map: grassTex }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const pathTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#c9c2b4'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b3ab9b'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); }
    for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) { const x = (i * 48 + (r % 2) * 24) % w; g.beginPath(); g.moveTo(x, r * 32); g.lineTo(x, r * 32 + 32); g.stroke(); }
  });
  pathTex.wrapS = pathTex.wrapT = THREE.RepeatWrapping;
  function path(x1, z1, x2, z2) {
    const w = x2 - x1, d = z2 - z1;
    const t = pathTex.clone(); t.needsUpdate = true; t.repeat.set(w / 4, d / 4);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: t }));
    m.rotation.x = -Math.PI / 2; m.position.set(x1 + w / 2, 0.02, z1 + d / 2); m.receiveShadow = true; scene.add(m);
  }
  path(-6, -3, 16, 3);       // Studio → Laden
  path(2, -12, 7, -3);       // zur Auftragstafel
  path(-2, 3, 4, 30);        // Richtung Spawn / Wiese

  /* ---------- Dein PC-Studio (Grundstück) ---------- */
  const PLOT = { x1: -32, x2: -6, z1: -17, z2: 17 };
  W.PLOT = PLOT;
  const floorTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#e9e4da'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ddd6c8'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(13, 17);
  const pf = box(26, 0.12, 34, -19, 0, 0, '#fff', { mat: new THREE.MeshLambertMaterial({ map: floorTex }), collide: true, cast: false });
  const WALL = '#3a6fe0', WALLH = 1.3;
  box(26, WALLH, 0.5, -19, 0, -17, WALL, { collide: true });
  box(26, WALLH, 0.5, -19, 0, 17, WALL, { collide: true });
  box(0.5, WALLH, 34, -32, 0, 0, WALL, { collide: true });
  box(0.5, WALLH, 14, -6, 0, -10, WALL, { collide: true });
  box(0.5, WALLH, 14, -6, 0, 10, WALL, { collide: true });
  // Eingangstor
  box(0.7, 4.6, 0.7, -6, 0, -3.4, '#21345c', { collide: true, occ: true });
  box(0.7, 4.6, 0.7, -6, 0, 3.4, '#21345c', { collide: true, occ: true });
  box(0.9, 1.4, 7.6, -6, 4.2, 0, '#21345c', { occ: true });
  const gateSign = label(['DEIN PC-STUDIO'], { w: 768, h: 128, scale: 6.4, bg: '#ffc21a', fg: '#21345c', size: 78 });
  gateSign.position.set(-6, 6.4, 0);
  scene.add(gateSign);

  /* RGB-Leisten (Upgrade) */
  const rgbStrips = [];
  const rgbMat = new THREE.MeshBasicMaterial({ color: '#ff3d9a' });
  [[26, 0.12, 0.55, -19, WALLH, -17], [26, 0.12, 0.55, -19, WALLH, 17], [0.55, 0.12, 34, -32, WALLH, 0]].forEach(a => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(a[0], a[1], a[2]), rgbMat);
    m.position.set(a[3], a[4] + 0.06, a[5]); m.visible = false; scene.add(m); rgbStrips.push(m);
  });

  /* Klimaanlage (Upgrade) */
  const acGroup = new THREE.Group(); acGroup.visible = false; scene.add(acGroup);
  [[-24, -16.4], [-14, -16.4], [-24, 16.4], [-14, 16.4]].forEach(([x, z]) => {
    box(2.2, 0.9, 0.6, x, 1.6, z, '#f2f4f7', { parent: acGroup });
    for (let i = 0; i < 4; i++) box(1.8, 0.05, 0.62, x, 1.7 + i * 0.15, z, '#b9c1cc', { parent: acGroup, cast: false });
  });

  /* Glasfaser-Schrank (Upgrade) */
  const fiberGroup = new THREE.Group(); fiberGroup.visible = false; scene.add(fiberGroup);
  box(1.4, 2.6, 1.2, -30.8, 0.12, 0, '#1d2230', { parent: fiberGroup });
  const fiberLeds = [];
  for (let i = 0; i < 8; i++) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.9), new THREE.MeshBasicMaterial({ color: '#35d07f' }));
    l.position.set(-30.08, 0.5 + i * 0.28, 0); fiberGroup.add(l); fiberLeds.push(l);
  }
  const fiberLbl = label(['Glasfaser'], { scale: 2.2, h: 110, size: 60 }); fiberLbl.position.set(-30.8, 3.3, 0); fiberGroup.add(fiberLbl);

  /* Solardach (Upgrade): Paneele hinter dem Studio */
  const solarGroup = new THREE.Group(); solarGroup.visible = false; scene.add(solarGroup);
  const solarTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#1b3d8f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8fb3ff'; g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); }
  });
  for (let i = 0; i < 5; i++) {
    const z = -12 + i * 6;
    box(0.3, 2.2, 0.3, -35, 0, z, '#8a93a3', { parent: solarGroup });
    const p = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 4.8), new THREE.MeshLambertMaterial({ map: solarTex }));
    p.position.set(-35, 2.4, z); p.rotation.z = -0.5; p.castShadow = true; solarGroup.add(p);
  }

  /* Leuchtreklame (Upgrade) */
  const neonGroup = new THREE.Group(); neonGroup.visible = false; scene.add(neonGroup);
  box(0.4, 7, 0.4, -32, 0, -8, '#21345c', { parent: neonGroup });
  box(0.4, 7, 0.4, -32, 0, 8, '#21345c', { parent: neonGroup });
  const neonSign = label(['PC IMPERIUM'], { w: 1024, h: 192, scale: 16, bg: '#14102b', fg: '#ff4fd8', size: 140 });
  neonSign.position.set(-32, 8.6, 0); neonGroup.add(neonSign);

  /* ---------- Geldsammler ---------- */
  const COL = { x: -9, z: 0, r: 1.6 };
  W.COL = COL;
  const colBase = cyl(1.7, 1.8, 0.22, COL.x, 0.1, COL.z, '#21345c', 24);
  const colTop = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.06, 24), new THREE.MeshLambertMaterial({ color: '#4cc93a', emissive: '#1d5e14' }));
  colTop.position.set(COL.x, 0.35, COL.z); scene.add(colTop);
  const colLbl = label(['0 €', 'Geldsammler'], { scale: 3.4, fg: '#7dff6b' }); colLbl.position.set(COL.x, 3, COL.z); scene.add(colLbl);
  const colRing = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.08, 8, 32), new THREE.MeshBasicMaterial({ color: '#ffc21a' }));
  colRing.rotation.x = Math.PI / 2; colRing.position.set(COL.x, 1.8, COL.z); colRing.visible = false; scene.add(colRing);
  colliders.push({ x1: COL.x - 1.7, x2: COL.x + 1.7, z1: COL.z - 1.7, z2: COL.z + 1.7, top: 0.38, on: true });

  /* ---------- Schreibtische ---------- */
  const DESK_POS = [[-19, -4], [-19, 4], [-19, -12], [-19, 12], [-29, -4], [-29, 4], [-29, -12], [-29, 12]];
  W.DESK_POS = DESK_POS;

  const screenTex = {
    game: canvasTex(256, 160, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3aa0ff'); gr.addColorStop(1, '#bfe6ff');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#3c8f3a'; g.beginPath(); g.moveTo(0, 120); g.lineTo(60, 70); g.lineTo(110, 110); g.lineTo(170, 55); g.lineTo(256, 115); g.lineTo(256, 160); g.lineTo(0, 160); g.fill();
      g.fillStyle = '#ffdc4a'; g.beginPath(); g.arc(205, 35, 16, 0, 7); g.fill();
      g.fillStyle = '#ff3d7f'; g.fillRect(118, 112, 18, 24);
      g.fillStyle = '#fff'; g.font = 'bold 16px sans-serif'; g.fillText('LEVEL 7', 10, 22);
    }),
    desk: canvasTex(256, 160, (g, w, h) => {
      g.fillStyle = '#1f5bd8'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff'; g.fillRect(30, 30, 110, 70); g.fillStyle = '#d8e2f5'; g.fillRect(30, 30, 110, 12);
      g.fillStyle = '#ffd84a'; g.fillRect(160, 60, 70, 60);
      g.fillStyle = '#14223f'; g.fillRect(0, 144, w, 16);
      g.fillStyle = '#9fb7e6'; for (let i = 0; i < 4; i++) g.fillRect(40, 52 + i * 11, 80 - i * 12, 5);
    }),
    hot: canvasTex(256, 160, (g, w, h) => {
      g.fillStyle = '#7a1010'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffdc4a'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('ZU HEISS!', w / 2, 92);
    }),
    off: null
  };

  function makeDesk(i) {
    const [x, z] = DESK_POS[i];
    const g = new THREE.Group(); g.position.set(x, 0.12, z); scene.add(g);
    // Tisch (Monitor schaut nach +x)
    const top = box(1.9, 0.12, 3.6, 0, 0.88, 0, '#7a5534', { parent: g });
    [[-0.8, -1.65], [0.8, -1.65], [-0.8, 1.65], [0.8, 1.65]].forEach(([a, b]) => box(0.14, 0.88, 0.14, a, 0, b, '#3b2a1a', { parent: g }));
    // Monitor
    box(0.5, 0.05, 0.5, -0.45, 1.0, -0.35, '#22262f', { parent: g });
    box(0.1, 0.45, 0.1, -0.45, 1.0, -0.35, '#22262f', { parent: g });
    box(0.1, 0.95, 1.7, -0.45, 1.35, -0.35, '#16181e', { parent: g });
    const screenMat = new THREE.MeshBasicMaterial({ color: '#0b0d12' });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.82), screenMat);
    scr.rotation.y = Math.PI / 2; scr.position.set(-0.39, 1.825, -0.35); g.add(scr);
    // Tastatur & Maus
    box(0.45, 0.05, 1.1, 0.35, 1.0, -0.35, '#2a2f3a', { parent: g });
    box(0.25, 0.05, 0.16, 0.35, 1.0, 0.45, '#2a2f3a', { parent: g });
    // Stuhl
    const chair = new THREE.Group(); chair.position.set(1.7, 0, -0.35); g.add(chair);
    box(0.8, 0.12, 0.8, 0, 0.6, 0, '#1d2130', { parent: chair });
    box(0.14, 1.0, 0.8, 0.38, 0.7, 0, '#1d2130', { parent: chair });
    box(0.1, 0.6, 0.1, 0, 0, 0, '#555c6b', { parent: chair });
    box(0.7, 0.06, 0.1, 0, 0, 0, '#555c6b', { parent: chair });
    box(0.1, 0.06, 0.7, 0, 0, 0, '#555c6b', { parent: chair });
    const stripe = box(0.16, 0.6, 0.2, 0.39, 0.95, 0, '#ff3d7f', { parent: chair, cast: false });
    // PC-Platz
    const pc = new THREE.Group(); pc.position.set(-0.2, 1.0, 1.05); g.add(pc);
    const lbl = label(['Leer'], { scale: 3.6, h: 170 }); lbl.position.set(0, 3.6, 0); g.add(lbl);
    colliders.push({ x1: x - 0.95, x2: x + 0.95, z1: z - 1.8, z2: z + 1.8, top: 1.12, on: true, desk: i });
    g.scale.set(0.01, 0.01, 0.01);
    return { g, pc, scr, screenMat, lbl, stripe, fans: [], rgb: [], born: performance.now() };
  }

  /* 3D-Modell eines PCs aus seinen Teilen */
  function buildPCModel(d, parts, st) {
    while (d.pc.children.length) d.pc.remove(d.pc.children[0]);
    d.fans = []; d.rgb = [];
    const P = k => parts[k] ? PART[parts[k]] : null;
    const S = 1.35, p = d.pc;
    const cs = P('case');
    const inner = new THREE.Group(); inner.scale.set(S, S, S); p.add(inner);
    const rc = k => { const q = P(k); return q ? RARITY[q.t].c : '#888'; };
    const em = c => new THREE.MeshBasicMaterial({ color: c });
    if (P('mb')) box(0.03, 0.75, 0.82, -0.2, 0.15, 0, '#1b1f27', { parent: inner, m: {} }).material = mat(P('mb').t > 3 ? '#20232c' : '#1f6b3a');
    if (P('cpu')) box(0.06, 0.14, 0.14, -0.17, 0.62, 0.05, '#c9ced8', { parent: inner });
    if (P('cool')) {
      const c = P('cool');
      if (c.t >= 3) { // Wasserkühlung
        const blk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 16), em(rc('cool'))); blk.rotation.z = Math.PI / 2; blk.position.set(-0.12, 0.69, 0.05); inner.add(blk); d.rgb.push(blk);
        box(0.06, 0.06, 0.6, -0.05, 0.95, 0, '#2b2f3a', { parent: inner });
      } else {
        box(0.16, 0.2 + c.t * 0.05, 0.18, -0.08, 0.58, 0.05, '#9aa3b2', { parent: inner });
        const f = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 10), mat('#2a2f3a')); f.rotation.z = Math.PI / 2; f.position.set(0.01, 0.68, 0.05); inner.add(f); d.fans.push(f);
      }
    }
    if (P('ram')) for (let i = 0; i < 2; i++) {
      const r = P('ram');
      const m = box(0.1, 0.26, 0.03, -0.12, 0.55, -0.15 - i * 0.06, '#2a2f3a', { parent: inner });
      if (r.t >= 3) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.035), em(rc('ram'))); l.position.set(-0.12, 0.83, -0.15 - i * 0.06); inner.add(l); d.rgb.push(l); }
    }
    if (P('gpu')) {
      const gp = P('gpu');
      const len = 0.45 + gp.t * 0.04;
      box(0.2, 0.12, len, -0.07, 0.36, 0, '#22262f', { parent: inner });
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.025, len), em(rc('gpu'))); s.position.set(-0.07, 0.47, 0); inner.add(s); d.rgb.push(s);
      for (let i = 0; i < 2; i++) {
        const f = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 10), mat('#3b404c')); f.position.set(-0.07, 0.355, -len / 4 + i * len / 2); inner.add(f); d.fans.push(f);
      }
    }
    if (P('ssd')) box(0.12, 0.02, 0.12, -0.12, 0.25, -0.28, RARITY[P('ssd').t].c, { parent: inner });
    if (P('psu')) box(0.36, 0.18, 0.34, 0, 0.02, 0.22, '#2a2f3a', { parent: inner });
    if (cs) {
      const col = ['#d8d2c4', '#22252c', '#e9edf2', '#14161c', '#1b1f27', '#f4f6f8', '#2a1e12', '#0e1424'][cs.t];
      const glass = cs.t >= 3;
      const W_ = 0.5, H = 1.0, D = 1.0;
      box(W_, 0.04, D, 0, 0, 0, col, { parent: inner });
      box(W_, 0.04, D, 0, H - 0.04, 0, col, { parent: inner });
      box(0.04, H, D, -W_ / 2, 0, 0, col, { parent: inner });
      box(W_, H, 0.04, 0, 0, -D / 2, col, { parent: inner });
      box(W_, H, 0.04, 0, 0, D / 2, col, { parent: inner });
      if (glass) {
        const gl = new THREE.Mesh(new THREE.BoxGeometry(0.02, H - 0.08, D - 0.08), new THREE.MeshLambertMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.22 }));
        gl.position.set(W_ / 2, H / 2, 0); inner.add(gl);
        // RGB-Rahmen
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, D), em(RARITY[cs.t].c)); rim.position.set(W_ / 2, H - 0.06, 0); inner.add(rim); d.rgb.push(rim);
      } else {
        box(0.04, H, D, W_ / 2, 0, 0, col, { parent: inner });
        const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 16), mat('#2a2f3a')); vent.rotation.z = Math.PI / 2; vent.position.set(W_ / 2 + 0.02, 0.62, 0.15); inner.add(vent);
      }
      // Frontlüfter
      for (let i = 0; i < (cs.t >= 2 ? 2 : 1); i++) {
        const f = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 16), em(cs.t >= 2 ? RARITY[cs.t].c : '#555')); f.position.set(0, 0.65 - i * 0.3, D / 2 + 0.03); inner.add(f);
        if (cs.t >= 2) d.rgb.push(f);
      }
      box(0.05, 0.05, 0.02, 0.15, 0.88, D / 2 + 0.01, st && st.ok ? '#35d07f' : '#ff4040', { parent: inner, cast: false });
    }
    // Bildschirm
    if (st && st.ok) { d.screenMat.map = st.hot ? screenTex.hot : st.hasGpu ? screenTex.game : screenTex.desk; d.screenMat.color.set('#ffffff'); }
    else { d.screenMat.map = null; d.screenMat.color.set('#0b0d12'); }
    d.screenMat.needsUpdate = true;
    p.scale.set(0.6, 0.6, 0.6);
    d.pop = performance.now();
  }

  /* ---------- Kauf-Felder (wie im Tycoon) ---------- */
  const pads = [];
  function makePad(x, z, w, d, lines) {
    const g = new THREE.Group(); g.position.set(x, 0.12, z); scene.add(g);
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.1, d + 0.3), mat('#21345c')); base.position.y = 0.05; g.add(base);
    const topMat = new THREE.MeshLambertMaterial({ color: '#4cc93a', emissive: '#145a0c' });
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), topMat); top.position.y = 0.12; top.receiveShadow = true; g.add(top);
    const lbl = label(lines, { scale: 3.6, h: 170 }); lbl.position.y = 2.6; g.add(lbl);
    const pad = { g, top, topMat, lbl, x, z, w, d };
    pads.push(pad);
    return pad;
  }
  function removePad(p) { scene.remove(p.g); pads.splice(pads.indexOf(p), 1); }

  /* ---------- Laden ---------- */
  const SHOP = { x1: 16, x2: 32, z1: -9, z2: 9 };
  W.SHOP = SHOP;
  const shopFloor = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f5f1e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b3a5c'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  });
  shopFloor.wrapS = shopFloor.wrapT = THREE.RepeatWrapping; shopFloor.repeat.set(8, 9);
  box(16, 0.12, 18, 24, 0, 0, '#fff', { mat: new THREE.MeshLambertMaterial({ map: shopFloor }), collide: true, cast: false });
  const SW = '#ff7a1a', SH = 5;
  box(0.5, SH, 18, 32, 0, 0, SW, { collide: true, occ: true });
  box(16, SH, 0.5, 24, 0, -9, SW, { collide: true, occ: true });
  box(16, SH, 0.5, 24, 0, 9, SW, { collide: true, occ: true });
  box(0.5, SH, 5, 16, 0, -6.5, SW, { collide: true, occ: true });
  box(0.5, SH, 5, 16, 0, 6.5, SW, { collide: true, occ: true });
  box(0.5, 1.2, 8, 16, SH - 1.2, 0, SW, { occ: true });
  // Schaufenster-Streifen
  box(0.55, 0.4, 18.2, 16, 0, 0, '#c75100', { cast: false });
  const roof = new THREE.Group(); scene.add(roof);
  box(17.4, 0.5, 19.4, 24, SH, 0, '#fff4e6', { parent: roof });
  for (let i = 0; i < 9; i++) box(1.2, 0.3, 19.6, 17 + i * 1.9, SH + 0.5, 0, i % 2 ? '#fff' : '#ff3d4a', { parent: roof });
  W.shopRoof = roof;
  const shopSign = label(['PC-TEILE LADEN'], { w: 1024, h: 160, scale: 12, bg: '#21345c', fg: '#ffc21a', size: 110 });
  shopSign.position.set(15.4, SH + 1.6, 0); scene.add(shopSign);
  // Theke
  box(1.4, 1.15, 7, 24.5, 0.12, 0, '#2f9bff', { collide: true });
  box(1.6, 0.1, 7.2, 24.5, 1.27, 0, '#e8edf5');
  // Kasse
  box(0.6, 0.4, 0.8, 24.5, 1.37, -2.4, '#2a2f3a');
  box(0.05, 0.3, 0.6, 24.2, 1.6, -2.4, '#7dff6b');
  // Regale mit Teile-Kartons
  const SHELF_COLS = RARITY.map(r => r.c);
  function shelf(x, z, rotY) {
    const g = new THREE.Group(); g.position.set(x, 0.12, z); g.rotation.y = rotY; scene.add(g);
    box(4.5, 3.4, 0.9, 0, 0, 0, '#e3d5bf', { parent: g });
    for (let r = 0; r < 4; r++) {
      box(4.4, 0.08, 1, 0, 0.3 + r * 0.8, 0.05, '#c9b48a', { parent: g });
      for (let i = 0; i < 6; i++) {
        const c = SHELF_COLS[(r * 6 + i + Math.floor(x)) % SHELF_COLS.length];
        const s = 0.35 + Math.random() * 0.2;
        box(0.5, s, 0.6, -1.85 + i * 0.74, 0.38 + r * 0.8, 0.12, '#c99a5b', { parent: g, cast: false });
        box(0.51, 0.08, 0.61, -1.85 + i * 0.74, 0.38 + r * 0.8 + s * 0.45, 0.12, c, { parent: g, cast: false });
      }
    }
  }
  shelf(22, -8.2, 0); shelf(27.5, -8.2, 0); shelf(22, 8.2, Math.PI); shelf(27.5, 8.2, Math.PI); shelf(31.2, 0, -Math.PI / 2);
  colliders.push({ x1: 19.5, x2: 30, z1: -9, z2: -7.6, top: 3.5, on: true }, { x1: 19.5, x2: 30, z1: 7.6, z2: 9, top: 3.5, on: true }, { x1: 30.6, x2: 32, z1: -2.3, z2: 2.3, top: 3.5, on: true });
  // Ausstellungs-PC im Laden
  const showDesk = { pc: new THREE.Group(), screenMat: new THREE.MeshBasicMaterial(), fans: [], rgb: [] };
  showDesk.pc.position.set(20, 0.12, -6); scene.add(showDesk.pc);
  box(1.2, 0.9, 1.6, 20, 0.12, -6, '#21345c', { collide: true });
  showDesk.pc.position.y = 1.02;

  /* ---------- Auftragstafel ---------- */
  const BOARD = { x: 4.5, z: -13 };
  W.BOARD = BOARD;
  box(0.3, 4, 0.3, 1.5, 0, -13.5, '#6e5236', { collide: true });
  box(0.3, 4, 0.3, 7.5, 0, -13.5, '#6e5236', { collide: true });
  const boardTex = canvasTex(512, 320, (g, w, h) => {
    g.fillStyle = '#a7774a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#21345c'; g.fillRect(0, 0, w, 70);
    g.fillStyle = '#ffc21a'; g.font = `52px ${FONT}`; g.textAlign = 'center'; g.fillText('AUFTRÄGE', w / 2, 54);
    const cols = ['#fff7b0', '#d6f0ff', '#ffd6e8'];
    for (let i = 0; i < 3; i++) {
      g.save(); g.translate(90 + i * 165, 190); g.rotate((i - 1) * 0.06);
      g.fillStyle = cols[i]; g.fillRect(-65, -85, 130, 170);
      g.fillStyle = '#e2443a'; g.beginPath(); g.arc(0, -75, 8, 0, 7); g.fill();
      g.fillStyle = '#5b6478'; for (let j = 0; j < 5; j++) g.fillRect(-48, -45 + j * 24, 96 - (j % 2) * 30, 7);
      g.restore();
    }
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3, 0.25), [mat('#6e5236'), mat('#6e5236'), mat('#6e5236'), mat('#6e5236'), new THREE.MeshLambertMaterial({ map: boardTex }), mat('#6e5236')]);
  board.position.set(4.5, 2.6, -13.5); board.castShadow = true; scene.add(board); occluders.push(board);
  colliders.push({ x1: 1.3, x2: 7.7, z1: -13.7, z2: -13.3, top: 4.1, on: true });

  /* ---------- Deko: Bäume, Laternen, Wolken, Bänke ---------- */
  function tree(x, z, s = 1) {
    cyl(0.25 * s, 0.35 * s, 2.2 * s, x, 0, z, '#7a5534', 8);
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7 * s, 0), mat(Math.random() < .5 ? '#3f9e3a' : '#4fb847', { flatShading: true }));
    leaf.position.set(x, 3.2 * s, z); leaf.castShadow = true; scene.add(leaf);
    const l2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 * s, 0), mat('#5cc451', { flatShading: true }));
    l2.position.set(x + 0.5 * s, 4.3 * s, z - 0.3 * s); l2.castShadow = true; scene.add(l2);
    colliders.push({ x1: x - 0.4 * s, x2: x + 0.4 * s, z1: z - 0.4 * s, z2: z + 0.4 * s, top: 5, on: true });
  }
  const occupied = (x, z) => (x > -38 && x < 36 && z > -20 && z < 20) || (Math.abs(x) < 8 && z > 0 && z < 34);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) {
    const x = -90 + rnd() * 180, z = -80 + rnd() * 160;
    if (!occupied(x, z)) tree(x, z, 0.8 + rnd() * 0.7);
  }
  [[-2, -4], [12, 4], [-2, 4], [12, -4]].forEach(([x, z]) => {
    cyl(0.12, 0.15, 4, x, 0, z, '#2a2f3a', 8);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff3b0' }));
    b.position.set(x, 4.2, z); scene.add(b);
    colliders.push({ x1: x - 0.2, x2: x + 0.2, z1: z - 0.2, z2: z + 0.2, top: 4.5, on: true });
  });
  function bench(x, z, r) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; scene.add(g);
    box(2.4, 0.15, 0.7, 0, 0.55, 0, '#a7774a', { parent: g });
    box(2.4, 0.6, 0.12, 0, 0.7, -0.3, '#a7774a', { parent: g });
    box(0.12, 0.55, 0.6, -1, 0, 0, '#2a2f3a', { parent: g });
    box(0.12, 0.55, 0.6, 1, 0, 0, '#2a2f3a', { parent: g });
  }
  bench(-1, 10, Math.PI / 2); bench(5, 14, -Math.PI / 2);
  // Brunnen am Spawn
  cyl(2.6, 2.8, 0.7, 1, 0, 20, '#b9c1cc', 24);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.1, 24), new THREE.MeshLambertMaterial({ color: '#3aa0ff', emissive: '#0b3a73' }));
  water.position.set(1, 0.66, 20); scene.add(water);
  cyl(0.4, 0.5, 1.8, 1, 0.6, 20, '#b9c1cc', 12);
  colliders.push({ x1: -1.6, x2: 3.6, z1: 17.4, z2: 22.6, top: 0.7, on: true });

  /* Neustart-Säule */
  const REB = { x: 12, z: 22 };
  W.REB = REB;
  cyl(2, 2.3, 0.4, REB.x, 0, REB.z, '#21345c', 6);
  const rebCol = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 3.2, 6), new THREE.MeshLambertMaterial({ color: '#ffc21a', emissive: '#6b4a00' }));
  rebCol.position.set(REB.x, 2, REB.z); rebCol.castShadow = true; scene.add(rebCol);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.8, 0), new THREE.MeshBasicMaterial({ color: '#fff3b0' }));
  star.position.set(REB.x, 4.4, REB.z); scene.add(star);
  const rebLbl = label(['Neustart', 'Imperium-Sterne'], { scale: 3.2, fg: '#ffc21a' }); rebLbl.position.set(REB.x, 6, REB.z); scene.add(rebLbl);
  colliders.push({ x1: REB.x - 0.8, x2: REB.x + 0.8, z1: REB.z - 0.8, z2: REB.z + 0.8, top: 5, on: true });
  W.rebStar = star;

  const clouds = [];
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(4 + rnd() * 4, 1.4 + rnd(), 3 + rnd() * 3), new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#bbb' }));
      c.position.set(j * 3 - 4, rnd(), rnd() * 2); g.add(c);
    }
    g.position.set(-150 + rnd() * 300, 32 + rnd() * 14, -120 + rnd() * 240);
    scene.add(g); clouds.push(g);
  }

  /* ---------- Blockfiguren ---------- */
  function faceTex(skin) {
    return canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = skin; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1b1f27'; g.beginPath(); g.ellipse(42, 54, 8, 13, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(86, 54, 8, 13, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(44, 49, 3, 0, 7); g.fill(); g.beginPath(); g.arc(88, 49, 3, 0, 7); g.fill();
      g.strokeStyle = '#1b1f27'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(64, 74, 22, 0.25, Math.PI - 0.25); g.stroke();
    });
  }
  function makeChar(c) {
    const g = new THREE.Group();
    const part = (w, h, d, color, px, py, pz, parent, m) => {
      const ms = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m || mat(color));
      ms.position.set(px, py, pz); ms.castShadow = true; parent.add(ms); return ms;
    };
    const hipL = new THREE.Group(); hipL.position.set(-0.24, 0.9, 0); g.add(hipL);
    const hipR = new THREE.Group(); hipR.position.set(0.24, 0.9, 0); g.add(hipR);
    part(0.46, 0.9, 0.5, c.pants, 0, -0.45, 0, hipL);
    part(0.46, 0.9, 0.5, c.pants, 0, -0.45, 0, hipR);
    part(0.48, 0.16, 0.56, c.shoes || '#1b1f27', 0, -0.84, 0.03, hipL);
    part(0.48, 0.16, 0.56, c.shoes || '#1b1f27', 0, -0.84, 0.03, hipR);
    part(1.0, 0.95, 0.52, c.shirt, 0, 1.37, 0, g);
    if (c.logo) part(0.4, 0.3, 0.02, c.logo, 0, 1.5, 0.27, g);
    const shL = new THREE.Group(); shL.position.set(-0.74, 1.78, 0); g.add(shL);
    const shR = new THREE.Group(); shR.position.set(0.74, 1.78, 0); g.add(shR);
    part(0.46, 0.4, 0.5, c.shirt, 0, -0.18, 0, shL); part(0.44, 0.58, 0.46, c.skin, 0, -0.66, 0, shL);
    part(0.46, 0.4, 0.5, c.shirt, 0, -0.18, 0, shR); part(0.44, 0.58, 0.46, c.skin, 0, -0.66, 0, shR);
    const head = new THREE.Group(); head.position.set(0, 2.2, 0); g.add(head);
    const sm = mat(c.skin);
    const fm = new THREE.MeshLambertMaterial({ map: faceTex(c.skin) });
    part(0.74, 0.7, 0.7, null, 0, 0.0, 0, head, [sm, sm, sm, sm, fm, sm]);
    if (c.hair) {
      part(0.8, 0.22, 0.76, c.hair, 0, 0.36, -0.01, head);
      part(0.8, 0.5, 0.18, c.hair, 0, 0.15, -0.34, head);
    }
    if (c.cap) { part(0.82, 0.22, 0.8, c.cap, 0, 0.42, 0, head); part(0.7, 0.06, 0.4, c.cap, 0, 0.32, 0.5, head); }
    if (c.headset) { part(0.08, 0.3, 0.3, '#1b1f27', -0.41, 0.02, 0, head); part(0.08, 0.3, 0.3, '#1b1f27', 0.41, 0.02, 0, head); part(0.9, 0.08, 0.12, '#1b1f27', 0, 0.42, 0, head); }
    scene.add(g);
    return { g, hipL, hipR, shL, shR, head, phase: 0 };
  }
  function animChar(ch, speed, dt, air) {
    ch.phase += dt * (4 + speed * 1.1);
    const a = air ? 0.5 : Math.min(speed / 7, 1) * 0.75;
    const s = Math.sin(ch.phase) * a;
    ch.hipL.rotation.x = s; ch.hipR.rotation.x = -s;
    ch.shL.rotation.x = -s; ch.shR.rotation.x = s;
    if (air) { ch.shL.rotation.z = -0.5; ch.shR.rotation.z = 0.5; } else { ch.shL.rotation.z = 0; ch.shR.rotation.z = 0; }
  }

  Object.assign(W, {
    renderer, scene, camera, sun, colliders, occluders, box, label, mat, makeDesk, buildPCModel, makePad, removePad, pads,
    makeChar, animChar, rgbStrips, rgbMat, acGroup, fiberGroup, fiberLeds, solarGroup, neonGroup, colLbl, colTop, colRing,
    clouds, showDesk, water
  });
}
