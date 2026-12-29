// How people move, frame by frame, seen from the side: node tools/moves.cjs [run jab heavy ...] [orc elf human]   (build first). Each strip in dist/checks shows one move from left to right.
const { open, out, png } = require('./page.cjs'); const all = ['walk', 'run', 'back', 'strafe', 'idle', 'jab', 'flow', 'cuts', 'heavy', 'litflow', 'litheavy', 'litsky', 'sky', 'vault', 'wheel', 'skywheel', 'charge', 'thrown', 'jump', 'block', 'cast', 'reload', 'slide', 'climb', 'down', 'throw', 'castq', 'caste', 'castr', 'wheels', 'airn', 'airs', 'airl'], args = process.argv.slice(2), who = args.filter(a => ['orc', 'elf', 'human'].includes(a)), what = args.filter(a => all.includes(a));
(async () => {
  const { b, p } = await open({ width: 900, height: 600 });
  for (const c of who.length ? who : ['orc', 'elf', 'human']) for (const n of what.length ? what : all) { const u = await p.evaluate(([c, n]) => { const cv = document.createElement('canvas'); game().view.strip(cv, c, n, ['wheels', 'cuts', 'flow', 'heavy', 'litflow', 'litheavy', 'wheel', 'walk', 'run'].includes(n) ? n === 'cuts' ? 20 : 16 : 8); return cv.toDataURL(); }, [c, n]); png(`move-${n}-${c}.png`, u); }
  await b.close();
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(1); });
