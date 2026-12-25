// The numbers and answers behind the authored harder labs (see app/lab/harder.js). The words are in
// en.js and hi.js under the same keys; nothing here is shown as text, so both languages stay in step.
//   calc    set {given: value} · add [givens] · drop [givens] · inputs {key: {min,max,value}} · q [[answer, tolerance]]
//   mix     set {ingredient: max} · amounts {ingredient: n}  (exactly this many) · rules [extra rules]
//   physics goal, tries, params · circuit parts, goal · blocks whatever changes in the config
export const LOGIC = {
  /* ---------- calc ---------- */
  'g6p1#2': { set: { length: 4.5, width: 3 }, add: [{ key: 'tray', value: 12, sprite: 'seedling-tray' }, { key: 'rounds', value: 3, sprite: 'thread' }],
    q: [['(length / gap) * (width / gap)', 0], ['ceil((length / gap) * (width / gap) / tray)', 0], ['rounds * 2 * (length + width)', 0]] },
  'g6p1#10': { set: { seeds: 55, manure: 85, labels: 40, bunches: 24 }, add: [{ key: 'bad', value: 4, emoji: '🥀' }, { key: 'want', value: 100, sprite: 'coin' }], inputs: { price: { min: 10, max: 25, value: 12 } },
    q: [['(seeds + manure + labels) / (bunches - bad)', 0], ['(seeds + manure + labels + want) / (bunches - bad)', 0], ['price * (bunches - bad) - (seeds + manure + labels)', 0]] },
  'g6p6#3': { set: { glass: 150 }, drop: ['tbsp', 'tsp'], add: [{ key: 'kids', value: 28, sprite: 'girl' }],
    q: [['kids * glass', 0], ['ceil(kids * glass / ((curd + water) * cup))', 0], ['ceil(kids * glass / ((curd + water) * cup)) * curd', 0]] },
  'g6p6#8': { add: [{ key: 'mela', value: 40, sprite: 'market-stall' }, { key: 'pack', value: 2, emoji: '🥄' }, { key: 'left', value: 4, emoji: '🍽️' }], inputs: { price: { min: 28, max: 50, value: 30 } },
    q: [['(apples + bananas + orange + grapes + lemon + masala) * mela / plates', 0], ['(apples + bananas + orange + grapes + lemon + masala) / plates + pack', 0], ['price * (mela - left) - ((apples + bananas + orange + grapes + lemon + masala) / plates + pack) * mela', 0]] },
  'g7p1#4': { set: { sown: 120, sprouted: 90, need: 54 }, add: [{ key: 'weak', value: 10, emoji: '🥀' }],
    q: [['sprouted / sown * 100', 0], ['sprouted * (100 - weak) / 100', 0], ['ceil(need * sown / (sprouted * (100 - weak) / 100))', 0]] },
  'g7p1#7': { set: { trays: 3, cocopeat: 120, compost: 150, bags: 200, plants: 200 }, add: [{ key: 'lost', value: 25, emoji: '🥀' }],
    q: [['(seed + trayPrice * trays + cocopeat + compost + bags) / (plants - lost)', 0], ['(seed + trayPrice * trays + cocopeat + compost + bags) / (plants - lost) * 1.5', 0], ['100 * price + (plants - lost - 100) * (price - 2)', 0]] },
  'g7p3#5': { add: [{ key: 'scarves', value: 3, sprite: 'cloth' }],
    q: [['(cloth + beets * beetPrice + turmeric + salt + thread + gas) / scarves', 0], ['(cloth + beets * beetPrice + turmeric + salt + thread + gas + hours * rate) / scarves', 0], ['(cloth + beets * beetPrice + turmeric + salt + thread + gas + hours * rate) / scarves * 1.2', 0.5]] },
  'g7p6#6': { set: { bed: 23, wake: 6.5 }, drop: ['glasses', 'goal'], add: [{ key: 'nights', value: 5, sprite: 'calendar' }],
    q: [['(24 - bed) + wake', 0], ['(need - (24 - bed + wake)) * nights', 0], ['24 + wake - need', 0]] },
  'g8p2#5': { set: { length: 32, girth: 30 }, add: [{ key: 'dm', value: 3, sprite: 'fodder' }],
    q: [['length * girth * girth / divisor', 0.3], ['length * girth * girth / divisor * 1000 * dm / 100', 5], ['length * (girth + 2) * (girth + 2) / divisor - length * girth * girth / divisor', 0.2]] },
  'g8p2#6': { set: { weight: 50, greenPct: 80 }, add: [{ key: 'goats', value: 4, sprite: 'goat' }, { key: 'days', value: 7, sprite: 'calendar' }],
    q: [['weight * 1000 * dmPct / 100', 1], ['weight * dmPct / 100 * concPct / 100 * goats * days', 0.05], ['weight * dmPct / 100 * (1 - concPct / 100) * greenPct / 100 * greenx * goats', 0.1]] },
  'g8p3#4': { set: { length: 120, side: 8, kerf: 0.4 }, add: [{ key: 'need', value: 40, emoji: '☕' }],
    q: [['ceil(need / floor(length / (side + kerf)))', 0], ['length - floor(length / (side + kerf)) * side', 0.05], ['floor(length / (side + kerf)) * side / length * 100', 0.5]] },
  'g8p3#6': { set: { hours: 1.5 }, add: [{ key: 'order', value: 10, sprite: 'pen-stand' }, { key: 'off', value: 10, sprite: 'price-tag' }],
    q: [['(bamboo + nails + varnish + sheets * sheetRate) * order * (100 - off) / 100', 0], ['(bamboo + nails + varnish + sheets * sheetRate) * order * (100 - off) / 100 + order * hours * rate', 0], ['((bamboo + nails + varnish + sheets * sheetRate) * order * (100 - off) / 100 + order * hours * rate) * 1.2 / order', 0.5]] },
  'g8p5#1': { set: { bottle: 1.5, secs: 9 }, add: [{ key: 'times', value: 2, sprite: 'plate' }, { key: 'cut', value: 40, sprite: 'water-drop' }],
    q: [['bottle * 60 / secs', 0.05], ['bottle * 60 / secs * (100 - cut) / 100 * mins * times', 0.5], ['bottle * 60 / secs * cut / 100 * mins * times * 30 / 1000', 0.03]] },
  'g8p5#4': { set: { area: 5, rain: 600, people: 4000, share: 2 }, add: [{ key: 'use', value: 60, sprite: 'glass' }],
    q: [['area * 1000000 * rain / 1000', 1], ['area * 1000000 * rain / 1000 * share / 100 * 1000 / (people * use)', 0.5], ['people * use * 365 / (area * 1000000 * rain / 1000 * 1000) * 100', 0.05]] },
  'g8p5#8': { set: { avg: 110, homes: 250, students: 600 }, add: [{ key: 'leak', value: 20, emoji: '💦' }, { key: 'tank', value: 50, sprite: 'water-tank' }],
    q: [['(homes * per + students) * avg', 1], ['(homes * per + students) * avg / (1 - leak / 100)', 1], ['ceil((homes * per + students) * avg / (1 - leak / 100) / 1000 / tank)', 0]] },

  /* ---------- mix ---------- */
  'g6p1#4': { amounts: { soil: 4, manure: 1, compost: 1, cocopeat: 2 } },
  'g6p6#7': { set: { curd: 6, water: 6, mint: 10, jeera: 4, salt: 8 }, meters: { salty: 8, spice: 8, fresh: 10 }, amounts: { curd: 4, water: 4, jeera: 2, salt: 4, mint: 8 } },
  'g7p1#3': { set: { soil: 10 }, meters: { total: 18, food: 34 }, amounts: { soil: 8, compost: 6, stones: 0, weeds: 0 } },
  'g7p3#3': { amounts: { turmeric: 4, beetroot: 0, spinach: 2, onion: 0, salt: 2 } },
  'g8p1#6': { set: { water: 15 }, amounts: { water: 12, compost: 3, jaggery: 3, salt: 0 } },
  'g8p1#7': { amounts: { water: 8, vinegar: 3, lemon: 3, soda: 0 }, rules: [{ meter: 'ph', min: 5.5, max: 6 }] },
  'g8p2#8': { set: { water: 12, jaggery: 8 }, amounts: { water: 10, jaggery: 6, salt: 4, mineral: 2 }, meters: { taste: 16 } },

  /* ---------- physics (every one was checked to be winnable: scan the sliders again after changing a target) ---------- */
  'g6p3#2': { tries: 6, params: [{ key: 'arm', min: 1, max: 5, step: 1, value: 1 }, { key: 'angle', min: 10, max: 60, step: 5, value: 20 }], goal: { kind: 'hit', target: { x: 0.62, width: 0.075 } } },
  'g6p3#3': { tries: 6, params: [{ key: 'twists', min: 5, max: 40, step: 1, value: 10 }, { key: 'prop', min: 1, max: 3, step: 1, value: 2 }], goal: { kind: 'hit', target: { x: 0.62, width: 0.07 } } },
  'g6p3#4': { tries: 6, params: [{ key: 'balloon', min: 1, max: 5, step: 1, value: 5 }, { key: 'mass', min: 1, max: 5, step: 1, value: 3 }, { key: 'surface', min: 1, max: 3, step: 1, value: 2 }], goal: { kind: 'hit', target: { x: 0.62, width: 0.08 } } },

  /* ---------- circuit ---------- */
  'g8p4#2': { parts: ['battery', 'switch', 'resistor', 'led', 'motor', 'buzzer'], goal: { needs: ['battery', 'switch', 'resistor', 'led', 'motor'], check: 'closed-loop', output: 'led', also: 'motor' } },
  'g8p4#3': { parts: ['battery', 'switch', 'resistor', 'buzzer', 'led', 'motor'], goal: { needs: ['battery', 'switch', 'resistor', 'buzzer', 'led'], check: 'closed-loop', output: 'buzzer', also: 'led' } },
  'g8p4#4': { parts: ['arduino', 'pir', 'ldr', 'led', 'resistor', 'buzzer', 'switch'], goal: { needs: ['arduino', 'pir', 'led', 'resistor', 'buzzer'], check: 'sensor-trigger', output: 'led', also: 'buzzer' } },

  /* ---------- blocks ---------- */
  'g6p4#6': { target: ['move', 'jump', 'jump', 'turnRight', 'move', 'jump', 'jump', 'turnRight', 'move', 'jump', 'jump', 'turnRight', 'say', 'playSound'], maxBlocks: 7 },
  'g6p4#9': { grid: [8, 6], start: { x: 0, y: 5, dir: 'right' }, goal: { x: 7, y: 0 }, coins: [[2, 4], [4, 3], [6, 1]], walls: [[3, 5], [1, 4], [5, 4], [3, 3], [7, 3], [5, 2], [7, 1], [1, 2]], maxBlocks: 9 },
  'g8p4#6': { maxBlocks: 7, blinks: 3, sound: true },

  /* ---------- small extras for labs made harder by rule ---------- */
  'g7p6#8': { ask: [0, 1, 4] }, // which layers have a reason of their own to ask about
};
