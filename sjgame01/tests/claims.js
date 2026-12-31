const M = require('../game/maze.js'), A = require('../game/algo.js'), assert = require('assert');
const L = (...a) => a.map(s => { const [w, o] = s.includes(':') ? s.split(':') : ['', s]; return { op: o, when: w }; });
// the levels exactly as the game has them
const src = require('fs').readFileSync(__dirname + '/../game/game.js', 'utf8'), LEVELS = eval(src.slice(src.indexOf('const LEVELS = ') + 15, src.indexOf('\n];', src.indexOf('const LEVELS = ')) + 2));
const each = (m, d, p) => m.starts.map((s, w) => A.chant(m, d, p, s, m.homes[w]));
LEVELS.forEach((l, i) => { if (!l.mode) return; const m = A.build(l), d = A.ring(m); assert(m.n <= 27);
  if (l.worlds) assert.equal(new Set(l.worlds.map((_, w) => m.open.slice(w * 36, w * 36 + 36).join(''))).size, 3, 'three different mazes');
  if (l.mode === 'sync') { const r = A.sync(m); assert.equal(r.ways, 1); console.log('level', i + 1, 'orders', r.steps); return; }
  const ans = l.answer.map(([op, when]) => ({ op, when })), tr = m.starts.map((s, w) => { const t = []; const n = A.chant(m, d, ans, s, m.homes[w], t); assert(n > 0 && n <= (l.dawn ?? 1e9)); return [n, t.length, M.route(m, s, m.homes[w]).length - 1, t.map(c => c - s).join('')]; });
  assert.equal(new Set(tr.map(t => t[3])).size, 3, 'three different walks'); const r = A.search(m, l); assert(r.hits.some(h => JSON.stringify(h) === JSON.stringify(ans)));
  console.log('level', i + 1, 'rounds', tr.map(t => t[0]).join(), 'rooms walked vs shortest', tr.map(t => t[1] + '/' + t[2]).join(' '), 'chants', r.hits.length + '/' + r.total, 'walks', r.routes.length, 'kinds', [...new Set(r.hits.map(h => h.map(x => x.when + x.op).sort().join(' ')))].join(' | ')); 
  if (d.length === 4) console.log('   right hand', each(m, d, L('go', 'ok:back', 'turn')).join(), ' left hand', each(m, d, L('go', 'hit:back', 'turn')).join()); });
// "from the way you came, try each direction in turn" reaches every room of a loop-free maze in 2, 3 and 4 dimensions
let n = 0; for (const dims of [[4,4,1,1],[3,3,3,1],[3,3,2,2],[2,2,2,3]]) for (let s = 1; s <= 150; s++) { const m = M.make({ dims, seed: s }), d = A.ring(m); for (let h = 1; h < m.n; h += 5) { assert(A.chant(m, d, L('go', 'ok:back', 'turn'), 0, h) > 0); n++; if (d.length === 4) { assert(A.chant(m, d, L('go', 'hit:back', 'turn'), 0, h) > 0); n++; } } }
// chalk reaches every room of any connected maze, loops or not
let c = 0; for (const dims of [[3,3,1,1],[3,3,2,1],[2,2,2,2]]) for (let s = 1; s <= 40; s++) { const m = M.make({ dims, seed: s, extra: s % 9 }), d = A.ring(m); for (let h = 1; h < m.n; h += 3) { assert(A.chant(m, d, L('read', 'turn', 'draw', 'go'), 0, h) > 0); c++; } }
console.log('wall-following runs ok', n, 'chalk runs ok', c);
