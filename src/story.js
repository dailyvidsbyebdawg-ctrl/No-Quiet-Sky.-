// Radio traffic and decisions. Each beat fires once. V is your operations officer, O your analyst, D the
// commander across the water.
import { UNITS } from './data.js';
import { FAC, MAPS } from './maps.js';
const INTRO = {
  strait: { av: "Night shift is yours, Commander. They don't keep a schedule, so neither do we. Build while you can.", ka: "They have been shelling us since midnight and the ministry wants an answer. You are the answer, Commander. Build." },
  bering: { us: "Forty below, ice fog, and contacts over the strait. Welcome to Nome, Commander. Build while your hands still work.", ru: "On a clear night you can see their runway lights from here. It is a clear night, Commander. Build." },
  baltic: { us: "That river is the whole border. Anything they fire is on top of us in seconds, so don't wait for a warning.", ru: "NATO is sitting on the far bank. Nobody here gets a long warning, Commander, and neither will they." },
  florida: { us: "They put launchers ninety miles from Florida again. This time nobody picked up the phone.", ru: "The Americans have ringed this island with ships. Keep the port open and the batteries moving, Commander." },
  highlands: { av: "They won't stand and fight, Commander. They fire, they vanish, they fire again. Put a drone up and find the hubs.", fr: "They have jets and we have pickups. So we shoot, we move, and we never sit still. Come on, there's work to do." },
  gaza: { il: "Sirens all along the border. They fire from between houses and drop straight back into the tunnels. Get the Hermes up and find the hubs." },
  hormuz: { us: "First tanker enters the strait in under a minute, Commander. Assume every fishing boat and every lorry on that coast is a problem." },
  sidra: { us: "No cover out here, Commander. If you can see them, they can see you. Get something in the ground.", ru: "Sand in the radars, sand in the tea. Their radars too, I'm told. Start building, Commander." },
};
export function createStory(getSim, ui) {
  const st = { quiet: 0 }; const F = () => getSim().S.story.flags, A = () => FAC[getSim().S.fac.a] || FAC.av, B = () => FAC[getSim().S.fac.b] || FAC.ka;
  const say = (who, text) => ui.radio(who, text); const once = (k, fn) => { const f = F(); if (f[k]) return; f[k] = 1; fn(); };
  const truce = (a, b) => { const S = getSim().S; S.truce = { a: S.t + a, b: S.t + b }; for (const u of S.units) if ((u.side === 'a' && a) || (u.side === 'b' && b)) u.q = []; };
  st.event = e => {
    const S = getSim().S; if (S.arsenal) return; const { V, O } = A(), foe = B().bloc === 'i', nm = t => UNITS[t].full;
    if (e.t === 'civ' && e.side === 'b' && e.by === 'a' && !e.debris) once('ec', () => say(O, foe ? `Those were homes, Commander. ${e.name}. We lose this war faster that way than any other. Use the small missiles.` : `That was a neighbourhood, Commander. ${e.name}. I'm logging it.`));
    if (e.t === 'wave' && e.side === 'b') once('wv', () => say(V, 'Every launcher they have, all at once. They are trying to give us more targets than we have channels.'));
    if (e.t === 'hub' && e.side === 'a') once('hb', () => say(O, 'That warehouse has a ramp and no floor. Tunnel hub, marked on your map.')); if (e.t === 'hub' && e.side === 'b') once('hb2', () => say(V, `Their drone just circled ${e.name}. They know. Move what you can.`));
    if (e.t === 'infra' && e.type === 'hub') { const n = S.sides[e.side].infra.filter(i => !i.dead).length; if (n) say(V, e.side === 'b' ? `Hub collapsed. ${n} to go.` : `${e.name} has caved in. ${n} left.`); return; }
    if (e.t === 'convoy' && e.n > 1) once('cv' + e.n, () => ui.note('Tankers entering the strait.')); if (e.t === 'through') ui.note(`Tanker through. ${e.done} of ${S.cv.need}.`); if (e.t === 'sunk') say(e.lost === 1 ? O : V, e.lost === 1 ? 'Tanker down. Crew in the water, and most of the oil with them.' : e.lost === 4 ? 'Four tankers gone. One more and the insurers close the strait for us.' : `Another tanker lost. That makes ${e.lost}.`);
    if (e.t === 'launch' && e.side === 'b' && e.type === 'usv') once('usv', () => say(V, 'Fast boats, nobody aboard. Guns and drones will stop them. Missiles mostly will not.')); if (e.t === 'launch' && e.side === 'b' && e.type === 'noor') once('nor', () => say(V, 'Anti-ship missile, and it came off the back of a lorry.'));
    if (e.t === 'civ' && e.side === 'a' && e.debris && e.by === 'b' && S.t > 20) once('od', () => say(O, `The intercept worked. The wreckage came down on ${e.name}. That part won't make the news.`));
    if (e.t === 'infra' && e.side === 'a') { if (e.type === 'power') once('pw', () => say(V, 'Power station is gone. Radars are on generators and half the factories just stopped.')); else once('inf', () => say(V, `We lost ${e.name}. Tap the wreck to rebuild it when you can afford to.`)); }
    if (e.t === 'infra' && e.side === 'b') once('einf', () => say(V, `${e.name} is burning. They'll feel that for the rest of the war.`));
    if (e.t === 'jam' && getSim().get(e.id)?.side === 'b') once('jm', () => say(V, 'Jammer pulled one off course. Pray it finds a field.'));
    if (e.t === 'launch' && e.side === 'b' && (e.type === 'iskander' || e.type === 'atacms')) once('isk', () => say(V, e.type === 'atacms' ? "Ballistic launch! That's ATACMS. It opens up over the target, so kill it high." : "Ballistic launch! That's an Iskander. Only your best interceptors have a chance."));
    if (e.t === 'launch' && e.side === 'b' && (e.type === 'reaper' || e.type === 'orion')) once('erp', () => say(V, `They've put ${e.type === 'orion' ? 'an Orion' : 'a Reaper'} up. It will find anything that sits still.`));
    if (e.t === 'fleet') once('flt', () => say(V, e.type === 'burke' ? "Big contact on the water. That's an Arleigh Burke, with eight Tomahawks and a very good radar. Sink it before it fires." : "Big contact on the water. That's a Slava-class cruiser, and it's carrying eight missiles the size of buses. Sink it before it fires."));
    if (e.t === 'dead' && UNITS[e.type].sea && e.side === 'b') once('slk', () => say(V, `${nm(e.type)[0].toUpperCase() + nm(e.type).slice(1)} going down. That was the pride of their fleet.`));
    if (e.t === 'dead' && UNITS[e.type].sea && e.side === 'a') once('bkk', () => say(O, `We lost the ${UNITS[e.type].name.toLowerCase()}. Three hundred people were aboard.`));
    const G2 = A().G || V, cap = q => q[0].toUpperCase() + q.slice(1);
    if (e.t === 'push' && e.side === 'a') say(G2, S.story.flags.pa ? `Going again, ${e.name}.` : `My people are going ${e.how || 'over the'} ${e.name}. Keep their planes off us.`), S.story.flags.pa = 1; if (e.t === 'push' && e.side === 'b') once('pb', () => say(V, `Armour massing on the far side. They mean to come ${e.how || 'over the'} ${e.name}.`));
    if (e.t === 'xcut') { if (e.by === 'a') say(G2, `The ${e.name} is down.${S.story.flags.xa ? '' : ' Nobody is crossing there until somebody builds a new one.'}`), S.story.flags.xa = 1; else say(V, `They dropped the ${e.name}.`); } if (e.t === 'xup') ui.note(`The ${e.name} is open.`); if (e.t === 'xwork' && e.side === 'a') once('xw', () => say(G2, `Engineers are on the bank at the ${e.name}. Give them a minute without drones overhead.`));
    if (e.t === 'navy') { if (!S.story.flags.nv) { S.story.flags.nv = 1; say(V, `${cap(nm(e.type))} on station. The admirals run the ships, so don't ask me for the keys.`); } else ui.note(`${UNITS[e.type].name} on station.`); }
    if (e.t === 'infra' && e.grd) { if (e.side === 'a') once('gr' + e.i, () => say(G2, `They drove right into ${e.name}. We couldn't hold it.`)); else once('ge' + e.i, () => say(G2, `We're inside ${e.name}. It's finished.`)); }
    if (e.t === 'overkill' && e.side === 'a') once('ovk', () => say(V, `${e.n} batteries just fired at the same target. A command post would split them up. It's under Support.`));
    if (e.t === 'dead' && e.side === 'a' && e.type === 'decoy') once('dcy', () => say(V, 'They just spent a real missile on a balloon.'));
  };
  st.update = dt => {
    const sim = getSim(), S = sim.S, t = S.t, f = S.story.flags; if (S.arsenal || S.over) return; const { V, O, D } = A(), arc = MAPS[S.map]?.story, school = S.fac.a === 'ka' ? 'Tarsk School No. 4' : 'Harbour School', quarter = S.sides.b.dist[0].name;
    if (t > 2) once('i1', () => say(V, (INTRO[S.map] || INTRO.strait)[S.fac.a] || INTRO.strait.av));
    if (arc && t > 70) once('i2', () => say(O, `For the record: day one, a missile hit ${school}. 212 dead. That is why we are doing this.`));
    const real = !D; if (!real && t > 190 && !ui.choosing()) once('c1', () => ui.choice(D, `There are four hundred people in the shelters under ${quarter}. Give me forty-five seconds to move them.`, [
      { t: 'Hold fire for 45 seconds', s: 'Your launchers go quiet. Theirs may not.', fn: () => { f.mercy = 1; truce(45, 0); S.sides.a.standing = Math.min(100, S.sides.a.standing + 14); S.sides.b.will -= 2; say(V, 'Holding. I hope they mean it.'); } }, { t: 'Keep firing', s: 'They would do the same to us.', fn: () => { S.sides.a.standing = Math.max(0, S.sides.a.standing - 12); S.sides.b.will -= 5; say(O, 'Understood. Logging that too.'); } }], 24, 1));
    if (f.mercy && t > 270) once('c1b', () => say(D, 'They are out. I did not expect you to wait.'));
    if (arc) {
      if (t > 350) once('s1', () => say(O, `I finally got the fragments from ${school}. There's a serial number. 4471-D.`));
      if (t > 385 && !ui.choosing()) once('c2', () => ui.choice(O, "4471-D is ours. Lot 12. You can read it on the side of our own launchers. One of our interceptors missed and came down on that school.", [
        { t: 'Publish it', s: 'People at home will lose heart. The world will trust us.', fn: () => { f.pub = 1; S.sides.a.will -= 12; S.sides.a.standing = 100; S.sides.b.will -= 8; say(O, 'Sent. Thank you. I mean that.'); } }, { t: 'Bury it', s: `Nothing changes. ${O} will know.`, fn: () => { f.bury = 1; say(O, "...Copy. There was no serial number."); } }], 40, 1));
      if (t > 520 && (f.pub || f.bury)) once('s2', () => say(D, f.pub ? 'You told them the truth. My orders have not changed. I wish they had.' : 'You know what fell on that school. So do I. We have fragments too.'));
    }
    const lo = Math.min(S.sides.a.will, S.sides.b.will); if (!real && t > 300 && lo < 40 && S.sides.a.will > 8 && S.sides.b.will > 8 && !ui.choosing()) once('c3', () => ui.choice(D, 'Enough. My people are finished and so are yours. Stop firing for one minute and we will stop too.', [
      { t: 'Cease fire', s: S.sides.a.standing > 45 ? 'Sounds like they mean it.' : 'After what we have done, they may not hold.', fn: () => { f.cf = t; const good = S.sides.a.standing > 45; f.cfg = good ? 1 : 0; truce(62, good ? 62 : 22); say(V, 'All launchers cold. Listen to that. Nothing.'); } }, { t: 'Finish it', s: 'We are winning, or we are not. Either way.', fn: () => { say(D, 'Then we both keep digging graves.'); } }], 30, 1));
    if (f.cf && !f.cfd && t > f.cf + 58) { f.cfd = 1; if (f.cfg && !ui.choosing()) ui.choice(D, 'One minute. No one died. We could try two.', [{ t: 'Sign the ceasefire', s: 'The war ends here, with nobody winning.', fn: () => { S.over = { win: true, why: 'peace' }; sim.emit('over', S.over); } }, { t: 'Resume the war', s: 'We needed the time to reload.', fn: () => { S.sides.a.standing = Math.max(0, S.sides.a.standing - 40); say(D, 'I should have known.'); } }], 45, 1); else say(V, 'They broke it. All launchers hot.'); }
    if (S.sides.a.will < 25) once('lw', () => say(V, 'People are leaving the city. If this keeps up there will be nothing to defend.')); if (S.sides.b.will < 25) once('le', () => say(O, 'Their state radio has gone to music. They are close to breaking.'));
  }; return st;
}
export function ending(S) {
  const f = S.story.flags, o = S.over, A = FAC[S.fac.a] || FAC.av, B = FAC[S.fac.b] || FAC.ka, real = !MAPS[S.map]?.story; if (o.why === 'peace') return ['Ceasefire', f.pub ? 'You told the truth, and then you stopped. Both cities turn their lights back on.' : f.bury ? 'The guns stop. A file about a school stays in your desk drawer, and the peace is built on top of it.' : 'The guns stop. For the first night in a long time, both shores leave their lights on.'];
  if (o.why === 'held') return ['The line held', S.sides.b.civ > 120 ? 'The rockets stopped. The other side of the wall is still burning, and somebody will have to answer for the homes.' : 'The rockets stopped before you did. Tonight people sleep in their own beds instead of the stairwell.'];
  if (o.why === 'convoy') return ['The strait is open', S.cv.lost ? `${S.cv.done} tankers through, ${S.cv.lost} on the bottom. Petrol gets cheaper somewhere, and nobody there will know your name.` : 'Every tanker made it. It will be a very small item on tomorrow\'s news.'];
  if (o.why === 'tankers') return ['The strait is closed', 'Five tankers on the bottom. No captain will sail it now, whatever the navy says.'];
  if (o.why === 'hubs') return o.win ? ['The tunnels are gone', 'The last hub folded in on itself. The rockets that are left have nobody to fire them.'] : ['Nowhere left to hide', 'They found the last hub. The people who dug it by hand were still inside.'];
  if (o.why === 'overrun') return o.win ? ['The army is in their capital', `${A.G || 'The ground commander'} radioed from inside their command bunker. The coffee was still warm.`] : ['Overrun', 'Tanks in the car park, then in the lobby. The last thing out of the bunker was an open microphone.'];
  if (B.bloc === 'i' && o.win) return ['They have had enough', 'The crews put the rockets down and went home. You will meet some of them again, at checkpoints.'];
  if (A.bloc === 'i') return o.win ? ['The army goes home', 'They had better weapons, more money and somewhere else to be. You only had to outlast them.'] : ['The Front breaks', 'The pickups are parked, the shafts are filled in. For now.'];
  if (!o.win) return [o.why === 'hq' ? 'Command is gone' : real ? `${A.them} forces pull out` : `${A.name} gives up`, o.why === 'hq' ? 'The bunker took the last one directly. There is nobody left to give orders.' : 'The streets emptied, then the ministries. No one signed anything. The city simply stopped fighting.'];
  const heavy = S.sides.b.civ > S.sides.a.civ * 1.3 && S.sides.b.civ > 300; return [real ? `${B.them} forces pull out` : `${B.name} surrenders`, heavy ? 'You won. More of their civilians died than yours. The history books will need a careful editor.' : f.bury ? `You won. ${A.O} resigned the same evening and left a fragment of metal on your desk.` : 'You won, and you can say how. That is rarer than it sounds.'];
}
