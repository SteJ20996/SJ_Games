/* 万屋归一 · the page: plays out what the engine says, draws the controls, keeps the save. */
(() => {
  const { el, icon, btn, SIPC } = Puzzles, $ = s => document.querySelector(s), body = document.body, T = Story, L = Logic;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, KEY = 'wanwu.save', FORK = 'wanwu.fork', ENDS = 'wanwu.ends', MUTE = 'wanwu.mute';
  const disk = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private window: the game still runs, it only cannot remember */ } } };
  let S = Engine.fresh(), busy = 0, mode = 'title', turned = false, sayDone = null, sayLast = true, pending = null, sheetDone = null, sheetKeys = null, back = null, filmNext = null, runId = 0, since = Date.now(), fast = 0;
  const wait = ms => new Promise(r => setTimeout(r, ms * (Scene.pace === 0 ? 0 : 1))), fx = k => Sound.fx(k), fxOf = k => () => fx(k), world = () => L.pos(S.at).w;
  const save = () => { S.stats.ms += Math.min(120000, Date.now() - since); since = Date.now(); disk.set(KEY, JSON.stringify(S)); };
  const setMode = m => { mode = m; body.dataset.mode = m; $('#top').hidden = m === 'title' || m === 'end'; $('#dock').hidden = m === 'title' || m === 'end'; layout(); };
  const layout = () => { const small = innerWidth < 760, g = $('#gang'); Scene.frame(mode === 'house' ? { t: small ? 62 : 50, b: small ? 150 : 74, l: 0, r: 0 } : mode === 'gang' ? { t: small ? 84 : 92, b: g.hidden ? 0 : g.offsetHeight + 6, l: 0, r: 0 } : { t: 0, b: mode === 'title' && small ? innerHeight * .44 : 0, l: 0, r: 0 }); };
  const tint = w => { body.dataset.w = w; Sound.world(w); };

  /* ---- captions ---- */
  function say(text, who = '', last) {
    const b = $('#say'); b.hidden = false; b.classList.toggle('last', !!last); b.querySelector('.who').textContent = who; b.querySelector('.text').textContent = text; sayLast = !!last;
    if (last) { sayDone = null; return Promise.resolve(); } return new Promise(r => { sayDone = r; });
  }
  const hush = () => { $('#say').hidden = true; const d = sayDone; sayDone = null; d && d(); };
  let toastT; const toast = t => { const b = $('#toast'); b.textContent = t; b.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => b.classList.remove('on'), 2400); };

  /* ---- sheets ---- */
  function sheet(title, kids, { wide, keys } = {}) {
    if (sheetDone) { const d = sheetDone; sheetDone = null; d(); } else back = document.activeElement;
    const v = $('#veil'), s = $('#sheet'); $('#sheet-h').textContent = title; $('#body').replaceChildren(...kids.filter(Boolean)); s.classList.toggle('wide', !!wide); v.hidden = false; s.scrollTop = 0; sheetKeys = keys || null; s.focus({ preventScroll: true }); return new Promise(r => { sheetDone = r; });
  }
  const close = () => { if ($('#veil').hidden) return; $('#veil').hidden = true; sheetKeys = null; const d = sheetDone; sheetDone = null; if (back && back.isConnected) back.focus({ preventScroll: true }); d && d(); };
  const pinBtn = n => { const on = () => S.pins.includes(n), b = btn(on() ? '拿在手上' : '拿起来', () => { if (on()) S.pins = S.pins.filter(k => k !== n); else { if (S.pins.length >= 3) { toast('手上最多拿三张，先放下一张。'); return; } S.pins.push(n); } b.textContent = on() ? '拿在手上' : '拿起来'; b.setAttribute('aria-pressed', on()); fx('paper'); save(); }, 'pin', { 'aria-pressed': on(), 'aria-label': `${T.DOCS[n].title}：拿在手上，解谜时看得到` }); return b; };
  const doc = (n, lead) => { fx('paper'); return sheet(T.DOCS[n].title, [lead && el('p', { css: 'white-space:pre-line', text: lead }), Puzzles.paper(n), el('div', 'row', pinBtn(n), el('span', { class: 'small', text: '拿在手上的，解谜时会摆在旁边。' }))]); };

  const g = { get S() { return S; }, sheet: (...a) => sheet(...a), close, fx, save,
    answer(k, v, msg) { const out = Engine.answer(S, k, v), right = out.some(e => e.t === 'right'); save(); if (right) { fx(k === 'sip' ? 'tap' : 'right'); pending = out; if (k === 'mirrors') setTimeout(close, calm || Scene.pace === 0 ? 0 : 1500); else close(); } else if (out.length) { fx('wrong'); const s = out.find(e => e.t === 'say'); if (msg && s) msg.textContent = s.text; } return right; } };

  /* ---- film ---- */
  async function film(id, lines = T.CUTS[id], { black, each } = {}) {
    const f = $('#film'), p = f.querySelector('p'), was = mode; hush(); setMode('film'); f.classList.toggle('black', !!black); f.hidden = false; let skip = false; $('#skip').onclick = e => { e.stopPropagation(); skip = true; filmNext && filmNext(); };
    for (let i = 0; i < lines.length && !skip; i++) { const l = lines[i], [who, t] = Array.isArray(l) ? l : ['', l]; each && each(i); const q = el('p', {}, who && el('i', { text: who }), el('span', { text: t })); f.querySelector('p').replaceWith(q); if (/^叮/.test(t)) { Sound.hush(.9); fx('tune'); setTimeout(() => Sound.hush(0), 4200); } const t0 = Date.now(); do await new Promise(r => { filmNext = r; }); while (!skip && Date.now() - t0 < 250 && Scene.pace); }
    each && each(-1); filmNext = null; f.hidden = true; setMode(was === 'film' ? 'house' : was);
  }

  /* ---- playing out events ---- */
  const TELLS = new Set(['say', 'note', 'open', 'cut', 'move', 'jump']);
  async function play(ev) {
    busy++; chips();
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i], nx = ev[i + 1], more = ev.slice(i + 1).some(x => TELLS.has(x.t));
        if (e.t === 'say') { if (nx && nx.t === 'note' && !e.who) { await doc(nx.id, e.text); i++; } else await say(e.text, e.who, !more); if (more) hush(); }
        else if (e.t === 'note') { const s = nx && nx.t === 'say' && !nx.who && !T.DOCS[e.id].shelf; await doc(e.id, s ? nx.text : ''); if (s) i++; if (e.first && !T.DOCS[e.id].plate) toast('记进手记了'); }
        else if (e.t === 'give') { fx('give'); toast(`拿到：${T.ITEMS[e.id].name}`); Scene.sync(S); dock(); }
        else if (e.t === 'take') { Scene.sync(S); dock(); }
        else if (e.t === 'flag') { if (e.id === 'thaw') { fx('fire'); setTimeout(fxOf('rumble'), 1600); } if (e.id === 'darkdoor' || e.id === 'ladder' || e.id === 'bolt' || e.id === 'hatch' || e.id === 'cellar2') fx('door'); }
        else if (e.t === 'open') { if (e.id === 'sync') await gangSync(); else { await Puzzles.screens[e.id](g, e); if (pending) { const p = pending; pending = null; await play(p); } } }
        else if (e.t === 'cut') await film(e.id, undefined, { black: e.id === 'firstsip' });
        else if (e.t === 'move') await go(e);
        else if (e.t === 'jump') { tint(L.pos(e.to).w); await Scene.jump(e.to); }
        else if (e.t === 'douse') fx('douse');
        else if (e.t === 'bump') { const p = L.pos(S.at), q = L.pos(e.to), ax = p.w !== q.w ? 'w' : p.z !== q.z ? 'z' : 'x'; fx('bump'); Scene.nudge(ax, q[ax] - p[ax]); }
      }
    } finally { busy--; if (!busy) { Scene.sync(S); save(); } refresh(); }
  }
  async function go(e) {
    hush(); const w = L.pos(e.to).w; if (e.axis === 'w') { fx(e.dir > 0 ? 'sip' : 'wake'); setTimeout(() => tint(w), calm || !Scene.pace ? 0 : 620); } else fx(e.axis === 'z' ? 'ladder' : 'step');
    chips(); await Scene.walk(e.to, e.axis, e.dir); tint(w);
  }
  const act = async f => { if (busy || mode !== 'house') return; hush(); await play(f()); };
  const moveTo = to => act(() => Engine.move(S, to));
  async function wander(to) { const path = Engine.walk(S, to); if (!path || busy) return; for (const c of path) { const was = S.at; await act(() => Engine.move(S, c)); if (S.at !== c || S.at === was || !$('#say').hidden) break; } }

  /* ---- what stands in the room ---- */
  let marks = [];
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .75;
  function chips() {
    const box = $('#chips'), focus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : ''; marks = []; box.classList.toggle('off', busy > 0 || mode !== 'house'); if (mode !== 'house') return;
    const add = (k, cls, label, p, fn, ic, o = {}) => { const b = el('button', { type: 'button', class: 'chip ' + cls, 'data-k': k, on: { click: e => { e.stopPropagation(); fn(); } }, ...o }, el('b', {}, ic && icon(ic), label)); marks.push({ b, p, side: o.side || 0 }); };
    const things = turned ? [] : Engine.spots(S), ex = L.exits(S.flags, S.at), name = c => T.ROOMS[L.name(c)[0]];
    for (const t of things) add(t.id, t.seen ? 'seen' : '', t.name, t.p, () => act(() => Engine.look(S, t.id)));
    for (const x of ex) {
      const shut = !x.open; if (x.e.lock === 'merge' && shut) continue; const q = L.pos(x.to), cls = shut ? ' shut' : '';
      if (x.axis === 'w') { if (shut && x.e.lock === 'jar') continue; const t = x.dir > 0 ? `喝一口，去${T.WORLDS[q.w].house}` : `醒一醒，回${T.WORLDS[q.w].house}`; if (turned) add('w' + x.to, shut ? 'way shut' : 'sip', shut ? '薄墙' : t, [x.dir * 2.0, 1.1, .3], () => moveTo(x.to), shut ? 'lock' : x.dir > 0 ? 'glass' : 'wake', { side: x.dir, style: `--sipc:${SIPC[q.w]}` }); else if (shut) add('w' + x.to, 'way shut', '这面墙很薄', [1.5, .55, .95], () => moveTo(x.to), ''); continue; }
      if (turned && x.axis === 'x') continue; const p = x.axis === 'x' ? [x.dir * 2.0, 1.15, .3] : [-1.72, x.dir > 0 ? 2.5 : .5, .5]; if (shut && things.some(t => near(t.p, p))) continue;
      add('e' + x.to, 'way' + cls, name(x.to), p, () => moveTo(x.to), shut ? 'lock' : x.axis === 'x' ? (x.dir > 0 ? 'right' : 'left') : x.dir > 0 ? 'up' : 'down', { side: x.axis === 'x' ? x.dir : 0, 'aria-label': `${shut ? '（关着）' : ''}去${name(x.to)}` });
    }
    box.replaceChildren(...marks.map(m => m.b)); for (const m of marks) { m.w = m.b.offsetWidth; m.h = 44; } if (focus) { const m = marks.find(m => m.b.dataset.k === focus); m && m.b.focus({ preventScroll: true }); } seat();
  }
  function seat() { // keep the labels on their things, and off each other
    if (!marks.length || mode !== 'house') return; const top = $('#top').offsetHeight, W = innerWidth, low = innerHeight - $('#dock').offsetHeight - (innerWidth < 760 ? 4 : -40);
    if (!Scene.ok) { let y = top + 20; for (const m of marks) { m.b.style.transform = `translate(${W / 2 - m.w / 2}px,${y}px)`; y += 50; } return; }
    const r = marks.map(m => { const q = Scene.project(S.at, m.p) || { x: W / 2, y: 200 }; return { m, x: q.x, y: q.y, w: m.w, h: 38 }; });
    const face = Scene.project(S.at, [.3, 1.35, .95]), body2 = face && Scene.project(S.at, [.3, .9, .95]); if (face) r.push({ x: face.x, y: face.y, w: Math.abs(body2.y - face.y) * .95, h: Math.abs(body2.y - face.y) * 1.05, fix: 1 });
    for (let k = 0; k < 14; k++) for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i], b = r[j], ox = (a.w + b.w) / 2 - Math.abs(a.x - b.x), oy = (a.h + b.h) / 2 - Math.abs(a.y - b.y); if (ox > 0 && oy > 0) { const s = b.fix ? 2 : 1; if (oy <= ox * 1.4) { const d = (a.y <= b.y ? -1 : 1) * oy / 2; a.y += d * s; if (!b.fix) b.y -= d; } else { const d = (a.x <= b.x ? -1 : 1) * ox / 2; a.x += d * s; if (!b.fix) b.x -= d; } } for (const q of [a, b]) { if (q.fix) continue; q.x = Math.max(q.w / 2 + 4, Math.min(W - q.w / 2 - 4, q.x)); q.y = Math.max(top + 20, Math.min(low, q.y)); } }
    for (const q of r) if (q.m) q.m.b.style.transform = `translate(${(q.x - q.w / 2).toFixed(1)}px,${(q.y - 22).toFixed(1)}px)`;
  }

  /* ---- bars ---- */
  const wine = (w, on) => { const s = Puzzles.sv('svg', { viewBox: '0 0 17 24' }); s.append(Puzzles.sv('path', { d: 'M3 3h11c0 6-2 8.4-5.500 8.400S3 9 3 3z', fill: on ? SIPC[w] : 'none', stroke: on ? SIPC[w] : '#ffffff70', 'stroke-width': 1.3 }), Puzzles.sv('path', { d: 'M8.500 11.400v8M5 20h7', stroke: on ? SIPC[w] : '#ffffff70', 'stroke-width': 1.3, 'stroke-linecap': 'round' })); return s; };
  function bar() {
    const w = world(), all = mode === 'gang'; if (all) { $('#room').textContent = '四座屋子'; $('#house').textContent = ''; $('#glasses').hidden = true; } else $('#room').textContent = T.ROOMS[L.name(S.at)[0]]; if (!all) $('#house').textContent = S.flags.jar ? `${T.WORLDS[w].house}，${T.WORLDS[w].name}` : T.WORLDS[w].house; const gl = $('#glasses'); gl.hidden = all || !S.flags.jar; gl.setAttribute('aria-label', `醉度：${T.WORLDS[w].name}`); gl.replaceChildren(...[0, 1, 2, 3].map(k => wine(k, k === w)));
    const tool = (ic, label, fn, dot) => el('button', { type: 'button', 'aria-label': label, class: dot ? 'dot' : '', on: { click: fn } }, icon(ic), el('span', { text: label }));
    $('#tools').replaceChildren(tool('book', '手记', journal), tool('bulb', '提示', hints), tool(Sound.on ? 'sound' : 'mute', Sound.on ? '声音' : '静音', () => { Sound.mute(Sound.on); disk.set(MUTE, Sound.on ? null : '1'); bar(); }), tool('menu', '更多', menu));
  }
  function dock() {
    const qs = Engine.quests(S); $('#goals').replaceChildren(...qs.slice(0, 4).map(q => el('li', {}, el('button', { type: 'button', on: { click: hints }, text: q.goal }))));
    const IC = { crank: 'crank', darkkey: 'key', lamp: 'lamp' }; $('#bag').replaceChildren(...S.items.map(i => el('button', { type: 'button', class: i === 'lamp' ? 'lit' : IC[i] ? '' : 'neg', 'aria-label': T.ITEMS[i].name, on: { click: () => { const o = T.ITEMS[i]; if (busy) return; if (o.doc) play([{ t: 'note', id: o.doc }]); else { fx('tap'); say(`${o.name}。${o.note}`, '', true); } } } }, icon(IC[i] || 'plate'), el('span', {}, IC[i] ? T.ITEMS[i].name : [el('i', { text: '底片 ' }), T.ITEMS[i].name.replace('底片 ', '')]))));
    const ex = L.exits(S.flags, S.at).filter(x => x.axis === 'w' && x.open), up = ex.find(x => x.dir > 0), dn = ex.find(x => x.dir < 0), a = [];
    if (S.flags.jar) { a.push(el('button', { type: 'button', class: 'drink', disabled: !dn, style: dn ? `--to:${SIPC[L.pos(dn.to).w]}` : '', 'aria-label': dn ? `醒一醒，回${T.WORLDS[L.pos(dn.to).w].house}` : '醒一醒：这里的墙不够薄', on: { click: () => dn && moveTo(dn.to) } }, icon('wake'), '醒一醒'), el('button', { type: 'button', class: 'drink', disabled: !up, style: up ? `--to:${SIPC[L.pos(up.to).w]}` : '', 'aria-label': up ? `喝一口，去${T.WORLDS[L.pos(up.to).w].house}` : '喝一口：这里的墙不够薄', on: { click: () => up && moveTo(up.to) } }, icon('glass'), '喝一口'), el('button', { type: 'button', class: turned ? 'on' : '', 'aria-pressed': turned, 'aria-label': turned ? '转回来' : '转屋：把四座屋子的这一列摆在一起', on: { click: turn } }, icon('turn'), turned ? '转回来' : '转屋')); }
    if (S.flags.merge) a.push(el('button', { type: 'button', class: 'drink', style: '--to:#ffe7a6', on: { click: four } }, icon('four'), '四个我')); $('#acts').replaceChildren(...a);
  }
  function refresh() { if (mode === 'title' || mode === 'end') return; bar(); dock(); chips(); tags(); layout(); }
  async function turn() { if (busy || mode !== 'house') return; hush(); busy++; turned = !turned; fx('turn'); chips(); dock(); tags(); await Scene.turn(turned); busy--; refresh(); if (turned && !S.seen.turned) { S.seen.turned = 1; save(); say('左右这个方向转到了看不见的地方，醉度转了出来。四座屋子的同一列，现在并排站着。', '', true); } }

  /* ---- labels that float over the houses ---- */
  let flags = []; const AR = ['right', 'up', 'left', 'down'];
  const tag = (cls, c, p, ...kids) => { const b = el('div', { class: 'tag ' + cls }, kids); flags.push({ b, c, p, mid: cls.startsWith('name') }); return b; };
  function tags(crew) {
    flags = []; if (mode === 'house' && turned) { const { x } = L.pos(S.at); [0, 1, 2, 3].forEach(w => tag('name', x + 6 + 9 * w, [0, x === 2 ? 2.3 : x ? 4.9 : 3.8, 0], `${T.WORLDS[w].name}　${T.WORLDS[w].house}`)); }
    if (mode === 'gang' && crew) { const k = Engine.CREW[crew.stage]; k.homes.forEach((h, w) => { tag('name', 4 + 9 * w, [0, 7.9, 0], T.WORLDS[w].house); tag('goal' + (crew.at[w] === h ? ' done' : ''), h, [.3, 1.35, .9]); }); if (crew.walk) crew.walk.forEach((p, w) => { for (const c in p.floor) tag('chalk', +c, [-.9, .28, 1.5], icon(AR[p.floor[c]])); if (!p.home) tag('head', p.at, [.3, 2.75, .9], icon(AR[p.head])); }); }
    $('#tags').replaceChildren(...flags.map(f => f.b)); for (const f of flags) f.w = f.mid ? f.b.offsetWidth / 2 : 0; pinTags();
  }
  const pinTags = () => { for (const f of flags) { const q = Scene.project(f.c, f.p); if (!q) { f.b.hidden = true; continue; } const top = f.mid ? Math.max($('#top').offsetHeight + 2, q.y) : q.y; f.b.style.translate = `${(q.x - f.w).toFixed(1)}px ${top.toFixed(1)}px`; f.b.style.opacity = q.a > .6 ? 1 : 0; } };

  /* ---- the four of you ---- */
  const endGang = async () => { runId++; $('#gang').hidden = true; setMode('house'); tags(); await Scene.gang(false); refresh(); };
  const panel = (...kids) => { const p = $('#gang'); p.hidden = false; p.replaceChildren(...kids.filter(Boolean)); layout(); };
  let gangDone = null;
  async function enterGang(stage, crew) { if (turned) { turned = false; await Scene.turn(false); } hush(); setMode('gang'); bar(); chips(); await Promise.all([Scene.gang(true, crew), wait(300)]); tags({ stage, at: crew }); }
  async function gangSync() {
    if (!S.flags.metsync) { await enterGang('sync', S.crew); await film('sync'); S.flags.metsync = 1; }
    let past = [], lock = 0, done = null; const fin = new Promise(r => { done = r; }), tell = el('p', { class: 'tell', role: 'status' });
    const draw = () => { tell.textContent = `喊了 ${S.orders} 声。四个人要同时站在天文台。`; tags({ stage: 'sync', at: S.crew }); un.disabled = !past.length; };
    const call = async d => { if (lock || mode !== 'gang') return; lock = 1; past.push([...S.crew]); const ev = Engine.order(S, d), m = ev.find(e => e.t === 'crew'); fx(m.from.join() === m.to.join() ? 'bump' : 'step'); save(); await Promise.all(m.to.map((c, w) => Scene.crewStep(w, c, d, 380))); draw(); lock = 0; if (ev.some(e => e.t === 'right')) { gangKeys = null; fx('right'); await wait(500); done(ev); } };
    const undo = () => { if (lock || !past.length) return; S.crew = past.pop(); S.orders++; Scene.crewAt(S.crew); fx('tap'); save(); draw(); }, redo = () => { if (lock) return; past.push([...S.crew]); S.crew = [...Engine.CREW.sync.starts]; Scene.crewAt(S.crew); fx('tap'); save(); draw(); };
    const arrow = (d, t) => btn([icon(AR[d]), t], () => call(d)), un = btn([icon('undo'), '退一步'], undo), b = (...a) => { const [kids, fn, cls = 'btn'] = a; return el('button', { type: 'button', class: cls, on: { click: fn } }, kids); };
    gangKeys = e => { const d = { ArrowRight: 0, d: 0, ArrowUp: 1, w: 1, ArrowLeft: 2, a: 2, ArrowDown: 3, s: 3 }[e.key]; if (d !== undefined) { call(d); return true; } if (e.key === 'z' || e.key === 'Backspace') { undo(); return true; } if (e.key === 'Escape') { done(null); return true; } };
    await enterGang('sync', S.crew); const hd = ['左', '上', '下', '右'], dd = [2, 1, 3, 0]; un.replaceChildren(icon('undo'), '退一步');
    panel(el('h2', { text: '一个口令，四个人一起动' }), tell, el('div', 'pad', dd.map((d, i) => b([icon(AR[d]), hd[i]], () => call(d)))), el('div', 'pad', un, b([icon('reset'), '重来'], redo), b(['提示'], hints), b(['先离开'], () => done(null)))); draw();
    const ev = await fin; gangKeys = null; if (!ev) { await endGang(); return; }
    S.at = L.id('O0'); S.rooms[S.at] = 1; $('#gang').hidden = true; fx('rumble'); Sound.full(true); Scene.buildAll(); tags({ stage: 'sync', at: S.crew }); await film('merge'); save(); await chant('lamps');
  }
  let gangKeys = null;
  const four = async () => { if (busy) return; busy++; try { if (S.flags.lamps && !S.flags.offered) await afterLamps(); else await chant(S.flags.lamps ? 'home' : 'lamps'); } finally { busy--; refresh(); save(); } };

  const OPS = { go: ['走', '朝箭头走一间，有墙就撞'], turn: ['转', '箭头换下一个方向：右、上、左、下'], back: ['反', '箭头掉头'], read: ['看', '照地上的箭头站好'], draw: ['画', '把箭头画在地上'] }, WHEN = { '': '每次', hit: '撞墙才', ok: '走通才' };
  async function chant(stage) {
    const K = Engine.CREW[stage], ops = stage === 'home' ? Engine.words(S) : K.ops, prog = Array.from({ length: K.slots }, (_, i) => S.prog[stage][i] ? { ...S.prog[stage][i] } : { op: '', when: '' }); if (!S.prog[stage].length && stage === 'lamps') prog[0].op = 'go';
    await enterGang(stage, K.starts); Scene.relink(); let running = false, done; const fin = new Promise(r => { done = r; }), tell = el('p', { class: 'tell', role: 'status' }), walk0 = () => K.starts.map(L.walker);
    const intro = stage === 'lamps' ? '四个你念同一套口诀，从头念到尾，再从头念。走到自己那盏灯就停。' : '一块杯垫一句。四个你念同一套口诀，走回门厅。';
    const slots = el('div', 'slots' + (K.slots % 2 ? ' odd' : '')), say1 = t => { tell.textContent = t; }, b = (kids, fn, cls = 'btn', o = {}) => el('button', { type: 'button', class: cls, on: { click: fn }, ...o }, kids);
    const draw = () => { slots.replaceChildren(...prog.map((p, i) => el('div', { class: 'slot', 'data-i': i }, el('div', { class: 'ops', role: 'group', 'aria-label': `第 ${i + 1} 句` }, ops.map(o => b(OPS[o][0], () => { p.op = p.op === o ? '' : o; if (running) stop(); keep(); draw(); say1(p.op ? `${OPS[o][0]}：${OPS[o][1]}。` : intro); fx('tap'); }, '', { 'aria-pressed': p.op === o, title: OPS[o][1] }))), el('select', { 'aria-label': `第 ${i + 1} 句什么时候做`, on: { change: e => { p.when = e.target.value; if (running) stop(); keep(); } } }, Object.keys(WHEN).map(w => el('option', { value: w, text: WHEN[w], selected: p.when === w })))))); };
    const keep = () => { S.prog[stage] = prog.map(p => ({ ...p })); save(); }, clean = () => prog.filter(p => p.op);
    const reset = () => { Scene.crewAt(K.starts); tags({ stage, at: K.starts, walk: walk0() }); }, stop = () => { runId++; running = false; runB.replaceChildren(icon('play'), '念起来'); slots.querySelectorAll('.now').forEach(n => n.classList.remove('now')); reset(); };
    async function run() {
      if (running) { stop(); say1(intro); return; } const p = clean(); if (!p.some(l => l.op === 'go')) { say1('口诀里没有「走」，谁也没动。'); fx('wrong'); return; }
      running = true; const me = ++runId, R = Engine.rounds(S, stage, p), TB = Engine.table(S), W = walk0(), most = Math.max(...R, ...R.map(n => n < 0 ? 9 : 0)); reset(); runB.replaceChildren(icon('stop'), '停'); let ms = 430;
      for (let round = 1; round <= most; round++) { say1(`第 ${round} 遍`); for (const line of p) { const i = prog.indexOf(line), mv = []; slots.querySelectorAll('.slot').forEach(n => n.classList.toggle('now', +n.dataset.i === i)); W.forEach((q, w) => { if (q.home) return; const was = q.at, d = q.head; if (L.act(TB, q, line, K.homes[w]) && line.op === 'go') mv.push(Scene.crewStep(w, q.at, d, fast ? 90 : ms)); if (q.home) fx('lamp'); }); if (mv.length) { fx('step'); await Promise.all(mv); } else await wait(fast ? 25 : ms * .42); if (me !== runId) return; tags({ stage, at: W.map(q => q.at), walk: W }); } if (round > 2) ms = Math.max(120, ms * .87); }
      running = false; runB.replaceChildren(icon('play'), '念起来'); slots.querySelectorAll('.now').forEach(n => n.classList.remove('now')); const ev = Engine.sing(S, stage, p); S.prog[stage] = prog.map(q => ({ ...q })); save();
      if (ev.some(e => e.t === 'right')) { fx('right'); gangKeys = null; await wait(700); done(true); return; }
      const lost = R.map((n, w) => n < 0 ? T.WORLDS[w].house : '').filter(Boolean), home = R.filter(n => n > 0).length; say1(`${lost.join('、')}的你在绕圈。${home ? `另外 ${home} 个走到了。` : ''}`); fx('wrong');
    }
    const runB = b([icon('play'), '念起来'], run, 'btn main'), fastB = b([icon('fast'), '快'], () => { fast ^= 1; fastB.setAttribute('aria-pressed', !!fast); fastB.style.outline = fast ? '2px solid var(--c)' : ''; }, 'btn', { 'aria-pressed': !!fast, 'aria-label': '快一点' });
    gangKeys = e => { if (e.key === 'Escape') { done(false); return true; } if (e.key === 'Enter' && !/BUTTON|SELECT/.test(e.target.tagName)) { run(); return true; } };
    draw(); panel(el('h2', { text: stage === 'lamps' ? '四盏灯，一套口诀' : '四块杯垫，一条回家的路' }), tell, slots, el('div', 'pad', runB, fastB, b('提示', hints), b('先离开', () => done(false)))); say1(stage === 'home' && ops.length < 4 ? `你手里只有 ${ops.length} 块杯垫，还差 ${4 - ops.length} 块。` : intro); reset();
    const won = await fin; gangKeys = null; runId++; if (!won) { Sound.full(false); await endGang(); return; }
    $('#gang').hidden = true; if (stage === 'lamps') await afterLamps(); else await goHome();
  }
  const choose = (title, text, opts) => new Promise(r => { let v = opts[0][1]; const p = sheet(title, [el('p', { css: 'font:400 17px/1.85 var(--serif);white-space:pre-line', text }), el('div', 'row', opts.map(([t, k], i) => btn(t, () => { v = k; close(); }, i ? 'btn' : 'btn main')))]); $('#shut').hidden = true; p.then(() => { $('#shut').hidden = false; r(v); }); });
  async function afterLamps() {
    if (mode !== 'gang') await enterGang('lamps', Engine.CREW.lamps.homes); Scene.buildAll(); Scene.sky({ comet: .55 }); tags(); await film('lamps'); S.flags.offered = 1; save(); disk.set(FORK, JSON.stringify(S)); await fork();
  }
  async function fork() {
    const k = await choose('灯都亮了', '剩下的，只有回家。\n可是暖屋的书房里，还有一个人没睡。回去以后，就再也见不到他了。', [['上楼去见他', 'see'], ['不见了，回家', 'skip']]);
    if (k === 'see') { await show('S2'); await film('talk'); setMode('film'); if (await choose('再坐会儿？', '他给你倒了半杯。窗外的彗星很亮。', [['我得走了', 'go'], ['坐下来', 'stay']]) === 'stay') { await finale('stay'); return; } await film('bye'); S.flags.farewell = 1; save(); setMode('house'); }
    await chant('home');
  }
  /* look into one room for a scene, without moving the player there */
  async function show(room) { $('#gang').hidden = true; tags(); setMode('film'); S.at = L.id(room); S.rooms[S.at] = 1; tint(world()); await Scene.gang(false); Scene.sync(S, true); Scene.sky({ comet: Scene.nightComet(world()) }); }
  async function goHome() {
    tags(); await film('final', undefined, { each: i => { if (i === 3) { show('H0'); body.dataset.mode = 'film'; fx('rumble'); } } }); await finale(S.flags.farewell ? 'one' : 'alone');
  }

  /* ---- endings ---- */
  async function finale(k) {
    Engine.finish(S, k); const E = T.ENDINGS[k], ends = new Set((disk.get(ENDS) || '').split(',').filter(Boolean)); ends.add(k); disk.set(ENDS, [...ends].join()); save(); await show(k === 'stay' ? 'S2' : 'H0'); if (E.sky) { S.flags.dawn = 1; fx('door'); Scene.cine('end'); Sound.full(true); } else Sound.full(false);
    await film('', E.body, {}); setMode('end'); const s = S.stats, m = Math.round(s.ms / 60000), box = $('#end'); box.hidden = false; const again = disk.get(FORK);
    box.replaceChildren(el('h1', { text: E.name }), el('p', 'small', [`结局 ${ends.size} / 3　`, `走了 ${s.steps} 间房，`, `喝和醒共 ${s.sips} 次，`, `看提示 ${s.hints} 条，`, `约 ${m || 1} 分钟`].map(t => el('span', { text: t }))), el('div', 'row mid', again && btn('回到分岔的那一刻', () => { box.hidden = true; resume(again); }, 'btn main'), btn('回到标题', () => { box.hidden = true; title(); })));
  }

  /* ---- journal, hints, menu ---- */
  function journal() { if (busy && mode !== 'gang') return; fx('paper'); hush(); const ul = el('ul', 'notes', [...S.notes].reverse().map(n => el('li', {}, el('button', { type: 'button', text: T.DOCS[n].title, on: { click: async () => { await doc(n); } } }), pinBtn(n)))); sheet('手记', [el('p', { class: 'small', text: '见过的字都在这里。「拿起来」的最多三张，解谜时会摆在旁边。' }), ul]); }
  function hints() {
    if (busy && mode !== 'gang') return; hush(); const box = el('div'), NAME = ['往哪想', '看哪里', '答案'], draw = ask => { box.replaceChildren(...Engine.quests(S).map(q => { const n = S.hints[q.id] || 0, kids = [el('h3', { text: q.goal })]; for (let i = 0; i < n; i++) kids.push(el('p', { text: Engine.hint(q, i) })); if (n < 3) { const show = () => { S.hints[q.id] = n + 1; S.stats.hints++; save(); draw(); }; kids.push(ask === q.id ? el('div', 'row', el('span', { text: '真的要看答案？' }), btn('看', show, 'btn main'), btn('再想想', () => draw())) : el('div', 'row', btn(`第 ${n + 1} 条：${NAME[n]}`, () => n === 2 ? draw(q.id) : show()))); } return el('div', 'hint', kids); })); };
    draw(); sheet('提示', [el('p', { class: 'small', text: '每件事三条，越往后说得越白。第三条就是答案。' }), box]);
  }
  function menu() { if (busy && mode !== 'gang') return; hush(); const inGang = mode === 'gang'; sheet('更多', [el('p', { text: '点屋里的东西看一看；点同一座屋子的别间房，会自己走过去。' }), el('p', { class: 'small', text: '键盘：方向键走动，Q 喝一口，E 醒一醒，R 转屋，J 手记，H 提示，M 静音，空格继续。' }), el('div', 'row', !inGang && btn(Scene.wide ? '拉近看' : '看整座屋子', () => { Scene.wide = !Scene.wide; Scene.refocus(); close(); }), !inGang && btn('回到标题', () => { close(); title(); })), el('p', { class: 'small', text: '进度存在这台设备的浏览器里。' })]); }

  /* ---- start ---- */
  function resume(raw) { let s = null; try { s = Engine.load(raw); } catch { s = null; } if (!s) { toast('存档读不出来，只好从头开始。'); return start(); } S = s; if (S.ending) { const f = disk.get(FORK); if (f && f !== raw) return resume(f); S = Engine.fresh(); } enter(); if (S.flags.offered) { busy++; fork().finally(() => { busy--; refresh(); save(); }); } }
  function enter() { since = Date.now(); $('#title').classList.add('out'); setTimeout(() => { if (mode !== 'title') $('#title').hidden = true; }, calm ? 0 : 900); $('#end').hidden = true; turned = false; Scene.cine(''); Scene.turn(false); Scene.sync(S, true); tint(world()); Sound.full(!!S.flags.merge); setMode('house'); refresh(); }
  async function start() { disk.set(FORK, null); S = Engine.fresh(); $('#title').classList.add('out'); busy++; setMode('film'); tint(0); Scene.sync(S, true); await film('intro', undefined, { each: i => { if (i === 4) Scene.cine(''); } }); busy--; enter(); save(); say('点屋里的东西看一看。出口写着通向哪里。', '', true); }
  async function title() {
    hush(); if (mode !== 'title') save(); runId++; const t = $('#title'), raw = disk.get(KEY), f = disk.get(FORK); let s = null; try { s = raw && Engine.load(raw); } catch { s = null; } const go = fn => () => { Sound.start(); fx('give'); fn(); }, fresh = () => s && !s.ending ? choose('从头开始？', '现在的进度会被盖掉。', [['先不要', 0], ['从头开始', 1]]).then(k => k && start()) : start();
    Scene.cine('title'); t.hidden = false; t.classList.remove('out'); setMode('title'); tags(); Sound.full(false);
    $('#starts').replaceChildren(...[s && !s.ending && btn('继续', go(() => resume(raw)), 'btn main'), s && s.ending && f && btn('回到分岔的那一刻', go(() => resume(f)), 'btn main'), btn(s ? '从头开始' : '走回那座屋子', go(fresh), s && (!s.ending || f) ? 'btn' : 'btn main')].filter(Boolean));
  }

  /* ---- input ---- */
  const advance = () => { if (filmNext) { const f = filmNext; filmNext = null; f(); return true; } if (!$('#say').hidden) { hush(); return true; } return false; };
  $('#film').addEventListener('click', advance); $('#say').addEventListener('click', advance); $('#shut').append(icon('close')); $('#shut').addEventListener('click', close); $('#veil').addEventListener('pointerdown', e => { if (e.target === e.currentTarget && !$('#shut').hidden) close(); });
  $('#view').addEventListener('click', e => { if (advance() || busy || mode !== 'house') return; const c = Scene.pick(e.clientX, e.clientY); if (c < 0 || c === S.at) return; if (L.pos(c).w === world()) { if (!turned) wander(c); else if (L.exits(S.flags, S.at).some(x => x.to === c)) moveTo(c); } else { const x = L.exits(S.flags, S.at).find(x => x.to === c); if (x) moveTo(c); else if (turned) say('隔得太远，或者这里的墙还不够薄。', '', true); } });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const veil = !$('#veil').hidden, k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (veil) { if (k === 'Escape' && !$('#shut').hidden) { e.preventDefault(); close(); return; } if (k === 'Tab') { const f = [...$('#sheet').querySelectorAll('button:not([hidden]):not(:disabled), select, [role=button][tabindex="0"]')], a = document.activeElement; if (f.length && ((e.shiftKey && (a === f[0] || a === $('#sheet'))) || (!e.shiftKey && a === f[f.length - 1]))) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; } if (sheetKeys && sheetKeys(e)) e.preventDefault(); return; }
    const inBtn = /BUTTON|SELECT/.test(e.target.tagName); if ((k === ' ' || k === 'Enter') && (filmNext || (!inBtn && !$('#say').hidden))) { e.preventDefault(); advance(); return; } if (filmNext && k === 'Escape') { $('#skip').click(); return; }
    if (mode === 'gang') { if (gangKeys && !(inBtn && e.target.tagName === 'SELECT') && gangKeys({ key: k, target: e.target })) e.preventDefault(); return; } if (mode !== 'house') return;
    const d = { ArrowRight: ['x', 1], d: ['x', 1], ArrowLeft: ['x', -1], a: ['x', -1], ArrowUp: ['z', 1], w: ['z', 1], ArrowDown: ['z', -1], s: ['z', -1], q: ['w', 1], e: ['w', -1] }[k];
    if (d) { e.preventDefault(); if (sayDone) { advance(); return; } const ax = turned && d[0] === 'x' ? 'w' : d[0], x = L.exits(S.flags, S.at).find(x => x.axis === ax && x.dir === d[1] && !(x.e.lock === 'merge' && !x.open)); if (x && !(x.axis === 'w' && !x.open && x.e.lock === 'jar')) moveTo(x.to); else if (!busy) { fx('bump'); if (ax !== 'w') Scene.nudge(ax, d[1]); } return; }
    if (k === 'r' && S.flags.jar) turn(); if (k === 'j') journal(); if (k === 'h') hints(); if (k === 'm') { Sound.mute(Sound.on); disk.set(MUTE, Sound.on ? null : '1'); bar(); } if (k === 'Escape') hush();
  });
  addEventListener('resize', () => requestAnimationFrame(() => { layout(); if (mode === 'house') chips(); })); document.addEventListener('visibilitychange', () => { if (document.hidden && mode !== 'title') save(); else since = Date.now(); });

  if (disk.get(MUTE)) Sound.mute(true); Scene.onframe = () => { seat(); pinTags(); }; if (!Scene.init($('#view'), { calm })) body.classList.add('flat'); title(); layout(); Scene.ok && Scene.snap(); let lastW = 0; setInterval(() => { if (mode === 'title') { const w = Math.round(Scene.V.wc); if (w !== lastW) body.dataset.w = lastW = w; } }, 300);
  window.Wanwu = { get S() { return S; }, get busy() { return busy; }, get mode() { return mode; }, get turned() { return turned; }, get waiting() { return filmNext ? 'film' : sayDone ? 'say' : !$('#veil').hidden ? 'sheet' : ''; }, advance, close, resume, title, refresh };
})();
