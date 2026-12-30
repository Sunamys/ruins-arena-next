import test from 'node:test';
import assert from 'node:assert/strict';
import { FAR, HIDE, Rig } from '../src/camera.ts';
import { R, Match, STONES, W, idle, type Input } from '../src/sim.ts';

const L = STONES.find(s => s.kind === 'lintel' && s.x === W / 2 && s.top < 200)!, U = Math.PI / 2;
/** Plays some moves beside the outer circle and returns how close the camera came and its biggest shift in one frame, both measured from the player. */
const film = (y: number, yaw: number, f: (i: number) => Partial<Input>, x = L.x, z = 80) => {
  const m = new Match(3), p = m.add(0, 'elf', '', false), cam = new Rig(); Object.assign(p, { x, y, vx: 0, vy: 0, z, vz: z ? 50 : 0, air: z > 0 }); for (let i = 0; i < 200; i++) cam.step(p, p, yaw, -0.12, 1 / 60);
  let near = 1e9, jump = 0, last: number[] | null = null; for (let i = 0; i < 70; i++) { m.step([{ ...idle(), aim: yaw, ...f(i) }]); cam.step(p, p, yaw, -0.12, 1 / 60); const c = [cam.cx - p.x, cam.cz - p.y, cam.cy - p.z]; near = Math.min(near, cam.dist); if (last) jump = Math.max(jump, Math.hypot(c[0]! - last[0]!, c[1]! - last[1]!, c[2]! - last[2]!)); last = c; }
  return { near, jump, events: m.events.map(e => e.type) };
};
test('the camera stays calm on wall skids and climbs, and never hides the player', () => {
  for (const s of [1, -1]) { const y = L.y + s * (L.d / 2 + R + 6); for (const yaw of [0, Math.PI, -U * s, -U * s * 0.6]) {
    const along = Math.cos(yaw) < -0.5 ? -1 : 1, ride = film(y, yaw, i => ({ jump: i < 1, mx: along, dash: i === 4 }), L.x, 110), climb = film(y, yaw, i => i < 40 ? { jump: i < 12, my: -s } : {}, L.x, 150); assert.ok(ride.events.includes('ride') && climb.events.includes('mantle'));
    for (const r of [ride, climb]) assert.ok(r.near > HIDE + 1 && r.jump < 30, `side ${s} yaw ${yaw}: nearest ${r.near}, jump ${r.jump}`); } }
});
test('the camera looks over the outer bank instead of being pushed in by it', () => { const r = film(2290, 0, () => ({ mx: 1 }), 700, 0); assert.ok(r.near > FAR * 0.9 && r.jump < 10, `${r.near} ${r.jump}`); });
