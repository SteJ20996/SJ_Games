/* pictures of the scene by itself: node tests/look.js <shot,shot,...> [width height] */
const shot = require('./shot'), [, , list = 'w0,w1,w2,w3', w = 1280, h = 800] = process.argv;
shot(async (open, out) => {
  const p = await open({ viewport: { width: +w, height: +h } }, '/tests/scene.html');
  for (const k of list.split(',')) {
    await p.evaluate(async k => {
      if (!Scene.ok) { Scene.init(document.getElementById('c'), { calm: true }); Scene.pace = 0; }
      const S = Engine.fresh(); for (let i = 0; i < 36; i++) S.rooms[i] = 1; const f = s => Object.assign(S.flags, Object.fromEntries(s.split(' ').map(x => [x, 1])));
      f('hatch jar ladder'); if (k.includes('+')) f('bloom song cellar2 thaw darkdoor bolt'); if (k.includes('*')) f('bloom song cellar2 thaw darkdoor bolt orbit dome merge lamps');
      const m = k.match(/([CUDSHGAOT])?(\d)/); S.at = m ? Logic.id((m[1] || 'H') + m[2]) : 4; if (k.includes('L')) S.items.push('lamp'); Scene.wide = k[0] === 'w'; Scene.cine(''); Scene.sync(S, true); Scene.buildAll();
      await Scene.gang(false); await Scene.turn(k.startsWith('turn')); if (k.startsWith('gang')) await Scene.gang(true, Engine.CREW.sync.starts); if (k.startsWith('title')) Scene.cine('title'); if (k.startsWith('end')) { Scene.cine('end'); } Scene.refocus();
    }, k);
    await p.waitForTimeout(700); await p.screenshot({ path: `${out}/s-${k.replace(/\W/g, '_')}.png` });
  }
  console.log(JSON.stringify(await p.evaluate(() => Scene.stats)), 'errors', p.errs);
});
