// A small drawing pad, so a student without a camera can still show their work.
import { $, $$, icon, modal } from '../ui.js';
import { t } from '../../i18n.js';

const W = 960, H = 720;
const COLORS = [['#2B1A10', 'Black'], ['#C0392B', 'Red'], ['#D98A1C', 'Orange'], ['#F2C230', 'Yellow'], ['#4C7424', 'Green'], ['#1F66B0', 'Blue'], ['#8C3557', 'Purple'], ['#8A5A2B', 'Brown']];
const SIZES = [[4, 'Thin'], [10, 'Medium'], [26, 'Thick']];

/** Opens the pad. Resolves to a picture (data URL), or null if it was closed without saving. */
export function drawPad(title) {
  return new Promise(resolve => {
    const strokes = []; let color = COLORS[0][0], size = SIZES[1][0], cur = null, out = null;
    const d = modal(`<div class="dp"><h2>${t('Draw your work')}</h2><p class="muted small dp-for"></p>
      <canvas width="${W}" height="${H}" role="img" aria-label="${t('Drawing area')}"></canvas>
      <div class="dp-tools">
        <div class="dp-set" role="group" aria-label="${t('Colour')}">${COLORS.map(([c, n], i) => `<button type="button" class="dp-c" data-c="${c}" style="--c:${c}" aria-label="${t(n)}" aria-pressed="${!i}"></button>`).join('')}<button type="button" class="dp-c dp-rub" data-c="#FFFFFF" aria-label="${t('Eraser')}" title="${t('Eraser')}" aria-pressed="false">${icon('close')}</button></div>
        <div class="dp-set" role="group" aria-label="${t('Line')}">${SIZES.map(([s, n], i) => `<button type="button" class="dp-s" data-s="${s}" style="--s:${Math.min(20, s + 2)}px" aria-label="${t(n)}" aria-pressed="${i === 1}"></button>`).join('')}</div>
        <button type="button" class="btn btn-ghost btn-sm" data-undo disabled>${t('Undo')}</button>
      </div>
      <div class="modal-actions"><button type="button" class="btn btn-ghost" data-cancel>${t('Cancel')}</button><button type="button" class="btn btn-brand" data-keep disabled>${icon('check')} ${t('Save drawing')}</button></div></div>`, { wide: true, onClose: () => resolve(out) });
    d.classList.add('dp-modal');
    $('.dp-for', d).textContent = title;
    const cv = $('canvas', d), g = cv.getContext('2d');
    g.lineCap = g.lineJoin = 'round';
    const line = (s, from) => {
      g.strokeStyle = g.fillStyle = s.color; g.lineWidth = s.size;
      if (s.pts.length === 1) { g.beginPath(); g.arc(...s.pts[0], s.size / 2, 0, 7); g.fill(); return; }
      g.beginPath(); g.moveTo(...s.pts[Math.max(0, from - 1)]); for (const p of s.pts.slice(from)) g.lineTo(...p); g.stroke();
    };
    const draw = () => { g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H); strokes.forEach(s => line(s, 1)); };
    const sync = () => { $('[data-undo]', d).disabled = !strokes.length; $('[data-keep]', d).disabled = !strokes.some(s => s.color !== '#FFFFFF'); };
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    draw();
    cv.addEventListener('pointerdown', e => { if (cur || e.button > 0) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); cur = { id: e.pointerId, color, size: color === '#FFFFFF' ? size * 3 : size, pts: [at(e)] }; strokes.push(cur); line(cur, 1); });
    cv.addEventListener('pointermove', e => { if (cur?.id !== e.pointerId) return; const n = cur.pts.length; for (const x of e.getCoalescedEvents?.() || []) cur.pts.push(at(x)); if (cur.pts.length === n) cur.pts.push(at(e)); line(cur, n); });
    const end = e => { if (cur?.id === e.pointerId) { cur = null; sync(); } };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    const pick = (sel, b) => $$(sel, d).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $$('.dp-c', d).forEach(b => b.addEventListener('click', () => { color = b.dataset.c; pick('.dp-c', b); }));
    $$('.dp-s', d).forEach(b => b.addEventListener('click', () => { size = +b.dataset.s; pick('.dp-s', b); }));
    $('[data-undo]', d).addEventListener('click', () => { strokes.pop(); draw(); sync(); });
    const leave = () => { if (!strokes.length || confirm(t('Close without saving your drawing?'))) d.close(); };
    $('[data-cancel]', d).addEventListener('click', leave);
    d.addEventListener('cancel', e => { e.preventDefault(); e.stopImmediatePropagation(); leave(); }, true);
    d.addEventListener('click', e => { if (e.target === d) { e.stopImmediatePropagation(); leave(); } }, true); // a tap outside must not lose the drawing
    $('[data-keep]', d).addEventListener('click', () => { out = cv.toDataURL('image/jpeg', .85); d.close(); });
  });
}
