/** Damage per second over the last few seconds, in a ring of time buckets: it never grows, however long the match, and old hits run out by themselves. */
export const SPAN = 5, BUCKET = 0.25, RING = SPAN / BUCKET;
export class Rate {
  private sum = new Float64Array(RING); private at = new Float64Array(RING).fill(-1);
  add(n: number, t: number) { const k = Math.floor(t / BUCKET), i = k % RING; if (this.at[i] !== k) { this.at[i] = k; this.sum[i] = 0; } this.sum[i]! += n; }
  per(t: number) { const k = Math.floor(t / BUCKET); let s = 0; for (let i = 0; i < RING; i++) if (this.at[i]! >= 0 && this.at[i]! > k - RING) s += this.sum[i]!; return s / SPAN; }
}
