// PC Imperium – die 3D-Welt
import { THREE, scene, M, glow, RB, G, add, group, canvasTex, rr, FONT, label } from './gfx.js';
import { RARITY, PART } from './data.js';

export const colliders = [];   // {x1,x2,z1,z2,top}
export const clickables = [];  // {obj, act}
export const animated = [];    // Funktionen (dt, t)
const col = (x1, x2, z1, z2, top = 3) => { const c = { x1, x2, z1, z2, top }; colliders.push(c); return c; };
const click = (obj, act) => { obj.traverse(o => o.userData.act = act); clickables.push(obj); };

export const BOUNDS = { x1: -38, x2: 34, z1: -15, z2: 12.5 };
export const SPAWN = [2, 6];

/* ================= Boden ================= */
const grassTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#69bf45'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const c = Math.random() < 0.5 ? '120,205,80' : '90,170,60';
    gr.addColorStop(0, `rgba(${c},.35)`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(70,150,50,.5)' : 'rgba(150,220,100,.45)';
    g.fillRect(Math.random() * w, Math.random() * h, 2, 5);
  }
});
grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(40, 40);
const ground = add(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95, envMapIntensity: 0.3 }), 0, 0, 0, scene, { rx: -Math.PI / 2, cast: false });
ground.userData.ground = true;

/* Wege aus Pflastersteinen */
const stoneTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#b9b1a2'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) {
    const ox = (y % 2) * 21, px = x * 43 + ox - 10, py = y * 32;
    const l = 200 + Math.random() * 30;
    g.fillStyle = `rgb(${l},${l - 6},${l - 18})`; rr(g, px + 2, py + 2, 39, 28, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, px + 4, py + 3, 33, 8, 4); g.fill();
  }
});
stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping;
function path(x1, z1, x2, z2) {
  const w = x2 - x1, d = z2 - z1, t = stoneTex.clone(); t.needsUpdate = true; t.repeat.set(w / 3, d / 3);
  add(RB(w, 0.12, d, 0.05), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, envMapIntensity: 0.4 }), x1 + w / 2, 0.0, z1 + d / 2, scene, { cast: false });
}
path(-8, -2.2, -3, 2.2);     // Platz → Studio
path(8, 2, 33, 6.5);         // Platz → Laden
path(-2, 4, 6, 12.5);        // Spawn
path(0.2, -8.6, 3.8, -6.6);  // Platz → Statue

/* Runder Platz mit Brunnen */
const plazaTex = stoneTex.clone(); plazaTex.needsUpdate = true; plazaTex.repeat.set(5, 5);
add(G.cyl(7.5, 7.5, 0.14, 48), new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.85, envMapIntensity: 0.4 }), 2, 0.0, 0, scene, { cast: false });
add(G.cyl(7.7, 7.7, 0.1, 48), M('#8f887a'), 2, -0.01, 0, scene, { cast: false });
// Brunnen
add(G.cyl(2.6, 2.8, 0.7, 32), M('#d9d3c7', { r: 0.6 }), 2, 0.35, 0);
add(G.tor(2.6, 0.18, 48), M('#e6e0d4', { r: 0.6 }), 2, 0.72, 0, scene, { rx: Math.PI / 2 });
const water = add(G.cyl(2.45, 2.45, 0.06, 40), new THREE.MeshStandardMaterial({ color: '#2f9bff', roughness: 0.05, metalness: 0.2, envMapIntensity: 1.6, emissive: '#0b4a8a', emissiveIntensity: 0.5 }), 2, 0.72, 0, scene, { cast: false });
add(G.cyl(0.35, 0.5, 1.4, 16), M('#d9d3c7'), 2, 1.2, 0);
add(G.cyl(1.1, 0.7, 0.25, 24), M('#d9d3c7'), 2, 1.9, 0);
const fountainTop = add(G.sph(0.35, 16), new THREE.MeshStandardMaterial({ color: '#9fdcff', roughness: 0.05, emissive: '#5fc8ff', emissiveIntensity: 0.6, transparent: true, opacity: 0.85 }), 2, 2.3, 0);
const drops = [];
for (let i = 0; i < 10; i++) {
  const d = add(G.sph(0.09, 8), new THREE.MeshStandardMaterial({ color: '#bfe8ff', emissive: '#7fd0ff', emissiveIntensity: 0.6, transparent: true, opacity: 0.9 }), 2, 2, 0, scene, { cast: false });
  d.userData.a = i / 10 * Math.PI * 2; d.userData.o = i / 10; drops.push(d);
}
animated.push((dt, t) => {
  water.position.y = 0.72 + Math.sin(t * 2) * 0.012;
  fountainTop.scale.setScalar(1 + Math.sin(t * 6) * 0.1);
  for (const d of drops) {
    const k = (t * 0.7 + d.userData.o) % 1, a = d.userData.a, r = 0.3 + k * 1.6;
    d.position.set(2 + Math.cos(a) * r, 2.3 + k * 1.6 - k * k * 3.2, Math.sin(a) * r);
  }
});
col(-0.8, 4.8, -2.8, 2.8, 0.75);

/* Bänke & Laternen */
function bench(x, z, ry) {
  const g = group(x, 0.07, z); g.rotation.y = ry;
  const wood = M('#c48a55', { r: 0.55 }), iron = M('#2c3140', { m: 0.6, r: 0.4 });
  for (let i = 0; i < 3; i++) add(RB(2.2, 0.09, 0.2, 0.04, 3), wood, 0, 0.52, -0.2 + i * 0.22, g);
  for (let i = 0; i < 2; i++) add(RB(2.2, 0.16, 0.07, 0.035, 3), wood, 0, 0.8 + i * 0.24, -0.36 - i * 0.04, g, { rx: -0.18 });
  [-1, 1].forEach(s => {
    add(RB(0.09, 0.5, 0.09, 0.04), iron, s * 0.95, 0.25, 0.18, g);
    add(RB(0.09, 1.0, 0.09, 0.04), iron, s * 0.95, 0.5, -0.32, g, { rx: -0.1 });
    add(RB(0.1, 0.08, 0.62, 0.04), iron, s * 0.95, 0.7, -0.06, g);
  });
  return g;
}
// Vier Bänke rund um den Brunnen, alle mit Blick zum Wasser (nicht auf den Wegen)
[212, 247, 293, 328].forEach(deg => {
  const a = deg * Math.PI / 180, R = 5.3, x = 2 + Math.cos(a) * R, z = Math.sin(a) * R;
  bench(x, z, Math.atan2(-Math.cos(a), -Math.sin(a)));
  col(x - 0.95, x + 0.95, z - 0.95, z + 0.95, 1);
});
const lampMat = glow('#fff1c2', 1.8);
function lamp(x, z) {
  add(G.cyl(0.1, 0.14, 3.6, 12), M('#2c3140', { m: 0.7, r: 0.35 }), x, 1.8, z);
  add(G.cyl(0.25, 0.3, 0.2, 12), M('#2c3140', { m: 0.7, r: 0.35 }), x, 0.1, z);
  add(G.sph(0.32, 16), lampMat, x, 3.85, z, scene, { cast: false });
  add(G.cyl(0.38, 0.12, 0.18, 12), M('#2c3140', { m: 0.7, r: 0.35 }), x, 4.2, z);
  col(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 4);
}
lamp(-4.5, -5); lamp(8.5, -5); lamp(-4.5, 6.5); lamp(8.5, 7.5); lamp(-6.5, 10); lamp(26, 9);

/* ================= Natur ================= */
const leafMats = ['#4caf3e', '#5cc24a', '#3f9b38', '#6fcf52'].map(c => M(c, { r: 0.85 }));
function tree(x, z, s = 1, kind = 0) {
  const g = group(x, 0, z);
  add(G.cyl(0.18 * s, 0.3 * s, 2.2 * s, 10), M('#8a5a36', { r: 0.9 }), 0, 1.1 * s, 0, g);
  if (kind === 0) {
    const blobs = [[0, 3, 0, 1.5], [0.8, 2.6, 0.3, 1.05], [-0.7, 2.7, -0.2, 1.1], [0.1, 3.9, -0.1, 1.05], [-0.2, 2.8, 0.8, 0.9]];
    blobs.forEach(([a, b, c, r], i) => add(G.sph(r * s, 18), leafMats[(i + Math.floor(x)) & 3], a * s, b * s, c * s, g));
  } else {
    for (let i = 0; i < 3; i++) add(new THREE.ConeGeometry((1.6 - i * 0.4) * s, 1.8 * s, 12), M('#2f8a44', { r: 0.85 }), 0, (2.2 + i * 1.05) * s, 0, g);
  }
  col(x - 0.35 * s, x + 0.35 * s, z - 0.35 * s, z + 0.35 * s, 5);
}
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 70; i++) { // hinter den Gebäuden
  const x = -80 + rnd() * 160, z = -20 - rnd() * 50;
  tree(x, z, 0.9 + rnd() * 0.8, rnd() < 0.35 ? 1 : 0);
}
for (let i = 0; i < 40; i++) { // Seiten
  const side = i % 2 ? 1 : -1;
  const x = side > 0 ? 37 + rnd() * 40 : -41 - rnd() * 40, z = -20 + rnd() * 45;
  tree(x, z, 0.9 + rnd() * 0.7, rnd() < 0.3 ? 1 : 0);
}
// Hügel in der Ferne
[[-90, -110, 40], [-20, -140, 55], [60, -120, 45], [130, -60, 40], [-140, -40, 45]].forEach(([x, z, r]) => {
  const h = add(G.sph(r, 32), M('#5fae48', { r: 1 }), x, -r * 0.62, z, scene, { cast: false });
  h.scale.y = 0.75;
});
// Hecke vorne
add(RB(74, 1.0, 1.3, 0.48, 4), M('#4caf3e', { r: 0.9 }), -2, 0.5, 14.3);
for (let x = -38; x <= 34; x += 2.3) add(G.sph(0.55, 16), leafMats[Math.abs(Math.round(x)) & 3], x, 0.95, 14.3 + Math.sin(x * 1.7) * 0.12, scene, { cast: false }).scale.set(1.6, 0.55, 1.05);
col(-39, 35, 13.5, 15, 1);
// Grasbüschel & Blumen (instanziert)
const blocked = (x, z) =>
  (x > -37 && x < -7 && z > -15 && z < 9) || (x > 11 && x < 33 && z > -15 && z < 3) ||
  Math.hypot(x - 2, z) < 8 || (z > 1.5 && z < 7 && x > 7 && x < 34) || (x > -9 && x < -2 && Math.abs(z) < 3) || (x > -3 && x < 7 && z > 3);
{
  const blade = new THREE.ConeGeometry(0.06, 0.45, 3); blade.translate(0, 0.22, 0);
  const tuft = new THREE.InstancedMesh(blade, M('#5cb83f', { r: 0.9 }), 4500);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  let n = 0;
  while (n < 4500) {
    const x = -60 + rnd() * 120, z = -18 + rnd() * 34;
    if (blocked(x, z)) continue;
    for (let k = 0; k < 3 && n < 4500; k++, n++) {
      e.set((rnd() - 0.5) * 0.5, rnd() * 6, (rnd() - 0.5) * 0.5); q.setFromEuler(e);
      const sc = 0.6 + rnd() * 0.8; s.set(sc, sc, sc); p.set(x + (rnd() - 0.5) * 0.3, 0, z + (rnd() - 0.5) * 0.3);
      m.compose(p, q, s); tuft.setMatrixAt(n, m);
      tuft.setColorAt(n, new THREE.Color().setHSL(0.27 + rnd() * 0.06, 0.55, 0.35 + rnd() * 0.15));
    }
  }
  tuft.receiveShadow = true; scene.add(tuft);
  const flowerCols = ['#ff6b9a', '#ffd23f', '#ffffff', '#b78bff', '#ff8a3d'];
  const petal = new THREE.SphereGeometry(0.12, 8, 6);
  const fl = new THREE.InstancedMesh(petal, M('#ffffff', { r: 0.6 }), 700);
  const stem = new THREE.InstancedMesh(G.cyl(0.02, 0.02, 0.35, 4), M('#3f8f2f'), 700);
  n = 0;
  while (n < 700) {
    const x = -60 + rnd() * 120, z = -18 + rnd() * 32;
    if (blocked(x, z)) continue;
    p.set(x, 0.38, z); q.identity(); s.set(1, 0.7, 1); m.compose(p, q, s); fl.setMatrixAt(n, m);
    fl.setColorAt(n, new THREE.Color(flowerCols[n % 5]));
    p.set(x, 0.17, z); s.set(1, 1, 1); m.compose(p, q, s); stem.setMatrixAt(n, m);
    n++;
  }
  scene.add(fl, stem);
}
// Steine
for (let i = 0; i < 25; i++) {
  const x = -55 + rnd() * 110, z = -17 + rnd() * 30; if (blocked(x, z)) continue;
  const r = add(G.ico(0.3 + rnd() * 0.4, 0), M('#9aa0a8', { flat: true, r: 0.9 }), x, 0.1, z); r.rotation.set(rnd(), rnd(), rnd());
}
// Wolken
const clouds = [];
for (let i = 0; i < 12; i++) {
  const g = group(-160 + rnd() * 320, 38 + rnd() * 18, -140 + rnd() * 150);
  for (let j = 0; j < 5; j++) add(G.sph(3 + rnd() * 3, 16), M('#ffffff', { e: '#e9f2ff', ei: 0.55, r: 1 }), j * 3.5 - 7, rnd() * 1.5, rnd() * 3, g, { cast: false, recv: false });
  g.scale.y = 0.6; clouds.push(g);
}
animated.push(dt => clouds.forEach(c => { c.position.x += dt * 1.5; if (c.position.x > 180) c.position.x = -180; }));

/* ================= Dein PC-Studio ================= */
export const STUDIO = { x1: -36, x2: -8, z1: -14, z2: 8 };
const woodTex = canvasTex(512, 512, (g, w, h) => {
  for (let i = 0; i < 16; i++) {
    const l = 150 + Math.random() * 25;
    g.fillStyle = `rgb(${l + 40},${l - 5},${l - 60})`; g.fillRect(0, i * 32, w, 32);
    g.fillStyle = 'rgba(80,40,10,.35)'; g.fillRect(0, i * 32, w, 2);
    const off = Math.random() * w; g.fillRect(off, i * 32, 2, 32);
    for (let k = 0; k < 12; k++) { g.fillStyle = 'rgba(90,50,20,.08)'; g.fillRect(Math.random() * w, i * 32 + Math.random() * 30, 40 + Math.random() * 80, 1.5); }
  }
});
woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping; woodTex.repeat.set(5, 4);
add(RB(28.6, 0.3, 22.6, 0.1), M('#e9e4da', { r: 0.8 }), -22, 0.0, -3);
add(new THREE.PlaneGeometry(28, 22), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.45, envMapIntensity: 0.8 }), -22, 0.155, -3, scene, { rx: -Math.PI / 2, cast: false });
col(-36.3, -7.7, -14.3, 8.3, 0.16);
// Wände
const wallMat = M('#f4f1ea', { r: 0.9 });
export const trimMat = new THREE.MeshStandardMaterial({ color: '#2f6fe8', roughness: 0.5, envMapIntensity: 0.6 });
function wall(x1, z1, x2, z2, h, trim = true) {
  const w = Math.max(Math.abs(x2 - x1), 0.4), d = Math.max(Math.abs(z2 - z1), 0.4);
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  add(RB(w, h, d, 0.08), wallMat, cx, 0.15 + h / 2, cz);
  if (trim) {
    add(RB(w + 0.06, 0.35, d + 0.06, 0.06), trimMat, cx, 0.15 + 0.175, cz);
    add(RB(w + 0.1, 0.16, d + 0.1, 0.06), trimMat, cx, 0.15 + h, cz);
  }
  col(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, 0.15 + h);
}
wall(-36, -14, -8, -14, 4.4);
wall(-36, -14, -36, 8, 4.4);
wall(-8, -14, -8, -2.6, 2.6);
wall(-8, 2.6, -8, 8, 2.6);
wall(-36, 8, -15, 8, 0.6);
wall(-10.5, 8, -8, 8, 0.6);
// Blumenkästen auf der vorderen Mauer
[-32.5, -27.5, -22.5, -17.8].forEach((x, j) => {
  add(RB(3.4, 0.34, 0.62, 0.1, 3), M('#8a5a36', { r: 0.7 }), x, 0.93, 8);
  for (let k = 0; k < 6; k++) add(G.sph(0.27, 14), leafMats[(k + j) & 3], x - 1.35 + k * 0.54, 1.18, 8 + (k % 2 ? 0.08 : -0.08), scene, { cast: false }).scale.set(1, 0.8, 1);
  for (let k = 0; k < 5; k++) add(G.sph(0.09, 10), M(['#ff6b9a', '#ffd23f', '#ffffff', '#b78bff', '#ff8a3d'][(k + j * 2) % 5], { r: 0.5 }), x - 1.1 + k * 0.55, 1.42, 8 + (k % 2 ? -0.1 : 0.1), scene, { cast: false });
});
// Fenster an der Rückwand
function windowAt(x) {
  add(RB(5.2, 2.2, 0.25, 0.08), M('#2b3346', { m: 0.6, r: 0.35 }), x, 2.7, -13.75);
  add(new THREE.PlaneGeometry(4.8, 1.85), new THREE.MeshStandardMaterial({ color: '#bfe6ff', emissive: '#8fcfff', emissiveIntensity: 0.55, roughness: 0.05, metalness: 0.3, envMapIntensity: 1.5 }), x, 2.7, -13.6, scene, { cast: false });
  add(RB(0.12, 1.9, 0.1, 0.03), M('#2b3346', { m: 0.6 }), x, 2.7, -13.55);
}
windowAt(-30); windowAt(-14);
// Logo-Neonschild
const logoTex = canvasTex(1024, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.font = `130px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = '#3fd0ff'; g.shadowBlur = 30; g.fillStyle = '#c9f4ff'; g.fillText('PC STUDIO', w / 2, h / 2 + 8);
});
const logo = add(new THREE.PlaneGeometry(7, 1.75), new THREE.MeshStandardMaterial({ map: logoTex, emissiveMap: logoTex, emissive: '#7fe3ff', emissiveIntensity: 3.6, transparent: true, color: '#ffffff' }), -22, 3.0, -13.52, scene, { cast: false });
// Poster
const posterArt = [
  g => { g.fillStyle = '#1b1035'; g.fillRect(0, 0, 200, 280); g.fillStyle = '#ff5a8a'; g.beginPath(); g.arc(100, 120, 60, 0, 7); g.fill(); g.fillStyle = '#ffc233'; g.fillRect(30, 200, 140, 18); g.fillStyle = '#fff'; g.font = `34px ${FONT}`; g.textAlign = 'center'; g.fillText('GAME ON', 100, 258); },
  g => { g.fillStyle = '#0d2a5c'; g.fillRect(0, 0, 200, 280); g.fillStyle = '#5ff6ff'; g.beginPath(); g.moveTo(100, 40); g.lineTo(140, 170); g.lineTo(60, 170); g.fill(); g.fillStyle = '#ff7b2e'; g.fillRect(85, 170, 30, 40); g.fillStyle = '#fff'; g.font = `34px ${FONT}`; g.textAlign = 'center'; g.fillText('LEVEL UP', 100, 258); }
];
posterArt.forEach((f, i) => {
  const t = canvasTex(200, 280, f);
  add(RB(1.5, 2.05, 0.06, 0.03), M('#ffffff'), -36 + 0.25, 2.5, -8 + i * 6, scene, { ry: Math.PI / 2 });
  add(new THREE.PlaneGeometry(1.35, 1.9), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), -36 + 0.3, 2.5, -8 + i * 6, scene, { ry: Math.PI / 2, cast: false });
});
// Pflanzen
function plant(x, z, s = 1) {
  add(G.cyl(0.38 * s, 0.3 * s, 0.7 * s, 16), M('#e9e4da', { r: 0.5 }), x, 0.15 + 0.35 * s, z);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    const l = add(G.sph(0.32 * s, 10), leafMats[i & 3], x + Math.cos(a) * 0.3 * s, 0.15 + (1.0 + (i % 3) * 0.3) * s, z + Math.sin(a) * 0.3 * s);
    l.scale.set(0.7, 1.6, 0.7); l.rotation.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
  }
  col(x - 0.4 * s, x + 0.4 * s, z - 0.4 * s, z + 0.4 * s, 2);
}
plant(-34.8, -12.8, 1.2); plant(-9.2, -12.8, 1.2); plant(-34.8, 6.6); plant(-9.3, 6.6);
// Sofa
{
  const g = group(-34.3, 0.15, -1); g.rotation.y = Math.PI / 2;
  add(RB(3.4, 0.5, 1.2, 0.2), M('#5b6cff', { r: 0.9 }), 0, 0.45, 0, g);
  add(RB(3.4, 0.9, 0.4, 0.18), M('#5b6cff', { r: 0.9 }), 0, 0.85, -0.45, g);
  [-1, 1].forEach(s => add(RB(0.4, 0.75, 1.2, 0.18), M('#4a59e0', { r: 0.9 }), s * 1.6, 0.55, 0, g));
  add(RB(0.8, 0.5, 0.25, 0.12), M('#ffc233', { r: 0.9 }), -0.9, 0.85, -0.15, g, { rz: 0.2 });
  col(-35, -33.6, -2.8, 0.8, 1.3);
}
// Teppiche
add(RB(24, 0.02, 4.2, 0.01), M('#2a3350', { r: 1 }), -22, 0.17, -10.2, scene, { cast: false });
add(RB(24, 0.02, 4.2, 0.01), M('#2a3350', { r: 1 }), -22, 0.17, -3.0, scene, { cast: false });

/* Studio-Upgrades */
export const upg = {};
{ // RGB-Leisten
  const m = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ff3df0', emissiveIntensity: 7 });
  const g = group(); g.visible = false;
  add(G.box(28, 0.08, 0.08), m, -22, 4.0, -13.68, g, { cast: false });
  add(G.box(0.08, 0.08, 22), m, -35.68, 4.0, -3, g, { cast: false });
  add(G.box(28, 0.06, 0.06), m, -22, 0.36, -13.68, g, { cast: false });
  upg.rgb = { g, m };
}
{ // Klimaanlage
  const g = group(); g.visible = false;
  [-25, -19].forEach(x => {
    add(RB(2.6, 0.95, 0.6, 0.15), M('#ffffff', { r: 0.4 }), x, 3.6, -13.5, g);
    for (let i = 0; i < 4; i++) add(G.box(2.2, 0.04, 0.05), M('#c9d1dc'), x, 3.3 + i * 0.1, -13.18, g, { cast: false });
    add(G.sph(0.05, 8), glow('#5fe06a', 3), x + 1.05, 3.85, -13.18, g, { cast: false });
  });
  upg.ac = { g };
}
{ // Leuchtschild über dem Studio
  const g = group(); g.visible = false;
  [-30, -14].forEach(x => add(RB(0.3, 3, 0.3, 0.05), M('#2b3346', { m: 0.6 }), x, 5.7, -13.9, g));
  add(RB(18, 3.1, 0.4, 0.2), M('#1a1430', { r: 0.4 }), -22, 7.9, -13.9, g);
  const t = canvasTex(1024, 192, (c, w, h) => {
    c.font = `140px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = '#ff4fd8'; c.shadowBlur = 25; c.fillStyle = '#ffd6f6'; c.fillText('PC IMPERIUM', w / 2, h / 2 + 8);
  });
  add(new THREE.PlaneGeometry(16.5, 3), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ff6fe0', emissiveIntensity: 4, transparent: true }), -22, 7.9, -13.68, g, { cast: false });
  upg.neon = { g };
}
{ // Gold-Studio: goldene Statue und goldene Leisten
  const g = group(); g.visible = false;
  const gold = new THREE.MeshStandardMaterial({ color: '#ffcf4a', metalness: 1, roughness: 0.25, envMapIntensity: 1.4 });
  add(G.cyl(0.9, 1.1, 0.6, 24), M('#2b3346', { m: 0.5 }), -33.4, 0.45, 4.3, g);
  add(RB(1.1, 1.6, 0.9, 0.3), gold, -33.4, 1.6, 4.3, g);
  add(RB(1.3, 1.1, 1.1, 0.35), gold, -33.4, 2.9, 4.3, g);
  upg.gold = { g, gold };
}

/* ================= Laden ================= */
export const SHOP = { x1: 12, x2: 32, z1: -14, z2: 2 };
const tileTex = canvasTex(256, 256, (g, w, h) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#e8e2d6' : '#2f3b5c'; g.fillRect(x * 64, y * 64, 64, 64); }
  g.strokeStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i <= 4; i++) { g.strokeRect(0, i * 64, w, 0.5); g.strokeRect(i * 64, 0, 0.5, h); }
});
tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; tileTex.repeat.set(5, 4);
add(RB(20.6, 0.3, 16.6, 0.1), M('#e9e4da'), 22, 0.0, -6);
add(new THREE.PlaneGeometry(20, 16), new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.5, envMapIntensity: 0.45 }), 22, 0.155, -6, scene, { rx: -Math.PI / 2, cast: false });
col(11.7, 32.3, -14.3, 2.3, 0.16);
const shopWall = M('#ff8a3d', { r: 0.8 });
function swall(x1, z1, x2, z2, h) {
  const w = Math.max(Math.abs(x2 - x1), 0.4), d = Math.max(Math.abs(z2 - z1), 0.4), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  add(RB(w, h, d, 0.08), shopWall, cx, 0.15 + h / 2, cz);
  add(RB(w + 0.08, 0.3, d + 0.08, 0.06), M('#2b3346', { r: 0.5 }), cx, 0.3, cz);
  add(RB(w + 0.12, 0.18, d + 0.12, 0.06), M('#ffffff'), cx, 0.15 + h, cz);
  col(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, 0.15 + h);
}
swall(12, -14, 32, -14, 4.8);
swall(12, -14, 12, 2, 3.2);
swall(32, -14, 32, 2, 4.8);
// Markise vorne
export const awning = { mats: [], g: null };
{
  const stripes = canvasTex(32, 512, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#e9e4da' : '#e0414f'; g.fillRect(0, i * h / 16, w, h / 16 + 1); } });
  const m = new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.95, side: THREE.DoubleSide, transparent: true, envMapIntensity: 0.2 });
  const geo = new THREE.CylinderGeometry(1.5, 1.5, 20, 32, 1, true, 0, Math.PI / 2);
  geo.rotateZ(Math.PI / 2);
  const ag = group(22, 2.6, 1.2);
  add(geo, m, 0, 0, 0, ag);
  // gewellter Rand
  const red = new THREE.MeshStandardMaterial({ color: '#e0414f', roughness: 0.95, side: THREE.DoubleSide, transparent: true, envMapIntensity: 0.2 });
  const white = new THREE.MeshStandardMaterial({ color: '#e9e4da', roughness: 0.95, side: THREE.DoubleSide, transparent: true, envMapIntensity: 0.2 });
  const half = new THREE.CircleGeometry(0.32, 16, Math.PI, Math.PI);
  for (let i = 0; i < 31; i++) add(half, i % 2 ? white : red, -9.68 + i * 0.645, 0.0, 1.5, ag, { cast: false });
  awning.mats.push(m, red, white); awning.g = ag;
}
[12.3, 31.7].forEach(x => { add(RB(0.3, 2.5, 0.3, 0.12, 3), M('#2b3346', { m: 0.5, r: 0.4 }), x, 1.4, 2.6); col(x - 0.25, x + 0.25, 2.35, 2.85, 4); });
// Großes Schild an der Rückwand
const shopTex = canvasTex(1024, 256, (g, w, h) => {
  g.font = `150px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = '#ffb020'; g.shadowBlur = 28; g.fillStyle = '#fff3c4'; g.fillText('PC-TEILE', w / 2, h / 2 + 8);
});
add(RB(10.5, 2.2, 0.3, 0.15), M('#1d2236', { r: 0.4 }), 22, 6.1, -14.1);
add(new THREE.PlaneGeometry(10, 2.4), new THREE.MeshStandardMaterial({ map: shopTex, emissiveMap: shopTex, emissive: '#ffcf6a', emissiveIntensity: 3.4, transparent: true }), 22, 6.1, -13.92, scene, { cast: false });
// Regale mit Kartons
{
  const box = new THREE.BoxGeometry(0.55, 0.45, 0.5);
  const inst = new THREE.InstancedMesh(box, M('#ffffff', { r: 0.6 }), 200);
  const m = new THREE.Matrix4(); let n = 0;
  [15.5, 22, 28.5].forEach(x => {
    add(RB(5.6, 3.6, 0.9, 0.06), M('#e9dcc6', { r: 0.8 }), x, 1.95, -13.3);
    for (let r = 0; r < 4; r++) {
      add(RB(5.5, 0.08, 1.0, 0.03), M('#b9824f'), x, 0.55 + r * 0.85, -13.2);
      for (let i = 0; i < 8 && n < 200; i++, n++) {
        m.makeTranslation(x - 2.4 + i * 0.68, 0.82 + r * 0.85, -13.05); inst.setMatrixAt(n, m);
        inst.setColorAt(n, new THREE.Color(RARITY[(i + r * 3 + Math.round(x)) % 8].c));
      }
    }
  });
  inst.count = n; inst.castShadow = true; scene.add(inst);
  col(12.5, 31.5, -14, -12.6, 4);
}
// Glasvitrinen mit leuchtenden Grafikkarten
[-10.5, -6.5].forEach(z => {
  add(RB(1.2, 1, 3, 0.05), M('#2b3346', { m: 0.5, r: 0.4 }), 31, 0.65, z);
  add(RB(1.1, 1.2, 2.9, 0.05), M('#cfefff', { op: 0.18, r: 0.05, env: 1.5 }), 31, 1.75, z, scene, { cast: false });
  for (let i = 0; i < 3; i++) {
    add(RB(0.25, 0.25, 0.7, 0.04), M('#1b1f2e', { r: 0.4 }), 31, 1.35, z - 0.9 + i * 0.9);
    add(G.box(0.26, 0.04, 0.7), glow(RARITY[3 + i + (z > -8 ? 2 : 0)].c, 3), 31, 1.5, z - 0.9 + i * 0.9, scene, { cast: false });
  }
  col(30.3, 32, z - 1.6, z + 1.6, 2.4);
});
// Theke
export const COUNTER = [22, -2.6];
{
  add(RB(10, 1.1, 1.3, 0.12), M('#2f6fe8', { r: 0.5 }), 22, 0.7, -5);
  add(RB(10.3, 0.1, 1.5, 0.05), M('#e8e2d6', { r: 0.5 }), 22, 1.3, -5);
  add(G.box(10, 0.05, 0.05), glow('#5ff6ff', 3), 22, 0.25, -4.33, scene, { cast: false });
  // Kasse
  add(RB(0.9, 0.35, 0.7, 0.08), M('#2b3346', { r: 0.4 }), 25.5, 1.55, -5.1);
  add(RB(0.8, 0.5, 0.06, 0.03), M('#1b1f2e'), 25.5, 1.95, -5.35, scene, { rx: -0.3 });
  add(new THREE.PlaneGeometry(0.7, 0.4), glow('#8dff7a', 1.2), 25.5, 1.96, -5.31, scene, { rx: -0.3, cast: false });
  // kleine Kartons auf der Theke
  [[19, '#3fb0ff'], [19.7, '#ffc233'], [24.2, '#c06bff']].forEach(([x, c]) => { add(RB(0.55, 0.4, 0.45, 0.04), M('#c99a5b'), x, 1.55, -5); add(G.box(0.56, 0.06, 0.46), M(c), x, 1.6, -5, scene, { cast: false }); });
  col(16.9, 27.1, -5.75, -4.25, 1.4);
}
// Ausstellungs-PCs auf Podesten
export const showcase = [];
[[15.5, -1, 3], [28.5, -1, 6]].forEach(([x, z, t]) => {
  add(G.cyl(1.1, 1.2, 0.5, 32), M('#2b3346', { m: 0.5, r: 0.35 }), x, 0.4, z);
  add(G.tor(1.12, 0.04, 48), glow(RARITY[t].c, 3), x, 0.66, z, scene, { rx: Math.PI / 2, cast: false });
  const g = group(x, 0.66, z);
  showcase.push({ g, t });
  col(x - 1.1, x + 1.1, z - 1.1, z + 1.1, 2.2);
});

/* ================= Neustart-Statue ================= */
export const REB = [2, -10.5];
{
  // Runder Marmorsockel mit Stufen, goldene Säule und ein schwebender goldener Stern
  const marble = M('#f3efe7', { r: 0.35, env: 0.8 }), marble2 = M('#e4ddd0', { r: 0.4, env: 0.8 });
  const gold = new THREE.MeshStandardMaterial({ color: '#ffcf4a', metalness: 1, roughness: 0.2, envMapIntensity: 1.6, emissive: '#5a3a00', emissiveIntensity: 0.12 });
  add(G.cyl(2.5, 2.6, 0.3, 48), marble2, REB[0], 0.15, REB[1]);
  add(G.cyl(1.9, 2.0, 0.3, 48), marble, REB[0], 0.45, REB[1]);
  add(G.tor(1.95, 0.05, 64), gold, REB[0], 0.6, REB[1], scene, { rx: Math.PI / 2, cast: false });
  add(G.cyl(0.6, 0.75, 0.35, 32), marble, REB[0], 0.78, REB[1]);
  add(G.cyl(0.4, 0.5, 2.4, 32), marble, REB[0], 2.15, REB[1]);
  add(G.tor(0.45, 0.06, 32), gold, REB[0], 1.2, REB[1], scene, { rx: Math.PI / 2, cast: false });
  add(G.cyl(0.7, 0.5, 0.3, 32), gold, REB[0], 3.45, REB[1]);
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.45 : 1.0; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 4 }); sg.center();
  const star = add(sg, new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffb000', emissiveIntensity: 0.5, metalness: 0.85, roughness: 0.2, envMapIntensity: 1.6 }), REB[0], 4.7, REB[1]);
  const ring = add(G.tor(1.45, 0.04, 64), glow('#ffe27a', 1.1), REB[0], 4.7, REB[1], scene, { cast: false });
  animated.push((dt, t) => { star.rotation.y += dt * 1.2; star.position.y = 4.7 + Math.sin(t * 2) * 0.18; ring.rotation.x = Math.PI / 2 + Math.sin(t * 0.9) * 0.35; ring.rotation.y = t * 0.6; ring.position.y = star.position.y; });
  const l = label(['Neustart', 'Imperium-Sterne'], { scale: 3.6, fg: '#ffd84a' }); l.position.set(REB[0], 6.6, REB[1]); scene.add(l);
  const g = group(REB[0], 0, REB[1]); add(G.cyl(1.8, 1.8, 6, 8), M('#000', { op: 0 }), 0, 3, 0, g, { cast: false, recv: false }); click(g, { type: 'reb' });
  col(REB[0] - 1.8, REB[0] + 1.8, REB[1] - 1.8, REB[1] + 1.8, 0.6);
  col(REB[0] - 0.8, REB[0] + 0.8, REB[1] - 0.8, REB[1] + 0.8, 3.6);
}

/* ================= Figuren ================= */
const capGeos = {};
function faceParts(head, o) {
  const eye = M('#1b1f2e', { r: 0.3, env: 1 });
  const shine = M('#ffffff', { e: '#ffffff', ei: 0.6 });
  [-1, 1].forEach(s => {
    const e = add(G.sph(0.1, 16), eye, s * 0.2, 0.47, 0.41, head, { cast: false }); e.scale.set(0.9, 1.3, 0.5);
    add(G.sph(0.035, 8), shine, s * 0.2 + 0.03, 0.53, 0.46, head, { cast: false });
    add(new THREE.CircleGeometry(0.08, 16), M('#ff8fa3', { op: 0.55 }), s * 0.32, 0.33, 0.434, head, { cast: false, recv: false });
  });
  const mouth = add(new THREE.TorusGeometry(0.075, 0.02, 6, 12, Math.PI), M('#5a2330'), 0, 0.33, 0.43, head, { cast: false, rz: Math.PI });
  if (o.brows) [-1, 1].forEach(s => add(RB(0.14, 0.035, 0.03, 0.015), M(o.hair || '#3a2a1a'), s * 0.2, 0.66, 0.43, head, { cast: false }));
  return mouth;
}
export function makeChar(o) {
  const g = group();
  const body = group(0, 0, 0, g);
  const pants = M(o.pants, { r: 0.8 }), shirt = M(o.shirt, { r: 0.75 }), skin = M(o.skin, { r: 0.6 }), shoes = M(o.shoes || '#f4f6fb', { r: 0.5 });
  const hipL = group(-0.19, 0.62, 0, body), hipR = group(0.19, 0.62, 0, body);
  [hipL, hipR].forEach(h => { add(RB(0.3, 0.5, 0.32, 0.14, 4), pants, 0, -0.22, 0, h); add(RB(0.34, 0.18, 0.46, 0.085, 4), shoes, 0, -0.53, 0.04, h); });
  const torso = add(RB(0.86, 0.74, 0.52, 0.25, 5), shirt, 0, 0.98, 0, body);
  if (o.logo) add(G.cyl(0.13, 0.13, 0.02, 20), M(o.logo, { e: o.logo, ei: 0.4 }), 0, 1.06, 0.255, body, { rx: Math.PI / 2, cast: false });
  if (o.apron) add(RB(0.7, 0.7, 0.06, 0.05), M(o.apron), 0, 0.85, 0.26, body);
  const shL = group(-0.56, 1.25, 0, body), shR = group(0.56, 1.25, 0, body);
  [shL, shR].forEach(s => { add(RB(0.27, 0.38, 0.29, 0.13, 4), shirt, 0, -0.12, 0, s); add(G.sph(0.14, 16), skin, 0, -0.42, 0, s); });
  const head = group(0, 1.36, 0, body);
  add(RB(0.98, 0.9, 0.88, 0.42, 6), skin, 0, 0.44, 0, head);
  const mouth = faceParts(head, o);
  const hair = M(o.hair || '#3a2a1a', { r: 0.7 });
  // Haare als weiche, runde Kappe statt Klötzen
  const capGeo = (r, th) => { const k = 'hc' + r + th; return capGeos[k] || (capGeos[k] = new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, th)); };
  if (o.hairStyle !== 'none') {
    const top = add(capGeo(0.56, 1.32), hair, 0, 0.47, -0.04, head, { rx: -0.42 });
    top.scale.set(1.02, 0.92, 1.0);
    add(G.sph(0.2, 14), hair, 0.2, 0.83, 0.3, head).scale.set(1.5, 0.6, 0.9);
    add(G.sph(0.16, 14), hair, -0.16, 0.85, 0.32, head).scale.set(1.4, 0.55, 0.8);
    if (o.hairStyle === 'long') {
      const back = add(RB(0.98, 0.95, 0.32, 0.16, 4), hair, 0, 0.36, -0.36, head);
      [-1, 1].forEach(s => add(RB(0.18, 0.72, 0.5, 0.09, 4), hair, s * 0.49, 0.4, -0.12, head));
    }
  }
  if (o.cap) {
    add(capGeo(0.57, 1.25), M(o.cap, { r: 0.6 }), 0, 0.5, -0.02, head, { rx: -0.2 });
    const brim = add(G.cyl(0.36, 0.36, 0.05, 28), M(o.cap, { r: 0.6 }), 0, 0.8, 0.5, head, { rx: 0.12 });
    brim.scale.set(1.1, 1, 0.75);
    add(G.sph(0.06, 10), M('#ffffff'), 0, 1.06, -0.02, head);
  }
  if (o.headset) {
    const hs = M('#1b1f2e', { r: 0.35, m: 0.3 });
    add(G.tor(0.56, 0.04, 24), hs, 0, 0.55, 0, head, { rz: 0, ry: Math.PI / 2 }).scale.set(1, 1.05, 1);
    [-1, 1].forEach(s => { add(G.cyl(0.17, 0.17, 0.12, 18), hs, s * 0.53, 0.44, 0, head, { rz: Math.PI / 2 }); add(G.cyl(0.12, 0.12, 0.13, 18), glow(o.glow || '#3fd0ff', 1.1), s * 0.54, 0.44, 0, head, { rz: Math.PI / 2, cast: false }); });
  }
  scene.add(g);
  return { g, body, hipL, hipR, shL, shR, head, torso, phase: 0, mouth };
}
export function animChar(c, speed, dt, air, t) {
  c.phase += dt * (5 + speed * 1.25);
  const a = air ? 0.4 : Math.min(speed / 6, 1) * 0.8, s = Math.sin(c.phase) * a;
  c.hipL.rotation.x = s; c.hipR.rotation.x = -s;
  c.shL.rotation.x = -s * 0.9; c.shR.rotation.x = s * 0.9;
  c.shL.rotation.z = air ? -0.6 : 0; c.shR.rotation.z = air ? 0.6 : 0;
  const moving = speed > 0.3 && !air;
  c.body.position.y = moving ? Math.abs(Math.sin(c.phase)) * 0.1 : Math.sin(t * 2.2) * 0.012;
  c.torso.scale.y = moving ? 1 : 1 + Math.sin(t * 2.2) * 0.02;
  c.head.rotation.z = moving ? Math.sin(c.phase) * 0.05 : Math.sin(t * 0.8) * 0.03;
}

/* ================= Schreibtische & PCs ================= */
export const UPAD = [[-30, 4.6], [-25.5, 4.6], [-21, 4.6], [-16.5, 4.6]];
export const DESK_POS = [[-13, -3.4], [-19, -3.4], [-25, -3.4], [-31, -3.4], [-13, -10.6], [-19, -10.6], [-25, -10.6], [-31, -10.6]];
export const deskSpot = i => [DESK_POS[i][0], DESK_POS[i][1] + 2.1];

// Bildschirm-Inhalte
const SCREENS = {
  desk: canvasTex(512, 300, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2b6ff0'); gr.addColorStop(1, '#7a4dff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.95)'; rr(g, 60, 50, 240, 160, 12); g.fill(); g.fillStyle = '#dfe7ff'; rr(g, 60, 50, 240, 26, 12); g.fill();
    g.fillStyle = '#9fb3e6'; for (let i = 0; i < 5; i++) g.fillRect(80, 95 + i * 20, 180 - i * 25, 8);
    g.fillStyle = '#ffc233'; rr(g, 330, 90, 120, 90, 12); g.fill();
    g.fillStyle = 'rgba(10,15,30,.7)'; g.fillRect(0, h - 28, w, 28);
    for (let i = 0; i < 5; i++) { g.fillStyle = ['#3fb0ff', '#ff5a8a', '#5fe06a', '#ffc233', '#c06bff'][i]; rr(g, 180 + i * 34, h - 24, 22, 20, 5); g.fill(); }
  }),
  game: canvasTex(1024, 300, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#47b4ff'); gr.addColorStop(1, '#c9ecff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(i * 180 + 60, 50 + (i % 2) * 20, 50, 18, 0, 0, 7); g.fill(); }
    g.fillStyle = '#4caf3e'; g.beginPath(); g.moveTo(0, 230); for (let x = 0; x <= w; x += 64) g.lineTo(x, 200 + Math.sin(x / 90) * 30); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.fillStyle = '#8a5a36'; g.fillRect(0, 262, w, 38);
    for (let i = 0; i < 8; i++) { g.fillStyle = '#ffc233'; g.beginPath(); g.arc(i * 130 + 40, 150 - (i % 3) * 25, 12, 0, 7); g.fill(); }
    for (let i = 0; i < 4; i++) { g.fillStyle = '#c06bff'; rr(g, i * 260 + 150, 170, 60, 40, 8); g.fill(); }
  }),
  space: canvasTex(1024, 300, (g, w, h) => {
    g.fillStyle = '#0b0b2a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${Math.random()})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    [['#ff5a8a', 180, 90, 50], ['#5ff6ff', 620, 200, 70], ['#ffc233', 880, 70, 30]].forEach(([c, x, y, r]) => { const gr = g.createRadialGradient(x - r / 3, y - r / 3, 2, x, y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, c); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    g.fillStyle = '#5ff6ff'; g.beginPath(); g.moveTo(380, 150); g.lineTo(330, 130); g.lineTo(330, 170); g.fill();
    g.fillStyle = '#ff7b2e'; g.fillRect(310, 145, 20, 10);
  })
};
SCREENS.game.wrapS = SCREENS.space.wrapS = THREE.RepeatWrapping;
SCREENS.game.repeat.x = SCREENS.space.repeat.x = 0.5;
animated.push(dt => { SCREENS.game.offset.x += dt * 0.04; SCREENS.space.offset.x += dt * 0.07; });

export function makeDesk(i) {
  const [x, z] = DESK_POS[i];
  const g = group(x, 0.155, z);
  const wood = M('#c48a55', { r: 0.45, env: 0.7 });
  add(RB(4.0, 0.12, 1.4, 0.05), wood, 0, 0.92, 0, g);
  add(RB(3.8, 0.03, 0.9, 0.015), M('#1b1f2e', { r: 0.9 }), -0.2, 0.995, 0.05, g, { cast: false });
  const metal = M('#2b3346', { m: 0.7, r: 0.35 });
  [-1.85, 1.85].forEach(s => { add(RB(0.1, 0.86, 0.1, 0.03), metal, s, 0.43, -0.5, g); add(RB(0.1, 0.86, 0.1, 0.03), metal, s, 0.43, 0.5, g); });
  add(RB(3.7, 0.06, 0.06, 0.02), metal, 0, 0.3, -0.5, g);
  // Stuhl
  const ch = group(-0.3, 0, 1.05, g);
  const seat = M('#1b1f2e', { r: 0.55 }), accent = M('#ff3d6e', { r: 0.5 });
  add(RB(0.85, 0.16, 0.8, 0.07), seat, 0, 0.62, 0, ch);
  add(RB(0.8, 1.15, 0.16, 0.08), seat, 0, 1.25, 0.4, ch, { rx: 0.1 });
  add(RB(0.3, 0.9, 0.17, 0.06), accent, 0, 1.25, 0.41, ch, { rx: 0.1 });
  add(RB(0.6, 0.28, 0.14, 0.07), seat, 0, 1.95, 0.46, ch, { rx: 0.1 });
  add(G.cyl(0.05, 0.05, 0.5, 8), metal, 0, 0.32, 0, ch);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; add(RB(0.4, 0.05, 0.06, 0.02), metal, Math.cos(a) * 0.2, 0.08, Math.sin(a) * 0.2, ch, { ry: -a }); }
  // Bereiche für Monitore & PC
  const mons = group(0, 0, 0, g), pc = group(1.45, 1.0, -0.12, g);
  const lbl = label(['PC'], { scale: 2.8, h: 150 }); lbl.position.set(0, 3.1, 0); g.add(lbl);
  const c = col(x - 2.05, x + 2.05, z - 0.75, z + 0.75, 1.1);
  const hit = add(G.box(4.2, 2.4, 2.8), M('#000', { op: 0 }), 0, 1.2, 0.5, g, { cast: false, recv: false });
  click(g, { type: 'desk', i });
  g.scale.setScalar(0.01);
  return { g, mons, pc, lbl, col: c, fans: [], rgb: [], born: true, hit };
}

const CASE_COL = ['#e9e4d8', '#22252e', '#f2f4f8', '#16181f', '#f2f4f8', '#111318', '#1a1110', '#0c1222'];
export function buildPC(d, parts, on) {
  const P = k => parts[k] ? PART[parts[k]] : null;
  [d.pc, d.mons].forEach(gr => { while (gr.children.length) gr.remove(gr.children[0]); });
  d.fans = []; d.rgb = [];
  const cs = P('case') || PART.case0, ct = cs.t;
  const rc = k => RARITY[(P(k) || { t: 0 }).t].c;
  const lit = (c, i = 3) => on ? glow(c, i) : M('#3a3f4c', { r: 0.5 });
  // Monitore: mehr Stufe = mehr Bildschirme
  const avg = ['gpu', 'cpu', 'ram', 'ssd', 'case'].reduce((a, k) => a + (P(k) ? P(k).t : 0), 0) / 5;
  const n = avg >= 5 ? 3 : avg >= 2.5 ? 2 : 1;
  const screen = !on ? null : avg >= 4 ? SCREENS.space : avg >= 1 ? SCREENS.game : SCREENS.desk;
  const scrMat = on ? new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: screen, emissiveIntensity: 0.9, roughness: 0.2 }) : M('#0b0d14', { r: 0.15, env: 1.2 });
  const bez = M('#15171f', { r: 0.35, m: 0.2 });
  const W = n === 1 ? 1.5 : n === 2 ? 1.15 : 0.95, xs = n === 1 ? [-0.45] : n === 2 ? [-1.05, 0.15] : [-1.42, -0.48, 0.42];
  xs.forEach((mx, k) => {
    const mg = group(mx, 0, -0.35, d.mons);
    if (n === 3) mg.rotation.y = (1 - k) * 0.3;
    add(RB(0.5, 0.04, 0.32, 0.02), bez, 0, 1.0, 0, mg);
    add(RB(0.08, 0.5, 0.06, 0.02), bez, 0, 1.25, -0.04, mg);
    add(RB(W, W * 0.6, 0.07, 0.03), bez, 0, 1.68, 0.02, mg);
    add(new THREE.PlaneGeometry(W - 0.08, W * 0.6 - 0.08), scrMat, 0, 1.68, 0.058, mg, { cast: false });
  });
  // Tastatur & Maus
  const kb = add(RB(1.05, 0.05, 0.36, 0.03), M('#20232d', { r: 0.4 }), -0.45, 1.01, 0.28, d.mons);
  if (ct >= 2) add(G.box(1.07, 0.02, 0.02), lit(RARITY[ct].c, 2), -0.45, 1.01, 0.47, d.mons, { cast: false });
  add(RB(0.14, 0.05, 0.22, 0.05), M('#20232d', { r: 0.4 }), 0.45, 1.01, 0.32, d.mons);
  // Gehäuse (Glasseite zeigt zur Kamera)
  const X = 1.0, Y = 1.15, Z = 0.5;
  const shell = M(CASE_COL[ct], { r: ct % 2 ? 0.35 : 0.45, m: ct >= 5 ? 0.4 : 0.1 });
  const S = 1.0, pc = group(0, 0, 0, d.pc); pc.scale.setScalar(S);
  add(RB(X, 0.06, Z, 0.025), shell, 0, 0.03, 0, pc);
  add(RB(X, 0.06, Z, 0.025), shell, 0, Y - 0.03, 0, pc);
  add(RB(0.06, Y, Z, 0.025), shell, -X / 2 + 0.03, Y / 2, 0, pc);
  add(RB(0.06, Y, Z, 0.025), shell, X / 2 - 0.03, Y / 2, 0, pc);
  add(RB(X, Y, 0.04, 0.02), shell, 0, Y / 2, -Z / 2 + 0.02, pc);
  [-1, 1].forEach(s => add(RB(0.06, 0.06, 0.06, 0.02), M('#111'), s * 0.4, -0.02, 0.18, pc));
  const glass = ct >= 3;
  if (glass) add(new THREE.PlaneGeometry(X - 0.1, Y - 0.1), new THREE.MeshStandardMaterial({ color: '#cfeeff', transparent: true, opacity: 0.14, roughness: 0.02, metalness: 0.5, envMapIntensity: 2, depthWrite: false }), 0, Y / 2, Z / 2 - 0.005, pc, { cast: false });
  else {
    add(RB(X, Y, 0.04, 0.02), shell, 0, Y / 2, Z / 2 - 0.02, pc);
    if (ct >= 1) for (let k = 0; k < 6; k++) add(G.box(0.5, 0.025, 0.01), M('#0b0d12'), 0.1, 0.5 + k * 0.07, Z / 2 + 0.002, pc, { cast: false });
    add(G.sph(0.025, 8), lit(on ? '#5fe06a' : '#333', 3), -0.38, Y - 0.12, Z / 2 + 0.01, pc, { cast: false });
  }
  // Innenleben
  const inner = group(0, 0, 0, pc);
  add(G.box(X - 0.16, Y - 0.2, 0.02), M(ct >= 4 ? '#1d2030' : '#21543a', { r: 0.6 }), 0, Y / 2 + 0.04, -Z / 2 + 0.06, inner, { cast: false });
  // Netzteil-Abdeckung
  add(RB(X - 0.08, 0.26, Z - 0.06, 0.02), M(ct >= 4 ? CASE_COL[ct] : '#1b1f2e', { r: 0.5 }), 0, 0.17, 0.01, inner);
  // Lüfter vorne (innen sichtbar)
  const fanN = ct >= 4 ? 3 : ct >= 2 ? 2 : 1;
  for (let k = 0; k < fanN; k++) {
    const fg = group(-X / 2 + 0.1, 0.45 + k * 0.24, 0, inner); fg.rotation.y = Math.PI / 2;
    add(G.tor(0.1, 0.018, 20), lit(ct >= 2 ? RARITY[ct].c : '#8a93a6', ct >= 2 ? 3 : 0.5), 0, 0, 0, fg, { cast: false });
    const bl = group(0, 0, 0, fg);
    for (let b = 0; b < 5; b++) add(G.box(0.03, 0.17, 0.01), M('#2b3040', { r: 0.4 }), 0, 0, 0, bl, { rz: b / 5 * Math.PI * 2, cast: false });
    d.fans.push(bl);
  }
  // CPU-Kühler
  if (P('cpu')) {
    const t = P('cpu').t;
    if (t >= 3) {
      add(G.cyl(0.11, 0.11, 0.06, 24), M('#1b1f2e', { r: 0.3, m: 0.4 }), 0.05, 0.82, -Z / 2 + 0.12, inner, { rx: Math.PI / 2 });
      add(G.tor(0.09, 0.014, 24), lit(rc('cpu'), 3), 0.05, 0.82, -Z / 2 + 0.155, inner, { cast: false });
      add(G.cyl(0.02, 0.02, 0.5, 8), M('#20232d'), -0.15, 0.92, -Z / 2 + 0.12, inner, { rz: 1.2 });
    } else {
      add(RB(0.2, 0.22, 0.15, 0.02), M('#b9c0cc', { m: 0.8, r: 0.3 }), 0.05, 0.8, -Z / 2 + 0.14, inner);
      add(G.cyl(0.08, 0.08, 0.02, 16), M('#2b3040'), 0.05, 0.8, -Z / 2 + 0.225, inner, { rx: Math.PI / 2 });
    }
  }
  // RAM
  if (P('ram')) {
    const t = P('ram').t, cnt = t >= 4 ? 4 : 2;
    for (let k = 0; k < cnt; k++) {
      add(G.box(0.025, 0.26, 0.09), M(t >= 2 ? '#1b1f2e' : '#2b7a4b', { r: 0.4 }), 0.26 + k * 0.045, 0.8, -Z / 2 + 0.11, inner);
      if (t >= 2) add(G.box(0.027, 0.03, 0.092), lit(rc('ram'), 3), 0.26 + k * 0.045, 0.94, -Z / 2 + 0.11, inner, { cast: false });
    }
  }
  // Grafikkarte
  if (P('gpu')) {
    const t = P('gpu').t, len = 0.5 + t * 0.035, th = 0.1 + t * 0.01;
    add(RB(len, th, 0.24, 0.02), M(t >= 4 ? '#e9ecf2' : '#1b1f2e', { r: 0.35, m: 0.3 }), -0.08, 0.48, -Z / 2 + 0.2, inner);
    add(G.box(len - 0.04, 0.02, 0.01), lit(rc('gpu'), 3.2), -0.08, 0.48 + th / 2 - 0.02, -Z / 2 + 0.321, inner, { cast: false });
    if (t >= 5) add(G.box(0.12, th - 0.03, 0.01), lit(rc('gpu'), 2.5), -0.08 + len / 2 - 0.1, 0.48, -Z / 2 + 0.321, inner, { cast: false });
  }
  // SSD
  if (P('ssd')) add(G.box(0.18, 0.04, 0.012), M(RARITY[P('ssd').t].d, { r: 0.4 }), -0.2, 0.68, -Z / 2 + 0.075, inner, { cast: false });
  // RGB-Leiste am Gehäuse
  if (ct >= 3) add(G.box(X - 0.12, 0.02, 0.02), lit(RARITY[ct].c, 3), 0, Y - 0.08, Z / 2 - 0.03, pc, { cast: false });
  d.pc.scale.setScalar(0.6); d.pop = 0;
}

/* Ausstellungs-PCs im Laden */
export function buildShowcase() {
  showcase.forEach(s => {
    const d = { pc: group(0, 0, 0, s.g), mons: group(0, 0, 0, s.g), fans: [], rgb: [] };
    d.mons.visible = false;
    const t = s.t, id = k => k + t;
    buildPC(d, { gpu: id('gpu'), cpu: id('cpu'), ram: id('ram'), ssd: id('ssd'), case: id('case') }, true);
    d.pc.scale.setScalar(1.4); d.pc.position.set(0, 0, 0);
    s.d = d;
  });
  animated.push((dt) => showcase.forEach(s => { s.g.rotation.y += dt * 0.6; s.d.fans.forEach(f => f.rotation.z += dt * 12); }));
}

/* ================= Kauf-Felder ================= */
const padTopMat = () => new THREE.MeshStandardMaterial({ color: '#58e04a', emissive: '#2bd42b', emissiveIntensity: 0.9, roughness: 0.4 });
export function makePad(x, z, w, d, lines) {
  const g = group(x, 0, z);
  add(RB(w + 0.4, 0.3, d + 0.4, 0.12), M('#1d2a44', { r: 0.4, m: 0.3 }), 0, 0.15, 0, g);
  const topMat = padTopMat();
  const top = add(RB(w, 0.14, d, 0.08), topMat, 0, 0.33, 0, g, { cast: false });
  const icon = group(0, 1.7, 0, g);
  const im = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#7dff6b', emissiveIntensity: 1.2, roughness: 0.3 });
  add(RB(0.7, 0.2, 0.2, 0.08), im, 0, 0, 0, icon); add(RB(0.2, 0.7, 0.2, 0.08), im, 0, 0, 0, icon);
  const lbl = label(lines, { scale: 3.6, h: 160 }); lbl.position.y = 3.2; g.add(lbl);
  click(g, { type: 'pad', x, z });
  return { g, top, topMat, icon, im, lbl, x, z, w, d };
}
