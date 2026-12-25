// Student dashboard: home, project studio (activities, quiz, portfolio, scores), portfolio and badges.
import { FORMS, WEIGHTS, projectById, projectsOfGrade } from '../../data/courses.js';
import { db, save, saveWork, school, section, projectsFor, progress, log, uid, gradeOf } from '../store.js';
import { projectScore, nextActivity, yearSummary, band, PORTFOLIO_TARGET } from '../scoring.js';
import { melaTab } from './mela.js';
import { melaState } from '../mela.js';
import { isPhoto, picture, readPhoto, titleOf, viewPhoto } from '../photos.js';
import { $, $$, esc, icon, art, ring, bar, fmtDate, timeAgo, daysUntil, toast, confetti, modal, FORM_COLOR, FORM_SOFT, PART_COLOR } from '../ui.js';
import { isHi, t } from '../../i18n.js';
import { peopleFor } from '../../data/people.js';
import { avatarHtml } from '../avatars.js';
import { badges, badgeChip, celebrate, medal, nextBadge, nextBadgeHtml } from '../badges.js';
import { stepSprite } from './steps.js';
import { certsPage } from './certificates.js';
import { activityPage, loadLessons, lessonsFor, lessonOf, LAB_KIND, starsHtml } from './activity.js';

export const nav = () => [
  { path: '', label: t('Home'), icon: 'home' },
  { path: 'projects', label: t('My projects'), short: t('Projects'), icon: 'flask' },
  { path: 'portfolio', label: t('Portfolio'), icon: 'folder' },
  { path: 'scores', label: t('Scores & badges'), short: t('Scores'), icon: 'trophy' },
  { path: 'certificates', label: t('Certificates'), icon: 'certificate' },
];

export function render(ctx) {
  const out = pageFor(ctx);
  return { ...out, mount(el, c) { out.mount?.(el, c); celebrate(ctx.me); } };
}
function pageFor(ctx) {
  const [page, pid, tab, n] = ctx.params;
  if (page === 'p' && projectById(pid) && tab === 'a') return activityPage(ctx, pid, +n);
  if (page === 'p' && projectById(pid)) return projectPage(ctx, pid, tab || 'activities');
  if (page === 'projects') return projectsPage(ctx);
  if (page === 'portfolio') return portfolioPage(ctx);
  if (page === 'scores') return scoresPage(ctx);
  if (page === 'certificates') return certsPage(ctx.me);
  return home(ctx);
}

/* ---------- data helpers ---------- */
function mine(me) {
  const ids = projectsFor(me);
  const prog = db().progress[me.id] || {};
  const year = yearSummary(prog, ids);
  const current = ids.find(id => !projectScore(prog[id], id).complete && projectScore(prog[id], id).done < projectById(id).activities.length) || ids[ids.length - 1];
  return { ids, prog, year, current };
}

/* The year as a path: the three projects, then the Mela. */
function journey(me, { ids, prog, current }, sch) {
  const days = daysUntil(sch.melaDate), sc = ids.map(id => projectScore(prog[id], id)), full = sc.map(x => x.done === x.total);
  const at = full.every(Boolean) ? ids.length : ids.indexOf(current);
  return `<section class="card journey"><div class="card-head"><h2 class="h-card">${icon('star')} ${t('Your journey to the Kaushal Mela')}</h2><a class="btn btn-ghost btn-sm" href="#/student/projects">${t('My projects')}</a></div>
    <ol class="jr">${ids.map((id, i) => { const p = projectById(id), x = sc[i], here = i === at, state = full[i] ? 'done' : here ? 'here' : x.done ? 'part' : 'next';
      return `<li class="jr-stop ${state} f-${p.form}"><a href="#/student/p/${id}">
        <span class="jr-pic">${ring(x.activityPct, { size: 116, stroke: 8, color: FORM_COLOR[p.form], label: ' ' })}<span class="jr-art">${art(p.art)}</span>${full[i] ? `<span class="jr-tick">${icon('check')}</span>` : ''}${here ? `<span class="jr-me">${avatarHtml(me)}</span>` : ''}</span>
        <span class="jr-copy"><b>${esc(p.title)}</b><small>${t('{done}/{total} activities', { done: x.done, total: x.total })}</small><span class="tag ${full[i] ? 'ok' : here ? 'todo' : ''}">${{ done: t('Finished'), here: t('You are here'), part: t('In progress'), next: t('Coming up') }[state]}</span></span></a></li>`; }).join('')}
      <li class="jr-stop jr-mela ${at === ids.length ? 'here' : ''}"><div><span class="jr-pic"><svg class="jr-tent" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 16v12" stroke="#5B3518" stroke-width="3"/><path d="M51 15l16 5-16 6z" fill="#C2502A"/><path d="M50 26L12 56h76z" fill="#D98A1C"/><path d="M50 26L37 56h26z" fill="#FFF3DF"/><path d="M12 56q6.300 9 12.600 0t12.700 0 12.700 0 12.600 0 12.700 0 12.700 0z" fill="#C2502A"/><path d="M18 60h64v26H18z" fill="#F6DFB5"/><path d="M41 86V71a9 9 0 0 1 18 0v15z" fill="#8C3557"/></svg>${at === ids.length ? `<span class="jr-me">${avatarHtml(me)}</span>` : ''}</span>
        <span class="jr-copy"><b>${t('Kaushal Mela')}</b><small>${sch.melaDate ? fmtDate(new Date(`${sch.melaDate}T09:00:00`)) : ''}</small><span class="tag todo">${days > 1 ? t('{n} days to go', { n: days }) : days === 1 ? t('Tomorrow') : days === 0 ? t('Today!') : t('Done for this year')}</span></span></div></li>
    </ol></section>`;
}

const hello = () => { const h = new Date().getHours(); return h < 12 ? t('Good morning') : h < 17 ? t('Good afternoon') : t('Good evening'); };

function projectTile(me, id, prog) {
  const p = projectById(id), sc = projectScore(prog[id], id);
  return `<a class="ptile f-${p.form}" href="#/student/p/${id}">
    <div class="ptile-art">${art(p.art)}</div>
    <div class="ptile-body">
      <span class="form-tag">${esc(FORMS[p.form].short)}</span>
      <h3>${esc(p.title)}</h3>
      <div class="ptile-prog">${bar(sc.activityPct, FORM_COLOR[p.form])}<small>${t('{done}/{total} activities', { done: sc.done, total: sc.total })}</small></div>
      <small class="muted">${sc.score != null ? t('Score so far {score}% · {band}', { score: sc.score, band: band(sc.score) }) : sc.done ? t('In progress') : t('Not started yet')}</small>
    </div>
  </a>`;
}

/* ---------- Home ---------- */
function home(ctx) {
  const { me } = ctx;
  const sch = school(me.schoolId), sec = section(sch, me.sectionId);
  const { ids, prog, year, current } = mine(me);
  const cp = projectById(current), next = nextActivity(prog[current], current);
  const mela = daysUntil(sch.melaDate);
  const fb = ids.flatMap(id => (prog[id]?.feedback || []).map(f => ({ ...f, p: projectById(id).title }))).sort((a, b) => b.at - a.at).slice(0, 3);
  const bs = badges(me);
  return {
    title: t('Home'),
    html: `
    <section class="hero-card">
      <div class="hc-copy">
        <p class="eyebrow">${t('Grade {g} · {section} · Kaushal Bodh', { g: sec?.grade || 6, section: esc(sec?.name || '') })}</p>
        <h2>${t('{greeting}, {name} 👋', { greeting: hello(), name: esc(me.name.split(' ')[0]) })}</h2>
        <p>${next ? t("You're on <b>{project}</b>. Next up: <b>{next}</b>.", { project: esc(cp.title), next: esc(next.title) }) : t("You've finished all the activities in <b>{project}</b>. Try the quiz!", { project: esc(cp.title) })}</p>
        <a class="btn btn-brand" href="#/student/p/${current}${next ? `/a/${next.n}` : ''}">${next ? t('Continue: open the lesson') : t('Open project')} ${icon('arrow')}</a>
      </div>
      <div class="hc-ring">${ring(year.activityPct, { size: 150, stroke: 14, sub: t('of the year') })}</div>
    </section>
    ${journey(me, { ids, prog, current }, sch)}
    ${mela > 0 && mela <= 90 && !ids.some(id => { const s = melaState(prog[id], sch); return s.live || s.pending; }) ? `<section class="card mela-card"><div><h2 class="h-card">${icon('star')} ${t('Get ready for the Kaushal Mela')}</h2><p>${t('Make a page about your project. Visitors scan your QR code and see your work.')}</p></div><a class="btn btn-brand" href="#/student/p/${[...year.per].sort((a, b) => b.done - a.done)[0]?.id || current}/mela">${t('Make my Mela page')}</a></section>` : ''}
    <div class="grid-2">
      <section class="card">
        <h2 class="h-card">${icon('star')} ${t('Badges')}</h2>
        ${nextBadgeHtml(nextBadge(bs))}<div class="badges">${bs.filter(b => b.got).map(badgeChip).join('') || `<p class="muted">${t('Finish your first activity to win your first badge.')}</p>`}</div><a class="btn btn-ghost btn-sm" href="#/student/scores">${t('See all badges')}</a>
      </section>
      <section class="card">
        <h2 class="h-card">${icon('bell')} ${t('From your teacher')}</h2>
        ${fb.length ? `<ul class="feed">${fb.map(f => `<li><b>${esc(f.by)}</b> <small class="muted">· ${esc(f.p)} · ${timeAgo(f.at)}</small><p>${esc(f.text)}</p></li>`).join('')}</ul>` : `<p class="muted">${t('No feedback yet. Your teacher will leave notes here.')}</p>`}
      </section>
    </div>
    <section class="card try-home">
      <h2 class="h-card">${icon('home')} ${t('Try it at home')}</h2>
      <ul>${cp.home.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
    </section>`,
  };
}

/* ---------- Projects list ---------- */
function projectsPage(ctx) {
  const { ids, prog } = mine(ctx.me);
  const g = gradeOf(ctx.me);
  const others = projectsOfGrade(g).filter(p => !ids.includes(p.id));
  return {
    title: t('My projects'), nav: 'projects',
    html: `<p class="lead-in">${t('Your school chose one project from each form of work for your section.')}</p>
      <div class="ptiles">${ids.map(id => projectTile(ctx.me, id, prog)).join('')}</div>
      <h2 class="h-sec">${t('Other Grade {g} projects', { g })}</h2>
      <p class="muted">${t('These are in your Kaushal Bodh book too. Your class may do them next year, or you can try them at home.')}</p>
      <div class="mini-list">${others.map(p => `<div class="mini f-${p.form}"><div class="mini-art">${art(p.art)}</div><div><b>${esc(p.title)}</b><small>${t('{tagline} · pp. {from}–{to}', { tagline: esc(p.tagline), from: p.pages[0], to: p.pages[1] })}</small></div></div>`).join('')}</div>`,
  };
}

/* ---------- Project page ---------- */
const TABS = [['activities', t('Activities'), 'check'], ['quiz', t('Quiz'), 'quiz'], ['portfolio', t('Portfolio'), 'folder'], ['scores', t('Scores'), 'chart'], ['mela', t('Mela page'), 'star']];

function projectPage(ctx, pid, tab) {
  const { me } = ctx;
  const p = projectById(pid);
  const pr = progress(me.id, pid, true);
  const sc = projectScore(pr, pid);
  const head = `
    <section class="proj-head f-${p.form}">
      <div class="ph-art">${art(p.art)}</div>
      <div class="ph-copy">
        <a class="back" href="#/student/projects">← ${t('My projects')}</a>
        <span class="form-tag">${esc(FORMS[p.form].name)}</span>
        <h2>${esc(p.title)}</h2>
        <p>${esc(p.summary)}</p>
        <div class="chips"><span class="chip">${icon('book')} ${t('Kaushal Bodh pp. {from}–{to}', { from: p.pages[0], to: p.pages[1] })}</span><span class="chip">${icon('calendar')} ${t('{n} periods', { n: p.periods })}</span></div>
      </div>
      <div class="ph-ring">${ring(sc.activityPct, { size: 120, stroke: 12, color: FORM_COLOR[p.form], sub: t('{done}/{total} done', { done: sc.done, total: sc.total }) })}</div>
    </section>
    <nav class="tabs" aria-label="${t('Project sections')}">${TABS.map(([k, l, i]) => `<a href="#/student/p/${pid}/${k}" class="${k === tab ? 'on' : ''}" ${k === tab ? 'aria-current="page"' : ''}>${icon(i)}${l}</a>`).join('')}</nav>`;
  const body = { activities: activitiesTab, quiz: quizTab, portfolio: portfolioTab, scores: scoresTab, mela: melaTab }[tab] || activitiesTab;
  const b = body(ctx, p, pr, sc);
  return { title: p.title, nav: 'projects', html: head + b.html, mount: b.mount };
}

// Two jobs that use what the project teaches (data/people.js), then the rest as a short list.
function peopleHtml(p) {
  const list = peopleFor(p.id, isHi());
  return `<section class="card people f-${p.form}"><h2 class="h-card">${icon('users')} ${t('People who do this work')}</h2>
    <div class="pw-grid">${list.map(x => `<article class="pw"><span class="pw-pic">${stepSprite(x.pic)}</span><div><h3>${esc(x.job)}</h3><p>${esc(x.does)}</p><dl><dt>${t('What you did that they do too')}</dt><dd>${esc(x.you)}</dd><dt>${t('How people start')}</dt><dd>${esc(x.start)}</dd></dl></div></article>`).join('')}</div>
    <p class="pw-more"><b>${t('Jobs that use these skills')}</b> ${p.careers.map(c => `<span class="chip">${esc(c)}</span>`).join(' ')}</p></section>`;
}
function activitiesTab(ctx, p, pr) {
  const next = nextActivity(pr, p.id);
  const loaded = !!lessonsFor(p.id);
  pr.labs ||= {};
  const hardWon = Object.values(pr.labs).filter(l => l.hard).length;
  const labStars = Object.values(pr.labs).reduce((n, l) => n + (l.stars || 0), 0);
  return {
    html: `<div class="proj-grid">
      <div>
        <p class="lead-in">${t('Open an activity to read the lesson, tick off the steps as you go and play its virtual lab.')}</p>
        <ol class="act-list">${p.activities.map(a => {
          const st = pr.acts[a.n], lab = pr.labs[a.n], L = loaded ? lessonOf(p.id, a.n) : null, kind = L?.lab ? LAB_KIND[L.lab.type] : null;
          const isNext = next && next.n === a.n;
          return `<li class="act-row ${st?.done ? 'done' : ''} ${isNext ? 'next' : ''} f-${p.form}">
            <a href="#/student/p/${p.id}/a/${a.n}">
              <span class="act-n">${st?.done ? icon('check') : a.n}</span>
              <span class="act-t"><b>${esc(a.title)}</b><small>${esc(a.task)}</small></span>
              <span class="act-meta">
                ${isNext ? `<span class="tag todo">${t('Up next')}</span>` : st?.done ? `<span class="muted small">${t('Done {date}', { date: fmtDate(st.at) })}</span>` : ''}
                ${kind ? `<span class="lab-pill" title="${t('Virtual lab: {title}', { title: esc(L.lab.title) })}"><span aria-hidden="true">${kind[1]}</span>${lab ? starsHtml(lab.stars) : `<span class="muted">${t('Lab')}</span>`}${lab?.hard ? `<span class="hard-mark" title="${t('Challenge level: {n} of 3 stars', { n: lab.hard.stars })}">${icon('up')}<span class="sr-only">${t('Challenge level: {n} of 3 stars', { n: lab.hard.stars })}</span></span>` : ''}</span>` : ''}
              </span>
              <span class="act-go" aria-hidden="true">${icon('arrow')}</span>
            </a>
          </li>`;
        }).join('')}</ol>
      </div>
      <aside class="proj-side">
        <section class="card lab-sum"><h3 class="h-card">${icon('flask')} ${t('Virtual labs')}</h3><p>${t('<b class="big-num">{n}</b> of {total} played · <b>{stars}</b> ★', { n: Object.keys(pr.labs).length, total: p.activities.length, stars: labStars })}</p>${hardWon ? `<p>${icon('up')} ${t('Challenge levels won: {n}', { n: `<b>${hardWon}</b>` })}</p>` : ''}<p class="muted small">${t('Every activity has a short game that lets you practise it on screen. Try for three stars!')} ${t('After a win, a harder challenge level opens.')}</p></section>
        <section class="card"><h3 class="h-card">${icon('shield')} ${t('Stay safe')}</h3><ul>${p.safety.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
        <section class="card"><h3 class="h-card">${icon('star')} ${t('By the end you can')}</h3><ul>${p.goals.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
      </aside>
    </div>
    ${peopleHtml(p)}`,
    mount() { if (!loaded) loadLessons(p.id).then(() => ctx.rerender()); },
  };
}

function quizTab(ctx, p, pr) {
  const best = pr.quiz.length ? Math.max(...pr.quiz.map(q => q.score)) : null;
  return {
    html: `<div class="quiz-wrap" id="quiz">
      <section class="card quiz-intro">
        <div>
          <h3>${t('{title} quiz', { title: esc(p.title) })}</h3>
          <p class="muted">${t('{n} questions · instant feedback · your best attempt counts for the written test (10% of the project).', { n: p.quiz.length })}</p>
          ${pr.quiz.length ? `<p>${t(pr.quiz.length > 1 ? 'Best so far: <b>{best}/{total}</b> · {n} attempts' : 'Best so far: <b>{best}/{total}</b> · {n} attempt', { best, total: p.quiz.length, n: pr.quiz.length })}</p>` : ''}
          <button class="btn btn-brand" id="q-start">${pr.quiz.length ? t('Try again') : t('Start the quiz')} ${icon('play')}</button>
        </div>
        <div class="quiz-art">${art(p.art)}</div>
      </section>
      ${pr.quiz.length ? `<section class="card"><h3 class="h-card">${t('Your attempts')}</h3><ul class="attempts">${pr.quiz.map(q => `<li><span>${fmtDate(q.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>${bar(q.score / q.total * 100, FORM_COLOR[p.form])}<b>${q.score}/${q.total}</b></li>`).join('')}</ul></section>` : ''}
    </div>`,
    mount(el) {
      $('#q-start', el)?.addEventListener('click', () => runQuiz(ctx, p, pr, $('#quiz', el)));
    },
  };
}

function shuffle(a) { const b = a.map((v, i) => [Math.random(), v, i]); b.sort((x, y) => x[0] - y[0]); return b.map(x => [x[1], x[2]]); }

function runQuiz(ctx, p, pr, host) {
  const qs = p.quiz.map((q, i) => ({ ...q, i, opts: shuffle(q.o) }));
  delete host.dataset.locked;
  let k = 0, score = 0;
  const answers = [];
  const show = () => {
    const q = qs[k];
    host.innerHTML = `<section class="card qcard f-${p.form}">
      <div class="q-top"><span class="chip">${t('Question {n} of {total}', { n: k + 1, total: qs.length })}</span><span class="q-score">${t('{n} correct', { n: score })}</span></div>
      <div class="q-prog">${bar((k) / qs.length * 100, FORM_COLOR[p.form])}</div>
      <h3 class="q-q" id="qq">${esc(q.q)}</h3>
      <div class="q-opts" role="radiogroup" aria-labelledby="qq">${q.opts.map(([text, orig], j) => `<button class="q-opt" role="radio" aria-checked="false" data-orig="${orig}"><span class="q-key">${'ABCD'[j]}</span>${esc(text)}</button>`).join('')}</div>
      <p class="q-explain" aria-live="polite"></p>
      <div class="q-foot"><button class="btn btn-brand" id="q-next" hidden>${k === qs.length - 1 ? t('See my score') : t('Next question')} ${icon('arrow')}</button></div>
    </section>`;
    // The progress bar glides on from the previous question.
    const bi = $('.q-prog .bar i', host);
    if (bi && k) { bi.style.transition = 'none'; bi.style.width = `${(k - 1) / qs.length * 100}%`; void bi.offsetWidth; bi.style.transition = ''; bi.style.width = `${k / qs.length * 100}%`; }
    $$('.q-opt', host).forEach(b => b.addEventListener('click', () => {
      if (host.dataset.locked) return;
      host.dataset.locked = '1';
      const pickd = +b.dataset.orig, ok = pickd === q.a;
      if (ok) score++;
      answers.push({ q: q.i, pick: pickd, ok });
      b.setAttribute('aria-checked', 'true');
      $$('.q-opt', host).forEach(x => { x.disabled = true; if (+x.dataset.orig === q.a) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      $('.q-explain', host).innerHTML = `<b>${ok ? t('Correct!') : t('Not quite.')}</b> ${esc(q.e)}`;
      $('.q-score', host).textContent = t('{n} correct', { n: score });
      const nx = $('#q-next', host); nx.hidden = false; nx.focus();
      nx.addEventListener('click', () => { delete host.dataset.locked; k++; if (k < qs.length) show(); else finish(); });
    }));
    $('.q-opt', host).focus();
  };
  const finish = () => {
    pr.quiz.push({ score, total: qs.length, at: Date.now(), answers });
    log(ctx.me.name, `scored ${score}/${qs.length} on the ${p.title} quiz`, ctx.me.schoolId);
    saveWork();
    if (score >= 8) confetti();
    const missed = answers.filter(a => !a.ok).map(a => p.quiz[a.q]);
    host.innerHTML = `<section class="card qdone f-${p.form}">
      ${ring(score / qs.length * 100, { size: 140, stroke: 14, color: FORM_COLOR[p.form], label: `${score}/${qs.length}` })}
      <h3>${score >= 9 ? t('Outstanding!') : score >= 7 ? t('Well done!') : score >= 5 ? t('Good effort!') : t('Keep practising!')}</h3>
      <p class="muted">${score >= 9 ? t('You earned the Quiz whiz badge.') : t('Your best attempt is the one that counts. Read the pages again and retry whenever you like.')}</p>
      ${missed.length ? `<div class="review"><h4>${t('Review')}</h4><ul>${missed.map(m => `<li><b>${esc(m.q)}</b><br>${t('Answer: {answer}.', { answer: esc(m.o[m.a]) })} <span class="muted">${esc(m.e)}</span></li>`).join('')}</ul></div>` : ''}
      <div class="q-foot"><a class="btn btn-brand" href="#/student/p/${p.id}/scores">${t('See my project score')}</a><button class="btn btn-ghost" id="q-again">${t('Try again')}</button></div>
    </section>`;
    $('#q-again', host).addEventListener('click', () => runQuiz(ctx, p, pr, host));
  };
  show();
}

function portfolioTab(ctx, p, pr) {
  return {
    html: `<section class="card add-pf">
        <h3 class="h-card">${icon('plus')} ${t('Add to your portfolio')}</h3>
        <p class="muted">${t('Photos, drawings and notes about your work. All of them count the same. Aim for at least {n} items in this project.', { n: PORTFOLIO_TARGET })}</p>
        <form id="pf-form" class="pf-form">
          <label for="pf-title">${t('Title')}</label>
          <input id="pf-title" maxlength="80" required placeholder="${t('e.g. Our balloon car on test day')}">
          <label for="pf-text">${t('Note')} <span class="muted">${t('(optional)')}</span></label>
          <textarea id="pf-text" rows="2" maxlength="400" placeholder="${t('What does this show?')}"></textarea>
          <label class="file"><input type="file" id="pf-file" accept="image/*"><span>${icon('upload')} <span id="pf-fname">${t('Add a photo (optional)')}</span></span></label>
          <button type="button" class="btn btn-ghost" id="pf-draw">${icon('edit')} <span>${t('Or draw it')}</span></button>
          <button class="btn btn-brand" type="submit">${t('Save to portfolio')}</button>
        </form>
      </section>
      ${gallery(pr.portfolio, p, true)}`,
    mount(el) {
      let img = null;
      $('#pf-file', el).addEventListener('change', async e => {
        const f = e.target.files[0]; if (!f) return;
        try { img = await readPhoto(f); $('#pf-fname', el).textContent = f.name; } catch (err) { toast(err.message, 'bad'); }
      });
      $('#pf-draw', el).addEventListener('click', async e => { const b = e.currentTarget, pic = await (await import('./draw.js')).drawPad($('#pf-title', el).value.trim() || p.title); if (pic) { img = pic; $('#pf-fname', el).textContent = t('Add a photo (optional)'); $('span', b).textContent = t('Drawing added'); } });
      $('#pf-form', el).addEventListener('submit', e => {
        e.preventDefault();
        const title = $('#pf-title', el).value.trim();
        if (!title) { $('#pf-title', el).focus(); return; }
        pr.portfolio.push({ id: uid('pf'), kind: img ? 'photo' : 'note', img, art: img ? null : p.art, title, text: $('#pf-text', el).value.trim(), at: Date.now() });
        log(ctx.me.name, `added "${title}" to the ${p.title} portfolio`, ctx.me.schoolId);
        if (!save()) { pr.portfolio.pop(); toast(t('Storage is full. Try a smaller photo or remove an item.'), 'bad'); return; }
        toast(t('Added to your portfolio.'));
        ctx.rerender();
      });
      bindGallery(el, ctx, [pr]); bindViews(el, pr.portfolio);
    },
  };
}

export function gallery(items, p, canDelete) {
  if (!items.length) return `<p class="empty-note">${t('Nothing here yet.')}</p>`;
  return `<div class="gallery">${[...items].sort((a, b) => b.at - a.at).map(it => `
    <figure class="pf ${esc(it.kind)}" data-id="${esc(it.id)}">
      <button type="button" class="pf-media ${p ? `f-${p.form}` : ''}" ${isPhoto(it) ? `data-view="${esc(it.id)}" aria-label="${t('Open the photo: {title}', { title: esc(titleOf(it)) })}"` : 'disabled'}>${picture(it)}</button>
      <figcaption><b>${esc(titleOf(it))}</b>${it.text ? `<small>${esc(it.text)}</small>` : ''}<small class="muted">${fmtDate(it.at)}${it.project ? ` · ${esc(it.project)}` : ''}</small></figcaption>
      ${canDelete ? `<button class="icon-btn del" data-del="${esc(it.id)}" aria-label="${t('Remove {title}', { title: esc(titleOf(it)) })}">${icon('close')}</button>` : ''}
    </figure>`).join('')}</div>`;
}

export function bindViews(el, items) {
  const pics = [...items].sort((a, b) => b.at - a.at).filter(isPhoto);
  $$('[data-view]', el).forEach(b => b.addEventListener('click', () => viewPhoto(pics, Math.max(0, pics.findIndex(x => x.id === b.dataset.view)))));
}
function bindGallery(el, ctx, progList) {
  $$('[data-del]', el).forEach(b => b.addEventListener('click', () => {
    if (!confirm(t('Remove this item from your portfolio?'))) return;
    for (const pr of progList) { const i = pr.portfolio.findIndex(x => x.id === b.dataset.del); if (i >= 0) pr.portfolio.splice(i, 1); }
    save(); toast(t('Removed.')); ctx.rerender();
  }));
}

function scoresTab(ctx, p, pr, sc) {
  return {
    html: `<div class="grid-2">
      <section class="card">
        <h3 class="h-card">${icon('chart')} ${t('How this project is marked')}</h3>
        <ul class="parts">${WEIGHTS.map(w => `<li><div class="part-top"><b>${esc(w.label)}</b><span class="muted">${w.weight}%</span><span class="part-val">${sc.parts[w.key] == null ? t('Not yet') : `${sc.parts[w.key]}%`}</span></div>${bar(sc.parts[w.key], PART_COLOR[w.key])}<small class="muted">${esc(w.how)}${w.key === 'portfolio' && sc.portfolioProvisional && sc.parts.portfolio != null ? ` ${t('(counted from your items until your teacher marks it)')}` : ''}</small></li>`).join('')}</ul>
        <div class="total-row"><span>${sc.complete ? `${t('Project score')} ` : t('Project score so far')}</span><b>${sc.score == null ? '—' : `${sc.score}%`}</b><span class="chip">${band(sc.score)}</span></div>
        ${sc.complete ? '' : `<p class="muted small">${t('"So far" uses only the parts that have been marked. Your final score appears when all five are in.')}</p>`}
      </section>
      <section class="card">
        <h3 class="h-card">${icon('mic')} ${t('Practise for your viva')}</h3>
        <p class="muted">${t('Your teacher will ask questions like these. Practise saying the answers out loud.')}</p>
        <ol class="viva-list">${p.viva.map(v => `<li>${esc(v)}</li>`).join('')}</ol>
        <h3 class="h-card">${icon('bell')} ${t('Teacher feedback')}</h3>
        ${pr.feedback.length ? `<ul class="feed">${pr.feedback.map(f => `<li><b>${esc(f.by)}</b> <small class="muted">${timeAgo(f.at)}</small><p>${esc(f.text)}</p></li>`).join('')}</ul>` : `<p class="muted">${t('No feedback on this project yet.')}</p>`}
      </section>
    </div>`,
  };
}

/* ---------- Portfolio (all projects) ---------- */
function portfolioPage(ctx) {
  const { ids, prog } = mine(ctx.me);
  const items = ids.flatMap(id => (prog[id]?.portfolio || []).map(x => ({ ...x, project: projectById(id).title })));
  return {
    title: t('My portfolio'), nav: 'portfolio',
    html: `<p class="lead-in">${t("Everything you have added across your projects. Your portfolio is 10% of each project's score and the heart of your Kaushal Mela display.")}</p>
      <div class="chips pf-filter">${ids.map(id => { const p = projectById(id); return `<a class="chip f-${p.form}" href="#/student/p/${id}/portfolio">${icon('plus')} ${t('Add to {project}', { project: esc(p.title) })}</a>`; }).join('')}</div>
      ${gallery(items, null, false)}`,
    mount(el) { bindViews(el, items); },
  };
}

/* ---------- Scores & badges ---------- */
function scoresPage(ctx) {
  const { ids, prog, year } = mine(ctx.me);
  const bs = badges(ctx.me);
  return {
    title: t('Scores & badges'), nav: 'scores',
    html: `<div class="grid-2">
      <section class="card year-card">
        <h3 class="h-card">${icon('chart')} ${t('This year')}</h3>
        <div class="year-row">${ring(year.score ?? 0, { size: 140, stroke: 14, label: year.score == null ? '—' : `${year.score}%`, sub: band(year.score) })}
          <p class="muted">${t("Your year score is the average of your three project scores. It goes into your school's internal assessment.")}</p></div>
        <table class="tbl"><thead><tr><th>${t('Project')}</th><th>${t('Activities')}</th><th>${t('Score')}</th></tr></thead><tbody>
        ${year.per.map(x => { const p = projectById(x.id); return `<tr><td><a href="#/student/p/${x.id}/scores">${esc(p.title)}</a></td><td>${x.done}/${x.total}</td><td>${x.score == null ? '—' : `${x.score}%${x.complete ? '' : ` <small class="muted">${t('so far')}</small>`}`}</td></tr>`; }).join('')}
        </tbody></table>
      </section>
      <section class="card">
        <h3 class="h-card">${icon('trophy')} ${t('Badges · {n} of {total}', { n: bs.filter(b => b.got).length, total: bs.length })}</h3>
        <ul class="badge-list">${bs.map(b => `<li class="${b.got ? 'got' : ''}">${medal(b)}<div><b>${esc(b.name)}</b><small>${esc(b.how)}</small></div>${b.got ? `<span class="chip ok">${t('Earned')}</span>` : b.of > 1 ? `<span class="chip">${t('{n} of {total}', { n: b.n, total: b.of })}</span>` : ''}</li>`).join('')}</ul>
      </section>
    </div>`,
  };
}
