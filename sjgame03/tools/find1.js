// 第一关：断桥。只有倒流。node tools/find1.js 种子 秒数
const Logic = require('../game/logic.js'), show = require('./show.js'); let seed = +process.argv[2] || 1; const secs = +process.argv[3] || 40;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, pick = a => a[Math.floor(rnd() * a.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const W = 14, H = 9, best = [], t0 = Date.now(); let n = 0;
while (Date.now() - t0 < secs * 1000) {
  n++; const h = Array(W).fill(5); for (let x = 3; x < 11; x++) h[x] = pick([0, 0, 1, 1, 2, 2, 3]); h[6] = 4; if (rnd() < .5) h[pick([5, 7])] = pick([0, 1]);
  const now = []; for (let y = 0; y < H; y++) now.push(h.map(v => y < v ? '#' : '.').join(''));
  const a = Math.max(h[3], h[4]), c = Math.max(h[8], h[9], h[10]); if (a > 2 || c > 3) continue;
  const th = [{ kind: 'slab', w: 2, at: [3, a], was: [[3, 4]] }, { kind: 'slab', w: 1, at: [6, 4] }, { kind: 'slab', w: 3, at: [8, c], was: [[8, 4]] }], top = x => x === 3 || x === 4 ? a + 1 : x === 6 ? 5 : x > 7 && x < 11 ? c + 1 : h[x];
  const used = new Set([3]); for (let k = int(1, 2); k--;) { const x = pick([0, 1, 2, 4, 5, 7, 8, 9, 10]); if (used.has(x)) continue; used.add(x); th.push({ kind: 'stone', at: [x, top(x)] }); }
  const L = { w: W, h: H, now, past: now, rings: [], things: th, start: [3, a + 1], goal: [12, 5] }; if (th.length < 4) continue;
  const r = Logic.solve(L, undefined, { cap: 2500 }); if (r.steps < 5 || r.ways > 1) continue;
  const backs = r.path.filter(p => p.startsWith('back')).length, score = r.steps + backs * 1.2 + Math.log2(r.nodes) * .4 - (th.length - 4); best.push({ score, r, L }); best.sort((p, q) => q.score - p.score); best.length = Math.min(best.length, 6);
}
console.log(n, 'tried'); for (const b of best) console.log('\n' + b.score.toFixed(1), b.r.steps, 'steps', b.r.nodes, 'nodes', b.r.path.join(', ') + '\n' + show(b.L) + '\n' + JSON.stringify(b.L.things.slice(3)));
