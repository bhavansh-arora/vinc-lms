// The sample school shown to the shared "sales" login. It is made here, in the browser, each time:
// no real school's data is in it, and nothing done to it is saved (see "Demo mode" in store.js).
// All names are made up. The numbers come from a fixed seed, so every demo looks the same; dates
// are counted back from today, so it always looks current.
import { COURSES, VIVA_RUBRIC, OBSERVATION_RUBRIC, projectById } from '../data/courses.js';
import { isHi, t } from '../i18n.js';
import { AVATARS } from './avatars.js';

const DAY = 86400000;
const say = (en, hi) => (isHi() ? hi : en);

// Who each tab of the demo opens as.
export const DEMO_PEOPLE = { school: 'dm_coord', teacher: 'dm_t1', parent: 'dm_par', student: { 6: 'dm_6a_1', 7: 'dm_7a_1', 8: 'dm_8a_1' } };

const FIRST = [['Diya', 'दिया'], ['Kabir', 'कबीर'], ['Meera', 'मीरा'], ['Rohan', 'रोहन'], ['Ishita', 'इशिता'], ['Arjun', 'अर्जुन'], ['Zoya', 'ज़ोया'], ['Vihaan', 'विहान'], ['Sana', 'सना'], ['Dev', 'देव'], ['Tara', 'तारा'], ['Yash', 'यश'], ['Nisha', 'निशा'], ['Aditya', 'आदित्य'], ['Pooja', 'पूजा'], ['Farhan', 'फ़रहान'], ['Riya', 'रिया'], ['Karan', 'करण'], ['Leela', 'लीला'], ['Manav', 'मानव'], ['Simran', 'सिमरन'], ['Neel', 'नील'], ['Anika', 'अनिका'], ['Samar', 'समर'], ['Jaya', 'जया'], ['Ojas', 'ओजस'], ['Kavya', 'काव्या']];
const LAST = [['Verma', 'वर्मा'], ['Nair', 'नायर'], ['Khan', 'ख़ान'], ['Patil', 'पाटिल'], ['Gupta', 'गुप्ता'], ['Reddy', 'रेड्डी'], ['Singh', 'सिंह'], ['Das', 'दास'], ['Joshi', 'जोशी'], ['Fernandes', 'फ़र्नांडिस'], ['Yadav', 'यादव']];
const ELDERS = [['Sunita', 'सुनीता', 'Mother'], ['Rajesh', 'राजेश', 'Father'], ['Lakshmi', 'लक्ष्मी', 'Mother'], ['Imran', 'इमरान', 'Father'], ['Geeta', 'गीता', 'Mother'], ['Suresh', 'सुरेश', 'Father']];

// How far each class is with its three projects (1 = finished).
const CLASSES = [
  { id: 'dm_6a', name: '6 A', grade: 6, teacher: 'dm_t1', picks: ['g6p1', 'g6p3', 'g6p6'], pace: [1, .6, 0] },
  { id: 'dm_6b', name: '6 B', grade: 6, teacher: 'dm_t2', picks: ['g6p2', 'g6p4', 'g6p5'], pace: [1, .45, 0] },
  { id: 'dm_7a', name: '7 A', grade: 7, teacher: 'dm_t1', picks: ['g7p1', 'g7p4', 'g7p6'], pace: [1, 1, .5] },
  { id: 'dm_7b', name: '7 B', grade: 7, teacher: 'dm_t2', picks: ['g7p2', 'g7p3', 'g7p5'], pace: [1, .8, .1] },
  { id: 'dm_8a', name: '8 A', grade: 8, teacher: 'dm_t1', picks: ['g8p1', 'g8p4', 'g8p5'], pace: [1, 1, .9] },
  { id: 'dm_8b', name: '8 B', grade: 8, teacher: 'dm_t2', picks: ['g8p2', 'g8p3', 'g8p6'], pace: [1, .9, .3] },
];
const PER_CLASS = 10;
// One sample photo per project (assets/demo/<project>.webp) and the activity it shows. They were made
// with an image generator, not taken by students, and are used only in this sample school.
export const DEMO_SHOTS = { g6p1: 5, g6p2: 5, g6p3: 4, g6p4: 2, g6p5: 5, g6p6: 8, g7p1: 4, g7p2: 6, g7p3: 3, g7p4: 4, g7p5: 6, g7p6: 4, g8p1: 3, g8p2: 6, g8p3: 4, g8p4: 3, g8p5: 1, g8p6: 6 };
export const demoShot = pid => `assets/demo/${pid}.webp`;
// The students the demo opens: their names, and work that shows each stage of the year.
const STARS = { 6: ['Anaya', 'अनाया', 'Sharma', 'शर्मा'], 7: ['Reyansh', 'रेयांश', 'Iyer', 'अय्यर'], 8: ['Aarav', 'आरव', 'Sharma', 'शर्मा'] };

function rng(seed) { let a = seed; return () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

export function buildDemo() {
  const r = rng(2026), now = Date.now();
  const pick = a => a[Math.floor(r() * a.length)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const NOTES = [
    t('We worked as a team and everyone had a job. Next time I will measure twice before we start.'),
    t('I learnt why each step comes in this order. The first try did not work, so we changed it and tried again.'),
    t('The hardest part was being patient. I am proud of how neat it looks now.'),
    t('I asked my grandmother about this at home and she knew a lot more than the book!'),
    t('We checked the safety rules first. I helped my friend when they got stuck.'),
    t('Now I notice this kind of work everywhere on my way to school.'),
  ];
  const PRAISE = [
    t('Lovely careful work, and you explained every step clearly. Next, try writing down your measurements as you go.'),
    t('You helped your group finish on time. In your next viva, tell me more about the tools you used.'),
    t('Great improvement in your second try. Keep adding photos to your portfolio.'),
    t('Good questions during the visit! Think about where this skill could be used at home.'),
  ];
  const sch = {
    id: 'dm_school', name: say('VINC Demo Public School', 'VINC डेमो पब्लिक स्कूल'), studio: say('VINC Demo Skills Studio', 'VINC डेमो स्किल्स स्टूडियो'),
    initials: 'VD', color: '#1F6F66', city: say('Bengaluru', 'बेंगलुरु'), board: 'CBSE', plan: 'Standard', seats: 200, active: true, createdAt: now - 200 * DAY,
    melaDate: new Date(now + 40 * DAY).toISOString().slice(0, 10), joinCode: 'VD-DEMO', studentCode: 'VD-DEM2', regCode: 'VL-DEMO22', sections: [],
  };
  const stalls = {};
  const coord = say('Rekha Kulkarni', 'रेखा कुलकर्णी'), t1 = say('Anjali Menon', 'अंजलि मेनन'), t2 = say('Vikram Rathore', 'विक्रम राठौर');
  const base = { schoolId: sch.id, createdAt: now - 190 * DAY };
  const users = [
    { ...base, id: 'dm_coord', role: 'school', name: coord, title: 'Kaushal Bodh coordinator', login: 'demo.school', email: 'school@example.com' },
    { ...base, id: 'dm_t1', role: 'teacher', name: t1, title: 'Kaushal Bodh teacher', login: 'demo.teacher', email: 'teacher@example.com', sectionIds: [] },
    { ...base, id: 'dm_t2', role: 'teacher', name: t2, title: 'Kaushal Bodh teacher', login: 'demo.teacher2', email: 'teacher2@example.com', sectionIds: [] },
  ];
  const progress = {}, log = [];
  let k = 0;

  for (const c of CLASSES) {
    const [life, machines, services] = c.picks;
    const taught = {};
    c.picks.forEach((pid, i) => { const n = projectById(pid).activities.length; taught[pid] = Array.from({ length: Math.round(n * c.pace[i]) }, (_, j) => j + 1); });
    sch.sections.push({ id: c.id, name: c.name, grade: c.grade, teacherId: c.teacher, projects: { life, machines, services }, taught });
    users.find(u => u.id === c.teacher).sectionIds.push(c.id);
    const teacher = c.teacher === 'dm_t1' ? t1 : t2;

    for (let i = 1; i <= PER_CLASS; i++) {
      const id = `${c.id}_${i}`;
      const star = i === 1 && c.name.endsWith('A') ? STARS[c.grade] : null;
      const f = FIRST[k % FIRST.length], l = LAST[(k * 7 + 3) % LAST.length]; k++;
      const [fe, fh, le, lh] = star || [...f, ...l];
      const login = `${fe}.${le}${star ? '' : k}`.toLowerCase();
      const st = { ...base, id, role: 'student', name: say(`${fe} ${le}`, `${fh} ${lh}`), login, sectionId: c.id, roll: i, familyCode: `DM${c.grade}${c.name.endsWith('A') ? 'A' : 'B'}${String(i).padStart(2, '0')}` };
      if (star || i % 4) st.avatar = `${AVATARS[(k * 5 + c.grade) % AVATARS.length]}.${k % 6}`;
      users.push(st);
      if (!star || c.grade === 7) {
        const [pe, ph, rel] = ELDERS[k % ELDERS.length];
        users.push({ ...base, id: `${id}_p`, role: 'parent', name: say(`${pe} ${le}`, `${ph} ${lh}`), login: `${pe}.${le}${k}`.toLowerCase(), relation: rel, childIds: [id] });
        st.parentId = `${id}_p`;
      }

      const able = star ? .95 : .5 + r() * .45;         // how well they do
      const away = !star && i === PER_CLASS;            // one student per class has stopped logging in
      progress[id] = {};
      c.picks.forEach((pid, pi) => {
        const p = projectById(pid), total = p.activities.length;
        let share = star ? (c.grade === 8 ? 1 : c.pace[pi]) : c.pace[pi] === 1 ? (r() < .88 ? 1 : .8) : c.pace[pi] ? clamp(c.pace[pi] + (r() - .5) * .35, 0, 1) : 0;
        if (away) share *= pi ? .4 : .8;
        const done = Math.round(total * share);
        if (!done) return;
        const from = [150, 98, 48][pi], to = away ? Math.max(20, [104, 52, 20][pi]) : done === total && pi < 2 ? [104, 52][pi] : .15 + r() * 2;
        const at = j => Math.round(now - (from - (from - to) * (j + 1) / done) * DAY - r() * 3 * 3600000);
        const pr = { acts: {}, quiz: [], viva: null, obs: null, portfolio: [], portfolioScore: null, feedback: [], labs: {}, steps: {}, records: {} };
        for (let j = 0; j < done; j++) {
          const a = p.activities[j], when = at(j);
          pr.acts[a.n] = { done: true, at: when, note: star || r() < .6 ? pick(NOTES) : '' };
          pr.steps[a.n] = Array.from({ length: 12 }, (_, x) => x);
          if (star || r() < .85) pr.labs[a.n] = { stars: star ? (r() < .85 ? 3 : 2) : clamp(Math.round(able * 3 + r() - .5), 1, 3), at: when, tries: 1 + Math.floor(r() * 2) };
          // Some of the best ones have won the challenge level as well (no r() here, so the rest of the demo stays the same).
          if (pr.labs[a.n]?.stars === 3 && (star ? j % 3 !== 2 : (i + j + pi) % 4 === 0)) pr.labs[a.n].hard = { stars: 1 + (i + j * 2 + pi + (star ? 1 : 0)) % 3, at: when, tries: 1 };
          if (when > now - 6 * DAY) log.push({ at: when, who: st.name, what: `completed "${a.title}"`, schoolId: sch.id });
        }
        const last = at(done - 1);
        for (let j = 0; j < Math.min(done, star ? 5 : 1 + Math.floor(r() * 4)); j++) pr.portfolio.push({ id: `pf_${id}_${pi}_${j}`, kind: 'photo', art: p.art, title: p.activities[j].title, text: pick(NOTES), at: at(j), act: p.activities[j].n });
        // The first student of each class has the project's photo, so no class shows the same one twice.
        const shot = i === 1 && DEMO_SHOTS[pid] <= done ? DEMO_SHOTS[pid] : 0;
        if (shot) {
          let it = pr.portfolio.find(x => x.act === shot);
          if (!it) pr.portfolio.push(it = { id: `pf_${id}_${pi}_p`, kind: 'photo', title: p.activities[shot - 1].title, text: NOTES[(shot + pi) % NOTES.length], at: at(shot - 1), act: shot });
          delete it.art; it.img = demoShot(pid);
        }
        // Mela pages: finished projects are live, one of the opened students' pages waits to be checked.
        if (done === total && !away) {
          const acts = p.activities, best = acts[acts.length - 1].title, at0 = now - 3 * DAY;
          pr.mela = { made: t('Our group finished all {n} activities of this project. The part I am proudest of is “{best}”. Come and see it on our table!', { n: total, best }), learnt: NOTES[(i + pi) % NOTES.length], ask: t('What went wrong the first time, and how did you fix it?'), photos: [...pr.portfolio.filter(x => x.img), ...pr.portfolio.filter(x => !x.img).slice(-3)].map(x => x.id), ready: true, at: at0 };
          if (!(pi === 1 && star)) pr.melaPage = { on: true, code: `demo.${id}.${pid}`, at: now - 2 * DAY, by: teacher, ver: at0, made: pr.mela.made, learnt: pr.mela.learnt, ask: pr.mela.ask, photos: pr.mela.photos.map(x => pr.portfolio.find(y => y.id === x)).map(x => ({ id: x.id, ...(x.img ? { img: x.img } : { art: x.art }), title: x.title, text: x.text })) };
          stalls[`${c.id}|${pid}`] = `demo.${c.id}.${pid}`;
        }
        if (done < total) { if (star) pr.feedback.push({ at: last - DAY, by: teacher, text: PRAISE[2] }); progress[id][pid] = pr; return; }
        // Finished: the quiz, then (for most) the teacher's marks.
        for (let q = 0; q < (r() < .4 ? 2 : 1); q++) {
          const answers = p.quiz.map((qq, qi) => { const ok = r() < clamp(able - (qi % 4 === 3 ? .2 : 0) + q * .08, .3, .97); return { q: qi, pick: ok ? qq.a : (qq.a + 1) % qq.o.length, ok }; });
          const score = answers.filter(x => x.ok).length, when = Math.min(now - 3600000, last + (q + 1) * .4 * DAY);
          pr.quiz.push({ score, total: answers.length, at: when, answers });
          if (when > now - 8 * DAY) log.push({ at: when, who: st.name, what: `scored ${score}/${answers.length} on the ${p.title} quiz`, schoolId: sch.id });
        }
        if (star || (!away && r() < (pi === 0 ? .92 : .6))) {
          const mark = () => clamp(Math.round(able * 4 + (r() - .5)), 1, 4), when = Math.min(now - 1800000, last + 2 * DAY);
          pr.viva = Object.fromEntries(VIVA_RUBRIC.map(x => [x.key, mark()]));
          pr.obs = Object.fromEntries(OBSERVATION_RUBRIC.map(x => [x.key, mark()]));
          pr.portfolioScore = mark();
          pr.feedback.push({ at: when, by: teacher, text: star ? PRAISE[pi % PRAISE.length] : pick(PRAISE) });
          if (when > now - 8 * DAY) log.push({ at: when, who: teacher, what: `marked ${st.name} on ${p.title}`, schoolId: sch.id });
        }
        progress[id][pid] = pr;
      });
    }
  }
  // One family with two children, to show how a parent switches between them.
  users.push({ ...base, id: 'dm_par', role: 'parent', name: say('Neha Sharma', 'नेहा शर्मा'), login: 'demo.parent', relation: 'Mother', phone: '98000 00000', childIds: ['dm_8a_1', 'dm_6a_1'] });
  for (const id of ['dm_8a_1', 'dm_6a_1']) users.find(u => u.id === id).parentId = 'dm_par';
  log.sort((a, b) => b.at - a.at);
  return { schools: [sch], users, progress, stalls, log: log.slice(0, 60) };
}
export const demoGrades = Object.keys(COURSES).map(Number);
