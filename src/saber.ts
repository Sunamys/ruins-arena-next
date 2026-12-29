import * as T from 'three';
/** Lilith's sword, after the one on her model (`tools/lilith`): slim and straight, with two edges, a gold cross guard, a wrapped grip and a cut pommel. The middle of the grip is where it starts, the blade goes up Y and its edge faces X. */
export const GUARD = 4.6, BLADE = 46; /** How much of the blade there is while it is in the sheath, which is a little shorter than the sword looks well in a fight. */ export const SHORT = 0.82;
/** Rings up the Y axis: how high, half the width, half the thickness, and how far to the side. `sides` is 4 for a blade with a ridge. */
function loft(rings: [y: number, w: number, t: number, x?: number][], sides = 10, flat = false) {
  const at: number[] = [], uv: number[] = [], ix: number[] = []; rings.forEach(([y, w, t, x = 0], r) => { for (let i = 0; i <= sides; i++) { const q = i / sides * Math.PI * 2; at.push(x + w * Math.cos(q), y, -t * Math.sin(q)); uv.push(i / sides, y / 24); if (r && i) { const k = r * (sides + 1) + i, d = k - sides - 1; ix.push(d - 1, d, k - 1, d, k, k - 1); } } });
  let g: T.BufferGeometry = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); if (flat) g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
type Add = (to: T.Object3D, g: T.BufferGeometry, m: T.Material, x?: number, y?: number, z?: number, r?: [number, number, number], s?: [number, number, number]) => T.Mesh;
/** `hand` carries the hilt, `steel` the blade from the guard up, and `mouth` is the sheath, in the sword's own space. */
export function saber(add: Add, hand: T.Object3D, steel: T.Object3D, mouth: T.Object3D, m: { steel: T.Material; gold: T.Material; hide: T.Material; dark: T.Material }) {
  const L = BLADE, G = GUARD; add(steel, loft([[-0.4, 1.75, 0.55], [6, 1.62, 0.5], [L * 0.6, 1.42, 0.42], [L - 7, 1.15, 0.32], [L - 2.4, 0.62, 0.2], [L, 0.02, 0.02]], 4, true), m.steel); add(steel, loft([[-0.2, 0.5, 0.66], [L * 0.5, 0.36, 0.5], [L * 0.58, 0.02, 0.3]], 6), m.dark);
  add(hand, loft([[-4.6, 1.02, 0.92], [-2.4, 1.2, 1.06], [0, 1.1, 0.98], [2.4, 1.2, 1.06], [G, 1.02, 0.92]]), m.hide); for (const y of [-3.6, -1.2, 1.2, 3.6]) add(hand, new T.TorusGeometry(1.1, 0.17, 5, 12), m.gold, 0, y, 0, [Math.PI / 2 + 0.22, 0, 0], [1, 0.9, 1]);
  // The guard sweeps a little toward the blade and ends in buds, with a leaf that lies along the steel.
  for (const d of [-1, 1]) { add(hand, new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0, G, 0), new T.Vector3(3 * d, G - 0.2, 0), new T.Vector3(5.6 * d, G + 1.5, 0)), 8, 0.62, 7), m.gold); add(hand, new T.OctahedronGeometry(1.15), m.gold, 5.9 * d, G + 1.7, 0, [0, 0, -0.5 * d], [0.85, 1.2, 0.8]); }
  add(hand, new T.SphereGeometry(1.7, 10, 7), m.gold, 0, G, 0, [0, 0, 0], [1.2, 0.6, 0.85]); add(hand, new T.OctahedronGeometry(1.4), m.gold, 0, G + 2.4, 0, [0, 0, 0], [0.75, 2.1, 0.62]);
  add(hand, loft([[-7.4, 0.02, 0.02], [-6.8, 0.85, 0.8], [-5.7, 1.65, 1.4], [-4.9, 1.1, 1], [-4.5, 1.15, 1.05]], 8, true), m.gold);
  // The mouth of the sheath: a gold band, and the dark inside it.
  add(mouth, loft([[G + 0.7, 2.3, 1.35], [G + 1, 2.6, 1.6], [G + 3.4, 2.6, 1.65], [G + 4, 2.35, 1.4]]), m.gold); add(mouth, new T.CircleGeometry(1, 14), m.dark, 0, G + 0.95, 0, [Math.PI / 2, 0, 0], [2.4, 1.45, 1]);
}
