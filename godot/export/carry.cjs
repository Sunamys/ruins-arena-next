// node godot/export/carry.cjs : carries what the Godot test needs out of the game, into godot/game/art. Needs npm ci first.
const { chromium } = require('playwright'), path = require('node:path'), fs = require('node:fs');
(async () => {
  const { createServer } = await import('vite'), root = path.join(__dirname, '..', '..'), s = await createServer({ root, configFile: false, logLevel: 'error', server: { port: 5199 } }); await s.listen();
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log('PAGE ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log(m.text()); });
  await p.goto('http://localhost:5199/godot/export/index.html'); await p.waitForFunction(() => self.carry, null, { timeout: 120000 }); const all = await p.evaluate(() => self.carry()), to = path.join(__dirname, '..', 'game', 'art'); fs.mkdirSync(to, { recursive: true });
  for (const [k, v] of Object.entries(all)) { fs.writeFileSync(path.join(to, k), Buffer.from(v, 'base64')); console.log(k, fs.statSync(path.join(to, k)).size); } await b.close(); await s.close();
})().catch(e => { console.error(e); process.exit(1); });
