// PC Imperium – Grafik: Renderer, Licht, Himmel, Leuchteffekte, Hilfsfunktionen
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };

export const canvas = document.getElementById('c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(42, 1, 0.3, 600);

/* Umgebung für schöne Reflexionen */
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

/* Licht */
const SKY_H = new THREE.Color('#dff1ff');
scene.fog = new THREE.Fog(SKY_H, 70, 200);
export const hemi = new THREE.HemisphereLight('#d6ecff', '#7fa860', 0.55);
scene.add(hemi);
export const sun = new THREE.DirectionalLight('#fff1dc', 2.1);
sun.position.set(-2 + 28, 46, -2 + 30);
sun.target.position.set(-2, 0, -2);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 34, bottom: -34, near: 5, far: 140 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
sun.shadow.radius = 3;
scene.add(sun, sun.target);

/* Himmel mit Verlauf und Sonne */
const sunDir = sun.position.clone().sub(sun.target.position).normalize();
const sky = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color('#2f7fe0') }, mid: { value: new THREE.Color('#8fcbff') }, bot: { value: SKY_H }, sunDir: { value: sunDir } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 top, mid, bot, sunDir; varying vec3 vP;
    void main(){
      float h = vP.y;
      vec3 c = mix(mid, top, pow(clamp(h, 0.0, 1.0), 0.55));
      c = mix(bot, c, smoothstep(-0.05, 0.25, h));
      float s = max(dot(vP, normalize(sunDir)), 0.0);
      c += vec3(1.0, 0.92, 0.75) * pow(s, 900.0) * 6.0 + vec3(1.0, 0.85, 0.6) * pow(s, 10.0) * 0.22;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
}));
sky.renderOrder = -10;
scene.add(sky);

/* Nachbearbeitung: Leuchten (Bloom) */
let composer = null, bloom = null, ao = null;
export const quality = { level: 2 };
// Farbkorrektur: etwas kräftigere Farben, mehr Kontrast, weicher dunkler Rand
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.12 }, con: { value: 1.06 }, vig: { value: 0.32 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float sat, con, vig; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, sat);
      c.rgb = (c.rgb - 0.5) * con + 0.5;
      vec2 d = vUv - 0.5;
      c.rgb *= 1.0 - vig * smoothstep(0.35, 0.95, length(d * vec2(1.15, 1.0)) * 1.25);
      gl_FragColor = vec4(clamp(c.rgb, 0.0, 1.0), c.a);
    }`
};
function makeComposer() {
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  ao = new GTAOPass(scene, camera, 2, 2);
  ao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.6, thickness: 1.2, scale: 1.15, samples: 12 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  ao.blendIntensity = 0.85;
  // Schilder, Partikel und unsichtbare Klickflächen bekommen keinen Schatten
  ao.overrideVisibility = function () {
    const c = this._visibilityCache;
    this.scene.traverse(o => {
      c.set(o, o.visible);
      if (o.isPoints || o.isLine || o.isSprite || (o.material && o.material.transparent && o.material.opacity < 0.6)) o.visible = false;
    });
  };
  composer.addPass(ao);
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.45, 1.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass(new ShaderPass(GradeShader));
}
makeComposer();

export function setQuality(l) {
  quality.level = l;
  const shadows = l > 0;
  if (renderer.shadowMap.enabled !== shadows) {
    renderer.shadowMap.enabled = shadows;
    scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); });
  }
  sun.shadow.mapSize.set(l === 2 ? 4096 : 2048, l === 2 ? 4096 : 2048);
  ao.enabled = l === 2;
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  resize();
}
export function resize() {
  const w = innerWidth, h = innerHeight;
  const pr = [1, Math.min(devicePixelRatio, 1.5), Math.min(devicePixelRatio, 2)][quality.level];
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(pr);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w < h ? 55 : 42;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

export function render() {
  if (quality.level === 0) renderer.render(scene, camera);
  else composer.render();
}

/* ---------- Bausteine ---------- */
const mats = {};
export function M(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats[k]) {
    mats[k] = new THREE.MeshStandardMaterial({
      color, roughness: o.r ?? 0.72, metalness: o.m ?? 0,
      emissive: o.e || '#000000', emissiveIntensity: o.ei ?? 1,
      transparent: o.op !== undefined, opacity: o.op ?? 1,
      envMapIntensity: o.env ?? 0.35, flatShading: !!o.flat, side: o.ds ? THREE.DoubleSide : THREE.FrontSide
    });
    if (o.op !== undefined) mats[k].depthWrite = false;
    if (o.op === 0) mats[k].visible = false;   // reine Klickfläche: gar nicht erst zeichnen
    if (o.op === undefined && !o.flat && !o.ds) mats[k].userData.plain = !o.e ? 'matt' : color === '#000000' ? 'glow' : '';   // darf beim Verschmelzen in ein gemeinsames Material
  }
  return mats[k];
}
export function glow(color, i = 4) {
  return M('#000000', { e: color, ei: i * 2.2, r: 0.4 });
}
const geos = {};
export function RB(w, h, d, r = 0.06, seg = 2) {
  const k = [w, h, d, r, seg].join();
  if (!geos[k]) geos[k] = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  return geos[k];
}
export const G = {
  box: (w, h, d) => { const k = 'b' + [w, h, d]; return geos[k] || (geos[k] = new THREE.BoxGeometry(w, h, d)); },
  cyl: (rt, rb, h, s = 20) => { const k = 'c' + [rt, rb, h, s]; return geos[k] || (geos[k] = new THREE.CylinderGeometry(rt, rb, h, s)); },
  sph: (r, s = 20) => { const k = 's' + [r, s]; return geos[k] || (geos[k] = new THREE.SphereGeometry(r, s, Math.ceil(s * 0.7))); },
  tor: (r, t, s = 24) => { const k = 't' + [r, t, s]; return geos[k] || (geos[k] = new THREE.TorusGeometry(r, t, 10, s)); },
  plane: (w, h) => { const k = 'p' + [w, h]; return geos[k] || (geos[k] = new THREE.PlaneGeometry(w, h)); },
  ico: (r, d = 1) => { const k = 'i' + [r, d]; return geos[k] || (geos[k] = new THREE.IcosahedronGeometry(r, d)); }
};
// Mesh erzeugen und platzieren (y = Mittelpunkt)
export function add(geo, mat, x = 0, y = 0, z = 0, parent = scene, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.recv !== false;
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  parent.add(m);
  return m;
}
export function group(x = 0, y = 0, z = 0, parent = scene) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g;
}

/* ---------- Verschmelzen: viele kleine Teile zu wenigen großen ----------
   Alles unter root, was sich nicht einzeln bewegt, wird je Material zu EINEM Teil zusammengefasst.
   Das spart der Grafikkarte sehr viele Zeichenbefehle. Bewegliche Teile vorher mit still(obj) markieren,
   sie bleiben samt Inhalt unberührt. cell > 0 teilt in Streifen auf, damit Unsichtbares wegfallen kann. */
// Gemeinsames Material für matte Teile: Farbe, Rauheit, Metall und Spiegelung stehen in den Punkten statt im Material
const mattMat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 1, metalness: 1 });
mattMat.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rme;\nvarying vec3 vRme;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRme = rme;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRme;')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRme.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRme.y;')
    .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/\* envMapIntensity/g, '* vRme.z'));
};
mattMat.customProgramCacheKey = () => 'matt';
// Leuchtende Teile: die Leuchtfarbe steht in den Punkten
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
export const still = o => { o.userData.dyn = true; return o; };
const vA = new THREE.Vector3(), nM = new THREE.Matrix3();
export function bake(root, cell = 0) {
  const buckets = new Map(), gone = [];
  const walk = (o, mat) => {
    for (const c of o.children) {
      if (c.userData.dyn || !c.visible) continue;
      c.updateMatrix();
      const m = new THREE.Matrix4().multiplyMatrices(mat, c.matrix), g = c.geometry, a = c.material;
      if (c.isMesh && !c.isInstancedMesh && !Array.isArray(a) && !a.transparent && g.attributes.normal && !g.attributes.color && m.determinant() > 0) {
        const plain = a.userData.plain && !Object.hasOwn(a, 'onBeforeCompile') && a.userData.plain;
        const spot = cell ? Math.floor(m.elements[12] / cell) + ',' + Math.floor(m.elements[14] / cell) : '';
        const key = [plain || a.uuid, +c.castShadow, +c.receiveShadow, c.renderOrder, spot].join('|');
        if (!buckets.has(key)) buckets.set(key, { plain, mat: a, cast: c.castShadow, recv: c.receiveShadow, ro: c.renderOrder, act: c.userData.act, list: [] });
        buckets.get(key).list.push([g, m, plain === 'glow' ? a.emissive.clone().multiplyScalar(a.emissiveIntensity) : a.color, a]); gone.push(c);
      }
      if (c.children.length) walk(c, m);
    }
  };
  walk(root, new THREE.Matrix4());
  gone.forEach(o => { const p = o.parent; p.remove(o); if (p !== root && !p.children.length && !p.userData.dyn && p.parent) p.parent.remove(p); });
  for (const b of buckets.values()) {
    let nv = 0, ni = 0;
    for (const [g] of b.list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = b.plain ? new Float32Array(nv * 3) : null, rme = b.plain === 'matt' ? new Float32Array(nv * 3) : null, idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v = 0, i = 0;
    for (const [g, m, c, a] of b.list) {
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; nM.getNormalMatrix(m);
      for (let k = 0; k < P.count; k++) {
        vA.fromBufferAttribute(P, k).applyMatrix4(m).toArray(pos, (v + k) * 3);
        vA.fromBufferAttribute(N, k).applyMatrix3(nM).normalize().toArray(nor, (v + k) * 3);
        if (U) { uv[(v + k) * 2] = U.getX(k); uv[(v + k) * 2 + 1] = U.getY(k); }
        if (col) c.toArray(col, (v + k) * 3);
        if (rme) { rme[(v + k) * 3] = a.roughness; rme[(v + k) * 3 + 1] = a.metalness; rme[(v + k) * 3 + 2] = a.envMapIntensity; }
      }
      if (g.index) for (let k = 0; k < g.index.count; k++) idx[i++] = v + g.index.getX(k); else for (let k = 0; k < P.count; k++) idx[i++] = v + k;
      v += P.count;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (rme) g.setAttribute('rme', new THREE.BufferAttribute(rme, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    const o = add(g, b.plain === 'matt' ? mattMat : b.plain === 'glow' ? glowMat : b.mat, 0, 0, 0, root, { cast: b.cast, recv: b.recv });
    o.renderOrder = b.ro; o.userData.baked = true; if (b.act && !cell) o.userData.act = b.act;
    o.updateMatrix(); o.matrixAutoUpdate = false;
  }
  return root;
}
// Verschmolzene Teile wieder freigeben (ihre Form gehört nur ihnen)
export const freeBaked = root => root.traverse(o => { if (o.userData.baked) o.geometry.dispose(); });

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.userData.canvas = c;
  return t;
}
export function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export const FONT = '"Lilita One", "Arial Black", sans-serif';

/* ---------- Schilder (Billboards) ---------- */
const labels = [];
export function label(lines, o = {}) {
  const w = o.w || 512, h = o.h || 150;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  const s = o.scale || 3;
  spr.userData.base = [s, s * h / w];
  spr.scale.set(s, s * h / w, 1);
  spr.renderOrder = 10;
  let cur = null;
  spr.userData.set = (ls, opt = {}) => {
    const key = JSON.stringify([ls, opt]);
    if (key === cur) return; cur = key;
    const g = c.getContext('2d');
    g.clearRect(0, 0, w, h);
    const bg = opt.bg ?? o.bg ?? 'rgba(18,26,50,.86)';
    if (bg !== 'none') { g.fillStyle = bg; rr(g, 6, 6, w - 12, h - 12, Math.min(40, h / 2 - 6)); g.fill(); }
    const big = o.size || 60;
    ls.forEach((t, i) => {
      const first = i === 0, size = first ? big : big * 0.6;
      g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const y = ls.length === 1 ? h / 2 + 4 : h / 2 + (i - (ls.length - 1) / 2) * big * 0.95 + 4;
      if (bg === 'none') { g.lineWidth = 10; g.strokeStyle = 'rgba(10,16,32,.55)'; g.lineJoin = 'round'; g.strokeText(t, w / 2, y, w - 40); }
      g.fillStyle = (first ? opt.fg ?? o.fg : opt.fg2 ?? o.fg2) || '#fff';
      g.fillText(t, w / 2, y, w - 40);
    });
    tex.needsUpdate = true;
  };
  spr.userData.redraw = () => { if (!cur) return; const [ls, op] = JSON.parse(cur); cur = null; spr.userData.set(ls, op); };
  spr.userData.set(lines);
  labels.push(spr);
  return spr;
}
// Schild endgültig entfernen (sonst bleiben alte Schilder im Speicher)
export function dropLabel(l) {
  const i = labels.indexOf(l); if (i >= 0) labels.splice(i, 1);
  l.removeFromParent(); l.material.map.dispose(); l.material.dispose();
}
export const redrawLabels = () => labels.forEach(l => l.userData.redraw());
const wp = new THREE.Vector3();
export function scaleLabels() {
  for (const l of labels) {
    if (!l.visible) continue;
    l.getWorldPosition(wp);
    const f = Math.min(1, Math.max(0.3, wp.distanceTo(camera.position) / 20));
    l.scale.set(l.userData.base[0] * f, l.userData.base[1] * f, 1);
  }
}

/* ---------- Partikel: Münzen, Funken, Konfetti, Texte ---------- */
const coinTex = canvasTex(128, 128, (g) => {
  const gr = g.createRadialGradient(54, 50, 10, 64, 64, 60);
  gr.addColorStop(0, '#fff6b8'); gr.addColorStop(0.55, '#ffc928'); gr.addColorStop(1, '#d48800');
  g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill();
  g.strokeStyle = '#b06a00'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 44, 0, 7); g.stroke();
  g.fillStyle = '#b06a00'; g.font = `70px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('€', 64, 70);
});
const sparkTex = canvasTex(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
const confTex = canvasTex(32, 32, (g) => { g.fillStyle = '#fff'; rr(g, 4, 8, 24, 16, 4); g.fill(); });
const parts = [];
function spawn(tex, pos, o) {
  let p = parts.find(q => !q.alive && q.tex === tex);
  if (!p) {
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: o.tm ?? true, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending });
    p = { s: new THREE.Sprite(mat), tex }; p.s.renderOrder = 11; scene.add(p.s); parts.push(p);
  }
  p.alive = true; p.t = 0; p.life = o.life; p.v = o.v.clone(); p.g = o.g ?? 9; p.drag = o.drag || 0; p.size = o.size;
  p.s.position.copy(pos); p.s.visible = true; p.s.material.color.set(o.color || '#ffffff'); p.s.material.opacity = 1;
  return p;
}
export function coins(pos, n = 4) {
  for (let i = 0; i < n; i++) spawn(coinTex, pos, { life: 1.1, size: 0.5, v: new THREE.Vector3((Math.random() - 0.5) * 3, 5 + Math.random() * 3, (Math.random() - 0.5) * 3), g: 14 });
}
export function sparkle(pos, color = '#fff3a0', n = 14, spread = 4) {
  for (let i = 0; i < n; i++) spawn(sparkTex, pos, { life: 0.9, size: 0.28, add: true, tm: false, color, v: new THREE.Vector3((Math.random() - 0.5) * spread, Math.random() * spread, (Math.random() - 0.5) * spread), g: 3 });
}
const CONF = ['#ff5a8a', '#ffc233', '#3fb0ff', '#5fe06a', '#c06bff', '#ffffff'];
export function confetti(pos, n = 40) {
  for (let i = 0; i < n; i++) spawn(confTex, pos, { life: 1.6, size: 0.28, tm: false, color: CONF[i % CONF.length], v: new THREE.Vector3((Math.random() - 0.5) * 8, 6 + Math.random() * 6, (Math.random() - 0.5) * 8), g: 12 });
}
export function dust(pos) {
  spawn(sparkTex, pos, { life: 0.5, size: 0.5, color: '#e9e2d2', v: new THREE.Vector3((Math.random() - 0.5) * 1.2, 0.8, (Math.random() - 0.5) * 1.2), g: 0 });
}
// Feuerwerk: eine Rakete steigt auf (trail) und platzt zu einer bunten Kugel (burst)
const fwTex = canvasTex(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
// Mit Nachbearbeitung dürfen die Funken heller als Weiß sein, dann leuchten sie richtig
const bright = p => { if (quality.level) p.s.material.color.multiplyScalar(1.25 / renderer.toneMappingExposure); return p; };
export function trail(pos, color) { bright(spawn(fwTex, pos, { life: 0.4, size: 0.34, tm: false, color, v: new THREE.Vector3((Math.random() - 0.5) * 0.6, -0.5, (Math.random() - 0.5) * 0.6), g: 1 })); }
export function burst(pos, colors, n = 84, speed = 9.5) {
  for (let i = 0; i < n; i++) {   // zwei Kugeln ineinander, gleichmäßig verteilt; Luftwiderstand bremst die Funken
    const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, k = speed * (i % 3 ? 1 : 0.5) * (0.94 + Math.random() * 0.12);
    bright(spawn(fwTex, pos, { life: 1.2 + Math.random() * 0.6, size: 0.5, tm: false, color: colors[i % 3 ? 0 : 1], drag: 2.6, v: new THREE.Vector3(Math.cos(a) * r * k, y * k, Math.sin(a) * r * k), g: 2.2 }));
  }
}
// fliegende Texte (+12 €)
const textPool = [];
export function floatText(txt, pos, color = '#8dff7a', life = 1.3, size = 1) {
  let t = textPool.find(q => !q.alive);
  if (!t) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
    s.renderOrder = 12; scene.add(s);
    t = { s, c, tex }; textPool.push(t);
  }
  const g = t.c.getContext('2d'); g.clearRect(0, 0, 512, 128);
  g.font = `76px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 14; g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,30,10,.75)'; g.strokeText(txt, 256, 66);
  g.fillStyle = color; g.fillText(txt, 256, 66);
  t.tex.needsUpdate = true;
  t.life = life; t.size = size; t.alive = true; t.t = 0; t.s.visible = true; t.s.position.copy(pos); t.s.material.opacity = 1;
}
export function updateFx(dt) {
  for (const p of parts) {
    if (!p.alive) continue;
    p.t += dt;
    if (p.t >= p.life) { p.alive = false; p.s.visible = false; continue; }
    p.v.y -= p.g * dt; if (p.drag) p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt));
    p.s.position.addScaledVector(p.v, dt);
    const k = p.t / p.life;
    p.s.material.opacity = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
    const sz = p.size * (p.tex === coinTex ? 1 : 1 - k * 0.5);
    p.s.scale.set(sz, sz, 1);
  }
  for (const t of textPool) {
    if (!t.alive) continue;
    t.t += dt;
    if (t.t > (t.life || 1.3)) { t.alive = false; t.s.visible = false; continue; }
    t.s.position.y += dt * 1.6;
    const pop = Math.min(1, t.t * 6);
    const d = t.s.position.distanceTo(camera.position) / 18;
    const k = t.size || 1, L = t.life || 1.3, f = L * 0.7;
    t.s.scale.set(3.2 * pop * d * k, 0.8 * pop * d * k, 1);
    t.s.material.opacity = t.t > f ? Math.max(0, 1 - (t.t - f) / (L - f)) : 1;
  }
}
