/* One full way through the game, by the rules alone. Gives the state at named points, so the page tests can start anywhere. */
const E = require('../game/engine.js'), L = require('../game/logic.js'), id = L.id;
const ROUTE = `h0letter h0clock >S0 s0tally s0shelf s0safe >H0 >G0 g0tally >H0 >S0 =hatch:9862 >C0 c0coaster c0jar #first =sip:1 >S1 s1shelf >H1 h1clock >G1 g1mirrors #mirrors =mirrors >G2 g2zhou >H2 h2clock >S2 s2shelf s2lu s2leg >A2 a2qing >S2 >H2 >G2 >G1 >H1 >S1 >A1 >A0 a0box a0ladder >A1 >S1 >H1 >G1 >G2 >H2 >S2 >A2 #song a2qing
>S2 >C2 >C3 c3lost >U3 >U2 >U1 >D1 d1bolt >D2 >D3 >G3 >T3 t3camera >G3 >H3 h3clock #clocks >G3 >D3 >D2 >D1 >G1 >H1 >O1 o1case =case:675 >H1 >G1 >D1 >D2 >D3 >G3 >H3 >S3 #fire s3fire >H3 >G3 >D3 >D2 >D1 >G1 >G2 >H2 >S2 >A2 >A1 >A0 >S0 s0safe =safe:629 >C0 >U0 #boiler u0boiler >C0 >S0 >H0 >G0 g0trap >D0 d0box >G0 >H0 >O0 #plates =plates #dome =dome #lamps =lamps #home =home #end`.split(/\s+/);
module.exports = () => {
  const S = E.fresh(), out = { start: E.fresh() }, act = ev => { if (!ev.length) throw new Error('nothing happened'); };
  for (const r of ROUTE) {
    if (r[0] === '#') out[r.slice(1)] = JSON.parse(JSON.stringify(S));
    else if (r[0] === '>') { act(E.move(S, id(r.slice(1)))); if (S.at !== id(r.slice(1))) throw new Error('blocked at ' + r); }
    else if (r[0] === '=') { const [k, v] = r.slice(1).split(':'); let ev; if (k === 'mirrors') ev = E.answer(S, k, E.mirrorAnswer()); else if (k === 'plates') { S.plates.forEach((p, i) => { for (let n = 0; n < 8 && !E.settled(i, p); n++) { p.turn = n % 4; p.flip = n >> 2; } }); ev = E.answer(S, k, E.SKY.next); } else if (k === 'dome') { S.flags.metsync = 1; for (const d of '右下上右右左上') ev = E.order(S, '右上左下'.indexOf(d)); } else if (k === 'lamps') { ev = E.sing(S, k, [{ op: 'go', when: '' }, { op: 'back', when: 'ok' }, { op: 'turn', when: '' }]); S.flags.offered = 1; } else if (k === 'home') ev = E.sing(S, k, ['read', 'turn', 'draw', 'go'].map(op => ({ op, when: '' }))); else ev = E.answer(S, k, k === 'case' || k === 'sip' ? +v : v); if (!ev.some(e => e.t === 'right')) throw new Error('wrong answer at ' + r); }
    else act(E.look(S, r));
  }
  return out;
};
if (require.main === module) { const s = module.exports(); for (const k in s) console.log(k.padEnd(8), L.name(s[k].at), 'notes', s[k].notes.length, 'items', s[k].items.join()); }
