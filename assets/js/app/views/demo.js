// The sales demo: its own pages (start, curriculum, assessments, certificates). The school, teacher,
// student and parent tabs are the real dashboards, opened on the sample school (see demo-data.js).
import { COURSES, GRADES, FORMS, WEIGHTS, VIVA_RUBRIC, OBSERVATION_RUBRIC, RUBRIC_LEVELS, LEARNING_OUTCOMES, projectById, projectsOfGrade } from '../../data/courses.js';
import { db, studentsOf, user, progress, projectsFor } from '../store.js';
import { projectScore, band } from '../scoring.js';
import { DEMO_PEOPLE, DEMO_SHOTS, demoShot } from '../demo-data.js';
import { $$, esc, icon, art, bar, PART_COLOR } from '../ui.js';
import { loadLessons, lessonsFor, lessonOf, launchLab, LAB_KIND } from './activity.js';
import { quizAnalysis, quizBars, rubricAnalysis, rubricBars } from './shared.js';
import { certTiles, bindCerts, certHtml, certsFor } from './certificates.js';
import { t } from '../../i18n.js';

export const nav = () => [
  { path: '', label: t('Start'), icon: 'home' },
  { path: 'curriculum', label: t('Curriculum & labs'), short: t('Curriculum'), icon: 'book' },
  { path: 'assessments', label: t('Assessments'), short: t('Assess'), icon: 'quiz' },
  { path: 'certificates', label: t('Certificates'), icon: 'certificate' },
];

/* ---------- The bar across the top: every part of the portal, one click each ---------- */
export const TABS = () => [
  ['demo', '', t('Start'), 'home'], ['school', '', t('School'), 'school'], ['teacher', '', t('Teacher'), 'book'], ['student', '', t('Student'), 'star'], ['parent', '', t('Parent'), 'users'],
  ['demo', 'curriculum', t('Curriculum & labs'), 'flask'], ['demo', 'assessments', t('Assessments'), 'quiz'], ['demo', 'certificates', t('Certificates'), 'certificate'],
];
export function demoBar(head, page, grade) {
  return `<nav class="demo-bar" aria-label="${t('Demo')}"><div class="demo-tabs">${TABS().map(([h, p, l, i]) => { const on = h === head && (h !== 'demo' || p === (page || '')); return `<a href="#/${h}${p ? `/${p}` : ''}" class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''}>${icon(i)}<span>${l}</span></a>`; }).join('')}</div>
    ${head === 'student' ? `<div class="demo-sub"><span>${t('Student of')}</span>${GRADES.map(g => `<button type="button" data-demo-grade="${g}" aria-pressed="${g === grade}">${t('Grade {g}', { g })}</button>`).join('')}</div>` : ''}</nav>`;
}

const state = { grade: 6, proj: null };
const gradeTabs = () => `<div class="seg-tabs" role="group" aria-label="${t('Choose a grade')}">${GRADES.map(g => `<button data-g="${g}" aria-pressed="${g === state.grade}">${t('Grade {g}', { g })}</button>`).join('')}</div>`;
const bindGrades = (el, ctx) => $$('[data-g]', el).forEach(b => b.addEventListener('click', () => { state.grade = +b.dataset.g; state.proj = null; ctx.rerender(); }));
const star = g => user(DEMO_PEOPLE.student[g]);

export function render(ctx) {
  const [page, a] = ctx.params;
  if (page === 'curriculum') return projectById(a) ? projectPage(ctx, projectById(a)) : curriculum(ctx);
  if (page === 'assessments') return assessments(ctx);
  if (page === 'certificates') return certificates(ctx);
  return start();
}

/* ---------- Start ---------- */
function start() {
  const all = GRADES.flatMap(projectsOfGrade), acts = all.reduce((n, p) => n + p.activities.length, 0);
  const cards = [
    ['school', 'school', t('School'), t('The coordinator\'s view: every class, teacher and student, the year plan, reports and the school\'s own branding.')],
    ['teacher', 'book', t('Teacher'), t('Lesson plans, class progress at a glance, and one-tap marking for vivas, observation and portfolios.')],
    ['student', 'star', t('Student'), t('Lessons, virtual labs, quizzes, portfolio, scores and badges. Switch between Grades 6, 7 and 8.')],
    ['parent', 'users', t('Parent'), t('Each child\'s work, scores, teacher feedback and ideas to try at home.')],
    ['demo/curriculum', 'flask', t('Curriculum & labs'), t('All projects of all three grades, with every lesson and virtual lab ready to open.')],
    ['demo/assessments', 'quiz', t('Assessments'), t('The five-part CBSE split, question banks, viva and observation rubrics, and class analysis.')],
    ['demo/certificates', 'certificate', t('Certificates'), t('What students earn for each project and for the whole year, ready to print.')],
  ];
  return {
    title: t('VINC Lab demo'), nav: '',
    html: `<section class="hero-card"><div class="hc-copy"><p class="eyebrow">${t('Demo account')}</p><h2>${t('See VINC Lab through everyone\'s eyes')}</h2><p>${t('Use the tabs at the top to open any dashboard. The school and its people are made up. Everything can be opened and played; nothing is changed or saved.')}</p><a class="btn btn-brand" href="#/school">${t('Start with the school')} ${icon('arrow')}</a></div></section>
    <div class="kpis"><div class="kpi"><span>${icon('school')}</span><b>${GRADES.length}</b><p>${t('Grades')}</p></div><div class="kpi"><span>${icon('book')}</span><b>${all.length}</b><p>${t('Projects')}</p></div><div class="kpi"><span>${icon('flask')}</span><b>${acts}</b><p>${t('Activities, each with a virtual lab')}</p></div><div class="kpi"><span>${icon('quiz')}</span><b>${all.reduce((n, p) => n + p.quiz.length, 0)}</b><p>${t('Quiz questions')}</p></div></div>
    <div class="grade-cards demo-cards">${cards.map(([h, i, l, d]) => `<a class="card link demo-card" href="#/${h}"><span class="demo-ic">${icon(i)}</span><b>${l}</b><p>${d}</p></a>`).join('')}</div>`,
  };
}

/* ---------- Curriculum ---------- */
function curriculum(ctx) {
  const C = COURSES[state.grade];
  return {
    title: t('Curriculum & labs'), nav: 'curriculum',
    html: `<div class="toolbar">${gradeTabs()}<p class="muted">${t('{book} · {hours} hours a year', { book: esc(C.book), hours: C.hoursPerYear })}</p></div>
    ${Object.entries(FORMS).map(([f, F]) => `<h2 class="h-sec">${esc(F.name)}</h2><div class="ptiles">${C.projects.filter(p => p.form === f).map(p => `<a class="ptile f-${p.form}" href="#/demo/curriculum/${p.id}"><div class="ptile-art">${art(p.art)}</div><div class="ptile-body"><span class="form-tag">${esc(F.short)}</span><h3>${esc(p.title)}</h3><small class="muted">${esc(p.tagline)}</small><small class="muted">${t('{acts} activities and labs · {quiz} quiz questions · {periods} periods', { acts: p.activities.length, quiz: p.quiz.length, periods: p.periods })}</small></div></a>`).join('')}</div>`).join('')}`,
    mount(el) { bindGrades(el, ctx); },
  };
}

const shotAct = p => p.activities.find(a => a.n === DEMO_SHOTS[p.id]);
function projectPage(ctx, p) {
  state.grade = p.grade;
  const loaded = !!lessonsFor(p.id);
  return {
    title: p.title, nav: 'curriculum',
    html: `<section class="proj-head f-${p.form}"><div class="ph-art">${art(p.art)}</div><div class="ph-copy"><a class="back" href="#/demo/curriculum">← ${t('Grade {g}', { g: p.grade })} · ${t('Curriculum & labs')}</a><span class="form-tag">${esc(FORMS[p.form].name)}</span><h2>${esc(p.title)}</h2><p>${esc(p.summary)}</p>
      <div class="chips"><span class="chip">${icon('book')} ${t('Kaushal Bodh pp. {from}–{to}', { from: p.pages[0], to: p.pages[1] })}</span><span class="chip">${icon('calendar')} ${t('{n} periods', { n: p.periods })}</span><span class="chip">${esc(p.subjects)}</span></div></div></section>
    <div class="proj-grid"><ol class="act-list">${p.activities.map(a => { const L = loaded ? lessonOf(p.id, a.n) : null, k = L?.lab ? LAB_KIND[L.lab.type] : null; return `<li class="demo-act f-${p.form}"><span class="act-n">${a.n}</span><span class="act-t"><b>${esc(a.title)}</b><small>${esc(a.task)}</small>${k ? `<small class="muted">${k[1]} ${t('Virtual lab: {title}', { title: esc(L.lab.title) })}</small>` : ''}</span>
        <span class="btn-row"><a class="btn btn-sm btn-ghost" href="#/student/p/${p.id}/a/${a.n}">${icon('book')} ${t('Open lesson')}</a>${k ? `<button class="btn btn-sm btn-brand" data-lab="${a.n}">${icon('play')} ${t('Play the lab')}</button>` : ''}</span></li>`; }).join('')}</ol>
      <aside class="proj-side">
        <figure class="card demo-shot"><img src="${demoShot(p.id)}" alt="${esc(shotAct(p).title)}" width="960" height="540"><figcaption><small class="muted">${t('Sample photo')} · ${t('Activity {n}', { n: DEMO_SHOTS[p.id] })}</small><b>${esc(shotAct(p).title)}</b></figcaption></figure>
        <section class="card"><h3 class="h-card">${icon('quiz')} ${t('Assessment')}</h3><p class="muted small">${t('{n} quiz questions and {v} viva prompts.', { n: p.quiz.length, v: p.viva.length })}</p><div class="btn-row"><a class="btn btn-sm btn-brand" href="#/student/p/${p.id}/quiz">${t('Take the quiz')}</a><button class="btn btn-sm btn-ghost" id="to-assess">${t('See the rubrics')}</button></div></section>
        <section class="card"><h3 class="h-card">${icon('star')} ${t('By the end you can')}</h3><ul>${p.goals.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
        <section class="card"><h3 class="h-card">${icon('users')} ${t('Jobs that use these skills')}</h3><div class="chips">${p.careers.map(c => `<span class="chip">${esc(c)}</span>`).join('')}</div></section>
      </aside></div>`,
    mount(el) {
      if (!loaded) loadLessons(p.id).then(() => ctx.rerender());
      $$('[data-lab]', el).forEach(b => b.addEventListener('click', () => launchLab(ctx, p, +b.dataset.lab, lessonOf(p.id, +b.dataset.lab), { record: false })));
      el.querySelector('#to-assess').addEventListener('click', () => { state.proj = p.id; ctx.go('/demo/assessments'); });
    },
  };
}

/* ---------- Assessments ---------- */
const rubric = rows => `<div class="tbl-card"><table class="tbl"><thead><tr><th>${t('What is marked')}</th>${RUBRIC_LEVELS.map((l, i) => `<th>${i + 1} · ${esc(l)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r.label)}</b><br><small class="muted">${r.lo.map(n => `LO ${n}: ${esc(LEARNING_OUTCOMES[n])}`).join('<br>')}</small></td>${RUBRIC_LEVELS.map(() => '<td class="lv">○</td>').join('')}</tr>`).join('')}</tbody></table></div>`;
function assessments(ctx) {
  const g = state.grade, me = star(g), mine = projectsFor(me), list = projectsOfGrade(g);
  const p = projectById(state.proj && projectById(state.proj)?.grade === g ? state.proj : mine[0]);
  // A real scorecard and class analysis from whichever sample class does this project.
  const sec = db().schools[0].sections.find(s => Object.values(s.projects).includes(p.id)), kids = studentsOf(db().schools[0].id, sec.id);
  const best = kids.map(k => ({ k, sc: projectScore(progress(k.id, p.id), p.id) })).sort((a, b) => b.sc.complete - a.sc.complete || (b.sc.score ?? -1) - (a.sc.score ?? -1))[0];
  const ra = rubricAnalysis(kids, p.id);
  return {
    title: t('Assessments'), nav: 'assessments',
    html: `<div class="toolbar">${gradeTabs()}<label class="sel"><span class="sr-only">${t('Project')}</span><select id="as-p">${list.map(x => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label></div>
    <div class="grid-2">
      <section class="card"><h2 class="h-card">${icon('chart')} ${t('How this project is marked')}</h2><p class="muted small">${t('CBSE Circular Skill-81/2025, suggested split.')}</p><ul class="parts">${WEIGHTS.map(w => `<li><div class="part-top"><b>${esc(w.label)}</b><span class="part-val">${w.weight}%</span></div>${bar(w.weight * 100 / 30, PART_COLOR[w.key])}<small class="muted">${esc(w.how)}</small></li>`).join('')}</ul></section>
      <section class="card"><h2 class="h-card">${icon('trophy')} ${t('A sample scorecard')}</h2>${best.sc.done ? `<p class="muted">${esc(best.k.name)} · ${esc(sec.name)}</p><ul class="parts">${WEIGHTS.map(w => `<li><div class="part-top"><b>${esc(w.label)}</b><span class="muted">${w.weight}%</span><span class="part-val">${best.sc.parts[w.key] == null ? t('Not yet') : `${best.sc.parts[w.key]}%`}</span></div>${bar(best.sc.parts[w.key], PART_COLOR[w.key])}</li>`).join('')}</ul><div class="total-row"><span>${best.sc.complete ? t('Project score') : t('Project score so far')}</span><b>${best.sc.score == null ? '—' : `${best.sc.score}%`}</b><span class="chip">${band(best.sc.score)}</span></div>` : `<p class="muted">${t('This class has not started the project yet. Choose another project to see a scorecard.')}</p>`}
        <div class="btn-row"><a class="btn btn-sm btn-brand" href="#/teacher/mark">${t('See the teacher mark work')}</a><a class="btn btn-sm btn-ghost" href="#/school/reports">${t('See the school\'s reports')}</a></div></section>
    </div>
    <section class="card"><div class="card-head"><h2 class="h-card">${icon('quiz')} ${t('Written test: question bank')}</h2><a class="btn btn-sm btn-brand" href="#/student/p/${p.id}/quiz">${icon('play')} ${t('Take the quiz')}</a></div>
      <ol class="qbank">${p.quiz.map(q => `<li><b>${esc(q.q)}</b><ul>${q.o.map((o, i) => `<li class="${i === q.a ? 'right' : ''}">${esc(o)}${i === q.a ? ' ✓' : ''}</li>`).join('')}</ul><small class="muted">${esc(q.e)}</small></li>`).join('')}</ol></section>
    <section class="card"><h2 class="h-card">${icon('mic')} ${t('Viva')}</h2><ol class="plain-ol">${p.viva.map(v => `<li>${esc(v)}</li>`).join('')}</ol>${rubric(VIVA_RUBRIC)}</section>
    <section class="card"><h2 class="h-card">${icon('eye')} ${t('Teacher observation')}</h2>${rubric(OBSERVATION_RUBRIC)}</section>
    <h2 class="h-sec">${t('What the teacher learns about the class')}</h2>
    <div class="grid-2"><section class="card"><h3 class="h-card">${t('Quiz questions, hardest first')}</h3>${quizBars(quizAnalysis(kids, p.id))}</section><section class="card"><h3 class="h-card">${t('Viva and observation averages')}</h3>${rubricBars([...ra.viva, ...ra.obs])}</section></div>`,
    mount(el) { bindGrades(el, ctx); el.querySelector('#as-p').addEventListener('change', e => { state.proj = e.target.value; ctx.rerender(); }); },
  };
}

/* ---------- Certificates ---------- */
function certificates() {
  const show = star(8), year = certsFor(show).find(c => c.key === 'year');
  return {
    title: t('Certificates'), nav: 'certificates',
    html: `<p class="lead-in">${t('A student earns a certificate for each project once every activity is done and all five parts are marked, and a year certificate when all projects are complete. It carries the school\'s own name and colour.')}</p>
    <section class="card cert-show">${certHtml(show, year)}</section>
    ${GRADES.map(g => `<h2 class="h-sec">${t('Grade {g}', { g })} · ${esc(star(g).name)}</h2><div class="cert-tiles">${certTiles(star(g))}</div>`).join('')}`,
    mount: bindCerts,
  };
}
