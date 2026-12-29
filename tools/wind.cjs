// The breeze on Arthur's hair: calm, the usual breeze, a gust and a run, side by side. node tools/wind.cjs [orc|elf|human]. Writes dist/checks/wind-*.png.
const { open, png } = require('./page.cjs');
(async () => {
  const { b, p } = await open();
  const all = await p.evaluate(c => { const { view, air } = game(), o = []; for (const [n, x, y, force, run] of [['calm', 0, 0, 0, 0], ['breeze', 26, 26, 0.3, 0], ['gust', 88, 88, 1, 0], ['run', 26, 26, 0.3, 270]]) { Object.assign(air, { x, y, force }); const cv = document.createElement('canvas'); cv.width = 560; cv.height = 640; view.portrait(cv, c, 0.1, 2.9, run); o.push([`wind-${n}.png`, cv.toDataURL()]); } return o; }, process.argv[2] ?? 'orc');
  for (const [n, u] of all) png(n, u); await b.close();
})();
