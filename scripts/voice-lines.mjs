// Lists every line the lab mascot speaks, in English and Hindi: each lab's mission, its well-done
// message, and the win-screen headings used when a lab has no fixed message.
//   node scripts/voice-lines.mjs            what has a recording and what is missing
//   node scripts/voice-lines.mjs --json     every line with its recording's file name
// A recording is named after its exact text (see voiceId), so when a line is reworded its old
// recording is no longer played: the lab is simply silent there until a new one is made.
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { voiceId } from '../assets/js/app/lab/voice.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HI = (await import(resolve(ROOT, 'assets/js/i18n/hi/index.js'))).strings;
const HEADINGS = ['Perfect!', 'Great job!', 'Lab complete!'];

export async function voiceLines(lang) {
  const seen = new Map(), add = (text, use) => { if (text && !seen.has(text)) seen.set(text, { id: voiceId(text), use, text }); };
  for (const h of HEADINGS) add(lang === 'hi' ? HI[h] : h, 'heading');
  for (const g of [6, 7, 8]) for (let p = 1; p <= 6; p++) {
    const { LESSONS } = await import(resolve(ROOT, `assets/js/data/lessons/${lang === 'hi' ? 'hi/' : ''}g${g}p${p}.js`));
    for (const [n, L] of Object.entries(LESSONS)) {
      add(L.lab.mission, `g${g}p${p}#${n} mission`);
      add(L.lab.win || (L.lab.type === 'mix' ? L.lab.good : null), `g${g}p${p}#${n} win`);
    }
  }
  return [...seen.values()];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = {};
  for (const lang of ['en', 'hi']) {
    const lines = out[lang] = await voiceLines(lang), dir = resolve(ROOT, `assets/voice/${lang}`);
    if (process.argv.includes('--json')) continue;
    const have = new Set(existsSync(dir) ? readdirSync(dir).map(f => f.replace('.mp3', '')) : []), missing = lines.filter(l => !have.has(l.id));
    const ids = new Set(lines.map(l => l.id)), old = [...have].filter(id => !ids.has(id));
    console.log(`${lang}: ${lines.length} lines, ${lines.length - missing.length} recorded, ${missing.length} missing, ${old.length} recordings no longer used`);
    for (const m of missing) console.log(`   missing ${m.use}: ${m.text}`);
    for (const id of old) console.log(`   unused assets/voice/${lang}/${id}.mp3`);
    if (process.argv.includes('--write')) writeFileSync(resolve(ROOT, `assets/voice/${lang}.json`), `${JSON.stringify(lines.filter(l => have.has(l.id)).map(l => l.id))}\n`);
  }
  if (process.argv.includes('--json')) console.log(JSON.stringify(out));
  if (new Set(Object.values(out).flatMap(l => l.map(x => x.id))).size !== Object.values(out).flat().length) throw new Error('Two lines share a file name.');
}
