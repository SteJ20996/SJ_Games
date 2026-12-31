const run = require('./shot.js'), assert = require('assert');
run(async (open, out) => {
  const p = await open({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }), G = (f, a) => p.evaluate(f, a);
  // 1. a screen arrow moves the figure that way on screen: 4 turns x every choice of hidden axis x all 6 directions, from every room
  const bad = await G(() => { const g = __game, out = []; let n = 0; document.querySelector('[data-l="4"]').click();
    const want = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    for (let q = 0; q < 4; q++) for (let h = 0; h < 4; h++) { g.S.q = q; g.S.hidden = h; g.S.axes = [0, 1, 2, 3].filter(a => a !== h); if (q % 2) g.S.axes.reverse();
      for (let c = 0; c < g.maze.n; c++) { const a = g.spot(c); g.PAD.forEach((d, i) => { const [ax, dir] = g.padMove(d), to = Maze.beside(g.maze, c, ax, dir); if (to < 0) return; const b = g.spot(to); n++; if (Math.sign(b[0] - a[0]) !== want[i][0] || Math.sign(b[1] - a[1]) !== want[i][1]) out.push([q, h, c, i]); });
        const u = Maze.beside(g.maze, c, g.S.axes[2], 1); if (u >= 0) { n++; const b = g.spot(u); if (b[1] >= a[1] || Math.abs(b[0] - a[0]) > 1) out.push(['up', q, h, c]); } } }
    return { n, bad: out.length }; }); console.log('arrow directions checked', bad); assert.equal(bad.bad, 0);
  // 2. click a platform to walk there; drag to turn; undo; hint; ghosts toggle
  await p.click('[data-l="3"]'); await p.waitForTimeout(200);
  const t = await G(() => { const r = Maze.exits(__game.maze, 0).find(e => e.axis === 0); return { to: r.to, xy: __game.spot(r.to) }; }); await p.mouse.click(t.xy[0], t.xy[1] + 6); await p.waitForTimeout(400); assert.equal(await G(() => __game.S.at), t.to);
  await p.mouse.move(500, 620); await p.mouse.down(); await p.mouse.move(760, 620, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400); assert.equal(await G(() => __game.S.q), 1 + 1 - 0 > 0 ? await G(() => Math.round(260 / 170 / (Math.PI / 2))) : 0);
  await p.click('#undo'); assert.equal(await G(() => __game.S.at), 0); await p.click('#hint'); assert(await p.locator('#deck .look').count() === 1); console.log(await p.innerText('#say')); await p.uncheck('#ghosts');
  // 3. locked door: at the house, in the wrong world
  const msg = await G(() => { const g = __game; document.querySelector('[data-l="2"]').click(); const goal = Maze.pos(g.maze, g.maze.goal); for (const w of [1, 2]) { const c = Maze.idx(g.maze, [...goal.slice(0, 3), w]); for (const e of Maze.exits(g.maze, c)) if (e.axis !== 3) { g.S.at = e.to; const S = g.S; return [e.axis, -e.dir]; } } }); 
  await G(m => { const g = __game; const b = document.createElement('button'); b.dataset.move = m.join(); document.getElementById('sip').append(b); b.click(); }, msg); console.log(await p.innerText('#say'), 'won', await G(() => __game.S.won)); assert.equal(await G(() => __game.S.won), false);
  console.log('errors', p.errs); assert.equal(p.errs.length, 0);
  // 4. looks
  for (const [n, o, l] of [['m', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, 4], ['t', { viewport: { width: 720, height: 900 } }, 3], ['s', { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }, 5]]) {
    const q = await open(o); await q.click(`[data-l="${l}"]`); if (n === 'm') { await q.tap('#deck [data-swap="2"]'); } await q.waitForTimeout(1100); await q.screenshot({ path: `${out}/c_${n}.png` }); assert.equal(q.errs.length, 0); }
  const d = await open({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }); await d.click('[data-l="2"]'); for (let i = 0; i < 6; i++) { await d.evaluate(() => { const g = __game, r = Maze.route(g.maze, g.S.at, g.maze.goal), e = Maze.exits(g.maze, g.S.at).find(x => x.to === r[1]); document.querySelector(`#deck [data-move="${e.axis},${e.dir}"]`).click(); }); await d.waitForTimeout(500); if (await d.evaluate(() => document.body.dataset.w === '2')) break; }
  await d.waitForTimeout(700); await d.screenshot({ path: out + '/d.png' });
});
