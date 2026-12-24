// The character a student picks for themselves, shown in place of their initials.
// Saved on the student as "tiger.2": which character, and which background colour.
// The server keeps its own list of the names (AVATARS in server/logic.js).
import { esc } from './ui.js';
import { t } from '../i18n.js';

export const AVATAR_BG = ['#F3C98B', '#9ED0C6', '#E7B0A0', '#C9DBA6', '#D9B3CF', '#A9C7E8'];

const eyes = (y = 52, dx = 14, r = 4.6) => `<g fill="#2B1A10"><circle cx="${50 - dx}" cy="${y}" r="${r}"/><circle cx="${50 + dx}" cy="${y}" r="${r}"/></g><g fill="#fff"><circle cx="${50 - dx + 1.6}" cy="${y - 1.7}" r="1.5"/><circle cx="${50 + dx + 1.6}" cy="${y - 1.7}" r="1.5"/></g>`;
const smile = (y = 68, w = 8, c = '#2B1A10') => `<path d="M${50 - w} ${y}Q50 ${y + w * .9} ${50 + w} ${y}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
const blush = (y = 64, dx = 23) => `<g fill="#E5633E" opacity=".3"><circle cx="${50 - dx}" cy="${y}" r="5"/><circle cx="${50 + dx}" cy="${y}" r="5"/></g>`;
const two = (cx, cy, r, c, inner) => `<g fill="${c}"><circle cx="${50 - cx}" cy="${cy}" r="${r}"/><circle cx="${50 + cx}" cy="${cy}" r="${r}"/></g>${inner ? `<g fill="${inner}"><circle cx="${50 - cx}" cy="${cy}" r="${r * .55}"/><circle cx="${50 + cx}" cy="${cy}" r="${r * .55}"/></g>` : ''}`;
const face = (c, rx = 31, ry = 29, cy = 56) => `<ellipse cx="50" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
const nose = (y = 61, c = '#2B1A10') => `<path d="M45 ${y}h10l-5 5.5z" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;

const DRAW = {
  tiger: two(23, 31, 11, '#E58A2B', '#FBE3BE') + face('#E58A2B') + `<ellipse cx="50" cy="69" rx="16" ry="12" fill="#FFF3DF"/><path d="M50 28v11M41 30l2 9M59 30l-2 9M20 52l10 2M20 62l10-1M80 52l-10 2M80 62l-10-1" stroke="#4A2A12" stroke-width="4" stroke-linecap="round"/>` + eyes(51) + nose(60) + smile(70, 7),
  elephant: `<g fill="#8FA3B5"><ellipse cx="20" cy="50" rx="17" ry="21"/><ellipse cx="80" cy="50" rx="17" ry="21"/></g><g fill="#E9B7B4"><ellipse cx="20" cy="51" rx="10" ry="13"/><ellipse cx="80" cy="51" rx="10" ry="13"/></g>` + face('#9DB1C3', 27, 27, 50) + `<path d="M50 56v20q0 9 9 8" fill="none" stroke="#9DB1C3" stroke-width="15" stroke-linecap="round"/><path d="M44 68h12M44 76h12" stroke="#7B90A3" stroke-width="2.5" stroke-linecap="round"/><path d="M37 66q-2 8 2 11M63 66q2 8-1 9" stroke="#FFF7EA" stroke-width="5" fill="none" stroke-linecap="round"/>` + eyes(47, 13),
  peacock: `<g fill="#1F8A6F"><circle cx="18" cy="42" r="12"/><circle cx="82" cy="42" r="12"/><circle cx="30" cy="22" r="12"/><circle cx="70" cy="22" r="12"/><circle cx="50" cy="15" r="12"/></g><g fill="#F0B44C"><circle cx="18" cy="42" r="6.5"/><circle cx="82" cy="42" r="6.5"/><circle cx="30" cy="22" r="6.5"/><circle cx="70" cy="22" r="6.5"/><circle cx="50" cy="15" r="6.5"/></g><g fill="#1D4E9E"><circle cx="18" cy="42" r="3.2"/><circle cx="82" cy="42" r="3.2"/><circle cx="30" cy="22" r="3.2"/><circle cx="70" cy="22" r="3.2"/><circle cx="50" cy="15" r="3.2"/></g>` + face('#2566B8', 25, 28, 60) + `<ellipse cx="38" cy="55" rx="8" ry="9" fill="#fff"/><ellipse cx="62" cy="55" rx="8" ry="9" fill="#fff"/>` + eyes(56, 11) + `<path d="M43 66h14l-7 11z" fill="#E9A13B"/>`,
  parrot: `<path d="M44 26q2-14 12-14q-4 6 0 14z" fill="#C2502A"/>` + face('#4F9B3A', 30, 32, 55) + `<path d="M22 66q28 18 56 0q-4 22-28 22T22 66z" fill="#3D7F2C"/><ellipse cx="36" cy="50" rx="10" ry="11" fill="#E9F3DC"/><ellipse cx="64" cy="50" rx="10" ry="11" fill="#E9F3DC"/>` + eyes(50, 13) + `<path d="M40 60q10-9 20 0q-1 14-10 19q-9-5-10-19z" fill="#D8432B"/><path d="M41 63q9 4 18 0" stroke="#A02E1B" stroke-width="2.4" fill="none"/>`,
  monkey: two(32, 54, 11, '#8A5530', '#F0C79B') + face('#8A5530', 30, 30, 53) + `<path d="M50 46c-7-11-24-6-22 8c1 8 5 10 4 17c2 9 10 12 18 12s16-3 18-12c-1-7 3-9 4-17c2-14-15-19-22-8z" fill="#F0C79B"/>` + eyes(53, 11) + `<path d="M47 63h.1M53 63h.1" stroke="#5B3518" stroke-width="3.4" stroke-linecap="round"/>` + smile(70, 9),
  lion: `<g fill="#A85A1C">${[...Array(12)].map((_, i) => `<circle cx="${(50 + 32 * Math.cos(i * Math.PI / 6)).toFixed(1)}" cy="${(54 + 31 * Math.sin(i * Math.PI / 6)).toFixed(1)}" r="11"/>`).join('')}</g>` + two(20, 35, 8, '#EDB04E', '#A85A1C') + face('#EDB04E', 27, 26, 56) + `<ellipse cx="50" cy="69" rx="14" ry="10" fill="#FFF0D2"/>` + eyes(52, 12) + nose(61) + smile(70, 6),
  owl: `<path d="M24 38L20 16l19 11zM76 38l4-22-19 11z" fill="#7A5236"/>` + face('#8D6242', 31, 33, 55) + `<ellipse cx="50" cy="76" rx="17" ry="12" fill="#E8CFA8"/><path d="M42 74l4 4 4-4 4 4 4-4" stroke="#8D6242" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="37" cy="49" r="14" fill="#FFF7EA"/><circle cx="63" cy="49" r="14" fill="#FFF7EA"/>` + eyes(49, 13, 6.4) + `<path d="M45 57h10l-5 9z" fill="#E9A13B"/>`,
  rabbit: `<g fill="#F4EDE6"><ellipse cx="36" cy="25" rx="9" ry="22" transform="rotate(-8 36 25)"/><ellipse cx="64" cy="25" rx="9" ry="22" transform="rotate(8 64 25)"/></g><g fill="#EBAFB4"><ellipse cx="36" cy="26" rx="4.5" ry="15" transform="rotate(-8 36 26)"/><ellipse cx="64" cy="26" rx="4.5" ry="15" transform="rotate(8 64 26)"/></g>` + face('#F4EDE6', 29, 27, 60) + eyes(57, 13) + blush(67, 20) + nose(64, '#D9727B') + smile(72, 6) + `<path d="M47 76h6v6h-6z" fill="#fff" stroke="#CDBFB2" stroke-width="1.2"/>`,
  fox: `<path d="M20 47L22 15l24 18zM80 47l-2-32-24 18z" fill="#D9622B"/><path d="M26 37l1-13 10 9zM74 37l-1-13-10 9z" fill="#4A2A1A"/><path d="M50 88C30 86 17 62 20 44q30-20 60 0c3 18-10 42-30 44z" fill="#D9622B"/><path d="M50 88C34 86 22 70 20 56q18 0 30 16q12-16 30-16c-2 14-14 30-30 32z" fill="#FFF3E4"/>` + eyes(54, 14) + `<ellipse cx="50" cy="74" rx="5" ry="4" fill="#2B1A10"/>`,
  turtle: `<path d="M18 48a32 30 0 0 1 64 0v8H18z" fill="#5E7F2F"/><path d="M50 19v14M50 33l-14 9M50 33l14 9M36 42l-16 1M64 42l16 1" stroke="#43601D" stroke-width="3.4" stroke-linecap="round" fill="none"/>` + face('#A9CB6B', 26, 24, 64) + eyes(61, 12) + blush(70, 18) + smile(72, 8),
  panda: two(25, 31, 12, '#2B2320') + face('#FBF6EE') + `<ellipse cx="36" cy="53" rx="9.5" ry="11.5" fill="#2B2320" transform="rotate(18 36 53)"/><ellipse cx="64" cy="53" rx="9.5" ry="11.5" fill="#2B2320" transform="rotate(-18 64 53)"/><g fill="#fff"><circle cx="37" cy="53" r="4.4"/><circle cx="63" cy="53" r="4.4"/></g><g fill="#2B1A10"><circle cx="37.6" cy="53.6" r="2.5"/><circle cx="62.4" cy="53.6" r="2.5"/></g>` + nose(63) + smile(71, 6),
  robot: `<path d="M50 14v12" stroke="#9A5B0A" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="13" r="6" fill="#C2502A"/><rect x="14" y="48" width="10" height="18" rx="5" fill="#9A5B0A"/><rect x="76" y="48" width="10" height="18" rx="5" fill="#9A5B0A"/><rect x="20" y="26" width="60" height="58" rx="24" fill="#D98A1C"/><rect x="28" y="38" width="44" height="32" rx="15" fill="#FFF7EA"/>` + eyes(51, 10, 5) + smile(60, 7),
};
export const AVATARS = Object.keys(DRAW);
const NAMES = { tiger: 'Tiger', elephant: 'Elephant', peacock: 'Peacock', parrot: 'Parrot', monkey: 'Monkey', lion: 'Lion', owl: 'Owl', rabbit: 'Rabbit', fox: 'Fox', turtle: 'Turtle', panda: 'Panda', robot: 'Robot' };
export const avatarName = k => t(NAMES[k]);
export const avatarSvg = k => `<svg viewBox="0 0 100 100" aria-hidden="true">${DRAW[k]}</svg>`;

/** "tiger.2" → { k: 'tiger', c: 2 }, or null when there is none (or it is not one of ours). */
export function parseAvatar(v) {
  const m = /^([a-z]+)\.([0-5])$/.exec(v || '');
  return m && Object.hasOwn(DRAW, m[1]) ? { k: m[1], c: +m[2] } : null;
}
const initials = name => String(name || '').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
/** The round picture for a person: their character, or their initials. */
export function avatarHtml(u, cls = '') {
  const a = u?.role === 'student' ? parseAvatar(u.avatar) : null;
  return a ? `<span class="avatar pic ${cls}" style="background:${AVATAR_BG[a.c]}">${avatarSvg(a.k)}</span>` : `<span class="avatar ${cls}">${esc(initials(u?.name))}</span>`;
}
