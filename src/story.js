// Radio traffic and decisions. Each beat fires once.
const V = 'Varga', O = 'Oren', D = 'Dren';
export function createStory(getSim, ui) {
  const st = { quiet: 0 }; const F = () => getSim().S.story.flags;
  const say = (who, text) => ui.radio(who, text); const once = (k, fn) => { const f = F(); if (f[k]) return; f[k] = 1; fn(); };
  const truce = (a, b) => { const S = getSim().S; S.truce = { a: S.t + a, b: S.t + b }; for (const u of S.units) if ((u.side === 'a' && a) || (u.side === 'b' && b)) u.q = []; };
  st.event = e => {
    const S = getSim().S; if (S.arsenal) return;
    if (e.t === 'civ' && e.side === 'b' && e.by === 'a' && !e.debris) once('ec', () => say(O, `That was a neighbourhood, Commander. ${e.name}. I'm logging it.`));
    if (e.t === 'civ' && e.side === 'a' && e.debris && e.by === 'b' && S.t > 20) once('od', () => say(O, `The intercept worked. The wreckage came down on ${e.name}. That part won't make the news.`));
    if (e.t === 'infra' && e.side === 'a') { if (e.type === 'power') once('pw', () => say(V, 'Power station is gone. Radars are on generators and half the factories just stopped.')); else once('inf', () => say(V, `We lost ${e.name}. Tap the wreck to rebuild it when you can afford to.`)); }
    if (e.t === 'infra' && e.side === 'b') once('einf', () => say(V, `${e.name} is burning. They'll feel that for the rest of the war.`));
    if (e.t === 'jam' && getSim().get(e.id)?.side === 'b') once('jm', () => say(V, 'Jammer pulled one off course. Pray it finds a field.'));
    if (e.t === 'launch' && e.side === 'b' && e.type === 'iskander') once('isk', () => say(V, "Ballistic launch! That's an Iskander. Only Patriot or something like it will stop it."));
    if (e.t === 'launch' && e.side === 'b' && e.type === 'reaper') once('erp', () => say(V, "They've put a Reaper up. It will find anything that sits still."));
    if (e.t === 'fleet') once('flt', () => say(V, "Big contact in the strait. That's a Slava-class cruiser, and it's carrying eight missiles the size of buses. Sink it before it fires."));
    if (e.t === 'dead' && e.type === 'slava' && e.side === 'b') once('slk', () => say(V, 'The cruiser is going down. That was the pride of their fleet.'));
    if (e.t === 'dead' && e.type === 'burke' && e.side === 'a') once('bkk', () => say(O, 'We lost the destroyer. Three hundred people were aboard.'));
    if (e.t === 'overkill' && e.side === 'a') once('ovk', () => say(V, `${e.n} batteries just fired at the same target. A fire control center would split them up. It's under Support.`));
    if (e.t === 'dead' && e.side === 'a' && e.type === 'decoy') once('dcy', () => say(V, 'They just spent a real missile on a balloon.'));
  };
  st.update = dt => {
    const sim = getSim(), S = sim.S, t = S.t, f = S.story.flags; if (S.arsenal || S.over) return;
    if (t > 2) once('i1', () => say(V, "Night shift is yours, Commander. They don't keep a schedule, so neither do we. Build while you can."));
    if (t > 70) once('i2', () => say(O, 'For the record: day one, a missile hit Harbour School. 212 dead. That is why we are doing this.'));
    if (t > 190 && !ui.choosing()) once('c1', () => ui.choice(D, "There are four hundred people in the shelters under Tarsk Docks. Give me forty-five seconds to move them.", [
      { t: 'Hold fire for 45 seconds', s: 'Your launchers go quiet. His may not.', fn: () => { f.mercy = 1; truce(45, 0); S.sides.a.standing = Math.min(100, S.sides.a.standing + 14); S.sides.b.will -= 2; say(V, 'Holding. I hope he means it.'); } }, { t: 'Keep firing', s: 'He would do the same to us.', fn: () => { S.sides.a.standing = Math.max(0, S.sides.a.standing - 12); S.sides.b.will -= 5; say(O, 'Understood. Logging that too.'); } }], 24, 1));
    if (f.mercy && t > 270) once('c1b', () => say(D, 'They are out. I did not expect you to wait.'));
    if (t > 350) once('s1', () => say(O, "I finally got the fragments from Harbour School. There's a serial number. 4471-D."));
    if (t > 385 && !ui.choosing()) once('c2', () => ui.choice(O, "4471-D is ours. Lot 12. You can read it on the side of our own launchers. One of our interceptors missed and came down on that school.", [
      { t: 'Publish it', s: 'People at home will lose heart. The world will trust us.', fn: () => { f.pub = 1; S.sides.a.will -= 12; S.sides.a.standing = 100; S.sides.b.will -= 8; say(O, 'Sent. Thank you. I mean that.'); } }, { t: 'Bury it', s: 'Nothing changes. Oren will know.', fn: () => { f.bury = 1; say(O, "...Copy. There was no serial number."); } }], 40, 1));
    if (t > 520 && (f.pub || f.bury)) once('s2', () => say(D, f.pub ? 'You told them the truth. My orders have not changed. I wish they had.' : 'You know what fell on that school. So do I. We have fragments too.'));
    const lo = Math.min(S.sides.a.will, S.sides.b.will); if (t > 300 && lo < 40 && S.sides.a.will > 8 && S.sides.b.will > 8 && !ui.choosing()) once('c3', () => ui.choice(D, 'Enough. My people are finished and so are yours. Stop firing for one minute and we will stop too.', [
      { t: 'Cease fire', s: S.sides.a.standing > 45 ? 'He sounds like he means it.' : 'After what we have done, he may not hold.', fn: () => { f.cf = t; const good = S.sides.a.standing > 45; f.cfg = good ? 1 : 0; truce(62, good ? 62 : 22); say(V, 'All launchers cold. Listen to that. Nothing.'); } }, { t: 'Finish it', s: 'We are winning, or we are not. Either way.', fn: () => { say(D, 'Then we both keep digging graves.'); } }], 30, 1));
    if (f.cf && !f.cfd && t > f.cf + 58) { f.cfd = 1; if (f.cfg && !ui.choosing()) ui.choice(D, 'One minute. No one died. We could try two.', [{ t: 'Sign the ceasefire', s: 'The war ends here, with nobody winning.', fn: () => { S.over = { win: true, why: 'peace' }; sim.emit('over', S.over); } }, { t: 'Resume the war', s: 'We needed the time to reload.', fn: () => { S.sides.a.standing = Math.max(0, S.sides.a.standing - 40); say(D, 'I should have known.'); } }], 45, 1); else say(V, 'They broke it. All launchers hot.'); }
    if (S.sides.a.will < 25) once('lw', () => say(V, 'People are leaving the city. If this keeps up there will be nothing to defend.')); if (S.sides.b.will < 25) once('le', () => say(O, 'Their state radio has gone to music. They are close to breaking.'));
  }; return st;
}
export function ending(S) {
  const f = S.story.flags, o = S.over; if (o.why === 'peace') return ['Ceasefire', f.pub ? 'You told the truth, and then you stopped. Both cities turn their lights back on.' : 'The guns stop. A file about a school stays in your desk drawer, and the peace is built on top of it.'];
  if (!o.win) return [o.why === 'hq' ? 'Command is gone' : 'Averra gives up', o.why === 'hq' ? 'The bunker took the last one directly. There is nobody left to give orders.' : 'The streets emptied, then the ministries. No one signed anything. The city simply stopped fighting.'];
  const heavy = S.sides.b.civ > S.sides.a.civ * 1.3 && S.sides.b.civ > 300; return ['Karsun surrenders', heavy ? 'You won. More of their civilians died than yours. The history books will need a careful editor.' : f.bury ? 'You won. Oren resigned the same evening and left a fragment of metal on your desk.' : 'You won, and you can say how. That is rarer than it sounds.'];
}
