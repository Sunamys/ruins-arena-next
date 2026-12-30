import * as T from 'three';
import { wet } from './wet';

/** What Magdalene's Lance of light does to whoever it goes through. Both kinds are made along +X, the way the light goes, and in real units.
 * An enemy is run through: a ragged star where it enters, and out of their back a spray of splinters of light with a broken ring behind it.
 * A friend is let through: a small quiet cousin of Final Dawn. A window of its glass opens before them with two wheels turning one inside the other, and a thin faint ring runs out from it, which sheds a flake or two (`view.ts`). No splinters, so nobody takes one for the other. */
export interface Pierce { g: T.Group; /** `t` in seconds since the light reached them. False when it is over. */ draw(t: number): boolean; drop(): void }

const WHITE = [1, 0.985, 0.9], GOLD = [1, 0.6, 0.06], EMBER = [0.78, 0.1, 0.02], LEAD = [0.62, 0.34, 0.03], PANES = [[1, 0.52, 0.06], [1, 0.27, 0.16], [0.5, 0.24, 0.66]];
type P = [number, number, number, readonly number[], number];
const sheet = (p: P[], ix: number[]) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.flatMap(q => [q[0], q[1], q[2]]), 3)); g.setAttribute('color', new T.Float32BufferAttribute(p.flatMap(q => [...q[3], q[4]]), 4)); g.setIndex(ix); return g; };

/** A ribbon round the X axis whose middle is `r(a)` away, `w(a)` wide, soft on both sides. Gone where `on(a)` is 0. */
function hoop(r: (a: number) => number, w: (a: number) => number, ink: readonly number[], on: (a: number) => number = () => 1, N = 96) {
  const p: P[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (const [k, col, o] of [[-1, ink, 0], [-0.35, WHITE, 1], [0.35, ink, 1], [1.2, ink, 0]] as const) { const d = r(a) + w(a) * k; p.push([0, s * d, c * d, col, o * on(a)]); } if (i < N) for (let k = 0; k < 3; k++) { const q = i * 4 + k; ix.push(q, q + 4, q + 1, q + 1, q + 4, q + 5); } } return sheet(p, ix); }

/** Long thin kites that start together on the axis: white at the root, gold, then ember at a dry point. `out` leans them away from the axis. */
function kites(n: number, long: [number, number], out: [number, number], wide: number, seed: number) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, p: P[] = [], ix: number[] = [];
  for (let i = 0; i < n; i++) { const a = (i + rnd() * 0.7) / n * Math.PI * 2, l = long[0] + (long[1] - long[0]) * rnd() ** 1.4, o = out[0] + (out[1] - out[0]) * rnd(), dir = new T.Vector3(Math.cos(o), Math.sin(o) * Math.sin(a), Math.sin(o) * Math.cos(a)), side = new T.Vector3(0, Math.cos(a), -Math.sin(a)), up = dir.clone().cross(side), w = wide * (0.6 + 0.8 * rnd());
    for (const v of [side, up]) { const b = p.length, at = (d: number, k: number, col: readonly number[], op: number): P => { const q = dir.clone().multiplyScalar(d * l).addScaledVector(v, k * w); return [q.x, q.y, q.z, col, op]; }; p.push(at(0.06, 0, WHITE, 0.9), at(0.3, 1, EMBER, 0.9), at(0.3, -1, EMBER, 0.9), at(0.4, 0, GOLD, 1), at(1, 0, EMBER, 0.95)); ix.push(b, b + 1, b + 3, b, b + 3, b + 2, b + 1, b + 4, b + 3, b + 3, b + 4, b + 2); } }
  return sheet(p, ix); }

/** The panes of the rose: the glass of Final Dawn's window, six petals of gold, coral and violet. */
function panes() { const p: P[] = [], ix: number[] = [], N = 96; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = 17 + 13 * Math.abs(Math.cos(a * 3)), col = PANES[Math.floor(a * 3 / Math.PI + 0.5) % 3]!; p.push([0, Math.sin(a) * 6, Math.cos(a) * 6, WHITE, 0.6], [0, Math.sin(a) * r, Math.cos(a) * r, col, 0.72]); if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); } return sheet(p, ix); }
const broken = (a: number) => Math.max(0, Math.min(1, 1.5 * Math.sin(a * 3 + 0.6) + 0.9 * Math.sin(a * 7 + 2) + 1)), ragged = (r: number) => (a: number) => r + 1.6 * Math.sin(a * 9) + 1.1 * Math.sin(a * 17 + 1);
let shapes: Record<'star' | 'ring' | 'spray' | 'rose' | 'rim' | 'white' | 'panes', T.BufferGeometry> | null = null;
const made = () => shapes ??= { star: kites(9, [26, 58], [1.35, 1.57], 5, 71), ring: hoop(ragged(46), a => 4.4 + 2 * Math.sin(a * 5), EMBER, broken), spray: kites(17, [80, 175], [0.12, 0.66], 6.5, 913), rose: hoop(a => 17 + 13 * Math.abs(Math.cos(a * 3)), () => 2.6, LEAD, undefined, 160), rim: hoop(a => 41 + 0.5 * Math.sin(a * 5), () => 4.2, GOLD), white: hoop(a => 41 + 0.6 * Math.sin(a * 4) + 0.3 * Math.sin(a * 11), a => 3 + 0.8 * Math.sin(a * 3), GOLD), panes: panes() };

/** Everything here was made three times this size at first. The owner wants it about as wide as the light that makes it. */ const FINE = 0.27, WINDOW = 0.36;
/** How wide the white ring round a friend is, `t` seconds after the light reached them. */ export const ringAt = (t: number) => 8 + 13 * (1 - (1 - Math.max(0, Math.min(1, t / 0.45))) ** 2);
export function pierce(friend: boolean): Pierce {
  const g = new T.Group(), s = made(), put = (o: T.BufferGeometry, x: number) => { const m = new T.Mesh(o, wet({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false }, 0.5)); m.position.x = x; m.renderOrder = 5; m.frustumCulled = false; g.add(m); return m; }, ink = (m: T.Mesh, a: number) => { (m.material as T.Material).opacity = Math.max(0, Math.min(1, a)); };
  const fast = (t: number, k: number) => 1 - (1 - Math.max(0, Math.min(1, t / k))) ** 3, drop = () => { g.removeFromParent(); for (const m of g.children) ((m as T.Mesh).material as T.Material).dispose(); };
  if (friend) { const [glass, rose, wheel, inner, ring] = [put(s.panes, -20), put(s.rose, -20.5), put(s.rim, -20), put(s.rim, -20), put(s.white, 0)]; (ring.material as T.MeshBasicMaterial).color.setRGB(1, 0.86, 0.55); /* White is kept for the grandest effects (the owner): here there is only a hint of it. */ for (const m of [wheel, inner]) (m.material as T.MeshBasicMaterial).color.setRGB(1, 0.86, 0.55); return { g, drop, draw(t) { const open = fast(t, 0.32), fade = 1 - (t - 0.34) / 0.42; g.visible = t >= 0; for (const m of [glass, rose]) { m.scale.setScalar(WINDOW * (0.25 + 0.75 * open)); m.rotation.x = 0.5 * open + t * 0.35; } ink(glass, fade * 0.8); wheel.scale.setScalar(WINDOW * (0.4 + 0.6 * open)); inner.scale.setScalar(WINDOW * 0.72 * (0.4 + 0.6 * open)); wheel.rotation.y = 0.5 * open + t * 1.6; inner.rotation.z = -0.9 * open - t * 2.4; ring.scale.setScalar(ringAt(t) / 41); ink(rose, fade); ink(wheel, fade * 0.6); ink(inner, fade * 0.6); ink(ring, 0.42 * (1 - (t - 0.12) / 0.4)); return fade > 0; } }; }
  const [star, ring, spray] = [put(s.star, -14), put(s.ring, 18), put(s.spray, 8)]; g.rotation.order = 'YZX'; const turn = Math.random() * 6.283; star.rotation.x = turn; ring.rotation.x = spray.rotation.x = turn * 2.3;
  return { g, drop, draw(t) { g.visible = t >= 0; const hit = fast(t, 0.07), out = fast(t, 0.13), late = Math.max(0, t - 0.1);
    /* In at once, out a breath later, and the splinters fly on while they thin away. */ star.scale.setScalar(FINE * (0.3 + 0.9 * hit)); ink(star, 1 - (t - 0.08) / 0.14); spray.scale.set(FINE * (0.05 + 0.95 * out), FINE * (0.5 + 0.5 * out), FINE * (0.5 + 0.5 * out)); spray.position.x = 8 + late * 60; ink(spray, 1 - (t - 0.13) / 0.3); ring.scale.setScalar(FINE * (0.25 + 0.75 * fast(t - 0.03, 0.2) + late * 0.9)); ring.position.x = 18 + late * 24; ink(ring, 1 - (t - 0.16) / 0.32); return t < 0.5; } };
}
