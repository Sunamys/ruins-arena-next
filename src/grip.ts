import * as T from 'three';
/** How a sword is held in two hands. No graphics in here. The sword leads: its turn is kept as one whole turn, never as separate angles, so it always goes the short way round. The hands close on the hilt, the wrists bend no further than wrists do, and where an arm would be too short the hilt comes to it. */
export const LINE = new T.Vector3(Math.sin(0.36), Math.cos(0.36), 0);
const UP = new T.Vector3(0, 1, 0), RIGHT = new T.Vector3(0, 0, 1), e = new T.Vector3(), qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion();
/** The sword's turn from where its point goes: `yaw` to his left, `up` from upright rest, `edge` about the blade. */
export const turnOf = (out: T.Quaternion, yaw: number, up: number, edge: number) => out.setFromAxisAngle(UP, yaw).multiply(qa.setFromAxisAngle(RIGHT, up)).multiply(qa.setFromAxisAngle(LINE, edge));
const log = (q: T.Quaternion, out: T.Vector3) => { const s = q.w < 0 ? -1 : 1, l = Math.hypot(q.x, q.y, q.z); return out.set(q.x, q.y, q.z).multiplyScalar(l < 1e-6 ? 2 * s : s * 2 * Math.atan2(l, q.w * s) / l); };
const exp = (v: T.Vector3, out: T.Quaternion) => { const a = v.length(); return a < 1e-7 ? out.identity() : out.setFromAxisAngle(e.copy(v).divideScalar(a), a); };
const la = new T.Vector3(), lb = new T.Vector3();
/** One smooth turn through all the given ones: where it is `h` of the way from number `i` to the next. */
export function through(qs: T.Quaternion[], i: number, h: number, out: T.Quaternion) {
  const inner = (k: number, o: T.Quaternion) => { const q = qs[k]!; if (k === 0 || k === qs.length - 1) return o.copy(q); qa.copy(q).invert(); log(qb.copy(qa).multiply(qs[k + 1]!), la); log(qb.copy(qa).multiply(qs[k - 1]!), lb); return exp(la.add(lb).multiplyScalar(-0.25), qb), o.copy(q).multiply(qb); };
  const s0 = inner(i, new T.Quaternion()), s1 = inner(i + 1, new T.Quaternion()); return out.copy(qs[i]!).slerp(qs[i + 1]!, h).slerp(s0.slerp(s1, h), 2 * h * (1 - h));
}
/** A weight on a spring, for a turn: `q` follows `to`, and `v` is how fast it is turning. */
export function swingTo(q: T.Quaternion, v: T.Vector3, to: T.Quaternion, w: number, z: number, dt: number) { const x = log(qb.copy(q).multiply(qc.copy(to).invert()), la), f = 1 + 2 * dt * z * w, h = dt * w * w, d = 1 / (f + dt * h); lb.copy(x); x.multiplyScalar(f).addScaledVector(v, dt).multiplyScalar(d); v.addScaledVector(lb, -h).multiplyScalar(d); q.copy(exp(x, qb)).multiply(to).normalize(); }
/** Brings the hilt (`at`, by the right hand) to where both arms reach it. `rod` is from the right hand to the left on the hilt, `two` how much the left one holds. */
export function within(at: T.Vector3, right: T.Vector3, left: T.Vector3, rod: T.Vector3, two: number, far: number, near: number) { for (let n = 0; n < 10; n++) { let l = la.subVectors(at, right).length() || 1; const c = Math.max(near, Math.min(far, l)); at.addScaledVector(la, c / l - 1); if (two > 0) { l = la.copy(at).add(rod).sub(left).length() || 1; const k = Math.max(near, Math.min(far, l)); at.addScaledVector(la, (k / l - 1) * two); } } }
const f0 = new T.Vector3();
/** Which way an elbow points for a hand in the direction `n` from the shoulder, seen from the chest. It hangs down and out with the hand in front, goes back when the hand is down, and out in front when it is overhead. It turns smoothly over everywhere a hand can go: the one place where it could flip is straight behind the shoulder. */
export const elbow = (n: T.Vector3, d: number, out: T.Vector3) => out.set(-0.25, -0.85, 0.5 * d).applyQuaternion(qa.setFromUnitVectors(f0.set(0.9, -0.4, -0.15 * d).normalize(), n));
const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), m = new T.Matrix4();
/** How a fist closes on a hilt that runs along `line`, at the end of a forearm that points along `arm`. Bones of hands have the fingers along -Y and the hole of the fist along X. `last` is how it lay before. */
export function fist(line: T.Vector3, arm: T.Vector3, last: T.Vector3, most: number, out: T.Quaternion) {
  X.copy(line); Y.copy(arm).negate().addScaledVector(X, arm.dot(X)); if (last.lengthSq() > 0) Y.addScaledVector(last, 0.12); Y.addScaledVector(X, -Y.dot(X)); if (Y.lengthSq() < 1e-5) Y.set(0, 0, 1).addScaledVector(X, -X.z); Y.normalize(); last.copy(Y); Z.crossVectors(X, Y); out.setFromRotationMatrix(m.makeBasis(X, Y, Z));
  const a = Math.acos(Math.max(-1, Math.min(1, -Y.dot(arm)))); if (a > most) out.premultiply(qb.setFromUnitVectors(Z.copy(Y).negate(), la.copy(arm)).slerp(qc.identity(), most / a)); return out;
}
