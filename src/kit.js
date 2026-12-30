// Geometry kit: builds detailed hard-surface models into single merged meshes.
// Every vertex carries colour + AO (aCol) and paint/metal/rough/emissive (aMtl),
// so a whole vehicle part is one draw call with one shared material.
import * as THREE from 'three';

const PI = Math.PI, V3 = THREE.Vector3;
const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new V3(), _s = new V3(1, 1, 1);

// name: [colour, paint(0/1), metal, rough, emissive]
export const MATS = {
  paint: [0xffffff, 1, .05, .68, 0], paintD: [0xb0b0b0, 1, .05, .75, 0], paintL: [0xffffff, 1, .05, .6, 0],
  dark: [0x23241f, 0, .35, .62, 0], black: [0x101110, 0, .1, .7, 0], steel: [0x8b8d8a, 0, .9, .34, 0],
  gun: [0x3a3c3e, 0, .85, .36, 0], chrome: [0xd5d8da, 0, 1, .14, 0], rubber: [0x17181a, 0, 0, .92, 0],
  glass: [0x0e1a20, 0, .75, .06, 0], white: [0xdfe0da, 0, .02, .42, 0], grey: [0x7e837f, 0, .1, .6, 0],
  lgrey: [0xaab0ae, 0, .12, .52, 0], tan: [0xb59c70, 0, 0, .8, 0], canvas: [0x6b6547, 0, 0, .96, 0],
  olive: [0x545a3a, 0, .05, .72, 0], yellow: [0xd9a514, 0, .05, .55, 0], red: [0xa8281c, 0, .05, .5, 0],
  orange: [0xd9611a, 0, .05, .55, 0], brass: [0xb98a3c, 0, .95, .3, 0], concrete: [0x8f8b80, 0, 0, .95, 0],
  deck: [0x4c5154, 0, .05, .93, 0], navy: [0x7f8a92, 0, .15, .62, 0], navy2: [0x6c7a80, 0, .15, .66, 0], asphalt: [0x3f4143, 0, 0, .95, 0], concreteD: [0x6a675f, 0, 0, .95, 0], rust: [0x7a4a2c, 0, .3, .85, 0], brick: [0x84503c, 0, 0, .92, 0],
  roof: [0x4d5154, 0, .2, .75, 0], wood: [0x7a5a38, 0, 0, .9, 0], blue: [0x2c4f78, 0, .1, .55, 0],
  green: [0x3a4a30, 0, .05, .75, 0], lamp: [0xfff1cf, 0, 0, .3, .55], redlamp: [0xff3018, 0, 0, .3, .9],
  dirt: [0x6e563e, 0, 0, .97, 0],
  screen: [0x7fd6e8, 0, 0, .3, .9], bluelamp: [0x58b8ff, 0, 0, .3, .9], amber: [0xffa020, 0, 0, .3, .5], seeker: [0x1a1014, 0, .6, .08, 0],
  composite: [0xbfc2bd, 0, .05, .5, 0], nose: [0xe9e4d4, 0, .02, .38, 0], fin: [0x9aa09c, 0, .3, .45, 0],
};
const matCache = {};
function mat(name) {
  if (matCache[name]) return matCache[name];
  const [c, p, m, r, e] = MATS[name], k = new THREE.Color(c); // linear
  return matCache[name] = { r: k.r, g: k.g, b: k.b, p, m, ro: r, e };
}

// which surface each paint gets on an aircraft, a ship or a submarine (see the shader): .08 plain skin, .11 two-tone skin, .14 ship plating, .2 deck, .17 rubber tiles
const SKIN = { air: { lgrey: .08, grey: .08, white: .08, green: .08, olive: .08, tan: .08, composite: .08, nose: .08, paint: .08 }, air2: { lgrey: .11, grey: .11, green: .11, tan: .11, white: .08, olive: .08 }, tank: { dark: .14, rust: .2, white: .14, blue: .14, grey: .14, lgrey: .08 }, ship: { navy: .14, navy2: .14, grey: .14, lgrey: .14, white: .08, deck: .2, dark: 0 }, sub: { dark: .17, black: .17, navy: .14, grey: .14 } };
export const LOD = { lo: 0 }; // while set, shapes come out with fewer sides and no rounded edges
export class Builder {
  constructor() { this.P = []; this.N = []; this.C = []; this.M = []; this.U = []; this.mx = new THREE.Matrix4(); this.st = []; this.flip = false; this.use('paint'); this.ground = false; this.sk = 0; this.cut = 0; this.D = []; }
  use(n, tint = 1) { this.kn = n; this.k = mat(n); this.tint = tint; this.sv = this.sk ? SKIN[this.sk][n] || 0 : 0; return this; }
  skin(s) { this.sk = s; this.cut = 1; return this; } // aircraft, ships and submarines get their own surface, and markings with clean edges
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    this.st.push(this.mx.clone(), this.flip);
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(s, s, s)); this.mx.multiply(_m); return this;
  }
  pop() { this.flip = this.st.pop(); this.mx = this.st.pop(); return this; }
  at(x, y, z, rx, ry, rz, fn) { this.push(x, y, z, rx, ry, rz); fn(this); return this.pop(); }
  mirror(fn) { fn(1); this.st.push(this.mx.clone(), this.flip); this.mx.scale(new V3(-1, 1, 1)); this.flip = !this.flip; fn(-1); this.pop(); return this; }
  _v(p, n, edge, u, v) {
    const e = this.mx.elements, k = this.k;
    this.P.push(e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]);
    let x = e[0] * n[0] + e[4] * n[1] + e[8] * n[2], y = e[1] * n[0] + e[5] * n[1] + e[9] * n[2], z = e[2] * n[0] + e[6] * n[1] + e[10] * n[2];
    const l = Math.hypot(x, y, z) || 1; this.N.push(x / l, y / l, z / l);
    const t = this.tint; this.C.push(k.r * t, k.g * t, k.b * t);
    this.M.push(k.p ? (edge ? 1 : .5) : this.sv, k.m, k.ro, k.e); this.U.push(u, v);
  }
  tri(a, b, c, na, nb, nc, edge = 0, uv) {
    if (this.flip) { let t = b; b = c; c = t; t = nb; nb = nc; nc = t; if (uv) uv = [uv[0], uv[2], uv[1]]; }
    this._v(a, na, edge, uv ? uv[0][0] : -1, uv ? uv[0][1] : 0); this._v(b, nb, edge, uv ? uv[1][0] : -1, uv ? uv[1][1] : 0); this._v(c, nc, edge, uv ? uv[2][0] : -1, uv ? uv[2][1] : 0);
  }
  quad(a, b, c, d, na, nb = na, nc = na, nd = na, edge = 0, uv) {
    this.tri(a, b, c, na, nb, nc, edge, uv && [uv[0], uv[1], uv[2]]); this.tri(a, c, d, na, nc, nd, edge, uv && [uv[0], uv[2], uv[3]]);
  }
  // chamfered box centred at x,y,z; bevel normals interpolate so edges read as rounded
  box(w, h, d, x = 0, y = 0, z = 0, b = .025, rx = 0, ry = 0, rz = 0) {
    this.push(x, y, z, rx, ry, rz);
    const X = w / 2, Y = h / 2, Z = d / 2; b = LOD.lo ? 0 : Math.min(b, X * .45, Y * .45, Z * .45);
    const f = (ax, s) => { // face corner list
      const u = (ax + 1) % 3, v = (ax + 2) % 3, H = [X, Y, Z], n = [0, 0, 0]; n[ax] = s; const r = [];
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[ax] = s * H[ax]; p[u] = i * (H[u] - b); p[v] = j * (H[v] - b); r.push(p); }
      if (s < 0) r.reverse(); return [r, n];
    };
    for (let ax = 0; ax < 3; ax++) for (const s of [1, -1]) { const [r, n] = f(ax, s); this.quad(r[0], r[1], r[2], r[3], n); }
    if (b > .001) {
      const H = [X, Y, Z];
      for (let a = 0; a < 3; a++) { // edges parallel to axis a
        const u = (a + 1) % 3, v = (a + 2) % 3;
        for (const su of [1, -1]) for (const sv of [1, -1]) {
          const mk = (sa, onU) => { const p = [0, 0, 0]; p[a] = sa * (H[a] - b); p[u] = su * (onU ? H[u] : H[u] - b); p[v] = sv * (onU ? H[v] - b : H[v]); return p; };
          const nu = [0, 0, 0], nv = [0, 0, 0]; nu[u] = su; nv[v] = sv;
          const A = mk(-1, 1), B = mk(1, 1), C = mk(1, 0), D = mk(-1, 0);
          if (su * sv > 0) this.quad(D, C, B, A, nv, nv, nu, nu, 1); else this.quad(A, B, C, D, nu, nu, nv, nv, 1);
        }
      }
      for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
        const a = [sx * X, sy * (Y - b), sz * (Z - b)], c = [sx * (X - b), sy * Y, sz * (Z - b)], d2 = [sx * (X - b), sy * (Y - b), sz * Z];
        const na = [sx, 0, 0], nc = [0, sy, 0], nd = [0, 0, sz];
        if (sx * sy * sz > 0) this.tri(a, c, d2, na, nc, nd, 1); else this.tri(a, d2, c, na, nd, nc, 1);
      }
    }
    return this.pop();
  }
  // revolve profile [[r,y],...] about Y
  lathe(pf, seg = 16, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, edge = 0, arc = PI * 2) {
    if (LOD.lo) seg = seg > 8 ? Math.max(7, Math.ceil(seg * .45)) : Math.max(4, seg - 2); this.push(x, y, z, rx, ry, rz);
    const n = pf.length - 1, sn = [];
    for (let i = 0; i < n; i++) { const dx = pf[i + 1][0] - pf[i][0], dy = pf[i + 1][1] - pf[i][1], l = Math.hypot(dx, dy) || 1; sn.push([dy / l, -dx / l]); }
    const nn = (i, j) => { // normal of segment i at its end j(0/1), smoothed with neighbour
      const o = j ? i + 1 : i - 1; if (o < 0 || o >= n) return sn[i];
      if (sn[i][0] * sn[o][0] + sn[i][1] * sn[o][1] < .72) return sn[i];
      const a = sn[i][0] + sn[o][0], b = sn[i][1] + sn[o][1], l = Math.hypot(a, b); return [a / l, b / l];
    };
    for (let i = 0; i < n; i++) {
      const [r0, y0] = pf[i], [r1, y1] = pf[i + 1]; if (r0 < 1e-5 && r1 < 1e-5) continue;
      const a = nn(i, 0), b = nn(i, 1);
      for (let s = 0; s < seg; s++) {
        const t0 = s / seg * arc, t1 = (s + 1) / seg * arc, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
        const A = [r0 * c0, y0, r0 * s0], B = [r1 * c0, y1, r1 * s0], C = [r1 * c1, y1, r1 * s1], D = [r0 * c1, y0, r0 * s1];
        const nA = [a[0] * c0, a[1], a[0] * s0], nB = [b[0] * c0, b[1], b[0] * s0], nC = [b[0] * c1, b[1], b[0] * s1], nD = [a[0] * c1, a[1], a[0] * s1];
        if (r1 > 1e-5) this.tri(A, B, C, nA, nB, nC, edge); if (r0 > 1e-5) this.tri(A, C, D, nA, nC, nD, edge);
      }
    }
    return this.pop();
  }
  // solid cylinder, axis 'x','y','z', length h centred
  cyl(r, h, x = 0, y = 0, z = 0, ax = 'y', seg = 14, r2 = r, b = Math.min(.02, r * .2)) {
    const H = h / 2, R = ax === 'z' ? [PI / 2, 0, 0] : ax === 'x' ? [0, 0, -PI / 2] : [0, 0, 0];
    if (LOD.lo) return this.lathe([[0, -H], [r, -H], [r2, H], [0, H]], seg, x, y, z, ...R); return this.lathe([[0, -H], [r - b, -H], [r, -H + b], [r2, H - b], [r2 - b, H], [0, H]], seg, x, y, z, ...R);
  }
  // open tube with wall
  pipe(r, h, w, x = 0, y = 0, z = 0, ax = 'y', seg = 16) {
    const H = h / 2, R = ax === 'z' ? [PI / 2, 0, 0] : ax === 'x' ? [0, 0, -PI / 2] : [0, 0, 0], i = r - w;
    return this.lathe([[i, H], [i, -H], [r, -H], [r, H], [i, H]], seg, x, y, z, ...R);
  }
  // rod between two points
  rod(a, b, r = .03, seg = 6) {
    const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); if (l < 1e-4) return this;
    const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), e = new THREE.Euler().setFromQuaternion(q);
    return this.lathe([[0, -l / 2], [r, -l / 2], [r, l / 2], [0, l / 2]], seg, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z);
  }
  hose(pts, r = .03, n = 12, seg = 6) { if (LOD.lo) { n = Math.max(4, n >> 1); seg = 3; }
    const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))); return this.geo(new THREE.TubeGeometry(c, n, r, seg));
  }
  geo(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    this.push(x, y, z, rx, ry, rz); g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i += 3) { const f = o => [p.getX(i + o), p.getY(i + o), p.getZ(i + o)], h = o => [n.getX(i + o), n.getY(i + o), n.getZ(i + o)]; this.tri(f(0), f(1), f(2), h(0), h(1), h(2)); }
    return this.pop();
  }
  // polygon in ZY plane ([z,y] points) extruded across X by width w, chamfered
  prism(pts, w, x = 0, b = .03, w2) {
    let A = 0; const n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }
    if (A < 0) pts = pts.slice().reverse(); // CCW in z,y
    const en = pts.map((p, i) => { const q = pts[(i + 1) % n], dz = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dz, dy) || 1; return [dy / l, -dz / l]; }); // outward (z,y)
    if (LOD.lo) b = 0; const ins = pts.map((p, i) => { const a = en[(i + n - 1) % n], c = en[i]; let mz = a[0] + c[0], my = a[1] + c[1]; const d = 1 + a[0] * c[0] + a[1] * c[1]; const k = Math.min(1 / Math.max(d, .3), 2); return [p[0] - mz * b * k, p[1] - my * b * k]; });
    const X = w / 2, P = (z, y, xx) => [x + xx, y, z];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, N = [0, en[i][1], en[i][0]], a = pts[i], c = pts[j], ai = ins[i], ci = ins[j], xb = X - b;
      this.quad(P(...a, -xb), P(...a, xb), P(...c, xb), P(...c, -xb), N);
      if (b > 0) this.quad(P(...a, xb), P(...ai, X), P(...ci, X), P(...c, xb), N, [1, 0, 0], [1, 0, 0], N, 1);
      if (b > 0) this.quad(P(...ai, -X), P(...a, -xb), P(...c, -xb), P(...ci, -X), [-1, 0, 0], N, N, [-1, 0, 0], 1);
    }
    const T = THREE.ShapeUtils.triangulateShape(ins.map(p => new THREE.Vector2(p[0], p[1])), []);
    for (const [a, c, d] of T) {
      const v = [ins[a], ins[c], ins[d]], cr = (v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[2][0] - v[0][0]) * (v[1][1] - v[0][1]); if (cr < 0) v.reverse();
      this.tri(P(...v[0], X), P(...v[2], X), P(...v[1], X), [1, 0, 0], [1, 0, 0], [1, 0, 0]);
      this.tri(P(...v[0], -X), P(...v[1], -X), P(...v[2], -X), [-1, 0, 0], [-1, 0, 0], [-1, 0, 0]);
    }
    return this;
  }
  // flat panel polygon with 3D points (convex), offset along normal
  panel(pts, th = .015) {
    const a = new V3(...pts[0]), n = new V3().crossVectors(new V3(...pts[1]).sub(a), new V3(...pts[2]).sub(a)).normalize(), N = [n.x, n.y, n.z];
    const up = pts.map(p => [p[0] + n.x * th, p[1] + n.y * th, p[2] + n.z * th]);
    for (let i = 1; i < pts.length - 1; i++) this.tri(up[0], up[i], up[i + 1], N, N, N);
    for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length, e = new V3(...pts[j]).sub(new V3(...pts[i])).cross(n).normalize(), E = [e.x, e.y, e.z]; this.quad(pts[i], pts[j], up[j], up[i], E); }
    return this;
  }
  // decal quad from atlas cell; faces +Z before rotation
  decal(name, w, h, x, y, z, rx = 0, ry = 0, rz = 0) {
    const c = DECALS[name]; if (!c) return this; if (this.cut && /^(n\d|hb|round|us$|karsk|flag|chev|lift|nostep|danger|serial|blast|rust|panel|stripe|tail|nosmk|cont)/.test(name)) { // its own little mesh on top
      this.push(x, y, z, rx, ry, rz); const X = w / 2, Y = h / 2, e = this.mx.elements, f = this.flip ? -1 : 1, [u0, v0, u1, v1] = c, P = (a, b) => [e[0] * a + e[4] * b + e[12], e[1] * a + e[5] * b + e[13], e[2] * a + e[6] * b + e[14]], n = [e[8], e[9], e[10]], q = [[-X * f, -Y, u0, v0], [X * f, -Y, u1, v0], [X * f, Y, u1, v1], [-X * f, Y, u0, v1]]; for (const i of f > 0 ? [0, 1, 2, 0, 2, 3] : [1, 0, 3, 1, 3, 2]) { const [a, b, u, v] = q[i]; this.D.push(...P(a, b), ...n, u, v); } return this.pop(); }
    const ok = this.k; if (!/navy|blue|white|grey|paint|comp|conc|olive|canvas/.test(this.kn)) this.k = mat('paint'); this.push(x, y, z, rx, ry, rz); const f = this.flip, X = w / 2 * (f ? -1 : 1), Y = h / 2, n = [0, 0, 1];
    const [u0, v0, u1, v1] = c; this.flip = false; const s = f ? -1 : 1; // keep text readable when mirrored
    const a = [-X, -Y, 0], b = [X, -Y, 0], cc = [X, Y, 0], d = [-X, Y, 0];
    if (s > 0) this.quad(a, b, cc, d, n, n, n, n, 0, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); else this.quad(b, a, d, cc, n, n, n, n, 0, [[u1, v0], [u0, v0], [u0, v1], [u1, v1]]);
    this.flip = f; this.k = ok; return this.pop();
  }
  get tris() { return this.P.length / 9; }
  finish(o = {}) {
    const n = this.P.length / 3, P = this.P, N = this.N, pos = new Float32Array(P), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), mtl = new Uint8Array(n * 4);
    const ao = o.noAO ? null : voxelAO(P, N, !!o.ground);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 3; j++) { nor[i * 4 + j] = Math.max(-127, Math.min(127, Math.round(N[i * 3 + j] * 127))); col[i * 4 + j] = Math.min(255, Math.sqrt(this.C[i * 3 + j]) * 255 + .5); }
      col[i * 4 + 3] = ao ? ao[i] * 255 : 255; for (let j = 0; j < 4; j++) mtl[i * 4 + j] = this.M[i * 4 + j] * 255;
      if (this.U[i * 2] < 0) { const y = P[i * 3 + 1]; this.U[i * 2] = o.ground ? -Math.max(.002, Math.min(1, 1 - (y - .2) / 1.7)) : -.002; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 4, true));
    g.setAttribute('aMtl', new THREE.BufferAttribute(mtl, 4, true)); g.setAttribute('aDuv', new THREE.BufferAttribute(new Float32Array(this.U), 2));
    if (this.D.length) { const D = this.D, m = D.length / 8, dp = new Float32Array(m * 3), dn = new Float32Array(m * 3), du = new Float32Array(m * 2); for (let i = 0; i < m; i++) { dp.set(D.slice(i * 8, i * 8 + 3), i * 3); dn.set(D.slice(i * 8 + 3, i * 8 + 6), i * 3); du.set(D.slice(i * 8 + 6, i * 8 + 8), i * 2); } const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.BufferAttribute(dp, 3)); d.setAttribute('normal', new THREE.BufferAttribute(dn, 3)); d.setAttribute('uv', new THREE.BufferAttribute(du, 2)); d.computeBoundingSphere(); g.userData.dec = d; }
    g.computeBoundingSphere(); g.computeBoundingBox(); this.P = this.N = this.C = this.M = this.U = null; return g;
  }
}

function voxelAO(P, N, ground) {
  const n = P.length / 3; let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < a[k]) a[k] = P[i]; if (P[i] > b[k]) b[k] = P[i]; }
  const mx = Math.max(b[0] - a[0], b[1] - a[1], b[2] - a[2]), vs = Math.max(mx / 72, .06), inv = 1 / vs;
  const D = [0, 1, 2].map(k => Math.ceil((b[k] - a[k]) * inv) + 3), O = a.map(v => v - vs), G = new Uint8Array(D[0] * D[1] * D[2]);
  const id = (x, y, z) => x + D[0] * (y + D[1] * z);
  for (let t = 0; t < P.length; t += 9) {
    const ux = P[t + 3] - P[t], uy = P[t + 4] - P[t + 1], uz = P[t + 5] - P[t + 2], wx = P[t + 6] - P[t], wy = P[t + 7] - P[t + 1], wz = P[t + 8] - P[t + 2];
    const L = Math.max(Math.hypot(ux, uy, uz), Math.hypot(wx, wy, wz)), s = Math.min(140, Math.max(1, Math.ceil(L * inv * 1.3)));
    for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) {
      const u = i / s, v = j / s; G[id(((P[t] + ux * u + wx * v - O[0]) * inv) | 0, ((P[t + 1] + uy * u + wy * v - O[1]) * inv) | 0, ((P[t + 2] + uz * u + wz * v - O[2]) * inv) | 0)] = 1;
    }
  }
  const dirs = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) { const l = Math.hypot(x, y, z); dirs.push([x / l, y / l, z / l]); }
  const st = [1.2, 2.4, 4, 6.5, 10], out = new Float32Array(n), cache = new Map();
  for (let i = 0; i < n; i++) {
    const px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2], nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2];
    const key = ((px * 25) | 0) + ',' + ((py * 25) | 0) + ',' + ((pz * 25) | 0) + ',' + Math.round(nx * 2) + Math.round(ny * 2) + Math.round(nz * 2);
    const c = cache.get(key); if (c !== undefined) { out[i] = c; continue; }
    const ox = (px + nx * vs * 1.5 - O[0]) * inv, oy = (py + ny * vs * 1.5 - O[1]) * inv, oz = (pz + nz * vs * 1.5 - O[2]) * inv; let w = 0, h = 0;
    for (const d of dirs) {
      const c2 = d[0] * nx + d[1] * ny + d[2] * nz; if (c2 < .15) continue; w += c2;
      for (let k = 0; k < 5; k++) {
        const x = (ox + d[0] * st[k]) | 0, y = (oy + d[1] * st[k]) | 0, z = (oz + d[2] * st[k]) | 0;
        if (ground && py + ny * vs * 1.5 + d[1] * st[k] * vs < 0) { h += c2 * (1 - k * .15); break; }
        if (x < 0 || y < 0 || z < 0 || x >= D[0] || y >= D[1] || z >= D[2]) break;
        if (G[id(x, y, z)]) { h += c2 * (1 - k * .16); break; }
      }
    }
    const v = Math.max(.12, 1 - (h / w) * .95); cache.set(key, v); out[i] = v;
  }
  return out;
}

// ---------- decal atlas ----------
export const DECALS = {};
export function makeDecalTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.clearRect(0, 0, 1024, 512);
  const cell = (name, x, y, w, h, fn) => { DECALS[name] = [(x + 1) / 1024, 1 - (y + h - 1) / 512, (x + w - 1) / 1024, 1 - (y + 1) / 512]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h, g); g.restore(); };
  const txt = (s, col, px, w, h, f = 'Arial Narrow, Arial') => { g.fillStyle = col; g.font = `bold ${px}px ${f}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, w / 2, h / 2 + px * .04, w - 6); };
  const W = '#e9e6da', K = '#15160f';
  ['07', '14', '23', '31', '48', '52', '66', '90'].forEach((s, i) => cell('n' + i, i * 128, 0, 128, 64, (w, h) => txt(s, W, 62, w, h)));
  cell('hazard', 0, 64, 512, 32, (w, h) => { g.fillStyle = '#d8a318'; g.fillRect(0, 0, w, h); g.fillStyle = K; for (let i = -1; i < 18; i++) { g.beginPath(); g.moveTo(i * 32, h); g.lineTo(i * 32 + 16, h); g.lineTo(i * 32 + 48, 0); g.lineTo(i * 32 + 32, 0); g.fill(); } });
  cell('danger', 0, 96, 256, 64, (w, h) => { g.strokeStyle = '#c4301c'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); txt('DANGER  EXPLOSIVE', '#c4301c', 30, w, h); });
  cell('blast', 256, 96, 256, 64, (w, h) => txt('REAR BLAST AREA', K, 34, w, h));
  cell('lift', 512, 64, 128, 64, (w, h) => { g.strokeStyle = W; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); txt('LIFT', W, 34, w, h); });
  cell('nostep', 640, 64, 256, 48, (w, h) => txt('NO STEP', '#c4301c', 36, w, h));
  cell('chev', 768, 128, 128, 80, (w, h) => { g.fillStyle = K; g.beginPath(); g.moveTo(20, h - 8); g.lineTo(64, 12); g.lineTo(108, h - 8); g.lineTo(86, h - 8); g.lineTo(64, 40); g.lineTo(42, h - 8); g.fill(); });
  cell('grille', 0, 160, 128, 96, (w, h) => { g.fillStyle = '#0b0c0a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3b3e36'; for (let i = 0; i < 9; i++) g.fillRect(4, 4 + i * 10.4, w - 8, 4); });
  cell('vent', 128, 160, 128, 64, (w, h) => { g.fillStyle = '#0d0e0c'; g.fillRect(0, 0, w, h); g.fillStyle = '#4b4e44'; for (let i = 0; i < 7; i++) g.fillRect(6 + i * 17, 5, 8, h - 10); });
  cell('mesh', 256, 160, 128, 128, (w, h) => { g.fillStyle = '#111310'; g.fillRect(0, 0, w, h); g.strokeStyle = '#50544a'; g.lineWidth = 3; for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + h, h); g.moveTo(i * 16 + h, 0); g.lineTo(i * 16, h); g.stroke(); } });
  cell('array', 384, 208, 256, 256, (w, h) => { g.fillStyle = '#3e433b'; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = (x + y) % 2 ? '#a7a894' : '#94967f'; g.fillRect(x * 16 + 3, y * 16 + 3, 10, 10); g.fillStyle = '#23261f'; g.fillRect(x * 16 + 7, y * 16 + 5, 2, 6); } });
  cell('caution', 0, 256, 256, 48, (w, h) => { g.fillStyle = '#d8a318'; g.fillRect(0, 0, w, h); txt('CAUTION: HIGH VOLTAGE', K, 24, w, h); });
  cell('panel', 640, 256, 128, 128, (w, h) => { g.strokeStyle = 'rgba(10,10,8,.75)'; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = 'rgba(10,10,8,.8)'; for (const [x, y] of [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14], [w / 2, 14], [w / 2, h - 14], [14, h / 2], [w - 14, h / 2]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } });
  cell('panelL', 768, 256, 256, 96, (w, h) => { g.strokeStyle = 'rgba(10,10,8,.75)'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.beginPath(); g.moveTo(w / 2, 5); g.lineTo(w / 2, h - 5); g.stroke(); g.fillStyle = 'rgba(10,10,8,.8)'; for (let i = 0; i < 9; i++) for (const y of [13, h - 13]) { g.beginPath(); g.arc(14 + i * 28.5, y, 2.6, 0, 7); g.fill(); } });
  cell('band', 768, 352, 256, 32, (w, h) => { g.fillStyle = '#d8a318'; g.fillRect(0, 6, w, h - 12); });
  cell('bandr', 768, 384, 256, 32, (w, h) => { g.fillStyle = '#8f1d16'; g.fillRect(0, 6, w, h - 12); });
  cell('stripe', 768, 416, 256, 32, (w, h) => { g.fillStyle = '#1b1c18'; g.fillRect(0, 6, w, h - 12); });
  cell('serial', 0, 304, 256, 48, (w, h) => txt('SN 4471-D  LOT 12', K, 28, w, h));
  cell('rust', 0, 352, 256, 128, (w, h) => { for (let i = 0; i < 26; i++) { const x = Math.random() * w, l = 30 + Math.random() * 90, q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, 'rgba(70,36,16,.65)'); q.addColorStop(1, 'rgba(70,36,16,0)'); g.fillStyle = q; g.fillRect(x, 0, 2 + Math.random() * 6, l); } });
  const hull = (s, w, h) => { g.font = 'bold 60px Arial Narrow, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#0f1010'; g.fillText(s, w / 2 + 4, h / 2 + 5, w - 12); g.fillStyle = '#eeece4'; g.fillText(s, w / 2, h / 2 + 1, w - 12); };
  [['58', 256, 288], ['454', 256, 352], ['62', 640, 384], ['121', 640, 448]].forEach(([s, x, y], i) => cell('hb' + i, x, y, 128, 64, (w, h) => hull(s, w, h))); cell('tail0', 512, 464, 128, 48, (w, h) => txt('FF', '#2a2d2e', 46, w, h)); cell('tail1', 256, 420, 128, 56, (w, h) => txt('RF-81', '#1d2a4a', 36, w, h)); cell('nosmk', 384, 466, 128, 44, (w, h) => txt('NO SMOKING', '#a8221a', 24, w, h)); const rib = (w, h, n) => { for (let i = 0; i < n; i++) { g.fillStyle = 'rgba(8,8,8,.34)'; g.fillRect((i + .1) * w / n, 2, w / n * .36, h - 4); g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect((i + .5) * w / n, 2, w / n * .22, h - 4); } g.strokeStyle = 'rgba(8,8,8,.5)'; g.lineWidth = 2.4; g.strokeRect(1, 1, w - 2, h - 2); }; cell('cont', 768, 448, 128, 32, (w, h) => rib(w, h, 16)); cell('contM', 768, 480, 128, 32, (w, h) => { rib(w, h, 16); txt('MERIDIAN', '#eeeae0', 19, w, h); }); cell('contD', 896, 448, 64, 64, (w, h) => { g.strokeStyle = 'rgba(8,8,8,.55)'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = 'rgba(8,8,8,.6)'; g.fillRect(w / 2 - 1, 2, 2, h - 4); g.fillStyle = 'rgba(225,225,220,.75)'; for (const x of [12, 23, 41, 52]) g.fillRect(x - 1, 5, 2, h - 10); g.fillStyle = 'rgba(8,8,8,.4)'; for (const y of [16, 48]) g.fillRect(5, y, w - 10, 2); }); cell('nostepS', 0, 480, 256, 32, (w, h) => txt('NO STEP   NO STEP', '#6b2018', 20, w, h));
  // whose flag and lettering goes on side a and side b
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; paintFlags = (a, b) => { for (const [f, i] of [[a, 0], [b, 1]]) { g.clearRect(512 + i * 128, 128, 128, 80); g.clearRect(640 + i * 192, 208, 192, 48); g.clearRect(896, 64 + i * 72, 128, 72); cell(i ? 'flagB' : 'flagA', 512 + i * 128, 128, 128, 80, FLAG[f] || FLAG.av); cell(i ? 'roundB' : 'roundA', 896, 64 + i * 72, 128, 72, (w, h) => ROUND[f] ? ROUND[f](w, h, g) : 0); cell(i ? 'karsk' : 'us', 640 + i * 192, 208, 192, 48, (w, h) => txt({ av: 'AVERRA', ka: 'KARSUN', us: 'U.S. FORCES', ru: 'РОССИЯ', il: 'ISRAEL', fr: 'THE FRONT', hm: ' ', ax: ' ' }[f] || 'AVERRA', W, 40, w, h)); } t.needsUpdate = true; }; paintFlags('av', 'ka'); return t;
}
export let paintFlags = () => {};
// national markings on wings and fuselages
const star = (g, x, y, r, n = 5, k = .382) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * k : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
const ROUND = {
  us: (w, h, g) => { const y = h / 2; g.fillStyle = '#50585c'; g.fillRect(8, y - 11, w - 16, 22); g.fillStyle = '#a4adb0'; g.fillRect(12, y - 7, 34, 14); g.fillRect(w - 46, y - 7, 34, 14); g.fillStyle = '#50585c'; g.beginPath(); g.arc(w / 2, y, 28, 0, 7); g.fill(); g.fillStyle = '#a4adb0'; star(g, w / 2, y + 1, 26); g.fill(); },
  ru: (w, h, g) => { const y = h / 2 + 2; g.fillStyle = '#2b3f8c'; star(g, w / 2, y, 31, 5, .42); g.fill(); g.fillStyle = '#e8e6e0'; star(g, w / 2, y, 28, 5, .41); g.fill(); g.fillStyle = '#b0231c'; star(g, w / 2, y, 23, 5, .4); g.fill(); },
  il: (w, h, g) => { const y = h / 2; g.fillStyle = '#d8dadb'; g.beginPath(); g.arc(w / 2, y, 28, 0, 7); g.fill(); g.fillStyle = '#2a4f9c'; for (const k of [1, -1]) { g.beginPath(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 * k + i * 2.0944; g[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * 24, y + Math.sin(a) * 24); } g.fill(); } },
  av: (w, h, g) => { const y = h / 2; g.fillStyle = '#2a5d8f'; g.beginPath(); g.arc(w / 2, y, 28, 0, 7); g.fill(); g.fillStyle = '#e8e4d6'; g.beginPath(); g.arc(w / 2, y, 19, 0, 7); g.fill(); g.fillStyle = '#d8a318'; g.beginPath(); g.arc(w / 2, y, 11, 0, 7); g.fill(); },
  ka: (w, h, g) => { const y = h / 2; g.fillStyle = '#15160f'; g.beginPath(); g.arc(w / 2, y, 28, 0, 7); g.fill(); g.fillStyle = '#8f1d16'; g.beginPath(); g.arc(w / 2, y, 23, 0, 7); g.fill(); g.fillStyle = '#e8d9a0'; g.beginPath(); g.moveTo(w / 2 - 14, y + 13); g.lineTo(w / 2, y - 16); g.lineTo(w / 2 + 14, y + 13); g.lineTo(w / 2, y + 5); g.fill(); },
};
// a flag as an image, for menus
export const flagURL = f => { const c = document.createElement('canvas'); c.width = 128; c.height = 80; FLAG[f](128, 80, c.getContext('2d')); const o = document.createElement('canvas'); o.width = 120; o.height = 64; o.getContext('2d').drawImage(c, 4, 8, 120, 64, 0, 0, 120, 64); return o.toDataURL(); };
export const FLAG = {
  av: (w, h, g) => { g.fillStyle = '#e8e4d6'; g.fillRect(4, 4, w - 8, h - 8); g.fillStyle = '#2a5d8f'; g.fillRect(4, 4, 42, h - 8); g.fillStyle = '#d8a318'; g.beginPath(); g.arc(80, h / 2, 17, 0, 7); g.fill(); },
  ka: (w, h, g) => { g.fillStyle = '#8f1d16'; g.fillRect(4, 4, w - 8, h - 8); g.fillStyle = '#15160f'; g.beginPath(); g.moveTo(4, 4); g.lineTo(60, h / 2); g.lineTo(4, h - 4); g.fill(); g.fillStyle = '#e8d9a0'; g.fillRect(74, h / 2 - 4, 40, 8); },
  us: (w, h, g) => { const X = 4, Y = 8, L = w - 8, T = h - 16, s = T / 13; for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#e8e6e0' : '#a3222f'; g.fillRect(X, Y + i * s, L, s + .5); } g.fillStyle = '#23305c'; g.fillRect(X, Y, L * .42, s * 7); g.fillStyle = '#e8e6e0'; for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(X + 5 + i * 8.2 + (j % 2) * 3, Y + 4.5 + j * 6.6, 1.5, 0, 7); g.fill(); } },
  il: (w, h, g) => { g.fillStyle = '#e8e6e0'; g.fillRect(4, 8, w - 8, h - 16); g.fillStyle = '#2a4f9c'; g.fillRect(4, 15, w - 8, 9); g.fillRect(4, h - 24, w - 8, 9); g.strokeStyle = '#2a4f9c'; g.lineWidth = 2.6; const c = w / 2, y = h / 2; for (const k of [1, -1]) { g.beginPath(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 * k + i * 2.0944; g[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * 10.5, y + Math.sin(a) * 10.5); } g.closePath(); g.stroke(); } },
  fr: (w, h, g) => { g.fillStyle = '#2b2a22'; g.fillRect(4, 8, w - 8, h - 16); g.fillStyle = '#c8602a'; g.beginPath(); g.moveTo(24, h - 14); g.lineTo(54, 18); g.lineTo(70, 38); g.lineTo(82, 26); g.lineTo(106, h - 14); g.fill(); g.fillStyle = '#e8d9a0'; g.fillRect(4, h - 13, w - 8, 5); },
  hm: (w, h, g) => { g.fillStyle = '#3a5a3a'; g.fillRect(4, 8, w - 8, h - 16); }, ax: (w, h, g) => { g.fillStyle = '#4a4a3c'; g.fillRect(4, 8, w - 8, h - 16); },
  ru: (w, h, g) => { const T = (h - 16) / 3; ['#e8e6e0', '#24469c', '#b02a25'].forEach((c, i) => { g.fillStyle = c; g.fillRect(4, 8 + i * T, w - 8, T + .5); }); },
};

// ---------- shared noise ----------
export function makeNoiseTexture(size = 256) {
  // tileable fbm: R = soft, G = fine, B = ridged, A = cells
  const d = new Uint8Array(size * size * 4), rnd = mulberry(77), lat = {};
  const grid = (n, s) => lat[n + '_' + s] || (lat[n + '_' + s] = Float32Array.from({ length: n * n }, () => rnd()));
  const vn = (u, v, n, s) => { const g = grid(n, s), x = u * n, y = v * n, x0 = Math.floor(x), y0 = Math.floor(y); let fx = x - x0, fy = y - y0; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const G = (a, b) => g[((b % n + n) % n) * n + ((a % n + n) % n)]; return (G(x0, y0) * (1 - fx) + G(x0 + 1, y0) * fx) * (1 - fy) + (G(x0, y0 + 1) * (1 - fx) + G(x0 + 1, y0 + 1) * fx) * fy; };
  const fb = (u, v, n, o, s, r) => { let a = .5, t = 0, w = 0; for (let i = 0; i < o; i++) { let k = vn(u, v, n << i, s + i); if (r) k = 1 - Math.abs(k * 2 - 1); t += a * k; w += a; a *= .5; } return t / w; };
  const pts = Array.from({ length: 64 }, () => [rnd(), rnd()]);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, i = (y * size + x) * 4; let m = 9; for (const p of pts) { let a = Math.abs(p[0] - u), b = Math.abs(p[1] - v); if (a > .5) a = 1 - a; if (b > .5) b = 1 - b; const q = a * a + b * b; if (q < m) m = q; }
    const st = q => Math.max(0, Math.min(255, ((q - .5) * 1.7 + .5) * 255));
    d[i] = st(fb(u, v, 4, 5, 0)); d[i + 1] = st(fb(u, v, 16, 4, 10)); d[i + 2] = Math.min(255, fb(u, v, 6, 5, 20, 1) * 255); d[i + 3] = Math.min(255, Math.sqrt(m) * 8 * 255);
  }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- military PBR material ----------
export const shared = { noise: null, decals: null };
export function initShared() { if (!shared.noise) { shared.noise = makeNoiseTexture(); shared.decals = makeDecalTexture(); } return shared; }

export function milMaterial({ side = 0, a = 0xb09a6e, b = 0x8a7650, c = 0x5f5a3c, burn = 0, scale = .16, heat = 0 } = {}) {
  initShared(); const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, metalness: 0 });
  const U = m.userData.u = { uN: { value: shared.noise }, uD: { value: shared.decals }, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uC: { value: new THREE.Color(c) }, uBurn: { value: burn }, uSc: { value: scale }, uT: { value: 0 }, uSd: { value: side } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCol,aMtl;attribute vec2 aDuv;varying vec4 vCol,vMtl;varying vec2 vDuv;varying vec3 vOb,vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvON=normal;vCol=aCol;vCol.rgb*=vCol.rgb;vMtl=aMtl;vDuv=aDuv;vOb=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uN,uD;uniform vec3 uA,uB,uC;uniform float uBurn,uSc,uSd;varying vec4 vCol,vMtl;varying vec2 vDuv;varying vec3 vOb,vON;float gRo,gMe,gEm,gH;
float h21(vec2 p){p=fract(p*vec2(.1234,.4562)+.17);p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*37.);}
// sheets of metal in staggered rows: x how much of a seam this is, y each sheet's own shade, z fasteners along the seam
vec3 plates(vec2 p,vec2 s,float w,float fw,float pitch){float r=floor(p.y/s.y),o=h21(vec2(r,7.))*s.x,c=floor((p.x+o)/s.x);vec2 f=vec2(p.x+o-c*s.x,p.y-r*s.y),d=min(f,s-f);float k=clamp(w*2.4/(fw+1e-5),0.,1.),l=max(1.-smoothstep(w*.5,w+fw,d.x),1.-smoothstep(w*.5,w+fw,d.y))*k,rv=0.;
if(pitch>0.){vec2 m=mod(p,vec2(pitch))-pitch*.5;float e=min(length(vec2(m.x,d.y-pitch*.42)),length(vec2(m.y,d.x-pitch*.42)));rv=(1.-smoothstep(pitch*.07,pitch*.1+fw,e))*clamp(pitch*.09/(fw+1e-5),0.,1.);}return vec3(l,h21(vec2(c,r)+3.),rv);}
// aircraft panels: frames and stringers on one grid, with stretches missing and an access hatch here and there
vec3 skin(vec2 p,vec2 s,float w,float fw){vec2 c=floor(p/s),f=p-c*s,b=c+step(.5*s,f),d=min(f,s-f);float k=clamp(w*2.6/(fw+1e-5),0.,1.),a=step(.3,h21(vec2(b.x,floor(c.y*.5))+1.7)),e=step(.52,h21(vec2(floor(c.x*.34),b.y)+8.3)),l=max(a*(1.-smoothstep(w*.5,w+fw,d.x)),e*(1.-smoothstep(w*.5,w+fw,d.y)))*k,h=h21(c+4.1);
if(h>.72){vec2 q=abs(f-s*vec2(.5,.52))-s*vec2(.12+.2*fract(h*37.),.14+.16*fract(h*91.));float g=abs(length(max(q,0.))+min(max(q.x,q.y),0.)-.035);l=max(l,(1.-smoothstep(w*.4,w*.8+fw,g))*k);}
vec2 m=mod(p,vec2(.1))-.05;float r=min(a>.5?length(vec2(m.y,d.x-.045)):1.,e>.5?length(vec2(m.x,d.y-.045)):1.);return vec3(l,h21(vec2(b.x,floor(c.y*.5))*1.3+h*.0),(1.-smoothstep(.007,.011+fw,r))*clamp(.012/(fw+1e-5),0.,1.));}`)
      .replace('#include <color_fragment>', `
vec3 q=vOb*uSc;vec4 n1=texture2D(uN,q.xz+q.y*vec2(.83,.41));gH=0.;vec3 dX=dFdx(vOb),dY=dFdy(vOb),an=abs(vON);vec2 uv,ux,uy;if(an.y>.62){uv=vOb.zx;ux=dX.zx;uy=dY.zx;}else if(an.x>an.z){uv=vOb.zy;ux=dX.zy;uy=dY.zy;}else{uv=vOb.xy;ux=dX.xy;uy=dY.xy;}
vec4 n2=textureGrad(uN,uv*.43,ux*.43,uy*.43);float fw=max(length(ux),length(uy)),up=step(.62,an.y);
vec3 cc=vCol.rgb;gMe=vMtl.y;gRo=vMtl.z;gEm=vMtl.w;
float pa=step(.25,vMtl.x),ed=smoothstep(.6,.95,vMtl.x);
if(pa>.5){float k1=smoothstep(.50,.53,n1.r),k2=smoothstep(.60,.63,n1.r*.55+n2.r*.5);vec3 pc=mix(uA,uB,k1);pc=mix(pc,uC,k2*.92);
pc*=.86+.28*n2.g;float chip=ed*smoothstep(.42,.62,n2.g);pc=mix(pc,pc*1.5+.05,ed*.55);pc=mix(pc,vec3(.30,.29,.27),chip*.6);gMe=mix(gMe,.7,chip*.6);cc=pc*vCol.rgb;}
else if(vMtl.x<.04)cc*=.86+.26*n2.g;
else if(vMtl.x<.125){ // aircraft
if(vMtl.x>.095){float g=step(cc.r*1.12,cc.g),k=smoothstep(.48,.525,texture2D(uN,vOb.xz*.047+vOb.y*vec2(.02,.013)+.37).r);cc*=mix(vec3(1.),mix(vec3(.60,.65,.72),vec3(1.75,1.05,.82),g),k);cc*=1.+.22*(1.-g)*smoothstep(.1,-.6,vON.y);}
vec3 pl=skin(uv+vec2(.13,.0),vec2(.92,.58),.0075,fw);vec4 st=textureGrad(uN,uv*vec2(.055,.95),ux*vec2(.055,.95),uy*vec2(.055,.95));
cc*=.96+.07*pl.y;cc*=.91+.18*n2.g;cc*=1.-.20*smoothstep(.52,.82,st.g);cc*=1.-.42*pl.x;cc*=1.-.16*pl.z;cc=mix(cc,cc*1.16+.012,smoothstep(.6,.85,n2.r)*.5);
gRo+=.12*(pl.y-.5)+.2*pl.x;gH=-.006*pl.x*(1.-smoothstep(.006,.03,fw));}
else if(vMtl.x<.155){ // ship plating: long sheets, frames showing through, rust and salt running down
vec3 pl=plates(uv,up>.5?vec2(3.1,1.5):vec2(5.6,1.16),.010,fw,0.);float wl=smoothstep(1.5,.0,vOb.y)*(1.-up);vec4 st=textureGrad(uN,uv*vec2(.62,.05),ux*vec2(.62,.05),uy*vec2(.62,.05)),s2=textureGrad(uN,uv*vec2(1.9,.11)+.3,ux*vec2(1.9,.11),uy*vec2(1.9,.11));
cc*=.97+.05*pl.y;cc*=.90+.20*n2.g;cc*=1.-.13*pl.x;float dn=1.-up;cc*=1.-.30*dn*smoothstep(.46,.80,st.r);cc=mix(cc,cc*.8+.15,dn*smoothstep(.60,.86,s2.r)*.40);
float ru=dn*smoothstep(.56,.78,s2.g)*smoothstep(.44,.66,st.g+.14*wl);cc=mix(cc,vec3(.23,.092,.036)*(.7+.6*n2.g),clamp(ru*(.30+.32*smoothstep(5.,1.5,vOb.y)+.3*wl),0.,.8));cc=mix(cc,cc*vec3(.62,.68,.60),wl*.55*smoothstep(.3,.7,n2.r+.15));
gRo+=.2*ru+.06*(pl.y-.5)+.12*(st.r-.5);gH=.003*pl.x*(1.-smoothstep(.01,.05,fw))+dn*.007*sin(uv.x*9.)*(1.-smoothstep(.03,.16,fw))*n2.r;}
else if(vMtl.x<.185){ // rubber tiles on a submarine, some of them gone
vec3 pl=plates(uv,vec2(.66,.52),.016,fw,0.);cc*=.78+.42*pl.y;cc*=1.-.45*pl.x;cc=mix(cc,vec3(.075,.052,.042)*(.6+.7*n2.g),step(.975,pl.y)*.7);vec4 st=textureGrad(uN,uv*vec2(.5,.06),ux*vec2(.5,.06),uy*vec2(.5,.06));cc=mix(cc,cc+.05,(1.-up)*smoothstep(.55,.85,st.g));gRo+=.12*(pl.y-.5);gH=-.02*pl.x-.02*step(.972,pl.y);}
else{ // non-slip deck: worn where people walk, stained where they do not
vec3 pl=plates(uv,vec2(2.6,1.3),.018,fw,0.);vec4 g=textureGrad(uN,uv*3.1,ux*3.1,uy*3.1);cc*=.86+.28*g.g;cc*=.92+.14*pl.y;cc*=1.-.32*pl.x;cc=mix(cc,cc*1.5+.012,smoothstep(.55,.8,n2.r)*.5);cc=mix(cc,cc*.6,smoothstep(.62,.8,n2.b)*.6);cc=mix(cc,vec3(.20,.09,.04),smoothstep(.70,.86,n2.g*n2.r*1.7)*.35);gH=.004*g.g-.016*pl.x;}
if(pa>.5){float s=textureGrad(uN,uv*vec2(1.7,.12)+.6,ux*vec2(1.7,.12),uy*vec2(1.7,.12)).g;cc*=1.-.2*(1.-up)*smoothstep(.55,.82,s);cc=mix(cc,cc*1.14+.01,(1.-up)*smoothstep(.45,.2,s)*.3);}
gRo=clamp(gRo+(n2.r-.5)*.22,.04,1.);
if(vDuv.x>=0.){vec2 dq=vDuv;/* every flag and nameplate shows its owner's, whoever built the vehicle */if(dq.y>.5938&&dq.y<.75&&dq.x>.5&&dq.x<.75)dq.x=mod(dq.x,.125)+.5+uSd*.125;else if(dq.y>.5&&dq.y<=.5938&&dq.x>.625)dq.x=mod(dq.x-.625,.1875)+.625+uSd*.1875;vec4 d=texture2D(uD,dq);float w=d.a*smoothstep(.12,.34,n2.g+.12);cc=mix(cc,d.rgb*(.8+.3*n2.g),w);}
else{float du=-vDuv.x;du*=.55+.7*n1.g;cc=mix(cc,vec3(.36,.29,.19),clamp(du*.5,0.,.55));gRo=mix(gRo,.95,clamp(du*.7,0.,.8));gMe*=1.-clamp(du*.6,0.,.7);}
cc*=mix(1.,smoothstep(.15,.75,n2.b+.25),.22);
if(uBurn>0.){float b=clamp(uBurn*(.65+n1.r*.9),0.,1.);cc=mix(cc,vec3(.022,.02,.018)+n2.g*.03,b);cc=mix(cc,vec3(.22,.10,.05),b*smoothstep(.6,.8,n2.r)*.5);gRo=mix(gRo,.97,b);gMe*=1.-b*.8;gEm*=1.-b;}
diffuseColor.rgb=cc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMe;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection,hx=dFdx(gH)*1.7,hy=dFdy(gH)*1.7;if(abs(dt)>1e-12)normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2));}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vCol.rgb*gEm*6.;')
      .replace('#include <aomap_fragment>', 'float ao=vCol.a;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(1.,ao,.45);reflectedLight.directSpecular*=mix(1.,ao,.6);');
  };
  m.customProgramCacheKey = () => 'mil'; m.userData.side = side; return m;
}
// markings that sit on top of a skin: flags, numbers, stencils, streaks
const decM = {}; export function decalMaterial(side) {
  if (decM[side]) return decM[side]; initShared(); const m = decM[side] = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .62, metalness: .05, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = s => { s.uniforms.uD = { value: shared.decals }; s.uniforms.uN = { value: shared.noise }; s.uniforms.uSd = { value: side };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDq;varying vec3 vOb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDq=uv;vOb=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uD,uN;uniform float uSd;varying vec2 vDq;varying vec3 vOb;').replace('#include <map_fragment>', `vec2 dq=vDq;if(dq.y>.5938&&dq.y<.75&&dq.x>.5&&dq.x<.75)dq.x=mod(dq.x,.125)+.5+uSd*.125;else if(dq.y>.5&&dq.y<=.5938&&dq.x>.625)dq.x=mod(dq.x-.625,.1875)+.625+uSd*.1875;else if(dq.x>.875&&dq.y>.59375&&dq.y<.875)dq.y=mod(dq.y-.59375,.140625)+.59375+(1.-uSd)*.140625;
vec4 d=texture2D(uD,dq),nn=texture2D(uN,vOb.zy*.5+vOb.x*.21);diffuseColor.rgb=d.rgb*(.72+.3*nn.g);diffuseColor.a=d.a*(.55+.45*smoothstep(.1,.36,nn.g+.08));`); };
  m.customProgramCacheKey = () => 'dec'; return m;
}
