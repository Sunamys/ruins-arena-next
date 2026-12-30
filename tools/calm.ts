/** How steady Lilith's bow and head are while she shoots on the move, and how her feet go as she stops: node tools/calm.ts. The first table is how far each goes up and down and from side to side through her strides (figure units) and how far the bow turns (degrees). The second is one line for every other frame from the moment she lets go of the keys. */
import * as T from 'three';
import { Motion, bystander, skeleton } from '../src/body.ts';
import { CLASSES } from '../src/sim.ts';
const DT = 1 / 60, CD = CLASSES.elf.gun.cd, at = (o: T.Object3D) => o.getWorldPosition(new T.Vector3()), span = (l: number[]) => Math.max(...l) - Math.min(...l);
console.log('going            bow up/side  head up/side  pelvis up   bow turns');
for (const [name, vx, vy] of [['ahead', 270, 0], ['walking', 90, 0], ['right', 0, 250], ['left', 0, -250], ['back', -190, 0]] as const) {
  const u = bystander('elf', { vx, vy, ammo: 9 }), b = skeleton('elf'), p = new Motion(b, 'elf', 1), step = () => { p.step(u, DT); b.root.updateMatrixWorld(true); }; for (let i = 0; i < 90; i++) { u.fireCd = 0.001; step(); }
  const by: number[] = [], bz: number[] = [], hy: number[] = [], hz: number[] = [], py: number[] = [], turns: number[] = [], first = new T.Quaternion(), way = new T.Vector3(), legs: number[] = [];
  for (let i = 0; i < 120; i++) { u.fireCd = 0.001; step(); const g = at(b.gun), h = at(b.head); by.push(g.y); bz.push(g.z); hy.push(h.y); hz.push(h.z); py.push(at(b.pelvis).y); way.set(1, 0, 0).applyQuaternion(b.gun.getWorldQuaternion(first)); turns.push(Math.atan2(way.z, way.x) * 57.3); for (const k of [0, 1] as const) legs.push(at(b.foot[k]).distanceTo(new T.Vector3(p.feet[k]!.x, p.feet[k]!.y, p.feet[k]!.z))); }
  console.log(name.padEnd(16), ...[[by, bz], [hy, hz]].map(([a, c]) => `${span(a!).toFixed(1)} / ${span(c!).toFixed(1)}`.padEnd(13)), span(py).toFixed(1).padEnd(11), span(turns).toFixed(1), `  foot misses ${Math.max(...legs).toFixed(1)}`);
}
for (const shoots of [false, true]) { console.log(shoots ? '\nstops and shoots' : '\nstops'); const u = bystander('elf', { vx: 289, ammo: 9 }), b = skeleton('elf'), p = new Motion(b, 'elf', 1); for (let i = 0; i < 95; i++) p.step(u, DT);
  for (let i = 0; i < 60; i++) { u.vx = Math.max(0, u.vx - 1900 * DT); if (shoots && i === 6) u.fireCd = CD; u.fireCd = Math.max(0, u.fireCd - DT); p.step(u, DT); b.root.updateMatrixWorld(true); if (i % 2 === 0) console.log(String(i).padStart(2), `speed ${u.vx.toFixed(0).padStart(3)}  pelvis ${at(b.pelvis).y.toFixed(1)}  bow ${at(b.gun).y.toFixed(1)}`, ...[0, 1].map(k => { const f = at(b.foot[k as 0 | 1]); return `${k ? ' right' : ' left'} ${f.x.toFixed(1).padStart(6)} ${f.y.toFixed(1).padStart(5)} ${f.z.toFixed(1).padStart(6)}`; })); } }
