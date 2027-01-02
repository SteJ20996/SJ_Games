/* 配乐和音效，全部现场合成。没有一道题靠听。
   一首曲子三层：冷的（钟琴和风，现在）、暖的（弦和竖琴，圈打开的时候）、大的（鼓、低音、号角，神迹和回放）。 */
const Sound = (() => {
  const BEAT = .3, hz = m => 440 * 2 ** ((m - 69) / 12);
  const TUNE = [[74, 0, 77, 0, 81, 0, 79, 77], [76, 0, 0, 72, 74, 0, 0, 0], [74, 0, 77, 0, 82, 0, 81, 79], [81, 0, 0, 0, 0, 0, 77, 79], [81, 0, 84, 0, 86, 0, 84, 81], [79, 0, 0, 77, 79, 0, 81, 0], [77, 0, 74, 0, 79, 0, 77, 76], [74, 0, 0, 0, 0, 0, 0, 0]];
  const CHORD = [[38, 57, 62, 65], [36, 55, 60, 64], [34, 58, 62, 65], [41, 57, 60, 65], [41, 57, 60, 65], [36, 55, 60, 64], [34, 58, 62, 67], [38, 57, 62, 65]];
  let ac, out, wet, noise, wind, rec, parts = [], on = true, warm = 0, full = 0, hush = 0, next = 0, n = 0, timer;
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(.0005, t + a + d); };
  const tone = (to, t, f, type, a, peak, d, cut, f2) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d); env(g, t, a, peak, d); let e = o; if (cut) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q); e = q; } e.connect(g); g.connect(to); o.start(t); o.stop(t + a + d + .05); return o; };
  const hiss = (to, t, f, q, a, peak, d, type = 'bandpass', f2) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + d); b.Q.value = q; env(g, t, a, peak, d); s.connect(b); b.connect(g); g.connect(to); s.start(t, Math.random()); s.stop(t + a + d + .05); };
  const bell = (to, t, m, v) => { tone(to, t, hz(m), 'sine', .003, .17 * v, 1.7); tone(to, t, hz(m) * 2.76, 'sine', .002, .04 * v, .5); tone(to, t, hz(m) * 5.4, 'sine', .001, .013 * v, .15); };
  const bow = (to, t, m, v, d, cut = 700) => { for (const c of [-6, 5]) tone(to, t, hz(m), 'sawtooth', d * .3, .042 * v, d * .95, cut).detune.value = c; };
  const horn = (to, t, m, v, d) => { for (const c of [-3, 4]) tone(to, t, hz(m), 'sawtooth', .06, .07 * v, d, 1150).detune.value = c; tone(to, t, hz(m - 12), 'triangle', .05, .1 * v, d, 700); };
  const drum = (to, t, v, f = 62) => { tone(to, t, f, 'sine', .004, .75 * v, .55, 0, f * .55); hiss(to, t, 190, .9, .003, .22 * v, .13); };
  const level = (s = .6) => { if (!ac) return; const t = ac.currentTime, k = 1 - hush; [[full ? .8 : .75, 0], [full ? .95 : warm ? .8 : .1, 1], [full ? .95 : 0, 2]].forEach(([g, i]) => parts[i].gain.setTargetAtTime(g * k, t, s)); wind.gain.setTargetAtTime((full ? .012 : warm ? .016 : .05) * (1 - hush * .3), t, 1); };
  function play(t, i) {
    const bar = (i >> 3) % 8, k = i % 8, c = CHORD[bar], [a, b, d] = parts, m = TUNE[bar][k], lap = i >> 6;
    if (m && (full || lap % 2 || k < 4)) bell(a, t, m + (full ? 12 : 0), k ? .7 : .95); if (!k) { c.slice(1).forEach(q => bow(b, t, q, .95, BEAT * 8)); bow(a, t, c[0], .55, BEAT * 8, 260); } bell(b, t, c[1 + [0, 1, 2, 1, 2, 1, 0, 1][k]] + 12, .34);
    if (full) { if (m) horn(d, t, m - 12, .85, m && k === 0 && !TUNE[bar][1] ? BEAT * 2.4 : BEAT * 1.3); if (!k || k === 3 || k === 6) tone(d, t, hz(c[0]), 'triangle', .02, .42, BEAT * 2, 380); if (!k || k === 4) drum(d, t, k ? .45 : .8); if (k === 6 || (k === 7 && bar % 2)) drum(d, t, .34, 84); if (k % 2) hiss(d, t, 7000, .6, .002, .035, .06, 'highpass'); if (!k && !(bar % 4)) hiss(d, t, 5000, .4, .01, .09, 2.2, 'highpass'); }
  }
  const tick = () => { if (!ac || ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + .08; while (next < ac.currentTime + .5) { play(next, n++); next += BEAT; } };
  function wire(c) {
    ac = c; const comp = ac.createDynamicsCompressor(), vol = ac.createGain(); comp.threshold.value = -15; comp.ratio.value = 4; vol.gain.value = .8; out = ac.createGain(); out.connect(comp); comp.connect(vol); vol.connect(ac.destination); api.vol = vol; api.bus = comp;
    const N = ac.sampleRate * 3 | 0, ir = ac.createBuffer(2, N, ac.sampleRate); for (let h = 0; h < 2; h++) { const d = ir.getChannelData(h); for (let i = 0; i < N; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / N) ** 3; } const rev = ac.createConvolver(); rev.buffer = ir; wet = ac.createGain(); wet.gain.value = .36; wet.connect(rev); rev.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    parts = [0, 1, 2].map(() => { const g = ac.createGain(); g.gain.value = 0; g.connect(out); g.connect(wet); return g; }); wind = ac.createGain(); wind.gain.value = 0; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), lfo = ac.createOscillator(), lg = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 430; f.Q.value = .8; lfo.frequency.value = .08; lg.gain.value = 200; lfo.connect(lg); lg.connect(f.frequency); s.connect(f); f.connect(wind); wind.connect(out); s.start(); lfo.start();
  }
  const now = f => { if (ac && on && ac.state === 'running') f(ac.currentTime + .01); };
  const FX = {
    step: t => { hiss(out, t, 420, .8, .004, .5, .07, 'lowpass'); tone(out, t, 120, 'sine', .004, .05, .06); }, scrape: t => { hiss(out, t, 190, .9, .05, 1.1, .26, 'bandpass', 270); hiss(out, t, 900, 1.4, .04, .22, .22); }, bump: t => tone(out, t, 90, 'sine', .004, .2, .12), no: t => [55, 54].forEach((m, i) => tone(out, t + i * .11, hz(m), 'triangle', .008, .15, .15, 700)),
    hit: (t, v = .5) => { drum(out, t, .5 + v * .6, 54); hiss(wet, t, 320, .6, .004, .35 * v + .1, .5, 'lowpass'); }, lock: t => { tone(wet, t, 1320, 'sine', .002, .07, .35); tone(out, t, 130, 'sine', .004, .25, .2); hiss(out, t, 2400, 4, .001, .12, .03); },
    rewind: (t, d = .6) => { hiss(out, t, 300, .9, d * .7, 1.3, d * .3, 'bandpass', 3600); tone(wet, t, 90, 'sawtooth', d * .7, .42, d * .3, 1200, 540); for (let i = 0; i < d * 18; i++) { const u = (i / (d * 18)) ** .7; hiss(out, t + u * d, 3000 + u * 2600, 5, .001, .4, .02); } [86, 81, 77, 74].forEach((m, i) => tone(wet, t + i * d * .22, hz(m), 'sine', d * .1, .13, d * .2)); },
    shutter: (t, open) => { hiss(out, t, 3400, 1.6, .001, .4, .035); hiss(out, t + .07, 1900, 1.4, .001, .34, .05); tone(wet, t + .05, open ? 220 : 440, 'sine', .01, .18, .5, 0, open ? 440 : 220); (open ? [69, 74, 77, 81] : [81, 77, 74, 69]).forEach((m, i) => bell(wet, t + .06 + i * .05, m, .5)); drum(out, t + .05, .5, 70); },
    lens: t => { bell(out, t, 88, .4); bell(wet, t + .05, 93, .6); }, tap: t => tone(out, t, 640, 'sine', .002, .13, .07), giant: t => { for (let i = 0; i < 20; i++) drum(out, t + i * .14 + Math.random() * .05, .18 + i * .022, 44 + Math.random() * 30); hiss(wet, t, 160, .8, 2.2, .7, 1.2, 'bandpass', 900); tone(wet, t, 36, 'sawtooth', 2.6, .2, .6, 500, 146); }, big: t => { drum(out, t, 1.1, 48); hiss(wet, t, 5200, .4, .005, .2, 2.6, 'highpass'); [50, 57, 62, 66, 69, 74].forEach(m => horn(wet, t, m, .55, 2.6)); },
    fall: t => { hiss(out, t, 1800, .6, .5, 1, 1.3, 'bandpass', 180); tone(wet, t, 392, 'sawtooth', .15, .3, 1.6, 900, 49); }, gone: t => { drum(out, t, 1.1, 38); hiss(wet, t, 120, .7, .02, .9, 2.4, 'lowpass'); }, quake: t => { hiss(out, t, 110, .8, .3, .9, 1.3, 'lowpass'); drum(out, t, .7, 42); },
  };
  const api = {
    get on() { return on; }, get ready() { return !!ac; },
    start() { if (ac) { ac.resume && ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { wire(new A()); } catch { ac = null; return; } ac.resume && ac.resume(); next = ac.currentTime + .1; timer = setInterval(tick, 120); api.vol.gain.value = on ? .8 : 0; level(.8); document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume()); },
    mute(v) { on = !v; if (ac) api.vol.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); }, warm(v) { warm = v ? 1 : 0; level(.35); }, full(v) { if (v && !full) n = Math.ceil(n / 64) * 64; full = v ? 1 : 0; level(v ? .15 : 1.2); }, hush(v) { hush = v; level(.35); },
    tap() { if (!ac) return null; rec = rec || ac.createMediaStreamDestination(); api.bus.connect(rec); return rec.stream; }, untap() { if (rec) try { api.bus.disconnect(rec); } catch {} },
    /* 给测试用：不出声，算出一段声音的大小 */
    async render(sec, kind) { const o = new OfflineAudioContext(2, 44100 * sec, 44100), keep = [ac, out, wet, noise, wind, parts, full]; wire(o); full = kind === 'full' ? 1 : 0; [.75, kind === 'cold' ? .1 : .9, full].forEach((g, i) => { parts[i].gain.value = g; }); if (FX[kind]) FX[kind](.02, .8); else for (let i = 0; i * BEAT < sec - .1; i++) play(i * BEAT + .02, i); const b = await o.startRendering(); [ac, out, wet, noise, wind, parts, full] = keep; let pk = 0, sq = 0; const d = b.getChannelData(0); for (const v of d) { pk = Math.max(pk, Math.abs(v)); sq += v * v; } return { kind, peak: +pk.toFixed(3), rms: +Math.sqrt(sq / d.length).toFixed(4) }; }, kinds: Object.keys(FX),
  };
  for (const k in FX) api[k === 'tap' ? 'click' : k] = (...v) => now(t => FX[k](t, ...v));
  return api;
})();
