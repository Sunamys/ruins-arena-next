import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Motion, bystander, skeleton } from '../src/body.ts';
/* The owner's standard for whatever hangs from a belt: it moves, the legs push it, and it flies out on turns that are made anyway. */
test('Lilith’s belt end and pouches hang still, swing, fly out as she turns, and stay out of her legs', () => {
  const u = bystander('elf'), p = new Motion(skeleton('elf'), 'elf'), end = () => p.straps!.at[0]![5]!, wide = () => Math.hypot(end().x, end().z), D = new T.Vector3(); let near = 99, long = 0;
  const go = (n: number, each = () => {}) => { let most = 0; for (let i = 0; i < n; i++) { each(); p.step(u, 1 / 60); most = Math.max(most, wide()); const c = p.straps!.at[0]!; for (let k = 1; k < c.length; k++) { long = Math.max(long, c[k]!.distanceTo(c[k - 1]!)); for (const s of p.solids.slice(2, 4)) { D.subVectors(s.b, s.a); const t = Math.max(0, Math.min(1, c[k]!.clone().sub(s.a).dot(D) / D.lengthSq())); near = Math.min(near, c[k]!.distanceTo(s.a.clone().addScaledVector(D, t))); } } } return most; };
  go(150); const at = end().clone(); go(60); const still = end().distanceTo(at); assert.ok(still < 2, `drifts ${still.toFixed(2)} at rest`); const rest = wide();
  const spun = go(40, () => { u.aim += 0.2; }); assert.ok(spun > rest * 1.4, `${spun.toFixed(1)} against ${rest.toFixed(1)}`); go(60); u.vx = 290; go(120); u.vx = -200; go(60); assert.ok(near > 7.2, `${near.toFixed(1)} from the middle of a thigh`); assert.ok(long < 6.2, `a link is ${long.toFixed(1)} long`);
});
