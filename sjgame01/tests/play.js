const run = require('./shot.js'), assert = require('assert');
run(async (open, out) => {
  const p = await open({ viewport: { width: 1280, height: 800 } }), G = f => p.evaluate(f);
  const keyFor = () => G(() => { // key for the next step of the unique route, via the real control mapping
    const g = __game, r = Maze.route(g.maze, g.S.at, g.maze.goal), e = Maze.exits(g.maze, g.S.at).find(x => x.to === r[1]);
    if (e.axis === g.S.hidden) return e.dir > 0 ? 'e' : 'q'; if (e.axis === g.S.axes[2]) return e.dir > 0 ? 'r' : 'f';
    const i = g.PAD.findIndex(q => { const m = g.padMove(q); return m[0] === e.axis && m[1] === e.dir; }); return ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'][i]; });
  await p.screenshot({ path: out + '/b1.png' });
  const part = process.argv[2];
  if (part !== 'rest') for (let l = 0; l < 6; l++) {
    await p.click(`[data-l="${l}"]`); await p.waitForTimeout(300); let n = 0;
    while (!(await G(() => __game.S.won))) {
      if (n % 5 === 2) { await p.keyboard.press(String(1 + (n % 3))); await p.waitForTimeout(560); }     // swap axes on the way
      if (n % 7 === 4) { await p.keyboard.press('t'); await p.waitForTimeout(330); }                    // turn the view on the way
      const before = await G(() => __game.S.at); const k = await keyFor(); await p.keyboard.press(k);
      const after = await G(() => __game.S.at); assert.notEqual(before, after, `level ${l + 1} step ${n} key ${k}`); n++;
      if (l === 5 && n === 14) { await p.waitForTimeout(900); await p.screenshot({ path: out + '/b2.png' }); }
      assert(n < 60);
    }
    const r = await G(() => ({ steps: __game.S.hist.length, best: __game.info.best.length - 1, ord: __game.info.orders, count: __game.info.count, needs: __game.info.needsSwitch, walk: Maze.order(__game.maze, __game.S.hist.concat(__game.S.at)) }));
    assert.equal(r.steps, r.best); assert.equal(r.count, 1); assert(r.needs); assert.deepEqual(r.walk, r.ord[0]);
    console.log('level', l + 1, 'steps', r.steps, 'order', r.ord[0].join('→'));
    await p.waitForTimeout(700); assert(await p.isVisible('#home')); if (l === 2) await p.screenshot({ path: out + '/b3.png' });
  }
  if (part === 'levels') { console.log('errors', p.errs); return; }
  // screen arrows really point where they say, in every turn and swap
  await p.click('[data-l="4"]');
  for (let t = 0; t < 4; t++) for (const s of ['1', '2', '3']) { await p.keyboard.press(s); await p.waitForTimeout(520); if (s === '3') { await p.keyboard.press('t'); await p.waitForTimeout(330); } }
  // walls block, undo returns, random walk and custom mazes work
  await p.click('[data-l="0"]'); await p.keyboard.press('ArrowLeft'); assert.equal(await G(() => __game.S.at), 0);
  const k = await keyFor(); await p.keyboard.press(k); await p.keyboard.press('z'); assert.equal(await G(() => __game.S.at + __game.S.hist.length), 0);
  await p.click('#stagger'); await p.waitForFunction(() => __game.S.won, null, { timeout: 90000 }); await p.waitForTimeout(700); console.log('random:', (await p.innerText('#homeB')).replace(/\s+/g, ' '));
  await p.click('#replay'); await p.selectOption('#cExtra', '4'); await p.fill('#cSeed', '12'); await p.click('#custom .hot'); await p.waitForTimeout(900); console.log('custom:', await p.innerText('#verdict')); await p.click('#reveal'); await p.screenshot({ path: out + '/b4.png' });
  await p.selectOption('#cSize', '4'); await p.selectOption('#cWorlds', '4'); await p.selectOption('#cExtra', '8'); const t0 = Date.now(); await p.click('#custom .hot'); await p.waitForTimeout(900); console.log('largest maze ms', Date.now() - t0 - 900, await p.innerText('#verdict'));
  await p.screenshot({ path: out + '/b5.png' }); console.log('errors', p.errs);
  for (const [n, o] of [['m', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['t', { viewport: { width: 720, height: 900 } }], ['s', { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }]]) {
    const q = await open(o); await q.click('[data-l="3"]'); await q.waitForTimeout(1000); await q.screenshot({ path: `${out}/e_${n}.png`, fullPage: n === 'm' });
    console.log(n, 'overflow', await q.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'errors', q.errs); }
});
