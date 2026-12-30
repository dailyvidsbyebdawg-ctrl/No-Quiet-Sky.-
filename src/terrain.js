// Pure world layout + heightfield. No rendering here: the simulation uses it too.
import { MAPS, isleMap } from './maps.js'; export { MAPS };
export const W = 1200, D = 1400, STEP = 6, NX = W / STEP + 1, NZ = Math.round(D / STEP) + 1;
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function vnoise(x, y) { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h2(a, b) * (1 - u) + h2(a + 1, b) * u) * (1 - v) + (h2(a, b + 1) * (1 - u) + h2(a + 1, b + 1) * u) * v; }
export const fbm = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vnoise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s; };
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// ---- where things stand ----
const BASE = {
  infra: [{ type: 'hq', x: 0, z: 455, r: 34 }, { type: 'power', x: -235, z: 385, r: 46 }, { type: 'factory', x: 190, z: 330, r: 36 }, { type: 'factory', x: 225, z: 440, r: 36 }, { type: 'port', x: 135, z: 168, r: 40 }],
  dist: [{ x: 5, z: 205, r: 62, tall: .7 }, { x: -95, z: 300, r: 66, tall: .35 }, { x: 45, z: 325, r: 62, tall: 1 }, { x: -185, z: 215, r: 54, tall: .4 }, { x: -105, z: 490, r: 56, tall: .25 }],
};
export const layout = { a: null, b: null }, buildings = [], H = new Float32Array(NX * NZ); export let MAP = null, mapId = '', FACS = { a: 'av', b: 'ka' };
export const roads = [], cross = [], hwz = x => Math.sin(x * .0065) * 26 + Math.sin(x * .0021 + 1) * 18;
// ---- six islands in a ring. You are always at the near end; the rest shifts with the seed ----
export const isles = [], SIDES6 = ['a', 'b', 'c', 'd', 'e', 'f']; const rocks = [];
function throwIsles(seed) { const R = rng(seed * 7919 + 13), P = [[0, 470], [-385, 235], [-385, -235], [0, -470], [385, -235], [385, 235]]; isles.length = 0; rocks.length = 0; P.forEach(([x, z], i) => isles.push({ side: SIDES6[i], x: x + (i ? (R() - .5) * 26 : 0), z: z + (i ? (R() - .5) * 40 : 0), r: 163 + R() * 8, q: R() * 90, ha: Math.atan2(x, z) + (R() - .5) * 1.5, hh: 26 + R() * 44, hw: .55 + R() * .5 })); for (let i = 0; i < 400 && rocks.length < 13; i++) { const x = (R() - .5) * 1100, z = (R() - .5) * 1300, r = 11 + R() * R() * 26; if (isles.some(o => Math.hypot(o.x - x, o.z - z) < o.r * 1.12 + r + 34) || rocks.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + r + 70)) continue; rocks.push([x, z, r, 3 + R() * r * .7]); } }
const isleD = (o, x, z) => Math.hypot(x - o.x, z - o.z) * (1 + (fbm(x * .013 + o.q, z * .013 + o.q * .7, 3) - .45) * .42);
function isleH(x, z) {
  let h = -9.5; for (const o of isles) { const d0 = Math.hypot(x - o.x, z - o.z); if (d0 > o.r * 1.7) continue; const d = isleD(o, x, z), t = o.r - d; let q; if (t < 0) q = -1 - Math.min(9, -t * .16); else { q = 1.2 + sm(0, 20, t) * 3.7 + sm(20, 60, t) * (fbm(x * .02 + o.q, z * .02, 2) - .4) * 1.1; const a = Math.atan2(x - o.x, z - o.z) - o.ha, c = Math.cos(a), e = sm(Math.cos(o.hw + .35), Math.cos(o.hw * .45), c) * sm(o.r * .60, o.r * .86, d); if (e > 0) q += e * sm(0, 16, t) * o.hh * (.35 + 1.1 * fbm(x * .03 + o.q, z * .03, 4)); } if (q > h) h = q; }
  for (const [ix, iz, r, ih] of rocks) { const d = Math.hypot(x - ix, z - iz) * (1 + (fbm(x * .05 + ix, z * .05, 3) - .45) * .7), k = 1 - sm(r * .3, r, d); if (k > 0) h = Math.max(h, -4 + (ih + 4) * k * (.75 + .5 * fbm(x * .09, z * .09 + ix, 2))); } return h;
}
// whose island is this, if anybody's
export const isleOf = s => isles.find(o => o.side === s); export const isleAt = (x, z, m = 1.32) => { let b = null, bd = 1e9; for (const o of isles) { const d = Math.hypot(x - o.x, z - o.z); if (d < o.r * m && d < bd) { bd = d; b = o; } } return b && b.side; };
let flats = []; const HUB = { hm: 1, fr: 1 }; // fight out of tunnels
export const coast = (x, s, M = MAP) => { const c = M.coast; let b = c.base + (fbm(x * c.f + 5 * s, 3.3 * s, 3) - .45) * c.amp + Math.abs(x) * .02; if (c.bay) b += (c.bay[2] - c.base) * sm(-c.bay[0], -c.bay[1], -x); return b; };
export function rawH(x, z, M = MAP) {
  if (M.isles) return isleH(x, z);
  const s = z >= 0 || M.land ? 1 : -1, az = Math.abs(z), t = M.land ? Math.min(az + 60, M.sea ? x - M.sea - (fbm(z * .008 + 2, 1.7, 3) - .45) * 60 : 1e9) : Math.max(az - coast(x, s, M), M.neck ? (x - M.neck - (fbm(z * .011 + 4, 2.3, 3) - .45) * 44) * .9 : -1e9); let h;
  if (t < 0) h = -1 - Math.min(9, -t * .16); else {
    h = 1.2 + sm(0, 26, t) * M.low; const ax = Math.abs(x); const hill = sm(20, 130, t) * (fbm(x * M.hf + 40 * s, z * M.hf, 4) - .38) * M.hill; h += Math.max(0, hill) * .8;
    if (M.dunes) { const n = fbm(x * .004 + 7, z * .004, 2) * 9, q = Math.abs(Math.sin(x * .021 + z * .011 + n)); h += sm(40, 150, t) * M.dunes * (1 - q) * (1 - q) * (.4 + fbm(x * .009, z * .009 + 3, 2)); }
    const back = Math.max(sm(500, 680, az), sm(M.neck && x > 0 ? 420 : 330, M.neck && x > 0 ? 580 : 560, ax) * sm(30, 160, t)); let bk = back * (M.back[0] + M.back[1] * fbm(x * .007 + 9, z * .007 + 4 * s, 5) * back); if (M.mesa) bk = bk * .45 + Math.round(bk / 15) * 15 * .55; h += bk;
  }
  if (M.islands) for (const [ix, iz, r, ih] of M.islands) { const d = Math.hypot(x - ix, z - iz) * (1 + (fbm(x * .03 + ix, z * .03, 3) - .45) * .55), k = 1 - sm(r * .45, r, d); if (k > 0) h = Math.max(h, -3.2 + (ih + 3.2 + (fbm(x * .05, z * .05 + ix, 2) - .4) * 2.2) * k); }
  return h;
}
const RC = 4, RX = W / RC, RZ = D / RC, solid = new Float32Array(RX * RZ), roofs = new Float32Array(RX * RZ), siteTop = new Float32Array(RX * RZ), cells = new Map(); const rk = (x, z) => Math.floor((z + D / 2) / RC) * RX + Math.floor((x + W / 2) / RC);
// Puts a theatre in place. fac says who holds which side: the player is always 'a', on the near shore.
export function setMap(id, fac, seed, clime) {
  const M = id === 'isles' ? isleMap(seed || 1, clime || 'ice') : MAPS[id] || MAPS.strait; MAP = M; mapId = MAPS[id] ? id : 'strait'; FACS = fac || { a: M.teams[0], b: M.teams[1] };
  if (M.isles) { throwIsles(M.seed); layout.a = { infra: [], districts: [] }; layout.b = { infra: [], districts: [] }; } else for (const s of ['a', 'b']) { const f = M.sym === 'mir' ? [1, s === 'a' ? 1 : -1] : s === 'a' ? [1, 1] : [-1, -1], nm = M.names[FACS[s]] || Object.values(M.names)[s === 'a' ? 0 : 1]; const pt = (o, i, n) => ({ ...o, x: o.x * f[0], z: (o.z + M.dz) * f[1], name: n[i] }); layout[s] = { infra: BASE.infra.map((o, i) => pt(o, i, nm.infra)), districts: BASE.dist.map((o, i) => ({ ...pt(o, i, nm.dist), tall: o.tall * M.tall })) }; const g = s === 'a' ? 1 : -1, hb = M.hubs && HUB[FACS[s]]; if (hb) layout[s].infra = M.hubs.map(([x, z], i) => ({ type: 'hub', x: x * f[0], z: z * g, r: 24, hid: 1, name: nm.infra[i] })); else if (M.land) layout[s].infra[4].type = 'factory'; const p = layout[s].infra[4]; if (p.type !== 'port') continue; if (M.portx) p.x = M.portx * f[0]; p.z = g * (coast(p.x, g) + 13); if (M.portx) for (const q of layout[s].districts) if (Math.hypot(q.x - p.x, q.z - p.z) < q.r + p.r + 14) q.z += g * (q.r + p.r + 14 - Math.hypot(q.x - p.x, q.z - p.z) + 6); if (M.coast.base < 60) { const q = layout[s].districts[0]; q.z -= g * 46; } }
  flats = [...layout.a.infra, ...layout.a.districts, ...layout.b.infra, ...layout.b.districts].map(o => ({ x: o.x, z: o.z, r: o.r * 1.08 }));
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = i * STEP - W / 2, z = j * STEP - D / 2; let h = rawH(x, z, M);
    if (h > 0) for (const f of flats) { const d = Math.hypot(x - f.x, z - f.z), k = 1 - sm(f.r * .85, f.r * 1.6, d); if (k > 0) h += (5.2 - h) * k; }
    if (M.army && M.cross) for (const c of M.cross) if (c.kind === 'road') { const d = Math.abs(x - c.x), az = Math.abs(z), k = (1 - sm(12, 52, d)) * (1 - sm(c.half + 30, c.half + 110, az)); if (k > 0) { let a = 0; for (let q = -2; q < 3; q++) a += rawH(c.x, z * .8 + q * 34, M) / 5; h += (Math.max(4.6, a * .7) - h) * k; } }
    if (M.highway) { const d = Math.abs(z - hwz(x)); h += (4.6 + Math.sin(x * .011) * .9 - h) * (1 - sm(24, 78, d)); }
    for (const s of ['a', 'b']) { const p = layout[s].infra[4]; if (!p || p.type !== 'port') continue; const d = Math.hypot(x - p.x, z - p.z); const q = (z - p.z) * (s === 'a' ? 1 : -1); if (d < 52) { if (q > -11) { if (h > -1 || Math.abs(x - p.x) < 37) h += (3.4 - h) * (1 - sm(38, 50, d)); } else h = Math.min(h, -3); } } // ports reach the water
    H[j * NX + i] = h;
  }
  buildings.length = 0; for (const s of ['a', 'b']) layout[s].districts.forEach((d, di) => { if (M.bare && di !== 1 && di !== 3) { d.id = di; d.rot = 0; return; }
    const R = rng(di * 97 + 11), rot = (di * .37 + .1) % .6 - .3, ca = Math.cos(rot), sa = Math.sin(rot), sg = s === 'a' ? 1 : -1; d.id = di; d.rot = rot; const B = 25;
    for (let gx = -4; gx <= 4; gx++) for (let gz = -4; gz <= 4; gz++) {
      const cx = gx * B, cz = gz * B; if (Math.hypot(cx, cz) > d.r) continue; const core = 1 - Math.hypot(cx, cz) / d.r; const q = R();
      if (q < .06) { continue; } // little squares and parks
      const lots = q < .3 + core * d.tall * .5 ? [[0, 0, 17, 17]] : q < .6 ? [[-4.8, 0, 8, 17], [4.8, 0, 8, 17]] : [[-4.8, -4.8, 8, 8], [4.8, -4.8, 8, 8], [-4.8, 4.8, 8, 8], [4.8, 4.8, 8, 8]];
      for (const L of lots) {
        const r = R(), big = L[2] > 10 && L[3] > 10; let hh = 6 + r * 7 + core * d.tall * (big ? 34 : 14) * (.4 + R() * .8); const ty = hh > 26 ? 2 : big || L[3] > 10 ? 1 : 0; const lx = cx + L[0], lz = cz + L[1];
        const b = { side: s, d: di, x: d.x + sg * (lx * ca - lz * sa), z: d.z + sg * (lx * sa + lz * ca), w: L[2] * (.86 + R() * .12), l: L[3] * (.86 + R() * .12), h: hh, rot: -rot + (sg < 0 ? Math.PI : 0), type: ty, seed: R(), dead: 0 }; if (groundH(b.x, b.z) < 2) continue; b.y = groundH(b.x, b.z) - .4; buildings.push(b);
      }
    }
  });
  roads.length = 0; cross.length = 0; const curve = (a, b, bend) => { const p = [], mx = (a.x + b.x) / 2 + (b.z - a.z) * bend, mz = (a.z + b.z) / 2 - (b.x - a.x) * bend; for (let i = 0; i <= 28; i++) { const t = i / 28, q = 1 - t; p.push([q * q * a.x + 2 * q * t * mx + t * t * b.x, q * q * a.z + 2 * q * t * mz + t * t * b.z]); } return p; };
  for (const c of M.army ? M.cross || [] : []) { const K = c.kind, end = k => { if (K === 'road') return k * c.half; if (K === 'bridge' || K === 'river') { let z = 0; while (z < 260 && !(groundH(c.x, k * z) >= (K === 'bridge' ? 4 : 3) && groundH(c.x, k * (z + 8)) >= 3)) z += 2; return k * (z + (K === 'bridge' ? 12 : 3)); } let z = 250; while (z > 40 && groundH(c.x, k * z) >= 3) z -= 2; return k * (z + 5); }; const q = { ...c, st0: c.st, z1: end(1), z0: end(-1) }; q.y1 = groundH(c.x, q.z1); q.y0 = groundH(c.x, q.z0); cross.push(q); }
  if (!M.isles) for (const s of ['a', 'b']) { const L = layout[s], sg = s === 'a' ? 1 : -1, hub = L.districts[2], add = (pts, w) => roads.push({ pts, side: s, w }); [...L.infra, ...L.districts].forEach((o, i) => { if (o !== hub) add(curve(hub, o, (i % 2 ? .16 : -.13)), 6.5); }); add(curve({ x: sg * -380, z: sg * 260 }, { x: sg * 380, z: sg * 285 }, .12), 7.5); add(curve(L.infra[1], L.districts[4], .2), 6); add(curve(L.infra[0], L.infra[3], .1), 6); for (const c of cross) add(curve({ x: c.x, z: s === 'a' ? c.z1 - 4 : c.z0 + 4 }, { x: c.x + 6, z: sg * 268 }, .03), 7); }
  for (const c of cross) if (c.kind === 'road') for (const k of [1, -1]) roads.push({ pts: Array.from({ length: 9 }, (_, i) => [c.x, k * (c.half + 4) * i / 8]), side: k > 0 ? 'a' : 'b', w: 7 });
  if (M.highway) for (const k of [1, -1]) roads.push({ pts: Array.from({ length: 61 }, (_, i) => { const x = -590 + i * 19.67; return [x, hwz(x) + k * 9]; }), side: k > 0 ? 'a' : 'b', w: 10, hw: 1 });
  solid.fill(0); roofs.fill(0); siteTop.fill(0); cells.clear();
  for (const b of buildings) { const r = Math.hypot(b.w, b.l) / 2, top = b.y + b.h, c = Math.cos(b.rot), n = Math.sin(b.rot); for (let x = b.x - r - RC; x <= b.x + r + RC; x += RC) for (let z = b.z - r - RC; z <= b.z + r + RC; z += RC) { const k = rk(x, z), X = (Math.floor(x / RC) + .5) * RC - b.x, Z = (Math.floor(z / RC) + .5) * RC - b.z, u = Math.abs(X * c - Z * n), v = Math.abs(X * n + Z * c); if (u > b.w / 2 + 2.9 || v > b.l / 2 + 2.9) continue; if (top > solid[k]) solid[k] = top; const L = cells.get(k); L ? L.push(b) : cells.set(k, [b]); } }
  for (const s of ['a', 'b']) for (const o of layout[s].infra) { const g = SITE[o.type], y0 = groundH(o.x, o.z), sg = s === 'a' ? 1 : -1; for (let j = 0; j < 28; j++) for (let i = 0; i < 28; i++) { const q = parseInt(g[j * 28 + i], 36); if (!q) continue; const k = rk(o.x + sg * (i - 13.5) * RC, o.z + sg * (j - 13.5) * RC), h = y0 + q * 2; if (h > siteTop[k]) siteTop[k] = h; if (h > solid[k]) solid[k] = h; } }
  cross.forEach((c, i) => { if (c.kind === 'bridge' || c.kind === 'cause') for (let z = c.z0; z <= c.z1; z += RC) for (const o of [-4, 0, 4]) { const k = rk(c.x + o, z), h = deckY(i, z, 1) + 1.2; solid[k] = Math.max(solid[k], h); siteTop[k] = Math.max(siteTop[k], h); } });
  for (let z = 1; z < RZ - 1; z++) for (let x = 1; x < RX - 1; x++) { let m = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) m = Math.max(m, solid[(z + j) * RX + x + i]); roofs[z * RX + x] = m; }
}
// height of the road surface over a crossing: st 1 as built, 2 temporary, 0 gone
export const DECK = 21, GAP = 34;
export function deckY(i, z, st) {
  const c = cross[i], g = groundH(c.x, z), k = c.kind; if (k === 'road') return g; if (k === 'ferry') return Math.max(1.5, g); if (k === 'river') return st ? Math.max(1.15, g) : Math.max(0, g); if (k === 'ice') return Math.max(.95, g + .1);
  const e = z > 0 ? c.z1 : -c.z0, a = z > 0 ? c.y1 : c.y0; if (k === 'cause') { const t = Math.max(0, Math.min(1, (e - Math.abs(z)) / 34)); return Math.max(g + .5, a + .3 + (6.2 - a) * t * t * (3 - 2 * t)); } const t = Math.max(0, Math.min(1, (e - Math.abs(z)) / 78)); return a + .4 + (DECK - a) * t * t * (3 - 2 * t);
}
// can it be cut at all
export const cuts = k => k !== 'road' && k !== 'ferry';
// a cut bridge stops being something you can fly into
export function cutCross(i, up) { const c = cross[i]; if (!c || (c.kind !== 'bridge' && c.kind !== 'cause')) return; for (let z = -GAP; z <= GAP; z += RC) for (const o of [-4, 0, 4]) { const k = rk(c.x + o, z), h = up ? deckY(i, z, 1) + 1.2 : 0; solid[k] = siteTop[k] = h; } }
export const solidAt = (x, z) => solid[rk(x, z)] > 0;
export function groundH(x, z) {
  let u = (x + W / 2) / STEP, v = (z + D / 2) / STEP; u = Math.min(NX - 1.001, Math.max(0, u)); v = Math.min(NZ - 1.001, Math.max(0, v)); const i = u | 0, j = v | 0; u -= i; v -= j; const k = j * NX + i;
  return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + NX] * (1 - u) + H[k + NX + 1] * u) * v;
}
export const slope = (x, z) => Math.hypot(groundH(x + 5, z) - groundH(x - 5, z), groundH(x, z + 5) - groundH(x, z - 5)) / 10;

export const inLand = (x, z, side) => MAP.isles ? isleAt(x, z) === side && groundH(x, z) > 2.2 : (side === 'a' ? z > 0 : z < 0) && Math.abs(z) > (MAP.land ? 20 : 0) && Math.abs(x) < 390 && Math.abs(z) < 580 && groundH(x, z) > 2.2;
// open water on your own side of the strait, deep enough all round the hull
export const canSail = (x, z, side, units = [], self) => { const o = side === 'a' ? 1 : -1; if (MAP.isles) { const q = isleOf(side); if (isleAt(x, z, 1.75) !== side || Math.hypot(x - q.x, z - q.z) > q.r + 105) return false; } else if (z * o < 33 || Math.abs(x) > 400) return false; for (const c of cross) if (c.kind !== 'road' && Math.abs(c.x - x) < 48) return false; for (const [a, b] of [[0, 0], [34, 0], [-34, 0], [0, 22], [0, -22], [24, 16], [-24, 16], [24, -16], [-24, -16]]) if (groundH(x + a, z + b) > -1.6) return false; for (const u of units) if (u !== self && u.sea && u.side === side && !u.dead && Math.hypot((u.go ? u.go[0] : u.x) - x, ((u.go ? u.go[1] : u.z) - z) * 1.6) < 62) return false; return true; };
// a course through open water, around islands: grid search, then straightened. null means steer straight there
export function seaPath(x0, z0, x1, z1) {
  const wet = (x, z) => groundH(x, z) < -1.4 && groundH(x + 16, z) < -1 && groundH(x - 16, z) < -1 && groundH(x, z + 14) < -1 && groundH(x, z - 14) < -1, clear = (a, b, c, d) => { const n = Math.ceil(Math.hypot(c - a, d - b) / 9); for (let i = 1; i < n; i++) if (!wet(a + (c - a) * i / n, b + (d - b) * i / n)) return false; return true; };
  if (clear(x0, z0, x1, z1)) return null; const G = 16, OX = MAP.isles ? 584 : 408, OZ = MAP.isles ? 680 : 184, NX2 = OX * 2 / G + 1 | 0, NZ2 = OZ * 2 / G + 1 | 0, ix = x => Math.max(0, Math.min(NX2 - 1, Math.round((x + OX) / G))), iz = z => Math.max(0, Math.min(NZ2 - 1, Math.round((z + OZ) / G))), wx = i => i * G - OX, wz = j => j * G - OZ, s = iz(z0) * NX2 + ix(x0), e = iz(z1) * NX2 + ix(x1), from = new Int32Array(NX2 * NZ2).fill(-1), Q = [s]; from[s] = s;
  for (let q = 0; q < Q.length && from[e] < 0; q++) { const k = Q[q], i = k % NX2, j = k / NX2 | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const I = i + a, J = j + b, n = J * NX2 + I; if (I < 0 || J < 0 || I >= NX2 || J >= NZ2 || from[n] >= 0 || (n !== e && !wet(wx(I), wz(J)))) continue; from[n] = k; Q.push(n); } }
  if (from[e] < 0) return null; const P = []; for (let k = e; k !== s; k = from[k]) P.unshift([wx(k % NX2), wz(k / NX2 | 0)]); const out = []; let a = [x0, z0]; for (let i = 0; i < P.length - 1; i++) if (!clear(a[0], a[1], P[i + 1][0], P[i + 1][1])) { out.push(P[i]); a = P[i]; } return out.length ? out : null;
}
export function canBuild(x, z, side, r = 9, units = []) {
  if (!inLand(x, z, side) || slope(x, z) > (r > 15 ? .13 : .34)) return false; if (r > 15) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (Math.abs(groundH(x + a, z + b) - groundH(x, z)) > 2.6) return false;
  if (!MAP.isles) for (const i of layout[side].infra) if (Math.hypot(i.x - x, i.z - z) < i.r + r * .4) return false;
  for (const u of units) if (u.side === side && !u.dead && Math.hypot(u.x - x, u.z - z) < (u.r || 10) + r) return false;
  for (const b of buildings) if (b.side === side && !b.dead && Math.abs(b.x - x) < r + b.w * .55 && Math.abs(b.z - z) < r + b.l * .55) return false; return true;
}


// ---- rooftops ----
// Height of every structure on the industrial sites, 4 units a cell, 2 units a step (base 36), read off the models.
const SITE = {
  hq: '0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000055522222222222255500000000005552222222222225550000000000020000000000000020000000000002333300000000002000000000000233332222222200200000000000023344555555440020000000000002004488888844002000000000000200449bagj844002000000000000200449bacj8440020000000000002004488888844332000000000000200445555554433200000000000020022243342233320000000000002000003333003332000000000000200000077000000200000000000555222222222222555000000000055522222222222255500000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  power: '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000002222222222222222222222000000222222222222222222222200000020022320002329a99a99a90000002038ii8305iii51000000200000022iiiiii4iihii4333333200000022ii00ii6i000i6333333200000023ii00ii6i000i6000220200000022iiiiii4iihii400033220000002038ii8315iii500003322000000200223200023200000qq020000002000220000020bbbbbqr020000002007777777777abfffe0020000002007888888887abfffd0020000002007888888887bbbbdqr02000000200788888888700000qq0200000020077777777770000000020000002222222222222222222222000000222222222222222222222000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  factory: '00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000022222222222222222200000000002200000006060600220000000000220gggg078888870220000000000220gggg077777770220000000000227777777777750022000000000022777777777775002200000000002277777777777777720000000000227777777777788772000000000022777777777778997200000000002277777777777799720000000000227777777777777772000000000022666666666660002200000000002255502442344000220000000000222222244234422220000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  hub: '0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000044444400000000000000000000004444440000000000000000000000444444000000000000000000000044444400000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  port: '00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000aa0a000000000000666222222222bb0b000000000000766333633332bb0b000000000000766333633332cc0c900000000000666222222222cc0c900000000000000000000300dd0d900000000000000000000000ee0d500000000000000000000000cc0c900000000000004444440111bb0b000000000000004444440000aa4a4000000000000554444400000044400000000000555555546664003330000000000056655665676655444000000000005555566566665554400000000000055055520660553330000000000000000000000000222000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
};
// the nation mode puts buildings up and loses them again: L is [x, z, radius, top]
export function setRoofs(L) { roofs.fill(0); for (const [x, z, r, h] of L) for (let i = x - r; i <= x + r; i += RC) for (let j = z - r; j <= z + r; j += RC) { const k = rk(i, j); if (roofs[k] < h) roofs[k] = h; } }
export const roofH = (x, z) => Math.max(0, groundH(x, z), roofs[rk(x, z)] || 0); // clear height, with a margin
// what a flying thing at this point has flown into: a building, an industrial structure, or nothing
export const hits = (x, y, z) => { const k = rk(x, z); if (!(y < solid[k])) return null; const L = cells.get(k); if (L) for (const b of L) if (!b.dead && y < b.y + b.h) { const X = x - b.x, Z = z - b.z, c = Math.cos(b.rot), n = Math.sin(b.rot); if (Math.abs(X * c - Z * n) < b.w / 2 && Math.abs(X * n + Z * c) < b.l / 2) return b; } return y < siteTop[k] ? 1 : null; };

setMap('strait');
