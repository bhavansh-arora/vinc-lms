// Kaushal Mela pages. A student writes one for a project (progress.mela), a teacher or the school
// approves it (progress.melaPage), and visitors open the approved copy with a QR code, without
// logging in (mela.html). This file holds what the editor, the checking screen and the public page
// share: the state of a page, its data and how it looks. The server rules are in server/logic.js.
import { projectById, FORMS } from '../data/courses.js';
import { esc, icon, art, fmtDate } from './ui.js';
import { picture, titleOf } from './photos.js';
import { t } from '../i18n.js';

export const MELA_PHOTOS = 6;
const DAYS = 30; // pages close this many days after the Mela
export const melaOpen = sch => !!sch && sch.active !== false && Date.now() < Date.parse(`${sch.melaDate}T00:00:00Z`) + (DAYS + 1) * 86400000;
export const firstName = n => { const w = String(n || '').split(/\s+/).filter(Boolean); return w.find(x => x.replace(/\./g, '').length > 2) || w[0] || ''; };
export const pageUrl = code => new URL(`mela.html#${code}`, location.origin + location.pathname).href;

// Where a page stands. `pending` is true when the student has sent something not yet checked.
export function melaState(pr, sch) {
  const m = pr?.mela, p = pr?.melaPage, pending = !!m?.ready && m.at !== p?.ver;
  const key = pr?.melaNo ? 'private' : pending ? 'check' : p?.on ? (melaOpen(sch) ? 'live' : 'closed') : p ? 'hidden' : m?.back && !m.ready ? 'back' : m && (m.made || m.learnt || m.ask || m.photos?.length) ? 'draft' : 'none';
  return { key, pending: pending && !pr.melaNo, live: !!p?.on && !pr.melaNo && melaOpen(sch), code: p?.code };
}
export const STATE = {
  none: [t('Not started'), ''], draft: [t('Being written'), ''], back: [t('Sent back'), 'todo'], check: [t('To check'), 'todo'],
  live: [t('Live now'), 'ok'], hidden: [t('Hidden'), ''], private: [t('Kept private'), ''], closed: [t('Closed after the Mela'), ''],
};
export const stateTag = s => `<span class="tag ${STATE[s.key][1]}">${STATE[s.key][0]}</span>`;

/* ---------- The data of a page (the same shape the server sends to visitors) ---------- */
const schoolOf = s => ({ name: s.name, studio: s.studio, color: s.color, initials: s.initials, melaDate: s.melaDate });
export const draftData = (stu, sec, sch, pid, pr) => {
  const m = pr?.mela || {};
  return { kind: 'page', pid, name: firstName(stu.name), grade: sec?.grade || +pid[1], school: schoolOf(sch), made: m.made || '', learnt: m.learnt || '', ask: m.ask || '', photos: (m.photos || []).map(id => pr.portfolio.find(x => x.id === id)).filter(Boolean) };
};
export const approvedData = (stu, sec, sch, pid, pr) => {
  const p = pr.melaPage;
  return { kind: 'page', code: p.code, pid, name: firstName(stu.name), grade: sec?.grade || +pid[1], school: schoolOf(sch), made: p.made, learnt: p.learnt, ask: p.ask, photos: p.photos.filter(x => pr.portfolio.some(y => y.id === x.id)) };
};
// The same lookup as the server's, for the sales demo and the browser-only preview.
export function findLocal(D, code) {
  for (const stu of D.users) {
    if (stu.role !== 'student') continue;
    for (const [pid, pr] of Object.entries(D.progress[stu.id] || {})) if (pr.melaPage?.code === code) {
      const sch = D.schools.find(s => s.id === stu.schoolId), sec = sch.sections.find(s => s.id === stu.sectionId);
      return melaState(pr, sch).live ? { ...approvedData(stu, sec, sch, pid, pr), stall: D.stalls?.[`${sec?.id}|${pid}`] || null } : null;
    }
  }
  const key = Object.keys(D.stalls || {}).find(k => D.stalls[k] === code);
  if (!key) return null;
  const [secId, pid] = key.split('|'), sch = D.schools.find(s => s.sections.some(x => x.id === secId)), sec = sch?.sections.find(x => x.id === secId);
  if (!melaOpen(sch)) return null;
  const pages = D.users.filter(u => u.role === 'student' && u.sectionId === secId).map(u => ({ u, pr: D.progress[u.id]?.[pid] })).filter(x => melaState(x.pr, sch).live)
    .map(({ u, pr }) => { const d = approvedData(u, sec, sch, pid, pr); return { code: d.code, name: d.name, made: d.made.slice(0, 140), photo: d.photos[0] || null }; });
  return { kind: 'stall', code, pid, grade: sec.grade, section: sec.name, school: schoolOf(sch), pages };
}

/* ---------- How it looks ---------- */
const colorOf = s => (/^#[0-9a-f]{6}$/i.test(s.color) ? s.color : '#1F6F66');
const badge = s => `<p class="m-school"><span>${esc(s.initials)}</span><b>${esc(s.name)}</b></p>`;
const foot = d => `<footer class="m-foot"><p>${icon('calendar')} ${t('Kaushal Mela · {date}', { date: fmtDate(Date.parse(`${d.school.melaDate}T09:00:00`), { day: 'numeric', month: 'long', year: 'numeric' }) })}</p></footer>`;

export function pageHtml(d, { extra = '' } = {}) {
  const p = projectById(d.pid), blank = s => `<span class="m-blank">${s}</span>`;
  return `<article class="mela f-${p.form}" style="--sc:${colorOf(d.school)}">
    <header class="m-hero">${badge(d.school)}<div class="m-art" aria-hidden="true">${art(p.art)}</div>
      <div class="m-hi"><h1>${t("Hi, I'm {name}", { name: esc(d.name) })}</h1><p class="m-proj">${esc(p.title)}</p><p class="m-meta">${t('Grade {g}', { g: d.grade })} · ${esc(FORMS[p.form].name)}</p></div></header>
    ${d.ask ? `<section class="m-ask"><small>${t('Ask me this')}</small><p>${esc(d.ask)}</p></section>` : ''}
    <section class="m-sec"><h2>${t('What I made')}</h2><p class="m-text">${d.made ? esc(d.made) : blank(t('Your words will show here.'))}</p></section>
    ${d.photos.length ? `<div class="m-pics n${Math.min(d.photos.length, 3)}">${d.photos.map((x, i) => `<button type="button" class="m-pic" data-mp="${i}" aria-label="${t('Open the photo: {title}', { title: esc(titleOf(x)) })}">${picture(x)}<span>${esc(x.text || titleOf(x))}</span></button>`).join('')}</div>` : ''}
    <section class="m-sec m-learnt"><h2>${t('What I learnt')}</h2><p class="m-text">${d.learnt ? esc(d.learnt) : blank(t('Your words will show here.'))}</p></section>
    <section class="m-sec"><h2>${t('Skills in this project')}</h2><ul class="m-skills">${p.goals.map(g => `<li>${icon('check')}<span>${esc(g)}</span></li>`).join('')}</ul></section>
    ${extra}${foot(d)}</article>`;
}

// `cover(page)` gives the first photo of a page ready to show; `href(code)` its link.
export function stallHtml(d, { cover, href }) {
  const p = projectById(d.pid);
  return `<article class="mela stall f-${p.form}" style="--sc:${colorOf(d.school)}">
    <header class="m-hero">${badge(d.school)}<div class="m-art" aria-hidden="true">${art(p.art)}</div>
      <div class="m-hi"><h1>${esc(p.title)}</h1><p class="m-proj">${t('Grade {g} · {name}', { g: d.grade, name: esc(d.section) })}</p><p class="m-meta">${esc(p.summary)}</p></div></header>
    <h2 class="m-count">${d.pages.length ? t('Meet the makers') : t('The pages of this stall are not open yet. Please ask the students about their work.')}</h2>
    <div class="m-list">${d.pages.map(x => `<a class="m-card" href="${esc(href(x.code))}"><span class="m-cover">${x.photo ? picture(cover(x)) : art(p.art)}</span><b>${esc(x.name)}</b><small>${esc(x.made)}</small></a>`).join('')}</div>
    ${foot(d)}</article>`;
}
