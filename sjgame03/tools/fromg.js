// 把 find.js 印出来的那行参数变回关卡：node tools/fromg.js 2|3 '<json>'
process.argv[4] = '0'; const fs = require('fs'), g = process.argv[3]; const src = fs.readFileSync(__dirname + '/find.js', 'utf8').split('const t0 = Date.now()')[0]; process.argv[3] = '1';
const build = new Function('require', 'process', src + '\nreturn build;')(require, process); const L = build(JSON.parse(g)); require('./trace.js')(L);
