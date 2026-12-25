// Tauchgang: kurzes Minispiel. Dem Finger oder der Maus folgen, Perlen sammeln, Quallen ausweichen.
import { mix, el, pearl, coin, fish, plant, eyes, chest, INK } from './art.js';
const TAU = Math.PI * 2;
export function runDive(cv, bay, theme, hud, sound, done, loot = 0) {
  const c = cv.getContext('2d'); let W, H, dpr, raf, last = 0, t = 0, end = 0;
  const p = { x: 0, y: 0, tx: 0, ty: 0, hurt: 0 }, items = [], fx = []; let hearts = 3, pts = 0, gold = 0, next = .5, found = 0, lootAt = loot ? 10 + Math.random() * 20 : 1e9;
  const LEN = 40, keys = {};
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; for (const k of ['x', 'tx']) p[k] = Math.max(20, Math.min(W - 20, p[k])); for (const k of ['y', 'ty']) p[k] = Math.max(70, Math.min(H - 30, p[k])); };
  size(); p.x = p.tx = W / 2; p.y = p.ty = H * .35;
  const move = e => { const r = cv.getBoundingClientRect(); p.tx = Math.max(20, Math.min(W - 20, e.clientX - r.left)); p.ty = Math.max(70, Math.min(H - 30, e.clientY - r.top - (e.pointerType === 'touch' ? 50 : 0))); };
  const key = e => { const k = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'n', s: 'n' }[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) { keys[k] = e.type === 'keydown'; e.preventDefault(); } };
  cv.addEventListener('pointerdown', move); cv.addEventListener('pointermove', move); addEventListener('resize', size); addEventListener('keydown', key); addEventListener('keyup', key);
  const stop = () => { cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', move); cv.removeEventListener('pointermove', move); removeEventListener('resize', size); removeEventListener('keydown', key); removeEventListener('keyup', key); };
  function spawn() {
    const lv = t / LEN, x = 30 + Math.random() * (W - 60), r = Math.random();
    if (r < .42 + lv * .12) items.push({ k: 'jelly', x, y: H + 50, vy: 95 + lv * 120 + Math.random() * 40, s: Math.random() * 9, r: 20 });
    else if (r < .9) { const n = 3 + Math.floor(Math.random() * 3), d = (Math.random() - .5) * 50; for (let i = 0; i < n; i++) items.push({ k: 'pearl', x: Math.max(20, Math.min(W - 20, x + d * i)), y: H + 40 + i * 38, vy: 120 + lv * 80, s: i, r: 13 }); }
    else items.push({ k: 'coin', x, y: H + 40, vy: 150 + lv * 80, s: 0, r: 17 });
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (!end) t += dt;
    if (!end && (t >= LEN || hearts <= 0)) { end = 1; hud(null); setTimeout(() => { stop(); done(pts, gold, hearts, found); }, 700); }
    const v = 330 * dt; if (keys.l) p.tx = Math.max(20, p.tx - v); if (keys.r) p.tx = Math.min(W - 20, p.tx + v); if (keys.u) p.ty = Math.max(70, p.ty - v); if (keys.n) p.ty = Math.min(H - 30, p.ty + v);
    const ox = p.x, k = 1 - Math.exp(-dt * 11); p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.hurt = Math.max(0, p.hurt - dt);
    if (!end && (next -= dt) <= 0 && t < LEN - 2) { spawn(); next = .62 - t / LEN * .22; }
    if (!end && t > lootAt) { lootAt = 1e9; items.push({ k: 'loot', x: 60 + Math.random() * (W - 120), y: H + 40, vy: 105, s: 0, r: 26 }); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const d = t / LEN, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mix(theme.top, theme.mid, d)); g.addColorStop(1, mix(theme.mid, theme.deep, Math.min(1, d + .25))); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) for (const s of [0, 1]) { // Riffwände ziehen vorbei
      const y = ((i * 150 + s * 75 - t * 130) % 1200 + 1200) % 1200 - 100; c.fillStyle = mix(theme.rock, theme.deep, d * .8); el(c, s ? W + 12 : -12, y, 34 + (i * 37 % 22), 90); c.fill();
      if (i % 2) { c.save(); c.translate(s ? W - 16 : 16, y); c.rotate(s ? -1.2 : 1.2); plant(c, bay % 8, 44, i % 4 === 1 ? theme.plant : theme.plant2, t + i); c.restore(); }
    }
    c.fillStyle = '#ffffff30'; for (let i = 0; i < 22; i++) { el(c, (i * 97) % W, H - ((i * 131 + t * (60 + i * 5)) % (H + 20)), 2 + i % 3); c.fill(); }
    for (let i = items.length - 1; i >= 0; i--) {
      const o = items[i]; if (!end) o.y -= o.vy * dt; if (o.k === 'jelly') o.x += Math.sin(t * 2 + o.s) * 26 * dt;
      if (o.y < -50) { items.splice(i, 1); continue; }
      c.save(); c.translate(o.x, o.y); if (o.k === 'jelly') fish(c, { 2: 16, 4: 28, 5: 34, 7: 46 }[bay % 8] || 4, t + o.s); else if (o.k === 'loot') { c.fillStyle = '#ffe27a44'; el(c, 0, -10, 34 + Math.sin(t * 5) * 3); c.fill(); chest(c, 0, '#ffd23f'); } else if (o.k === 'pearl') pearl(c, 11); else coin(c, 16); c.restore();
      if (!end && Math.hypot(o.x - p.x, o.y - p.y) < o.r + 17) {
        if (o.k === 'jelly') { if (!p.hurt) { hearts--; p.hurt = 1.5; sound('hurt'); } }
        else { if (o.k === 'pearl') { pts++; sound('pearl'); } else if (o.k === 'loot') { found = 1; sound('open'); } else { gold++; sound('coin'); } fx.push({ x: o.x, y: o.y, t: 0 }); items.splice(i, 1); }
      }
    }
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt * 2.5; if (f.t > 1) { fx.splice(i, 1); continue; } c.globalAlpha = 1 - f.t; el(c, f.x, f.y, 12 + f.t * 24); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); c.globalAlpha = 1; }
    // Taucherin
    if (!p.hurt || Math.floor(p.hurt * 12) % 2) {
      c.save(); c.translate(p.x, p.y); c.rotate(Math.max(-.5, Math.min(.5, (p.x - ox) * .06)));
      const w = Math.sin(t * 12) * 5; c.lineCap = 'round';
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 6, -30); c.lineTo(s * 7 + s * w * .4, -46); c.strokeStyle = '#17495c'; c.lineWidth = 9; c.stroke(); el(c, s * 8 + s * w * .5, -56, 6.5, 12, s * w * .04); c.fillStyle = '#ff6b4a'; c.fill(); c.beginPath(); c.moveTo(s * 11, -12); c.quadraticCurveTo(s * 24, -10, s * 25, 4 + w * .4); c.strokeStyle = '#1c6a86'; c.lineWidth = 7; c.stroke(); el(c, s * 25, 6 + w * .4, 4); c.fillStyle = '#ffd9b8'; c.fill(); }
      c.beginPath(); c.roundRect(-13, -36, 26, 36, 10); c.fillStyle = '#1c6a86'; c.fill(); c.beginPath(); c.roundRect(-7, -34, 14, 26, 7); c.fillStyle = '#ffc928'; c.fill(); c.fillStyle = '#ff6b4a'; c.fillRect(-13, -14, 26, 4);
      el(c, 0, 9, 17); c.fillStyle = '#e39a10'; c.fill(); el(c, 0, 10, 13.5); c.fillStyle = '#ffd9b8'; c.fill(); eyes(c, 0, 9, 5, 4, 0, Math.sin(t * 1.3) > .97); c.beginPath(); c.arc(0, 15, 3, .3, TAU / 2 - .3); c.strokeStyle = INK; c.lineWidth = 1.7; c.stroke();
      el(c, 0, 10, 14.5); c.strokeStyle = '#fff3c4'; c.lineWidth = 3; c.stroke(); c.restore();
    }
    if (!end) hud({ hearts, pts, left: Math.max(0, Math.ceil(LEN - t)) });
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(n => { last = n; frame(n); });
  return stop;
}
