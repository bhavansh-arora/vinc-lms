// Kaushal Mela pages inside the portal: the student's editor, the checking list for teachers and
// schools with the QR cards and stall poster, and a parent's list of their child's pages.
import { projectById } from '../../data/courses.js';
import { school, section, user, progress, studentsOf, saveWork, melaAct, log, db } from '../store.js';
import { MELA_PHOTOS, melaState, stateTag, draftData, approvedData, pageHtml, pageUrl, firstName, melaOpen } from '../mela.js';
import { picture, isPhoto, titleOf, viewPhoto } from '../photos.js';
import { qrSvg } from '../qr.js';
import { $, $$, esc, icon, art, modal, toast, printOnly } from '../ui.js';
import { t, tx } from '../../i18n.js';
import { secLabel } from './shared.js';

const place = stu => { const sch = school(stu.schoolId); return [section(sch, stu.sectionId), sch]; };
const draft = (stu, pid) => draftData(stu, ...place(stu), pid, progress(stu.id, pid));
const approved = (stu, pid) => approvedData(stu, ...place(stu), pid, progress(stu.id, pid));
const stateOf = (stu, pid) => melaState(progress(stu.id, pid), school(stu.schoolId));
const bindPics = (el, photos) => $$('[data-mp]', el).forEach(b => b.addEventListener('click', () => viewPhoto(photos, +b.dataset.mp)));

/* ---------- Student: write the page ---------- */
export function melaTab(ctx, p, pr) {
  const { me } = ctx, s = stateOf(me, p.id), m = () => pr.mela || {};
  const pics = pr.portfolio.filter(isPhoto).sort((a, b) => b.at - a.at);
  const banner = s.key === 'private' ? `<div class="mela-note"><b>${t('Your parent has asked to keep this page private.')}</b><p>${t('You can still write it, but visitors cannot open it.')}</p></div>`
    : m().back && !m().ready ? `<div class="mela-note"><b>${t('Your teacher asks:')}</b><p>${esc(tx(m().back))}</p></div>`
      : s.pending ? `<div class="mela-note"><b>${t('Sent to your teacher.')}</b><p>${t('It opens to visitors once your teacher approves it. If you change something, send it again.')}</p></div>` : '';
  return {
    html: `<div class="mela-edit"><div>
        <p class="lead-in">${t('Make a page about this project for the Kaushal Mela. Visitors scan your QR code and see your work on their phone.')}</p>
        ${s.live ? `<section class="card mela-live"><div>${qrSvg(pageUrl(s.code), t('QR code of your Mela page'))}</div><div><h3 class="h-card">${icon('check')} ${t('Your page is live')}</h3><p class="muted small">${t('Anyone who scans this code can see it. If you change your page, visitors keep seeing this version until your teacher approves the new one.')}</p><a class="btn btn-ghost btn-sm" href="${esc(pageUrl(s.code))}" target="_blank" rel="noopener">${t('Open my page')}</a></div></section>` : ''}
        <div id="mela-banner">${banner}</div>
        <section class="card"><form class="mela-form" id="mela-f">
          <label for="mf-made">${t('What did you make or do?')}</label>
          <textarea id="mf-made" name="made" rows="4" maxlength="600" placeholder="${t('Start with what a visitor can see on your table.')}">${esc(m().made || '')}</textarea>
          <label for="mf-learnt">${t('What did you learn?')}</label>
          <textarea id="mf-learnt" name="learnt" rows="4" maxlength="600" placeholder="${t('Something that surprised you, or that you would do differently.')}">${esc(m().learnt || '')}</textarea>
          <label for="mf-ask">${t('A question visitors can ask you')} <span class="muted">${t('(optional)')}</span></label>
          <input id="mf-ask" name="ask" maxlength="160" value="${esc(m().ask || '')}" placeholder="${t('e.g. Why did our first try not work?')}">
          <label id="mf-pics">${t('Photos and drawings')} <span class="muted">${t('(choose up to {n})', { n: MELA_PHOTOS })}</span></label>
          ${pics.length ? `<div class="mela-pick" role="group" aria-labelledby="mf-pics">${pics.map(x => `<button type="button" data-pick="${esc(x.id)}" aria-label="${esc(x.text || titleOf(x))}">${picture(x)}</button>`).join('')}</div>` : `<p class="hint">${t('You have no photos or drawings in this project yet. Your page can go without them.')} <a href="#/student/p/${p.id}/activities">${t('Open an activity to add some')}</a></p>`}
          <p class="hint">${t('Visitors see only your first name, your grade and your school. Do not write your surname, phone number or address, and ask before you show a friend\'s face.')}</p>
          <button class="btn btn-brand" type="submit" id="mf-send">${icon('arrow')} ${t('Send to my teacher')}</button>
        </form></section>
      </div>
      <div class="mela-side"><h3 class="h-card">${icon('eye')} ${t('What visitors will see')}</h3><div class="mela-frame" id="mela-prev"></div></div></div>`,
    mount(el) {
      const show = () => {
        const d = draft(me, p.id), sel = m().photos || [];
        $('#mela-prev', el).innerHTML = pageHtml(d); bindPics($('#mela-prev', el), d.photos);
        $$('[data-pick]', el).forEach(b => { const i = sel.indexOf(b.dataset.pick); b.setAttribute('aria-pressed', i >= 0); $('i', b)?.remove(); if (i >= 0) b.insertAdjacentHTML('beforeend', `<i>${i + 1}</i>`); });
        const st = stateOf(me, p.id); $('#mf-send', el).disabled = st.pending || (m().ready && m().at === pr.melaPage?.ver);
      };
      const edit = o => { // any change needs a new check by the teacher
        const back = pr.mela?.back;
        pr.mela = { made: '', learnt: '', ask: '', photos: [], ...pr.mela, ...o, ready: false, at: Date.now() };
        if (!back) $('#mela-banner', el).innerHTML = '';
        show();
      };
      show();
      for (const k of ['made', 'learnt', 'ask']) {
        const f = $(`#mf-${k}`, el);
        f.addEventListener('input', () => edit({ [k]: f.value }));
        f.addEventListener('change', () => saveWork());
      }
      $$('[data-pick]', el).forEach(b => b.addEventListener('click', () => {
        const sel = [...(m().photos || [])].filter(id => pr.portfolio.some(x => x.id === id)), i = sel.indexOf(b.dataset.pick);
        if (i >= 0) sel.splice(i, 1); else if (sel.length < MELA_PHOTOS) sel.push(b.dataset.pick); else { toast(t('You can show up to {n} photos.', { n: MELA_PHOTOS }), 'warn'); return; }
        edit({ photos: sel }); saveWork();
      }));
      $('#mela-f', el).addEventListener('submit', e => {
        e.preventDefault();
        for (const k of ['made', 'learnt']) if (!(m()[k] || '').trim()) { toast(t('Write what you made and what you learnt first.'), 'warn'); $(`#mf-${k}`, el).focus(); return; }
        pr.mela.ready = true; pr.mela.at = Date.now(); delete pr.mela.back;
        log(me.name, `sent a Mela page for ${p.title} to the teacher`, me.schoolId);
        saveWork(); toast(t('Sent to your teacher.')); document.activeElement?.blur(); ctx.rerender();
      });
    },
  };
}

/* ---------- Teachers and schools: check pages, print QR codes ---------- */
const state = { who: null, sec: null, pid: null };
export const toCheck = kids => kids.reduce((n, k) => n + Object.values(db().progress[k.id] || {}).filter(pr => melaState(pr, school(k.schoolId)).pending).length, 0);

export function melaStaff(ctx, secs) {
  const sch = school(ctx.me.schoolId);
  if (state.who !== ctx.me.id) Object.assign(state, { who: ctx.me.id, sec: null, pid: null });
  const kidsOf = s => studentsOf(sch.id, s.id), waits = (s, pid) => kidsOf(s).filter(k => stateOf(k, pid).pending).length;
  const all = s => Object.values(s.projects);
  // Open on the class and project with something to check.
  const sec = secs.find(s => s.id === state.sec) || secs.find(s => all(s).some(pid => waits(s, pid))) || secs[0];
  if (!sec) return { title: t('Kaushal Mela'), nav: 'mela', html: `<div class="empty"><p>${t('Add a section first.')}</p></div>` };
  const some = k => ({ kids: kidsOf(sec).filter(x => stateOf(x, k).key !== 'none').length, k });
  const pid = all(sec).includes(state.pid) ? state.pid : all(sec).find(x => waits(sec, x)) || all(sec).map(some).sort((a, b) => b.kids - a.kids)[0].k;
  const kids = kidsOf(sec), rows = kids.map(k => ({ k, s: stateOf(k, pid) })), live = rows.filter(r => r.s.live), P = projectById(pid);
  const stall = db().stalls?.[`${sec.id}|${pid}`], opt = (v, l, on) => `<option value="${esc(v)}" ${on ? 'selected' : ''}>${esc(l)}</option>`;
  return {
    title: t('Kaushal Mela'), nav: 'mela',
    html: `<p class="lead-in">${t('Students write a page about each project. You check it, then visitors at the Mela can open it by scanning a QR code. Nothing is public until you approve it.')}</p>
    ${melaOpen(sch) ? '' : `<div class="mela-note"><b>${t('The Mela date has passed.')}</b><p>${t('Pages close 30 days after the Mela. To open them again, set the new date in the Year plan.')}</p></div>`}
    <div class="toolbar">
      <label class="sel"><span class="sr-only">${t('Section')}</span><select id="me-sec">${secs.map(s => opt(s.id, secLabel(s), s === sec)).join('')}</select></label>
      <label class="sel"><span class="sr-only">${t('Project')}</span><select id="me-proj">${all(sec).map(x => { const n = waits(sec, x); return opt(x, projectById(x).title + (n ? ` (${n})` : ''), x === pid); }).join('')}</select></label>
      <span class="muted">${t('{live} live · {n} to check', { live: live.length, n: rows.filter(r => r.s.pending).length })}</span>
    </div>
    ${live.length ? `<section class="card"><h2 class="h-card">${icon('star')} ${t('For the stall')}</h2><p class="muted">${t('Give each student their own card, and put one poster on the table. The poster opens a list of everyone at this stall.')}</p>
      <div class="mela-acts"><button class="btn btn-brand btn-sm" id="me-cards">${icon('download')} ${t(live.length === 1 ? 'Print {n} QR card' : 'Print {n} QR cards', { n: live.length })}</button>${stall ? `<button class="btn btn-ghost btn-sm" id="me-poster">${icon('download')} ${t('Print the stall poster')}</button><a class="btn btn-ghost btn-sm" href="${esc(pageUrl(stall))}" target="_blank" rel="noopener">${t('Open the stall page')}</a>` : ''}</div></section>` : ''}
    <section class="card tbl-card"><table class="tbl"><thead><tr><th>${t('Student')}</th><th>${t('Mela page')}</th><th></th></tr></thead><tbody>
      ${rows.map(({ k, s }) => `<tr><td><b>${esc(k.name)}</b></td><td>${stateTag(s)}${s.pending && s.live ? ` <span class="muted small">${t('An earlier version is live')}</span>` : ''}</td><td>${s.pending ? `<button class="btn btn-brand btn-sm" data-open="${esc(k.id)}">${t('Check page')}</button>` : s.code || ['draft', 'back'].includes(s.key) ? `<button class="btn btn-ghost btn-sm" data-open="${esc(k.id)}">${t('View')}</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="3" class="muted">${t('No students in this section yet.')}</td></tr>`}</tbody></table></section>`,
    mount(el) {
      $('#me-sec', el).addEventListener('change', e => { Object.assign(state, { sec: e.target.value, pid: null }); ctx.rerender(); });
      $('#me-proj', el).addEventListener('change', e => { Object.assign(state, { sec: sec.id, pid: e.target.value }); ctx.rerender(); });
      $$('[data-open]', el).forEach(b => b.addEventListener('click', () => { Object.assign(state, { sec: sec.id, pid }); checkModal(ctx, user(b.dataset.open), pid); }));
      $('#me-cards', el)?.addEventListener('click', () => printCards(live.map(r => r.k), pid));
      $('#me-poster', el)?.addEventListener('click', () => printPoster(sch, sec, P, stall));
    },
  };
}

function checkModal(ctx, stu, pid) {
  const s = stateOf(stu, pid), pr = progress(stu.id, pid), first = esc(firstName(stu.name)), ver = pr.mela?.at;
  const d = s.pending || !pr.melaPage ? draft(stu, pid) : approved(stu, pid);
  const dlg = modal(`<div class="mm-head"><div><p class="eyebrow">${esc(projectById(pid).title)}</p><h2>${esc(stu.name)}</h2></div>${stateTag(s)}</div>
    <div class="mela-check"><div class="mela-frame">${pageHtml(d)}</div><aside>
      ${s.pending ? `<b>${t('Before you approve')}</b><ul><li>${t('No surname, phone number or address in the text')}</li><li>${t('No child is shown whose family has not agreed')}</li><li>${t('The words are {name}\'s own', { name: first })}</li></ul>
        <button class="btn btn-brand" data-act="publish">${icon('check')} ${t('Approve and open to visitors')}</button>
        <label for="mb-note"><b>${t('Or send it back with a note')}</b></label><textarea id="mb-note" rows="3" maxlength="300" placeholder="${t('What should change?')}"></textarea><button class="btn btn-ghost" data-act="back">${t('Send back')}</button>`
        : s.live ? `${qrSvg(pageUrl(s.code), t('QR code'))}<a class="btn btn-ghost" href="${esc(pageUrl(s.code))}" target="_blank" rel="noopener">${t('Open the page')}</a><button class="btn btn-ghost" id="mc-print">${icon('download')} ${t('Print this QR card')}</button><button class="btn btn-ghost danger" data-act="hide">${t('Hide this page')}</button>`
          : s.key === 'hidden' ? `<p class="muted">${t('Visitors cannot open this page. The same QR card works again when you show it.')}</p><button class="btn btn-brand" data-act="show">${t('Show it again')}</button>`
            : s.key === 'private' ? `<p class="muted">${t('A parent has asked to keep this page private. Only the parent can change this.')}</p>`
              : s.key === 'closed' ? `<p class="muted">${t('Pages close 30 days after the Mela. To open them again, set the new date in the Year plan.')}</p>`
                : `<p class="muted">${t('{name} is still writing this page.', { name: first })}</p>`}
      <button class="btn btn-ghost" data-close>${t('Close')}</button></aside></div>`, { wide: true });
  dlg.classList.add('mela-modal');
  bindPics(dlg, d.photos);
  $('#mc-print', dlg)?.addEventListener('click', () => printCards([stu], pid));
  $$('[data-act]', dlg).forEach(b => b.addEventListener('click', async () => {
    const act = b.dataset.act;
    $$('[data-act]', dlg).forEach(x => { x.disabled = true; });
    try {
      await melaAct(ctx.me, stu, pid, act, { ver, note: $('#mb-note', dlg)?.value.trim() });
      toast({ publish: t('Approved. The page is live.'), back: t('Sent back to {name}.', { name: firstName(stu.name) }), hide: t('Hidden. Visitors cannot open it now.'), show: t('The page is live again.') }[act]);
    } catch (e) { toast(e.message, 'bad', 6000); }
    dlg.close(); setTimeout(() => ctx.rerender(), 300);
  }));
}

const SCAN = `Scan to see my work<br><span lang="hi">मेरा काम देखने के लिए स्कैन करें</span>`, SCAN_ALL = `Scan to see our work<br><span lang="hi">हमारा काम देखने के लिए स्कैन करें</span>`; // both languages, for every visitor
const colour = s => (/^#[0-9a-f]{6}$/i.test(s.color) ? s.color : '#1F6F66');
function printCards(kids, pid) {
  const P = projectById(pid), sheets = [];
  for (let i = 0; i < kids.length; i += 8) sheets.push(kids.slice(i, i + 8));
  printOnly(sheets.map(list => `<div class="mp-sheet mp-cards">${list.map(k => { const [sec, sch] = place(k); return `<div class="mp-card" style="--sc:${colour(sch)}"><div><p class="mp-school">${esc(sch.name)}</p><h2>${esc(firstName(k.name))}</h2><p>${esc(P.title)}<br>${t('Grade {g}', { g: sec.grade })}</p><p class="mp-scan">${SCAN}</p></div>${qrSvg(pageUrl(stateOf(k, pid).code))}</div>`; }).join('')}</div>`).join(''),
    { page: 'size: A4 portrait; margin: 8mm;', title: `${P.title} - QR` });
}
function printPoster(sch, sec, P, code) {
  printOnly(`<div class="mp-sheet mp-poster" style="--sc:${colour(sch)}"><p class="mp-school">${esc(sch.name)}</p><div><h1>${esc(P.title)}</h1><p class="m-meta">${esc(secLabel(sec))}</p></div><div class="mp-art">${art(P.art)}</div><div class="mp-qr">${qrSvg(pageUrl(code))}</div><p class="mp-scan">${SCAN_ALL}</p></div>`,
    { page: 'size: A4 portrait; margin: 10mm;', title: `${P.title} - ${sec.name}` });
}

/* ---------- Parents: see the child's pages, or keep one private ---------- */
export function melaParentRows(kid, ids) {
  const rows = ids.map(pid => ({ pid, s: stateOf(kid, pid) })).filter(({ pid, s }) => s.live || s.pending || s.key === 'private' || progress(kid.id, pid)?.melaPage);
  if (!rows.length) return '';
  return `<ul class="mela-rows">${rows.map(({ pid, s }) => `<li><b>${esc(projectById(pid).title)}</b>${stateTag(s)}<button class="btn btn-ghost btn-sm" data-mela-view="${pid}">${t('See the page')}</button>
    ${s.key === 'private' ? `<button class="btn btn-ghost btn-sm" data-mela-set="${pid}|allow">${t('Allow visitors again')}</button>` : `<button class="btn btn-ghost btn-sm" data-mela-set="${pid}|private">${t('Keep private')}</button>`}</li>`).join('')}</ul>
    <p class="small">${t('Visitors who scan the QR code see only the first name, grade, school and the work on the page. You can keep a page private at any time.')}</p>`;
}
export function bindMelaParent(el, ctx, kid) {
  $$('[data-mela-view]', el).forEach(b => b.addEventListener('click', () => {
    const pid = b.dataset.melaView, pr = progress(kid.id, pid), d = pr.melaPage ? approved(kid, pid) : draft(kid, pid);
    const dlg = modal(`<div class="mela-frame">${pageHtml(d)}</div><div class="modal-actions"><button class="btn btn-brand" data-close>${t('Close')}</button></div>`, { wide: true }); bindPics(dlg, d.photos);
  }));
  $$('[data-mela-set]', el).forEach(b => b.addEventListener('click', async () => {
    const [pid, act] = b.dataset.melaSet.split('|'); b.disabled = true;
    try { await melaAct(ctx.me, kid, pid, act); toast(act === 'private' ? t('This page is now private.') : t('This page can be shown at the Mela again.')); } catch (e) { toast(e.message, 'bad', 6000); }
    ctx.rerender();
  }));
}
