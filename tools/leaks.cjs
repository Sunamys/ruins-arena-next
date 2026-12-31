// Whether matches leave anything behind in the graphics card's memory: node tools/leaks.cjs   (build first; about a minute). Plays, leaves and plays again, and counts shapes and pictures each time. ROUNDS=6 for more.
const { open, out } = require('./page.cjs'), assert = require('node:assert/strict');
(async () => {
  const { b, p } = await open({ width: 640, height: 400 }), seen = [];
  await p.evaluate(() => { /* Paints are not counted by three.js, so count them here. */ const r = game().view.r; window.paints = new Set(); const real = r.renderBufferDirect.bind(r); r.renderBufferDirect = (c, s, g, m, o, q) => { if (!paints.has(m)) { paints.add(m); m.addEventListener('dispose', () => paints.delete(m)); } real(c, s, g, m, o, q); }; });
  for (let i = 0; i < +(process.env.ROUNDS ?? 4); i++) {
    await p.evaluate(() => { document.querySelector('#play').click(); }); await p.waitForFunction(() => game().match.time > 0.2 && document.body.classList.contains('live'), null, { timeout: 60000 });
    // Everything that leaves a mark at once: blows, abilities, wounds, then out in the middle of it.
    await p.evaluate(() => { const { match: m, view: v, me } = game(); for (let k = 0; k < 40; k++) { v.ring(me.x, me.y, 60, '#ffe08a'); } m.units.forEach((u, k) => { u.safe = 0; u.ult = 100; u.bleed = 3; u.bleedN = 0.2; u.bleedBy = (k + 5) % 10; u.x = me.x + 60 * Math.cos(k); u.y = me.y + 60 * Math.sin(k); }); });
    const t = await p.evaluate(() => game().match.time); await p.waitForFunction(t => game().match.time > t + 1, t, { timeout: 60000 });
    if (i === 0) { await p.evaluate(() => { game().match.units.forEach((u, k) => { u.grail = k * 2.7 % 11; u.k = k % 4; }); }); await p.keyboard.down('Tab'); await p.setViewportSize({ width: 1280, height: 720 }); await p.waitForTimeout(800); await p.screenshot({ path: `${out}/board.png` }); await p.keyboard.up('Tab'); await p.setViewportSize({ width: 640, height: 400 }); }
    await p.keyboard.press('Escape'); await p.click('#swap'); await p.waitForSelector('#lobby:not([hidden])'); await p.waitForTimeout(600);
    seen.push(await p.evaluate(() => { const v = game().view; return { shapes: v.r.info.memory.geometries, pictures: v.r.info.memory.textures, paints: paints.size }; })); console.log(JSON.stringify(seen.at(-1)));
  }
  await b.close(); const a = seen[1], z = seen.at(-1), rounds = seen.length - 2; for (const k of ['shapes', 'pictures', 'paints']) assert.ok(z[k] - a[k] < 25 * rounds, `${k} grow from ${a[k]} to ${z[k]}`); console.log('nothing piles up');
})().catch(e => { console.error(e); process.exit(1); });
