// Who gets hit, and by how many. One strike can cover several targets, launchers left alone share their
// missiles out by what each target needs, and nobody fires at something that is already burning.
import { UNITS, MISSILES, magOf } from './data.js';
import { groundH } from './terrain.js';
const hyp = Math.hypot, cl = (v, a, b) => Math.max(a, Math.min(b, v)), other = s => s === 'a' ? 'b' : 'a';
const hunts = t => { const d = UNITS[t]; return d.plane && (!d.jet || d.cas); };
export const addAim = Sim => Object.assign(Sim.prototype, {
  // a target is a unit (id), a site (s: side and number), a crossing (c), or just a point on the ground
  obj(o) { if (o.id) return this.get(o.id) || null; if (o.s) return this.S.sides[o.s[0]].infra[+o.s.slice(1)] || null; if (o.c !== undefined && this.S.army) return this.S.army.x[o.c] || null; return null; },
  gone(o) { if (o.id) { const t = this.get(o.id); return !t || !!t.dead; } if (o.s) { const i = this.obj(o); return !i || !!i.dead; } if (o.c !== undefined && this.S.army) { const x = this.S.army.x[o.c]; return !!x && !x.st; } return false; },
  key(o) { return o.id || o.s || (o.c !== undefined ? 'c' + o.c : 0); },
  // squads move on to the next vehicle by themselves
  able(o) { if (o.g && this.gone(o)) { const t = this.mate({ sq: o.g }, o.x, o.z, 1e3); if (t) o.id = t.id; } return !this.gone(o); },
  mark(t, s) {
    const o = { x: t.x, z: t.z, id: t.id || 0 }; if (t.g) o.g = t.g; if (t.n) o.n = t.n; if (t.s) o.s = t.s; if (t.br !== undefined) o.c = t.br; if (t.c !== undefined) o.c = t.c; const q = o.id && this.get(o.id); if (q && q.k === 'g' && !o.g) o.g = q.sq;
    if (!o.id && !o.s && o.c === undefined) for (const e of ['a', 'b']) if (e !== s) for (const i of (this.S.sides[e] || {}).infra || []) if (!i.dead && hyp(i.x - o.x, i.z - o.z) < i.r * .92) o.s = e + i.i; return o;
  },
  // average damage of one of these on one of those, misses included
  punch(k, t) {
    const M = MISSILES[k]; if (!M) return 40; const r = (t && t.r) || 10; if (!t) return M.cluster ? 200 : M.dmg; if (t.k === 'g') return M.cluster ? 150 : M.dmg * .8; let v = M.dmg;
    if (M.cluster) v *= M.cluster * .62 * Math.min(1, ((M.blast + r * .5) / 30) ** 2); else if (!t.sea) { const c = Math.max(1, M.cep), p = q => Math.min(1, (q / c) ** 2); v *= t.k === 'u' ? .5 * p(M.blast + r * .55) + .5 * p(r * .7 + 2) : p(r * .92); } else v *= (M.sea || 1) * Math.min(1, 22 / Math.max(1, M.cep));
    if (t.k !== 'u' || UNITS[t.type].nat) v *= M.bl || 1; if (t.k === 'u') { if (this.under(t)) v *= .3; if (UNITS[t.type].core && M.dmg < 70) v *= .22; } return Math.max(.5, v);
  },
  needs(o) { const t = this.obj(o); if (o.g) return 48 * (o.n || 3); return t && t.hp ? t.hp : 0; },
  // damage already on its way to each target, in the air or waiting in a launcher
  due(s) {
    const D = {}, add = (o, k, n = 1) => { const q = this.key(o); if (q) D[q] = (D[q] || 0) + n * this.punch(k, this.obj(o)); };
    for (const m of this.S.mis) { if (m.side !== s || m.dead || m.cls === 'sam') continue; const o = { id: m.tid, s: m.sk }; if (m.cls === 'air') { if (m.ph === 'home' || m.ph === 'final' || m.ph === 'cap') continue; const k = UNITS[m.type].mis; add(o, k, UNITS[m.type].jet && !UNITS[m.type].cas ? 1 : 2); if (!hunts(m.type)) for (const q of m.L || []) add(q, k); } else add(o, m.type); }
    for (const u of this.S.units) if (u.side === s && !u.dead) for (const o of u.q) add(o, UNITS[u.type].mis, hunts(u.type) ? 2 : 1); return D;
  },
  // other things worth hitting close to a point
  around(s, o, R, n) {
    const L = [], S = this.S; for (const u of S.units) if (!u.dead && !u.par && u.side !== s && this.foe(s, u.side) && !this.under(u) && (this.nat ? this.known(s, u) : u.seen && S.t - u.seen.t < 70)) { const x = u.seen ? u.seen.x : u.x, z = u.seen ? u.seen.z : u.z, d = hyp(x - o.x, z - o.z); if (d < R) L.push([d, { x, z, id: u.id }]); }
    if (!this.nat) for (const i of S.sides[other(s)].infra) if (!i.dead && !(i.hid && !i.found)) { const d = hyp(i.x - o.x, i.z - o.z); if (d < R) L.push([d, { x: i.x, z: i.z, id: 0, s: i.side ? i.side + i.i : other(s) + i.i }]); } return L.sort((a, b) => a[0] - b[0]).slice(0, n).map(q => q[1]);
  },
  // hand out the shots: orders are { id, n, to }, to being one marked target or nothing for all of them. Returns [unit, target] for every missile
  share(orders, T, ai) {
    const side = (this.get((orders[0] || {}).id) || {}).side; if (!side || !T.length) return []; const D = this.due(side), K = T.map(t => { const h = this.needs(t); return { need: h ? h * (ai ? 2.2 : 1.05) : ai ? 1e9 : 90, got: h ? D[this.key(t)] || 0 : 0, n: 0 }; }), out = [];
    const L = orders.map(o => ({ u: this.get(o.id), n: o.n, to: o.to ?? -1 })).filter(o => o.u && !o.u.dead && o.n > 0); for (const o of L) { o.R = T.map((t, i) => (o.to < 0 || o.to === i) && this.canReach(o.u, t.x, t.z) ? i : -1).filter(i => i >= 0); o.P = T.map(t => { const q = this.obj(t), k = this.muni(o.u, t), g = (MISSILES[k] || {}).g || {}; let f = 1; if (q && q.sea) f = g.track && g.track !== 3 ? 1 : .2; else if (g.track === 2) f = .1; else if (t.g) f = g.track === 1 ? 1 : .5; const p = this.punch(k, q); return [hunts(o.u.type) ? p * 2 : p, f]; }); }
    L.sort((a, b) => (a.to < 0) - (b.to < 0) || a.R.length - b.R.length || Math.max(...b.P.map(p => p[0])) - Math.max(...a.P.map(p => p[0])));
    for (const o of L) for (let k = 0; k < o.n; k++) { let b = -1, bw = -1e9; for (const i of o.R) { const q = K[i], [p, f] = o.P[i], rem = q.need - q.got, w = rem > 0 ? (q.n || q.got ? 0 : f < .15 ? .1 : 1) + .6 * rem / q.need + f * (.4 * Math.min(1, rem / p) + .8) : -q.got / q.need + f * .1; if (w > bw) { bw = w; b = i; } } if (b < 0) break; if (ai && K[b].got >= K[b].need && out.length) break; K[b].got += o.P[b][0]; K[b].n++; out.push([o.u, b]); } return out;
  },
  // is that enough to finish it, if nothing gets shot down
  enough(orders, T) { const G = T.map(() => 0), N = T.map(() => 0); for (const [u, i] of this.share(orders, T)) { const t = this.obj(T[i]); G[i] += this.punch(this.muni(u, T[i]), t) * (hunts(u.type) ? 2 : 1); N[i]++; } return T.map((t, i) => ({ n: N[i], ok: G[i] >= (this.needs(t) || 1) * .97 })); },
  // the cheapest sensible answer: enough for each target, from whoever is best at it
  suggest(U, T, max = 520) {
    const O = {}, left = {}; for (const u of U) left[u.id] = hunts(u.type) ? 1 : u.mag; const D = U[0] ? this.due(U[0].side) : {}; for (const t of T) { const q = this.obj(t); let rem = Math.min(max, (this.needs(t) || 60) * 1.05) - (D[this.key(t)] || 0), g = 0; while (rem > 0 && g++ < 12) { let b = null, bw = 0; for (const u of U) { if (!left[u.id] || !this.canReach(u, t.x, t.z)) continue; const k = this.muni(u, t), tr = ((MISSILES[k] || {}).g || {}).track, p = this.punch(k, q) * (hunts(u.type) ? 2 : 1), f = q && q.sea ? tr && tr !== 3 ? 1 : .1 : tr === 2 ? .05 : t.g ? tr === 1 ? 1 : .4 : 1, w = f * Math.min(1, rem / p) ** .5 * Math.min(p, rem) / (3 + (UNITS[u.type].rcost || 3)) * (O[u.id] ? 1.25 : 1); if (w > bw) { bw = w; b = [u, p]; } } if (!b) break; const st = Math.min(left[b[0].id], UNITS[b[0].type].step || 1); O[b[0].id] = (O[b[0].id] || 0) + st; left[b[0].id] -= st; rem -= b[1] * st; } }
    for (let g = 0; g < 8; g++) { const E = this.enough(Object.entries(O).map(([id, n]) => ({ id: +id, n })), T), i = E.findIndex(e => !e.ok); if (i < 0 || this.needs(T[i]) > max) break; const u = U.filter(u => left[u.id] && this.canReach(u, T[i].x, T[i].z) && !hunts(u.type)).sort((a, b) => !!O[b.id] - !!O[a.id])[0]; if (!u) break; O[u.id] = (O[u.id] || 0) + 1; left[u.id]--; } return O;
  },
  // orders: list of { id, n, to }. tgt: one target or several. sync = arrive together. ai: do not waste any, and spill over on to the neighbours
  strike(orders, tgt, sync, flank = 0, ai) {
    const T = (Array.isArray(tgt) ? tgt : [tgt]).map(t => this.mark(t, (this.get((orders[0] || {}).id) || {}).side)), f0 = orders.map(o => this.get(o.id)).find(u => u); if (!f0) return 0; if (ai && T.length === 1 && this.needs(T[0]) && !T[0].g) { const k = this.key(T[0]); for (const q of this.around(f0.side, T[0], 150, 5)) if (this.key(q) !== k && T.length < 4) T.push(q); }
    const shots = this.share(orders, T, ai), F = shots.map(([u, i]) => this.flight(u, T[i].x, T[i].z)), mx = Math.max(0, ...F), us = new Set(); shots.forEach(([u, i], j) => { us.add(u); u.q.push({ ...T[i], at: sync ? this.S.t + mx - F[j] : 0, fl: flank, ...(ai ? { a: 1 } : { p: 1 }) }); }); for (const u of us) { if (sync) u.q.sort((a, b) => a.at - b.at); u.mk = T.length > 1 ? T.map(t => ({ ...t })) : undefined; } return us.size;
  },
  // the target went down before this one left the tube: give it another, or keep it aboard
  turn(u, o) {
    const D = this.due(u.side); let b = null, bw = 0; const L = (u.mk || []).slice(); if (!o.p) L.push(...this.around(u.side, o, 150, 6)); for (const t of L) { if (!this.able(t) || !this.canReach(u, t.x, t.z)) continue; const h = this.needs(t), w = h ? 1 - (D[this.key(t)] || 0) / (h * 1.5) : .3; if (w > bw) { bw = w; b = t; } }
    if (b) { o.x = b.x; o.z = b.z; o.id = b.id || 0; for (const k of ['s', 'g', 'c', 'n']) if (b[k] !== undefined) o[k] = b[k]; else delete o[k]; return true; }
    const n = u.q.length; u.q = u.q.filter(q => q !== o && this.able(q)); if (!u.q.length) u.aim = 0; if (o.p && u.side === 'a') this.emit('spare', { id: u.id, type: u.type, n: n - u.q.length }); return false;
  },
  // an aircraft with more than one job: next on the list
  hop(m) { while (m.L && m.L.length) { const o = m.L.shift(); if (!this.able(o)) continue; m.tx = o.x; m.tz = o.z; m.tid = o.id || 0; m.sk = o.s || 0; m.t0 = this.S.t; const d = UNITS[m.type], u = this.get(m.from); if (d.jet && !d.cas && u && !u.ld) { const w = this.muni(u, o); m.ld = d.alt && w === d.alt.mis ? 1 : 0; m.arm = !m.ld && w !== d.mis ? w : 0; } return true; } return false; },
  // a cruise missile or a drone can be given something new to do on the way
  divert(m, M) {
    const D = this.due(m.side), from = this.get(m.from), L = [...((from && from.mk) || []), ...this.around(m.side, { x: m.tx, z: m.tz }, 100, 6)], ship = M.g && M.g.track === 2, h = Math.atan2(m.vx, m.vz); let b = null, bw = 0; for (const o of L) { if (!this.able(o)) continue; const t = this.obj(o); if (!t || !!t.sea !== !!ship || !this.foe(m.side, t.side || other(m.side))) continue; const d = hyp(o.x - m.x, o.z - m.z), a = Math.atan2(o.x - m.x, o.z - m.z) - h; if (d < 70 || d > 520 || Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > .5 + d / 300) continue; const w = (1.5 - (D[this.key(o)] || 0) / (this.needs(o) || 60)) / (60 + hyp(o.x - m.tx, o.z - m.tz)); if (w > bw) { bw = w; b = o; } }
    if (!b) { m.tid = 0; m.sk = 0; return false; } const c = M.cep * .6; m.tx = b.x + (this.r11() * c); m.tz = b.z + (this.r11() * c); m.ty = Math.max(0, groundH(m.tx, m.tz)); m.tid = b.id || 0; m.sk = b.s || 0; m.div = 1; return true;
  },
  r11() { return Math.random() * 2 - 1; },
  // standing orders: a target each, no more than it needs, and more the next time if the first lot was shot down
  autoTarget(u) {
    const d = UNITS[u.type], S = this.S, go = L => { for (const t of L) u.q.push({ ...t, at: 0, fl: 0 }); u.mk = undefined; };
    if (u.auto > 3) { const t = u.auto === 4 ? this.pickArmy(u) : this.pickShip(u); if (!t) return; const n = Math.min(u.mag, d.plane ? (d.jet ? 2 : 1) : u.type === 'grad' ? 14 : t.g ? Math.min(t.n, u.type === 'himars' ? 4 : d.rcost > 8 ? 1 : 3) : 2); return go(Array.from({ length: n }, () => ({ x: t.x, z: t.z, id: t.id, ...(t.g ? { g: t.g } : {}) }))); }
    if (d.alt && u.ld) { const L = S.units.filter(q => q.side !== u.side && this.foe(u.side, q.side) && this.emits(q)); if (L.length && Math.random() < .6) { const q = L[Math.random() * L.length | 0]; return go(Array.from({ length: Math.min(u.mag, 2) }, () => ({ x: q.x + this.r11() * 30, z: q.z + this.r11() * 30, id: 0 }))); } }
    let n = Math.min(u.mag, u.type === 'himars' ? 3 : u.type === 'shahed' ? 5 : d.jet ? (d.cas ? 1 : 2) : d.plane ? 1 : u.type === 'grad' ? 20 : 2); const D = this.due(u.side), L = this.pickL(u.side, u.auto, u).map(([t, w]) => [this.mark(t, u.side), w]), Q = []; let last = null;
    while (n > 0 && L.length) {
      const W = []; for (const q of L) { const [t, w] = q, o = this.obj(t); if (!o) continue; const tr = S.t - (o.trT ?? -999) < 150 ? Math.min(4, o.tr || 0) : 0, rem = o.hp * (1.15 + .7 * tr) - (D[this.key(t)] || 0); if (rem > o.hp * .1) W.push([q, w * (last ? 90 / (90 + hyp(t.x - last.x, t.z - last.z)) : 1), rem]); }
      if (!W.length) break; let r = W.reduce((a, q) => a + q[1], 0) * Math.random(), c = W[0]; for (const q of W) if ((r -= q[1]) <= 0) { c = q; break; } const t = c[0][0], o = this.obj(t), p = this.punch(this.muni(u, t), o) * (hunts(u.type) ? 2 : 1), k = cl(Math.ceil(c[2] / p - .25), 1, n); o.tr = S.t - (o.trT ?? -999) < 150 ? (o.tr || 0) + 1 : 1; o.trT = S.t; for (let i = 0; i < k; i++) Q.push(t); D[this.key(t)] = (D[this.key(t)] || 0) + k * p; n -= k; last = t; L.splice(L.indexOf(c[0]), 1);
    } go(Q);
  },
});
