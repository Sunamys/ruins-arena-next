"""Reads a movement made by Meshy (a glb of the carrier, see "Movements from Meshy" in notes/animation.md) off its bones into plain numbers: python3 -I tools/anim/meshy/read.py clip.glb tools/anim/meshy/name.json "where it came from". 24 frames a second; x ahead, y up, z to the right; places in leg lengths; turns are quaternions (x y z w) against standing with the arms hanging."""
import json, sys
import bpy
from mathutils import Matrix, Quaternion, Vector
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=sys.argv[1])
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); sc = bpy.context.scene; P = 'mixamorig:'
A = Matrix(((0, -1, 0), (0, 0, 1), (-1, 0, 0))); M = arm.matrix_world
rest = {b.name[len(P):]: (M @ b.matrix_local) for b in arm.data.bones if b.name.startswith(P)}
at = lambda m: A @ m.translation
turned = lambda n, m: (A @ m.to_3x3().normalized() @ rest[n].to_3x3().normalized().transposed() @ A.transposed())
leg = at(rest['LeftUpLeg']).y - at(rest['LeftFoot']).y; long = (at(rest['LeftArm']) - at(rest['LeftHand'])).length
hang = {'Left': Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0))), 'Right': Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))}    # from arms spread to arms hanging, the palms to the thighs
out = []; a, b = (int(x) for x in bpy.data.actions[0].frame_range); last = {}
def q(k, m):
    x = m.to_quaternion(); x = -x if k in last and last[k].dot(x) < 0 else x; last[k] = x; return [round(v, 4) for v in (x.x, x.y, x.z, x.w)]
for f in range(a, b + 1):
    sc.frame_set(f); m = {n: M @ arm.pose.bones[P + n].matrix for n in rest}; r = lambda v: [round(x, 4) for x in v]
    row = dict(hip=r(at(m['Hips']) / leg), hips=q('h', turned('Hips', m['Hips'])), spine=q('s', turned('Spine1', m['Spine1'])), chest=q('c', turned('Spine2', m['Spine2'])), head=q('d', turned('Head', m['Head'])))
    for s in ('Left', 'Right'):
        sh = at(m[s + 'Arm']); k = s[0]
        row |= {'hand' + k: r((at(m[s + 'Hand']) - sh) / long), 'elbow' + k: r((at(m[s + 'ForeArm']) - sh) / long), 'fist' + k: q('f' + k, turned(s + 'Hand', m[s + 'Hand']) @ hang[s]), 'ankle' + k: r(at(m[s + 'Foot']) / leg), 'knee' + k: r(at(m[s + 'Leg']) / leg), 'foot' + k: q('t' + k, turned(s + 'Foot', m[s + 'Foot']))}
    out.append(row)
json.dump(dict(what=sys.argv[3], ankle=round(at(rest['LeftFoot']).y / leg, 4), frames=out), open(sys.argv[2], 'w'), separators=(',', ':')); print(sys.argv[2], len(out))
