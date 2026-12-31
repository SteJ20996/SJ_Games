const M = require('../game/maze.js'), A = require('../game/algo.js'), which = process.argv[2], T0 = Date.now(), end = () => Date.now() - T0 > 40000;
const r = M.rng(+process.argv[3] || 1), R = n => 1 + Math.floor(r() * n), show = p => p.map(l => (l.when ? l.when + ':' : '') + l.op).join(' ');
const D = [3, 3, 1, 3], fam = (L, m) => A.search(m, L);
if (which === 'sync') { const got = []; while (!end()) { const L = { dims: D, worlds: [0, 0, 0].map(() => ({ seed: R(99999), extra: R(2) - 1 })) }, m = A.build(L), s = A.sync(m); if (s && s.ways === 1) got.push([s.steps, s.states, L.worlds, s.path.join('')]); }
  got.sort((a, b) => b[0] - a[0]); console.log('sync unique', got.length); const by = {}; got.forEach(g => by[g[0]] = (by[g[0]] || 0) + 1); console.log(by); got.slice(0, 3).concat(got.filter(g => g[0] === 14).slice(0, 2)).forEach(g => console.log(JSON.stringify(g))); }
const hunt = (mk, note) => { let n = 0, got = []; while (!end()) { const L = mk(), m = A.build(L), res = fam(L, m); n++; if (res.hits.length) got.push([res.routes.length, res.hits.length, L, res.routes.map(q => show(q[0])).slice(0, 4), m.starts.map((s, w) => A.chant(m, A.ring(m), res.hits[0], s, m.homes[w]))]); }
  if (which === 'k5') got = got.filter(g => Math.max(...g[4]) <= 80 && Math.min(...g[4]) >= 25);
  got.sort((a, b) => a[0] - b[0] || a[1] - b[1] || b[4].reduce((x, y) => x + y) - a[4].reduce((x, y) => x + y)); const c = {}; got.forEach(g => c[g[0]] = (c[g[0]] || 0) + 1); console.log('routes->maps', JSON.stringify(c)); console.log(note, 'tried', n, 'solvable', got.length, 'total chants', A.lines(mk()).length ** mk().slots); got.slice(0, 5).forEach(g => console.log(JSON.stringify(g))); };
const three = extra => [0, 0, 0].map((_, i) => ({ seed: R(99999), extra: extra[i] }));
if (which === 'k2') hunt(() => ({ dims: D, worlds: three([R(2) - 1, 0, 0]), ops: ['go', 'turn', 'back'], slots: 2 }), 'level 8');
if (which === 'k3') hunt(() => ({ dims: D, worlds: three([1, 0, 0]), ops: ['go', 'turn', 'back'], slots: 3 }), 'level 9');
if (which === 'k5') hunt(() => ({ dims: D, seed: R(99999), extra: 0, ops: ['go', 'turn'], slots: 5 }), 'level 10');
if (which === 'k4') hunt(() => ({ dims: D, worlds: three([1 + R(3), 1 + R(3), 1 + R(3)]), homes: [0, 0, 0].map(() => r() < .6 ? 4 : 1 + R(7)), ops: ['go', 'turn', 'read', 'draw'], slots: 4 }), 'level 11');
