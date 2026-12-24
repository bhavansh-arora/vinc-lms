// The public side of a Mela page: mela.html#CODE, opened by scanning a QR card. No login.
// demo.… codes belong to the sample school of the sales demo and never touch the server.
import { projectById } from '../data/courses.js';
import { findLocal, pageHtml, stallHtml, pageUrl } from './mela.js';
import { viewPhoto } from './photos.js';
import { $, $$, esc, icon } from './ui.js';
import { t, tx, langButton } from '../i18n.js';

const root = $('#mela');
const photoSrc = (code, id) => `api/mela/${encodeURIComponent(code)}/photo/${encodeURIComponent(id)}`;
let shown = 0;

async function find(code) {
  if (code.startsWith('demo.')) { const { buildDemo } = await import('./demo-data.js'); return findLocal(buildDemo(), code); }
  let r;
  try { r = await fetch(`api/mela/${encodeURIComponent(code)}`, { cache: 'no-store' }); } catch { throw new Error(t('Could not reach VINC Lab. Check your internet connection and try again.')); }
  const json = /json/.test(r.headers.get('content-type') || '');
  if (json) {
    const d = await r.json();
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(tx(d.error));
    const src = (c, x) => (x && !x.art ? { ...x, src: photoSrc(c, x.id) } : x);
    if (d.kind === 'page') d.photos = d.photos.map(x => src(d.code, x)); else d.pages.forEach(x => { x.photo = src(x.code, x.photo); });
    return d;
  }
  const { load, db } = await import('./store.js'); load(); // no server: the data of this browser
  return findLocal(db(), code);
}

const top = `<div class="m-top"><a href="./" aria-label="VINC Lab"><img class="logo-l" src="assets/logo/vinc-lab-logo.svg" alt="VINC Lab" width="118" height="27"><img class="logo-d" src="assets/logo/vinc-lab-logo-dark.svg" alt="VINC Lab" width="118" height="27"></a>${langButton()}</div>`;
const made = `<p class="m-by">${t('Made with <b>VINC Lab</b>, the Kaushal Bodh skill studio for Grades 6–8.')} <a href="./">${t('See what it does')}</a></p>`;
const message = (h, p) => { document.title = `${h} · VINC Lab`; root.innerHTML = `${top}<div class="m-none"><h1>${h}</h1><p>${p}</p></div>${made}`; };

async function show() {
  const turn = ++shown, code = decodeURIComponent(location.hash.slice(1)).trim();
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  let d;
  try { d = code ? await find(code) : null; } catch (e) { if (turn === shown) message(t('Something went wrong'), esc(e.message)); return; }
  if (turn !== shown) return;
  if (!d) { message(t('This page is not open'), t('The code may be wrong, or the page was closed after the Mela. Please ask the student or teacher at the stall.')); return; }
  const p = projectById(d.pid);
  if (d.kind === 'stall') {
    document.title = `${p.title} · ${d.school.name}`;
    root.innerHTML = top + stallHtml(d, { cover: x => ({ title: x.name, ...x.photo }), href: c => `#${c}` }) + made;
  } else {
    document.title = `${d.name} · ${p.title}`;
    const extra = `<section class="m-try"><div><h2>${t('Try it yourself')}</h2><p>${t('Play the virtual lab we used to practise. It takes about two minutes.')}</p></div><button type="button" class="btn btn-brand" id="m-lab">${icon('play')} ${t('Play our lab')}</button></section>
      ${d.stall ? `<a class="btn btn-ghost m-all" href="#${esc(d.stall)}">${t('See everyone at this stall')} ${icon('arrow')}</a>` : ''}`;
    root.innerHTML = top + pageHtml(d, { extra }) + made;
    $$('[data-mp]', root).forEach(b => b.addEventListener('click', () => viewPhoto(d.photos, +b.dataset.mp)));
    $('#m-lab', root).addEventListener('click', async e => {
      const b = e.currentTarget; b.disabled = true;
      try {
        const { loadLessons, lessonOf, launchLab } = await import('./views/activity.js');
        await loadLessons(d.pid);
        const a = p.activities.find(x => lessonOf(d.pid, x.n)?.lab);
        await launchLab({}, p, a.n, lessonOf(d.pid, a.n), { record: false });
      } finally { b.disabled = false; }
    });
  }
  scrollTo(0, 0);
}
addEventListener('hashchange', show);
show();
