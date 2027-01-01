const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), out = path.join(__dirname, 'out'), three = path.join(__dirname, '../../sjgame01/tests/three.min.js'); fs.mkdirSync(out, { recursive: true });
const kind = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
/* serves the game folder, opens pages, collects errors; three.js comes from the local copy when there is one */
module.exports = async fn => {
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(u.startsWith('/tests/') ? path.join(__dirname, '..') : root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': kind[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(0, r)); const url = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const open = async (o = {}, at = '/') => { const c = await b.newContext(o), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/fonts\.g|ERR_/.test(m.text()) && p.errs.push(m.text())); if (fs.existsSync(three)) await p.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three) })); await p.goto(url + at, { waitUntil: 'load' }); return p; };
  try { return await fn(open, out); } finally { await b.close(); srv.close(); }
};
