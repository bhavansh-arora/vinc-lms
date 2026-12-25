// One activity, start to finish, inside the portal: the lesson (what you need, steps you can tick,
// safety, a table to record in, questions to think about) and the activity's virtual lab.
import { isHi, t } from '../../i18n.js';
import { FORMS, projectById } from '../../data/courses.js';
import { progress, save, saveWork, isDemo, log } from '../store.js';
import { activityPhotos, addActivityWork, isPhoto, photoStrip, bindStrip, readPhoto, titleOf, PHOTOS_PER_ACTIVITY } from '../photos.js';
import { $, $$, esc, icon, art, toast, confetti, fmtDate, modal } from '../ui.js';
import { drawSteps, loadStepArt } from './steps.js';

/* ---------- Lessons are loaded per project, on demand ---------- */
const cache = {};
export const lessonsFor = pid => cache[pid];
export function loadLessons(pid) {
  if (cache[pid]) return Promise.resolve(cache[pid]);
  const en = () => import(`../../data/lessons/${pid}.js`);
  // Hindi lessons live in data/lessons/hi/ with the same structure; English is the fallback.
  return Promise.all([isHi() ? import(`../../data/lessons/hi/${pid}.js`).catch(en) : en(), Promise.resolve(loadStepArt()).catch(() => {})]).then(([m]) => (cache[pid] = m.LESSONS || {}), () => (cache[pid] = {}));
}
export const lessonOf = (pid, n) => cache[pid]?.[n] || null;

// How each lab type is named for children.
export const LAB_KIND = {
  sort: [t('Sort it'), '🧺'], sequence: [t('Put in order'), '🔢'], match: [t('Match it'), '🔗'], layers: [t('Build it'), '🧱'],
  mix: [t('Mix it'), '🧪'], grow: [t('Grow it'), '🌱'], calc: [t('Work it out'), '🧮'], chart: [t('Survey it'), '📊'],
  choice: [t('Role-play'), '💬'], explore: [t('Explore'), '🔍'], design: [t('Design it'), '🎨'], train: [t('Train the AI'), '🤖'],
  physics: [t('Physics lab'), '🎯'], circuit: [t('Circuit lab'), '💡'], blocks: [t('Code it'), '🧩'],
};
export const starsHtml = (n, cls = '') => `<span class="stars ${cls}" aria-label="${t('{n} of 3 stars', { n })}">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;

/** Open an activity's lab. Saves the best stars of each level and any portfolio image. Resolves when the lab closes. */
export async function launchLab(ctx, p, n, lesson, { record = true, level = 1 } = {}) {
  const { openLab } = await import('../lab/runtime.js');
  const pr = record ? progress(ctx.me.id, p.id, true) : null;
  if (pr) pr.labs ||= {};
  const prev = pr?.labs[n];
  // One play's result on top of what was there: the best stars stay, and every win counts as a try.
  const kept = (old, stars) => ({ ...old, stars: Math.max(stars, old?.stars || 0), at: Date.now(), tries: (old?.tries || 0) + 1 });
  return openLab(lesson.lab, {
    form: p.form,
    label: t('Activity {n} · Virtual lab', { n }),
    key: `${p.id}#${n}`, level, skip: !record || !!prev,
    best: prev?.stars || 0, hardBest: prev?.hard?.stars || 0,
    onComplete({ stars, level: played }) {
      if (!pr) return;
      const old = pr.labs[n], hard = played === 2;
      pr.labs[n] = hard ? { stars: 0, tries: 0, ...old, hard: kept(old?.hard, stars) } : kept(old, stars);
      if (hard ? !old?.hard : !old) log(ctx.me.name, hard ? `won the challenge level of "${lesson.lab.title}" with ${stars}★` : `finished the "${lesson.lab.title}" lab with ${stars}★`, ctx.me.schoolId);
      saveWork();
    },
    async onPortfolio(dataUrl, title) {
      if (!pr) return;
      const img = await shrink(dataUrl);
      pr.portfolio.push({ id: `pf_${Date.now().toString(36)}`, kind: 'photo', img, title: title || lesson.lab.title, text: t('Made in the {lab} lab', { lab: lesson.lab.title }), at: Date.now(), act: n });
      if (!saveWork()) { pr.portfolio.pop(); toast(t('Storage is full, so the design was not saved.'), 'bad'); return; }
      toast(t('Saved to your portfolio.'));
    },
  });
}
// Keep portfolio images small so they fit in browser storage.
function shrink(dataUrl, max = 560) {
  return new Promise(res => {
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height));
      const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      res(c.toDataURL('image/jpeg', .82));
    };
    im.onerror = () => res(dataUrl);
    im.src = dataUrl;
  });
}

/* ---------- The activity page ---------- */
const drafts = new Map(); // reflections typed but not saved yet, so a redraw does not lose them
export function activityPage(ctx, pid, n) {
  const p = projectById(pid);
  const a = p.activities.find(x => x.n === n);
  if (!a) return { title: p.title, html: `<div class="empty"><p>${t('That activity does not exist.')}</p><a class="btn btn-brand" href="#/student/p/${pid}">${t('Back to the project')}</a></div>`, nav: 'projects' };
  const back = `<a class="back" href="#/student/p/${pid}/activities">← ${esc(p.title)}</a>`;
  if (!lessonsFor(pid)) {
    return { title: a.title, nav: 'projects',
      html: `${back}<div class="act-loading card"><span></span><span></span><span></span><p class="muted">${t('Opening the lesson…')}</p></div>`,
      mount() { loadLessons(pid).then(() => ctx.rerender()); } };
  }
  const L = lessonOf(pid, n);
  const pr = progress(ctx.me.id, pid, true);
  pr.steps ||= {}; pr.records ||= {}; pr.labs ||= {};
  const st = pr.acts[n];
  const lab = pr.labs[n];
  const idx = p.activities.findIndex(x => x.n === n);
  const prevA = p.activities[idx - 1], nextA = p.activities[idx + 1];
  const kind = L?.lab ? LAB_KIND[L.lab.type] || [t('Virtual lab'), '🧪'] : null;
  const steps = L?.steps || [];
  const ticked = () => new Set((pr.steps[n] || []).filter(i => i < steps.length));
  const rec = L?.record;
  const recVals = pr.records[n] || [];
  const draftKey = `${ctx.me.id}|${pid}|${n}`;

  const html = `
    ${back}
    <section class="act-hero f-${p.form}">
      <div class="ah-copy">
        <p class="eyebrow">${t('Activity {n} of {total} · {form}', { n, total: p.activities.length, form: esc(FORMS[p.form].short) })}</p>
        <h2>${esc(a.title)}</h2>
        <p class="ah-intro">${esc(L?.intro || a.task)}</p>
        <div class="chips">
          ${L?.time ? `<span class="chip">${icon('clock')} ${esc(L.time)}</span>` : ''}
          ${L?.group ? `<span class="chip">${icon('users')} ${esc(L.group)}</span>` : ''}
          ${L?.where ? `<span class="chip">${icon('home')} ${esc(L.where)}</span>` : ''}
          <span class="chip" title="${t('Where this activity is in the Kaushal Bodh book')}">${icon('book')} ${t('Book p. {page}', { page: a.page })}</span>
          ${st?.done ? `<span class="chip ok">${icon('check')} ${t('Done {date}', { date: fmtDate(st.at) })}</span>` : ''}
        </div>
      </div>
      ${L?.lab ? `<div class="ah-lab">
        <div class="lab-card-art">${art(p.art)}<span class="lab-kind" aria-hidden="true">${kind[1]}</span></div>
        <div class="ah-lab-copy">
          <p class="eyebrow">${t('Virtual lab · {kind}', { kind: esc(kind[0]) })}</p>
          <h3>${esc(L.lab.title)}</h3>
          <p>${esc(L.lab.mission)}</p>
          <div class="ah-lab-row"><button class="btn btn-brand" id="play-lab">${icon('play')} ${lab ? t('Play again') : t('Play the lab')}</button>${lab ? starsHtml(lab.stars, 'lg') : `<span class="muted small">${t('Earn up to 3 stars')}</span>`}</div>
          ${lab ? `<div class="ah-lab-row ah-hard"><button class="btn btn-ghost" id="play-hard">${icon('up')} ${lab.hard ? t('Play the challenge again') : t('Try the challenge level')}</button>${lab.hard ? starsHtml(lab.hard.stars, 'lg') : `<span class="muted small">${t('Harder, with new questions')}</span>`}</div>` : ''}
        </div>
      </div>` : ''}
    </section>
    <div class="act-grid">
      <div class="act-main">
        ${L ? `
        ${steps.length ? '<section class="card steps-card" id="steps"></section>' : ''}
        ${rec ? `<section class="card"><h3 class="h-card">${icon('book')} ${esc(rec.title || t('My record'))}</h3>
          <div class="rec-wrap"><table class="rec"><thead><tr>${rec.cols.map(c => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
          <tbody>${Array.from({ length: Math.max(rec.rows || 3, recVals.length) }, (_, r) => `<tr>${rec.cols.map((c, ci) => `<td><input data-r="${r}" data-c="${ci}" aria-label="${t('{col}, row {n}', { col: esc(c), n: r + 1 })}" value="${esc(recVals[r]?.[ci] || '')}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
          <div class="rec-foot"><button class="btn btn-ghost btn-sm" id="add-row">${icon('plus')} ${t('Add a row')}</button><span class="muted small" id="rec-saved"></span></div></section>` : ''}
        ${L.think?.length ? `<section class="card think"><h3 class="h-card">${icon('idea')} ${t('Think about it')}</h3><ul>${L.think.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
        ${L.fact ? `<aside class="fact-card"><span>💡</span><p><b>${t('Did you know?')}</b> ${esc(L.fact)}</p></aside>` : ''}`
        : `<section class="card"><p>${esc(a.task)}</p><p class="book-ref">${icon('book')}<span>${t('This activity is on <b>page {page}</b> of your Kaushal Bodh book.', { page: a.page })}</span></p></section>`}
      </div>
      <aside class="act-side">
        <section class="card my-photos">
          <h3 class="h-card">${icon('folder')} ${t('Show my work')}</h3>
          <p class="muted small">${t('Choose any way you like. A photo, a drawing and a note all count the same, and your teacher and parents can see them.')}</p>
          <div id="ph-list"></div>
          <div class="work-add" id="work-add"><label class="btn btn-ghost ph-add" id="ph-add"><input type="file" id="ph-file" accept="image/*" multiple>${icon('camera')} <span>${t('Add a photo')}</span></label>
          <button type="button" class="btn btn-ghost" id="add-draw">${icon('edit')} ${t('Draw it')}</button>
          <button type="button" class="btn btn-ghost" id="add-text">${icon('book')} ${t('Write about it')}</button></div>
        </section>
        <section class="card reflect">
          <h3 class="h-card">${icon('star')} ${t('My reflection')}</h3>
          <label for="reflect" class="muted small">${t('What did you do, and what did you learn?')}</label>
          <textarea id="reflect" rows="4" maxlength="600" placeholder="${t('We… I learnt… Next time I will…')}">${esc(drafts.get(draftKey) ?? (st?.note || ''))}</textarea>
          ${st?.done
            ? `<div class="btn-row"><button class="btn btn-ghost btn-sm" id="save-note">${t('Update reflection')}</button><button class="btn btn-sm linkish" id="undo">${t('Mark as not done')}</button></div>`
            : `<button class="btn btn-brand" id="done">${icon('check')} ${t('Mark activity as done')}</button>`}
        </section>
        <nav class="act-nav" aria-label="${t('Other activities')}">
          ${prevA ? `<a href="#/student/p/${pid}/a/${prevA.n}"><small>${t('Previous')}</small><span>${esc(prevA.title)}</span></a>` : '<span></span>'}
          ${nextA ? `<a class="next" href="#/student/p/${pid}/a/${nextA.n}"><small>${t('Next')}</small><span>${esc(nextA.title)}</span></a>` : `<a class="next" href="#/student/p/${pid}/quiz"><small>${t('Next')}</small><span>${t('Take the project quiz')}</span></a>`}
        </nav>
      </aside>
    </div>`;

  return {
    title: a.title, nav: 'projects', html,
    mount(el) {
      $('#play-lab', el)?.addEventListener('click', async () => { await launchLab(ctx, p, n, L); ctx.rerender(); });
      $('#play-hard', el)?.addEventListener('click', async () => { await launchLab(ctx, p, n, L, { level: 2 }); ctx.rerender(); });
      if (steps.length) drawSteps($('#steps', el), {
        pid, n, L, done: ticked,
        set(i, on) { const set = ticked(); if (on) set.add(i); else set.delete(i); pr.steps[n] = [...set].sort((x, y) => x - y); saveWork(); },
        allDone: () => toast(st?.done ? t('All steps ticked.') : t('All steps done! Write your reflection and mark the activity as done.')),
      });
      // Photos: saved as soon as they are chosen.
      const drawPhotos = () => {
        const items = activityPhotos(pr, n), pics = items.filter(isPhoto), host = $('#ph-list', el);
        host.innerHTML = items.length ? `${pics.length ? photoStrip(pics, 'mine') : ''}<ul class="ph-caps">${items.map(it => `<li>${isPhoto(it) ? `<input data-cap="${esc(it.id)}" maxlength="200" value="${esc(it.text || '')}" placeholder="${t('What does this show?')}" aria-label="${t('Caption for {title}', { title: esc(titleOf(it)) })}">` : `<textarea data-cap="${esc(it.id)}" rows="3" maxlength="600" aria-label="${t('My note')}">${esc(it.text || '')}</textarea>`}<button type="button" class="icon-btn" data-rm="${esc(it.id)}" aria-label="${isPhoto(it) ? t('Remove this photo') : t('Remove this note')}">${icon('trash')}</button></li>`).join('')}</ul>` : '';
        bindStrip(host, pics);
        $('#work-add', el).hidden = items.length >= PHOTOS_PER_ACTIVITY;
        $$('[data-cap]', host).forEach(i => i.addEventListener('change', () => { const it = pr.portfolio.find(x => x.id === i.dataset.cap); if (it) { it.text = i.value.trim(); saveWork(); if (!isDemo()) toast(t('Saved.')); } }));
        $$('[data-rm]', host).forEach(b => b.addEventListener('click', () => {
          if (!confirm(t('Remove this item from your portfolio?'))) return;
          const i = pr.portfolio.findIndex(x => x.id === b.dataset.rm); if (i >= 0) pr.portfolio.splice(i, 1);
          saveWork(); drawPhotos(); toast(t('Removed.'));
        }));
      };
      drawPhotos();
      // For students without a camera: draw it, or write about it. Neither needs a file.
      const keepWork = work => {
        addActivityWork(a, pr, work);
        log(ctx.me.name, `added "${a.title}" to the ${p.title} portfolio`, ctx.me.schoolId);
        if (!saveWork()) { pr.portfolio.pop(); toast(t('Storage is full. Try a smaller photo or remove an item.'), 'bad'); return false; }
        toast(t('Added to your portfolio.'));
        if (el.isConnected) drawPhotos(); else ctx.rerender();
        return true;
      };
      $('#add-draw', el).addEventListener('click', async () => { const img = await (await import('./draw.js')).drawPad(a.title); if (img) keepWork({ img }); });
      $('#add-text', el).addEventListener('click', () => {
        const key = `${draftKey}|work`, d = modal(`<h2>${t('Write about it')}</h2><p class="muted small">${esc(a.title)}</p><label for="wk-text">${t('Tell what you made or did: what you used, how it looks and how it worked.')}</label><textarea id="wk-text" rows="6" maxlength="600">${esc(drafts.get(key) || '')}</textarea><div class="modal-actions"><button type="button" class="btn btn-ghost" data-no>${t('Cancel')}</button><button type="button" class="btn btn-brand" data-yes>${icon('check')} ${t('Save')}</button></div>`);
        const box = $('#wk-text', d); box.focus(); box.addEventListener('input', () => drafts.set(key, box.value));
        $('[data-no]', d).addEventListener('click', () => d.close());
        $('[data-yes]', d).addEventListener('click', () => { const text = box.value.trim(); if (!text) { box.focus(); toast(t('Write a line or two first.'), 'warn'); return; } if (keepWork({ text })) { drafts.delete(key); d.close(); } });
      });
      $('#ph-file', el).addEventListener('change', async e => {
        const files = [...e.target.files], room = PHOTOS_PER_ACTIVITY - activityPhotos(pr, n).length;
        e.target.value = '';
        if (files.length > room) toast(t('Up to {n} photos for each activity.', { n: PHOTOS_PER_ACTIVITY }), 'warn');
        $('#ph-add', el).classList.add('busy');
        let added = 0;
        for (const f of files.slice(0, room)) {
          let img; try { img = await readPhoto(f); } catch (err) { toast(err.message, 'bad'); continue; }
          addActivityWork(a, pr, { img });
          if (!added) log(ctx.me.name, `added "${a.title}" to the ${p.title} portfolio`, ctx.me.schoolId); // one line, however many photos
          if (!saveWork()) { pr.portfolio.pop(); toast(t('Storage is full. Try a smaller photo or remove an item.'), 'bad'); break; }
          added++;
        }
        $('#ph-add', el).classList.remove('busy');
        if (added) toast(t('Added to your portfolio.'));
        // The page may have been redrawn while the camera was open.
        if (el.contains($('#ph-list', el)) && $('#ph-file', el) === e.target) drawPhotos(); else ctx.rerender();
      });
      $('#reflect', el).addEventListener('input', e => drafts.set(draftKey, e.target.value));
      // Record table: saves as you type.
      let tm;
      const saveRec = () => {
        const rows = [];
        $$('.rec tbody tr', el).forEach((tr, r) => { rows[r] = $$('input', tr).map(i => i.value.trim()); });
        while (rows.length && rows[rows.length - 1].every(v => !v)) rows.pop();
        pr.records[n] = rows; saveWork();
        const s = $('#rec-saved', el); if (s && !isDemo()) s.textContent = t('Saved');
      };
      $('.rec', el)?.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(saveRec, 400); });
      $('#add-row', el)?.addEventListener('click', () => {
        const tb = $('.rec tbody', el), r = tb.rows.length;
        tb.insertAdjacentHTML('beforeend', `<tr>${rec.cols.map((c, ci) => `<td><input data-r="${r}" data-c="${ci}" aria-label="${t('{col}, row {n}', { col: esc(c), n: r + 1 })}"></td>`).join('')}</tr>`);
        tb.lastElementChild.querySelector('input').focus();
      });
      const note = $('#reflect', el);
      const finish = done => {
        const wasDone = !!pr.acts[n]?.done;
        const text = note.value.trim();
        drafts.delete(draftKey);
        if (done) pr.acts[n] = { done: true, at: pr.acts[n]?.at || Date.now(), note: text };
        else delete pr.acts[n];
        if (done && !wasDone) log(ctx.me.name, `completed "${a.title}"`, ctx.me.schoolId);
        save();
        if (done && !wasDone) {
          const all = p.activities.every(x => pr.acts[x.n]?.done);
          if (all) { confetti(); toast(t('All {n} activities done! Time for the quiz.', { n: p.activities.length })); }
          else toast(t('Activity done. Nice work!'));
        } else toast(done ? t('Reflection saved.') : t('Marked as not done.'));
        ctx.rerender();
      };
      $('#done', el)?.addEventListener('click', () => {
        if (!note.value.trim()) { note.focus(); toast(t('Write a line or two about what you did first.'), 'warn'); return; }
        finish(true);
      });
      $('#save-note', el)?.addEventListener('click', () => finish(true));
      $('#undo', el)?.addEventListener('click', () => finish(false));
    },
  };
}
