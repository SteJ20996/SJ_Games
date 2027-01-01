/* Pictures of the sheets that the click-through does not open: node tests/sheets.js [desk|phone] */
const shot = require('./shot'), stops = require('./path')(), size = process.argv[2] || 'desk', VP = size === 'desk' ? { viewport: { width: 1280, height: 800 } } : { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
shot(async (open, out) => {
  const p = await open(VP), at = async k => { await p.evaluate(s => { Scene.pace = 0; Scene.res(.5); Wanwu.resume(s); }, JSON.stringify(stops[k])); await p.waitForTimeout(700); }, pic = async n => { await p.waitForTimeout(350); await p.screenshot({ path: `${out}/${size}-x-${n}.png` }); }, tool = i => p.locator('#tools button').nth(i).click(), shut = () => p.click('#shut');
  await pic('title'); await at('plates'); await pic('bag'); await tool(0); await pic('journal');
  for (const [i, n] of [[0, 'note0'], [6, 'note6'], [12, 'note12']]) { const b = p.locator('.notes li > button:first-child'); if (i < await b.count()) { await b.nth(i).click(); await pic(n); await shut(); await p.waitForTimeout(80); await tool(0); } }
  await shut(); await tool(1); for (let i = 0; i < 2; i++) await p.locator('#sheet .hint').first().locator('button').first().click(); await pic('hints'); await shut(); await tool(3); await pic('menu'); await shut();
  await at('mirrors'); await p.locator('.chip[data-k="g1mirrors"]').click(); await pic('mirrors'); await shut(); await at('dome'); await p.locator('.chip[data-k="o0dome"]').click(); await p.waitForTimeout(900); await pic('gang');
  const t = await p.evaluate(() => [...document.querySelectorAll('.tag.goal')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; })); await p.waitForTimeout(1500);
  const u = await p.evaluate(() => [...document.querySelectorAll('.tag.goal')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; })), still = t.every((a, i) => Math.hypot(a[0] - u[i][0], a[1] - u[i][1]) < 3);
  console.log(still && !p.errs.length ? 'PASS' : 'FAIL', size, 'the goal rings stay put', JSON.stringify(t), JSON.stringify(u), p.errs.join()); if (!still || p.errs.length) process.exitCode = 1;
});
