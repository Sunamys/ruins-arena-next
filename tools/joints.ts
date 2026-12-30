/** How far the joints of the arms and legs bend in every movement made in Blender, against what a body can do: node tools/joints.ts [part of a name]. Prints only what goes too far; with a name, everything. The owner's rule: never past real angles, unless a made-up style we draw on does it. */
import * as T from 'three';
import { readdirSync } from 'node:fs';
import { LIMBS, ROW, unpack } from '../src/acts.ts';
/** The most a joint does, in degrees. Wrist: bent toward palm or back (`flex`), toward the thumb or the little finger. `twist` is the forearm turning palm up or down. */
export const REAL = { flex: 80, thumb: 30, little: 45, twist: 95, elbow: 150, knee: 150 };
export const bends = (act: ReturnType<typeof unpack>) => { const out: Record<string, { v: number; f: number }> = {}, q = new T.Quaternion(), d = new T.Vector3(), deg = 180 / Math.PI, note = (k: string, v: number, f: number) => { if (!out[k] || v > out[k]!.v) out[k] = { v, f }; };
  const at = (f: number, n: string) => { const k = f * ROW + 4 + LIMBS.indexOf(n as never) * 4; return q.set(act.data[k]!, act.data[k + 1]!, act.data[k + 2]!, act.data[k + 3]!).normalize(); };
  for (let f = 0; f < act.frames; f++) for (const s of ['L', 'R'] as const) { const F = f * (act.every ?? 1);
    // Where the forearm lies, seen from the hand: its thumb side is x, its palm z.
    at(f, `hand.${s}`); let tw = 2 * Math.atan2(q.y, q.w) * deg; if (tw > 180) tw -= 360; if (tw < -180) tw += 360; d.set(0, 1, 0).applyQuaternion(q.clone().invert()); const side = Math.atan2(d.x, d.y) * deg, flex = Math.asin(Math.max(-1, Math.min(1, d.z))) * deg;
    note(`flex ${s}`, Math.abs(flex), F); note(side > 0 ? `thumb ${s}` : `little ${s}`, Math.abs(side), F); note(`twist ${s}`, Math.abs(tw), F);
    for (const [n, k] of [['fore', 'elbow'], ['shin', 'knee']] as const) { d.set(0, 1, 0).applyQuaternion(at(f, `${n}.${s}`)); note(`${k} ${s}`, Math.acos(Math.max(-1, Math.min(1, d.y))) * deg, F); } }
  return out; };
if (process.argv[1]?.endsWith('joints.ts')) for (const n of readdirSync(new URL('../src/acts/', import.meta.url)).filter(n => n.includes(process.argv[2] ?? ''))) { const o = bends(unpack((await import(`../src/acts/${n}`)).default)); const say = Object.entries(o).filter(([k, { v }]) => process.argv[2] || v > REAL[k.split(' ')[0] as keyof typeof REAL]).map(([k, { v, f }]) => `${k} ${v.toFixed(0)} at ${f}`); if (say.length) console.log(n.replace('.ts', '').padEnd(20), say.join(', ')); }
