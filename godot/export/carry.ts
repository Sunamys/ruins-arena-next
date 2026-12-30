// Carries Arthur, a target, one stone and the painted plain out of the game and into Godot. Run by carry.cjs, which writes what this makes to godot/game/art.
// Nothing is drawn or posed anew here: the real rules (`src/sim.ts`) are played with made-up keys, the real body (`src/body.ts`) answers them, and every step of it is written down as a clip.
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { Motion, bystander, drawn } from '../../src/body';
import { unroll } from '../../src/head';
import { buildFigure, hew, type Figure } from '../../src/world';
import { M, paintGround, rock, sky, zenith } from '../../src/art';
import { H, Match, STONES, W, idle, type Cls, type Input, type Unit } from '../../src/sim';

const DT = 1 / 60, TAU = Math.PI * 2, A = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), M4 = new T.Matrix4(), R = new T.Matrix4();
/** Every clip of a stride is a second long, so that they can be mixed and stay in step. `far` is how much ground one covers, in meters. */
const notes: Record<string, { long: number; far?: number; starts?: number }> = {};
const heel = { ...STONES.find(s => s.kind === 'sarsen' && s.lo === 0 && Math.abs(s.x - W / 2) < 5 && s.y < H / 2 - 1100)! }, at = STONES.indexOf(STONES.find(s => s.x === heel.x && s.y === heel.y)!); /* Only this stone leaves its mark on the ground. */ STONES.splice(0, STONES.length, heel); const ground = paintGround();

class Take {
  names: T.Bone[] = []; clips: T.AnimationClip[] = [];
  constructor(readonly f: Figure, readonly cls: Cls) { f.root.traverse(o => { if (o instanceof T.Bone) this.names.push(o); }); const b = f.bones, call = (o: T.Object3D | undefined, n: string) => { if (o) o.name = n; }; for (const k of ['pelvis', 'spine', 'chest', 'head', 'gun', 'barrels', 'axe', 'sheath', 'steel', 'spare'] as const) call(b[k], k); for (const k of ['clav', 'upper', 'fore', 'hand', 'thigh', 'shin', 'foot', 'hair', 'limbs'] as const) b[k]?.forEach((o, i) => call(o, k + 'LR'[i])); b.grip?.shut.forEach((o, i) => call(o, 'shut' + i)); b.grip?.open.forEach((o, i) => call(o, 'open' + i)); b.cape.forEach((o, i) => call(o, `k${i}`)); this.names.forEach((o, i) => { if (!o.name) o.name = `bone${i}`; }); }
  /** Write down how the body lies now. What stands on the root itself is turned by how far the body faces away from the look, since the root of the clip never turns. */
  see(into: number[][], yaw: number) { R.makeRotationY(-yaw); into.push(this.names.flatMap(o => { if (o.matrixAutoUpdate) o.updateMatrix(); M4.copy(o.matrix); if (o.parent === this.f.root) M4.premultiply(R); M4.decompose(A, Q, S); return [A.x, A.y, A.z, Q.x, Q.y, Q.z, Q.w, S.x, S.y, S.z]; })); }
  keep(name: string, rows: number[][], long: number, far?: number, starts?: number) {
    const t = rows.map((_, i) => i * long / (rows.length - 1)), tracks: T.KeyframeTrack[] = []; this.names.forEach((o, i) => { const get = (a: number, n: number) => rows.flatMap(r => r.slice(i * 10 + a, i * 10 + a + n)), moves = (v: number[], n: number) => v.some((x, j) => Math.abs(x - v[j % n]!) > 1e-4), pos = get(0, 3), rot = get(3, 4), siz = get(7, 3); for (let j = 4; j < rot.length; j += 4) if (rot[j]! * rot[j - 4]! + rot[j + 1]! * rot[j - 3]! + rot[j + 2]! * rot[j - 2]! + rot[j + 3]! * rot[j - 1]! < 0) for (let k = 0; k < 4; k++) rot[j + k]! *= -1;
      const track = (v: number[], n: number, K: typeof T.VectorKeyframeTrack | typeof T.QuaternionKeyframeTrack, what: string) => { const still = !moves(v, n); tracks.push(new K(`${o.name}.${what}`, still ? [0, long] : t, still ? [...v.slice(0, n), ...v.slice(0, n)] : v)); }; track(pos, 3, T.VectorKeyframeTrack, 'position'); track(rot, 4, T.QuaternionKeyframeTrack, 'quaternion'); if (siz.some(x => Math.abs(x - 1) > 0.001)) track(siz.map(x => Math.max(x, 0.0001)), 3, T.VectorKeyframeTrack, 'scale'); });
    this.clips.push(new T.AnimationClip(name, long, tracks)); notes[`${this.cls}.${name}`] = { long, ...(far ? { far } : {}), ...(starts !== undefined ? { starts } : {}) };
  }
}
/** Someone in an empty field, with the rules running. */
function field(f: Figure, cls: Cls) {
  const m = new Match(5), u = m.add(0, cls, 'a', false), p = new Motion(f.bones, cls, 1); Object.assign(u, { x: W / 2 - 600, y: H / 2, z: 0, aim: 0, vx: 0, vy: 0, safe: 0 });
  return { m, u, p, go(i: Partial<Input> = {}, n = 1) { for (let k = 0; k < n; k++) { const x = u.x, y = u.y; m.step([{ ...idle(), tx: 1e5, ty: u.y, ...i }]); /* This test has only the chain that goes straight ahead, whatever the keys. */ if (u.melee) { delete u.melee.way; delete u.melee.side; } p.step(u, DT); if (Math.hypot(u.x - W / 2, u.y - H / 2) > 1000) { u.x = W / 2 - Math.sign(u.vx) * 600; u.y = H / 2; } else void [x, y]; } } };
}
const WAYS = { F: [1, 0], FR: [1, 1], R: [0, 1], BR: [-1, 1], B: [-1, 0], BL: [-1, -1], L: [0, -1], FL: [1, -1] } as const, key = (k: keyof typeof WAYS): Partial<Input> => { const [x, y] = WAYS[k], l = Math.hypot(x, y); return { mx: x / l, my: y / l }; };

const close = (rows: number[][]) => { const N = rows.length - 1, a = rows[0]!, z = rows[N]!; for (let j = 3; j < a.length; j += 10) if (a[j]! * z[j]! + a[j + 1]! * z[j + 1]! + a[j + 2]! * z[j + 2]! + a[j + 3]! * z[j + 3]! < 0) for (const r of rows) if (r !== a && r[j]! * a[j]! + r[j + 1]! * a[j + 1]! + r[j + 2]! * a[j + 2]! + r[j + 3]! * a[j + 3]! < 0) for (let k = 0; k < 4; k++) r[j + k]! *= -1; const slip = a.map((v, j) => v - z[j]!); rows.forEach((r, i) => { const k = (i / N) ** 2; r.forEach((v, j) => { r[j] = v + slip[j]! * k; }); }); };
async function arthur() {
  const f = buildFigure('orc', 0), t = new Take(f, 'orc');
  { const { p, u, go } = field(f, 'orc'); go({}, 90); const rows: number[][] = []; for (let i = 0; i <= 200; i++) { if (i % 4 === 0) t.see(rows, p.yaw); go(); } close(rows); t.keep('stand', rows, 200 / 60); void u; }
  { const { p, go } = field(f, 'orc'); go({}, 280); const rows: number[][] = []; for (let i = 0; i <= 480; i++) { if (i % 3 === 0) t.see(rows, p.yaw); go(); } close(rows); t.keep('rest', rows, 8); }
  for (const w of Object.keys(WAYS) as (keyof typeof WAYS)[]) { const { p, u, go } = field(f, 'orc'); go(key(w), 200); let n = 0, was = p.walk % TAU; for (; ;) { go(key(w)); const now = p.walk % TAU; if (now < was) break; was = now; if (++n > 400) throw new Error('no stride'); }
    /* One stride, exactly: first how long it takes, then as many even steps of it. */ const pace = Math.hypot(u.vx, u.vy); let time = 0, turned = 0, last = p.walk; while (turned < TAU) { p.step(u, DT / 8); time += DT / 8; turned += (p.walk - last + TAU * 4) % (TAU * 4); last = p.walk; } const N = 40, rows: number[][] = []; for (let i = 0; i <= N; i++) { t.see(rows, p.yaw); p.step(u, time / N); }
    /* The cloth never comes back to quite the same place, so the ends are drawn together. */ close(rows); t.keep(`run${w}`, rows, 1, pace * time / 40); }
  // Each cut comes out of the ones before it, and runs on into rest, in case nothing follows.
  for (const w of ['0', 'F', 'B', 'L', 'R'] as const) for (let cut = 0; cut < 4; cut++) { const { p, u, go } = field(f, 'orc'), keys = w === '0' ? {} : key(w); go(keys, 150); u.form = 3; u.jab = 0; const rows: number[][] = []; let seen = -1, starts = 0, k = 0; let had = false, guard = 0;
    while (++guard < 900) { const on = !!u.melee; if (on && !had) seen++; had = on; if (seen === cut) { t.see(rows, p.yaw); if (!starts && u.melee?.phase === 'strike') starts = k / 60; k++; if (k > 62) break; } go({ ...keys, light: seen < cut && !u.melee }); }
    if (seen !== cut) throw new Error(`cut ${cut} ${w} never came`); t.keep(`cut${cut}${w}`, rows, (rows.length - 1) / 60, undefined, starts); }
  for (const w of ['0', 'F', 'B', 'L', 'R'] as const) { const { p, u, go } = field(f, 'orc'), keys = w === '0' ? {} : key(w); go(keys, 150); const rows: number[][] = []; for (let i = 0; i < 60; i++) { t.see(rows, p.yaw); go({ ...keys, jump: i < 20 }); } t.keep(`jump${w}`, rows, 59 / 60); void u; }
  for (const w of ['F', 'B', 'L', 'R'] as const) { const { p, go } = field(f, 'orc'), keys = key(w); go(keys, 60); const rows: number[][] = []; for (let i = 0; i < 32; i++) { t.see(rows, p.yaw); go({ ...keys, dash: i === 0 }); } t.keep(`dash${w}`, rows, 31 / 60); }
  return pack(f, t);
}
async function lilith() {
  const f = buildFigure('elf', 1), t = new Take(f, 'elf'), u: Unit = bystander('elf'), p = new Motion(f.bones, 'elf', 1), run = (n: number) => { for (let i = 0; i < n; i++) p.step(u, DT); }; run(120); const rows: number[][] = []; for (let i = 0; i <= 480; i++) { if (i % 4 === 0) t.see(rows, p.yaw); run(1); } close(rows); t.keep('stand', rows, 8);
  for (const [n, s] of [1, -1].entries()) { const q = new Motion(f.bones, 'elf', 1); for (let i = 0; i < 90; i++) q.step(u, DT); q.hurt = 1.6; q.kx = -1; q.ky = 0.5 * s; const r: number[][] = []; for (let i = 0; i < 40; i++) { t.see(r, q.yaw); q.step(u, DT); } t.keep(`hurt${n}`, r, 39 / 60); }
  return pack(f, t);
}
async function pack(f: Figure, t: Take) {
  f.ring.removeFromParent(); const gone: T.Object3D[] = []; let n = 0; f.root.traverse(o => { if (!(o instanceof T.SkinnedMesh)) return; const m = o.material as T.MeshToonMaterial; if (!m.map && m.side === T.BackSide) { gone.push(o); return; } o.geometry = o.geometry.clone(); for (const k of Object.keys(o.geometry.attributes)) if (!['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].includes(k)) o.geometry.deleteAttribute(k); o.name = `part${n}`; o.material = new T.MeshStandardMaterial({ name: `paint${n++}`, map: m.map, color: m.color, side: m.side, alphaTest: m.alphaTest }); }); for (const o of gone) o.removeFromParent();
  for (const o of t.names) if (!o.matrixAutoUpdate) { o.matrix.decompose(o.position, o.quaternion, o.scale); o.matrixAutoUpdate = true; } f.root.name = 'body'; f.root.position.set(0, 0, 0); f.root.rotation.set(0, 0, 0); f.root.scale.setScalar(drawn(t.cls) / 40); const s = new T.Scene(); s.add(f.root); s.updateMatrixWorld(true);
  return bytes(await new GLTFExporter().parseAsync(s, { binary: true, animations: t.clips, onlyVisible: false, maxTextureSize: 2048 }) as ArrayBuffer);
}
const bytes = (b: ArrayBuffer) => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const shot = (c: HTMLCanvasElement, kind = 'image/png') => c.toDataURL(kind, 0.93).split(',')[1]!;

(self as unknown as { carry: () => Promise<Record<string, string>> }).carry = async () => {
  const out: Record<string, string> = {}; await unroll();
  { const g = hew({ ...heel, x: 0, y: 0 }, at, 2), m = new T.Mesh(g, new T.MeshStandardMaterial({ name: 'stone', vertexColors: true })); m.name = 'stone'; m.scale.setScalar(1 / 40); const s = new T.Scene(); s.add(m); out['stone.glb'] = bytes(await new GLTFExporter().parseAsync(s, { binary: true }) as ArrayBuffer); out['rock.png'] = shot(rock()); }
  { /* The plain round it, 1600 units across. */ const c = document.createElement('canvas'), n = 1600; c.width = c.height = 2048; c.getContext('2d')!.drawImage(ground.c, (heel.x - n / 2 + M) * ground.s, (heel.y - n / 2 + M + 400) * ground.s, n * ground.s, n * ground.s, 0, 0, 2048, 2048); out['ground.jpg'] = shot(c, 'image/jpeg'); }
  out['sky.jpg'] = shot(sky(), 'image/jpeg'); out['zenith.jpg'] = shot(zenith(), 'image/jpeg');
  STONES.length = 0; out['arthur.glb'] = await arthur(); out['lilith.glb'] = await lilith(); out['clips.json'] = btoa(JSON.stringify({ stone: heel, clips: notes }, null, 1)); return out;
};
