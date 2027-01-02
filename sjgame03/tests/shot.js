// 开一个无头浏览器，把 game/ 当网站开起来。网络上的库换成本地那一份
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), GAME = path.join(__dirname, '../game'), OUT = path.join(__dirname, 'out');
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
module.exports = async (fn, query = '', first = '') => {
  fs.mkdirSync(OUT, { recursive: true }); const srv = http.createServer((q, r) => { const f = path.join(GAME, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(GAME) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }); await new Promise(ok => srv.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (vp = { viewport: { width: 1280, height: 720 } }) => { const c = await b.newContext(vp), p = await c.newPage(); if (first) await p.addInitScript(first); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) p.errs.push(m.text()); }); await c.route(/cdnjs.*three/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, '../../sjgame01/tests/three.min.js')) })); await p.goto(`http://localhost:${srv.address().port}/${query}`, { waitUntil: 'load' }); return p; };
  try { return await fn(open, OUT); } finally { await b.close(); srv.close(); }
};
