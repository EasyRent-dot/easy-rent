// PC Imperium – Winterwelt: Schnee, Weihnachtsbaum und Lichterketten.
// Läuft von selbst vom 1. Dezember bis 6. Januar, danach ist alles wieder grün.
import { THREE, scene, camera, renderer, sun, hemi, trail, burst, bake, M, G, RB, glow, add, group, label, canvasTex, still } from './gfx.js';
import { nature, leafMats, animated, colliders, clickables, STUDIO, SHOP } from './world.js';

const now = new Date(), mon = now.getMonth();
export const WINTER = mon === 11 || (mon === 0 && now.getDate() <= 6);
const day = now.getDate(), hour = now.getHours();
export const FEST = (mon === 11 && day >= 24) || (mon === 0 && day <= 6);        // Geschenkejagd
export const NEWYEAR = (mon === 11 && day === 31) || (mon === 0 && day === 1);   // Feuerwerk
const NIGHT = (mon === 11 && day === 31 && hour >= 17) || (mon === 0 && day === 1 && (hour < 3 || hour >= 17));
export const GREETING = mon === 11 && day >= 24 && day <= 26 ? 'Frohe Weihnachten!' : mon === 11 && day === 31 ? 'Guten Rutsch!' : mon === 0 && day === 1 ? 'Frohes neues Jahr!' : '';
const TREE = [-4.3, -9.4];
export const TREE_SPOT = [-4.0, -6.4];

// Schnee bleibt auf allem liegen, was nach oben zeigt
function snowTop(mat, from = 0.15, to = 0.6) {
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvUp = normalize(mat3(modelMatrix) * objectNormal).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;')
      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97, 0.985, 1.0), smoothstep(${from.toFixed(2)}, ${to.toFixed(2)}, vUp));`);
  };
  mat.customProgramCacheKey = () => 'snow' + from + to;
  mat.needsUpdate = true;
}

export function startWinter(quality) {
  // Boden und Pflanzen
  const gm = nature.ground.material; gm.map = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#f4f8ff'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {   // weiche Schneewehen
      const x = Math.random() * w, y = Math.random() * h, r = 25 + Math.random() * 55, k = Math.random() < 0.5 ? '205,222,246' : '255,255,255';
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        const gr = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, `rgba(${k},.55)`); gr.addColorStop(1, `rgba(${k},0)`);
        c.fillStyle = gr; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
    for (let i = 0; i < 500; i++) { c.fillStyle = Math.random() < 0.5 ? '#ffffff' : 'rgba(170,200,240,.5)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  });
  gm.map.wrapS = gm.map.wrapT = THREE.RepeatWrapping; gm.map.repeat.set(60, 60);
  gm.color.set('#ffffff'); gm.emissive.set('#c3d8f7'); gm.emissiveIntensity = 0.32; gm.needsUpdate = true;
  nature.grass.forEach(o => { o.visible = false; });
  nature.butterflies.forEach(o => { o.visible = false; });
  leafMats.forEach(m => snowTop(m));
  snowTop(M('#2f8a44', { r: 0.85 }), -0.1, 0.55);
  snowTop(M('#4caf3e', { r: 0.9 }), 0.3, 0.8);
  M('#5fae48', { r: 1 }).color.set('#e3ecf7');

  /* Weihnachtsbaum mit Lichtern und Geschenken */
  const g = group(TREE[0], 0, TREE[1]);
  const green = new THREE.MeshStandardMaterial({ color: '#1f7a3d', roughness: 0.85, envMapIntensity: 0.35 }); snowTop(green, 0.5, 0.95);
  add(G.cyl(0.24, 0.3, 0.9, 14), M('#8a5a36', { r: 0.9 }), 0, 0.45, 0, g);
  const layers = [[1.75, 1.9, 1.55], [1.4, 1.7, 2.55], [1.05, 1.5, 3.5], [0.66, 1.25, 4.35]];
  layers.forEach(([r, h, y]) => add(new THREE.ConeGeometry(r, h, 28), green, 0, y, 0, g));
  const cols = ['#ff4f6d', '#ffc928', '#3fb0ff', '#8dff7a', '#c06bff'], bulbs = [];
  layers.forEach(([r, h, y], l) => { const n = 11 - l * 2; for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + l * 0.4, rr = r * 0.9;
    bulbs.push(add(G.sph(0.095, 10), glow(cols[(i + l) % 5], 0.9), Math.cos(a) * rr, y - h / 2 + h * 0.1, Math.sin(a) * rr, g, { cast: false }));
  } });
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.17 : 0.4; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3 }); sg.center();
  const star = add(sg, glow('#ffd84a', 0.8), 0, 5.25, 0, g, { cast: false });
  [[-1.25, 1.35, 0.62, '#ff5a8a', '#ffffff'], [-0.45, 1.8, 0.5, '#3fb0ff', '#ffd84a'], [0.5, 1.75, 0.66, '#ffc928', '#ff4f6d'], [1.3, 1.25, 0.52, '#7a5cff', '#8dff7a']].forEach(([x, z, s, c, r]) => {
    const p = group(x, s / 2, z, g); p.rotation.y = x * 0.5;
    add(RB(s, s, s, 0.05), M(c, { r: 0.6 }), 0, 0, 0, p); const rb = M(r, { r: 0.5 });
    add(RB(s + 0.02, s + 0.02, 0.12, 0.02), rb, 0, 0, 0, p, { cast: false }); add(RB(0.12, s + 0.02, s + 0.02, 0.02), rb, 0, 0, 0, p, { cast: false });
    [-1, 1].forEach(k => add(G.tor(0.1, 0.035, 16), rb, k * 0.1, s / 2 + 0.07, 0, p, { rz: k * 0.5, cast: false }));
  });
  add(G.box(3.6, 5, 3.6), M('#000', { op: 0 }), 0, 2.5, 0.3, g, { cast: false, recv: false });
  g.traverse(o => { o.userData.act = { type: 'day' }; }); clickables.push(g);
  const lb = label([GREETING || 'Geschenke'], { scale: 2.8, h: 110, size: 56, bg: 'rgba(200,40,70,.94)' }); lb.position.set(TREE[0], 6.4, TREE[1]); scene.add(lb);
  colliders.push({ x1: TREE[0] - 1.5, x2: TREE[0] + 1.5, z1: TREE[1] - 1.5, z2: TREE[1] + 2, top: 5 });

  if (NIGHT) {   // Silvesternacht: alles dunkler und blau, damit Lichter und Feuerwerk leuchten
    sun.color.set('#8ea6ff'); sun.intensity = 0.6; hemi.color.set('#6f86d8'); hemi.groundColor.set('#39406a'); hemi.intensity = 0.4;
    renderer.toneMappingExposure = 0.4; scene.fog.color.set('#1b2550'); gm.emissiveIntensity = 0.12;
  }

  /* Lichterketten an Studio und Laden */
  const line = [];
  const chain = (x1, y, z, x2) => { const n = Math.round((x2 - x1) / 0.75); for (let i = 0; i <= n; i++) line.push([x1 + (x2 - x1) * i / n, y - Math.abs(Math.sin(i / 6 * Math.PI)) * 0.28, z, i]); };
  chain(-35.5, 4.55, -13.62, -8.5); chain(12.5, 4.95, -13.62, 16.4); chain(27.6, 4.95, -13.62, 31.5);
  const lights = cols.slice(0, 4).map((c, k) => {
    const pts = line.filter(p => p[3] % 4 === k), im = new THREE.InstancedMesh(G.sph(0.1, 8), new THREE.MeshStandardMaterial({ color: '#000000', emissive: c, emissiveIntensity: 2, roughness: 0.4 }), pts.length), m = new THREE.Matrix4();
    pts.forEach((p, i) => im.setMatrixAt(i, m.makeTranslation(p[0], p[1], p[2]))); scene.add(im); return im;
  });

  /* Schneeflocken: folgen der Kamera, fallen aber nicht in Studio und Laden */
  const N = 1400, pos = new Float32Array(N * 3); for (let i = 0; i < pos.length; i++) pos[i] = Math.random();
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const box = b => new THREE.Vector4(b.x1, b.x2, b.z1, b.z2);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, c: { value: new THREE.Vector3() }, px: { value: 1 }, a: { value: box(STUDIO) }, b: { value: box(SHOP) } },
    vertexShader: `uniform float t, px; uniform vec3 c; uniform vec4 a, b; varying float vA;
      bool inside(vec3 p, vec4 r){ return p.x > r.x && p.x < r.y && p.z > r.z && p.z < r.w; }
      void main(){
        vec3 size = vec3(46.0, 18.0, 40.0), p = position * size;
        p.y -= t * (1.3 + position.x * 1.1); p.x += sin(t * 0.8 + position.z * 30.0) * 0.7;
        vec3 o = vec3(c.x - 23.0, 0.0, c.z - 24.0);
        p = vec3(o.x + mod(p.x - o.x, size.x), mod(p.y, size.y), o.z + mod(p.z - o.z, size.z));
        vA = inside(p, a) || inside(p, b) ? 0.0 : smoothstep(0.0, 1.0, p.y) * 0.9;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv; gl_PointSize = min(9.0, (60.0 + position.y * 60.0) / -mv.z) * px;
      }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float k = smoothstep(0.5, 0.1, d) * vA; if (k < 0.02) discard; gl_FragColor = vec4(1.0, 1.0, 1.0, k); }`
  });
  const snow = new THREE.Points(geo, mat); snow.frustumCulled = false; snow.renderOrder = 9; scene.add(snow);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  still(star); bulbs.forEach(still);
  animated.push((dt, t) => {
    star.rotation.y = t * 0.9;
    bulbs.forEach((b, i) => { b.scale.setScalar(0.85 + 0.3 * Math.sin(t * 2.6 + i * 1.9)); });
    lights.forEach((l, i) => { l.material.emissiveIntensity = 1.6 + Math.sin(t * 2 + i * 1.6) * 1.1; });
    if (!calm) mat.uniforms.t.value = t;
    mat.uniforms.c.value.set(camera.position.x, 0, camera.position.z - 12);
    mat.uniforms.px.value = innerHeight / 540 * [1, Math.min(devicePixelRatio, 1.5), Math.min(devicePixelRatio, 2)][quality.level];
    geo.setDrawRange(0, [450, 900, N][quality.level]);
  });
}

/* ---------- Geschenkejagd (24. Dezember bis 6. Januar): jeden Tag sechs Päckchen in der Stadt ---------- */
export const HUNT_N = 6, HUNT_SKIN = 12;   // Päckchen pro Tag, und wie viele es insgesamt für den Skin braucht
const HIDE = [[-24.5, 10.5], [-6.8, 7.6], [-17, 10.8], [-0.8, -12.8], [-10, 10.8], [13.4, 1], [30.5, 0.8], [22.5, 10.9], [28.2, 11], [-28, 6.4], [-33, 10.8], [16.5, 10.8], [-33.8, -6.2], [13.6, -10.5], [33.3, 9.8]];
// Jeder Tag hat seine eigenen Verstecke, für alle gleich
export function huntSpots(date) {
  let h = 5; for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const l = [...HIDE];
  for (let i = l.length - 1; i > 0; i--) { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; const j = Math.floor(h / 4294967296 * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l.slice(0, HUNT_N);
}
const GCOL = [['#ff5a8a', '#ffffff'], ['#3fb0ff', '#ffd84a'], ['#ffc928', '#ff4f6d'], ['#7a5cff', '#8dff7a'], ['#2f9b5a', '#ff4f6d'], ['#ef4b4b', '#ffffff']];
export function makeHuntGift(i, x, z) {
  const g = still(group(x, 0, z)), b = still(group(0, 0.4, 0, g)), [c, r] = GCOL[i % 6], s = 0.56, rb = M(r, { r: 0.5 });
  add(RB(s, s, s, 0.06), M(c, { r: 0.55, e: c, ei: 0.18 }), 0, 0, 0, b);
  add(RB(s + 0.03, s + 0.03, 0.13, 0.03), rb, 0, 0, 0, b, { cast: false }); add(RB(0.13, s + 0.03, s + 0.03, 0.03), rb, 0, 0, 0, b, { cast: false });
  [-1, 1].forEach(k => add(G.tor(0.12, 0.04, 16), rb, k * 0.12, s / 2 + 0.09, 0, b, { rz: k * 0.5, cast: false }));
  bake(b);
  add(G.tor(0.62, 0.035, 32), glow(c, 0.7), 0, 0.2, 0, g, { rx: Math.PI / 2, cast: false });
  return { g, x, z, tick: (dt, t) => { b.rotation.y += dt * 1.3; b.position.y = 0.52 + Math.abs(Math.sin(t * 2.4 + i)) * 0.22; } };
}

/* ---------- Feuerwerk an Silvester und Neujahr ---------- */
const FW = [['#ff4f6d', '#ffd84a'], ['#3fb0ff', '#ffffff'], ['#8dff7a', '#ffd84a'], ['#c06bff', '#ff8fc0'], ['#ffc928', '#ff7b2e'], ['#5ff6ff', '#c06bff']];
const fw = { wait: 2.5, up: [] };
const calmFx = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function fireworks(dt, x, z, bang) {   // x, z = Spielfigur; die Raketen steigen dahinter auf
  if (!NEWYEAR || calmFx) return;
  fw.wait -= dt;
  if (fw.wait < 0) {
    fw.wait = NIGHT ? 0.7 + Math.random() * 2 : 4 + Math.random() * 5;
    fw.up.push({ p: new THREE.Vector3(x + (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 6), 0.3, z - 1.5 - Math.random() * 3), v: 8.5, top: 3.6 + Math.random() * 1.4, c: FW[Math.floor(Math.random() * FW.length)] });
  }
  for (const r of fw.up) { r.p.y += r.v * dt; trail(r.p, r.c[1]); if (r.p.y >= r.top) { r.done = true; burst(r.p, r.c); bang(); } }
  fw.up = fw.up.filter(r => !r.done);
}
