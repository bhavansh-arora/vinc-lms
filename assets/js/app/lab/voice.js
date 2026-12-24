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
export function stopVoice() { turn++; if (el) { el.pause(); el.onended = null; } }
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
