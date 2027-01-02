/* 搭景。全部用程序生成，没有图片文件。
   每样东西都用真实的颜色搭；材质的 opacity 不是透明度，是记号：0 表示「现在」，1 表示「从前」。
   scene.js 的最后一道后期看这个记号，决定印成单色的蓝晒，还是留着颜色。 */
const World = (() => {
  const T = THREE, X = x => x - 6.5;
  let seed = 7; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, sow = n => { seed = n; }, span = (a, b) => a + rnd() * (b - a);
  const hash = (x, y, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, z) => { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), f = x - a, g = y - b, h = z - c, s = t => t * t * (3 - 2 * t), u = s(f), v = s(g), w = s(h), m = (p, q, t) => p + (q - p) * t, H = (i, j, k) => hash(a + i, b + j, c + k); return m(m(m(H(0, 0, 0), H(1, 0, 0), u), m(H(0, 1, 0), H(1, 1, 0), u), v), m(m(H(0, 0, 1), H(1, 0, 1), u), m(H(0, 1, 1), H(1, 1, 1), u), v), w) * 2 - 1; };
  const fbm = (x, y, z = 0, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; } return s; };

  /* 雾：远处淡，深处也淡。深渊就是这样来的 */
  const fog = { lo: { value: -9 }, hi: { value: -.6 }, pit: { value: new T.Color('#0a1626') } };
  T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying float fogDepth; varying float vWy;\n#endif';
  T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nfogDepth = -mvPosition.z; { vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvWy = (modelMatrix * q).y; }\n#endif';
  T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor; varying float fogDepth; varying float vWy; uniform float fogNear; uniform float fogFar; uniform float fogLo; uniform float fogHi; uniform vec3 fogPit;\n#endif';
  T.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n{ float f = smoothstep(fogNear, fogFar, fogDepth); f = f * f * .5 + f * .5; float q = smoothstep(fogLo, fogHi, vWy); gl_FragColor.rgb = mix(fogPit, mix(gl_FragColor.rgb, fogColor, f), q); }\n#endif';
  const wire = m => { m.onBeforeCompile = s => { s.uniforms.fogLo = fog.lo; s.uniforms.fogHi = fog.hi; s.uniforms.fogPit = fog.pit; }; return m; };
  const made = new Map();
  function mat(c, past = 0, o = {}) { const k = c + past + (o.key || JSON.stringify(Object.keys(o).filter(k => k !== 'map' && k !== 'emissiveMap').map(k => [k, o[k]]))); if (!made.has(k)) { const { key, ...p } = o; const m = wire(new T.MeshStandardMaterial({ color: c, roughness: .92, metalness: 0, flatShading: true, opacity: past, ...p })); m.color.convertSRGBToLinear(); m.emissive.convertSRGBToLinear(); made.set(k, m); } return made.get(k); }

  /* 砌石的纹理 */
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.encoding = T.sRGBEncoding; return t; };
  let masonry, rockface, windows, stone; function textures() {
    if (masonry) return; sow(11);
    masonry = canvas(512, 512, (g, w, h) => { g.fillStyle = '#cfcac2'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) { let x = -span(0, 60); while (x < w) { const b = span(54, 118), v = 205 + span(-34, 34) | 0; for (const o of [0, w]) { g.fillStyle = `rgb(${v},${v - 2},${v - 7})`; g.fillRect(x + o - (o ? 0 : 0) + 2, r * 64 + 2, b - 4, 60); } g.strokeStyle = 'rgba(40,36,34,.75)'; g.lineWidth = 3; g.strokeRect(x + 1, r * 64 + 1, b - 2, 62); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x + 4, r * 64 + 4, b - 8, 3); x += b; } } for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '30,26,24' : '255,250,240'},${span(.03, .14)})`; g.fillRect(rnd() * w, rnd() * h, span(1, 5), span(1, 4)); } });
    rockface = canvas(512, 512, (g, w, h) => { g.fillStyle = '#c8c4bd'; g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { const x = rnd() * w, y = rnd() * h, l = span(20, 130); g.strokeStyle = `rgba(36,32,30,${span(.08, .34)})`; g.lineWidth = span(1, 4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * .4, y + span(-9, 9)); g.lineTo(x + l, y + span(-16, 16)); g.stroke(); } for (let i = 0; i < 4200; i++) { g.fillStyle = `rgba(${rnd() < .55 ? '30,26,24' : '255,250,240'},${span(.03, .16)})`; g.fillRect(rnd() * w, rnd() * h, span(1, 7), span(1, 4)); } });
    stone = canvas(256, 256, (g, w, h) => { g.fillStyle = '#d6d2ca'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3600; i++) { g.fillStyle = `rgba(${rnd() < .6 ? '40,34,30' : '255,250,240'},${span(.04, .2)})`; const q = span(1, 4); g.fillRect(rnd() * w, rnd() * h, q, q); } for (let i = 0; i < 9; i++) { let x = rnd() * w, y = rnd() * h; g.strokeStyle = `rgba(40,34,30,${span(.25, .5)})`; g.lineWidth = span(.8, 1.8); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += span(-16, 16), y += span(4, 16)); g.stroke(); } });
    windows = canvas(128, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) if (rnd() < .62) { g.fillStyle = `rgba(255,${190 + span(-20, 40) | 0},110,${span(.55, 1)})`; g.fillRect(x * 32 + 10, y * 32 + 9, 12, 17); } });
  }

  /* 一堆三角形 */
  class Heap {
    constructor() { this.p = []; this.c = []; this.u = []; }
    quad(a, b, c, d, col, uv) { const q = [a, b, c, a, c, d], t = [0, 1, 2, 0, 2, 3]; for (let i = 0; i < 6; i++) { this.p.push(...q[i]); const k = col[t[i]] || col[0]; this.c.push(k[0], k[1], k[2]); this.u.push(...uv[t[i]]); } }
    /* 一面墙：从 o 出发，沿 u、v 两个方向铺 n×m 格，每个点用 f 推歪一点 */
    sheet(o, u, v, n, m, f, col, uvf) { const P = [], C = [], U = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const q = [0, 1, 2].map(k => o[k] + u[k] * i / n + v[k] * j / m); P.push(f(q)); C.push(col(q)); U.push(uvf(q)); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = b + n + 1, d = a + n + 1; this.quad(P[a], P[b], P[c], P[d], [C[a], C[b], C[c], C[d]], [U[a], U[b], U[c], U[d]]); } }
    mesh(m, cast = true) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.computeVertexNormals(); const s = new T.Mesh(g, m); s.castShadow = cast; s.receiveShadow = true; return s; }
  }
  const rgb = h => { const c = new T.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), mul = (a, k) => a.map(v => v * k);

  /* 地形：格子外面往两边和往下延伸，做成一大片山崖 */
  function cliffs(rows, { past, cave, left, right, skin, top, edge, masonryAt }) {
    const W = rows[0].length, H = rows.length, FR = .95, solid = (x, y) => y < -15 || (cave && y < -5 && x > -9 - noise(y, 1, 1) * 3 && x < 16 + noise(y, 5, 1) * 3) ? false : x < 0 ? y < left(x) : x >= W ? y < right(x) : y < 0 ? rows[0][x] === '#' : y < H && rows[y][x] === '#', back = (x, y) => x < edge[0] || x > edge[1] ? 6.5 : 1.35;
    const h = new Heap(), b = new Heap(), lid = new Heap(), A = rgb(skin[0]), B = rgb(skin[1]), cap = rgb(top[0]), cap2 = rgb(top[1]);
    const push = q => { const [x, y, z] = q, k = z > .5 ? 1 : .55, deep = Math.max(0, -y) * .05; return [x + noise(x * 1.3, y * 1.3, z * 1.3 + 9) * .07 * k, y + (Math.abs(y - Math.round(y)) < .01 && y > -.5 ? noise(x * 2, 4, z * 2) * .025 : noise(x, y * 2, z + 31) * .09), z + (z > .5 ? noise(x * .9, y * .9, 3) * .1 + noise(x * 2.3, y * 2.3, 8) * .06 + deep * noise(x * .3, y * .3, 5) : 0)]; };
    const tint = q => mul(mix(A, B, .5 + .5 * noise(q[0] * .5, q[1] * .7, q[2] * .5 + 2)), (.72 + .28 * noise(q[0] * 1.7, q[1] * 1.7, 6)) * Math.max(.35, 1 - Math.max(0, 2 - q[1]) * .05));
    for (let y = -15; y < 14; y++) for (let x = -16; x < W + 16; x++) {
      if (!solid(x, y)) continue; const o = masonryAt(x, y) ? b : h, D = back(x, y), x0 = X(x) - .5, n = y < -3 || x < -3 || x > W + 2 ? 2 : 3;
      o.sheet([x0, y, FR], [1, 0, 0], [0, 1, 0], n, n, push, tint, q => [q[0] * .25, q[1] * .25]);
      const side = s => { const N = x + s, open = !solid(N, y), d2 = open ? 0 : back(N, y); if (!open && d2 >= D) return; const z1 = open ? FR : -d2, xs = x0 + (s > 0 ? 1 : 0), z0 = -D, a = s > 0 ? z1 : z0, l = s > 0 ? z0 - z1 : z1 - z0; o.sheet([xs, y, a], [0, 0, l], [0, 1, 0], 2, n, push, q => mul(tint(q), .9), q => [q[2] * .25, q[1] * .25]); };
      side(-1); side(1);
      if (!solid(x, y + 1)) { const eL = solid(x - 1, y) ? 0 : .07, eR = solid(x + 1, y) ? 0 : .07, lipc = q => mul(mix(cap, cap2, .5 + .5 * noise(q[0] * 1.5, 3, q[2] * 1.5)), .9 + .1 * noise(q[0] * 5, 1, q[2] * 5)), bump = q => [q[0], q[1] + noise(q[0] * 1.7, 7, q[2] * 1.7) * .03, q[2] + (q[2] > .6 ? noise(q[0] * 3, 2, 1) * .05 : 0)], uv = q => [q[0] * .5, q[2] * .5], drip = q => [q[0], q[1] - (q[1] < y + .99 ? .03 + .09 * Math.max(0, noise(q[0] * 3.1, y, 5)) : 0), q[2] + noise(q[0] * 3, 2, 1) * .05];
        lid.sheet([x0 - eL, y + 1.02, FR + .08], [1 + eL + eR, 0, 0], [0, 0, -(FR + .08 + D)], 3, D > 2 ? 6 : 3, bump, lipc, uv); lid.sheet([x0 - eL, y + .9, FR + .08], [1 + eL + eR, 0, 0], [0, .12, 0], 4, 1, drip, q => mul(lipc(q), .92), uv);
        if (eL) lid.sheet([x0 - eL, y + .9, -D], [0, 0, FR + .08 + D], [0, .12, 0], 2, 1, q => q, q => mul(lipc(q), .8), uv); if (eR) lid.sheet([x0 + 1 + eR, y + .9, FR + .08], [0, 0, -(FR + .08 + D)], [0, .12, 0], 2, 1, q => q, q => mul(lipc(q), .8), uv); }
    }
    const g = new T.Group(); if (h.p.length) g.add(h.mesh(mat('#ffffff', past, { key: 'rock', vertexColors: true, map: rockface }))); if (b.p.length) g.add(b.mesh(mat('#ffffff', past, { key: 'wall', vertexColors: true, map: masonry }))); g.add(lid.mesh(mat('#ffffff', past, { key: 'lid', vertexColors: true, roughness: .8 }))); return g;
  }

  /* 切过角、有点歪的石块 */
  function block(w, h, d, o = {}) {
    const g = new T.BoxGeometry(w, h, d, Math.max(2, Math.round(w * 3)), Math.max(2, Math.round(h * 3)), 3).toNonIndexed(), p = g.attributes.position, c = [], s = o.seed || 1, e = o.round || .09, A = rgb(o.c || '#c9b48f'), R = [w / 2, h / 2, d / 2];
    for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], near = q.map((v, k) => R[k] - Math.abs(v)), edges = near.filter(v => v < .01).length, cut = edges > 1 ? e * (edges - 1) * .7 : 0, n = (k, f) => noise(q[0] * f + s * 7, q[1] * f + k * 5, q[2] * f + s); p.setXYZ(i, ...q.map((v, k) => (k === 1 && v > R[1] - .01 && o.flat ? v - cut * .25 : v - Math.sign(v) * cut * (near[k] < .01 ? 1 : 0) + n(k, 2.1) * (o.rough == null ? .05 : o.rough)))); const t = .82 + .18 * n(9, 1.6) + (edges > 1 ? .14 : 0); c.push(A[0] * t, A[1] * t, A[2] * t); }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) + p.getZ(i)) * .3 + s * .37, p.getY(i) * .3 + s * .21); g.computeVertexNormals(); return g;
  }
  const put = (g, geo, m, x = 0, y = 0, z = 0, r) => { const s = new T.Mesh(geo, m); s.position.set(x, y, z); if (r) s.rotation.set(...r); s.castShadow = s.receiveShadow = true; g.add(s); return s; };

  /* 同一种材质的零件并成一块，少画很多次 */
  function fuse(g) {
    const by = new Map(); for (const m of [...g.children]) { if (m.isGroup) fuse(m); if (!m.isMesh || m.isInstancedMesh || m.children.length) continue; const k = m.material.uuid + m.castShadow; by.has(k) ? by.get(k).push(m) : by.set(k, [m]); }
    for (const L of by.values()) { if (L.length < 2) continue; const P = [], N = [], U = [], C = [], lit = L[0].material.vertexColors; for (const m of L) { m.updateMatrix(); const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix), a = q.attributes, n = a.position.count; for (const v of a.position.array) P.push(v); for (const v of a.normal.array) N.push(v); for (let i = 0; i < n * 2; i++) U.push(a.uv ? a.uv.array[i] : 0); if (lit) for (let i = 0; i < n * 3; i++) C.push(a.color ? a.color.array[i] : 1); q.dispose(); g.remove(m); m.geometry.dispose(); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); if (lit) q.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const s = new T.Mesh(q, L[0].material); s.castShadow = L[0].castShadow; s.receiveShadow = true; g.add(s); } return g;
  }

  /* 铜表盘：有路可退的时候会亮 */
  function dial(past, r = .2) { const g = new T.Group(), brass = mat('#d9a441', past, { key: 'brass', metalness: .55, roughness: .38, flatShading: false }), glow = wire(new T.MeshStandardMaterial({ color: '#20160a', emissive: '#ffb648', emissiveIntensity: 0, opacity: 1, roughness: .6 })); put(g, new T.TorusGeometry(r, r * .17, 8, 26), brass); const face = put(g, new T.CircleGeometry(r * .92, 24), glow, 0, 0, -.01); const hand = new T.Group(); g.add(hand); hand.position.z = .03; put(hand, new T.BoxGeometry(r * .13, r * .8, .02), brass, 0, r * .34); put(hand, new T.BoxGeometry(r * .5, r * .13, .02), brass, r * .22); g.userData = { glow, hand, face }; return g; }

  function thing(o, past, i) { // 石头、石板、桥心石。原点在左下那一格的底面中央
    const g = new T.Group(), sand = past ? '#d8b98a' : '#b9a88c', w = mat('#ffffff', past, { key: 'block', vertexColors: true, map: stone }); let d;
    if (o.k === 'stone') { put(g, block(.93, .93, 1.25, { seed: i + 3, c: past ? '#d09a62' : '#c2ab86', round: .16, rough: .07 }), w, 0, .47); d = dial(past, .21); d.position.set(0, .48, .69); }
    else if (o.look === 'heart') { put(g, block(.96, .98, 1.7, { seed: 5, c: '#8f9499', round: .1 }), w, 0, .49); const brass = mat('#e0aa45', past, { key: 'brass', metalness: .55, roughness: .38, flatShading: false }); put(g, new T.TorusGeometry(.3, .045, 8, 40), brass, 0, .5, .88); put(g, new T.TorusGeometry(.16, .03, 8, 30), brass, 0, .5, .88); }
    else { const L = o.w, c = (L - 1) / 2; put(g, block(L - .04, .66, 2.0, { seed: i + 11, c: sand, rough: .035 }), mat('#ffffff', past, { key: 'block', vertexColors: true, map: stone }), c, .36); put(g, block(L + .02, .26, 2.34, { seed: i + 17, c: past ? '#e6cfa4' : '#cfc2aa', rough: .02, flat: 1, round: .05 }), w, c, .87); for (let k = 0; k < L * 2; k++) put(g, block(.2, .42, .2, { seed: k + i, c: sand, rough: .01, round: .04 }), w, -.25 + k * .5, 1.18, -1.02); put(g, block(L, .13, .28, { seed: i + 2, c: past ? '#e6cfa4' : '#cfc2aa', rough: .01, round: .03 }), w, c, 1.45, -1.02); d = dial(past, .2); d.position.set(c, .42, 1.03); }
    if (d) { g.add(d); g.userData.dial = d; } g.traverse(m => { m.castShadow = true; }); return fuse(g);
  }

  /* 人：短大衣、毛线帽、背一个木头底片匣。永远带着颜色 */
  function person(ghost) {
    const g = new T.Group(), body = new T.Group(), m = (c, o) => mat(c, 1, { flatShading: false, ...o }); g.add(body); const coat = m(ghost ? '#27496b' : '#27496b'), dark = m('#1b222c'), skin = m('#e7b48e'), wool = m('#d5432f', { roughness: 1 }), wood = m('#a8713a'), brass = m('#e0aa45', { metalness: .5, roughness: .4 });
    const legs = [-1, 1].map(s => { const l = new T.Group(); l.position.set(0, .34, s * .085); put(l, new T.CylinderGeometry(.06, .055, .32, 8), dark, 0, -.15); put(l, new T.BoxGeometry(.19, .08, .1), m('#3a2a20'), .03, -.31); body.add(l); return l; });
    put(body, new T.CylinderGeometry(.13, .215, .4, 12), coat, 0, .48); put(body, new T.CylinderGeometry(.1, .135, .1, 12), coat, 0, .71); put(body, new T.TorusGeometry(.105, .045, 8, 18), wool, 0, .76, 0, [Math.PI / 2, 0, 0]); put(body, new T.SphereGeometry(.125, 16, 12), skin, .012, .88); put(body, new T.SphereGeometry(.138, 16, 10, 0, 7, 0, 1.55), wool, -.005, .9); put(body, new T.TorusGeometry(.125, .03, 8, 18), m('#b93323'), 0, .905, 0, [Math.PI / 2, 0, 0]); put(body, new T.SphereGeometry(.045, 8, 8), m('#f5e9d2'), -.01, 1.055);
    for (const s of [-1, 1]) put(body, new T.SphereGeometry(.014, 6, 6), dark, .128, .89, s * .045);
    const arms = [-1, 1].map(s => { const a = new T.Group(); a.position.set(0, .68, s * .15); put(a, new T.CylinderGeometry(.045, .05, .28, 8), coat, 0, -.13); put(a, new T.SphereGeometry(.045, 8, 8), skin, 0, -.29); body.add(a); return a; });
    const box = new T.Group(); box.position.set(-.235, .58, 0); body.add(box); put(box, new T.BoxGeometry(.17, .36, .3), wood); for (const y of [-.17, .17]) put(box, new T.BoxGeometry(.18, .03, .31), brass, 0, y); const glow = wire(new T.MeshStandardMaterial({ color: '#3a2408', emissive: '#ffc163', emissiveIntensity: 1.5, opacity: 1 })); for (const s of [1, -1]) { put(box, new T.CircleGeometry(.085, 20), glow, 0, .02, s * .153, [0, s > 0 ? 0 : Math.PI, 0]); put(box, new T.TorusGeometry(.088, .014, 6, 22), brass, 0, .02, s * .153); } put(box, new T.CircleGeometry(.085, 20), glow, -.087, .02, 0, [0, -Math.PI / 2, 0]);
    body.scale.setScalar(1.12); g.userData = { body, legs, arms, glow, box }; return fuse(g);
  }

  /* 大家伙：几百块石头，各有一个倒下的位置和一个站好的位置。set(t) 从废墟走到完好 */
  function giant(list, past, m) {
    const g = new T.InstancedMesh(block(1, 1, 1, { c: '#ffffff', seed: 4, rough: .03, round: .05 }), m, list.length), o = new T.Object3D(), c = new T.Color(); o.rotation.order = 'ZYX'; g.castShadow = false; g.receiveShadow = true; g.frustumCulled = false;
    list.forEach((b, i) => g.setColorAt(i, c.set(b.c).convertSRGBToLinear().multiplyScalar(.86 + .28 * hash(i, 3, 1))));
    const back = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; let last = -1;
    g.userData.set = t => { if (t === last) return; last = t; list.forEach((b, i) => { const k = Math.min(1, Math.max(0, t * 1.9 - b.at * .9)), e = k <= 0 ? 0 : k >= 1 ? 1 : back(k), a = (1 - e) * (1 - k); for (let n = 0; n < 3; n++) o.position.setComponent(n, b.r[n] + (b.p[n] - b.r[n]) * e); o.position.x += Math.sin(k * 6.3 + i) * a * 1.4 * (k > 0); o.position.z += Math.sin(k * 3.14) * 2.4; o.rotation.set(b.q[0] * (1 - e), (b.y || 0) + b.q[1] * (1 - e), (b.z || 0) + b.q[2] * (1 - e)); o.scale.set(...b.s); o.updateMatrix(); g.setMatrixAt(i, o.matrix); }); g.instanceMatrix.needsUpdate = true; };
    g.userData.set(past ? 1 : 0); return g;
  }
  function viaduct(keep) { // 背后横跨整座峡谷的高架桥
    sow(21); const L = [], Z = -12, S = 9.4, add = (x, y, s, c, at, z = 0) => { const low = y < keep[Math.abs(Math.round(x / S)) % keep.length] + span(-.8, .8); L.push({ p: [x, y, Z], s, c, z, at, r: low ? [x, y, Z] : [x + span(-3, 3), -17 - rnd() * 8, Z + span(-1, 4)], q: low ? [0, 0, 0] : [span(-3, 3), span(-3, 3), span(-3, 3)] }); };
    const top = 9.4; for (let k = -3; k <= 3; k++) { const x = k * S + .4; for (let j = 0; j < 26; j++) { const y = -14 + j * .92, w = 3.1 - j * .03; for (let i = 0; i < 2; i++) add(x + (i - .5) * w / 2 + (j % 2 ? .14 : -.14), y, [w / 2 - .04, .88, 2.8], j > 23 ? '#dcc59a' : '#c4a982', .1 + (y + 14) / 34 + rnd() * .1); } if (k < 3) for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14, r = (S - 2.4) / 2 + .35; add(x + S / 2 - Math.cos(a) * r, top + Math.sin(a) * r, [.86, .92, 2.6], '#d9bd8c', .6 + Math.sin(a) * .2 + rnd() * .05, Math.PI - a); } for (const e of [-1, 1]) for (let j = 0; j < 4; j++) add(x + e * (.95 + j * .32), top + 1.3 + j * .95, [1.1 + j * .62, .92, 2.4], '#c9ae85', .7 + j * .06); for (let i = 0; i < 6; i++) add(x + (i - 2.5) * S / 6 + S / 2, top + 4.9, [S / 6 - .05, .85, 3.1], '#e2cb9d', .86 + rnd() * .08); for (let i = 0; i < 12; i++) add(x + (i - 5.5) * S / 12 + S / 2, top + 5.65, [.46, .6, .4], '#d9bd8c', .95); }
    return L;
  }
  function spire() { // 倒在城里的高塔
    sow(33); const L = [], C = [1.6, 0, -13], R = 3.3, base = 1.2, cut = 4.2; for (let j = 0; j < 21; j++) for (let i = 0; i < 16; i++) { const a = Math.PI * 2 * (i + (j % 2) / 2) / 16; if (Math.sin(a) < -.45) continue; const gap = j > 2 && j < 19 && i % 4 === 1 && j % 4 > 1, r = R - j * .055 + (j % 7 === 6 ? .25 : 0), y = base + j * .86, p = [C[0] + Math.cos(a) * r, y, C[2] + Math.sin(a) * r]; if (gap) continue; const up = y - cut, low = up < (Math.cos(a * 2) + 1) * .7, far = up > 6.4 ? 1 : 0, t = 1.57 + (far ? .2 : .05), lx = Math.cos(a) * r, lie = [C[0] - 3.3 - up * Math.sin(t) - far * 1.3 + lx * Math.cos(t), 6.3 + lx * Math.sin(t) + up * Math.cos(t) * .7 - far * .9, p[2] + .6]; const lost = rnd() < .14; L.push({ p, y: -a + Math.PI / 2, s: [1.32, .83, .62], c: j % 7 === 6 ? '#e7c98d' : j > 18 ? '#d99f6a' : '#cf9f78', at: .1 + j / 26 + rnd() * .06, r: low ? p : lost ? [lie[0] + span(-2, 2), -2 - rnd() * 3, p[2] + span(0, 3)] : lie, q: low ? [0, 0, 0] : [span(-.12, .12) + (lost ? 2 : 0), 0, t + span(-.12, .12)] }); }
    return L;
  }

  const ridge = (past, z, base, amp, s, c, snow) => { // 远山
    const h = new Heap(), N = 90, M = 7, w = Math.abs(z) * 2.7 + 60, y = (i, j) => base - j * 2.6 + (j ? 0 : 0) + Math.max(0, 1 - j * .16) * amp * (Math.abs(fbm(i * .11 + s, j * .2, s)) * 2.1 + .12) * (j < 6 ? 1 : 0), P = (i, j) => [(i / N - .5) * w + noise(i, j, s) * w / N * .6, y(i, j), z + j * 2.2 + noise(i * .7, j, s + 4) * 1.5], A = rgb(c), B = rgb(snow), col = p => mix(A, B, Math.min(1, Math.max(0, (p[1] - base - amp * .25) / (amp * .5) + noise(p[0] * .4, p[1] * .4, s) * .5)));
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = P(i, j + 1), b = P(i + 1, j + 1), d = P(i + 1, j), e = P(i, j); h.quad(a, b, d, e, [col(a), col(b), col(d), col(e)], [[0, 0], [1, 0], [1, 1], [0, 1]]); } return h.mesh(mat('#ffffff', past, { key: 'ridge', vertexColors: true }), false);
  };
  function town(past) { // 背后的城
    sow(51); const g = new T.Group(), N = 74, walls = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat('#ffffff', past, { key: 'house', emissive: past ? '#ffb45e' : '#000000', emissiveMap: windows, emissiveIntensity: past ? .9 : 0, map: rockface }), N), roofs = new T.InstancedMesh(new T.ConeGeometry(.76, 1, 4, 1).rotateY(Math.PI / 4), mat('#ffffff', past, { key: 'roof' }), N), o = new T.Object3D(), c = new T.Color(), wc = ['#e9d3aa', '#e3b48c', '#d98f6c', '#f0e3c4', '#c9cfc0'], rc = ['#b5482f', '#cf6a3a', '#3f6f79', '#a63c3c', '#7c5a86'];
    for (let i = 0; i < N; i++) { const z = -4.5 - (i / N) ** 1.2 * 30, x = span(-1, 1) * (11 + Math.abs(z) * .95), w = span(1.5, 2.9), h = span(1.4, 3.6) + Math.abs(z) * .11, y = -1.2 + span(-.5, 1.2) + Math.abs(x) * .05 - (Math.abs(z) < 9 ? 1.4 : 0), lean = past ? 0 : span(-.07, .07), hh = past ? h : h * span(.45, 1); o.position.set(x, y + hh / 2, z); o.scale.set(w, hh, w * .9); o.rotation.set(0, span(-.3, .3), lean); o.updateMatrix(); walls.setMatrixAt(i, o.matrix); walls.setColorAt(i, c.set(wc[i % 5]).convertSRGBToLinear().multiplyScalar(past ? 1 : .45)); const rh = past || rnd() < .8 ? span(1, 1.7) : .12; o.position.y = y + hh + rh / 2; o.scale.set(w * 1.02, rh, w * .96); o.updateMatrix(); roofs.setMatrixAt(i, o.matrix); roofs.setColorAt(i, c.set(past ? rc[i % 5] : '#e8eef2').convertSRGBToLinear()); }
    for (const m of [walls, roofs]) { m.receiveShadow = true; m.frustumCulled = false; g.add(m); } return g;
  }
  function bunting(g, a, b, n, sag) { const cs = ['#e2533a', '#f2b233', '#2f8f9d', '#f4ead2', '#d8699a'], geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([-.16, 0, 0, .16, 0, 0, 0, -.4, 0], 3)); geo.computeVertexNormals(); for (let i = 1; i < n; i++) { const t = i / n, m = put(g, geo, mat(cs[i % 5], 1, { side: T.DoubleSide }), a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t, [.1, 0, span(-.15, .15)]); m.castShadow = false; } }
  function tree(past, s) { const g = new T.Group(), bark = mat(past ? '#6b4630' : '#4a4642', past); put(g, new T.CylinderGeometry(.06, .13, 1.5, 6), bark, 0, .75); for (let i = 0; i < 5; i++) { const a = i * 1.3 + s; put(g, new T.CylinderGeometry(.02, .05, .9, 5), bark, Math.cos(a) * .25, 1.45 + i * .1, Math.sin(a) * .2, [Math.sin(a) * .8, 0, -Math.cos(a) * .8]); } if (past) for (let i = 0; i < 7; i++) put(g, new T.IcosahedronGeometry(span(.35, .62), 0), mat(['#e58a2c', '#f2b233', '#d9622b'][i % 3], 1), span(-.6, .6), span(1.6, 2.5), span(-.4, .4)); return g; }

  function build(L) { // 一关的两套布景
    textures(); const city = L.place === 'city', out = { N: new T.Group(), P: new T.Group() }, W = L.w, hl = L.now.filter(r => r[0] === '#').length, hr = L.now.filter(r => r[W - 1] === '#').length;
    const left = x => city ? hl + (x < -2 ? 1 : 0) + (x < -5 ? 2 : 0) + (x < -9 ? 2 : 0) : hl + (x < -2 ? 1 : 0) + (x < -5 ? 1 : 0) + (x < -8 ? 2 : 0), right = x => { const k = x - W; return city ? hr + (k > 1 ? 1 : 0) + (k > 4 ? 2 : 0) : hr + (k > 1 ? 1 : 0) + (k > 5 ? 1 : 0) + (k > 8 ? 2 : 0); };
    for (const past of [0, 1]) {
      const g = past ? out.P : out.N, rows = past ? L.past : L.now;
      g.add(cliffs(rows, { past, cave: !city, left, right, edge: city ? [1, 4.5] : [2, 10], skin: past ? (city ? ['#d9ab78', '#b9825a'] : ['#c98f5e', '#8d6a63']) : (city ? ['#a39c94', '#6f6d70'] : ['#8d8a88', '#5c5f68']), top: past ? (city ? ['#dcc492', '#c79f6c'] : ['#a9a056', '#8c8a45']) : ['#f3f7f9', '#dfe9ef'], masonryAt: (x, y) => city || (x > 2 && x < 11) }));
      if (L.place === 'gorge') { const m = giant(viaduct([-9, 9.5, 5, 11]), past, mat('#ffffff', past, { key: 'giant', map: stone })); g.add(m); if (!past) out.giant = m; g.add(ridge(past, -34, -7, 8.5, 3, past ? '#6b6f8c' : '#4b525c', past ? '#f6c79a' : '#eef3f6'), ridge(past, -62, -5, 16, 9, past ? '#8d86a5' : '#5c636d', past ? '#ffd9ae' : '#f2f6f8')); }
      else { const m = giant(spire(), past, mat('#ffffff', past, { key: 'giant', map: stone })); g.add(m); if (!past) out.giant = m; g.add(town(past), ridge(past, -58, -4, 13, 5, past ? '#7f93a8' : '#56606a', past ? '#fff0d8' : '#f2f6f8')); const top = new T.Group(); top.position.set(1.6, 18.72, -13); put(top, new T.SphereGeometry(2.3, 20, 10, 0, 7, 0, 1.57), mat('#2f8f9d', past, { metalness: .3, roughness: .5 })); for (let i = 0; i < 3; i++) put(top, new T.TorusGeometry(2.1 - i * .28, .1, 8, 50), mat('#f0b84c', past, { key: 'brass2', metalness: .5, roughness: .35, flatShading: false }), 0, 3.6, 0, [i * .9, i * .8, 0]); put(top, new T.SphereGeometry(.55, 16, 12), wire(new T.MeshStandardMaterial({ color: '#fff2c8', emissive: '#ffc861', emissiveIntensity: 2.2, opacity: past })), 0, 3.6); g.add(top); if (!past) { out.crown = top; top.scale.setScalar(.001); } }
      if (past) { if (city) { bunting(g, [-7.5, 7.6, -1.6], [-1, 6.6, -2.4], 16, 1.1); bunting(g, [-1, 6.6, -2.4], [7, 9.3, -2], 18, 1.3); bunting(g, [-9, 6.5, -5], [8, 8.6, -6], 30, 2); } else { bunting(g, [-9, 9.4, -2.6], [-3.6, 7.2, -1.2], 12, .8); } }
      sow(61 + past); for (const [x, y, z, s] of city ? [[-8.6, left(-3), -1.6, 1.15], [9.3, right(W + 1) + 0, -1.8, 1]] : [[-6.1, hl, -2.6, 1.1], [7.2, hr, -3.0, 1.25], [-8.6, left(-3), -2, 1.4]]) { const t = tree(past, x); t.position.set(x, y, z); t.scale.setScalar(s); g.add(t); }
    }
    for (const past of [0, 1]) { const w = new T.Mesh(new T.PlaneGeometry(600, 120), mat('#223044', past)); w.position.set(0, -72, -74); (past ? out.P : out.N).add(w); } // 山脚以下一律是黑的，不漏天光
    const pit = new T.Group(); out.pit = pit; if (L.id === 'theft') { sow(77); for (let i = 0; i < 70; i++) { const s = span(.3, 1.7), far = rnd() < .6; put(pit, block(s, s * .7, s, { seed: i, c: '#8a8580' }), mat('#ffffff', 0, { key: 'block', vertexColors: true, map: stone }), span(-12, 12), -14.1 + s * .2, far ? span(-8, -2) : span(-1.6, -.9) + (i % 3 ? 0 : 2.6), [span(-.4, .4), span(0, 3), span(-.4, .4)]); } put(pit, block(44, 1, 14, { seed: 9, c: '#77747a', rough: .12 }), mat('#ffffff', 0, { key: 'block', vertexColors: true, map: stone }), 0, -14.55, -4.4); pit.visible = false; }
    fuse(out.N); fuse(out.P); fuse(pit); return out;
  }
  return { X, build, thing, person, dial, fog, mat, wire, rnd, sow, span, noise, block };
})();
