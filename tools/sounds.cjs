// Records the game's own sounds to dist/checks/*.wav and prints peak, loudness and balance: node tools/sounds.cjs orc-gun human-light elf-heavy orc-block ...
// Kinds: gun (shots and hits), only (shots alone), light, heavy, smash, cue, block, crush (a full charge on a block), star (the Elf's ultimate), ting (bullets on a block), pane (with what strikes in front, as in hoof-pane: the same blow on a block that is whole, cracked, badly cracked and about to break, and then its breaking), head, perfect, faith, mend, night, dawn (Magdalene's), kill (three in a row), assist, crowd, gust (the wind picking up) and breeze (when it does not). A peak of 1.00 with many clipped samples is too loud.
const { open, out } = require('./page.cjs'), fs = require('node:fs');
(async () => {
  // One page and one long recording for them all, five seconds each, because opening the game takes far longer than any sound.
  const modes = process.argv.slice(2), { b, p } = await open({ width: 400, height: 260 }, `(${() => { const O = OfflineAudioContext; window.AudioContext = function () { const c = new O(1, 48000 * 5 * COUNT, 48000); (window.ctxs ??= []).push(c); return c; }; localStorage.setItem('arena.music', '1'); }})()`.replace('COUNT', String(process.argv.length - 2)));
    await p.evaluate(() => document.querySelector('#play').click());
    const all = await p.evaluate(async modes => {
      const { me, match: m, view } = game(), c = ctxs[0], o = m.units[5]; m.step = () => {}; m.events = []; Object.assign(o, { x: me.x + 60, y: me.y });
      modes.forEach((mode, turn) => { const [k, a] = mode.split('-');
      const ev = e => view.event({ x: me.x, y: me.y, aim: 0, ...e }, m, me), at = (t, f) => c.suspend(turn * 5 + t).then(() => { me.cls = o.cls = ['orc', 'elf', 'human'].includes(k) ? k : 'orc'; f(); c.resume(); }), swing = (u, kind, tgt) => { u.melee = { kind, phase: 'wind', t: 0, hit: [], tgt }; ev({ type: 'swing', id: u.id, heavy: kind === 'heavy' }); };
      if (a === 'gun') { const [gap, n] = { orc: [0.5, 4], elf: [0.6, 4], human: [0.55, 6] }[k]; for (let i = 0; i < n; i++) at(0.1 + i * gap, () => { ev({ type: 'shot', id: 0, ...(k === 'orc' ? { cut: i % 4 } : {}) }); ev({ type: 'dmg', id: 5, by: 0, n: k === 'elf' ? 41 : 9, melee: false, gun: true }); }); }
      if (a === 'only') for (let i = 0; i < (k === 'human' ? 5 : 1); i++) at(0.1 + i * 0.5, () => ev({ type: 'shot', id: 0 }));
      if (a === 'head') [0.1, 0.8, 1.5].forEach(t => at(t, () => ev({ type: 'dmg', id: 5, by: 0, n: 40, melee: false, gun: true, head: true })));
      if (a === 'light') [0, 1, 2].forEach(j => { at(0.1 + j * 0.4, () => { me.jab = j; swing(me, 'light'); }); at(0.3 + j * 0.4, () => ev({ type: 'dmg', id: 5, by: 0, n: 42, melee: true, gun: false })); });
      if (a === 'heavy') { at(0.1, () => swing(me, 'heavy')); at(0.65, () => ev({ type: 'dmg', id: 5, by: 0, n: 95, melee: true, gun: false })); }
      if (a === 'smash') { at(0.1, () => swing(me, 'heavy')); [1, 2, 3, 4].forEach(n => at(0.35 + n * 0.25, () => { me.melee.power = n / 4 - 0.1; view.draw(m, me, game().look, 1 / 60, 1, m.units.map(u => ({ x: u.x, y: u.y, z: u.z }))); })); at(1.6, () => ev({ type: 'smash', id: 0, power: 1 })); at(1.8, () => ev({ type: 'dmg', id: 5, by: 0, n: 133, melee: true, gun: false })); }
      if (a === 'lake') { at(0.1, () => ev({ type: 'cast', id: 0, slot: 'e' })); at(0.6, () => ev({ type: 'lake', id: 0, x: me.x, y: me.y, z: 0, n: 1 })); } if (a === 'horse') at(0.1, () => ev({ type: 'cast', id: 0, slot: 'q' })); if (a === 'table') at(0.1, () => ev({ type: 'cast', id: 0, slot: 'c' })); if (a === 'excalibur') { at(0.1, () => ev({ type: 'claim', id: 0 })); at(0.88, () => ev({ type: 'excalibur', id: 0, x: me.x, y: me.y })); } if (a === 'crash') at(0.1, () => ev({ type: 'crash', id: 5, nx: 1, ny: 0 })); if (a === 'stone') at(0.1, () => ev({ type: 'slab', id: 0, x: me.x, y: me.y, up: true })); if (a === 'cue') at(0.1, () => swing(o, 'heavy', me.id)); if (a === 'block') at(0.1, () => ev({ type: 'blocked', id: 0, by: 5, saved: -1, what: 'sword', n: 40 }));
      if (a === 'gust' || a === 'breeze') { const air = game().air, turnTo = v => Object.defineProperty(air, 'force', { configurable: true, get: () => v, set() {} }); [[0.05, 0.26], [0.6, a === 'gust' ? 1 : 0.26], [2.6, 0.26]].forEach(([t, v]) => c.suspend(turn * 5 + t).then(async () => { turnTo(v); for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); c.resume(); })); }
      if (a === 'pane') { [1, 0.65, 0.4, 0.1].forEach((left, i) => at(0.1 + i * 1.05, () => { o.stam = left; o.broken = 0; ev({ type: 'blocked', id: 0, by: 5, saved: -1, what: k, n: 40 }); })); at(4.1, () => ev({ type: 'broken', id: 5 })); }
      if (a === 'star') for (let k = 0; k < 12; k++) at(0.1 + k * 0.09, () => ev({ type: 'star', id: 0, n: k }));
      if (a === 'crush') at(0.1, () => ev({ type: 'blocked', id: 0, by: 5, saved: -1, crush: true, what: 'sword', n: 90 }));
      if (a === 'faith' || a === 'night' || a === 'dawn') at(0.1, () => ev({ type: 'cast', id: 0, slot: { faith: 'q', night: 'r', dawn: 'c' }[a] })); if (a === 'mend') at(0.1, () => ev({ type: 'heal', id: 0, n: 200, holy: true }));
      if (a === 'perfect') at(0.1, () => ev({ type: 'perfect', id: 0 }));
      if (a === 'ting') [0.1, 0.8, 1.5].forEach(t => at(t, () => { for (let j = 0; j < (k === 'orc' ? 7 : 1); j++) ev({ type: 'deflect', id: 0, what: { orc: 'wind', elf: 'arrow', human: 'light' }[k], n: 25 }); }));
      if (a === 'kill') [0.1, 1.2, 2.3].forEach(t => at(t, () => ev({ type: 'kill', id: 5, by: 0, with: [] }))); if (a === 'assist') at(0.1, () => ev({ type: 'kill', id: 5, by: 1, with: [0] }));
      if (a === 'crowd') for (let i = 0; i < 36; i++) at(0.1 + i * 0.09, () => { const u = m.units[i % 10]; ev({ type: 'shot', id: u.id }); ev({ type: 'dmg', id: (i + 5) % 10, by: u.id, n: 20, melee: i % 5 === 0, gun: i % 5 !== 0 }); });
      });
      return Array.from((await c.startRendering()).getChannelData(0));
    }, modes); await b.close();
  for (const [turn, mode] of modes.entries()) { const d = all.slice(turn * 240000, (turn + 1) * 240000);
    const f = Buffer.alloc(44 + d.length * 2); f.write('RIFF'); f.writeUInt32LE(36 + d.length * 2, 4); f.write('WAVEfmt ', 8); f.writeUInt32LE(16, 16); f.writeUInt16LE(1, 20); f.writeUInt16LE(1, 22); f.writeUInt32LE(48000, 24); f.writeUInt32LE(96000, 28); f.writeUInt16LE(2, 32); f.writeUInt16LE(16, 34); f.write('data', 36); f.writeUInt32LE(d.length * 2, 40); d.forEach((v, i) => f.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), 44 + i * 2)); fs.writeFileSync(`${out}/${mode}.wav`, f);
    let peak = 0, clip = 0, loud = 0, sum = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); peak = Math.max(peak, v); if (v > 0.999) clip++; sum += v * v - (i >= 2400 ? d[i - 2400] ** 2 : 0); loud = Math.max(loud, Math.sqrt(Math.max(0, sum) / 2400)); }
    console.log(mode.padEnd(16), 'peak', peak.toFixed(2), 'clipped', clip, 'loudest 50 ms', loud.toFixed(3)); if (!peak) process.exitCode = 1;
  }
})().catch(e => { console.error(String(e).slice(0, 400)); process.exit(1); });
