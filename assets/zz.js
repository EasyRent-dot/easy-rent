// Zockerzone – gemeinsame Bausteine für die Webseite und jedes Spiel:
// Einstellungen (Lautstärke, Dark Mode, Vollbild, Animationen) und Anmeldung mit Spielstand in der Cloud.
// Einbinden im <head>, VOR allen anderen Skripten:
//   Spiel:    <script src="../../assets/zz.js" data-spiel="mein-spiel" data-key="localStorage-Schlüssel" data-musik></script>
//   Webseite: <script src="assets/zz.js"></script>  (die Spiele kommen aus games/spiele.js, Feld „speicher“)
(() => {
const tag = document.currentScript.dataset;
const lies = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const roh = k => { try { return localStorage.getItem(k); } catch { return null; } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const root = document.documentElement;

// Läuft dieses Spiel in der Zockerzone-Spielseite?
let eltern = null;
try { if (parent !== window && parent.ZZ) eltern = parent.ZZ; } catch {}

/* ---------- Einstellungen ---------- */
const STD = { vol: 100, mus: 100, sfx: 100, stumm: false, thema: 'auto', ruhig: false };
let E = { ...STD, ...lies('zz_set', {}) };
const dunkelGeraet = matchMedia('(prefers-color-scheme: dark)');
const hoerer = [];
const kurve = v => Math.pow(Math.max(0, Math.min(100, +v || 0)) / 100, 1.6);
const ausgaenge = [];
const gesamt = () => E.stumm ? 0 : kurve(E.vol);

function anwenden() {
  root.dataset.zz = E.thema === 'auto' ? (dunkelGeraet.matches ? 'dark' : 'light') : E.thema === 'dark' ? 'dark' : 'light';
  root.toggleAttribute('data-zz-ruhig', !!E.ruhig);
  for (const [g, c] of ausgaenge) g.gain.setTargetAtTime(gesamt(), c.currentTime, .04);
  hoerer.forEach(f => { try { f({ musik: kurve(E.mus), effekte: kurve(E.sfx) }); } catch (e) { console.error(e); } });
}
function setze(o) { E = { ...E, ...o }; schreib('zz_set', E); anwenden(); zeichneSet(); }
dunkelGeraet.addEventListener('change', anwenden);
addEventListener('storage', e => { if (e.key === 'zz_set') { E = { ...STD, ...lies('zz_set', {}) }; anwenden(); zeichneSet(); } });

// Gesamt-Lautstärke: jeder Ton eines Spiels läuft durch diesen Regler, ohne dass das Spiel etwas tun muss
for (const n of ['AudioContext', 'webkitAudioContext']) {
  const Alt = window[n]; if (!Alt || Alt.zz) continue;
  const Neu = class extends Alt {
    constructor(...a) {
      super(...a);
      const g = this.createGain(); g.gain.value = gesamt(); g.connect(super.destination);
      Object.defineProperty(this, 'destination', { get: () => g });
      ausgaenge.push([g, this]);
    }
  };
  Neu.zz = true; window[n] = Neu;
}
const st = document.createElement('style');
st.textContent = 'html[data-zz-ruhig] *,html[data-zz-ruhig] *::before,html[data-zz-ruhig] *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}';
document.head.append(st);

/* ---------- Vollbild ---------- */
let vollAn = false, eigenesVollbild = null;
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const kannVoll = () => !!(eltern || eigenesVollbild || root.requestFullscreen || root.webkitRequestFullscreen);
const istVoll = () => vollAn || !!fsEl();
function vollbild() {
  if (eltern) return parent.postMessage({ zz: 'vollbild', an: !istVoll() }, '*');
  if (eigenesVollbild) return eigenesVollbild(!istVoll());
  if (fsEl()) return (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  const f = root.requestFullscreen || root.webkitRequestFullscreen;
  const nein = () => melde('Vollbild geht in diesem Browser leider nicht.');
  if (!f) return nein();
  try { const r = f.call(root, { navigationUI: 'hide' }); if (r && r.catch) r.catch(nein); } catch { nein(); }
}
const vollMerken = an => { vollAn = an; zeichneSet(); };
addEventListener('message', e => { if (eltern && e.source === parent && e.data && e.data.zz === 'vollbild-status') vollMerken(!!e.data.an); });
for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => zeichneSet());

/* ---------- Spielstände auf diesem Gerät ---------- */
const spiele = () => tag.spiel ? [{ id: tag.spiel, titel: document.title, key: tag.key }] : (window.SPIELE || []).filter(s => s.speicher).map(s => ({ id: s.id, titel: s.titel, key: s.speicher }));
// Solange eingefroren, kann das laufende Spiel einen frisch geladenen Stand nicht mehr überschreiben
let gefroren = false;
const setAlt = Storage.prototype.setItem;
Storage.prototype.setItem = function (k, v) { if (gefroren && k === tag.key) return; return setAlt.call(this, k, v); };
const einfrieren = () => { gefroren = true; };
let rahmen = null;   // auf der Spielseite: { id, fenster(), neu() }
function einsetzen(s, v) {   // Stand auf dieses Gerät schreiben und das laufende Spiel damit neu starten
  const laeuft = rahmen && rahmen.id === s.id && rahmen.fenster();
  if (laeuft) try { laeuft.ZZ.einfrieren(); } catch {}
  if (tag.spiel) gefroren = true;
  try { setAlt.call(localStorage, s.key, v); } catch { gefroren = false; return false; }
  if (laeuft) rahmen.neu();
  else if (tag.spiel) location.reload();
  return true;
}
const hash = t => { let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; } return a.toString(36) + b.toString(36) + t.length; };
const kurz = n => { try { return new Intl.NumberFormat('de', { notation: 'compact', maximumFractionDigits: 1 }).format(n); } catch { return Math.round(n); } };
function beschreibe(v) {   // kurze Beschreibung eines Spielstands für die Auswahl
  try {
    const o = JSON.parse(v), t = +(o.last || o.t || 0), g = o.money ?? o.coins;
    const wann = t ? new Date(t).toLocaleString('de-DE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' Uhr' : 'Zeit unbekannt';
    return [wann, typeof g === 'number' ? kurz(g) + (o.money !== undefined ? ' €' : ' Münzen') : ''];
  } catch { return ['Zeit unbekannt', '']; }
}

/* ---------- Konto und Cloud ---------- */
const MAX = 240000;
const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const wolke = (() => {
  let zustand = 'aus', text = '', zuletzt = 0, sammlung = null, verbindung = null, profil = null, favsOffen = false;
  const cbs = new Set(), arbeit = {}, wartet = new Set(), geprueft = {};
  const K = () => lies('zz_konto', { an: false, base: {} });
  const setK = o => schreib('zz_konto', { ...K(), ...o });
  const setBase = (id, b) => { const k = K(); k.base = { ...k.base, [id]: b }; schreib('zz_konto', k); };
  const bekannt = (id, rev) => { const b = K().base[id] || {}; return rev === b.rev || (!!b.alt && rev === b.alt); };
  const melden = (z, t = '') => { zustand = z; text = t; cbs.forEach(f => { try { f(); } catch { cbs.delete(f); } }); };
  const frist = (p, ms) => Promise.race([p, new Promise((_, n) => setTimeout(() => n({ code: 'zeit' }), ms))]);
  const fehlertext = e => ({
    zeit: 'Die Cloud antwortet gerade nicht. Dein Spielstand ist auf diesem Gerät sicher.',
    invalid_argument: 'Dein Konto darf hier nicht speichern. Bitte den Besitzer der Seite um Zugriff als Mitwirkender.',
    quota_exceeded: 'Der Cloud-Speicher ist voll.', gross: 'Dieser Spielstand ist zu groß für die Cloud.'
  })[e && e.code] || 'Die Cloud ist gerade nicht erreichbar. Dein Spielstand ist auf diesem Gerät sicher.';

  function verbinden() {
    return verbindung ||= (async () => {
      if (!window.claude || !claude.use) return null;
      const [db, user] = await frist(Promise.all([claude.use('db'), claude.use('user')]), 15000);
      const uid = db && user && await frist(user.id(), 10000);
      if (!uid) return null;
      const k = K(); if (k.uid !== uid) setK({ uid, base: {}, fav: null });
      return sammlung = db.collection('data/users/' + uid);
    })().catch(e => { verbindung = null; throw e; });
  }
  async function holen(ref) { const s = await frist(ref.get(), 10000); if (s.metadata && s.metadata.fromCache) throw { code: 'zeit' }; return s; }

  async function schieben(s, ohnePruefung) {   // lokalen Stand hochladen, wenn er sich geändert hat
    if (!sammlung || !K().an || arbeit[s.id] || wartet.has(s.id)) return;
    const v = roh(s.key); if (!v || (K().base[s.id] || {}).h === hash(v)) return;
    if (v.length > MAX) return melden('fehler', fehlertext({ code: 'gross' }));
    arbeit[s.id] = true;
    try {
      const ref = sammlung.doc(s.id);
      if (!ohnePruefung) {
        const c = await holen(ref); geprueft[s.id] = Date.now();
        if (c.exists && !bekannt(s.id, c.data().rev)) { if (c.data().v === v) setBase(s.id, { h: hash(v), rev: c.data().rev }); else fremd(s, c.data()); return; }
      }
      await senden(s, v);
    } catch (e) { melden('fehler', fehlertext(e)); } finally { arbeit[s.id] = false; }
  }
  async function senden(s, v) {
    const rev = neueId(), vorher = K().base[s.id];
    setBase(s.id, { h: hash(v), rev });   // zuerst merken: der eigene Schreibvorgang kommt sofort über onSnapshot zurück
    try { await frist(sammlung.doc(s.id).set({ v, rev, t: Date.now() }), 15000); }
    catch (e) { setBase(s.id, { h: '', rev, alt: (vorher || {}).rev }); throw e; }
    zuletzt = Date.now(); melden('an');
  }
  function nehmen(s, d) {
    if (typeof d.v !== 'string') return;
    setBase(s.id, { h: hash(d.v), rev: d.rev }); zuletzt = Date.now();
    return einsetzen(s, d.v);
  }
  // Auf beiden Seiten hat sich etwas geändert: nie still überschreiben, immer fragen
  async function fremd(s, d, start) {
    if (wartet.has(s.id)) return; wartet.add(s.id);
    const l = roh(s.key), a = await (rahmenFrage() || frage)({
      titel: start ? `Zwei Spielstände: ${s.titel}` : 'Auf einem anderen Gerät weitergespielt',
      text: start ? 'Welchen möchtest du behalten? Der andere wird ersetzt.' : `Für ${s.titel} gibt es einen neueren Stand in deinem Konto. Welchen möchtest du behalten? Der andere wird ersetzt.`,
      wahl: [['hier', 'Dieses Gerät', ...beschreibe(l)], ['konto', 'Dein Konto', ...beschreibe(d.v)]]
    });
    if (a !== 'hier' && a !== 'konto') return melden(zustand);   // „Später“: dieses Spiel bleibt bis zum nächsten Öffnen nur auf dem Gerät
    wartet.delete(s.id);
    try {
      const c = await holen(sammlung.doc(s.id));
      if (a === 'konto') nehmen(s, c.exists ? c.data() : d); else { arbeit[s.id] = true; await senden(s, roh(s.key) || l); }
      melden('an');
    } catch (e) { setBase(s.id, { h: '', rev: '' }); melden('fehler', fehlertext(e)); } finally { arbeit[s.id] = false; }
  }
  const rahmenFrage = () => { try { return rahmen && rahmen.fenster().ZZ.frage; } catch { return null; } };

  async function abgleich() {   // beim Öffnen: beide Seiten vergleichen
    const fragen = [];
    for (const s of spiele()) {
      const c = await holen(sammlung.doc(s.id)), d = c.exists ? c.data() : null, l = roh(s.key), b = K().base[s.id] || {};
      geprueft[s.id] = Date.now();
      if (!d) { if (l) { if (l.length > MAX) continue; await senden(s, l); } continue; }
      if (typeof d.v !== 'string') continue;
      if (l === d.v) { setBase(s.id, { h: hash(l), rev: d.rev }); continue; }
      const hierNeu = l && hash(l) !== b.h, dortNeu = !bekannt(s.id, d.rev);
      if (!l || (!hierNeu && dortNeu)) nehmen(s, d);
      else if (hierNeu && !dortNeu) await senden(s, l);
      else fragen.push([s, d]);
    }
    if (!tag.spiel) await favAbgleich();
    zuletzt = Date.now(); melden('an');
    for (const [s, d] of fragen) await fremd(s, d, true);
  }
  // Favoriten und „Weiterspielen“-Liste gehören auch zum Konto
  const favLokal = () => JSON.stringify([lies('zz_favs', []), lies('zz_recent', [])]);
  async function favAbgleich() {
    const c = await holen(sammlung.doc('profil')); profil = c.exists ? c.data() : null;
    if (profil && profil.name && !K().name) setK({ name: String(profil.name).slice(0, 20) });
    const l = favLokal(), d = profil && profil.listen, b = K().fav;
    if (d && d !== l) {
      try {
        const A = JSON.parse(l), B = JSON.parse(d), nur = x => (Array.isArray(x) ? x : []).filter(i => typeof i === 'string');
        const n = l === b ? B.map(nur) : d === b ? A : [[...new Set([...A[0], ...nur(B[0])])], [...new Set([...A[1], ...nur(B[1])])].slice(0, 8)];
        schreib('zz_favs', n[0]); schreib('zz_recent', n[1]);
      } catch {}
    }
    setK({ fav: favLokal() });
    if (!profil || d !== favLokal() || profil.name !== (K().name || '')) await profilSenden();
    document.dispatchEvent(new CustomEvent('favs')); document.dispatchEvent(new CustomEvent('zz-konto'));
  }
  async function profilSenden() {
    if (!sammlung || tag.spiel) return; if (favsOffen) return; favsOffen = true;
    try { const listen = favLokal(); await frist(sammlung.doc('profil').set({ name: K().name || '', listen }), 15000); setK({ fav: listen }); } finally { favsOffen = false; }
  }
  if (!tag.spiel) document.addEventListener('favs', () => { if (sammlung && K().an && favLokal() !== K().fav) profilSenden().catch(() => {}); });

  let laufend = false;
  function wache() {   // während des Spielens: regelmäßig sichern und auf andere Geräte achten
    if (laufend) return; laufend = true;
    const s = tag.spiel ? spiele()[0] : rahmen && spiele().find(x => x.id === rahmen.id); if (!s) return;
    sammlung.doc(s.id).onSnapshot(c => {
      if (!K().an || !c.exists || c.metadata.fromCache || c.metadata.hasPendingWrites || arbeit[s.id]) return;
      const d = c.data(); if (bekannt(s.id, d.rev) || d.v === roh(s.key)) return;
      fremd(s, d);
    }, () => {});
    setInterval(() => { if (!document.hidden) schieben(s); }, 20000);
    // Beim Weggehen sofort sichern; kurz warten, bis das Spiel selbst gespeichert hat
    document.addEventListener('visibilitychange', () => { if (document.hidden) setTimeout(() => schieben(s, Date.now() - (geprueft[s.id] || 0) < 60000), 60); });
    addEventListener('pagehide', () => schieben(s, Date.now() - (geprueft[s.id] || 0) < 60000));
  }
  async function starten() {
    melden('verbinde');
    try {
      if (!await verbinden()) { melden('fehlt'); return false; }
      await abgleich(); wache(); return true;
    } catch (e) { melden('fehler', fehlertext(e)); return false; }
  }
  return {
    get offen() { return spiele().filter(s => wartet.has(s.id)).map(s => s.titel); },
    get zustand() { return zustand; }, get text() { return text; }, get zuletzt() { return zuletzt; }, get name() { return K().name || ''; }, get an() { return !!K().an; },
    hoere(f) { cbs.add(f); return () => cbs.delete(f); },
    async anmelden(name) {
      setK({ an: true, ...(name ? { name: name.slice(0, 20) } : {}) });
      const ok = await starten(); if (zustand === 'fehlt') setK({ an: false });
      document.dispatchEvent(new CustomEvent('zz-konto')); return ok;
    },
    async abmelden() {
      for (const s of spiele()) await schieben(s);
      setK({ an: false, name: '' }); melden('aus'); document.dispatchEvent(new CustomEvent('zz-konto'));
    },
    async sichern() { if (zustand !== 'an') return starten(); for (const s of spiele()) await schieben(s); if (zustand === 'an') { zuletzt = Date.now(); melden('an'); } },
    beiStart() { return K().an ? starten() : Promise.resolve(false); }
  };
})();
const konto = () => { try { if (eltern) return eltern.wolke; } catch {} return wolke; };

/* ---------- Spielstand-Code (geht auch ohne Konto) ---------- */
const b64 = { zu: t => { const u = new TextEncoder().encode(t); let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); }, auf: t => new TextDecoder().decode(Uint8Array.from(atob(t), c => c.charCodeAt(0))) };
function codeMachen() {
  const o = {}; for (const s of spieleAlle()) { const v = roh(s.key); if (v) o[s.id] = v; }
  if (!Object.keys(o).length) return '';
  const t = b64.zu(JSON.stringify(o)); return `ZZ1-${t}-${hash(t)}`;
}
const sauber = x => typeof x === 'string' ? !/[<>&"'`]/.test(x) : !x || typeof x !== 'object' || Object.entries(x).every(([k, v]) => sauber(k) && sauber(v));
function codeLesen(c) {
  const m = /^ZZ1-([A-Za-z0-9+/=]+)-([a-z0-9]+)$/.exec(c.replace(/\s+/g, '')); if (!m || hash(m[1]) !== m[2]) return null;
  try {
    const o = JSON.parse(b64.auf(m[1])), r = [];
    for (const s of spieleAlle()) if (typeof o[s.id] === 'string') { const d = JSON.parse(o[s.id]); if (d && typeof d === 'object' && sauber(d)) r.push([s, o[s.id]]); }
    return r.length ? r : null;
  } catch { return null; }
}
const spieleAlle = () => { try { if (eltern) return eltern.spiele(); } catch {} return spiele(); };
const einsetzenAlle = (s, v) => { try { if (eltern) return eltern.einsetzen(s, v); } catch {} return einsetzen(s, v); };

/* ---------- Fenster ---------- */
const X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ZAHNRAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style="fill:none"><circle cx="12" cy="12" r="5.4" style="stroke-width:3.6"/><path style="stroke-width:4;stroke-linecap:butt" d="M12 1.8v4M12 18.2v4M1.8 12h4M18.2 12h4M4.8 4.8l2.8 2.8M16.4 16.4l2.8 2.8M4.8 19.2l2.8-2.8M16.4 7.6l2.8-2.8"/></svg>';
const CSS_ = `
:host{all:initial;position:fixed;inset:0;z-index:2147483000;--bg:#fff;--fl:#f2efff;--ink:#1c1640;--mute:#625c86;--line:#ddd6f8;--main:#6c4cff;--maind:#4f30e0;--rot:#c4213b}
:host([data-d]){--bg:#1e1938;--fl:#2b2450;--ink:#f1eeff;--mute:#b4add6;--line:#453c74;--main:#7d61ff;--maind:#4f30e0;--rot:#ff8a9c}
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
.hg{position:absolute;inset:0;background:#0d0a24a8;display:grid;grid-template-columns:minmax(0,1fr);place-items:center;padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left))}
.f{background:var(--bg);color:var(--ink);font:600 16px/1.4 Nunito,system-ui,sans-serif;width:min(440px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;border-radius:24px;padding:16px 18px 18px;box-shadow:0 20px 60px #0008;animation:r .28s cubic-bezier(.22,.9,.32,1)}
:host([data-r]) .f{animation:none}@media(prefers-reduced-motion:reduce){.f{animation:none}}
@keyframes r{from{transform:translateY(18px) scale(.97);opacity:0}}
h2,h3,.b,.t button{font-family:'Lilita One',Nunito,system-ui,sans-serif;font-weight:400}
.k{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}h2{margin:0;font-size:26px;line-height:1.1}h3{margin:18px 0 6px;font-size:19px;line-height:1.1}
p{margin:0 0 10px;color:var(--mute);font-size:15px}
button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;padding:0}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid var(--main);outline-offset:2px}
.x{width:44px;height:44px;border-radius:14px;background:var(--fl);display:grid;place-items:center;flex:none}.x svg{width:22px;height:22px;stroke:currentColor;stroke-width:3;stroke-linecap:round}
.t{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:var(--fl);border-radius:16px;padding:5px;margin-bottom:4px}.t button{min-height:44px;border-radius:12px;font-size:18px;color:var(--mute)}.t [aria-selected=true]{background:var(--main);color:#fff}
.z{display:grid;grid-template-columns:92px 1fr 54px;gap:10px;align-items:center;min-height:44px}.z output{white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums;color:var(--mute)}
input[type=range]{width:100%;height:32px;margin:0;accent-color:var(--main);cursor:pointer}
.s{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.s button{min-height:46px;border-radius:14px;background:var(--fl);border:2px solid var(--line)}.s [aria-pressed=true]{background:var(--main);border-color:var(--main);color:#fff}
.w{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:48px;text-align:left}.w i{flex:none;width:52px;height:30px;border-radius:15px;background:var(--line);position:relative;transition:background .2s}.w i::after{content:"";position:absolute;left:4px;top:4px;width:22px;height:22px;border-radius:50%;background:#fff;transition:translate .2s}.w[aria-checked=true] i{background:var(--main)}.w[aria-checked=true] i::after{translate:22px 0}
.b{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;border-radius:15px;background:var(--main);color:#fff;font-size:19px;box-shadow:0 4px 0 var(--maind);padding:8px 14px;margin:6px 0 10px}.b:active{transform:translateY(3px);box-shadow:none}.b.g{background:var(--fl);color:var(--ink);box-shadow:0 4px 0 var(--line)}.b[disabled]{opacity:.6;cursor:default}
.zwei{display:grid;grid-template-columns:1fr 1fr;gap:10px}
label{display:block;font-size:14px;color:var(--mute);margin-bottom:4px}input[type=text],textarea{width:100%;font:600 16px/1.3 inherit;font-family:inherit;border:2px solid var(--line);background:var(--fl);color:var(--ink);border-radius:14px;padding:11px 13px;margin-bottom:6px}textarea{height:84px;font:16px/1.3 ui-monospace,monospace;resize:none;overflow-wrap:anywhere}
.st{background:var(--fl);border-radius:16px;padding:12px 14px;margin:10px 0}.st b{display:block;font-size:18px}.st span{color:var(--mute);font-size:14px}.st.e span,.e2{color:var(--rot)}
.wahl{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.wahl button{background:var(--fl);border:2px solid var(--line);border-radius:18px;padding:14px 10px;text-align:center}.wahl button:hover{border-color:var(--main)}.wahl b{display:block;font-size:18px;margin-bottom:4px}.wahl span{display:block;font-size:14px;color:var(--mute)}
.m{min-height:22px;font-size:14px;margin:4px 0 0}`;
let host, sh, seite = 'set', offen = false, fokus = null, spiel = {}, fragt = false, warteschlange = Promise.resolve();
function bauen() {
  if (host) return;
  host = document.createElement('div'); host.id = 'zz-fenster'; sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = `<style>${CSS_}</style><div class="hg"><div class="f" role="dialog" aria-modal="true" aria-labelledby="ti"></div></div>`;
  // Tasten und Tipps im Fenster sollen nicht im Spiel ankommen
  for (const n of ['keydown', 'keyup', 'keypress']) host.addEventListener(n, e => { if (n === 'keydown' && e.key === 'Escape' && !fragt) zu(); if (n === 'keydown' && e.key === 'Tab') halte(e); e.stopPropagation(); });
  for (const n of ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'wheel', 'click']) host.addEventListener(n, e => e.stopPropagation(), { passive: true });
  sh.querySelector('.hg').addEventListener('click', e => { if (e.target === e.currentTarget && !fragt) zu(); });
  sh.querySelector('.f').addEventListener('click', klick);
  sh.querySelector('.f').addEventListener('input', e => {
    const k = e.target.dataset.r; if (!k) return;
    const v = +e.target.value; if (spiel.an) try { spiel.an(k); } catch {}
    setze(k === 'vol' ? { vol: v, stumm: false } : { [k]: v });
  });
}
function halte(e) {   // Tab bleibt im Fenster
  const l = [...sh.querySelectorAll('button,input,textarea')].filter(x => x.offsetParent && !x.disabled); if (!l.length) return;
  const a = sh.activeElement, z = e.shiftKey ? l[0] : l[l.length - 1]; if (a === z || !a) { e.preventDefault(); (e.shiftKey ? l[l.length - 1] : l[0]).focus(); }
}
function zeige() {
  bauen(); if (!offen) fokus = document.activeElement;
  (fsEl() || document.body).append(host); offen = true;
}
function zu() { if (!offen) return; offen = false; host.remove(); try { fokus && fokus.focus({ preventScroll: true }); } catch {} }
const F = () => sh.querySelector('.f');
let meldeT;
function melde(t) { if (!offen) return; const m = sh.querySelector('.m'); if (m) { m.textContent = t; clearTimeout(meldeT); meldeT = setTimeout(() => { m.textContent = ''; }, 5000); } }

function oeffnen(s) {
  if (fragt) return; seite = s || 'set'; zeige();
  F().innerHTML = `<div class="k"><h2 id="ti">Menü</h2><button class="x" data-a="zu" aria-label="Schließen">${X}</button></div>
    <div class="t" role="tablist"><button role="tab" data-a="t" data-v="set">Einstellungen</button><button role="tab" data-a="t" data-v="konto">Spielstand</button></div>
    <div id="in"></div><p class="m" role="status"></p>`;
  inhalt(); sh.querySelector('.x').focus({ preventScroll: true });
}
function inhalt() {
  sh.querySelectorAll('.t button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === seite));
  if (seite === 'konto') return zeichneKonto();
  const z = (k, n) => `<div class="z"><label for="r-${k}" style="margin:0;font-size:16px;color:inherit">${n}</label><input type="range" id="r-${k}" data-r="${k}" min="0" max="100" step="5"><output></output></div>`;
  sh.getElementById('in').innerHTML = `<h3>Ton</h3>${z('vol', 'Lautstärke')}${'musik' in tag || !tag.spiel ? z('mus', 'Musik') + z('sfx', 'Effekte') : ''}
    <button class="w" role="switch" data-a="stumm"><span>Alles stumm</span><i></i></button>
    <h3>Aussehen</h3><div class="s">${[['auto', 'Automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']].map(([k, n]) => `<button data-a="thema" data-v="${k}">${n}</button>`).join('')}</div>
    <button class="w" role="switch" data-a="ruhig" style="margin-top:8px"><span>Weniger Animationen</span><i></i></button>
    ${kannVoll() ? '<button class="b" data-a="voll" style="margin-top:12px"></button>' : ''}`;
  zeichneSet();
}
function zeichneSet() {
  if (host) { host.toggleAttribute('data-d', root.dataset.zz === 'dark'); host.toggleAttribute('data-r', !!E.ruhig); }
  if (!offen || fragt || seite !== 'set') return;
  sh.querySelectorAll('[data-r]').forEach(i => { if (+i.value !== E[i.dataset.r]) i.value = E[i.dataset.r]; i.parentNode.querySelector('output').textContent = E[i.dataset.r] + ' %'; });
  sh.querySelectorAll('[data-a=thema]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === E.thema));
  for (const k of ['stumm', 'ruhig']) sh.querySelector(`[data-a=${k}]`).setAttribute('aria-checked', !!E[k]);
  const v = sh.querySelector('[data-a=voll]'); if (v) v.textContent = istVoll() ? 'Vollbild beenden' : 'Vollbild';
}
let kontoStand = '';
function zeichneKonto() {
  if (!offen || fragt || seite !== 'konto') return;
  const C = konto(), z = C.zustand, an = C.an && z !== 'fehlt', stand = [z, C.text, an, C.name, C.zuletzt, C.offen].join('|');
  const box = sh.getElementById('in'); if (box.querySelector('#kbox') && stand === kontoStand) return; kontoStand = stand;
  if (!box.querySelector('#kbox')) box.innerHTML = `<div id="kbox"></div><h3>Ohne Konto: Spielstand-Code</h3><p>Code auf diesem Gerät kopieren, auf dem anderen einfügen. Er enthält ${spieleAlle().length > 1 ? 'alle deine Spiele' : 'dein Spiel'}.</p>
    <textarea id="code" aria-label="Spielstand-Code" placeholder="Code hier einfügen" autocomplete="off" spellcheck="false"></textarea><div class="zwei"><button class="b g" data-a="cmach">Code kopieren</button><button class="b g" data-a="claden">Code laden</button></div>`;
  const kb = sh.getElementById('kbox'), hallo = C.name ? `Hallo ${esc(C.name)}!` : 'Du bist angemeldet';
  if (an && z !== 'verbinde') kb.innerHTML = `<div class="st ${z === 'fehler' ? 'e' : ''}"><b>${hallo}</b><span>${z === 'fehler' ? esc(C.text) : `In deinem Konto gesichert${C.zuletzt ? ' um ' + new Date(C.zuletzt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr' : ''}.${C.offen.length ? ` Noch nicht entschieden: ${esc(C.offen.join(', '))}. Das wird erst nach dem nächsten Öffnen gesichert.` : ''}`}</span></div>
      <p>Melde dich auf einem anderen Gerät mit demselben Claude-Konto an. Dann geht es dort genau hier weiter.</p>
      <div class="zwei"><button class="b" data-a="sichern">${z === 'fehler' ? 'Nochmal' : 'Jetzt sichern'}</button><button class="b g" data-a="ab">Abmelden</button></div>`;
  else if (z === 'verbinde') kb.innerHTML = '<div class="st"><b>Anmelden …</b><span>Deine Spielstände werden abgeglichen.</span></div>';
  else kb.innerHTML = `<h3>Anmelden</h3><p>Speichert deinen Spielstand in deinem Konto, damit du auf jedem Gerät weiterspielen kannst. Es gilt das Claude-Konto, mit dem du diese Seite geöffnet hast. Ein Passwort brauchst du hier nicht.</p>
      ${z === 'fehlt' ? '<p class="e2" role="alert">Hier ist gerade kein Claude-Konto verfügbar. Melde dich bei claude.ai an und öffne diese Seite dort neu, oder nimm den Spielstand-Code.</p>' : ''}
      <label for="name">Spitzname (wenn du magst)</label><input type="text" id="name" maxlength="20" autocomplete="off"><button class="b" data-a="an">Anmelden</button>`;
}
async function klick(e) {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, C = konto();
  if (a === 'zu') zu();
  else if (a === 't') { seite = b.dataset.v; inhalt(); }
  else if (a === 'thema') setze({ thema: b.dataset.v });
  else if (a === 'stumm') { if (E.stumm && spiel.an) spiel.an('vol'); setze({ stumm: !E.stumm }); }
  else if (a === 'ruhig') setze({ ruhig: !E.ruhig });
  else if (a === 'voll') { vollbild(); zu(); }
  else if (a === 'an') C.anmelden(sh.getElementById('name').value.trim());
  else if (a === 'ab') { b.disabled = true; C.abmelden(); }
  else if (a === 'sichern') { b.disabled = true; await C.sichern(); b.disabled = false; melde(C.zustand === 'an' ? 'Gesichert.' : ''); }
  else if (a === 'cmach') {
    const t = sh.getElementById('code'), c = codeMachen(); if (!c) return melde('Hier gibt es noch keinen Spielstand.');
    t.value = c; const hand = () => { t.focus(); t.select(); melde('Der Code ist markiert. Kopiere ihn jetzt selbst.'); };
    try { navigator.clipboard.writeText(c).then(() => melde('Code kopiert.'), hand); } catch { hand(); }
  } else if (a === 'claden') {
    const r = codeLesen(sh.getElementById('code').value); if (!r) return melde('Dieser Code stimmt nicht. Hast du ihn ganz kopiert?');
    const ok = await frage({ titel: 'Spielstand laden?', text: `Ersetzt deinen jetzigen Stand auf diesem Gerät: ${r.map(x => x[0].titel).join(', ')}.`, wahl: [['ja', 'Ja, laden', '', ''], ['nein', 'Abbrechen', '', '']], ohne: true });
    if (ok === 'ja') { r.forEach(([s, v]) => einsetzenAlle(s, v)); document.dispatchEvent(new CustomEvent('favs')); zu(); }
    else oeffnen('konto');
  }
}
// Frage mit zwei großen Knöpfen; mehrere Fragen kommen nacheinander
function frage(o) {
  return warteschlange = warteschlange.then(() => new Promise(fertig => {
    zeige(); fragt = true; zeichneSet();
    F().innerHTML = `<h2 id="ti">${esc(o.titel)}</h2><p style="margin-top:8px">${esc(o.text)}</p><div class="wahl">${o.wahl.map(([k, n, a, b]) => `<button data-w="${k}"><b>${esc(n)}</b>${a ? `<span>${esc(a)}</span>` : ''}${b ? `<span>${esc(b)}</span>` : ''}</button>`).join('')}</div>${o.ohne ? '' : '<button class="b g" data-w="">Später entscheiden</button>'}`;
    F().querySelector('[data-w]').focus({ preventScroll: true });
    F().querySelectorAll('[data-w]').forEach(b => b.onclick = e => { e.stopPropagation(); fragt = false; zu(); fertig(b.dataset.w); });
  }));
}
function kontoBeobachten() { try { konto().hoere(zeichneKonto); } catch {} }

window.ZZ = {
  get imPortal() { return !!eltern; }, wolke, spiele, einsetzen, einfrieren, frage, oeffnen, zahnrad: ZAHNRAD, vollbild, vollMerken,
  beiVollbild(f) { eigenesVollbild = f; },
  rahmen(r) { rahmen = r; },
  // Ein Spiel meldet sich an: klang({musik, effekte}) mit Werten von 0 bis 1, an() schaltet den Ton im Spiel wieder ein
  spiel(o) { spiel = o; if (o.klang) hoerer.push(o.klang); anwenden(); }
};
anwenden(); kontoBeobachten();
// Einzelnes Spiel ohne die Webseite drumherum: gleicht selbst ab
if (tag.spiel && !eltern) addEventListener('load', () => wolke.beiStart());
})();
