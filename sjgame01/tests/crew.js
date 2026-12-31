const run = require('./shot.js'), assert = require('assert');
run(async (open, out) => {
  if (process.argv[2] === 'looks') { for (const [n, o, l] of [['m9', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, 8], ['m7', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, 6], ['s10', { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }, 9], ['t11', { viewport: { width: 720, height: 900 } }, 10]]) {
    const q = await open(o); await q.click(`[data-l="${l}"]`); await q.waitForTimeout(1200); if (n === 'm9') { await q.tap('[data-op="go"]'); await q.tap('[data-op="turn"]'); } await q.waitForTimeout(200); await q.screenshot({ path: `${out}/h_${n}.png` }); console.log(n, 'overflow', await q.evaluate(() => document.documentElement.scrollWidth - innerWidth), q.errs); } return; }
  const p = await open({ viewport: { width: 1280, height: 800 } }), G = (f, a) => p.evaluate(f, a);
  await p.click('[data-l="6"]'); await p.waitForTimeout(1100); await p.screenshot({ path: out + '/g7.png' });
  const path = await G(() => __game.info.path.map(k => __game.S.dirs[k])); for (const [a, d] of path) await p.click(`#deck [data-move="${a},${d}"]`); assert(await G(() => __game.S.won)); console.log('level 7 orders', path.length, await p.innerText('#verdict'));
  await p.waitForTimeout(900); await p.click('#next');
  for (const l of [7, 8, 9, 10]) {
    if (l > 7) await p.click(`[data-l="${l}"]`); await p.waitForTimeout(700); await p.waitForFunction(() => __game.info?.hits); console.log('level', l + 1, await p.innerText('#verdict'), (await p.innerText('#facts')).replace(/\s+/g, ' '));
    const ans = await G(() => __game.S.L.answer);
    // a wrong chant first: it must be reported as going round for ever
    await p.click('[data-op="go"]'); await p.click('#chantB'); await p.waitForFunction(() => /兜圈子|天亮了/.test(document.getElementById('say').textContent), null, { timeout: 15000 }); if (l === 8) console.log(await p.innerText('#say'));
    for (const [i, [op, when]] of ans.entries()) { await p.click(`[data-slot="${i}"]`); await p.click(`[data-op="${op}"]`); while (await G(i => __game.S.prog[i].when, i) !== when) await p.click(`[data-when="${i}"]`); }
    await p.click('#oneB'); await p.waitForTimeout(260); await p.click('#chantB'); await p.waitForTimeout(l === 10 ? 2600 : 1200); await p.screenshot({ path: `${out}/g${l + 1}.png` });
    const t = Date.now(); await p.waitForFunction(() => __game.S.won, null, { timeout: 40000 }); console.log('  solved, rounds', await G(() => __game.S.fate.join()), 'ms', Date.now() - t); await p.waitForTimeout(900); if (l === 10) await p.screenshot({ path: out + '/g_win.png' });
  }
  // right idea, wrong hand: dawn comes first, also when stepping by hand
  await p.click('[data-l="8"]'); await p.waitForTimeout(500); for (const [i, op, when] of [[0, 'go', ''], [1, 'back', 'hit'], [2, 'turn', '']]) { await p.click(`[data-slot="${i}"]`); await p.click(`[data-op="${op}"]`); while (await G(i => __game.S.prog[i].when, i) !== when) await p.click(`[data-when="${i}"]`); }
  await p.click('#chantB'); await p.waitForFunction(() => /天亮了/.test(document.getElementById('say').textContent), null, { timeout: 20000 }); console.log(await p.innerText('#say'), 'won', await G(() => __game.S.won)); assert.equal(await G(() => __game.S.won), false);
  console.log('errors', p.errs); assert.equal(p.errs.length, 0);
});
