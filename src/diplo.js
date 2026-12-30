// Who is at war with whom, who knows what about whom, and a diary of all of it for the end of the game.
import { UNITS, MISSILES } from './data.js';
import { groundH, isleOf, SIDES6 } from './terrain.js';
const R = Math.random, rr = (a, b) => a + R() * (b - a), hyp = Math.hypot, cl = (v, a, b) => Math.max(a, Math.min(b, v)), pk = (a, b) => a < b ? a + b : b + a;
export const COLD = 480; // how long the trail of a launcher or a battery stays warm. Buildings do not walk off
export const PRICE = { recon: 15, sat: 50, spy: 40 }; const SEE = 98, SECRET = /^(enrich|silo)$/;
const BIG = /^(war|peace|pact|tear|fall|icbm|nuke|coup|saved|seen|rumour|warhead|rank|spycaught)$/;
export const addDiplo = Nation => Object.assign(Nation.prototype, {
  brief() {
    const S = this.S, N = S.N; if (N.war) return; N.war = {}; N.spy = {}; N.sat = {}; N.eye = {}; N.deals = []; N.rec = { t0: Math.round(S.t), p: [], e: [], s: [], w: {}, low: [1, 0], from: S.t > 5 ? 1 : 0 };
    const old = S.t > 5; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const a = SIDES6[i], b = SIDES6[j], w = Math.min(this.rel(a, b), this.rel(b, a)); if (S.sides[a].out || S.sides[b].out || this.pact(a, b)) continue; if (old ? w < -14 : w <= -80) N.war[pk(a, b)] = S.t; }
    if (old) { for (const u of S.units) { u.kn = {}; for (const s of SIDES6) if (s !== u.side) u.kn[s] = S.t; } for (const a of SIDES6) for (const b of SIDES6) if (a !== b) N.eye[a + b] = S.t; }
  },
  // ----- war and peace -----
  war(a, b) { return !!(this.S.N.war && this.S.N.war[pk(a, b)] !== undefined); },
  wars(s) { return SIDES6.filter(q => q !== s && !this.S.sides[q].out && this.war(s, q)); },
  whyWar(a, b) { const D = this.S.sides; return a === b || D[b].out || D[a].out ? 'Gone' : this.war(a, b) ? 'Already at war' : this.pact(a, b) ? 'You have a pact. Break it first.' : this.shielded(a) ? 'Lower your shield first.' : null; },
  declare(a, b) {
    if (this.whyWar(a, b)) return false; const N = this.S.N; N.war[pk(a, b)] = this.S.t; this.like(b, a, -32); this.like(a, b, -12); for (const q of this.live()) if (q !== a && q !== b) { const r = this.rel(q, b); this.like(q, a, r > 12 ? -14 : r < -25 ? 9 : -2); } this.Q = {}; this.emit('war', { a, b }); return true;
  },
  // guns down on both sides. What is already in the air still lands, but the aircraft turn round
  peace(a, b, sec = 150) {
    const S = this.S; if (!this.war(a, b)) return false; delete S.N.war[pk(a, b)]; S.N.pact[pk(a, b)] = S.t + sec; this.like(a, b, 14); this.like(b, a, 14); this.standDown(a, b); this.Q = {}; if (a === 'a' || b === 'a') this.job('peace'); this.emit('peace', { a, b, sec }); return true;
  },
  standDown(a, b) { const at = (x, z) => this.at0(x, z, 1.7), S = this.S; for (const u of S.units) if ((u.side === a || u.side === b) && u.q.length) { const e = u.side === a ? b : a; u.q = u.q.filter(o => { const t = o.id && this.get(o.id); return (t ? t.side : at(o.x, o.z)) !== e; }); if (!u.q.length) u.aim = 0; } for (const m of S.mis) if (m.cls === 'air' && !m.dead && !m.rec && (m.side === a || m.side === b) && at(m.tx, m.tz) === (m.side === a ? b : a) && m.ph !== 'final' && m.ph !== 'cap') { m.ph = 'home'; m.L = []; } if (S.sides[a].foe === b) S.sides[a].foe = null; if (S.sides[b].foe === a) S.sides[b].foe = null; },
  // may this one be shot at? Only people we are at war with, whatever is coming down on us, and spy planes over our own island
  hostile(m, s) { return this.threatens(m, s) || (!m.rec && this.foe(s, m.side)); },
  // ----- offers that are on the table -----
  propose(e) { const N = this.S.N, D = N.deals; if (D.some(q => q.side === e.side && q.kind === e.kind)) return; e.id = this.S.id++; e.until = this.S.t + 110; D.push(e); this.emit('offer', e); },
  offers() { const S = this.S, N = S.N; return N.deals = N.deals.filter(q => q.until > S.t && !S.sides[q.side].out && !(q.kind === 'peace' && !this.war('a', q.side)) && !(q.kind === 'pact' && (this.pact('a', q.side) || this.war('a', q.side))) && !(q.kind === 'joint' && (S.sides[q.on].out || this.pact('a', q.on)))); },
  // ----- who knows what -----
  known(s, u) { if (u.par) u = this.get(u.par) || u; if (u.side === s || UNITS[u.type].core) return true; if (u.sea) return !this.under(u); const t = u.kn && u.kn[s]; return t !== undefined && (!!UNITS[u.type].nat || this.S.t - t < COLD); },
  looks(s, u) { return u.type === 'decoy' && u.side !== s && !(u.kd && u.kd[s]) ? 'patriot' : u.type; },
  learn(s, u, sure) { if (u.par) u = this.get(u.par) || u; if (u.dead || u.side === s || UNITS[u.type].core) return 0; const nw = !this.known(s, u), first = !u.kn || u.kn[s] === undefined; (u.kn ||= {})[s] = this.S.t; if (sure && u.type === 'decoy') (u.kd ||= {})[s] = 1; if (first && SECRET.test(u.type) && !(this.S.N['atom' + s + u.side])) { this.S.N['atom' + s + u.side] = 1; this.emit('seen', { by: s, side: u.side, type: u.type }); if (s !== 'a') this.like(s, u.side, -30); } return nw ? 1 : 0; },
  sweep(s, x, z, r, sure) { let n = 0; for (const u of this.S.units) if (u.side !== s && !u.dead && !u.par && !this.masked(u) && hyp(u.x - x, u.z - z) < r) n += this.learn(s, u, sure); return n; },
  atomKnown(s, q) { return this.S.units.some(u => u.side === q && !u.dead && SECRET.test(u.type) && this.known(s, u)); },
  intel(s, q) { const L = this.S.units.filter(u => u.side === q && !u.dead && !u.par && !u.sea && !UNITS[u.type].core && this.known(s, u)); return { L, eye: this.S.N.eye[s + q], spy: this.S.N.spy[s + q] && this.S.N.spy[s + q].in ? 1 : 0, off: L.filter(u => UNITS[u.type].role === 'off' && !UNITS[u.type].nat).length, def: L.filter(u => UNITS[this.looks(s, u)].role === 'def').length, eco: L.filter(u => UNITS[u.type].nat).length }; },
  // what somebody thinks a rival is worth, from what they have actually seen
  guess(s, q) { if (s === q || (this.S.N.spy[s + q] || {}).in) return this.power(q); let v = 40 + this.S.sides[q].lvl * 45; for (const u of this.S.units) if (u.side === q && !u.dead && !u.par && this.known(s, u)) v += UNITS[this.looks(s, u)].cost; return v; },
  whyScout(s, q) { const D = this.S.sides, o = this.S.N.own[q]; if (o === s) return 'Yours'; if (this.shielded(o)) return 'Nothing gets through their shield.'; if (this.shielded(s)) return 'Lower your own shield first.'; if (this.fxOn('storm')) return 'Not in this storm.'; if (this.S.mis.some(m => m.rec === q && m.side === s && !m.dead)) return 'One is on its way already.'; if (D[s].money < PRICE.recon) return 'Not enough money.'; return null; },
  scout(s, q) {
    if (this.whyScout(s, q)) return false; const S = this.S, hq = S.units.find(u => u.side === s && UNITS[u.type].core && !u.dead); if (!hq) return false; S.sides[s].money -= PRICE.recon; this.spend(s, PRICE.recon, 'off'); const o = isleOf(q), dx = o.x - hq.x, dz = o.z - hq.z, d = hyp(dx, dz) || 1, X = dx / d, Z = dz / d, e = R() < .5 ? -1 : 1, at = (f, l) => [o.x + X * o.r * f - Z * o.r * l * e, o.z + Z * o.r * f + X * o.r * l * e];
    const m = { id: S.id++, k: 'm', type: 'hermes', cls: 'air', side: s, from: 0, x: hq.x + X * 12, y: hq.y + 22, z: hq.z + Z * 12, vx: X * .96, vy: .28, vz: Z * .96, sp: 9, t: 0, det: 0, eng: [], dead: 0, tx: o.x, tz: o.z, tid: 0, sk: 0, L: [], ph: 'go', ammo: 0, loit: 0, fl: 2, cd: 0, a: 0, rec: q, n: 0, wp: [at(-.9, .42), at(.62, .42), at(.62, -.42), at(-.9, -.42)] }; S.mis.push(m); this.ix.set(m.id, m); this.emit('launch', { id: m.id, from: hq.id, type: m.type, side: s, rec: q }); return true;
  },
  recFly(m, dt) {
    const S = this.S; m.t += dt; m.sp = Math.min(46, m.sp + 9 * dt); if (m.ph === 'go' && !m.wp.length) { m.ph = 'home'; this.S.N.eye[m.side + m.rec] = S.t; if (m.side === 'a') this.job('scout'); this.emit('recon', { side: m.side, q: m.rec, n: m.n }); } const hq = S.units.find(u => u.side === m.side && UNITS[u.type].core && !u.dead); if (!hq) { m.dead = 1; return; } const [gx, gz] = m.ph === 'go' ? m.wp[0] : [hq.x, hq.z], D = hyp(gx - m.x, gz - m.z); if (m.ph === 'go' && (D < 78 || (m.wt = (m.wt || 0) + dt) > 45)) { m.wp.shift(); m.wt = 0; } if (m.ph === 'home' && (D < 90 || m.t > 240)) { m.dead = 1; this.ix.delete(m.id); this.emit('landed', { id: m.id, from: 0 }); return; }
    const o = isleOf(m.rec), over = hyp(m.x - o.x, m.z - o.z), g = Math.max(0, groundH(m.x, m.z), groundH(m.x + m.vx * 60, m.z + m.vz * 60)), alt = m.ph === 'home' && D < 200 ? 40 + D * .3 : 88; if (m.t < 2) this.steer(m, m.vx, .3, m.vz, 1, dt); else this.wing(m, gx, gz, Math.atan(cl((g + alt - m.y) * .03, -.3, .35)), .7, dt); this.adv(m, dt);
    if (this.tick % 9 === 0 && over < o.r + 60) { const k = this.sweep(m.side, m.x, m.z, SEE); m.n += k; if (k) this.S.N.eye[m.side + m.rec] = S.t; } const w = S.N.own[m.rec]; if (m.det && !m.sr && w !== m.side && over < o.r + 110) { m.sr = 1; this.like(w, m.side, -4); this.emit('trespass', { side: m.side, on: w, id: m.id }); }
  },
  whySat(s, q) { const c = this.S.N.sat[s] || 0; return this.S.sides[s].lvl < 3 ? 'Needs the rank of Captain' : c > this.S.t ? `Next pass in ${Math.ceil(c - this.S.t)} s` : this.S.sides[s].money < PRICE.sat ? 'Not enough money.' : null; },
  satPass(s, q) { if (this.whySat(s, q)) return false; const S = this.S, o = isleOf(q); S.sides[s].money -= PRICE.sat; this.spend(s, PRICE.sat, 'off'); S.N.sat[s] = S.t + 150; const n = this.sweep(s, o.x, o.z, o.r * 1.25); S.N.eye[s + q] = S.t; this.emit('recon', { side: s, q, n, sat: 1 }); return true; },
  whySpy(s, q) { const p = this.S.N.spy[s + q], D = this.S.sides; return p && p.no > this.S.t ? `They are on their guard for another ${Math.ceil(p.no - this.S.t)} s` : p && !p.no ? p.in ? 'In place' : 'On the way' : D[s].money < PRICE.spy ? 'Not enough money.' : null; },
  plant(s, q) { if (this.whySpy(s, q)) return false; const S = this.S; S.sides[s].money -= PRICE.spy; this.spend(s, PRICE.spy, 'off'); S.N.spy[s + q] = { at: S.t + 40, in: 0, tm: 20 }; return true; },
  // once a second: spies, feelings cooling off, and the diary
  agents() {
    const S = this.S, N = S.N; for (const k in N.spy) { const p = N.spy[k], s = k[0], q = k[1]; if (p.no) { if (p.no < S.t) delete N.spy[k]; continue; } if (S.sides[s].out || S.sides[q].out) { delete N.spy[k]; continue; } if (!p.in) { if (S.t > p.at) { p.in = 1; if (s === 'a') this.job('spy'); this.emit('spyin', { side: s, q }); } continue; } if ((p.tm -= 1) > 0) continue; p.tm = 34; const L = S.units.filter(u => u.side === q && !u.dead && !u.par && !u.sea).sort(() => R() - .5); let n = 0; for (const u of L) { if (n >= 5) break; if (SECRET.test(u.type) ? R() < .6 : u.type === 'decoy' || !this.known(s, u)) { this.learn(s, u, 1); n++; } } N.eye[s + q] = S.t; if (R() < .055) { N.spy[k] = { no: S.t + 150 }; this.like(q, s, -18); this.emit('spycaught', { side: s, q }); } }
    if (this.tick % 1200 === 0) for (const k in N.rel) if (!this.war(k[0], k[1])) N.rel[k] += N.rel[k] < -2 ? 1.5 : N.rel[k] > 12 ? -.7 : 0;
    const X = N.rec; if (S.t - (X.lp ?? -99) > 30 && !S.over) { X.lp = S.t; X.p.push([Math.round(S.t), ...SIDES6.map(s => S.sides[s].out ? 0 : Math.round(this.power(s))), ...SIDES6.map(s => Math.round(this.income(s) * 10))]); } const hq = S.units.find(u => u.side === 'a' && UNITS[u.type].core); if (hq) { const f = hq.hp / hq.max; if (f < X.low[0] - .005) X.low = [Math.round(f * 100) / 100, Math.round(S.t)]; }
  },
  // ----- the diary -----
  emit(t, o) { this.ev.push({ t, ...o }); const X = this.S && this.S.N && this.S.N.rec; if (!X || !BIG.test(t)) return; const T = Math.round(this.S.t); if (t === 'rank' && o.side !== 'a') return; if (t === 'spycaught' && o.side !== 'a' && o.q !== 'a') return; if (t === 'seen' && o.by !== 'a' && o.side !== 'a') return; const p = { war: () => [o.a, o.b], peace: () => [o.a, o.b], pact: () => [o.a, o.b], tear: () => [o.a, o.b], fall: () => [o.side, o.by || ''], icbm: () => [o.side, o.to || ''], nuke: () => [o.by || '', o.on || '', Math.round(o.x), Math.round(o.z)], seen: () => [o.by, o.side], spycaught: () => [o.side, o.q], rank: () => [o.side, o.lvl] }[t]; X.e.push([T, t, ...(p ? p() : [o.side])]); if (X.e.length > 420) { const i = X.e.findIndex(e => /pact|peace|seen/.test(e[1]) && e[2] !== 'a' && e[3] !== 'a'); X.e.splice(Math.max(0, i), 1); } },
  volley(f, t, n, v) { const X = this.S.N.rec; if (!X || !f || !t || f === t) return; const b = Math.floor(this.S.t / 20); for (let i = X.s.length - 1; i >= 0 && X.s[i][0] >= b; i--) if (X.s[i][1] === f && X.s[i][2] === t) { X.s[i][3] += n; X.s[i][4] = Math.round((X.s[i][4] + v) * 10) / 10; return; } X.s.push([b, f, t, n, Math.round(v * 10) / 10]); },
});
