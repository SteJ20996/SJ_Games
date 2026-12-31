const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] }); r.end(fs.readFileSync(f)); });
module.exports = async fn => { await new Promise(r => srv.listen(0, r)); const url = `http://127.0.0.1:${srv.address().port}/`; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const open = async o => { const c = await b.newContext(o), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => m.type() === 'error' && p.errs.push(m.text()));
    if (fs.existsSync(path.join(__dirname, 'three.min.js'))) await p.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'three.min.js')) })); await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(900); return p; };
  try { await fn(open, out); } finally { await b.close(); srv.close(); } };
if (require.main === module) module.exports(async (open, out) => {
  const p = await open({ viewport: { width: 1280, height: 800 } }); await p.screenshot({ path: out + '/a1.png' });
  await p.click('[data-l="4"]'); await p.waitForTimeout(1200); await p.screenshot({ path: out + '/a2.png' }); console.log('errors', p.errs);
});
