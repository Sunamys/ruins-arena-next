import * as T from 'three';
import type { Air } from './skirt.ts';
/** What hangs loose on Lilith, who wears no skirt: the long end of her belt down her left thigh, and the two pouches at her left hip. Each is a chain of knots with weight, hung from her hips and pushed by her legs. As her hips turn they fly out from the belt by themselves, as Arthur's tunic does: no turn is added for it (the owner's rule for all clothes, 31 December 2026). */
export interface Chain { /** The knots as she stands straight, from the belt down. */ at: [number, number, number][]; /** How stiffly it keeps its own form (0 to 1 for each small step). */ firm: number; /** How far a turn flings it out. */ flung: number; /** How near it may come to the middle of a thigh, a shin and her body. */ off: [thigh: number, shin: number, body: number] }
export const HANGS: Chain[] = [
  { at: [[9.35, 65.5, -4.4], [9.4, 60.8, -4.3], [9.45, 56.2, -4.3], [9.45, 51.6, -4.4], [9.4, 47, -4.7], [9.2, 42.2, -4.8]], firm: 0.004, flung: 1, off: [8.6, 7.4, 8.4] },
  { at: [[4, 65, -10.4], [4, 56, -10.9]], firm: 0.035, flung: 0.7, off: [5.3, 5, 6] },
  { at: [[-3.6, 65, -10.4], [-3.6, 56, -10.9]], firm: 0.035, flung: 0.7, off: [5.3, 5, 6] },
];
interface Rod { a: T.Vector3; b: T.Vector3 }
const G = 760, FEELS = 3, LIES = 0.9, FLING = { from: 2.5, most: 10, out: 10 }, A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), D = new T.Vector3(), Q = new T.Quaternion(), R = new T.Quaternion();
/** Pushes `p` out of a rod to `r` from its middle. */
function clear(p: T.Vector3, o: Rod, r: number, side: T.Vector3) {
  A.copy(o.b).sub(o.a); const t = Math.max(0, Math.min(1, B.copy(p).sub(o.a).dot(A) / (A.lengthSq() || 1))); A.multiplyScalar(t).add(o.a); B.copy(p).sub(A); const l = B.length(); if (l >= r) return false; /* Deep inside, it comes out on the side it hangs on and not through the leg. */ if (l < r * 0.5) B.addScaledVector(side, r * 0.5); p.copy(A).addScaledVector(B.normalize(), r); return true;
}
export class Straps {
  /** Every knot, in the space of the figure. */ readonly at = HANGS.map(h => h.at.map(p => new T.Vector3(...p))); private was = this.at.map(c => c.map(p => p.clone())); private v = this.at.map(c => c.map(() => new T.Vector3())); private goal = this.at.map(c => c.map(p => p.clone())); private from = this.at.map(c => c.map(p => p.clone())); private old: Rod[] = []; private now: Rod[] = []; private hung = false; private belted = 0; private whirl = 0; private readonly turn = new T.Quaternion();
  private readonly long = HANGS.map(h => h.at.map((p, i) => i ? Math.hypot(p[0] - h.at[i - 1]![0], p[1] - h.at[i - 1]![1], p[2] - h.at[i - 1]![2]) : 0));
  drop() { this.hung = false; }
  /** `pelvis` is where her hips are, `hip` how high they are as she stands straight; `rods` are both sides of her body, both thighs and both shins; `tip` is how far she is turned over (a handstand is pi). */
  step(dt: number, w: Air, pelvis: T.Matrix4, hip: number, rods: Rod[], tip = 0) {
    this.turn.setFromRotationMatrix(pelvis); HANGS.forEach((h, c) => h.at.forEach((p, i) => this.goal[c]![i]!.set(p[0], p[1] - hip, p[2]).applyMatrix4(pelvis)));
    const e = pelvis.elements, way = Math.atan2(e[2]!, e[0]!); if (!this.old.length) { this.old = rods.map(o => ({ a: o.a.clone(), b: o.b.clone() })); this.now = rods.map(o => ({ a: o.a.clone(), b: o.b.clone() })); }
    if (!this.hung) { this.hung = true; this.whirl = 0; this.belted = way; this.at.forEach((c, k) => c.forEach((p, i) => { p.copy(this.goal[k]![i]!); this.from[k]![i]!.copy(p); this.v[k]![i]!.set(0, 0, 0); })); rods.forEach((o, i) => { this.old[i]!.a.copy(o.a); this.old[i]!.b.copy(o.b); }); }
    const d = way - this.belted, spun = dt > 0 ? (w.turned + Math.atan2(Math.sin(d), Math.cos(d))) / dt : 0; this.belted = way; this.whirl += (spun - this.whirl) * (1 - Math.exp(-dt * (Math.abs(spun) > Math.abs(this.whirl) ? 40 : 5)));
    const total = Math.min(dt, 0.06), n = Math.max(1, Math.min(10, Math.ceil(total * 180))), h = total / n, cy = Math.cos(w.turned / n), sy = Math.sin(w.turned / n), gx = Math.sin(tip) * G, gy = -Math.cos(tip) * G, ax = w.wx - w.vx, ay = -Math.max(-300, Math.min(300, w.vy)), az = w.wz - w.vz, rush = Math.hypot(ax, az), fast = Math.max(0, Math.min(FLING.most, Math.abs(this.whirl) * (w.stirs ?? 1)) - FLING.from), fling = fast * fast * FLING.out;
    for (let s = 1; s <= n; s++) { const t = s / n; rods.forEach((o, i) => { this.now[i]!.a.lerpVectors(this.old[i]!.a, o.a, t); this.now[i]!.b.lerpVectors(this.old[i]!.b, o.b, t); });
      HANGS.forEach((H, c) => { const P = this.at[c]!, W = this.was[c]!, V = this.v[c]!, L = this.long[c]!, F = this.from[c]!, Z = this.goal[c]!, K = P.length; P[0]!.lerpVectors(F[0]!, Z[0]!, t);
        for (let i = 1; i < K; i++) { const p = P[i]!, v = V[i]!, x = p.x, a = v.x; /* She turns beneath it. */ p.x = x * cy + p.z * sy; p.z = p.z * cy - x * sy; v.x = a * cy + v.z * sy; v.z = v.z * cy - a * sy;
          const drag = Math.min(0.5, (c ? 1.6 : 2.4) * h), wave = Math.sin(w.time * (3 + rush * 0.02) - i * 0.8 + c * 2) * (6 + rush * 0.12); v.x += (ax * 0.55 + wave - v.x) * drag + gx * h; v.y += (ay * 0.55 - v.y) * drag + gy * h; v.z += (az * 0.55 + wave * 0.7 - v.z) * drag; if (fling > 0) { const l = Math.hypot(p.x, p.z) || 1, f = fling * H.flung * (0.4 + 0.6 * i / (K - 1)) * h; v.x += p.x / l * f; v.z += p.z / l * f; v.y += f * 0.3; }
          W[i]!.copy(p); p.addScaledVector(v, h); }
        for (let k = 0; k < 4; k++) { for (let i = 1; i < K; i++) { const p = P[i]!, q = P[i - 1]!; C.copy(p).sub(q); const l = C.length() || 0.001, f = (l - L[i]!) / l; if (i === 1) p.addScaledVector(C, -f); else { p.addScaledVector(C, -f / 2); q.addScaledVector(C, f / 2); } }
          if (!k) for (let i = 1; i < K; i++) { const p = P[i]!; C.lerpVectors(F[i]!, Z[i]!, t).sub(p); p.addScaledVector(C, H.firm); }
          D.set(c ? 0 : 1, 0, c ? -1 : 0).applyQuaternion(this.turn); for (let i = 1; i < K; i++) { const p = P[i]!, w0 = W[i]!; C.copy(p); let hit = false; for (let r = 0; r < 6; r++) if (clear(p, this.now[r]!, H.off[r < 2 ? 2 : r < 4 ? 0 : 1], D)) hit = true; if (hit) { /* Pushed, it is not thrown, and leather rubs. */ C.subVectors(p, C); w0.addScaledVector(C, 0.85); w0.lerp(p, 0.06); }
            if (w.ground && p.y < LIES) { p.y = LIES; w0.y = LIES; w0.x += (p.x - w0.x) * 0.5; w0.z += (p.z - w0.z) * 0.5; } } }
        for (let i = 1; i < K; i++) V[i]!.subVectors(P[i]!, W[i]!).divideScalar(h || 1).clampLength(0, 900); }); }
    this.from.forEach((c, k) => c.forEach((p, i) => p.copy(this.goal[k]![i]!))); rods.forEach((o, i) => { this.old[i]!.a.copy(o.a); this.old[i]!.b.copy(o.b); }); if (this.at.some(c => !Number.isFinite(c[c.length - 1]!.x))) this.hung = false;
  }
  /** One bone for each link: it stands at the upper knot and turns the shortest way from how the link hung to how it hangs. */
  pose(bones: T.Bone[]) { let n = 0; HANGS.forEach((H, c) => { const P = this.at[c]!; for (let i = 0; i < P.length - 1; i++) { const b = bones[n++]!; A.set(H.at[i + 1]![0] - H.at[i]![0], H.at[i + 1]![1] - H.at[i]![1], H.at[i + 1]![2] - H.at[i]![2]).normalize().applyQuaternion(this.turn); B.subVectors(P[i + 1]!, P[i]!).normalize(); R.setFromUnitVectors(A, B).multiply(Q.copy(this.turn)); b.matrix.compose(P[i]!, R, ONE); b.matrixWorldNeedsUpdate = true; } }); }
}
const ONE = new T.Vector3(1, 1, 1);
/** Where the bones of all links stand as she stands straight. */ export const LINKS = HANGS.flatMap(h => h.at.slice(0, -1));
