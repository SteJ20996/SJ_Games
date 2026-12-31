/* Drunk Mathematician: the "strong drink" levels, no drawing.
   Several copies of you, one per world, all obey the same orders.
   sync: you give the orders one at a time and everyone must stand at home at the same moment.
   code: you write a short chant; everyone repeats it from the top until they reach home. */
const Algo = (() => {
  const M = typeof Maze !== 'undefined' ? Maze : require('./maze.js');
  const CONDS = ['', 'hit', 'ok']; // always / only if the last 走 hit a wall / only if it got through

  /* worlds built separately and stacked along w, with no way between them */
  function stack({ dims, worlds }) {
    const m = M.make({ dims, seed: 1 }), size = dims[0] * dims[1] * dims[2];
    m.open.fill(0);
    worlds.forEach((o, w) => { const one = M.make({ dims: [dims[0], dims[1], dims[2], 1], ...o }); m.open.set(one.open, w * size * 4); });
    return m;
  }
  function build(L) {
    const m = L.worlds ? stack(L) : M.make(L), [X, Y, Z, W] = m.dims, size = X * Y * Z;
    m.starts = Array.from({ length: W }, (_, w) => w * size);
    m.homes = m.starts.map((s, w) => L.worlds ? s + (L.homes ? L.homes[w] : size - 1) : size - 1);
    return m;
  }
  /* the order in which 转 turns the arrow: all the + directions, then all the -; so "opposite" is half way round */
  const ring = m => { const a = [0, 1, 2, 3].filter(k => m.dims[k] > 1 && (k < 3 || m.open.some((v, i) => v && i % 4 === 3))); return [...a.map(k => [k, 1]), ...a.map(k => [k, -1])]; };

  /* ---- one order for everyone ---- */
  function sync(m, limit = 1e6) {
    const n = m.n, dirs = ring(m), key = c => c.reduce((s, v) => s * n + v, 0), end = key(m.homes), dist = new Map([[key(m.starts), 0]]), ways = new Map([[key(m.starts), 1]]), from = new Map();
    let layer = [m.starts], d = 0;
    while (layer.length && !dist.has(end) && dist.size < limit) {
      const next = []; d++;
      for (const c of layer) for (let k = 0; k < dirs.length; k++) {
        const t = move(m, c, dirs[k]), kt = key(t), kc = key(c);
        if (!dist.has(kt)) { dist.set(kt, d); ways.set(kt, 0); from.set(kt, [c, k]); next.push(t); }
        if (dist.get(kt) === d) ways.set(kt, ways.get(kt) + ways.get(kc));
      }
      layer = next;
    }
    if (!dist.has(end)) return null;
    const path = []; for (let c = m.homes; key(c) !== key(m.starts);) { const [p, k] = from.get(key(c)); path.unshift(k); c = p; }
    return { steps: d, ways: ways.get(end), path, states: dist.size };
  }
  const move = (m, crew, [a, dir]) => crew.map(c => { const t = M.step(m, c, a, dir); return t < 0 ? c : t; });

  /* ---- the chant ---- */
  const walker = at => ({ at, head: 0, last: '', floor: {}, home: false });
  /* one line for one walker; true when the line was carried out */
  function act(m, dirs, p, line, home) {
    if (p.home || (line.when && line.when !== p.last)) return false;
    const n = dirs.length;
    if (line.op === 'go') { const t = M.step(m, p.at, ...dirs[p.head]); p.last = t < 0 ? 'hit' : 'ok'; if (t >= 0) p.at = t; if (p.at === home) p.home = true; }
    else if (line.op === 'turn') p.head = (p.head + 1) % n;
    else if (line.op === 'back') p.head = (p.head + n / 2) % n;
    else if (line.op === 'read') p.head = p.floor[p.at] ?? 0;
    else if (line.op === 'draw') p.floor[p.at] = p.head;
    return true;
  }
  /* run it for one walker: rounds needed, or -1 when it repeats itself for ever */
  function chant(m, dirs, prog, start, home, trace) {
    const p = walker(start), seen = new Set(), marks = prog.some(l => l.op === 'draw');
    for (let round = 1; round < 5000; round++) {
      const k = marks ? [p.at, p.head, p.last, JSON.stringify(p.floor)].join() : p.at * 64 + p.head * 4 + (p.last === 'hit' ? 1 : p.last === 'ok' ? 2 : 0);
      if (seen.has(k)) return -1;
      seen.add(k);
      for (const line of prog) { const was = p.at; act(m, dirs, p, line, home); if (trace && p.at !== was) trace.push(p.at); if (p.home) return round; }
    }
    return -2; // gave up counting; does not happen on the levels here
  }
  const lines = L => L.ops.flatMap(op => CONDS.map(when => ({ op, when })));
  /* every chant of exactly L.slots lines; `tick` lets a page breathe */
  function* all(m, L) {
    const dirs = ring(m), set = lines(L), K = L.slots, total = set.length ** K, hits = [], routes = new Map();
    // the hardest walkers first would be faster, but any order gives the same answer
    for (let i = 0; i < total; i++) {
      const prog = []; for (let k = 0, r = i; k < K; k++, r = Math.floor(r / set.length)) prog.push(set[r % set.length]);
      if (prog.some(l => l.op === 'go') && m.starts.every((s, w) => { const n = chant(m, dirs, prog, s, m.homes[w]); return n > 0 && n <= (L.dawn ?? Infinity); })) {
        hits.push(prog); const t = []; m.starts.forEach((s, w) => { t.push('|'); chant(m, dirs, prog, s, m.homes[w], t); });
        const key = t.join(); if (!routes.has(key)) routes.set(key, []); routes.get(key).push(prog);
      }
      if (i % 400 === 399) yield { done: i + 1, total };
    }
    return { total, hits, routes: [...routes.values()] };
  }
  const search = (m, L) => { const it = all(m, L); let r; do r = it.next(); while (!r.done); return r.value; };
  return { CONDS, build, ring, sync, move, walker, act, chant, lines, all, search };
})();
if (typeof module !== 'undefined') module.exports = Algo;
