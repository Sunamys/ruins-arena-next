import * as T from 'three';
/** Lilith's sword, after the owner's painting of her (`tools/lilith`): slim, a little curved, a pale wrapped grip between gold leaves, in a plain dark scabbard. A trial for now: it is worn only where `trial.sword` in `body.ts` is set. The middle of the grip is where it starts, the blade goes up Y and its edge faces X. */
export const BLADE = 52, GUARD = 5.2;
/** How far the curve carries a point of the blade back from its edge. */ const bow = (y: number) => -4.6 * Math.max(0, (y - GUARD) / BLADE) ** 2;
/** Rings laid along the curve: how high, half the width toward the edge, half the width toward the back, half the thickness. */
function loft(rings: [number, number, number, number][], lens: boolean) {
  const N = lens ? 8 : 12, at: number[] = [], uv: number[] = [], ix: number[] = []; rings.forEach(([y, a, b, t], r) => { for (let i = 0; i <= N; i++) { const q = i / N * Math.PI * 2, c = Math.cos(q), s = Math.sin(q); at.push(bow(y) + (c > 0 ? a : b) * (lens ? Math.sign(c) * Math.abs(c) ** 0.8 : c), y, -t * s * (lens ? 1 - 0.55 * Math.abs(c) : 1)); uv.push(i / N, y / 24); if (r && i) { const k = r * (N + 1) + i, d = k - N - 1; ix.push(d - 1, d, k - 1, d, k, k - 1); } } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
type Add = (to: T.Object3D, g: T.BufferGeometry, m: T.Material, x?: number, y?: number, z?: number, r?: [number, number, number], s?: [number, number, number]) => T.Mesh;
export function saber(add: Add, hand: T.Object3D, hip: T.Object3D, m: { steel: T.Material; gold: T.Material; pale: T.Material; hide: T.Material }) {
  const E = GUARD + BLADE, leaf = (to: T.Object3D, x: number, y: number, r: number, l: number) => add(to, new T.OctahedronGeometry(1.5), m.gold, x, y, 0, [0, 0, r], [0.62, l, 0.75]);
  add(hand, loft([[GUARD - 0.5, 1.95, 1.7, 0.8], [GUARD + 14, 1.85, 1.6, 0.75], [GUARD + 34, 1.85, 1.5, 0.65], [E - 9, 1.95, 1.35, 0.55], [E - 4, 1.3, 1.15, 0.45], [E, 0.05, 0.05, 0.05]], true), m.steel);
  add(hand, loft([[-6.5, 1.15, 1.15, 1], [-3, 1.35, 1.25, 1.1], [0, 1.2, 1.15, 1], [3, 1.35, 1.25, 1.1], [GUARD - 0.6, 1.15, 1.15, 1]], false), m.pale); for (const y of [-4.4, -1.5, 1.5, 4]) add(hand, new T.TorusGeometry(1.22, 0.2, 5, 12), m.hide, 0, y, 0, [Math.PI / 2 + 0.25, 0, 0]);
  // The guard is a pair of leaves curling toward the blade and the hand, the pommel a bud.
  add(hand, new T.SphereGeometry(2, 10, 7), m.gold, 0, GUARD, 0, [0, 0, 0], [1.25, 0.6, 0.95]); leaf(hand, 3, GUARD + 1, -1.05, 2.3); leaf(hand, -3, GUARD - 1, -1.05, 2.1); leaf(hand, 0.9, GUARD + 3, -0.12, 2); leaf(hand, -0.9, GUARD + 2.6, 0.2, 1.7); add(hand, new T.SphereGeometry(1.7, 10, 8), m.gold, 0, -7.6, 0, [0, 0, 0], [1, 1.25, 1]); leaf(hand, 0.9, -9.4, -0.5, 1.2); leaf(hand, -0.7, -9.2, 0.5, 1);
  add(hip, loft([[GUARD + 1, 2.4, 2.2, 1.5], [GUARD + 12, 2.25, 2.05, 1.4], [GUARD + 34, 2.1, 1.8, 1.2], [E - 6, 2, 1.6, 1.1], [E + 0.5, 1.5, 1.3, 0.95], [E + 1.8, 0.05, 0.05, 0.05]], false), m.hide);
  for (const [y, l] of [[GUARD + 1, 7], [GUARD + 17, 2.4], [E - 5, 7.4]] as const) add(hip, loft([[y, 2.65, 2.45, 1.75], [y + l * 0.5, 2.55, 2.35, 1.7], [y + l, 2.2, 1.95, 1.35]], false), m.gold);
  leaf(hip, 1.2, GUARD + 9, -0.1, 2.2); add(hip, new T.TorusGeometry(2.7, 0.5, 6, 12), m.hide, -2.4, GUARD + 18, 0);
}
