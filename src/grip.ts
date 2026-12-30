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

/** An arm that closes its fist on a round staff without a joint past what a body can do (the owner's rule; the limits are a little inside `REAL` in `tools/joints.ts`). A staff may lie in the hand turned any way, and an elbow may swing round the line from shoulder to hand: of all those ways it looks for the most comfortable one, keeps to it as the staff moves, and goes over to a better one smoothly. What is still too much comes off the hand, and the staff leans in the fist by as much. All of it is seen from the chest. */
const D = Math.PI / 180, MOST = { twist: 86, thumb: 26, little: 40, flex: 70 }; /** How far an elbow folds. */ export const FOLD = 145 * D;
/** The nearest a wrist comes to its shoulder. */ export const nearest = (a: number, b: number) => Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(FOLD));
const n0 = new T.Vector3(), jo = new T.Vector3(), wr = new T.Vector3(), Fx = new T.Vector3(), Fy = new T.Vector3(), Fz = new T.Vector3(), Hz = new T.Vector3(), o = new T.Vector3(), c = new T.Vector3(), c2 = new T.Vector3(), tE = new T.Vector3(), tY = new T.Vector3(), bE = new T.Vector3(), bY = new T.Vector3(), nat = new T.Vector3(), pe = new T.Vector3(), py = new T.Vector3(), R1 = new T.Quaternion(), R2 = new T.Quaternion(), M4 = new T.Matrix4();
const across = (v: T.Vector3, n: T.Vector3) => { v.addScaledVector(n, -v.dot(n)); if (v.lengthSq() < 1e-6) { v.set(n.y, -n.x, 0.01).addScaledVector(n, -(n.y * n.y - n.x * n.x + 0.01 * n.z)); } return v.normalize(); }, over = (v: number, most: number) => Math.max(0, v - most), lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export class Clasp {
  /** Where the elbow and the back of the hand point, and where they are going. */ private e = new T.Vector3(); private y = new T.Vector3(); private te = new T.Vector3(); private ty = new T.Vector3(); private n = 0; private fresh = true;
  /** The outcome: the turns of upper arm, forearm (against the chest) and hand (against the forearm), and the wrist. `gave` is how far the staff leans in the fist, in degrees. */ up = new T.Quaternion(); fore = new T.Quaternion(); hand = new T.Quaternion(); wrist = new T.Vector3(); gave = 0;
  private tw = 0; private side = 0; private flex = 0;
  private d: number; private a: number; private b: number; private hole: T.Vector3; /** Right is 1 and left is -1; how long upper arm and forearm are; the middle of the fist from the wrist. */ constructor(d: number, a: number, b: number, hole: T.Vector3) { this.d = d; this.a = a; this.b = b; this.hole = hole; }
  /** Forget how it lay: the arm did something else in between. */ let() { this.fresh = true; }
  private lay(s: T.Vector3, g: T.Vector3, line: T.Vector3, e: T.Vector3, y: T.Vector3) {
    Hz.crossVectors(line, y); wr.copy(g).addScaledVector(line, -this.hole.x).addScaledVector(y, -this.hole.y).addScaledVector(Hz, -this.hole.z); this.reach(s, e);
    // The forearm's line as the hand has it (its thumb side is x, its palm z), then the twist about it.
    const x = Fy.dot(line), u = Fy.dot(y), z = Fy.dot(Hz); this.side = Math.atan2(x, u); this.flex = Math.asin(lim(z, -1, 1)); this.tw = Math.atan2(Fx.dot(Hz) - Fz.dot(line), Fx.dot(line) + Fz.dot(Hz));
  }
  /** Where the elbow and the forearm come to lie with the wrist at `wr`. */
  private reach(s: T.Vector3, e: T.Vector3) { const { a, b } = this; n0.subVectors(wr, s); const l = n0.length() || 1, d = lim(l, nearest(a, b), a + b - 0.12); n0.divideScalar(l); this.off = Math.abs(l - d); pe.copy(e); across(pe, n0); const along = (a * a + d * d - b * b) / (2 * d), out = Math.sqrt(Math.max(0, a * a - along * along)); jo.copy(s).addScaledVector(n0, along).addScaledVector(pe, out); wr.copy(s).addScaledVector(n0, d); Fz.crossVectors(pe, n0).normalize(); Fy.subVectors(jo, wr).normalize(); Fx.crossVectors(Fy, Fz); }
  private off = 0;
  private cost(s: T.Vector3, g: T.Vector3, line: T.Vector3, e: T.Vector3, y: T.Vector3) { this.lay(s, g, line, e, y); const t = Math.abs(this.tw) / D, si = this.side / D, f = Math.abs(this.flex) / D;
    const ex = jo.x - s.x, ey = jo.y - s.y, ez = (jo.z - s.z) * this.d; return 3 * (over(t, MOST.twist - 6) + over(si, MOST.thumb - 3) + over(-si, MOST.little - 3) + over(f, MOST.flex - 6)) + 0.0016 * t * t + 0.004 * (si * si + 0.7 * f * f) + 8 * this.off + 9 * (1 - pe.dot(nat)) + 3 * over(-ez, 1) + 2 * over(ey, 6) + 1.5 * over(-ex, 13); }
  private turned(out: T.Vector3, v: T.Vector3, n: T.Vector3, a: number) { const co = Math.cos(a), si = Math.sin(a); c2.crossVectors(n, v); return out.copy(v).multiplyScalar(co).addScaledVector(c2, si); }
  /** `s` the shoulder, `g` where on the staff, `line` along it toward the thumb, `rest` where the elbow would rather point. */
  hold(s: T.Vector3, g: T.Vector3, line: T.Vector3, rest: T.Vector3, dt: number) {
    n0.subVectors(g, s).normalize(); const n = o.copy(n0).clone(), was = this.fresh; nat.copy(rest); across(nat, n); if (was) { this.te.copy(nat); this.ty.copy(n).negate(); }
    across(this.te, n); across(this.ty, line); tE.copy(this.te); tY.copy(this.ty); let best = this.cost(s, g, line, tE, tY);
    // First a look round everywhere, now and then; then a closer look about the best one.
    if (was || this.n++ % 4 === 0) { let low = best - (was ? 0 : 5), found = false; for (let i = 0; i < 16; i++) { this.turned(pe, this.te, n, i * Math.PI / 8); const e1 = c.copy(pe).clone(); for (let j = 0; j < 16; j++) { this.turned(py, this.ty, line, j * Math.PI / 8); const w = this.cost(s, g, line, e1, py); if (w < low) { low = w; bE.copy(e1); bY.copy(py); found = true; } } } if (found) { tE.copy(bE); tY.copy(bY); best = low; } }
    for (let h = 12 * D; h > 0.6 * D; h /= 2) for (let k = 0; k < 4; k++) { const a = k < 2 ? (k ? h : -h) : 0, r = k < 2 ? 0 : k === 2 ? h : -h; this.turned(bE, tE, n, a); this.turned(bY, tY, line, r); const w = this.cost(s, g, line, bE, bY); if (w < best) { best = w; tE.copy(bE); tY.copy(bY); k = -1; } }
    this.te.copy(tE); this.ty.copy(tY); if (was) { this.e.copy(tE); this.y.copy(tY); this.fresh = false; }
    // The arm itself follows on a spring, always turning about the staff and about the line to the hand.
    const k = 1 - Math.exp(-20 * dt), toward = (v: T.Vector3, to: T.Vector3, n: T.Vector3) => { across(v, n); const a = Math.atan2(c.crossVectors(v, to).dot(n), v.dot(to)); this.turned(pe, v, n, a * k); v.copy(pe); }; toward(this.e, this.te, n); toward(this.y, this.ty, line);
    this.lay(s, g, line, this.e, this.y); let tw = this.tw, si = this.side, f = this.flex;
    for (let i = 0; i < 4; i++) { tw = lim(this.tw, -MOST.twist * D, MOST.twist * D); si = lim(this.side, -MOST.little * D, MOST.thumb * D); f = lim(this.flex, -MOST.flex * D, MOST.flex * D); /* The hand from its three angles. */
      o.set(Math.sin(si) * Math.cos(f), Math.cos(si) * Math.cos(f), Math.sin(f)); this.hand.setFromAxisAngle(UP, tw).multiply(R1.setFromUnitVectors(o, UP)); R2.setFromRotationMatrix(M4.makeBasis(Fx, Fy, Fz)); R1.copy(R2).multiply(this.hand); if (i === 3) break; wr.copy(this.hole).applyQuaternion(R1).negate().add(g); this.reach(s, this.e);
      // How the hand would lie now if the staff did not lean.
      const x = Fy.dot(line); Hz.crossVectors(line, this.y); this.side = Math.atan2(x, Fy.dot(this.y)); this.flex = Math.asin(lim(Fy.dot(Hz), -1, 1)); this.tw = Math.atan2(Fx.dot(Hz) - Fz.dot(line), Fx.dot(line) + Fz.dot(Hz)); }
    this.gave = Math.acos(lim(o.set(1, 0, 0).applyQuaternion(R1).dot(line), -1, 1)) / D; Fy.copy(s).sub(jo).normalize(); o.crossVectors(Fy, Fz); this.up.setFromRotationMatrix(M4.makeBasis(o, Fy, Fz)); this.fore.copy(this.up).invert().multiply(R2); this.wrist.copy(wr); return this; }
}
