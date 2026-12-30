/** How Lilith's feet go, walking and running: the way of an ankle against her hips, in the figure's own units. The game follows it (`src/body.ts`), and so does the walk in Blender (`tools/anim/lilith_bow.py`, which reads the numbers from here).
 *  A foot comes down `ahead` of her and leaves the ground `behind` her; between the two it goes back exactly as fast as she goes on, so it never slides. `lift` and `toe` are how high the ankle is and how far the foot is tipped as it leaves, and `lands` how it is tipped as it comes down (heel first is more).
 *  `swing` is its way through the air: how far through it is, how far ahead, how high, how far tipped.
 *  `back` is for going backward: `ahead` is then behind her. The foot stays low, reaches back and comes down on its toes. */
export const TREAD = {
  "walk": { "ahead": 20, "behind": 22, "lift": 6, "toe": -0.8, "lands": 0.3, "swing": [[0.2, -17, 8, -0.85], [0.45, 0, 4, -0.3], [0.7, 15, 3.5, 0.12], [0.9, 21.5, 1.6, 0.3]] },
  "run": { "ahead": 14, "behind": 28, "lift": 9, "toe": -1.0, "lands": 0.05, "swing": [[0.14, -28, 14, -1.1], [0.34, -17, 19, -1.05], [0.52, 1, 17, -0.6], [0.7, 17, 11, -0.15], [0.86, 19, 5, 0.1]] },
  "back": { "ahead": 19, "behind": 14, "lift": 2, "toe": 0.12, "lands": -0.45, "swing": [[0.22, -13, 5, 0.02], [0.48, 1, 7.5, -0.35], [0.74, 15, 6, -0.5], [0.91, 20.5, 2.5, -0.5]] }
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
