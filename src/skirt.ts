import * as T from 'three';
/** Real cloth for a skirt: the lower half of Arthur's tunic. Like the cloak (`src/cloth.ts`) it is a net of knots with weight, tied by threads, but it goes all the way round him: it hangs from his belt, and his thighs and shins push it from within, so that no leg goes through it. No graphics in here: every knot is a bone, and the painted tunic hangs on them. For the skirt of anyone else, lay a net like `TUNIC` and give it to `Skirt`. */
export const ROUND = 16, RINGS = 6, LOOPS = ROUND * RINGS;
/** Where the knots are as he stands straight, ring by ring from the belt down, ten times x, y and z. Laid by `tools/arthur/pack.py`. */
const TUNIC = [-82,540,-16,-74,540,-49,-54,540,-81,-20,540,-99,20,540,-100,55,540,-83,79,540,-53,81,540,-16,79,540,16,68,540,45,53,540,79,21,540,107,-20,540,101,-55,540,83,-74,540,50,-81,540,16,-81,474,-16,-70,474,-46,-54,474,-81,-21,474,-107,22,474,-109,61,474,-91,83,474,-55,80,474,-16,72,474,14,64,474,43,56,474,84,22,474,112,-21,474,106,-55,474,83,-69,474,46,-78,474,15,-102,408,-20,-84,408,-56,-59,408,-88,-25,408,-126,25,408,-126,71,408,-106,97,408,-65,92,408,-18,85,408,17,61,408,41,62,408,93,23,408,115,-22,408,110,-56,408,84,-77,408,52,-93,408,18,-136,342,-27,-109,342,-73,-77,342,-115,-31,342,-155,28,342,-140,80,342,-120,112,342,-75,103,342,-21,91,342,18,71,342,48,67,342,100,24,342,120,-24,342,123,-61,342,91,-94,342,63,-116,342,23,-148,276,-29,-126,276,-84,-89,276,-134,-35,276,-176,31,276,-153,88,276,-131,118,276,-79,103,276,-20,93,276,19,76,276,51,70,276,105,25,276,127,-27,276,138,-69,276,104,-99,276,66,-125,276,25,-118,210,-23,-129,210,-86,-91,210,-136,-34,210,-171,32,210,-159,91,210,-136,115,210,-77,104,210,-21,98,210,20,91,210,61,72,210,108,26,210,131,-29,210,145,-74,210,111,-91,210,61,-113,210,22];
/** The places round each ring (ring times `ROUND`, and place) after which the tunic is open, down its slit. */
export const OPEN = [41,56,57,71,72,73,74,80,81,82,87,88,89,90];
/** How far the folds round each knot lie inside the net, ten times. */
const FOLD = [19,5,10,13,12,15,15,14,11,10,11,12,11,6,6,17,45,38,16,17,11,19,30,32,50,50,5,5,8,14,41,50,14,15,15,17,9,23,34,50,50,18,0,10,10,12,25,25,12,16,16,10,9,3,2,11,9,0,0,6,7,22,35,38,0,9,8,14,15,2,12,18,0,0,0,6,6,24,32,36,0,0,0,12,6,0,23,23,0,0,0,6,5,10,9,6];
/** How much of that is made room for: little at the hips, where the tunic is gathered. */ const DEPTH = FOLD.map((v, i) => Math.min(v / 10, [0, 0.3, 0.8, 2, 2.5, 2][(i / ROUND) | 0]!));
export const LAID = Float64Array.from(TUNIC, v => v / 10);
/** Something in the skirt: from `a` to `b`, `r` thick, and how it is turned, so that the front of the skirt stays before a thigh even when that is level. */
export interface Leg { a: T.Vector3; b: T.Vector3; r: number; turn: T.Quaternion }
/** What it feels, seen from its wearer (x ahead, y up, z to the right). */
export interface Air { /** How far they have turned since the last step. */ turned: number; vx: number; vy: number; vz: number; wx: number; wz: number; time: number }
const G = 760, /** How far the wool stays off the leg. */ OFF = 1, /** How much of its wearer's own speed the cloth feels: it is belted to them. */ FEELS = 0.55;
export class Skirt {
  at = new Float64Array(LOOPS * 3); v = new Float64Array(LOOPS * 3);
  private was = new Float64Array(LOOPS * 3); private from = new Float64Array(LOOPS * 3); private goal = new Float64Array(LOOPS * 3); private ties: [i: number, j: number, long: number, give: number][] = []; private reach = new Float64Array(LOOPS); private axes = new Float64Array(LOOPS * 9); private patches: number[][] = []; private ways: [ring: number, x: number, z: number, fold: number, free: number][] = []; /** Each leg now: where it begins, along it, how far it is lifted, how thick, and its own ahead and right. */ private geo = new Float64Array(56); private hung = false; private old: Leg[] = []; private now: Leg[] = [];
  /** How near each knot is to each leg when he stands: his own cut may lie closer than `OFF`. */ private room: Float64Array[] = []; private gaps: number[][] = [];
  constructor() {
    const p = LAID, open = new Set(OPEN), far = (i: number, j: number) => Math.hypot(p[i * 3]! - p[j * 3]!, p[i * 3 + 1]! - p[j * 3 + 1]!, p[i * 3 + 2]! - p[j * 3 + 2]!), tie = (i: number, j: number, give: number) => this.ties.push([i, j, far(i, j), give]);
    for (let r = 1; r < RINGS; r++) for (let c = 0; c < ROUND; c++) { const i = r * ROUND + c, n = r * ROUND + (c + 1) % ROUND; tie(i - ROUND, i, 0); this.reach[i] = this.reach[i - ROUND]! + far(i - ROUND, i) * 1.03; this.patches.push([i - ROUND, i]); if (open.has(i)) continue; this.patches.push([i, n]); if (!open.has(i - ROUND)) this.patches.push([i - ROUND, i, n - ROUND, n]); tie(i, n, 0.004); tie(i - ROUND, n, 0.02); tie(n - ROUND, i, 0.02); if (r > 1) tie(i - 2 * ROUND, i, 0.004); }
    for (let i = 0; i < LOOPS; i++) this.frame(p, i, this.axes, i * 9);
    for (const q of [...Array.from({ length: LOOPS }, (_, i) => [i]), ...this.patches]) { let x = 0, z = 0, f = 0, free = 0; for (const i of q) { x += LAID[i * 3]!; z += LAID[i * 3 + 2]!; f += DEPTH[i]! / q.length; if (i >= ROUND) free++; } const l = Math.hypot(x, z); this.ways.push([(q[0]! / ROUND) | 0, x / l, z / l, f, free]); }
  }
  /** The cloth's own directions at a knot: round, out and down. */
  private frame(p: Float64Array, i: number, out: Float64Array, o: number) {
    const c = i % ROUND, r = (i - c) / ROUND, l = (r * ROUND + (c + ROUND - 1) % ROUND) * 3, m = (r * ROUND + (c + 1) % ROUND) * 3, u = (r ? i - ROUND : i) * 3, d = (r < RINGS - 1 ? i + ROUND : i) * 3; A.set(p[m]! - p[l]!, p[m + 1]! - p[l + 1]!, p[m + 2]! - p[l + 2]!); B.set(p[d]! - p[u]!, p[d + 1]! - p[u + 1]!, p[d + 2]! - p[u + 2]!); C.crossVectors(A, B); if (C.lengthSq() < 0.01) return false; C.normalize(); A.normalize(); B.crossVectors(A, C); A.toArray(out, o); C.toArray(out, o + 3); B.toArray(out, o + 6); return true;
  }
  /** Begin anew, hanging straight. */ drop() { this.hung = false; }
  /** `pelvis` is where his belt is, `legs` both thighs and both shins. */
  step(dt: number, w: Air, pelvis: T.Matrix4, belt: number, legs: Leg[]) {
    const p = this.at, v = this.v, { was, from, goal } = this;
    for (let i = 0; i < LOOPS; i++) A.set(LAID[i * 3]!, LAID[i * 3 + 1]! - belt, LAID[i * 3 + 2]!).applyMatrix4(pelvis).toArray(goal, i * 3);
    if (!this.hung) { this.hung = true; p.set(goal); from.set(goal); v.fill(0); const copy = () => legs.map(l => ({ a: l.a.clone(), b: l.b.clone(), r: l.r, turn: l.turn.clone() })); this.old = copy(); this.now = copy(); if (!this.room.length) { const sides = legs.map((_, j) => (j % 2 ? 5.8 : -5.8)); this.room = legs.map((l, j) => Float64Array.from({ length: LOOPS }, (_, i) => Math.min(l.r + OFF + DEPTH[i]!, Math.hypot(LAID[i * 3]!, LAID[i * 3 + 2]! - sides[j]!) - 0.2))); this.gaps = this.patches.map(q => { let x = 0, z = 0, f = 0; for (const i of q) { x += LAID[i * 3]! / q.length; z += LAID[i * 3 + 2]! / q.length; f += DEPTH[i]! / q.length; } return legs.map((l, j) => Math.min(l.r + OFF + f, Math.hypot(x, z - sides[j]!) - 0.5)); }); } }
    const total = Math.min(dt, 0.06), n = Math.max(1, Math.min(10, Math.ceil(total * 175))), h = total / n, hh = h * h, cy = Math.cos(w.turned / n), sy = Math.sin(w.turned / n), ax = w.wx - w.vx * FEELS, ay = -Math.max(-300, Math.min(300, w.vy)) * FEELS, az = w.wz - w.vz * FEELS, rush = Math.hypot(ax, az);
    for (let s = 1; s <= n; s++) { const now = s / n; legs.forEach((l, j) => { const O = this.old[j]!, N = this.now[j]!; N.a.lerpVectors(O.a, l.a, now); N.b.lerpVectors(O.b, l.b, now); N.turn.slerpQuaternions(O.turn, l.turn, now); N.r = l.r; const g = this.geo, q = j * 14, m = M.makeRotationFromQuaternion(N.turn).elements; N.a.toArray(g, q); g[q + 3] = N.b.x - N.a.x; g[q + 4] = N.b.y - N.a.y; g[q + 5] = N.b.z - N.a.z; g[q + 6] = 1 - m[5]!; g[q + 7] = N.r; for (let k = 0; k < 3; k++) { g[q + 8 + k] = m[k]!; g[q + 11 + k] = m[8 + k]!; } });
      for (let i = 0; i < LOOPS; i++) { const o = i * 3, r = (i / ROUND) | 0; if (!r) { for (let k = 0; k < 3; k++) { p[o + k] = from[o + k]! + (goal[o + k]! - from[o + k]!) * now; } continue; }
        const x = p[o]!, z = p[o + 2]!, a = v[o]!, c = v[o + 2]!; p[o] = x * cy + z * sy; p[o + 2] = z * cy - x * sy; v[o] = a * cy + c * sy; v[o + 2] = c * cy - a * sy;
        const drag = Math.min(0.5, 3.2 * h), wave = Math.sin(w.time * (3 + rush * 0.02) + (i % ROUND) * 0.9 - r * 0.7) * rush * 0.12; v[o]! += (ax + wave - v[o]!) * drag; v[o + 1]! += (ay - v[o + 1]!) * drag - G * h; v[o + 2]! += (az + wave * 0.5 - v[o + 2]!) * drag; was[o] = p[o]!; was[o + 1] = p[o + 1]!; was[o + 2] = p[o + 2]!; const fast = Math.hypot(v[o]!, v[o + 1]!, v[o + 2]!), k = (fast > 1200 ? 1200 / fast : 1) * h; p[o]! += v[o]! * k; p[o + 1]! += v[o + 1]! * k; p[o + 2]! += v[o + 2]! * k; }
      for (let turn = 0; turn < 2; turn++) {
        for (const [i, j, long, give] of this.ties) { const a = i * 3, b = j * 3, wi = i < ROUND ? 0 : 1, dx = p[b]! - p[a]!, dy = p[b + 1]! - p[a + 1]!, dz = p[b + 2]! - p[a + 2]!, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001, f = (l - long) / (l * (wi + 1 + give / hh)); if (wi) { p[a]! += dx * f; p[a + 1]! += dy * f; p[a + 2]! += dz * f; } p[b]! -= dx * f; p[b + 1]! -= dy * f; p[b + 2]! -= dz * f; }
        for (let i = ROUND; i < LOOPS; i++) { const o = i * 3, r = (i / ROUND) | 0, f = r === 1 ? 0.3 : 0.012; /* Thick wool keeps something of its cut. */ for (let k = 0; k < 3; k++) p[o + k]! += (from[o + k]! + (goal[o + k]! - from[o + k]!) * now - p[o + k]!) * f; this.touch(i); }
        if (turn) this.between();
        /* However a leg pulls, it is no longer than it was cut. */ for (let i = 2 * ROUND; i < LOOPS; i++) { const o = i * 3, t = (i % ROUND) * 3, most = this.reach[i]!, x = p[o]! - p[t]!, y = p[o + 1]! - p[t + 1]!, z = p[o + 2]! - p[t + 2]!, l = Math.hypot(x, y, z); if (l > most) { const f = most / l; p[o] = p[t]! + x * f; p[o + 1] = p[t + 1]! + y * f; p[o + 2] = p[t + 2]! + z * f; } } }
      for (let i = ROUND; i < LOOPS; i++) this.touch(i);
      for (let o = ROUND * 3; o < LOOPS * 3; o++) v[o] = (p[o]! - was[o]!) / h;
      /* Threads rub on each other, so a tremble dies out at once. */ for (const [i, j] of this.ties) { if (i < ROUND) continue; const a = i * 3, b = j * 3; for (let k = 0; k < 3; k++) { const x = (v[b + k]! - v[a + k]!) * 0.12; v[a + k]! += x; v[b + k]! -= x; } } }
    this.behind(); from.set(goal); legs.forEach((l, j) => { const O = this.old[j]!; O.a.copy(l.a); O.b.copy(l.b); O.turn.copy(l.turn); }); if (!Number.isFinite(p[LOOPS * 3 - 1]! + p[LOOPS * 3 - 20]!)) this.hung = false;
  }
  /** Where a point must go so that both legs are inside the skirt, on the side of them where that part of it belongs. `P` is moved; true if it was. */
  private out(way: [ring: number, x: number, z: number, fold: number, free: number], knot: number, patch: number, most = 9) {
    let hit = false; const g = this.geo, rx = way[1], rz = way[2], ease = EASE[way[0]]!, x = P.x, y = P.y, z = P.z; let px = x, py = y, pz = z;
    for (let j = 0; j < 4; j++) { const q = j * 14, t0 = knot >= 0 ? this.room[j]![knot]! : this.gaps[patch]![j]!, r = t0 + (g[q + 7]! + OFF + way[3] - t0) * Math.min(1, g[q + 6]! * 8) * ease; if (r <= 0) continue;
      const ax = g[q + 3]!, ay = g[q + 4]!, az = g[q + 5]!, l = ax * ax + ay * ay + az * az || 1, wx = px - g[q]!, wy = py - g[q + 1]!, wz = pz - g[q + 2]!, k = Math.max(0, Math.min(1, (wx * ax + wy * ay + wz * az) / l)), bx = wx - ax * k, by = wy - ay * k, bz = wz - az * k, dd = bx * bx + by * by + bz * bz; if (dd > 1600) continue;
      const dx = rx * g[q + 8]! + rz * g[q + 11]!, dy = rx * g[q + 9]! + rz * g[q + 12]!, dz = rx * g[q + 10]! + rz * g[q + 13]!, own = bx * dx + by * dy + bz * dz; /* Outside, on its own side: the usual case. */ if (dd >= r * r && own > 0) continue;
      const d = Math.sqrt(dd), side = d > 0.01 ? Math.max(0, Math.min(1, (own / d + 0.2) / 0.6)) : 0; D.set(dx, dy, dz); if (side > 0) { const f = side / d, e = 1 - side; D.set(dx * e + bx * f, dy * e + by * f, dz * e + bz * f).normalize(); }
      const L = this.now[j]!, t = beyond(P.set(px, py, pz), D, L.a, L.b, r); if (t > 0 && t < 40) { const m = Math.min(t, most); px += D.x * m; py += D.y * m; pz += D.z * m; hit = true; } }
    P.set(px, py, pz); return hit;
  }
  private touch(i: number) {
    const p = this.at, o = i * 3; P.set(p[o]!, p[o + 1]!, p[o + 2]!); if (!this.out(this.ways[i]!, i, -1)) return;
    for (let k = 0; k < 3; k++) { const to = P.getComponent(k); /* Pushed, it is not thrown. */ this.was[o + k]! += (to - p[o + k]!) * 0.9; p[o + k] = to; this.was[o + k]! += (to - this.was[o + k]!) * 0.15; }
  }
  /** The cloth between the knots, which would otherwise slide apart round a knee and let it through: the middle of every thread and of every patch pushes the knots that hold it. */
  private between() {
    const p = this.at, was = this.was; for (let at = 0; at < this.patches.length; at++) { const q = this.patches[at]!, n = q.length, way = this.ways[LOOPS + at]!; let x = 0, y = 0, z = 0; for (let e = 0; e < n; e++) { const o = q[e]! * 3; x += p[o]!; y += p[o + 1]!; z += p[o + 2]!; } x /= n; y /= n; z /= n; P.set(x, y, z); if (!this.out(way, -1, at, 2)) continue;
      const f = Math.min(1.5, n / way[4]); x = (P.x - x) * f; y = (P.y - y) * f; z = (P.z - z) * f; for (let e = 0; e < n; e++) { const i = q[e]!, o = i * 3; if (i < ROUND) continue; p[o]! += x; p[o + 1]! += y; p[o + 2]! += z; was[o]! += x * 0.95; was[o + 1]! += y * 0.95; was[o + 2]! += z * 0.95; } }
  }
  /** How far back the skirt reaches, for the cloak that lies over it: the smallest x in cells of 4 units, across (z from -32) and up (y from 8). 99 where there is none. */ readonly back = new Float64Array(16 * 13).fill(99);
  private behind() { const p = this.at, g = this.back; g.fill(99); for (let i = ROUND; i < LOOPS; i++) { const c = i % ROUND, n = i - c + (c + 1) % ROUND, set = (x: number, y: number, z: number) => { const a = Math.floor((z + 32) / 4), b = Math.floor((y - 8) / 4); if (a < 0 || a > 15 || b < 0 || b > 12) return; const k = b * 16 + a; if (x < g[k]!) g[k] = x; }; for (const f of [0, 0.33, 0.67]) for (const h of [0, 0.33, 0.67]) { const of = (k: number) => (1 - h) * ((1 - f) * p[i * 3 + k]! + f * p[n * 3 + k]!) + h * ((1 - f) * p[(i - ROUND) * 3 + k]! + f * p[(n - ROUND) * 3 + k]!); set(of(0), of(1), of(2)); } } }
  /** Where it is drawn: a tremble of a few millimeters is left out, anything larger goes straight through. */ private seen = new Float64Array(LOOPS * 3);
  /** Turn the bones of the skirt with the cloth. */
  pose(bones: T.Bone[]) { const p = this.seen, q = this.at; for (let o = 0; o < LOOPS * 3; o += 3) { const f = Math.min(1, 0.12 + Math.hypot(q[o]! - p[o]!, q[o + 1]! - p[o + 1]!, q[o + 2]! - p[o + 2]!) * 0.9); for (let k = 0; k < 3; k++) p[o + k]! += (q[o + k]! - p[o + k]!) * f; } const R = this.axes; for (let i = 0; i < LOOPS; i++) { const turned = this.frame(p, i, F, 0), m = bones[i]!.matrix.elements, o = i * 9; if (turned) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m[c * 4 + r] = F[r]! * R[o + c]! + F[3 + r]! * R[o + 3 + c]! + F[6 + r]! * R[o + 6 + c]!; m[12] = p[i * 3]!; m[13] = p[i * 3 + 1]!; m[14] = p[i * 3 + 2]!; bones[i]!.matrixWorldNeedsUpdate = true; } }
}
/** How much of the full room each ring makes for a lifted leg. */ const EASE = [0.2, 0.35, 0.8, 1, 1, 1];
const M = new T.Matrix4(), A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), D = new T.Vector3(), P = new T.Vector3(), E = new T.Vector3(), F = new Float64Array(9);
/** How far from `p` along `d` one comes out of the far side of a rod, or 0 if that way does not lead through it. */
function beyond(p: T.Vector3, d: T.Vector3, a: T.Vector3, b: T.Vector3, r: number) {
  A.subVectors(b, a); B.subVectors(p, a); const aa = A.lengthSq(), ad = A.dot(d), ap = A.dot(B), k = aa - ad * ad, m = aa * B.dot(d) - ap * ad, c = aa * B.lengthSq() - ap * ap - r * r * aa; let best = 0;
  if (k > 1e-6) { const q = m * m - k * c; if (q < 0) return 0; const t = (-m + Math.sqrt(q)) / k, y = ap + t * ad; if (y >= 0 && y <= aa) return Math.max(0, t); }
  for (const s of [a, b]) { E.subVectors(p, s); const m2 = E.dot(d), q = m2 * m2 - E.lengthSq() + r * r; if (q > 0) best = Math.max(best, -m2 + Math.sqrt(q)); } return best;
}
