import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOOK, SR, take } from '../src/foley.ts';
test('every take of every sound is whole: no broken samples, not too loud, silent at both ends, and unlike the take before', () => {
  for (const [name, [many]] of Object.entries(BOOK)) { let before = 0; for (let n = 0; n < Math.min(many, 2); n++) { const t = take(name, n); let sum = 0; for (const c of t) { let hi = 0; for (const v of c) { if (!Number.isFinite(v)) assert.fail(`${name} ${n} is broken`); hi = Math.max(hi, Math.abs(v)); sum += v * v; } assert.ok(hi > 0.05 && hi <= 1.001, `${name} ${n}: peak ${hi}`); assert.ok(Math.abs(c[0]!) < 0.05 && Math.abs(c[c.length - 1]!) < 0.01, `${name} ${n} ticks`); } assert.notEqual(sum, before); before = sum; } }
});
test('a block is painted glass: everything that can strike it has its own sound, and the ring goes out of it as it cracks', () => {
  const kinds = readFileSync(new URL('../src/sim.ts', import.meta.url), 'utf8').match(/export type Struck = ([^;]*);/)![1]!.split('|').map(s => s.trim().slice(1, -1)); assert.ok(kinds.length > 9);
  // How long the pane rings after the blow itself: the share of the sound that is left after a tenth of a second.
  const tail = (t: Float32Array) => { let all = 0, late = 0; t.forEach((v, i) => { all += v * v; if (i > SR * 0.1) late += v * v; }); return late / all; };
  let whole = 0, last = 0; for (const k of kinds) { assert.equal(BOOK[`on-${k}`]?.[0], 4, k); whole += tail(take(`on-${k}`, 0)[0]!); last += tail(take(`on-${k}`, 3)[0]!); } assert.ok(whole > last * 1.8, `${whole} against ${last}`); assert.equal(BOOK.clang, undefined); assert.equal(BOOK.ting, undefined);
});
