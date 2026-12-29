import * as T from 'three';
import { FRAME, HIP, LEG, LINKS, linkOf, skeleton } from './body';
import { fade, painted, tailor, toon, washes, weld, type Figure, type Hold } from './world';
import { hangs, loose } from './breeze';
import { part, picture, piece } from './head';
/** King Arthur, whole, from the owner's picture: a lean young king in a blue tunic slit for riding, a rose cloak thrown round his shoulders and torn at the hem, gloves, wrapped boots and a great engraved sword. Everything was cut out of the picture, sewn and hung in Blender (`tools/king`; his head is from `tools/bust`); here it is only put on his bones. */
/** Excalibur, as he holds it: the middle of his right hand is where it starts. The one in the stone is the same (`avalon.ts`). */
export const LEAN = -0.36; /** His head in measure with his body, as in the picture. */ const HEAD = 0.82; let steel: T.MeshToonMaterial | null = null;
export const excalibur = (own?: (m: T.MeshToonMaterial) => T.MeshToonMaterial) => { const make = () => { const m = toon(picture('sword')); m.gradientMap = washes(); return m; }, o = new T.Mesh(piece('sword'), own ? own(make()) : steel ??= make()); o.rotation.z = LEAN; return o; };

export function buildKing(team: 0 | 1): Figure {
  const mats: T.MeshToonMaterial[] = [], own = (m: T.MeshToonMaterial) => { m.gradientMap = washes(); mats.push(m); return m; }, cloth = own(toon(picture('cloth'))), gem = own(toon(null, { color: '#2d58b4' }));
  const bones = skeleton('orc'), { root, head, axe } = bones, F = FRAME.orc, U = F.up!, HIPS = HIP + U, KNEE = HIPS - LEG - U / 2; root.updateMatrixWorld(true);
  const add = (to: T.Object3D, g: T.BufferGeometry, m: T.Material) => { const o = new T.Mesh(g, m); to.add(o); return o; }, soft = (g: T.BufferGeometry, m: T.Material, hold: (x: number, y: number, z: number) => Hold) => { const o = add(root, g, m); o.userData.hold = hold; return o; }, real = (h: Hold) => h.filter(q => q[1] > 0.002).slice(0, 4);
  const trunk = (_: number, y: number): Hold => { const c = fade(65, 76, y), p = 1 - fade(54, 65, y); return real([[bones.chest, c], [bones.spine, Math.max(0, 1 - c - p)], [bones.pelvis, p]]); }, breast = (): Hold => [[bones.chest, 1]];
  /** The skirt goes with his legs, less and less of it below the knee. */ const sway = (x: number, y: number, z: number): Hold => { if (y > HIPS + 6) return trunk(x, y); const leg = fade(HIPS + 5, HIPS - 16, y), low = fade(KNEE + 4, 20, y) * 0.42, r = fade(-8, 8, z); return real([[bones.pelvis, 1 - leg], [bones.thigh[0], leg * (1 - low) * (1 - r)], [bones.thigh[1], leg * (1 - low) * r], [bones.shin[0], leg * low * (1 - r)], [bones.shin[1], leg * low * r]]); };
  for (const k of ['body', 'belt', 'sling', 'tongue', 'buckle', 'prong', 'mail', 'edge', 'leaf0', 'leaf1']) soft(piece(k), cloth, trunk); for (const k of ['skirt', 'strap']) soft(piece(k), cloth, sway); for (const k of ['collar', 'rim', 'rim0', 'rim1', 'brooch']) soft(piece(k), cloth, breast);
  for (const i of [0, 1] as const) { const right = i === 1, walk = (_: number, y: number): Hold => { const s = 1 - fade(KNEE - 5, KNEE + 5, y), f = 1 - fade(3, 8, y), p = fade(HIPS - 4, HIPS + 3, y) * 0.6; return real([[bones.pelvis, p], [bones.thigh[i], (1 - p) * (1 - s)], [bones.shin[i], s * (1 - f)], [bones.foot[i], f]]); };
    for (const k of ['hose', 'cuff', 'boot']) soft(piece(k, right), cloth, walk); soft(piece('foot', right), cloth, () => [[bones.foot[i], 1]]);
    const ay = F.sy + U, el = ay - F.ua, bend = (_: number, y: number): Hold => { const c = fade(ay - 3, ay + 6, y) * 0.62, f = 1 - fade(el - 4.5, el + 4.5, y); return real([[bones.chest, c], [bones.upper[i], (1 - c) * (1 - f)], [bones.fore[i], f]]); };
    for (const k of ['sleeve', 'linen', 'glove']) soft(piece(k, right), cloth, bend); /* The hole of the fist runs ahead of him, 4.2 below the wrist: there goes the hilt. */ }
  // Each hand is there twice, closed and open, and one of the two shows: open when it holds nothing.
  { const hand = (k: 'fist' | 'palm', i: 0 | 1) => { const b = new T.Bone(); bones.hand[i].add(b); add(b, piece(k, i === 1), cloth); return b; }; bones.grip = { shut: [hand('fist', 0), hand('fist', 1)], open: [hand('palm', 0), hand('palm', 1)] }; }
  const bust = own(toon(picture('face'))), mane = own(toon(picture('hair'))), air = loose(), at = head.getWorldPosition(new T.Vector3());
  soft(part('neck').clone().scale(HEAD, HEAD, HEAD).translate(at.x, at.y, at.z), bust, (_, y) => { const h = fade(at.y - 14.5, at.y - 5, y); return real([[bones.chest, 1 - h], [head, h]]); });
  // The cloak is one cloth, gathered to a brooch at the left of his breast. About his shoulders it goes with them, over his left arm it goes with the arm, and from there down it is real cloth (`drape` in `body.ts`).
  { const L = linkOf(F), { drape } = tailor(bones, { top: 88, len: L * LINKS * 0.98, wd: F.wd, lord: true, link: L });
    soft(piece('cloak'), cloth, (x, y, z) => { const side = fade(9, 18, Math.abs(z)), arm = z < 0 ? fade(-9, 0, x) : 0, i = z < 0 ? 0 : 1, up = side * (1 - 0.62 * fade(78, 87, y)), free = 1 - fade(62 - 14 * side * arm, 80 - 7 * side, y), all = new Map<T.Bone, number>(); for (const [b, w] of [[bones.chest, (1 - side) * (1 - free)], [bones.clav[i], (side - up) * (1 - free)], [bones.upper[i], up * (1 - free)], ...drape(x, y, z).map(([b, w]) => [b, w * free])] as Hold) all.set(b, (all.get(b) ?? 0) + w); const best = [...all].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = best.reduce((a, b) => a + b[1], 0); return best.map(([b, w]): [T.Bone, number] => [b, w / sum]); }); }

  // His head, as it was made from the picture. Face and crown share one painting. His hair is held by the crown, and moves in the wind below it.
  add(head, part('face'), bust); add(head, part('crown'), bust); add(head, part('hair'), mane); add(head, part('gem'), gem); hangs(mane, air); bones.air = air;
  for (const o of head.children) if (!(o instanceof T.Bone)) { o.position.multiplyScalar(HEAD); o.scale.multiplyScalar(HEAD); }

  root.updateMatrixWorld(true); head.localToWorld(air.at.value.set(-1.3 * HEAD, 2.17 * HEAD, 0)); air.rim.value = head.localToWorld(new T.Vector3(0, 7.17 * HEAD, 0)).y;
  axe.add(excalibur(own));
  const ring = new T.Mesh(new T.PlaneGeometry(68, 68), new T.MeshBasicMaterial({ map: painted(), color: team ? '#2f7396' : '#c8552e', transparent: true, opacity: 0.85, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.6; root.add(ring);
  return weld(bones, ring, mats, false, false, 0.3, air);
}
