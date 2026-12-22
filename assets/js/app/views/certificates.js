// Certificates. A student earns one for each project once every activity is done and all five
// parts are marked, and one for the year when all their projects are complete. They are worked out
// from the marks, so there is nothing to issue by hand; a corrected mark shows on the certificate.
import { projectById } from '../../data/courses.js';
import { db, school, section, user, projectsFor } from '../store.js';
import { projectScore, yearSummary, band } from '../scoring.js';
import { $, $$, esc, icon, modal, fmtDate } from '../ui.js';
import { t } from '../../i18n.js';

const lastAt = pr => Math.max(0, ...Object.values(pr.acts).map(a => a.at || 0), ...pr.quiz.map(q => q.at || 0), ...pr.feedback.map(f => f.at || 0), ...pr.portfolio.map(f => f.at || 0));
// A short number that is always the same for the same certificate.
function certNo(id, grade) {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return `KB${grade}-${h.toString(36).toUpperCase().padStart(7, '0').slice(-6)}`;
}

// Every certificate a student can earn this year: { key, kind, pid, got, score, at, title }.
export function certsFor(stu) {
  const ids = projectsFor(stu), prog = db().progress[stu.id] || {}, year = yearSummary(prog, ids);
  const list = year.per.map(x => ({ key: x.id, kind: 'project', pid: x.id, got: x.complete, score: x.final, at: x.complete ? lastAt(prog[x.id]) : null, title: projectById(x.id).title, left: x }));
  const all = list.length > 0 && list.every(c => c.got);
  return [...list, { key: 'year', kind: 'year', got: all, score: all ? year.score : null, at: all ? Math.max(...list.map(c => c.at)) : null, title: t('Kaushal Bodh year certificate') }];
}

export function certHtml(stu, c) {
  const sch = school(stu.schoolId), sec = section(sch, stu.sectionId), g = sec?.grade || 6;
  const teacher = user(sec?.teacherId)?.name || '', coord = db().users.find(u => u.role === 'school' && u.schoolId === stu.schoolId)?.name || '';
  const p = c.pid ? projectById(c.pid) : null;
  const skills = p ? p.goals.slice(0, 3) : projectsFor(stu).map(id => projectById(id).title);
  return `<div class="cert" style="--cb:${esc(sch?.color || '#1F6F66')}"><div class="cert-in">
    <div class="cert-head"><span class="cert-badge">${esc(sch?.initials || '')}</span><div><b>${esc(sch?.name || '')}</b><small>${esc(sch?.studio || '')}</small></div></div>
    <p class="cert-title">${p ? t('Certificate of Completion') : t('Certificate of Achievement')}</p>
    <p class="cert-line">${t('This certificate is awarded to')}</p>
    <p class="cert-name">${esc(stu.name)}</p>
    <p class="cert-line">${p ? t('of Grade {g} · {section}, for completing the Kaushal Bodh project', { g, section: esc(sec?.name || '') }) : t('of Grade {g} · {section}, for completing all Kaushal Bodh projects of the year', { g, section: esc(sec?.name || '') })}</p>
    ${p ? `<p class="cert-proj">${esc(p.title)}</p>` : ''}
    <ul class="cert-skills">${skills.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    <p class="cert-score">${t('Score {score}% · {band}', { score: c.score, band: band(c.score) })}</p>
    <div class="cert-foot">
      <span><b>${esc(teacher) || '&nbsp;'}</b><small>${t('Kaushal Bodh teacher')}</small></span>
      <span class="cert-meta">${fmtDate(c.at, { day: 'numeric', month: 'long', year: 'numeric' })}<br>${t('No. {no}', { no: certNo(`${stu.id}|${c.key}`, g) })}<br>${t('Powered by <b>VINC Lab</b>')}</span>
      <span><b>${esc(coord) || '&nbsp;'}</b><small>${t('School coordinator')}</small></span>
    </div>
  </div></div>`;
}

export function openCert(stu, key) {
  const c = certsFor(stu).find(x => x.key === key);
  if (!c?.got) return;
  const html = certHtml(stu, c);
  const d = modal(`${html}<div class="modal-actions"><button type="button" class="btn btn-ghost" data-close>${t('Close')}</button><button type="button" class="btn btn-brand" id="cert-print">${icon('download')} ${t('Print or save as PDF')}</button></div>`, { wide: true });
  d.classList.add('cert-modal');
  $('#cert-print', d).addEventListener('click', () => {
    // Print only the certificate: a copy on its own, which the print styles show alone on one page.
    const box = document.createElement('div');
    box.className = 'cert-print'; box.innerHTML = html;
    const page = document.createElement('style'); page.textContent = '@page { size: A4 landscape; margin: 0; }';
    const title = document.title;
    document.body.append(box); document.head.append(page); document.body.classList.add('printing-cert');
    document.title = `${stu.name} - ${c.title}`; // the suggested file name for the PDF
    addEventListener('afterprint', () => { box.remove(); page.remove(); document.body.classList.remove('printing-cert'); document.title = title; }, { once: true });
    print();
  });
}

const why = c => {
  if (c.kind === 'year') return t('Complete all your projects to earn this one.');
  if (c.left.done < c.left.total) return t('{done} of {total} activities done', { done: c.left.done, total: c.left.total });
  if (c.left.parts.written == null) return t('Quiz still to take');
  return t('Waiting for the teacher\'s marks');
};
// One tile per certificate: earned ones open, the others say what is left.
export const certTiles = stu => certsFor(stu).map(c => (c.got
  ? `<button type="button" class="cert-tile" data-cert="${esc(c.key)}" data-stu="${esc(stu.id)}"><span class="cert-thumb" aria-hidden="true">${certHtml(stu, c)}</span><b>${esc(c.title)}</b><small>${t('{score}% · {date}', { score: c.score, date: fmtDate(c.at) })}</small></button>`
  : `<div class="cert-tile locked"><span class="cert-thumb none" aria-hidden="true">${icon('certificate')}</span><b>${esc(c.title)}</b><small>${esc(why(c))}</small></div>`)).join('');
export const bindCerts = el => $$('[data-cert]', el).forEach(b => b.addEventListener('click', () => openCert(user(b.dataset.stu), b.dataset.cert)));
export const certsSection = stu => `<section class="card"><h2 class="h-card">${icon('certificate')} ${t('Certificates')}</h2><div class="cert-tiles">${certTiles(stu)}</div></section>`;

export function certsPage(me) {
  return {
    title: t('Certificates'), nav: 'certificates',
    html: `<p class="lead-in">${t('You earn a certificate for every project you complete, and one more when you finish the whole year. Open one to print it or save it as a PDF.')}</p><div class="cert-tiles">${certTiles(me)}</div>`,
    mount: bindCerts,
  };
}
