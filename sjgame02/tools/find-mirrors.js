// One set of mirrors that has to work in two greenhouses at once.
const L = require('../game/logic.js'); let s = +process.argv[2] || 5; const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, R = n => Math.floor(rnd() * n);
const W = 6, Hh = 5, M = 8, res = [], t0 = Date.now();
const sets = Array.from({ length: 1 << M }, (_, i) => [...Array(M)].map((_, k) => i >> k & 1 ? '/' : '\\').join(''));
while (Date.now() - t0 < 20000) {
  // settle the answer first: draw both beams, put the flower where they meet, then set pots off the beams
  const cells = []; for (let x = 0; x < W; x++) for (let y = 0; y < Hh; y++) cells.push([x, y]); cells.sort(() => rnd() - .5);
  const cols = [0, 1, 2, 3, 4, 5].sort(() => rnd() - .5).slice(0, 4), rows = [0, 1, 2, 3, 4].sort(() => rnd() - .5).slice(0, 3); cells.sort((a, b) => (cols.includes(b[0]) && rows.includes(b[1])) - (cols.includes(a[0]) && rows.includes(a[1]))); // on a loose lattice, so that beams meet several mirrors
  const mirrors = cells.splice(0, M), key = sets[R(sets.length)], moon = [[R(W), -1, 0, 1], rnd() < .5 ? [-1, R(Hh), 1, 0] : [W, R(Hh), -1, 0]];
  const free = { w: W, h: Hh, mirrors, flower: [-9, -9], pots: [[], []], moon }, p = [0, 1].map(h => L.shine(free, h, key).path), at = (q, c) => q.findIndex(t => t[0] === c[0] && t[1] === c[1]);
  const spot = cells.filter(c => at(p[0], c) > 3 && at(p[1], c) > 3); if (!spot.length) continue;
  const flower = spot[R(spot.length)], cut = p.map(q => q.slice(0, at(q, flower) + 1)), rest = h => cells.filter(c => at(cut[h], c) < 0 && c !== flower).sort(() => rnd() - .5).slice(0, 2);
  const g = { w: W, h: Hh, mirrors, flower, pots: [rest(0), rest(1)], moon };
  const hit = [0, 1].map(h => sets.filter(m => L.shine(g, h, m).hit)); if (hit[0].length < 3 || hit[1].length < 3) continue;
  const many = [0, 1].map(h => new Set(hit[h].map(m => L.shine(g, h, m).path.join(";"))).size); if (many[0] < 2 || many[1] < 2) continue;
  const both = hit[0].filter(m => hit[1].includes(m)); if (!both.length || new Set(both.map(m => [0, 1].map(h => L.shine(g, h, m).path.join(';')).join('|'))).size !== 1) continue;
  const on = [0, 1].map(h => { const p = L.shine(g, h, both[0]).path; return [new Set(mirrors.map((q, k) => p.some(c => c[0] === q[0] && c[1] === q[1]) ? k : -1).filter(k => k >= 0)), p.length]; });
  const shared = [...on[0][0]].filter(k => on[1][0].has(k)).length, used = new Set([...on[0][0], ...on[1][0]]).size; if (used < M - 2 || shared < 2) continue;
  const routes = h => new Set(hit[h].map(m => L.shine(g, h, m).path.join(';'))).size;
  res.push([shared * 3 + Math.min(on[0][1], on[1][1]) + routes(0) * 2 + routes(1) * 2 + used * 2, shared, used, both.length, hit.map(h => h.length).join(), routes(0), routes(1), on.map(o => o[1]).join(), both[0], JSON.stringify(g)]);
}
res.sort((a, b) => b[0] - a[0]); console.log(res.length); res.slice(0, 3).forEach(r => console.log(r.join(' | ')));
