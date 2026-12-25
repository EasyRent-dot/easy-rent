// Gemeinsamer Code für Startseite und Spielseite.
const SEITE = 'Zockerzone';
const ALLE = window.SPIELE || [];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

const ICON = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.1 5.3 3 1.7-1.9 3.2-3 5.3-3 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>',
  full: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  reload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>',
  soon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7 10.5v4M5 12.5h4"/><circle cx="16" cy="11.2" r="1.1" fill="currentColor"/><circle cx="18" cy="13.8" r="1.1" fill="currentColor"/></svg>'
};
const LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5c12 0 19 9 19 21 0 11-8 17-19 17S5 37 5 26C5 14 12 5 24 5z" fill="#6c4cff"/><path d="M8 31c2 7 8 10 16 10s14-3 16-10c-4 5-9 7-16 7S12 36 8 31z" fill="#4f30e0"/><ellipse cx="16" cy="15" rx="5" ry="3" fill="#fff" opacity=".45" transform="rotate(-25 16 15)"/><circle cx="18" cy="24" r="4.2" fill="#fff"/><circle cx="30" cy="24" r="4.2" fill="#fff"/><circle cx="19" cy="25" r="2.2" fill="#1c1640"/><circle cx="31" cy="25" r="2.2" fill="#1c1640"/><path d="M19 32q5 4 10 0" stroke="#1c1640" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M33 6l3-4 1 5" fill="#ffc928"/><circle cx="36" cy="3" r="2.6" fill="#ffc928"/></svg>';
const logoHTML = () => `${LOGO}<span>Zocker<b>zone</b></span>`;

// Gespeicherte Favoriten und zuletzt gespielte Spiele
const lies = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} };
const favs = () => lies('zz_favs', []);
const istFav = id => favs().includes(id);
function toggleFav(id) {
  const f = favs(), i = f.indexOf(id);
  i < 0 ? f.push(id) : f.splice(i, 1);
  schreib('zz_favs', f);
  return i < 0;
}
const zuletzt = () => lies('zz_recent', []).map(id => ALLE.find(s => s.id === id)).filter(Boolean);
function merke(id) { schreib('zz_recent', [id, ...lies('zz_recent', []).filter(x => x !== id)].slice(0, 8)) }

const link = s => `spielen.html?spiel=${encodeURIComponent(s.id)}`;
function karte(s, i = 0) {
  return `<a class="card" href="${link(s)}" style="--cc:${esc(s.farbe)};animation-delay:${Math.min(i, 8) * 50}ms" data-id="${esc(s.id)}">
    <div class="pic"><img src="${esc(s.bild)}" alt="" loading="lazy" width="800" height="450">
      <div class="play"><span>${ICON.play}</span></div>
      ${s.neu ? '<span class="badge">NEU</span>' : ''}
    </div>
    <button class="fav ${istFav(s.id) ? 'on' : ''}" data-fav="${esc(s.id)}" aria-label="Favorit">${ICON.heart}</button>
    <div class="body"><h3>${esc(s.titel)}</h3><p>${esc(s.kurz)}</p>
      <div class="tags">${s.kategorien.map(k => `<span class="tag">${esc(k)}</span>`).join('')}</div></div>
  </a>`;
}
// Herz-Knöpfe auf Karten (Klick soll das Spiel nicht öffnen)
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fav]');
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const on = toggleFav(b.dataset.fav);
  document.querySelectorAll(`[data-fav="${CSS.escape(b.dataset.fav)}"]`).forEach(x => {
    x.classList.toggle('on', on); x.classList.remove('bump'); void x.offsetWidth; x.classList.add('bump');
  });
  document.dispatchEvent(new CustomEvent('favs'));
});

// Einstellungen und Anmeldung (das Menü selbst steckt in assets/zz.js)
const NUTZER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20.5c1-4 4-6 8-6s7 2 8 6"/></svg>';
{
  const set = $('#bSet'), k = $('#bKonto'), k2 = $('#bKonto2');
  set.innerHTML = ZZ.zahnrad; set.onclick = () => ZZ.oeffnen('set');
  if (k) k.onclick = () => ZZ.oeffnen('konto');
  if (k2) { k2.innerHTML = NUTZER; k2.onclick = () => ZZ.oeffnen('konto'); }
  const zeigen = () => {
    const w = ZZ.wolke, n = w.an ? (w.name || 'Mein Konto') : 'Anmelden';
    if (k) k.innerHTML = NUTZER + `<span>${esc(n)}</span>`;
    if (k2) { k2.title = n; k2.setAttribute('aria-label', n); k2.classList.toggle('da', w.an); }
  };
  zeigen(); ZZ.wolke.hoere(zeigen); document.addEventListener('zz-konto', zeigen);
}
