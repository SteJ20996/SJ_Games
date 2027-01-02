/* 规则。不碰画面，浏览器和 Node 都能用。
   世界是侧面看的格子，x 向右，y 向上。有两层：0 是现在，1 是从前。
   东西（thing）：stone 是推得动的石头，slab 是推不动的石板。每样东西都记得自己走过的路（was）。
   三种动作：走（推得动就推，推不动就爬一格）、倒流（一样东西退回它上一步，站在上面的跟着走）、
   互换（把一个圈里的现在和从前对调；圈只有一个，要先还再借）。 */
const Logic = (() => {
  const LOST = -9, R = 1;                                   // LOST：掉进深渊，看不见了，但还记得路。圈是 3×3
  const copy = s => ({ p: [...s.p], ring: s.ring, t: s.t.map(o => ({ ...o, was: o.was })) });
  const fresh = L => ({ p: [...L.start], ring: -1, t: L.things.map(o => ({ x: o.at[0], y: o.at[1], w: o.w || 1, k: o.kind, l: o.layer || 0, h: o.hung ? 1 : 0, was: o.was || [] })) });
  const inRing = (L, r, x, y) => r >= 0 && Math.abs(x - L.rings[r][0]) <= R && Math.abs(y - L.rings[r][1]) <= R;
  const rock = (L, s, l, x, y) => {                         // 岩石。圈里的岩石来自另一层
    if (x < 0 || x >= L.w) return true; if (y < 0 || y >= L.h) return false;
    return (inRing(L, s.ring, x, y) ? !l : !!l) ? L.past[y][x] === '#' : L.now[y][x] === '#';
  };
  const at = (s, l, x, y) => s.t.findIndex(o => o.l === l && o.y === y && x >= o.x && x < o.x + o.w);
  const free = (L, s, l, x, y) => !rock(L, s, l, x, y) && at(s, l, x, y) < 0;
  const held = (L, s, o, l = o.l) => { for (let i = 0; i < o.w; i++) if (!free(L, s, l, o.x + i, o.y - 1)) return true; return false; };
  const on = (s, o) => s.t.filter(q => q !== o && q.l === o.l && q.y === o.y + 1 && q.x < o.x + o.w && q.x + q.w > o.x);
  const rides = (s, o) => o.l === 0 && s.p[1] === o.y + 1 && s.p[0] >= o.x && s.p[0] < o.x + o.w;
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];

  /* 让没东西撑着的掉下去。会砸到人就不行 */
  function drop(L, s, l, mark) {
    for (let again = true; again;) {
      again = false;
      for (const o of [...s.t].sort((a, b) => a.y - b.y)) {
        if (o.l !== l || o.h || o.y === LOST || held(L, s, o)) continue;
        const from = [o.x, o.y];
        while (o.y >= 0 && !held(L, s, o)) { o.y--; if (l === 0 && s.p[1] === o.y && s.p[0] >= o.x && s.p[0] < o.x + o.w) return false; }
        if (o.y < 0) o.y = LOST; if (mark !== o) o.was = [...o.was, from]; again = true;
      }
    }
    return true;
  }
  const land = (L, s) => { while (s.p[1] >= 0 && free(L, s, 0, s.p[0], s.p[1] - 1)) s.p[1]--; return s.p[1] >= 0; };

  /* 走一步。回传 {s, did: 'walk'|'push', i}，不行就回传 {no: 原因} */
  function step(L, s0, d) {
    const s = copy(s0), [x, y] = s.p, nx = x + d, i = at(s, 0, nx, y);
    if (i >= 0) {
      const o = s.t[i];
      if (o.k === 'stone' && o.x === nx && !on(s, o).length && free(L, s, 0, nx + d, y)) {
        o.was = [...o.was, [o.x, o.y]]; o.x += d; o.h = 0; s.p[0] = nx;
        if (!drop(L, s, 0, o) || !land(L, s)) return { no: 'deep' };
        return { s, did: 'push', i };
      }
    }
    if (free(L, s, 0, nx, y)) { s.p[0] = nx; return land(L, s) ? { s, did: 'walk' } : { no: 'deep' }; }
    if (free(L, s, 0, nx, y + 1) && free(L, s, 0, x, y + 1)) { s.p = [nx, y + 1]; return { s, did: 'walk' }; }
    return { no: i >= 0 ? 'stuck' : 'wall' };
  }

  /* 倒流：第 i 样东西退回上一步 */
  function back(L, s0, i) {
    const s = copy(s0), o = s.t[i]; if (!o || o.l !== 0 || !o.was.length) return { no: 'still' };
    const to = o.was[o.was.length - 1], dx = to[0] - o.x, dy = to[1] - o.y, gang = [o]; let man = false;
    if (o.y !== LOST) for (let k = 0; k < gang.length; k++) { if (rides(s, gang[k])) man = true; for (const q of on(s, gang[k])) if (!gang.includes(q)) gang.push(q); }
    const clear = (x, y) => { if (rock(L, s, 0, x, y)) return false; const j = at(s, 0, x, y); return j < 0 || gang.includes(s.t[j]); };
    for (const q of gang) for (let c = 0; c < q.w; c++) { const X = (q === o ? to[0] : q.x + dx) + c, Y = q === o ? to[1] : q.y + dy; if (!clear(X, Y) || (!man && s.p[0] === X && s.p[1] === Y)) return { no: 'blocked' }; }
    if (man && !clear(s.p[0] + dx, s.p[1] + dy)) return { no: 'blocked' };
    for (const q of gang) { if (q === o) { q.x = to[0]; q.y = to[1]; } else { q.x += dx; q.y += dy; } } if (man) { s.p[0] += dx; s.p[1] += dy; }
    o.was = o.was.slice(0, -1); o.h = held(L, s, o) ? 0 : 1;
    return { s, did: 'back', i, man, gang: gang.map(q => s.t.indexOf(q)) };
  }

  /* 互换：第 r 个圈。正借着的圈再点一次就是还回去 */
  function swap(L, s0, r) {
    const s = copy(s0); if (s.ring >= 0 && s.ring !== r) return { no: 'one' };
    if (L.near && L.near[r] && !L.near[r].some(q => same(q, s.p))) return { no: 'far' };      // 有的圈要走到近处才看得见
    if (inRing(L, r, ...s.p)) return { no: 'inside' };
    for (const o of s.t) { let n = 0; for (let c = 0; c < o.w; c++) n += inRing(L, r, o.x + c, o.y); if (n && n < o.w) return { no: 'half' }; if (n) o.l = 1 - o.l; }
    s.ring = s.ring === r ? -1 : r;
    if (!drop(L, s, 0) || !drop(L, s, 1)) return { no: 'hit' }; if (!land(L, s)) return { no: 'deep' };
    return { s, did: s.ring < 0 ? 'give' : 'take', r };
  }

  const body = (s, mem = true) => s.ring + '|' + s.t.map(o => o.x + ',' + o.y + ',' + o.l + o.h + (mem ? o.was.join(';') : '')).join('|');
  const key = s => s.p + '|' + body(s);
  /* 站在这里，只走路不动东西，能到哪些格 */
  function reach(L, s, from = [s.p]) {
    const seen = new Map(from.map(p => [p + '', p])), q = [...seen.values()];
    for (const p of q) for (const d of [-1, 1]) { const n = step(L, { ...s, p }, d); if (n.did === 'walk' && !seen.has(n.s.p + '')) { seen.set(n.s.p + '', n.s.p); q.push(n.s.p); } }
    return seen;
  }
  /* 从一个局面出发，所有「动到东西」的动作。走路不算步数 */
  function deeds(L, s, P, can) {
    const out = new Map(), add = (name, n) => { const k = name + '>' + body(n); if (!out.has(k)) out.set(k, { name, s: n, from: [] }); out.get(k).from.push(n.p); };
    for (const p of P.values()) {
      const q = { ...s, p };
      for (const d of [-1, 1]) { const n = step(L, q, d); if (n.did === 'push') add('push ' + n.i + ' ' + d, n.s); }
      if (can.back !== false) s.t.forEach((o, i) => { const n = back(L, q, i); if (n.s) add('back ' + i + (n.man ? ' ride' : ''), n.s); });
      if (can.ring !== false) (L.rings || []).forEach((_, r) => { const n = swap(L, q, r); if (n.s) add('ring ' + r, n.s); });
    }
    return out.values();
  }
  /* 宽度优先：最少几个动作走到终点，最短的走法有几种。can 可以关掉一种能力，cap 是最多看几个局面 */
  function solve(L, s0 = fresh(L), { can = {}, cap = 40000, depth = 40 } = {}) {
    const mem = can.back !== false, node = (s, from) => { const P = reach(L, s, from); return { s, P, k: body(s, mem) + '#' + [...P.keys()].sort().join(' '), ways: 1, by: null }; };
    const won = n => n.P.has(L.goal + '') && (!L.end || L.end(n.s)), a = node(s0, [s0.p]), seen = new Map([[a.k, 0]]); let line = [a], n = 1;
    for (let d = 0; line.length && d <= depth; d++) {
      const hit = line.filter(won); if (hit.length) { const path = []; for (let q = hit[0]; q.by; q = q.by.from) path.unshift(q.by.name); return { steps: d, ways: hit.reduce((t, q) => t + q.ways, 0), path, nodes: n, wide: line.length }; }
      const next = new Map();
      for (const q of line) for (const e of deeds(L, q.s, q.P, can)) {
        const m = node(e.s, e.from); if (seen.has(m.k)) { if (next.has(m.k)) next.get(m.k).ways += q.ways; continue; }
        m.ways = q.ways; m.by = { from: q, name: e.name }; seen.set(m.k, d + 1); next.set(m.k, m); if (++n > cap) return { steps: -1, over: true, nodes: n };
      }
      line = [...next.values()];
    }
    return { steps: -1, nodes: n };
  }
  return { LOST, copy, fresh, inRing, rock, at, free, held, on, rides, same, step, back, swap, body, key, reach, deeds, solve };
})();
if (typeof module !== 'undefined') module.exports = Logic;
