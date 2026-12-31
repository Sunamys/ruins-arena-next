/** How finely the picture is painted, by how well the graphics card keeps up. Games call it dynamic resolution. It gives way soon and comes back slowly, and after a step back up that was too much it waits twice as long before the next try, so that it never goes to and fro. */
const STEPS = [{ scale: 1, shadow: 2048 }, { scale: 0.8, shadow: 2048 }, { scale: 0.6, shadow: 2048 }, { scale: 0.4, shadow: 2048 }, { scale: 0.4, shadow: 1024 }];
/** A frame longer than `slow` is a slow one, shorter than `fast` a good one. Slow ones have to add up to `give` seconds, good ones to `wait`; `most` is the longest wait, and a step up is `new` for that long. */
export const EASE = { slow: 1 / 38, fast: 1 / 50, give: 2.5, wait: 20, most: 320, new: 15 };
export class Ease {
  private at = 0; private bad = 0; private good = 0; private wait = EASE.wait; private since = Infinity;
  get scale() { return STEPS[this.at]!.scale; }
  get shadow() { return STEPS[this.at]!.shadow; }
  /** One frame that took `dt` seconds. Says whether anything has changed. */
  step(dt: number): boolean {
    if (dt <= 0 || dt > 0.5) return false; // the page was hidden or stuck, which says nothing about drawing
    dt = Math.min(0.1, dt); this.since += dt; const slow = dt > EASE.slow;
    this.bad = Math.max(0, this.bad + (slow ? dt : -dt * 0.5)); this.good = slow ? 0 : this.good + (dt < EASE.fast ? dt : 0);
    if (this.bad > EASE.give) { this.bad = this.good = 0; if (this.at === STEPS.length - 1) return false; if (this.since < EASE.new) this.wait = Math.min(EASE.most, this.wait * 2); this.at++; this.since = Infinity; return true; }
    if (this.good > this.wait && this.at > 0) { this.good = this.bad = 0; this.at--; this.since = 0; return true; }
    return false;
  }
}
