// The GAU-8 as you hear it from the ground, built shot by shot. Seven barrels, about 50 rounds in the first
// second while it spins up and 65 a second after that, which is the note everybody knows. Each round is a muzzle
// blast plus the short ring of the gun and airframe; at 65 a second they overlap into one long tearing growl.
export function gauBuffer(sr, secs = 2.6, seed = 7) {
  let q = seed; const rnd = () => { q = Math.imul(q ^ q >>> 15, 1 | q); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  const N = Math.floor(sr * secs), d = new Float32Array(N), RES = [[88, .017, .95], [176, .012, .8], [342, .008, .62], [610, .0055, .5], [1150, .003, .36], [2300, .0016, .24]], L = Math.floor(sr * .05); let t = 0;
  while (t < secs) {
    const i0 = Math.floor(t * sr), a = .82 + rnd() * .36, det = 1 + (rnd() - .5) * .05; let lp = 0;
    for (let n = 0; n < L && i0 + n < N; n++) { const x = n / sr; let s = 0; for (const [f, tau, A] of RES) s += A * Math.exp(-x / tau) * Math.sin(6.2832 * f * det * x + .4); const w = rnd() * 2 - 1; lp += (w - lp) * .42; s += Math.exp(-x / .0011) * w * 1.5 + Math.exp(-x / .0075) * lp * 1.25; if (x < .0016) s += (1 - x / .0008) * 1.5; d[i0 + n] += s * a; }
    t += 1 / (t < .55 ? 42 + 23 * Math.pow(t / .55, .7) : 65 + (rnd() - .5) * 1.6);
  }
  let b = 0, pk = 0; for (let i = 0; i < N; i++) { b += (rnd() * 2 - 1 - b) * .03; const v = Math.tanh((d[i] * .62 + b * 1.6) * 1.15) * Math.min(1, i / (sr * .004)); d[i] = v; pk = Math.max(pk, Math.abs(v)); } for (let i = 0; i < N; i++) d[i] *= .94 / pk; return d;
}
// rounds arriving: supersonic cracks and dirt, before the gun itself is heard
export function crackBuffer(sr, secs = 2.6, seed = 21) {
  let q = seed; const rnd = () => { q = Math.imul(q ^ q >>> 15, 1 | q); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  const N = Math.floor(sr * secs), d = new Float32Array(N); let t = 0; while (t < secs) { const i0 = Math.floor(t * sr), a = .35 + rnd() * .65, dirt = rnd() < .7 ? .5 : 0; let hp = 0, lo = 0; for (let n = 0; n < sr * .03 && i0 + n < N; n++) { const x = n / sr, w = rnd() * 2 - 1; hp += (w - hp) * .5; lo += (w - lo) * .06; d[i0 + n] += a * (Math.exp(-x / .0014) * (w - hp) * 1.3 + dirt * Math.exp(-x / .011) * lo * 2.4); } t += (.6 + rnd() * .8) / 62; } let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < N; i++) d[i] *= .9 / pk; return d;
}
// hills and buildings handing it back
export function echoBuffer(sr, secs = 3.2, seed = 5) {
  let q = seed; const rnd = () => { q = Math.imul(q ^ q >>> 15, 1 | q); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  const N = Math.floor(sr * secs), d = new Float32Array(N); let lp = 0; for (let i = 0; i < N; i++) { const x = i / sr, k = .32 * Math.exp(-x * 2.2) + .03; lp += ((rnd() * 2 - 1) - lp) * k; d[i] = lp * Math.exp(-x * 1.55) * Math.min(1, x / .03) * (.55 + .45 * Math.sin(x * 9 + Math.sin(x * 4) * 2)); } for (const [t, a] of [[.21, .5], [.47, .34], [.83, .22], [1.31, .13]]) { const i0 = Math.floor(t * sr); for (let n = 0; n < sr * .012; n++) d[i0 + n] += a * (rnd() - .5) * Math.exp(-n / (sr * .004)); } return d;
}
