/* Drunk Mathematician: drawing and controls. Rules live in maze.js. */
{
const $ = id => document.getElementById(id);
const WORLDS = [ // one drink each
  { name: '清醒', slab: '#e4f6ff', drink: '#8fd6f5', cheek: 0 },
  { name: '微醺', slab: '#ffc4bb', drink: '#ff9d92', cheek: .35 },
  { name: '大醉', slab: '#e0557a', drink: '#c4224f', cheek: .65 },
  { name: '断片', slab: '#b98f5f', drink: '#7a4a22', cheek: .9 },
];
const AXES = [
  { name: '东西', go: ['往西', '往东'] },
  { name: '南北', go: ['往南', '往北'] },
  { name: '上下', go: ['下楼', '上楼'] },
  { name: '醉度', go: ['醒一醒', '喝一口'] },
];
const LEVELS = [
  { name: '出酒馆', dims: [3, 2, 1, 2], seed: 350, say: '走到小房子那里。路断了就找酒杯，喝一口，换个宇宙再走。' },
  { name: '上楼', dims: [2, 2, 2, 2], seed: 3735, say: '梯子通上下。家门只在清醒的宇宙里开，到家前记得醒酒。' },
  { name: '三分醉', dims: [2, 2, 2, 3], seed: 516, say: '现在有三个宇宙。细细的淡影，是隔壁宇宙的路。' },
  { name: '换个方向看', dims: [3, 3, 2, 3], seed: 186, say: '点「东西」「南北」或「上下」，把它和醉度对调，看看整座迷宫怎么重组。' },
  { name: '四维街区', dims: [3, 3, 3, 3], seed: 3188, say: '八十一间房，只有一条路回家。' },
  { name: '断片', dims: [3, 3, 3, 4], seed: 1457, say: '四个宇宙。最醉的那个，你也得去一趟。' },
  // strong drinks: small maps, one set of orders for several copies of you (rules in algo.js)
  { name: '同进同退', mode: 'sync', dims: [3, 3, 1, 3], worlds: [{ seed: 62075 }, { seed: 1417 }, { seed: 39581 }],
    say: '三个宇宙里各有一个你，听同一个口令，撞墙的原地不动。让三个你同时站在家门口。',
    hints: ['撞墙的人不会动。拿墙拖住走得快的，等走得慢的。'], why: '墙不只是障碍，也是让人停下来等的办法。' },
  { name: '两句口诀', mode: 'code', slots: 2, ops: ['go', 'turn', 'back'], dims: [3, 3, 1, 3], worlds: [{ seed: 89112 }, { seed: 46174 }, { seed: 74027 }],
    say: '你断片了，只记得住两句口诀，从头到尾反复念。写一套，让三个你都走到家。',
    hints: ['看看三条路，它们都在什么时候拐弯？', '每句前面的「每次」可以点，换成有条件的。'],
    answer: [['go', ''], ['turn', 'hit']], why: '撞墙才转弯。三条不同的路，成了同一套口诀。' },
  { name: '三个我', mode: 'code', slots: 3, ops: ['go', 'turn', 'back'], dims: [3, 3, 1, 3], worlds: [{ seed: 334 }, { seed: 315 }, { seed: 569 }], homes: [7, 7, 4], dawn: 27,
    say: '这回有岔路和死路，三个宇宙全不一样，背路线没有用。三句，想一个走迷宫的办法，天亮前只够念 27 遍。',
    hints: ['想象有一只手，一直扶着墙。', '撞墙以后往一边试，走通以后往另一边试。', '办法对了还是来不及？换另一只手。'],
    answer: [['go', ''], ['back', 'ok'], ['turn', '']], why: '这是扶墙走，一直用右手。平面上没有环路的迷宫，它一定走得完。左手其实也行，只是大醉的宇宙里要念 31 遍，天亮前到不了。' },
  { name: '喝也是方向', mode: 'code', slots: 5, ops: ['go', 'turn'], dims: [3, 3, 1, 3], seed: 34891,
    say: '「喝」和「醒」也排进了转的顺序，家只有清醒的宇宙里那一个。五句，这次没有「反」。',
    hints: ['把喝和醒当成普通的方向，扶墙走还能用吗？', '走通以后，来路在箭头的正对面。从来路的下一个方向开始试。', '这一圈有六个方向，转到正对面要几下？'],
    answer: [['go', ''], ['turn', ''], ['turn', 'ok'], ['turn', 'ok'], ['turn', 'ok']], why: '每到一间房，就从来路的下一个方向开始，轮着试。这办法不在乎有几维，只要迷宫没有环路，就一定走得完。' },
  { name: '粉笔', mode: 'code', slots: 4, ops: ['go', 'turn', 'read', 'draw'], dims: [3, 3, 1, 3], worlds: [{ seed: 65568, extra: 3 }, { seed: 38605, extra: 2 }, { seed: 49351, extra: 3 }], homes: [4, 4, 2],
    say: '到处是环路，扶墙会绕圈。你带了粉笔：「看」是记下脚下的箭头，「画」是把脑中的箭头画在脚下。四句。',
    hints: ['同一间房会来很多次，光靠脑子记不住上次怎么走的。', '让每间房自己记住：上次是朝哪个方向走的。', '把那个箭头读出来，改一下，写回去，再走。'],
    answer: [['read', ''], ['turn', ''], ['draw', ''], ['go', '']], why: '每间房记住上次的方向，下次换下一个。数学家叫它<a href="https://arxiv.org/pdf/1407.3200">转子路由</a>，是随机乱走的清醒版：在有限又连通的迷宫里，它一定会走到每一间房。' },
];
const OPS = { go: '走', turn: '转', back: '反', read: '看', draw: '画' }, WHEN = { '': '每次', hit: '撞墙才', ok: '走通才' };
const OPNOTE = { go: '朝箭头走一间，有墙就撞一下', turn: '箭头转到下一个方向', back: '箭头掉头', read: '把脚下的箭头记进脑子', draw: '把脑中的箭头画在脚下' };
const spell = prog => prog.filter(l => l.op).map(l => (l.when ? WHEN[l.when] : '') + OPS[l.op]).join('，');
const lineOf = ([op, when]) => ({ op, when });
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('drunkmath.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('drunkmath.' + k, JSON.stringify(v)); } catch {} } };

let maze, info, S, best = store.get('best', {});
const worldOf = c => Maze.world(maze, c);

/* ---------- small drawings shared by the page and the scene ---------- */
let clips = 0;
const glass = (w, on = true) => { // every drawing needs its own clip id: one inside a hidden element would blank the rest
  const id = 'g' + ++clips;
  const c = WORLDS[w].drink, y = [0, 15, 10, 5][w];
  return w === 0
    ? `<svg viewBox="0 0 24 34" class="${on ? 'on' : ''}" role="img" aria-label="清醒"><path d="M5 9h14l-1.6 21a2 2 0 0 1-2 2H8.6a2 2 0 0 1-2-2z" fill="#ffffff40" stroke="#fff" stroke-width="1.8"/><path d="M6.2 17h11.6l-1 13H7.200z" fill="${c}"/></svg>`
    : `<svg viewBox="0 0 24 34" class="${on ? 'on' : ''}" role="img" aria-label="${WORLDS[w].name}"><clipPath id="${id}"><path d="M5 2h14c1.5 9-1 17-7 17S3.5 11 5 2z"/></clipPath><path d="M5 2h14c1.5 9-1 17-7 17S3.5 11 5 2z" fill="#ffffff40"/><rect x="2" y="${y}" width="20" height="20" fill="${c}" clip-path="url(#${id})"/><path d="M5 2h14c1.5 9-1 17-7 17S3.5 11 5 2zM12 19v11M6.5 31.500h11" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>`;
};
const trail = o => o.map(w => glass(w)).join('<span aria-hidden="true">→</span>');
const names = o => o.map(w => WORLDS[w].name).join(' → ');

$('en').innerHTML = [...'Drunk Mathematician'].map((c, i) => c === ' ' ? '&nbsp;' : `<span aria-hidden="true" style="transform:rotate(${[-6, 4, -3, 7, -4, 5][i % 6]}deg) translateY(${[0, 3, -2, 2, -1][i % 5]}px)">${c}</span>`).join('');
$('zh').innerHTML = [...'一醉方休'].map((c, i) => `<span style="transform:rotate(${[-5, 3, -2, 7][i]}deg) translateY(${[0, 3, -1, 3][i]}px)">${c}</span>`).join('');
$('polya').innerHTML = [['二维', 100, '100%'], ['三维', 34.05, '约 34.1%'], ['四维', 19.32, '约 19.3%']].map(([a, p, t]) => `<span>${a}</span><i style="width:${p}%"></i><b>${t}</b>`).join('');
document.querySelector('.k.ladder').innerHTML = '<svg viewBox="0 0 26 26" stroke="#ffd23f" stroke-width="2.4" stroke-linecap="round"><path d="M8 2v22M18 2v22M8 7h10M8 13h10M8 19h10"/></svg>';
document.querySelector('.k.up').innerHTML = glass(2);
document.querySelector('.k.down').innerHTML = glass(0);
document.querySelector('.k.ghost').innerHTML = '<svg viewBox="0 0 26 26" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round" fill="none"><path d="M3 18l9-6 11 5"/></svg>';

/* ---------- scene ---------- */
const canvas = $('view');
let gl = null;
try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch {}
const T = window.THREE, GAP = 1.62, RISE = 2.1, EYE = [13.4, 10.4, 18.2]; // a little off the diagonal, so near and far ladders never line up
let scene, camera, sun, root, live, hero, gang = [], caster, heroTex = [];
const TALL = 2.55, WIDE = 5.7; // strong-drink levels: floors stacked, or side by side
const mats = new Map(), geo = {};
const mat = (color, alpha = 1, flat = false) => {
  const k = color + alpha + flat;
  if (!mats.has(k)) mats.set(k, new (flat ? T.MeshBasicMaterial : T.MeshLambertMaterial)({ color, transparent: alpha < 1, opacity: alpha, depthWrite: alpha === 1 }));
  return mats.get(k);
};
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = !m.transparent; return o; };

function drawHero(w) { // the mathematician, one drawing for each degree of drunk
  const c = document.createElement('canvas'); c.width = 320; c.height = 420;
  const g = c.getContext('2d'), blob = (col, ...p) => { g.fillStyle = col; g.beginPath(); g.ellipse(...p, 0, 0, 7); g.fill(); };
  const path = (col, d) => { g.fillStyle = col; g.fill(new Path2D(d)); };
  const line = (col, wd, d) => { g.strokeStyle = col; g.lineWidth = wd; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
  blob('#0003', 160, 402, 74, 13);
  path('#2d2440', 'M112 318h42l-4 72h-36zM166 318h42l-2 72h-36z');
  path('#1c1512', 'M98 384q24-14 54 0v16H94q-2-10 4-16zM168 384q26-14 54 0 6 6 4 16h-58z');
  path('#f0b429', 'M104 226q56-30 112 0 20 52 14 106-70 22-140 0-6-54 14-106z');
  path('#d4951a', 'M190 218q18 2 26 8 20 52 14 106-22 8-44 11 18-60 4-125z');
  path('#fff', 'M136 214h48l-24 62z');
  path('#c4224f', 'M152 224h16l6 44-14 18-14-18z');
  path('#fff', 'M112 280h34v30h-34z'); line('#1c1512', 3, 'M118 290h22M124 290v14M134 290v14');
  line('#f0b429', 28, 'M108 240Q70 262 66 300'); blob('#f2b48c', 66, 306, 15, 14);
  line('#d4951a', 28, 'M212 240q38 8 44-24'); blob('#f2b48c', 257, 210, 15, 14);
  // hair behind, head, ears
  for (const [x, y, r] of [[84, 104, 32], [78, 142, 27], [238, 104, 32], [243, 142, 27], [112, 66, 34], [160, 50, 36], [208, 66, 34]]) blob('#fff', x, y, r, r);
  for (const [x, y, r] of [[238, 150, 20], [216, 60, 18]]) blob('#d9dfe8', x, y, r, r);
  blob('#f2b48c', 160, 138, 76, 80); blob('#e39d74', 88, 146, 13, 18); blob('#e39d74', 232, 146, 13, 18);
  path('#e39d74', 'M212 92q40 60-12 116-20 14-40 10 60-40 52-126z');
  g.globalAlpha = WORLDS[w].cheek; blob('#ff4f5e', 112, 172, 22, 15); blob('#ff4f5e', 208, 172, 22, 15); g.globalAlpha = 1;
  path('#fff', 'M96 84q18-40 64-38 46-2 64 38-30-22-64-18-34-4-64 18z');
  // glasses and eyes
  blob('#fff', 128, 136, 29, 29); blob('#fff', 192, 136, 29, 29);
  if (w < 2) { blob('#1c1512', 131, 139, 9, 10); blob('#1c1512', 189, 139, 9, 10); }
  if (w === 1) { path('#e39d74', 'M99 136a29 29 0 0 1 58 0q-29-14-58 0zM163 136a29 29 0 0 1 58 0q-29-14-58 0z'); }
  if (w === 2) for (const x of [128, 192]) line('#1c1512', 5, `M${x} 137q5-6 8 0t-7 9-13-9 11-16 19 13`);
  if (w === 3) for (const x of [128, 192]) line('#1c1512', 7, `M${x - 12} 125l24 24M${x + 12} 125l-24 24`);
  line('#1c1512', 6, 'M157 134q3-6 6 0M157 136a29 29 0 1 1-58 0 29 29 0 0 1 58 0zM221 136a29 29 0 1 1-58 0 29 29 0 0 1 58 0z');
  blob(w ? '#ff5a63' : '#e8895f', 160, 164, 15, 13); blob('#fff9', 155, 160, 4, 3);
  line('#8a2c38', 6, ['M140 192q20 12 40 0', 'M136 190q26 18 48-2', 'M138 196q12-12 24 0t24 0', 'M144 196q16-12 32 0'][w]);
  if (w === 2) { g.save(); g.translate(0, 0); blob('#fff', 66, 40, 7, 7); blob('#fff', 46, 22, 5, 5); g.restore(); }
  // the glass
  path('#ffffffb0', 'M242 140h38q4 46-19 46t-19-46z');
  path(WORLDS[w].drink, ['M241 168h40q-5 18-20 18t-20-18z', 'M241 162h40q-3 24-20 24t-20-24z', 'M241 154h40q-1 32-20 32t-20-32z', 'M242 144h38q2 42-19 42t-19-42z'][w]);
  line('#fff', 5, 'M242 140h38q4 46-19 46t-19-46zM261 186v26M249 214h24');
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}

function setup() {
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  scene = new T.Scene(); root = new T.Group(); live = new T.Group(); scene.add(root, live);
  camera = new T.OrthographicCamera(-5, 5, 5, -5, .1, 80); camera.position.set(...EYE); camera.lookAt(0, 0, 0);
  scene.add(new T.AmbientLight('#fff', .64));
  sun = new T.DirectionalLight('#fff', .42); sun.position.set(-5, 14, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 34 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; scene.add(sun);
  const r = .13, h = .46, sh = new T.Shape(); // rounded slab
  sh.moveTo(-h + r, -h); sh.lineTo(h - r, -h); sh.quadraticCurveTo(h, -h, h, -h + r); sh.lineTo(h, h - r); sh.quadraticCurveTo(h, h, h - r, h); sh.lineTo(-h + r, h); sh.quadraticCurveTo(-h, h, -h, h - r); sh.lineTo(-h, -h + r); sh.quadraticCurveTo(-h, -h, -h + r, -h);
  geo.slab = new T.ExtrudeGeometry(sh, { depth: .13, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2, curveSegments: 6 }).rotateX(Math.PI / 2).translate(0, -.025, 0);
  geo.plankX = new T.BoxGeometry(.105, .06, .36); geo.plankZ = new T.BoxGeometry(.36, .06, .105);
  geo.rail = new T.CylinderGeometry(.024, .024, RISE + .34, 8); geo.rung = new T.CylinderGeometry(.019, .019, .24, 6).rotateX(Math.PI / 2);
  geo.dot = new T.CylinderGeometry(.075, .075, .012, 20); geo.ring = new T.TorusGeometry(.33, .028, 8, 40).rotateX(Math.PI / 2);
  const p = a => a.map(v => new T.Vector2(...v));
  geo.goblet = new T.LatheGeometry(p([[0, 0], [.085, 0], [.085, .015], [.016, .03], [.016, .15], [.07, .19], [.1, .26], [.092, .35]]), 20);
  geo.wine = new T.LatheGeometry(p([[0, .165], [.06, .19], [.093, .26], [.092, .29], [0, .29]]), 20);
  geo.cup = new T.LatheGeometry(p([[0, 0], [.07, 0], [.092, .24]]), 20);
  geo.water = new T.LatheGeometry(p([[0, .02], [.066, .02], [.08, .16], [0, .16]]), 20);
  geo.cone = new T.ConeGeometry(.1, .24, 20).translate(0, .12, 0);
  geo.wall = new T.BoxGeometry(.4, .3, .4); geo.roof = new T.ConeGeometry(.36, .24, 4).rotateY(Math.PI / 4);
  geo.door = new T.BoxGeometry(.11, .19, .02); geo.pane = new T.BoxGeometry(.02, .11, .12); geo.chim = new T.BoxGeometry(.07, .18, .07);
  heroTex = WORLDS.map((_, w) => drawHero(w));
  hero = new T.Sprite(new T.SpriteMaterial({ map: heroTex[0], transparent: true, alphaTest: .04 }));
  hero.center.set(.5, .05); hero.scale.set(.82, 1.076, 1); hero.renderOrder = 5; scene.add(hero);
  gang = WORLDS.map((_, w) => { const s = new T.Sprite(new T.SpriteMaterial({ map: heroTex[w], transparent: true, alphaTest: .04 })); s.center.set(.5, .05); s.scale.set(.82, 1.076, 1); s.renderOrder = 5; s.visible = false; scene.add(s); return s; });
  const ar = new T.Shape(); [[-.24, -.05], [.06, -.05], [.06, -.15], [.26, 0], [.06, .15], [.06, .05], [-.24, .05]].forEach((q, i) => i ? ar.lineTo(...q) : ar.moveTo(...q));
  geo.arrow = new T.ExtrudeGeometry(ar, { depth: .012, bevelEnabled: false }).rotateX(-Math.PI / 2);
  caster = new T.Raycaster();
}

/* ---------- 4D to scene ----------
   view.axes = the three 4D axes you can see (screen left-right, screen depth, height), view.hidden = the one you cannot */
const spin = ([x, y, z], q) => { for (let k = 0; k < ((q % 4) + 4) % 4; k++) [x, z] = [z, -x]; return [x, y, z]; };
const place = c => {
  if (S.mode) { // every world in view at once
    const p = Maze.pos(maze, c), k = p[3] - (maze.dims[3] - 1) / 2, r = Math.hypot(EYE[0], EYE[2]), row = S.lay === 'row' ? k * WIDE / r : 0;
    return new T.Vector3((p[0] - (maze.dims[0] - 1) / 2) * GAP + row * EYE[2], S.lay === 'row' ? 0 : k * TALL, -(p[1] - (maze.dims[1] - 1) / 2) * GAP - row * EYE[0]);
  }
  const p = Maze.pos(maze, c), u = S.axes.map(a => p[a] - (maze.dims[a] - 1) / 2);
  return new T.Vector3(...spin([u[0] * GAP, u[2] * RISE, -u[1] * GAP], S.q));
};
const PAD = [['↖', -1, 0], ['↗', 0, -1], ['↙', 0, 1], ['↘', 1, 0]]; // arrow, scene x, scene z
const padMove = ([, x, z]) => { // which 4D step does a screen arrow mean?
  for (const slot of [0, 1]) for (const dir of [-1, 1]) {
    const v = spin(slot ? [0, 0, -dir] : [dir, 0, 0], S.q);
    if (v[0] === x && v[2] === z) return [S.axes[slot], dir];
    if (Math.abs(v[0] - x) < .01 && Math.abs(v[2] - z) < .01) return [S.axes[slot], dir];
  }
};
const inSlice = c => Maze.pos(maze, c)[S.hidden] === Maze.pos(maze, S.at)[S.hidden];
const slabColor = c => WORLDS[worldOf(c)].slab;
const mix = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();

function house(alpha) {
  const g = new T.Group(), m = (c, f) => mat(c, alpha, f);
  g.add(mesh(geo.wall, m('#fff3e0'), 0, .15, 0), mesh(geo.roof, m('#c4224f'), 0, .42, 0), mesh(geo.chim, m('#8a2c38'), -.12, .46, -.08),
    mesh(geo.door, m('#7a4a22'), 0, .095, .205), mesh(geo.pane, m('#ffd23f', true), .205, .17, 0));
  return g;
}
let pops = [];
function buildCrew(pop) { // rooms and passages; the people and arrows are in dressCrew
  root.clear(); pops = [];
  for (let c = 0; c < maze.n; c++) {
    const g = new T.Group(), w = worldOf(c), col = WORLDS[w].slab; g.position.copy(place(c));
    g.add(mesh(geo.slab, mat(col)));
    if (maze.starts.includes(c)) g.add(mesh(geo.ring, mat('#ffd23f'), 0, .01, 0));
    if (maze.homes.includes(c)) { const b = house(1); b.position.set(-.12, 0, -.12); g.add(b); }
    for (const [a, dx, dz] of [[0, 1, 0], [1, 0, -1]]) if (Maze.step(maze, c, a, 1) >= 0)
      for (let k = 0; k < 5; k++) { const d = GAP / 2 + (k - 2) * .135; g.add(mesh(dx ? geo.plankX : geo.plankZ, mat(mix(col, '#7a4a22', .3)), dx * d, -.09, dz * d)); }
    if (Maze.step(maze, c, 3, 1) >= 0) {
      const L = mat('#ffd23f'), bits = [];
      for (const z of [-.12, .12]) { const r = mesh(geo.rail, L, -.3 - z, TALL / 2 - .02, -.3 + z); r.scale.y = (TALL + .34) / (RISE + .34); bits.push(r); }
      for (let k = 0; k < 12; k++) { const r = mesh(geo.rung, L, -.3, .1 + k * .215, -.3); r.rotation.y = Math.PI * .75; bits.push(r); }
      bits.forEach(r => { r.castShadow = false; g.add(r); });
    }
    root.add(g);
    if (pop) { g.scale.setScalar(.001); pops.push({ g, wait: (c % (maze.str[3])) * 26, t: 0 }); }
  }
}
const pointAt = ([a, d], m, r) => { // an arrow lying on the floor, or a cone for up and down
  const o = a === 3 ? mesh(geo.cone, m, 0, d > 0 ? 1.16 : -.42, 0) : mesh(geo.arrow, m, a === 0 ? d * r : 0, .012, a === 1 ? -d * r : 0);
  if (a === 3) { if (d < 0) { o.rotation.x = Math.PI; o.position.set(.3, -.16, .42); } } else o.rotation.y = a === 0 ? (d > 0 ? 0 : Math.PI) : d * Math.PI / 2;
  o.castShadow = false; return o;
};
function dressCrew() {
  if (!gl) return;
  live.clear(); const code = S.mode === 'code';
  if (code && S.L.ops.includes('draw')) for (let c = 0; c < maze.n; c++) { // chalk on the floor
    const p = S.crew[worldOf(c)], h = p.floor[c]; if (maze.homes.includes(c)) continue;
    const o = pointAt(S.dirs[h ?? 0], mat(h === undefined ? '#1c1512' : '#c4224f', h === undefined ? .22 : 1, true), 0); o.position.add(place(c)); live.add(o);
  }
  S.crew.forEach((p, i) => {
    gang[i].material.map = heroTex[worldOf(p.at)]; gang[i].scale.set(...(p.home || S.won ? [.62, .814] : [.82, 1.076]), 1);
    if (code && !p.home) { const o = pointAt(S.dirs[p.head], mat('#ffd23f', 1, true), .32); o.scale.setScalar(S.dirs[p.head][0] === 3 ? 1 : .8); o.position.y += .012; o.position.add(place(p.at)); live.add(o); }
  });
}
function build(pop) {
  live.clear(); sun.castShadow = !S.mode; // stacked floors would shade each other into patches
  if (S.mode) { buildCrew(pop); dressCrew(); return; }
  root.clear(); pops = [];
  const here = Maze.pos(maze, S.at), floor = here[S.axes[2]], h = here[S.hidden], seen = new Set(S.hist.concat(S.at)), showGhost = $('ghosts').checked;
  const origin = place(S.at);
  const spanning = []; // [slot, scene direction]
  for (const s of [0, 1, 2]) { const v = spin(s === 0 ? [1, 0, 0] : s === 1 ? [0, 0, -1] : [0, 1, 0], S.q); spanning.push(v.map(Math.round)); }
  for (let c = 0; c < maze.n; c++) {
    const p = Maze.pos(maze, c), dh = p[S.hidden] - h, up = p[S.axes[2]] > floor;
    if (dh === 0) {
      const g = new T.Group(), at = place(c), a = up ? .3 : 1, col = slabColor(c);
      g.position.copy(at);
      const slab = mesh(geo.slab, mat(col, a)); slab.userData.cell = c; g.add(slab);
      if (seen.has(c) && c !== S.at) g.add(mesh(geo.dot, mat('#ffd23f', up ? .4 : 1, true), 0, .01, 0));
      if (c === maze.start) g.add(mesh(geo.ring, mat('#ffd23f', a), 0, .01, 0));
      if (c === maze.goal) { const b = house(1); b.position.set(-.06, 0, -.06); g.add(b); }
      for (const s of [0, 1]) { // bridges, drawn from the lower cell
        const n = Maze.step(maze, c, S.axes[s], 1); if (n < 0) continue;
        const [dx, , dz] = spanning[s];
        for (let k = 0; k < 5; k++) { const d = GAP / 2 + (k - 2) * .135; g.add(mesh(dx ? geo.plankX : geo.plankZ, mat(mix(mix(col, slabColor(n), k / 4), '#7a4a22', .3), a), dx * d, -.09, dz * d)); }
      }
      if (Maze.step(maze, c, S.axes[2], 1) >= 0) { // ladder, far corner
        const b = p[S.axes[2]] >= floor ? (up ? .3 : 1) : 1, y = RISE / 2 - .02, L = mat('#ffd23f', b);
        for (const z of [-.12, .12]) { const r = mesh(geo.rail, L, -.3 - z, y, -.3 + z); r.castShadow = false; g.add(r); }
        for (let k = 0; k < 10; k++) { const r = mesh(geo.rung, L, -.3, .1 + k * .215, -.3); r.rotation.y = Math.PI * .75; r.castShadow = false; g.add(r); }
      }
      for (const dir of [-1, 1]) { // ways into the hidden direction
        const n = Maze.step(maze, c, S.hidden, dir); if (n < 0) continue;
        const b = new T.Group(); b.position.set(dir * .29, .0, -dir * .29);
        if (S.hidden === 3) {
          b.add(mesh(dir > 0 ? geo.goblet : geo.cup, mat('#ffffff', up ? .2 : .38)), mesh(dir > 0 ? geo.wine : geo.water, mat(WORLDS[worldOf(n)].drink, a)));
        } else { const k = mesh(geo.cone, mat(dir > 0 ? '#ffd23f' : '#ffffff', a)); if (dir < 0) { k.rotation.x = Math.PI; k.position.y = .24; } b.add(k); }
        if (c === S.at) b.traverse(o => { o.userData.move = [S.hidden, dir]; });
        g.add(b);
      }
      root.add(g);
      if (pop) { g.scale.setScalar(.001); pops.push({ g, wait: at.distanceTo(origin) * 55, t: 0 }); }
    } else if (showGhost && Math.abs(dh) === 1) { // faint: the worlds next door
      const at = place(c), col = S.hidden === 3 ? WORLDS[worldOf(c)].slab : '#ffffff', a = up ? .16 : .42;
      for (const s of [0, 1, 2]) {
        if (Maze.step(maze, c, S.axes[s], 1) < 0) continue;
        const [dx, dy, dz] = spanning[s], len = s === 2 ? RISE : GAP, k = '' + s + dx + dz;
        geo['gh' + k] ||= new T.BoxGeometry(dx ? len : .045, dy ? len : .045, dz ? len : .045);
        const o = mesh(geo['gh' + k], mat(col, a, true), at.x + dx * len / 2 + dh * .29, at.y + .03 + dy * len / 2, at.z + dz * len / 2 - dh * .29);
        root.add(o);
      }
    }
  }
  if (!inSlice(maze.goal)) { const b = house(.34); b.position.copy(place(maze.goal)); b.position.x -= .06; b.position.z -= .06; root.add(b); }
}
function fit() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  gl.setSize(w, h, false);
  const e = [0, 1, 2].map(s => (maze.dims[S.axes[s]] - 1) * (s === 2 ? RISE : GAP)); if (S.q % 2) [e[0], e[1]] = [e[1], e[0]];
  const r = Math.hypot(EYE[0], EYE[2]), pitch = Math.atan2(EYE[1], r), wide = (e[0] * EYE[2] + e[1] * EYE[0]) / r + 1.75;
  const tall = e[2] * Math.cos(pitch) + ((e[0] * EYE[0] + e[1] * EYE[2]) / r + 1.2) * Math.sin(pitch) + 1.35;
  const m = $('meter'), top = document.querySelector('header').offsetHeight + 6 + (getComputedStyle(m).position === 'relative' ? m.offsetHeight : 0), bot = $('deck').offsetHeight + 24, side = w > 900 ? 60 : 24;
  if (S.mode) { // floors side by side or stacked, whichever draws them larger
    const W = maze.dims[3], one = (2 * GAP * (EYE[0] + EYE[2])) / r + 1.75, deep = 2 * GAP * (EYE[0] + EYE[2]) / r * Math.sin(pitch) + 2.1, U = (a, b) => Math.max(a / (w - side), b / (h - top - bot), .0062);
    const row = U(one + (W - 1) * WIDE, deep), pile = U(one, deep + (W - 1) * TALL * Math.cos(pitch)), lay = maze.linked || pile <= row ? 'pile' : 'row', u = lay === 'row' ? row : pile, up = (top - bot) / 2 * u + .3;
    if (lay !== S.lay) { S.lay = lay; build(false); S.crew.forEach((p, i) => { gang[i].spot = place(p.at); }); }
    Object.assign(camera, { left: -w / 2 * u, right: w / 2 * u, top: h / 2 * u + up, bottom: -h / 2 * u + up }); camera.updateProjectionMatrix(); return;
  }
  const u = Math.max(wide / (w - side), tall / (h - top - bot), .0062), up = (top - bot) / 2 * u + .25;
  Object.assign(camera, { left: -w / 2 * u, right: w / 2 * u, top: h / 2 * u + up, bottom: -h / 2 * u + up }); camera.updateProjectionMatrix();
}

/* ---------- motion ---------- */
let anims = [], heroFrom = null, heroPos = null, hop = 0, tilt = 0;
const tween = (ms, f, done) => { if (calm.matches || ms <= 0) { f(1); done?.(); return; } anims.push({ ms, f, done, t: 0 }); };
const flush = () => { for (let n = 0; anims.length && n < 20; n++) { const a = anims; anims = []; for (const x of a) { x.f(1); x.done?.(); } } };
const ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
let last = 0, clock = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!S || document.hidden) return;
  const dt = Math.min(50, now - last); last = now; clock += dt;
  for (const a of anims.slice()) { a.t += dt; a.f(Math.min(1, a.t / a.ms)); if (a.t >= a.ms) { anims.splice(anims.indexOf(a), 1); a.done?.(); } }
  pops = pops.filter(p => { p.t += dt; const k = Math.max(0, Math.min(1, (p.t - p.wait) / 260)), b = 1 + 1.4 * (k - 1) ** 3 + .4 * (k - 1) ** 2; p.g.scale.setScalar(Math.max(.001, k ? b : .001)); return k < 1; });
  const sway = calm.matches || !$('sway').checked ? 0 : 1;
  hero.visible = !S.mode; gang.forEach((s, i) => { s.visible = !!S.mode && i < S.crew.length; });
  if (S.mode) {
    S.crew.forEach((p, i) => { const s = gang[i]; s.position.copy(s.spot); s.position.y += s.hop || 0; if (p.home || S.won) s.position.x += .3, s.position.z += .3; s.material.rotation = (s.tilt || 0) + sway * Math.sin(clock / 420 + i * 2) * .07; });
    camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0); gl.render(scene, camera); return;
  }
  const w = worldOf(S.at);
  root.updateMatrix(); hero.position.copy(heroPos).applyMatrix4(root.matrix); hero.position.y += hop;
  hero.material.rotation = tilt + sway * Math.sin(clock / 420) * [.015, .06, .11, .17][w];
  camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0); camera.rotateZ(sway * Math.sin(clock / 1300) * [0, .010, .024, .042][w]);
  gl.render(scene, camera);
}

/* ---------- playing ---------- */
const say = t => { $('say').textContent = t; };
const moved = () => S.hist.length;
function dress() { const w = S.mode ? 3 : worldOf(S.at); document.body.dataset.w = w; if (gl) { hero.material.map = heroTex[w]; } }
function bump(a, dir) {
  say('这边是墙。'); if (!gl) return;
  tween(180, t => { tilt = Math.sin(t * Math.PI * 2) * .22; }, () => { tilt = 0; });
}
function go(a, dir, fast) {
  if (S.won) return false;
  flush();
  const to = Maze.step(maze, S.at, a, dir);
  if (to < 0) { bump(a, dir); return false; }
  const w0 = worldOf(S.at); S.hist.push(S.at); travel(to, a === S.hidden, fast);
  const w1 = worldOf(to), g = Maze.pos(maze, maze.goal), p = Maze.pos(maze, to);
  if (to === maze.goal) win();
  else if (p[0] === g[0] && p[1] === g[1] && p[2] === g[2]) say(`家就在这里，可是门锁着：你还${WORLDS[w1].name}，先醒酒。`);
  else if (w1 !== w0) say(`${AXES[3].go[w1 > w0 ? 1 : 0]}：${WORLDS[w1].name}。人没动，墙变了。`);
  else if (!S.auto) say('');
  return true;
}
function travel(to, hiddenStep, fast) { // shared by stepping and undoing
  const from = place(S.at); S.at = to; dress(); hud();
  if (!gl) return;
  const end = place(to);
  build(hiddenStep && !fast && !calm.matches); heroPos = end.clone();
  if (hiddenStep) tween(fast ? 90 : 420, t => { tilt = Math.sin(t * Math.PI) * .5; hop = Math.sin(t * Math.PI) * .25; }, () => { tilt = hop = 0; });
  else { heroPos.copy(from); tween(fast ? 100 : 250, t => { heroPos.lerpVectors(from, end, ease(t)); hop = Math.sin(t * Math.PI) * .16; }, () => { hop = 0; heroPos.copy(end); }); }
}
function undo() { stop(); if (!S.hist.length || S.won) return; if (S.mode) { flush(); shift(S.hist.pop()); say(''); return; } flush(); const to = S.hist.pop(), a = [0, 1, 2, 3].find(k => Maze.pos(maze, to)[k] !== Maze.pos(maze, S.at)[k]); travel(to, a === S.hidden); say(''); }
function swap(slot) {
  if (S.won || S.mode) return; stop(); flush();
  const finish = () => { [S.axes[slot], S.hidden] = [S.hidden, S.axes[slot]]; hud(); if (gl) { build(false); heroPos = place(S.at); fit(); } };
  const say1 = () => say(`现在看不见的是「${AXES[S.hidden].name}」。${S.hidden === 3 ? '' : '颜色仍然代表醉度：沿着「醉度」走，就是在换宇宙。'}`);
  if (!gl) { finish(); say1(); return; }
  const key = slot === 2 ? 'y' : (S.q % 2 ? slot === 0 : slot === 1) ? 'z' : 'x';
  tween(200, t => { root.scale[key] = 1 - .98 * ease(t); }, () => { finish(); say1(); tween(260, t => { root.scale[key] = .02 + .98 * ease(t); }); });
}
function turn(k = 1, from = 0) {
  if (!gl || S.mode) return; flush();
  tween(260, t => { root.rotation.y = from + (k * Math.PI / 2 - from) * ease(t); }, () => { root.rotation.y = 0; S.q = (S.q + k + 4) % 4; build(false); heroPos = place(S.at); fit(); hud(); });
}
function hint() {
  if (S.won) return; stop();
  if (S.mode && S.hints < S.L.hints.length) { say(`提示 ${S.hints + 1}/${S.L.hints.length + (S.mode === 'sync' ? 1 : 0)}：${S.L.hints[S.hints++]}`); return; }
  if (S.mode === 'code') { say('提示说完了。真想不出来，可以看「唯一解检查」里的答案。'); return; }
  if (S.mode) { const r = Algo.sync({ ...maze, starts: S.crew.map(p => p.at) }); S.hints++; hud(); if (r) { const [a, d] = S.dirs[r.path[0]]; say(`提示：${AXES[a].go[d > 0 ? 1 : 0]}。`); document.querySelector(`#deck [data-move="${a},${d}"]`)?.classList.add('look'); } return; }
  const r = Maze.route(maze, S.at, maze.goal), e = Maze.exits(maze, S.at).find(x => x.to === r[1]);
  S.hints++; hud(); say(`提示：${AXES[e.axis].go[e.dir > 0 ? 1 : 0]}。`);
  document.querySelector(`#deck [data-move="${e.axis},${e.dir}"]`)?.classList.add('look');
}
function stop() { clearInterval(S?.auto); halt(); clearTimeout(S?.walk); if (S) { S.auto = S.walk = 0; } $('stagger').setAttribute('aria-pressed', 'false'); $('stagger').textContent = '乱走'; }
function stagger() { // a purely random walk
  if (S.auto) { stop(); say(''); return; }
  if (S.won) return;
  $('stagger').setAttribute('aria-pressed', 'true'); $('stagger').textContent = '停下'; S.random = true;
  S.auto = setInterval(() => { const ex = Maze.exits(maze, S.at), e = ex[Math.floor(Math.random() * ex.length)]; go(e.axis, e.dir, true); if (S.auto) say(`随便选一条路，走了 ${moved()} 步。平均要 ${Math.round(info.wander)} 步才到家。`); }, 130);
}
function walkTo(cell) { // click a platform: walk there inside this slice
  stop(); const same = c => inSlice(c), prev = new Map([[S.at, -1]]), q = [S.at];
  for (const c of q) for (const e of Maze.exits(maze, c)) if (same(e.to) && !prev.has(e.to)) { prev.set(e.to, c); q.push(e.to); }
  if (cell === S.at) return;
  if (!prev.has(cell)) { say('在眼前这个切片里走不过去。'); return; }
  const path = []; for (let c = cell; c !== S.at; c = prev.get(c)) path.unshift(c);
  const next = () => { const to = path.shift(); if (to === undefined || S.won) return; const e = Maze.exits(maze, S.at).find(x => x.to === to); go(e.axis, e.dir); S.walk = setTimeout(next, 270); };
  next();
}
function win() {
  const steps = moved(), wandered = S.random; stop(); S.won = true; hud();
  const o = Maze.order(maze, S.hist.concat(S.at)), min = info.best.length - 1;
  if (S.level < LEVELS.length && !wandered) { best[S.level] = Math.min(best[S.level] ?? 1e9, steps); store.set('best', best); levels(); }
  say('');
  $('homeB').innerHTML = `<p>${wandered ? '靠乱走' : '一共'}走了 <b>${steps}</b> 步，最短 <b>${min}</b> 步${S.hints ? `，用了 ${S.hints} 次提示` : ''}。</p><p>你经过的宇宙：</p>${o.length > 24 ? `<p>来回换了 ${o.length - 1} 次。</p>` : `<div class="trail" style="color:#fff">${trail(o)}</div>`}<p>${o.join() === info.orders[0]?.join() && info.orders.length === 1 && info.complete ? '这正是唯一的切换顺序。' : info.orders.length === 1 && info.complete ? `去掉绕路，唯一的顺序是：${names(info.orders[0])}。` : '这座迷宫不止一种切换顺序。'}</p><p>完全乱走，平均要 <b>${Math.round(info.wander)}</b> 步。</p>`;
  $('next').hidden = S.level >= LEVELS.length - 1 && S.level !== LEVELS.length; $('next').textContent = S.level === LEVELS.length ? '换个编号' : '下一关';
  setTimeout(() => { if (S.won) { $('home').hidden = false; ($('next').hidden ? $('replay') : $('next')).focus({ preventScroll: true }); } }, calm.matches ? 0 : 480);
}

/* ---------- strong drinks: one set of orders, several of you ---------- */
const slide = (i, to, ms) => { // move one person, or let them bump
  const s = gang[i]; if (!gl) return; const from = s.spot.clone(), end = place(to), still = from.distanceTo(end) < .01;
  tween(ms, t => { if (still) s.tilt = Math.sin(t * Math.PI * 2) * .2; else { s.spot.lerpVectors(from, end, ease(t)); s.hop = Math.sin(t * Math.PI) * .16; } }, () => { s.tilt = s.hop = 0; s.spot.copy(end); });
};
function shift(cells) { S.crew.forEach((p, i) => { slide(i, cells[i], 240); p.at = cells[i]; }); dressCrew(); hud(); }
function order(a, d) { // sync: everyone gets the same order
  if (S.won || S.mode !== 'sync') return; flush();
  const now = S.crew.map(p => p.at), to = Algo.move(maze, now, [a, d]);
  if (to.every((c, i) => c === now[i])) { S.crew.forEach((p, i) => slide(i, p.at, 180)); say('三个你都撞墙了，这一步不算。'); return; }
  S.hist.push(now); shift(to); const n = to.filter((c, i) => c === maze.homes[i]).length;
  if (n === to.length) finale(); else say(n ? `${n} 个你在家门口，要三个同时到。` : '');
}
function halt() { if (!S?.run) return; clearTimeout(S.run.timer); S.run = null; if (S.mode === 'code') hud(); }
function reset() { halt(); flush(); S.crew = maze.starts.map(Algo.walker); S.pc = 0; S.round = S.now = 1; S.told = false; if (gl) { S.crew.forEach((p, i) => { gang[i].spot = place(p.at); }); dressCrew(); } }
const program = () => S.prog.filter(l => l.op);
function tick(ms) { // one line of the chant, skipping lines that apply to nobody
  const prog = program();
  for (let guard = 0; guard <= prog.length * 2; guard++) {
    const line = prog[S.pc], did = S.crew.map((p, i) => { const was = p.at, ok = Algo.act(maze, S.dirs, p, line, maze.homes[i]); if (ok && line.op === 'go') slide(i, p.at, ms); return ok; });
    S.lit = S.prog.indexOf(line); S.now = S.round; S.pc = (S.pc + 1) % prog.length; if (!S.pc) S.round++;
    if (did.some(Boolean)) break;
  }
  dressCrew(); hud(); if (S.crew.every(p => p.home)) { finale(); return false; }
  if (S.L.dawn && S.round > S.L.dawn) { halt(); S.told = true; hud(); say(`天亮了，${S.crew.map((p, i) => p.home ? '' : WORLDS[i].name).filter(Boolean).join('、')}出发的你还没到家。`); return false; }
  return true;
}
function ready() {
  if (S.won) return false; const prog = program();
  if (!prog.some(l => l.op === 'go')) { say(prog.length ? '口诀里没有「走」，谁也不会动。' : '先点下面的字，把口诀写进格子。'); return false; }
  if (!S.crew.some(p => p.last || p.head || p.home) || S.told) reset();
  S.fate ??= maze.starts.map((s, i) => Algo.chant(maze, S.dirs, prog, s, maze.homes[i]));
  return true;
}
function chantOn() {
  if (S.run) { halt(); return; }
  if (!ready()) return;
  say('念起来了。'); S.run = { timer: 0 };
  const lost = S.fate.map((f, i) => f < 0 ? i : -1).filter(i => i >= 0), cap = Math.max(14, ...S.fate) + (lost.length ? 6 : 0);
  const beat = () => {
    const quick = Math.max(.2, 1 - S.round * .035), go = program()[S.pc].op === 'go', ms = (go ? 250 : 120) * quick;
    flush(); if (!tick(go ? ms * .9 : 0)) return;
    if (lost.length && S.round > cap) { halt(); S.told = true; hud(); say(`${lost.map(i => WORLDS[i].name).join('、')}出发的你在兜圈子，再念多少遍也到不了家。`); return; }
    if (S.run) S.run.timer = setTimeout(beat, calm.matches ? Math.min(60, ms) : ms);
  };
  hud(); beat();
}
function finale() {
  halt(); S.won = true; hud(); dressCrew(); say(''); const code = S.mode === 'code', used = program().length, score = code ? used : S.hist.length;
  best[S.level] = Math.min(best[S.level] ?? 1e9, score); store.set('best', best); levels();
  $('homeB').innerHTML = code ? `<p>你的口诀：<b>${spell(S.prog)}</b>。</p><p>三个你念了 ${S.fate.join('、')} 遍，各自到家。</p><p>${S.L.why}</p>` : `<p>一共 <b>${score}</b> 个口令，最少 <b>${info.steps}</b> 个。</p><p>${S.L.why}</p>`;
  $('next').hidden = S.level >= LEVELS.length - 1; $('next').textContent = '下一关';
  setTimeout(() => { if (S.won) { $('home').hidden = false; ($('next').hidden ? $('replay') : $('next')).focus({ preventScroll: true }); } }, calm.matches ? 0 : 700);
}
function crewHud() {
  const code = S.mode === 'code', dawn = S.L.dawn, face = ([a, d]) => AXES[a].go[d > 0 ? 1 : 0].replace(/^往|一口$|一醒$/, ''), sign = ([a, d]) => a === 3 ? (d > 0 ? '⤒' : '⤓') : a === 0 ? (d > 0 ? '↘' : '↖') : d > 0 ? '↗' : '↙';
  $('meter').innerHTML = `<strong>${LEVELS[S.level].name}</strong>` + S.crew.map((p, i) => `<div class="who">${glass(worldOf(p.at))}<span>${(code ? p.home : p.at === maze.homes[i]) ? '到家' : code ? '箭头：' + face(S.dirs[p.head]) : '还没到'}</span></div>`).join('') + `<span>${code ? `第 ${S.now} 遍${dawn ? `，${dawn} 遍天亮` : ''}` : `${S.hist.length} 个口令`}</span>`;
  $('undo').disabled = !S.hist.length || S.won;
  if (!code) { $('pad').innerHTML = PAD.map((q, i) => { const [a, d] = padMove(q); return `<button data-move="${a},${d}" ${S.won ? 'disabled' : ''}><b>${q[0]}</b>${AXES[a].go[d > 0 ? 1 : 0]}</button>`; }).join(''); $('sip').innerHTML = ''; return; }
  $('dial').innerHTML = `<p>转的顺序</p><ol>${S.dirs.map(d => `<li>${sign(d)} ${face(d)}</li>`).join('')}</ol>`;
  $('slots').innerHTML = S.prog.map((l, i) => `<div class="slot ${i === S.sel && !S.run ? 'sel' : ''} ${S.run && i === S.lit ? 'lit' : ''}"><button data-when="${i}" ${S.run || S.won ? 'disabled' : ''} aria-label="第 ${i + 1} 句的条件：${WHEN[l.when]}">${WHEN[l.when]}</button><button data-slot="${i}" ${S.run || S.won ? 'disabled' : ''} aria-label="第 ${i + 1} 句：${OPS[l.op] ?? '空'}">${OPS[l.op] ?? '·'}</button></div>`).join('');
  $('palette').innerHTML = [...S.L.ops, ''].map(o => `<button data-op="${o}" title="${OPNOTE[o] ?? '清空这一格'}" ${S.run || S.won ? 'disabled' : ''}>${OPS[o] ?? '清'}</button>`).join('');
  $('sip').innerHTML = `<button id="chantB" class="hot" ${S.won ? 'disabled' : ''}>${S.run ? '停下' : '念口诀'}</button><button id="oneB" ${S.run || S.won ? 'disabled' : ''}>念一句</button>`;
}
function rewrite(f) { if (S.run || S.won) return; f(); S.fate = null; reset(); store.set('chant' + S.level, S.prog); hud(); }
function crewReport() {
  const put = rows => { $('facts').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); };
  $('answer').hidden = true; $('reveal').hidden = false; $('reveal').textContent = S.mode === 'code' ? '看答案口诀' : '看答案口令';
  if (S.mode === 'sync') { info = Algo.sync(maze); $('verdict').textContent = info.ways === 1 ? '通过：最短的走法只有一种。' : `最短的走法有 ${info.ways} 种。`; put([['房间', maze.n], ['三个你的站位组合', info.states], ['最少口令', info.steps], ['最短走法', info.ways + ' 种']]); return; }
  const me = S, it = Algo.all(maze, S.L); $('verdict').textContent = '正在把所有口诀都念一遍……'; $('facts').innerHTML = '';
  const go = () => { // in slices, so the page stays responsive
    if (S !== me) return; const t = performance.now(); let r; do r = it.next(); while (!r.done && performance.now() - t < 12);
    if (!r.done) { setTimeout(go, 0); return; }
    const { total, hits, routes } = r.value; info = r.value;
    $('verdict').textContent = routes.length === 1 ? '通过：能到家的走法只有一种。' : `能到家的走法有 ${routes.length} 种，${hits.every(h => S.L.answer.every(([op]) => h.some(l => l.op === op))) ? `但每一种都同时用到${S.L.answer.map(([op]) => OPS[op]).join('、')}。` : '不唯一。'}`;
    put([['房间', maze.n], ['口诀句数', S.L.slots], ...(S.L.dawn ? [['天亮前能念', S.L.dawn + ' 遍']] : []), ['全部口诀', total.toLocaleString('en')], ['能到家的口诀', hits.length], ['不同的走法', routes.length]]);
  }; go();
}

/* ---------- page parts ---------- */
function levels() {
  $('levels').innerHTML = LEVELS.map((l, i) => `<button data-l="${i}" class="${best[i] ? 'done' : ''}" aria-current="${S?.level === i}" title="${l.name}" aria-label="第 ${i + 1} 关 ${l.name}">${i + 1}</button>`.replace(/^/, l.mode && !LEVELS[i - 1].mode ? '<span>烈酒</span>' : '')).join('') + (S?.level === LEVELS.length ? `<button aria-current="true" data-l="${LEVELS.length}">自定</button>` : '');
}
const btn = ([a, dir], face, key) => `<button data-move="${a},${dir}" ${Maze.step(maze, S.at, a, dir) < 0 || S.won ? 'disabled' : ''} title="按键 ${key}">${face}</button>`;
function hud() {
  if (S.mode) { crewHud(); return; }
  const w = worldOf(S.at), W = maze.dims[3], label = ([a, d]) => AXES[a].go[d > 0 ? 1 : 0], m = PAD.map(padMove), up = [S.axes[2], 1], dn = [S.axes[2], -1];
  const cell = (mv, arrow, key) => btn(mv, `<b>${arrow}</b>${label(mv)}`, key);
  $('pad').innerHTML = cell(m[0], '↖', '←') + cell(m[1], '↗', '↑') + cell(up, '⤒', 'R') + cell(m[2], '↙', '↓') + cell(m[3], '↘', '→') + cell(dn, '⤓', 'F');
  $('axes').innerHTML = '<em>看得见</em>' + S.axes.map((a, i) => `<button data-swap="${i}" title="按键 ${i + 1}：和看不见的方向对调">${AXES[a].name}</button>`).join('') + `<em>看不见</em><span class="hid">${AXES[S.hidden].name}</span>`;
  const h = S.hidden, icon = d => { const n = Maze.beside(maze, S.at, h, d); return h === 3 ? (n >= 0 ? glass(worldOf(n)) : '') : `<b>${d > 0 ? '▲' : '▼'}</b>`; };
  $('sip').innerHTML = [1, -1].map(d => btn([h, d], icon(d) + AXES[h].go[d > 0 ? 1 : 0], d > 0 ? 'E' : 'Q').replace('<button', d > 0 && Maze.step(maze, S.at, h, d) >= 0 && !S.won ? '<button class="hot"' : '<button')).join('');
  $('meter').innerHTML = `<strong>${WORLDS[w].name}</strong><div class="glasses">${Array.from({ length: W }, (_, i) => glass(i, i === w)).join('')}</div><span>${moved()} 步</span>`;
  $('undo').disabled = !S.hist.length || S.won;
}
function report() {
  const one = info.complete && info.orders.length === 1;
  $('verdict').textContent = info.count === 1 && info.complete ? '通过：只有一条路线，切换顺序唯一。' : one ? `有 ${info.count} 条路线，但切换顺序只有一种。` : `不唯一：${info.complete ? '' : '至少'}有 ${info.count} 条路线、${info.orders.length} 种切换顺序。`;
  $('facts').innerHTML = [['房间', info.rooms], ['通道', info.links], ['环路', info.loops], ['最短步数', info.best.length - 1], ['不切换也能到家', info.needsSwitch ? '不能' : '能'], ['乱走平均步数', Math.round(info.wander)]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  $('reveal').hidden = false; $('answer').hidden = true;
}
function rules() {
  $('rules').hidden = !!S.mode; $('crewRules').hidden = !S.mode; if (!S.mode) return;
  $('crewRules').innerHTML = S.mode === 'sync' ? '<p>三个平行宇宙里各有一个你，墙不一样，听的口令一样。点方向就是下口令，三个你一起动，撞墙的留在原地。</p><p>家门要三个你同时站到门口才开，先到的还会被下一个口令带走。</p>'
    : `<p>你断片了，只记得住 ${S.L.slots} 句口诀，念完一遍就从头再念。三个你念的是同一套，各走各的，走到家就停。</p><dl class="ops">${S.L.ops.map(o => `<dt>${OPS[o]}</dt><dd>${OPNOTE[o]}</dd>`).join('')}</dl><p>点「每次」可以换成「撞墙才」或「走通才」，看的是上一次「走」的结果。还没走过的时候，这种句子会跳过。</p><p>一开始${S.L.ops.includes('draw') ? '脑中和地上的箭头都' : '箭头'}朝东。</p>`;
}
function loadCrew(level, back) {
  const L = LEVELS[level], old = back?.prog ?? store.get('chant' + level, null); maze = Algo.build(L); maze.linked = !L.worlds;
  S = { level, L, mode: L.mode, at: maze.starts[0], hist: [], axes: [0, 1, 3], hidden: 2, q: 0, hints: 0, won: false, dirs: Algo.ring(maze), sel: 0, pc: 0, round: 1, now: 1, run: null, fate: null, lay: 'pile' };
  S.prog = Array.from({ length: L.slots ?? 0 }, (_, i) => L.ops.includes(old?.[i]?.op) && old[i].when in WHEN ? { op: old[i].op, when: old[i].when } : { op: '', when: '' });
  S.sel = Math.max(0, S.prog.findIndex(l => !l.op)); $('home').hidden = true; document.body.dataset.mode = L.mode;
  reset(); if (L.mode === 'sync' && Array.isArray(back?.hist?.[0])) { S.hist = back.hist; S.crew.forEach((p, i) => { p.at = back.crew[i]; }); }
  dress(); levels(); hud(); rules(); crewReport(); say(L.say);
  if (gl) { root.rotation.y = 0; root.scale.set(1, 1, 1); fit(); build(!calm.matches); S.crew.forEach((p, i) => { gang[i].spot = place(p.at); }); } else say('这台设备开不了三维画面（WebGL），所以看不到迷宫。');
}
function load(level, custom, back) {
  if (S) stop(); flush();
  if (LEVELS[level]?.mode) { loadCrew(level, back); return; }
  document.body.dataset.mode = ''; $('reveal').textContent = '看答案的切换顺序';
  const L = LEVELS[level] ?? custom; maze = Maze.make(L); info = Maze.check(maze);
  S = { level, custom: level === LEVELS.length ? L : null, at: maze.start, hist: [], axes: [0, 1, 2], hidden: 3, q: 0, hints: 0, won: false, auto: 0, walk: 0, random: false };
  if (back && back.hist?.every(c => c < maze.n)) Object.assign(S, { at: back.at, hist: back.hist, axes: back.axes, hidden: back.hidden, q: back.q, hints: back.hints });
  $('home').hidden = true; dress(); levels(); hud(); rules(); report();
  say(L.say ?? `自定迷宫 ${L.dims.join('×')}，编号 ${L.seed}。`);
  if (gl) { root.rotation.y = 0; root.scale.set(1, 1, 1); build(!calm.matches); heroPos = place(S.at); fit(); } else say('这台设备开不了三维画面（WebGL），所以看不到迷宫。');
}
const custom = () => { const n = +$('cSize').value; return { dims: [n, n, n, +$('cWorlds').value], extra: +$('cExtra').value, seed: Math.max(1, Math.min(999999, Math.round(+$('cSeed').value) || 1)) }; };
const dice = () => { $('cSeed').value = 1 + Math.floor(Math.random() * 999998); load(LEVELS.length, custom()); };

/* ---------- input ---------- */
$('levels').onclick = e => { const b = e.target.closest('[data-l]'); if (b && +b.dataset.l < LEVELS.length) load(+b.dataset.l); };
$('deck').addEventListener('click', e => {
  const m = e.target.closest('[data-move]'), s = e.target.closest('[data-swap]');
  const w = e.target.closest('[data-when]'), slot = e.target.closest('[data-slot]'), op = e.target.closest('[data-op]'), again = q => document.querySelector(q)?.focus({ preventScroll: true });
  if (w) { const i = +w.dataset.when; rewrite(() => { const l = S.prog[i], k = Object.keys(WHEN); l.when = k[(k.indexOf(l.when) + 1) % 3]; }); again(`[data-when="${i}"]`); return; }
  if (slot) { S.sel = +slot.dataset.slot; hud(); again(`[data-slot="${S.sel}"]`); return; }
  if (op) { rewrite(() => { S.prog[S.sel].op = op.dataset.op; if (op.dataset.op) { const n = S.prog.findIndex(l => !l.op); S.sel = n >= 0 ? n : (S.sel + 1) % S.prog.length; } }); again(`[data-op="${op.dataset.op}"]`); return; }
  if (e.target.closest('#chantB')) { chantOn(); again('#chantB'); return; }
  if (e.target.closest('#oneB')) { if (ready()) { say(''); flush(); tick(240); again('#oneB'); } return; }
  if (m) { stop(); const key = m.dataset.move; (S.mode ? order : go)(...key.split(',').map(Number)); document.querySelector(`#deck [data-move="${key}"]:not(:disabled)`)?.focus({ preventScroll: true }); }
  if (s) swap(+s.dataset.swap);
});
$('undo').onclick = undo; $('hint').onclick = hint; $('again').onclick = () => load(S.level, S.custom); $('turn').onclick = () => turn(1); $('stagger').onclick = stagger;
$('replay').onclick = () => load(S.level, S.custom); $('next').onclick = () => S.level === LEVELS.length ? dice() : load(S.level + 1);
$('custom').onsubmit = e => { e.preventDefault(); load(LEVELS.length, custom()); $('stage').scrollIntoView({ block: 'start' }); };
$('dice').onclick = dice;
$('reveal').onclick = () => { $('answer').innerHTML = S.mode === 'code' ? `<b>${spell(S.L.answer.map(lineOf))}</b>` : S.mode ? `<b>${info.path.map(k => S.dirs[k]).map(([a, d]) => AXES[a].go[d > 0 ? 1 : 0].slice(1)).join(' ')}</b>` : info.orders.length === 1 ? trail(info.orders[0]) : (o => o.length === 1 ? '最短的走法一直清醒，不用切换。' : `最短的一种：${names(o)}`)(Maze.order(maze, info.best)); $('answer').hidden = false; $('reveal').hidden = true; };
for (const id of ['ghosts', 'sway']) { $(id).checked = store.get(id, true); $(id).onchange = () => { store.set(id, $(id).checked); if (gl) build(false); }; }
addEventListener('keydown', e => {
  if (e.target.closest?.('input,select') || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase(), i = { arrowleft: 0, a: 0, arrowup: 1, w: 1, arrowdown: 2, s: 2, arrowright: 3, d: 3 }[k];
  const mv = i !== undefined ? padMove(PAD[i]) : { r: [S.axes[2], 1], f: [S.axes[2], -1], e: [S.hidden, 1], q: [S.hidden, -1] }[k];
  if (S.mode) { if (i !== undefined && S.mode === 'sync') { e.preventDefault(); order(...mv); } else if (k === 'z' && S.mode === 'sync') undo(); else if (k === 'h') hint(); return; }
  if (mv) { e.preventDefault(); if (!e.repeat || !anims.length) { stop(); go(...mv); } }
  else if ('123'.includes(k)) swap(+k - 1);
  else if (k === 'z' || k === 'backspace') { e.preventDefault(); undo(); }
  else if (k === 'h') hint();
  else if (k === 't') turn(1);
});
let drag = null;
canvas.addEventListener('pointerdown', e => { if (gl && !S.mode) { flush(); drag = { x: e.clientX, y: e.clientY, far: false }; } });
addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag.x; if (Math.abs(d) > 7) drag.far = true; if (drag.far) root.rotation.y = d / 170; });
const drop = e => {
  if (!drag) return; const d = drag; drag = null;
  if (d.far) { const a = root.rotation.y, k = Math.round(a / (Math.PI / 2)); turn(k, a); return; }
  if (e.type !== 'pointerup' || S.won || Math.abs(e.clientY - d.y) > 7) return;
  const b = canvas.getBoundingClientRect(); caster.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, camera);
  const hits = caster.intersectObjects(root.children, true), hit = hits.find(x => x.object.userData.move) ?? hits.find(x => x.object.userData.cell !== undefined && !x.object.material.transparent) ?? hits.find(x => x.object.userData.cell !== undefined);
  if (!hit) return;
  if (hit.object.userData.move) { stop(); go(...hit.object.userData.move); } else walkTo(hit.object.userData.cell);
};
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

/* ---------- start ---------- */
if (gl) setup();
const boot = d => { load(d?.custom ? LEVELS.length : LEVELS[d?.level] ? d.level : 0, d?.custom, d); if (gl) { const ro = new ResizeObserver(fit); ro.observe($('stage')); document.fonts?.ready.then(fit); requestAnimationFrame(frame); } };
const hot = window.claude?.hot;
hot?.snapshot?.(() => S && (S.mode ? { level: S.level, prog: S.prog, hist: S.won ? [] : S.hist, crew: S.crew.map(p => p.at) } : { level: S.level, custom: S.custom, at: S.won ? maze.start : S.at, hist: S.won ? [] : S.hist, axes: S.axes, hidden: S.hidden, q: S.q, hints: S.hints }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
window.__game = { get S() { return S; }, get maze() { return maze; }, get info() { return info; }, LEVELS, padMove, PAD, flush, spot(c = S.at) { const v = place(c).project(camera), b = canvas.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; } };
}
