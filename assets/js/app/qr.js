// QR codes, drawn here so that no outside service sees the links. Byte mode, error correction M,
// versions 1 to 10 (up to 213 characters), which is far more than a Mela link needs.
//   qrSvg('https://…') -> '<svg …>'
const EC = [null, [10, [[1, 16]]], [16, [[1, 28]]], [26, [[1, 44]]], [18, [[2, 32]]], [24, [[2, 43]]], [16, [[4, 27]]], [18, [[4, 31]]], [22, [[2, 38], [2, 39]]], [22, [[3, 36], [2, 37]]], [26, [[4, 43], [1, 44]]]];
const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
function remainder(data, n) {
  let gen = [1];
  for (let i = 0; i < n; i++) { const next = Array(gen.length + 1).fill(0); gen.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= mul(c, EXP[i]); }); gen = next; }
  const r = [...data, ...Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const c = r[i]; if (c) gen.forEach((g, j) => { r[i + j] ^= mul(g, c); }); }
  return r.slice(data.length);
}

function codewords(bytes) {
  let v = 1, room;
  for (; v <= 10; v++) { room = EC[v][1].reduce((n, [k, d]) => n + k * d, 0); if (bytes.length * 8 + 4 + (v < 10 ? 8 : 16) <= room * 8) break; }
  if (v > 10) throw new Error('Too long for a QR code');
  let bits = '0100' + bytes.length.toString(2).padStart(v < 10 ? 8 : 16, '0') + [...bytes].map(b => b.toString(2).padStart(8, '0')).join('');
  bits += '0'.repeat(Math.min(4, room * 8 - bits.length)); bits += '0'.repeat((8 - bits.length % 8) % 8);
  const data = bits.match(/.{8}/g).map(b => parseInt(b, 2));
  for (let i = 0; data.length < room; i++) data.push(i % 2 ? 0x11 : 0xec);
  const [ecLen, groups] = EC[v], blocks = [];
  let at = 0;
  for (const [k, d] of groups) for (let i = 0; i < k; i++) { const b = data.slice(at, at += d); blocks.push([b, remainder(b, ecLen)]); }
  const out = [];
  for (const part of [0, 1]) for (let i = 0; i < Math.max(...blocks.map(b => b[part].length)); i++) for (const b of blocks) if (i < b[part].length) out.push(b[part][i]);
  return [v, out];
}

const MASKS = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => ((r + c) % 2 + r * c % 3) % 2];
const bch = (v, poly, n) => { let x = v << n; const top = Math.floor(Math.log2(poly)); while (x && Math.floor(Math.log2(x)) >= top) x ^= poly << (Math.floor(Math.log2(x)) - top); return (v << n) | x; };

export function qrMatrix(text) {
  const [v, words] = codewords(new TextEncoder().encode(text)), N = 17 + 4 * v;
  const m = Array.from({ length: N }, () => Array(N).fill(null)); // null: still free for data
  const set = (r, c, on) => { if (r >= 0 && c >= 0 && r < N && c < N) m[r][c] = on ? 1 : 0; };
  for (const [R, C] of [[3, 3], [3, N - 4], [N - 4, 3]]) for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) { const d = Math.max(Math.abs(r), Math.abs(c)); set(R + r, C + c, d !== 2 && d !== 4); }
  for (let i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const A = ALIGN[v];
  for (const R of A) for (const C of A) if (!((R === 6 && C === 6) || (R === 6 && C === N - 7) || (R === N - 7 && C === 6))) for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(R + r, C + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  const format = mask => {
    const f = bch(mask, 0x537, 10) ^ 0x5412; // level M is 00
    for (let i = 0; i < 15; i++) {
      const on = (f >> i) & 1;
      set(i < 6 ? i : i < 8 ? i + 1 : N - 15 + i, 8, on);
      set(8, i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i, on);
    }
    set(N - 8, 8, 1);
  };
  format(0);
  if (v >= 7) { const f = bch(v, 0x1f25, 12); for (let i = 0; i < 18; i++) { const on = (f >> i) & 1, a = Math.floor(i / 3), b = N - 11 + i % 3; set(a, b, on); set(b, a, on); } }
  const free = [];
  for (let c = N - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const x of [c, c - 1]) if (m[r][x] === null) free.push([r, x]); } }
  const bit = i => (words[i >> 3] >> (7 - (i & 7))) & 1;
  let best = null;
  for (let k = 0; k < 8; k++) {
    free.forEach(([r, c], i) => { m[r][c] = (i < words.length * 8 ? bit(i) : 0) ^ (MASKS[k](r, c) ? 0 : 1); });
    format(k);
    const p = penalty(m);
    if (!best || p < best.p) best = { p, m: m.map(r => [...r]) };
  }
  return best.m;
}
function penalty(m) {
  const N = m.length; let p = 0, dark = 0;
  const lines = [...m, ...m.map((_, c) => m.map(r => r[c]))].map(l => l.join(''));
  for (const l of lines) { for (const run of l.match(/0{5,}|1{5,}/g) || []) p += run.length - 2; for (const f of ['10111010000', '00001011101']) for (let i = l.indexOf(f); i >= 0; i = l.indexOf(f, i + 1)) p += 40; }
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { dark += m[r][c]; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3; }
  return p + Math.floor(Math.abs(dark / N / N - .5) * 20) * 10;
}

// Always dark on white, with the empty border scanners need.
export function qrSvg(text, label = '') {
  const m = qrMatrix(text), N = m.length + 8;
  const d = m.map((row, r) => row.map((on, c) => (on ? `M${c + 4} ${r + 4}h1v1h-1z` : '')).join('')).join('');
  return `<svg class="qr" viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges" role="img" aria-label="${label}"><path fill="#fff" d="M0 0h${N}v${N}H0z"/><path fill="#1b130d" d="${d}"/></svg>`;
}
