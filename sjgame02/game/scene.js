/* 万屋归一 · the picture. A house is cut open and seen from the front; the fourth direction is out of sight.
   Each room sits at (x, floor, w). `turn` swings x and w into each other, so the same column of all four houses can stand side by side. */
const Scene = (() => {
  const L = Logic, B = Build, PX = B.RW + .24, PY = B.RH + .3, Z = B.RD / 2, TAU = Math.PI * 2;
  let T3, R, cam, scn, cv, W = 1, H = 1, t0 = 0, now = 0, ready = false, still = false;
  const V = { flags: {}, rooms: {}, at: L.id('H0'), wc: 0, turn: 0, gang: 0, xc: 1, wq: 0 }; // what is shown now; wc is where we are along w
  const rooms = new Map(), look = { x: 0, y: 0, h: 14, tilt: 1 }, aim = { x: 0, y: 0, h: 14, tilt: 1 }, inset = { l: 0, r: 0, t: 0, b: 0 }, insetNow = { l: 0, r: 0, t: 0, b: 0 }, ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const sky = { dawn: 0, comet: 0, lift: 0, cx: .31, cy: .2, tail: .42, lean: .8 }, skyTo = { ...sky }; let mode = 'house', cine = '', tweens = [], people = [], hero, lanternOn = false, links, ground, trees, flakes, skyMesh, wob = 0, arrowMeshes = [];
  const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  let out = 0, pace = 1; // tests set this to 0
  const tween = (ms, f) => new Promise(done => { if (!ready || ms * pace < 8) { f(1); return done(); } tweens.push({ s: now, ms: ms * pace, f, done }); });
  const cellOf = c => { const p = L.pos(c); return [p.x, p.z, p.w]; };

  const VERT = `attribute vec4 aux;attribute float glow;attribute vec3 tint;varying vec3 vP,vN,vC;varying vec4 vX;varying float vG;
void main(){vP=position;vN=normal;vC=tint;vX=aux;vG=glow;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const FRAG = `precision highp float;varying vec3 vP,vN,vC;varying vec4 vX;varying float vG;uniform vec3 Lp[3],Lc[3],amb0,amb1,hp,hc,haze;uniform float Lf[3],lit,alpha,time,hz,wave;
void main(){float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(alpha<.999&&alpha<n+.002)discard;
vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 s=mix(amb0,amb1,N.y*.5+.5)*vX.w*mix(.34,1.,lit);
for(int i=0;i<3;i++){vec3 d=Lp[i]-vP;float q=dot(d,d);float l=max(dot(N,d)/sqrt(q)*.86+.14,0.);s+=Lc[i]*vX[i]*l/(1.+Lf[i]*q)*lit*(1.+.05*sin(time*(3.1+float(i))+float(i)*2.));}
vec3 d=hp-vP;float q=dot(d,d);s+=hc*max(dot(N,d)/sqrt(q)*.8+.2,0.)/(1.+1.1*q)*vX.w;
vec3 c=vC*s;c=mix(c,vC*(1.25+.1*sin(time*7.+vP.x*3.)),vG*mix(.3,1.,lit));c=mix(c,haze,hz);
c=c*(1.+c*.12)/(1.+c*.62);gl_FragColor=vec4(pow(max(c,0.),vec3(.4545)),1.);}`;
  const unis = () => ({ Lp: { value: [0, 1, 2].map(() => new T3.Vector3()) }, Lc: { value: [0, 1, 2].map(() => new T3.Vector3()) }, Lf: { value: [1, 1, 1] }, amb0: { value: new T3.Vector3() }, amb1: { value: new T3.Vector3() }, hp: { value: new T3.Vector3(0, 1, 1) }, hc: { value: new T3.Vector3() }, haze: { value: new T3.Vector3() }, lit: { value: 0 }, alpha: { value: 1 }, time: { value: 0 }, hz: { value: 0 }, wave: { value: 0 } });
  const geo = (k, aux) => { const g = new T3.BufferGeometry(), f = (a, n) => new T3.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', f(k.p, 3)); g.setAttribute('normal', f(k.n, 3)); g.setAttribute('tint', f(k.c, 3)); g.setAttribute('glow', f(k.g, 1)); g.setAttribute('aux', new T3.BufferAttribute(aux, 4)); g.setIndex(k.p.length / 3 > 65535 ? new T3.BufferAttribute(new Uint32Array(k.i), 1) : new T3.BufferAttribute(new Uint16Array(k.i), 1)); return g; };
  const light = (u, k, w) => { const P = B.P[w], a = B.lin(P.amb[0]), b = B.lin(P.amb[1]); u.amb0.value.set(...a).multiplyScalar(.9); u.amb1.value.set(...b).multiplyScalar(.8); u.haze.value.set(...B.lin(P.sky[0])); for (let i = 0; i < 3; i++) { const l = k.lights[i]; if (l) { u.Lp.value[i].set(...l.p); u.Lc.value[i].set(...l.c); u.Lf.value[i] = l.f; } else u.Lc.value[i].set(0, 0, 0); } };
  const FV = `attribute float size;attribute vec3 tint;uniform float scale;varying vec3 vC;void main(){vC=tint;vec4 m=modelViewMatrix*vec4(position,1.);m.z+=.25;gl_Position=projectionMatrix*m;gl_PointSize=min(size*scale/-m.z,420.);}`;
  const FF = `precision highp float;varying vec3 vC;uniform float k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-d,0.),2.6)*.62+pow(max(1.-d,0.),9.)*.5;gl_FragColor=vec4(vC*a*k,a*k);}`;
  const flares = list => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(list.flatMap(f => f.p)), 3)); g.setAttribute('tint', new T3.BufferAttribute(new Float32Array(list.flatMap(f => { const c = f.c; return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255); })), 3)); g.setAttribute('size', new T3.BufferAttribute(new Float32Array(list.map(f => f.s)), 1)); return new T3.Points(g, new T3.ShaderMaterial({ vertexShader: FV, fragmentShader: FF, uniforms: { scale: { value: 1 }, k: { value: 1 } }, transparent: true, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneFactor, blendEquation: T3.AddEquation })); };

  /* ---- rooms ---- */
  const wayOf = (flags, c) => { const o = {}, cups = []; for (const e of L.exits(flags, c)) { if (e.axis === 'w') { if (e.open) cups.push(L.pos(e.to).w); continue; } if (e.e.lock === 'merge' && !e.open) continue; o[e.axis === 'x' ? (e.dir > 0 ? 'r' : 'l') : e.dir > 0 ? 'u' : 'd'] = e.open ? 'open' : 'shut'; } if (cups.length) o.cup = cups[0]; if (cups.length > 1) o.cup2 = cups[1]; return o; };
  const seenIn = { H: ['lit', 'dawn'], G: ['bloom', 'lit'], U: ['thaw', 'lit'], D: ['lit'], O: ['thaw', 'orbit', 'dome'], T: ['lit'], C: ['gone'], S: [], A: [] };
  const flagsFor = (k, w) => { const f = V.flags, lamps = f.lamps && ['U0', 'T1', 'G2', 'D3', 'H0'].includes(k + w); return { lit: lamps ? 1 : 0, bloom: f.bloom ? 1 : 0, thaw: f.thaw && w === 0 ? 1 : 0, orbit: f.orbit && w === 0 ? 1 : 0, dome: f.dome ? 1 : 0, gone: f.orbit ? 1 : 0, dawn: f.dawn ? 1 : 0 }; };
  const sig = c => { const n = L.name(c), k = n[0], f = flagsFor(k, +n[1]); return JSON.stringify(wayOf(V.flags, c)) + seenIn[k].map(s => f[s]).join(''); };
  function frameOf(k, c, way) { // the cut edges of the walls, and roof
    const [x, z, w] = cellOf(c), K = L.name(c)[0], P = B.P[w], cut = P.cut, X = B.RW / 2, g = .15, e = .12, ruin = w === 3;
    k.box(0, -g, 0, B.RW + .24, g - .014, B.RD, cut, { no: 1 }); if (!(K === 'T' || K === 'O' || (ruin && z === 2))) k.box(0, B.RH + .014, 0, B.RW + .24, g, B.RD, cut, { no: 1 });
    for (const s of [-1, 1]) { if (K === 'T' && s > 0) continue; const h = K === 'T' ? 0 : ruin && z ? 1.9 : B.RH, open = way[s < 0 ? 'l' : 'r'] === 'open', q = (z0, z1, y0, y1) => y1 > y0 && k.box(s * (X + e / 2 + .007), y0, (z0 + z1) / 2, e - .014, y1 - y0, z1 - z0 - .002, cut, { no: 1 }); if (!h) continue; if (open) { q(-Z, -.35, 0, h); q(.8, Z, 0, h); q(-.35, .8, 2.08, h); } else q(-Z, Z, 0, h); }
    if (K === 'A' && !ruin) { const y = B.RH + g, a = -X - .5, b = X + .12, t = 2.1, roof = ['#4b6a7a', '#8d3f3c', '#5c1c2c'][w]; k.patch([a, y, Z], [b - a, 0, 0], [0, .01, 0], cut); // a lean-to roof climbing to the dome
      for (const [z0, flip] of [[Z + .12, 0], [-Z - .2, 1]]) { const p = [[a, y, z0], [b, y, z0], [b, y + t, z0]]; tri(k, flip ? [p[0], p[2], p[1]] : p, roof); } k.patch([a - .1, y + .02, Z + .2], [b - a + .1, t, 0], [0, 0, -B.RD - .5], '#f2faff', { nu: 6, nv: 4, g: .12 }); k.patch([a - .1, y - .1, Z + .2], [b - a + .1, t, 0], [0, .14, 0], '#f2faff', { g: .16 }); k.box(-.9, y + .5, -.6, .5, 1.5, .5, cut).box(-.9, y + 2, -.6, .6, .12, .6, '#f2faff', { no: 1, g: .15 }); }
    if (K === 'O' && !ruin) k.box(0, B.RH - .1, -Z + .05, B.RW + .2, .2, .2, P.trim, { no: 1 });
  }
  const tri = (k, [a, b, c], col) => { const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n), C = B.lin(col), i = k.p.length / 3; for (const p of [a, b, c]) { k.p.push(...p); k.n.push(...n.map(x => x / l)); k.c.push(...C); k.g.push(0); } k.i.push(i, i + 1, i + 2); };
  function make(c) {
    const s = sig(c), old = rooms.get(c); if (old && old.sig === s) return old; const n = L.name(c), w = +n[1], way = wayOf(V.flags, c), k = B.room(n[0], w, way, flagsFor(n[0], w)); frameOf(k, c, way);
    const u = old ? old.u : unis(); light(u, k, w); const g = geo(k, k.bake()); let o = old;
    if (o) { o.mesh.geometry.dispose(); o.mesh.geometry = g; if (o.fl) { o.g.remove(o.fl); o.fl.geometry.dispose(); o.fl.material.dispose(); } } else { o = { c, u, g: new T3.Group(), on: 0 }; o.mesh = new T3.Mesh(g, new T3.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u })); o.g.add(o.mesh); scn.add(o.g); rooms.set(c, o); }
    o.sig = s; o.kit = { lights: k.lights }; o.fl = k.flares.length ? flares(k.flares) : null; if (o.fl) { o.fl.renderOrder = 5; o.g.add(o.fl); } o.g.visible = false; return o;
  }
  /* build what is looked at first, then the rest, one room a frame */
  const wanted = () => { const [x, , w] = cellOf(V.at), d = c => { const p = L.pos(c); return Math.abs(p.w - w) * 3 + Math.abs(p.x - x); }; return [...Array(36).keys()].filter(c => { const r = rooms.get(c); return !r || r.sig !== sig(c); }).sort((a, b) => d(a) - d(b)); };
  const buildAll = () => wanted().forEach(make);

  /* ---- where a room stands ---- */
  const houseAt = w => { const tall = W / H < 1.15, dx = 3 * PX + 2, dy = 3 * PY + 2.6; return tall ? [(w % 2 - .5) * dx, (.5 - Math.floor(w / 2)) * dy] : [(w - 1.5) * dx, 0]; };
  function place(c) {
    const [x, z, w] = cellOf(c), th = V.turn * Math.PI / 2, co = Math.cos(th), si = Math.sin(th), dx = x - V.xc, dw = w - V.wc, base = mix((V.xc - 1), (V.wc - 1.5), V.turn);
    let X = (base + dx * co + dw * si) * PX, hid = -dx * si + dw * co, Y = (z - 1) * PY, D = -hid * (4 + 2 * V.turn), a = smooth(.92, .12, Math.abs(hid));
    if (V.gang) { const [gx, gy] = houseAt(w), m = ease(V.gang); X = mix(X, gx + (x - 1) * PX, m); Y = mix(Y, gy + (z - 1) * PY, m); D = mix(D, 0, m); a = Math.max(a * (1 - m), smooth(.25, .95, V.gang), w === Math.round(V.wc) ? a : 0); }
    return { X, Y, D, a };
  }

  /* ---- outside ---- */
  const hill = (x, z) => { const d = Math.max(0, Math.abs(x) - 7.6), b = Math.max(0, -z - 3); return -.08 - .012 * d ** 1.75 + Math.sin(x * .7 + z * .3) * .12 * clamp(d / 3) + Math.sin(x * .23 - z * .4) * .35 * clamp(d / 6 + b / 8) - b * .035; };
  const GV = `attribute vec3 tint;attribute float kind;varying vec3 vC,vN,vP;varying float vK;void main(){vC=tint;vN=normal;vP=position;vK=kind;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const GF = `precision highp float;varying vec3 vC,vN,vP;varying float vK;uniform vec3 s0,s1,dirt,warm,haze;uniform float alpha,dawn;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(alpha<.999&&alpha<n+.002)discard;vec3 N=normalize(vN);vec3 c;
if(vK<.5){float l=clamp(dot(N,normalize(vec3(-.35,.8,.5))),0.,1.);c=mix(s0,s1,l*l*.9+.1*no(vP.xz*1.6));float w=exp(-max(abs(vP.x)-7.,0.)*.42)*exp(-max(-vP.z-1.,0.)*.2);c+=warm*w*.55;c+=vec3(.9,.42,.25)*dawn*.35*clamp(N.x*.9+.55,0.,1.);}
else if(vK<1.5){float b=no(vP.xy*vec2(.5,1.3))*.6+no(vP.xy*vec2(2.3,3.7))*.4;float st=step(.8,no(vP.xy*vec2(2.6,3.4)+7.));c=dirt*(.55+.55*b)+dirt*st*.16;c*=clamp(1.15+vP.y*.085,.2,1.2);float e=vP.y-vC.x+.1*no(vP.xx*1.7)+.05*sin(vP.x*2.3);c=mix(c,mix(s0,s1,.75),smoothstep(-.36,-.3,e));}
else{float l=clamp(dot(N,normalize(vec3(-.5,.6,.5))),0.,1.);float sn=smoothstep(.35,.9,vC.y+.25*no(vP.xy*5.)-.1);c=mix(dirt*.22+s0*.16,s0*.9+s1*.16,sn*.75)*(.55+.75*l);}
c=mix(c,haze,clamp((-vP.z-4.)/46.,0.,.8));gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}`;
  function outside() {
    const p = [], n = [], t = [], kd = [], ix = [], put = (q, N, c, K) => { p.push(...q); n.push(...N); t.push(...c); kd.push(K); return p.length / 3 - 1; };
    const nx = 90, nz = 34, gx = i => { const s = i / nx * 2 - 1; return Math.sign(s) * (Math.abs(s) ** 1.7) * 52; }, gz = j => Z + .05 - (j / nz) ** 1.9 * 62, s = p.length / 3;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = gx(i), z = gz(j), e = .2, a = (hill(x - e, z) - hill(x + e, z)) / (2 * e), b = (hill(x, z - e) - hill(x, z + e)) / (2 * e), l = Math.hypot(a, 1, b); put([x, hill(x, z), z], [a / l, 1 / l, b / l], [0, 0, 0], 0); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = s + j * (nx + 1) + i, xm = (gx(i) + gx(i + 1)) / 2; if (Math.abs(xm) < 7.15 && gz(j) > -2.2) continue; ix.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); }
    const face = (x0, x1, yb) => { const m = Math.ceil((x1 - x0) / .5); for (let i = 0; i < m; i++) { const a = mix(x0, x1, i / m), b = mix(x0, x1, (i + 1) / m), ya = yb ?? hill(a, Z), yc = yb ?? hill(b, Z), lo = -26, k = put([a, lo, Z + .05], [0, 0, 1], [ya, 0, 0], 1); put([b, lo, Z + .05], [0, 0, 1], [yc, 0, 0], 1); put([b, yc, Z + .05], [0, 0, 1], [yc, 0, 0], 1); put([a, ya, Z + .05], [0, 0, 1], [ya, 0, 0], 1); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); } };
    face(-52, -1.5 * PX - .02); face(1.5 * PX + .02, 52); { const y = -PY - .15, k = put([-1.5 * PX - .1, -26, Z + .05], [0, 0, 1], [40, 0, 0], 1); put([1.5 * PX + .1, -26, Z + .05], [0, 0, 1], [40, 0, 0], 1); put([1.5 * PX + .1, y, Z + .05], [0, 0, 1], [40, 0, 0], 1); put([-1.5 * PX - .1, y, Z + .05], [0, 0, 1], [40, 0, 0], 1); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 300; i++) { const side = rnd() < .5 ? -1 : 1, x = side * (9.4 + rnd() ** 1.3 * 36), z = -1.5 - rnd() * 40, y = hill(x, z) - .1, S = .42 + rnd() * .62; for (let q = 0; q < 4; q++) { const rb = (.86 - q * .2) * S, y0 = y + (.35 + q * .78) * S, h = 1.25 * S, m = 8, k = p.length / 3; for (let a = 0; a <= m; a++) { const A = a / m * TAU + i, c = Math.cos(A), d = Math.sin(A), j = 1 + .12 * Math.sin(a * 4 + i); put([x + c * rb * j, y0, z + d * rb * j], [c * .8, .5, d * .8], [0, 0, 0], 2); put([x + c * .03, y0 + h, z + d * .03], [c * .5, .86, d * .5], [0, 1, 0], 2); } for (let a = 0; a < m; a++) ix.push(k + a * 2, k + a * 2 + 1, k + a * 2 + 2); } }
    const g = new T3.BufferGeometry(); for (const [a, v, q] of [['position', p, 3], ['normal', n, 3], ['tint', t, 3], ['kind', kd, 1]]) g.setAttribute(a, new T3.BufferAttribute(new Float32Array(v), q)); g.setIndex(ix);
    ground = new T3.Mesh(g, new T3.ShaderMaterial({ vertexShader: GV, fragmentShader: GF, side: T3.DoubleSide, uniforms: { s0: { value: new T3.Color() }, s1: { value: new T3.Color() }, dirt: { value: new T3.Color() }, warm: { value: new T3.Color() }, haze: { value: new T3.Color() }, alpha: { value: 1 }, dawn: { value: 0 } } })); scn.add(ground);
  }
  const AIR = [ // zenith, horizon, far ridge, near ridge, snow shade, snow light, soil, glow on snow
    ['#0b2737', '#4f8796', '#3a6878', '#16384a', '#2c5468', '#b9dce8', '#2a4450', '#8fd6f5'],
    ['#2b1a3a', '#e9a08a', '#a8626e', '#4d2a42', '#7b4a5e', '#ffd9cb', '#5a2c34', '#ffb48a'],
    ['#1c0716', '#9c2a42', '#5f1a33', '#2c0b1d', '#4c1c33', '#e99a90', '#3d131f', '#ff8a4c'],
    ['#05060d', '#3e3452', '#241f33', '#0d0b13', '#1f1d2c', '#9c97b8', '#1c1614', '#6a4a4a'],
  ].map(a => a.map(c => B.lin(c)));
  const SKYF = `precision highp float;uniform vec2 res;uniform vec3 zen,hor,far_,near_;uniform float time,dawn,comet,lift,cx,cy,tail,star,pan,lean;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return no(p)*.5+no(p*2.1+3.)*.25+no(p*4.3+9.)*.125+no(p*8.7+5.)*.0625;}
float st(vec2 p,float s,float k){vec2 g=p*s,i=floor(g),f=fract(g)-.5;float r=h(i);vec2 o=vec2(h(i+3.1),h(i+7.7))-.5;float d=length(f-o*.7);return step(k,r)*smoothstep(.09,.0,d)*(.55+.45*sin(time*(1.+r*3.)+r*60.));}
void main(){vec2 a=vec2(res.x/res.y,1.);vec2 p=(gl_FragCoord.xy/res-.5)*a;float y=p.y-lift;float e=smoothstep(-.28,.55,y);vec3 dz=vec3(.05,.10,.24),dh=vec3(1.05,.42,.2);
vec3 Zn=mix(zen,dz,dawn),Ho=mix(hor,dh,dawn*.9);vec3 c=mix(Ho,Zn,pow(e,.62));c+=vec3(1.,.5,.22)*dawn*exp(-length((p-vec2(.34*a.x,lift-.13))*vec2(1.,1.7))*3.2)*.95;
float mw=exp(-pow((p.x*.55+p.y-.16+.12*fb(p*3.)),2.)*26.)*fb(p*5.+2.)*.42;c+=mw*mix(Ho,vec3(.5,.6,.8),.5)*star*(1.-dawn);
float s=st(p,26.,.8)+st(p+4.,48.,.84)*.7+st(p+9.,80.,.95)*.4;c+=s*star*(1.-dawn*.93)*smoothstep(-.12,.2,y)*vec3(.95,.97,1.);
if(comet>.001){vec2 q=p-vec2(cx*a.x,cy+lift*.4);vec2 d=normalize(vec2(lean,.78));float u=dot(q,d),v=dot(q,vec2(-d.y,d.x));v+=u*u*.22;float w=.006+u*.16;float tl=step(0.,u)*exp(-v*v/(w*w))*exp(-u/tail*2.1);float fl=.75+.5*no(vec2(u*9.-time*.25,v/w*3.));
float v2=v-u*.17;float t2=step(0.,u)*exp(-v2*v2/(w*w*.16))*exp(-u/tail*2.8);float r=length(q);vec3 k=vec3(.86,.95,1.)*(tl*fl*1.05+exp(-r*r*9000.)*3.2+exp(-r*46.)*1.1)+vec3(.35,.6,1.)*t2*.7;c+=k*comet;}
for(int i=0;i<3;i++){float fi=float(i);float x=p.x+pan*(.02+fi*.03);float r=-.02-fi*.075+lift+(fb(vec2(x*(1.5+fi*.9)+fi*13.,fi))-.45)*(.62-fi*.12);if(p.y<r){float dp=(r-p.y);vec3 m=mix(far_,near_,fi*.5);m=mix(m,Ho,.38-.17*fi);float sn=smoothstep(.42,.62,fb(vec2(x*9.+dp*6.,p.y*13.+fi*4.)))*exp(-dp*9.);m+=sn*mix(Ho,vec3(.8,.9,1.),.5)*.2*(1.-fi*.25);m+=vec3(1.,.45,.25)*dawn*.16*exp(-dp*7.);c=mix(c,m,smoothstep(0.,.0035,dp));}}
c=c*(1.+c*.12)/(1.+c*.62);c+=(h(gl_FragCoord.xy*.7)-.5)*.012;gl_FragColor=vec4(pow(max(c,0.),vec3(.4545)),1.);}`;
  function backdrop() {
    const g = new T3.PlaneGeometry(2, 2); skyMesh = new T3.Mesh(g, new T3.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: SKYF, uniforms: { res: { value: new T3.Vector2() }, zen: { value: new T3.Color() }, hor: { value: new T3.Color() }, far_: { value: new T3.Color() }, near_: { value: new T3.Color() }, time: { value: 0 }, dawn: { value: 0 }, comet: { value: 0 }, lift: { value: 0 }, cx: { value: .2 }, cy: { value: .1 }, tail: { value: .5 }, star: { value: 1 }, pan: { value: 0 }, lean: { value: .9 } } })); skyMesh.renderOrder = -10; skyMesh.frustumCulled = false; scn.add(skyMesh);
    const n = 900, p = new Float32Array(n * 3), s = new Float32Array(n); let r = 99; const q = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { p.set([(q() - .5) * 60, q() * 30, 6 - q() * 26], i * 3); s[i] = q(); } const fg = new T3.BufferGeometry(); fg.setAttribute('position', new T3.BufferAttribute(p, 3)); fg.setAttribute('seed', new T3.BufferAttribute(s, 1));
    flakes = new T3.Points(fg, new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, scale: { value: 1 }, k: { value: 1 }, col: { value: new T3.Color(1, 1, 1) } }, vertexShader: 'attribute float seed;uniform float time,scale;varying float a;void main(){vec3 p=position;p.y=mod(p.y-time*(.5+seed*.55),30.)-10.;p.x+=sin(time*.4+seed*40.)*.8;a=1.;if(abs(p.x)<7.2&&p.z<1.9&&p.y<7.2)a=0.;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=(.05+.07*seed)*scale/-m.z;}', fragmentShader: 'precision highp float;uniform float k;uniform vec3 col;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(col,smoothstep(1.,.2,d)*.75*k*a);}' })); flakes.frustumCulled = false; flakes.renderOrder = 6; scn.add(flakes);
  }

  /* ---- people ---- */
  const COAT = [{ coat: '#33627c', hair: '#2a2028' }, { coat: '#f0e2c6', hair: '#2a2028' }, { coat: '#d99a3c', hair: '#2a2028' }, { coat: '#5a5068', hair: '#3a2f33' }];
  function figure(w) {
    const k = new B.Kit(5); B.person(k, 0, 0, 0, COAT[w]); k.lights = [{ p: [0, 1, 1], c: [1, 1, 1], f: 1 }]; const aux = new Float32Array(k.p.length / 3 * 4).fill(1); for (let i = 0; i < k.p.length / 3; i++) aux[i * 4 + 3] = .55 + .45 * clamp(k.p[i * 3 + 1] / .9);
    const u = unis(), g = new T3.Group(), body = new T3.Mesh(geo(k, aux), new T3.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u })); g.add(body);
    const sh = new T3.Mesh(new T3.CircleGeometry(.36, 20), new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'precision highp float;varying vec2 u;uniform float k;void main(){gl_FragColor=vec4(0.,0.,0.,smoothstep(.5,.1,length(u-.5))*.5*k);}' })); sh.rotation.x = -Math.PI / 2; sh.position.y = .012; g.add(sh);
    const lk = new B.Kit(3); lk.cyl(.42, .5, .2, .09, .2, '#ffb347', { g: 1, n: 10 }).cyl(.42, .44, .2, .12, .05, '#3a2c20', { n: 10 }).cyl(.42, .7, .2, .12, .05, '#3a2c20', { n: 10 }).tube([.36, .76, .2], [.48, .76, .2], .012, '#3a2c20'); const lu = unis(); lu.lit.value = 1; lu.amb1.value.set(.6, .5, .4); lu.amb0.value.set(.3, .2, .2); const lm = new T3.Mesh(geo(lk, new Float32Array(lk.p.length / 3 * 4).fill(1)), new T3.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: lu })), lf = flares([{ p: [.42, .6, .3], c: '#ffa94a', s: 2.4 }]); const lamp = new T3.Group(); lamp.add(lm, lf); lamp.visible = false; lf.renderOrder = 7; g.add(lamp);
    scn.add(g); return { g, body, u, lamp, lf, sh, w, cell: w * 9 + 4, x: .3, y: 0, z: .95, dir: 0, yaw: 0, walk: 0, on: 1, a: 1 };
  }
  const wear = f => { const r = rooms.get(f.cell); if (!r) return; const a = r.u, b = f.u; for (const k of ['Lp', 'Lc']) for (let i = 0; i < 3; i++) b[k].value[i].copy(a[k].value[i]); b.Lf.value = a.Lf.value; b.amb0.value.copy(a.amb0.value).multiplyScalar(1.25); b.amb1.value.copy(a.amb1.value).multiplyScalar(1.25); b.lit.value = 1; };
  const REST = [.3, .95], LADDER = -1.72;
  /* walk one person from room to room; positions are inside the room they are counted in */
  async function stroll(f, to, ms = 620) {
    const p = L.pos(f.cell), q = L.pos(to), face = d => { f.dir = d; }; if (p.w !== q.w) { f.cell = to; return; }
    if (to === f.cell) return;
    const x0 = f.x, z0 = f.z, half = PX / 2; f.walk = 1;
    if (q.x !== p.x) { const d = q.x - p.x; face(d * 1.35); const a = d * half - x0; await tween(ms * .5, t => { f.x = x0 + a * t; f.z = mix(z0, .3, smooth(0, .8, t)); }); f.cell = to; f.x = -d * half; await tween(ms * .5, t => { f.x = mix(-d * half, REST[0], t); f.z = mix(.3, REST[1], smooth(.2, 1, t)); }); }
    else { const d = q.z - p.z; face(-1.35); await tween(ms * .42, t => { f.x = mix(x0, LADDER, t); f.z = mix(z0, .62, t); }); face(Math.PI); await tween(ms * .75, t => { f.y = d * PY * t; }); f.cell = to; f.y = 0; face(1.35); await tween(ms * .42, t => { f.x = mix(LADDER, REST[0], t); f.z = mix(.62, REST[1], t); }); }
    f.walk = 0; face(0);
  }
  async function shove(f, d, ms = 260) { const [ax, s] = L.DIRS[d]; if (ax === 'x') { f.dir = s * 1.35; const x0 = f.x; await tween(ms, t => { f.x = x0 + s * .5 * Math.sin(t * Math.PI); }); } else { const y0 = f.y; await tween(ms, t => { f.y = y0 + Math.abs(Math.sin(t * Math.PI)) * .18; }); } f.dir = 0; }

  /* ---- the links between rooms, drawn when all four houses are out ---- */
  function makeLinks() {
    if (links) { scn.remove(links); links.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); } links = new T3.Group(); links.list = [];
    for (const e of L.WAYS) { if (!L.open(V.flags, e)) continue; const p = L.pos(e.a), q = L.pos(e.b); if (p.w !== q.w) continue; const flat = p.z === q.z, m = new T3.Mesh(flat ? new T3.BoxGeometry(1.5, .2, .06) : new T3.BoxGeometry(.2, 1.5, .06), new T3.MeshBasicMaterial({ color: ['#a8e4ff', '#ffe0b8', '#ffc06a', '#ffb08a'][p.w], transparent: true, opacity: 0, depthWrite: false })); m.renderOrder = 8; m.at = [e.a, flat ? PX / 2 * Math.sign(q.x - p.x) : LADDER, flat ? .32 : PY / 2 * Math.sign(q.z - p.z) + B.RH / 2 + (q.z > p.z ? 0 : 0)]; if (!flat) m.at[2] = q.z > p.z ? B.RH + .15 : -.15; links.add(m); links.list.push(m); }
    scn.add(links);
  }

  /* ---- each frame ---- */
  const col3 = (u, i) => { const a = Math.floor(clamp(V.wc, 0, 3)), b = Math.min(3, a + 1), t = V.wc - a; u.setRGB(...[0, 1, 2].map(k => mix(AIR[a][i][k], AIR[b][i][k], t))); };
  function frame(ms) {
    if (!ready) return; requestAnimationFrame(frame); const dt = Math.min(80, ms - now || 16); now = ms; const t = ms / 1000;
    if (document.hidden) return;
    for (const w of [...tweens]) { const k = clamp((ms - w.s) / w.ms); w.f(k); if (k >= 1) { tweens.splice(tweens.indexOf(w), 1); w.done(); } }
    const want = wanted(); if (want.length) { const t1 = performance.now(); do make(want.shift()); while (want.length && performance.now() - t1 < (cine === 'title' ? 24 : 8)); }
    const k = 1 - Math.exp(-dt / (cine === 'title' ? 1400 : cine ? 1100 : 260)), inst = pace === 0;
    if (cine === 'title' && !still) { const q = t * .11 % 6, s = q < 3 ? q : 6 - q, f = Math.floor(s); V.wc = clamp(f + smooth(.62, 1, s - f), 0, 3); }
    for (const a in look) look[a] += (aim[a] - look[a]) * (inst ? 1 : k); for (const a in inset) insetNow[a] += (inset[a] - insetNow[a]) * (inst ? 1 : 1 - Math.exp(-dt / 180)); for (const a in sky) sky[a] += (skyTo[a] - sky[a]) * (inst ? 1 : 1 - Math.exp(-dt / (cine ? 1800 : 500)));
    ptr.x += (ptr.tx - ptr.x) * .06; ptr.y += (ptr.ty - ptr.y) * .06; if (inst) ptr.x = ptr.y = 0; wob *= Math.exp(-dt / 900);
    const uw = Math.max(80, W - insetNow.l - insetNow.r), uh = Math.max(80, H - insetNow.t - insetNow.b), vis = look.h * H / uh, dist = vis / 2 / Math.tan(cam.fov * Math.PI / 360), px = vis / H;
    const ox = ((insetNow.r - insetNow.l) / 2) * px, oy = ((insetNow.t - insetNow.b) / 2) * px, sway = wob * Math.sin(t * 2.3);
    cam.position.set(look.x + ox + (ptr.x * .05 + .035 + sway * .04) * dist, look.y + oy + (.07 * look.tilt - ptr.y * .03) * dist, dist * .995); cam.lookAt(look.x + ox, look.y + oy, 0); cam.rotation.z += sway * .05; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const S = H / 2 / Math.tan(cam.fov * Math.PI / 360) * R.getPixelRatio();
    const su = skyMesh.material.uniforms; ['zen', 'hor', 'far_', 'near_'].forEach((n, i) => col3(su[n].value, i)); su.time.value = t; for (const n of ['dawn', 'comet', 'lift', 'cx', 'cy', 'tail', 'lean']) su[n].value = sky[n]; su.star.value = mix(.75, 1.25, V.wc / 3) * (V.wc > .5 && V.wc < 1.5 ? .6 : 1); su.pan.value = look.x + ptr.x * 2;
    const gu = ground.material.uniforms; col3(gu.s0.value, 4); col3(gu.s1.value, 5); col3(gu.dirt.value, 6); col3(gu.warm.value, 7); col3(gu.haze.value, 1); gu.alpha.value = clamp(1 - V.gang * 1.6) * clamp(1 - V.turn * 1.8); gu.dawn.value = sky.dawn; ground.visible = gu.alpha.value > .01;
    flakes.material.uniforms.time.value = still ? 3 : t; flakes.material.uniforms.scale.value = S; flakes.material.uniforms.k.value = (1 - sky.dawn) * (1 - .7 * V.gang); col3(flakes.material.uniforms.col.value, 5);
    const here = hero ? hero.cell : V.at;
    for (const r of rooms.values()) {
      const p = place(r.c), show = p.a > .01, w = L.pos(r.c).w; r.g.visible = show; const all = cine === 'title' || cine === 'end', tl = all ? 1 : r.c === here ? 1 : V.rooms[r.c] ? (mode === 'house' ? .74 : .82) : V.gang > .5 ? .6 : .1; r.on += (tl - r.on) * (inst ? 1 : 1 - Math.exp(-dt / 420)); if (!show) continue;
      r.g.position.set(p.X, p.Y, p.D); const u = r.u; u.alpha.value = p.a; u.lit.value = r.on; u.time.value = t + r.c * 3; u.hz.value = all ? 0 : .14 * (1 - r.on); if (r.fl) { const fu = r.fl.material.uniforms; fu.scale.value = S; fu.k.value = p.a * p.a * (.12 + .78 * r.on) * (1 + .06 * Math.sin(t * 5 + r.c)); }
      if (r.c === here && hero && hero.on && mode !== 'gang') { u.hp.value.set(hero.x + .2, 1.0 + hero.y, hero.z + .25); const h = lanternOn ? 2.6 + .25 * Math.sin(t * 9) : .32; u.hc.value.set(1 * h, .62 * h, .3 * h); } else if (cine === 'end') { u.hp.value.set(0, 2.1, .9); u.hc.value.set(2.6, 1.5, .7); } else u.hc.value.set(0, 0, 0);
    }
    for (const f of hero ? [hero, ...people] : people) {
      const p = f === hero && mode !== 'gang' ? place(f.cell) : place(f.cell); wear(f); const a = f.on ? (f === hero && !V.gang ? 1 : p.a) : 0; f.a += (a - f.a) * (inst ? 1 : .2); f.g.visible = f.a > .02; f.u.alpha.value = f.a; f.sh.material.uniforms.k.value = f.a;
      f.yaw += (f.dir - f.yaw) * (inst ? 1 : 1 - Math.exp(-dt / 90)); const bob = f.walk ? Math.abs(Math.sin(t * 11)) * .07 : 0; if (f === hero && out) f.g.position.set(out, hill(out, -1.2) + .02, -1.2); else f.g.position.set(p.X + f.x, p.Y + f.y + bob, (f === hero && !V.gang ? 0 : p.D) + f.z); f.body.rotation.set(0, f.yaw, f.walk ? Math.sin(t * 11) * .07 : 0); f.body.scale.y = 1 + (f.walk || still ? 0 : .008 * Math.sin(t * 2 + f.w)); f.body.position.y = 0; f.lamp.visible = f === hero && lanternOn && f.a > .5; f.lf.material.uniforms.scale.value = S; f.u.time.value = t; f.g.scale.setScalar(f.big || 1.06);
    }
    if (links) for (const m of links.list) { const [c, x, y] = m.at, p = place(c); m.position.set(p.X + x, p.Y + y, Z + .12); m.material.opacity = smooth(.7, 1, V.gang) * .92; m.visible = V.gang > .7; }
    R.render(scn, cam); api.onframe && api.onframe(t);
  }

  /* ---- what the page calls ---- */
  function focus() { // where the camera wants to be
    const uw = W - inset.l - inset.r, uh = H - inset.t - inset.b, as = uw / uh, [x, z] = cellOf(V.at);
    if (cine === 'title') { Object.assign(aim, { x: as > 1 ? -7.2 : 0, y: as > 1 ? 4.2 : 6.4, h: Math.max(as > 1 ? 21 : 27, 15.6 / as), tilt: .5 }); return; }
    if (cine === 'end') { Object.assign(aim, { x: as > 1 ? 7 : 8.2, y: as > 1 ? 6.6 : 8.4, h: Math.max(23, 15 / as), tilt: .25 }); return; }
    if (mode === 'gang') { const tall = W / H < 1.15, w = tall ? 2 * (3 * PX + 2) : 4 * (3 * PX + 2), h = tall ? 2 * (3 * PY + 2.6) : 3 * PY + 2.8; Object.assign(aim, { x: 0, y: B.RH / 2 + .5, h: Math.max(h * 1.03, w * (tall ? 1.01 : 1.05) / as), tilt: .35 }); return; }
    if (mode === 'turn') { Object.assign(aim, { x: 0, y: B.RH / 2 + .35, h: Math.max(12.4, 19.2 / as), tilt: .7 }); return; }
    if (api.wide) { Object.assign(aim, { x: 0, y: B.RH / 2 + .5, h: Math.max(13.2, 14.6 / as), tilt: 1 }); return; }
    const h = clamp(15 / as, 9.2, 12.6), hw = Math.max(h, 5.5 / as), cx = (x - 1) * PX, cy = (z - 1) * PY + B.RH / 2, room = clamp(1 - (hw * as) / 15.5); Object.assign(aim, { x: cx * clamp(.35 + room * 1.3), y: mix(B.RH / 2, cy, clamp(1.12 - (hw - 5) / 9)), h: hw, tilt: 1 });
  }
  function size() { W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); skyMesh.material.uniforms.res.value.set(W * R.getPixelRatio(), H * R.getPixelRatio()); focus(); }
  const vec = () => new T3.Vector3();
  const api = {
    wide: false, onframe: null, COAT, get ok() { return ready; }, get mode() { return mode; }, get turning() { return V.turn > .01 && V.turn < .99; },
    set pace(v) { pace = v; }, get pace() { return pace; },
    init(canvas, { calm } = {}) {
      cv = canvas; still = !!calm; if (typeof THREE === 'undefined') return false; T3 = THREE;
      try { R = new T3.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { return false; }
      R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.autoClear = true; scn = new T3.Scene(); cam = new T3.PerspectiveCamera(25, 1, 1, 400); backdrop(); outside(); hero = figure(0); ready = true; size(); Object.assign(look, aim);
      addEventListener('resize', size); addEventListener('pointermove', e => { if (still || e.pointerType === 'touch') return; ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true }); now = performance.now(); requestAnimationFrame(frame); return true;
    },
    /* match a saved state at once */
    sync(S, snap) { V.flags = S.flags; V.rooms = S.rooms; lanternOn = S.items.includes('lamp'); if (snap) { V.at = S.at; const [x, , w] = cellOf(S.at); V.xc = x; V.wc = w; if (hero) { hero.cell = S.at; hero.x = REST[0]; hero.y = 0; hero.z = REST[1]; } skyTo.comet = this.nightComet(w); } if (ready) focus(); },
    nightComet: w => [0, 0, .8, 1.25][w], flagsNow: f => { V.flags = f; },
    async walk(to, axis, dir) { // the hero goes to a neighbouring room
      const q = L.pos(to), from = V.at; V.at = to; if (!ready) return; focus();
      if (axis === 'w') { const a = V.wc; wob = still ? 0 : 1; skyTo.comet = this.nightComet(q.w); await tween(still ? 350 : 1500, t => { V.wc = mix(a, q.w, ease(t)); if (t > .5) hero.cell = to; }); hero.cell = to; V.wc = q.w; }
      else { const a = V.xc; if (V.turn > .5) V.xc = q.x; await stroll(hero, to); V.xc = q.x; }
    },
    async jump(to) { V.at = to; if (!ready) return; const q = L.pos(to), a = V.wc; focus(); skyTo.comet = this.nightComet(q.w); hero.on = 0; await tween(420, t => { V.wc = mix(a, q.w, ease(t)); }); V.xc = q.x; V.wc = q.w; hero.cell = to; hero.x = REST[0]; hero.z = REST[1]; hero.y = 0; hero.on = 1; },
    nudge(axis, dir) { if (ready && axis !== 'w') shove(hero, L.DIRS.findIndex(([a, d]) => a === axis && d === dir)); },
    async turn(on) { mode = on ? 'turn' : 'house'; if (!ready) return; focus(); const a = V.turn, b = on ? 1 : 0; await tween(still ? 300 : 1300, t => { V.turn = mix(a, b, ease(t)); }); V.turn = b; },
    async gang(on, crew) {
      if (!on) { mode = 'house'; if (!ready) return; people.forEach(f => { f.on = 0; }); hero.on = 1; focus(); await tween(still ? 300 : 1100, t => { V.gang = 1 - t; }); V.gang = 0; people.forEach(f => scn.remove(f.g)); people = []; return; }
      const fresh = mode !== 'gang'; mode = 'gang'; if (!ready) return; if (V.turn) V.turn = 0; makeLinks(); if (!people.length) people = [0, 1, 2, 3].map(figure); this.crewAt(crew); hero.on = 0; people.forEach(f => { f.on = 1; f.big = 1.55; }); focus(); if (fresh) { await tween(still ? 300 : 1500, t => { V.gang = t; }); } V.gang = 1;
    },
    crewAt(crew) { people.forEach((f, w) => { if (crew[w] === undefined) return; f.cell = crew[w]; f.x = REST[0]; f.y = 0; f.z = REST[1]; f.walk = 0; f.dir = 0; }); },
    crewStep(w, to, d, ms = 420) { const f = people[w]; if (!f) return Promise.resolve(); return to === f.cell ? shove(f, d, ms * .6) : stroll(f, to, ms); },
    relink() { if (ready && mode === 'gang') makeLinks(); },
    cine(k) { cine = k || ''; if (!ready) return; if (k === 'title') { Object.assign(skyTo, { lift: -.06, comet: 0, dawn: 0 }); hero.on = 0; } else if (k === 'end') { out = 10.6; hero.dir = 2.5; hero.on = 1; Object.assign(skyTo, { dawn: .82, comet: 1.5, tail: .8, cx: .16, cy: .04, lift: -.2, lean: -.7 }); } else { if (out) { out = 0; hero.dir = 0; } hero.on = 1; Object.assign(skyTo, { dawn: 0, lift: 0, cx: .31, cy: .2, tail: .42, lean: .8, comet: this.nightComet(Math.round(V.wc)) }); } focus(); },
    res(k) { if (ready) { R.setPixelRatio(k); size(); } },
    snap() { focus(); Object.assign(look, aim); Object.assign(sky, skyTo); Object.assign(insetNow, inset); },
    sky(o) { Object.assign(skyTo, o); }, setWorld(w) { V.wc = w; }, heroOn(v) { if (hero) hero.on = v ? 1 : 0; },
    frame(o) { Object.assign(inset, o); if (ready) focus(); }, refocus() { if (ready) focus(); },
    /* a point inside a room, in page pixels */
    project(c, [x, y, z]) { if (!ready) return null; const p = place(c), v = vec().set(p.X + x, p.Y + y, p.D + z).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, a: p.a, in: v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 }; },
    /* which room is under a page point (on the cut plane) */
    pick(px, py) { if (!ready) return -1; const v = vec().set(px / W * 2 - 1, 1 - py / H * 2, .5).unproject(cam).sub(cam.position), k = (Z - cam.position.z) / v.z, X = cam.position.x + v.x * k, Y = cam.position.y + v.y * k; for (let c = 0; c < 36; c++) { const p = place(c); if (p.a > .5 && Math.abs(X - p.X) < PX / 2 && Y > p.Y - .1 && Y < p.Y + B.RH + .1) return c; } return -1; },
    buildAll, get stats() { return { rooms: rooms.size, left: ready ? wanted().length : 0, calls: R ? R.info.render.calls : 0, tris: R ? R.info.render.triangles : 0 }; }, V,
  };
  return api;
})();
