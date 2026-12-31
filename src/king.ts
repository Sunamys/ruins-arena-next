import * as T from 'three';
import { skeleton, stiff, type Bones } from './body';
import { hangs, loose } from './breeze';
import { picture } from './head';
import { parcel } from './parcel';
import { BONES, CUT, SEWN } from './pendragon';
import { painted, toon, washes, weld, type Figure } from './world';
/** King Arthur, whole, as the owner made him on Meshy: a young king in a blue tunic with gold hems, a torn red cloak held by a brooch and thrown over his right arm, a high collar, long boots and a crown. All of him is that one model, as they asked: his face, his hands and Excalibur too. Blender stood him on his bones and Python painted him (`tools/arthur`); here he is only hung on them. The hand that holds is his right one and the hand at rest his left one, each turned over for the other side. */
const kept = parcel(SEWN, CUT, BONES, ['open', 'shut']);
/** Excalibur, as he holds it: the middle of his right hand is where it starts. The one in the stone is the same (`avalon.ts`). */
const LEAN = -0.36; /** Its shape by itself. */ export const blade = () => kept.piece('sword');
/** The steel glimmers, as the owner asked, and nothing else about the sword changes: where a side of the blade turns the sun toward whoever looks, light runs along it. */
function glimmer(m: T.Material) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m); m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0
    { vec3 eye = normalize(vViewPosition); float lies = max(dot(normal, normalize(directionalLights[0].direction + eye)), 0.0), lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), bare = smoothstep(0.02, 0.2, lum); outgoingLight = outgoingLight * (1.0 + 0.3 * bare) + vec3(1.0, 0.95, 0.83) * bare * (0.95 * pow(lies, 38.0) + 0.24 * pow(lies, 6.0) + 0.3 * pow(1.0 - max(dot(normal, eye), 0.0), 3.0)); }
    #endif
    #include <opaque_fragment>`); }; const k = key() + 'glimmer'; m.customProgramCacheKey = () => k; return m;
}
const bonesOf = (b: Bones) => { const of: Record<string, T.Bone> = { pelvis: b.pelvis, spine: b.spine, chest: b.chest, head: b.head }; for (const i of [0, 1] as const) Object.assign(of, { [`upper${i}`]: b.upper[i], [`fore${i}`]: b.fore[i], [`thigh${i}`]: b.thigh[i], [`shin${i}`]: b.shin[i], [`foot${i}`]: b.foot[i] }); b.cape.forEach((o, i) => { of[`k${i}`] = o; }); b.skirt.forEach((o, i) => { of[`s${i}`] = o; }); return of; };
/** He is heavy to put together, so it is done once: after that every Arthur shares the same shapes, with paints of his own. */
let made: { g: T.BufferGeometry; m: number }[] | null = null;

export function buildKing(team: 0 | 1): Figure {
  const mats: T.MeshToonMaterial[] = [], own = (m: T.MeshToonMaterial) => { m.gradientMap = washes(); mats.push(m); return m; };
  const bones = skeleton('orc'), { root, head, axe } = bones, bone = (to: T.Object3D) => { const b = new T.Bone(); to.add(b); return b; }; bones.grip = { shut: [bone(bones.hand[0]), bone(bones.hand[1])], open: [bone(bones.hand[0]), bone(bones.hand[1])] }; root.updateMatrixWorld(true);
  const ring = new T.Mesh(new T.PlaneGeometry(68, 68), new T.MeshBasicMaterial({ map: painted(), color: team ? '#2f7396' : '#c8552e', transparent: true, opacity: 0.85, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.6; root.add(ring);
  const parts = [own(toon(picture('king'))), own(toon(picture('king'))), own(toon(picture('gloves'))), own(toon(picture('sword')))]; /* His cloak and tunic have an inside, seen where they open. */ parts[0]!.side = T.DoubleSide; parts[0]!.userData.lined = true; glimmer(parts[3]!);
  /* The tips of his hair stir a little in the wind. The crown holds the rest. */ const air = stiff.hair ? undefined : loose(); if (air) { hangs(parts[1]!, air); bones.air = air; air.at.value.copy(head.getWorldPosition(new T.Vector3())).add(new T.Vector3(-1.2, 4, 0)); air.rim.value = 99.4; }
  if (made) return weld(bones, ring, mats, 0.26, air, { made, parts });
  const add = (to: T.Object3D, g: T.BufferGeometry, m: T.Material) => { const o = new T.Mesh(g.clone(), m); to.add(o); return o; }, of = bonesOf(bones);
  for (const [i, k] of (['body', 'head'] as const).entries()) add(root, kept.piece(k), parts[i]!).userData.each = kept.holds(of, k); add(axe, kept.piece('sword'), parts[3]!).rotation.z = LEAN;
  // Each hand is there twice, closed on the hilt and at rest, and one of the two shows.
  for (const i of [0, 1] as const) { add(bones.grip.open[i], kept.piece('open', 'V', !i), parts[2]!); add(bones.grip.shut[i], kept.piece('shut', 'V', !i), parts[2]!); }
  return weld(bones, ring, mats, 0.26, air, { parts, keep: q => { made = q; } });
}
