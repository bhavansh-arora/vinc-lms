// The 3D workshop at the top of the landing page: a round island with a garden, a catapult and a food
// stall, one for each form of work. landing.js loads it after the page is ready and keeps the still
// picture (assets/img/workshop.webp) on devices that cannot run it. Everything here is drawn in code.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, MeshStandardMaterial, HemisphereLight, DirectionalLight,
  Color, Vector2, Vector3, Matrix4, Quaternion, Euler, Raycaster, Shape, ExtrudeGeometry, SphereGeometry, CylinderGeometry,
  CapsuleGeometry, TorusGeometry, IcosahedronGeometry, BufferAttribute, PCFShadowMap, SRGBColorSpace,
  RoundedBoxGeometry, mergeGeometries,
} from '../vendor/three/three.min.js';

const PI = Math.PI, TAU = PI * 2;
export const START = -0.42; // the turn shown in the still picture
const RADIUS = 2.12;        // how far each station stands from the middle
const C = {
  cream: '#FFF3DC', wood: '#C98F52', dark: '#8F5D31', soil: '#5A3A23', rock: '#8A6A4C', rock2: '#6E523A',
  olive: '#7FA646', olive2: '#5B8A2E', leaf: '#4F9340', leaf2: '#78B548', rust: '#D2673F', rust2: '#B4472A', plum: '#A94C70', plum2: '#8C3557',
  amber: '#E39A2D', teal: '#2A8378', teal2: '#4FB3A5', red: '#D8432F', yellow: '#F4BE3D', white: '#FFFDF7', ink: '#2B1A10', steel: '#9FB0B8',
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p, a, b) => clamp((p - a) / (b - a));
const smooth = k => k * k * (3 - 2 * k);
const spring = k => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);
const wrap = a => a - TAU * Math.round(a / TAU);
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

/* ---------- Building blocks ----------
   Shapes that move together are merged into one mesh with the colour stored on each corner, so the whole
   scene is a few dozen draw calls. */
const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), P = new Vector3(), S = new Vector3(), K = new Color();
function part(parent, x = 0, y = 0, z = 0) {
  const g = new Group(); g.position.set(x, y, z); g.geo = []; parent?.add(g); return g;
}
function put(g, geo, color, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], s = 1) {
  const q = geo.index ? geo.toNonIndexed() : geo;
  q.deleteAttribute('uv');
  q.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Array.isArray(s) ? S.set(...s) : S.setScalar(s)));
  const n = q.attributes.position.count, a = new Float32Array(n * 3);
  K.set(color);
  for (let i = 0; i < n; i++) K.toArray(a, i * 3);
  q.setAttribute('color', new BufferAttribute(a, 3));
  g.geo.push(q);
}
const box = (w, h, d, r = .035) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const ball = (r, d = 14) => new SphereGeometry(r, d, Math.round(d * .7));
const rod = (a, b, h, n = 14) => new CylinderGeometry(a, b, h, n);
const pill = (r, h) => new CapsuleGeometry(r, h, 5, 12);
const slab = (shape, depth, bevel = .03) => new ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 18 });
const poly = pts => { const s = new Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
/** One third of the island's top, centred on the direction `a` (0 = towards the viewer). */
function wedge(a, r0, r1, gap) {
  const s = new Shape(), half = PI / 3, m = a - PI / 2, g0 = gap / r0, g1 = gap / r1;
  s.absarc(0, 0, r1, m - half + g1, m + half - g1, false);
  s.absarc(0, 0, r0, m + half - g0, m - half + g0, true);
  s.closePath();
  return s;
}
function gear(teeth, r) {
  const s = new Shape(), n = teeth * 4;
  for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = i % 4 < 2 ? r + .055 : r - .055; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  return s;
}
/** A small person. Arms turn at the shoulder. */
function person(parent, x, z, turn, { shirt, skin, hair, legs = '#4A5B78', hat, tie }) {
  const g = part(parent, x, 0, z); g.rotation.y = turn;
  put(g, pill(.06, .2), legs, [-.075, .16, 0]); put(g, pill(.06, .2), legs, [.075, .16, 0]);
  put(g, pill(.155, .2), shirt, [0, .5, 0], [0, 0, 0], [1, 1, .85]);
  const head = part(g, 0, .9, 0);
  put(head, ball(.2, 18), skin);
  put(head, new SphereGeometry(.214, 18, 10, 0, TAU, 0, 1.55), hair, [0, .012, -.018], [-.32, 0, 0]);
  for (const s of [-1, 1]) { put(head, ball(.026, 8), C.ink, [s * .072, .005, .186]); put(head, ball(.032, 8), '#E98A6C', [s * .125, -.06, .15], [0, 0, 0], [1, .7, .5]); }
  put(head, new TorusGeometry(.05, .011, 6, 10, PI), C.ink, [0, -.055, .186], [.25, 0, PI]);
  if (tie === 'buns') for (const s of [-1, 1]) { put(head, ball(.095, 12), hair, [s * .19, .13, -.05]); put(head, new TorusGeometry(.05, .02, 6, 12), C.amber, [s * .145, .09, -.045], [0, s * 1.1, 0]); }
  if (tie === 'tail') { put(head, pill(.06, .16), hair, [0, -.05, -.25], [.35, 0, 0]); put(head, ball(.05, 10), C.rust, [0, .07, -.22]); }
  if (hat === 'chef') { put(head, rod(.17, .155, .14), C.white, [0, .22, -.02]); for (let i = 0; i < 5; i++) put(head, ball(.1, 10), C.white, [Math.cos(i * TAU / 5) * .1, .32, Math.sin(i * TAU / 5) * .1 - .02]); }
  if (hat === 'straw') { put(head, rod(.33, .35, .035, 22), C.yellow, [0, .12, -.02], [-.12, 0, 0]); put(head, rod(.15, .2, .14, 18), C.yellow, [0, .19, -.03], [-.12, 0, 0]); put(head, rod(.2, .205, .04, 18), C.rust, [0, .15, -.025], [-.12, 0, 0]); }
  const arm = s => { const a = part(g, s * .17, .62, 0); put(a, pill(.045, .2), shirt, [0, -.1, 0]); put(a, ball(.055, 10), skin, [0, -.25, 0]); a.rotation.z = s * .3; return a; };
  return { g, head, left: arm(-1), right: arm(1) };
}

/* ---------- Station 1: the garden ---------- */
function garden(st) {
  const g = part(st);
  put(g, box(1.72, .14, 1.02), C.soil, [0, .12, .22]);
  for (const s of [-1, 1]) { put(g, box(1.86, .26, .1), C.wood, [0, .13, .22 + s * .53]); put(g, box(.1, .26, 1.14), C.wood, [s * .9, .13, .22]); }
  // Tree
  put(g, rod(.07, .11, .75), C.dark, [.98, .37, -.72]);
  for (const [x, y, z, r, c] of [[.98, 1.05, -.72, .42, C.leaf], [.72, .86, -.62, .28, C.leaf2], [1.22, .88, -.7, .27, C.olive2]]) put(g, new IcosahedronGeometry(r, 2), c, [x, y, z]);
  for (const [x, y, z] of [[.85, 1.0, -.33], [1.12, .82, -.44], [1.1, 1.22, -.42], [.62, .78, -.36]]) put(g, ball(.055, 10), C.red, [x, y, z]);
  // Sunflower
  const sun = part(st, -.95, 0, -.5);
  put(sun, rod(.03, .04, 1.25), C.leaf, [0, .62, 0]);
  for (const s of [-1, 1]) put(sun, ball(.16, 12), C.leaf2, [s * .15, .5 + s * .1, 0], [0, 0, s * .5], [1, .3, .55]);
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; put(sun, ball(.12, 10), C.yellow, [Math.cos(a) * .24, 1.3 + Math.sin(a) * .24, .05], [0, 0, a], [1, .5, .25]); }
  put(sun, ball(.17, 16), C.soil, [0, 1.3, .06], [0, 0, 0], [1, 1, .45]);
  // Six plants
  const plants = [];
  for (let i = 0; i < 6; i++) {
    const p = part(st, -.58 + (i % 3) * .58, .19, i < 3 ? 0 : .46), kind = [0, 1, 2, 2, 0, 1][i];
    if (kind === 0) { // tomato
      put(p, rod(.022, .03, .5, 8), C.leaf, [0, .25, 0]);
      for (let k = 0; k < 5; k++) { const a = k * 2.4; put(p, ball(.12, 10), k % 2 ? C.leaf : C.leaf2, [Math.cos(a) * .1, .2 + k * .08, Math.sin(a) * .1], [0, -a, .4], [1, .42, .65]); }
      for (const [x, y, z] of [[.1, .26, .1], [-.1, .36, .09], [.02, .17, .13]]) put(p, ball(.06, 12), C.red, [x, y, z]);
    } else if (kind === 1) { // cabbage
      put(p, ball(.14, 14), '#A9CF6B', [0, .12, 0]);
      for (let k = 0; k < 6; k++) { const a = k * TAU / 6; put(p, ball(.13, 10), k % 2 ? C.leaf2 : C.olive, [Math.cos(a) * .13, .09, Math.sin(a) * .13], [0, -a, .9], [1, .28, .9]); }
    } else { // carrot
      put(p, rod(.075, .06, .1, 12), '#EE8130', [0, .02, 0]);
      for (let k = 0; k < 6; k++) { const a = k * TAU / 6; put(p, ball(.13, 8), k % 2 ? C.leaf : C.leaf2, [Math.cos(a) * .06, .19, Math.sin(a) * .06], [0, -a, 1.2], [1, .25, .35]); }
    }
    plants.push(p);
  }
  // Watering can and its drops
  const can = part(st);
  put(can, rod(.15, .17, .27, 18), C.teal); put(can, rod(.155, .155, .03, 18), C.teal2, [0, .14, 0]);
  put(can, rod(.028, .04, .38, 10), C.teal, [-.27, .05, 0], [0, 0, .95]); put(can, rod(.075, .035, .06, 12), C.teal2, [-.43, .17, 0], [0, 0, .95]);
  put(can, new TorusGeometry(.13, .024, 8, 16, PI), C.teal2, [.15, .02, 0], [0, 0, -PI / 2]);
  const kid = person(st, 1.2, .5, -.7, { shirt: C.amber, skin: '#B67A4E', hair: '#33211A', hat: 'straw' });
  // Bee
  const bee = part(st);
  put(bee, ball(.075, 12), C.yellow, [0, 0, 0], [0, 0, 0], [1.3, 1, 1]); put(bee, rod(.073, .073, .025, 12), C.ink, [.005, 0, 0], [0, 0, PI / 2]); put(bee, ball(.045, 10), C.ink, [.095, .01, 0]);
  const wings = part(bee, 0, .06, 0);
  for (const s of [-1, 1]) put(wings, ball(.06, 10), C.white, [0, .03, s * .06], [s * .7, 0, 0], [.8, .25, 1.1]);
  const drops = new InstancedMesh(ball(.022, 8), new MeshStandardMaterial({ color: '#5BB8E8', roughness: .3 }), 26);
  drops.frustumCulled = false; st.add(drops);
  const spout = new Vector3();
  return {
    length: 5,
    idle(t) {
      sun.rotation.z = Math.sin(t * 1.1) * .05;
      const a = t * .9; bee.position.set(-.35 + Math.cos(a) * .85, 1.25 + Math.sin(t * 2.3) * .12, .2 + Math.sin(a) * .5); bee.rotation.y = -a - PI / 2;
      wings.scale.y = .6 + Math.abs(Math.sin(t * 38)) * .8;
      kid.head.rotation.z = Math.sin(t * 1.4) * .06;
    },
    act(p, t) {
      const on = p > 0 && p < 1, lift = smooth(span(p, 0, .13)) * (1 - smooth(span(p, .84, 1))), sweep = span(p, .16, .62);
      can.position.set(.72 + (-.1 - sweep * 1.18) * lift, .17 + 1.0 * lift, 1.02 - .78 * lift);
      can.rotation.z = .75 * smooth(span(p, .12, .2)) * (1 - smooth(span(p, .62, .72)));
      kid.left.rotation.z = -.3 - 1.9 * lift; kid.right.rotation.z = .3 + .5 * lift;
      plants.forEach((o, i) => {
        const at = .24 + (2 - i % 3) * .13;
        const k = on ? (p < .12 ? 1 - .72 * smooth(p / .12) : .28 + .72 * spring(span(p, at, at + .24))) : 1;
        o.scale.setScalar(k); o.rotation.z = Math.sin(t * 1.6 + i) * .035;
      });
      const pour = on && p > .17 && p < .68;
      drops.visible = pour;
      if (!pour) return;
      can.updateMatrix(); spout.set(-.46, .19, 0).applyMatrix4(can.matrix);
      for (let i = 0; i < drops.count; i++) {
        const f = (t * 1.7 + i / drops.count) % 1, spread = i * 2.4;
        const y = spout.y - f * f * .95, live = y > .2 && !(p < .2 && f > .5) ? 1 : 0;
        drops.setMatrixAt(i, M.makeScale(live, live * 1.5, live).setPosition(spout.x - f * .14 + Math.cos(spread) * .07 * f, y, spout.z + Math.sin(spread) * .1 * f));
      }
      drops.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ---------- Station 2: machines ---------- */
function machines(st) {
  const g = part(st), X = -.38, Y = .66, Z = .28;
  for (const s of [-1, 1]) {
    put(g, box(1.3, .11, .1), C.wood, [X, .2, Z + s * .24]);
    put(g, box(.1, .62, .09), C.wood, [X - .02, .48, Z + s * .24]);
    put(g, box(.09, .56, .07), C.dark, [X + .22, .42, Z + s * .24], [0, 0, .72]);
    for (const x of [-.5, .5]) { put(g, rod(.16, .16, .08, 22), C.dark, [X + x, .17, Z + s * .34], [PI / 2, 0, 0]); put(g, rod(.05, .05, .1, 12), C.amber, [X + x, .17, Z + s * .35], [PI / 2, 0, 0]); }
  }
  put(g, box(.1, .1, .5), C.dark, [X - .6, .2, Z]); put(g, box(.1, .1, .5), C.dark, [X + .6, .2, Z]);
  put(g, rod(.04, .04, .62, 12), C.steel, [X, Y, Z], [PI / 2, 0, 0]);
  // Throwing arm: the cup is on the long side
  const arm = part(st, X, Y, Z);
  put(arm, box(1.12, .085, .1), C.rust, [-.26, 0, 0]); put(arm, box(.24, .26, .26, .05), C.rock2, [.32, -.07, 0]);
  put(arm, new SphereGeometry(.13, 14, 8, 0, TAU, PI / 2, PI / 2), C.rust2, [-.78, .13, 0]);
  const shot = part(st); put(shot, ball(.1, 16), C.yellow); put(shot, new TorusGeometry(.099, .012, 6, 20), C.rust, [0, 0, 0], [.4, .5, 0]);
  // Basket
  const B = [1.12, 0, .42], basket = part(st, ...B);
  put(basket, rod(.24, .17, .3, 18), C.wood, [0, .15, 0]); put(basket, new TorusGeometry(.24, .03, 8, 22), C.dark, [0, .3, 0], [PI / 2, 0, 0]); put(basket, rod(.21, .21, .02, 18), C.soil, [0, .295, 0]);
  // Gear board
  for (const x of [-.62, .5]) put(g, box(.09, 1.5, .09), C.dark, [x, .75, -.86]);
  put(g, box(1.42, .86, .07, .05), C.cream, [-.06, 1.12, -.82]);
  const g1 = part(st, -.3, 1.12, -.76), g2 = part(st, .31, 1.12, -.76);
  put(g1, slab(gear(12, .3), .08, .012), C.amber); put(g1, rod(.09, .09, .14, 16), C.dark, [0, 0, .05], [PI / 2, 0, 0]);
  put(g2, slab(gear(12, .3), .08, .012), C.teal); put(g2, rod(.09, .09, .14, 16), C.dark, [0, 0, .05], [PI / 2, 0, 0]);
  for (const [o, c] of [[g1, C.dark], [g2, C.ink]]) for (let i = 0; i < 4; i++) { const a = i * TAU / 4; put(o, rod(.038, .038, .03, 10), c, [Math.cos(a) * .185, Math.sin(a) * .185, .085], [PI / 2, 0, 0]); }
  // Toolbox and a crate
  put(g, box(.42, .2, .24), C.red, [-1.22, .1, -.5], [0, .4, 0]); put(g, new TorusGeometry(.09, .018, 6, 14, PI), C.steel, [-1.22, .2, -.5], [0, .4, 0]);
  put(g, box(.34, .34, .34), C.wood, [1.02, .17, -.62], [0, -.3, 0]); put(g, box(.24, .24, .24), C.dark, [1.06, .46, -.6], [0, .25, 0]);
  const kid = person(st, -1.28, .82, .55, { shirt: C.teal2, skin: '#9C6744', hair: '#241712', legs: '#6B4A7A', tie: 'buns' });
  const cup = new Vector3(), from = new Vector3(), REST = .5, FIRE = -1.15;
  let turn = 0;
  return {
    length: 3.8,
    idle(t, dt, p) { turn += dt * (p > 0 && p < 1 ? 2.6 : .7); g1.rotation.z = turn; g2.rotation.z = -turn + TAU / 24; kid.head.rotation.y = Math.sin(t * .9) * .2; },
    act(p) {
      const pull = smooth(span(p, .02, .2)) * .16, go = span(p, .24, .31), back = smooth(span(p, .7, .9));
      const swing = go < 1 ? go * go : 1 - .12 * Math.sin(span(p, .31, .45) * PI * 3) * (1 - span(p, .31, .45));
      arm.rotation.z = p > 0 && p < 1 ? REST + pull + (FIRE - REST - pull) * swing * (1 - back) - pull * back : REST;
      const at = (r, v) => v.set(X - .78 * Math.cos(r) - .17 * Math.sin(r), Y - .78 * Math.sin(r) + .17 * Math.cos(r), Z);
      at(arm.rotation.z, cup); at(FIRE, from);
      const f = span(p, .3, .56);
      if (p <= .3 || p >= .9) { shot.position.copy(cup); shot.scale.setScalar(p >= .9 ? spring(span(p, .9, 1)) : 1); }
      else {
        shot.position.set(from.x + (B[0] - from.x) * f, from.y + (.36 - from.y) * f + 4 * .82 * f * (1 - f), from.z + (B[2] - from.z) * f);
        shot.scale.setScalar(1 - span(p, .8, .88)); shot.rotation.z = -f * 9;
      }
      const hit = span(p, .55, .66); basket.scale.set(1 + .12 * Math.sin(hit * PI), 1 - .16 * Math.sin(hit * PI), 1 + .12 * Math.sin(hit * PI));
      const joy = span(p, .57, .86), up = joy > 0 && joy < 1 ? Math.abs(Math.sin(joy * PI * 2)) : 0, arms = smooth(span(p, .55, .6)) * (1 - smooth(span(p, .86, .96)));
      kid.g.position.y = up * .26; kid.left.rotation.z = -.3 - 2.3 * arms; kid.right.rotation.z = .3 + 2.3 * arms;
    },
  };
}

/* ---------- Station 3: a food stall, for human services ---------- */
function stall(st) {
  const g = part(st);
  put(g, box(1.9, .62, .5, .05), C.wood, [0, .31, .28]); put(g, box(2.04, .09, .64), C.cream, [0, .66, .28]);
  for (let i = 0; i < 5; i++) put(g, box(.3, .44, .04), i % 2 ? C.plum : C.cream, [-.72 + i * .36, .31, .53]);
  for (const x of [-.92, .92]) { put(g, rod(.04, .04, 2.0, 10), C.dark, [x, 1.0, .42]); put(g, rod(.04, .04, 2.3, 10), C.dark, [x, 1.15, -.66]); }
  const n = 7, w = 2.16 / n;
  for (let i = 0; i < n; i++) {
    const x = -1.08 + w * (i + .5), c = i % 2 ? C.cream : C.plum;
    put(g, box(w, .05, 1.36, .02), c, [x, 2.16, -.08], [.27, 0, 0]);
    put(g, rod(w / 2, w / 2, .045, 18), c, [x, 1.96, .585], [PI / 2, 0, 0]);
  }
  // On the counter: a pot, bowls and fruit
  put(g, rod(.2, .17, .22, 20), C.steel, [-.52, .82, .3]); put(g, new TorusGeometry(.2, .022, 8, 22), '#7D8E96', [-.52, .93, .3], [PI / 2, 0, 0]); put(g, rod(.18, .18, .02, 18), C.amber, [-.52, .92, .3]);
  for (let i = 0; i < 3; i++) put(g, rod(.14, .08, .07, 18), [C.teal, C.white, C.rust][i], [.68, .74 + i * .055, .36]);
  put(g, rod(.24, .16, .08, 20), C.dark, [.22, .75, .4]);
  for (const [x, y, z, c] of [[.12, .83, .42, C.yellow], [.3, .83, .44, C.red], [.22, .83, .3, C.leaf2], [.21, .93, .39, '#F08A2C']]) put(g, ball(.085, 14), c, [x, y, z]);
  // Heart sign on the roof
  const heart = new Shape(); heart.moveTo(0, -.17); heart.bezierCurveTo(-.34, .06, -.17, .27, 0, .1); heart.bezierCurveTo(.17, .27, .34, .06, 0, -.17);
  const sign = part(st, 0, 2.5, .1); put(sign, slab(heart, .06, .025), C.red, [0, 0, -.03]); put(g, rod(.02, .02, .3, 8), C.dark, [0, 2.3, .1]);
  const cook = person(st, .02, -.2, 0, { shirt: C.white, skin: '#A56A42', hair: '#2A1A14', hat: 'chef' }); cook.g.position.y = .22;
  put(g, box(.6, .22, .4), C.dark, [0, .11, -.24]);
  const kid = person(st, -1.02, .95, 2.5, { shirt: C.yellow, skin: '#C58C5E', hair: '#2F1D16', legs: C.teal, tie: 'tail' });
  const bowl = part(st); put(bowl, rod(.13, .07, .08, 18), C.teal2); put(bowl, ball(.105, 14), C.amber, [0, .03, 0], [0, 0, 0], [1, .4, 1]);
  const puffs = Array.from({ length: 5 }, () => { const m = new Mesh(ball(.07, 10), new MeshStandardMaterial({ color: '#FFFFFF', roughness: 1, transparent: true, opacity: .75 })); st.add(m); return m; });
  return {
    length: 4,
    idle(t, dt, p) {
      const busy = p > 0 && p < 1 ? 1.5 : 1;
      puffs.forEach((m, i) => { const f = (t * .32 + i / 5) % 1; m.position.set(-.52 + Math.sin(f * 7 + i) * .06, .98 + f * .55, .3); m.scale.setScalar(Math.sin(f * PI) * busy); });
      sign.rotation.y = Math.sin(t * .8) * .5; kid.head.rotation.z = Math.sin(t * 1.3) * .07;
    },
    act(p, t) {
      const on = p > 0 && p < 1, wave = on ? smooth(span(p, .02, .1)) * (1 - smooth(span(p, .3, .4))) : 0, serve = on ? smooth(span(p, .4, .62)) : 0, gone = on ? span(p, .88, 1) : 1;
      cook.right.rotation.z = .3 + wave * (2.2 + Math.sin(t * 11) * .3); cook.head.rotation.z = wave * Math.sin(t * 5) * .1;
      cook.left.rotation.x = -1.2 * serve * (1 - gone);
      bowl.visible = on && p > .38; bowl.position.set(-.2 - .62 * serve, .76 + Math.sin(serve * PI) * .34 - serve * .02, .3 + .22 * serve); bowl.scale.setScalar(spring(span(p, .38, .46)) * (1 - gone));
      const joy = on ? smooth(span(p, .6, .66)) * (1 - smooth(span(p, .86, .96))) : 0;
      kid.left.rotation.z = -.3 - 2.2 * joy; kid.right.rotation.z = .3 + 2.2 * joy; kid.g.position.y = joy * Math.abs(Math.sin(t * 7)) * .13;
    },
  };
}

/* ---------- The island ---------- */
const TOPS = [['#9CBD66', garden], ['#E0A57F', machines], ['#CF93A8', stall]];
function build(scene) {
  const world = new Group(); scene.add(world);
  const base = part(world);
  put(base, rod(3.42, 3.3, .22, 64), C.wood, [0, -.27, 0]);
  const rock = new CylinderGeometry(3.3, 1.75, 1.5, 22, 4).toNonIndexed(), v = rock.attributes.position;
  for (let i = 0; i < v.count; i++) { // the same nudge for the same corner, so the faces stay joined
    const x = v.getX(i), y = v.getY(i), z = v.getZ(i); if (y > .7) continue;
    const n = Math.sin(x * 12.9 + y * 7.3 + z * 4.1), k = 1 + .07 * n; v.setXYZ(i, x * k, y + .08 * Math.sin(z * 9 + x * 5), z * k);
  }
  rock.computeVertexNormals();
  put(base, rock, C.rock, [0, -1.12, 0]);
  put(base, rod(.78, .84, .3, 40), C.cream, [0, -.03, 0]); put(base, rod(.2, .3, 1.1, 28), C.cream, [0, .6, 0]); put(base, rod(.44, .3, .16, 32), C.dark, [0, 1.18, 0]);
  // The VINC Lab mark, from the logo's own outline; it always faces the viewer
  const at = pts => poly(pts.map(([x, y]) => [(x - 70) / 68, (116 - y) / 68]));
  const mark = part(world, 0, 1.26, 0);
  put(mark, slab(at([[4, 24], [40, 24], [84, 116], [56, 116]]), .2, .025), C.amber, [0, 0, -.1]);
  put(mark, slab(at([[62, 116], [80, 116], [140, 4], [122, 4]]), .2, .025), '#D98A1C', [0, 0, -.1]);
  put(mark, slab(at([[57, 52], [92, 52], [73.5, 88]]), .15, .01), C.teal, [0, 0, -.075]);
  const bubbles = [0, 1, 2].map(i => { const b = part(mark); put(b, ball(.05 - i * .009, 12), C.teal2); return b; });
  const stations = TOPS.map(([color, make], i) => {
    const a = i * TAU / 3, lift = new Group(); world.add(lift);
    const top = part(lift); put(top, slab(wedge(a, .98, 3.24, .045), .14, .035), color, [0, -.16, 0], [-PI / 2, 0, 0]);
    const st = new Group(); st.position.set(Math.sin(a) * RADIUS, .02, Math.cos(a) * RADIUS); st.rotation.y = a; lift.add(st);
    const hit = new Mesh(new CylinderGeometry(1.45, 1.5, 2.1, 10), new MeshStandardMaterial()); hit.position.y = 1; hit.visible = false; hit.userData.i = i; st.add(hit);
    return { ...make(st), a, lift, st, hit, p: 1, up: 0 };
  });
  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0 }), groups = [];
  world.traverse(o => { if (o.geo?.length) groups.push(o); });
  for (const o of groups) { const m = new Mesh(mergeGeometries(o.geo), mat); m.castShadow = m.receiveShadow = true; o.geo = null; o.add(m); }
  return { world, mark, bubbles, stations };
}

/** Starts the scene in `canvas`. onFront(i) when a station comes to the front, onTap(i) when one is tapped,
    onDrag() when it is first turned by hand, onStop() when the device is too slow or drops the 3D context. */
export function startWorkshop(canvas, { box: el, onFront, onTap, onDrag, onStop, light = false, still = false }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !still });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  let dpr = Math.min(light ? 1.6 : 2, devicePixelRatio || 1);
  const scene = new Scene(), camera = new PerspectiveCamera(24, 1, 5, 40);
  scene.add(new HemisphereLight('#FFF8EC', '#C9A27E', 1.75));
  const sun = new DirectionalLight('#FFF1D8', 2.15); sun.position.set(-4.5, 8.5, 6); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(light ? 1024 : 2048); sun.shadow.radius = 3; sun.shadow.normalBias = .03; sun.shadow.bias = -.0004;
  Object.assign(sun.shadow.camera, { left: -4.4, right: 4.4, top: 4.4, bottom: -4.4, near: 2, far: 20 });
  const rim = new DirectionalLight('#FFD9B0', .8); rim.position.set(5, 3, -5);
  scene.add(sun, rim);
  const { world, mark, bubbles, stations } = build(scene);

  let rot = START, vel = 0, target = null, holdUntil = 0, time = 0, picked = -1, front = -1, over = -1, lastPlay = 0;
  let hover = false, focus = false, drag = null, tx = 0, ty = 0, cx = 0, cy = 0;
  const ray = new Raycaster(), pt = new Vector2();
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const play = i => { const s = stations[i]; if (s.p >= 1) { s.p = 0; lastPlay = time; } };
  function step(dt) {
    time += dt;
    if (drag?.on) { /* the pointer sets the turn */ }
    else if (target !== null) {
      rot = damp(rot, target, 4.2, dt); vel = 0;
      if (time > holdUntil && !hover && !focus) target = null;
    } else {
      vel = damp(vel, hover || focus ? 0 : -.17, Math.abs(vel) > .5 ? 1.6 : 2.6, dt); rot += vel * dt;
    }
    // Whichever station comes to the front does its bit; it repeats now and then while it stays there.
    const f = stations.findIndex(s => Math.abs(wrap(s.a + rot)) < .5);
    if (f >= 0 && (f !== front || time - lastPlay > 9)) play(f);
    if (f !== front) { front = f; onFront?.(f); }
    cx = damp(cx, tx, 4, dt); cy = damp(cy, ty, 4, dt);
    pose(dt);
  }
  function pose(dt) {
    world.rotation.y = rot; world.position.y = Math.sin(time * .9) * .05;
    mark.rotation.y = -rot + Math.sin(time * .7) * .16;
    bubbles.forEach((b, i) => { const k = (time * .38 + i / 3) % 1; b.position.set(.05 + (i - 1) * .11 + Math.sin(k * 6 + i) * .03, .95 + k * .62, 0); b.scale.setScalar(Math.sin(k * PI)); });
    for (const [i, s] of stations.entries()) {
      if (s.p < 1) s.p = Math.min(1, s.p + dt / s.length);
      s.idle(time, dt, s.p); s.act(s.p, time);
      s.up = damp(s.up, i === picked ? .16 : i === over ? .07 : 0, 9, dt); s.lift.position.y = s.up;
    }
    const az = cx * .1, elv = .5 - cy * .07, d = 16.9;
    camera.position.set(Math.sin(az) * Math.cos(elv) * d, Math.sin(elv) * d + .5, Math.cos(az) * Math.cos(elv) * d); camera.lookAt(0, .5, 0);
  }
  const render = () => renderer.render(scene, camera);

  /* Loop: only while on screen. A device that cannot keep up gets a simpler picture, then the still one. */
  let raf = 0, last = 0, visible = true, running = true, slow = 0, n = 0, sum = 0;
  function frame(t) {
    raf = 0; if (!running) return;
    const gap = t - (last || t), dt = Math.min(.05, gap / 1000); last = t;
    if (gap > 0 && gap < 500 && ++n > 20) sum += gap;
    if (n === 50) {
      const avg = sum / 30; n = sum = 0;
      if (avg > (slow ? 50 : 38)) {
        if (slow++) { stop(); onStop?.(); return; }
        dpr = 1; renderer.shadowMap.autoUpdate = false; sun.castShadow = false; size();
      }
    }
    step(dt); render();
    if (visible) raf = requestAnimationFrame(frame);
  }
  const go = () => { if (running && visible && !raf) { last = 0; raf = requestAnimationFrame(frame); } };

  /* Turning it by hand. Up and down still scrolls the page. */
  const pos = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, r.width]; };
  function at(e) {
    const [x, y] = pos(e); ray.setFromCamera(pt.set(x * 2 - 1, 1 - y * 2), camera);
    return ray.intersectObjects(stations.map(s => s.hit))[0]?.object.userData.i ?? -1;
  }
  const ctl = new AbortController(), on = (o, type, fn) => o.addEventListener(type, fn, { signal: ctl.signal });
  function stop() { running = false; cancelAnimationFrame(raf); raf = 0; ctl.abort(); io?.disconnect(); ro?.disconnect(); el.style.cursor = ''; renderer.dispose(); renderer.forceContextLoss(); }
  let io, ro;
  if (!still) {
    on(el, 'pointerdown', e => { if (e.button || e.target.closest('button, a')) return; drag = { id: e.pointerId, x: e.clientX, r: rot, on: false, px: e.clientX, pt: e.timeStamp }; });
    on(window, 'pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.on && Math.abs(dx) > 6) { drag.on = true; drag.x = e.clientX; target = null; el.classList.add('dragging'); onDrag?.(); return; }
      if (!drag.on) return;
      const to = drag.r + (e.clientX - drag.x) * 5.2 / el.clientWidth, dt = Math.max(8, e.timeStamp - drag.pt) / 1000;
      vel = clamp(damp(vel, (e.clientX - drag.px) * 5.2 / el.clientWidth / dt, 14, dt), -7, 7); rot = to; drag.px = e.clientX; drag.pt = e.timeStamp;
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const was = drag; drag = null; el.classList.remove('dragging');
      if (was.on) { if (e.timeStamp - was.pt > 90) vel = 0; return; }
      if (e.type === 'pointerup') { const i = at(e); if (i >= 0) onTap?.(i); }
    };
    on(window, 'pointerup', end); on(window, 'pointercancel', end);
    on(el, 'pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const [x, y] = pos(e); tx = (x - .5) * 2; ty = (y - .5) * 2; over = drag ? -1 : at(e); el.style.cursor = drag?.on ? 'grabbing' : over >= 0 ? 'pointer' : 'grab';
    });
    on(el, 'pointerenter', e => { hover = e.pointerType === 'mouse'; }); on(el, 'pointerleave', () => { hover = false; tx = ty = 0; over = -1; });
    on(el, 'focusin', e => { focus = e.target.matches(':focus-visible'); }); on(el, 'focusout', () => { focus = false; });
    on(canvas, 'webglcontextlost', () => { stop(); onStop?.(); });
    io = new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; if (visible) go(); }); io.observe(canvas);
    ro = new ResizeObserver(() => { size(); if (running) render(); }); ro.observe(canvas);
  }
  size(); pose(0); render(); if (!still) go();
  return {
    /** Turn a station to the front, raise it and let it play. */
    pick(i) { picked = i; target = rot + wrap(-stations[i].a - rot); vel = 0; holdUntil = time + 12; stations[i].p = 1; play(i); },
    stop,
    /** For tests and for making the still picture: move on by hand. */
    step(dt) { step(dt); render(); },
    show(r, plays = {}) { rot = r; vel = 0; for (const i in plays) stations[i].p = plays[i]; pose(0); render(); },
    get info() { return { rot, front, picked, running, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }; },
  };
}
