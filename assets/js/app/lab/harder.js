// VINC Lab · the challenge level. Turns a lab's config into a harder one, offered after a first win.
//
// Two kinds of "harder", both built from the lesson so nothing new has to be taught:
//  · by rule: where the lessons already say why, the challenge asks for the reason, or gives the clue
//    instead of the name, and the lab stops helping along the way (sort, sequence, match, layers,
//    explore, chart, design, grow, train);
//  · written by hand: new numbers, recipes, conversations and goals (calc, mix, choice, physics,
//    circuit, blocks), in data/harder/: logic.js holds the numbers, en.js and hi.js the words.
// The lab types read `cfg.hard` for the changed rules. Lessons and their recorded voice lines are untouched.
import { isHi, t } from '../../i18n.js';
import { mask, shuffle } from './kit.js';
import { LOGIC } from '../../data/harder/logic.js';

/* ---------- Briefs and closing words for the labs made harder by rule ---------- */
const BRIEF = {
  sort: () => t('Sort everything again. This time, some items will ask you why they belong there. Pick the right reason!'),
  sequence: () => t('Put every step in order without any help. Check will tell you only how many steps are in the right place, not which ones.'),
  match: () => t('Connect every pair first, then check them all together. Be sure before you check: you will not be told about each pair as you go.'),
  layers: () => t('Build it again from the bottom up. After you add a layer, explain why it goes there.'),
  explore: () => t('No names this time! Read each clue and find the thing it describes.'),
  chart: () => t('A new set of data is waiting. Tally it, build the chart, then answer harder questions about differences, totals and percentages.'),
  design: () => t('Make a new one from scratch, for a stricter client. There are no ready-made lines this time, and the checklist is longer.'),
  grow: () => t('The sliders will not tell you what is right this time. Read the plant instead: its leaves and stem show you what it needs.'),
  train: () => t('A friend has already taken too many photos of one group, and the memory card is almost full. Fix the balance, train the model and get every test right.'),
};
const WIN = {
  sort: () => t('You sorted them all and you know the reasons. That is real understanding!'),
  sequence: () => t('Every step in order, with no hints. You could teach this to someone else!'),
  match: () => t('You matched every pair and explained why they go together!'),
  layers: () => t('You built it layer by layer, and you know what each layer does!'),
  explore: () => t('You found them all from clues alone. What a detective!'),
  chart: () => t('You read that chart like a scientist: differences, totals and percentages!'),
  design: () => t('Your client is happy! Your new design is in your portfolio.'),
  grow: () => t('You read the plant’s own signs and kept it healthy. That is how real growers work!'),
  train: () => t('A fair model needs a fair set of photos. You fixed the balance, and every test passed!'),
  calc: () => t('Three tough problems solved, step by step. You can plan a real one now!'),
  mix: () => t('Perfect, and you worked out every measure yourself!'),
  choice: () => t('You handled the tricky moments kindly and wisely!'),
  physics: () => t('Right on the mark! You know how to change one thing at a time now.'),
  circuit: () => t('Two outputs from one circuit. You think like an engineer!'),
  blocks: () => t('Short, clever code. You think like a programmer!'),
};

/* ---------- By rule ---------- */
const DESIGN_WORDS = { text: n => t('Write at least {n} lines of your own', { n }), stickers: n => t('Add at least {n} pictures', { n }), maxwords: n => t('Keep it short: no more than {n} words in all', { n }), colors: n => t('Use at least {n} different text colours', { n }) };
function hardDesign(cfg) {
  const list = (cfg.checklist || []).map(c => { const [k, n] = c.rule.split(':'); return k === 'text' || k === 'stickers' ? { rule: `${k}:${+n + 1}`, text: DESIGN_WORDS[k](+n + 1) } : c; });
  // one "write N lines" item is enough: keep the longest
  const most = Math.max(0, ...list.map(c => (c.rule.startsWith('text:') ? +c.rule.slice(5) : 0)));
  for (let i = list.length - 1, kept = false; i >= 0; i--) if (list[i].rule.startsWith('text:')) { if (list[i].rule === `text:${most}` && !kept) kept = true; else list.splice(i, 1); }
  const lines = Math.max(2, ...list.map(c => (c.rule.startsWith('text:') ? +c.rule.slice(5) : 0)));
  if (!list.some(c => c.rule.startsWith('text:'))) list.push({ rule: 'text:2', text: DESIGN_WORDS.text(2) });
  const fields = (cfg.fields || []).filter(f => !list.some(c => c.rule === `field:${f.key}`)).map(f => ({ rule: `field:${f.key}`, text: t('Fill in: {label}', { label: f.label }) }));
  const words = lines * 6 + (cfg.fields || []).length * 6;
  return { texts: [], checklist: [...list, ...fields, { rule: 'colors:2', text: DESIGN_WORDS.colors(2) }, { rule: `maxwords:${words}`, text: DESIGN_WORDS.maxwords(words) }] };
}

const SPREAD = { 2: [[4, 9], [6, 14]], 3: [[3, 6, 11], [5, 8, 12]], 4: [[2, 4, 6, 8], [3, 5, 7, 10]], 5: [[1, 3, 4, 5, 7], [2, 3, 5, 6, 9]], 6: [[1, 2, 3, 4, 5, 6], [1, 2, 3, 5, 6, 8]] };
function hardChart(cfg) {
  const cats = cfg.categories, name = c => `“${c.label}”`, seed = Date.now();
  // the two spreads per size keep every count different, so "most", "second" and "fewest" have one answer
  const base = SPREAD[cats.length]?.[seed % 2] || cats.map((_, i) => i + 1);
  const counts = shuffle(base, seed), of = Object.fromEntries(cats.map((c, i) => [c.key, counts[i]]));
  const total = counts.reduce((a, b) => a + b, 0), rank = [...cats].sort((a, b) => of[b.key] - of[a.key]);
  const [first, second] = rank, last = rank[rank.length - 1], mid = rank[Math.floor(rank.length / 2)];
  const pct = Math.round(of[first.key] / total * 100);
  const near = (a, list) => shuffle([a, ...[...new Set(list)].filter(x => x > 0 && x !== a).slice(0, 3)], seed + a);
  const q = [
    { ask: t('Which one came second?'), answer: second.key, options: cats.map(c => c.key), hint: t('Find the tallest first, then look for the next one.') },
    { ask: t('How many more is {a} than {b}?', { a: name(first), b: name(last) }), answer: of[first.key] - of[last.key], hint: t('Take the smaller number away from the bigger one.'), why: t('{x} − {y} = {n}', { x: of[first.key], y: of[last.key], n: of[first.key] - of[last.key] }) },
    { ask: t('How many are there in all?'), answer: total, options: near(total, [total - 1, total + 2, total - of[last.key], total + 5, total + 1]), hint: t('Add up every group.'), why: t('{list} = {n}', { list: cats.map(c => of[c.key]).join(' + '), n: total }) },
    { ask: t('About what percentage of all is {a}?', { a: name(first) }), answer: pct, options: near(pct, [Math.round(of[second.key] / total * 100), of[first.key], 100 - pct, pct + 10]), hint: t('Divide its number by the total, then multiply by 100.'), why: t('{x} ÷ {y} × 100 is about {n}%', { x: of[first.key], y: total, n: pct }) },
    { ask: t('You collect three times as much data and the pattern stays the same. About how many would be {a}?', { a: name(mid) }), answer: of[mid.key] * 3, options: near(of[mid.key] * 3, [of[mid.key] + 3, of[mid.key] * 2, of[mid.key] * 3 + total, of[mid.key] * 4]), hint: t('Three times the data means three times each group.'), why: t('{x} × 3 = {n}', { x: of[mid.key], n: of[mid.key] * 3 }) },
  ];
  return { values: undefined, collect: shuffle(cats.flatMap(c => Array(of[c.key]).fill(c.key)), seed + 1), questions: q };
}

function hardGrow(cfg) {
  // Half of each ideal range, in a different place every time: yesterday's settings may not work today.
  return { controls: cfg.controls.map(c => {
    const [lo, hi] = c.ideal, step = c.step || (c.max - c.min > 40 ? 5 : c.key === 'ph' ? .5 : 1), vals = [];
    for (let v = lo; v <= hi + 1e-9; v += step) vals.push(+v.toFixed(2));
    const keep = Math.max(1, Math.ceil(vals.length / 2)), at = Math.floor(Math.random() * (vals.length - keep + 1));
    return { ...c, step, ideal: [vals[at], vals[at + keep - 1]] };
  }) };
}

/* ---------- Written by hand ---------- */
function hardCalc(cfg, L, W) {
  const givens = cfg.givens.filter(g => !L.drop?.includes(g.key)).map(g => ({ ...g, value: L.set?.[g.key] ?? g.value, label: W.labels?.[g.key] || g.label }));
  for (const a of L.add || []) givens.push({ ...a, label: W.labels[a.key], unit: W.units?.[a.key] || '' });
  return { givens, inputs: (cfg.inputs || []).map(i => ({ ...i, ...L.inputs?.[i.key] })),
    questions: L.q.map(([answer, tolerance], i) => ({ ...W.q[i], answer, tolerance, why: undefined })) };
}
function hardMix(cfg, L, W) {
  return { ingredients: cfg.ingredients.map(i => ({ ...i, max: L.set?.[i.key] ?? i.max })),
    meters: cfg.meters.map(m => ({ ...m, max: L.meters?.[m.key] ?? m.max })),
    target: { text: W.goal, rules: [...Object.entries(L.amounts).map(([amount, n]) => ({ amount, min: n, max: n })), ...(L.rules || [])] }, good: W.good, tips: undefined };
}
function hardChoice(cfg, W) {
  // Each moment: [who, what they say, [good answer, feedback], [weaker answer, feedback], [weaker answer, feedback]].
  const nodes = {}, id = i => (i < W.moments.length ? `h${i}` : 'end');
  W.moments.forEach(([who, say, ...answers], i) => {
    nodes[id(i)] = { who, say, choices: shuffle(answers.map(([text, feedback], k) => (k ? { text, feedback, good: false } : { text, feedback, good: true, to: id(i + 1) })), Date.now() + i * 7919) };
  });
  nodes.end = { end: true, who: W.end[0], say: W.end[1] };
  return { start: 'h0', nodes };
}
const byHand = {
  calc: hardCalc, mix: hardMix,
  choice: (cfg, _, W) => hardChoice(cfg, W),
  physics: (cfg, L, W) => ({ tries: L.tries, goal: { ...L.goal, text: W.goal }, params: L.params.map(p => ({ ...cfg.params.find(x => x.key === p.key), ...p })) }),
  circuit: (cfg, L, W) => ({ parts: L.parts, goal: { ...L.goal, text: W.goal } }),
  blocks: (cfg, L) => L,
};

/* ---------- The one entry point ---------- */
let words = null;
const loadWords = () => (words ||= (isHi() ? import('../../data/harder/hi.js') : import('../../data/harder/en.js')).then(m => m.WORDS, e => { words = null; throw e; }));

/** The harder version of a lab. `key` is its lesson, like 'g6p1#2'. Null when there is none. */
export async function harder(cfg, key) {
  const L = LOGIC[key] || {}, base = { ...cfg, hard: true, fact: undefined, win: WIN[cfg.type]?.() };
  if (byHand[cfg.type]) {
    const W = (await loadWords())[key];
    return W ? { ...base, ...byHand[cfg.type](cfg, L, W), mission: W.mission } : null;
  }
  if (!BRIEF[cfg.type]) return null;
  const out = { ...base, mission: BRIEF[cfg.type]() };
  if (cfg.type === 'explore') {
    const clues = (await loadWords())[key]?.clues || {};
    out.identify = true; out.hotspots = cfg.hotspots.map((s, i) => ({ ...s, clue: clues[i] || mask(s.fact, s.label) }));
  }
  if (cfg.type === 'layers') out.ask = L.ask || cfg.layers.map((_, i) => i);
  if (cfg.type === 'design') Object.assign(out, hardDesign(cfg));
  if (cfg.type === 'chart') Object.assign(out, hardChart(cfg));
  if (cfg.type === 'grow') Object.assign(out, hardGrow(cfg));
  return out;
}
