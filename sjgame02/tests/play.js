/* Plays the game through the page with real clicks: node tests/play.js <desk|phone|calm> <leg 1|2|3> [one|alone|stay] [pictures]
   Three legs, each from a state the rules worked out (see path.js), so they can run side by side.
   Movement has no delay unless REAL=1 is set, so this checks that everything connects, not how it feels. */
const shot = require('./shot'), Logic = require('../game/logic.js'), Engine = require('../game/engine.js'), [, , size = 'desk', leg = '1', end = 'one', pics] = process.argv, stops = require('./path')(), id = Logic.id;
const VP = { desk: { viewport: { width: 1280, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, calm: { viewport: { width: 820, height: 640 }, reducedMotion: 'reduce' } }[size];
const PACE = process.env.REAL ? 1 : 0;   // REAL=1 plays at the real speed
shot(async (open, out) => {
  const p = await open(VP); p.setDefaultTimeout(5000); const W = f => p.evaluate(f), snap = async n => { if (pics) { await W(() => Scene.res(1)); await p.waitForTimeout(380); await p.screenshot({ path: `${out}/${size}-${n}.png` }); await W(() => Scene.res(.3)); } }, t0 = Date.now();
  const need = (ok, what) => { if (!ok) throw new Error('stuck: ' + what); };
  await p.waitForFunction(() => window.Wanwu); await W(`Scene.pace = ${PACE}; Scene.res(.3)`);
  const state = () => W(() => ({ at: Wanwu.S.at, busy: Wanwu.busy, mode: Wanwu.mode, w: Wanwu.waiting, sheet: document.querySelector('#veil').hidden ? '' : document.querySelector('#sheet-h').textContent }));
  const puzzle = /暗门|保险箱|镇馆|反光镜|灯箱|九年的酒|灯都亮了|再坐会儿/;
  const settle = async () => { for (let i = 0; i < (PACE ? 900 : 90); i++) { const s = await state(); if (s.w === 'film' || s.w === 'say') await W(() => Wanwu.advance()); else if (s.w === 'sheet') { if (puzzle.test(s.sheet)) return s; await p.click('#shut'); } else if (!s.busy || (s.mode === 'gang' && await W(() => !document.querySelector('#gang').hidden))) return s; await p.waitForTimeout(s.w ? 8 : 25); } throw new Error('never settles ' + JSON.stringify(await state())); };
  const chip = async k => { await settle(); const b = p.locator(`.chip[data-k="${k}"]`); need(await b.count() === 1, 'no chip ' + k + ' in ' + Logic.name((await state()).at)); await b.click({ timeout: 4000 }); return settle(); };
  const go = async path => { for (const r of path.split(' ')) { const s = await state(), to = id(r), a = Logic.pos(s.at), b = Logic.pos(to); if (a.w === b.w) await chip('e' + to); else { await settle(); await p.click(`#acts button[aria-label^="${b.w > a.w ? '喝' : '醒'}"]`, { timeout: 4000 }); await settle(); } const n = (await state()).at; need(n === to, `${Logic.name(s.at)} → ${r}, now in ${Logic.name(n)}`); } };
  const press = t => p.locator('#sheet button, #gang button').filter({ hasText: t }).first().click({ timeout: 4000 });
  const from = async k => { await p.evaluate(s => Wanwu.resume(s), JSON.stringify(stops[k])); await p.waitForTimeout(120); await settle(); };
  const until = (f, what) => p.waitForFunction(f, null, { timeout: 15000, polling: 50 }).catch(() => need(0, what));
  const film = async (f, what) => { for (let i = 0; i < 400; i++) { if (await W(f)) return; await W(() => Wanwu.advance()); await p.waitForTimeout(40); } need(0, what); };   // keep turning pages until something is true
  try {
  if (leg === '1') {
  await snap('title'); await p.locator('#starts button').last().click(); await p.waitForTimeout(60); await settle(); await snap('hall');
  await chip('h0letter'); await chip('h0clock'); await go('S0'); await chip('s0tally'); await chip('s0shelf'); await chip('s0safe'); await p.click('#shut'); await snap('study'); await go('H0 G0'); await chip('g0tally'); await go('H0 S0'); await chip('s0hatch');
  for (const c of '9862') await p.keyboard.press(c); await snap('hatch'); await press('打开'); await settle(); await go('C0'); await chip('c0coaster'); await chip('c0jar'); await chip('c0jar'); await snap('sip'); await press('喝一口'); await settle(); await snap('c1');
  await go('S1'); await chip('s1shelf'); await go('H1'); await chip('h1clock'); await go('G1'); await chip('g1mirrors'); await snap('mirrors0');
  { const want = Engine.mirrorAnswer(), have = Engine.fresh().mirrors; for (let i = 0; i < want.length; i++) if (want[i] !== have[i]) await p.locator('#sheet .board').first().locator('[role=button]').nth(i).click(); await snap('mirrors'); await p.waitForFunction(() => document.querySelector('#veil').hidden, null, { timeout: 4000 }); } await settle();
  await go('G2'); await snap('g2'); await chip('g2zhou'); await go('H2'); await chip('h2clock'); await go('S2'); await chip('s2shelf'); await chip('s2lu'); await chip('s2leg'); await go('A2'); await chip('a2qing'); await snap('a2');
  await go('S2 H2 G2 G1 H1 S1 A1 A0'); await chip('a0box'); await chip('a0ladder'); await go('A1 S1 H1 G1 G2 H2 S2 A2'); await chip('a2qing'); need((await W(() => Wanwu.S.items.join())).includes('plate2'), 'plate2');
  } if (leg === '2') {
  await from('song'); await chip('a2qing'); await go('S2 C2 C3'); await chip('c3lost'); await snap('c3'); await go('U3 U2 U1 D1'); await chip('d1bolt'); await go('D2 D3 G3 T3'); await chip('t3camera'); await snap('t3'); await go('G3 H3'); await chip('h3clock'); await p.locator('#acts button').nth(2).click(); await settle(); await p.waitForTimeout(150); await snap('turn'); await p.locator('#acts button').nth(2).click(); await settle();
  await go('G3 D3 D2 D1 G1 H1 O1'); await chip('o1case'); for (let i = 0; i < 1; i++) await press('退一小时'); for (let i = 0; i < 3; i++) await press('进五分'); await snap('case'); await press('打开'); await settle(); need((await W(() => Wanwu.S.items.join())).includes('plate1'), 'plate1');
  await p.reload(); await p.waitForFunction(() => window.Wanwu); await W(`Scene.pace = ${PACE}; Scene.res(.3)`); await p.locator('#starts button').filter({ hasText: '继续' }).click(); await settle(); need((await state()).at === id('O1'), 'the save comes back to the same room');
  await go('H1 G1 D1 D2 D3 G3 H3 S3'); await chip('s3fire'); await snap('fire'); await go('H3 G3 D3 D2 D1 G1 G2 H2 S2 A2 A1 A0 S0'); await chip('s0safe'); await p.keyboard.type('629'); await press('打开'); await settle(); await go('C0 U0'); await chip('u0boiler'); await snap('boiler');
  } if (leg === '3') {
  await from('boiler'); await chip('u0boiler'); await go('C0 S0 H0 G0'); await chip('g0trap'); await go('D0'); await chip('d0box'); await snap('d0'); await go('G0 H0 O0'); await chip('o0table'); await snap('plates0');
  { const rows = p.locator('.plate'), b = (i, n) => rows.nth(i).locator('button').nth(n); for (let i = 1; i < 4; i++) { let ok = false; for (let f = 0; f < 2 && !ok; f++) { for (let r = 0; r < 4 && !ok; r++) { ok = await W(`Engine.settled(${i}, Wanwu.S.plates[${i}])`); if (!ok) await b(i, 0).click(); } if (!ok) await b(i, 1).click(); } need(ok, 'plate ' + i); } await p.locator(`[data-c="${Engine.SKY.next}"]`).click(); await snap('plates'); await press('它下一夜在这里'); await settle(); }
  await chip('o0dome'); await snap('sync'); { let n = 0; for (const d of '右下上右右左上') { await press(d); await p.waitForFunction(k => new RegExp('喊了 ' + k + ' 声').test(document.querySelector('#gang .tell').textContent) || Wanwu.mode !== 'gang', ++n, { polling: 40 }); await p.waitForTimeout(30); } } await until(() => document.querySelector('.slot') || (Wanwu.waiting === 'film' && Wanwu.advance() && false), 'the chant panel'); await settle(); await snap('lamps0');
  const slot = async (i, op, when) => { const s = p.locator('.slot').nth(i); if (await s.locator('button', { hasText: op }).getAttribute('aria-pressed') !== 'true') await s.locator('button', { hasText: op }).click(); await p.locator('.slot').nth(i).locator('select').selectOption(when || ''); };
  await slot(0, '走'); await slot(1, '转', 'hit'); await p.locator('#gang button[aria-label="快一点"]').click(); await press('念起来'); await until(() => /绕圈/.test(document.querySelector('#gang .tell').textContent), 'a wrong chant says who is going round'); await snap('lost');
  await slot(1, '反', 'ok'); await slot(2, '转'); await press('念起来'); await film(() => document.querySelector('#sheet-h').textContent === '灯都亮了' && !document.querySelector('#veil').hidden, 'the lamps are lit'); await snap('choice');
  if (end === 'alone') await press('不见了'); else { await press('上楼去见他'); await settle(); await snap('talk'); await press(end === 'stay' ? '坐下来' : '我得走了'); } await p.waitForTimeout(100);
  
  if (end !== 'stay') { await settle(); await slot(0, '看'); await slot(1, '转'); await slot(2, '画'); await slot(3, '走'); await snap('home'); await press('念起来'); }
  await film(() => Wanwu.mode === 'end', 'an ending'); await p.waitForTimeout(200); await snap('end-' + end); need(await W(() => Wanwu.S.ending) === end, 'ending ' + end);
  await p.locator('#end button').first().click(); await p.waitForTimeout(150); need((await state()).sheet === '灯都亮了', 'back to the fork'); }
  } catch (e) { await p.screenshot({ path: `${out}/FAIL-${size}-${leg}-${end}.png` }); console.log(JSON.stringify(await state()), p.errs, await W(() => document.querySelector('#gang').innerText.replace(/\s+/g, ' ').slice(0, 200))); throw e; }
  need(!p.errs.length, 'errors ' + p.errs); console.log(`PASS ${size} ${leg} ${end}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}).catch(e => { console.log('FAIL', size, leg, end, e.stack.match(/play.js:\d+:\d+/g)?.slice(0, 3), e.message.split('\n').slice(0, 6).join(' | ')); process.exitCode = 1; });
