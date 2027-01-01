/* 万屋归一 · the state of one game, and everything that may change it. No drawing.
   State is plain JSON. Every action returns a list of events for the page to play out in order. */
const Engine = (() => {
  const L = typeof Logic !== 'undefined' ? Logic : require('./logic.js'), T = typeof Story !== 'undefined' ? Story : require('./story.js');
  const id = L.id;

  const MIRRORS = { w: 6, h: 5, mirrors: [[1, 2], [3, 3], [3, 2], [2, 2], [5, 3], [1, 0], [1, 3], [2, 3]], flower: [3, 0], pots: [[[1, 1], [2, 4]], [[4, 3], [1, 4]]], moon: [[2, -1, 0, 1], [6, 2, -1, 0]], first: '////\\\\//' };
  const FACES = [11 * 60 + 35, 11 * 60 + 55, 10 * 60 + 40, 11 * 60 + 15], GAP = [20, 35];
  const SKY = { n: 8, stars: [[0, 3], [2, 5], [3, 0], [5, 1], [6, 3], [1, 6], [6, 6], [4, 3], [7, 0]], comet: [[1, 1], [2, 1], [3, 2], [4, 4]], next: [5, 7], found: [{ turn: 0, flip: 0 }, { turn: 1, flip: 1 }, { turn: 2, flip: 0 }, { turn: 3, flip: 1 }] };
  const CREW = {
    sync: { starts: ['O0', 'U1', 'C2', 'H3'].map(id), homes: ['O0', 'O1', 'O2', 'O3'].map(id) },
    lamps: { starts: ['O0', 'O1', 'O2', 'O3'].map(id), homes: ['U0', 'T1', 'G2', 'D3'].map(id), slots: 3, ops: ['go', 'turn', 'back'] },
    home: { starts: ['U0', 'T1', 'G2', 'D3'].map(id), homes: ['H0', 'H1', 'H2', 'H3'].map(id), slots: 4, ops: ['go', 'turn', 'read', 'draw'] },
  };
  const WORD = { go: 'c1', turn: 'c2', read: 'c3', draw: 'c4' };
  const PASS = { hatch: '9862', safe: '629', case: FACES[3] };

  const fresh = () => ({ v: 1, at: id('H0'), flags: {}, items: [], notes: [...T.INTRO_NOTES], pins: [], rooms: { [id('H0')]: 1 }, seen: {}, mirrors: MIRRORS.first, plates: SKY.found.map(p => ({ ...p })), crew: [...CREW.sync.starts], orders: 0, prog: { lamps: [], home: [] }, hints: {}, stats: { steps: 0, sips: 0, wrong: 0, hints: 0, ms: 0 }, ending: null });
  const load = raw => { // refuse anything that is not one of our saves
    const s = typeof raw === 'string' ? JSON.parse(raw) : raw; if (!s || s.v !== 1 || !(s.at >= 0 && s.at < 36) || !Array.isArray(s.items) || !Array.isArray(s.notes)) return null;
    const f = fresh(), o = { ...f, ...s, stats: { ...f.stats, ...s.stats }, prog: { ...f.prog, ...s.prog } }; o.notes = o.notes.filter(n => T.DOCS[n]); o.pins = (o.pins || []).filter(n => T.DOCS[n]).slice(0, 3); o.items = o.items.filter(n => T.ITEMS[n]); return o;
  };

  const ctx = (S, out) => {
    const c = {
      say: (text, who = '') => out.push({ t: 'say', text, who }),
      note: n => { const first = !S.notes.includes(n); if (first) S.notes.push(n); out.push({ t: 'note', id: n, first }); },
      give: i => { if (!S.items.includes(i)) { S.items.push(i); out.push({ t: 'give', id: i }); } },
      take: i => { S.items = S.items.filter(k => k !== i); out.push({ t: 'take', id: i }); },
      set: f => { if (!S.flags[f]) { S.flags[f] = 1; out.push({ t: 'flag', id: f }); } },
      open: (p, o = {}) => out.push({ t: 'open', id: p, ...o }),
      cut: k => { out.push({ t: 'cut', id: k }); after(S, c, k); },
      on: f => !!S.flags[f], has: i => S.items.includes(i), read: n => S.notes.includes(n),
    };
    return c;
  };
  /* what a scene leaves behind */
  const after = (S, c, k) => {
    if (k === 'song') { c.set('song'); c.set('cellar2'); c.give('plate2'); c.note('plate2'); }
    if (k === 'lost') { c.set('metlost'); c.note('c4'); }
  };

  const spots = S => T.THINGS.filter(([r, , , , , when]) => id(r) === S.at && (!when || when(S))).map(([, sid, name, p]) => ({ id: sid, name, p, seen: !!S.seen[sid] }));
  function look(S, sid) {
    const out = [], th = T.THINGS.find(t => t[1] === sid); if (!th || id(th[0]) !== S.at || (th[5] && !th[5](S))) return out;
    S.seen[sid] = 1; th[4](ctx(S, out)); return out;
  }
  const arrive = (S, out) => {
    const k = L.name(S.at), c = ctx(S, out); if (S.rooms[S.at]) return; S.rooms[S.at] = 1;
    const a = T.ARRIVE[k]; if (Array.isArray(a)) { c.say(a[1]); c.note(a[0]); } else if (a) c.say(a);
  };
  function move(S, to) {
    const out = [], c = ctx(S, out), x = L.exits(S.flags, S.at).find(e => e.to === to); if (!x) return out;
    if (!x.open) { if (x.e.lock === 'thaw') c.set('frozen'); if (x.e.lock !== 'merge') c.say(T.BLOCKED[x.e.lock] || '过不去。'); out.push({ t: 'bump', to }); return out; }
    const from = S.at; S.at = to; S.stats[x.axis === 'w' ? 'sips' : 'steps']++;
    out.push({ t: 'move', from, to, axis: x.axis, dir: x.dir });
    arrive(S, out);
    if (S.items.includes('lamp')) { const d = L.douse(to); if (d) { c.say(T.DOUSED[d]); out.push({ t: 'douse', why: d }); c.say(T.DOUSED_TAIL); S.at = id('S3'); out.push({ t: 'jump', to: S.at }); } }
    return out;
  }
  /* open rooms in the same house, nearest way: lets a click on a far room walk there */
  function walk(S, to) {
    if (L.pos(to).w !== L.pos(S.at).w) return null; const prev = new Map([[S.at, -1]]);
    for (const c of prev.keys()) for (const e of L.exits(S.flags, c)) if (e.open && e.axis !== 'w' && !prev.has(e.to)) prev.set(e.to, c);
    if (!prev.has(to)) return null; const p = []; for (let c = to; c !== S.at; c = prev.get(c)) p.unshift(c); return p;
  }

  const NEED = { hatch: s => ['letter', 'tally1', 'tally2', 'notebook'].every(n => s.notes.includes(n)), safe: s => ['safe', 'shelf0', 'shelf1', 'shelf2'].every(n => s.notes.includes(n)), case: s => s.notes.includes('clock') && [0, 1, 2, 3].every(w => s.flags['clock' + w]) };
  const NOTYET = { hatch: '你还没数齐。离家的夜数，不止一个人在数。', safe: '三座屋子的书架，你还没看全。', case: '四口钟，你还没看全，也不知道哪一口是准的。' };
  const beams = S => [0, 1].map(h => L.shine(MIRRORS, h, S.mirrors));
  const aligned = S => S.plates.every((p, i) => i === 0 || settled(i, p));
  /* a plate is right when its stars fall on the first plate's stars */
  const starKey = a => a.map(p => p.join()).sort().join(';');
  const plateStars = (i, p) => SKY.stars.map(s => L.turnPlate(s, SKY.n, p)), plateComet = (i, p) => L.turnPlate(SKY.comet[i], SKY.n, p);
  const settled = (i, p) => starKey(plateStars(i, p)) === starKey(SKY.stars);

  function answer(S, k, v) {
    const out = [], c = ctx(S, out), ok = () => out.push({ t: 'right', id: k }), no = text => { S.stats.wrong++; out.push({ t: 'wrong', id: k }); c.say(text || '不对。'); };
    if (NEED[k] && !NEED[k](S)) { c.say(NOTYET[k]); return out; }
    if (k === 'hatch') { if (v === PASS.hatch) { c.set('hatch'); ok(); c.say('九千八百六十二夜。三个人接着数的。\n暗门弹开，底下飘上来一点酒味。'); } else no(v === '9885' ? '那是今夜。锁问的是它该回来的那一夜。' : '不对。'); }
    if (k === 'sip') { if (!S.notes.includes('c1')) { c.note('c1'); } c.set('jar'); ok(); out.push({ t: 'cut', id: 'firstsip' }); out.push(...move(S, id('C1'))); }
    if (k === 'mirrors') { S.mirrors = v; if (beams(S).every(b => b.hit)) { c.set('bloom'); ok(); c.say('两边的月光一起落在花上。它开了，二十七年来头一回。\n香气漫开的地方，墙像纸一样透出光来。在名屋的温室，可以喝第二口了。'); } }
    if (k === 'safe') { if (v === PASS.safe) { c.set('safe'); ok(); c.give('darkkey'); c.say('画框后的保险箱开了。里面只有一把钥匙，红漆磨光了。'); } else no(); }
    if (k === 'case') { if (v === PASS.case) { ok(); c.give('plate1'); c.note('plate1'); c.say('展柜咔嗒一声开了。烧掉的那座屋子，钟是准的。\n名屋的一夜。'); } else no(); }
    if (k === 'plates') {
      if (!aligned(S)) no('星星还没有对齐。'); else if (v.join() === SKY.next.join()) { c.set('orbit'); ok(); c.cut('orbit'); } else no('不对。再看看它一周比一周快多少。');
    }
    return out;
  }
  const table = S => L.table(S.flags);
  function order(S, d) { // one word, four people
    const out = [], c = ctx(S, out), from = [...S.crew]; S.crew = L.together(table(S), S.crew, d); S.orders++; out.push({ t: 'crew', from, to: [...S.crew], d });
    if (S.crew.join() === CREW.sync.homes.join()) { c.set('dome'); c.set('merge'); out.push({ t: 'right', id: 'sync' }); c.cut('merge'); }
    return out;
  }
  const words = S => CREW.home.ops.filter(o => S.notes.includes(WORD[o]));
  const rounds = (S, k, prog) => CREW[k].starts.map((s, w) => L.chant(table(S), prog, s, CREW[k].homes[w]));
  function sing(S, k, prog) { // the page shows the walking; this says how it ends
    const out = [], c = ctx(S, out), r = rounds(S, k, prog); S.prog[k] = prog;
    if (prog.length && r.every(n => n > 0)) { c.set(k); out.push({ t: 'right', id: k }); } else { S.stats.wrong++; out.push({ t: 'wrong', id: k }); }
    return out;
  }
  const finish = (S, e) => { S.ending = e; return [{ t: 'ending', id: e }]; };
  const quests = S => T.QUESTS.filter(q => q.when(S));
  const mirrorAnswer = () => { const n = MIRRORS.mirrors.length; for (let i = 0; i < 1 << n; i++) { const m = [...Array(n)].map((_, k) => i >> k & 1 ? '/' : '\\').join(''); if ([0, 1].every(h => L.shine(MIRRORS, h, m).hit)) return m; } };
  function hint(q, n) {
    if (q.hints[n]) return q.hints[n];
    if (q.id === 'bloom') return '从一号镜到八号镜，依次摆成：' + [...mirrorAnswer()].map(x => x === '/' ? '╱' : '╲').join('　');
    if (q.id === 'plates') return '12.15 那张：翻面，再转到星星重合。12.22 那张：转半圈。12.29 那张：翻面，再转。四个光点每周往下落 0、1、2 格，下一次落 3 格：从左数第 6 列，最底下一行。';
    if (q.id === 'dome') return '从一开始依次喊：' + L.sync(L.table({ ...ALLOPEN, merge: 0 }), CREW.sync.starts, CREW.sync.homes).path.map(d => '右上左下'[d]).join('、') + '。喊乱了就先点「重来」。';
  }
  const ALLOPEN = Object.fromEntries(L.WAYS.filter(e => e.lock).map(e => [e.lock, 1]));

  return { MIRRORS, FACES, GAP, SKY, CREW, WORD, PASS, NEED, ALLOPEN, fresh, load, spots, look, move, walk, answer, beams, aligned, settled, plateStars, plateComet, order, words, rounds, sing, finish, quests, hint, table, mirrorAnswer };
})();
if (typeof module !== 'undefined') module.exports = Engine;
