import * as T from 'three';
/** Movements made in Blender (`tools/anim`), and how they are played. Each frame holds how every bone of the body is turned against the one it hangs on, where the pelvis is, and how far the sword is out of its scabbard. No graphics in here, like `body.ts`, which lays these over what the fight asks for: the aim, the feet, the cloth. */
export const LIMBS = ['pelvis', 'spine', 'chest', 'head', 'upper.L', 'upper.R', 'fore.L', 'fore.R', 'hand.L', 'hand.R', 'thigh.L', 'thigh.R', 'shin.L', 'shin.R', 'foot.L', 'foot.R'] as const;
/** Numbers to a frame: the pelvis (3), the sword (1), then four for each bone. */
export const ROW = 4 + LIMBS.length * 4, FPS = 60;
/** `strike`, `rec` and `tail` are the frames where the blow lands, where she comes out of it, and where what follows it begins: that part plays only if she is left to finish it. */
export interface Act { frames: number; strike: number; rec: number; tail: number; /** Slow movements are kept only every so many frames. */ every?: number; data: Int16Array; /** How far her right shoulder is drawn in, from the chest (3 for each frame), when she shoots. */ wing?: Int16Array; /** Arthur's sword in both his hands, from his chest: where it is (3) and how it is turned (4), for each frame. */ hilt?: Int16Array }
const numbers = (t: string) => { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new Int16Array(b.buffer); };
export const unpack = (o: { frames: number; strike: number; rec: number; tail: number; every?: number; data: string; hilt?: string; wing?: string }): Act => { const { data, hilt, wing, ...rest } = o; return { ...rest, data: numbers(data), ...(wing ? { wing: numbers(wing) } : {}), ...(hilt ? { hilt: numbers(hilt) } : {}) }; };
/** How things lie in her hands and at her hip, in the space of the hand and of the pelvis. The sword's own space has its blade along Y and its edge along X. The rig in Blender uses the same (`tools/anim/bones.ts`). */
const at = (x: number, y: number, z: number, q: T.Quaternion) => new T.Matrix4().compose(new T.Vector3(x, y, z), q, new T.Vector3(1, 1, 1)), about = (a: number) => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), a);
export const GRIP = at(0.2, -6.6, -1.3, about(-Math.PI * 0.68)), /* The grip is raked: her fist sits on it turned up and in by this much, so that hand and forearm run on in one line behind the bow. */ RAKE = [0.24, 0.16] as const, BOW = at(0.2, -6.6, 1.3, about(-Math.PI / 2 - RAKE[0]).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), RAKE[1]))).multiply(new T.Matrix4().makeTranslation(-20, 0, 1.5));
/** Where the arrow is nocked on the string in her right hand, from the wrist: between the first finger and the second, in the hook of three fingers (`HOOK` in `tools/anim/lilith_bow.py`). */ export const HOOK = new T.Vector3(1.5, -7.6, -1.5);
const worn = (at: [number, number, number], along: [number, number, number], wide: [number, number, number]) => { const y = new T.Vector3(...along).normalize(), x = new T.Vector3(...wide); x.addScaledVector(y, -y.dot(x)).normalize(); return new T.Matrix4().makeBasis(x, y, new T.Vector3().crossVectors(x, y)).setPosition(...at); };
/** Where the model itself wears her sword, measured from it (`tools/lilith/pack.py` takes the hilt off the sheath): behind her hip, where her arm went through it. */
export const MODEL = worn([0.21, 15.23, 13.35], [-0.242, -0.938, -0.247], [0.732, -0.344, 0.588]);
/** Where she wears it, from her pelvis: high on the right as Roman soldiers did, the hilt leaning forward over the front of her hip, where the hand finds it, and the sheath going back along the outside of her thigh. */
export const SHEATH = worn([10.3, 12.5, 8.8], [-0.508, -0.819, 0.2], [0.81, -0.52, -0.255]);

const A = new T.Quaternion(), B = new T.Quaternion(), S = 32767, I = new T.Quaternion();
/** One act being played. When it begins anew before the last one ended, the difference is carried over and dies away, so nothing jumps. */
export class Player {
  pos = new T.Vector3(); /** How far the sword is out. */ out = 0; q = LIMBS.map(() => new T.Quaternion()); /** How much of the body it has, 0 to 1, and how much of the legs. */ w = 0; legs = 0; frame = 0; act: Act | null = null; /** Arthur's sword, from his chest. */ hilt = new T.Vector3(); /** Her right shoulder, drawn in. */ wing = new T.Vector3(); lies = new T.Quaternion();
  private off = LIMBS.map(() => new T.Quaternion()); private slip = new T.Vector3(); private left = 0; private offHilt = new T.Quaternion(); private slipHilt = new T.Vector3();
  /** Begin at frame `from`, out of however the body is lying now. */
  start(act: Act, from = 0) { const on = this.act && this.w > 0.02, was = this.q.map(o => o.clone()), at = this.pos.clone(), held = this.hilt.clone(), lay = this.lies.clone(); this.act = act; this.frame = from; this.left = 0; this.read(); if (on) { this.q.forEach((o, i) => this.off[i]!.copy(was[i]!).multiply(A.copy(o).invert())); this.slip.copy(at).sub(this.pos); this.offHilt.copy(lay).multiply(A.copy(this.lies).invert()); this.slipHilt.copy(held).sub(this.hilt); this.left = 1; } }
  /** The act as it is at a frame, with nothing carried over: for what goes round and round, a stride or a breath. */
  set(act: Act, frame: number) { this.act = act; this.frame = frame; this.left = 0; this.read(); return this; }
  /** Go part of the way over to how another one lies. */
  mix(o: Player, k: number) { if (k > 0) { this.q.forEach((q, i) => q.slerp(o.q[i]!, k)); this.pos.lerp(o.pos, k); this.out += (o.out - this.out) * k; } return this; }
  step(dt: number) { this.left = Math.max(0, this.left - dt / 0.13); this.read(); if (this.left > 0) { const k = this.left * this.left * (3 - 2 * this.left); this.q.forEach((o, i) => o.premultiply(A.copy(I).slerp(this.off[i]!, k))); this.pos.addScaledVector(this.slip, k); this.lies.premultiply(A.copy(I).slerp(this.offHilt, k)); this.hilt.addScaledVector(this.slipHilt, k); } }
  private read() {
    const a = this.act; if (!a) return; const f = Math.max(0, Math.min(a.frames - 1, this.frame / (a.every ?? 1))), i = Math.min(a.frames - 2, Math.floor(f)), h = f - i, d = a.data, p = i * ROW, n = p + ROW, mix = (k: number) => d[p + k]! + (d[n + k]! - d[p + k]!) * h;
    this.pos.set(mix(0), mix(1), mix(2)).divideScalar(256); this.out = mix(3) / S; if (a.wing) { const s = a.wing, at = (k: number) => (s[i * 3 + k]! + (s[i * 3 + 3 + k]! - s[i * 3 + k]!) * h) / 256; this.wing.set(at(0), at(1), at(2)); } else this.wing.set(0, 0, 0); this.q.forEach((o, j) => { const k = 4 + j * 4; A.set(d[p + k]!, d[p + k + 1]!, d[p + k + 2]!, d[p + k + 3]!).normalize(); B.set(d[n + k]!, d[n + k + 1]!, d[n + k + 2]!, d[n + k + 3]!).normalize(); o.copy(A.slerp(B, h)); });
    const s = a.hilt; if (s) { const p = i * 7, n = p + 7, at = (k: number) => (s[p + k]! + (s[n + k]! - s[p + k]!) * h) / 256; this.hilt.set(at(0), at(1), at(2)); A.set(s[p + 3]!, s[p + 4]!, s[p + 5]!, s[p + 6]!).normalize(); B.set(s[n + 3]!, s[n + 4]!, s[n + 5]!, s[n + 6]!).normalize(); this.lies.copy(A.slerp(B, h)); }
  }
}
