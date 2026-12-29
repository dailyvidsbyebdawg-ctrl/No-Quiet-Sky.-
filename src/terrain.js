// Pure world layout + heightfield. No rendering here: the simulation uses it too.
export const W = 1200, D = 1400, STEP = 6, NX = W / STEP + 1, NZ = Math.round(D / STEP) + 1;
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function vnoise(x, y) { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h2(a, b) * (1 - u) + h2(a + 1, b) * u) * (1 - v) + (h2(a, b + 1) * (1 - u) + h2(a + 1, b + 1) * u) * v; }
export const fbm = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vnoise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s; };
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// Player layout; the enemy side is the same layout rotated 180 degrees.
const BASE = {
  infra: [
    { type: 'hq', name: 'Command HQ', x: 0, z: 455, r: 34 }, { type: 'power', name: 'Power plant', x: -235, z: 385, r: 46 },
    { type: 'factory', name: 'East works', x: 190, z: 330, r: 36 }, { type: 'factory', name: 'South works', x: 225, z: 440, r: 36 }, { type: 'port', name: 'Fuel port', x: 135, z: 168, r: 40 },
  ],
  districts: [
    { name: 'Harbour Quarter', x: 5, z: 205, r: 62, tall: .7 }, { name: 'Old Town', x: -95, z: 300, r: 66, tall: .35 }, { name: 'Midtown', x: 45, z: 325, r: 62, tall: 1 },
    { name: 'Westgate', x: -185, z: 215, r: 54, tall: .4 }, { name: 'Hillcrest', x: -105, z: 490, r: 56, tall: .25 },
  ],
};
const ENAMES = { 'Harbour Quarter': 'Tarsk Docks', 'Old Town': 'Vekhin', 'Midtown': 'Central Tarsk', 'Westgate': 'Ostrova', 'Hillcrest': 'Lower Kresh', 'Command HQ': 'War Ministry', 'Power plant': 'Kresh power station', 'East works': 'Plant No. 3', 'South works': 'Plant No. 9', 'Fuel port': 'Tarsk oil terminal' };
export const layout = { a: BASE, b: { infra: BASE.infra.map(o => ({ ...o, x: -o.x, z: -o.z, name: ENAMES[o.name] })), districts: BASE.districts.map(o => ({ ...o, x: -o.x, z: -o.z, name: ENAMES[o.name] })) } };
for (const s of ['a', 'b']) { const p = layout[s].infra[4], g = s === 'a' ? 1 : -1; p.z = g * (118 + (fbm(p.x * .008 + 5 * g, 3.3 * g, 3) - .45) * 70 + Math.abs(p.x) * .02 + 13); }
const flats = [...layout.a.infra, ...layout.a.districts, ...layout.b.infra, ...layout.b.districts].map(o => ({ x: o.x, z: o.z, r: o.r * 1.08 }));
export const coast = (x, s) => 118 + (fbm(x * .008 + 5 * s, 3.3 * s, 3) - .45) * 70 + Math.abs(x) * .02;
function rawH(x, z) {
  const s = z >= 0 ? 1 : -1, az = Math.abs(z), t = az - coast(x, s);
  if (t < 0) return -1 - Math.min(9, -t * .16);
  let h = 1.2 + sm(0, 26, t) * 3.6; const ax = Math.abs(x);
  const hill = sm(20, 130, t) * (fbm(x * .0105 + 40 * s, z * .0105, 4) - .38) * 40; h += Math.max(0, hill) * .8;
  const back = Math.max(sm(500, 680, az), sm(330, 560, ax) * sm(30, 160, t)); h += back * (32 + 120 * fbm(x * .007 + 9, z * .007 + 4 * s, 5) * back);
  return h;
}
export const H = new Float32Array(NX * NZ);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const x = i * STEP - W / 2, z = j * STEP - D / 2; let h = rawH(x, z);
  if (h > 0) for (const f of flats) { const d = Math.hypot(x - f.x, z - f.z), k = 1 - sm(f.r * .85, f.r * 1.6, d); if (k > 0) h += (5.2 - h) * k; }
  // ports reach the water
  for (const s of ['a', 'b']) { const p = layout[s].infra[4], d = Math.hypot(x - p.x, z - p.z); const q = (z - p.z) * (s === 'a' ? 1 : -1); if (d < 52) { if (q > -11) { if (h > -1 || Math.abs(x - p.x) < 37) h += (3.4 - h) * (1 - sm(38, 50, d)); } else h = Math.min(h, -3); } }
  H[j * NX + i] = h;
}
export function groundH(x, z) {
  let u = (x + W / 2) / STEP, v = (z + D / 2) / STEP; u = Math.min(NX - 1.001, Math.max(0, u)); v = Math.min(NZ - 1.001, Math.max(0, v)); const i = u | 0, j = v | 0; u -= i; v -= j; const k = j * NX + i;
  return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + NX] * (1 - u) + H[k + NX + 1] * u) * v;
}
export const slope = (x, z) => Math.hypot(groundH(x + 5, z) - groundH(x - 5, z), groundH(x, z + 5) - groundH(x, z - 5)) / 10;

// ---- city buildings ----
export const buildings = [];
for (const s of ['a', 'b']) layout[s].districts.forEach((d, di) => {
  const R = rng(di * 97 + 11), rot = (di * .37 + .1) % .6 - .3, ca = Math.cos(rot), sa = Math.sin(rot), sg = s === 'a' ? 1 : -1; d.id = di; d.rot = rot; const B = 25;
  for (let gx = -4; gx <= 4; gx++) for (let gz = -4; gz <= 4; gz++) {
    const cx = gx * B, cz = gz * B; if (Math.hypot(cx, cz) > d.r) continue; const core = 1 - Math.hypot(cx, cz) / d.r; const q = R();
    if (q < .06) { continue; } // little squares and parks
    const lots = q < .3 + core * d.tall * .5 ? [[0, 0, 17, 17]] : q < .6 ? [[-4.8, 0, 8, 17], [4.8, 0, 8, 17]] : [[-4.8, -4.8, 8, 8], [4.8, -4.8, 8, 8], [-4.8, 4.8, 8, 8], [4.8, 4.8, 8, 8]];
    for (const L of lots) {
      const r = R(), big = L[2] > 10 && L[3] > 10; let hh = 6 + r * 7 + core * d.tall * (big ? 34 : 14) * (.4 + R() * .8); const ty = hh > 26 ? 2 : big || L[3] > 10 ? 1 : 0; const lx = cx + L[0], lz = cz + L[1];
      buildings.push({ side: s, d: di, x: d.x + sg * (lx * ca - lz * sa), z: d.z + sg * (lx * sa + lz * ca), w: L[2] * (.86 + R() * .12), l: L[3] * (.86 + R() * .12), h: hh, rot: -rot + (sg < 0 ? Math.PI : 0), type: ty, seed: R(), dead: 0 });
    }
  }
});
for (const b of buildings) b.y = groundH(b.x, b.z) - .4;
export const inLand = (x, z, side) => (side === 'a' ? z > 0 : z < 0) && Math.abs(x) < 390 && Math.abs(z) < 580 && groundH(x, z) > 2.2;
// open water on your own side of the strait, deep enough all round the hull
export const canSail = (x, z, side, units = [], self) => { const o = side === 'a' ? 1 : -1; if (z * o < 33 || Math.abs(x) > 400) return false; for (const [a, b] of [[0, 0], [34, 0], [-34, 0], [0, 22], [0, -22], [24, 16], [-24, 16], [24, -16], [-24, -16]]) if (groundH(x + a, z + b) > -1.6) return false; for (const u of units) if (u !== self && u.sea && u.side === side && !u.dead && Math.hypot((u.go ? u.go[0] : u.x) - x, ((u.go ? u.go[1] : u.z) - z) * 1.6) < 62) return false; return true; };
export function canBuild(x, z, side, r = 9, units = []) {
  if (!inLand(x, z, side) || slope(x, z) > (r > 15 ? .13 : .34)) return false; if (r > 15) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (Math.abs(groundH(x + a, z + b) - groundH(x, z)) > 2.6) return false;
  for (const i of layout[side].infra) if (Math.hypot(i.x - x, i.z - z) < i.r + r * .4) return false;
  for (const u of units) if (u.side === side && !u.dead && Math.hypot(u.x - x, u.z - z) < (u.r || 10) + r) return false;
  for (const b of buildings) if (b.side === side && !b.dead && Math.abs(b.x - x) < r + b.w * .55 && Math.abs(b.z - z) < r + b.l * .55) return false; return true;
}

// ---- rooftops ----
// Height of every structure on the industrial sites, 4 units a cell, 2 units a step (base 36), read off the models.
const SITE = {
  hq: '0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000055522222222222255500000000005552222222222225550000000000020000000000000020000000000002333300000000002000000000000233332222222200200000000000023344555555440020000000000002004488888844002000000000000200449bagj844002000000000000200449bacj8440020000000000002004488888844332000000000000200445555554433200000000000020022243342233320000000000002000003333003332000000000000200000077000000200000000000555222222222222555000000000055522222222222255500000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  power: '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000002222222222222222222222000000222222222222222222222200000020022320002329a99a99a90000002038ii8305iii51000000200000022iiiiii4iihii4333333200000022ii00ii6i000i6333333200000023ii00ii6i000i6000220200000022iiiiii4iihii400033220000002038ii8315iii500003322000000200223200023200000qq020000002000220000020bbbbbqr020000002007777777777abfffe0020000002007888888887abfffd0020000002007888888887bbbbdqr02000000200788888888700000qq0200000020077777777770000000020000002222222222222222222222000000222222222222222222222000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  factory: '00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000022222222222222222200000000002200000006060600220000000000220gggg078888870220000000000220gggg077777770220000000000227777777777750022000000000022777777777775002200000000002277777777777777720000000000227777777777788772000000000022777777777778997200000000002277777777777799720000000000227777777777777772000000000022666666666660002200000000002255502442344000220000000000222222244234422220000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  port: '00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000aa0a000000000000666222222222bb0b000000000000766333633332bb0b000000000000766333633332cc0c900000000000666222222222cc0c900000000000000000000300dd0d900000000000000000000000ee0d500000000000000000000000cc0c900000000000004444440111bb0b000000000000004444440000aa4a4000000000000554444400000044400000000000555555546664003330000000000056655665676655444000000000005555566566665554400000000000055055520660553330000000000000000000000000222000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
};
const RC = 4, RX = W / RC, RZ = D / RC, solid = new Float32Array(RX * RZ), roofs = new Float32Array(RX * RZ), cells = new Map(); const rk = (x, z) => Math.floor((z + D / 2) / RC) * RX + Math.floor((x + W / 2) / RC);
for (const b of buildings) { const r = Math.hypot(b.w, b.l) / 2, top = b.y + b.h, c = Math.cos(b.rot), n = Math.sin(b.rot); for (let x = b.x - r - RC; x <= b.x + r + RC; x += RC) for (let z = b.z - r - RC; z <= b.z + r + RC; z += RC) { const k = rk(x, z), X = (Math.floor(x / RC) + .5) * RC - b.x, Z = (Math.floor(z / RC) + .5) * RC - b.z, u = Math.abs(X * c - Z * n), v = Math.abs(X * n + Z * c); if (u > b.w / 2 + 2.9 || v > b.l / 2 + 2.9) continue; if (top > solid[k]) solid[k] = top; const L = cells.get(k); L ? L.push(b) : cells.set(k, [b]); } }
const siteTop = new Float32Array(RX * RZ); for (const s of ['a', 'b']) for (const o of layout[s].infra) { const g = SITE[o.type], y0 = groundH(o.x, o.z), sg = s === 'a' ? 1 : -1; for (let j = 0; j < 28; j++) for (let i = 0; i < 28; i++) { const q = parseInt(g[j * 28 + i], 36); if (!q) continue; const k = rk(o.x + sg * (i - 13.5) * RC, o.z + sg * (j - 13.5) * RC), h = y0 + q * 2; if (h > siteTop[k]) siteTop[k] = h; if (h > solid[k]) solid[k] = h; } }
for (let z = 1; z < RZ - 1; z++) for (let x = 1; x < RX - 1; x++) { let m = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) m = Math.max(m, solid[(z + j) * RX + x + i]); roofs[z * RX + x] = m; }
export const roofH = (x, z) => Math.max(0, groundH(x, z), roofs[rk(x, z)] || 0); // clear height, with a margin
// what a flying thing at this point has flown into: a building, an industrial structure, or nothing
export const hits = (x, y, z) => { const k = rk(x, z); if (!(y < solid[k])) return null; const L = cells.get(k); if (L) for (const b of L) if (!b.dead && y < b.y + b.h) { const X = x - b.x, Z = z - b.z, c = Math.cos(b.rot), n = Math.sin(b.rot); if (Math.abs(X * c - Z * n) < b.w / 2 && Math.abs(X * n + Z * c) < b.l / 2) return b; } return y < siteTop[k] ? 1 : null; };
