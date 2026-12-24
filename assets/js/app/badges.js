// Badges: what earns each one, how close a student is, the drawn medals, and the celebration.
import { projectById } from '../data/courses.js';
import { projectsFor, progress, isDemo } from './store.js';
import { projectScore, PORTFOLIO_TARGET } from './scoring.js';
import { $, esc, icon, modal, confetti } from './ui.js';
import { t } from '../i18n.js';

/* ---------- The medals ---------- */
const W = 'fill="none" stroke="#FFF7EA" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"', S = 'fill="#FFF7EA"';
const ptsStar = (cx, cy, a, b, n = 5) => [...Array(n * 2)].map((_, i) => { const r = i % 2 ? b : a, g = (-90 + i * 180 / n) * Math.PI / 180; return `${(cx + r * Math.cos(g)).toFixed(1)} ${(cy + r * Math.sin(g)).toFixed(1)}`; }).join('L');
const ART = { // glyphs in a 100 × 100 box, centred on 50, 46
  first: `<path d="M36 68V28" ${W}/><path d="M38 28q9-6 16 0t14 0v20q-7 5-14 0t-16 0z" ${S}/>`,
  life: `<path d="M50 68V44" ${W}/><path d="M50 48C33 49 28 38 29 28c14-1 22 7 21 20zM50 42c0-14 9-20 22-18c1 13-8 20-22 18z" ${S}/>`,
  maker: `<path fill-rule="evenodd" d="M${[...Array(32)].map((_, i) => { const r = i % 4 < 2 ? 23 : 17, g = (i * 11.25 + 5.6) * Math.PI / 180; return `${(50 + r * Math.cos(g)).toFixed(1)} ${(46 + r * Math.sin(g)).toFixed(1)}`; }).join('L')}ZM50 38a8 8 0 1 0 .01 0z" ${S}/>`,
  helper: `<path d="M50 66C30 53 26 43 29 35c4-9 16-9 21 1c5-10 17-10 21-1c3 8-1 18-21 31z" ${S}/>`,
  whiz: `<path d="M${ptsStar(50, 47, 24, 11)}Z" ${S} stroke="#FFF7EA" stroke-width="3" stroke-linejoin="round"/>`,
  story: `<path fill-rule="evenodd" d="M30 34h9l4-7h14l4 7h9q4 0 4 4v22q0 4-4 4H30q-4 0-4-4V38q0-4 4-4zM50 38a11 11 0 1 0 .01 0z" ${S}/><circle cx="50" cy="49" r="5.5" ${S}/>`,
  safe: `<path d="M50 22l21 7v15c0 13-9 21-21 26c-12-5-21-13-21-26V29z" ${S}/><path d="M40 46l7 7 13-14" fill="none" stroke="var(--m)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  lab: `<path d="M43 24h14M46 25v15L32 62q-3 7 5 7h26q8 0 5-7L54 40V25" ${W}/><path d="M39 56h22l5 9q0 2-3 2H37q-3 0-3-2z" ${S}/>`,
  labstar: `<path d="M38 24h24M42 25v13L30 58q-4 10 7 11h26q11-1 7-11L58 38V25" ${W}/><path d="M${ptsStar(50, 55, 11, 5)}Z" ${S}/>`,
  mela: `<path d="M36 25h28v13q0 14-14 14T36 38zM36 30h-9q0 13 11 14M64 30h9q0 13-11 14M50 52v10M39 67h22" ${W}/><path d="M36 25h28v13q0 14-14 14T36 38z" ${S}/>`,
};
const COLOR = { first: '#1F6F66', life: '#4C7424', maker: '#C2502A', helper: '#8C3557', whiz: '#C27A12', story: '#2F6FA8', safe: '#1F7A4D', lab: '#6A4C9C', labstar: '#8A3FA0', mela: '#B8860B' };
const RIM = `M${[...Array(24)].map((_, i) => { const r = i % 2 ? 37 : 41, g = i * 15 * Math.PI / 180; return `${(50 + r * Math.cos(g)).toFixed(1)} ${(46 + r * Math.sin(g)).toFixed(1)}`; }).join('L')}Z`;
/** A medal. Earned ones are in colour with a ribbon; the others are pale, inside a ring that fills up. */
export function medal(b) {
  const pct = b.got ? 1 : b.n / b.of, c = COLOR[b.key], len = 2 * Math.PI * 45;
  return `<svg class="medal ${b.got ? 'got' : ''}" viewBox="0 0 100 104" aria-hidden="true" style="--m:${b.got ? c : 'var(--medal-off)'}">
    ${b.got ? `<path d="M33 74L25 102l12-5 7 7 6-24 6 24 7-7 12 5-8-28z" fill="${c}" opacity=".75"/><path d="${RIM}" fill="#E9B24C" stroke="#E9B24C" stroke-width="5" stroke-linejoin="round"/><circle cx="50" cy="46" r="34" fill="${c}"/><path d="M50 12a34 34 0 0 1 24 58L26 22a34 34 0 0 1 24-10z" fill="#fff" opacity=".12"/>`
      : `<circle cx="50" cy="46" r="45" fill="none" stroke="var(--line)" stroke-width="5"/>${pct ? `<circle cx="50" cy="46" r="45" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(len * pct).toFixed(1)} ${len.toFixed(1)}" transform="rotate(-90 50 46)"/>` : ''}<circle cx="50" cy="46" r="37" fill="var(--medal-off)"/>`}
    <g${b.got ? '' : ' opacity=".85"'}>${ART[b.key]}</g></svg>`;
}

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
