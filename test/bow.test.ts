import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { BRACE, LIMB_AT, Motion, NOCK, bystander, drawn, skeleton } from '../src/body.ts';
import { HOOK } from '../src/acts.ts';
import { CLASSES, type Unit } from '../src/sim.ts';
/** Lilith with her bow: standing, walking, running and shooting run into one another. */
const DT = 1 / 60, CD = CLASSES.elf.gun.cd, at = (o: T.Object3D) => o.getWorldPosition(new T.Vector3());
const her = (o: Partial<Unit> = {}) => { const u = bystander('elf', { ammo: 9, ...o }), b = skeleton('elf'), p = new Motion(b, 'elf', 1), run = (s: number, { vx = u.vx, ...o }: Partial<Unit> = {}, see?: () => void) => { Object.assign(u, o); for (let i = 0; i < Math.round(s * 60); i++) { /* She gains and loses speed as people do, a little each step. */ u.vx += Math.max(-30, Math.min(30, vx - u.vx)); u.fireCd = Math.max(0, u.fireCd - DT); u.reload = Math.max(0, u.reload - DT); u.volley = Math.max(0, u.volley - DT); p.step(u, DT); b.root.updateMatrixWorld(true); see?.(); } }; return { u, b, p, run }; };

test('nothing of her jumps from standing to walking, running, shooting and back', () => {
  const { b, run } = her(), watch = { pelvis: b.pelvis, chest: b.chest, head: b.head, kneeL: b.shin[0], kneeR: b.shin[1], elbowL: b.fore[0], elbowR: b.fore[1], handL: b.hand[0], handR: b.hand[1] }, was: Record<string, T.Vector3> = {}, most: Record<string, number> = {}; let on = false;
  const see = () => { for (const [k, o] of Object.entries(watch)) { const p = at(o); if (on && was[k]) most[k] = Math.max(most[k] ?? 0, p.distanceTo(was[k]!)); was[k] = p; } }; run(1, {}, see); on = true;
  run(0.8, { vx: 115 }, see); run(0.8, { vx: 270 }, see); for (let i = 0; i < 3; i++) run(CD, { fireCd: CD }, see); run(0.8, { vx: 0 }, see); for (let i = 0; i < 2; i++) run(CD, { fireCd: CD }, see); run(1.2, { volley: 1.08 }, see); run(0.6, { vx: -190 }, see); run(3, { vx: 0 }, see);
  for (const [k, d] of Object.entries(most)) assert.ok(d < (k.startsWith('hand') || k.startsWith('elbow') ? 17 : k.startsWith('knee') ? 12 : 4), `${k} went ${d.toFixed(1)} in one frame: ${JSON.stringify(most)}`);
});
test('at full draw the arrow lies on the line it will fly, wherever she looks and however she goes', () => {
  for (const tilt of [-1.2, 0, 1.2]) for (const [vx, vy, air] of [[0, 0, false], [270, 0, false], [0, 230, false], [-190, 0, false], [100, 0, true]] as const) { const { b, p, run } = her({ tilt, vx, vy, air, z: air ? 60 : 0 }); run(CD * 3, { fireCd: 0.001 }); run(1, { fireCd: CD }); const m = b.gun.matrixWorld, way = new T.Vector3(1, 0, 0).transformDirection(m), flies = new T.Vector3(1, tilt, 0).normalize(), off = way.angleTo(flies) * 57.3, hook = HOOK.clone().applyMatrix4(b.hand[1].matrixWorld).distanceTo(at(b.barrels)), said = `tilt ${tilt}, going ${vx} ${vy}${air ? ' in the air' : ''}`; assert.ok(p.shot.w > 0.99, said); assert.ok(off < 6, `${said}: ${off.toFixed(1)} degrees off`); assert.ok(hook < 1.5, `${said}: the string is ${hook.toFixed(1)} from her fingers`); }
});
test('she looses, takes the next arrow and draws it to her chin before the next one may fly', () => {
  const { b, run } = her(); run(1); const x: number[] = [], own: number[] = []; run(CD, { fireCd: CD }); run(CD, { fireCd: CD }, () => { x.push(b.barrels.position.x); own.push(b.spare!.scale.x); }); assert.ok(x[3]! > BRACE - 0.1, `string let go: ${x[3]}`); assert.ok(x[x.length - 1]! < -16, `drawn: ${x[x.length - 1]}`);
  assert.ok(own[4]! < 0.1 && own[13]! > 0.9 && own[20]! < 0.1, 'the next arrow comes in her hand and goes onto the string'); run(4); assert.ok(b.spare!.scale.x < 0.01, 'no arrow in her hand in peace'); assert.ok(b.barrels.scale.x < 0.01); assert.ok(at(b.hand[1]).y < 70, 'her arm hangs again');
});
test('at full draw her hand is under her chin, wherever she looks, and the string has bent the bow and not stretched', () => {
  for (const tilt of [-0.9, 0, 0.9]) { const { b, run } = her({ tilt }); run(CD * 3, { fireCd: 0.001 }); run(1, { fireCd: CD }); const nock = at(b.barrels), chin = new T.Vector3(7, 0.5, 0).applyMatrix4(b.head.matrixWorld), off = nock.distanceTo(chin); assert.ok(off < 5, `tilt ${tilt}: the string is ${off.toFixed(1)} from her chin`);
    for (const i of [0, 1] as const) { const d = i ? -1 : 1, tip = new T.Vector3(BRACE - 20, d * (NOCK - LIMB_AT), 0).applyMatrix4(b.limbs![i].matrixWorld), long = tip.distanceTo(nock); assert.ok(Math.abs(long - NOCK) < 2, `half of the string is ${long.toFixed(1)} long, not ${NOCK}`); } }
});
test('her feet stay put while she stands and shoots', () => { const { b, run } = her(); run(1.5, { fireCd: CD }); const size = drawn('elf'), was = [at(b.foot[0]), at(b.foot[1])]; for (let i = 0; i < 3; i++) run(CD, { fireCd: CD }, () => [0, 1].forEach(k => assert.ok(at(b.foot[k as 0 | 1]).distanceTo(was[k]!) * size < 1.2, `foot ${k}`))); });
test('shooting on the move she goes side-on: hips and feet turn with her chest, no foot slides, and nothing jumps', () => {
  const size = drawn('elf'), facing = (o: T.Object3D) => { const f = new T.Vector3(1, 0, 0).applyQuaternion(o.getWorldQuaternion(new T.Quaternion())); return Math.atan2(f.z, f.x); };
  for (const [name, vx, vy] of [['ahead', 270, 0], ['right', 0, 250], ['left', 0, -250], ['back', -190, 0], ['ahead and left', 190, -190]] as const) { const { u, b, p, run } = her({ vx, vy }); run(1.2, { vx }); const plain = facing(b.pelvis); let was = p.feet.map(f => ({ ...f })), slip = 0, n = 0, most = 0, hips = 0, k = 0; let knees = [at(b.shin[0]), at(b.shin[1])];
    for (let j = 0; j < 4; j++) run(CD, { fireCd: CD, vx }, () => { const now = p.feet.map(f => ({ ...f })); if (j) { now.forEach((f, i) => { if (f.down && was[i]!.down) { slip += Math.hypot((f.x - was[i]!.x) * size + u.vx * DT, (f.z - was[i]!.z) * size + u.vy * DT); n++; } }); hips += facing(b.pelvis); k++; } const kn = [at(b.shin[0]), at(b.shin[1])]; kn.forEach((q, i) => { most = Math.max(most, q.distanceTo(knees[i]!)); }); knees = kn; was = now; });
    hips /= k; assert.ok(hips > 0.1 && hips < 1.6, `${name}: hips turned ${hips.toFixed(2)}, ${plain.toFixed(2)} before`); assert.ok(n > 15, `${name}: a foot is down in ${n} frames`); assert.ok(slip / n < 0.6, `${name}: slips ${(slip / n).toFixed(2)} a frame`); assert.ok(most < 13, `${name}: a knee went ${most.toFixed(1)} in one frame`); }
});
test('going anywhere without shooting, her legs run straight ahead or straight back under turned hips, and no foot slides', () => {
  const size = drawn('elf'); for (let k = 0; k < 8; k++) { const dir = k * Math.PI / 4, sp = [289, 280, 243, 210, 197, 210, 243, 280][k]!, vx = Math.cos(dir) * sp, vy = Math.sin(dir) * sp, { u, b, p, run } = her({ vx, vy }); run(1, { vx }); let was = p.feet.map(f => ({ ...f })), slip = 0, n = 0, off = 0, m = 0, near = 99, high = 0;
    run(1.5, { vx }, () => { const now = p.feet.map(f => ({ ...f })), f = new T.Vector3(1, 0, 0).applyQuaternion(b.pelvis.getWorldQuaternion(new T.Quaternion())); let a = Math.abs(Math.atan2(Math.sin(Math.atan2(f.z, f.x) - dir), Math.cos(Math.atan2(f.z, f.x) - dir))); a = Math.min(a, Math.PI - a); off += a; m++; now.forEach((f, i) => { if (f.down && was[i]!.down) { slip += Math.hypot((f.x - was[i]!.x) * size + u.vx * DT, (f.z - was[i]!.z) * size + u.vy * DT); n++; } high = Math.max(high, f.y); }); near = Math.min(near, at(b.foot[0]).distanceTo(at(b.foot[1]))); was = now; });
    const name = `${Math.round(dir * 57.3)} degrees`; assert.ok(off / m < 0.45, `${name}: hips ${(off / m).toFixed(2)} off her way`); assert.ok(slip / n < 0.6, `${name}: slips ${(slip / n).toFixed(2)} a frame`); assert.ok(near > 4, `${name}: feet ${near.toFixed(1)} apart`); if (k >= 3 && k <= 5) assert.ok(high < 20, `${name}: a foot ${high.toFixed(1)} high`); }
});
