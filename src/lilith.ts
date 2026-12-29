import * as T from 'three';
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
import { skeleton, trial, type Bones } from './body';
import { INKS, cloth } from './art';
import { hex } from './paint';
import { saber } from './saber';
import { SHEATH } from './acts';
import { picture } from './head';
import { BONES, CUT, SEWN } from './lady';
import { painted, tex, toon, washes, weld, type Figure, type Hold } from './world';
/** Lilith, whole, from the owner's pictures: gold plate over pale hose, a long braid, a slim sword in its sheath at her right hip. Meshy made her, and Blender put her on her bones (`tools/lilith`); here she is only hung on them, and given her Moonwood bow. */
let bytes: Uint8Array | null = null; const shapes = new Map<string, T.BufferGeometry>();
const take = (k: string, wide: number) => { bytes ??= unzlibSync(Uint8Array.from(atob(SEWN), c => c.charCodeAt(0))); const [at, n] = CUT[k]!; return { b: bytes, at, n, wide }; };
/** Whole numbers kept as low and high bytes, and as steps from one to the next. */
const steps = (k: string, wide: number, by: number) => { const { b, at, n } = take(k, wide), out = new Float32Array(n * wide); for (let i = 0; i < wide; i++) { let v = 0; for (let j = 0, p = at + i * 2 * n; j < n; j++) { const z = b[p + j]! | b[p + n + j]! << 8; v += z & 1 ? -(z + 1) / 2 : z / 2; out[j * wide + i] = v / by; } } return out; };
const corners = (k: string) => { const { b, at, n } = take(k, 1), out = new Uint16Array(n); let high = 0; for (let j = 0; j < n; j++) { const d = b[at + j]! | b[at + n + j]! << 8; out[j] = high - d; if (!d) high++; } return out; };
/** One piece of her, where it is as she stands straight. `v` is which set of points: her hands have two, open (V) and closed (S). `left` turns it over. */
function piece(k: 'body' | 'sheath' | 'hand', v = 'V', left = false): T.BufferGeometry {
  const name = k + v + left, old = shapes.get(name); if (old) return old; const g = new T.BufferGeometry(), at = steps(k + v, 3, k === 'hand' ? 1500 : 250), ix = corners(k + 'F'); if (left) { for (let i = 2; i < at.length; i += 3) at[i]! *= -1; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]!; ix[i] = ix[i + 1]!; ix[i + 1] = a; } }
  g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('uv', new T.BufferAttribute(steps(k + 'U', 2, 32000), 2)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeVertexNormals();
  /* Where the paint has a seam she has none. */ const n = g.attributes.normal!, sum = new Map<string, T.Vector3>(), key = (i: number) => `${Math.round(at[i * 3]! * 100)},${Math.round(at[i * 3 + 1]! * 100)},${Math.round(at[i * 3 + 2]! * 100)}`; for (let i = 0; i < n.count; i++) { const q = new T.Vector3().fromBufferAttribute(n, i), s = sum.get(key(i)); if (s) s.add(q); else sum.set(key(i), q); } for (let i = 0; i < n.count; i++) { const q = sum.get(key(i))!.clone().normalize(); if (q.lengthSq() > 0.5) n.setXYZ(i, q.x, q.y, q.z); }
  shapes.set(name, g); return g;
}
/** The bones that hold each point of her, up to four, as Blender worked them out. */
function holds(bones: Bones) {
  const of: Record<string, T.Bone> = { pelvis: bones.pelvis, spine: bones.spine, chest: bones.chest, head: bones.head, sheath: bones.sheath! }; for (const i of [0, 1] as const) Object.assign(of, { [`hair${i}`]: bones.hair[i], [`upper${i}`]: bones.upper[i], [`fore${i}`]: bones.fore[i], [`thigh${i}`]: bones.thigh[i], [`shin${i}`]: bones.shin[i], [`foot${i}`]: bones.foot[i] });
  const B = take('bodyB', 1), W = take('bodyW', 1), n = B.n; return (i: number): Hold => { const h: Hold = []; for (let j = 0; j < 4; j++) { const w = W.b[W.at + j * n + i]!; if (w) h.push([of[BONES[B.b[B.at + j * n + i]!]!]!, w / 255]); } return h; };
}
/** Under the braid her neck is closed with long, thin triangles that nobody sees. The line of ink would swell out from them as black flaps, so it leaves them out. */
function nape(g: T.BufferGeometry) {
  const p = g.attributes.position!, ix = g.index!, out: number[] = [], v = [0, 1, 2].map(() => new T.Vector3()); for (let i = 0; i < ix.count; i += 3) { v.forEach((q, j) => q.fromBufferAttribute(p, ix.getX(i + j))); const there = v.every(q => q.x < -3 && q.x > -8 && q.y > 90 && q.y < 104 && Math.abs(q.z) < 4); if (!there || Math.max(v[0]!.distanceTo(v[1]!), v[1]!.distanceTo(v[2]!), v[2]!.distanceTo(v[0]!)) < 1.2) out.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); } g.setIndex(out);
}
/** She is heavy to put together, so it is done once: after that every Lilith shares the same shapes, with paints of her own. */
let made: { g: T.BufferGeometry; m: number }[] | null = null;

export function buildLilith(team: 0 | 1): Figure {
  const mats: T.MeshToonMaterial[] = [], own = <M extends T.MeshToonMaterial>(m: M) => { m.gradientMap = washes(); mats.push(m); return m; }, paint = (t: (typeof INKS)['hide'], sd: number, rep = 1, along?: number) => { const x = tex(cloth(t, sd, along)); x.repeat.set(rep, rep); return own(toon(x)); };
  const bones = skeleton('elf'), { root, gun, barrels } = bones, bone = (to: T.Object3D) => { const b = new T.Bone(); to.add(b); return b; }; bones.grip = { shut: [bone(bones.hand[0]), bone(bones.hand[1])], open: [bone(bones.hand[0]), bone(bones.hand[1])] }; root.updateMatrixWorld(true);
  const ring = new T.Mesh(new T.PlaneGeometry(68, 68), new T.MeshBasicMaterial({ map: painted(), color: team ? '#2f7396' : '#c8552e', transparent: true, opacity: 0.85, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.6; root.add(ring);
  const her = own(toon(picture('lady'))), glove = own(toon(picture('glove'))), wood = paint(INKS.wood, 92, 1, 0.1), hide = paint(INKS.hide, 21, 1), gold = paint(INKS.gold, 44, 2, 0.3), white = own(toon(null, { color: '#f7f3e2' })), glow = new T.MeshBasicMaterial({ color: '#c9f2e4' }); glow.userData.bare = true;
  const parts: T.Material[] = [her, glove, wood, hide, gold, white, glow]; if (trial.sword) parts.push(paint(['#7e8f9c', '#a9bac2', '#cfdadc', '#e9eeeb', '#fdfbf3'].map(hex) as (typeof INKS)['hide'], 98, 1, 0.5), paint(INKS.bone, 96, 1), paint(INKS.boot, 97, 1, 0.4));
  if (made) return weld(bones, ring, mats, 0.26, undefined, { made, parts });
  const add = (to: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(...r); o.scale.set(...s); to.add(o); return o; };
  add(root, piece('body').clone(), her).userData.each = holds(bones); if (!trial.sword) add(root, piece('sheath').clone(), her).userData.hold = (): Hold => [[bones.sheath!, 1]];
  // Each hand is there twice, closed and open, and one of the two shows: closed on what it holds, or open.
  for (const i of [0, 1] as const) { add(bones.grip.open[i], piece('hand', 'V', !i).clone(), glove); add(bones.grip.shut[i], piece('hand', 'S', !i).clone(), glove); }

  // Moonwood bow: a tall double curve of pale wood, sheathed in gold leaves, its tips curled over like ferns. The string and the arrow ride on `barrels`, so they can be drawn and loosed.
  const X: [number, number, number] = [0, 0, -Math.PI / 2], bx = 20, rod = (to: T.Object3D, m: T.Material, pts: number[][], r: number) => { for (const e of [pts[0]!, pts[pts.length - 1]!]) add(to, new T.SphereGeometry(r * 1.03, 8, 6), m, e[0], e[1], e[2]); return add(to, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, y, z))), 18, r, 7), m); };
  add(gun, new T.LatheGeometry([[0, -8], [1.3, -8], [1.75, -5], [1.6, 0], [1.75, 5], [1.3, 8], [0, 8]].map(([r, y]) => new T.Vector2(r, y)), 12), hide, bx, 0, -1.5); for (const d of [1, -1]) add(gun, new T.OctahedronGeometry(2.6), glow, bx + 3.4, 11 * d, -1.5, [0, 0, 0.1 * d], [0.7, 1.5, 0.8]);
  for (const d of [-1, 1]) { const y = (v: number) => v * d; rod(gun, wood, [[bx, y(5), -1.5], [bx + 3, y(13), -1.5], [bx + 1, y(23), -1.5], [bx - 6, y(33), -1.5]], 2.1); rod(gun, wood, [[bx - 5, y(32), -1.5], [bx - 12, y(40), -1.5], [bx - 14, y(47), -1.5], [bx - 9, y(53), -1.5], [bx - 3, y(53), -1.5], [bx - 3, y(48.5), -1.5]], 1.35); rod(gun, gold, [[bx + 1, y(8), -1.5], [bx + 8, y(16), -1.5], [bx + 6, y(26), -1.5], [bx - 1, y(33), -1.5], [bx + 3, y(38), -1.5]], 0.75);
    for (const [x, v, q, l] of [[1.6, 17, -0.05, 2.6], [-1.6, 27, 0.5, 2.4], [-8, 36, 0.7, 2.1], [-14, 45, 0.1, 1.7]] as const) add(gun, new T.OctahedronGeometry(2.4), gold, bx + x + 1, y(v), -1.5, [0, 0, d * q], [0.7, l, 1.15]);
    const s0 = new T.CylinderGeometry(0.32, 0.32, 47, 5, 8), o = new T.Vector3(6, 47 * d, -1.5), n0 = o.length(); s0.translate(0, 23.5, 0); s0.scale(1, n0 / 47, 1); s0.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), o.clone().normalize())); const line = add(gun, s0, white), home = gun.position.y; line.userData.hold = (_: number, v: number): Hold => { const k = Math.min(1, Math.abs(v - home) / 47); return ([[gun, k], [barrels, 1 - k]] as Hold).filter(q => q[1] > 0.002); }; }
  if (trial.sword) { const hip = new T.Group(); hip.applyMatrix4(SHEATH); bones.pelvis.add(hip); saber(add, bones.axe, hip, { steel: parts[7]!, gold, pale: parts[8]!, hide: parts[9]! }); }
  add(barrels, new T.CylinderGeometry(0.55, 0.55, 40, 6), wood, 20, 0, -1, X); add(barrels, new T.OctahedronGeometry(1.9), gold, 42, 0, -1, [0, 0, 0], [2.6, 0.5, 1]); for (const q of [0, 2.09, 4.19]) add(barrels, new T.BoxGeometry(8, 3, 0.35), white, 5.5, Math.cos(q) * 1.7, -1 + Math.sin(q) * 1.7, [q, 0, 0]);
  const f = weld(bones, ring, mats, 0.26, undefined, { parts, keep: q => { made = q; for (const o of q) if (o.m < 0) nape(o.g); } }); return f;
}
