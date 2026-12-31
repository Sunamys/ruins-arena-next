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
/** The same for Arthur (`tools/anim/arthur_king.py`). He walks tall and even. His run is a knight's burst: low, a long drive off the foot behind, the heel folded high under him and the knee through. `sprint` is the run into his charged blow: great leaping strides, each `SPRINT` long (two steps). */
export const STRIDE = {
  "walk": { "ahead": 21, "behind": 27, "lift": 7.5, "toe": -0.95, "lands": 0.3, "swing": [[0.16, -24, 9, -1.05], [0.34, -10, 7, -0.55], [0.52, 6, 4.5, -0.05], [0.7, 16, 4, 0.22], [0.86, 21.5, 2.8, 0.34]] },
  "run": { "ahead": 19, "behind": 34, "lift": 10, "toe": -1.15, "lands": 0.1, "swing": [[0.14, -34, 15, -1.3], [0.32, -20, 19, -1.2], [0.5, 2, 16.5, -0.7], [0.68, 20, 11, -0.1], [0.86, 25, 5, 0.16]] },
  "sprint": { "ahead": 24, "behind": 38, "lift": 11, "toe": -1.2, "lands": 0.05, "swing": [[0.14, -39, 17, -1.35], [0.32, -23, 23, -1.3], [0.5, 4, 20, -0.75], [0.68, 28, 14, -0.1], [0.86, 32, 6, 0.16]] },
  "back": { "ahead": 18, "behind": 18, "lift": 3, "toe": 0.2, "lands": -0.4, "swing": [[0.22, -16, 7, 0.1], [0.48, 0, 10, -0.2], [0.74, 14, 8, -0.4], [0.91, 19, 3.2, -0.45]] }
};
/** How far a stride of that sprint takes him, in the figure's own units, and the frames it is drawn in. */ export const SPRINT = { long: 304, frames: 24 };
type Tread = typeof TREAD.walk;
/** Where the ankle is, `g` of the way through a stride of which `plant` is on the ground: ahead, up, tipped. */
export function tread(o: Tread, g: number, plant: number, out: [number, number, number] = [0, 0, 0]) {
  if (g < plant) { const q = g / plant, peel = Math.max(0, (q - 0.45) / 0.55) ** 2; out[0] = o.ahead - (o.ahead + o.behind) * q; out[1] = o.lift * peel; out[2] = o.lands * Math.max(0, 1 - q * 5) + o.toe * peel; return out; }
  const q = (g - plant) / (1 - plant), P = [[0, -o.behind, o.lift, o.toe], ...o.swing, [1, o.ahead, 0, o.lands]]; let i = 0; while (i < P.length - 2 && q > P[i + 1]![0]!) i++;
  const a = P[i]!, b = P[i + 1]!, h = b[0]! - a[0]!, t = (q - a[0]!) / h, t2 = t * t, t3 = t2 * t;
  for (const k of [1, 2, 3] as const) { const at = (j: number) => j <= 0 || j >= P.length - 1 ? k === 1 ? -0.4 * (o.ahead + o.behind) / plant * (1 - plant) : k === 2 && j <= 0 ? 60 : 0 : (P[j + 1]![k]! - P[j - 1]![k]!) / (P[j + 1]![0]! - P[j - 1]![0]!); out[k - 1] = (2 * t3 - 3 * t2 + 1) * a[k]! + (t3 - 2 * t2 + t) * h * at(i) + (3 * t2 - 2 * t3) * b[k]! + (t3 - t2) * h * at(i + 1); }
  out[1] = Math.max(0, out[1]); return out;
}
/** How Mary's feet go when she skips (`tools/anim/magdalene_skip.py`): each comes down twice in a stride, first as she steps on it and then, `again` of the way through, out of a hop on the same foot, while the other knee swings up. `step` and `hop` are how far ahead of her and behind her it is while it is down, slow and fast: at speed she covers ground in the hop and not by quicker feet.
 *  `air` is the foot's way through the hop, and `swing` through the step forward: how far through it is, how far ahead, how high the ankle is, how far the toes are lifted. */
export const HOPS = { again: 0.46, step: [[8, 14], [16, 25]], hop: [[-8, 18], [-2, 27]], toe: [-0.5, -0.45], lands: [-0.05, -0.14], up: [4.5, 4.5],
  air: [[0.3, -18, 6.5, -0.6], [0.6, -14, 6, -0.3], [0.85, -10, 2.5, -0.12]], swing: [[0.12, -22, 10.5, -0.5], [0.28, -15, 13, -0.55], [0.44, -3, 12, -0.45], [0.6, 8, 9.5, -0.12], [0.78, 14, 6, 0], [0.92, 12, 2, -0.03]] } as const;
/** Where the ankle is, `g` of the way through a stride `long` (in the figure's units), `fast` from 0 to 1: ahead, up, tipped. On the ground it goes back exactly as fast as she goes on. */
export function hops(g: number, long: number, fast: number, out: [number, number, number] = [0, 0, 0]) {
  const H = HOPS, of = (p: readonly (readonly [number, number])[]) => [p[0]![0] + (p[1]![0] - p[0]![0]) * fast, p[0]![1] + (p[1]![1] - p[0]![1]) * fast] as const, S = of(H.step), P = of(H.hop), a = (S[0] + S[1]) / long, c = H.again + (P[0] + P[1]) / long, on: number = g < a ? 0 : g >= H.again && g < c ? 1 : -1;
  if (on >= 0) { const s = on ? P : S, q = on ? (g - H.again) / (c - H.again) : g / a, peel = Math.max(0, (q - 0.35) / 0.65) ** 2; out[0] = s[0] - (s[0] + s[1]) * q; out[1] = H.up[on]! * peel; out[2] = H.lands[on]! * Math.max(0, 1 - q * 4) + H.toe[on]! * peel; return true; }
  const hop = g < H.again, t0 = hop ? a : c, t1 = hop ? H.again : 1, q = (g - t0) / (t1 - t0), from = hop ? S : P, to = hop ? P : S, i0 = hop ? 0 : 1, reach = 1 + 0.35 * fast, K: number[][] = [[0, -from[1], H.up[i0]!, H.toe[i0]!], ...(hop ? H.air : H.swing).map(k => [k[0], hop ? k[1] + (-from[1] + 14) * (1 - k[0]) + (to[0] + 8) * k[0] : k[1] * reach, k[2], k[3]]), [1, to[0], 0, H.lands[1 - i0]!]]; let i = 0; while (i < K.length - 2 && q > K[i + 1]![0]!) i++;
  const A = K[i]!, B = K[i + 1]!, h = B[0]! - A[0]!, t = (q - A[0]!) / h, t2 = t * t, t3 = t2 * t, n = K.length - 1;
  for (const k of [1, 2, 3] as const) { const at = (j: number) => j <= 0 ? k === 1 ? -0.35 * long * (t1 - t0) : k === 2 ? 25 : 0 : j >= n ? k === 1 ? -0.35 * long * (t1 - t0) : 0 : (K[j + 1]![k]! - K[j - 1]![k]!) / (K[j + 1]![0]! - K[j - 1]![0]!); out[k - 1] = (2 * t3 - 3 * t2 + 1) * A[k]! + (t3 - 2 * t2 + t) * h * at(i) + (3 * t2 - 2 * t3) * B[k]! + (t3 - t2) * h * at(i + 1); }
  out[1] = Math.max(0, out[1]); return false;
}
