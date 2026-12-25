// Vinci, the lab mascot, speaks: each lab's mission and its well-done message, in the page's
// language. The recordings are ordinary files in assets/voice/<lang>/ (made with ElevenLabs), so
// playing them needs no outside service. A file is named after the exact text it says; a line
// that was reworded, or never recorded, simply has no voice.
//   scripts/voice-lines.mjs lists what is recorded and what is missing.
const DIR = new URL('../../../voice/', import.meta.url);

export function voiceId(text) {
  let a = 0x811c9dc5, b = 0x1000193;
  for (const ch of String(text).normalize('NFC')) {
    const c = ch.codePointAt(0);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x5bd1e995) >>> 0; b = (b ^ (b >>> 15)) >>> 0;
  }
  return a.toString(36).padStart(7, '0') + b.toString(36).padStart(7, '0');
}

const lists = {};
const recorded = lang => (lists[lang] ||= fetch(new URL(`${lang}.json`, DIR)).then(r => (r.ok ? r.json() : [])).then(l => new Set(l), () => new Set()));
export const hasVoice = (text, lang) => recorded(lang).then(set => set.has(voiceId(text)));

// One audio element for everything: phones let a page speak on its own only through an element
// that a tap has already started, and one element means two lines never overlap.
let el = null, turn = 0;
const synth = globalThis.speechSynthesis;
export function stopVoice() { turn++; if (el) { el.pause(); el.onended = null; } synth?.cancel(); }
/** Say a line if it is recorded. onChange(true/false) as it starts and stops. Resolves to whether it started. */
export async function speak(text, lang, onChange = () => {}) {
  stopVoice();
  const mine = turn;
  if (!text || !(await hasVoice(text, lang)) || mine !== turn) return false;
  el ||= new Audio();
  el.src = new URL(`${lang}/${voiceId(text)}.mp3`, DIR).href;
  const off = () => { if (mine === turn) turn++; onChange(false); };
  el.onended = off; el.onpause = () => onChange(false);
  try { await el.play(); if (mine !== turn) return false; onChange(true); return true; } catch { onChange(false); return false; }
}

/* ---------- The device's own voice, for lesson steps (nothing is recorded for those) ---------- */
// Voices that work on the device itself come first; then an Indian accent.
function deviceVoice(lang) {
  const rank = v => (v.localService ? 0 : 2) + (/[-_]IN/i.test(v.lang) ? 0 : 1);
  return (synth?.getVoices() || []).filter(v => v.lang.toLowerCase().startsWith(lang)).sort((a, b) => rank(a) - rank(b))[0] || null;
}
let voicesReady = null; // browsers list their voices a moment after the page opens
const waitVoices = () => (voicesReady ||= new Promise(res => {
  if (!synth || synth.getVoices().length) { res(); return; }
  synth.addEventListener?.('voiceschanged', () => res(), { once: true }); setTimeout(res, 1500);
}));
export const canSay = async lang => { if (!synth) return false; await waitVoices(); return !!deviceVoice(lang); };
let saying = -1;
/** Is a text being read aloud right now? */
export const isSaying = () => saying === turn;
/** Read a text aloud with the device's voice, one sentence at a time (long texts are cut off otherwise). */
export function say(text, lang, onChange = () => {}) {
  stopVoice();
  const mine = turn, voice = deviceVoice(lang), parts = String(text).match(/[^.!?।]+[.!?।]*/g)?.map(x => x.trim()).filter(x => /[\p{L}\p{N}]/u.test(x)) || [];
  if (!voice || !parts.length) return false;
  parts.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p);
    u.voice = voice; u.lang = voice.lang; u.rate = .92;
    const end = () => { if (mine === turn) { turn++; onChange(false); } };
    if (i === parts.length - 1) u.onend = end;
    u.onerror = end;
    synth.speak(u);
  });
  saying = turn;
  onChange(true);
  return true;
}
