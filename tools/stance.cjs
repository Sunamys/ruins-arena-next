// Arthur holding his charged blow, from near and all round: his right shoulder, his left, and with Excalibur's light: node tools/stance.cjs   (build first). Writes dist/checks/stance.png; the last picture of each row is the player's own view.
const { open, png } = require('./page.cjs');
(async () => {
  const { b, p } = await open({ width: 520, height: 520 }); await p.click('#play');
  const url = await p.evaluate(() => { const { match: m, view, look } = game(), draw = view.draw.bind(view), step = m.step.bind(m); document.getElementById('hud').hidden = true; m.step = () => {}; view.draw = () => {}; const me = game().me, i = m.units.indexOf(me); m.units.forEach((u, k) => { u.safe = 0; if (k !== i) { u.out = true; u.alive = false; u.x = 200; u.y = 200; } });
    const o = document.createElement('canvas'), cv = document.querySelector('canvas'), g = o.getContext('2d'), rows = [[0, 0], [1, 0], [0, 7]], yaws = [150, 90, 0, -90]; o.width = cv.width * 5; o.height = cv.height * 3; let a = 0, near = false; const film = view.film, idle = () => ({ mx: 0, my: 0, slope: 0, fire: false, melee: false, light: false, q: false, e: false, r: false, c: false, jump: false, dash: false, block: false, crouch: false, reload: false, aim: me.aim, tx: me.x + 200, ty: me.y });
    const one = (held, seen) => { const pr = m.units.map(u => ({ x: u.x, y: u.y, z: u.z })); step(m.units.map(u => u === me ? { ...idle(), melee: held } : idle())); m.events = []; if (seen) draw(m, me, look, 1 / 60, 1, pr); };
    rows.forEach(([flank, blade], r) => { Object.assign(me, { x: 1300, y: 900, z: 0, vx: 0, vy: 0, aim: 0, air: false, melee: null, flank, blade, safe: 0 }); look.yaw = 0; look.pitch = -0.08; for (let k = 0; k < 8; k++) one(false, k > 4); for (let k = 0; k < 70; k++) { me.blade = blade; one(true, k % 5 === 0 || k > 60); }
      const still = () => { const pr = m.units.map(u => ({ x: u.x, y: u.y, z: u.z })); draw(m, me, look, 0.0001, 1, pr); };
      still(); g.drawImage(cv, 4 * cv.width, r * cv.height); view.stage('end', me); view.film = () => { const c = view.cam; c.fov = 30; c.updateProjectionMatrix(); c.position.set(me.x + Math.cos(a) * 190, 62, me.y + Math.sin(a) * 190); c.lookAt(me.x, 42, me.y); c.updateMatrixWorld(); };
      yaws.forEach((y, n) => { a = me.aim - y * Math.PI / 180; still(); g.drawImage(cv, n * cv.width, r * cv.height); }); view.film = film; view.stage(null); });
    return o.toDataURL(); }); png('stance.png', url); await b.close();
})().catch(e => { console.error(String(e).slice(0, 700)); process.exit(1); });
