// 先在 Node 里把一关解好，变成一串动作（走一步、推、倒流、换圈），给点画面的测试照着做
const Logic = require('../game/logic.js'), Levels = require('../game/levels.js');
module.exports = i => {
  const L = Levels.all[i]; let s = Logic.fresh(L); if (L.before) s.p = [4, 2]; const r = Logic.solve(L, s), out = [];
  const route = (s, to) => { const from = new Map([[s.p + '', null]]), line = [s.p]; for (const p of line) { if (Logic.same(p, to)) { const w = []; for (let k = p + ''; from.get(k); k = from.get(k).k) w.unshift(from.get(k).d); return w; } for (const d of [-1, 1]) { const e = Logic.step(L, { ...s, p }, d); if (e.did === 'walk' && !from.has(e.s.p + '')) { from.set(e.s.p + '', { k: p + '', d }); line.push(e.s.p); } } } };
  const go = (s, n) => { // 从 s 出发照 path[n] 之后的名字做；几个站位都行的话，挑后面走得通的、路最短的
    if (n === r.path.length) { const w = Logic.reach(L, s).has(L.goal + '') && route(s, L.goal); return w ? w.map(d => ({ k: 'walk', d })) : null; }
    const [k, i, d] = r.path[n].split(' '), c = [];
    for (const p of Logic.reach(L, s).values()) { const q = { ...s, p }, e = k === 'push' ? Logic.step(L, q, +d) : k === 'back' ? Logic.back(L, q, +i) : Logic.swap(L, q, +i); if (e.s && (k !== 'push' || (e.did === 'push' && e.i === +i)) && (k !== 'back' || !!e.man === (d === 'ride'))) c.push([route(s, p), e.s, k === 'push' ? { k: 'push', d: +d } : k === 'back' ? { k: 'back', i: +i } : { k: 'ring', r: +i }]); }
    for (const [w, t, a] of c.sort((a, b) => a[0].length - b[0].length)) { const rest = go(t, n + 1); if (rest) return [...w.map(d => ({ k: 'walk', d })), a, ...rest]; } return null;
  };
  return go(s, 0);
};
if (require.main === module) for (const i of [0, 1, 2]) { const t = Date.now(), a = module.exports(i); console.log(i + 1, a.length, a.map(x => x.k === 'walk' ? (x.d > 0 ? '→' : '←') : x.k === 'push' ? (x.d > 0 ? '推→' : '←推') : x.k === 'back' ? '倒' + x.i : '圈' + x.r).join(' '), Date.now() - t + 'ms'); }
