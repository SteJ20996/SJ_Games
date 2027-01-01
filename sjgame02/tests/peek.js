/* quick look at the real page: node tests/peek.js <width> <height> <name> [js to run] */
const shot = require('./shot'), [, , w = 1280, h = 800, name = 'p', js = ''] = process.argv;
shot(async (open, out) => { const p = await open({ viewport: { width: +w, height: +h }, hasTouch: +w < 500 }); await p.waitForTimeout(1500); if (js) { await p.evaluate(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms)),$=s=>document.querySelector(s);${js}})()`); await p.waitForTimeout(1300); } await p.screenshot({ path: `${out}/p-${name}.png` }); console.log(name, 'errors', p.errs); });
