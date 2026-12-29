// Arthur as he is in the game, standing in the breeze, from the side the picture shows him and from behind: node tools/king/game.cjs [degrees to his left ...]   (build first). Writes dist/checks/king.png.
const { open, out, png } = require('../page.cjs');
(async () => {
  const yaws = process.argv.slice(2).map(Number), { b, p } = await open({ width: 700, height: 800 }); await p.click('#play');
  const url = await p.evaluate(async ([yaws, calm]) => { const { match: m, view, look, air } = game(), draw = view.draw.bind(view); document.getElementById('hud').hidden = true; m.step = () => {}; view.draw = () => {}; const me = game().me, i = m.units.indexOf(me); m.units.forEach((u, k) => { u.safe = 0; if (k !== i) { u.out = true; u.alive = false; u.x = 200; u.y = 200; } });
    Object.assign(me, { x: 1300, y: 900, z: 0, vx: 0, vy: 0, aim: 2.2, air: false }); const pr = m.units.map(u => ({ x: u.x, y: u.y, z: u.z })), o = document.createElement('canvas'), cv = document.querySelector('canvas'); let a = 0; view.stage('end', me); view.film = () => { const c = view.cam; c.fov = 28; c.updateProjectionMatrix(); c.position.set(me.x + Math.cos(a) * 168, 40, me.y + Math.sin(a) * 175); c.lookAt(me.x, 33, me.y); c.updateMatrixWorld(); }; const g = o.getContext('2d'); /* a clear place, without grass before him */
    for (let k = 0; k < +(calm ?? 60); k++) draw(m, me, look, 1 / 20, 1, pr); o.width = cv.width * yaws.length; o.height = cv.height;
    for (const [n, y] of yaws.entries()) { a = me.aim - y * Math.PI / 180; draw(m, me, look, 1 / 60, 1, pr); g.drawImage(cv, n * cv.width, 0); }
    return o.toDataURL(); }, [yaws.length ? yaws : [50, 0, 180], process.env.STEPS]); png('king.png', url); await b.close();
})().catch(e => { console.error(String(e).slice(0, 700)); process.exit(1); });
