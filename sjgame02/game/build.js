/* 万屋归一 · the thirty-six rooms as geometry. Each room becomes one mesh with its light and shade worked out per corner.
   Inside a room: x -2.2..2.2, y 0..3, z -1.7 (back wall) .. 1.7 (open front). */
const Build = (() => {
  const RW = 4.4, RH = 3, RD = 3.4, X = RW / 2, Z = RD / 2;
  const lin = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => (v / 255) ** 2.2); };
  const seeded = s => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // open half-sphere directions for corner shading
  const DOME = Array.from({ length: 14 }, (_, i) => { const t = (i + .5) / 14, a = i * 2.39996, s = Math.sqrt(t); return [Math.cos(a) * s, Math.sin(a) * s, Math.sqrt(1 - t)]; });

  class Kit {
    constructor(seed = 1) { this.p = []; this.n = []; this.c = []; this.g = []; this.i = []; this.occ = []; this.lights = []; this.flares = []; this.rnd = seeded(seed); this.sky = 1; }
    patch(o, u, v, col, { nu = 1, nv = 1, g = 0, top } = {}) { // o + s*u + t*v, normal u x v
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, a = lin(col), b = top ? lin(top) : a, k = this.p.length / 3;
      for (let t = 0; t <= nv; t++) for (let s = 0; s <= nu; s++) { const S = s / nu, V = t / nv; for (let d = 0; d < 3; d++) { this.p.push(o[d] + u[d] * S + v[d] * V); this.n.push(n[d] / l); this.c.push(a[d] + (b[d] - a[d]) * V); } this.g.push(g); }
      for (let t = 0; t < nv; t++) for (let s = 0; s < nu; s++) { const q = k + t * (nu + 1) + s; this.i.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); }
      return this;
    }
    box(x, y, z, w, h, d, col, o = {}) { // x, z centre; y underside
      const r = o.r || 0, c = Math.cos(r), s = Math.sin(r), R = (a, b, e) => [x + a * c + e * s, y + b, z - a * s + e * c], V = (a, b, e) => [a * c + e * s, b, -a * s + e * c], W = w / 2, D = d / 2, q = { g: o.g, top: o.top }, seg = o.seg || 0, n = L => seg ? Math.max(1, Math.round(L / seg)) : 1;
      this.patch(R(-W, 0, D), V(w, 0, 0), V(0, h, 0), col, { ...q, nu: n(w), nv: n(h) }); this.patch(R(W, 0, -D), V(-w, 0, 0), V(0, h, 0), col, q);
      this.patch(R(W, 0, D), V(0, 0, -d), V(0, h, 0), col, { ...q, nu: n(d), nv: n(h) }); this.patch(R(-W, 0, -D), V(0, 0, d), V(0, h, 0), col, { ...q, nu: n(d), nv: n(h) });
      this.patch(R(-W, h, D), V(w, 0, 0), V(0, 0, -d), o.cap || o.top || col, { g: o.g, nu: n(w), nv: n(d) }); this.patch(R(-W, 0, -D), V(w, 0, 0), V(0, 0, d), col, { g: o.g });
      if (!o.no && !o.g) { const e = Math.abs(c) * W + Math.abs(s) * D, f = Math.abs(s) * W + Math.abs(c) * D; this.occ.push([x - e, y, z - f, x + e, y + h, z + f]); }
      return this;
    }
    tube(a, b, r, col, { r2 = r, n = 10, g = 0, no, caps = 1, top } = {}) { // between two points
      const d = b.map((v, k) => v - a[k]), L = Math.hypot(...d) || 1, w = d.map(v => v / L), t = Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
      let u = x(t, w); const ul = Math.hypot(...u); u = u.map(v => v / ul); const v = x(w, u), ca = lin(col), cb = top ? lin(top) : ca, sl = (r - r2) / L;
      let k = this.p.length / 3; for (let e = 0; e < 2; e++) for (let i = 0; i <= n; i++) { const A = i / n * 6.28319, c = Math.cos(A), s = Math.sin(A), R = e ? r2 : r, P = e ? b : a; for (let q = 0; q < 3; q++) { this.p.push(P[q] + (u[q] * c + v[q] * s) * R); this.c.push((e ? cb : ca)[q]); } const m = [0, 1, 2].map(q => u[q] * c + v[q] * s + w[q] * sl), ml = Math.hypot(...m); m.forEach(q => this.n.push(q / ml)); this.g.push(g); }
      for (let i = 0; i < n; i++) this.i.push(k + i, k + i + 1, k + n + 2 + i, k + i, k + n + 2 + i, k + n + 1 + i);
      if (caps) for (const e of [0, 1]) { const R = e ? r2 : r, P = e ? b : a; if (R < .01) continue; k = this.p.length / 3; const N = w.map(q => e ? q : -q); this.p.push(...P); this.n.push(...N); this.c.push(...(e ? cb : ca)); this.g.push(g); for (let i = 0; i <= n; i++) { const A = i / n * 6.28319; for (let q = 0; q < 3; q++) this.p.push(P[q] + (u[q] * Math.cos(A) + v[q] * Math.sin(A)) * R); this.n.push(...N); this.c.push(...(e ? cb : ca)); this.g.push(g); } for (let i = 1; i <= n; i++) e ? this.i.push(k, k + i, k + i + 1) : this.i.push(k, k + i + 1, k + i); }
      if (!no && !g) this.occ.push([0, 1, 2].map(q => Math.min(a[q], b[q]) - (q === 1 ? 0 : Math.max(r, r2) * .8)).concat([0, 1, 2].map(q => Math.max(a[q], b[q]) + (q === 1 ? 0 : Math.max(r, r2) * .8))));
      return this;
    }
    cyl(x, y, z, r, h, col, o = {}) { return this.tube([x, y, z], [x, y + h, z], r, col, o); }
    ball(x, y, z, r, col, { sy = 1, sx = 1, sz = 1, g = 0, n = 12, no, from = 0, to = 1, a0 = 0, a1 = 6.28319, inside } = {}) {
      const c = lin(col), m = Math.max(4, Math.round(n * .6)), k = this.p.length / 3;
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = (from + (to - from) * j / m) * Math.PI, a = a0 + (a1 - a0) * i / n, q = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)], e = inside ? -1 : 1; this.p.push(x + q[0] * r * sx, y + q[1] * r * sy, z + q[2] * r * sz); const N = [q[0] / sx, q[1] / sy, q[2] / sz], l = Math.hypot(...N); this.n.push(...N.map(v => e * v / l)); this.c.push(...c); this.g.push(g); }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = k + j * (n + 1) + i, t = [q, q + 1, q + n + 2, q, q + n + 2, q + n + 1]; this.i.push(...(inside ? t.reverse() : t)); }
      if (!no && !g) this.occ.push([x - r * sx * .7, y - r * sy * .7, z - r * sz * .7, x + r * sx * .7, y + r * sy * .7, z + r * sz * .7]);
      return this;
    }
    light(x, y, z, col, k = 1, fall = .35) { if (this.lights.length < 3) this.lights.push({ p: [x, y, z], c: lin(col).map(v => v * k), f: fall }); return this; }
    flare(x, y, z, col, s = 1) { this.flares.push({ p: [x, y, z], c: col, s }); return this; }
    /* shade every corner: how closed-in it is, and how much of each lamp it can see */
    bake() {
      const N = this.p.length / 3, aux = new Float32Array(N * 4), occ = this.occ, hit = (o, d, far) => { for (const b of occ) { let a = 0, e = far; for (let k = 0; k < 3 && a <= e; k++) { if (Math.abs(d[k]) < 1e-6) { if (o[k] < b[k] || o[k] > b[k + 3]) { a = 1; e = 0; } } else { let p = (b[k] - o[k]) / d[k], q = (b[k + 3] - o[k]) / d[k]; if (p > q) [p, q] = [q, p]; if (p > a) a = p; if (q < e) e = q; } } if (a <= e && e > .02) return a; } return -1; };
      for (let i = 0; i < N; i++) {
        if (this.g[i] >= 1) { aux.set([1, 1, 1, 1], i * 4); continue; }
        const n = [this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]], o = [0, 1, 2].map(k => this.p[i * 3 + k] + n[k] * .035), t = Math.abs(n[1]) > .8 ? [1, 0, 0] : [0, 1, 0], u = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]], ul = Math.hypot(...u), U = u.map(v => v / ul), V = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]];
        let open = 0; for (const d of DOME) { const r = [0, 1, 2].map(k => U[k] * d[0] + V[k] * d[1] + n[k] * d[2]), h = hit(o, r, 1.5); open += h < 0 ? 1 : Math.min(1, h / 1.5) * .8; }
        aux[i * 4 + 3] = .22 + .78 * (open / DOME.length) ** 1.15;
        this.lights.forEach((L, q) => { let s = 0; for (const j of [[0, 0, 0], [.13, .05, .1], [-.13, -.05, .1], [.04, .12, -.12]]) { const e = L.p.map((v, k) => v + j[k] - o[k]), l = Math.hypot(...e); s += hit(o, e.map(v => v / l), l - .28) < 0 ? 1 : 0; } aux[i * 4 + q] = s / 4; });
      }
      return aux;
    }
  }

  /* ---- colours of the four houses ---- */
  const P = [
    { wall: '#86a9ba', wain: '#587b8e', floor: '#64808e', trim: '#cfe3ea', wood: '#4d626d', cloth: '#dfeaf0', metal: '#9fb6c0', cut: '#17323f', amb: ['#2b4e63', '#6d93a6'], sky: ['#0d2b3a', '#3f7184'], lamp: '#bfe4f5' },
    { wall: '#eeb6a7', wain: '#cf7f74', floor: '#a9604f', trim: '#ffe0a3', wood: '#7c3f37', cloth: '#b3263f', metal: '#ffcf7a', cut: '#4b1f26', amb: ['#7d4047', '#e29c8d'], sky: ['#4a1e33', '#e98d7f'], lamp: '#ffe9c4' },
    { wall: '#b04355', wain: '#7c2538', floor: '#8c4b2c', trim: '#ffb765', wood: '#64301e', cloth: '#d8a24a', metal: '#d98e3f', cut: '#35091a', amb: ['#571628', '#b2464c'], sky: ['#2b0615', '#8c1f3c'], lamp: '#ffab52' },
    { wall: '#57473f', wain: '#3a2f2a', floor: '#40342e', trim: '#8b684f', wood: '#211a17', cloth: '#6b5a50', metal: '#6a5c55', cut: '#120c0a', amb: ['#3a2f3c', '#8d7689'], sky: ['#0c0810', '#4b3340'], lamp: '#ff8a3c' },
  ];
  const SKIN = '#f0bd97', RED = '#d6293e';

  /* ---- things ---- */
  const person = (b, x, y, z, { coat = '#2f4f63', hair = '#2a2028', scarf = RED, sit = 0, r = 0, glasses, white, apron, h = 1, tail = 1 } = {}) => {
    const c = Math.cos(r), s = Math.sin(r), R = (a, k, e) => [x + (a * c + e * s) * h, y + k * h, z + (-a * s + e * c) * h], up = sit ? .1 : .34, top = up + (sit ? .62 : .74);
    if (!sit) for (const e of [-.1, .1]) b.tube(R(e, 0, 0), R(e, .4, 0), .075 * h, '#241d24', { n: 8 }).tube(R(e, 0, .02), R(e, .07, .1), .085 * h, '#15110f', { n: 8, no: 1 });
    else for (const e of [-.12, .12]) b.tube(R(e, up + .12, .1), R(e, up + .1, .42), .09 * h, '#241d24', { n: 8 }).tube(R(e, up + .1, .42), R(e, up - .3, .46), .07 * h, '#241d24', { n: 8 });
    b.tube(R(0, up, 0), R(0, top, 0), .3 * h, coat, { r2: .165 * h, n: 14 });
    if (apron) b.tube(R(0, up + .02, .03), R(0, top - .2, .03), .285 * h, apron, { r2: .2 * h, n: 14, no: 1 });
    for (const e of [-1, 1]) b.tube(R(e * .17, top - .06, 0), R(e * .29, up + .26, .12), .07 * h, coat, { n: 8, no: 1 }).ball(...R(e * .29, up + .23, .13), .065 * h, SKIN, { n: 8, no: 1 });
    b.ball(...R(0, top + .2, .01), .2 * h, SKIN, { n: 14 }).ball(...R(0, top + .245, -.035), .215 * h, hair, { n: 14, sy: .92, no: 1, to: .62 });
    b.ball(...R(0, top + .2, -.07), .195 * h, hair, { n: 12, no: 1 });
    for (const e of [-.07, .07]) b.ball(...R(e, top + .19, .195), .022 * h, '#1b1210', { n: 6, no: 1, g: .2 });
    if (glasses) for (const e of [-.075, .075]) b.tube(R(e, top + .19, .2), R(e, top + .19, .215), .055 * h, '#e9f4f7', { n: 10, no: 1, g: .3 });
    if (white) b.ball(...R(0, top + .09, .12), .1 * h, '#f4f2ee', { n: 8, no: 1, sy: .7 });
    if (scarf) { b.tube(R(0, top - .035, 0), R(0, top + .06, 0), .165 * h, scarf, { n: 12, no: 1, r2: .15 * h }); if (tail) b.tube(R(.1, top + .01, .13), R(.15, top - .36, .2), .05 * h, scarf, { n: 6, no: 1 }); }
  };
  const BOOKS = ['#c8443f', '#e0a63a', '#3f7fb0', '#4b8c5c', '#8a5aa0', '#d47a4a', '#3e6a74', '#b5566e', '#d9cfa8'];
  const shelf = (b, x, w, p, order) => { // a tall case; `order` is the row at eye height, 0 is a gap
    const z = -Z + .24; b.box(x, 0, z, w, 2.25, .06, p.wood).box(x - w / 2, 0, z + .14, .07, 2.3, .4, p.wood).box(x + w / 2, 0, z + .14, .07, 2.3, .4, p.wood);
    [0, .55, 1.1, 1.68, 2.25].forEach(y => b.box(x, y, z + .14, w, .06, .4, p.wood));
    const row = (y, list, tall) => list.forEach((v, k) => { if (v) b.box(x - w / 2 + .12 + k * (w - .2) / list.length + .02, y + .06, z + .16, (w - .2) / list.length * .82, tall * (v < 0 ? .7 + b.rnd() * .3 : 1), .28, v < 0 ? ['#6d5b4c', '#8b7a66', '#54636b', '#7b4a44'][Math.floor(b.rnd() * 4)] : BOOKS[v - 1]); });
    row(1.1, order || [], .44); for (const y of [0, .55, 1.68]) row(y, Array.from({ length: 12 }, () => b.rnd() < .8 ? -1 : 0), .4);
  };
  const clockFace = (b, x, y, z, t, rim) => { b.tube([x, y, z], [x, y, z + .05], .3, rim, { n: 24 }).tube([x, y, z + .05], [x, y, z + .06], .25, '#fdf6e3', { n: 24, no: 1, g: .45 }); const H = a => [x + Math.sin(a), y + Math.cos(a)], hand = (a, l, w) => b.tube([x, y, z + .075], [x + Math.sin(a) * l, y + Math.cos(a) * l, z + .075], w, '#1b1412', { n: 6, no: 1 }); hand(t / 720 * 6.28319, .13, .02); hand(t % 60 / 60 * 6.28319, .2, .014); };
  const tallClock = (b, x, p, t) => { const z = -Z + .3; b.box(x, 0, z, .74, .3, .46, p.wood).box(x, .3, z, .56, 1.15, .36, p.wood).box(x, 1.45, z, .76, .8, .44, p.wood).box(x, 2.25, z, .6, .14, .36, p.wood).box(x, .42, z + .19, .36, .9, .02, '#0d0b0c', { no: 1 }).tube([x, 1.3, z + .22], [x + .05, .72, z + .22], .012, p.metal, { no: 1 }).tube([x + .05, .68, z + .21], [x + .05, .68, z + .24], .09, p.metal, { n: 14, no: 1 }); clockFace(b, x, 1.86, z + .2, t, p.metal); };
  const desk = (b, x, z, p, w = 1.3) => { b.box(x, .72, z, w, .07, .7, p.wood); for (const e of [-1, 1]) b.box(x + e * (w / 2 - .18), 0, z, .3, .72, .6, p.wood); };
  const sheet = (b, x, z, w, h, d) => { b.box(x, 0, z, w, h, d, '#dbe8ee', { seg: .3 }); for (let k = -2; k <= 2; k++) b.tube([x + k * w / 5, h * .9, z + d / 2 + .01], [x + k * w / 5 + .03, .02, z + d / 2 + .07], .045, '#cfdfe7', { n: 6, no: 1 }); };
  const barrel = (b, x, y, z, r, p) => { b.tube([x, y + r, z - .45], [x, y + r, z], r * .86, p.wood, { r2: r, n: 14 }).tube([x, y + r, z], [x, y + r, z + .45], r, p.wood, { r2: r * .86, n: 14 }); for (const e of [-.3, 0, .3]) b.tube([x, y + r, z + e - .03], [x, y + r, z + e + .03], r * 1.02, p.metal, { n: 14, no: 1, caps: 0 }); };
  const jar = (b, x, y, z, seal = '#c8323c') => { b.ball(x, y + .3, z, .34, '#7b4b33', { sy: .95, n: 16 }).cyl(x, y + .52, z, .17, .14, '#6a3f2b', { n: 14 }).ball(x, y + .68, z, .2, seal, { sy: .55, n: 12 }).cyl(x, y + .5, z, .19, .035, '#e9d3a0', { n: 12, no: 1 }); b.box(x, y + .2, z + .33, .2, .24, .02, '#f2e5c4', { no: 1 }); };
  const cup = (b, x, z, w) => { const c = ['#8fd6f5', '#ff9d92', '#e23a62', '#b98352'][w]; b.cyl(x, 0, z, .05, .62, '#2a2126', { n: 8 }).cyl(x, .62, z, .27, .045, '#3a2c2c', { n: 16 }).cyl(x, .665, z, .085, .02, '#f3fbff', { n: 12, no: 1, g: .5 }).cyl(x, .68, z, .014, .14, '#f3fbff', { n: 6, no: 1, g: .5 }).tube([x, .82, z], [x, 1.0, z], .05, c, { r2: .11, n: 14, no: 1, g: .9 }).flare(x, .95, z, c, 1.1); };
  const plant = (b, x, y, z, s, leaf, pot = '#a4583c') => { b.tube([x, y, z], [x, y + .26 * s, z], .13 * s, pot, { r2: .18 * s, n: 12 }); for (let k = 0; k < 9; k++) { const a = k * 2.4, l = (.3 + b.rnd() * .3) * s; b.tube([x, y + .24 * s, z], [x + Math.cos(a) * l * .7, y + .24 * s + l, z + Math.sin(a) * l * .6], .035 * s, leaf, { r2: .008, n: 5, no: 1 }); } };
  const moonflower = (b, x, y, z, open) => { b.tube([x, y, z], [x, y + .22, z], .16, '#5b7480', { r2: .21, n: 14 }); let q = [x, y + .2, z]; for (const s of [[.05, .22, 0], [-.07, .2, .03], [.03, .2, .02]]) { const t = q.map((v, k) => v + s[k]); b.tube(q, t, .022, '#4e8a6b', { n: 6, no: 1 }); q = t; } for (const [a, h] of [[.5, .3], [2.6, .42], [4.2, .55]]) b.tube([x, y + h, z], [x + Math.cos(a) * .24, y + h + .1, z + Math.sin(a) * .2], .05, '#3f7a5c', { r2: .005, n: 5, no: 1 });
    if (open) { for (let k = 0; k < 7; k++) { const a = k * .8976; b.tube(q, [q[0] + Math.cos(a) * .2, q[1] + .09, q[2] + Math.sin(a) * .17 + .05], .03, '#ffffff', { r2: .075, n: 7, no: 1, g: .95 }); } b.ball(q[0], q[1] + .05, q[2] + .05, .05, '#fff2b0', { g: 1, n: 8 }).flare(q[0], q[1] + .08, q[2] + .1, '#e6f6ff', 2.6); } else b.ball(q[0], q[1] + .05, q[2], .06, '#dfeee6', { sy: 1.8, n: 8, no: 1 }); };
  const scope = (b, x, y, z, p, { gold, wash } = {}) => { const c = gold ? '#ffc861' : p.metal; for (const a of [.5, 2.6, 4.7]) b.tube([x, y + .95, z], [x + Math.cos(a) * .5, y, z + Math.sin(a) * .42], .04, p.wood, { n: 6 }); b.ball(x, y + 1, z, .13, c, { n: 10 }).tube([x - .5, y + .72, z + .1], [x + .62, y + 1.72, z - .12], .13, c, { r2: .17, n: 16 }).tube([x + .6, y + 1.7, z - .12], [x + .72, y + 1.81, z - .14], .2, c, { n: 16 }).tube([x - .5, y + .72, z + .1], [x - .66, y + .58, z + .13], .06, '#1d1a1c', { n: 10 }); if (wash) [[-.3, '#ffe2b0'], [-.02, '#e9f0f2'], [.26, '#f08a7a'], [.48, '#7fb0c4']].forEach(([t, k], i) => b.box(x + t, y + .55 + t * .9, z + .1, .2, .42 - i * .04, .03, k)); };
  const windowPane = (b, x, y, w, h, p, { glow = .8, round, snow = 1 } = {}) => { const z = -Z + .03; if (round) b.tube([x, y, z - .01], [x, y, z + .02], w, p.sky[1], { n: 26, no: 1, g: glow }).tube([x, y, z], [x, y, z + .06], w * 1.13, p.trim, { n: 26, no: 1 }).tube([x, y, z + .05], [x, y, z + .07], w, p.sky[1], { n: 26, no: 1, g: glow }).box(x, y - w, z + .08, .05, w * 2, .03, p.trim, { no: 1 }).box(x, y - .025, z + .08, w * 2, .05, .03, p.trim, { no: 1 }); else { b.patch([x - w / 2, y, z], [w, 0, 0], [0, h, 0], p.sky[1], { g: glow, top: p.sky[0] }); for (const [a, c, d, e] of [[x - w / 2, y, .08, h], [x + w / 2, y, .08, h], [x, y, .05, h]]) b.box(a, c, z + .04, d, e, .08, p.trim, { no: 1 }); for (const c of [y - .04, y + h * .55, y + h]) b.box(x, c, z + .04, w + .1, .06, .1, p.trim, { no: 1 }); if (snow) b.box(x, y + .02, z + .08, w, .05, .08, '#f4fbff', { no: 1, g: .25 }); } };
  const lantern = (b, x, y, z, s = 1) => { b.tube([x, y + .3 * s, z], [x, RH, z], .01, '#2a1214', { n: 4, no: 1 }).ball(x, y, z, .24 * s, '#ff4a3a', { sy: .82, g: .85, n: 14 }).cyl(x, y + .17 * s, z, .1 * s, .06, '#ffcf6b', { n: 10, no: 1, g: .4 }).cyl(x, y - .24 * s, z, .1 * s, .05, '#ffcf6b', { n: 10, no: 1, g: .4 }).tube([x, y - .24 * s, z], [x, y - .5 * s, z], .018, '#ffb04a', { n: 5, no: 1, g: .3 }).flare(x, y, z, '#ff6a3c', 1.9 * s); };
  const fireplace = (b, x, p, lit) => { const z = -Z + .24; b.box(x - .55, 0, z, .26, 1.2, .48, p.wain).box(x + .55, 0, z, .26, 1.2, .48, p.wain).box(x, 1.05, z, 1.5, .2, .56, p.trim).box(x, 0, z - .18, .84, 1.05, .06, '#0d0908').box(x, 1.25, z - .06, .9, 1.75, .3, p.wain); for (const [a, e] of [[-.2, .1], [.16, -.06], [0, .04]]) b.tube([x + a - .2, .1, z + .05 + e], [x + a + .2, .14, z + .12 - e], .06, lit ? '#3a1408' : '#1b1513', { n: 7 }); if (lit) { for (const [a, h, k] of [[-.16, .42, '#ff7a1f'], [.02, .62, '#ffb02e'], [.19, .36, '#ff5a1a'], [-.04, .34, '#ffe27a']]) b.tube([x + a, .12, z + .08], [x + a * .7, .12 + h, z + .08], .1, k, { r2: .004, n: 7, no: 1, g: 1 }); b.flare(x, .42, z + .2, '#ff8a2c', 3.2); } };
  const rubble = (b, x, z, n, c, s = 1) => { for (let k = 0; k < n; k++) b.box(x + (b.rnd() - .5) * s, 0, z + (b.rnd() - .5) * .9, .12 + b.rnd() * .26, .07 + b.rnd() * .2, .12 + b.rnd() * .24, c[k % c.length], { r: b.rnd() * 3 }); };
  const crate = (b, x, y, z, w, h, d, c, t, r = 0) => b.box(x, y, z, w, h, d, c, { r }).box(x, y + h * .44, z, w + .02, h * .12, d + .02, t, { r, no: 1 });
  const ladder = (b, y0, y1, p) => { const x = -1.72, z = .5; for (const e of [-.2, .2]) b.tube([x + e, y0, z], [x + e, y1, z], .035, p.trim, { n: 6 }); for (let y = y0 + .2; y < y1 - .05; y += .32) b.tube([x - .2, y, z], [x + .2, y, z], .024, p.trim, { n: 5, no: 1 }); };
  const alarm = (b, x) => b.cyl(x, RH - .1, .2, .13, .1, '#fff3ea', { n: 14, no: 1 }).ball(x, RH - .11, .2, .04, '#ff2b2b', { g: 1, n: 8 }).flare(x, RH - .13, .22, '#ff2b2b', .55);

  /* ---- one room ---- `way`: {l, r, u, d} each '', 'open' or 'shut'; `f` the flags */
  function room(k, w, way, f) {
    const p = P[w], b = new Kit(w * 97 + k.charCodeAt(0)), ruin = w === 3, top = 'AOT'.includes(k), cellar = 'CUD'.includes(k), noRoof = k === 'T' || (ruin && top) || k === 'O', glass = k === 'G';
    const wall = cellar ? ['#5c7480', '#a8716a', '#7a3a3a', '#3b322f'][w] : p.wall, wain = cellar ? ['#465c68', '#8a5450', '#5e2830', '#2a2321'][w] : p.wain, S = .28, h = k === 'T' ? .9 : RH;
    // floor boards
    for (let i = 0; i < 6; i++) b.patch([-X, 0, Z - i * RD / 6], [RW, 0, 0], [0, 0, -RD / 6], i % 2 ? p.floor : shade(p.floor, cellar ? .94 : .9), { nu: 16, nv: 2 });
    b.occ.push([-X - .2, -.3, -Z, X + .2, 0, Z]);
    const jag = x => ruin ? (top ? .7 : 2.1) + Math.abs(Math.sin(x * 2.3 + k.charCodeAt(0)) * .75) + (Math.sin(x * 7.1) * .18) : h;
    if (k !== 'T') { // back wall in strips, so that a burnt one can be ragged
      for (let i = 0; i < 16; i++) { const x = -X + i * RW / 16, H = cellar ? RH : jag(x); b.patch([x, 0, -Z], [RW / 16, 0, 0], [0, .85, 0], wain, { nv: 3 }).patch([x, .85, -Z], [RW / 16, 0, 0], [0, H - .85, 0], wall, { nv: 7 }); if (ruin && !cellar) b.box(x + RW / 32, H - .02, -Z - .05, RW / 16, .05, .14, '#0e0a09', { no: 1 }); }
      b.occ.push([-X, 0, -Z - .2, X, ruin && !cellar ? 1.8 : RH, -Z]); if (!cellar) b.box(0, .83, -Z + .03, RW, .07, .06, p.trim, { no: 1 }).box(0, 0, -Z + .03, RW, .13, .05, p.trim, { no: 1 });
    } else { for (let x = -X + .1; x <= X; x += .42) if (!(ruin && b.rnd() < .3)) b.box(x, 0, -Z + .1, .07, .9, .07, p.trim); b.box(0, .9, -Z + .1, RW, .09, .14, p.trim).box(0, .98, -Z + .1, RW, .05, .12, '#f4fbff', { no: 1, g: .2 }); }
    for (const [e, state] of [[-1, way.l], [1, way.r]]) { // side walls, with a doorway when there is a way through
      const x = e * X, H = k === 'T' ? 0 : ruin && !cellar ? 1.9 : RH, side = (z0, z1, y0, y1) => { if (y1 <= y0) return; const n = Math.max(1, Math.round((z1 - z0) / S)), m = Math.max(1, Math.round((y1 - y0) / S)); e < 0 ? b.patch([x, y0, z1], [0, 0, z0 - z1], [0, y1 - y0, 0], wall, { nu: n, nv: m }) : b.patch([x, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], wall, { nu: n, nv: m }); b.occ.push([x - .06 + e * .1, y0, z0, x + .06 + e * .1, y1, z1]); };
      if (!H) continue;
      if (state === 'open') { side(-Z, -.35, 0, H); side(.8, Z, 0, H); side(-.35, .8, Math.min(2.08, H), H); for (const z of [-.37, .82]) b.box(x, 0, z, .16, 2.1, .1, p.trim); b.box(x, 2.08, .22, .16, .1, 1.3, p.trim); } else side(-Z, Z, 0, H);
    }
    if (!noRoof) { b.patch([-X, RH, -Z], [RW, 0, 0], [0, 0, RD], shade(wall, .8), { nu: 14, nv: 8 }); b.occ.push([-X, RH, -Z, X, RH + .2, Z]); if (!cellar) for (const x of [-1.1, 1.1]) b.box(x, RH - .13, 0, .14, .13, RD, p.wood); else if (k !== 'U') for (const x of [-1.2, 0, 1.2]) b.box(x, RH - .16, 0, .2, .16, RD, p.wood); }
    // ladder shaft
    const hole = (y, lid) => { if (lid) { b.box(-1.72, y, .5, .86, .05, .86, p.wood, { no: 1 }); for (const e of [-.2, .2]) b.box(-1.72 + e, y + .05, .5, .1, .025, .86, p.metal, { no: 1 }); b.tube([-1.8, y + .1, .72], [-1.64, y + .1, .72], .025, p.metal, { n: 6, no: 1 }); } else { b.box(-1.72, y, .5, .94, .035, .94, p.trim, { no: 1 }).box(-1.72, y + .02, .5, .8, .02, .8, '#050304', { no: 1 }); } };
    if (way.d) hole(.0, way.d === 'shut'); if (way.u && !noRoof) hole(RH - .05, way.u === 'shut');
    if (way.d === 'open') ladder(b, way.u === 'open' ? 0 : .02, way.u === 'open' ? RH : .75, p); else if (way.u === 'open') ladder(b, 0, RH + (noRoof ? .5 : 0), p);
    INSIDE[k](b, w, p, f); if (way.cup !== undefined) cup(b, 1.78, .95, way.cup); if (way.cup2 !== undefined) cup(b, 1.25, 1.2, way.cup2);
    if (w === 1 && 'CSHO'.includes(k)) alarm(b, .3);
    return b;
  }
  const shade = (c, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');

  const INSIDE = {
    H(b, w, p, f) {
      const T = [695, 715, 640, 675][w]; tallClock(b, -.95, p, T);
      // front door, in the back wall
      if (w < 3) { b.box(.25, 0, -Z + .05, 1.3, 2.35, .08, p.trim).box(.25, 0, -Z + .1, 1.1, 2.2, .06, ['#3c5a69', '#8d2438', '#a8202f', '#000000'][w]); for (const e of [-.27, .27]) b.box(.25 + e, .25, -Z + .14, .36, .8, .03, shade(['#3c5a69', '#8d2438', '#a8202f'][w], 1.25), { no: 1 }).box(.25 + e, 1.2, -Z + .14, .36, .75, .03, p.sky[1], { no: 1, g: f.dawn ? 1 : .55 }); b.ball(.3, 1.1, -Z + .18, .05, p.metal, { n: 8 }); } else { b.box(-.38, 0, -Z + .05, .12, 2.1, .12, '#0e0a09').box(.88, 0, -Z + .05, .12, 1.7, .12, '#0e0a09').patch([-.32, 0, -Z + .02], [1.14, 0, 0], [0, 1.9, 0], '#08060c', { g: 1, top: '#2c1b2e' }); }
      if (w === 0) { b.box(1.35, 0, -1.25, .8, .85, .5, p.wood).box(1.35, .85, -1.25, .9, .05, .56, p.trim).box(1.25, .9, -1.2, .34, .015, .22, '#fff8e6', { r: .2, no: 1, g: .35 }); sheet(b, .55, .35, .01, .01, .01); windowPane(b, 1.45, 1.35, .9, 1.1, p); b.light(1.3, 2.1, .2, '#a9dcf5', 2.6, .22).light(-.4, 2.4, 1.3, '#d8eef8', 1.1, .3); }
      if (w === 1) { b.box(1.25, 0, -.75, 1.2, .95, .6, p.cloth).box(1.25, .95, -.75, 1.34, .07, .72, p.trim).box(1.55, 1.02, -.7, .28, .2, .2, '#fff3dc').box(.5, .75, -1.35, .2, .5, .16, '#2a1518').box(.5, 1.25, -1.33, .34, .09, .2, '#2a1518'); b.box(1.5, 1.75, -Z + .05, 1.1, .85, .04, '#fff1de', { no: 1 }).tube([1.25, 2.02, -Z + .09], [1.8, 2.36, -Z + .09], .018, '#e85b4a', { r2: .09, n: 8, no: 1 }); for (const x of [-1.1, .1]) b.cyl(x, 0, .85, .035, .85, p.metal, { n: 8 }).ball(x, .9, .85, .07, p.metal, { n: 8 }); let q = [-1.1, .8, .85]; for (let i = 1; i <= 6; i++) { const t = [-1.1 + i * .2, .8 - Math.sin(i / 6 * Math.PI) * .22, .85]; b.tube(q, t, .03, p.cloth, { n: 6, no: 1 }); q = t; } b.light(-.9, 2.7, .6, p.lamp, 2.2, .25).light(1.3, 2.7, .5, p.lamp, 2.2, .25); }
      if (w === 2) { lantern(b, -.1, 2.25, .1); lantern(b, 1.55, 2.3, -.2, .8); b.cyl(.62, 0, -.35, .09, .62, p.wood, { n: 10 }).cyl(.62, .62, -.35, .82, .07, '#c43a3a', { n: 26 }); for (let i = 0; i < 7; i++) { const a = i * .9 + .2, r = .5; b.cyl(.62 + Math.cos(a) * r, .69, -.35 + Math.sin(a) * r, .13, .03, '#fff6ea', { n: 14, no: 1 }); b.ball(.62 + Math.cos(a) * r, .73, -.35 + Math.sin(a) * r, .08, ['#e9a24a', '#7fa35b', '#d9603a', '#f4e3b8'][i % 4], { n: 8, sy: .5, no: 1 }); } b.ball(.62, .76, -.35, .17, '#f2c877', { sy: .45, n: 12, no: 1 }); for (const a of [.3, 2.2, 3.5, 5.4]) b.cyl(.62 + Math.cos(a) * 1.05, 0, -.35 + Math.sin(a) * .8, .17, .42, p.wood, { n: 10 }); for (const x of [-.48, .98]) b.box(x, .7, -Z + .1, .2, 1.3, .02, '#e8242f', { no: 1, g: .3 }); b.light(-.1, 2.1, .2, p.lamp, 2.6, .25).light(1.5, 2.2, .1, '#ff7a4a', 1.6, .3); }
      if (w === 3) { b.tube([-.1, 0, .2], [1.95, 1.9, -1.1], .12, p.wood, { n: 6 }).tube([.9, 0, -.2], [1.6, 2.4, -1.3], .09, p.wood, { n: 6 }); rubble(b, 1.1, -.5, 12, ['#2a211e', '#3b302b', '#1a1412'], 1.8); b.light(.5, 2.8, 1.2, '#b9aae2', 2.6, .17).light(-1.9, .6, .2, '#ff7a30', .9, .5); }
      if (f.lit) b.light(0, 2.2, .8, '#ffe0a8', 1.4, .3);
    },
    S(b, w, p, f) {
      const order = Story.SHELVES[w] || Array(9).fill(0); shelf(b, -.95, 1.15, w === 3 ? { ...p, wood: '#15100e' } : p, w === 3 ? [-1, 0, 0, -1, 0, 0, 0, -1, 0] : order);
      if (w === 0) { fireplace(b, .25, p, false); sheet(b, 1.4, -.75, 1.25, .82, .8); b.box(1.35, 1.7, -Z + .05, .75, .6, .05, p.trim, { no: 1 }).box(1.35, 1.76, -Z + .08, .62, .48, .03, '#24485a', { no: 1, g: .3 }).tube([1.15, 1.85, -Z + .11], [1.52, 2.1, -Z + .11], .006, '#e8f7ff', { r2: .03, n: 6, no: 1, g: 1 }); for (let i = 0; i < 26; i++) b.box(-.22 + (i % 13) * .055 - (i % 13 > 12 ? 9 : 0), 2.42 - Math.floor(i / 13) * .2, -Z + .03, .012, .13, .01, '#ffffff', { no: 1, g: .7 }); b.light(1.9, 2.3, .9, '#a9dcf5', 2.4, .24).light(-.6, 2.5, 1.2, '#d8eef8', 1.2, .3); }
      if (w === 1) { fireplace(b, .25, p, false); desk(b, 1.4, -.85, p); b.box(1.4, .79, -.85, .62, .42, .34, '#fff7ea', { no: 1, g: .15 }).box(1.4, .84, -.83, .4, .2, .2, '#ece0c6').box(1.4, 1.75, -Z + .05, .8, .95, .05, p.metal, { no: 1 }).box(1.4, 1.81, -Z + .08, .66, .83, .03, '#5d2430', { no: 1 }).ball(1.4, 2.28, -Z + .1, .13, SKIN, { sz: .3, no: 1 }).box(1.4, 1.83, -Z + .1, .36, .3, .03, '#e7ecef', { no: 1 }); for (const x of [-.45, .95]) b.cyl(x, 0, .55, .035, .85, p.metal, { n: 8 }).ball(x, .9, .55, .07, p.metal, { n: 8 }); let q = [-.45, .8, .55]; for (let i = 1; i <= 6; i++) { const t = [-.45 + i * .233, .8 - Math.sin(i / 6 * Math.PI) * .22, .55]; b.tube(q, t, .03, p.cloth, { n: 6, no: 1 }); q = t; } b.light(-.8, 2.7, .6, p.lamp, 2.2, .25).light(1.3, 2.7, .5, p.lamp, 2.2, .25); }
      if (w === 2) { fireplace(b, .25, p, true); desk(b, 1.35, -.55, p, 1.2); b.box(.83, 0, -.3, .2, .06, .2, BOOKS[6], { no: 1 }).box(1.35, .79, -.5, .34, .05, .26, BOOKS[1], { r: .2, no: 1 }).cyl(1.75, .79, -.7, .09, .03, '#2f5b46', { n: 10 }).cyl(1.75, .8, -.7, .02, .34, p.metal, { n: 6 }).tube([1.75, 1.12, -.7], [1.75, 1.28, -.7], .2, '#3f8f63', { r2: .09, n: 14, g: .8 }).flare(1.75, 1.12, -.65, '#ffd890', 1.6); person(b, 1.3, .3, -1.02, { coat: '#54707c', hair: '#f1efec', scarf: null, sit: 1, glasses: 1, white: 1 }); b.box(1.3, 0, -1.15, .5, .42, .45, p.wood); b.light(.25, .7, -.6, '#ff9a44', 2.2, .3).light(1.7, 1.5, -.2, '#ffdf9e', 1.8, .4).light(-.8, 2.6, 1, p.lamp, 1.1, .3); }
      if (w === 3) { fireplace(b, .25, { ...p, trim: '#2a211e' }, true); b.cyl(-.5, 0, -.9, .1, .22, '#7a6a5a', { n: 8 }); desk(b, 1.4, -.85, { wood: '#15100e' }, 1.1); b.box(1.4, .8, -.8, .32, .015, .24, '#cdb58f', { r: .4, no: 1, g: .2 }); rubble(b, 1.2, .3, 8, ['#2a211e', '#1a1412'], 1.6); b.light(.25, .6, -.7, '#ff8430', 3.2, .28).light(.6, 2.8, 1.3, '#8f83b8', .9, .22); }
    },
    G(b, w, p, f) {
      const pane = ['#8fc3d6', '#f6c9b4', '#e8896a', '#3a2c38'][w]; // glass back
      for (let i = 0; i < 5; i++) { const x = -1.76 + i * .88; if (w < 3 || i % 3) b.patch([x - .4, .95, -Z + .04], [.8, 0, 0], [0, 1.95, 0], pane, { g: w === 3 ? .35 : .72, top: p.sky[0] }); b.box(x + .44, .85, -Z + .07, .06, w === 3 ? 1.3 + (i * 37 % 10) / 12 : 2.15, .08, p.trim, { no: 1 }); } for (const y of [1.6, 2.3]) if (w < 3) b.box(0, y, -Z + .07, RW, .04, .06, p.trim, { no: 1 });
      b.box(.2, .62, -.6, 1.7, .08, .9, p.wood); for (const x of [-.5, .9]) for (const z of [-.95, -.25]) b.box(x, 0, z, .09, .62, .09, p.wood);
      if (w < 2) { moonflower(b, .2, .7, -.75, f.bloom); for (const [x, z, r] of [[-.45, -.4, .6], [-.2, -.85, -.5], [.55, -.4, -.7], [.8, -.8, .4], [.05, -.32, .1]]) b.box(x, .7, z, .03, .26, .03, p.metal, { no: 1 }).box(x, .9, z, .22, .22, .025, '#eafaff', { r, no: 1, g: .55 }); }
      if (w === 0) { plant(b, 1.45, 0, -1.1, 1.3, '#5c7f78', '#6b838d'); plant(b, 1.85, 0, -.6, .8, '#5c7f78', '#6b838d'); b.light(.2, 2.7, -.6, f.bloom ? '#dff4ff' : '#a9dcf5', f.bloom ? 3.6 : 2.4, .26).light(1.6, 2.4, 1.2, '#9fd0e6', 1, .3); if (f.bloom) b.light(.2, 1.5, -.3, '#ffffff', 1.6, .5); }
      if (w === 1) { b.box(1.5, .0, -1.1, .07, 1.1, .07, p.metal).box(1.5, 1.05, -1.08, .72, .5, .05, '#fff1de', { no: 1 }).box(1.5, 1.34, -1.05, .5, .05, .02, p.cloth, { no: 1 }).box(1.5, 1.2, -1.05, .36, .04, .02, '#c9907f', { no: 1 }); b.light(.2, 2.7, -.5, p.lamp, f.bloom ? 2.8 : 1.9, .26).light(1.5, 2.5, 1, '#ffb59c', 1.1, .3); if (f.bloom) b.light(.2, 1.5, -.3, '#ffffff', 1.6, .5); }
      if (w === 2) { moonflower(b, .2, .7, -.75, true); plant(b, -.35, .7, -.6, .9, '#4f8f5a'); plant(b, .8, .7, -.6, 1, '#5f9f4a'); b.cyl(.72, 0, .5, .24, .5, '#2a1a1a', { n: 14 }).cyl(.72, .5, .5, .26, .05, '#3a2424', { n: 14 }).box(.72, .14, .73, .2, .2, .03, '#ff8a2c', { g: 1 }).flare(.72, .25, .8, '#ff8a2c', 1.5); b.box(1.45, 0, -.72, .55, .45, .5, p.wood).box(1.45, .45, -.94, .55, .75, .08, p.wood); person(b, 1.45, .35, -.66, { coat: '#6a7f4a', hair: '#e4e0da', scarf: null, sit: 1, white: 1, apron: '#3e5a4a' }); if (f.lit) lantern(b, -.6, 2.3, .2); b.light(.72, .9, .9, '#ff9a4a', 1.8, .4).light(.2, 2.5, -.3, '#ffd9b0', 2.0, .28).light(-.6, 2.2, .4, f.lit ? '#ffb070' : '#ff7a5a', f.lit ? 2.4 : .7, .3); }
      if (w === 3) { b.tube([.2, .7, -.75], [.28, 1.15, -.72], .03, '#0e0a09', { n: 6 }); b.cyl(.2, .7, -.75, .18, .2, '#2c2320', { n: 12 }); rubble(b, .8, .4, 9, ['#9fb4c8', '#6e7f92', '#2a211e'], 2); for (const [x, s] of [[-.6, .5], [1.5, .8]]) b.ball(x, 0, -1.1, s, '#cfd6e6', { sy: .3, n: 14 }); b.light(.4, 2.9, .6, '#b9aae2', 2.8, .17).light(1.9, 1.4, .3, '#ff7a30', .5, .6); }
    },
    C(b, w, p, f) {
      for (const [x, y] of [[-.55, 0], [1.75, 0]]) barrel(b, x, y, -1.1, .42, p); if (w !== 3) barrel(b, -.55, .84, -1.1, .36, p);
      b.cyl(.65, 0, -.75, .48, .5, ['#6a828d', '#b57d70', '#7a4636', '#3a302c'][w], { n: 18 });
      if (w === 1) { b.box(.65, .5, -.75, .8, .95, .7, '#fff2df', { no: 1, g: .12 }); b.box(.65, 1.45, -.75, .86, .05, .76, p.metal); } jar(b, .65, .5, w === 1 ? -.38 : -.75, w === 1 ? '#f5d28a' : w === 2 ? '#d8a24a' : '#c8323c');
      if (w === 1) b.box(.65, .12, -.24, .5, .2, .02, '#fff5e4', { no: 1, g: .4 });
      if (w === 0) { b.cyl(1.55, 0, .15, .05, .6, p.wood).cyl(1.55, .6, .15, .22, .05, p.wood, { n: 14 }).cyl(1.55, .65, .15, .1, .015, '#fff1cf', { n: 14, no: 1, g: .5 }); b.light(.4, 2.5, .5, '#a9dcf5', 2.2, .3).light(.65, 1.5, .1, '#e6f6ff', 1.1, .6); }
      if (w === 1) b.light(.65, 2.7, .1, '#fff0d4', 2.8, .3).light(-.7, 2.6, .6, p.lamp, 1.4, .35); if (w === 2) { b.cyl(-.1, 2.3, .3, .1, .2, '#ffcf7a', { g: 1, n: 10 }).flare(-.1, 2.4, .35, '#ffab52', 1.8); b.light(-.1, 2.3, .4, p.lamp, 2.6, .28); }
      if (w === 3) { if (!f.gone) person(b, 1.1, .12, -.25, { coat: '#4b4450', hair: '#3a2f33', sit: 1, r: -.5 }); rubble(b, -.3, .2, 7, ['#2a211e', '#1a1412'], 1.4); for (const x of [.3, .55, 1.6]) b.cyl(x, 0, .35, .07, .3, '#5b4a3a', { n: 8 }); b.light(-.4, 2.8, .8, '#b9aae2', 2.7, .2).light(1.3, 1.6, 1, '#ffc79a', 1.5, .45); }
    },
    U(b, w, p, f) {
      b.tube([.1, 1.25, -Z + .02], [.1, 1.25, -Z + .1], 1.02, ['#3c525e', '#7c4844', '#4f2430', '#211a18'][w], { n: 30, no: 1 }).tube([.1, 1.25, -Z + .1], [.1, 1.25, -Z + .12], .86, '#05080a', { n: 30, no: 1 });
      for (const y of [2.5, 2.72]) b.tube([-X, y, -1.35], [X, y, -1.35], .07, w === 0 ? '#e3f2f8' : p.metal, { n: 8 });
      if (w === 0) { b.cyl(.6, .12, -.75, .5, 1.25, '#5f5148', { n: 18 }).ball(.6, 1.37, -.75, .5, '#6b5c52', { sy: .45, n: 18 }).tube([.6, 1.5, -.75], [.6, 2.5, -1.3], .09, p.metal, { n: 10 }).box(.6, .35, -.24, .46, .42, .08, '#1a1413').box(.6, .41, -.2, .34, .3, .03, f.thaw ? '#ff9a2e' : '#0a0808', { no: 1, g: f.thaw ? 1 : 0 }); for (const a of [-.3, .3]) b.box(.6 + a, 0, -.75, .1, .14, .6, '#2b2422'); b.tube([.2, 1.05, -.3], [.2, 1.05, -.24], .1, '#e8eef0', { n: 14, no: 1 }); if (f.thaw) b.flare(.6, .55, -.1, '#ff8a2c', 3).light(.6, .8, .3, '#ff9440', 3.2, .3); if (f.lit) b.cyl(-.5, 1.6, -1.4, .12, .2, '#ffe1a0', { g: 1, n: 10 }).flare(-.5, 1.7, -1.3, '#ffc46a', 2); b.light(-.8, 2.5, .8, '#a9dcf5', 1.8, .3).light(1.6, 2.2, 1.1, '#9fd0e6', .9, .35); } else {
        b.patch([-X, .22, Z], [RW, 0, 0], [0, 0, -RD], ['', '#8a5a62', '#6a2f44', '#3a3448'][w], { nu: 12, nv: 8, g: .28 }); for (let i = 0; i < 9; i++) b.box(-1.5 + b.rnd() * 3.2, .225, -1.1 + b.rnd() * 2.4, .5, .004, .02, '#ffffff', { no: 1, g: .5 });
        if (w === 1) b.light(.1, 2.3, .6, '#ffb59c', 1.9, .3); if (w === 2) { for (const x of [.2, .75, 1.3]) jar(b, x, .1, -.7, '#e9d3a0'); b.light(.3, 2.4, .7, p.lamp, 1.9, .3); } if (w === 3) { b.tube([-.5, .1, .4], [1.7, 2.5, -1], .15, p.wood, { n: 6 }).tube([1.9, 0, .2], [.2, 1.9, -1.1], .11, p.wood, { n: 6 }); b.light(-.4, 2.7, .9, '#b9aae2', 2.7, .2); } }
    },
    D(b, w, p, f) {
      b.box(.7, .78, -1.15, 1.7, .08, .72, p.wood); for (const x of [0, 1.4]) b.box(x, 0, -1.15, .1, .78, .6, p.wood);
      if (w === 0) { for (const [x, c] of [[.1, '#d8e6ea'], [.95, '#d8e6ea'], [1.35, '#d8e6ea']]) b.box(x, .86, -1.1, .34, .07, .46, c); b.box(.62, .86, -1.12, .36, .24, .3, '#1a1e22'); let q = [-1.1, 2.25, -1.2]; for (let i = 1; i <= 8; i++) { const t = [-1.1 + i * .38, 2.25 - Math.sin(i / 8 * Math.PI) * .16, -1.2]; b.tube(q, t, .01, '#f5f5f5', { n: 4, no: 1 }); if (i < 8) b.box(t[0], t[1] - .34, t[2], .24, .32, .015, '#ffe9df', { no: 1, g: .12 }); q = t; } b.cyl(.3, 2.62, -.2, .1, .22, '#ff2b2b', { g: 1, n: 10 }).flare(.3, 2.66, -.15, '#ff2b2b', 2.6).light(.3, 2.5, 0, '#ff3a2e', 3.4, .24).light(-1, 1.8, 1.4, '#7f4a5c', 1, .4); }
      if (w === 1) { for (const [x, h] of [[.2, 1], [1.15, .92]]) person(b, x, .86 - .86, -.35, { coat: '#d9c9a8', hair: '#efe9df', scarf: null, h, r: x > .5 ? -.4 : .3 }); crate(b, 1.6, .86, -1.15, .5, .4, .4, '#c9986a', '#f2e2c0'); b.light(.5, 2.5, .8, '#ffcfae', 2, .28); }
      if (w === 2) { for (let i = 0; i < 17; i++) b.ball(.1 + b.rnd() * 1.2, .93 + b.rnd() * .22, -1.15 + (b.rnd() - .5) * .4, .1, '#b0623f', { sx: 1.5, n: 7, no: 1 }); for (let i = 0; i < 5; i++) b.ball(-.4 + i * .3, .2, -.5 + (i % 2) * .2, .2, '#cfe0a8', { n: 9, sx: .8, sz: .8, sy: 1.2 }); b.light(.3, 2.4, .5, p.lamp, 2.4, .28); }
      if (w === 3) { for (let i = 0; i < 22; i++) b.box(-.8 + b.rnd() * 2.6, .005, -.9 + b.rnd() * 1.8, .1 + b.rnd() * .16, .012, .1 + b.rnd() * .12, '#b9c6dc', { r: b.rnd() * 3, no: 1, g: .25 }); rubble(b, 1.3, -.4, 7, ['#2a211e', '#1a1412'], 1); if (f.lit) b.cyl(.3, 2.62, -.2, .1, .22, '#ff5a3c', { g: 1, n: 10 }).flare(.3, 2.66, -.15, '#ff5a3c', 2.8).light(.3, 2.5, 0, '#ff6a40', 3.2, .25); b.light(-.2, 2.7, .9, '#b9aae2', 2.5, .2); }
    },
    A(b, w, p, f) {
      if (w < 3) windowPane(b, .55, 1.7, .5, 0, p, { round: 1 });
      b.box(1.35, 0, -1.3, .16, w === 3 ? 2 : RH, .16, p.wood); for (const y of [.55, .8, 1.05, 1.3].concat(w === 3 ? [] : [1.62])) b.box(1.35, y, -1.2, .18, .02, .05, '#fff6e0', { no: 1, g: .5 });
      if (w === 0) { crate(b, -.3, 0, -1.0, .9, .6, .6, '#7f9aa6', '#c9dde6'); b.box(-.3, .6, -1.22, .92, .05, .2, '#6d8894'); sheet(b, .9, -.95, .5, .5, .5); b.light(.6, 2.3, .2, '#a9dcf5', 2.6, .26).light(-1, 2.4, 1.3, '#d8eef8', .9, .3); }
      if (w === 1) { crate(b, -.45, 0, -1.05, .9, .7, .7, '#d8a074', '#fff0d6', .1); crate(b, -.3, .7, -1.05, .7, .5, .55, '#c88d62', '#fff0d6', -.15); crate(b, .95, 0, -.5, .6, .5, .5, '#d8a074', '#fff0d6', .4); b.light(.2, 2.5, .6, '#ffd7b8', 2.2, .28); }
      if (w === 2) { b.box(1.0, 0, -.85, 1.3, .38, .8, p.wood).box(1.0, .38, -.85, 1.24, .12, .76, '#f4d9b8').box(1.0, .5, -.68, 1.24, .05, .42, '#d85a4a', { no: 1 }); person(b, .85, .45, -.72, { coat: '#e0a54a', hair: '#3a1f1c', scarf: null, sit: 1 }); b.box(.85, .92, -.34, .26, .16, .2, '#8a4a2c').box(.85, 1.08, -.43, .26, .18, .03, '#a4603a'); crate(b, -.5, 0, -1.1, .7, .45, .5, '#a4603a', '#ffcf8a'); for (const [x, c] of [[-.55, '#ffd27a'], [-.1, '#f48a6a'], [1.95, '#9fd0a0']]) b.box(x, 1.5, -Z + .04, .34, .42, .02, c, { no: 1, r: 0 }); lantern(b, -.2, 2.35, .1, .7); b.light(-.2, 2.2, .3, p.lamp, 2.5, .26).light(1.2, 1.9, .6, '#ffd0a0', 1.3, .4); }
      if (w === 3) { b.tube([-.9, 0, -.3], [1.0, 1.9, -1.3], .11, p.wood, { n: 6 }); rubble(b, .2, 0, 9, ['#2a211e', '#1a1412', '#cfd6e6'], 2); b.light(.4, 3, .8, '#c0b2ea', 3, .16); }
    },
    O(b, w, p, f) {
      const r = 2.32, warm = w === 3; // half a dome, open towards us, with a slit that turns
      if (!warm) { const gap = f.dome ? 5.32 : 4.02; for (const [a0, a1] of [[Math.PI, gap - .17], [gap + .17, Math.PI * 2]]) b.ball(0, RH - .02, 0, r, p.wall, { from: 0, to: .5, a0, a1, n: 16, sy: .78, sz: .74, inside: 1, no: 1 }); b.ball(0, RH - .02, 0, r + .1, p.trim, { from: .47, to: .5, a0: Math.PI, a1: Math.PI * 2, n: 26, sy: .78, sz: .74, inside: 1, no: 1 }); } else for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; if (i !== 3) b.tube([Math.cos(a) * r, RH * .5, Math.sin(a) * r * .74], [Math.cos(a) * r * .72, RH + .5 + (i % 3) * .35, Math.sin(a) * r * .5], .06, '#15100e', { n: 6 }); }
      if (!warm) for (let i = 0; i < 9; i++) b.ball(-1.6 + i * .4, 1.3 + Math.sin(i * 2.4) * .6 + .6, -Z + .05, .025, '#ffffff', { g: 1, n: 6, no: 1 });
      if (w === 0 || w === 1) { b.box(-.75, 0, -.72, .95, .85, .62, w ? p.cloth : p.wood).box(-.75, .85, -.72, 1.02, .07, .7, p.trim); if (w === 0) b.box(-.75, .92, -.72, .8, .03, .5, '#f2fbff', { no: 1, g: f.thaw ? 1 : .3 }).flare(-.75, 1, -.6, '#dff4ff', f.thaw ? 2.2 : .6); else b.box(-.75, .92, -.72, .7, .5, .44, '#fff7ea', { no: 1, g: .2 }).box(-.75, .97, -.6, .34, .4, .03, '#31202c', { no: 1 }).flare(-.75, 1.2, -.4, '#ffe9c4', 1.3); }
      scope(b, .6, 0, -.55, p, { gold: w === 1, wash: w === 2 }); b.tube([1.55, 1.15, -1.1], [1.55, 1.15, -1.04], .34, p.metal, { n: 20 }).tube([1.55, 1.15, -1.04], [1.55, 1.15, -1.0], .24, p.wood, { n: 20, no: 1 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; b.tube([1.55, 1.15, -1.0], [1.55 + Math.cos(a) * .42, 1.15 + Math.sin(a) * .42, -1.0], .03, p.metal, { n: 6, no: 1 }); } b.box(1.55, 0, -1.15, .2, 1.1, .2, p.wood);
      if (w === 0) b.light(0, 3.9, .6, f.orbit ? '#dff4ff' : '#a9dcf5', 3.2, .14).light(-.75, 1.5, -.1, '#e6f8ff', f.thaw ? 1.6 : .3, .5); if (w === 1) b.light(-.75, 2.6, .3, p.lamp, 2.2, .3).light(.9, 2.8, .7, p.lamp, 1.9, .28); if (w === 2) { lantern(b, -.9, 2.2, .1, .8); b.light(-.9, 2.1, .3, p.lamp, 2.4, .25).light(1, 3.3, .6, '#ff7a5a', 1, .25); } if (w === 3) { rubble(b, -.7, -.3, 10, ['#2a211e', '#1a1412', '#cfd6e6'], 1.6); b.light(.3, 3.6, .9, '#c4b6ee', 2.8, .14); }
    },
    T(b, w, p, f) {
      for (const [x, z, s] of [[-1.2, -1.2, .6], [1.9, 1.1, .5]]) b.ball(x, 0, z, s, ['#eef8fc', '#ffe6dc', '#ffdccc', '#cfd0e2'][w], { sy: .26, n: 16 }); const post = (x, on) => { b.cyl(x, 0, -1.15, .05, 2.1, p.metal, { n: 8 }).tube([x, 2.1, -1.15], [x, 2.42, -1.15], .12, on ? '#ffe6a8' : shade(p.metal, .7), { r2: .17, n: 10, g: on ? 1 : 0 }).cyl(x, 2.42, -1.15, .22, .05, p.metal, { n: 10 }); if (on) b.flare(x, 2.26, -1.05, '#ffd07a', 2.6).light(x, 2.2, -.8, '#ffdc9a', 2.4, .28); };
      if (w === 0) { b.light(.2, 3.6, .8, '#bfe6fa', 2.8, .14); post(1.5, 0); } if (w === 1) { b.box(.95, 0, -.85, 1.3, .85, .6, p.cloth).box(.95, .85, -.85, 1.4, .06, .7, p.trim); for (const x of [.35, 1.55]) b.cyl(x, .9, -1.1, .03, 1.2, p.metal, { n: 6 }); for (let i = 0; i < 6; i++) b.box(.4 + i * .22, 2.05, -.85, .22, .09, .75, i % 2 ? '#fff1de' : p.cloth); for (let i = 0; i < 5; i++) b.ball(.5 + i * .22, .97, -.75, .07, ['#ffcf7a', '#8fd6f5', '#e85b4a'][i % 3], { n: 8, no: 1 }); b.light(.2, 3.4, .9, '#ffc4ae', 2.4, .15); post(-.6, f.lit); }
      if (w === 2) { b.ball(1.3, .32, -.35, .36, '#fff3ea', { n: 14 }).ball(1.3, .82, -.35, .25, '#fff3ea', { n: 14 }).cyl(1.3, .96, -.35, .2, .05, '#5a1a24', { n: 12 }).cyl(1.3, 1.0, -.35, .13, .18, '#5a1a24', { n: 12 }).tube([1.3, .8, -.12], [1.32, .78, .04], .03, '#ff8a3a', { r2: .004, n: 6 }).cyl(1.3, .62, -.35, .22, .08, RED, { n: 12, no: 1 }); post(-.4, 1); b.light(.8, 3.3, .8, '#ff9a8a', 1.7, .16); }
      if (w === 3) { const c = [.5, 1.35, -.55]; for (const a of [.6, 2.7, 4.7]) b.tube(c, [c[0] + Math.cos(a) * .48, 0, c[2] + Math.sin(a) * .4], .03, '#1a1311', { n: 6 }); b.box(c[0], 1.35, c[2], .36, .3, .3, '#2e2420', { r: -.3 }).tube([c[0] - .05, 1.52, c[2] - .1], [c[0] + .2, 1.78, c[2] - .5], .09, '#6a5c55', { r2: .11, n: 12 }); b.light(.2, 3.6, .8, '#cdbff6', 3, .13); }
    },
  };
  return { Kit, room, person, P, lin, RW, RH, RD, RED, shade };
})();
