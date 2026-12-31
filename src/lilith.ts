import * as T from 'three';
import { BRACE, LIMB_AT, NOCK, skeleton, type Bones } from './body';
import { INKS, cloth } from './art';
import { LONG, SILVER, shaft } from './arrow';
import { saber } from './saber';
import { MODEL, SHEATH } from './acts';
import { picture } from './head';
import { CUT as BOWCUT, SEWN as BOWSEWN } from './bow';
import { BONES, CUT, SEWN } from './lady';
import { parcel } from './parcel';
import { painted, tex, toon, washes, weld, type Figure, type Hold } from './world';
/** Lilith, whole, from the owner's pictures: gold plate over pale hose, a long braid, a slim sword in its sheath at her right hip. Meshy made her, and Blender put her on her bones (`tools/lilith`); here she is only hung on them, and given her bow. */
const kept = parcel(SEWN, CUT, BONES, ['hand']), piece = kept.piece, strung = parcel(BOWSEWN, BOWCUT, [], []);
function holds(bones: Bones) {
  const of: Record<string, T.Bone> = { pelvis: bones.pelvis, spine: bones.spine, chest: bones.chest, head: bones.head, sheath: bones.sheath! }; for (const i of [0, 1] as const) Object.assign(of, { [`hair${i}`]: bones.hair[i], [`upper${i}`]: bones.upper[i], [`fore${i}`]: bones.fore[i], [`thigh${i}`]: bones.thigh[i], [`shin${i}`]: bones.shin[i], [`foot${i}`]: bones.foot[i] }); bones.straps.forEach((b, i) => of[`strap${i}`] = b); return kept.holds(of);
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
  const her = own(toon(picture('lady'))), glove = own(toon(picture('glove'))), bow = own(toon(picture('bow'))), wood = paint(INKS.wood, 92, 1, 0.1), hide = paint(INKS.hide, 21, 1), gold = paint(INKS.gold, 44, 2, 0.3), white = own(toon(null, { color: '#f7f3e2' }));
  const parts: T.Material[] = [her, glove, wood, hide, gold, white];
  parts.push(paint(SILVER, 98, 1, 0.5), own(toon(null, { color: '#3b3f4a' })), bow);
  if (made) return weld(bones, ring, mats, 0.26, undefined, { made, parts });
  const add = (to: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(...r); o.scale.set(...s); to.add(o); return o; };
  add(root, piece('body').clone(), her).userData.each = holds(bones); /* The sheath, taken from where the model wears it to where she does. */ const hangs = new T.Matrix4().makeTranslation(bones.pelvis.getWorldPosition(new T.Vector3())); hangs.multiply(SHEATH).multiply(MODEL.clone().invert()).multiply(new T.Matrix4().makeTranslation(bones.pelvis.getWorldPosition(new T.Vector3()).negate())); add(root, piece('sheath').clone().applyMatrix4(hangs), her).userData.hold = (): Hold => [[bones.sheath!, 1]];
  // Each hand is there twice, closed and open, and one of the two shows: closed on what it holds, or open.
  for (const i of [0, 1] as const) { add(bones.grip.open[i], piece('hand', 'V', !i).clone(), glove); add(bones.grip.shut[i], piece('hand', 'S', !i).clone(), glove); }

  // Her bow, from the owner's picture (`tools/lilith/bow.py`): pale limbs with the phases of the moon in gold, a silver moon over the grip. The string and the arrow ride on `barrels`, so they can be drawn and loosed.
  const X: [number, number, number] = [0, 0, -Math.PI / 2], home = gun.position.y, limb = (v: number) => bones.limbs![v > home ? 0 : 1]; add(gun, strung.piece('bow').clone(), bow).userData.hold = (_: number, v: number): Hold => { const k = Math.min(1, Math.max(0, (Math.abs(v - home) - LIMB_AT) / 24)), on = k * k * (3 - 2 * k); return ([[gun, 1 - on], [limb(v), on]] as Hold).filter(q => q[1] > 0.002); };
  // Each half of the string goes straight from the tip of a limb to her fingers.
  for (const d of [1, -1]) { const o = new T.Vector3(BRACE, NOCK * d, -1.5), n0 = o.length(), s0 = new T.CylinderGeometry(0.32, 0.32, n0, 5, 1); s0.translate(0, n0 / 2, 0); s0.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), o.normalize())); add(gun, s0, white).userData.hold = (_: number, v: number): Hold => Math.abs(v - home) > NOCK / 2 ? [[limb(home + d), 1]] : [[barrels, 1]]; }
  { const hip = new T.Group(); hip.applyMatrix4(SHEATH); hip.position.sub(bones.sheath!.position); bones.sheath!.add(hip); saber(add, bones.axe, bones.steel!, hip, { steel: parts[6]!, gold, hide, dark: parts[7]! }); }
  const arrow = (to: T.Object3D) => { const o = shaft(LONG); add(to, o.wood, wood); add(to, o.point, gold); for (const v of o.vanes) add(to, v, parts[6]!); };
  arrow(barrels); /* And the one in her hand on its way there. */ { const g = new T.Group(); g.rotation.set(0, 0, -Math.PI / 2); bones.spare!.add(g); arrow(g); }
  const f = weld(bones, ring, mats, 0.26, undefined, { parts, keep: q => { made = q; for (const o of q) if (o.m < 0) nape(o.g); } }); return f;
}
