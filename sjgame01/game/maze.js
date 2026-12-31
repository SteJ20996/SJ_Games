/* Drunk Mathematician: the maze itself, no drawing.
   A cell is a point (x, y, z, w) on a 4D grid; w is how drunk you are.
   open[i * 4 + a] === 1 means there is a passage from cell i to its +1 neighbour on axis a. */
const Maze = (() => {
  const rng = seed => { // mulberry32
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const strides = d => [1, d[0], d[0] * d[1], d[0] * d[1] * d[2]];
  const pos = (m, i) => m.dims.map((n, a) => Math.floor(i / m.str[a]) % n);
  const idx = (m, p) => p.reduce((s, v, a) => s + v * m.str[a], 0);

  /* neighbour on the grid, walls ignored; -1 outside */
  const beside = (m, i, a, dir) => {
    const v = Math.floor(i / m.str[a]) % m.dims[a] + dir;
    return v < 0 || v >= m.dims[a] ? -1 : i + dir * m.str[a];
  };
  /* neighbour through an open passage; -1 when there is a wall */
  const step = (m, i, a, dir) => {
    const j = beside(m, i, a, dir);
    return j >= 0 && m.open[(dir > 0 ? i : j) * 4 + a] ? j : -1;
  };
  const exits = (m, i) => {
    const out = [];
    for (let a = 0; a < 4; a++) for (const dir of [-1, 1]) {
      const to = step(m, i, a, dir);
      if (to >= 0) out.push({ to, axis: a, dir });
    }
    return out;
  };

  /* A spanning tree (no loops), then `extra` more walls knocked out. */
  function make({ dims, seed = 1, extra = 0, branch = 0.25 }) {
    const n = dims.reduce((p, v) => p * v, 1), r = rng(seed);
    const m = { dims: dims.slice(), str: strides(dims), n, seed, extra, open: new Uint8Array(n * 4) };
    const seen = new Uint8Array(n), live = [Math.floor(r() * n)];
    seen[live[0]] = 1;
    const cut = (i, j, a) => { m.open[Math.min(i, j) * 4 + a] = 1; };
    while (live.length) {
      const k = r() < branch ? Math.floor(r() * live.length) : live.length - 1, i = live[k], opts = [];
      for (let a = 0; a < 4; a++) for (const dir of [-1, 1]) {
        const j = beside(m, i, a, dir);
        if (j >= 0 && !seen[j]) opts.push([j, a]);
      }
      if (!opts.length) { live.splice(k, 1); continue; }
      const [j, a] = opts[Math.floor(r() * opts.length)];
      cut(i, j, a); seen[j] = 1; live.push(j);
    }
    const walls = [];
    for (let i = 0; i < n; i++) for (let a = 0; a < 4; a++) {
      const j = beside(m, i, a, 1);
      if (j >= 0 && !m.open[i * 4 + a]) walls.push([i, j, a]);
    }
    for (let k = 0; k < extra && walls.length; k++) cut(...walls.splice(Math.floor(r() * walls.length), 1)[0]);
    m.start = 0;
    m.goal = idx(m, [dims[0] - 1, dims[1] - 1, dims[2] - 1, 0]);
    return m;
  }

  /* shortest route, as a list of cells */
  function route(m, from, to, sameWorld = false) {
    const prev = new Int32Array(m.n).fill(-2), q = [from];
    prev[from] = -1;
    for (let h = 0; h < q.length; h++) {
      if (q[h] === to) break;
      for (const e of exits(m, q[h])) if (prev[e.to] === -2 && !(sameWorld && e.axis === 3)) { prev[e.to] = q[h]; q.push(e.to); }
    }
    if (prev[to] === -2) return null;
    const out = [];
    for (let c = to; c !== -1; c = prev[c]) out.push(c);
    return out.reverse();
  }
  const world = (m, i) => Math.floor(i / m.str[3]);
  const order = (m, cells) => cells.map(c => world(m, c)).filter((w, i, all) => !i || w !== all[i - 1]);

  /* every route that never revisits a room, up to a work limit */
  function routes(m, limit = 400000) {
    const on = new Uint8Array(m.n), path = [m.start], its = [exits(m, m.start)], orders = new Map();
    let count = 0, work = 0;
    on[m.start] = 1;
    while (its.length) {
      if (++work > limit) return { count, orders: [...orders.values()], complete: false };
      const e = its[its.length - 1].pop();
      if (!e) { its.pop(); on[path.pop()] = 0; continue; }
      if (on[e.to]) continue;
      if (e.to === m.goal) {
        count++;
        const o = order(m, path.concat(e.to));
        orders.set(o.join(), o);
        continue;
      }
      on[e.to] = 1; path.push(e.to); its.push(exits(m, e.to));
    }
    return { count, orders: [...orders.values()], complete: true };
  }

  /* mean number of steps a purely random walk needs from start to goal (exact: linear system) */
  function wander(m) {
    const n = m.n, A = [];
    for (let i = 0; i < n; i++) {
      const row = new Float64Array(n + 1);
      row[i] = 1;
      if (i !== m.goal) {
        const ex = exits(m, i);
        for (const e of ex) if (e.to !== m.goal) row[e.to] -= 1 / ex.length;
        row[n] = 1;
      }
      A.push(row);
    }
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]];
      for (let r = 0; r < n; r++) {
        const f = r === c ? 0 : A[r][c] / A[c][c];
        if (f) for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k];
      }
    }
    return A[m.start][n] / A[m.start][m.start];
  }

  function check(m) {
    let links = 0;
    for (const v of m.open) links += v;
    const r = routes(m), best = route(m, m.start, m.goal);
    return { rooms: m.n, links, loops: links - m.n + 1, ...r, best, needsSwitch: !route(m, m.start, m.goal, true), wander: wander(m) };
  }
  return { rng, make, pos, idx, beside, step, exits, route, routes, order, world, wander, check };
})();
if (typeof module !== 'undefined') module.exports = Maze;
