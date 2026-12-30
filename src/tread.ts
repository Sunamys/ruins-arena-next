/** How Lilith's feet go, walking and running: the way of an ankle against her hips, in the figure's own units. The game follows it (`src/body.ts`), and so does the walk in Blender (`tools/anim/lilith_bow.py`, which reads the numbers from here).
 *  A foot comes down `ahead` of her and leaves the ground `behind` her; between the two it goes back exactly as fast as she goes on, so it never slides. `lift` and `toe` are how high the ankle is and how far the foot is tipped as it leaves, and `lands` how it is tipped as it comes down (heel first is more).
 *  `swing` is its way through the air: how far through it is, how far ahead, how high, how far tipped.
 *  The walk is measured off the owner's moving picture of her (`tools/lilith/walk.gif`): long steps like a pair of scissors, the leg nearly straight, the foot low through the air and heel first. The run is that walk at speed.
 *  `back` is for going backward: `ahead` is then behind her. The foot stays low, reaches back and comes down on its toes. */
export const TREAD = {
  "walk": { "ahead": 23, "behind": 32, "lift": 8, "toe": -1.0, "lands": 0.36, "swing": [[0.16, -28, 9.5, -1.1], [0.32, -13, 6, -0.55], [0.49, 5, 3, 0], [0.65, 16, 3.5, 0.25], [0.81, 23, 3.8, 0.4], [0.93, 24.5, 1.6, 0.4]] },
  "run": { "ahead": 18, "behind": 32, "lift": 9, "toe": -1.05, "lands": 0.2, "swing": [[0.14, -32, 13, -1.15], [0.34, -19, 14, -0.95], [0.52, 1, 11, -0.45], [0.7, 18, 7.5, 0.05], [0.86, 23, 4, 0.25]] },
  "back": { "ahead": 22, "behind": 17, "lift": 2, "toe": 0.2, "lands": -0.45, "swing": [[0.22, -16, 4.5, 0.1], [0.48, 1, 6, -0.3], [0.74, 18, 5, -0.5], [0.91, 23.5, 2.2, -0.5]] }
};
type Tread = typeof TREAD.walk;
/** Where the ankle is, `g` of the way through a stride of which `plant` is on the ground: ahead, up, tipped. */
export function tread(o: Tread, g: number, plant: number, out: [number, number, number] = [0, 0, 0]) {
  if (g < plant) { const q = g / plant, peel = Math.max(0, (q - 0.45) / 0.55) ** 2; out[0] = o.ahead - (o.ahead + o.behind) * q; out[1] = o.lift * peel; out[2] = o.lands * Math.max(0, 1 - q * 5) + o.toe * peel; return out; }
  const q = (g - plant) / (1 - plant), P = [[0, -o.behind, o.lift, o.toe], ...o.swing, [1, o.ahead, 0, o.lands]]; let i = 0; while (i < P.length - 2 && q > P[i + 1]![0]!) i++;
  const a = P[i]!, b = P[i + 1]!, h = b[0]! - a[0]!, t = (q - a[0]!) / h, t2 = t * t, t3 = t2 * t;
  for (const k of [1, 2, 3] as const) { const at = (j: number) => j <= 0 || j >= P.length - 1 ? k === 1 ? -0.4 * (o.ahead + o.behind) / plant * (1 - plant) : k === 2 && j <= 0 ? 60 : 0 : (P[j + 1]![k]! - P[j - 1]![k]!) / (P[j + 1]![0]! - P[j - 1]![0]!); out[k - 1] = (2 * t3 - 3 * t2 + 1) * a[k]! + (t3 - 2 * t2 + t) * h * at(i) + (3 * t2 - 2 * t3) * b[k]! + (t3 - t2) * h * at(i + 1); }
  out[1] = Math.max(0, out[1]); return out;
}
