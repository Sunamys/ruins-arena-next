import { SIZE, RIM, W, H, ray, roofAt, type Unit } from './sim.ts';

type At = { x: number; y: number; z: number };
/** How far behind the camera sits (as in Deadlock, measured on one of Valve's own pictures of it: the hero 37% across the picture, the head just under the middle, the feet close to its lower edge), and how near a wall may push it. With your back to a stone it sits at `BACK`, inside the stone, which cannot be seen from within. */
export const FAR = 104, NEAR = 30, BACK = 64, /** Nearer than this, the player would fill the picture and is not drawn. */ HIDE = 38, /** How far to the right of the player it looks from: the more, the further left they stand of the crosshair. */ SIDE = 31;
/** The outer bank is low, so the camera may look over it once this high. */
const OVER = 58, /** What clears its grass. */ BANK = 80;
const ease = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));

/** The follow camera: over the right shoulder, eased in when a wall is behind the player. No drawing here, so tests can run it. */
export class Rig {
  /** Where it pivots, trailing the player a little. */ x = 0; y = 0; z = 0; dist = FAR; /** Offsets of the pivot from the player, right and forward. */ side = SIDE; fore = 0;
  /** Where the camera itself is. */ cx = 0; cy = 200; cz = 0;
  private eye = 58; /* that much for Lilith, and higher or lower for the others */ /** How far the camera has fallen back at speed. */ private back = 0; private grown = 1; private duck = 0; /** How far the pivot stood from the player's head. */ private out = 0; private fresh = true;

  /** Slides in when a wall is beside the player. Looking down it moves in front instead, so the ground at your feet is in view and you never turn sideways to hit it. */
  private shoulder(p: At, yaw: number, pitch: number): [number, number] {
    const k = Math.min(1, Math.max(0, (Math.abs(pitch) - 0.5) / 0.6)), e = k * k * (3 - 2 * k), down = pitch < 0, side = Math.max(0, ray(p.x, p.y, -Math.sin(yaw), Math.cos(yaw), SIDE + 14, 0, p.z + 60) - 14); if (!e) return [side, 0];
    const want = down ? 34 * e * (1 - 0.6 * Math.max(0, (-pitch - 1.35) / 0.2)) : 0; return [side * (1 - (down ? 1 : 0.35) * e), want ? Math.max(0, Math.min(want, ray(p.x, p.y, Math.cos(yaw), Math.sin(yaw), want + 8, 0, p.z + 60) - 8)) : 0];
  }

  step(p: At, me: Pick<Unit, 'slide' | 'low' | 'climb' | 'alive' | 'cls'>, yaw: number, pitch: number, dt: number, speed = 0) {
    const dx = Math.cos(yaw), dy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    if (me.alive) {
      const [s, f] = this.shoulder(p, yaw, pitch), jump = this.fresh || Math.hypot(this.x - p.x, this.z - p.y, this.y - p.z) > 420; this.fresh = false;
      this.eye = ease(this.eye, (me.slide > 0 ? 38 : me.low ? 46 : 58) * SIZE[me.cls] / SIZE.elf, 11, dt); /* It stands back for someone tall, so that everybody fills as much of the picture. */ this.grown = SIZE[me.cls] / SIZE.elf;
      // Quick to give way to a wall, slow to come back, so gaps between stones don't swing it about.
      this.side = jump ? s : ease(this.side, s, s < this.side ? 16 : 5, dt); this.fore = jump ? f : ease(this.fore, f, 14, dt);
      const x = p.x - dy * this.side + dx * this.fore, z = p.y + dx * this.side + dy * this.fore, y = p.z + this.eye, k = jump ? 1 : 1 - Math.exp(-22 * dt); this.x += (x - this.x) * k; /* Up and down it follows more softly, so steps, landings and little hops do not shake the picture. */ this.y += (y - this.y) * (jump ? 1 : 1 - Math.exp(-(Math.abs(y - this.y) > 26 ? 24 : 15) * dt)); this.z += (z - this.z) * k;
      // It trails, so it could end up inside a stone the player just went round or over. Keep it in sight of the player's head.
      const ox = this.x - p.x, oz = this.z - p.y, d = Math.hypot(ox, oz); if (d > 0.5) { const free = ray(p.x, p.y, ox / d, oz / d, d + 6, 0, y, (this.y - y) / d) - 6; /* Past a corner it gives way over a few frames, not in one. */ const to = Math.max(0, free, Math.min(d, this.out) - 1000 * dt); if (to < d) { const q = to / d; this.x = p.x + ox * q; this.z = p.y + oz * q; this.y = y + (this.y - y) * q; } this.out = Math.min(d, to); }
    }
    // A dash or a charge pulls away from it for a moment, and it catches up.
    this.back = ease(this.back, Math.min(20, Math.max(0, speed - 330) * 0.045), speed > 330 ? 7 : 3.2, dt); const far = FAR * this.grown + this.back;
    const rim = Math.hypot(this.x - dx * cp * far - W / 2, this.z - dy * cp * far - H / 2) > RIM - 14 && this.y - sp * far + 6 > OVER ? 1e5 : RIM; let clear = 0;
    // Keep a little off the stones, but less when already close to one: being near a wall is not being inside it.
    for (const pad of [12, 5, 0.5]) { clear = ray(this.x, this.z, -dx, -dy, far * cp, pad, this.y, (6 / far - sp) / cp, rim) / cp; if (clear > NEAR) break; }
    if (sp > 0) clear = Math.min(clear, (this.y - 4) / sp); // looking up, it slides in rather than sink into the ground
    // A thin stone may end before `BACK`, so nearer places inside it are tried too.
    if (clear < BACK) for (const b of [BACK, 57, 50, 40]) { const up = this.y - sp * b, open = ray(this.x - dx * cp * b, this.z - dy * cp * b, dx, dy, b * cp, 0, up, sp / cp, rim); if (open < 0.5 || open >= b * cp - 0.5) { clear = Math.max(clear, sp > 0 ? Math.min(b, (this.y - 4) / sp) : b); break; } }
    const want = Math.max(NEAR, clear), next = ease(this.dist, want, want < this.dist ? 14 : 5, dt); this.dist = Math.max(next, this.dist - 1500 * dt);
    this.cx = this.x - dx * cp * this.dist; this.cz = this.z - dy * cp * this.dist; this.cy = Math.max(14, this.y - sp * this.dist + 6 + 42 * Math.max(0, 1 - this.dist / 92));
    // Past the rim it rises with the bank, so that it never sinks into the grass.
    { const q = Math.min(1, Math.max(0, (Math.hypot(this.cx - W / 2, this.cz - H / 2) - RIM + 26) / 50)); this.cy = Math.max(this.cy, BANK * q * q * (3 - 2 * q)); }
    // Under a lintel, stay under it. Climbing onto one is not being under it.
    const roof = me.climb ? Infinity : roofAt(p.x, p.y, p.z + 64) - 8, low = roof < 1e9 && roofAt(this.cx, this.cz, 0) < 1e9 ? Math.max(0, this.cy - roof) : 0; this.duck = ease(this.duck, low, 14, dt); this.cy -= this.duck;
  }
}
