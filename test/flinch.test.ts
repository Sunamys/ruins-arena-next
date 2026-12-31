import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Motion, bystander, skeleton } from '../src/body.ts';
import { Match, type Cls, type Unit } from '../src/sim.ts';
import { Flinch, armOf } from '../src/flinch.ts';
import { REAL } from '../tools/joints.ts';
import { joints } from '../tools/limits.ts';
// How a body takes a blow (`src/flinch.ts`).
const ALL: Cls[] = ['orc', 'elf', 'human'], AIM = 0.7;
/** Someone who looks to AIM is hit toward `way` from there: how far the head goes that way at most (and sideways to it), where it ends, how far a foot slides, how deep they sink, and what joints bend past. Beside someone who is not hit. */
const hit = (cls: Cls, way: number, n: number, o: { arm?: number; unit?: Partial<Unit>; times?: number } = {}) => {
  const two = [0, 1].map(() => { const b = skeleton(cls); return { b, p: new Motion(b, cls, 1), u: { ...bystander(cls), aim: AIM, ...o.unit } as Unit }; }), v = new T.Vector3(), w = new T.Vector3(), a = way, past: string[] = []; let far = 0, off = 0, slip = 0, end = 0, jump = 0, was = 0, turn = 0;
  for (let i = -90; i < 90; i++) { two.forEach(({ p, u }, k) => { if (k && i >= 0 && i < 5 * (o.times ?? 1) && i % 5 === 0) p.flinch.take(cls, Math.cos(AIM + a), Math.sin(AIM + a), n, false, o.arm); p.step(u, 1 / 60); }); if (i < 0) continue; for (const { b } of two) b.root.updateMatrixWorld(true);
    const d = (f: (b: typeof two[0]['b']) => T.Object3D) => f(two[1]!.b).getWorldPosition(v).sub(f(two[0]!.b).getWorldPosition(w)), h = d(b => b.head), at = h.x * Math.cos(a) + h.z * Math.sin(a); if (at > far) { far = at; off = Math.abs(h.z * Math.cos(a) - h.x * Math.sin(a)); } jump = Math.max(jump, Math.abs(at - was)); was = at; end = h.length(); for (const k of [0, 1] as const) slip = Math.max(slip, d(b => b.foot[k]).length());
    const f = (b: typeof two[0]['b']) => { v.set(1, 0, 0).transformDirection(b.chest.matrixWorld); return Math.atan2(-v.z, v.x); }, q = f(two[1]!.b) - f(two[0]!.b); if (Math.abs(q) > Math.abs(turn)) turn = q;
    const [free, got] = two.map(q => joints(q.b)); for (const [k, x] of Object.entries(got!)) if (/* Arthur's forearms and wrists are not under the rule yet (notes/animation.md). */ !(cls === 'orc' && /^(twist|thumb|little)/.test(k)) && x > Math.max(REAL[k.split(' ')[0] as keyof typeof REAL], free![k]!) + 6) past.push(`${k} ${x.toFixed(0)}`); }
  return { far, off, slip, end, jump, turn, past }; };
for (const cls of ALL) test(`${cls} is pushed away from the blow, further by a harder one, on planted feet, and stands as before`, () => {
  for (const way of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const arrow = hit(cls, way, 17), smash = hit(cls, way, 60), storm = hit(cls, way, 100, { times: 6 }); console.log(cls, way.toFixed(1), arrow.far.toFixed(1), smash.far.toFixed(1), storm.far.toFixed(1), 'slip', smash.slip.toFixed(2), 'jump', smash.jump.toFixed(1), storm.past[0] ?? '');
    assert.ok(arrow.far > 1 && arrow.far < 6, `arrow ${arrow.far}`); assert.ok(smash.far > arrow.far * 2.2 && smash.far < 20, `smash ${smash.far}`); assert.ok(smash.off < smash.far * 0.45, `aside ${smash.off}`); assert.ok(storm.far < 32, `many ${storm.far}`); assert.ok(smash.jump < 7, `jump ${smash.jump}`);
    for (const r of [arrow, smash, storm]) { assert.ok(r.slip < 1.2, `feet ${r.slip}`); assert.ok(r.end < 0.5, `ends ${r.end}`); assert.deepEqual(r.past, []); } }
  assert.ok(hit(cls, Math.PI, 60, { arm: 1 }).turn > 0.1 && hit(cls, Math.PI, 60, { arm: -1 }).turn < -0.1, 'turned by a blow beside the spine'); });
test('a blow on the right shoulder from ahead turns that shoulder back', () => { /* Looking along x, the right is y. Pushed to -x at y = 14: the right goes back, which is a turn to the right. */ assert.ok(armOf(0, 14, -1, 0) < 0); });
test('it goes as far on a slow screen as on a fast one', () => { const top = (fps: number) => { const f = new Flinch(); let m = 0; f.take('elf', 1, 0, 60); for (let i = 0; i < fps; i++) { f.step(1 / fps); m = Math.max(m, f.trunk.x); } return m; }; assert.ok(Math.abs(top(30) - top(144)) < 0.08, `${top(30)} ${top(144)}`); assert.ok(Math.abs(top(60) - 1) < 0.08); });
test('bleeding, poison and fire are told apart from blows', () => { const m = new Match(3), a = m.add(0, 'orc', 'a', false), b = m.add(1, 'elf', 'b', false); b.safe = 0; const go = (tick: boolean) => { m.events = []; m.hurt(b, a.id, 5, false, tick); const e = m.events.find(q => q.type === 'dmg'); return e?.type === 'dmg' && e.tick; }; assert.equal(go(true), true); assert.equal(go(false), undefined); });
