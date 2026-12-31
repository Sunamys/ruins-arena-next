import * as T from 'three';
import type { Cls, Stone, Unit } from './sim';
import { wet } from './wet';

/** What Excalibur does to what it strikes. The owner's rule: his sword must look like a sword really hitting whatever it hits, as large as the place it touches and no larger. So everything he can strike is made of something, and the steel answers to that. Anything new he can hit needs its `Stuff` here; the two lists below do not compile without it. */
export type Stuff = 'cloth' | 'mail' | 'ivory' | 'glass' | 'stone' | 'turf' | 'oak';
export const WEARS: Record<Cls, Stuff> = { orc: 'mail', elf: 'ivory', human: 'cloth' };
export const ROCK: Record<Stone['kind'], Stuff> = { sarsen: 'stone', lintel: 'stone', blue: 'stone', fallen: 'stone', basalt: 'stone' };

const HOT = '#ffe08a', FIRE = '#f5820f', EMBER = '#c43a12', BLOOD = '#b3141c', DARK = '#5c0a12';
/** `open`: the cut it leaves, middle and edge. `sparks`: how many the edge strikes. `bits`: what comes off it, how many and in which colors, how large, and how much they tumble. `blood`: drops. */
const MADE: Record<Stuff, { open: [string, string] | null; sparks: number; bits: [n: number, colors: string[], size: number, long: number]; blood: number }> = {
  cloth: { open: ['#e0303a', DARK], sparks: 0, bits: [5, ['#efe2c4', '#a3272b'], 1.7, 1.5], blood: 9 },
  mail: { open: [HOT, FIRE], sparks: 8, bits: [6, ['#aeb6c0', '#5d6672'], 1.1, 1.3], blood: 3 },
  ivory: { open: ['#fff3d2', BLOOD], sparks: 5, bits: [7, ['#f1e4c2', '#d8b765'], 1.6, 1.5], blood: 5 },
  glass: { open: null, sparks: 5, bits: [12, ['#2f62c8', '#c63a32', '#e9b23c', '#2f9a74', '#fdf6dc'], 2.3, 1.7], blood: 0 },
  /** The Green Knight: half tree, half plate. Moss, bark and a few sparks, and sap in place of blood. */ oak: { open: ['#d9f08a', '#3f6b2a'], sparks: 5, bits: [9, ['#5d7a35', '#6b4a2c', '#a3b34e'], 1.7, 1.8], blood: 0 },
  stone: { open: null, sparks: 14, bits: [8, ['#a9a394', '#77736e', '#d9d0b8'], 2.4, 1.2], blood: 0 },
  turf: { open: null, sparks: 0, bits: [12, ['#6f9a3c', '#5b4630', '#9db44a', '#7a6242', '#4d7a3a'], 1, 3.2], blood: 0 },
};
/** One brush touch: a kite with its point ahead. `w` is half its width; `on` is whoever it stays on. */
interface Touch { p: T.Vector3; v: T.Vector3; d: T.Vector3; long: number; w: number; t: number; life: number; fall: number; spin: number; axis: T.Vector3; mid: T.Color; rim: T.Color; on: Unit | null; cut: boolean }
const N = 420, V = () => new T.Vector3(), any = Math.random, ball = () => V().set(any() - 0.5, any() - 0.5, any() - 0.5).normalize();

export class Steel {
  readonly mesh: T.Mesh; private all: Touch[] = []; private at: T.BufferAttribute; private ink: T.BufferAttribute; private a = V(); private b = V(); private c = V();
  constructor() {
    const g = new T.BufferGeometry(), ix: number[] = []; for (let i = 0; i < N; i++) { const k = i * 5; ix.push(k, k + 1, k + 4, k + 1, k + 3, k + 4, k + 3, k + 2, k + 4, k + 2, k, k + 4); }
    g.setIndex(ix); g.setAttribute('position', this.at = new T.BufferAttribute(new Float32Array(N * 15), 3)); g.setAttribute('color', this.ink = new T.BufferAttribute(new Float32Array(N * 15), 3)); g.setDrawRange(0, 0); this.at.setUsage(T.DynamicDrawUsage); this.ink.setUsage(T.DynamicDrawUsage);
    this.mesh = new T.Mesh(g, wet({ vertexColors: true, side: T.DoubleSide, fog: false }, 0.4)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  private add(p: T.Vector3, v: T.Vector3, long: number, w: number, life: number, mid: string, rim: string, o: Partial<Touch> = {}) { if (this.all.length >= N) this.all.shift(); this.all.push({ p: p.clone(), v, d: v.lengthSq() > 1 ? v.clone().normalize() : ball(), long, w, t: 0, life, fall: 0, spin: 0, axis: ball(), mid: new T.Color(mid), rim: new T.Color(rim), on: null, cut: false, ...o }); }
  /** The edge bites at `p`. `way` is where the blade is going, `out` points away from the surface, `n` is about 1 for a quick cut and 1.5 for a charged one. `on` carries the cut along with whoever took it. `air`: only the wind of it, so no steel meets anything. */
  hit(stuff: Stuff, p: T.Vector3, way: T.Vector3, out: T.Vector3, n: number, on: Unit | null = null, air = false) {
    const M = MADE[stuff], along = way.clone().addScaledVector(out, -way.dot(out)); if (along.lengthSq() < 1e-4) along.set(-out.z, 0.2, out.x); along.normalize(); const rel = on ? p.clone().sub(V().set(on.x, on.z, on.y)) : p, back = out.clone().multiplyScalar(0.7);
    const throwOff = (k: number, wide: number) => along.clone().multiplyScalar(0.9).add(back).addScaledVector(ball(), wide).normalize().multiplyScalar(k * (0.4 + any() * 0.8));
    if (M.open) { const [mid, rim] = air ? ['#e0303a', DARK] : M.open, long = (air ? 16 : 18) * n; this.add(rel, V(), long, (air ? 0.8 : 1.1) * n, stuff === 'mail' && !air ? 0.2 : 0.34, mid, rim, { d: along.clone(), on, cut: true }); if (!air) this.add(rel.clone().addScaledVector(out, 0.6), V(), long * 1.15, 0.7 * n, 0.09, '#ffffff', HOT, { d: along.clone(), on, cut: true }); }
    /* Glass and stone: short cracks run out from where the edge met it. */ if (stuff === 'glass') { const side = out.clone().cross(along).normalize(), turn = any() * 6; for (let i = 0; i < 7; i++) { const a = turn + i * 0.9 + any() * 0.5, d = along.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)), l = (6 + any() * 7) * n; this.add(rel.clone().addScaledVector(d, l / 2), V(), l, 0.55 * n, 0.3, '#ffffff', '#dfe9f2', { d, on, cut: true }); } }
    if (!air) for (let i = 0; i < M.sparks * n; i++) this.add(p, throwOff(260, 0.75), 6 + any() * 8, 0.7 + any() * 0.5, 0.16 + any() * 0.22, HOT, i % 3 ? FIRE : EMBER, { fall: 420 });
    if (!air) for (let i = 0; i < M.bits[0] * n; i++) { const c = M.bits[1][i % M.bits[1].length]!, z = M.bits[2] * (0.6 + any() * 0.7); this.add(p, throwOff(stuff === 'turf' ? 95 : 150, 1), z * 2 * M.bits[3], z, 0.35 + any() * 0.35, c, c, { fall: 620, spin: 9 + any() * 16, d: ball() }); }
    for (let i = 0; i < M.blood * n * (air ? 0.6 : 1); i++) this.add(p, throwOff(135, 0.7), 2.4 + any() * 3, 0.6 + any() * 0.6, 0.3 + any() * 0.25, '#d0242b', DARK, { fall: 640 });
  }
  /** The edge drags across something hard, from one point to the next: a pale scratch that is soon gone, and a spark or two. */
  scrape(from: T.Vector3, to: T.Vector3, out: T.Vector3) { const d = to.clone().sub(from), l = d.length(); if (l < 0.5 || l > 70) return; d.divideScalar(l); this.add(from.clone().add(to).multiplyScalar(0.5), V(), l * 1.3, 1, 0.8, '#fffdf4', '#efe6d0', { d, cut: true }); for (let i = 0; i < 2 + l / 6; i++) this.add(from.clone().lerp(to, any()), d.clone().multiplyScalar(170 * (0.4 + any())).addScaledVector(out, 60 + any() * 60).addScaledVector(ball(), 50), 5 + any() * 6, 0.7, 0.14 + any() * 0.18, HOT, FIRE, { fall: 420 }); }
  clear() { this.all = []; this.mesh.geometry.setDrawRange(0, 0); }
  step(dt: number, eye: T.Vector3) {
    const { a, b, c } = this; let k = 0; this.all = this.all.filter(q => (q.t += dt) < q.life && (!q.on || q.on.alive || q.t < 0.1));
    for (const q of this.all) {
      if (!q.cut) { q.v.y -= q.fall * dt; q.v.multiplyScalar(Math.exp(-1.6 * dt)); q.p.addScaledVector(q.v, dt); if (q.spin) q.d.applyAxisAngle(q.axis, q.spin * dt); else if (q.v.lengthSq() > 1) q.d.copy(q.v).normalize(); if (q.p.y < 0.4) { q.p.y = 0.4; q.v.set(0, 0, 0); q.spin = 0; q.t += dt * 3; } }
      const f = q.t / q.life, w = q.w * (q.cut ? 1 - f ** 2.2 : 1 - f ** 3), grow = q.cut ? Math.min(1, 0.35 + q.t / 0.05) : q.spin ? 1 : 1 - 0.6 * f; c.copy(q.p); if (q.on) c.add(a.set(q.on.x, q.on.z, q.on.y)); a.copy(eye).sub(c).normalize(); if (q.cut) c.addScaledVector(a, 3); /* Bits tumble and show their thin side; the rest always face the eye. */ b.crossVectors(q.d, q.spin ? q.axis : a); if (b.lengthSq() < 1e-4) b.set(0, 1, 0); b.normalize().multiplyScalar(w); a.copy(q.d).multiplyScalar(q.long * grow / 2);
      const o = k * 5, put = (i: number, x: number, y: number, z: number, h: T.Color) => { this.at.setXYZ(o + i, x, y, z); this.ink.setXYZ(o + i, h.r, h.g, h.b); }; put(0, c.x - a.x, c.y - a.y, c.z - a.z, q.rim); put(1, c.x + b.x, c.y + b.y, c.z + b.z, q.rim); put(2, c.x - b.x, c.y - b.y, c.z - b.z, q.rim); put(3, c.x + a.x, c.y + a.y, c.z + a.z, q.cut ? q.rim : q.mid); put(4, c.x, c.y, c.z, q.mid); k++; }
    this.mesh.geometry.setDrawRange(0, k * 12); this.at.needsUpdate = this.ink.needsUpdate = true;
  }
}

/** Where the blade (from `h` to `t`) is nearest to an upright line at (x, z) from `lo` to `hi`: how near, and the two points. */
export function nearest(h: T.Vector3, t: T.Vector3, x: number, z: number, lo: number, hi: number) { let d = Infinity; const on = V(), body = V(), q = V(); for (let i = 0; i <= 12; i++) { q.lerpVectors(h, t, 0.16 + 0.84 * i / 12); const y = Math.max(lo, Math.min(hi, q.y)), e = Math.hypot(q.x - x, q.y - y, q.z - z); if (e < d) { d = e; on.copy(q); body.set(x, y, z); } } return { d, on, body }; }
/** Where the blade goes into a stone, and which way its surface faces there. Null when it does not, or when even the hilt is inside. */
export function bites(s: Stone, h: T.Vector3, t: T.Vector3): { p: T.Vector3; out: T.Vector3 } | null {
  const c = Math.cos(s.a), n = Math.sin(s.a), deep = (q: T.Vector3) => { const x = q.x - s.x, y = q.z - s.y, u = x * c + y * n, v = y * c - x * n; return { u, v, gap: [s.w / 2 - Math.abs(u), s.d / 2 - Math.abs(v), s.top - q.y, q.y - s.lo] }; }, inside = (q: T.Vector3) => Math.min(...deep(q).gap) > 0;
  if (Math.abs(t.x - s.x) + Math.abs(t.z - s.y) > s.w + s.d + 80 || inside(h)) return null; let far = -1; for (let i = 1; i <= 10; i++) if (inside(V().lerpVectors(h, t, i / 10))) { far = i / 10; break; } if (far < 0) return null;
  let a = far - 0.1, b = far; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (inside(V().lerpVectors(h, t, m))) b = m; else a = m; } const p = V().lerpVectors(h, t, b), { u, v, gap } = deep(p), k = gap.indexOf(Math.min(...gap)), su = Math.sign(u) || 1, sv = Math.sign(v) || 1; const out = k === 0 ? V().set(c * su, 0, n * su) : k === 1 ? V().set(-n * sv, 0, c * sv) : V().set(0, k === 2 ? 1 : -1, 0); return { p: p.addScaledVector(out, 1.2), out };
}
