// Opens the built game (npm run build first) in Chromium. Playwright comes with Claude Code cloud sessions; elsewhere run "npm install --no-save playwright".
/* Arthur may be called by his name; the code has an older one for him. */ process.argv = process.argv.map(a => a.replace(/^arthur(?=$|-)/, 'orc'));
const { chromium } = require('playwright'), path = require('node:path'), fs = require('node:fs');
const out = path.join(__dirname, '..', 'dist', 'checks'); fs.mkdirSync(out, { recursive: true });
exports.out = out;
exports.open = async (size = { width: 1000, height: 620 }, before) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: size }); p.setDefaultTimeout(50000);
  p.on('pageerror', e => { console.log('PAGE ERROR', e.message); process.exitCode = 1; }); if (before) await p.addInitScript(typeof before === 'string' ? { content: before } : before);
  await p.goto('file://' + path.join(__dirname, '..', 'dist', 'index.html') + (process.env.PAGE ?? '')); await p.waitForSelector('#play:not(:disabled)'); return { b, p };
};
exports.png = (name, url) => fs.writeFileSync(path.join(out, name), Buffer.from(url.split(',')[1], 'base64'));
