// 把最短解一步步画出来：const t=require('./trace.js'); t(L)
const Logic = require('../game/logic.js'), show = require('./show.js');
module.exports = (L, s = Logic.fresh(L), max = 99) => { const r = Logic.solve(L, s); console.log(r.steps, 'steps', r.ways, 'ways', r.nodes, 'nodes'); console.log(show(L, s)); let P = Logic.reach(L, s);
  for (const name of r.path.slice(0, max)) { const e = [...Logic.deeds(L, s, P, {})].filter(e => e.name === name); const q = e[0]; s = { ...q.s, p: q.from[0] }; P = Logic.reach(L, s, q.from); console.log('\n' + name + '   reach ' + [...P.keys()].join(' ')); console.log(show(L, s)); } return r; };
