// Students' photos: showing them, opening them full size, and adding them.
// With the server, a portfolio item holds "photo:<id>" and the picture is fetched, with this
// person's login, when it scrolls into view. In browser-only mode it holds the picture itself.
import { fetchPhoto, isRemote, session, uid } from './store.js';
import { $, $$, esc, icon, art, fmtDate, modal, resizeImage } from './ui.js';
import { t, titleText, toEnglishTitles } from '../i18n.js';

/* ---------- Loading ---------- */
const urls = new Map(); // "photo:<id>" -> promise of an address the page can show
const MAX = 200;
let owner = null; // photos fetched for one login are dropped when someone else logs in
export function photoUrl(ref) {
  const who = session.get()?.token || null;
  if (who !== owner) { forgetPhotos(); owner = who; }
  if (!urls.has(ref)) {
    const p = fetchPhoto(ref).then(b => URL.createObjectURL(b));
    p.catch(() => urls.delete(ref)); // try again next time
    urls.set(ref, p);
    if (urls.size > MAX) { const [k, old] = urls.entries().next().value; urls.delete(k); old.then(u => setTimeout(() => URL.revokeObjectURL(u), 60000), () => {}); }
  }
  return urls.get(ref);
}
function forgetPhotos() { for (const p of urls.values()) p.then(u => URL.revokeObjectURL(u), () => {}); urls.clear(); }

const fill = img => {
  const ref = img.dataset.photo; img.removeAttribute('data-photo');
  photoUrl(ref).then(u => { img.src = u; }, () => { img.closest('.ph-img')?.classList.add('lost'); });
};
const near = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { near.unobserve(e.target); fill(e.target); } }), { rootMargin: '300px' }) : null;
new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) for (const img of n.matches('[data-photo]') ? [n] : n.querySelectorAll('[data-photo]')) near ? near.observe(img) : fill(img); }).observe(document.documentElement, { childList: true, subtree: true });

export const isPhoto = it => !!(it.img || it.art);
export const titleOf = it => titleText(it.title || '');
// The picture of a portfolio item: a photo, or the project's drawing.
export function picture(it) {
  if (it.src) return `<span class="ph-img"><img src="${esc(it.src)}" alt="${esc(titleOf(it))}" loading="lazy"></span>`; // a Mela visitor's address for it
  if (!it.img) return it.art ? art(it.art) : `<span class="pf-note">${icon('book')}</span>`;
  const src = it.img.startsWith('photo:') ? `data-photo="${esc(it.img)}"` : /^data:image\/|^assets\/demo\/g[678]p[1-6]\.webp$/.test(it.img) ? `src="${esc(it.img)}"` : '';
  return `<span class="ph-img"><img ${src} alt="${esc(titleOf(it))}"></span>`;
}

/* ---------- A row of photos that open full size ---------- */
// items may carry `who` (the student) and `project`.
export function photoStrip(items, cls = '') {
  return `<div class="ph-strip ${cls}">${items.map((it, i) => `<button type="button" class="ph" data-ph="${i}" aria-label="${t('Open the photo: {title}', { title: esc(titleOf(it)) })}">
    <span class="ph-pic">${picture(it)}</span><span class="ph-cap"><b>${esc(it.who || it.text || titleOf(it))}</b><small>${it.who ? esc(it.text || titleOf(it)) : fmtDate(it.at)}</small></span></button>`).join('')}</div>`;
}
export function bindStrip(root, items) { $$('[data-ph]', root).forEach(b => b.addEventListener('click', () => viewPhoto(items, +b.dataset.ph))); }

export function viewPhoto(items, i = 0) {
  const d = modal('<div class="pv"></div>', { wide: true });
  d.classList.add('pv-modal');
  const box = $('.pv', d);
  const show = n => {
    i = (n + items.length) % items.length;
    const it = items[i];
    box.innerHTML = `<div class="pv-pic">${picture(it)}</div>
      <div class="pv-text"><h2>${esc(titleOf(it))}</h2><p class="muted small">${[it.who, it.project, fmtDate(it.at)].filter(Boolean).map(esc).join(' · ')}</p>${it.text ? `<p>${esc(it.text)}</p>` : ''}</div>
      <div class="pv-nav">${items.length > 1 ? `<button type="button" class="btn btn-ghost btn-sm" data-go="-1">${t('Previous')}</button><span class="muted small">${t('{n} of {total}', { n: i + 1, total: items.length })}</span><button type="button" class="btn btn-ghost btn-sm" data-go="1">${t('Next')}</button>` : ''}<button type="button" class="btn btn-brand btn-sm" data-shut>${t('Close')}</button></div>`;
  };
  box.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { const by = +g.dataset.go; show(i + by); $(`[data-go="${by}"]`, box)?.focus(); } else if (e.target.closest('[data-shut]')) d.close(); });
  d.addEventListener('keydown', e => { if (items.length > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) show(i + (e.key === 'ArrowRight' ? 1 : -1)); });
  show(i);
  return d;
}

/* ---------- Adding ---------- */
export const PHOTOS_PER_ACTIVITY = 4;
// Big enough to look at closely on the server; smaller where everything must fit in the browser.
export const readPhoto = file => (isRemote() ? resizeImage(file, 1100, .78) : resizeImage(file));
export const activityPhotos = (pr, n) => (pr?.portfolio || []).filter(x => x.act === n);
/** A photo, a drawing (both `img`) or a written note (`text`) for an activity. They count the same in the portfolio. */
export function addActivityWork(a, pr, { img = null, text = '' }) {
  const it = { id: uid('pf'), kind: img ? 'photo' : 'note', img, title: toEnglishTitles(a.title), text, at: Date.now(), act: a.n };
  pr.portfolio.push(it);
  return it;
}
