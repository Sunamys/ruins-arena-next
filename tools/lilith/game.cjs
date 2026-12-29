// Lilith as she is in the game, from any side: node tools/lilith/game.cjs [what she is doing, as JSON] [degrees to her left ...]   (build first). Writes dist/checks/lilith.png, or what `to` names.
//   node tools/lilith/game.cjs '{}' 30 180                      standing in peace      '{"alert":1}' with the bow up      '{"vx":240,"at":[0,0.15,0.3]}' running, at three moments
// near=80 looks at her from that close, up=60 at that height, cls=human pictures another class, fov=9 magnifies.
const { open, png } = require('../page.cjs');
(async () => {
  const o = JSON.parse(process.argv[2] ?? '{}'), yaws = process.argv.slice(3).map(Number), { b, p } = await open({ width: 640, height: 820 }); await p.click('#play');
  const url = await p.evaluate(async ([o, yaws, near, high, cls, fov]) => { const { match: m, view, look } = game(), draw = view.draw.bind(view); document.getElementById('hud').hidden = true; m.step = () => {}; view.draw = () => {}; const me = game().me; m.units.forEach(u => { u.safe = 0; if (u !== me) { u.out = true; u.alive = false; u.x = 200; u.y = 200; } });
    const { alert, at: when = [0], ...rest } = o, pr = m.units.map(u => ({ x: u.x, y: u.y, z: u.z })), out = document.createElement('canvas'), cv = document.querySelector('canvas'); let a = 0; me.cls = cls; Object.assign(me, { x: 1300, y: 900, z: 0, vx: 0, vy: 0, aim: 2.2, air: false }); const speed = rest.vx ?? 0; delete rest.vx; Object.assign(me, rest, { vx: Math.cos(2.2) * speed, vy: Math.sin(2.2) * speed }); if (o.melee) me.melee = { t: 0, hit: [], len: 0.1, dir: 2.2, ...o.melee };
    view.stage('end', me); view.film = () => { const c = view.cam, d = near || 178; c.fov = fov; c.updateProjectionMatrix(); c.position.set(me.x + Math.cos(a) * d, me.z + high, me.y + Math.sin(a) * d); c.lookAt(me.x, me.z + high - 4, me.y); c.updateMatrixWorld(); }; const g = out.getContext('2d'); let t = 0;
    const go = dt => { if (alert) me.fireCd = 0.2; draw(m, me, look, dt, 1, pr); }; for (let k = 0; k < 70; k++) go(1 / 30); out.width = cv.width * yaws.length * when.length; out.height = cv.height; let n = 0;
    for (const w of when) { while (t < w) { go(1 / 60); t += 1 / 60; } for (const y of yaws) { a = me.aim - y * Math.PI / 180; go(0.0001); g.drawImage(cv, n++ * cv.width, 0); } }
    return out.toDataURL(); }, [o, yaws.length ? yaws : [30, 180], +(process.env.near ?? 0), +(process.env.up ?? 40), process.env.cls ?? 'elf', +(process.env.fov ?? 28)]); png((process.env.to ?? 'lilith') + '.png', url); await b.close();
})().catch(e => { console.error(String(e).slice(0, 700)); process.exit(1); });
