// The eleven drawn medals. No other code needed, so the landing page uses them too (badges.js says what earns each one).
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
  hard: `<path d="M24 67L43 36l9 14 6-9 18 26z" ${S} stroke="#FFF7EA" stroke-width="3" stroke-linejoin="round"/><path d="M43 36V21" ${W}/><path d="M44 21l15 5.5-15 5.5z" ${S}/>`,
  mela: `<path d="M36 25h28v13q0 14-14 14T36 38zM36 30h-9q0 13 11 14M64 30h9q0 13-11 14M50 52v10M39 67h22" ${W}/><path d="M36 25h28v13q0 14-14 14T36 38z" ${S}/>`,
};
const COLOR = { first: '#1F6F66', life: '#4C7424', maker: '#C2502A', helper: '#8C3557', whiz: '#C27A12', story: '#2F6FA8', safe: '#1F7A4D', lab: '#6A4C9C', labstar: '#8A3FA0', hard: '#A8323E', mela: '#B8860B' };
const RIM = `M${[...Array(24)].map((_, i) => { const r = i % 2 ? 37 : 41, g = i * 15 * Math.PI / 180; return `${(50 + r * Math.cos(g)).toFixed(1)} ${(46 + r * Math.sin(g)).toFixed(1)}`; }).join('L')}Z`;
/** A medal. Earned ones are in colour with a ribbon; the others are pale, inside a ring that fills up. */
export function medal(b) {
  const pct = b.got ? 1 : b.n / b.of, c = COLOR[b.key], len = 2 * Math.PI * 45;
  return `<svg class="medal ${b.got ? 'got' : ''}" viewBox="0 0 100 104" aria-hidden="true" style="--m:${b.got ? c : 'var(--medal-off)'}">
    ${b.got ? `<path d="M33 74L25 102l12-5 7 7 6-24 6 24 7-7 12 5-8-28z" fill="${c}" opacity=".75"/><path d="${RIM}" fill="#E9B24C" stroke="#E9B24C" stroke-width="5" stroke-linejoin="round"/><circle cx="50" cy="46" r="34" fill="${c}"/><path d="M50 12a34 34 0 0 1 24 58L26 22a34 34 0 0 1 24-10z" fill="#fff" opacity=".12"/>`
      : `<circle cx="50" cy="46" r="45" fill="none" stroke="var(--line)" stroke-width="5"/>${pct ? `<circle cx="50" cy="46" r="45" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(len * pct).toFixed(1)} ${len.toFixed(1)}" transform="rotate(-90 50 46)"/>` : ''}<circle cx="50" cy="46" r="37" fill="var(--medal-off)"/>`}
    <g${b.got ? '' : ' opacity=".85"'}>${ART[b.key]}</g></svg>`;
}
