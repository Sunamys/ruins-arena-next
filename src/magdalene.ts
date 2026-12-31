import * as T from 'three';
import { skeleton, stiff, type Bones } from './body';
import { picture } from './head';
import { BONES, CUT, SEWN } from './oracle';
import { parcel } from './parcel';
import { painted, toon, washes, weld, type Figure, type Hold } from './world';
/** Mary, whole, as the owner made her on Meshy: a cream robe girt with rope, a red cloak round one shoulder and over her right arm, a little jar at her belt and jet black hair to her knees. Blender stood her on her bones (`tools/magdalene`); here she is only hung on them, and given Shepherd's Light: her pastoral staff, whose crook curls round a crucifix. Both her hands are one hand, turned over for the left. */
const kept = parcel(SEWN, CUT, BONES, ['open', 'shut']);
/** Where her hair is in the painting: right of this. */ const RAVEN = 0.87;
function holds(b: Bones) {
  const of: Record<string, T.Bone> = { pelvis: b.pelvis, spine: b.spine, chest: b.chest, head: b.head }; for (const i of [0, 1] as const) Object.assign(of, { [`hair${i}`]: b.hair[i], [`upper${i}`]: b.upper[i], [`fore${i}`]: b.fore[i], [`thigh${i}`]: b.thigh[i], [`shin${i}`]: b.shin[i], [`foot${i}`]: b.foot[i] }); b.cape.forEach((o, i) => { of[`k${i}`] = o; }); b.skirt.forEach((o, i) => { of[`s${i}`] = o; });
  const each = kept.holds(of), cape = new Set(b.cape), uv = kept.piece('body').attributes.uv!; if (!stiff.hair) return each;
  /* On phones her hair does not swing with the cloak it lies on. */ return (i: number): Hold => uv.getX(i) < RAVEN ? each(i) : each(i).map(([o, w]) => [cape.has(o) ? b.chest : o, w]);
}
/** She is heavy to put together, so it is done once: after that every Mary shares the same shapes, with paints of her own. */
let made: { g: T.BufferGeometry; m: number }[] | null = null;

export function buildMagdalene(team: 0 | 1): Figure {
  const mats: T.MeshToonMaterial[] = [], own = (m: T.MeshToonMaterial) => { m.gradientMap = washes(); mats.push(m); return m; };
  const bones = skeleton('human'), { root, gun } = bones, bone = (to: T.Object3D) => { const b = new T.Bone(); to.add(b); return b; }; bones.grip = { shut: [bone(bones.hand[0]), bone(bones.hand[1])], open: [bone(bones.hand[0]), bone(bones.hand[1])] }; root.updateMatrixWorld(true);
  const ring = new T.Mesh(new T.PlaneGeometry(68, 68), new T.MeshBasicMaterial({ map: painted(), color: team ? '#2f7396' : '#c8552e', transparent: true, opacity: 0.85, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.6; root.add(ring);
  const parts = [own(toon(picture('oracle'))), own(toon(picture('hands'))), own(toon(picture('staff')))]; /* Her cloth has an inside, seen where it opens. */ parts[0]!.side = T.DoubleSide; parts[0]!.userData.lined = true; if (made) return weld(bones, ring, mats, 0.26, undefined, { made, parts });
  const add = (to: T.Object3D, g: T.BufferGeometry, m: T.Material) => { const o = new T.Mesh(g.clone(), m); to.add(o); return o; };
  add(root, kept.piece('body'), parts[0]!).userData.each = holds(bones); add(gun, kept.piece('staff'), parts[2]!);
  // Each hand is there twice, closed and open, and one of the two shows.
  for (const i of [0, 1] as const) { add(bones.grip.open[i], kept.piece('open', 'V', !i), parts[1]!); add(bones.grip.shut[i], kept.piece('shut', 'V', !i), parts[1]!); }
  return weld(bones, ring, mats, 0.26, undefined, { parts, keep: q => { made = q; } });
}
