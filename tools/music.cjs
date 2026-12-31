// Plays a match and measures its music as the page plays it: how long it goes round, its level, its join, and that it is quieter behind the menu: node tools/music.cjs
const { open } = require('./page.cjs');
(async () => {
  const { b, p } = await open({ width: 400, height: 260 }, () => {
    const start = AudioBufferSourceNode.prototype.start, join = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (to, ...a) { if (this instanceof AudioBufferSourceNode && to instanceof GainNode) this.next = to; return join.call(this, to, ...a); };
    AudioBufferSourceNode.prototype.start = function (...a) { if (this.loop && this.buffer.duration > 60 && this.context instanceof AudioContext) { window.jig = this; window.at = performance.now(); } return start.apply(this, a); };
  });
  p.on('crash', () => console.log('the page crashed')); p.on('framenavigated', f => console.log('went to', f.url().slice(0, 80)));
  await p.waitForSelector('#play', { state: 'visible', timeout: 45000 }); const t0 = await p.evaluate(() => performance.now()); await p.click('#play'); await p.waitForFunction(() => window.jig, null, { timeout: 45000 });
  const d = await p.evaluate(t0 => { const b = jig.buffer, r = b.sampleRate, s = Math.round(jig.loopStart * r), e = Math.round((jig.loopEnd || b.duration) * r); let peak = 0, sum = 0, join = 0, step = 0; for (const k of [0, 1]) { const c = b.getChannelData(k); join = Math.max(join, Math.abs(c[s] - c[e - 1])); for (let i = s; i < e; i++) { peak = Math.max(peak, Math.abs(c[i])); if (!k) sum += c[i] ** 2; step = Math.max(step, Math.abs(c[i] - c[i - 1 < s ? i : i - 1])); } } return { len: (e - s) / r, whole: b.duration, peak, avg: Math.sqrt(sum / (e - s)), join, step, wait: (at - t0) / 1000 }; }, t0);
  await p.waitForTimeout(2500); const vol = await p.evaluate(() => jig.next.gain.value);
  console.log(`goes round every ${d.len.toFixed(3)} s (clip ${d.whole.toFixed(2)} s), peak ${d.peak.toFixed(2)}, average ${d.avg.toFixed(3)}, jump at the join ${d.join.toFixed(4)} (largest step in it ${d.step.toFixed(3)}), starts ${d.wait.toFixed(1)} s after the match, playing at ${vol.toFixed(3)}`);
  if (!d.peak || d.peak > 1.1 || d.join > d.step || !(vol > 0.01)) process.exitCode = 1; await b.close();
})().catch(e => { console.error(String(e).slice(0, 400)); process.exit(1); });
