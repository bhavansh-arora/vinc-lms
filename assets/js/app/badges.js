// Badges: what earns each one, how close a student is, and the celebration (the drawings are in medals.js).
import { projectById } from '../data/courses.js';
import { projectsFor, progress, isDemo } from './store.js';
import { projectScore, PORTFOLIO_TARGET } from './scoring.js';
import { $, esc, icon, modal, confetti } from './ui.js';
import { t } from '../i18n.js';
import { medal } from './medals.js';
export { medal };

/* ---------- What earns them ---------- */
export function badges(me) {
  const s = projectsFor(me).map(id => { const pr = progress(me.id, id); return { p: projectById(id), sc: projectScore(pr, id), pr }; });
  const sum = f => s.reduce((n, x) => n + f(x), 0), best = f => Math.max(0, ...s.map(f));
  const form = f => { const x = s.find(y => y.p.form === f); return x ? [x.sc.done, x.sc.total] : [0, 1]; };
  const B = (key, name, how, n, of) => ({ key, name, how, of, n: Math.min(n, of), got: n >= of });
  return [
    B('first', t('First step'), t('Finish your first activity'), sum(x => x.sc.done), 1),
    B('life', t('Life lover'), t('Finish every activity in your life-forms project'), ...form('life')),
    B('maker', t('Maker'), t('Finish every activity in your machines project'), ...form('machines')),
    B('helper', t('Helper'), t('Finish every activity in your human-services project'), ...form('services')),
    B('whiz', t('Quiz whiz'), t('Score 9 or 10 on any quiz'), best(x => Math.max(0, ...(x.pr?.quiz || []).map(q => q.score))), 9),
    B('story', t('Storyteller'), t('Add {n} portfolio items', { n: PORTFOLIO_TARGET + 1 }), sum(x => x.pr?.portfolio?.length || 0), PORTFOLIO_TARGET + 1),
    B('safe', t('Safety star'), t('Get top marks for safety in a viva'), best(x => x.pr?.viva?.safety || 0), 4),
    B('lab', t('Lab explorer'), t('Play your first virtual lab'), sum(x => Object.keys(x.pr?.labs || {}).length), 1),
    B('labstar', t('Lab star'), t('Get 3 stars in 5 virtual labs'), sum(x => Object.values(x.pr?.labs || {}).filter(l => l.stars === 3).length), 5),
    B('hard', t('Challenge champion'), t('Win the challenge level in 5 virtual labs'), sum(x => Object.values(x.pr?.labs || {}).filter(l => l.hard).length), 5),
    B('mela', t('Mela ready'), t('Complete all three projects'), s.filter(x => x.sc.complete).length, Math.max(1, s.length)),
  ];
}
/** The badge a student is closest to. */
export const nextBadge = list => list.filter(b => !b.got).sort((a, b) => b.n / b.of - a.n / a.of)[0] || null;

export const badgeChip = b => `<span class="bdg ${b.got ? 'got' : ''}" title="${esc(b.how)}">${medal(b)}<small>${esc(b.name)}</small>${b.got || b.of === 1 ? '' : `<em>${t('{n} of {total}', { n: b.n, total: b.of })}</em>`}</span>`;
export const nextBadgeHtml = b => (b ? `<div class="next-badge">${medal(b)}<div><small class="muted">${t('Next badge')}</small><b>${esc(b.name)}</b><p>${esc(b.how)}${b.of > 1 ? ` · <b>${t('{n} of {total}', { n: b.n, total: b.of })}</b>` : ''}</p></div></div>` : '');

/* ---------- The celebration ---------- */
// Which badges this student has already been shown, kept on this device. The first visit on a new
// device only notes the ones already earned, so nobody gets a pile of old news.
const shown = new Map(), KEY = 'vinclab:badges:';
const readShown = id => { if (!shown.has(id) && !isDemo()) { try { const v = JSON.parse(localStorage.getItem(KEY + id)); if (Array.isArray(v)) shown.set(id, v); } catch { /* storage blocked */ } } return shown.get(id); };
function writeShown(id, list) { shown.set(id, list); if (!isDemo()) { try { localStorage.setItem(KEY + id, JSON.stringify(list)); } catch { /* storage blocked */ } } }
export function celebrate(me, delay = 900) {
  const got = badges(me).filter(b => b.got).map(b => b.key), seen = readShown(me.id);
  if (!seen) { writeShown(me.id, got); return; }
  if (!got.some(k => !seen.includes(k))) return;
  // Never in the way: if they have moved on, or are typing, the next page they open shows it.
  const at = location.hash; let busy = false;
  const mark = () => { busy = true; };
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, mark, { capture: true, once: true });
  setTimeout(() => {
    for (const e of ['pointerdown', 'keydown']) removeEventListener(e, mark, { capture: true });
    if (busy || document.querySelector('dialog[open]') || location.hash !== at || document.activeElement?.matches('input, textarea')) return;
    const old = readShown(me.id), fresh = badges(me).filter(b => b.got && !old.includes(b.key));
    if (!fresh.length) return;
    writeShown(me.id, [...old, ...fresh.map(b => b.key)]);
    const d = modal(`<div class="badge-won"><p class="eyebrow">${fresh.length > 1 ? t('New badges!') : t('New badge!')}</p>
      <div class="bw-row">${fresh.map(b => `<div>${medal(b)}<h2>${esc(b.name)}</h2><p class="muted">${esc(b.how)}</p></div>`).join('')}</div>
      ${nextBadgeHtml(nextBadge(badges(me)))}
      <button class="btn btn-brand" data-close>${icon('check')} ${t('Great!')}</button></div>`);
    $('.btn', d).focus(); confetti();
  }, delay);
}
