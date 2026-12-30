import * as T from 'three';
import { skeleton, type Bones } from './body';
import { INKS, cloth } from './art';
import { hex } from './paint';
import { saber } from './saber';
import { SHEATH } from './acts';
import { picture } from './head';
import { CUT as BOWCUT, SEWN as BOWSEWN } from './bow';
import { BONES, CUT, SEWN } from './lady';
import { parcel } from './parcel';
import { painted, tex, toon, washes, weld, type Figure, type Hold } from './world';
/** Lilith, whole, from the owner's pictures: gold plate over pale hose, a long braid, a slim sword in its sheath at her right hip. Meshy made her, and Blender put her on her bones (`tools/lilith`); here she is only hung on them, and given her bow. */
const kept = parcel(SEWN, CUT, BONES, ['hand']), piece = kept.piece, strung = parcel(BOWSEWN, BOWCUT, [], []);
function holds(bones: Bones) {
  const of: Record<string, T.Bone> = { pelvis: bones.pelvis, spine: bones.spine, chest: bones.chest, head: bones.head, sheath: bones.sheath! }; for (const i of [0, 1] as const) Object.assign(of, { [`hair${i}`]: bones.hair[i], [`upper${i}`]: bones.upper[i], [`fore${i}`]: bones.fore[i], [`thigh${i}`]: bones.thigh[i], [`shin${i}`]: bones.shin[i], [`foot${i}`]: bones.foot[i] }); return kept.holds(of);
}
/** Under the braid her neck is closed with long, thin triangles that nobody sees. The line of ink would swell out from them as black flaps, so it leaves them out. */
function nape(g: T.BufferGeometry) {
  const p = g.attributes.position!, ix = g.index!, out: number[] = [], v = [0, 1, 2].map(() => new T.Vector3()); for (let i = 0; i < ix.count; i += 3) { v.forEach((q, j) => q.fromBufferAttribute(p, ix.getX(i + j))); const there = v.every(q => q.x < -3 && q.x > -8 && q.y > 90 && q.y < 104 && Math.abs(q.z) < 4); if (!there || Math.max(v[0]!.distanceTo(v[1]!), v[1]!.distanceTo(v[2]!), v[2]!.distanceTo(v[0]!)) < 1.2) out.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); } g.setIndex(out);
}
/** Where the string is tied, near the tips of the bow. */ const NOCK = { x: 9, y: 32.5 };
/** She is heavy to put together, so it is done once: after that every Lilith shares the same shapes, with paints of her own. */
let made: { g: T.BufferGeometry; m: number }[] | null = null;

export function buildLilith(team: 0 | 1): Figure {
  const mats: T.MeshToonMaterial[] = [], own = <M extends T.MeshToonMaterial>(m: M) => { m.gradientMap = washes(); mats.push(m); return m; }, paint = (t: (typeof INKS)['hide'], sd: number, rep = 1, along?: number) => { const x = tex(cloth(t, sd, along)); x.repeat.set(rep, rep); return own(toon(x)); };
  const bones = skeleton('elf'), { root, gun, barrels } = bones, bone = (to: T.Object3D) => { const b = new T.Bone(); to.add(b); return b; }; bones.grip = { shut: [bone(bones.hand[0]), bone(bones.hand[1])], open: [bone(bones.hand[0]), bone(bones.hand[1])] }; root.updateMatrixWorld(true);
  const ring = new T.Mesh(new T.PlaneGeometry(68, 68), new T.MeshBasicMaterial({ map: painted(), color: team ? '#2f7396' : '#c8552e', transparent: true, opacity: 0.85, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.6; root.add(ring);
  const her = own(toon(picture('lady'))), glove = own(toon(picture('glove'))), bow = own(toon(picture('bow'))), wood = paint(INKS.wood, 92, 1, 0.1), hide = paint(INKS.hide, 21, 1), gold = paint(INKS.gold, 44, 2, 0.3), white = own(toon(null, { color: '#f7f3e2' }));
  const parts: T.Material[] = [her, glove, wood, hide, gold, white];
  parts.push(paint(['#7e8f9c', '#a9bac2', '#cfdadc', '#e9eeeb', '#fdfbf3'].map(hex) as (typeof INKS)['hide'], 98, 1, 0.5), own(toon(null, { color: '#3b3f4a' })), bow);
  if (made) return weld(bones, ring, mats, 0.26, undefined, { made, parts });
  const add = (to: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(...r); o.scale.set(...s); to.add(o); return o; };
  add(root, piece('body').clone(), her).userData.each = holds(bones); add(root, piece('sheath').clone(), her).userData.hold = (): Hold => [[bones.sheath!, 1]];
  // Each hand is there twice, closed and open, and one of the two shows: closed on what it holds, or open.
  for (const i of [0, 1] as const) { add(bones.grip.open[i], piece('hand', 'V', !i).clone(), glove); add(bones.grip.shut[i], piece('hand', 'S', !i).clone(), glove); }

  // Her bow, from the owner's picture (`tools/lilith/bow.py`): pale limbs with the phases of the moon in gold, a silver moon over the grip. The string and the arrow ride on `barrels`, so they can be drawn and loosed.
  const X: [number, number, number] = [0, 0, -Math.PI / 2]; add(gun, strung.piece('bow').clone(), bow);
  for (const d of [1, -1]) { const s0 = new T.CylinderGeometry(0.32, 0.32, NOCK.y, 5, 8), o = new T.Vector3(NOCK.x, NOCK.y * d, -1.5), n0 = o.length(); s0.translate(0, NOCK.y / 2, 0); s0.scale(1, n0 / NOCK.y, 1); s0.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), o.clone().normalize())); const line = add(gun, s0, white), home = gun.position.y; line.userData.hold = (_: number, v: number): Hold => { const k = Math.min(1, Math.abs(v - home) / NOCK.y); return ([[gun, k], [barrels, 1 - k]] as Hold).filter(q => q[1] > 0.002); }; }
  { const hip = new T.Group(); hip.applyMatrix4(SHEATH); hip.position.sub(bones.sheath!.position); bones.sheath!.add(hip); saber(add, bones.axe, bones.steel!, hip, { steel: parts[6]!, gold, hide, dark: parts[7]! }); }
  /** An arrow from its nock, along X. */ const arrow = (to: T.Object3D, long = 40, y = 0, z = 0) => { add(to, new T.CylinderGeometry(0.42, 0.42, long, 6), wood, long / 2, y, z, X); add(to, new T.OctahedronGeometry(1.5), gold, long + 1.5, y, z, [0, 0, 0], [2.4, 0.5, 1]); for (const q of [0, 2.09, 4.19]) add(to, new T.BoxGeometry(5.5, 1.1, 0.24), parts[6]!, 5, y + Math.cos(q) * 0.8, z + Math.sin(q) * 0.8, [q, 0, 0]); };
  arrow(barrels, 53); /* Long enough to reach past the grip when she draws to her shoulder. */ /* Three more between the fingers of the hand that draws, a little fanned. */ bones.spare!.forEach((o, i) => { const g = new T.Group(); g.position.set(-0.2 - i * 0.9, -4.6, -1.2); g.rotation.set(0, 0, -Math.PI / 2 - 0.16 - i * 0.07); g.rotateY((i - 1) * 0.05); o.add(g); arrow(g); });
  const f = weld(bones, ring, mats, 0.26, undefined, { parts, keep: q => { made = q; for (const o of q) if (o.m < 0) nape(o.g); } }); return f;
}
