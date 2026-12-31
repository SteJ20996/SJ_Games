const M = require('../game/maze.js'), assert = require('assert');
// 1. every maze with no extra openings: connected tree, exactly one route, one order
for (const dims of [[3,2,1,2],[2,2,2,3],[3,3,3,3],[3,3,3,4]]) for (let s = 1; s <= 300; s++) {
  const m = M.make({ dims, seed: s }); const r = M.routes(m);
  let links = 0; for (const v of m.open) links += v;
  assert.equal(links, m.n - 1); assert(r.complete); assert.equal(r.count, 1); assert.equal(r.orders.length, 1);
  assert.deepEqual(r.orders[0], M.order(m, M.route(m, m.start, m.goal)));
  for (let i = 0; i < m.n; i++) { assert(M.route(m, m.start, i)); assert.equal(M.idx(m, M.pos(m, i)), i);
    for (const e of M.exits(m, i)) assert.equal(M.step(m, e.to, e.axis, -e.dir), i); }
}
// 2. the exact random-walk mean matches the tree formula and a simulation
{ const m = M.make({ dims: [2,2,2,3], seed: 5 }), p = M.route(m, m.start, m.goal); let H = 0;
  for (let k = 0; k + 1 < p.length; k++) { const seen = new Set([p[k], p[k+1]]), st = [p[k]]; let size = 0;
    while (st.length) { const c = st.pop(); size++; for (const e of M.exits(m, c)) if (!seen.has(e.to)) { seen.add(e.to); st.push(e.to); } } H += 2 * (size - 1) + 1; }
  const r = M.rng(9); let tot = 0, T = 20000; for (let t = 0; t < T; t++) { let c = m.start; while (c !== m.goal) { const ex = M.exits(m, c); c = ex[Math.floor(r()*ex.length)].to; tot++; } }
  console.log('random walk mean: solved', M.wander(m).toFixed(3), 'tree formula', H, 'simulated', (tot/T).toFixed(1)); assert(Math.abs(M.wander(m) - H) < 1e-6); }
// 3. extra openings break uniqueness often
for (const extra of [1,2,4]) { let u = 0, lim = 0; for (let s = 1; s <= 300; s++) { const r = M.routes(M.make({ dims: [3,3,3,3], seed: s, extra })); u += r.complete && r.orders.length === 1; lim += !r.complete; } console.log('extra', extra, 'one order', u + '/300', 'cut off', lim); }
console.log('core ok');
