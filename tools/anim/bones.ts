// Writes a fighter's skeleton at rest, and how her weapons lie on it, for the rig in Blender (`rig.py`): node tools/anim/bones.ts elf > bones.json
import * as T from 'three';
import { FRAME, HIP, grow, skeleton } from '../../src/body.ts';
import { BOW, GRIP, LIMBS, SHEATH } from '../../src/acts.ts';
import type { Cls } from '../../src/sim.ts';
const cls = (process.argv[2] ?? 'elf') as Cls, b = skeleton(cls); if (cls === 'elf') grow(b); b.root.updateMatrixWorld(true);
const of: Record<string, T.Bone> = { pelvis: b.pelvis, spine: b.spine, chest: b.chest, head: b.head }; for (const k of ['upper', 'fore', 'hand', 'thigh', 'shin', 'foot'] as const) { of[`${k}.L`] = b[k][0]; of[`${k}.R`] = b[k][1]; }
const name = new Map(Object.entries(of).map(([k, o]) => [o as T.Object3D, k])), flat = (m: T.Matrix4) => m.clone().transpose().toArray();
console.log(JSON.stringify({ cls, hip: HIP + b.up, sh: FRAME[cls].sh, bones: LIMBS.map(k => ({ name: k, parent: name.get(of[k]!.parent!) ?? null, at: of[k]!.getWorldPosition(new T.Vector3()).toArray() })), grip: flat(GRIP), bow: flat(BOW), sheath: flat(SHEATH) }));
