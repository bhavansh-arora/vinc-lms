// The steps of a lesson, one at a time: a picture, what to do, and Vinci reading it aloud.
// "See all steps" switches to the full list, and the choice is remembered on this device.
import { $, $$, esc, icon } from '../ui.js';
import { isHi, t } from '../../i18n.js';
import { NEEDS, EN, HI } from '../../data/nocamera.js';
import { canSay, isSaying, say, stopVoice } from '../lab/voice.js';

let art = null; // { sprite, pics }, loaded with the first lesson
export const loadStepArt = () => art || Promise.all([import('../lab/sprites.js'), import('../../data/lessons/pics.js')]).then(([s, p]) => { art = { sprite: s.sprite, pics: p.STEP_PICS }; });
const pic = (pid, n, i) => { const name = i == null ? 'mascot' : art?.pics[pid]?.[n]?.split(' ')[i] || 'mascot'; return art ? art.sprite(name) : ''; };

export const stepSprite = name => (art ? art.sprite(name) : '');

const KEY = 'vinclab:steps';
let all = false; try { all = localStorage.getItem(KEY) === 'all'; } catch { /* storage blocked */ }
export const showsAll = () => all;
const place = new Map();    // where each lesson was left, so a redraw stays on the same step
let now = null;             // what is being read: { id, show }, so a redraw does not start it again
let reading = false;        // once "Read to me" is on, each new step is read as it opens
addEventListener('hashchange', () => { reading = false; stopVoice(); });

// No activity may need a camera or a computer: the lesson says what to do instead.
const noCam = text => `<p class="no-cam"><b>${t('No phone or camera?')}</b> ${esc(text)}</p>`;
const noCamReady = () => t('You can still do this activity. Draw or write instead of taking photos, or share a phone in your group.');
const needHtml = L => (L.need?.length ? `<h4>${icon('flask')} ${t("You'll need")}</h4><ul class="need">${L.need.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
const safeHtml = L => (L.safety?.length ? `<div class="callout safety"><span class="callout-ic">${icon('shield')}</span><div><b>${t('Stay safe')}</b><ul>${L.safety.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>` : '');

/** Draws the steps into host. o: { pid, n, L, done(): Set of ticked steps, set(i, on), allDone() } */
export function drawSteps(host, o) {
  const { pid, n, L } = o, steps = L.steps || [], key = `${pid}|${n}`, last = steps.length;
  const other = (isHi() ? HI : EN)[`${pid}#${n}`] || {}, needs = NEEDS.includes(`${pid}#${n}`), ready = needs ? noCam(noCamReady()) : '';
  const first = L.need?.length || L.safety?.length ? -1 : 0;   // -1 is the "get ready" page
  const start = () => { const d = o.done(); if (!d.size) return first; const i = steps.findIndex((_, x) => !d.has(x)); return i < 0 ? last : i; };
  if (!place.has(key)) place.set(key, start());
  const count = () => t('{n} of {total} done', { n: o.done().size, total: steps.length });
  const head = `<div class="card-head"><h3 class="h-card">${icon('check')} ${t('Steps')}</h3><span class="muted small" id="steps-count">${count()}</span><button type="button" class="btn btn-ghost btn-sm" id="steps-mode">${all ? t('One step at a time') : t('See all steps')}</button></div>`;
  const tick = (i, on) => { const was = o.done().size; o.set(i, on); if (on && was < steps.length && o.done().size === steps.length) o.allDone(); };
  const mode = () => $('#steps-mode', host).addEventListener('click', () => { all = !all; reading = false; stopVoice(); try { localStorage.setItem(KEY, all ? 'all' : 'one'); } catch { /* storage blocked */ } drawSteps(host, o); $('#steps-mode', host).focus(); });

  if (all) {
    const d = o.done();
    host.innerHTML = `${needHtml(L)}${ready}${safeHtml(L)}${head}<ol class="steps">${steps.map((s, i) => `<li class="step ${d.has(i) ? 'on' : ''}">
        <button class="step-tick" data-step="${i}" aria-pressed="${d.has(i)}" aria-label="${t('Step {n} done', { n: i + 1 })}">${icon('check')}</button>
        <div class="step-body"><span class="step-n">${t('Step {n}', { n: i + 1 })}</span><b>${esc(s.t)}</b><p>${esc(s.d)}</p>${other[i + 1] ? noCam(other[i + 1]) : ''}</div><span class="step-pic">${pic(pid, n, i)}</span></li>`).join('')}</ol>`;
    mode();
    $$('[data-step]', host).forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.step, on = !o.done().has(i);
      tick(i, on); b.setAttribute('aria-pressed', String(on)); b.closest('.step').classList.toggle('on', on); $('#steps-count', host).textContent = count();
    }));
    return;
  }

  const i = Math.min(Math.max(place.get(key), first), last), d = o.done(), s = steps[i];
  const pages = [...(first < 0 ? [-1] : []), ...steps.keys()];
  const body = i === -1 ? `<div class="sp-copy"><span class="step-n">${t('Before you start')}</span><h4 class="sp-t" tabindex="-1">${t('Get ready')}</h4>${needHtml(L)}${ready}${safeHtml(L)}</div>`
    : i === last ? `<div class="sp-pic">${pic(pid, n)}</div><div class="sp-copy"><span class="step-n">${count()}</span><h4 class="sp-t" tabindex="-1">${d.size === steps.length ? t('You did every step!') : t("That's the last step")}</h4><p>${t('Now show your work with a photo, a drawing or a note. Then write your reflection and mark the activity as done.')}</p></div>`
      : `<div class="sp-pic">${pic(pid, n, i)}</div><div class="sp-copy"><span class="step-n">${t('Step {n} of {total}', { n: i + 1, total: steps.length })}</span><h4 class="sp-t" tabindex="-1">${esc(s.t)}</h4><p>${esc(s.d)}</p>${other[i + 1] ? noCam(other[i + 1]) : ''}</div>`;
  host.innerHTML = `${head}
    <div class="sp-dots" role="group" aria-label="${t('Steps')}">${pages.map(x => `<button type="button" data-to="${x}" class="${x === i ? 'now' : ''} ${d.has(x) ? 'on' : ''}" ${x === i ? 'aria-current="step"' : ''} aria-label="${x < 0 ? t('Get ready') : `${t('Step {n}', { n: x + 1 })}${d.has(x) ? `, ${t('done')}` : ''}`}">${x < 0 ? icon('shield') : d.has(x) ? icon('check') : x + 1}</button>`).join('')}</div>
    <div class="sp-card ${i === -1 ? 'ready' : ''}">${body}</div>
    <div class="sp-nav">
      <button type="button" class="btn btn-ghost" id="sp-back" ${i === first ? 'disabled' : ''}>${icon('arrow', 'flip')} ${t('Back')}</button>
      <button type="button" class="btn btn-ghost sp-say" id="sp-say" aria-pressed="false" hidden>${icon('sound')} <span>${t('Read to me')}</span></button>
      ${i === last ? `<button type="button" class="btn btn-brand" id="sp-next">${t('Write my reflection')} ${icon('arrow')}</button>`
        : `<button type="button" class="btn btn-brand" id="sp-next">${i === -1 ? t("I'm ready") : d.has(i) ? t('Next step') : t('Done, next step')} ${icon('arrow')}</button>`}
    </div>`;
  mode();
  const go = to => { stopVoice(); place.set(key, to); drawSteps(host, o); $('.sp-t', host)?.focus({ preventScroll: true }); if (host.getBoundingClientRect().top < 0) host.scrollIntoView({ block: 'start' }); };
  $$('[data-to]', host).forEach(b => b.addEventListener('click', () => go(+b.dataset.to)));
  $('#sp-back', host).addEventListener('click', () => go(i - 1));
  $('#sp-next', host).addEventListener('click', () => {
    if (i === last) { const r = document.getElementById('reflect'); r?.scrollIntoView({ block: 'center' }); r?.focus({ preventScroll: true }); return; }
    if (i >= 0 && !d.has(i)) tick(i, true);
    go(i + 1);
  });
  // Vinci reads with the device's own voice; the button appears only if there is one for this language.
  const btn = $('#sp-say', host), lang = isHi() ? 'hi' : 'en';
  const text = i === -1 ? [...(L.need?.length ? [`${t("You'll need")}: ${L.need.join(', ')}.`] : []), ...(L.safety?.length ? [`${t('Stay safe')}: ${L.safety.join('. ')}.`] : []), ...(needs ? [`${t('No phone or camera?')} ${noCamReady()}`] : [])].join(' ') : i === last ? $('.sp-copy p', host).textContent : `${s.t}. ${s.d}${other[i + 1] ? ` ${t('No phone or camera?')} ${other[i + 1]}` : ''}`;
  const show = on => { btn.setAttribute('aria-pressed', String(on)); $('span', btn).textContent = on ? t('Stop reading') : t('Read to me'); };
  const id = `${key}|${i}`;
  const read = () => { const me = now = { id, show }; say(text, lang, on => me.show(on)); };
  canSay(lang).then(ok => { if (!btn.isConnected || !ok) return; btn.hidden = false; if (!reading) return; if (now?.id === id && isSaying()) { now.show = show; show(true); } else read(); });
  btn.addEventListener('click', () => { if (btn.getAttribute('aria-pressed') === 'true') { reading = false; stopVoice(); show(false); } else { reading = true; read(); } });
}
