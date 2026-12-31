import type { Cls } from './sim.ts';

/** How a body takes a blow that does not knock it down: pushed away from where it came from, and further for a harder one. It lies over whatever they are doing ("additive hit reaction") and is only seen: it stops nothing and moves nobody, so the rules never ask about it.
 *  The push is kept in the directions of the map, so someone who turns meanwhile still leans the right way. Blows add up, to a point. */
export const FLINCH = {
  /** Damage that counts as a full push, and the most a single blow gets. An arrow is about 0.3, a smash 1. */ full: 60, most: 1.15,
  /** How far a full push goes. Chest and head lean and the waist turns, in radians; the hips give, in units. */ chest: 0.34, head: 0.26, twist: 0.3, hips: 5,
  /** Blows close together never carry anyone further than this many full pushes. */ heap: 1.3,
  /** Speed and damping: the trunk is quick to give, the head comes after it. */ trunk: [15, 0.52], neck: [10, 0.6],
  /** Mail is heavy, wool is not. */ weight: { orc: 0.85, elf: 1, human: 1.08 } as Record<Cls, number>,
};
/** x and y of the map, and how fast each changes. */ type Sway = { x: number; y: number; vx: number; vy: number };
const still = (): Sway => ({ x: 0, y: 0, vx: 0, vy: 0 });
/** The first speed that carries a spring as far as 1. */ const kick = ([w, z]: readonly number[]) => w! * Math.exp(z! / Math.sqrt(1 - z! * z!) * Math.acos(z!));
const step1 = (x: number, v: number, [w, z]: readonly number[], dt: number): [number, number] => { /* Small steps, so that it goes as far on a slow screen as on a fast one. */ for (let n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; n-- > 0;) { v += (-w! * w! * x - 2 * z! * w! * v) * h; x += v * h; } return [x, v]; };

export class Flinch {
  /** Where the chest has gone, and the head, as shares of a full push. */ trunk = still(); neck = still(); /** Round the spine, to the left. */ turn = 0; private spin = 0;
  /** A blow that pushes toward `dx`, `dy` on the map with `n` damage. `arm` is how far to the side of the spine it lands, as a share of the shoulders, -1 to 1: over 0 turns them to their left. */
  take(cls: Cls, dx: number, dy: number, n: number, head = false, arm = 0) {
    const l = Math.hypot(dx, dy); if (l < 1e-6 || !(n > 0)) return; const k = Math.min(FLINCH.most, n / FLINCH.full) * FLINCH.weight[cls], x = dx / l, y = dy / l;
    const push = (s: Sway, by: number, how: readonly number[]) => { const top = kick(how) * FLINCH.heap; s.vx += x * by * kick(how); s.vy += y * by * kick(how); const v = Math.hypot(s.vx, s.vy); if (v > top) { s.vx *= top / v; s.vy *= top / v; } };
    push(this.trunk, head ? k * 0.6 : k, FLINCH.trunk); push(this.neck, head ? k * 1.7 : k, FLINCH.neck);
    const top = kick(FLINCH.trunk) * FLINCH.heap; this.spin = Math.max(-top, Math.min(top, this.spin + Math.max(-1, Math.min(1, arm)) * k * kick(FLINCH.trunk)));
  }
  step(dt: number) { for (const [s, how] of [[this.trunk, FLINCH.trunk], [this.neck, FLINCH.neck]] as const) { [s.x, s.vx] = step1(s.x, s.vx, how, dt); [s.y, s.vy] = step1(s.y, s.vy, how, dt); } [this.turn, this.spin] = step1(this.turn, this.spin, FLINCH.trunk, dt); }
  /** As the figure sees it, when its front points to `a` on the map: ahead and to its right. */
  seen(a: number) { const c = Math.cos(a), s = Math.sin(a), to = (q: Sway) => [q.x * c + q.y * s, q.y * c - q.x * s] as const; return { trunk: to(this.trunk), neck: to(this.neck), turn: this.turn }; }
  get rests() { return Math.hypot(this.trunk.x, this.trunk.y, this.neck.x, this.neck.y, this.turn) < 0.002; }
}
/** How far beside the spine a blow lands, by the way it goes (`dx`, `dy`) and where it touches (`x`, `y` from the middle of the body, on the map). */
export const armOf = (x: number, y: number, dx: number, dy: number, wide = 14) => (y * dx - x * dy) / (Math.hypot(dx, dy) || 1) / wide;
