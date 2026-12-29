// Pictures into dist/checks: node tools/look.cjs classes   (every class from the front, side and back)
//                            node tools/look.cjs heads orc (a head from near)
//                            node tools/look.cjs map       (views of the arena with fighters standing in it)
const { open, out, png } = require('./page.cjs');
(async () => {
  const { b, p } = await open();
  if (process.argv[2] === 'map') {
    await p.click('#play');
    await p.evaluate(() => {
      const { match: m, me, view, look } = game(), draw = view.draw.bind(view); document.getElementById('hud').hidden = true; m.step = () => {}; view.draw = () => {}; m.units.forEach(u => { u.safe = 0; });
      window.go = (o, yaw, pitch) => { Object.assign(me, { vx: 0, vy: 0, aim: yaw, ...o }); look.yaw = yaw; look.pitch = pitch; const pr = m.units.map(u => ({ x: u.x, y: u.y, z: u.z })); for (let i = 0; i < 25; i++) draw(m, me, look, 1 / 60, 1, pr); };
      [[1300, 545, 196], [1220, 1180, 0], [1380, 1420, 0], [1130, 560, 196], [660, 2040, 0], [1420, 700, 0], [1690, 1290, 0], [2050, 900, 0], [1000, 1900, 0]].forEach(([x, y, z], i) => Object.assign(m.units[i + 1], { x, y, z, aim: i, air: false }));
    });
    const views = { start: [{ x: 330, y: 790, z: 0 }, 0.47, 0.02], avenue: [{ x: 1300, y: 210, z: 0 }, 1.57, 0.03], middle: [{ x: 1300, y: 1130, z: 0 }, 1.57, 0.12], lintel: [{ x: 1462, y: 541, z: 196 }, 2.75, -0.2], zone: [{ x: 560, y: 2130, z: 0 }, -0.85, 0.02], south: [{ x: 1500, y: 2330, z: 0 }, -1.75, 0.0], under: [{ x: 1382, y: 470, z: 0 }, 1.47, 0.05] };
    for (const [k, v] of Object.entries(views)) { await p.evaluate(v => go(...v), v); await p.screenshot({ path: `${out}/map-${k}.png` }); }
  } else if (process.argv[2] === 'heads') {
    const all = await p.evaluate(c => { const { view } = game(); return [['front', -0.38], ['quarter', 0.25], ['side', 1.19], ['back', 2.6]].map(([n, yaw]) => { const cv = document.createElement('canvas'); cv.width = 560; cv.height = 640; view.portrait(cv, c, yaw, 2.9); return [`head-${c}-${n}.png`, cv.toDataURL()]; }); }, process.argv[3] ?? 'orc');
    for (const [n, u] of all) png(n, u);
  } else {
    const all = await p.evaluate(only => { const { view } = game(); return ['orc', 'elf', 'human'].filter(c => !only || c === only).flatMap(c => [['front', -0.55], ['side', -1.9], ['back', 2.6]].map(([n, yaw]) => { const cv = document.createElement('canvas'); cv.width = 1320; cv.height = 800; view.portrait(cv, c, yaw); return [`${c}-${n}.png`, cv.toDataURL()]; })); }, process.argv[3]);
    for (const [n, u] of all) png(n, u);
  }
  await b.close();
})().catch(e => { console.error(String(e).slice(0, 400)); process.exit(1); });
