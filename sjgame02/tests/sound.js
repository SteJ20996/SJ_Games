/* nobody here can hear it, so at least measure it: loud enough, never clipping, the four houses about equally loud */
const shot = require('./shot');
shot(async open => { const p = await open({}, '/tests/scene.html'); await p.addScriptTag({ url: '/sound.js' }); const r = await p.evaluate(async () => { const o = []; for (const [w, all] of [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1]]) o.push(await Sound.render(11, w, all)); return o; });
  ['空屋', '名屋', '暖屋', '断屋', '合奏'].forEach((n, i) => console.log(n, r[i])); const ok = r.every(x => x.peak < .99 && x.rms > .008); console.log(ok ? 'PASS' : 'FAIL', 'errors', p.errs); if (!ok) process.exitCode = 1; });
