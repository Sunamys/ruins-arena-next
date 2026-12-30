// Pictures of the health bars, the faces beside the crosshair, the list of kills and the notes for kills and assists: node tools/bars.cjs [phone]
// Writes faces.png, bars.png (just hit), bars2.png (what was lost draining away), bars3.png (a kill), bars-heal.png (friends healed).
const { open, out, png } = require('./page.cjs');
(async () => {
  const phone = process.argv[2] === 'phone', { b, p } = await open(phone ? { width: 844, height: 390 } : { width: 1100, height: 660 }), tag = phone ? '-phone' : '';
  await p.click('#play'); await p.waitForTimeout(500);
  await p.evaluate(() => {
    const { match: m, me, view, look } = game(), draw = view.draw.bind(view); m.step = () => {}; view.draw = () => {}; for (const u of m.units) Object.assign(u, { safe: 0, vx: 0, vy: 0, air: false, z: 0, stam: 1, x: 200 + u.id * 30, y: 2400 });
    Object.assign(me, { x: 1300, y: 1650, aim: 1.57 }); look.yaw = 1.57; look.pitch = 0.03; const foes = m.units.filter(u => u.team !== me.team), pals = m.units.filter(u => u.team === me.team && u !== me), at = [[-20, 230], [70, 330], [-130, 420], [160, 560], [20, 700]]; foes.forEach((u, i) => Object.assign(u, { x: 1300 + at[i][0], y: 1650 + at[i][1], aim: -1.57 })); pals.forEach((u, i) => Object.assign(u, { x: 1300 + [-90, 120, -230, 250][i], y: 1650 + [190, 250, 330, 420][i], aim: -1.4 }));
    foes[1].ult = 100; pals[0].ult = 100; pals[1].stam = 0.6;
    window.t = { m, me, foes, pals, run: (n, dt = 1 / 60) => { const pr = m.units.map(u => ({ x: u.x, y: u.y, z: u.z })); for (let i = 0; i < n; i++) draw(m, me, look, dt, 1, pr); }, hurt: (o, by, n, melee = false, gun = false) => m.hurt(o, by.id, n, melee, false, gun) }; t.run(8);
  });
  const shot = n => p.screenshot({ path: `${out}/${n}${tag}.png` }), wait = () => p.waitForTimeout(700);
  await p.evaluate(() => { t.foes.slice(0, 4).forEach((u, i) => t.hurt(u, t.me, 90 + i * 35)); t.pals.forEach((u, i) => t.hurt(u, t.foes[0], 60 + i * 50)); t.hurt(t.me, t.foes[1], 120); }); await wait(); await p.evaluate(() => t.run(8)); await shot('bars');
  await p.evaluate(() => t.run(20)); await shot('bars2');
  await p.evaluate(() => { t.hurt(t.foes[3], t.pals[0], 40, false, true); t.hurt(t.foes[3], t.me, 900); t.hurt(t.foes[2], t.me, 40); t.hurt(t.foes[2], t.pals[1], 900); }); await p.waitForSelector('#pops .assist'); /* The notes go by quicker than a slow browser draws, so copies of them are kept. */
  await p.evaluate(() => { const keep = q => { const o = q.cloneNode(true), a = q.querySelectorAll('canvas'); o.querySelectorAll('canvas').forEach((c, i) => c.getContext('2d').drawImage(a[i], 0, 0)); o.style.animation = 'none'; return o; }; for (const id of ['feed', 'pops']) { const e = document.getElementById(id), all = [...e.children].map(keep); e.replaceChildren(...all); } t.run(8); }); await shot('bars3');
  // Healing: Pray and Final Dawn on friends.
  await p.evaluate(() => { t.m.events = []; t.run(1, 3); t.pals.slice(0, 3).forEach((u, i) => { u.hp += 70 + i * 40; t.m.events.push({ type: 'heal', id: u.id, by: t.me.id, n: 70 + i * 40, holy: true }); }); }); await wait(); await p.evaluate(() => t.run(9)); await shot('bars-heal');
  const all = await p.evaluate(() => { const o = document.createElement('canvas'); o.width = 6 * 200; o.height = 200; const g = o.getContext('2d'); g.fillStyle = '#d9cfae'; g.fillRect(0, 0, 1200, 200); let i = 0; for (const c of ['orc', 'elf', 'human']) for (const s of [0, 1]) g.drawImage(game().medal(c, s), 200 * i++ + 4, 4, 192, 192); return o.toDataURL(); }); png(`faces${tag}.png`, all); await b.close();
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(1); });
