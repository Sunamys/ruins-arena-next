import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOOK, SR, take } from '../src/foley.ts';
import { CUTS } from '../src/sounds/foley.ts';
test('every take of every sound is whole: no broken samples, not too loud, silent at both ends, and unlike the take before', () => {
  for (const [name, [many]] of Object.entries(BOOK)) { let before = 0; for (let n = 0; n < Math.min(many, 2); n++) { const t = take(name, n); let sum = 0; for (const c of t) { let hi = 0; for (const v of c) { if (!Number.isFinite(v)) assert.fail(`${name} ${n} is broken`); hi = Math.max(hi, Math.abs(v)); sum += v * v; } assert.ok(hi > 0.05 && hi <= 1.001, `${name} ${n}: peak ${hi}`); assert.ok(Math.abs(c[0]!) < 0.05 && Math.abs(c[c.length - 1]!) < 0.01, `${name} ${n} ticks`); } assert.notEqual(sum, before); before = sum; } }
});
test('a block is painted glass: everything that can strike it has its own sound, and the ring goes out of it as it cracks', () => {
  const kinds = readFileSync(new URL('../src/sim.ts', import.meta.url), 'utf8').match(/export type Struck = ([^;]*);/)![1]!.split('|').map(s => s.trim().slice(1, -1)); assert.ok(kinds.length > 9);
  // How long the pane rings after the blow itself: the share of the sound that is left after a tenth of a second.
  const tail = (t: Float32Array) => { let all = 0, late = 0; t.forEach((v, i) => { all += v * v; if (i > SR * 0.1) late += v * v; }); return late / all; };
  let whole = 0, last = 0; for (const k of kinds) { assert.equal(BOOK[`on-${k}`]?.[0], 4, k); whole += tail(take(`on-${k}`, 0)[0]!); last += tail(take(`on-${k}`, 3)[0]!); } assert.ok(whole > last * 1.8, `${whole} against ${last}`); assert.equal(BOOK.clang, undefined); assert.equal(BOOK.ting, undefined);
});
test('every sound has a recorded one, and a block has the glass in its four states and something for whatever strikes it', () => {
  for (const name of [...Object.keys(BOOK), 'greatswing', 'cleave', 'pommel', 'riposte', 'halfsword', 'stab', 'staff', 'judgement', 'poise', 'open', 'critical', 'pane0', 'pane1', 'pane2', 'pane3', 'neigh', 'burst', 'clash', 'grind', 'ram', 'shove', 'tread', 'axe', 'strain', 'hew', 'split', 'rift', 'bellow', 'treeram', 'owed', 'owedblow', 'behead', 'headfall', 'laugh', 'kneel', 'oakfall', 'raise', 'risen']) assert.ok(CUTS[name]?.length, name);
  // Takes follow one another in the file and never run into the next. The whole glass rings longest.
  let at = 0.2; for (const [name, takes] of Object.entries(CUTS)) for (const [from, long] of takes) { assert.ok(from >= at && long > 0.05, name); at = from + long; } const ring = (n: number) => CUTS[`pane${n}`]![0]![1]; assert.ok(ring(0) > ring(1) * 1.4 && ring(0) > ring(3) * 1.4);
});

test('everything the game says has a recording', () => {
  const code = readFileSync(new URL('../src/audio.ts', import.meta.url), 'utf8'), said = new Set([...code.matchAll(/say\(([^,]*?),/g)].flatMap(m => [...m[1]!.matchAll(/(?<!== )'([\w-]+)'/g)].map(q => q[1]!)));
  said.add('wheels'); said.add('wallhum'); said.add('draught'); said.add('aflame'); said.add('grind'); assert.ok(said.size > 40); for (const n of said) assert.ok(CUTS[n]?.length || CUTS[`${n}0`]?.length || CUTS[`${n}sword`]?.length, n);
});
