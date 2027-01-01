// Where the four of you should stand for 同进同退, 两句口诀 and the last chant.
const L = require('../game/logic.js'), { id, name: nm } = L;
const flags = Object.fromEntries(L.WAYS.filter(e => e.lock).map(e => [e.lock, 1])), T = L.table(flags), H = w => 4 + 9 * w;
const flat = c => { const s = new Set([c]); for (const k of s) for (const t of T[k]) if (t >= 0) s.add(t); return [...s]; };
const rooms = [0, 1, 2, 3].map(w => flat(H(w)));
const progs = (slots, ops) => { const set = ops.flatMap(op => L.CONDS.map(when => ({ op, when }))), n = set.length ** slots, out = []; for (let i = 0; i < n; i++) { const p = []; for (let k = 0, r = i; k < slots; k++, r = Math.floor(r / set.length)) p.push(set[r % set.length]); if (p.some(l => l.op === 'go')) out.push(p); } return out; };
const say = p => p.map(l => ({ '': '', hit: '撞才', ok: '通才' })[l.when] + ({ go: '走', turn: '转', back: '反', read: '看', draw: '画' })[l.op]).join('，');
const mode = process.argv[2];
if (mode === 'sync') {
  const goal = [0, 1, 2, 3].map(w => 7 + 9 * w), res = [];
  for (const a of rooms[0]) for (const b of rooms[1]) for (const c of rooms[2]) for (const d of rooms[3]) { const s = [a, b, c, d]; const r = L.sync(T, s, goal); if (r && r.ways <= 2) res.push([r.steps, r.ways, r.states, s.map(nm).join(' '), r.path.map(k => '右上左下'[k]).join('')]); }
  res.sort((p, q) => q[0] - p[0]); console.log(res.length); res.slice(0, 14).forEach(r => console.log(r.join(' | ')));
}
if (mode === 'two') { // two lines, each walker to a room of its own
  const P = progs(2, ['go', 'turn', 'back']), want = P.findIndex(p => say(p) === '走，撞才转'), res = [];
  const ok = [0, 1, 2, 3].map(w => rooms[w].flatMap(s => rooms[w].filter(t => t !== s).map(t => ({ s, t, r: P.map(p => L.chant(T, p, s, t)) }))).filter(o => o.r[want] > 0));
  const rnd = k => Math.floor(Math.random() * k);
  for (let i = 0; i < 400000; i++) { const q = ok.map(l => l[rnd(l.length)]), good = P.filter((_, k) => q.every(o => o.r[k] > 0)).length; if (good <= 3) { const len = q.map(o => { const t = []; L.chant(T, P[want], o.s, o.t, t); return t.length; }); res.push([good, -Math.min(...len), q.map(o => nm(o.s) + '>' + nm(o.t)).join(' '), len.join(), P.filter((_, k) => q.every(o => o.r[k] > 0)).map(say).join(' / ')]); } }
  res.sort((a, b) => a[0] - b[0] || a[1] - b[1]); console.log(ok.map(l => l.length).join(), res.length); const seen = new Set(); res.filter(r => !seen.has(r[2]) && seen.add(r[2])).slice(0, 12).forEach(r => console.log(r.join(' | ')));
}
if (mode === 'last') {
  const ops = ['go', 'turn', 'back', 'read', 'draw'], P4 = progs(4, ops), P3 = progs(3, ops), rot = P4.findIndex(p => say(p) === '看，转，画，走');
  const run = P => [0, 1, 2, 3].map(w => rooms[w].filter(s => s !== H(w)).map(s => ({ s, r: Int16Array.from(P, p => L.chant(T, p, s, H(w))) })));
  const r4 = run(P4), r3 = run(P3), res = []; console.log('ready', P4.length, r4.map(l => l.map(o => nm(o.s) + ':' + o.r[rot]).join(' ')).join(' | '));
  for (let a = 0; a < r4[0].length; a++) for (let b = 0; b < r4[1].length; b++) for (let c = 0; c < r4[2].length; c++) for (let d = 0; d < r4[3].length; d++) {
    const q = [r4[0][a], r4[1][b], r4[2][c], r4[3][d]], q3 = [r3[0][a], r3[1][b], r3[2][c], r3[3][d]]; let n3 = 0, n4 = 0;
    for (let k = 0; k < P3.length; k++) if (q3[0].r[k] > 0 && q3[1].r[k] > 0 && q3[2].r[k] > 0 && q3[3].r[k] > 0) n3++;
    for (let k = 0; k < P4.length; k++) if (q[0].r[k] > 0 && q[1].r[k] > 0 && q[2].r[k] > 0 && q[3].r[k] > 0) n4++;
    res.push([n3, n4, q.map(o => nm(o.s)).join(' '), q.map(o => o.r[rot]).join()]);
  }
  res.sort((a, b) => a[0] - b[0] || a[1] - b[1]); res.slice(0, 12).forEach(r => console.log(r.join(' | ')));
}
if (mode === 'merge') { // which extra doors make hugging the wall fail, so only chalk works
  const ops = ['go', 'turn', 'read', 'draw'], P = [...progs(2, ops), ...progs(3, ops), ...progs(4, ['go', 'turn'])], P4 = progs(4, ops), rotor = [{ op: 'read', when: '' }, { op: 'turn', when: '' }, { op: 'draw', when: '' }, { op: 'go', when: '' }];
  const all = []; for (let r = 0; r < 9; r++) { if (r % 3 < 2) all.push([r, r + 1, 0]); if (r < 6) all.push([r, r + 3, 1]); }
  const opts = [0, 1, 2, 3].map(w => { const miss = all.filter(([a, , d]) => T[a + 9 * w][d] < 0), out = [];
    for (let m = 0; m < 1 << miss.length; m++) { const add = miss.filter((_, k) => m >> k & 1); if (add.length > 3) continue; const U = T.map(r => r.slice()); add.forEach(([a, b, d]) => { U[a + 9 * w][d] = b + 9 * w; U[b + 9 * w][d + 2] = a + 9 * w; });
      for (let s = 0; s < 9; s++) { if (s === 4) continue; const r = L.chant(U, rotor, s + 9 * w, H(w)); if (r < 9 || r > 45) continue; const bits = P.map(p => L.chant(U, p, s + 9 * w, H(w)) > 0); out.push({ w, add, s: s + 9 * w, r, U, bits, n: bits.filter(Boolean).length }); } }
    return out.sort((a, b) => a.n - b.n || a.add.length - b.add.length).slice(0, 260); });
  console.log(opts.map(o => o.length + ':' + o[0].n).join(' ')); const res = [], rnd = k => Math.floor(Math.random() ** 1.6 * k), t0 = Date.now();
  while (Date.now() - t0 < 20000) { const q = opts.map(l => l[rnd(l.length)]); let n = 0; for (let k = 0; k < P.length && n < 1; k++) if (q.every(o => o.bits[k])) n++; if (!n) res.push(q); }
  const cost = q => q.reduce((s, o) => s + o.add.length, 0); res.sort((a, b) => cost(a) - cost(b)); console.log('clean', res.length);
  const fine = []; const pool = res.slice(0, 6000); for (const q of Array.from({ length: 60 }, () => pool[rnd(pool.length)])) { let hits = P4.filter(p => q.every(o => L.chant(o.U, p, o.s, H(o.w)) > 0)); const ways = new Set(hits.map(p => q.map(o => { const t = []; L.chant(o.U, p, o.s, H(o.w), t); return t.join(); }).join('|'))).size; fine.push([ways, hits.length, cost(q), q.map(o => nm(o.s) + (o.add.length ? '+' + o.add.map(([a, b]) => nm(a)[0] + nm(b)[0]).join('+') : '') + ':' + o.r).join(' '), [...new Set(hits.map(say))].slice(0, 5).join(' / ')]); }
  fine.sort((a, b) => a[0] - b[0] || a[2] - b[2]); fine.slice(0, 10).forEach(r => console.log(r.join(' | ')));
}
