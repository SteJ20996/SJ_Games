/* 万屋归一 · music and noises, all made on the spot. One tune in four parts, and each house plays only one of them:
   空屋 the music box, 名屋 the harp, 暖屋 the strings, 断屋 the bass. When the houses come together, so do the parts. */
const Sound = (() => {
  const BEAT = .34, hz = m => 440 * 2 ** ((m - 69) / 12);
  const TUNE = [[79, 84, 88, 86, 84, 81, 79, 84], [81, 84, 88, 86, 84, 83, 81, 0], [77, 81, 84, 86, 84, 81, 77, 81], [79, 83, 86, 88, 86, 83, 79, 0], [81, 84, 88, 91, 88, 86, 84, 83], [81, 0, 84, 0, 89, 88, 86, 84], [86, 0, 81, 0, 86, 88, 89, 86], [83, 0, 86, 0, 91, 0, 0, 0]];
  const CHORD = [[48, 55, 60, 64], [45, 52, 60, 64], [41, 53, 57, 60], [43, 50, 59, 62], [45, 52, 60, 64], [41, 53, 57, 60], [50, 53, 57, 60], [43, 50, 55, 59]], HARP = [0, 2, 1, 3, 2, 3, 1, 2];
  let ac, out, wet, parts = [], on = true, world = 0, full = 0, hush = 0, next = 0, step = 0, timer, noise, wind;
  const env = (g, t, a, peak, d, r = .001) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(r, t + a + d); };
  const tone = (to, t, f, type, a, peak, d, cut) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; env(g, t, a, peak, d); let e = o; if (cut) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q); e = q; } e.connect(g); g.connect(to); o.start(t); o.stop(t + a + d + .05); return o; };
  const hiss = (to, t, f, q, a, peak, d, type = 'bandpass', f2) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + d); b.Q.value = q; env(g, t, a, peak, d); s.connect(b); b.connect(g); g.connect(to); s.start(t, Math.random()); s.stop(t + a + d + .05); };
  const box = (to, t, m, v) => { tone(to, t, hz(m), 'sine', .003, .2 * v, 1.5); tone(to, t, hz(m) * 3.01, 'sine', .002, .05 * v, .4); tone(to, t, hz(m) * 5.43, 'sine', .001, .018 * v, .14); };
  const harp = (to, t, m, v) => { tone(to, t, hz(m), 'triangle', .006, .2 * v, 1.1, 1800); tone(to, t, hz(m) * 2, 'sine', .004, .04 * v, .5); };
  const bow = (to, t, m, v, d) => { for (const c of [-4, 5]) { const o = tone(to, t, hz(m), 'sawtooth', d * .32, .045 * v, d * .95, 620 + 500 * full); o.detune.value = c; } };
  const drum = (to, t, v, f = 58) => { const o = tone(to, t, f, 'sine', .004, .6 * v, .6); o.frequency.exponentialRampToValueAtTime(f * .62, t + .3); };
  const gains = () => [0, 1, 2, 3].map(w => full ? [1, .8, .95, .95][w] : w === world ? [.85, .8, .85, .9][w] : [[0, .0, .22, .12], [.0, 0, .3, .1], [.25, .16, 0, .25], [.1, 0, .25, 0]][world][w]);
  const level = (s = 1.2) => { if (!ac) return; const t = ac.currentTime; gains().forEach((g, w) => parts[w].gain.setTargetAtTime(g * (1 - hush), t, s)); wind.gain.setTargetAtTime(full ? .01 : [.035, .008, .004, .075][world] * (1 - hush * .5), t, 1); };
  function play(t, i) { // one eighth note
    const bar = Math.floor(i / 8) % 8, k = i % 8, c = CHORD[bar], [a, b, d, e] = parts, lap = Math.floor(i / 64);
    const n = TUNE[bar][k]; if (n && (full || world !== 0 || lap % 2 || k < 5)) box(a, t, n, k ? .8 : 1);
    harp(b, t, c[HARP[k]] + 12, k % 4 ? .62 : .9); if (k === 0) { c.slice(1).forEach(m => bow(d, t, m, .9, BEAT * 8)); if (full) bow(d, t, TUNE[bar][0] - 12, .8, BEAT * 8); }
    if (k === 0 || k === 5) { tone(e, t, hz(c[0] - 12), 'triangle', .03, .42, BEAT * (k ? 3 : 4.6), 420); } if (k === 0 && (full || world === 3)) drum(e, t, full ? .5 : .28); if (full && k === 4) drum(e, t, .3, 72); if (full && k === 6 && bar % 4 === 3) { drum(e, t, .3, 66); drum(e, t + BEAT / 2, .4, 66); }
    if (full && k === 0 && bar === 0) hiss(out, t, 5200, .4, .02, .05, 2.4, 'highpass');
  }
  const tick = () => { if (!ac || ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + .08; while (next < ac.currentTime + .5) { play(next, step++); next += BEAT; } };
  function wire(c) {
    ac = c; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; const vol = ac.createGain(); vol.gain.value = .8; out = ac.createGain(); out.connect(comp); comp.connect(vol); vol.connect(ac.destination); api.vol = vol;
    const n = ac.sampleRate * 2.8, ir = ac.createBuffer(2, n, ac.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } const rev = ac.createConvolver(); rev.buffer = ir; wet = ac.createGain(); wet.gain.value = .32; wet.connect(rev); rev.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    parts = [0, 1, 2, 3].map(() => { const g = ac.createGain(); g.gain.value = 0; g.connect(out); g.connect(wet); return g; }); wind = ac.createGain(); wind.gain.value = 0; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), lfo = ac.createOscillator(), lg = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .8; lfo.frequency.value = .09; lg.gain.value = 190; lfo.connect(lg); lg.connect(f.frequency); s.connect(f); f.connect(wind); wind.connect(out); s.start(); lfo.start();
  }
  const fx = { // short noises
    step: t => hiss(out, t, 240, 1.2, .004, .16, .07), door: t => { hiss(out, t, 420, 2, .01, .12, .16); tone(out, t + .08, 110, 'sine', .01, .16, .16); }, ladder: t => { for (let i = 0; i < 3; i++) hiss(out, t + i * .13, 900, 4, .003, .1, .05); },
    tap: t => tone(out, t, 620, 'sine', .002, .07, .07), flip: t => { tone(wet, t, 1560, 'sine', .002, .09, .25); hiss(out, t, 3000, 3, .002, .05, .04); }, paper: t => hiss(out, t, 2600, .7, .03, .09, .2, 'bandpass', 1400), bump: t => { tone(out, t, 84, 'sine', .004, .32, .16); hiss(out, t, 300, 1, .003, .12, .07); },
    sip: t => { for (let i = 0; i < 2; i++) { const o = tone(out, t + i * .17, 210, 'sine', .02, .2, .12); o.frequency.exponentialRampToValueAtTime(390, t + i * .17 + .12); } hiss(wet, t + .3, 380, 1.6, .5, .3, 1.1, 'bandpass', 2400); [60, 67, 72, 76, 79].forEach((m, i) => box(wet, t + .35 + i * .11, m + 12, .5)); }, wake: t => { hiss(wet, t, 2400, 1.6, .2, .26, 1.1, 'bandpass', 380); [79, 76, 72, 67, 60].forEach((m, i) => box(wet, t + .1 + i * .11, m + 12, .5)); },
    give: t => [76, 83].forEach((m, i) => box(wet, t + i * .12, m, .7)), right: t => [72, 76, 79, 84, 88].forEach((m, i) => box(wet, t + i * .1, m, .95)), wrong: t => [51, 50].forEach((m, i) => tone(out, t + i * .16, hz(m), 'triangle', .01, .22, .26, 700)),
    douse: t => hiss(out, t, 5000, .6, .01, .35, .9, 'highpass'), fire: t => { hiss(out, t, 700, .6, .2, .3, 1.5, 'lowpass'); for (let i = 0; i < 14; i++) hiss(out, t + Math.random() * 1.8, 2600, 5, .001, .2, .03); }, rumble: t => { drum(out, t, .9, 44); hiss(out, t, 130, .7, .5, .8, 2.6, 'lowpass'); drum(out, t + .9, .6, 40); }, lamp: t => { box(wet, t, 84, 1); tone(wet, t, hz(48), 'sine', .05, .2, 1.4); },
    tune: t => TUNE[0].forEach((m, i) => box(wet, t + i * BEAT, m, 1.3)), turn: t => { hiss(wet, t, 180, 1.2, .5, .5, .8, 'bandpass', 620); tone(out, t, 65, 'sine', .3, .2, .9); },
  };
  const api = {
    get on() { return on; }, TUNE,
    start() { if (ac) { ac.resume && ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { wire(new A()); } catch { ac = null; return; } ac.resume && ac.resume(); next = ac.currentTime + .1; timer = setInterval(tick, 120); api.vol.gain.value = on ? .8 : 0; level(.8); document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume()); },
    mute(v) { on = !v; if (ac) api.vol.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); }, world(w) { world = w; level(); }, full(v) { full = v ? 1 : 0; level(v ? .5 : 1.5); }, hush(v) { hush = v; level(.4); }, fx(k) { if (ac && on && fx[k] && ac.state === 'running') fx[k](ac.currentTime + .01); },
    /* for the tests: render a stretch without a loudspeaker */
    async render(sec, w, all) { const o = new OfflineAudioContext(2, 44100 * sec, 44100), keep = [ac, out, wet, parts, noise, wind, world, full]; wire(o); world = w; full = all; gains().forEach((g, i) => { parts[i].gain.value = g; }); for (let i = 0; i * BEAT < sec - .1; i++) play(i * BEAT + .02, i); const b = await o.startRendering(); [ac, out, wet, parts, noise, wind, world, full] = keep; let pk = 0, sq = 0; const d = b.getChannelData(0); for (const v of d) { pk = Math.max(pk, Math.abs(v)); sq += v * v; } return { peak: +pk.toFixed(3), rms: +Math.sqrt(sq / d.length).toFixed(4) }; },
  };
  return api;
})();
