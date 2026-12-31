import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { WHOLE, Motion, bystander, skeleton } from '../src/body.ts';
import { REAL, bends } from '../tools/joints.ts';
import { unpack } from '../src/acts.ts';
import type { Cls, Unit } from '../src/sim.ts';
// What happens to the whole body: knocked down, stunned, landing, winning (`WHOLE` in src/body.ts).
const ALL: Cls[] = ['orc', 'elf', 'human'];
/** Plays something and measures it: how far a joint goes in one step, how deep anything gets into the ground, and how low the head was. */
const play = (cls: Cls, secs: number, how: (t: number, u: Unit, p: Motion) => void) => {
  const b = skeleton(cls), p = new Motion(b, cls, 1), u = bystander(cls), parts = { head: b.head, handL: b.hand[0], handR: b.hand[1], footL: b.foot[0], footR: b.foot[1], pelvis: b.pelvis }, was: Record<string, T.Vector3> = {}, at = new T.Vector3(); let jump = 0, who = '', deep = 0, low = 999, end = 0;
  for (let i = -60; i < secs * 60; i++) { if (i >= 0) how(i / 60, u, p); p.step(u, 1 / 60); b.pelvis.parent?.updateMatrixWorld(true); b.pelvis.updateMatrixWorld(true); for (const [n, o] of Object.entries(parts)) { o.getWorldPosition(at); if (i > 0 && was[n]) { const d = at.distanceTo(was[n]!); if (d > jump) { jump = d; who = `${n} at ${(i / 60).toFixed(2)}`; } } was[n] = at.clone(); if (!u.air) deep = Math.min(deep, at.y); if (n === 'head') { if (i > 0) low = Math.min(low, at.y); end = at.y; } } }
  return { jump, who, deep, low, end, p }; };
const on = (f: () => void) => { WHOLE.on = true; try { f(); } finally { WHOLE.on = false; } };
test('the movements from Meshy for the whole body stay off until the owner says so', () => assert.equal(WHOLE.on, false));
test('Lilith bends no joint too far in them', async () => { for (const n of ['felled', 'stunned', 'land', 'win']) for (const [k, { v }] of Object.entries(bends(unpack((await import(`../src/acts/lilith_${n}.ts`)).default)))) assert.ok(v <= REAL[k.split(' ')[0] as keyof typeof REAL], `${n}: ${k} ${v}`); });
for (const cls of ALL) test(`${cls} falls, gets up, reels, lands and wins without a jump, and nothing goes into the ground`, () => on(() => {
  for (const T0 of [0.5, 0.9, 1.3]) { const r = play(cls, T0 + 2, (t, u) => { u.trip = u.stun = Math.max(0, T0 - t); }); console.log(cls, 'down', T0, r.jump.toFixed(1), r.who, r.deep.toFixed(1), r.low.toFixed(0)); assert.ok(r.jump < 16, `${T0}: ${r.jump} ${r.who}`); assert.ok(r.deep > -2, `${T0}: ${r.deep}`); assert.ok(r.low < 30, `lies ${r.low}`); assert.ok(r.end > 85, `stands ${r.end}`); assert.equal(r.p.whole.act, null); }
  const s = play(cls, 8, (t, u) => { u.stun = t < 6 ? 1 : 0; }), l = play(cls, 3, (t, u) => { u.air = t < 0.7; u.vz = u.air ? 100 - 1200 * t : 0; }), w = play(cls, 5, (t, _, p) => { p.wins = t + 0.01; });
  for (const [n, r, most] of [['stun', s, 6], ['land', l, 16], ['win', w, 6]] as const) { console.log(cls, n, r.jump.toFixed(1), r.who, r.deep.toFixed(1)); assert.ok(r.jump < most, `${n}: ${r.jump} ${r.who}`); assert.ok(r.deep > -2, `${n}: ${r.deep}`); } }));
test('getting up is broken off by anything one does', () => on(() => { for (const cls of ALL) { const r = play(cls, 0.95 + 0.25, (t, u) => { u.trip = u.stun = Math.max(0, 0.9 - t); if (t > 0.91) u.vx = 280; }); assert.equal(r.p.whole.act, null, cls); } }));
