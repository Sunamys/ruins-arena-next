import * as T from 'three';
import type { Motes } from './motes';
import { wet } from './wet';

/** The Live Coal, Mary's 1, as one sees it (the owner's choice, 31 December 2026). In Isaiah 6:2-7 the seraphim, "the burning ones", stand above the throne with six wings each: two over the face, two over the feet, two to fly with. One of them takes a coal from the altar with tongs and touches the prophet's lips with it. So a figure of nothing but wings and fire opens over her, hands her the coal and burns away. No wheels, eyes or rings: those belong to Final Dawn. */
type P = { at: T.Vector3; side: T.Vector3; t: number; seed: number };
const ROOT = [1, 0.84, 0.42], MID = [1, 0.46, 0.08], TIP = [0.74, 0.1, 0.05], RIM = [0.62, 0.08, 0.06], mix = (a: readonly number[], b: readonly number[], k: number) => a.map((v, i) => v + (b[i]! - v) * k), ease = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
export const FIRE = ['#ffd76a', '#ff9a2e', '#f2561d', '#c4261a'].map(c => new T.Color(c)), BLOODY = ['#ff9a6a', '#ee4a22', '#c01f1f', '#7c1020'].map(c => new T.Color(c));

/** One wing: rows of feathers that are flames, laid out from the root in the plane she faces across (Y up, Z to her right). `a` is which way the first and the last one points, `long` how long they are, `arm` where the bone of the wing ends. */
interface Wing { a: [number, number]; long: [number, number]; arm: [number, number]; root: [number, number]; x: number; n: number }
const FLY: Wing = { a: [1.02, -0.98], long: [92, 40], arm: [40, 30], root: [5, 4], x: -3, n: 10 }, FACE: Wing = { a: [1.3, 2.2], long: [70, 40], arm: [19, 20], root: [9, 2], x: 5, n: 6 }, FEET: Wing = { a: [-1.02, -2.05], long: [72, 38], arm: [20, -15], root: [9, -4], x: 4, n: 6 };
class Plumes {
  readonly m: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>; private p: P[] = [];
  constructor(w: Wing, d: 1 | -1, ink: T.MeshBasicMaterial) {
    const col: number[] = [], ix: number[] = []; for (const [row, k, back] of [[0, 1, 0], [1, 0.66, 1.3], [2, 0.38, 2.4]] as const) { const n = Math.max(4, w.n - row); for (let i = 0; i < n; i++) {
      const q = i / (n - 1), a = w.a[0] + (w.a[1] - w.a[0]) * q, l = (w.long[0] + (w.long[1] - w.long[0]) * q ** 1.2) * k * (0.92 + 0.16 * Math.abs(Math.sin(i * 2.3))), z0 = w.root[0] + (w.arm[0] - w.root[0]) * (1 - q), y0 = w.root[1] + (w.arm[1] - w.root[1]) * (1 - q), b = this.p.length, seed = i * 1.7 + row * 2.9;
      for (let j = 0; j <= 7; j++) { const t = j / 7, bend = a - 0.3 * t * Math.sign(w.a[1] - w.a[0]) * -1, wide = (l * 0.075 + 1.2) * Math.sin(Math.PI * (0.14 + 0.86 * t) ** 0.8), c = t < 0.45 ? mix(ROOT, MID, t / 0.45) : mix(MID, TIP, (t - 0.45) / 0.55), side = new T.Vector3(0, Math.cos(bend), -Math.sin(bend) * d); for (const e of [-1, 0, 1]) { const at = new T.Vector3(w.x + back * Math.sign(w.x) + (w.x < 0 ? -26 * t * t * k : 15 * Math.sin(t * 2.6) * k), y0 + Math.sin(bend) * l * t, (z0 + Math.cos(bend) * l * t) * d).addScaledVector(side, wide * e); this.p.push({ at, side, t, seed }); const hot = e ? mix(c, RIM, 0.55) : mix(c, ROOT, 0.5 * (1 - t)); col.push(hot[0]!, hot[1]!, hot[2]!, (e ? 0.8 : 1) * (1 - 0.7 * t ** 3)); } }
      for (let j = 0; j < 7; j++) for (const e of [0, 1]) { const o = b + j * 3 + e; ix.push(o, o + 3, o + 1, o + 1, o + 3, o + 4); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p.flatMap(q => q.at.toArray()), 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 4)); g.setIndex(ix); this.m = new T.Mesh(g, ink); this.m.frustumCulled = false; }
  /** The feathers lick like flames, most at their ends. */
  lick(time: number) { const a = this.m.geometry.attributes.position as T.BufferAttribute; this.p.forEach((q, i) => { const s = Math.sin(time * 9 - q.t * 5 + q.seed) * q.t * q.t * 5; a.setXYZ(i, q.at.x, q.at.y + q.side.y * s + Math.abs(s) * 0.4, q.at.z + q.side.z * s); }); a.needsUpdate = true; }
}
/** The heat where a face would be, which one never sees: only light between the wings. */
function heart() { const p: number[] = [0, 0, 0], c: number[] = [1, 0.97, 0.78, 1], ix: number[] = [], N = 20; for (const [k, ink, a] of [[0.45, ROOT, 0.85], [1, MID, 0]] as const) for (let i = 0; i < N; i++) { const q = i / N * Math.PI * 2; p.push(0, Math.sin(q) * 17 * k * (Math.sin(q) > 0 ? 1.15 : 1), Math.cos(q) * 9 * k); c.push(...ink, a); } for (let i = 0; i < N; i++) { const n = (i + 1) % N; ix.push(0, 1 + i, 1 + n, 1 + i, 1 + N + i, 1 + n, 1 + n, 1 + N + i, 1 + N + n); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.setIndex(ix); return g; }

export class Seraph {
  readonly g = new T.Group(); private wings: { p: Plumes; d: number; kind: number }[] = []; private ink = wet({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false }, 0.8); private core: T.Mesh; private time = Math.random() * 9;
  /** Whether it is still seen, whether she has thrown, and how far it has burnt away. */ live = false; loose = false; gone = 0;
  constructor() { for (const [kind, w] of [FLY, FEET, FACE].entries()) for (const d of [-1, 1] as const) { const p = new Plumes(w, d, this.ink); p.m.renderOrder = 3 + kind; this.wings.push({ p, d, kind }); this.g.add(p.m); } this.core = new T.Mesh(heart(), this.ink); this.core.renderOrder = 4; this.core.position.set(1, 13, 0); this.g.add(this.core); this.g.rotation.order = 'YXZ'; this.g.visible = false; }
  /** `at` is the middle of its shoulders, `q` how far she is into the cast (1 once she has thrown), `a` how strongly it is painted. */
  draw(at: T.Vector3, way: number, q: number, a: number, size: number, foe: boolean, dt: number, motes: Motes | null) {
    this.time += dt; const open = ease(q / 0.42), rise = ease(this.gone) * 34, beat = this.loose ? Math.sin(Math.min(1, this.gone * 1.7) * Math.PI) : 0; this.g.visible = this.gone < 1; if (!this.g.visible) { this.live = false; return; }
    this.g.position.copy(at); this.g.position.y += rise - 16 * (1 - open); this.g.rotation.y = -way; this.g.scale.setScalar(size * (0.35 + 0.65 * open)); this.ink.opacity = a * open * (1 - ease((this.gone - 0.25) / 0.75)); this.ink.color.set(foe ? '#ff8f8a' : '#ffffff');
    for (const { p, d, kind } of this.wings) { p.lick(this.time); /* The two it flies with beat once as the coal leaves; the other four stay where they are, over the face and the feet, and only breathe. */ const sway = Math.sin(this.time * 3.1 + kind) * 0.035; p.m.rotation.set(kind ? d * (sway * 0.6 + (1 - open) * 0.5) : -d * (0.95 * (1 - open) + 0.5 * beat - 0.12 * open * Math.sin(q * 3) + sway), kind ? 0 : -d * 0.22, 0); }
    if (motes) for (let n = dt * 85 * open * (this.gone > 0 ? 1.3 : 1); n > 0; n--) if (Math.random() < n) { const s = (Math.random() * 2 - 1) * 78 * size, up = (Math.random() * 90 - 45 + Math.abs(s) * 0.25) * size, c = foe ? BLOODY : FIRE; motes.add(Math.random() < 0.65 ? 'flick' : 'leaf', at.x - Math.sin(way) * s, at.y + rise + up, at.z + Math.cos(way) * s, { v: [0, 26 + Math.random() * 60, 0], fall: -30, drag: 0.8, sway: 7, size: 1.6 + Math.random() * 2.6, life: 0.45 + Math.random() * 0.6, ink: c[Math.floor(Math.random() ** 1.3 * 4)]! }); }
  }
}

/** The coal itself: a dark crust, and the fire in its cracks. */
export class Coal {
  readonly m: T.Mesh; /** Where it was drawn last, so that its fire lies along all of its way. */ last: T.Vector3 | null = null; private static shape: T.BufferGeometry | null = null; private static ink: T.MeshBasicMaterial | null = null;
  constructor() { this.m = new T.Mesh(Coal.shape ??= Coal.hew(), Coal.ink ??= wet({ vertexColors: true, fog: false }, 0.12)); this.m.visible = false; }
  private static hew() { const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position as T.BufferAttribute, col: number[] = [], v = new T.Vector3(), n = (a: number, b: number, c: number) => Math.sin(a * 3.1 + 1) + Math.sin(b * 4.3 + 2.2) + Math.sin(c * 3.7 + 0.6) + 0.7 * Math.sin((a + b - c) * 6.1); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = n(v.x, v.y, v.z), crack = Math.max(0, 1 - Math.abs(k) / 0.75), r = 1 + 0.09 * k - 0.08 * crack, c = crack > 0.05 ? mix([0.9, 0.16, 0.03], [1, 0.62, 0.12], crack) : [0.36, 0.06, 0.05]; col.push(c[0]!, c[1]!, c[2]!); p.setXYZ(i, v.x * r, v.y * r * 0.86, v.z * r * 1.12); } g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return g; }
}
/** Fire thrown out as the coal bursts, up from the ground or off whoever it struck. */
export function burstOf(motes: Motes, x: number, up: number, y: number, foe: boolean) { const c = foe ? BLOODY : FIRE; for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283, e = Math.random() * 1.3, s = 70 + Math.random() * 210, spark = i % 3 === 0; motes.add(spark ? 'ray' : i % 3 === 1 ? 'flick' : 'leaf', x, up + 3, y, { v: [Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + 30, Math.sin(a) * Math.cos(e) * s], drag: 3, fall: spark ? 160 : 40, sway: spark ? 0 : 6, size: spark ? 5 + Math.random() * 6 : 2.2 + Math.random() * 3.4, ...(spark ? { long: 4 } : {}), life: 0.35 + Math.random() * 0.65, ink: c[Math.floor(Math.random() * 4)]! }); } }
