// All launchers, vehicles, missiles and aircraft. Units are metres, front of vehicle = +Z.
import * as THREE from 'three';
import { Builder, milMaterial, initShared, LOD } from './kit.js';
const PI = Math.PI, sin = Math.sin, cos = Math.cos;

export const CAMO = {
  a: { a: 0xbfa878, b: 0x8d7348, c: 0x5d5b3b },            // Averra: coastal sand
  b: { a: 0x5a6440, b: 0x3b452c, c: 0x24281f },            // Karsun: forest
};
const mats = {};
export function mat(side, burn = 0) { const k = side + burn; return mats[k] || (mats[k] = milMaterial({ ...CAMO[side], burn })); }

const geoCache = new Map();
function cached(key, fn) { let g = geoCache.get(key); if (!g) { g = fn(); geoCache.set(key, g); } return g; }
// every shape remembers how to make a lighter copy of itself for when it is far away
const loQ = []; const build = (key, fn, o) => cached(key, () => { const b = new Builder(); fn(b); const g = b.finish(o); g.userData.mk = () => { LOD.lo = 1; try { const c = new Builder(); fn(c); return c.finish(o); } finally { LOD.lo = 0; } }; loQ.push(g); return g; });
export function lodStep(ms) { const t = performance.now(); while (loQ.length && performance.now() - t < ms) { const g = loQ.pop(); g.userData.lo = g.userData.mk(); g.userData.mk = null; } return loQ.length; }
function mesh(g, m) { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; return x; }

// ---------- wheels ----------
function wheelGeo(R = .62, W = .42) {
  return build('wheel' + R + W, b => {
    const h = W / 2; if (LOD.lo) { b.use('rubber').lathe([[R * .6, -h], [R, -h * .9], [R, h * .9], [R * .6, h]], 24, 0, 0, 0, 0, 0, -PI / 2); b.use('paintD').lathe([[R * .6, h * .8], [R * .3, h * .3], [0, h * .5]], 18, 0, 0, 0, 0, 0, -PI / 2); b.use('dark').lathe([[0, -h * .4], [R * .6, -h * .8]], 14, 0, 0, 0, 0, 0, -PI / 2); return; }
    b.use('rubber').lathe([[R * .56, -h * .82], [R * .8, -h], [R * .93, -h * .86], [R * .955, -h * .5], [R * .955, h * .5], [R * .93, h * .86], [R * .8, h], [R * .56, h * .82]], 22, 0, 0, 0, 0, 0, -PI / 2);
    const n = 20; for (let i = 0; i < n; i++) { const a = i / n * PI * 2; for (const s of [-1, 1]) { const a2 = a + (s > 0 ? PI / n : 0); b.push(s * h * .5, sin(a2) * R * .965, cos(a2) * R * .965, -a2, 0, 0); b.box(h * .92, R * .16, R * .1, 0, 0, 0, 0); b.pop(); } }
    b.use('paintD'); b.lathe([[R * .585, h * .7], [R * .575, h * .86], [R * .5, h * .74], [R * .43, h * .12], [R * .25, h * .3], [R * .2, h * .5], [0, h * .5]], 20, 0, 0, 0, 0, 0, -PI / 2);
    b.use('dark').lathe([[0, -h * .3], [R * .3, -h * .3], [R * .5, -h * .66], [R * .585, -h * .78]], 16, 0, 0, 0, 0, 0, -PI / 2);
    b.use('steel'); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.cyl(R * .036, .05, h * .22, sin(a) * R * .34, cos(a) * R * .34, 'x', 6); } b.use('dark'); for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * PI * 2; b.cyl(R * .05, .012, h * .46, sin(a) * R * .135, cos(a) * R * .135, 'x', 6); }
    b.use('gun').cyl(R * .085, .08, h * .54, 0, 0, 'x', 10);
  });
}
function addWheels(root, m, list, R, W, geo) { // list of [x,z]
  const im = new THREE.InstancedMesh(geo || wheelGeo(R, W), m, list.length); im.castShadow = true; im.receiveShadow = true; im.userData.list = list; im.userData.R = R; im.name = 'wheels';
  setWheels(im, 0); im.frustumCulled = false; root.add(im); return im;
}
const _mt = new THREE.Matrix4(), _qt = new THREE.Quaternion(), _eu = new THREE.Euler(), _v = new THREE.Vector3(), _o = new THREE.Vector3(1, 1, 1);
export function setWheels(im, dist) {
  const L = im.userData.list, R = im.userData.R;
  for (let i = 0; i < L.length; i++) { const s = L[i][0] < 0 ? PI : 0; _eu.set(s ? -dist / R + i : dist / R + i, s, 0, 'YXZ'); im.setMatrixAt(i, _mt.compose(_v.set(L[i][0], im.userData.y ?? R, L[i][1]), _qt.setFromEuler(_eu), _o)); }
  im.instanceMatrix.needsUpdate = true;
}

// ---------- shared truck parts ----------
function chassis(b, z0, z1, w, y, axles, R) {
  const L = z1 - z0, zc = (z0 + z1) / 2;
  b.use('dark'); for (const s of [-1, 1]) { b.box(.12, .3, L, s * .46, y, zc, .02); b.box(.2, .04, L, s * .46, y + .15, zc, .01); b.box(.2, .04, L, s * .46, y - .15, zc, .01); }
  for (let z = z0 + .3; z < z1; z += 1.05) b.box(.9, .16, .12, 0, y, z, .01);
  for (const z of axles) {
    b.use('dark').cyl(.11, w * .9, 0, R, z, 'x', 8); b.lathe([[0, -.28], [.17, -.24], [.28, -.06], [.28, .06], [.17, .24], [0, .28]], 10, 0, R, z, 0, 0, PI / 2);
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) b.box(.09, .035, 1.2 - i * .22, s * .56, y - .17 - i * .04, z, .005); b.rod([s * .56, y - .3, z], [s * .56, R, z], .05); b.cyl(.2, .1, s * w * .36, R, z, 'x', 10); }
  }
  b.use('gun'); b.cyl(.06, L * .8, .0, R + .06, zc, 'z', 8);
}
function fenders(b, w, R, axles, W, y0 = R - .07) { // arched mudguards
  b.use('paintD'); for (const s of [-1, 1]) for (const z of axles) {
    const n = 6, x = s * (w / 2 - W / 2), Q = R * 1.18; for (let i = 0; i < n; i++) { const a = PI * .12 + PI * .76 * (i / n), a2 = PI * .12 + PI * .76 * ((i + 1) / n), p = [cos(a) * Q, sin(a) * Q], q = [cos(a2) * Q, sin(a2) * Q], l = Math.hypot(q[0] - p[0], q[1] - p[1]); b.box(W + .12, .03, l + .02, x, y0 + (p[1] + q[1]) / 2, z + (p[0] + q[0]) / 2, .008, -Math.atan2(q[1] - p[1], q[0] - p[0]), 0, 0); }
    b.use('rubber').box(W + .06, .34, .02, x, y0 + .02, z - Q * .98, .004, .08); b.use('paintD');
  }
}
const WELL = 1.13;
function arch(b, w, R, z, bot = .95) { const r = R * WELL, t0 = Math.asin(Math.max(-.9, Math.min(.9, (bot - R) / r))), pf = [[r - .01, -.03], [r + .075, -.03], [r + .075, .03], [r - .01, .03], [r - .01, -.03]]; b.use('dark'); for (const s of [-1, 1]) { b.push(0, R, z, -t0); b.lathe(pf, 16, s * w / 2, 0, 0, 0, 0, PI / 2, 0, PI - 2 * t0); b.pop(); } }
// lower edge of a cab with a real wheel cut-out: from z0 (rear) to z1 (front) at height bot
function wellPts(z0, z1, bot, R, zc) { const r = R * WELL, t0 = Math.asin((bot - R) / r), P = [[z0, bot]]; for (let i = 0; i <= 10; i++) { const a = PI - t0 - (PI - 2 * t0) * i / 10; P.push([zc + cos(a) * r, R + sin(a) * r]); } P.push([z1, bot]); return P; }
function tank(b, x, y, z, r, l) { b.use('paintD').cyl(r, l, x, y, z, 'z', 16, r, .05); b.use('dark'); for (const o of [-.3, .3]) b.pipe(r + .012, .06, .02, x, y, z + o * l, 'z', 16); b.use('steel').cyl(.06, .05, x * 1.05, y + r, z + l * .25, 'y', 8); }
function headlight(b, x, y, z, r = .1, ry = 0) { b.push(x, y, z, 0, ry, 0); b.use('dark').cyl(r * 1.25, .1, 0, 0, -.03, 'z', 14); b.use('lamp').cyl(r, .05, 0, 0, .02, 'z', 14); b.pop(); }
function mirrorArm(b, x, y, z, s) { b.use('dark'); b.rod([x, y + .5, z], [x + s * .3, y + .42, z + .12], .015); b.rod([x, y - .02, z], [x + s * .3, y + .02, z + .12], .015); b.rod([x + s * .3, y - .06, z + .12], [x + s * .3, y + .5, z + .12], .015); b.box(.2, .38, .06, x + s * .36, y + .24, z + .12, .02); b.use('glass').box(.16, .32, .01, x + s * .36, y + .24, z + .085, .002); }
function antenna(b, x, y, z, h = 2.4, t = .12) { b.use('dark').cyl(.05, .16, x, y + .08, z, 'y', 8); b.use('gun').rod([x, y + .1, z], [x + t * .3, y + h * .6, z - t], .012, 4); b.rod([x + t * .3, y + h * .6, z - t], [x + t, y + h, z - t * 2.4], .007, 4); }
function toolbox(b, x, y, z, w, h, d, s) { b.use('paint').box(w, h, d, x, y, z, .025); const X = x + s * (w / 2 + .004); b.decal('panel', d * .92, h * .9, X, y, z, 0, s * PI / 2, 0); b.use('steel').box(.03, .05, .12, X, y + h * .12, z, .008); }
function jack(b, x, z, y, foot = .02) { b.use('paintD').box(.2, y * .55, .2, x, y * .75, z, .02); b.use('chrome').cyl(.06, y * .5, x, y * .28, z, 'y', 10); b.use('dark').cyl(.22, .06, x, foot + .03, z, 'y', 12); b.box(.12, .1, .12, x, foot + .1, z, .02); }
function ladder(b, x, y0, y1, z, w = .36, ry = 0) { b.push(x, 0, z, 0, ry, 0).use('dark'); for (const s of [-1, 1]) b.rod([s * w / 2, y0, 0], [s * w / 2, y1, 0], .018); for (let y = y0 + .12; y < y1; y += .26) b.rod([-w / 2, y, 0], [w / 2, y, 0], .014); b.pop(); }
function rail(b, pts, h = .5) { b.use('dark'); for (let i = 0; i < pts.length; i++) { const p = pts[i]; b.rod([p[0], p[1], p[2]], [p[0], p[1] + h, p[2]], .016, 5); if (i) { const q = pts[i - 1]; b.rod([q[0], q[1] + h, q[2]], [p[0], p[1] + h, p[2]], .016, 5); b.rod([q[0], q[1] + h * .5, q[2]], [p[0], p[1] + h * .5, p[2]], .012, 5); } } }
function genset(b, x, y, z, w = 1.1, h = 1, d = 1.5) { b.use('paint').box(w, h, d, x, y + h / 2, z, .04); for (const s of [-1, 1]) { b.decal('vent', d * .6, h * .5, x + s * (w / 2 + .006), y + h * .6, z - .1, 0, s * PI / 2, 0); b.decal('panel', .4, h * .75, x + s * (w / 2 + .006), y + h * .5, z + d * .36, 0, s * PI / 2, 0); } b.decal('grille', w * .8, h * .6, x, y + h * .5, z + d / 2 + .006); b.decal('caution', w * .5, .1, x, y + h * .9, z - d / 2 - .006, 0, PI, 0); b.use('dark').cyl(.05, .35, x + w * .3, y + h + .15, z + d * .3, 'y', 8); b.box(w * .5, .05, d * .4, x, y + h + .02, z - .1, .01); }

function fmtvCab(b, zf, R = .6, ax = 2.35) { const zc = ax - zf; // armoured cab-over, zf = front z
  b.push(0, 0, zf);
  b.use('paint').prism([...wellPts(-1.95, -.06, .95, R, zc), [0, 1.15], [0, 1.72], [-.38, 2.72], [-.6, 2.82], [-1.95, 2.82]], 2.4, 0, .05);
  // windscreen
  const zs = y => -(y - 1.72) / 1.0 * .38; for (const s of [-1, 1]) {
    const x0 = s > 0 ? .05 : -1.08, x1 = s > 0 ? 1.08 : -.05, y0 = 1.8, y1 = 2.6;
    b.use('dark').panel([[x0 - .05, y0 - .05, zs(y0 - .05)], [x1 + .05, y0 - .05, zs(y0 - .05)], [x1 + .05, y1 + .05, zs(y1 + .05)], [x0 - .05, y1 + .05, zs(y1 + .05)]], .03);
    b.use('glass').panel([[x0 + .03, y0 + .03, zs(y0 + .03) + .02], [x1 - .03, y0 + .03, zs(y0 + .03) + .02], [x1 - .03, y1 - .03, zs(y1 - .03) + .02], [x0 + .03, y1 - .03, zs(y1 - .03) + .02]], .03);
    b.use('dark').rod([s * .5, 1.8, zs(1.8) + .06], [s * .72, 2.3, zs(2.3) + .06], .014, 4);
    // doors + side glass
    b.push(s * 1.2, 0, 0, 0, s * PI / 2, 0); b.decal('panel', 1.1, 1.24, s * .92, 1.97, .006); b.use('dark').box(.86, .7, .03, s * .92, 2.24, .005, .02); b.use('glass').box(.72, .56, .03, s * .92, 2.24, .018, .01); b.use('steel').box(.16, .04, .05, s * 1.25, 1.68, .02, .01); b.pop();
    b.use('dark').box(.2, .05, .34, s * 1.1, .6, -.34, .01); b.rod([s * 1.16, .95, -.2], [s * 1.16, .6, -.2], .015); b.rod([s * 1.16, .95, -.48], [s * 1.16, .6, -.48], .015);
    b.rod([s * 1.23, 1.5, -.42], [s * 1.23, 2.5, -.5], .016);
    mirrorArm(b, s * 1.2, 1.9, -.3, s); headlight(b, s * .86, 1.28, .03, .1); headlight(b, s * .62, 1.28, .03, .07); b.use('amber').box(.12, .07, .03, s * 1.08, 1.28, .01, .01);
    b.use('dark').pipe(.09, .06, .03, s * .7, .72, .14, 'x', 10); b.use('paintD').box(.5, .3, .06, s * .8, 1.28, 0, .02);
  }
  b.use('dark').box(1.0, .5, .04, 0, 1.38, .005, .02); b.use('gun'); for (let i = 0; i < 8; i++) b.box(.94, .025, .05, 0, 1.18 + i * .057, .02, .005);
  b.use('paintD').box(2.36, .32, .2, 0, .78, .05, .05); b.decal('n2', .32, .16, .78, .79, .156); b.decal('hazard', .7, .05, -.6, .67, .156);
  // roof: hatch, lights, horn, AC
  b.use('paintD').cyl(.42, .08, .35, 2.86, -1.2, 'y', 20); b.use('paint').cyl(.36, .06, .35, 2.92, -1.2, 'y', 20); b.use('dark').box(.12, .05, .06, .35, 2.96, -.92, .01); b.use('paint').box(.8, .16, .7, -.55, 2.88, -1.35, .04); b.decal('vent', .6, .5, -.55, 2.965, -1.35, -PI / 2);
  for (let i = -2; i <= 2; i++) b.use('amber').box(.1, .06, .06, i * .3, 2.84, -.52, .015);
  b.use('dark').box(.5, .04, .04, .6, 2.9, -.62, .01); antenna(b, 1.05, 2.82, -1.8, 2.2); antenna(b, -1.05, 2.82, -1.8, 2.6, .2);
  b.use('dark').box(2.1, 1.2, .1, 0, 1.6, -2.0, .02); b.decal('grille', 1.5, .9, 0, 1.6, -2.056, 0, PI, 0); b.use('gun').cyl(.09, 1.3, 1.02, 2.2, -2.12, 'y', 10); b.use('dark').cyl(.07, .2, 1.02, 2.95, -2.16, 'y', 10); b.pipe(.13, .8, .02, 1.02, 2.2, -2.12, 'y', 12);
  b.pop();
}
function mazCab(b, zf, R = .68, ax = 4.5) { const zc = ax - zf; // MAZ-543 style split cabs with engine tunnel
  b.push(0, 0, zf);
  for (const s of [-1, 1]) {
    b.push(s * 1.0, 0, 0);
    b.use('paint').prism([...wellPts(-2.5, -.1, 1.0, R, zc), [0, 1.16], [.0, 1.74], [-.2, 2.42], [-.38, 2.52], [-2.5, 2.52]], .98, 0, .06);
    const zs = y => -(y - 1.74) / .68 * .2; b.use('dark').panel([[-.4, 1.76, zs(1.76)], [.4, 1.76, zs(1.76)], [.38, 2.4, zs(2.4)], [-.38, 2.4, zs(2.4)]], .03); b.use('glass').panel([[-.34, 1.82, zs(1.82) + .025], [.34, 1.82, zs(1.82) + .025], [.32, 2.34, zs(2.34) + .025], [-.32, 2.34, zs(2.34) + .025]], .02);
    b.push(s * .49, 0, 0, 0, s * PI / 2, 0); for (const z of [.62, 1.6]) { b.decal('panel', .84, .92, s * z, 1.98, .006); b.use('dark').box(.6, .46, .03, s * z, 2.12, .004, .02); b.use('glass').box(.5, .36, .03, s * z, 2.12, .016, .01); b.use('steel').box(.14, .03, .04, s * (z + .28), 1.66, .02, .01); } b.pop();
    headlight(b, .2 * s, 1.36, .02, .13); headlight(b, -.18 * s, 1.36, .02, .08); b.use('paintD').box(.98, .2, .16, 0, .98, .02, .04); mirrorArm(b, s * .49, 1.8, -.12, s);
    b.use('dark').box(.18, .04, .34, s * .4, .7, -.42, .01); b.rod([s * .45, 1.0, -.28], [s * .45, .7, -.28], .014); b.rod([s * .45, 1.0, -.56], [s * .45, .7, -.56], .014);
    b.use('paintD').cyl(.3, .06, 0, 2.55, -1.3, 'y', 18); b.pop();
  }
  b.use('paintD').box(1.02, .8, 2.3, 0, 1.45, -1.25, .05); b.use('dark').box(.92, .62, .06, 0, 1.42, -.1, .02); b.use('gun'); for (let i = 0; i < 9; i++) b.box(.88, .03, .05, 0, 1.16 + i * .065, -.07, .005);
  b.use('dark').cyl(.36, .04, 0, 1.86, -1.0, 'y', 18); b.use('gun').cyl(.1, .06, 0, 1.9, -1.0, 'y', 10); for (let i = 0; i < 4; i++) b.box(.6, .02, .05, 0, 1.885, -1.0, .005, 0, i * PI / 4, 0);
  b.use('dark').box(2.9, .24, .16, 0, .84, .1, .05); b.decal('n5', .34, .17, 0, .85, .186); for (const s of [-1, 1]) b.pipe(.09, .06, .03, s * .5, .7, .16, 'x', 10);
  b.use('red').box(.06, .06, .04, -1.3, 2.56, -.35, .01); b.use('lamp').cyl(.12, .16, 1.0, 2.68, -.7, 'z', 12); antenna(b, -1.42, 2.5, -2.3, 2.8, .2);
  b.pop();
}
function mzktCab(b, zf, w = 2.9, R = .68, ax = 4.4) { const zc = ax - zf; // wide-windscreen MZKT cab
  b.push(0, 0, zf); const X = w / 2;
  b.use('paint').prism([...wellPts(-2.7, -.16, .95, R, zc), [0, 1.25], [.04, 1.62], [-.52, 2.5], [-.78, 2.62], [-2.7, 2.62]], w, 0, .07);
  const zs = y => .04 - (y - 1.62) / .88 * .56; for (const s of [-1, 1]) {
    const x0 = s > 0 ? .04 : -X + .14, x1 = s > 0 ? X - .14 : -.04; b.use('dark').panel([[x0 - .03, 1.66, zs(1.66)], [x1 + .03, 1.66, zs(1.66)], [x1 + .03, 2.42, zs(2.42)], [x0 - .03, 2.42, zs(2.42)]], .03); b.use('glass').panel([[x0 + .03, 1.71, zs(1.71) + .025], [x1 - .03, 1.71, zs(1.71) + .025], [x1 - .03, 2.37, zs(2.37) + .025], [x0 + .03, 2.37, zs(2.37) + .025]], .02);
    b.use('dark').rod([s * .6, 1.66, zs(1.66) + .07], [s * .9, 2.2, zs(2.2) + .07], .013, 4);
    b.push(s * X, 0, 0, 0, s * PI / 2, 0); for (const z of [.95, 1.98]) { b.decal('panel', .92, 1.02, s * z, 2.0, .006); b.use('dark').box(.66, .52, .03, s * z, 2.14, .004, .02); b.use('glass').box(.55, .42, .03, s * z, 2.14, .016, .01); b.use('steel').box(.15, .03, .04, s * (z + .3), 1.62, .02, .01); } b.pop();
    headlight(b, s * (X - .35), 1.2, .02, .14); headlight(b, s * (X - .66), 1.18, .02, .09); b.use('amber').box(.1, .1, .03, s * (X - .1), 1.2, -.02, .01); mirrorArm(b, s * X, 1.8, -.4, s); b.use('dark').box(.2, .05, .36, s * (X - .14), .64, -.52, .01); b.rod([s * (X - .08), .95, -.4], [s * (X - .08), .64, -.4], .015); b.rod([s * (X - .08), .95, -.66], [s * (X - .08), .64, -.66], .015);
  }
  b.use('dark').box(1.1, .3, .05, 0, 1.36, .03, .02); b.use('gun'); for (let i = 0; i < 5; i++) b.box(1.04, .025, .04, 0, 1.25 + i * .055, .055, .004);
  b.use('paintD').box(w, .36, .22, 0, .84, .0, .06); b.decal('n1', .34, .17, .1, .86, .116); b.use('paintD').cyl(.34, .07, .6, 2.66, -1.5, 'y', 18); b.cyl(.34, .07, -.6, 2.66, -1.5, 'y', 18); b.use('paint').box(1.1, .2, .7, 0, 2.7, -2.2, .05); b.use('amber').box(.16, .12, .16, -1.1, 2.7, -.95, .04);
  antenna(b, X - .12, 2.62, -2.6, 2.6, .2); b.pop();
}
function semitrailer(b, z0, z1, axles, R, w = 2.4, y = 1.12) {
  const L = z1 - z0, c = (z0 + z1) / 2; b.use('dark'); for (const s of [-1, 1]) { b.box(.14, .34, L, s * .55, y - .2, c, .02); b.box(.24, .04, L, s * .55, y - .03, c, .01); }
  for (let z = z0 + .3; z < z1; z += .8) b.box(w - .1, .12, .1, 0, y - .12, z, .01);
  b.use('paint').box(w, .1, L, 0, y, c, .02); for (const s of [-1, 1]) b.use('paintD').box(.1, .2, L, s * (w / 2 - .05), y - .06, c, .02);
  for (const z of axles) { b.use('dark').cyl(.09, w * .85, 0, R, z, 'x', 8); for (const s of [-1, 1]) b.box(.09, .08, .9, s * .62, R + .1, z, .01); }
  b.use('dark').cyl(.07, .3, 0, y - .45, z1 - .7, 'y', 10); b.use('paintD').box(1.2, .24, 1.3, 0, y - .2, z1 - .7, .03);
  for (const s of [-1, 1]) { b.use('red').box(.16, .1, .03, s * (w / 2 - .2), y - .16, z0 - .01, .01); b.use('amber').box(.08, .08, .03, s * (w / 2 - .38), y - .16, z0 - .01, .01); }
  b.decal('hazard', w * .55, .1, 0, y - .1, z0 - .055, 0, PI, 0); b.use('dark').box(w * .9, .12, .08, 0, y - .5, z0 + .02, .02); for (const s of [-1, 1]) b.rod([s * .6, y - .2, z0 + .1], [s * .6, y - .5, z0 + .02], .03);
}

// tractor used when a trailer relocates
export function makeTractor(side) {
  const m = mat(side), g = new THREE.Group(); g.add(mesh(build('tractor', b => { chassis(b, -2.6, 2.2, 2.4, 1.0, [1.3, -1.0, -2.1], .62); fmtvCab(b, 2.6, .62, 1.3); arch(b, 2.4, .62, 1.3); tank(b, .95, .82, .1, .28, 1.2); toolbox(b, -.98, .85, .1, .5, .5, 1.1, -1); b.use('dark').cyl(.5, .1, 0, 1.24, -1.6, 'y', 18); b.box(1.1, .1, 1.3, 0, 1.17, -1.6, .02); fenders(b, 2.4, .62, [-1.0, -2.1], .42); }, { ground: 1 }), m));
  const w = addWheels(g, m, [[.95, 1.3], [-.95, 1.3], [1, -1.0], [-1, -1.0], [1, -2.1], [-1, -2.1]], .62, .42); g.userData.wheels = [w]; return g;
}

// ---------- 1. C-RAM (Centurion: Phalanx on a trailer) ----------
function cram(side) {
  const m = mat(side), root = new THREE.Group();
  root.add(mesh(build('cram0', b => {
    semitrailer(b, -4.2, 4.2, [-2.6, -1.55], .4, 2.5, 1.0);
    for (const [x, z] of [[1.55, -3.6], [-1.55, -3.6], [1.55, 1.9], [-1.55, 1.9]]) { b.use('paintD').box(.7, .16, .2, x * .82, .86, z, .02); jack(b, x, z, .95); }
    b.use('paint').lathe([[0, 0], [1.22, 0], [1.22, .12], [1.05, .2], [.98, .46], [0, .46]], 28, 0, 1.05, -1.3); b.use('steel'); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; b.cyl(.035, .05, sin(a) * 1.13, 1.19, -1.3 + cos(a) * 1.13, 'y', 6); }
    genset(b, 0, 1.05, 3.1, 1.7, 1.25, 1.7); toolbox(b, .75, 1.4, 1.55, .8, .7, .9, 1); toolbox(b, -.75, 1.4, 1.55, .8, .7, .9, -1);
    b.use('rubber').hose([[.5, 1.4, 2.2], [.9, 1.15, 1.2], [.7, 1.12, .3], [.6, 1.3, -.5]], .05); b.hose([[.3, 1.4, 2.2], [.6, 1.1, 1.0], [.4, 1.12, .2], [.4, 1.3, -.4]], .04); ladder(b, 1.25, .2, 1.05, -.1, .36, PI / 2);
    b.decal('danger', 1.0, .22, 1.256, .95, 1.0, 0, PI / 2); b.decal('danger', 1.0, .22, -1.256, .95, 1.0, 0, -PI / 2);
    b.use('concrete'); for (let i = 0; i < 0; i++);
  }, { ground: 1 }), m));
  const turret = new THREE.Group(); turret.position.set(0, 1.5, -1.3); root.add(turret);
  turret.add(mesh(build('cram1', b => {
    b.use('white').cyl(.92, .22, 0, .1, 0, 'y', 28); b.use('lgrey').box(1.7, .34, 1.35, 0, .36, 0, .06); b.use('white'); // yoke arms
    for (const s of [-1, 1]) { b.prism([[-.62, .4], [.62, .4], [.46, 1.7], [.2, 1.95], [-.2, 1.95], [-.46, 1.7]], .26, s * .74, .05); b.use('grey').cyl(.3, .1, s * .9, 1.55, 0, 'x', 20); b.use('steel').cyl(.14, .14, s * .92, 1.55, 0, 'x', 12); b.use('white'); b.decal('panel', .8, .7, s * .875, .86, 0, 0, s * PI / 2); }
    b.use('lgrey').box(.5, .9, .7, 1.12, .95, -.15, .05); b.decal('vent', .5, .6, 1.376, .98, -.15, 0, PI / 2); b.use('lgrey').box(.4, .7, .6, -1.08, .85, -.15, .05); b.decal('panel', .5, .6, -1.286, .85, -.15, 0, -PI / 2);
    b.use('rubber').hose([[.9, .5, -.5], [1.15, .4, -.62], [.7, .3, -.72], [.2, .3, -.7]], .05);
  }), m));
  const elev = new THREE.Group(); elev.position.set(0, 1.55, 0); turret.add(elev);
  elev.add(mesh(build('cram2', b => {
    // radome with search radar housing: the "R2-D2" look
    b.use('white').lathe([[0, 0], [.56, 0], [.58, .06], [.58, 1.05], [.55, 1.28], [.46, 1.48], [.32, 1.62], [.14, 1.69], [0, 1.7]], 30, 0, .3, -.12);
    b.use('grey'); for (const y of [.36, .98]) b.pipe(.592, .05, .03, 0, y, -.12, 'y', 30); b.use('lgrey').box(1.1, .5, 1.0, 0, .12, -.1, .06);
    // FLIR pod
    b.use('grey').cyl(.17, .8, .78, .62, .1, 'z', 18); b.use('seeker').cyl(.13, .04, .78, .62, .5, 'z', 18); b.use('lgrey').box(.3, .3, .3, .7, .48, -.1, .04);
    // ammo drum + feed
    b.use('grey').cyl(.44, .95, 0, -.48, -.18, 'z', 26); b.use('steel').cyl(.46, .05, 0, -.48, .28, 'z', 26); b.cyl(.46, .05, 0, -.48, -.62, 'z', 26); b.use('lgrey').prism([[-.4, -.5], [.3, -.5], [.35, .05], [-.4, .05]], .3, -.42, .04); b.hose([[.38, -.35, -.2], [.55, -.1, 0], [.4, .05, .3]], .09, 10, 8);
    // gun cradle
    b.use('gun').box(.44, .4, 1.0, 0, 0, .5, .05); b.use('dark').cyl(.23, .5, 0, 0, 1.05, 'z', 18); b.use('steel').pipe(.17, .9, .03, 0, 0, 1.7, 'z', 18);
    b.use('gun'); for (const s of [-1, 1]) b.rod([s * .2, -.12, .9], [s * .14, -.06, 2.6], .025); b.pipe(.16, .12, .04, 0, 0, 2.62, 'z', 16);
  }), m));
  const barrel = new THREE.Group(); barrel.position.set(0, 0, 0); elev.add(barrel);
  barrel.add(mesh(build('cram3', b => { b.use('gun'); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; b.pipe(.036, 2.0, .014, cos(a) * .095, sin(a) * .095, 2.15, 'z', 9); } for (const z of [1.5, 2.2, 2.85]) b.lathe([[0, -.025], [.14, -.025], [.14, .025], [0, .025]], 14, 0, 0, z, PI / 2); b.use('steel').cyl(.12, .1, 0, 0, 1.3, 'z', 12); }), m));
  const wh = addWheels(root, m, [[1.0, -2.6], [-1.0, -2.6], [1.0, -1.55], [-1.0, -1.55]], .4, .34);
  return { root, turret, elev, barrel, wheels: [wh], trailer: 5.6, muzzle: [{ n: elev, p: [0, 0, 3.2], d: [0, 0, 1] }], e0: 0, e1: -.6, cones: 1 };
}

// ---------- 2. Iron Dome ----------
const ID_C = 5, ID_R = 4, ID_S = .46;
function irondome(side) {
  const m = mat(side), root = new THREE.Group();
  root.add(mesh(build('id0', b => {
    semitrailer(b, -3.4, 3.4, [-2.2, -1.15], .4, 2.5, 1.0); for (const [x, z] of [[1.6, -3], [-1.6, -3], [1.6, 2.4], [-1.6, 2.4]]) { b.use('paintD').box(.8, .16, .22, x * .8, .86, z, .02); jack(b, x, z, .95); }
    genset(b, .0, 1.05, 2.55, 2.0, 1.1, 1.3); b.use('paint'); for (const s of [-1, 1]) { b.prism([[-2.2, 1.0], [-.5, 1.0], [-1.35, 1.95], [-1.65, 1.95]], .2, s * 1.05, .03); b.use('steel').cyl(.16, .12, s * 1.17, 1.72, -1.5, 'x', 16); b.use('paint'); }
    b.use('paintD').box(1.7, .4, .7, 0, 1.25, .9, .04); b.decal('panelL', 1.2, .3, 0, 1.25, .554, 0, PI); toolbox(b, 1.02, 1.32, 1.4, .4, .5, .7, 1); toolbox(b, -1.02, 1.32, 1.4, .4, .5, .7, -1);
    b.use('rubber'); for (let i = 0; i < 4; i++) b.hose([[-.4 + i * .22, 1.4, .9], [-.3 + i * .2, 1.2, .2], [-.3 + i * .2, 1.25, -.6], [-.3 + i * .2, 1.5, -1.2]], .035); ladder(b, -1.26, .2, 1.05, .1, .36, PI / 2);
    b.decal('hazard', 2.2, .08, 1.258, .95, .6, 0, PI / 2); b.decal('hazard', 2.2, .08, -1.258, .95, .6, 0, -PI / 2);
  }, { ground: 1 }), m));
  const W = ID_C * ID_S + .16, H = ID_R * ID_S + .16, L = 3.3, elev = new THREE.Group(); elev.position.set(0, 1.75, -1.5); root.add(elev);
  elev.add(mesh(build('id1', b => {
    b.push(0, H / 2 + .1, .9); // box pointing +z, pivots near its tail
    b.use('paint').box(W, H, L, 0, 0, 0, .05); b.use('paintD'); for (const z of [-L / 2 + .16, -.5, .55, L / 2 - .16]) b.box(W + .1, H + .1, .1, 0, 0, z, .025);
    for (const s of [-1, 1]) { b.box(.06, .08, L, s * (W / 2 + .04), H * .22, 0, .015); b.box(.06, .08, L, s * (W / 2 + .04), -H * .22, 0, .015); b.decal('n3', .7, .35, s * (W / 2 + .012), .0, .02, 0, s * PI / 2); b.decal('danger', .9, .22, s * (W / 2 + .012), 0, 1.07, 0, s * PI / 2); b.decal('flagA', .36, .24, s * (W / 2 + .012), .0, -.98, 0, s * PI / 2); }
    for (const x of [-.8, .8]) for (const z of [-1.1, 1.1]) { b.use('steel').pipe(.07, .04, .025, x, H / 2 + .1, z, 'z', 10); }
    // recessed face: grid lattice
    b.use('dark').box(W - .06, H - .06, .02, 0, 0, L / 2 + .004, .004); b.use('paintD'); for (let i = 0; i <= ID_C; i++) b.box(.05, H - .04, .12, (i - ID_C / 2) * ID_S, 0, L / 2 + .06, .01); for (let j = 0; j <= ID_R; j++) b.box(W - .04, .05, .12, 0, (j - ID_R / 2) * ID_S, L / 2 + .06, .01);
    b.use('dark').box(W - .1, H - .1, .1, 0, 0, -L / 2 - .05, .02); b.use('gun'); for (let i = 0; i < ID_C; i++) for (let j = 0; j < ID_R; j++) b.pipe(.15, .08, .04, (i - (ID_C - 1) / 2) * ID_S, (j - (ID_R - 1) / 2) * ID_S, -L / 2 - .12, 'z', 10);
    b.use('paintD').box(1.5, .22, 1.8, 0, -H / 2 - .1, -.5, .03); b.pop(); b.use('steel').cyl(.13, 2.2, 0, 0, 0, 'x', 14);
  }), m));
  const caps = capGrid(m, 'idcap', b => { b.use('paint').box(.4, .4, .05, 0, 0, 0, .03); b.use('dark').box(.3, .015, .01, 0, 0, .026, 0); b.box(.015, .3, .01, 0, 0, .026, 0); b.use('yellow').cyl(.03, .02, .15, .15, .03, 'z', 6); }, ID_C * ID_R, i => [((i % ID_C) - (ID_C - 1) / 2) * ID_S, H / 2 + .1 + ((i / ID_C | 0) - (ID_R - 1) / 2) * ID_S, .9 + L / 2 + .07]);
  elev.add(caps); ram(root, elev, m, 'id', [.7, 1.15, .1], [.7, .2, .9], .09);
  const wh = addWheels(root, m, [[1.0, -2.2], [-1.0, -2.2], [1.0, -1.15], [-1.0, -1.15]], .4, .34);
  const muzzle = []; for (let i = 0; i < 20; i++) { const p = caps.userData.pos(i); muzzle.push({ n: elev, p, d: [0, 0, 1] }); }
  return { root, elev, caps, wheels: [wh], trailer: 5.2, muzzle, e0: 0, e1: -1.2 };
}
// instanced end-caps, one per round, hidden once fired
function capGrid(m, key, fn, n, pos) {
  const im = new THREE.InstancedMesh(build(key, fn, { noAO: 1 }), m, n); im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; im.userData.pos = pos; for (let i = 0; i < n; i++) im.setMatrixAt(i, _mt.makeTranslation(...pos(i))); return im;
}
export function setCaps(im, left, total) { for (let i = 0; i < im.count; i++) { const on = i >= total - left; const p = im.userData.pos(i); im.setMatrixAt(i, on ? _mt.makeTranslation(...p) : _mt.makeScale(0, 0, 0)); } im.instanceMatrix.needsUpdate = true; }
// hydraulic ram pair between root anchor and elev anchor, updated each frame
function ram(root, elev, m, key, a, b2, r) {
  const set = elev.userData.rams = elev.userData.rams || [];
  for (const s of [-1, 1]) {
    const cyl = mesh(build(key + 'ramA', b => { b.use('paintD').cyl(r, 1, 0, .5, 0, 'y', 12); b.use('dark').cyl(r * 1.2, .06, 0, .97, 0, 'y', 12); }, { noAO: 1 }), m), rod = mesh(build(key + 'ramB', b => { b.use('chrome').cyl(r * .6, 1, 0, -.5, 0, 'y', 10); }, { noAO: 1 }), m);
    root.add(cyl, rod); set.push({ cyl, rod, a: new THREE.Vector3(s * a[0], a[1], a[2]), b: new THREE.Vector3(s * b2[0], b2[1], b2[2]) });
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _q2 = new THREE.Quaternion();
export function updateRams(elev) {
  const S = elev.userData.rams; if (!S) return; for (const r of S) {
    _b.copy(r.b).applyEuler(elev.rotation).add(elev.position); _a.copy(r.a); const d = _b.clone().sub(_a), l = d.length(); d.normalize(); _q2.setFromUnitVectors(_up, d);
    r.cyl.position.copy(_a); r.cyl.quaternion.copy(_q2); r.cyl.scale.set(1, l * .6, 1); r.rod.position.copy(_b); r.rod.quaternion.copy(_q2); r.rod.scale.set(1, l * .7, 1);
  }
}

// ---------- 3. David's Sling ----------
function sling(side) {
  const m = mat(side), root = new THREE.Group(), C = 4, R = 3, S = .62, L = 5.4, W = C * S + .2, H = R * S + .2;
  root.add(mesh(build('ds0', b => {
    semitrailer(b, -5, 5, [-3.7, -2.5, -1.3], .47, 2.55, 1.15); for (const [x, z] of [[1.7, -4.5], [-1.7, -4.5], [1.7, 1.8], [-1.7, 1.8]]) { b.use('paintD').box(.9, .18, .24, x * .8, .98, z, .02); jack(b, x, z, 1.05); }
    b.use('paint').box(2.3, 1.7, 1.9, 0, 2.05, 3.7, .06); for (const s of [-1, 1]) { b.decal('panelL', 1.6, 1.2, s * 1.156, 2.1, 3.7, 0, s * PI / 2); b.decal('n4', .5, .25, s * 1.158, 2.65, 3.1, 0, s * PI / 2); } b.decal('grille', 1.6, 1.0, 0, 2.05, 4.656); b.decal('panel', 1.0, 1.4, 0, 2.0, 2.744, 0, PI); b.use('dark').box(1.4, .1, 1.0, 0, 2.95, 3.7, .02); antenna(b, .9, 2.9, 4.4, 2.2);
    b.use('paint'); for (const s of [-1, 1]) { b.prism([[-4.6, 1.15], [-2.6, 1.15], [-3.4, 2.2], [-4.0, 2.2]], .24, s * 1.12, .04); b.use('steel').cyl(.2, .14, s * 1.26, 1.92, -3.7, 'x', 16); b.use('paint'); }
    b.use('paintD').box(1.6, .5, 1.0, 0, 1.45, 1.6, .04); b.use('steel').cyl(.13, .9, 0, 1.78, 1.6, 'x', 12); b.use('rubber'); for (let i = 0; i < 5; i++) b.hose([[-.5 + i * .24, 1.5, 2.8], [-.4 + i * .2, 1.28, 1.0], [-.4 + i * .2, 1.28, -1.6], [-.4 + i * .2, 1.7, -3.1]], .035);
    b.decal('hazard', 3.2, .1, 1.284, 1.1, -.4, 0, PI / 2); b.decal('hazard', 3.2, .1, -1.284, 1.1, -.4, 0, -PI / 2); ladder(b, 1.3, .25, 1.2, 2.5, .4, PI / 2); rail(b, [[1.2, 1.2, 2.7], [1.2, 1.2, 1.2]], .6); rail(b, [[-1.2, 1.2, 2.7], [-1.2, 1.2, 1.2]], .6);
  }, { ground: 1 }), m));
  const elev = new THREE.Group(); elev.position.set(0, 1.95, -3.7); root.add(elev);
  elev.add(mesh(build('ds1', b => {
    b.push(0, H / 2 + .12, L / 2 - .5); b.use('paintD').box(W + .06, .16, L, 0, -H / 2 - .06, 0, .03);
    for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) { const x = (i - (C - 1) / 2) * S, y = (j - (R - 1) / 2) * S; b.use('paint').box(S - .05, S - .05, L, x, y, 0, .06); b.use('dark').cyl(.2, .1, x, y, -L / 2 - .04, 'z', 12); }
    b.use('paintD'); for (const z of [-L / 2 + .2, -1.2, .2, 1.6, L / 2 - .2]) { b.box(W + .02, .07, .14, 0, H / 2 - .06, z, .02); for (const s of [-1, 1]) b.box(.07, H, .14, s * (W / 2 - .04), 0, z, .02); }
    for (const s of [-1, 1]) { b.decal('danger', 1.1, .26, s * (W / 2 - .06), .62, .9, 0, s * PI / 2); b.decal('n6', .5, .25, s * (W / 2 - .06), .62, -.5, 0, s * PI / 2); b.decal('flagA', .44, .3, s * (W / 2 - .06), .0, -1.9, 0, s * PI / 2); } b.pop(); b.use('steel').cyl(.15, 2.3, 0, 0, 0, 'x', 14);
  }), m));
  const caps = capGrid(m, 'dscap', b => { b.use('lgrey').box(.5, .5, .07, 0, 0, 0, .04); b.use('paintD').box(.4, .4, .03, 0, 0, .04, .02); b.use('yellow').box(.36, .04, .01, 0, .1, .06, 0); b.use('steel'); for (const [x, y] of [[.2, .2], [-.2, .2], [.2, -.2], [-.2, -.2]]) b.cyl(.02, .02, x, y, .05, 'z', 6); }, C * R, i => [((i % C) - (C - 1) / 2) * S, H / 2 + .12 + ((i / C | 0) - (R - 1) / 2) * S, L - .5 + .03]);
  elev.add(caps); ram(root, elev, m, 'ds', [.8, 1.3, -1.2], [.8, .1, 1.9], .13);
  const wh = addWheels(root, m, [[1.05, -3.7], [-1.05, -3.7], [1.05, -2.5], [-1.05, -2.5], [1.05, -1.3], [-1.05, -1.3]], .47, .38);
  const muzzle = []; for (let i = 0; i < C * R; i++) muzzle.push({ n: elev, p: caps.userData.pos(i), d: [0, 0, 1] });
  return { root, elev, caps, wheels: [wh], trailer: 6.8, muzzle, e0: 0, e1: -1.4 };
}

// ---------- 4. Patriot M903 ----------
function patriot(side) {
  const m = mat(side), root = new THREE.Group();
  root.add(mesh(build('pt0', b => {
    semitrailer(b, -4.6, 4.8, [-3.2, -1.95], .47, 2.6, 1.15);
    for (const [x, z] of [[2.1, -3.9], [-2.1, -3.9], [2.1, .5], [-2.1, .5]]) { b.use('paint').box(1.5, .2, .28, x * .72, 1.0, z, .03); jack(b, x, z, 1.1); b.use('paintD').rod([x * .5, 1.3, z], [x * .98, 1.0, z], .045); }
    genset(b, 0, 1.2, 3.8, 2.1, 1.35, 1.6); b.use('paint').box(2.2, .9, 1.0, 0, 1.65, 2.35, .05); b.decal('panelL', 1.9, .7, 0, 1.65, 1.844, 0, PI); for (const s of [-1, 1]) { b.decal('panel', .8, .7, s * 1.106, 1.65, 2.35, 0, s * PI / 2); b.decal('hazard', 2.4, .1, s * 1.31, 1.08, -1.3, 0, s * PI / 2); }
    b.use('paint').lathe([[0, 0], [1.2, 0], [1.24, .08], [1.12, .22], [1.05, .3], [0, .3]], 28, 0, 1.2, -1.7); b.use('steel'); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; b.cyl(.03, .05, sin(a) * 1.17, 1.34, -1.7 + cos(a) * 1.17, 'y', 6); }
    b.use('gun').cyl(.08, 3.4, 1.0, 4.0, 3.2, 'y', 10); b.cyl(.05, 2.6, 1.0, 6.8, 3.2, 'y', 8); b.use('dark').box(.5, .3, .3, 1.0, 8.1, 3.2, .04); b.cyl(.2, .06, 1.0, 7.7, 3.32, 'z', 14);
    b.use('rubber').hose([[.4, 1.7, 1.85], [.5, 1.25, 1.2], [.4, 1.25, .1], [.3, 1.45, -.8]], .05); b.hose([[-.4, 1.7, 1.85], [-.5, 1.25, 1.2], [-.4, 1.25, .1], [-.3, 1.45, -.8]], .05); ladder(b, -1.33, .25, 1.2, 1.1, .4, PI / 2); rail(b, [[1.25, 1.2, 1.8], [1.25, 1.2, .8]], .6); rail(b, [[-1.25, 1.2, 1.8], [-1.25, 1.2, .8]], .6);
  }, { ground: 1 }), m));
  const turret = new THREE.Group(); turret.position.set(0, 1.5, -1.7); root.add(turret);
  turret.add(mesh(build('pt1', b => { b.use('paint').box(2.2, .3, 3.0, 0, .15, .2, .05); for (const s of [-1, 1]) { b.prism([[-1.35, .25], [.3, .25], [-.45, 1.35], [-1.0, 1.35]], .2, s * .98, .04); b.use('steel').cyl(.18, .14, s * 1.1, 1.05, -.72, 'x', 16); b.use('paint'); b.decal('nostep', .6, .12, s * 1.106, .16, .8, 0, s * PI / 2); } b.use('paintD').box(1.2, .3, .7, 0, .4, 1.2, .04); b.decal('caution', 1.0, .16, 0, .42, 1.554); }), m));
  const elev = new THREE.Group(); elev.position.set(0, 1.05, -.72); turret.add(elev);
  const CW = 1.13, CH = 1.05, L = 6.0;
  elev.add(mesh(build('pt2', b => {
    b.push(0, .55, 1.65); b.use('paintD').box(2.1, .22, 4.6, 0, -.45, -.1, .04); for (const s of [-1, 1]) b.box(.16, .3, 4.8, s * .85, -.3, -.1, .03);
    for (const sx of [-1, 1]) for (const j of [0, 1]) {
      const x = sx * CW / 2, y = .3 + j * CH; b.use('paint').box(CW - .06, CH - .06, L, x, y, 0, .05); b.use('paintD'); for (let z = -L / 2 + .12; z <= L / 2; z += .82) b.box(CW - .01, CH - .01, .1, x, y, z, .025);
      b.use('lgrey').box(CW - .1, CH - .1, .06, x, y, L / 2 + .02, .02); b.use('dark').box(CW - .2, CH - .2, .16, x, y, -L / 2 - .06, .04); b.use('rubber').hose([[x, y - .2, -L / 2 - .12], [x * .8, y - .6, -L / 2 - .5], [0, -.2, -L / 2 + .2], [0, -.5, -1.6]], .05);
      if (j) { b.decal('nostep', 1.0, .2, x, y + CH / 2 - .022, 1.3, -PI / 2); b.use('steel').pipe(.08, .04, .025, x, y + CH / 2 + .03, 2.2, 'z', 10); b.pipe(.08, .04, .025, x, y + CH / 2 + .03, -2.2, 'z', 10); }
      b.decal('danger', 1.1, .26, sx * (CW + .0) - sx * .025, y + .1, .82, 0, sx * PI / 2); b.decal('n0', .5, .25, sx * (CW - .025), y + .1, 2.05, 0, sx * PI / 2); b.decal('serial', .9, .17, sx * (CW - .025), y + .1, -1.2, 0, sx * PI / 2);
    } b.pop(); b.use('steel').cyl(.15, 2.1, 0, 0, 0, 'x', 14);
  }), m));
  const pos = i => { const c = i >> 2, k = i & 3; return [((c & 1) - .5) * CW + ((k & 1) - .5) * .48, .55 + .3 + (c >> 1) * CH + ((k >> 1) - .5) * .48, 1.65 + L / 2 + .06]; };
  const caps = capGrid(m, 'ptcap', b => { b.use('nose').lathe([[0, .05], [.12, .045], [.19, .02], [.205, -.02]].map(p => [p[0], -p[1]]).reverse().map(p => [p[0], -p[1]]).reverse(), 16, 0, 0, 0, PI / 2); b.use('nose').cyl(.205, .05, 0, 0, 0, 'z', 18); b.use('red').box(.2, .03, .01, 0, .05, .03, 0); b.use('dark').pipe(.215, .04, .02, 0, 0, .0, 'z', 18); }, 16, pos);
  elev.add(caps); ram(turret, elev, m, 'pt', [.55, .35, 1.0], [.55, .1, 2.1], .1);
  const wh = addWheels(root, m, [[1.06, -3.2], [-1.06, -3.2], [1.06, -1.95], [-1.06, -1.95]], .47, .38);
  const muzzle = []; for (let i = 0; i < 16; i++) muzzle.push({ n: elev, p: pos(i), d: [0, 0, 1] });
  return { root, turret, elev, caps, wheels: [wh], trailer: 6.6, muzzle, e0: 0, e1: -.68 };
}

// ---------- 5. S-300 (5P85 on MAZ-543) ----------
const TUBE = [[-.56, .0], [.56, .0], [-.56, 1.08], [.56, 1.08]];
function s300(side) {
  const m = mat(side), root = new THREE.Group(), R = .68, ax = [4.5, 2.0, -1.5, -3.5];
  root.add(mesh(build('s30', b => {
    chassis(b, -5.6, 5.4, 3.0, 1.25, ax, R); mazCab(b, 6.1, R, 4.5); arch(b, 2.98, R, 4.5, 1.0); fenders(b, 3.0, R, [2.0, -1.5, -3.5], .5);
    b.use('paint').box(2.9, 1.5, 1.6, 0, 2.15, 2.55, .06); for (const s of [-1, 1]) { b.decal('panel', 1.2, 1.2, s * 1.456, 2.15, 2.55, 0, s * PI / 2); b.decal('vent', .5, .3, s * 1.458, 2.6, 2.4, 0, s * PI / 2); } b.use('dark').cyl(.3, .16, -.7, 2.96, 2.5, 'y', 16); b.cyl(.3, .16, .7, 2.96, 2.5, 'y', 16); b.decal('karsk', .8, .2, 0, 2.6, 1.744, 0, PI);
    b.use('paintD').box(2.9, .12, 7.0, 0, 1.52, -2.0, .03); for (const s of [-1, 1]) { tank(b, s * 1.2, 1.12, .25, .32, 1.5); toolbox(b, s * 1.24, 1.8, .6, .4, .44, 1.4, s); toolbox(b, s * 1.24, 1.8, -.9, .4, .44, 1.2, s); b.decal('hazard', 2.4, .1, s * 1.456, 1.52, -2.6, 0, s * PI / 2); }
    for (const [x, z] of [[1.55, -4.9], [-1.55, -4.9], [1.55, .25 - 1.05], [-1.55, .25 - 1.05]]) jack(b, x, z, 1.4);
    b.use('paint'); for (const s of [-1, 1]) b.prism([[-5.6, 1.5], [-4.5, 1.5], [-4.75, 2.1], [-5.35, 2.1]], .22, s * 1.2, .04); b.use('steel').cyl(.14, 2.7, 0, 1.92, -5.05, 'x', 14);
    b.use('red').box(.2, .12, .04, 1.2, 1.3, -5.64, .01); b.box(.2, .12, .04, -1.2, 1.3, -5.64, .01); b.use('dark').box(2.6, .16, .1, 0, 1.0, -5.6, .02);
    b.use('rubber').hose([[.2, 2.4, 1.7], [.3, 1.8, 1.2], [.2, 1.65, -1], [.2, 1.7, -4.2]], .06); b.hose([[-.2, 2.4, 1.7], [-.3, 1.8, 1.2], [-.2, 1.65, -1], [-.2, 1.7, -4.2]], .06);
  }, { ground: 1 }), m));
  const elev = new THREE.Group(); elev.position.set(0, 1.92, -5.05); root.add(elev); const L = 7.4;
  elev.add(mesh(build('s31', b => {
    b.push(0, .72, L / 2 - .7); for (const [x, y] of TUBE) {
      b.use('paint').lathe([[0, -L / 2], [.46, -L / 2], [.5, -L / 2 + .06], [.5, L / 2 - .3], [.53, L / 2 - .28], [.53, L / 2], [.44, L / 2]], 24, x, y, 0, PI / 2); b.use('paintD'); for (let z = -L / 2 + .3; z < L / 2 - .2; z += .92) b.pipe(.535, .1, .05, x, y, z, 'z', 24);
      b.use('dark').cyl(.36, .12, x, y, -L / 2 - .05, 'z', 16); b.use('steel').cyl(.1, .16, x, y, -L / 2 - .1, 'z', 10); b.use('paintD').box(.12, .1, L * .85, x + Math.sign(x) * .5, y, 0, .02);
    }
    b.use('paintD'); for (const z of [-2.6, 0, 2.4]) { b.box(2.3, .14, .3, 0, .54, z, .03); b.box(2.2, .16, .34, 0, -.56, z, .03); } for (const s of [-1, 1]) { b.decal('danger', 1.1, .26, s * 1.066, 1.08, 1.4, 0, s * PI / 2); b.decal('n5', .56, .28, s * 1.066, 1.08, -1.35, 0, s * PI / 2); b.decal('flagB', .4, .26, s * 1.066, 0, -1.35, 0, s * PI / 2); }
    b.pop(); b.use('paintD').box(2.0, .4, 1.1, 0, .05, .2, .04);
  }), m));
  const pos = i => [TUBE[i][0], .72 + TUBE[i][1], L - .7 + .02]; const caps = capGrid(m, 's3cap', b => { b.use('lgrey').lathe([[.44, -.04], [.44, .03], [.36, .08], [.1, .11], [0, .11]], 22, 0, 0, 0, PI / 2); b.use('red'); for (let i = 0; i < 4; i++) b.box(.02, .7, .01, 0, 0, .1, 0, 0, 0, i * PI / 4); b.use('dark').cyl(.07, .05, 0, 0, .12, 'z', 10); }, 4, pos);
  elev.add(caps); ram(root, elev, m, 's3', [.45, 1.55, -1.8], [.45, .18, 2.9], .14);
  const wh = addWheels(root, m, ax.flatMap(z => [[1.22, z], [-1.22, z]]), R, .5);
  return { root, elev, caps, wheels: [wh], muzzle: [0, 1, 2, 3].map(i => ({ n: elev, p: pos(i), d: [0, 0, 1] })), e0: 0, e1: -PI / 2 };
}

// ---------- 6. Shahed launch truck ----------
function shahed(side) {
  const m = mat(side), root = new THREE.Group(), R = .56, ax = [2.9, -1.5, -2.7];
  root.add(mesh(build('sh0', b => {
    chassis(b, -4.0, 3.4, 2.4, 1.0, ax, R); fenders(b, 2.4, R, [-1.5, -2.7], .38);
    // civilian-style cab-over truck
    b.push(0, 0, 3.9); b.use('paint').prism([...wellPts(-1.7, -.05, .85, R, -1.0), [0, 1.1], [0, 1.6], [-.3, 2.5], [-.55, 2.66], [-1.7, 2.7]], 2.3, 0, .1); const zs = y => -(y - 1.6) / .9 * .3; b.use('dark').panel([[-1.02, 1.62, zs(1.62)], [1.02, 1.62, zs(1.62)], [.96, 2.42, zs(2.42)], [-.96, 2.42, zs(2.42)]], .025); b.use('glass').panel([[-.95, 1.68, zs(1.68) + .02], [.95, 1.68, zs(1.68) + .02], [.9, 2.36, zs(2.36) + .02], [-.9, 2.36, zs(2.36) + .02]], .02);
    for (const s of [-1, 1]) { b.push(s * 1.15, 0, 0, 0, s * PI / 2, 0); b.decal('panel', 1.1, 1.26, s * .85, 1.92, .006); b.use('dark').box(.84, .62, .03, s * .8, 2.12, .003, .03); b.use('glass').box(.74, .52, .03, s * .8, 2.12, .014, .02); b.use('dark').box(.16, .04, .04, s * 1.2, 1.62, .02, .01); b.pop(); headlight(b, s * .82, 1.18, .02, .13); b.use('amber').box(.16, .1, .03, s * 1.05, 1.18, 0, .01); mirrorArm(b, s * 1.15, 1.75, -.2, s); b.use('dark').box(.16, .05, .28, s * 1.04, .58, -.24, .01); b.rod([s * 1.1, .85, -.24], [s * 1.1, .58, -.24], .015); }
    b.use('dark').box(1.3, .34, .04, 0, 1.3, .01, .02); b.use('steel'); for (let i = 0; i < 5; i++) b.box(1.24, .02, .03, 0, 1.18 + i * .06, .03, .003); b.use('dark').box(2.3, .3, .2, 0, .74, .02, .05); b.decal('n7', .34, .17, 0, .76, .126); b.use('canvas').box(1.9, .3, .6, 0, 2.82, -1.0, .12); b.pop(); arch(b, 2.3, R, 2.9, .85);
    tank(b, .98, .8, .5, .27, 1.2); toolbox(b, -1.0, .8, .5, .4, .45, 1.1, -1); b.use('wood').box(2.44, .08, 6.0, 0, 1.24, -1.0, .01); b.use('dark'); for (const s of [-1, 1]) b.box(.06, .16, 6.0, s * 1.22, 1.24, -1, .01); for (let z = -3.8; z < 2; z += .5) b.box(2.42, .012, .02, 0, 1.286, z, 0);
    // rack base, spare drone nose crate, tarp roll, fuel drums
    b.use('wood').box(.7, .5, 1.0, .7, 1.54, 1.3, .02); b.use('dark').box(.72, .04, .06, .7, 1.7, 1.05, .005); b.box(.72, .04, .06, .7, 1.7, 1.55, .005); b.use('blue').cyl(.24, .7, -.75, 1.64, 1.45, 'y', 16); b.use('rust').cyl(.24, .7, -.2, 1.64, 1.55, 'y', 16); b.use('canvas').cyl(.2, 2.0, 0, 1.48, -3.8, 'x', 12);
  }, { ground: 1 }), m));
  const elev = new THREE.Group(); elev.position.set(0, 1.4, -3.3); root.add(elev); const N = 5, gap = .78;
  elev.add(mesh(build('sh1', b => { // stacked rail frame
    b.use('rust'); const Ht = N * gap + .25, L = 3.9; for (const s of [-1, 1]) for (const z of [0, L]) b.box(.1, Ht, .1, s * 1.45, Ht / 2, z, .01); for (let i = 0; i < N; i++) { const y = .18 + i * gap; for (const s of [-1, 1]) { b.use('rust').box(.1, .08, L, s * 1.45, y, L / 2, .01); b.use('steel').box(.06, .08, L * .96, s * .3, y + .02, L / 2, .008); } b.use('rust').box(3.0, .08, .08, 0, y, .02, .01); b.box(3.0, .08, .08, 0, y, L - .02, .01); b.box(3.0, .06, .06, 0, y, L / 2, .01); }
    for (const s of [-1, 1]) { b.rod([s * 1.45, .1, 0], [s * 1.45, Ht, L], .03); b.rod([s * 1.45, Ht, 0], [s * 1.45, .1, L], .03); } b.box(3.0, .1, .1, 0, Ht, 0, .01); b.box(3.0, .1, .1, 0, Ht, L, .01); b.rod([-1.45, Ht, 0], [1.45, Ht, L], .025); b.decal('danger', .9, .2, 1.506, 1.7, .5, 0, PI / 2); b.use('steel').cyl(.1, 2.7, 0, 0, 0, 'x', 12);
  }), m));
  const stock = []; for (let i = 0; i < N; i++) { const d = makeMissile('shahed', side, true); d.scale.setScalar(1); d.position.set(0, .18 + i * gap + .22, 1.9); elev.add(d); stock.push(d); }
  ram(root, elev, m, 'sh', [.7, 1.25, -1.0], [.7, .1, 2.0], .08);
  const wh = addWheels(root, m, [[.92, 2.9], [-.92, 2.9], [.98, -1.5], [-.98, -1.5], [.98, -2.7], [-.98, -2.7]], R, .4);
  return { root, elev, stock, wheels: [wh], muzzle: stock.map((d, i) => ({ n: elev, p: [0, .4 + i * gap, 2.4], d: [0, 0, 1] })), e0: 0, e1: -.38 };
}

// ---------- 7. HIMARS ----------
function himars(side) {
  const m = mat(side), root = new THREE.Group(), R = .6, ax = [2.35, -1.35, -2.6];
  root.add(mesh(build('hm0', b => {
    chassis(b, -3.6, 3.0, 2.4, 1.05, ax, R); fmtvCab(b, 3.6, R, 2.35); arch(b, 2.4, R, 2.35); fenders(b, 2.4, R, [-1.35, -2.6], .42); tank(b, .95, .82, .45, .28, 1.2); toolbox(b, -.98, .85, .45, .5, .5, 1.2, -1);
    b.use('paint').box(2.3, .14, 4.4, 0, 1.32, -1.4, .03); for (const s of [-1, 1]) { b.use('paintD').box(.3, .5, .9, s * .95, 1.62, .45, .03); b.decal('panel', .8, .42, s * 1.106, 1.62, .45, 0, s * PI / 2); b.use('red').box(.18, .1, .03, s * 1.0, 1.1, -3.64, .01); b.use('dark').box(.14, .3, .2, s * .9, .9, -3.5, .02); }
    b.use('paint').lathe([[0, 0], [.95, 0], [.98, .06], [.9, .16], [0, .16]], 24, 0, 1.38, -2.1); b.use('dark').box(2.2, .14, .12, 0, .8, -3.62, .02); b.decal('hazard', 1.4, .09, 0, 1.33, -3.606, 0, PI); b.use('rubber').cyl(.56, .36, 0, 1.92, .5, 'z', 20); b.use('dark').cyl(.24, .38, 0, 1.92, .5, 'z', 12);
  }, { ground: 1 }), m));
  const turret = new THREE.Group(); turret.position.set(0, 1.54, -2.1); root.add(turret);
  turret.add(mesh(build('hm1', b => { b.use('paint').box(2.0, .2, 2.2, 0, .1, .1, .04); for (const s of [-1, 1]) { b.prism([[-1.1, .1], [.1, .1], [-.35, .85], [-.85, .85]], .18, s * .98, .03); b.use('steel').cyl(.14, .12, s * 1.09, .62, -.6, 'x', 14); b.use('paint'); } b.use('paintD').box(.9, .26, .6, 0, .3, .8, .03); }), m));
  const elev = new THREE.Group(); elev.position.set(0, .62, -.6); turret.add(elev); const L = 4.1;
  elev.add(mesh(build('hm2', b => {
    b.push(0, .62, 1.05); // launcher cage + pod
    b.use('paint').box(2.36, .1, L, 0, .68, 0, .03); for (const s of [-1, 1]) { b.box(.1, 1.3, L * .5, s * 1.13, .05, -L * .22, .03); b.box(.1, .3, L, s * 1.13, .5, 0, .03); b.box(.12, .16, L, s * 1.12, -.6, 0, .03); b.use('paintD').box(.1, 1.2, .16, s * 1.14, 0, L / 2 - .1, .02); b.decal('flagA', .42, .28, s * 1.186, .1, -1.4, 0, s * PI / 2); b.decal('n2', .56, .28, s * 1.186, .1, -.5, 0, s * PI / 2); b.use('paint'); }
    b.use('paintD').box(.5, .16, .7, 0, .8, -1.2, .03); b.use('steel').cyl(.07, .6, 0, .82, -.6, 'z', 10);
    b.use('olive').box(2.02, 1.06, L - .12, 0, .0, 0, .04); b.use('dark'); for (const z of [-1.7, -.6, .6, 1.7]) b.box(2.06, 1.1, .08, 0, 0, z, .015);
    b.use('dark').box(1.96, 1.0, .03, 0, 0, L / 2 - .05, .01); for (let i = 0; i < 6; i++) { const x = ((i % 3) - 1) * .62, y = ((i / 3 | 0) - .5) * .5; b.use('olive').pipe(.225, .1, .03, x, y, L / 2 - .02, 'z', 18); b.use('gun').pipe(.2, .12, .03, x, y, -L / 2 + .0, 'z', 14); b.use('black').cyl(.17, .02, x, y, -L / 2, 'z', 12); }
    b.decal('danger', .9, .2, 0, .535, 1.2, -PI / 2); b.pop(); b.use('steel').cyl(.12, 2.1, 0, 0, 0, 'x', 12);
  }), m));
  const pos = i => [((i % 3) - 1) * .62, .62 + ((i / 3 | 0) - .5) * .5, 1.05 + L / 2 + .03]; const caps = capGrid(m, 'hmcap', b => { b.use('olive').lathe([[.2, -.03], [.2, .02], [.12, .05], [0, .06]], 16, 0, 0, 0, PI / 2); b.use('yellow').box(.26, .025, .008, 0, 0, .062, 0); }, 6, pos);
  elev.add(caps); ram(turret, elev, m, 'hm', [.5, .25, .8], [.5, .0, 1.5], .08); const wh = addWheels(root, m, ax.flatMap(z => [[.96, z], [-.96, z]]), R, .42);
  return { root, turret, elev, caps, wheels: [wh], muzzle: [0, 1, 2, 3, 4, 5].map(i => ({ n: elev, p: pos(i), d: [0, 0, 1] })), e0: 0, e1: -.72 };
}

// ---------- 8. Tomahawk launcher (Mk 70 containerised VLS) ----------
function tomahawk(side) {
  const m = mat(side), root = new THREE.Group(), L = 9.4;
  root.add(mesh(build('tk0', b => {
    semitrailer(b, -5.4, 6.0, [-4.3, -3.1, -1.9], .47, 2.55, 1.15); for (const [x, z] of [[1.75, -5.0], [-1.75, -5.0], [1.75, 1.2], [-1.75, 1.2]]) { b.use('paintD').box(1.0, .2, .26, x * .8, .98, z, .02); jack(b, x, z, 1.05); }
    genset(b, 0, 1.2, 5.1, 2.0, 1.2, 1.4); b.use('paint'); for (const s of [-1, 1]) { b.prism([[-5.4, 1.15], [-4.2, 1.15], [-4.5, 1.8], [-5.2, 1.8]], .2, s * 1.18, .04); b.use('steel').cyl(.17, .12, s * 1.3, 1.6, -4.85, 'x', 14); b.use('paint'); b.decal('hazard', 4.2, .1, s * 1.284, 1.1, -.4, 0, s * PI / 2); } b.use('dark').box(2.2, .06, 1.2, 0, .1, -6.2, .02); b.use('paintD').box(1.4, .4, 1.2, 0, 1.4, 3.6, .03);
  }, { ground: 1 }), m));
  const elev = new THREE.Group(); elev.position.set(0, 1.55, -4.85); root.add(elev);
  elev.add(mesh(build('tk1', b => { // ISO container
    b.push(0, 1.3, L / 2 - .4); const W = 2.44, H = 2.5; b.use('paint').box(W - .16, H - .16, L - .1, 0, 0, 0, .02); // corrugation
    const n = 30; for (let i = 0; i < n; i++) { const z = -L / 2 + .4 + i * (L - .8) / (n - 1); for (const s of [-1, 1]) b.box(.05, H - .36, .16, s * (W / 2 - .07), 0, z, .018); if (i % 2) b.box(W - .4, .04, .2, 0, H / 2 - .07, z, .015); }
    b.use('paintD'); for (const s of [-1, 1]) for (const t of [-1, 1]) { b.box(.17, .17, L, s * (W / 2 - .07), t * (H / 2 - .07), 0, .02); for (const e of [-1, 1]) { b.use('steel').box(.22, .16, .22, s * (W / 2 - .08), t * (H / 2 - .06), e * (L / 2 - .1), .02); b.use('dark').box(.23, .06, .1, s * (W / 2 - .08), t * (H / 2 - .06), e * (L / 2 - .1), .01); b.use('paintD'); } }
    for (const e of [-1, 1]) for (const s of [-1, 1]) b.box(.16, H, .16, s * (W / 2 - .07), 0, e * (L / 2 - .08), .02);
    b.use('dark').box(W - .3, H - .3, .05, 0, 0, L / 2 + .0, .02); b.use('grey').box(W - .4, .1, .1, 0, 0, L / 2 + .03, .02); b.box(.1, H - .4, .1, 0, 0, L / 2 + .03, .02); b.use('dark').box(.5, H - .6, .16, 0, 0, L / 2 - .02, .02);
    for (const s of [-1, 1]) { b.decal(side === 'a' ? 'us' : 'karsk', 1.9, .48, s * (W / 2 - .038), .55, 2.4, 0, s * PI / 2); b.decal('danger', 1.2, .3, s * (W / 2 - .038), .5, -2.6, 0, s * PI / 2); b.decal('rust', 2.6, 1.0, s * (W / 2 - .036), .55, -.4, 0, s * PI / 2); }
    b.use('dark').box(W - .5, H - .5, .06, 0, 0, -L / 2 + .02, .02); b.pop(); b.use('steel').cyl(.16, 2.5, 0, 0, 0, 'x', 14);
  }), m));
  const pos = i => [((i & 1) - .5) * 1.06, 1.3 + ((i >> 1) - .5) * 1.06, L - .4 + .05];
  const doors = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(), s = i & 1 ? 1 : -1, p = pos(i); g.position.set(p[0] + s * .42, p[1], p[2]); const d = mesh(build('tkdoor' + s, b => { b.use('grey').box(.84, .84, .09, -s * .42, 0, .03, .03); b.use('lgrey').box(.66, .66, .04, -s * .42, 0, .09, .02); b.use('steel').cyl(.05, .7, 0, 0, .04, 'y', 8); b.use('yellow').box(.5, .05, .01, -s * .42, .1, .115, 0); }, { noAO: 1 }), m); g.add(d); g.userData.s = s; elev.add(g); doors.push(g); }
  ram(root, elev, m, 'tk', [.8, 1.25, .2], [.8, .2, 4.3], .15); const wh = addWheels(root, m, [-4.3, -3.1, -1.9].flatMap(z => [[1.05, z], [-1.05, z]]), .47, .38);
  return { root, elev, doors, wheels: [wh], trailer: 7.6, muzzle: [0, 1, 2, 3].map(i => ({ n: elev, p: pos(i), d: [0, 0, 1] })), e0: 0, e1: -PI / 2 };
}

// ---------- 9. Iskander ----------
function iskander(side) {
  const m = mat(side), root = new THREE.Group(), R = .68, ax = [4.4, 1.9, -1.7, -3.8];
  root.add(mesh(build('ik0', b => {
    chassis(b, -6.2, 5.2, 3.0, 1.2, ax, R); mzktCab(b, 6.2, 2.9, R, 4.4); arch(b, 2.9, R, 4.4); fenders(b, 2.7, R, [1.9, -1.7, -3.8], .5);
    // enclosed hull: side walls, front + rear bulkheads; the roof opens
    for (const s of [-1, 1]) { b.use('paint').prism([[-6.3, 1.45], [3.3, 1.45], [3.3, 3.0], [-6.0, 3.0], [-6.3, 2.7]], .16, s * 1.42, .04); for (let z = -5.2; z < 3; z += 1.72) { b.decal('panel', 1.5, 1.2, s * 1.506, 2.2, z, 0, s * PI / 2); b.use('paintD').box(.05, 1.4, .1, s * 1.52, 2.2, z + .86, .015); } b.decal('flagB', .5, .33, s * 1.512, 2.6, 2.4, 0, s * PI / 2); b.decal('n1', .6, .3, s * 1.512, 2.6, -5.0, 0, s * PI / 2); b.decal('hazard', 2.4, .1, s * 1.512, 1.56, -3.4, 0, s * PI / 2); tank(b, s * 1.2, 1.0, .1, .33, 1.5); b.use('steel'); for (let z = -5.6; z < 3; z += .86) b.cyl(.03, .04, s * 1.52, 1.5, z, 'x', 6); }
    b.use('paint').box(2.9, 1.55, .14, 0, 2.22, 3.24, .03); b.box(2.9, 1.1, .16, 0, 1.95, -6.2, .03); b.use('dark').box(2.7, .06, 9.3, 0, 1.55, -1.5, .01); b.use('paint').box(2.7, 1.1, .8, 0, 2.1, 2.7, .04); b.decal('grille', 1.8, .9, 0, 2.1, -6.286, 0, PI);
    for (const [x, z] of [[1.6, -5.4], [-1.6, -5.4], [1.6, .1], [-1.6, .1]]) jack(b, x, z, 1.4); b.use('red').box(.2, .12, .04, 1.2, 1.3, -6.3, .01); b.box(.2, .12, .04, -1.2, 1.3, -6.3, .01); b.use('dark').box(2.8, .14, .1, 0, .95, -6.25, .02);
  }, { ground: 1 }), m));
  const doors = []; for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 1.42, 3.0, -1.4); g.add(mesh(build('ikdoor' + s, b => { b.use('paint').box(1.4, .08, 9.1, -s * .7, .04, 0, .03); b.use('paintD'); for (let z = -4; z <= 4; z += 1.33) b.box(1.34, .06, .1, -s * .7, .1, z, .015); b.decal('nostep', 1.1, .22, -s * .7, .085, 2.6, -PI / 2); b.use('steel').cyl(.04, 9.0, 0, 0, 0, 'z', 8); }), m)); g.userData.s = s; root.add(g); doors.push(g); }
  const arms = [], stock = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * .64, 1.9, -5.3); root.add(e); arms.push(e);
    e.add(mesh(build('ikarm', b => { b.use('dark').box(.5, .2, 6.6, 0, -.1, 3.2, .03); b.use('steel'); for (const z of [.6, 2.6, 4.8, 6.2]) { b.box(.9, .1, .16, 0, .02, z, .02); for (const q of [-1, 1]) b.box(.08, .34, .16, q * .47, .15, z, .02); } b.use('gun').cyl(.4, .1, 0, .45, -.2, 'z', 18); }), m));
    const k = makeMissile('iskander', side); k.position.set(0, .48, 3.6); e.add(k); stock.push(k); ram(root, e, m, 'ik', [0, 1.6, -2.6], [0, -.1, 2.4], .11);
  }
  const wh = addWheels(root, m, ax.flatMap(z => [[1.17, z], [-1.17, z]]), R, .52);
  return { root, arms, doors, stock, wheels: [wh], muzzle: [0, 1].map(i => ({ n: arms[i], p: [0, .48, 3.6], d: [0, 0, 1] })), e0: 0, e1: -PI / 2 };
}

// ---------- 10. MQ-9 ground station + shelter ----------
function reaper(side) {
  const m = mat(side), root = new THREE.Group();
  root.add(mesh(build('rp0', b => {
    b.use('concreteD').box(32, 3, 9, 0, -1.44, 9, .02); b.use('concrete').box(25, 3, 17, 0, -1.43, -4.0, .02); // apron + strip
    b.use('white'); for (let i = -6; i <= 6; i++) b.box(1.2, .01, .16, i * 2.2, .066, 9, 0); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.box(1.8, .01, .4, s * 13.6, .066, 6.6 + k * 1.5, 0); b.use('yellow').box(.14, .01, 12, 0, .076, 0, 0); b.box(.7, .01, .14, 0, .076, 2.5, 0);
    for (let i = -4; i <= 4; i++) for (const z of [4.7, 13.3]) { b.use('dark').cyl(.07, .16, i * 3.6, .12, z, 'y', 8); b.use('bluelamp').cyl(.06, .08, i * 3.6, .24, z, 'y', 8); }
    // clamshell shelter
    b.use('tan', 1.05); const seg = 14, Rr = 10.4, ln = 11, HF = .5; for (let i = 0; i < seg; i++) { const a = PI * i / seg, c = PI * (i + 1) / seg, p = [cos(a) * Rr, sin(a) * Rr * HF], q = [cos(c) * Rr, sin(c) * Rr * HF], na = [cos(a), sin(a) * 1.2, 0], nc = [cos(c), sin(c) * 1.2, 0]; b.quad([p[0], p[1], -ln], [q[0], q[1], -ln], [q[0], q[1], 0], [p[0], p[1], 0], na, nc, nc, na); b.quad([p[0] * .985, p[1] * .98, 0], [q[0] * .985, q[1] * .98, 0], [q[0] * .985, q[1] * .98, -ln], [p[0] * .985, p[1] * .98, -ln], na.map(v => -v), nc.map(v => -v), nc.map(v => -v), na.map(v => -v)); b.tri([0, 0, -ln], [q[0], q[1], -ln], [p[0], p[1], -ln], [0, 0, -1], [0, 0, -1], [0, 0, -1]); b.tri([0, 0, -ln + .02], [p[0], p[1], -ln + .02], [q[0], q[1], -ln + .02], [0, 0, 1], [0, 0, 1], [0, 0, 1]); }
    b.use('steel'); for (let k = 0; k <= 5; k++) for (let i = 0; i < seg; i++) { const a = PI * i / seg, c = PI * (i + 1) / seg; b.rod([cos(a) * Rr * 1.01, sin(a) * Rr * HF * 1.015, -k * ln / 5], [cos(c) * Rr * 1.01, sin(c) * Rr * HF * 1.015, -k * ln / 5], .07, 5); }
    // ground control station container, dish, fuel, lights
    b.push(14.6, 0, -4.5); b.use('paint').box(2.5, 2.4, 6, 0, 1.4, 0, .05); for (let i = 0; i < 14; i++) for (const s of [-1, 1]) b.box(.05, 2.0, .18, s * 1.26, 1.4, -2.7 + i * .415, .015); b.use('paintD').box(1.0, 1.9, .06, 0, 1.25, 3.02, .02); b.use('grey').box(.9, .7, .9, 0, 2.95, -1.8, .05); b.decal('vent', .7, .5, 0, 2.95, -1.34); b.use('dark'); for (let i = 0; i < 3; i++) b.box(1.1, .1, .3, 0, .15 + i * .1, 3.7 - i * .3, .01); antenna(b, .9, 2.6, 2.4, 3.4); antenna(b, -.9, 2.6, 2.4, 2.6); b.decal('us', 1.8, .4, 1.3, 2.0, 0, 0, PI / 2); b.pop();
    b.push(-14.2, 0, -2.5); b.use('dark').cyl(.8, .3, 0, .2, 0, 'y', 16); b.use('paint').cyl(.22, 1.8, 0, 1.1, 0, 'y', 14); b.use('white').lathe([[0, -.45], [.7, -.36], [1.25, -.12], [1.7, .28], [1.72, .3], [1.24, -.06], [.7, -.29], [0, -.38]], 28, 0, 2.5, .3, PI * .28); b.use('dark'); for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; b.rod([sin(a) * 1.4, 2.6 + cos(a) * .9, .7 + cos(a) * -.9], [0, 3.35, 1.45], .03); } b.use('grey').box(.2, .2, .3, 0, 3.35, 1.45, .04); b.pop();
    for (const s of [-1, 1]) { b.use('dark').cyl(.06, 5, s * 11.6, 2.5, 3.6, 'y', 8); b.box(1.2, .24, .16, s * 11.6, 5, 3.6, .03); b.use('lamp'); for (const q of [-.4, 0, .4]) b.box(.3, .18, .04, s * 11.6 + q, 5, 3.7, .01); }
    b.use('yellow').box(1.4, .9, 2.4, -9.4, .85, 3.0, .08); b.use('dark').box(1.1, .5, .8, -9.4, 1.5, 3.4, .05); b.use('orange').cyl(.05, .5, 7.2, .35, 4.4, 'y', 8, .02);
  }, { ground: 1 }), m));
  const plane = makeMissile('reaper', side); plane.position.set(0, 0, 0); const slot = new THREE.Group(); slot.position.set(0, 1.2, -4.9); slot.add(plane); root.add(slot);
  return { root, stock: [plane], slot, muzzle: [{ n: root, p: [0, 1.2, 9], d: [1, .12, 0] }], e0: 0, e1: 0, wheels: [], fixed: 1 };
}

// ---------- radar ----------
function radar(side) {
  const m = mat(side), root = new THREE.Group(), R = .62, ax = [3.2, 1.7, -1.9, -3.3];
  root.add(mesh(build('rd0', b => {
    chassis(b, -4.6, 4.2, 2.6, 1.05, ax, R); mzktCab(b, 5.0, 2.6, R, 3.2); arch(b, 2.6, R, 3.2); fenders(b, 2.6, R, [1.7, -1.9, -3.3], .42); b.use('paintD').box(2.6, .12, 6.4, 0, 1.4, -1.5, .03); b.use('paint').box(2.5, 1.7, 2.0, 0, 2.3, .8, .06); for (const s of [-1, 1]) { b.decal('panelL', 1.7, 1.2, s * 1.256, 2.35, .8, 0, s * PI / 2); b.decal('vent', .6, .3, s * 1.258, 2.95, .5, 0, s * PI / 2); toolbox(b, s * 1.0, 1.7, -3.6, .5, .5, 1.2, s); } b.use('dark').cyl(.34, .12, 0, 3.2, .8, 'y', 16); antenna(b, 1.1, 3.1, 1.6, 2.4); genset(b, 0, 1.45, -4.0, 1.4, .9, .9);
    for (const [x, z] of [[1.5, -4.2], [-1.5, -4.2], [1.5, .2], [-1.5, .2]]) jack(b, x, z, 1.2); b.use('paint').lathe([[0, 0], [.8, 0], [.8, .3], [.6, .5], [0, .5]], 20, 0, 1.45, -1.8); b.use('dark').box(.7, 3.2, .7, 0, 3.4, -1.8, .06); b.use('steel').box(.5, 1.6, .5, 0, 5.4, -1.8, .04); for (const s of [-1, 1]) { b.use('paintD').rod([s * 1.1, 1.5, -1.8], [s * .3, 4.6, -1.8], .06); b.rod([s * .2, 1.5, -.6 - 1.0], [s * .2, 4.2, -1.6], .05); } b.use('rubber').hose([[.4, 1.8, -.4], [.6, 2.4, -1.0], [.4, 3.6, -1.5], [.3, 5.8, -1.7]], .05);
  }, { ground: 1 }), m));
  const spin = new THREE.Group(); spin.position.set(0, 6.2, -1.8); root.add(spin);
  spin.add(mesh(build('rd1', b => {
    b.use('dark').cyl(.42, .3, 0, .1, 0, 'y', 20); b.use('paint').box(1.4, .5, .9, 0, .5, -.1, .06); b.push(0, 1.9, .2, -.16); b.use('paint').box(4.6, 2.7, .34, 0, 0, 0, .06); b.use('dark').box(4.4, 2.5, .04, 0, 0, .18, .01); for (const x of [-1.08, 1.08]) b.decal('array', 2.1, 2.36, x, 0, .206);
    b.use('paintD'); for (let i = -2; i <= 2; i++) b.box(.1, 2.6, .24, i * 1.0, 0, -.26, .02); for (const y of [-.8, 0, .8]) b.box(4.5, .1, .2, 0, y, -.24, .02); b.use('grey').box(1.2, .8, .5, .9, .2, -.42, .04); b.box(.8, .6, .5, -1.1, -.3, -.42, .04); b.decal('vent', .9, .5, .9, .2, -.676, 0, PI); b.use('paint').box(3.4, .22, .22, 0, 1.52, 0, .03); b.use('lgrey'); for (let i = -7; i <= 7; i++) b.box(.05, .3, .05, i * .22, 1.68, .02, .01); b.pop(); for (const s of [-1, 1]) b.use('paintD').rod([s * .6, .6, -.4], [s * 1.0, 2.4, -.35], .06); b.use('redlamp').cyl(.08, .14, 0, 3.65, -.1, 'y', 8);
  }), m));
  const wh = addWheels(root, m, ax.flatMap(z => [[1.05, z], [-1.05, z]]), R, .42); return { root, spin, wheels: [wh], muzzle: [], e0: 0, e1: 0 };
}
// ---------- jammer (twin dish EW truck) ----------
function jammer(side) {
  const m = mat(side), root = new THREE.Group(), R = .66, ax = [3.4, 1.8, -1.8, -3.4];
  root.add(mesh(build('jm0', b => { chassis(b, -4.8, 4.4, 2.7, 1.1, ax, R); mzktCab(b, 5.3, 2.7, R, 3.4); arch(b, 2.7, R, 3.4); fenders(b, 2.7, R, [1.8, -1.8, -3.4], .44); b.use('paint').box(2.6, 1.7, 2.9, 0, 2.35, .9, .06); for (const s of [-1, 1]) { b.decal('panelL', 2.4, 1.3, s * 1.306, 2.4, .9, 0, s * PI / 2); b.decal('caution', 1.0, .18, s * 1.31, 3.05, .9, 0, s * PI / 2); } b.use('paintD').box(2.6, .12, 4.4, 0, 1.45, -2.7, .03); for (const [x, z] of [[1.55, -4.4], [-1.55, -4.4]]) jack(b, x, z, 1.25); b.use('paint').lathe([[0, 0], [1.0, 0], [1.0, .3], [.8, .4], [0, .4]], 22, 0, 1.5, -2.7); b.use('dark').cyl(.3, .14, .6, 3.25, .9, 'y', 14); }, { ground: 1 }), m));
  const spin = new THREE.Group(); spin.position.set(0, 1.9, -2.7); root.add(spin);
  spin.add(mesh(build('jm1', b => { b.use('paint').box(1.9, .5, 1.6, 0, .25, 0, .06); b.box(.5, 2.6, .5, 0, 1.7, -.2, .05); b.use('paintD').box(2.9, .26, .3, 0, 2.5, -.1, .04);
    for (const s of [-1, 1]) { b.use('lgrey').lathe([[0, -.34], [.5, -.27], [.9, -.08], [1.15, .16], [1.17, .18], [.88, -.01], [.5, -.19], [0, -.26]], 26, s * 1.28, 2.5, .5, PI / 2); b.use('dark'); for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; b.rod([s * 1.28 + sin(a) * .85, 2.5 + cos(a) * .85, .5], [s * 1.28, 2.5, 1.3], .025); } b.use('grey').cyl(.12, .3, s * 1.28, 2.5, 1.3, 'z', 12); }
    b.use('lgrey').box(1.2, .8, .22, 0, 3.6, .1, .04); b.use('dark'); for (let i = 0; i < 5; i++) b.box(.14, .6, .04, -.44 + i * .22, 3.6, .23, .01); b.use('gun').cyl(.05, 2.2, 0, 5.0, -.1, 'y', 8); b.use('redlamp').cyl(.07, .12, 0, 6.15, -.1, 'y', 8); }), m));
  const wh = addWheels(root, m, ax.flatMap(z => [[1.1, z], [-1.1, z]]), R, .44); return { root, spin, wheels: [wh], muzzle: [], e0: 0, e1: 0 };
}
// ---------- fire control center: command shelter, relay mast, awning and generator ----------
function fcs(side) {
  const m = mat(side), root = new THREE.Group(), R = .6, ax = [2.9, -1.5, -2.9]; root.add(mesh(build('fc0', b => { chassis(b, -4.2, 3.9, 2.5, 1.05, ax, R); fmtvCab(b, 4.6, R, 2.9); arch(b, 2.5, R, 2.9); fenders(b, 2.5, R, [-1.5, -2.9], .42);
    b.use('paint').box(2.6, 2.1, 4.9, 0, 2.5, -1.75, .07); for (const s of [-1, 1]) { b.use('paintD'); for (let i = 0; i < 6; i++) b.box(.05, 1.8, .07, s * 1.31, 2.5, -3.9 + i * .86, .01); b.decal('vent', .8, .5, s * 1.308, 3.05, -.3, 0, s * PI / 2); b.decal('n5', .6, .3, s * 1.309, 3.1, -2.6, 0, s * PI / 2); } b.decal('flagA', .5, .33, 1.309, 2.5, -2.6, 0, PI / 2);
    b.use('dark').box(.9, 1.7, .04, 0, 2.4, -4.215, .02); b.use('paint').box(.8, 1.6, .05, 0, 2.4, -4.23, .02); b.use('steel').box(.05, .2, .06, .3, 2.35, -4.27, .01); for (let i = 0; i < 4; i++) b.box(.8, .05, .26, 0, 1.3 - i * .3, -4.35 - i * .2, .01); b.use('screen').box(.3, .22, .02, 0, 2.9, -4.262, 0);
    b.use('dark').box(1.1, .3, 1.0, -.5, 3.7, -.3, .05); b.decal('grille', .9, .2, -.5, 3.7, .206); b.use('lgrey').lathe([[0, .3], [.24, .26], [.36, .12], [.38, 0], [0, 0]].reverse(), 20, .7, 3.56, -.5); b.lathe([[0, .24], [.2, .2], [.3, .1], [.32, 0], [0, 0]].reverse(), 18, .7, 3.56, -1.5); antenna(b, 1.1, 3.55, .5, 2.6); antenna(b, -1.1, 3.55, .5, 3.1); antenna(b, -1.1, 3.55, -3.9, 2.2);
    // awning with a map table and screens under it
    b.use('canvas'); b.prism([[-4.1, 3.35], [.5, 3.35], [.5, 3.41], [-4.1, 3.41]], .06, 1.34, 0); for (let i = 0; i < 8; i++) { const x0 = 1.32 + i * .36, y0 = 3.38 - i * .075 - Math.sin(i / 8 * PI) * .06, x1 = x0 + .36, y1 = 3.38 - (i + 1) * .075 - Math.sin((i + 1) / 8 * PI) * .06; b.quad([x0, y0, .5], [x1, y1, .5], [x1, y1, -4.1], [x0, y0, -4.1], [.2, 1, 0]); b.quad([x0, y0 - .02, -4.1], [x1, y1 - .02, -4.1], [x1, y1 - .02, .5], [x0, y0 - .02, .5], [-.2, -1, 0]); } b.use('steel'); for (const z of [.4, -1.8, -4.0]) { b.rod([4.18, 2.76, z], [4.18, 0, z], .035, 6); b.rod([4.18, 2.7, z], [5.0, 0, z + (z ? 0 : 0)], .012, 4); }
    b.use('olive').box(1.0, .06, 2.0, 2.7, .82, -1.8, .02); b.use('steel'); for (const x of [2.3, 3.1]) for (const z of [-2.6, -1.0]) b.rod([x, .8, z], [x, 0, z], .025, 5); b.use('dark'); for (const z of [-2.4, -1.8, -1.2]) { b.box(.06, .4, .5, 2.4, 1.08, z, .02); b.use('screen').box(.02, .32, .42, 2.436, 1.08, z, 0); b.use('dark'); } for (const z of [-2.4, -1.4]) { b.use('olive').box(.42, .05, .42, 3.45, .48, z, .02); b.box(.05, .5, .42, 3.66, .74, z, .02); b.use('steel').box(.3, .44, .3, 3.45, .23, z, .01); }
    b.use('paintD').box(1.1, 1.0, 1.7, -2.6, .62, -2.9, .06); b.decal('vent', 1.2, .6, -2.045, .66, -2.9, 0, PI / 2); b.decal('hazard', 1.0, .12, -2.6, .3, -2.045); b.use('rubber').hose([[-2.2, .5, -2.0], [-1.9, .08, -1.4], [-1.5, .2, -1.0], [-1.2, 1.2, -.9]], .05, 14, 7); b.use('dark').cyl(.07, .5, -2.9, 1.35, -3.3, 'y', 10); }, { ground: 1 }), m));
  // telescoping mast with relay panels
  root.add(mesh(build('fc1', b => { b.push(-.95, 0, .9); b.use('paintD').box(.36, .5, .36, 0, 1.5, 0, .03); for (const [r, y0, y1] of [[.13, 1.3, 4.6], [.1, 4.4, 7.4], [.075, 7.2, 10], [.05, 9.8, 12]]) { b.use('steel').rod([0, y0, 0], [0, y1, 0], r, 12); b.use('dark').cyl(r + .04, .12, 0, y1, 0, 'y', 12); } b.use('dark'); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; b.rod([0, 9.9, 0], [Math.cos(a) * 4.6, .05, Math.sin(a) * 4.6], .012, 4); } b.pop(); }), m));
  const spin = new THREE.Group(); spin.position.set(-.95, 11.4, .9); root.add(spin); spin.add(mesh(build('fc2', b => { for (let i = 0; i < 3; i++) { b.push(0, 0, 0, 0, i * 2.094, 0); b.use('lgrey').box(.62, 1.25, .12, 0, .1, .3, .04); b.use('grey').box(.5, .1, .06, 0, .42, .37, .01); b.box(.5, .1, .06, 0, -.2, .37, .01); b.use('dark').rod([0, .1, 0], [0, .1, .28], .04, 6); b.pop(); } b.use('dark').rod([0, .6, 0], [0, 1.9, 0], .02, 5); b.use('redlamp').cyl(.06, .1, 0, 1.0, 0, 'y', 8); }), m));
  const wh = addWheels(root, m, ax.flatMap(z => [[1.05, z], [-1.05, z]]), R, .42); return { root, spin, wheels: [wh], muzzle: [], e0: 0, e1: 0 };
}
// ---------- inflatable decoy ----------
function decoy(side) {
  const m = mat(side), root = new THREE.Group(), blob = new THREE.Group(); root.add(blob);
  blob.add(mesh(build('dc0', b => { const puff = (w, h, d, x, y, z, rx = 0) => b.use('paint').box(w, h, d, x, y, z, Math.min(w, h, d) * .28, rx); puff(2.5, .8, 8.4, 0, .95, 0); puff(2.1, 1.3, 1.8, 0, 1.9, 3.2); for (const s of [-1, 1]) for (const j of [0, 1]) { b.push(s * .58, 2.1, -1.6, -.66); puff(1.1, 1.02, 5.6, 0, .4 + j * 1.0, 1.5); b.pop(); } for (const s of [-1, 1]) for (const z of [-2.9, -1.7]) b.use('rubber').cyl(.56, .4, s * 1.05, .56, z, 'x', 16, .56, .14); b.use('canvas'); for (const s of [-1, 1]) b.rod([s * 1.2, 1, 3], [s * 2.6, 0, 4], .015, 4); }, { ground: 1 }), m));
  root.add(mesh(build('dc1', b => { b.use('orange').box(.7, .5, .5, 2.6, .3, -2.8, .06); b.use('dark').cyl(.18, .1, 2.6, .35, -2.52, 'z', 14); b.use('canvas').hose([[2.5, .3, -2.5], [2.0, .15, -2.0], [1.3, .6, -1.6]], .12, 12, 8); for (const [x, z] of [[2.6, 4], [-2.6, 4], [2.6, -4], [-2.6, -4]]) b.use('steel').cyl(.03, .3, x, .12, z, 'y', 6); }), m)); return { root, blob, wheels: [], muzzle: [], e0: 0, e1: 0 };
}

// ======== second wave ========
function uralCab(b, zf, R, ax) { // bonneted army truck
  b.push(0, 0, zf); const zc = ax - zf;
  b.use('paint').prism([...wellPts(-1.55, -.02, .92, R, zc), [0, 1.3], [-.05, 1.62], [-1.5, 1.72]], 1.36, 0, .07); // hood
  for (const s of [-1, 1]) { b.use('paint').prism([[-1.75, .92], ...wellPts(-1.75, .02, .92, R, zc).slice(1), [.02, 1.14], [-1.0 + .0, 1.3], [-1.75, 1.3]], .5, s * .93, .04); headlight(b, s * .93, 1.06, .06, .12); b.use('amber').box(.12, .07, .06, s * 1.1, 1.24, -.1, .02); }
  b.use('dark').box(1.1, .62, .05, 0, 1.26, .0, .02); b.use('gun'); for (let i = 0; i < 11; i++) b.box(.035, .56, .05, -.5 + i * .1, 1.26, .025, .005); b.use('dark').box(2.3, .24, .16, 0, .8, .1, .05); for (const s of [-1, 1]) b.pipe(.08, .06, .03, s * .5, .72, .2, 'x', 10); b.decal('n6', .32, .16, 0, .82, .186);
  b.use('paint').prism([[-3.0, .92], [-1.55, .92], [-1.55, 1.72], [-1.75, 2.5], [-1.95, 2.62], [-3.0, 2.62]], 2.3, 0, .07); const zs = y => -1.55 - (y - 1.72) / .78 * .2; for (const s of [-1, 1]) { const x0 = s > 0 ? .05 : -1.02, x1 = s > 0 ? 1.02 : -.05; b.use('dark').panel([[x0 - .03, 1.76, zs(1.76)], [x1 + .03, 1.76, zs(1.76)], [x1 + .03, 2.44, zs(2.44)], [x0 - .03, 2.44, zs(2.44)]], .025); b.use('glass').panel([[x0 + .03, 1.81, zs(1.81) + .02], [x1 - .03, 1.81, zs(1.81) + .02], [x1 - .03, 2.39, zs(2.39) + .02], [x0 + .03, 2.39, zs(2.39) + .02]], .02);
    b.push(s * 1.15, 0, 0, 0, s * PI / 2, 0); b.decal('panel', .95, 1.5, s * 2.28, 1.74, .006); b.use('dark').box(.7, .54, .03, s * 2.24, 2.12, .004, .02); b.use('glass').box(.6, .44, .03, s * 2.24, 2.12, .016, .01); b.use('steel').box(.14, .03, .04, s * 2.55, 1.6, .02, .01); b.pop(); mirrorArm(b, s * 1.15, 1.8, -1.85, s); b.use('dark').box(.3, .05, .5, s * 1.08, .6, -2.3, .01); b.rod([s * 1.1, .92, -2.12], [s * 1.1, .6, -2.12], .015); b.rod([s * 1.1, .92, -2.48], [s * 1.1, .6, -2.48], .015); }
  b.use('paintD').cyl(.36, .06, .4, 2.65, -2.4, 'y', 18); antenna(b, -1.05, 2.6, -2.8, 2.2); b.use('lamp').cyl(.1, .14, .9, 2.74, -1.95, 'z', 12); b.pop(); }

// ---------- THAAD: eight rounds on a heavy ten-wheeler ----------
function thaad(side) {
  const m = mat(side), root = new THREE.Group(), R = .62, ax = [4.35, 2.4, -1.1, -2.5, -3.9]; root.add(mesh(build('th0', b => {
    chassis(b, -5.0, 5.0, 2.5, 1.05, ax, R); fmtvCab(b, 5.6, R, 4.35); arch(b, 2.4, R, 4.35); fenders(b, 2.5, R, [2.4, -1.1, -2.5, -3.9], .42); b.use('paint').box(2.4, 1.2, 1.5, 0, 1.95, 2.5, .05); for (const s of [-1, 1]) { b.decal('vent', .9, .5, s * 1.206, 2.15, 2.5, 0, s * PI / 2); tank(b, s * .98, .86, .75, .3, 1.5); b.decal('hazard', 3.4, .1, s * 1.256, 1.36, -2.4, 0, s * PI / 2); } b.use('dark').cyl(.3, .1, 0, 2.6, 2.5, 'y', 18);
    b.use('paintD').box(2.5, .14, 6.6, 0, 1.36, -1.7, .03); for (const [x, z] of [[1.5, -4.6], [-1.5, -4.6], [1.5, 1.45], [-1.5, 1.45]]) { b.use('paintD').box(.7, .16, .22, x * .78, 1.2, z, .02); jack(b, x, z, 1.25); } b.use('paint'); for (const s of [-1, 1]) { b.prism([[-5.0, 1.4], [-3.7, 1.4], [-4.1, 2.1], [-4.6, 2.1]], .2, s * 1.08, .04); b.use('steel').cyl(.16, .12, s * 1.2, 1.86, -4.35, 'x', 14); b.use('paint'); } b.use('dark').box(2.2, .14, .1, 0, .9, -5.0, .02); b.use('rubber').hose([[.4, 1.6, 1.7], [.5, 1.48, .8], [.4, 1.48, -2], [.4, 1.7, -3.9]], .05); }, { ground: 1 }), m));
  const elev = new THREE.Group(); elev.position.set(0, 1.86, -4.35); root.add(elev); const L = 6.4, S = .56; elev.add(mesh(build('th1', b => { b.push(0, .72, L / 2 - .5); b.use('paint').box(2.36, .12, L, 0, -.56, 0, .03);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = (i - 1.5) * S, y = (j - .5) * S; b.use('paint').lathe([[0, -L / 2], [.23, -L / 2], [.25, -L / 2 + .05], [.25, L / 2 - .16], [.265, L / 2 - .14], [.265, L / 2], [.2, L / 2]], 18, x, y, 0, PI / 2); b.use('dark').cyl(.16, .1, x, y, -L / 2 - .04, 'z', 10); }
    b.use('paintD'); for (const z of [-L / 2 + .3, -1.6, 0, 1.6, L / 2 - .4]) { b.box(2.4, .1, .22, 0, .56, z, .02); for (const s of [-1, 1]) b.box(.1, 1.2, .22, s * 1.16, 0, z, .02); b.box(2.4, .08, .22, 0, 0, z, .01); } for (const s of [-1, 1]) { b.box(.06, .12, L, s * 1.18, .3, 0, .01); b.decal('danger', 1.1, .26, s * 1.216, -.24, .8, 0, s * PI / 2); b.decal('n4', .5, .25, s * 1.216, -.24, -.8, 0, s * PI / 2); b.decal('flagA', .42, .28, s * 1.216, -.24, 2.35, 0, s * PI / 2); } b.pop(); b.use('steel').cyl(.14, 2.2, 0, 0, 0, 'x', 12); }), m));
  const pos = i => [((i & 3) - 1.5) * S, .72 + ((i >> 2) - .5) * S, L - .5 + .02], caps = capGrid(m, 'thcap', b => { b.use('nose').lathe([[.2, -.03], [.2, .03], [.14, .07], [0, .09]].reverse().map(p => p).reverse(), 16, 0, 0, 0, PI / 2); b.use('dark').box(.02, .34, .01, 0, 0, .085, 0); b.box(.34, .02, .01, 0, 0, .085, 0); }, 8, pos); elev.add(caps); ram(root, elev, m, 'th', [.6, 1.4, -1.2], [.6, .1, 2.4], .12);
  const wh = addWheels(root, m, ax.flatMap(z => [[.98, z], [-.98, z]]), R, .42); return { root, elev, caps, wheels: [wh], muzzle: Array.from({ length: 8 }, (_, i) => ({ n: elev, p: pos(i), d: [0, 0, 1] })), e0: 0, e1: -1.15 };
}
// ---------- NASAMS: six AMRAAMs on a turntable ----------
function nasams(side) {
  const m = mat(side), root = new THREE.Group(), R = .6, ax = [2.35, -1.35, -2.6]; root.add(mesh(build('ns0', b => { chassis(b, -3.6, 3.0, 2.4, 1.05, ax, R); fmtvCab(b, 3.6, R, 2.35); arch(b, 2.4, R, 2.35); fenders(b, 2.4, R, [-1.35, -2.6], .42); tank(b, .95, .82, .45, .28, 1.2); toolbox(b, -.98, .85, .45, .5, .5, 1.2, -1); b.use('paint').box(2.4, .14, 4.5, 0, 1.32, -1.4, .03); genset(b, 0, 1.38, .35, 1.7, .8, .8); b.use('paint').lathe([[0, 0], [.9, 0], [.93, .06], [.84, .2], [0, .2]], 24, 0, 1.38, -1.9); for (const [x, z] of [[1.45, -3.3], [-1.45, -3.3], [1.45, .25], [-1.45, .25]]) { b.use('paintD').box(.6, .14, .2, x * .8, 1.2, z, .02); jack(b, x, z, 1.2); } b.use('dark').box(2.2, .14, .12, 0, .8, -3.62, .02); b.decal('hazard', 1.6, .09, 0, 1.33, -3.656, 0, PI); }, { ground: 1 }), m));
  const turret = new THREE.Group(); turret.position.set(0, 1.58, -1.9); root.add(turret); turret.add(mesh(build('ns1', b => { b.use('paint').box(1.5, .18, 2.0, 0, .09, 0, .04); for (const s of [-1, 1]) { b.prism([[-1.0, .1], [.0, .1], [-.35, .9], [-.75, .9]], .16, s * .7, .03); b.use('steel').cyl(.13, .1, s * .8, .7, -.55, 'x', 14); b.use('paint'); } b.use('paintD').box(.7, .3, .5, 0, .3, .6, .03); }), m));
  const elev = new THREE.Group(); elev.position.set(0, .7, -.55); turret.add(elev); const L = 3.9, SX = .72, SY = .64; elev.add(mesh(build('ns2', b => { b.push(0, .72, .95); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = (i - 1) * SX, y = (j - .5) * SY; b.use('paint').box(SX - .06, SY - .05, L, x, y, 0, .07); b.use('paintD'); for (const z of [-1.6, -.5, .6, 1.6]) b.box(SX - .01, SY - .01, .08, x, y, z, .02); b.use('dark').box(SX - .2, SY - .2, .08, x, y, -L / 2 - .03, .02); } b.use('paintD').box(2.0, .12, 2.6, 0, -.7, -.3, .03); for (const s of [-1, 1]) { b.decal('danger', .8, .19, s * (1.5 * SX - .02), .32, .05, 0, s * PI / 2); b.decal('n1', .4, .2, s * (1.5 * SX - .02), .32, -1.05, 0, s * PI / 2); b.decal('flagA', .36, .24, s * (1.5 * SX - .02), -.32, -1.05, 0, s * PI / 2); } b.pop(); b.use('steel').cyl(.11, 1.6, 0, 0, 0, 'x', 12); }), m));
  const pos = i => [((i % 3) - 1) * SX, .72 + ((i / 3 | 0) - .5) * SY, .95 + L / 2 + .02], caps = capGrid(m, 'nscap', b => { b.use('lgrey').box(.56, .5, .05, 0, 0, 0, .04); b.use('dark').box(.4, .015, .01, 0, 0, .028, 0); b.box(.015, .36, .01, 0, 0, .028, 0); b.use('yellow').cyl(.03, .02, .2, .17, .03, 'z', 6); }, 6, pos); elev.add(caps); ram(turret, elev, m, 'ns', [.35, .25, .75], [.35, .05, 1.5], .07);
  const wh = addWheels(root, m, ax.flatMap(z => [[.96, z], [-.96, z]]), R, .42); return { root, turret, elev, caps, wheels: [wh], muzzle: Array.from({ length: 6 }, (_, i) => ({ n: elev, p: pos(i), d: [0, 0, 1] })), e0: 0, e1: -.55 };
}
// ---------- Pantsir-S1: guns and missiles on one turret ----------
function pantsir(side) {
  const m = mat(side), root = new THREE.Group(), R = .62, ax = [3.2, 1.6, -1.9, -3.4]; root.add(mesh(build('pn0', b => { chassis(b, -4.8, 4.2, 2.6, 1.08, ax, R); mzktCab(b, 5.0, 2.6, R, 3.2); arch(b, 2.6, R, 3.2); fenders(b, 2.6, R, [1.6, -1.9, -3.4], .42); b.use('paintD').box(2.6, .12, 7.2, 0, 1.42, -1.3, .03); b.use('paint').box(2.5, 1.15, 1.7, 0, 2.05, 1.3, .06); for (const s of [-1, 1]) { b.decal('panelL', 1.5, .85, s * 1.256, 2.05, 1.3, 0, s * PI / 2); toolbox(b, s * 1.0, 1.72, -.1, .5, .46, .9, s); toolbox(b, s * 1.0, 1.72, -4.1, .5, .46, 1.0, s); tank(b, s * 1.02, .9, -.1, .3, 1.4); } b.use('paint').lathe([[0, 0], [1.2, 0], [1.2, .22], [1.05, .34], [0, .34]], 26, 0, 1.48, -2.3); for (const [x, z] of [[1.5, -4.5], [-1.5, -4.5], [1.5, .7], [-1.5, .7]]) jack(b, x, z, 1.25); b.decal('hazard', 2.0, .09, 0, 1.42, -4.906, 0, PI); }, { ground: 1 }), m));
  const turret = new THREE.Group(); turret.position.set(0, 1.82, -2.3); root.add(turret); turret.add(mesh(build('pn1', b => { b.use('paint').prism([[-1.2, 0], [1.15, 0], [1.3, .5], [.95, 1.25], [-.9, 1.25], [-1.25, .6]], 1.5, 0, .08); b.box(1.2, .5, 1.0, 0, 1.45, -.45, .06); b.decal('panel', 1.0, .7, .756, .62, -.1, 0, PI / 2); b.decal('panel', 1.0, .7, -.756, .62, -.1, 0, -PI / 2); b.decal('vent', .9, .4, 0, .7, -1.256, 0, PI);
    b.use('dark').cyl(.2, .3, 0, 1.4, .9, 'z', 18); b.use('paint').box(1.0, .95, .3, 0, 1.75, .75, .08); b.use('lgrey').lathe([[.46, 0], [.46, .05], [.3, .12], [0, .15]], 26, 0, 1.75, .9, PI / 2); b.use('dark').cyl(.07, .06, 0, 1.75, 1.06, 'z', 10); b.use('seeker').box(.3, .22, .3, .0, 1.02, 1.14, .04); for (const s of [-1, 1]) b.use('steel').cyl(.18, .5, s * .92, .82, 0, 'x', 16); }), m));
  const spin = new THREE.Group(); spin.position.set(0, 1.72, -.5); turret.add(spin); spin.add(mesh(build('pn3', b => { b.use('dark').cyl(.12, .5, 0, .2, 0, 'y', 12); b.push(0, .85, .05, -.12); b.use('paint').box(1.9, .8, .2, 0, 0, 0, .05); b.use('dark').box(1.8, .7, .03, 0, 0, .11, .01); b.decal('array', 1.7, .62, 0, 0, .13); b.use('paintD'); for (let i = -2; i <= 2; i++) b.box(.06, .74, .12, i * .4, 0, -.14, .01); b.pop(); }), m));
  const elev = new THREE.Group(); elev.position.set(0, .82, 0); turret.add(elev); const L = 3.3, TP = []; for (const s of [-1, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) TP.push([s * (1.36 + i * .27), .32 + j * .27, .55]);
  elev.add(mesh(build('pn2', b => { for (const s of [-1, 1]) { b.use('paint').box(.32, .4, 1.3, s * 1.24, -.02, -.1, .05); b.use('gun').box(.3, .3, 1.5, s * 1.22, -.22, .5, .04); for (const q of [-.07, .07]) { b.use('gun').pipe(.045, 2.2, .02, s * 1.22 + q, -.22, 2.2, 'z', 10); b.pipe(.07, .3, .03, s * 1.22 + q, -.22, 3.35, 'z', 10); b.cyl(.06, .5, s * 1.22 + q, -.22, 1.45, 'z', 10); } b.use('paintD').box(.1, .9, .3, s * 1.2, .5, -.6, .02); b.box(.1, .9, .3, s * 1.2, .5, 1.2, .02); }
    for (const [x, y, z] of TP) { b.use('paint').lathe([[0, -L / 2], [.115, -L / 2], [.12, L / 2 - .1], [.13, L / 2 - .08], [.13, L / 2], [.09, L / 2]], 14, x, y, z, PI / 2); b.use('dark').cyl(.07, .06, x, y, z - L / 2 - .02, 'z', 8); } b.use('paintD'); for (const s of [-1, 1]) for (const z of [-.6, 1.2]) for (const y of [.18, .73, .99]) b.box(.6, .04, .16, s * 1.5, y, z, .01); }), m));
  const pos = i => [TP[i][0], TP[i][1], TP[i][2] + L / 2 + .01], caps = capGrid(m, 'pncap', b => { b.use('red').cyl(.1, .03, 0, 0, 0, 'z', 14); }, 12, pos); elev.add(caps); const wh = addWheels(root, m, ax.flatMap(z => [[1.05, z], [-1.05, z]]), R, .42);
  return { root, turret, elev, spin, caps, wheels: [wh], muzzle: TP.map((_, i) => ({ n: elev, p: pos(i), d: [0, 0, 1] })), guns: [[1.22, -.22, 3.5], [-1.22, -.22, 3.5]], e0: 0, e1: -.4 };
}
// ---------- Gepard: twin 35 mm on tracks ----------
function gepard(side) {
  const m = mat(side), root = new THREE.Group(), RW = .36, zs = [2.35, 1.55, .75, -.05, -.85, -1.65, -2.45]; root.add(mesh(build('gp0', b => {
    b.use('paint').prism([[-3.3, .95], [-3.45, 1.6], [3.0, 1.6], [3.5, 1.2], [2.9, .55], [-2.9, .55]], 1.9, 0, .06); b.prism([[-3.5, 1.2], [-3.45, 1.62], [2.7, 1.62], [3.45, 1.28], [3.4, 1.2]], 3.15, 0, .05); for (const s of [-1, 1]) { // track run
      const x = s * 1.32, T = []; const arc = (zc, yc, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; T.push([zc + cos(a) * r, yc + sin(a) * r]); } }; arc(3.05, .78, .38, -PI * .42, PI / 2, 7); arc(-3.05, .78, .38, PI / 2, PI * 1.42, 7); T.push([-2.6, .0], [2.6, .0]);
      for (let i = 0; i < T.length; i++) { const p = T[i], q = T[(i + 1) % T.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / .17)), a = -Math.atan2(q[1] - p[1], q[0] - p[0]); for (let k = 0; k < n; k++) { const t = (k + .5) / n; b.push(x, p[1] + (q[1] - p[1]) * t + .05, p[0] + (q[0] - p[0]) * t, a, 0, 0); b.use('gun').box(.5, .06, l / n * .82, 0, 0, 0, .012); b.use('rubber').box(.4, .1, l / n * .5, 0, 0, 0, 0); b.pop(); } }
      for (const [z, r] of [[3.05, .3], [-3.05, .32]]) { b.use('paintD').cyl(r, .34, x, .82, z, 'x', 18); b.use('steel').cyl(.1, .4, x, .82, z, 'x', 10); if (z < 0) { b.use('gun'); for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; b.box(.08, .09, .08, x, .82 + sin(a) * r, z + cos(a) * r, 0, a); } } } b.use('dark'); for (const z of [1.9, .3, -1.6]) b.cyl(.1, .36, x, 1.12, z, 'x', 10); b.use('paint').box(.04, .3, 5.6, s * 1.56, 1.28, -.2, .01); for (let i = 0; i < 6; i++) b.decal('panel', .86, .28, s * 1.582, 1.28, -2.5 + i * .92, 0, s * PI / 2); b.use('red').box(.14, .08, .04, s * 1.35, 1.46, -3.48, .01); headlight(b, s * 1.2, 1.42, 3.12, .09); toolbox(b, s * 1.3, 1.74, -2.2, .4, .24, 1.6, s); }
    b.use('dark'); b.decal('grille', 1.5, .9, 0, 1.626, -2.7, -PI / 2); b.use('glass').box(.5, .1, .06, .45, 1.66, 2.55, .02); b.use('steel').hose([[-1, 1.68, 2.6], [0, 1.7, 2.95], [1, 1.68, 2.6]], .035); b.use('paintD').cyl(1.15, .12, 0, 1.66, -.3, 'y', 26); }, { ground: 1 }), m));
  const turret = new THREE.Group(); turret.position.set(0, 1.7, -.3); root.add(turret); turret.add(mesh(build('gp1', b => { b.use('paint').prism([[-1.45, 0], [1.2, 0], [1.45, .35], [1.0, 1.05], [-1.2, 1.12], [-1.6, .6]], 1.75, 0, .08); b.use('paintD').cyl(.33, .08, -.3, 1.12, -.1, 'y', 18); b.cyl(.33, .08, .4, 1.12, -.1, 'y', 18); b.use('glass').box(.3, .12, .05, .4, 1.2, .2, .02); for (const s of [-1, 1]) { b.use('steel').cyl(.22, .34, s * .95, .6, .1, 'x', 18); b.decal('n3', .5, .25, s * .884, .72, -.75, 0, s * PI / 2); b.use('dark'); for (let i = 0; i < 4; i++) b.cyl(.05, .2, s * .8, 1.05, -1.2 + i * .13, 'y', 8); } b.use('dark').cyl(.16, .3, 0, .75, 1.3, 'z', 14); b.use('paint').box(.5, .4, .4, 0, .75, 1.35, .06); b.use('lgrey').lathe([[0, -.16], [.3, -.1], [.52, .06], [.54, .08], [.3, -.05], [0, -.1]], 24, 0, .8, 1.75, PI / 2); b.use('dark').rod([0, .8, 1.6], [0, .8, 2.05], .025); antenna(b, -.7, 1.1, -1.2, 2.2); }), m));
  const spin = new THREE.Group(); spin.position.set(0, 1.15, -1.25); turret.add(spin); spin.add(mesh(build('gp3', b => { b.use('dark').cyl(.1, .7, 0, .3, 0, 'y', 12); b.use('paintD').box(.5, .2, .3, 0, .62, 0, .04); b.use('lgrey').prism([[-.1, .7], [.12, .7], [.3, 1.35], [.22, 1.38], [-.02, 1.0]], 2.1, 0, .02); b.use('dark'); for (let i = -4; i <= 4; i++) b.box(.02, .5, .05, i * .22, 1.02, .1, 0, .35); }), m));
  const elev = new THREE.Group(); elev.position.set(0, .6, .1); turret.add(elev); elev.add(mesh(build('gp2', b => { for (const s of [-1, 1]) { b.use('paint').box(.4, .55, 2.0, s * 1.2, 0, 0, .06); b.box(.34, .4, .6, s * 1.2, 0, 1.25, .05); b.decal('panel', 1.2, .4, s * 1.406, 0, 0, 0, s * PI / 2); b.use('gun').cyl(.1, .7, s * 1.2, 0, 1.8, 'z', 14); b.pipe(.065, 2.3, .03, s * 1.2, 0, 3.0, 'z', 12); b.pipe(.1, .34, .04, s * 1.2, 0, 4.15, 'z', 12); b.use('dark').box(.18, .14, .3, s * 1.2, .2, 4.0, .02); } }), m));
  const wh = addWheels(root, m, zs.flatMap(z => [[1.32, z], [-1.32, z]]), RW, .36); wh.userData.y = .44; setWheels(wh, 0); return { root, turret, elev, spin, wheels: [wh], muzzle: [{ n: elev, p: [1.2, 0, 4.3], d: [0, 0, 1] }], guns: [[1.2, 0, 4.35], [-1.2, 0, 4.35]], e0: 0, e1: -.5 };
}
// ---------- Iron Beam: 100 kW laser ----------
function ironbeam(side) {
  const m = mat(side), root = new THREE.Group(); root.add(mesh(build('ib0', b => { semitrailer(b, -4.6, 4.6, [-3.2, -2.1], .47, 2.55, 1.15); for (const [x, z] of [[1.75, -4.2], [-1.75, -4.2], [1.75, 1.6], [-1.75, 1.6]]) { b.use('paintD').box(1, .18, .24, x * .8, .98, z, .02); jack(b, x, z, 1.05); } b.use('paint').box(2.4, 2.1, 4.4, 0, 2.28, 1.9, .05); b.use('paintD'); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.box(.05, 1.8, .14, s * 1.21, 2.28, -.0 + i * .47, .015); for (const s of [-1, 1]) { b.decal('caution', 1.5, .28, s * 1.24, 2.95, 1.9, 0, s * PI / 2); b.decal('hazard', 3.6, .1, s * 1.284, 1.1, -.4, 0, s * PI / 2); b.decal('vent', 1.1, .6, s * 1.24, 1.8, 3.3, 0, s * PI / 2); } b.decal('grille', 1.8, 1.4, 0, 2.3, 4.106); b.use('dark'); for (const z of [.7, 2.0, 3.3]) { b.cyl(.44, .12, 0, 3.38, z, 'y', 20); b.use('gun').cyl(.1, .08, 0, 3.45, z, 'y', 8); b.use('dark'); }
    b.use('paint').lathe([[0, 0], [1.1, 0], [1.1, .5], [.95, .75], [0, .75]], 28, 0, 1.2, -2.6); b.use('rubber'); for (let i = 0; i < 3; i++) b.hose([[-.5 + i * .5, 2.2, -.3], [-.5 + i * .5, 1.5, -.9], [-.3 + i * .3, 1.45, -1.6]], .09, 12, 8); ladder(b, 1.3, .25, 1.2, -.9, .4, PI / 2); }, { ground: 1 }), m));
  const turret = new THREE.Group(); turret.position.set(0, 1.95, -2.6); root.add(turret); turret.add(mesh(build('ib1', b => { b.use('lgrey').cyl(.88, .3, 0, .15, 0, 'y', 30); for (const s of [-1, 1]) { b.use('white').prism([[-.6, .25], [.6, .25], [.48, 1.6], [.2, 1.95], [-.2, 1.95], [-.48, 1.6]], .3, s * .82, .06); b.use('grey').cyl(.3, .1, s * 1.0, 1.4, 0, 'x', 20); } }), m));
  const elev = new THREE.Group(); elev.position.set(0, 1.4, 0); turret.add(elev); elev.add(mesh(build('ib2', b => { b.use('white').lathe([[0, -.7], [.4, -.68], [.6, -.5], [.66, -.2], [.66, .5], [.6, .62], [.5, .64]], 32, 0, 0, 0, PI / 2); b.use('dark').lathe([[.5, .64], [.46, .5], [0, .46]].reverse(), 28, 0, 0, 0, PI / 2); b.use('seeker').lathe([[.44, .56], [.3, .62], [0, .64]], 28, 0, 0, 0, PI / 2); b.use('grey').pipe(.68, .1, .04, 0, 0, .1, 'z', 30); b.box(.3, .3, .7, 0, .72, .1, .05); b.use('seeker').cyl(.1, .04, 0, .74, .46, 'z', 14); b.use('red').box(.02, .3, .02, 0, 0, .66, 0); }), m));
  const wh = addWheels(root, m, [-3.2, -2.1].flatMap(z => [[1.05, z], [-1.05, z]]), .47, .38); return { root, turret, elev, wheels: [wh], trailer: 6.2, muzzle: [{ n: elev, p: [0, 0, .7], d: [0, 0, 1] }], e0: 0, e1: -.6 };
}
// ---------- BrahMos: three-round vertical launcher ----------
function brahmos(side) {
  const m = mat(side), root = new THREE.Group(), R = .68, ax = [4.5, 2.4, -1.5, -3.5]; root.add(mesh(build('bh0', b => { chassis(b, -5.8, 5.4, 2.9, 1.2, ax, R); mzktCab(b, 6.3, 2.9, R, 4.5); arch(b, 2.9, R, 4.5); fenders(b, 2.9, R, [2.4, -1.5, -3.5], .48); b.use('paint').box(2.8, 1.5, 1.5, 0, 2.2, 2.6, .06); for (const s of [-1, 1]) { b.decal('panelL', 1.3, 1.1, s * 1.406, 2.2, 2.6, 0, s * PI / 2); tank(b, s * 1.15, 1.02, .45, .33, 1.6); toolbox(b, s * 1.2, 1.76, .7, .4, .44, 1.4, s); b.decal('hazard', 3.4, .1, s * 1.456, 1.48, -3.2, 0, s * PI / 2); } b.use('paintD').box(2.9, .12, 7.6, 0, 1.48, -2.0, .03); for (const [x, z] of [[1.6, -5.2], [-1.6, -5.2], [1.6, 1.2], [-1.6, 1.2]]) jack(b, x, z, 1.35); b.use('paint'); for (const s of [-1, 1]) b.prism([[-5.8, 1.5], [-4.6, 1.5], [-4.9, 2.15], [-5.5, 2.15]], .24, s * 1.25, .04); b.use('steel').cyl(.15, 2.8, 0, 1.95, -5.2, 'x', 14); b.use('dark').box(2.6, .16, .1, 0, 1.0, -5.8, .02); for (const s of [-1, 1]) b.use('red').box(.2, .12, .04, s * 1.2, 1.3, -5.84, .01); }, { ground: 1 }), m));
  const elev = new THREE.Group(); elev.position.set(0, 1.95, -5.2); root.add(elev); const L = 7.9, X = [-.88, 0, .88], Y = [.55, .95, .55]; elev.add(mesh(build('bh1', b => { b.push(0, 0, L / 2 - .6); X.forEach((x, i) => { b.use('paint').lathe([[0, -L / 2], [.36, -L / 2], [.4, -L / 2 + .06], [.4, L / 2 - .4], [.44, L / 2 - .36], [.44, L / 2], [.36, L / 2]], 24, x, Y[i], 0, PI / 2); b.use('paintD'); for (let z = -L / 2 + .4; z < L / 2 - .4; z += 1.05) b.pipe(.43, .12, .05, x, Y[i], z, 'z', 24); b.use('yellow').pipe(.406, .06, .01, x, Y[i], L / 2 - .8, 'z', 24); b.use('dark').cyl(.3, .12, x, Y[i], -L / 2 - .05, 'z', 14); }); b.use('paintD'); for (const z of [-2.8, -.4, 2.2]) { b.box(2.7, .16, .34, 0, .12, z, .03); for (const s of [-1, 1]) b.box(.12, .7, .34, s * 1.34, .42, z, .03); b.box(.7, .1, .34, 0, 1.4, z, .02); } for (const s of [-1, 1]) { b.decal('danger', 1.2, .28, s * 1.284, .55, 1.1, 0, s * PI / 2); b.decal('n5', .5, .25, s * 1.284, .55, -1.35, 0, s * PI / 2); } b.pop(); b.use('paintD').box(2.2, .3, 1.2, 0, 0, .3, .04); }), m));
  const pos = i => [X[i], Y[i], L - .6 + .02], caps = capGrid(m, 'bhcap', b => { b.use('lgrey').lathe([[.37, -.04], [.37, .03], [.28, .1], [0, .14]], 22, 0, 0, 0, PI / 2); b.use('red').box(.02, .5, .01, 0, 0, .13, 0); b.box(.5, .02, .01, 0, 0, .13, 0); }, 3, pos); elev.add(caps); ram(root, elev, m, 'bh', [.5, 1.5, -1.8], [.5, .0, 3.0], .15);
  const wh = addWheels(root, m, ax.flatMap(z => [[1.17, z], [-1.17, z]]), R, .5); return { root, elev, caps, wheels: [wh], muzzle: X.map((_, i) => ({ n: elev, p: pos(i), d: [0, 0, 1] })), e0: 0, e1: -PI / 2 };
}
// ---------- BM-21 Grad: forty tubes ----------
function grad(side) {
  const m = mat(side), root = new THREE.Group(), R = .56, ax = [2.45, -1.35, -2.6]; root.add(mesh(build('gr0', b => { chassis(b, -3.7, 3.3, 2.3, .98, ax, R); uralCab(b, 3.5, R, 2.45); fenders(b, 2.3, R, [-1.35, -2.6], .38); tank(b, .92, .78, -.1, .28, 1.2); toolbox(b, -.95, .8, -.1, .44, .44, 1.1, -1); b.use('paint').box(2.3, .12, 4.0, 0, 1.24, -1.75, .03); b.use('dark').box(2.1, .14, .1, 0, .8, -3.72, .02); b.use('rubber').cyl(.52, .34, .0, 1.86, .12, 'z', 20); b.use('paintD').cyl(.24, .36, 0, 1.86, .12, 'z', 12); b.use('paint').lathe([[0, 0], [.8, 0], [.8, .1], [.7, .18], [0, .18]], 22, 0, 1.3, -2.0); for (const s of [-1, 1]) { b.use('red').box(.16, .1, .04, s * .95, 1.05, -3.74, .01); jack(b, s * 1.15, -3.45, 1.1); } }, { ground: 1 }), m));
  const turret = new THREE.Group(); turret.position.set(0, 1.48, -2.0); root.add(turret); turret.add(mesh(build('gr1', b => { b.use('paint').box(1.5, .2, 1.7, 0, .1, 0, .04); for (const s of [-1, 1]) { b.prism([[-.8, .1], [.2, .1], [-.15, .75], [-.55, .75]], .14, s * .62, .03); b.use('steel').cyl(.12, .1, s * .72, .56, -.35, 'x', 12); b.use('paint'); } b.use('dark').box(.3, .4, .3, -.95, .5, .3, .04); b.use('paintD').box(.5, .24, .4, 0, .3, .55, .03); }), m));
  const elev = new THREE.Group(); elev.position.set(0, .56, -.35); turret.add(elev); const L = 3.1, SX = .185, SY = .2; const tp = i => [((i % 10) - 4.5) * SX, .5 + ((i / 10 | 0) - 1.5) * SY, .75]; elev.add(mesh(build('gr2', b => { for (let i = 0; i < 40; i++) { const [x, y, z] = tp(i); b.use('paint').lathe([[.062, L / 2], [.062, -L / 2], [.08, -L / 2], [.08, L / 2], [.062, L / 2]], 9, x, y, z, PI / 2); } b.use('paintD'); for (const z of [-.55, .6, 1.85]) { b.box(2.0, .05, .14, 0, .93, z, .01); b.box(2.0, .05, .14, 0, .07, z, .01); for (const s of [-1, 1]) b.box(.05, .9, .14, s * .97, .5, z, .01); } b.box(1.4, .12, 2.0, 0, -.02, .2, .03); b.use('steel').cyl(.1, 1.4, 0, 0, 0, 'x', 12); b.decal('flagB', .36, .24, .999, .5, .02, 0, PI / 2); }), m));
  const caps = capGrid(m, 'grcap', b => { b.use('olive').lathe([[.056, -.05], [.056, .0], [.03, .1], [.012, .14], [0, .14]], 8, 0, 0, 0, PI / 2); }, 40, i => { const p = tp(i); return [p[0], p[1], p[2] + L / 2 - .02]; }); elev.add(caps); ram(turret, elev, m, 'gr', [.4, .2, .65], [.4, -.05, 1.1], .06);
  const wh = addWheels(root, m, ax.flatMap(z => [[.92, z], [-.92, z]]), R, .38); return { root, turret, elev, caps, wheels: [wh], muzzle: Array.from({ length: 40 }, (_, i) => { const p = tp(i); return { n: elev, p: [p[0], p[1], p[2] + L / 2], d: [0, 0, 1] }; }), e0: 0, e1: -.7 };
}
// ---------- Bayraktar TB2 detachment ----------
function tb2(side) {
  const m = mat(side), root = new THREE.Group(); root.add(mesh(build('tb0', b => {
    b.use('concreteD').box(24, 3, 7, 0, -1.44, 7.4, .02); b.use('concrete').box(21.5, 3, 12.5, 1, -1.43, -2.2, .02); b.use('white'); for (let i = -5; i <= 5; i++) b.box(1.0, .01, .14, i * 2, .066, 7.4, 0); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.box(1.5, .01, .35, s * 10.6, .066, 5.7 + k * 1.6, 0); for (let i = -3; i <= 3; i++) for (const z of [4.1, 10.7]) { b.use('dark').cyl(.06, .16, i * 3.4, .12, z, 'y', 8); b.use('bluelamp').cyl(.05, .08, i * 3.4, .24, z, 'y', 8); }
    // framed fabric hangar with a pitched roof
    const w = 7.2, h = 2.6, rg = 4.1, ln = 8; const wall = (a, c, d, e, n) => { b.quad(a, c, d, e, n); b.quad(e, d, c, a, n.map(v => -v)); }; b.use('olive', 1.25); for (const s of [-1, 1]) { wall([s * w, 0, 0], [s * w, 0, -ln], [s * w, h, -ln], [s * w, h, 0], [s, 0, 0]); wall([s * w, h, 0], [s * w, h, -ln], [0, rg, -ln], [0, rg, 0], [s * .2, .98, 0]); } wall([-w, 0, -ln], [w, 0, -ln], [w, h, -ln], [-w, h, -ln], [0, 0, -1]); b.tri([-w, h, -ln], [w, h, -ln], [0, rg, -ln], [0, 0, 1], [0, 0, 1], [0, 0, 1]); b.tri([w, h, -ln], [-w, h, -ln], [0, rg, -ln], [0, 0, -1], [0, 0, -1], [0, 0, -1]); b.use('steel'); for (let k = 0; k <= 4; k++) { const z = -k * ln / 4; for (const s of [-1, 1]) { b.rod([s * w, 0, z], [s * w, h, z], .07, 6); b.rod([s * w, h, z], [0, rg, z], .07, 6); } b.rod([-w * .5, (h + rg) / 2, z], [w * .5, (h + rg) / 2, z], .04, 5); } for (const s of [-1, 1]) b.rod([s * w, h, 0], [s * w, h, -ln], .06, 6);
    b.push(10.2, 0, -3); b.use('paint').box(2.3, 2.1, 4.4, 0, 1.2, 0, .05); b.use('dark').box(.05, 1.5, .8, -1.16, 1.0, .9, .01); b.decal('vent', .9, .5, -1.16, 1.6, -.9, 0, -PI / 2); b.use('grey').box(.7, .5, .7, 0, 2.5, -1.2, .05); antenna(b, .8, 2.25, 1.6, 3.6); antenna(b, -.8, 2.25, 1.6, 3); b.use('white').lathe([[0, -.2], [.4, -.14], [.7, .1], [.72, .12], [.4, -.08], [0, -.13]], 22, 0, 2.9, .5, PI * .3); b.use('dark').rod([0, 2.2, .5], [0, 2.8, .5], .06); b.pop(); b.use('wood').box(1.2, .7, .8, -8.6, .42, 1.6, .02); b.box(1.2, .7, .8, -8.6, 1.13, 1.7, .02, 0, .2); b.use('blue').cyl(.26, .8, -8.4, .47, .3, 'y', 14); b.use('red').cyl(.12, .5, 8.0, .32, 1.0, 'y', 10); }, { ground: 1 }), m));
  const plane = makeMissile('tb2', side), slot = new THREE.Group(); slot.position.set(0, .98, -3.7); slot.add(plane); root.add(slot); return { root, stock: [plane], slot, muzzle: [{ n: root, p: [0, 1.2, 9], d: [1, .12, 0] }], e0: 0, e1: 0, wheels: [], fixed: 1 };
}

// ======== third wave ========
// smooth lofted body through superellipse sections [z, halfWidth, halfHeight, yCentre, squareness]
function loft(b, S, seg = 20) { if (LOD.lo) seg = Math.max(8, seg >> 1);
  const pt = (s, i) => { const a = i / seg * PI * 2, c = cos(a), d = sin(a), p = 2 / (s[4] || 2), x = Math.sign(c) * Math.pow(Math.abs(c), p) * s[1], y = Math.sign(d) * Math.pow(Math.abs(d), p) * s[2]; return [x, y + s[3], s[0]]; };
  const nr = (k, i) => { const s = S[k], a = i / seg * PI * 2, q = S[Math.max(0, k - 1)], r = S[Math.min(S.length - 1, k + 1)], dz = r[0] - q[0] || 1, sl = -((r[1] + r[2]) - (q[1] + q[2])) / 2 / dz; const n = 2 / (s[4] || 2), c = cos(a), d = sin(a); let x = Math.sign(c) * Math.pow(Math.abs(c), 2 - n) / Math.max(.02, s[1]), y = Math.sign(d) * Math.pow(Math.abs(d), 2 - n) / Math.max(.02, s[2]); const l = Math.hypot(x, y) || 1; return [x / l, y / l - (r[3] - q[3]) / dz * 0, sl]; };
  for (let k = 0; k < S.length - 1; k++) for (let i = 0; i < seg; i++) b.quad(pt(S[k], i), pt(S[k], i + 1), pt(S[k + 1], i + 1), pt(S[k + 1], i), nr(k, i), nr(k, i + 1), nr(k + 1, i + 1), nr(k + 1, i));
  for (const [s, f] of [[S[0], -1], [S[S.length - 1], 1]]) for (let i = 1; i < seg - 1; i++) { const A = pt(s, 0), B = pt(s, i), C = pt(s, i + 1), n = [0, 0, f]; f > 0 ? b.tri(A, B, C, n, n, n) : b.tri(A, C, B, n, n, n); }
}
// thin lifting surface: root and tip chords in the XZ plane; mirrored by caller
function surf(b, x0, zl0, c0, y0, x1, zl1, c1, y1, t = .05) { const A = [x0, y0, zl0], B = [x1, y1, zl1], C = [x1, y1, zl1 - c1], D = [x0, y0, zl0 - c0], u = [0, t, 0], add = (p, q, k) => [p[0], p[1] + q * k, p[2]]; const m0 = [x0, y0 + t, zl0 - c0 * .35], m1 = [x1, y1 + t * .5, zl1 - c1 * .35], w0 = [x0, y0 - t, zl0 - c0 * .35], w1 = [x1, y1 - t * .5, zl1 - c1 * .35], s = x1 > x0 ? 1 : -1, Q = (a, c, d, e, n) => s > 0 ? b.quad(a, c, d, e, n) : b.quad(e, d, c, a, n); Q(A, B, m1, m0, [0, 1, .18]); Q(m0, m1, C, D, [0, 1, -.08]); Q(w0, w1, B, A, [0, -1, .18]); Q(D, C, w1, w0, [0, -1, -.08]); Q(B, w1, C, m1, [s, 0, 0]); }

// ---------- Arrow 3 ----------
function arrow3(side) {
  const m = mat(side), root = new THREE.Group(), L = 7.2, S = .8; root.add(mesh(build('ar0', b => { semitrailer(b, -5.6, 5.8, [-4.4, -3.2, -2.0], .47, 2.6, 1.15); for (const [x, z] of [[1.85, -5.1], [-1.85, -5.1], [1.85, 1.6], [-1.85, 1.6]]) { b.use('paintD').box(1.1, .2, .26, x * .78, .98, z, .02); jack(b, x, z, 1.05); b.use('paintD').rod([x * .55, 1.5, z], [x * .98, 1.05, z], .05); } b.use('paint').box(2.3, 1.5, 1.7, 0, 1.95, 4.4, .06); for (const s of [-1, 1]) { b.decal('vent', 1.1, .6, s * 1.156, 2.2, 4.4, 0, s * PI / 2); b.decal('hazard', 4.4, .1, s * 1.31, 1.1, -.2, 0, s * PI / 2); } b.decal('grille', 1.6, 1, 0, 1.95, 5.256); b.use('dark').cyl(.4, .1, 0, 2.74, 4.4, 'y', 18); antenna(b, .9, 2.7, 3.8, 2.8); toolbox(b, .85, 1.5, 2.7, .7, .6, 1.1, 1); toolbox(b, -.85, 1.5, 2.7, .7, .6, 1.1, -1); b.use('paint'); for (const s of [-1, 1]) { b.prism([[-5.6, 1.15], [-4.0, 1.15], [-4.6, 2.1], [-5.2, 2.1]], .24, s * 1.14, .04); b.use('steel').cyl(.19, .13, s * 1.28, 1.86, -4.9, 'x', 16); b.use('paint'); } b.use('rubber'); for (let i = 0; i < 4; i++) b.hose([[-.45 + i * .3, 1.5, 3.4], [-.4 + i * .26, 1.26, 2.0], [-.4 + i * .26, 1.26, -2], [-.4 + i * .26, 1.7, -4.4]], .045); b.use('concrete').box(2.6, .12, 1.8, 0, .06, -6.3, .03); }, { ground: 1 }), m));
  const elev = new THREE.Group(); elev.position.set(0, 1.86, -4.9); root.add(elev); elev.add(mesh(build('ar1', b => { b.push(0, .95, L / 2 - .6); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = (i - 1) * S, y = (j - .5) * S; b.use('paint').lathe([[0, -L / 2], [.34, -L / 2], [.365, -L / 2 + .05], [.365, L / 2 - .22], [.385, L / 2 - .2], [.385, L / 2], [.3, L / 2]], 22, x, y, 0, PI / 2); b.use('paintD'); for (let z = -L / 2 + .5; z < L / 2 - .3; z += 1.3) b.pipe(.39, .1, .04, x, y, z, 'z', 22); b.use('dark').cyl(.26, .1, x, y, -L / 2 - .04, 'z', 12); b.use('red').pipe(.37, .05, .01, x, y, L / 2 - .55, 'z', 22); } b.use('paintD'); for (const z of [-2.6, -.4, 2.1]) { b.box(2.5, .12, .3, 0, .82, z, .03); b.box(2.5, .16, .3, 0, -.84, z, .03); for (const s of [-1, 1]) b.box(.12, 1.7, .3, s * 1.24, 0, z, .03); } for (const s of [-1, 1]) { b.decal('danger', 1.3, .3, s * 1.17, .4, .85, 0, s * PI / 2); b.decal('n2', .56, .28, s * 1.17, .4, -1.5, 0, s * PI / 2); b.decal('flagA', .5, .33, s * 1.17, -.4, -1.5, 0, s * PI / 2); } b.box(2.2, .14, L * .8, 0, -.95, -.3, .03); b.pop(); b.use('steel').cyl(.17, 2.4, 0, 0, 0, 'x', 14); }), m));
  const pos = i => [((i % 3) - 1) * S, .95 + ((i / 3 | 0) - .5) * S, L - .6 + .02], caps = capGrid(m, 'arcap', b => { b.use('nose').lathe([[.31, -.03], [.31, .03], [.2, .09], [0, .12]], 20, 0, 0, 0, PI / 2); b.use('blue').box(.03, .44, .01, 0, 0, .11, 0); b.box(.44, .03, .01, 0, 0, .11, 0); }, 6, pos); elev.add(caps); ram(root, elev, m, 'ar', [.8, 1.3, -1.0], [.8, .2, 3.4], .15);
  const wh = addWheels(root, m, [-4.4, -3.2, -2.0].flatMap(z => [[1.06, z], [-1.06, z]]), .47, .38); return { root, elev, caps, wheels: [wh], trailer: 7.4, muzzle: Array.from({ length: 6 }, (_, i) => ({ n: elev, p: pos(i), d: [0, 0, 1] })), e0: 0, e1: -PI / 2 };
}
// ---------- S-400: tractor and four-tube semi-trailer ----------
function s400(side) {
  const m = mat(side), root = new THREE.Group(), R = .62, ax = [5.2, 2.9, 1.6]; root.add(mesh(build('s40', b => { chassis(b, .9, 6.2, 2.6, 1.05, ax, R); mzktCab(b, 7.0, 2.7, R, 5.2); arch(b, 2.7, R, 5.2); fenders(b, 2.6, R, [2.9, 1.6], .42); tank(b, 1.05, .9, 4.05, .3, 1.1); tank(b, -1.05, .9, 4.05, .3, 1.1); semitrailer(b, -7.2, 3.2, [-5.6, -4.3, -3.0], .47, 2.7, 1.42); b.use('paint').box(2.5, 1.1, 1.3, 0, 2.05, 2.4, .05); for (const s of [-1, 1]) { b.decal('vent', .8, .5, s * 1.256, 2.1, 2.4, 0, s * PI / 2); toolbox(b, s * 1.05, 1.1, -.6, .5, .5, 1.6, s); b.decal('hazard', 4, .1, s * 1.36, 1.38, -4.2, 0, s * PI / 2); } for (const [x, z] of [[1.75, -6.7], [-1.75, -6.7], [1.75, .6], [-1.75, .6]]) { b.use('paintD').box(.8, .18, .24, x * .82, 1.22, z, .02); jack(b, x, z, 1.35); } b.use('paint'); for (const s of [-1, 1]) b.prism([[-7.2, 1.45], [-5.9, 1.45], [-6.2, 2.2], [-6.9, 2.2]], .24, s * 1.2, .04); b.use('steel').cyl(.16, 2.8, 0, 2.0, -6.55, 'x', 14); }, { ground: 1 }), m));
  const elev = new THREE.Group(); elev.position.set(0, 2.0, -6.55); root.add(elev); const L = 8.2; elev.add(mesh(build('s41', b => { b.push(0, .72, L / 2 - .7); for (const [x, y] of TUBE) { b.use('paint').lathe([[0, -L / 2], [.47, -L / 2], [.51, -L / 2 + .07], [.51, L / 2 - .5], [.55, L / 2 - .46], [.55, L / 2], [.46, L / 2]], 26, x, y, 0, PI / 2); b.use('paintD'); for (const z of [-3.2, -1.1, 1.1, 3.0]) b.pipe(.54, .16, .05, x, y, z, 'z', 26); b.use('yellow').pipe(.515, .05, .01, x, y, 2.4, 'z', 26); b.use('dark').cyl(.36, .14, x, y, -L / 2 - .06, 'z', 16); } b.use('paintD'); for (const z of [-2.2, .1, 2.0]) { b.box(2.3, .16, .4, 0, .54, z, .03); b.box(2.3, .18, .4, 0, -.58, z, .03); b.box(1.3, .12, .4, 0, 1.66, z, .03); } for (const s of [-1, 1]) { b.box(.1, .16, L * .8, s * 1.1, .54, 0, .02); b.decal('danger', 1.2, .28, s * 1.076, 1.08, .3, 0, s * PI / 2); b.decal('n7', .56, .28, s * 1.076, 1.08, -2.1, 0, s * PI / 2); b.decal('flagB', .44, .3, s * 1.076, 0, -2.1, 0, s * PI / 2); } b.pop(); b.use('paintD').box(2.1, .4, 1.4, 0, .02, .3, .05); }), m));
  const pos = i => [TUBE[i][0], .72 + TUBE[i][1], L - .7 + .02], caps = capGrid(m, 's4cap', b => { b.use('lgrey').lathe([[.46, -.04], [.46, .04], [.34, .12], [0, .16]], 24, 0, 0, 0, PI / 2); b.use('dark').pipe(.3, .05, .03, 0, 0, .12, 'z', 20); b.use('red').cyl(.08, .04, 0, 0, .17, 'z', 10); }, 4, pos); elev.add(caps); ram(root, elev, m, 's4', [.5, 1.6, -2.6], [.5, .15, 3.7], .16);
  const wh = addWheels(root, m, ax.flatMap(z => [[1.1, z], [-1.1, z]]), R, .42), w2 = addWheels(root, m, [-5.6, -4.3, -3.0].flatMap(z => [[1.1, z], [-1.1, z]]), .47, .38); w2.userData.y = .47; return { root, elev, caps, wheels: [wh, w2], muzzle: [0, 1, 2, 3].map(i => ({ n: elev, p: pos(i), d: [0, 0, 1] })), e0: 0, e1: -PI / 2 };
}
// shared tracked running gear
function tracks(b, x, W, zf, zr, rw, top) { const T = [], arc = (zc, yc, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; T.push([zc + cos(a) * r, yc + sin(a) * r]); } }; arc(zf, top, .36, -PI * .42, PI / 2, 7); arc(zr, top, .36, PI / 2, PI * 1.42, 7); T.push([zr + .5, 0], [zf - .5, 0]); for (let i = 0; i < T.length; i++) { const p = T[i], q = T[(i + 1) % T.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / .17)), a = -Math.atan2(q[1] - p[1], q[0] - p[0]); for (let k = 0; k < n; k++) { const t = (k + .5) / n; b.push(x, p[1] + (q[1] - p[1]) * t + .05, p[0] + (q[0] - p[0]) * t, a, 0, 0); b.use('gun').box(W, .06, l / n * .82, 0, 0, 0, .012); b.use('rubber').box(W * .8, .1, l / n * .5, 0, 0, 0, 0); b.pop(); } } for (const z of [zf, zr]) { b.use('paintD').cyl(.29, W * .7, x, top + .03, z, 'x', 18); b.use('steel').cyl(.1, W * .8, x, top + .03, z, 'x', 10); } }
// ---------- M270 with ATACMS ----------
function atacms(side) {
  const m = mat(side), root = new THREE.Group(), zs = [2.35, 1.4, .45, -.5, -1.45, -2.4]; root.add(mesh(build('at0', b => { for (const s of [-1, 1]) { tracks(b, s * 1.22, .52, 3.05, -3.05, .36, .74); b.use('paint').box(.5, .1, 6.6, s * 1.25, 1.34, -.1, .02); b.use('dark'); for (const z of [1.5, -.2, -1.8]) b.cyl(.1, .3, s * 1.2, 1.06, z, 'x', 10); toolbox(b, s * 1.22, 1.56, -2.3, .5, .34, 1.6, s); } b.use('paint').prism([[-3.4, .55], [3.2, .55], [3.6, .95], [3.5, 1.42], [-3.4, 1.42]], 1.9, 0, .05);
    b.use('paint').prism([[1.5, 1.4], [3.55, 1.4], [3.62, 1.75], [3.25, 2.55], [3.05, 2.66], [1.5, 2.66]], 2.7, 0, .07); const zf = y => 3.62 - (y - 1.75) / .8 * .37; for (let i = 0; i < 3; i++) { const x0 = -1.2 + i * .82, x1 = x0 + .76; b.use('dark').panel([[x0 - .02, 1.84, zf(1.84)], [x1 + .02, 1.84, zf(1.84)], [x1 + .02, 2.48, zf(2.48)], [x0 - .02, 2.48, zf(2.48)]].map(p => p), .025); b.use('glass').panel([[x0 + .04, 1.9, zf(1.9) + .02], [x1 - .04, 1.9, zf(1.9) + .02], [x1 - .04, 2.42, zf(2.42) + .02], [x0 + .04, 2.42, zf(2.42) + .02]], .02); } for (const s of [-1, 1]) { b.push(s * 1.35, 0, 0, 0, s * PI / 2, 0); b.decal('panel', 1.1, 1.1, -s * 2.45, 2.02, .006); b.use('dark').box(.7, .48, .03, -s * 2.5, 2.24, .004, .02); b.use('glass').box(.6, .38, .03, -s * 2.5, 2.24, .016, .01); b.pop(); headlight(b, s * 1.05, 1.56, 3.6, .1); mirrorArm(b, s * 1.35, 1.95, 3.0, s); } b.use('paintD').cyl(.34, .08, .5, 2.7, 2.2, 'y', 18); antenna(b, -1.1, 2.66, 1.7, 2.6); antenna(b, 1.1, 2.66, 1.7, 2.2); b.use('dark').box(2.4, .9, .12, 0, 1.95, 1.42, .02); b.decal('grille', 1.7, .7, 0, 1.95, 1.354, 0, PI); b.decal('n1', .4, .2, .7, 1.16, 3.57, -.1); b.use('paint').lathe([[0, 0], [1.05, 0], [1.05, .14], [.9, .22], [0, .22]], 24, 0, 1.42, -1.6); b.use('red'); for (const s of [-1, 1]) b.box(.16, .1, .04, s * .85, 1.2, -3.42, .01); }, { ground: 1 }), m));
  const turret = new THREE.Group(); turret.position.set(0, 1.64, -1.6); root.add(turret); turret.add(mesh(build('at1', b => { b.use('paint').box(2.3, .22, 2.6, 0, .11, .1, .04); for (const s of [-1, 1]) { b.prism([[-1.3, .1], [.1, .1], [-.4, .95], [-1.0, .95]], .2, s * 1.1, .03); b.use('steel').cyl(.15, .12, s * 1.22, .7, -.7, 'x', 14); b.use('paint'); } }), m));
  const elev = new THREE.Group(); elev.position.set(0, .7, -.7); turret.add(elev); const L = 4.3; elev.add(mesh(build('at2', b => { b.push(0, .72, 1.15); b.use('paint').box(2.9, .12, L, 0, .72, 0, .03); for (const s of [-1, 0, 1]) b.box(s ? .12 : .1, 1.4, L * .98, s * 1.4, .02, 0, .03); b.box(2.9, .12, L * .9, 0, -.7, -.1, .03); for (const s of [-1, 1]) { b.use('olive').box(1.2, 1.2, L - .1, s * .7, 0, 0, .05); b.use('dark'); for (const z of [-1.7, 0, 1.7]) b.box(1.24, 1.24, .1, s * .7, 0, z, .02); b.box(1.0, 1.0, .06, s * .7, 0, -L / 2 + .02, .02); b.decal('danger', 1.2, .28, s * 1.466, .3, .4, 0, s * PI / 2); b.decal('n1', .5, .25, s * 1.466, .3, -.9, 0, s * PI / 2); b.decal('flagA', .44, .3, s * 1.466, -.3, -.9, 0, s * PI / 2); } b.use('paintD').box(.6, .18, 1.1, 0, .86, -.9, .03); b.pop(); b.use('steel').cyl(.13, 2.3, 0, 0, 0, 'x', 12); }), m));
  const pos = i => [(i - .5) * 1.4, .72, 1.15 + L / 2 - .02], caps = capGrid(m, 'atcap', b => { b.use('olive').box(1.14, 1.14, .07, 0, 0, 0, .04); b.use('dark'); for (let i = 0; i < 6; i++) b.pipe(.16, .02, .02, ((i % 3) - 1) * .36, ((i / 3 | 0) - .5) * .46, .04, 'z', 16); b.use('yellow').box(.8, .04, .01, 0, 0, .045, 0); }, 2, pos); elev.add(caps); ram(turret, elev, m, 'at', [.6, .25, .9], [.6, .0, 1.7], .09);
  const wh = addWheels(root, m, zs.flatMap(z => [[1.22, z], [-1.22, z]]), .34, .34, build('roadw', b => { b.use('rubber').lathe([[.24, -.16], [.335, -.16], [.345, -.14], [.345, -.05], [.27, -.03], [.27, .03], [.345, .05], [.345, .14], [.335, .16], [.24, .16]], 26, 0, 0, 0, 0, 0, -PI / 2); b.use('paint').lathe([[.25, .155], [.22, .1], [.12, .1], [.1, .15], [0, .15]], 26, 0, 0, 0, 0, 0, -PI / 2); b.use('dark').lathe([[0, -.1], [.2, -.1], [.25, -.155]], 20, 0, 0, 0, 0, 0, -PI / 2); b.use('steel'); for (let i = 0; i < 6; i++) b.cyl(.016, .03, .11, sin(i * 1.047) * .17, cos(i * 1.047) * .17, 'x', 6); }, { noAO: 1 })); wh.userData.y = .42; setWheels(wh, 0); return { root, turret, elev, caps, wheels: [wh], muzzle: [0, 1].map(i => ({ n: elev, p: pos(i), d: [0, 0, 1] })), e0: 0, e1: -.95 };
}
// ---------- F-16 with Storm Shadow: shelter at the back, runway straight out of the door ----------
const f16base = (type, Rr, spare) => side => {
  const m = mat(side), root = new THREE.Group(); root.add(mesh(build('fb0' + type, b => { const wx = Rr - 6.1;
    b.use('asphalt').box(9.4, 3, 33, 0, -1.44, 6, .02); b.use('concrete').box(21 + wx * 2.2, 3, 17, 0, -1.43, -13, .02); b.use('concreteD'); for (const s of [-1, 1]) b.box(.5, 3, 33, s * 4.9, -1.45, 6, .02);
    b.use('white'); for (let z = -3; z <= 17; z += 2.4) b.box(.18, .01, 1.35, 0, .066, z, 0); for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) b.box(.42, .01, 2.2, s * (1.2 + k * .85), .066, 20.8, 0); b.box(.12, .01, 27, s * 4.3, .066, 6, 0); b.box(.9, .01, 2.6, s * 2, .066, 14.6, 0); } b.use('yellow').box(.14, .01, 12, 0, .078, -10.5, 0); b.use('dark'); for (const s of [-.95, .95]) b.box(.3, .008, 12, s, .068, 9, 0);
    for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) { b.use('dark').cyl(.07, .16, s * 5.4, .12, -4 + i * 3.2, 'y', 8); b.use('bluelamp').cyl(.06, .08, s * 5.4, .24, -4 + i * 3.2, 'y', 8); } b.use('redlamp'); for (let i = -4; i <= 4; i++) b.cyl(.07, .1, i * .95, .12, 22.3, 'y', 8);
    // hardened aircraft shelter: thick ribbed arch, sliding blast doors, earth banked against the sides
    const seg = 18, ln = 13.2, H = type === 'f16' ? .8 : 4.9 / Rr, z0 = -6.2, o = 1.09; for (let i = 0; i < seg; i++) { const a = PI * i / seg, c = PI * (i + 1) / seg, p = [cos(a) * Rr, sin(a) * Rr * H], q = [cos(c) * Rr, sin(c) * Rr * H], P = p.map(v => v * o), Q = q.map(v => v * o), np = [cos(a), sin(a) * 1.2, 0], nq = [cos(c), sin(c) * 1.2, 0], ng = v => v.map(x => -x); b.use('concrete', .95); b.quad([...P, z0 - ln], [...Q, z0 - ln], [...Q, z0], [...P, z0], np, nq, nq, np); b.quad([...p, z0], [...P, z0], [...Q, z0], [...q, z0], [0, 0, 1]); b.use('concreteD'); b.quad([...p, z0], [...q, z0], [...q, z0 - ln + .3], [...p, z0 - ln + .3], ng(np), ng(nq), ng(nq), ng(np)); b.use('concrete', .9); b.tri([0, 0, z0 - ln], [...Q, z0 - ln], [...P, z0 - ln], [0, 0, -1], [0, 0, -1], [0, 0, -1]); b.tri([0, 0, z0 - ln + .3], [...p, z0 - ln + .3], [...q, z0 - ln + .3], [0, 0, 1], [0, 0, 1], [0, 0, 1]); b.use('concreteD'); for (let k = 0; k <= 5; k++) b.rod([P[0] * 1.015, P[1] * 1.015, z0 - .2 - k * (ln - .4) / 5], [Q[0] * 1.015, Q[1] * 1.015, z0 - .2 - k * (ln - .4) / 5], .16, 6); }
    for (const s of [-1, 1]) { b.use('green', 1.4).prism([[z0 - ln, 0], [z0 - .8, 0], [z0 - 1.6, 2.1], [z0 - ln + .6, 2.1]], 1.9, s * (7.1 + wx), .35); b.use('paint').box(2.6, 4.4, .5, s * (7.7 + wx), 2.25, z0 + .5, .06); b.decal('hazard', 2.3, .22, s * (7.7 + wx), .45, z0 + .756); b.decal('n5', .8, .4, s * (7.7 + wx), 3.4, z0 + .756); b.use('steel').box(3.4, .08, .5, s * (7.4 + wx), .06, z0 + .5, 0); b.use('lamp').box(.5, .16, .08, s * (5.6 + wx), 4.6, z0 + .08, .02); }
    b.use('dark').cyl(.05, 5, 7.6 + wx, 2.5, -3.6, 'y', 8); b.use('orange').lathe([[.28, 0], [.12, 1.1]], 12, 7.6 + wx, 4.8, -3.6, PI / 2 + .25);
    // ordnance trolley with a spare Storm Shadow, fuel bowser, floodlights
    b.push(-6.9, 0, -2.6, 0, .35, 0); b.use('yellow').box(.9, .16, 3.2, 0, .5, 0, .03); for (const s of [-1, 1]) for (const z of [-1.2, 1.2]) b.use('rubber').cyl(.2, .14, s * .5, .2, z, 'x', 12); b.push(0, .92, 0); MISS[spare](b); if (type === 'f16') MISS.ssfold(b); b.pop(); b.pop();
    b.push(6.9, 0, .6, 0, -.12, 0); b.use('olive', 1.2).cyl(.75, 3, 0, 1.35, -.6, 'z', 20, .75, .1); b.use('paint').box(1.7, 1.3, 1.2, 0, 1.15, 1.7, .08); b.use('glass').box(1.4, .5, .04, 0, 1.5, 2.31, .02); b.use('dark').box(1.4, .2, 4.4, 0, .5, 0, .03); for (const s of [-1, 1]) for (const z of [-1.5, 1.5]) b.use('rubber').cyl(.38, .26, s * .7, .38, z, 'x', 14); b.decal('danger', 1.4, .32, .756, 1.4, -.6, 0, PI / 2); b.pop(); for (const s of [-1, 1]) { b.use('dark').cyl(.07, 6, s * (9.8 + wx), 3, -4.9, 'y', 8); b.box(1.5, .28, .18, s * (9.8 + wx), 6, -4.9, .03); b.use('lamp'); for (const q of [-.5, 0, .5]) b.box(.36, .2, .04, s * (9.8 + wx) + q, 6, -4.79, .01); } }, { ground: 1 }), m));
  const plane = makeMissile(type, side), slot = new THREE.Group(); slot.position.set(0, 1.44, -13.2); slot.add(plane); root.add(slot); return { root, stock: [plane], slot, muzzle: [{ n: root, p: [0, 1.2, 9], d: [1, .12, 0] }], e0: 0, e1: 0, wheels: [], fixed: 1 };
};

// ======== warships ========  about a third of true length, so they fit the strait
const hull = (b, S, y0, paint) => { // S: [z, half beam at deck, half beam at waterline, deck height]
  const n = S.length; for (let k = 0; k < n - 1; k++) for (const s of [-1, 1]) { const [z0, d0, w0, h0] = S[k], [z1, d1, w1, h1] = S[k + 1], A = [s * w0, y0, z0], B = [s * d0, h0, z0], C = [s * d1, h1, z1], D = [s * w1, y0, z1], nx = s, ny = -.25, nz = (d0 - d1) / (z1 - z0) * 1, N = [nx, ny, nz], bt = .55, mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), t0 = (bt - y0) / (h0 - y0), t1 = (bt - y0) / (h1 - y0), E = mix(A, B, t0), F = mix(D, C, t1); b.use('red', .55); s < 0 ? b.quad(D, F, E, A, N) : b.quad(A, E, F, D, N); b.use('dark'); const t2 = t0 + .32 / (h0 - y0), t3 = t1 + .32 / (h1 - y0), E2 = mix(A, B, t2), F2 = mix(D, C, t3); s < 0 ? b.quad(F, F2, E2, E, N) : b.quad(E, E2, F2, F, N); b.use(paint); s < 0 ? b.quad(F2, C, B, E2, N) : b.quad(E2, B, C, F2, N); }
  b.use('grey', .62); for (let k = 0; k < n - 1; k++) { const [z0, d0, , h0] = S[k], [z1, d1, , h1] = S[k + 1]; b.quad([-d0, h0, z0], [-d1, h1, z1], [d1, h1, z1], [d0, h0, z0], [0, 1, 0]); } const [z, d, w, h] = S[0]; b.use(paint); b.quad([-w, y0, z], [-d, h, z], [d, h, z], [w, y0, z], [0, 0, -1]); b.quad([w, y0, z + .01], [d, h, z + .01], [-d, h, z + .01], [-w, y0, z + .01], [0, 0, 1]);
  b.use('dark'); for (let k = 0; k < n - 1; k++) for (const s of [-1, 1]) { const [z0, d0, , h0] = S[k], [z1, d1, , h1] = S[k + 1], m = Math.max(1, Math.round((z1 - z0) / 1.3)); for (let j = 0; j < m; j++) { const t = j / m, x = s * (d0 + (d1 - d0) * t - .06), y = h0 + (h1 - h0) * t, zz = z0 + (z1 - z0) * t; b.rod([x, y, zz], [x, y + .42, zz], .014, 3); } b.rod([s * (d0 - .06), h0 + .42, z0], [s * (d1 - .06), h1 + .42, z1], .012, 3); b.rod([s * (d0 - .06), h0 + .22, z0], [s * (d1 - .06), h1 + .22, z1], .01, 3); }
};
// slab-sided deckhouse with walls leaning in; [z0, z1] on deck, height, half width, lean
const house = (b, z0, z1, y, h, w, lean = .12, lz = lean) => { const k = h * lean, q = h * lz, A = [[-w, y, z0], [w, y, z0], [w, y, z1], [-w, y, z1]], T = [[-w + k, y + h, z0 + q], [w - k, y + h, z0 + q], [w - k, y + h, z1 - q], [-w + k, y + h, z1 - q]]; b.quad(A[1], A[0], T[0], T[1], [0, lz, -1]); b.quad(A[2], A[1], T[1], T[2], [1, lean, 0]); b.quad(A[3], A[2], T[2], T[3], [0, lz, 1]); b.quad(A[0], A[3], T[3], T[0], [-1, lean, 0]); b.quad(T[0], T[3], T[2], T[1], [0, 1, 0]); };
// the same with its corners cut off, for ships that wear their radars on them
const house8 = (b, z0, z1, y, h, w, c, lean) => { const R = k => [[-w + c, z0], [w - c, z0], [w, z0 + c], [w, z1 - c], [w - c, z1], [-w + c, z1], [-w, z1 - c], [-w, z0 + c]].map(([x, z]) => { const cx = 0, cz = (z0 + z1) / 2, l = Math.hypot(x - cx, z - cz); return [x - Math.sign(x) * k * Math.min(1, Math.abs(x) / w + .35), z - Math.sign(z - cz) * k * Math.min(1, Math.abs(z - cz) / ((z1 - z0) / 2) + .1)]; }), A = R(0), T = R(h * lean); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, a = [A[i][0], y, A[i][1]], d = [A[j][0], y, A[j][1]], e = [T[j][0], y + h, T[j][1]], f = [T[i][0], y + h, T[i][1]], nx = A[j][1] - A[i][1], nz = -(A[j][0] - A[i][0]); b.quad(d, a, f, e, [nx, Math.hypot(nx, nz) * lean, nz]); } for (let i = 1; i < 7; i++) b.tri([T[0][0], y + h, T[0][1]], [T[i + 1][0], y + h, T[i + 1][1]], [T[i][0], y + h, T[i][1]], [0, 1, 0], [0, 1, 0], [0, 1, 0]); };
const vls = (b, x0, z0, nx, nz, y, c = .5) => { b.use('grey', .8).box(nx * c + .24, .1, nz * c + .24, x0, y + .03, z0, .02); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { b.use('lgrey', .8).box(c * .84, .05, c * .84, x0 + (i - (nx - 1) / 2) * c, y + .1, z0 + (j - (nz - 1) / 2) * c, .015); b.use('dark').box(c * .1, .02, c * .5, x0 + (i - (nx - 1) / 2) * c, y + .135, z0 + (j - (nz - 1) / 2) * c, 0); } };
const boatRack = (b, x, y, z) => { b.use('orange').box(.5, .22, 1.7, x, y + .25, z, .08); b.use('dark').box(.34, .1, .7, x, y + .38, z, .03); b.use('steel').rod([x, y, z - .5], [x, y + .9, z - .5], .03, 4); b.rod([x, y, z + .5], [x, y + .9, z + .5], .03, 4); };
const phalanx = (m, key, ak) => { const turret = new THREE.Group(); turret.add(mesh(build(key + 'T', b => { b.use('lgrey').lathe([[0, 0], [.5, 0], [.5, .3], [.36, .42], [0, .42]], 18, 0, 0, 0); for (const s of [-1, 1]) b.box(.12, .8, .5, s * .34, .75, 0, .03); }), m)); const elev = new THREE.Group(); elev.position.set(0, .95, 0); turret.add(elev); elev.add(mesh(build(key + 'E', b => { if (ak) { b.use('grey', .9).lathe([[0, .62], [.3, .55], [.5, .3], [.54, 0], [.5, -.3], [0, -.3]].reverse(), 20, 0, 0, 0); b.use('gun').cyl(.15, 1.0, 0, .05, .85, 'z', 14); for (let i = 0; i < 6; i++) b.cyl(.026, 1.2, cos(i * 1.047) * .08, .05 + sin(i * 1.047) * .08, 1.0, 'z', 6); return; } b.use('white').lathe([[0, 1.45], [.2, 1.38], [.31, 1.15], [.33, .25], [.33, 0], [0, 0]].reverse(), 20, 0, .15, -.1); b.use('lgrey').box(.5, .34, .8, 0, 0, .1, .04); b.use('gun').cyl(.13, .9, 0, -.05, .85, 'z', 12); for (let i = 0; i < 6; i++) b.cyl(.026, 1.1, cos(i * 1.047) * .075, -.05 + sin(i * 1.047) * .075, 1.05, 'z', 6); }), m)); return { turret, elev }; };
function burke(side) {
  const m = mat(side), root = new THREE.Group(); const S = [[-23, 2.75, 2.2, 1.75], [-19, 2.95, 2.4, 1.75], [-13, 3.05, 2.55, 1.8], [-4, 3.1, 2.6, 2.5], [4, 3.05, 2.5, 2.55], [10, 2.65, 1.95, 2.8], [15, 1.95, 1.15, 3.2], [19, 1.05, .42, 3.65], [21.8, .3, .06, 4.05], [22.6, .03, .02, 4.15]];
  root.add(mesh(build('bk0', b => { hull(b, S, -1.4, 'navy');
    b.use('navy'); house(b, -11.4, -3.2, 1.8, 2.5, 2.7, .13); house(b, -3.4, 6.6, 2.5, 2.5, 2.85, .14); house8(b, -.6, 6.5, 4.95, 1.95, 2.5, 1.45, .13); house(b, 1.2, 5.7, 6.8, 1.05, 1.75, .1, .16);
    // bridge windows, radar faces
    b.use('glass'); for (let i = -3; i <= 3; i++) b.box(.38, .3, .05, i * .46, 7.42, 5.62, .01, -.16); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.box(.05, .3, .42, s * 1.68, 7.42, 4.9 - i * .56, .01, 0, 0, s * .1); for (const [z, a] of [[5.72, .785], [.18, 2.356]]) { b.push(s * 1.74, 5.9, z, 0, s * a, 0); b.push(0, 0, .04, -.13); b.use('dark').cyl(.86, .08, 0, 0, 0, 'z', 8); b.use('white', .86).cyl(.78, .1, 0, 0, .03, 'z', 8); b.pop(); b.pop(); } }
    // raked mast
    b.use('navy').rod([0, 7.8, 2.6], [0, 13.4, .5], .16, 8); for (const s of [-1, 1]) b.rod([s * .95, 6.9, 1.0], [0, 11.2, 1.3], .09, 6); b.use('grey'); for (const [y, w] of [[9.4, 1.3], [10.7, 1.9], [11.9, 1.1]]) { const z = 2.6 - (y - 7.8) * .375; b.box(w * 2, .09, .34, 0, y, z, .02); for (const s of [-1, 1]) { b.use('lgrey').cyl(.1, .3, s * w * .9, y + .2, z, 'y', 8); b.use('grey'); } } b.use('lgrey').box(1.5, .3, .12, 0, 9.0, 2.75, .03); b.lathe([[0, .34], [.28, .24], [.34, 0], [0, 0]].reverse(), 14, 0, 13.4, .5); b.use('redlamp').cyl(.05, .1, 0, 13.85, .5, 'y', 6); for (const s of [-1, 1]) { b.use('white').lathe([[0, .62], [.34, .5], [.44, .2], [.4, 0], [0, 0]].reverse(), 16, s * 1.95, 5.0, -1.6); }
    // funnels
    for (const [z, y] of [[-2.0, 5.0], [-7.6, 4.3]]) { b.use('navy'); house(b, z - 1.7, z + 1.7, y, 2.5, 1.45, .12, .16); b.use('dark').box(1.5, .1, 1.9, 0, y + 2.53, z, .02); for (const s of [-1, 1]) for (const q of [-.5, .5]) b.pipe(.27, .5, .05, s * .38, y + 2.7, z + q, 'y', 12); b.decal('vent', 1.4, .7, 1.33, y + 1.2, z, 0, PI / 2); b.decal('vent', 1.4, .7, -1.33, y + 1.2, z, 0, -PI / 2); }
    for (const [z, y, h] of [[3.4, 7.85, .6], [-9.0, 4.3, .6], [-10.4, 4.3, .5]]) { b.use('lgrey').cyl(.22, h, 0, y + h / 2, z, 'y', 12); b.push(0, y + h + .3, z, -.3); b.lathe([[0, 0], [.5, .1], [.62, .24], [.6, .27], [0, .1]], 16, 0, 0, 0, PI / 2); b.pop(); }
    // forward gun, launch cells, flight deck
    b.push(0, 2.95, 13.6); b.use('navy').lathe([[0, 0], [1.0, 0], [1.0, .2], [0, .2]], 20, 0, 0, 0); b.prism([[-.95, .2], [.9, .2], [.55, 1.15], [-.6, 1.25], [-.95, .9]], 1.35, 0, .08); b.use('grey').cyl(.09, 2.9, 0, .82, 2.1, 'z', 10, .065); b.cyl(.14, .7, 0, .82, .95, 'z', 10); b.pop(); vls(b, 0, 9.7, 6, 4, 2.7, .5); vls(b, 0, -9.6, 0, 0, 4.3, .5); vls(b, 0, -5.0, 6, 2, 4.32, .5);
    b.use('white'); b.pipe(1.7, .02, .1, 0, 1.79, -18, 'y', 32); b.box(.1, .02, 6.5, 0, 1.79, -18, 0); b.box(3.6, .02, .1, 0, 1.79, -18, 0); b.use('dark').box(3.6, 1.9, .06, 0, 2.85, -11.62, .02, .13); for (let i = 1; i < 7; i++) b.box(3.6, .02, .03, 0, 1.95 + i * .26, -11.69 + i * .034, 0); for (const s of [-1, 1]) { boatRack(b, s * 2.75, 2.5, -4.6); b.use('grey').push(s * 2.3, 2.2, -12.4, 0, s * .5, 0); for (let i = 0; i < 3; i++) b.cyl(.15, 1.5, 0, .4, (i - 1) * .34, 'x', 10); b.pop(); b.use('navy').decal('n1', 1.5, .75, s * 1.44, 2.55, 17.4, 0, s * (PI / 2 - .32)); b.use('dark').cyl(.16, .1, s * .62, 2.9, 20.1, 'x', 10); b.decal('flagA', .8, .5, s * 2.72, 5.7, 3.1, 0, s * (PI / 2), 0); } b.use('steel').rod([0, 1.75, -22.7], [0, 3.6, -22.9], .025, 5);
  }, { ground: 0 }), m));
  const { turret, elev } = phalanx(m, 'bkc'); turret.position.set(0, 6.85, -9.7); turret.position.y = 4.95; turret.position.z = -10.6; root.add(turret); const cell = i => [((i % 6) - 2.5) * .5, 2.86, 9.7 + ((i / 6 | 0) - 1.5) * .5];
  return { root, turret, elev, guns: [[0, -.05, 1.6], [0, -.05, 1.6]], wheels: [], ship: 1, muzzle: Array.from({ length: 16 }, (_, i) => ({ n: root, p: cell(i), d: [0, 1, 0] })), e0: 0, e1: 0 };
}
function slava(side) {
  const m = mat(side), root = new THREE.Group(); const S = [[-24.5, 2.5, 2.0, 1.9], [-20, 2.9, 2.4, 1.9], [-12, 3.15, 2.6, 1.95], [-2, 3.2, 2.7, 2.0], [7, 3.0, 2.4, 2.35], [13, 2.3, 1.5, 2.95], [18, 1.35, .6, 3.6], [22, .42, .1, 4.25], [23.2, .04, .02, 4.45]];
  root.add(mesh(build('sl0', b => { hull(b, S, -1.4, 'navy2');
    b.use('navy2'); house(b, -1.5, 8.4, 2.2, 1.9, 1.75, .06); house(b, 1.4, 8.1, 4.1, 1.6, 1.7, .1, .16); house(b, 2.8, 7.4, 5.7, 1.1, 1.5, .1, .14); b.use('glass'); for (let i = -3; i <= 3; i++) b.box(.33, .3, .05, i * .4, 6.35, 7.33, .01, -.14); b.use('navy2');
    // pyramid mast with the big paired search radar
    house(b, .2, 3.6, 5.7, 4.6, 1.3, .15, .2); for (const s of [-1, 1]) { b.rod([s * .6, 10.2, 1.9], [s * .25, 13.2, 1.9], .06, 5); b.rod([s * 1.7, 11.2, 1.9], [0, 11.2, 1.9], .05, 5); b.use('lgrey').lathe([[0, .5], [.26, .4], [.32, .1], [0, 0]].reverse(), 12, s * 1.75, 11.2, 1.9); b.use('navy2'); } b.use('steel').rod([0, 13.1, 1.9], [0, 15, 1.9], .03, 5); b.use('redlamp').cyl(.05, .1, 0, 15.05, 1.9, 'y', 6);
    // midships: twin stacks, crane, second mast, the dome that guides the long range missiles
    for (const s of [-1, 1]) { b.push(s * .95, 0, 0); b.use('navy2'); house(b, -5.9, -2.6, 2.0, 4.4, .82, .05, .1); b.use('dark').box(1.0, .12, 2.1, 0, 6.42, -4.25, .02); for (const q of [-.55, .4]) b.pipe(.32, .4, .05, 0, 6.6, -4.25 + q, 'y', 12); b.decal('vent', 1.5, .8, s * .76, 4.4, -4.2, 0, s * PI / 2); b.pop(); } b.use('grey').rod([0, 2, -6.9], [0, 5.4, -6.9], .16, 8); b.rod([0, 5.3, -6.9], [0, 6.2, -10.6], .09, 6);
    b.use('navy2'); house(b, -15.2, -11.6, 1.95, 2.6, 1.6, .08); b.use('grey').lathe([[0, 0], [.8, 0], [.8, .5], [0, .5]], 18, 0, 4.55, -13.2); b.use('white', .92).lathe([[0, 1.75], [.7, 1.55], [1.08, 1.0], [1.1, .4], [.8, 0], [0, 0]].reverse(), 22, 0, 5.0, -13.2);
    for (let i = 0; i < 8; i++) { const z = -10.6 + (i / 2 | 0) * 0, a = i * PI / 4; b.use('grey', .8).cyl(.42, .1, cos(a) * .0 + ((i % 2) - .5) * 1.15, 2.02, -7.7 - (i / 2 | 0) * 1.02, 'y', 18); b.use('lgrey', .8).cyl(.33, .12, ((i % 2) - .5) * 1.15, 2.05, -7.7 - (i / 2 | 0) * 1.02, 'y', 18); b.use('dark').box(.5, .02, .05, ((i % 2) - .5) * 1.15, 2.12, -7.7 - (i / 2 | 0) * 1.02, 0); }
    // sixteen P-1000 tubes: four pairs a side, nose up
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (const k of [0, 1]) { b.push(s * (1.98 + k * .92), 3.1 - k * .02, 7.0 - i * 3.05, -.17); b.use('navy2').cyl(.44, 5.0, 0, 0, 0, 'z', 22, .44, .03); b.use('grey'); for (const z of [-2.2, -.8, .8, 2.2]) b.pipe(.47, .12, .04, 0, 0, z, 'z', 22); b.use('lgrey', .85).lathe([[0, .22], [.25, .17], [.42, .02], [.42, -.03], [0, -.03]].reverse(), 22, 0, 0, 2.52, PI / 2); b.use('dark').lathe([[0, .1], [.3, .06], [.42, 0], [0, 0]].reverse(), 18, 0, 0, -2.5, -PI / 2); b.use('navy2').box(.2, .5, .5, 0, -.55, -1.3, .02); b.box(.2, .9, .5, 0, -.75, 1.4, .02); b.pop(); }
    // twin 130 mm forward, rapid-fire guns, helipad
    b.push(0, 3.12, 14.6); b.use('navy2').lathe([[0, 0], [1.0, 0], [1.0, .2], [0, .2]], 20, 0, 0, 0); b.prism([[-1.0, .2], [.9, .2], [.75, .9], [.2, 1.25], [-.8, 1.25], [-1.0, .9]], 1.7, 0, .12); b.use('grey'); for (const s of [-1, 1]) { b.cyl(.075, 2.8, s * .3, .78, 2.0, 'z', 10, .055); b.cyl(.12, .6, s * .3, .78, 1.0, 'z', 10); } b.pop(); b.use('white').pipe(1.6, .02, .1, 0, 1.94, -20, 'y', 32); for (const s of [-1, 1]) b.box(.1, .02, 1.6, s * .5, 1.94, -20, 0); b.box(1, .02, .1, 0, 1.94, -20, 0); for (const s of [-1, 1]) { boatRack(b, s * 2.8, 2.0, -11.5); b.use('navy2').decal('n7', 1.5, .75, s * 1.62, 2.75, 16.8, 0, s * (PI / 2 - .3)); b.decal('flagB', .8, .5, s * 1.66, 5.0, 6.9, 0, s * PI / 2); b.use('dark').cyl(.17, .1, s * .72, 3.0, 20.4, 'x', 10); } b.use('steel').rod([0, 1.9, -24.2], [0, 3.8, -24.5], .025, 5);
  }, { ground: 0 }), m));
  const spin = new THREE.Group(); spin.position.set(0, 10.35, 1.9); root.add(spin); spin.add(mesh(build('sl1', b => { b.use('grey').cyl(.2, .4, 0, .1, 0, 'y', 10); for (const s of [-1, 1]) { b.push(0, .95, s * .28, s * -.14); b.use('lgrey', .9); for (let i = -4; i <= 4; i++) b.box(.03, 1.3, .03, i * .42, 0, 0, 0); for (let i = -3; i <= 3; i++) b.box(3.6, .03, .03, 0, i * .21, 0, 0); b.box(3.7, .06, .06, 0, .68, 0, 0); b.box(3.7, .06, .06, 0, -.68, 0, 0); b.pop(); } }), m));
  const { turret, elev } = phalanx(m, 'slc', 1); turret.position.set(0, 4.1, 9.3); turret.position.y = 2.75; turret.position.z = 10.4; root.add(turret);
  return { root, turret, elev, spin, guns: [[0, -.05, 1.6], [0, -.05, 1.6]], wheels: [], ship: 1, muzzle: Array.from({ length: 8 }, (_, i) => ({ n: root, p: [((i % 2) - .5) * 1.15, 2.1, -7.7 - (i / 2 | 0) * 1.02], d: [0, 1, 0] })), e0: 0, e1: 0 };
}
// the strike weapons of a ship are their own station: no model, just the places the missiles leave from
const burkeT = side => { const root = new THREE.Group(); return { root, wheels: [], muzzle: Array.from({ length: 8 }, (_, i) => ({ n: root, p: [((i % 6) - 2.5) * .5, 4.45, -5 + ((i / 6 | 0) - .5) * .5], d: [0, 1, 0] })), e0: 0, e1: 0 }; };
const slavaP = side => { const root = new THREE.Group(); return { root, wheels: [], muzzle: Array.from({ length: 8 }, (_, i) => ({ n: root, p: [(i % 2 ? -1 : 1) * (1.98 + (i / 2 & 1) * .92), 3.65, 9.6 - (i >> 2) * 3.05], d: [0, .17, .985] })), e0: 0, e1: 0 }; };

export const MAKERS = { cram, irondome, sling, patriot, s300, thaad, arrow3, nasams, pantsir, gepard, ironbeam, s400, shahed, himars, tomahawk, iskander, reaper, grad, brahmos, tb2, atacms, f16: f16base('f16', 6.1, 'stormshadow'), mig29: f16base('mig29', 7.3, 'kh29'), a10: f16base('a10', 10, 'maverick'), su25: f16base('su25', 8.4, 'kh25'), radar, fcs, jammer, decoy, burke, burkeT, slava, slavaP };

// ---------- missiles and aircraft (nose = +Z, centred) ----------
function fins(b, n, z, r0, span, root, tip, sweep, th = .02, off = 0) { for (let i = 0; i < n; i++) { b.push(0, 0, 0, 0, 0, off + i / n * PI * 2); b.push(0, 0, 0, 0, 0, PI / 2); b.prism([[z, r0], [z + root, r0], [z + root - sweep, r0 + span], [z + root - sweep - tip, r0 + span]], th, 0, th * .35); b.pop(); b.pop(); } }
const body = (b, pf, seg = 18) => b.lathe(pf.map(p => [p[1], p[0]]), seg, 0, 0, 0, PI / 2); // profile [z,r]; lathe y -> +z
const MISS = {
  tamir(b) { b.use('white'); body(b, [[-1.5, 0], [-1.5, .07], [-1.46, .08], [.9, .08]]); b.use('grey'); body(b, [[.9, .08], [1.2, .072], [1.42, .045], [1.5, 0]]); b.use('yellow').pipe(.083, .05, .01, 0, 0, .55, 'z', 16); b.use('red').pipe(.083, .03, .01, 0, 0, -.4, 'z', 16); b.use('dark'); fins(b, 4, -1.48, .08, .17, .3, .16, .12); b.use('grey'); fins(b, 4, .62, .08, .13, .16, .06, .08); },
  stunner(b) { b.use('white'); body(b, [[-2.3, 0], [-2.3, .13], [-2.24, .15], [-1.0, .15], [-.9, .115], [1.5, .115]]); b.use('seeker'); body(b, [[1.5, .115], [1.75, .1], [1.86, .085]]); b.push(0, .035, 1.85, -.12); b.use('nose'); body(b, [[0, .09], [.22, .07], [.42, .035], [.5, 0]]); b.pop(); b.push(0, -.05, 1.82, .1); b.use('seeker'); body(b, [[0, .07], [.12, .055], [.2, 0]]); b.pop(); b.use('grey'); fins(b, 4, -2.28, .15, .2, .36, .2, .14); fins(b, 4, -.7, .115, .16, .8, .5, .25); fins(b, 4, .8, .115, .14, .2, .1, .1, .02, PI / 4); b.use('yellow').pipe(.118, .05, .01, 0, 0, .3, 'z', 16); },
  pac3(b) { b.use('white'); body(b, [[-2.6, 0], [-2.6, .12], [-2.54, .145], [.9, .145]]); b.use('grey'); body(b, [[.9, .145], [1.5, .145]]); b.use('dark'); for (let k = 0; k < 4; k++) for (let i = 0; i < 14; i++) { const a = (i + k * .5) / 14 * PI * 2; b.cyl(.014, .02, cos(a) * .143, sin(a) * .143, 1.0 + k * .11, 'z', 5); } b.use('nose'); body(b, [[1.5, .145], [1.85, .125], [2.25, .075], [2.55, .02], [2.6, 0]]); b.use('grey'); fins(b, 4, -2.55, .145, .2, .42, .28, .12); b.use('white'); fins(b, 4, -.6, .145, .17, .9, .6, .3, .02, PI / 4); b.use('yellow').pipe(.149, .06, .01, 0, 0, .7, 'z', 18); b.use('dark').pipe(.149, .03, .01, 0, 0, -1.2, 'z', 18); },
  m48n6(b) { b.use('lgrey'); body(b, [[-3.7, 0], [-3.7, .2], [-3.62, .255], [1.9, .255]], 22); b.use('white'); body(b, [[1.9, .255], [2.6, .22], [3.2, .13], [3.66, .03], [3.75, 0]], 22); b.use('dark'); fins(b, 4, -3.65, .255, .32, .5, .32, .14, .03); b.use('red').pipe(.26, .06, .01, 0, 0, 1.4, 'z', 22); b.use('dark').pipe(.26, .04, .01, 0, 0, -1.6, 'z', 22); b.pipe(.26, .04, .01, 0, 0, 1.0, 'z', 22); b.use('grey').box(.05, .04, 4.6, 0, .265, -.8, .01); },
  gmlrs(b) { b.use('olive'); body(b, [[-1.95, 0], [-1.95, .09], [-1.9, .113], [1.1, .113]]); b.use('grey'); body(b, [[1.1, .113], [1.5, .09], [1.85, .04], [1.95, 0]]); b.use('dark'); fins(b, 4, -1.93, .113, .16, .22, .14, .08); b.use('grey'); fins(b, 4, 1.28, .1, .1, .12, .05, .06); b.use('yellow').pipe(.116, .05, .01, 0, 0, .8, 'z', 16); b.pipe(.116, .02, .01, 0, 0, .65, 'z', 16); },
  hellfire(b) { b.use('dark'); body(b, [[-.8, 0], [-.8, .08], [-.76, .09], [.6, .09]], 14); b.use('seeker'); body(b, [[.6, .09], [.74, .07], [.82, 0]], 14); fins(b, 4, -.78, .09, .1, .28, .14, .1); b.use('gun'); fins(b, 4, .1, .09, .06, .12, .06, .05); b.use('yellow').pipe(.093, .03, .01, 0, 0, .3, 'z', 14); },
  tomahawk(b) {
    b.use('lgrey'); body(b, [[-2.75, 0], [-2.75, .15], [-2.55, .22], [-2.2, .26], [2.1, .26]], 22); b.use('white'); body(b, [[2.1, .26], [2.45, .235], [2.68, .16], [2.78, .06], [2.8, 0]], 22); b.use('dark').box(.3, .16, .6, 0, -.28, -1.4, .05); b.use('black').box(.24, .11, .04, 0, -.28, -1.09, .01); b.use('gun').cyl(.13, .06, 0, 0, -2.76, 'z', 14);
    b.use('grey'); for (let i = 0; i < 4; i++) { b.push(0, 0, 0, 0, 0, PI / 4 + i * PI / 2); b.prism([[-2.6, .2], [-2.2, .24], [-2.38, .62], [-2.62, .62]], .03, 0, .01); b.pop(); } b.use('dark').pipe(.264, .02, .01, 0, 0, 1.3, 'z', 22); b.pipe(.264, .02, .01, 0, 0, .5, 'z', 22); b.pipe(.264, .02, .01, 0, 0, -.7, 'z', 22); b.decal('serial', .6, .12, .262, .02, .9, 0, PI / 2); b.decal('serial', .6, .12, -.262, .02, .9, 0, -PI / 2);
  },
  tkwing(b) { b.use('lgrey'); for (const s of [-1, 1]) { b.push(s * .22, .03, 0, 0, 0, s > 0 ? -PI / 2 : PI / 2); b.prism([[-.16, 0], [.22, 0], [.02, 1.2], [-.2, 1.2]], .045, 0, .014); b.pop(); } },
  booster(b) { b.use('grey'); body(b, [[-.7, 0], [-.7, .14], [-.5, .25], [.5, .26], [.6, .2], [.6, 0]], 18); b.use('dark'); fins(b, 4, -.55, .25, .16, .4, .3, .06); },
  iskander(b) { b.use('olive'); body(b, [[-3.6, 0], [-3.6, .36], [-3.52, .46], [.5, .46]], 26); b.use('green'); body(b, [[.5, .46], [1.6, .4], [2.6, .24], [3.4, .07], [3.65, 0]], 26); b.use('dark'); for (const z of [-2.7, -1.0, .5]) b.pipe(.466, .04, .012, 0, 0, z, 'z', 26); b.use('green'); fins(b, 4, -3.55, .46, .34, .6, .36, .2, .045); b.use('gun'); fins(b, 4, -3.72, .16, .16, .2, .14, .04, .03, PI / 4); b.cyl(.27, .1, 0, 0, -3.6, 'z', 18); b.use('white').box(.02, .1, 1.2, .46, .0, -1.8, 0); b.use('steel').box(.08, .05, 2.4, 0, .475, -1.2, .015); b.use('red').pipe(.467, .05, .012, 0, 0, .1, 'z', 26); },
  shahed(b) { // cropped delta with wingtip fins
    b.use('composite'); for (const s of [1, -1]) { b.st.push(b.mx.clone(), b.flip); if (s < 0) { b.mx.scale(new THREE.Vector3(-1, 1, 1)); b.flip = !b.flip; }
      const T = [[.1, .1, 1.35], [1.22, .03, -.75], [1.22, .03, -1.15], [.1, .1, -1.15]], Bm = T.map(p => [p[0], -p[1] * .8, p[2]]), nT = [.05, 1, .05], nB = [.05, -1, .05]; b.quad(T[0], T[1], T[2], T[3], nT); b.quad(Bm[3], Bm[2], Bm[1], Bm[0], nB); b.quad(Bm[0], Bm[1], T[1], T[0], [.8, 0, .5]); b.quad(T[3], T[2], Bm[2], Bm[3], [0, 0, -1]); b.quad(Bm[1], Bm[2], T[2], T[1], [1, 0, 0]);
      b.use('fin').prism([[-1.3, -.3], [-.72, -.24], [-.86, .34], [-1.3, .4]], .035, 1.23, .012); b.use('dark').box(1.0, .012, .16, .68, .06, -1.04, .004, 0, 0, -.055); b.use('composite'); b.pop(); }
    body(b, [[-1.3, 0], [-1.3, .13], [-1.1, .18], [.4, .2], [1.0, .17], [1.45, .1], [1.62, .03], [1.64, 0]], 16); b.use('dark').cyl(.12, .3, 0, .06, -1.42, 'z', 12); for (const s of [-1, 1]) { b.use('gun').box(.16, .1, .14, s * .15, .08, -1.36, .02); b.use('steel').cyl(.03, .16, s * .24, .08, -1.36, 'x', 6); } b.use('dark'); for (const z of [.95, .3]) b.pipe(z > .5 ? .182 : .208, .015, .01, 0, 0, z, 'z', 16); b.use('dark').cyl(.05, .03, 0, .2, .1, 'y', 10); b.cyl(.05, .03, 0, .19, -.35, 'y', 10); b.decal('serial', .7, .12, .55, .082, -.55, -PI / 2);
  },
  thaad(b) { b.use('white'); body(b, [[-3.0, 0], [-3.05, .1], [-2.9, .2], [-2.6, .17], [1.0, .17]], 20); b.use('dark'); body(b, [[1.0, .17], [1.12, .16]], 20); b.use('lgrey'); body(b, [[1.12, .16], [1.9, .15], [2.6, .08], [3.05, .015], [3.08, 0]], 20); b.use('seeker').box(.12, .03, .5, 0, .135, 2.0, .01); b.use('dark'); fins(b, 4, -3.0, .17, .1, .4, .3, .06); b.use('yellow').pipe(.174, .06, .01, 0, 0, .5, 'z', 20); b.use('red').pipe(.174, .03, .01, 0, 0, -1.6, 'z', 20); },
  amraam(b) { b.use('lgrey'); body(b, [[-1.85, 0], [-1.85, .08], [-1.8, .09], [1.0, .09]]); b.use('white'); body(b, [[1.0, .09], [1.4, .075], [1.75, .03], [1.85, 0]]); b.use('grey'); fins(b, 4, -1.8, .09, .24, .34, .16, .16); fins(b, 4, -.1, .09, .2, .4, .02, .36); b.use('yellow').pipe(.093, .04, .01, 0, 0, .55, 'z', 16); b.use('dark').pipe(.093, .02, .01, 0, 0, -.7, 'z', 16); },
  p57e6(b) { b.use('olive'); body(b, [[-1.6, 0], [-1.6, .08], [-1.55, .09], [-.3, .09], [-.15, .045], [1.1, .045]], 14); b.use('dark'); body(b, [[1.1, .045], [1.45, .02], [1.6, 0]], 14); fins(b, 4, -1.58, .09, .09, .2, .12, .06); fins(b, 4, 1.05, .045, .07, .12, .04, .06); b.use('yellow').pipe(.048, .04, .008, 0, 0, .4, 'z', 12); },
  brahmos(b) { b.use('white'); body(b, [[-3.9, 0], [-3.9, .24], [-3.8, .33], [2.2, .33], [3.2, .26]], 26); b.use('dark'); body(b, [[3.2, .26], [3.1, .2], [3.0, .16]], 26); b.use('grey'); body(b, [[2.9, .15], [3.3, .14], [3.75, .05], [3.9, 0]], 20); b.use('lgrey'); fins(b, 4, -1.4, .33, .42, 1.3, .5, .7, .04, PI / 4); b.use('dark'); fins(b, 4, -3.8, .33, .26, .55, .3, .2, .035, PI / 4); b.use('red').pipe(.335, .06, .01, 0, 0, 1.6, 'z', 26); b.use('dark').pipe(.335, .03, .01, 0, 0, .4, 'z', 26); b.pipe(.335, .03, .01, 0, 0, -2.4, 'z', 26); b.decal('serial', .8, .14, .336, .02, .95, 0, PI / 2); },
  grad(b) { b.use('olive'); body(b, [[-1.4, 0], [-1.4, .05], [-1.36, .061], [.6, .061]], 10); b.use('grey'); body(b, [[.6, .061], [1.1, .045], [1.38, .012], [1.4, 0]], 10); b.use('dark'); fins(b, 4, -1.38, .061, .09, .22, .16, .05); b.use('red').pipe(.064, .04, .008, 0, 0, .45, 'z', 10); },
  maml(b) { b.use('olive'); body(b, [[-.5, 0], [-.5, .07], [-.46, .08], [.35, .08]], 12); b.use('seeker'); body(b, [[.35, .08], [.48, .055], [.52, 0]], 12); b.use('dark'); fins(b, 4, -.48, .08, .1, .16, .1, .05); fins(b, 4, .0, .08, .08, .14, .06, .06, .02, PI / 4); },
  ar3b(b) { b.use('white'); body(b, [[-3.4, 0], [-3.4, .2], [-3.3, .3], [-.4, .3], [-.1, .22]], 22); b.use('dark'); fins(b, 4, -3.35, .3, .26, .5, .28, .16, .03); b.use('blue').pipe(.304, .1, .01, 0, 0, -1.0, 'z', 22); b.use('dark').pipe(.304, .04, .01, 0, 0, -2.5, 'z', 22); },
  arrow3(b) { b.use('dark'); body(b, [[-.35, 0], [-.35, .1], [-.12, .15]], 18); b.use('white'); body(b, [[-.12, .2], [1.6, .22]], 22); b.use('lgrey'); body(b, [[1.6, .22], [2.0, .2], [2.7, .12], [3.3, .03], [3.4, 0]], 22); b.use('blue').pipe(.224, .06, .01, 0, 0, 1.2, 'z', 22); b.use('seeker').box(.16, .1, .3, 0, .18, 2.0, .03); },
  m40n6(b) { b.use('lgrey'); body(b, [[-3.8, 0], [-3.8, .22], [-3.7, .29], [1.7, .29]], 24); b.use('white'); body(b, [[1.7, .29], [2.6, .25], [3.3, .14], [3.8, .02], [3.85, 0]], 24); b.use('dark'); fins(b, 4, -3.75, .29, .36, .55, .34, .16, .03); b.use('red').pipe(.294, .1, .01, 0, 0, 1.3, 'z', 24); b.use('yellow').pipe(.294, .04, .01, 0, 0, 1.1, 'z', 24); b.use('grey'); for (const s of [0, PI]) { b.push(0, 0, 0, 0, 0, s); b.box(.06, .05, 4.4, 0, .3, -.9, .01); b.pop(); } },
  atacms(b) { b.use('olive'); body(b, [[-2.0, 0], [-2.0, .22], [-1.92, .305], [.7, .305]], 24); b.use('tan'); body(b, [[.7, .305], [1.2, .25], [1.75, .11], [2.0, .02], [2.02, 0]], 24); b.use('dark'); fins(b, 4, -1.95, .305, .3, .42, .22, .16, .03); b.use('yellow').pipe(.309, .05, .01, 0, 0, .5, 'z', 24); b.pipe(.309, .02, .01, 0, 0, .38, 'z', 24); b.decal('danger', .8, .2, .309, 0, -.5, 0, PI / 2); },
  stormshadow(b) { const c = b.kn; b.use('grey'); loft(b, [[-1.9, .16, .16, 0, 3], [-1.7, .25, .22, 0, 4], [-.6, .27, .24, 0, 5], [.9, .27, .24, 0, 5], [1.5, .2, .19, -.02, 3.4], [1.9, .1, .1, -.04, 2.6]], 24); b.use('seeker'); loft(b, [[1.9, .1, .1, -.04, 2.6], [2.05, .03, .03, -.05, 2]], 18); b.use('dark').box(.3, .14, .5, 0, -.26, -.9, .04); b.use('lgrey'); for (const s of [-1, 1]) { surf(b, s * .2, -1.45, .4, .02, s * .62, -1.62, .26, .02, .02); b.push(s * .3, 0, -1.65, 0, 0, 0); b.prism([[-.2, -.42], [.16, -.42], [.02, .42], [-.2, .42]], .03, s * .3, .008); b.pop(); } b.use('yellow').box(.545, .03, .06, 0, .1, .7, 0); b.decal('serial', .7, .12, .276, .02, -.2, 0, PI / 2); b.use(c); },
  ssfold(b) { b.use('lgrey'); for (const s of [-1, 1]) surf(b, s * .05, .5, .5, .27 + s * .012, s * .24, -1.0, .3, .27 + s * .012, .015); },
  sswing(b) { b.use('lgrey'); surf(b, 0, .2, .42, 0, 1.15, -.4, .28, 0, .025); b.use('steel').cyl(.09, .07, .05, 0, 0, 'y', 12); },
  harm(b) { b.use('white'); body(b, [[-2.05, 0], [-2.05, .11], [-2, .127], [1.35, .127]], 18); b.use('lgrey'); body(b, [[1.35, .127], [1.7, .1], [2.0, .04], [2.06, 0]], 18); b.use('white'); fins(b, 4, -.25, .127, .36, .62, .1, .34, .02, PI / 4); fins(b, 4, -2.0, .127, .22, .34, .2, .06, .02, PI / 4); b.use('blue').pipe(.13, .06, .01, 0, 0, .7, 'z', 18); b.use('yellow').pipe(.13, .04, .01, 0, 0, .95, 'z', 18); },
  kh31(b) { b.use('grey'); body(b, [[-2.2, 0], [-2.2, .13], [-2.1, .18], [1.4, .18]], 20); b.use('white'); body(b, [[1.4, .18], [1.9, .13], [2.25, .03], [2.3, 0]], 20); for (let i = 0; i < 4; i++) { b.push(0, 0, 0, 0, 0, PI / 4 + i * PI / 2); b.use('grey').lathe([[0, 1.3], [.03, 1.1], [.085, .8], [.085, -1.9], [.05, -2.1], [0, -2.1]].reverse(), 14, 0, .26, 0, PI / 2); b.use('dark').cyl(.075, .03, 0, .26, .86, 'z', 12); b.pop(); } b.use('lgrey'); fins(b, 4, -.5, .18, .28, .5, .2, .2, .025); fins(b, 4, -2.1, .18, .24, .36, .2, .1, .025); b.use('red').pipe(.183, .05, .01, 0, 0, 1.1, 'z', 18); },
  kh29(b) { b.use('grey'); body(b, [[-1.95, 0], [-1.95, .15], [-1.85, .2], [1.0, .2]], 20); body(b, [[1.0, .2], [1.35, .16], [1.6, .13]], 20); b.use('seeker'); body(b, [[1.6, .13], [1.85, .09], [1.95, 0]], 18); b.use('lgrey'); fins(b, 4, -1.8, .2, .36, .95, .3, .02, .03, PI / 4); fins(b, 4, .95, .19, .2, .3, .14, .06, .025, PI / 4); b.use('yellow').pipe(.203, .05, .01, 0, 0, .6, 'z', 18); },
  maverick(b) { b.use('olive'); body(b, [[-1.2, 0], [-1.2, .13], [-1.14, .155], [.95, .155]], 18); b.use('white').pipe(.158, .1, .01, 0, 0, .72, 'z', 18); b.use('seeker'); body(b, [[.95, .155], [1.15, .11], [1.24, 0]], 18); b.use('olive'); fins(b, 4, -1.05, .155, .25, 1.05, .16, .02, .02, PI / 4); b.use('yellow').pipe(.158, .03, .01, 0, 0, .3, 'z', 18); },
  kh25(b) { b.use('lgrey'); body(b, [[-1.8, 0], [-1.8, .11], [-1.75, .135], [1.2, .135]], 18); body(b, [[1.2, .135], [1.55, .08]], 18); b.use('seeker'); body(b, [[1.55, .08], [1.72, .05], [1.78, 0]], 14); b.use('grey'); fins(b, 4, -1.7, .135, .26, .62, .22, .04, .02, PI / 4); fins(b, 4, 1.0, .13, .16, .24, .1, .06, .02, PI / 4); b.use('red').pipe(.138, .04, .01, 0, 0, .5, 'z', 18); },
  aim120(b) { MISS.amraam(b); },
  r77(b) { b.use('grey'); body(b, [[-1.8, 0], [-1.8, .09], [-1.75, .1], [1.1, .1]], 16); b.use('white'); body(b, [[1.1, .1], [1.5, .08], [1.8, .03], [1.86, 0]], 16); b.use('grey'); fins(b, 4, -.2, .1, .14, .9, .7, .1); b.use('dark'); for (let i = 0; i < 4; i++) { b.push(0, 0, -1.62, 0, 0, i * PI / 2); b.box(.3, .015, .1, .26, 0, 0, 0); for (let k = 0; k < 4; k++) b.box(.012, .12, .1, .14 + k * .08, 0, 0, 0); b.box(.3, .015, .1, .26, .06, 0, 0); b.box(.3, .015, .1, .26, -.06, 0, 0); b.pop(); } b.use('red').pipe(.103, .05, .01, 0, 0, .6, 'z', 16); },
  sm6(b) { b.use('white'); body(b, [[-2.9, 0], [-2.9, .2], [-2.8, .26], [-1.0, .26], [-.85, .17], [1.9, .17]], 20); b.use('lgrey'); body(b, [[1.9, .17], [2.5, .12], [3.0, .03], [3.05, 0]], 20); b.use('grey'); fins(b, 4, -2.8, .26, .22, .4, .22, .1, .025); fins(b, 4, -.6, .17, .12, 1.9, 1.7, .1, .02); fins(b, 4, -.8, .17, .2, .3, .18, .08, .02, PI / 4); b.use('blue').pipe(.173, .06, .01, 0, 0, 1.5, 'z', 18); },
  vulkan(b) { b.use('lgrey'); body(b, [[-4.0, 0], [-4.0, .3], [-3.8, .4], [2.2, .4]], 24); b.use('grey'); body(b, [[2.2, .4], [3.1, .3], [3.8, .1], [4.05, 0]], 24); b.use('lgrey'); for (const q of [-1, 1]) { surf(b, q * .35, .4, 2.2, 0, q * 1.35, -1.2, .8, 0, .05); surf(b, q * .3, -2.9, 1.0, 0, q * .85, -3.4, .5, 0, .04); } b.prism([[-3.9, -.3], [-2.9, -.3], [-3.4, -1.0], [-3.9, -1.0]], .07, 0, .02); b.use('dark').lathe([[.16, .5], [.24, .4], [.26, -.6], [.1, -.9], [0, -.9]].reverse(), 16, 0, -.5, -.6, PI / 2); b.use('red').pipe(.404, .1, .01, 0, 0, 1.6, 'z', 24); },
  prop2(b) { b.use('wood'); for (const s of [0, PI]) { b.push(0, 0, 0, 0, 0, s); b.box(.1, .62, .03, 0, .33, 0, .01, 0, .5, 0); b.pop(); } b.use('dark').cyl(.07, .12, 0, 0, 0, 'z', 10, .03); },
  prop3(b) { b.use('dark'); for (let i = 0; i < 3; i++) { b.push(0, 0, 0, 0, 0, i / 3 * PI * 2); b.box(.17, 1.15, .035, 0, .66, 0, .01, 0, .5, 0); b.use('yellow').box(.16, .06, .037, .0, 1.2, 0, .005, 0, .5, 0); b.use('dark'); b.pop(); } b.use('white'); body(b, [[-.34, 0], [-.24, .09], [0, .16], [.1, .17], [.1, 0]], 14); },
  reaper(b) {
    b.use('lgrey'); // fuselage with satcom hump
    b.lathe([[0, -4.6], [.2, -4.6], [.34, -4.3], [.46, -3.2], [.5, -1], [.5, 1.6], [.47, 2.6]].map(p => p), 22, 0, 0, 0, PI / 2); b.push(0, .1, 3.2, 0, 0, 0); b.geo(new THREE.SphereGeometry(1, 22, 14), 0, .02, 0); b.pop();
    b.pop && 0;
  },
};
// reaper needs non-uniform spheres, so it is assembled here
MISS.reaper = b => {
  const ell = (rx, ry, rz, x, y, z, a = 22, c = 14) => { const g = new THREE.SphereGeometry(1, a, c); g.scale(rx, ry, rz); g.computeVertexNormals(); g.translate(x, y, z); b.geo(g); };
  b.use('lgrey'); b.lathe([[0, -4.6], [.2, -4.6], [.32, -4.3], [.44, -3.2], [.5, -1], [.5, 1.6], [.48, 2.8], [.3, 3.9], [0, 4.3]], 22, 0, 0, 0, PI / 2); ell(.56, .6, 1.75, 0, .2, 2.75); ell(.4, .34, 1.6, 0, .34, .9);
  // long high-aspect wing
  const wing = (x0, c0, z0, x1, c1, z1, y0, y1, t0, t1, s) => { const W = [], n = 8; const af = t => .5 * Math.sqrt(Math.max(0, t)) * (1 - t) * 2.6; for (const [x, c, z, y, th] of [[x0, c0, z0, y0, t0], [x1, c1, z1, y1, t1]]) { const up = [], dn = []; for (let i = 0; i <= n; i++) { const t = i / n; up.push([s * x, y + af(t) * th, z - t * c]); dn.push([s * x, y - af(t) * th * .45, z - t * c]); } W.push([up, dn]); } const f = s > 0; for (let i = 0; i < n; i++) { const [A, B2] = W, nu = [0, 1, (i < 2 ? .7 : -.12)], nu2 = [0, 1, i < 1 ? .7 : -.12], nd = [0, -1, i < 2 ? .5 : 0]; const q = (a, c, d, e, n1, n2) => f ? b.quad(a, c, d, e, n1, n1, n2, n2) : b.quad(e, d, c, a, n2, n2, n1, n1); q(A[0][i], B2[0][i], B2[0][i + 1], A[0][i + 1], nu, nu2); q(A[1][i + 1], B2[1][i + 1], B2[1][i], A[1][i], nd, nd); } };
  for (const s of [1, -1]) {
    b.use('lgrey'); wing(.3, 1.5, 1.0, 3.6, 1.15, .82, .1, .22, .3, .24, s); wing(3.6, 1.15, .82, 9.0, .62, .5, .22, .5, .24, .12, s); b.use('grey').box(.06, .3, .7, s * 9.02, .56, .2, .02); b.use('dark').box(2.0, .012, .03, s * 5.2, .32, .02, 0, 0, 0, s * .05); b.box(1.8, .012, .03, s * 2.0, .2, -.02, 0, 0, 0, s * .035);
    b.push(0, 0, 0, 0, 0, -s * .96); b.use('lgrey').prism([[-4.4, .2], [-3.2, .2], [-3.75, 2.5], [-4.35, 2.5]], .09, 0, .03); b.pop(); // V tail
    // pylons + stores
    b.use('grey').box(.08, .26, .8, s * 1.7, -.02, .5, .02); b.box(.08, .26, .8, s * 2.9, .02, .45, .02); b.use('olive'); b.push(s * 1.7, -.34, .5); b.lathe([[0, -1.1], [.09, -1.05], [.14, -.7], [.14, .6], [.07, 1.0], [0, 1.1]], 14, 0, 0, 0, PI / 2); b.use('dark'); fins(b, 4, -1.05, .1, .14, .3, .2, .1); b.pop(); b.use('gun').box(.3, .08, .9, s * 2.9, -.14, .45, .02); for (const q of [-.13, .13]) { b.push(s * 2.9 + q, -.27, .5); MISS.hellfire(b); b.pop(); }
    b.use('redlamp').cyl(.03, .05, s * 9.02, .72, .3, 'y', 6);
  }
  b.use('lgrey').prism([[-4.4, -.2], [-3.4, -.3], [-4.0, -1.15], [-4.4, -1.15]], .08, 0, .025); b.use('dark').prism([[-3.0, .36], [-1.4, .42], [-1.5, .74], [-1.75, .78]], .34, 0, .05); b.use('black').box(.26, .22, .04, 0, .6, -1.44, .01);
  b.use('dark').cyl(.2, .1, 0, -.42, 3.0, 'y', 16); { const g = new THREE.SphereGeometry(.27, 18, 12); b.use('grey').geo(g, 0, -.62, 3.0); } b.use('seeker').cyl(.11, .06, .06, -.62, 3.25, 'z', 14); b.cyl(.06, .06, -.13, -.66, 3.22, 'z', 10); antenna(b, 0, .72, .4, .5, .06); b.use('dark').box(.02, .24, .2, 0, .8, 2.0, .005); b.decal('us', 1.2, .26, .505, .02, .2, 0, PI / 2); b.decal('us', 1.2, .26, -.505, .02, .2, 0, -PI / 2);
};
MISS.f16 = b => { // nose at +z, about 12 m long
  b.use('lgrey'); loft(b, [[-5.3, .52, .52, .06, 2], [-4.6, .6, .58, .06, 2.1], [-3.0, .74, .62, .06, 2.3], [-1.0, .86, .62, .06, 2.5], [.8, .78, .6, .08, 2.4], [2.0, .6, .56, .12, 2.2], [3.2, .5, .5, .1, 2], [4.2, .4, .4, .04, 2]], 26); b.use('grey'); loft(b, [[4.2, .4, .4, .04, 2], [5.2, .24, .24, -.02, 2], [6.1, .08, .08, -.06, 2], [6.5, .015, .015, -.07, 2]], 22); b.use('steel').rod([0, -.07, 6.4], [0, -.07, 7.0], .018, 6);
  b.use('lgrey'); loft(b, [[-1.2, .5, .3, -.58, 3], [.6, .52, .36, -.62, 3.4], [2.1, .5, .34, -.62, 3.6], [2.45, .47, .3, -.62, 3.6]], 24); b.use('black'); loft(b, [[2.46, .42, .25, -.62, 3.6], [2.47, .42, .25, -.62, 3.6]], 20); // chin intake
  b.use('glass'); loft(b, [[1.0, .1, .06, .56, 2], [1.4, .3, .3, .56, 2], [2.1, .38, .5, .56, 2], [2.9, .34, .44, .5, 2], [3.6, .16, .2, .42, 2], [3.9, .03, .04, .38, 2]], 22); b.use('dark').box(.5, .03, .05, 0, .98, 1.85, .01); b.use('lgrey'); loft(b, [[-3.6, .1, .1, .6, 2], [-1.4, .22, .24, .62, 2], [.6, .3, .32, .6, 2], [1.3, .3, .3, .56, 2]], 18);
  b.use('gun').lathe([[.5, 0], [.55, .1], [.42, .75], [.36, .8], [.33, .7], [.42, 0]], 24, 0, .06, -5.25, -PI / 2); b.use('black').cyl(.4, .04, 0, .06, -5.5, 'z', 20);
  for (const s of [-1, 1]) { b.use('lgrey'); surf(b, s * .45, 3.1, 2.6, .1, s * .95, 1.3, 1.6, .08, .05); surf(b, s * .7, 1.35, 3.5, .06, s * 3.95, -.95, .95, .04, .085); surf(b, s * .62, -3.5, 1.7, .02, s * 2.25, -4.55, .75, -.05, .045); b.use('grey').box(.07, .07, 1.7, s * 4.0, .04, -1.3, .02); b.push(s * 4.05, .04, -1.0); b.use('white'); body(b, [[-1.2, 0], [-1.2, .06], [1.0, .06], [1.2, 0]], 10); b.use('grey'); fins(b, 4, -1.15, .06, .16, .24, .12, .1, .015); fins(b, 4, .6, .06, .12, .16, .04, .1, .015); b.pop();
    b.use('dark').box(1.8, .012, .03, s * 2.1, .14, -1.62, 0, 0, s * -.02); b.push(s * .45, -.45, -3.6, 0, 0, s * .35); b.use('lgrey').prism([[-.7, 0], [.4, 0], [.0, -.62], [-.6, -.62]], .04, 0, .012); b.pop(); b.use('grey').box(.09, .24, 1.6, s * 1.95, -.12, -.5, .02); b.use(s > 0 ? 'redlamp' : 'bluelamp').cyl(.03, .1, s * 4.0, .1, -.6, 'y', 6); b.decal('flagA', .5, .34, s * .742, .16, -2.5, 0, s * PI / 2); }
  b.use('lgrey').prism([[-5.0, .55], [-1.9, .62], [-3.5, 1.15], [-4.45, 3.15], [-5.35, 3.15]], .1, 0, .035); b.use('dark').box(.02, 1.5, .04, 0, 1.9, -5.03, 0, .22); b.decal('n5', .7, .35, .056, 2.3, -4.7, 0, PI / 2); b.decal('n5', .7, .35, -.056, 2.3, -4.7, 0, -PI / 2); b.use('grey'); loft(b, [[-2.2, .06, .06, -.98, 2], [-1.6, .26, .26, -1.02, 2], [.6, .28, .28, -1.02, 2], [1.6, .04, .04, -1.0, 2]], 16); };
const tipRail = (b, x, y, z, k = 1) => { b.push(x, y, z); b.use('white'); body(b, [[-1.2 * k, 0], [-1.2 * k, .06], [1.0 * k, .06], [1.2 * k, 0]], 10); b.use('grey'); fins(b, 4, -1.15 * k, .06, .16, .24, .12, .1, .015); fins(b, 4, .6 * k, .06, .12, .16, .04, .1, .015); b.pop(); };
const nozzle = (b, x, y, z, R0, L = .8) => { b.use('gun').lathe([[R0 * 1.12, 0], [R0 * 1.15, .1], [R0 * .9, L * .9], [R0 * .8, L], [R0 * .74, L * .9], [R0 * .9, 0]], 22, x, y, z, -PI / 2); b.use('black').cyl(R0 * .86, .04, x, y, z - .25, 'z', 18); };
MISS.mig29 = b => { // twin tails, two engines slung under a broad blended wing, long nose
  b.use('lgrey'); loft(b, [[-3.6, .34, .2, .42, 2], [-1.4, .58, .42, .42, 2.2], [1.0, .62, .55, .4, 2.2], [2.6, .56, .56, .3, 2.1], [4.0, .47, .5, .16, 2], [5.0, .4, .42, .04, 2]], 26); b.use('grey'); loft(b, [[5.0, .4, .42, .04, 2], [6.0, .25, .26, -.03, 2], [6.8, .08, .08, -.08, 2], [7.1, .015, .015, -.1, 2]], 22); b.use('steel').rod([0, -.09, 7.0], [0, -.09, 7.8], .018, 6);
  b.use('glass'); loft(b, [[1.9, .1, .08, .84, 2], [2.4, .3, .32, .84, 2], [3.1, .38, .5, .8, 2], [3.8, .34, .42, .68, 2], [4.5, .14, .18, .52, 2], [4.8, .03, .04, .46, 2]], 22); b.use('dark').box(.5, .03, .05, 0, 1.24, 2.85, .01); b.use('lgrey'); loft(b, [[-3.4, .12, .1, .62, 2], [-1.4, .3, .26, .72, 2], [1.2, .32, .32, .8, 2], [2.1, .3, .28, .84, 2]], 18);
  for (const q of [-1, 1]) {
    b.push(q * .98, 0, 0); b.use('lgrey'); loft(b, [[-5.3, .5, .5, -.16, 2], [-4.6, .58, .56, -.16, 2.2], [-2.4, .58, .58, -.22, 2.8], [.4, .48, .56, -.32, 3.8], [1.9, .44, .52, -.36, 4.2]], 22); b.use('black'); loft(b, [[1.91, .38, .45, -.36, 4.2], [1.92, .38, .45, -.36, 4.2]], 18); b.use('red').box(.7, .7, .02, 0, -.36, 1.4, 0); b.pop(); nozzle(b, q * .98, -.16, -5.25, .46, .85);
    b.use('lgrey'); surf(b, q * .4, 4.3, 4.2, .34, q * 1.3, 1.9, 2.3, .28, .07); surf(b, q * 1.0, 1.95, 4.9, .24, q * 5.2, -1.55, 1.15, .14, .1); b.use('grey').box(.6, .012, .5, q * 3.6, .28, -2.0, .0); b.use('dark').box(2.6, .012, .03, q * 3.0, .31, -2.05, 0, q * .12); b.use('lgrey'); surf(b, q * 1.5, -3.7, 2.3, .02, q * 3.7, -5.5, 1.0, -.02, .05);
    b.push(q * 1.42, .2, 0, 0, 0, -q * .1); b.use('lgrey').prism([[-4.9, 0], [-2.0, 0], [-2.7, .3], [-4.5, 2.7], [-5.4, 2.7], [-5.2, .6]], .09, 0, .03); b.decal('n7', .7, .35, q * .052, 1.6, -4.6, 0, q * PI / 2); b.use('red').box(.1, .16, .5, 0, 2.55, -4.95, .02); b.pop();
    b.use('grey').box(.09, .24, 1.7, q * 2.35, .04, -.7, .02); b.box(.08, .2, 1.3, q * 3.7, .06, -1.0, .02); tipRail(b, q * 3.7, -.09, -.8, .95); b.use(q > 0 ? 'redlamp' : 'bluelamp').cyl(.03, .1, q * 5.22, .14, -2.1, 'y', 6); b.decal('flagB', .5, .34, q * .575, .3, 1.6, 0, q * PI / 2);
  }
};
MISS.a10 = b => { // straight wing, fat engine pods high on the tail, the cannon sticking out of the nose
  b.use('grey'); loft(b, [[-7.0, .14, .14, .35, 2], [-6.0, .32, .36, .3, 2.2], [-3.6, .56, .62, .16, 2.6], [-.5, .66, .74, .06, 2.8], [2.4, .66, .74, .06, 2.8], [4.2, .62, .68, .04, 2.5], [5.6, .5, .52, -.02, 2.2], [6.7, .26, .28, -.1, 2], [7.0, .1, .1, -.14, 2]], 26);
  b.use('glass'); loft(b, [[2.5, .1, .08, .74, 2], [3.0, .36, .38, .74, 2], [3.7, .44, .56, .74, 2], [4.4, .38, .44, .64, 2], [5.1, .12, .14, .5, 2], [5.3, .03, .03, .46, 2]], 22); b.use('dark').box(.6, .04, .06, 0, 1.24, 3.5, .01); b.box(.05, .5, .05, 0, .95, 4.45, .01, -.7); b.use('grey'); loft(b, [[-1.0, .1, .06, .74, 2], [1.4, .3, .2, .76, 2], [2.7, .36, .34, .76, 2]], 18);
  b.use('gun').cyl(.17, 1.1, -.08, -.32, 6.9, 'z', 16); for (let i = 0; i < 7; i++) b.cyl(.04, 1.5, -.08 + cos(i * .8976) * .11, -.32 + sin(i * .8976) * .11, 7.05, 'z', 8); b.use('black').cyl(.05, .02, -.08, -.32, 7.81, 'z', 8); b.use('white'); for (const q of [-1, 1]) for (let i = 0; i < 5; i++) b.prism([[6.1 - i * .16, -.34], [6.24 - i * .16, -.34], [6.17 - i * .16, -.22]], .012, q * (.36 + i * .03), 0);
  for (const q of [-1, 1]) {
    b.use('grey'); surf(b, q * .5, 1.7, 3.0, -.5, q * 3.2, 1.6, 2.9, -.5, .17); surf(b, q * 3.2, 1.6, 2.9, -.5, q * 8.6, .9, 1.9, .1, .14); b.use('dark').box(4.8, .012, .04, q * 5.6, -.1, -.6, 0, q * .06, 0, q * .11); b.use('grey'); b.push(q * 3.15, -.72, 0); loft(b, [[-1.6, .06, .06, 0, 2], [-1.0, .3, .3, 0, 2.2], [1.4, .32, .32, 0, 2.2], [2.3, .1, .1, 0, 2]], 18); b.pop(); b.use('rubber').cyl(.34, .2, q * 3.15, -.98, .3, 'x', 18, .34, .06);
    b.push(q * 1.28, 1.02, -3.0, .05); b.use('grey').lathe([[.5, -1.5], [.66, -1.0], [.74, .2], [.74, 1.1], [.66, 1.42], [.58, 1.42], [.56, 1.0], [.5, .6]], 26, 0, 0, 0, PI / 2); b.use('dark').cyl(.55, .05, 0, 0, .62, 'z', 22); b.use('steel').lathe([[0, 0], [.1, 0], [.02, .3], [0, .32]].reverse(), 14, 0, 0, .66, PI / 2); b.use('gun').lathe([[.3, -1.9], [.46, -1.5], [.5, -1.4]], 20, 0, 0, 0, PI / 2); b.use('black').cyl(.42, .03, 0, 0, -1.5, 'z', 18); b.pop(); b.use('grey').box(.7, .16, 1.5, q * .62, .72, -3.0, .05, 0, 0, q * .55);
    surf(b, q * .2, -5.3, 1.6, .42, q * 2.75, -5.4, 1.35, .42, .07); b.prism([[-7.05, -.35], [-5.4, -.35], [-5.3, .4], [-5.7, 1.95], [-6.9, 1.95]], .1, q * 2.78, .035); b.decal('n1', .7, .35, q * 2.835, 1.2, -6.2, 0, q * PI / 2); b.decal('flagA', .5, .34, q * .672, .1, -2.4, 0, q * PI / 2); b.use('grey').box(.09, .26, 1.1, q * 4.6, -.44, .2, .02); b.box(.09, .24, 1.0, q * 6.4, -.24, .15, .02); tipRail(b, q * 6.4, -.42, .2, .85); b.use(q > 0 ? 'redlamp' : 'bluelamp').cyl(.04, .1, q * 8.6, .14, .1, 'y', 6);
  }
};
MISS.su25 = b => { // slab-sided, shoulder wing, big single tail, rocket pods under the wing
  b.use('green', 1.5); loft(b, [[-6.6, .3, .3, .5, 2], [-5.2, .44, .5, .4, 2.4], [-2.6, .6, .68, .26, 3], [.6, .64, .74, .2, 3.4], [3.2, .56, .7, .14, 3], [4.8, .44, .54, .04, 2.4], [5.9, .3, .34, -.08, 2], [6.7, .17, .19, -.18, 2]], 24); b.use('dark'); loft(b, [[6.7, .15, .17, -.18, 2], [6.72, .15, .17, -.18, 2]], 14); b.use('steel').rod([.2, .1, 6.4], [.2, .1, 7.7], .02, 6);
  b.use('glass'); loft(b, [[2.7, .1, .08, .8, 2], [3.1, .3, .3, .78, 2], [3.7, .37, .42, .74, 2], [4.4, .32, .34, .6, 2], [5.0, .08, .08, .42, 2]], 20); b.use('dark').box(.5, .04, .06, 0, 1.14, 3.5, .01); b.use('green', 1.5); loft(b, [[-3.8, .2, .14, .82, 2], [.6, .34, .3, .82, 2], [2.9, .32, .34, .8, 2]], 18);
  for (const q of [-1, 1]) {
    b.push(q * .84, 0, 0); b.use('green', 1.5); loft(b, [[-4.7, .34, .36, .02, 2], [-3.8, .46, .48, .04, 2.2], [-1.0, .5, .54, .1, 2.6], [1.6, .46, .52, .12, 2.6], [2.5, .4, .48, .12, 2.2]], 20); b.use('black'); loft(b, [[2.51, .33, .41, .12, 2.2], [2.52, .33, .41, .12, 2.2]], 16); b.pop(); nozzle(b, q * .84, .02, -4.65, .32, .5);
    b.use('green', 1.5); surf(b, q * 1.2, 1.5, 3.3, .56, q * 7.0, -.5, 1.4, .3, .13); b.use('tan', .8).box(1.2, .012, 1.0, q * 3.4, .6, .1, 0, q * .2, 0, -q * .045); b.use('dark').box(4.6, .012, .04, q * 4.2, .53, -1.35, 0, q * .06, 0, -q * .045); b.use('green', 1.5); b.push(q * 7.05, .28, 0); loft(b, [[-2.3, .06, .06, 0, 2], [-1.6, .16, .16, 0, 2], [.2, .17, .17, 0, 2], [.9, .05, .05, 0, 2]], 14); b.pop(); surf(b, q * .3, -4.9, 1.7, .62, q * 2.3, -5.4, .9, .72, .06);
    for (const [x, y] of [[2.0, .34], [4.1, .24]]) { b.use('grey').box(.08, .26, 1.3, q * x, y - .02, .1, .02); b.use('lgrey').lathe([[.2, -.95], [.25, -.85], [.25, .75], [.2, .95]], 20, q * x, y - .38, .1, PI / 2); b.use('dark').cyl(.2, .02, q * x, y - .38, 1.05, 'z', 18); b.use('black'); for (let i = 0; i < 7; i++) b.cyl(.045, .02, q * x + (i ? cos(i * 1.047) * .13 : 0), y - .38 + (i ? sin(i * 1.047) * .13 : 0), 1.062, 'z', 8); }
    b.use('grey').box(.08, .2, 1.1, q * 3.05, .28, .1, .02); tipRail(b, q * 5.6, .08, -.1, .85); b.use(q > 0 ? 'redlamp' : 'bluelamp').cyl(.04, .1, q * 7.05, .46, .2, 'y', 6); b.decal('flagB', .5, .34, q * .625, .2, -2.0, 0, q * PI / 2);
  }
  b.use('green', 1.5).prism([[-6.3, .7], [-2.9, .8], [-4.4, 1.3], [-5.5, 3.0], [-6.7, 3.0]], .11, 0, .04); b.use('red').box(.12, .2, .7, 0, 2.86, -6.05, .02); for (const q of [-1, 1]) b.decal('n5', .8, .4, q * .062, 2.1, -5.6, 0, q * PI / 2); b.use('gun').cyl(.06, .8, .22, -.52, 4.9, 'z', 8); b.cyl(.06, .8, .08, -.52, 4.9, 'z', 8);
};
// [nose z, main x, main z] per aircraft; all of them sit at the same height so any of them fits the same shelter slot
const GEAR = { f16: [2, 1, -1], mig29: [3.6, 1.35, -1.1], a10: [4.6, 3.15, .1], su25: [4.2, 1.15, -.9] };
const gear3 = t => build('gear' + t, b => { const [nz, mx, mz] = GEAR[t]; b.use('white').rod([0, -.4, nz - .1], [0, -1.18, nz], .06); b.use('rubber').cyl(.2, .13, 0, -1.2, nz, 'x', 16, .2, .04); for (const s of [-1, 1]) { b.use('white').rod([s * mx * .8, -.4, mz + .1], [s * mx * .95, -1.08, mz], .07); b.use('rubber').cyl(.3, .18, s * mx, -1.1, mz, 'x', 18, .3, .05); b.use('steel').cyl(.14, .2, s * mx, -1.1, mz, 'x', 10); } }, { noAO: 1 });
// what hangs under the wings for each loadout: [missile, [x, y, z] ...]
const PYLON = { f16: [['stormshadow', [1.95, -.5, -.45]], ['harm', [1.95, -.42, -.5]], ['aim120', [1.95, -.36, -.4], [3.0, -.12, -.7]]], mig29: [['kh29', [2.35, -.3, -.7]], ['kh31', [2.35, -.42, -.7]], ['r77', [2.35, -.2, -.6], [3.05, .0, -.8]]], a10: [['maverick', [4.6, -.75, .25], [3.95, -.8, .3]]], su25: [['kh25', [3.05, .04, .2]]] };
MISS.tb2 = b => { // twin booms, inverted V tail, pusher engine
  const ell = (rx, ry, rz, x, y, z) => { const g = new THREE.SphereGeometry(1, 20, 14); g.scale(rx, ry, rz); g.computeVertexNormals(); g.translate(x, y, z); b.geo(g); }; b.use('lgrey'); b.lathe([[0, -1.5], [.3, -1.45], [.42, -1.1], [.46, 0], [.44, 1.3], [.3, 2.1], [.12, 2.55], [0, 2.65]], 20, 0, 0, 0, PI / 2); ell(.36, .3, 1.1, 0, .28, .7);
  for (const s of [1, -1]) { const w = (x0, c0, z0, y0, t0, x1, c1, z1, y1, t1) => { const n = 7, af = t => .5 * Math.sqrt(Math.max(0, t)) * (1 - t) * 2.6, W = [[x0, c0, z0, y0, t0], [x1, c1, z1, y1, t1]].map(([x, c, z, y, th]) => { const u = [], d = []; for (let i = 0; i <= n; i++) { const t = i / n; u.push([s * x, y + af(t) * th, z - t * c]); d.push([s * x, y - af(t) * th * .4, z - t * c]); } return [u, d]; }); for (let i = 0; i < n; i++) { const [A, B2] = W, q = (a, c, d, e, N) => s > 0 ? b.quad(a, c, d, e, N) : b.quad(e, d, c, a, N); q(A[0][i], B2[0][i], B2[0][i + 1], A[0][i + 1], [0, 1, i < 1 ? .7 : -.1]); q(A[1][i + 1], B2[1][i + 1], B2[1][i], A[1][i], [0, -1, i < 1 ? .5 : 0]); } }; b.use('lgrey'); w(.3, 1.0, .55, .12, .26, 2.2, .95, .5, .16, .24); w(2.2, .95, .5, .16, .24, 6.0, .55, .28, .34, .12);
    b.use('grey').box(.05, .26, .55, s * 6.02, .42, .02, .02); b.use('lgrey').cyl(.09, 3.6, s * 1.25, .12, -1.7, 'z', 12, .11); b.use('dark').box(1.6, .012, .03, s * 3.6, .27, -.32, 0, 0, 0, s * .045); b.push(s * 1.25, .12, -3.25, 0, 0, s * .86); b.use('lgrey').prism([[-.5, 0], [.35, 0], [.05, 1.62], [-.5, 1.62]], .06, 0, .02); b.pop(); b.use('grey').box(.07, .2, .5, s * 1.9, -.02, .1, .02); for (const q of [-.11, .11]) { b.push(s * 1.9 + q, -.2, .15); MISS.maml(b); b.pop(); } b.use('redlamp').cyl(.025, .05, s * 6.02, .57, .1, 'y', 6); }
  b.use('dark').box(.4, .3, .5, 0, .3, -1.1, .06); b.cyl(.16, .3, 0, .06, -1.55, 'z', 14); { const g = new THREE.SphereGeometry(.2, 16, 12); b.use('grey').geo(g, 0, -.5, 1.35); } b.use('seeker').cyl(.08, .05, .03, -.5, 1.53, 'z', 12); b.use('dark').cyl(.12, .12, 0, -.38, 1.35, 'y', 12); antenna(b, 0, .55, .2, .45, .05); b.decal('us', .9, .2, .47, .02, .1, 0, PI / 2); b.decal('us', .9, .2, -.47, .02, .1, 0, -PI / 2); };
const gear2 = () => build('tbgear', b => { b.use('steel'); b.rod([0, -.1, 1.8], [0, -.76, 1.9], .035); b.use('rubber').cyl(.15, .1, 0, -.78, 1.9, 'x', 14, .15, .03); for (const s of [-1, 1]) { b.use('steel').rod([s * .3, -.2, -.4], [s * .85, -.74, -.4], .035); b.use('rubber').cyl(.17, .11, s * .9, -.76, -.4, 'x', 14, .17, .03); } }, { noAO: 1 });
const gearGeo = () => build('rpgear', b => { b.use('steel'); b.rod([0, 0, 2.5], [0, -.95, 2.7], .05); for (const s of [-1, 1]) { b.rod([s * .3, -.1, -.4], [s * 1.2, -.9, -.45], .05); b.use('rubber').cyl(.24, .14, s * 1.25, -.88, -.45, 'x', 16, .24, .05); b.use('steel'); } b.use('rubber').cyl(.2, .12, 0, -.92, 2.72, 'x', 16, .2, .04); }, { noAO: 1 });
export function showLoad(g, ld, n) { const L = g.userData.loads; if (!L) return; L.forEach((S, i) => S.forEach((k, j) => k.visible = i === Math.min(ld || 0, L.length - 1) && j < n)); g.userData.load = L[Math.min(ld || 0, L.length - 1)]; }
export function makeMissile(type, side, small) {
  const m = mat(side), g = new THREE.Group(); g.add(mesh(build('mis_' + type, MISS[type]), m));
  if (type === 'shahed') { const p = mesh(build('prop2', MISS.prop2, { noAO: 1 }), m); p.position.set(0, .06, -1.6); g.add(p); g.userData.prop = p; }
  if (type === 'reaper') { const p = mesh(build('prop3', MISS.prop3, { noAO: 1 }), m); p.position.set(0, 0, -4.72); g.add(p); g.userData.prop = p; const w = mesh(gearGeo(), m); g.add(w); g.userData.gear = w; }
  if (GEAR[type]) { const w = mesh(gear3(type), m); g.add(w); g.userData.gear = w; g.userData.loads = PYLON[type].map(([t, ...P]) => P.flatMap(([x, y, z]) => [-1, 1].map(q => { const k = new THREE.Group(); k.add(mesh(build('mis_' + t, MISS[t]), m)); if (t === 'stormshadow') k.add(mesh(build('mis_ssfold', MISS.ssfold), m)); k.position.set(q * x, y, z); g.add(k); return k; }))); g.userData.load = g.userData.loads[0]; showLoad(g, 0, 9); }
  if (type === 'stormshadow') { g.userData.wings = [-1, 1].map(q => { const w = new THREE.Group(), k = mesh(build('mis_sswing', MISS.sswing, { noAO: 1 }), m); w.position.set(q * .2, .2, .25); w.scale.x = 1; if (q < 0) k.rotation.z = PI; w.add(k); w.userData.s = q; g.add(w); return w; }); }
  if (type === 'arrow3') { const p = mesh(build('mis_ar3b', MISS.ar3b), m); g.add(p); g.userData.booster = p; }
  if (type === 'tb2') { const p = mesh(build('prop2', MISS.prop2, { noAO: 1 }), m); p.position.set(0, .06, -1.76); p.scale.setScalar(1.25); g.add(p); g.userData.prop = p; const w = mesh(gear2(), m); g.add(w); g.userData.gear = w; }
  if (type === 'tomahawk') { const p = mesh(build('mis_booster', MISS.booster), m); p.position.z = -3.4; g.add(p); g.userData.booster = p; const w = mesh(build('mis_tkwing', MISS.tkwing), m); g.add(w); g.userData.wing = w; }
  if (small) g.traverse(o => { o.castShadow = false; }); return g;
}
export const MISSILE_LEN = { tamir: 3, stunner: 4.6, pac3: 5.2, m48n6: 7.5, gmlrs: 3.9, hellfire: 1.6, tomahawk: 5.6, iskander: 7.2, shahed: 2.8, reaper: 9, thaad: 6.2, amraam: 3.7, p57e6: 3.2, brahmos: 7.8, grad: 2.8, maml: 1, tb2: 6.2, arrow3: 6.8, m40n6: 7.7, atacms: 4, stormshadow: 4, f16: 11, mig29: 12.4, a10: 13, su25: 11.5, harm: 4.1, kh31: 4.5, kh29: 3.9, maverick: 2.4, kh25: 3.5, aim120: 3.7, r77: 3.7, sm6: 6, vulkan: 8 };

export function makeUnit(type, side) { const u = MAKERS[type](side); u.type = type; u.side = side; return u; }
export function triCount(o) { let t = 0; o.traverse(x => { if (x.isMesh) t += x.geometry.attributes.position.count / 3 * (x.isInstancedMesh ? x.count : 1); }); return t; }
