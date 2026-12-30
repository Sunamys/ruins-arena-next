/** What was just lost: it holds for a moment, so that one sees how much it was, and then drains away. What was just given stands out the same way, until it joins the rest. */
export const TRAIL = { hold: 0.28, drain: 5, least: 0.22 };
export class Trail {
  /** Where the trail ends, as health. */ at: number; /** Where what was just given begins. */ from: number; private rest = 0; private wait = 0; private was: number; /** Seconds since the last loss. */ since = 9;
  constructor(hp: number) { this.at = this.from = this.was = hp; }
  step(hp: number, max: number, dt: number) {
    this.since += dt; if (hp > this.was + 1) this.rest = TRAIL.hold; if ((this.rest -= dt) <= 0) this.from += Math.max((hp - this.from) * TRAIL.drain, max * TRAIL.least) * dt; if (this.from > hp) this.from = hp;
    if (hp < this.was - 0.01) { this.since = 0; if (this.at <= this.was + 0.01) this.wait = TRAIL.hold; /* Under steady fire it goes on draining. */ } this.was = hp;
    if ((this.wait -= dt) <= 0) this.at -= Math.max((this.at - hp) * TRAIL.drain, max * TRAIL.least) * dt; if (this.at < hp) this.at = hp; return this.at;
  }
}
