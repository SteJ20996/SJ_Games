const M = require('../game/maze.js');
const want = [
 { dims:[3,2,1,2], sw:[2,2], len:[5,7] }, { dims:[2,2,2,2], sw:[2,4], len:[7,11] }, { dims:[2,2,2,3], ord:'0,1,2,1,0', len:[9,15] },
 { dims:[3,3,2,3], sw:[4,8], len:[13,21] }, { dims:[3,3,3,3], sw:[6,10], len:[18,28] }, { dims:[3,3,3,4], sw:[8,14], len:[24,36] } ];
for (const w of want) { const c = [];
  for (let s = 1; s <= 4000; s++) { const m = M.make({ dims: w.dims, seed: s }), p = M.route(m, m.start, m.goal), o = M.order(m, p), L = p.length - 1;
    if (L < w.len[0] || L > w.len[1] || new Set(o).size !== w.dims[3]) continue; if (w.ord ? o.join() !== w.ord : o.length-1 < w.sw[0] || o.length-1 > w.sw[1]) continue;
    if (M.route(m, m.start, m.goal, true)) continue;
    const on = new Set(p); let wrong = 0, falseSip = 0; for (const x of p.slice(0,-1)) for (const e of M.exits(m, x)) if (!on.has(e.to)) { wrong++; if (e.axis === 3) falseSip++; }
    c.push({ s, L, o: o.join(''), wrong, falseSip, axes: new Set(p.slice(1).map((x,i)=>M.exits(m,p[i]).find(e=>e.to===x).axis)).size }); }
  c.sort((a,b) => (b.axes-a.axes) || (b.falseSip*2+b.wrong)-(a.falseSip*2+a.wrong)); console.log(w.dims.join('x'), c.length, JSON.stringify(c.slice(0,4))); }
