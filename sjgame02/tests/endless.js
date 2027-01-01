// Plays the whole game from every kind of half-finished state: random wandering first, then a solver must still reach each ending.
const L = require('../game/logic.js'), E = require('../game/engine.js'), T = require('../game/story.js'), assert = require('assert'), { id, name } = L;
let seed = +process.argv[2] || 1; const rnd = n => { seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9 >>> 0; return ((seed ^ seed >>> 13) >>> 0) % n; };
const RIGHT = { hatch: '9862', sip: 1, mirrors: E.mirrorAnswer(), safe: '629', case: 675, plates: E.SKY.next }, WRONG = { hatch: '9885', sip: 1, mirrors: '/\\/\\/\\/\\', safe: '123', case: 660, plates: [1, 1] };
const fit = S => { S.plates.forEach((p, i) => { for (let t = 0; t < 4; t++) for (const flip of [0, 1]) if (E.settled(i, { turn: t, flip })) S.plates[i] = { turn: t, flip }; }); };
const P = (...a) => a.map(([op, when = '']) => ({ op, when })), LAMPS = P(['go'], ['back', 'ok'], ['turn']), HOME = P(['read'], ['turn'], ['draw'], ['go']);
function everything(S, used) { // look at all there is here, and answer whatever opens
  for (const sp of E.spots(S)) { used.add(sp.id); for (const e of E.look(S, sp.id)) if (e.t === 'open' && RIGHT[e.id] !== undefined) { if (e.id === 'plates') fit(S); E.answer(S, e.id, RIGHT[e.id]); if (e.id === 'sip') return; } }
}
function near(S, good) { // closest room that satisfies `good`, by open ways, keeping a flame alive
  const prev = new Map([[S.at, -1]]), lamp = S.items.includes('lamp');
  for (const c of prev.keys()) { if (c !== S.at && good(c)) { const p = []; for (let k = c; k !== S.at; k = prev.get(k)) p.unshift(k); return p; } for (const x of L.exits(S.flags, c)) if (x.open && !prev.has(x.to) && !(lamp && L.douse(x.to))) prev.set(x.to, c); }
}
function solve(S, used) {
  for (let turn = 0; turn < 60 && !S.flags.orbit; turn++) { const todo = new Set([...Array(36).keys()]); everything(S, used); todo.delete(S.at); for (let g = 0; g < 200 && !S.flags.orbit; g++) { const p = near(S, c => todo.has(c)); if (!p) break; for (const c of p) { E.move(S, c); todo.delete(c); } everything(S, used); } }
  assert(S.flags.orbit, 'stuck before the plates: ' + Object.keys(S.flags) + ' at ' + name(S.at) + ' with ' + S.items);
  S.crew = [...E.CREW.sync.starts]; for (const d of L.sync(E.table(S), S.crew, E.CREW.sync.homes).path) E.order(S, d);
  assert(S.flags.merge); E.sing(S, 'lamps', LAMPS); assert(S.flags.lamps); assert.equal(E.words(S).length, 4, 'missing coaster ' + E.words(S)); E.sing(S, 'home', HOME); assert(S.flags.home);
}
const used = new Set(), n = +process.argv[3] || 250; let steps = 0;
for (let run = 0; run < n; run++) {
  const S = E.fresh();
  for (let k = run ? rnd(900) : 0; k > 0 && !S.flags.orbit; k--) { steps++;
    if (rnd(2)) { const x = L.exits(S.flags, S.at); E.move(S, x[rnd(x.length)].to); }
    else { const sp = E.spots(S); if (sp.length) for (const e of E.look(S, sp[rnd(sp.length)].id)) if (e.t === 'open') { const v = (rnd(3) ? RIGHT : WRONG)[e.id]; if (v !== undefined) { if (e.id === 'plates') fit(S); E.answer(S, e.id, v); } } }
  }
  assert(E.quests(S).length, 'no goal shown'); for (const q of E.quests(S)) for (const i of [0, 1, 2]) assert(E.hint(q, i));
  const back = E.load(JSON.stringify(S)); assert(back); solve(back, used);
}
const never = T.THINGS.map(t => t[1]).filter(t => !used.has(t)); console.log(n, 'games finished,', steps, 'random moves first; things the solver never touched:', never.join() || 'none');
assert.equal(E.load('{"v":2}'), null); assert.equal(E.load('{"v":1,"at":99,"items":[],"notes":[]}'), null);
