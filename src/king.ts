import * as T from 'three';
import { FRAME, HIP, LEG, skeleton } from './body';
import { knots } from './cloth';
import { fade, painted, toon, washes, weld, type Figure, type Hold } from './world';
import { hangs, loose } from './breeze';
import { held, part, picture, piece, spot } from './head';
/** King Arthur, whole, from the owner's picture: a lean young king in a blue tunic slit for riding, a rose cloak thrown round his shoulders and torn at the hem, gloves, wrapped boots and a great engraved sword. Meshy made his clothes from the picture, and Blender fitted them (`tools/king`; his sword is cut from the picture itself, his head is from `tools/bust`); here it is only put on his bones. */
/** Excalibur, as he holds it: the middle of his right hand is where it starts. The one in the stone is the same (`avalon.ts`). */
export const LEAN = -0.36; /** His head in measure with his body: a little smaller than in the picture (0.82), since Lilith is the measure for everyone. */ const HEAD = 0.75; let steel: T.MeshToonMaterial | null = null;
export const excalibur = (own?: (m: T.MeshToonMaterial) => T.MeshToonMaterial) => { const make = () => { const m = toon(picture('sword')); m.gradientMap = washes(); return m; }, o = new T.Mesh(piece('sword'), own ? own(make()) : steel ??= make()); o.rotation.z = LEAN; return o; };

export function buildKing(team: 0 | 1): Figure {
  const mats: T.MeshToonMaterial[] = [], own = (m: T.MeshToonMaterial) => { m.gradientMap = washes(); mats.push(m); return m; }, cloth = own(toon(picture('cloth'))), gem = own(toon(null, { color: '#2d58b4' }));
  const bones = skeleton('orc'), { root, head, axe } = bones, F = FRAME.orc, U = F.up!, HIPS = HIP + U, KNEE = HIPS - LEG - U / 2; root.updateMatrixWorld(true);
  const add = (to: T.Object3D, g: T.BufferGeometry, m: T.Material) => { const o = new T.Mesh(g, m); to.add(o); return o; }, soft = (g: T.BufferGeometry, m: T.Material, hold: (x: number, y: number, z: number) => Hold) => { const o = add(root, g, m); o.userData.hold = hold; return o; }, real = (h: Hold) => h.filter(q => q[1] > 0.002).slice(0, 4);
  const trunk = (_: number, y: number): Hold => { const c = fade(65, 76, y), p = 1 - fade(54, 65, y); return real([[bones.chest, c], [bones.spine, Math.max(0, 1 - c - p)], [bones.pelvis, p]]); };
  /** The skirt goes with his legs, less and less of it below the knee. */ const sway = (x: number, y: number, z: number): Hold => { if (y > HIPS + 6) return trunk(x, y); const leg = fade(HIPS + 5, HIPS - 16, y), low = fade(KNEE + 4, 20, y) * 0.42, r = fade(-8, 8, z); return real([[bones.pelvis, 1 - leg], [bones.thigh[0], leg * (1 - low) * (1 - r)], [bones.thigh[1], leg * (1 - low) * r], [bones.shin[0], leg * low * (1 - r)], [bones.shin[1], leg * low * r]]); };
  /** Which arm holds a point, and how far, the rest being held by `other`. */ const ay = F.sy + U, el = ay - F.ua, limb = (a: number, y: number, z: number, other: Hold, elbow = 1): Hold => { if (a < 0.002) return real(other); const i = z < 0 ? 0 : 1, f = elbow * (1 - fade(el - 4.5, el + 4.5, y)), all = new Map<T.Bone, number>([[bones.upper[i], a * (1 - f)], [bones.fore[i], a * f]]); for (const [b, w] of other) all.set(b, (all.get(b) ?? 0) + w * (1 - a)); const best = real([...all].sort((p, q) => q[1] - p[1])), sum = best.reduce((p, q) => p + q[1], 0); return best.map(([b, w]): [T.Bone, number] => [b, w / sum]); };
  { const by = held('robe'); soft(piece('robe'), cloth, (x, y, z) => limb(by.get(spot(x, y, z))?.[0] ?? 0, y, z, sway(x, y, z))); }
  soft(piece('legs'), cloth, (_, y, z) => { const r = fade(-1.5, 1.5, z), s = 1 - fade(KNEE - 5, KNEE + 5, y), f = 1 - fade(3, 8, y), p = fade(HIPS - 8, HIPS + 2, y) * 0.8; return real([[bones.pelvis, p], ...([0, 1] as const).flatMap((i): Hold => { const m = i ? r : 1 - r; return [[bones.thigh[i], m * (1 - p) * (1 - s)], [bones.shin[i], m * s * (1 - f)], [bones.foot[i], m * f]]; })]).sort((a, b) => b[1] - a[1]); });
  // Each hand is there twice, closed and open, and one of the two shows: open when it holds nothing.
  { const hand = (k: 'fist' | 'palm', i: 0 | 1) => { const b = new T.Bone(); bones.hand[i].add(b); add(b, piece(k, i === 1), cloth); return b; }; bones.grip = { shut: [hand('fist', 0), hand('fist', 1)], open: [hand('palm', 0), hand('palm', 1)] }; }
  const bust = own(toon(picture('face'))), mane = own(toon(picture('hair'))), air = loose(), at = head.getWorldPosition(new T.Vector3());
  soft(part('neck').clone().scale(HEAD, HEAD, HEAD).translate(at.x, at.y, at.z), bust, (_, y) => { const h = fade(at.y - 14.5, at.y - 5, y); return real([[bones.chest, 1 - h], [head, h]]); });
  // The cloak is one cloth, held by a brooch at the left of his breast. About his shoulders it goes with them, and from there down it is more and more real cloth (`drape` in `body.ts`), which hangs over his left arm.
  { const by = held('cloak'); soft(piece('cloak'), cloth, (x, y, z) => { const [a] = by.get(spot(x, y, z)) ?? [0], free = 1 - fade(69, 76.5, y); return limb(a * (1 - free), y, z, [[bones.chest, 1 - free], ...(free > 0.002 ? knots('orc', x, y, z) : []).map(([k, w]): [T.Bone, number] => [bones.cape[k]!, w * free])], 0.12); }); }

  // His head, as it was made from the picture. Face and crown share one painting. His hair is held by the crown, and moves in the wind below it.
  add(head, part('face'), bust); add(head, part('crown'), bust); add(head, part('hair'), mane); add(head, part('gem'), gem); hangs(mane, air); bones.air = air;
  for (const o of head.children) if (!(o instanceof T.Bone)) { o.position.multiplyScalar(HEAD); o.scale.multiplyScalar(HEAD); }

  root.updateMatrixWorld(true); head.localToWorld(air.at.value.set(-1.3 * HEAD, 2.17 * HEAD, 0)); air.rim.value = head.localToWorld(new T.Vector3(0, 7.17 * HEAD, 0)).y;
  axe.add(excalibur(own));
  const ring = new T.Mesh(new T.PlaneGeometry(68, 68), new T.MeshBasicMaterial({ map: painted(), color: team ? '#2f7396' : '#c8552e', transparent: true, opacity: 0.85, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.6; root.add(ring);
  return weld(bones, ring, mats, 0.3, air);
}
