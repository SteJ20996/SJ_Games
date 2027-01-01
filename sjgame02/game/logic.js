/* 万屋归一 · rules without any drawing.
   A room is x + 3 * floor + 9 * world: 酒窖C 水道U 暗房D / 书房S 门厅H 温室G / 阁楼A 天文台O 露台T. */
const Logic = (() => {
  const KEY = 'CUDSHGAOT';
  const id = s => KEY.indexOf(s[0]) + 9 * +s[1], name = c => KEY[c % 9] + Math.floor(c / 9);
  const pos = c => ({ x: c % 3, z: Math.floor(c % 9 / 3), w: Math.floor(c / 9) });

  /* Every way through. `lock` is the flag that opens it; `side` means it only opens from that room. */
  const WAYS = [
    // 空屋
    ['S0', 'H0'], ['H0', 'G0'], ['S0', 'C0', 'hatch'], ['C0', 'U0'], ['G0', 'D0', 'darkdoor'], ['H0', 'O0', 'thaw'], ['O0', 'T0'],
    ['A0', 'S0', 'ladder', 'A0'],
    // 名屋
    ['C1', 'S1'], ['S1', 'H1'], ['S1', 'A1'], ['H1', 'G1'], ['H1', 'O1'], ['O1', 'A1'], ['O1', 'T1'], ['U1', 'D1'], ['D1', 'G1', 'bolt', 'D1'],
    // 暖屋
    ['S2', 'H2'], ['H2', 'G2'], ['S2', 'A2'], ['S2', 'C2', 'cellar2'], ['H2', 'O2'], ['O2', 'T2'], ['G2', 'T2'],
    // 断屋
    ['C3', 'U3'], ['S3', 'H3'], ['H3', 'G3'], ['G3', 'D3'], ['G3', 'T3'], ['H3', 'O3'], ['A3', 'O3'],
    // 屋子合拢以后，墙松了，多出三扇门
    ['A0', 'O0', 'merge'], ['C1', 'U1', 'merge'], ['G1', 'T1', 'merge'],
    // 薄处：喝一口往下醉，醒一醒往回走
    ['C0', 'C1', 'jar'], ['A0', 'A1', 'jar'], ['G1', 'G2', 'bloom'], ['A1', 'A2', 'song'], ['U1', 'U2', 'jar'], ['D1', 'D2', 'jar'],
    ['C2', 'C3', 'jar'], ['U2', 'U3', 'jar'], ['D2', 'D3', 'jar'],
  ].map(([a, b, lock, side]) => ({ a: id(a), b: id(b), lock, side: side ? id(side) : undefined, thin: a[0] === b[0] }));

  const open = (flags, e) => !e.lock || !!flags[e.lock];
  /* ways out of a room: [{to, axis: 'x'|'z'|'w', dir, e, open}] */
  const exits = (flags, c) => WAYS.filter(e => e.a === c || e.b === c).map(e => {
    const to = e.a === c ? e.b : e.a, p = pos(c), q = pos(to), axis = p.w !== q.w ? 'w' : p.z !== q.z ? 'z' : 'x';
    return { to, axis, dir: q[axis] - p[axis], e, open: open(flags, e) };
  });
  const reach = (flags, from) => { const seen = new Set([from]); for (const c of seen) for (const x of exits(flags, c)) if (x.open && !seen.has(x.to)) seen.add(x.to); return seen; };

  /* ---- 火种 ---- */
  const WIND = ['T1', 'T2', 'T3', 'O3', 'A3', 'T0'].map(id), WET = ['U1', 'U2', 'U3'].map(id), ALARM = ['C1', 'S1', 'H1', 'O1'].map(id);
  const douse = c => WIND.includes(c) ? 'wind' : WET.includes(c) ? 'wet' : ALARM.includes(c) ? 'alarm' : '';

  /* ---- 一面镜子照两座屋子 ----
     Same mirrors in both houses; the moon comes in from a different side and the pots stand elsewhere. */
  const shine = (g, h, set) => { // set: string of / and \ per mirror
    let [x, y, dx, dy] = g.moon[h]; const path = [[x, y]], seen = new Set();
    for (;;) {
      x += dx; y += dy; path.push([x, y]);
      if (x < 0 || y < 0 || x >= g.w || y >= g.h) return { path, hit: false, end: 'out' };
      if (g.pots[h].some(p => p[0] === x && p[1] === y)) return { path, hit: false, end: 'pot' };
      if (x === g.flower[0] && y === g.flower[1]) return { path, hit: true, end: 'flower' };
      const m = g.mirrors.findIndex(p => p[0] === x && p[1] === y);
      if (m >= 0) [dx, dy] = set[m] === '/' ? [-dy, -dx] : [dy, dx]; // y grows downwards
      const k = [x, y, dx, dy].join(); if (seen.has(k)) return { path, hit: false, end: 'loop' }; seen.add(k);
    }
  };

  /* ---- 四个我 ---- */
  const DIRS = [['x', 1], ['z', 1], ['x', -1], ['z', -1]]; // 右 上 左 下: this is also the order in which 转 turns
  const step = (flags, c, d) => { const [axis, dir] = DIRS[d], x = exits(flags, c).find(t => t.open && t.axis === axis && t.dir === dir); return x ? x.to : -1; };
  const table = flags => Array.from({ length: 36 }, (_, c) => DIRS.map((_, d) => step(flags, c, d)));
  const together = (T, crew, d) => crew.map(c => T[c][d] < 0 ? c : T[c][d]);
  function sync(T, starts, homes) {
    const key = c => c.reduce((s, v) => s * 36 + v, 0), end = key(homes), dist = new Map([[key(starts), 0]]), ways = new Map([[key(starts), 1]]), from = new Map();
    let layer = [starts], d = 0;
    while (layer.length && !dist.has(end)) {
      const next = []; d++;
      for (const c of layer) for (let k = 0; k < 4; k++) {
        const t = together(T, c, k), kt = key(t), kc = key(c);
        if (!dist.has(kt)) { dist.set(kt, d); ways.set(kt, 0); from.set(kt, [c, k]); next.push(t); }
        if (dist.get(kt) === d) ways.set(kt, ways.get(kt) + ways.get(kc));
      }
      layer = next;
    }
    if (!dist.has(end)) return null;
    const path = []; for (let c = homes; key(c) !== key(starts);) { const [p, k] = from.get(key(c)); path.unshift(k); c = p; }
    return { steps: d, ways: ways.get(end), path, states: dist.size };
  }
  const walker = at => ({ at, head: 0, last: '', floor: {}, home: false });
  /* one line of the chant for one walker; true when it was carried out */
  function act(T, p, line, home) {
    if (p.home || (line.when && line.when !== p.last)) return false;
    if (line.op === 'go') { const t = T[p.at][p.head]; p.last = t < 0 ? 'hit' : 'ok'; if (t >= 0) p.at = t; if (p.at === home) p.home = true; }
    else if (line.op === 'turn') p.head = (p.head + 1) % 4;
    else if (line.op === 'back') p.head = (p.head + 2) % 4;
    else if (line.op === 'read') p.head = p.floor[p.at] ?? 0;
    else if (line.op === 'draw') p.floor[p.at] = p.head;
    return true;
  }
  /* rounds until home, or -1 when it goes round for ever */
  function chant(T, prog, start, home, trace) {
    const p = walker(start), seen = new Set(), marks = prog.some(l => l.op === 'draw');
    for (let round = 1; round < 3000; round++) {
      const k = marks ? [p.at, p.head, p.last, ...Object.entries(p.floor).flat()].join() : p.at * 64 + p.head * 4 + (p.last === 'hit' ? 1 : p.last === 'ok' ? 2 : 0);
      if (seen.has(k)) return -1;
      seen.add(k);
      for (const line of prog) { const was = p.at; act(T, p, line, home); if (trace && p.at !== was) trace.push(p.at); if (p.home) return round; }
    }
    return -2;
  }
  const CONDS = ['', 'hit', 'ok'];
  function search(T, { slots, ops, starts, homes, dawn = Infinity }, cap = Infinity) {
    const set = ops.flatMap(op => CONDS.map(when => ({ op, when }))), total = set.length ** slots, hits = [], routes = new Map();
    for (let i = 0; i < total; i++) {
      const prog = []; for (let k = 0, r = i; k < slots; k++, r = Math.floor(r / set.length)) prog.push(set[r % set.length]);
      if (!prog.some(l => l.op === 'go') || !starts.every((s, w) => { const n = chant(T, prog, s, homes[w]); return n > 0 && n <= dawn; })) continue;
      const t = []; starts.forEach((s, w) => { t.push('|'); chant(T, prog, s, homes[w], t); });
      hits.push(prog); const k = t.join(); routes.set(k, [...(routes.get(k) || []), prog]);
      if (hits.length > cap) break;
    }
    return { total, hits, routes: [...routes.values()] };
  }

  /* ---- 四口钟 ---- every (true time, who is right/fast/slow/stopped) that fits the four faces */
  function clocks(faces, fast, slow) {
    const out = [], idx = [0, 1, 2, 3];
    for (const r of idx) for (const f of idx) for (const s of idx) if (new Set([r, f, s]).size === 3 && faces[f] - faces[r] === fast && faces[r] - faces[s] === slow) out.push({ time: faces[r], right: r, fast: f, slow: s, stopped: 6 - r - f - s });
    return out;
  }

  /* ---- 四张底片 ---- turn: 0-3 quarter turns clockwise, then flip left-right */
  const turnPlate = ([x, y], n, { turn, flip }) => { for (let i = 0; i < turn; i++) [x, y] = [n - 1 - y, x]; return flip ? [n - 1 - x, y] : [x, y]; };

  return { KEY, id, name, pos, WAYS, open, exits, reach, douse, WIND, WET, ALARM, shine, DIRS, step, table, together, sync, walker, act, chant, CONDS, search, clocks, turnPlate };
})();
if (typeof module !== 'undefined') module.exports = Logic;
