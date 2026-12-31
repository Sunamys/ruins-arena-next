"""Puts Meshy's movements on the Green Knight's own bones, with his axe, and writes knight.glb: python3 -I tools/tower/green/move.py out.glb [names ...] (needs bpy; paint.py and cut.py first).
The body goes as Meshy made it. The axe does not: its way is written here by hand, after Le Jeu de la Hache, and the arms are worked out from it, so that his fists stay on the shaft and no joint bends further than a real one. The guard is that of the queue: left leg ahead, the head of the axe high and back, the butt low in front. The blows are the tour de bras: the arms turn over, a step goes with it, and the shaft slides through the leading hand. With his head off he fights one-handed and holds it out by the hair (ours, after the poem, in which he takes it up and it speaks)."""
import json, math, sys
from pathlib import Path
import bpy, numpy as np
from mathutils import Matrix, Quaternion as Q, Vector as V
HERE = Path(__file__).parent; P = 'mixamorig:'; OUT = sys.argv[1]; S = lambda n: P + n; SIDES = ('Left', 'Right')
A = Matrix(((0, -1, 0), (0, 0, 1), (-1, 0, 0))); B = A.transposed()    # from Blender to ahead, up, right, and back
LIMIT = dict(flex=80, thumb=30, little=45, twist=95, elbow=150)    # REAL in tools/joints.ts
ALONG, PALM = 0.11, 0.065    # where the middle of the shaft lies in his fist: from the wrist along the fingers, and out of the palm
LEFT = -0.60    # where the left fist lies on the shaft, from the middle of the axe; the right one is the gap above it
# When, the middle between the fists from his chest (ahead, up, right, as the chest is turned), where the head of the axe points, where its edge looks, how far apart the fists are.
GUARD = ((0.46, -0.03, 0.12), (-0.30, 0.80, 0.52), (0.75, 0.40, 0.1), 0.48); END = ((0.34, -0.18, -0.22), (0.05, -0.16, -0.98), (-0.98, 0, 0), 0.34)
HAFT = {
    'stand': [(0, *GUARD)], 'stagger': [(0, *GUARD)], 'turn': [(0, *GUARD)],
    'walk': [(0, (0.36, -0.06, 0.06), (-0.10, 0.74, 0.62), (0.9, 0.1, 0.3), 0.50)],
    'charge': [(0, (0.30, -0.22, 0.20), (-0.66, 0.22, 0.70), (0.2, -0.9, 0.2), 0.46)],
    'sweep': [(0, *GUARD), (8, (0.30, 0.02, 0.22), (-0.62, 0.42, 0.66), (0.4, 0.2, 0.9), 0.50), (14, (0.30, 0.00, 0.26), (-0.70, 0.22, 0.70), (0.7, 0, 0.7), 0.48),
              (17, (0.44, -0.28, 0.06), (0.62, -0.20, 0.74), (0.78, 0, -0.62), 0.36), (19, (0.46, -0.32, -0.06), (0.96, -0.24, -0.10), (0.1, 0, -1), 0.30), (22, (0.36, -0.30, -0.22), (0.30, -0.24, -0.92), (-0.95, 0, -0.3), 0.32),
              (32, *END), (43, (0.38, -0.18, -0.12), (0.45, 0.15, -0.88), (-0.9, 0, -0.3), 0.38), (51, (0.42, -0.04, 0.02), (0.35, 0.92, -0.1), (0.9, -0.3, 0.2), 0.46), (59, *GUARD), (83, *GUARD)],
    'back': [(0, *END), (10, (0.32, -0.20, -0.22), (-0.18, -0.12, -0.97), (0.97, 0.1, -0.2), 0.36), (15, (0.44, -0.30, -0.10), (0.58, -0.22, -0.78), (0.80, 0.1, 0.58), 0.33), (18, (0.46, -0.34, 0.04), (0.95, -0.24, 0.08), (-0.08, 0.2, 0.97), 0.30), (21, (0.42, -0.22, 0.14), (0.50, -0.05, 0.84), (-0.75, 0.2, 0.5), 0.34), (26, (0.42, 0.06, 0.16), (-0.12, 0.62, 0.76), (-0.3, 0.6, -0.4), 0.42), (34, *GUARD)],
    'spin': [(0, *GUARD), (9, (0.36, -0.16, -0.16), (0.10, -0.12, -0.98), (0.95, 0, 0.1), 0.40), (20, (0.34, -0.18, -0.20), (-0.10, -0.14, -0.98), (0.97, 0, -0.1), 0.38), (32, (0.44, -0.28, -0.06), (0.76, -0.22, -0.58), (0.6, 0, 0.8), 0.30), (40, (0.46, -0.32, 0.0), (0.96, -0.26, 0.0), (0, 0, 1), 0.28), (48, (0.46, -0.32, 0.02), (0.94, -0.26, 0.18), (-0.2, 0, 1), 0.28), (56, (0.44, -0.24, 0.10), (0.72, -0.16, 0.66), (-0.7, 0, 0.7), 0.30), (66, (0.44, 0.04, 0.14), (-0.10, 0.66, 0.74), (-0.5, 0.6, 0.0), 0.42), (78, *GUARD)],
    'chop': [(0, *GUARD), (8, (0.34, 0.34, 0.10), (-0.42, 0.88, 0.16), (0.9, 0.42, 0), 0.46), (16, (0.26, 0.56, 0.06), (-0.82, 0.42, 0.10), (0.42, 0.9, 0), 0.40), (47, (0.24, 0.57, 0.05), (-0.88, 0.30, 0.08), (0.3, 0.95, 0), 0.38),
             (50, (0.40, 0.44, 0.03), (0.10, 0.99, 0.02), (0.99, -0.1, 0), 0.32), (52, (0.52, 0.06, 0.0), (0.93, 0.36, 0), (0.36, -0.93, 0), 0.28), (54, (0.48, -0.34, 0.0), (0.78, -0.62, 0), (-0.62, -0.78, 0), 0.28), (64, (0.46, -0.34, 0.0), (0.78, -0.62, 0), (-0.62, -0.78, 0), 0.30), (72, (0.40, -0.08, 0.04), (0.55, 0.62, 0.3), (0.8, -0.5, 0.1), 0.42), (83, *GUARD)],
    'doom': [(0, *GUARD), (12, (0.36, -0.10, 0.18), (-0.30, 0.66, 0.68), (0.8, 0.3, 0.3), 0.50), (30, (0.30, 0.50, 0.12), (-0.20, 0.97, 0.12), (0.97, 0.2, 0), 0.46), (40, (0.24, 0.58, 0.10), (-0.50, 0.85, 0.14), (0.85, 0.5, 0), 0.42), (93, (0.22, 0.59, 0.09), (-0.62, 0.77, 0.14), (0.77, 0.62, 0), 0.40),
             (96, (0.42, 0.42, 0.04), (0.20, 0.97, 0), (0.97, -0.2, 0), 0.34), (98, (0.54, 0.05, 0.0), (0.93, 0.30, 0), (0.3, -0.95, 0), 0.28), (100, (0.48, -0.36, 0.0), (0.78, -0.62, 0), (-0.62, -0.78, 0), 0.28), (126, (0.46, -0.36, 0.0), (0.78, -0.62, 0), (-0.62, -0.78, 0), 0.30), (143, (0.40, -0.08, 0.06), (0.4, 0.75, 0.4), (0.8, -0.4, 0.1), 0.44)],
}
# In the right hand alone: when, where the fist is from his chest (none: where Meshy has it), where the head points, where the edge looks, where on the shaft the fist lies.
LOW = (None, (0.90, -0.28, 0.30), (-0.3, -0.95, 0), 0.10); KNEE = ((0.30, -0.44, 0.34), (0.90, -0.10, 0.42), (-0.3, -0.95, 0), 0.10); SHOULDER = ((0.30, -0.10, 0.36), (-0.52, 0.74, 0.42), (0.8, 0.5, 0.1), -0.22)
def single(k): return [(f, tuple(V(c) + V(d).normalized() * g * 0.5 + V((0, 0, 0.06))), d, e, LEFT + g + 0.14) for f, c, d, e, g in k]
ONE = {
    'behead': [(0, *LOW), (30, *LOW), (44, *KNEE), (90, *KNEE), (106, (0.10, -0.50, 0.40), (0.90, -0.28, 0.30), (-0.3, -0.95, 0), 0.10), (124, (0.42, -0.02, 0.36), (0.5, 0.80, 0.33), (0.8, -0.4, 0.1), -0.05), (141, *SHOULDER)], 'carry': [(0, *SHOULDER)], 'stand1': [(0, *SHOULDER)], 'charge1': [(0, *SHOULDER)], 'stagger1': [(0, *SHOULDER)], 'death': [(0, *SHOULDER)],
    'sweep1': [(0, *SHOULDER)] + single(HAFT['sweep'][1:7]) + [(37, (0.46, -0.14, 0.06), (0.60, 0.15, -0.78), (-0.9, 0, -0.3), -0.02), (43, (0.46, 0.0, 0.22), (0.45, 0.88, -0.05), (0.9, -0.2, 0.2), -0.1), (51, *SHOULDER), (83, *SHOULDER)],
    'chop1': [(0, *SHOULDER)] + single(HAFT['chop'][1:8]) + [(73, (0.42, -0.02, 0.26), (0.4, 0.85, 0.3), (0.8, -0.4, 0.1), -0.1), (83, *SHOULDER)],
}
HELD = (0.50, 0.17, -0.30); ASIDE = (0.32, 0.02, -0.46)    # where he holds his head out, and where it is while he strikes
# He is a head and a half taller than those he fights, so in his level blows he sinks and bends his whole trunk after the blade: when, how far (radians) ahead and to his right.
BOW = {
    'sweep': [(0, 0, 0), (9, 0.04, 0.10), (15, 0.34, 0.26), (17, 0.44, 0.06), (18, 0.40, -0.22), (20, 0.18, -0.42), (28, 0.16, -0.26), (48, 0, 0)],
    'back': [(0, 0.16, -0.26), (12, 0.14, -0.40), (15, 0.28, -0.38), (17, 0.44, -0.18), (19, 0.44, 0.10), (22, 0.24, 0.30), (35, 0, 0)],
    'spin': [(0, 0, 0), (14, 0.10, 0), (36, 0.06, -0.20), (45, 0.06, -0.40), (49, 0.28, -0.40), (52, 0.42, -0.22), (57, 0.44, 0.04), (64, 0.22, 0.12), (78, 0, 0)],
}; BOW['sweep1'] = BOW['sweep']
# Which part of which movement (a list of frames, by numbers that need not be whole), and what else is true of it.
# Shaken, he goes down on one knee and holds himself up by his axe, its butt in the ground, then rises by it.
R = lambda a, b, s=1.0: [a + s * i for i in range(int((b - a) / s) + 1)]
KNEEL = [('stagger', R(0, 18)), ('death', R(12, 58, 1.8) + R(59, 66, 0.25) + R(12, 64, 1.8)[::-1])]
CLIPS = {
    'stand': dict(src=[('stand', R(36, 143))], loop=16, open=1), 'walk': dict(src=[('walk', R(0, 119))], ahead=1, cycle=(22, 48)), 'charge': dict(src=[('charge', R(0, 95))], ahead=1, cycle=(12, 30)), 'turn': dict(src=[('turn', R(0, 71))]), 'sweep': dict(src=[('sweep', R(0, 83))]), 'back': dict(src=[('back', R(36, 71))]),
    'spin': dict(src=[('spin', R(0, 42) + R(45, 60, 3) + R(61, 95))]), 'chop': dict(src=[('chop', R(0, 83))]), 'doom': dict(src=[('doom', R(0, 143))]), 'stagger': dict(src=KNEEL, staff=(4, 18, 74, 92), plant=34), 'stagger1': dict(src=KNEEL, staff=(4, 18, 74, 92), plant=34, off=1, left=[(0, HELD), (30, (0.42, 0.0, -0.30)), (68, (0.42, 0.0, -0.30)), (92, HELD)]),
    'charge1': dict(src=[('charge', R(0, 95))], ahead=1, cycle=(12, 30), off=1, left=[(0, HELD)]),
    'behead': dict(src=[('behead', R(0, 46)), ('fetch', R(2, 36, 2) + R(37, 131))], cut=24, grab=84), 'carry': dict(src=[('carry', R(0, 119))], ahead=1, cycle=(22, 48), off=1, left=[(0, HELD)]), 'stand1': dict(src=[('stand', R(36, 143))], loop=16, open=1, off=1, left=[(0, HELD)]),
    'sweep1': dict(src=[('sweep', R(0, 83))], off=1, left=[(0, HELD), (12, ASIDE), (36, ASIDE), (52, HELD)]), 'chop1': dict(src=[('chop', R(0, 83))], off=1, left=[(0, HELD), (12, ASIDE), (62, ASIDE), (80, HELD)]),
    'death': dict(src=[('death', R(0, 116))], off=1, staff=(0, 14, 999, 1000), plant=0, left=[(0, HELD), (30, (0.45, 0.0, -0.32)), (64, (0.36, -0.22, -0.30)), (116, (0.36, -0.26, -0.30))]),
}

# ---- the model, its bones and paint (Meshy's axe has its shaft 16 cm beside its own middle: it is moved there, or he would hold the air beside it)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=str(HERE / 'rig.glb')); arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'MESH']
bpy.ops.import_scene.gltf(filepath=str(HERE / 'axe.glb')); axe = next(o for o in bpy.data.objects if o.type == 'MESH'); axe.name = 'axe'; [setattr(v.co, 'x', v.co.x - 0.157) for v in axe.data.vertices]; D0 = np.load(HERE / 'parts.npz'); NAMES = list(D0['names'])
MORE = {'axe': ((0, 0, 0), None), 'beard1': ((0, -0.03, 1.62), S('Spine2')), 'beard2': ((0, -0.08, 1.45), 'beard1'), 'hair1': ((0, 0.20, 1.60), S('Spine2')), 'hair2': ((0, 0.26, 1.42), 'hair1'), 'hair3': ((0, 0.28, 1.26), 'hair2'), 'trophy': ((0, 0.07, 1.86), None), 'tress1': ((0, 0.06, 1.60), 'trophy'), 'tress2': ((0, 0.06, 1.42), 'tress1')}
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, (h, m) in MORE.items(): e = arm.data.edit_bones.new(n); e.head = h; e.tail = V(h) + V((0, 0, 0.1)); e.parent = m and arm.data.edit_bones[m]
bpy.ops.object.mode_set(mode='OBJECT')
def paint(m, n):
    i = bpy.data.images.load(str(HERE / f'{n}.webp')); m.name = n; m.use_nodes = True; t = next((t for t in m.node_tree.nodes if t.type == 'TEX_IMAGE'), None)
    if not t: t = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.links.new(t.outputs[0], next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
    t.image = i; return m
paint(axe.data.materials[0], 'haft'); body, wood = (paint(bpy.data.materials.new(n), n) for n in ('body', 'stump')); ramp = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1)
def part(name, mat, rigid=False):
    p, n, u, f, g = (D0[f'{name}.{k}'] for k in 'PNUFG'); p, n = (np.stack([x[:, 0], -x[:, 2], x[:, 1]], 1) for x in (p, n)); me = bpy.data.meshes.new(name); me.from_pydata(p.tolist(), [], f.tolist()); uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', np.stack([u[f.ravel(), 0], 1 - u[f.ravel(), 1]], 1).ravel().astype(np.float32)); me.polygons.foreach_set('use_smooth', [True] * len(f)); me.materials.append(mat); me.normals_split_custom_set_from_vertices(n.tolist()); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    w = {}
    if rigid: k1 = ramp(1.62, 1.46, p[:, 2]); k2 = ramp(1.46, 1.25, p[:, 2]); w = {'trophy': 1 - k1, 'tress1': k1 * (1 - k2), 'tress2': k1 * k2}
    else:
        s = D0[f'{name}.S'] if f'{name}.S' in D0 else np.zeros((len(p), 2)); s = np.clip(s, 0, 0.9); left = 1 - np.minimum(s.sum(1), 0.9); w = {b: g[:, i] * left for i, b in enumerate(NAMES)}; b2 = ramp(1.52, 1.36, p[:, 2]); h2 = ramp(1.50, 1.36, p[:, 2]); h3 = ramp(1.34, 1.18, p[:, 2]); w |= {'beard1': s[:, 0] * (1 - b2), 'beard2': s[:, 0] * b2, 'hair1': s[:, 1] * (1 - h2), 'hair2': s[:, 1] * h2 * (1 - h3), 'hair3': s[:, 1] * h2 * h3}
    for b, x in w.items():
        k = np.nonzero(x > 0.004)[0]
        if len(k): gr = o.vertex_groups.new(name=str(b)); [gr.add([int(i)], float(x[i]), 'REPLACE') for i in k]
    o.parent = arm; o.modifiers.new('a', 'ARMATURE').object = arm
part('knight', body); part('head', body); part('trophy', body, True); part('stump', wood); part('under', wood, True); g = axe.vertex_groups.new(name='axe'); g.add(range(len(axe.data.vertices)), 1, 'REPLACE'); axe.parent = arm; axe.modifiers.new('a', 'ARMATURE').object = arm

bones = list(arm.data.bones); rest = {b.name: b.matrix_local.copy() for b in bones}; mum = {b.name: b.parent and b.parent.name for b in bones}; head = lambda n: rest[n].to_translation(); order = []
def down(b): order.append(b.name); [down(c) for c in b.children]
[down(b) for b in bones if not b.parent]
LEG = (head(S('LeftLeg')) - head(S('LeftUpLeg'))).length + (head(S('LeftFoot')) - head(S('LeftLeg'))).length; ANK = head(S('LeftFoot')).z; ARM = (head(S('LeftForeArm')) - head(S('LeftArm'))).length + (head(S('LeftHand')) - head(S('LeftForeArm'))).length
def aim(a, b): return a.normalized().rotation_difference(b.normalized()).to_matrix()
def frame(a, b): a = a.normalized(); b = (b - a * b.dot(a)).normalized(); return Matrix((a, b, a.cross(b))).transposed()
def bend(root, end, pole, l1, l2):
    """The joint between, when a limb goes from root to end and its joint points to pole."""
    d = end - root; n = min(max(d.length, abs(l1 - l2) + 1e-3), l1 + l2 - 1e-3); d = d.normalized(); a = (l1 * l1 - l2 * l2 + n * n) / (2 * n); h = math.sqrt(max(0, l1 * l1 - a * a)); p = pole - root; p -= d * p.dot(d); return root + d * a + p.normalized() * h, root + d * n
def limb(n, m, a, b, front, was=V((0, -1, 0))):
    """Turns a limb from how it lies at rest, so that its own front (`was`) looks where its joint points: the front of the thigh goes with the knee."""
    return frame(b - a, front) @ frame(head(m) - head(n), was).transposed()
def hand(s):
    """How a hand lies at rest: along the fingers, across them toward the thumb, and out of the palm. (The skeleton calls the finger beside the thumb the ring finger.)"""
    h, m = head(S(s + 'Hand')), head(S(s + 'HandMiddle1')); f = (m - h).normalized(); a = head(S(s + 'HandRing1')) - head(S(s + 'HandIndex1')); a = (a - f * a.dot(f)).normalized(); a = -a if a.dot(head(S(s + 'HandThumb1')) - m) < 0 else a; n = f.cross(a); tip = head(S(s + 'HandMiddle3')) - m; return f, a, n if n.dot(tip) > 0 else -n
HANDS = {s: hand(s) for s in SIDES}; OUTOF = {s: 1 if h[0].cross(h[1]).dot(h[2]) > 0 else -1 for s, h in HANDS.items()}; yaw0 = {s: math.atan2(*(lambda d: (d.x, -d.y))(head(S(s + 'ToeBase')) - head(S(s + 'Foot')))) for s in SIDES}
CHAINS = [[f'Bone_{n:03}' for n in c] for c in ((14, 13, 12, 11), (18, 17, 16, 15), (22, 21, 20, 19), (26, 25, 24, 23), (30, 29, 28, 27), (33, 32, 31), (37, 36, 35, 34), (41, 40, 39, 38))]
yaw = lambda q: Q((q.w, 0, 0, q.z)).normalized() if abs(q.w) + abs(q.z) > 1e-6 else Q(); angle = lambda q: 2 * math.atan2(yaw(q).z, yaw(q).w); Z = lambda a: Q((0, 0, 1), a)

# ---- the movements, read into Blender's axes and meters, joined, straightened and closed into rounds
SPOTS = ('hip', 'ankleL', 'ankleR', 'kneeL', 'kneeR'); REACH = ('handL', 'handR', 'elbowL', 'elbowR'); TURNS = ('hips', 'spine', 'chest', 'head', 'footL', 'footR', 'fistL', 'fistR')
def read(name, pick):
    F = json.load(open(HERE / 'moves' / f'{name}.json'))['frames']; low = sorted(min(r['ankleL'][1], r['ankleR'][1]) for r in F)[len(F) // 20]; q = lambda x: (B @ Q((x[3], x[0], x[1], x[2])).to_matrix() @ A).to_quaternion(); rows = [{**{k: (B @ (V(r[k]) - V((0, low, 0)))) * LEG + V((0, 0, ANK)) for k in SPOTS}, **{k: B @ V(r[k]) * ARM for k in REACH}, **{k: q(r[k]) for k in TURNS}} for r in F]; return [mix(rows[int(f)], rows[min(int(f) + 1, len(rows) - 1)], f % 1) if f % 1 else dict(rows[int(f)]) for f in pick]
def mix(a, b, t): return {k: a[k].lerp(b[k], t) if k not in TURNS else a[k].slerp(b[k] if a[k].dot(b[k]) > 0 else -b[k], t) for k in a}
def moved(r, turn, by): return {**{k: turn @ r[k] + by for k in SPOTS}, **{k: turn @ r[k] for k in REACH}, **{k: turn @ r[k] for k in TURNS}}
ease = lambda t: (lambda t: t * t * (3 - 2 * t))(min(max(t, 0), 1)); flat = lambda v: V((v.x, v.y, 0))
def fetch(c):
    rows = []
    for name, pick in c['src']:
        x = read(name, pick)
        if rows: K = 10; t = Z(angle(rows[-K]['hips']) - angle(x[0]['hips'])); x = [moved(r, t, flat(rows[-K]['hip']) - flat(t @ x[0]['hip'])) if 0 else r for r in [moved(r, t, V()) for r in x]]; off = flat(rows[-K]['hip']) - flat(x[0]['hip']); x = [moved(r, Q(), off) for r in x]; n = len(rows) - K; rows = rows[:n] + [mix(rows[n + i], x[i], ease((i + 1) / (K + 1))) for i in range(K)] + x[K:]
        else: rows = x
    if c.get('ahead'):
        # Meshy lets him drift to one side while he looks ahead: his path is turned straight, step by step, and his body looks along it.
        n = len(rows); g = lambda i: rows[min(max(i, 0), n - 1)]['hip']; H = []
        for i in range(n): v = flat(g(i + 14) - g(i - 14)); H.append(math.atan2(v.x, -v.y))
        face = sum(angle(r['hips']) for r in rows[n // 4:n * 3 // 4]) / (n // 2); at = flat(rows[0]['hip']); out = []
        for i, r in enumerate(rows): t = Z(-H[i]); at = at + (t @ flat(r['hip'] - rows[i - 1]['hip']) if i else V()); by = at - flat(t @ r['hip']); o = moved(r, t, by); u = Z(-face); o |= {k: u @ r[k] for k in (*TURNS, *REACH)}; out.append(o)
        rows = out
    if c.get('cycle'):
        a0, b0 = c['cycle']; n = len(rows); own = lambda r: [r[k] - r['hip'] for k in SPOTS[1:]]; best = min(((sum((x - y).length for x, y in zip(own(rows[a]), own(rows[a + l]))) + sum((x - y).length for x, y in zip(own(rows[a + 3]), own(rows[a + l + 3]))) + 0.0015 * abs(l - (a0 + b0) / 2), a, l) for a in range(n // 4, n - a0 - 4) for l in range(a0, min(b0, n - a - 4))), key=lambda x: x[0]); print('   a round of', best[2], 'frames, off by', round(best[0], 3)); rows = rows[best[1] - 6:best[1] + best[2] + 1]; c['loop'] = 6
        by = rows[-1]['hip'] - rows[6]['hip']; K = 6; m = len(rows) - 1; rows = [mix(rows[i], moved(rows[i - m + K], Q(), flat(by)), ease((i - m + K) / K)) if i > m - K else rows[i] for i in range(K, len(rows))]
    elif c.get('loop'): K = c['loop']; m = len(rows) - 1; off = flat(rows[m - K]['hip']) * 0; rows = [mix(rows[i], rows[i - m + K], ease((i - m + K) / K)) if i > m - K else rows[i] for i in range(K, len(rows))]
    if c.get('open'):    # the left leg ahead, the right one back and turned out, the hips with it
        for r in rows: r['ankleL'] = r['ankleL'] + V((-0.05, -0.20, 0)); r['ankleR'] = r['ankleR'] + V((0.05, 0.20, 0)); r['kneeL'] = r['kneeL'] + V((0, -0.12, 0)); r['kneeR'] = r['kneeR'] + V((-0.05, 0.08, 0)); r['hip'] = r['hip'] - V((0, 0, 0.015)); r['footR'] = Z(-0.35) @ r['footR']; r['hips'] = Z(-0.26) @ r['hips']; r['spine'] = Z(-0.12) @ r['spine']
    if c.get('cut') is not None:    # he bows and bares his neck
        for i, r in enumerate(rows): t = ease(i / 14) * (1 - ease((i - c['cut']) / 8)); r['head'] = r['head'] @ Q((1, 0, 0), 0.62 * t); r['chest'] = r['chest'] @ Q((1, 0, 0), 0.22 * t)
    o = flat(rows[0]['hip']); return [moved(r, Q(), -o) for r in rows]
def key(K, f):
    """Between two keys: places in a line, directions round."""
    i = max([j for j in range(len(K)) if K[j][0] <= f] or [0]); a = K[i]; b = K[min(i + 1, len(K) - 1)]; w = b[0] - a[0]; t = 0 if w <= 0 else min(max((f - a[0]) / w, 0), 1); t = ease(t) if w > 5 else t; out = []
    for x, y in zip(a[1:], b[1:]):
        if x is None or y is None: out.append((x, y, t))
        elif isinstance(x, (int, float)): out.append(x + (y - x) * t)
        else: x, y = V(x), V(y); out.append(x.lerp(y, t) if len(out) == 0 else (lambda n: n.normalized())(x.normalized().slerp(y.normalized(), t, x.normalized())))
    return out

def again_from(q, old):
    """The same hold as a frame ago, told from where the shaft and the shoulder are now."""
    if not old: return None
    (_, sl, el), f = old; _, grip, D, top, X = q; b = grip - top; b = b - D * b.dot(D); b = b.normalized() if b.length > 1e-3 else X.col[0].copy(); f = X @ f; return math.atan2(f.dot(D.cross(b)), f.dot(b)), sl, el
# ---- the arms: the fist may lie round the shaft any way that suits the joints
def solve(s, grip, D, top, X, was, slack=25, still=False):
    """Where wrist and elbow go for a fist at `grip` round D: how far the hand is turned round the shaft, how aslant the shaft lies in it, and where the elbow points are looked for near where they last were."""
    u, l, t = S(s + 'Arm'), S(s + 'ForeArm'), S(s + 'Hand'); l1, l2 = (head(l) - head(u)).length, (head(t) - head(l)).length; o = OUTOF[s]; sd = 1 if s == 'Right' else -1; base = (grip - top); base = (base - D * base.dot(D)); base = base.normalized() if base.length > 1e-3 else X.col[0].copy(); side = D.cross(base)
    def cost(k):
        ph, sl, el = k; f = base * math.cos(ph) + side * math.sin(ph); D2 = D * math.cos(sl) + f * math.sin(sl); f = f * math.cos(sl) - D * math.sin(sl); palm = f.cross(D2) * o; w = grip - f * ALONG - palm * PALM; pole = top + X @ V((-0.35 + 0.2 * math.cos(el), -0.75 * math.cos(el), sd * (0.35 + 0.8 * math.sin(el)))); e, end = bend(top, w, pole, l1, l2); fo = (end - e).normalized(); flex = math.degrees(math.asin(max(-1, min(1, fo.dot(palm))))); dev = math.degrees(math.atan2(-fo.dot(D2), fo.dot(f)))    # bent toward the thumb is more than nothing
        up = top - e; up = (up - fo * up.dot(fo)).normalized(); th = (D2 - fo * D2.dot(fo)).normalized(); tw = math.degrees(math.atan2(up.cross(th).dot(fo), up.dot(th))); elb = 180 - math.degrees((top - e).angle(end - e)); lim = LIMIT['thumb'] if dev > 0 else LIMIT['little']; over = lambda v, m: max(0, abs(v) / m - 0.92) ** 2 * 60 + (v / m) ** 2 * 0.5
        c = over(flex, LIMIT['flex']) + over(dev, lim) + over(tw, LIMIT['twist']) + over(elb, LIMIT['elbow']) * 0.6 + (end - w).length * 20 + 0.1 * (sl * 2.3) ** 2 + 0.18 * el * el; c += 0 if was == 'all' else 2.5 * ((ph - was[0]) ** 2 + (sl - was[1]) ** 2 + (el - was[2]) ** 2); return c, (e, end, f, palm, D2, w, dict(flex=abs(flex), thumb=max(dev, 0), little=max(-dev, 0), twist=abs(tw), elbow=elb))
    m = math.radians(slack)
    if was == 'all': return [(lambda c, x: (c, X.transposed() @ x[2], X.transposed() @ x[3], X.transposed() @ (x[0] - top)))(*cost(k)) for k in GRID]
    best = (cost(was)[0], was)
    if still:
        x = cost(was)[1]
        if far(x[6], 0.995) == 0: return was, x
    for st in (0.24, 0.12, 0.05):
        for _ in range(3):
            c, k = best; near = [(k[0] + a, min(max(k[1] + b, -m), m), min(max(k[2] + e, -0.9), 2.6)) for a, b, e in ((st, 0, 0), (-st, 0, 0), (0, st, 0), (0, -st, 0), (0, 0, st), (0, 0, -st))]; n = min(((cost(q)[0], q) for q in near), key=lambda x: x[0])
            if n[0] >= c: break
            best = n
    return best[1], cost(best[1])[1]
M25 = math.radians(25); GRID = [(p, x, e) for p in [i * math.pi / 10 for i in range(-10, 10)] for x in (-M25, 0, M25) for e in (-0.6, -0.1, 0.4, 0.9, 1.4, 1.9, 2.4)]
def way(asked, loop):
    """The best way through a whole movement: no joint too far and no fist that jumps round the shaft from one frame to the next."""
    n = len(asked); T = [(np.array([min(x[0], 200) for x in a]), np.array([[*x[1], *x[2], *(x[3] * 2)] for x in a])) for a in (solve(*q, was='all') for q in asked)]; idx = list(range(n)) * 3 if loop else list(range(n)); D = {}; total = T[0][0]; back = []
    for a, b in zip(idx, idx[1:]):
        if (a, b) not in D: x, y = T[a][1], T[b][1]; D[a, b] = (lambda d: 9 * d + 14 * d * d)(np.maximum((x ** 2).sum(1)[:, None] + (y ** 2).sum(1)[None] - 2 * x @ y.T, 0))
        m = total[:, None] + D[a, b]; k = m.argmin(0); back.append(k); total = m[k, np.arange(len(k))] + T[b][0]
    k = int(total.argmin()); path = [k]
    for b in reversed(back): k = int(b[k]); path.append(k)
    path = path[::-1]; return [GRID[i] for i in (path[n:2 * n] if loop else path)]
def far(say, spare=0.95): return sum(max(0, v / (LIMIT[k] * spare) - 1) for k, v in say.items())
def ease_off(arms, keys, was, at, trunk):
    """The least that the axe has to leave its written way (three for its place, two for its lean) so that no joint goes too far. `arms`: fist, where it is from the middle along the shaft, shoulder, chest."""
    def cost(o):
        t = 0; seeds = []
        for (s, C, D, along, top, X), k in zip(arms, keys):
            D2 = (D + side1 * o[3] + side2 * o[4]).normalized(); k2, x = solve(s, C + X @ V(o[:3]) + D2 * along, D2, top, X, k); t += far(x[6]) * 6 + (x[1] - x[5]).length * 12; seeds.append(k2)
        d = nearest(C + X @ V(o[:3]), (D + side1 * o[3] + side2 * o[4]).normalized(), at, trunk); t += 14 * max(0, CLEAR + 0.01 - d) / CLEAR
        return t + 5 * sum(v * v for v in o[:3]) + 0.35 * (o[3] ** 2 + o[4] ** 2)
    D = arms[0][2]; side1 = D.cross(V((0, 0, 1)) if abs(D.z) < 0.8 else V((1, 0, 0))).normalized(); side2 = D.cross(side1); o = list(was); c = cost(o)
    for st in (0.16, 0.08, 0.04):
        for _ in range(4):
            near = [[v + (d * st * (1 if i < 3 else 2.5) if i == j else 0) for i, v in enumerate(o)] for j in range(5) for d in (1, -1)]; n = min(((cost(q), q) for q in near), key=lambda x: x[0])
            if n[0] >= c - 1e-4: break
            c, o = n
    w = side1 * o[3] + side2 * o[4]; return [*(arms[0][5] @ V(o[:3])), *w]
over, INFO = {}, {}
def nearest(C, D, at, trunk):
    """How near the shaft comes to the middle of him, from the belt to the neck."""
    return min(((q - (a + (b - a) * min(max((q - a).dot(b - a) / (b - a).length_squared, 0), 1))).length for q in (C - D * at + D * (0.95 * i / 9) for i in range(-9, 10)) for a, b in zip(trunk, trunk[1:])))
def butt(gap): return LEFT - 0.20 * ease((0.42 - gap) / 0.10)    # the shaft slides to its end as a blow goes out
CLEAR = 0.23
SKULL = [V((x, -z, y)) - head('trophy') for x, y, z in D0['trophy.P'][::7] if y > 1.56]
def kneel(rows):
    """No knee goes into the ground: he is lifted until the kneecap lies on it, evenly in time."""
    def low(r, by):
        z = 9
        for s in SIDES: k = s[0]; u, l, t = S(s + 'UpLeg'), S(s + 'Leg'), S(s + 'Foot'); top = r['hip'] + V((0, 0, by)) + r['hips'] @ (head(u) - head(S('Hips'))); knee, _ = bend(top, r['ankle' + k], r['knee' + k], (head(l) - head(u)).length, (head(t) - head(l)).length); z = min(z, knee.z)
        return z
    up = np.array([next((q * 0.01 for q in range(40) if low(r, q * 0.01) >= 0.10), 0.4) for r in rows]); n = len(up); m = np.array([up[max(0, i - 4):i + 5].max() for i in range(n)])
    for _ in range(6): m[1:-1] = (m[:-2] + 2 * m[1:-1] + m[2:]) / 4
    if up.max() > 0: print('   lifted off his knees by', round(float(m.max()), 2), 'most at', int(m.argmax()))
    for r, q in zip(rows, m): r['hip'] = r['hip'] + V((0, 0, float(q)))
def clip(name):
    c = CLIPS[name]; rows = fetch(c); act = bpy.data.actions.new(name); arm.animation_data_create(); arm.animation_data.action = act; lag, last, worst, gave, thrown, plant, prev, arms_now, near0, trunks = {}, {}, {}, 0, None, None, None, {}, [], {}; two = name in HAFT; cut, grab = c.get('cut'), c.get('grab'); asked, best, give, free, fixed = {}, {}, {}, {}, {}
    chests = []; [chests.append(yaw(r['chest'])) for r in rows]
    for _ in range(3): chests = [chests[max(i - 1, 0)].slerp(chests[min(i + 1, len(chests) - 1)], 0.5).slerp(q, 0.5) if chests[max(i - 1, 0)].dot(chests[min(i + 1, len(chests) - 1)]) > 0 else q for i, q in enumerate(chests)]
    tilt = [Q()] * len(rows)
    if name in BOW:
        K = BOW[name]; L = np.array([[np.interp(f, [k[0] for k in K], [k[j] for k in K]) for j in (1, 2)] for f in range(len(rows))])
        for _ in range(2): L[1:-1] = (L[:-2] + 2 * L[1:-1] + L[2:]) / 4
        for i, (r, (ahead, right)) in enumerate(zip(rows, L)):
            by = math.hypot(ahead, right); axis = V((0, 0, 1)).cross(V((-right, -ahead, 0))); turn = lambda k: Q(axis, by * k) if by > 1e-4 else Q(); tilt[i] = turn(1); r |= {'hips': turn(0.25) @ r['hips'], 'spine': turn(0.7) @ r['spine'], 'chest': turn(1) @ r['chest'], 'head': turn(0.55) @ r['head'], 'hip': r['hip'] + V((right * 0.22, ahead * 0.22, -0.34 * by))}
    turns = [r['hips'] for r in rows]; kneel(rows); i = c.get('plant'); plant = i is not None and flat(rows[i]['hip']) + flat(chests[i] @ V((-0.42, -0.55, 0)))
    def pose(f, r, store):
        nonlocal gave, thrown, plant, prev, arms_now
        M = {}
        def put(n, rot, at): M[n] = Matrix.Translation(at) @ (rot @ rest[n].to_3x3()).to_4x4()
        def child(n): return M[mum[n]] @ rest[mum[n]].inverted() @ head(n)
        put(S('Hips'), r['hips'].to_matrix(), r['hip']); a, b, ch, h = r['hips'], r['spine'], r['chest'], r['head']; near = lambda a, b, t: a.slerp(b if a.dot(b) > 0 else -b, t)
        for n, q in (('Spine', near(a, b, 0.5)), ('Spine1', b), ('Spine2', ch), ('Neck', near(ch, h, 0.4)), ('Head', h)): put(S(n), q.to_matrix(), child(S(n)))
        for s in SIDES:
            k = s[0]; u, l, t = S(s + 'UpLeg'), S(s + 'Leg'), S(s + 'Foot'); top = child(u); knee, end = bend(top, r['ankle' + k], r['knee' + k], (head(l) - head(u)).length, (head(t) - head(l)).length); fr = knee - (top + end) / 2; fr = fr.normalized() * min(1, fr.length * 12) + r['foot' + k] @ V((0, -1, 0)) * 0.35; put(u, limb(u, l, top, knee, fr), top); put(l, limb(l, t, knee, end, fr), knee); put(t, r['foot' + k].to_matrix() @ Matrix.Rotation(-yaw0[s], 3, 'Z'), end)
        ah = chests[f] @ V((0, -1, 0)); X = tilt[f].to_matrix() @ Matrix((ah, V((0, 0, 1)), ah.cross(V((0, 0, 1))))).transposed(); mid = M[S('Spine2')].to_translation(); grips, D, E, at = {}, None, None, 0; yields = V(give[f][:3]) if f in give else V(); leans = V(give[f][3:]) if f in give else V()
        shoulder0 = {s: M[S('Spine2')] @ rest[S('Spine2')].inverted() @ head(S(s + 'Arm')) for s in SIDES}; meshy = {s: shoulder0[s] + r['hand' + s[0]] for s in SIDES}
        def lean(C, D, E, at):
            """From how he carries it to the axe planted before him, which he holds himself up by."""
            if not c.get('staff'): return C, D, E, at
            a, b, d, e = c['staff']; t = ease((f - a) / (b - a)) * (1 - ease((f - d) / (e - d))); D1 = (V((0, 0, 1)) + (flat(mid) - flat(plant)) * 0.10).normalized(); h0 = min(max(meshy['Right'].z + 0.05, 0.62), 1.45); h0 = min([h0 + q * 0.03 for q in range(-25, 26)], key=lambda z: abs(z - h0) + 9 * max(0, (plant + D1 * z - shoulder0['Right']).length - 0.62)); D2 = D.slerp(D1, t); return C.lerp(plant + D1 * h0, t) + yields * t, D2, E.lerp(X @ V((1, 0, 0)), t), at + (h0 - 0.954 - at) * t
        if two:
            C, D, E, gap = key(HAFT[name], f); C = mid + X @ C + yields; D = (X @ D + leans).normalized(); E = X @ E; at = butt(gap) + gap; H0, D, E, at = lean(H0 := C + D * gap / 2, D, E, at); C = H0 - D * gap / 2; grips = {'Left': C - D * gap / 2, 'Right': H0}; free[f] = (C, D, gap, at - gap / 2)
        else:
            K = ONE[name]; C, D, E, at = key(K, f); spot = lambda x: meshy['Right'] + (X @ V((0.07, -0.03, 0.0))) if x is None else mid + X @ V(x); C = spot(C[0]).lerp(spot(C[1]), C[2]) if isinstance(C, tuple) else mid + X @ C; C += yields; D = (X @ D + leans).normalized(); E = X @ E; grips = {'Right': C}
            C, D, E, at = lean(C, D, E, at); grips = {'Right': C}
            if name == 'behead': e = (E - D * D.dot(E)).normalized(); C.z += max(0, 0.02 - min((C + D * (l - at) + e * b).z for l, b in ((-0.95, 0), (0.95, 0.08), (0.2, 0.42), (0.35, 0.49), (0.55, 0.51), (0.75, 0.50), (0.9, 0.44), (0.6, -0.19)))); grips = {'Right': C}    # it lies on the ground, blade and all
            for _ in range(40):    # no end of it goes into the ground, but for a blow
                lo = min(C.z + D.z * (0.95 - at) - (0.30 if D.z < 0 else 0), C.z - D.z * (0.95 + at))
                if lo > 0.02 or name in ('chop1',): break
                D = (D + V((0, 0, 0.04 if D.z < 0 else -0.04))).normalized()
            free[f] = (C, D, 0, at)
        E = (E - D * E.dot(D)).normalized()
        off = c.get('off') or cut is not None and f >= cut; hold = None
        if c.get('left'): hold = mid + X @ key(c['left'], f)[0]
        elif grab and f >= grab - 8: t = ease((f - len(rows) + 34) / 28); hold = (meshy['Left'] + X @ V((0.05, -0.05, 0))).lerp(mid + X @ V(HELD), t)
        if hold: grips['Left'] = hold
        for s in SIDES:
            n = S(s + 'Shoulder'); put(n, ch.to_matrix(), child(n)); goal = grips.get(s) or meshy[s]; q = aim(M[n].to_3x3() @ rest[n].to_3x3().transposed() @ (head(S(s + 'Arm')) - head(n)), goal - child(n)).to_quaternion(); put(n, Q().slerp(q, 0.22).to_matrix() @ ch.to_matrix(), child(n))
        shift = V(); arms = {}
        for turn in range(6 if two else 3):
            miss = V()
            for s, g0 in grips.items():
                if s == 'Left' and not two: ax = ah * 0.25 + (X.col[2] * 1.0); ax = ax.normalized(); g1 = g0    # by the hair: the fist closed over it, knuckles up and ahead
                else: ax = D; g1 = g0 + shift
                q = (s, g1, ax.copy(), child(S(s + 'Arm')), X)
                asked[s, f] = q
                if (s, f) not in best: k = (0, 0, 0.4); arms[s] = (k, solve(*q, was=k)[1]); continue
                k, x = solve(*q, was=again_from(q, last.get(s)) or best[s, f]) if (s, f) not in fixed else solve(*q, was=again_from(q, fixed[s, f]), still=True); arms[s] = (k, x); d = x[1] - x[5]
                if two or s == 'Right': miss += d * (0.6 if two else 1)
                elif s == 'Left': grips['Left'] = g0 + d
            shift += miss
            if miss.length < 0.002: break
        arms_now = arms
        if all((s, f) in best for s in grips): last.update({s: (k, X.transposed() @ x[2]) for s, (k, x) in arms.items()})
        if any((s, f) not in best for s in grips): return M, grips
        gave = max(gave, shift.length if store else 0)
        for s in SIDES:
            u, l, t = S(s + 'Arm'), S(s + 'ForeArm'), S(s + 'Hand'); top = child(u); bow = lambda a, b, c: b - (a + (c - a) * ((b - a).dot(c - a) / (c - a).length_squared)); closed = s in arms
            if closed:
                el, end, fw, palm, ax, _, say = arms[s][1]
                if store:
                    for q, v in say.items():
                        if v > worst.get(q, (0,))[0]: worst[q] = (round(v), s[0], f)
            else: el, end = bend(top, top + r['hand' + s[0]], top + r['elbow' + s[0]], (head(l) - head(u)).length, (head(t) - head(l)).length); q = r['fist' + s[0]]; fw, ax = q @ V((0, 0, -1)), q @ V((0, -1, 0)); fo = (end - el).normalized(); fw = (fw + fo * 1.2).normalized(); ax = (ax - fw * ax.dot(fw)).normalized(); palm = fw.cross(ax) * OUTOF[s]; last.pop(s, None)
            fr = bow(top, el, end); w = min(1, fr.length / 0.09); old = last.get('front' + s); fr = fr.normalized()
            if old: ax1 = (end - top).normalized(); o1 = X @ old; o1 = (o1 - ax1 * o1.dot(ax1)).normalized(); fr = (fr * w * w + o1 * (1 - w * w) * 1.02).normalized()
            last['front' + s] = X.transposed() @ fr; put(u, limb(u, l, top, el, fr, bow(head(u), head(l), head(t))), top); f0, a0, _ = HANDS[s]; hr = frame(fw, ax) @ frame(f0, a0).transposed(); r0 = aim(head(t) - head(l), end - el); d1 = (end - el).normalized(); q = (hr @ r0.transposed()).to_quaternion(); tw = 2 * math.atan2(V((q.x, q.y, q.z)).dot(d1), q.w); put(l, Matrix.Rotation(tw, 3, d1) @ r0, el); put(t, hr, end); shut = 1 if closed else 0.35
            if s == 'Left' and grab and grab - 8 <= f < grab: shut = 0.35 + 0.65 * ease((f - grab + 8) / 8)
            for fi in ('Index', 'Middle', 'Ring', 'Thumb'):
                ang = 0
                for j in (1, 2, 3): n = S(f'{s}Hand{fi}{j}'); ang += shut * ((40, 55, 45)[j - 1] if fi != 'Thumb' else (28, 22, 25)[j - 1]); axis = fw.cross(palm).normalized() if fi != 'Thumb' else (palm * 0.6 + fw.cross(palm) * 0.8).normalized(); put(n, Matrix.Rotation(math.radians(ang), 3, axis) @ hr, child(n))
        grip = grips['Right'] + shift; M['axe'] = Matrix.Translation(grip - D * at) @ Matrix((-E, D.cross(-E), D)).transposed().to_4x4() @ rest['axe']
        trunks[f] = [M[S(n)].to_translation() + ch @ V((0, 0.03, 0)) for n in ('Hips', 'Spine1', 'Spine2', 'Neck')]
        if store: near0.append(nearest(grip, D, at, trunks[f]))
        # What hangs: it wants to hang straight down, lags behind, and does not go into him.
        def sway(ch0, goal, away, soft, stiff):
            for j, n in enumerate(ch0):
                here = child(n); was, v = lag.get(n, (here.copy(), V())); v = v * 0.8 + (here - was) * 0.2; lag[n] = (here.copy(), v); d = goal @ V((0, 0, -1)); d = d.lerp(V((0, 0, -1)), soft) - v * (stiff + j)
                if away is not None: w = d.dot(away); lo = (goal @ V((0, 0, -1))).dot(away) - 0.02; d += away * max(0, lo - w)
                put(n, aim(goal @ V((0, 0, -1)), d) @ goal, here)
        hy = yaw(r['hips'])
        for c0 in CHAINS: x = head(c0[0]).x; s = 'Left' if x >= 0 else 'Right'; th = (M[S(s + 'UpLeg')].to_3x3() @ rest[S(s + 'UpLeg')].to_3x3().transposed()).to_quaternion(); front = head(c0[0]).y < 0; fwd = (th @ V((0, 0, -1))).dot(hy @ V((0, -1, 0))); k = (0.8 if front == (fwd > 0) else 0.25) * (1 if abs(x) > 0.03 else 0.5); sway(c0, near(hy, th, k).to_matrix(), None, 0, 2.2)
        cm = ch.to_matrix(); sway(('beard1', 'beard2'), cm, cm @ V((0, -1, 0)), 0.6, 1.6); sway(('hair1', 'hair2', 'hair3'), cm, cm @ V((0, 1, 0)), 0.45, 1.8)
        rests = lambda rot, p: p + V((0, 0, max(0, -0.02 - p.z - min((rot @ v).z for v in SKULL))))    # on the ground and not in it
        # His head: on him, falling and rolling to where he will find it, or in his fist.
        look = Matrix.Rotation(angle(chests[f]), 3, 'Z')
        if cut is not None and f >= cut:
            if thrown is None or f == cut: q0 = h.copy(); thrown = (child(S('Head')) + q0 @ (head('trophy') - head(S('Head'))), q0, FIND[0], FIND[1])
            p0, q0, p1, q1 = thrown; t = (f - cut) / 30
            if f < grab:
                x = min(t, 1); go = 1 - (1 - x) ** 1.7; p = p0.lerp(p1, go); T = (f - cut) / 24; fall = p0.z + 0.9 * T - 4.9 * T * T; z = fall
                if fall < p1.z: t0 = (0.9 + math.sqrt(0.81 + 19.6 * (p0.z - p1.z))) / 9.8; T2 = T - t0; z = p1.z + max(0, 1.3 * T2 - 4.9 * T2 * T2); T3 = T2 - 0.265; z = z if T3 < 0 else p1.z + max(0, 0.6 * T3 - 4.9 * T3 * T3)
                p.z = z; roll = Q(q1 @ V((1, 0, 0)), (1 - go) * -math.tau); turned = (roll @ near(q0, q1, min(1, go * 1.6))).to_matrix(); put('trophy', turned, rests(turned, p))
            else: t = ease((f - grab) / 10); turned = near(q1, look.to_quaternion(), ease((f - grab - 2) / 26)).to_matrix(); put('trophy', turned, rests(turned, p1.lerp(grips['Left'], t)))
        elif c.get('off'):
            p = grips['Left'].copy(); v = lag.get('tr', (p.copy(), V())); w = v[1] * 0.82 + (p - v[0]) * 0.18; lag['tr'] = (p.copy(), w); p.z = max(p.z, 0.31); put('trophy', aim(V((0, 0, -1)), V((0, 0, -1)) - w * 2.0) @ look, p)
        else: put('trophy', h.to_matrix(), child(S('Head')) + h @ (head('trophy') - head(S('Head'))))
        tr = M['trophy'].to_3x3() @ rest['trophy'].to_3x3().transposed(); sway(('tress1', 'tress2'), tr, None, 0.0 if cut is not None and f < (grab or 0) else 0.7, 1.4)
        for n in order:
            if n not in M: M[n] = M[mum[n]] @ rest[mum[n]].inverted() @ rest[n] if mum[n] else rest[n].copy()
        if not store: return M, grips
        for n in order:
            loc = (rest[mum[n]].inverted() @ rest[n]).inverted() @ (M[mum[n]].inverted() @ M[n]) if mum[n] else rest[n].inverted() @ M[n]; pb = arm.pose.bones[n]; pb.rotation_mode = 'QUATERNION'; q = loc.to_quaternion(); old = last.get('q' + n); q = -q if old and old.dot(q) < 0 else q; last['q' + n] = q; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f)
            if n in (S('Hips'), 'axe', 'trophy'): pb.location = loc.to_translation(); pb.keyframe_insert('location', frame=f)
        return M
    global FIND
    FIND = (V((0, -1, 0.2)), Q())
    for f, r in enumerate(rows): pose(f, r, False)
    for s in SIDES:
        F = sorted(f for q, f in asked if q == s)
        if F: best.update({(s, f): k for f, k in zip(F, way([asked[s, f] for f in F], bool(c.get('loop'))))})
    last.clear(); lag.clear(); None
    for again in range(12):
        # Where a joint would go too far the axe gives way, and its neighbours in time with it, so that it stays one sweep.
        says = {}; last.clear(); seeds = {}
        for f, r in enumerate(rows): pose(f, r, False); says[f] = {s: arms_now[s] for s in arms_now}
        bad = [f for f in says if f in free and (nearest(free[f][0], free[f][1], free[f][3], trunks[f]) < CLEAR - 0.03 or any(far(x[1][6], 1.0) > 0 for s, x in says[f].items() if two or s == 'Right'))]
        if not bad: break
        new = {}
        for f in bad:
            C, D, gap, at = free[f]; hands = [s for s in SIDES if s in says[f] and (two or s == 'Right')]; arms = [(s, C, D, (-gap / 2 if s == 'Left' else gap / 2), asked[s, f][3], asked[s, f][4]) for s in hands]; new[f] = ease_off(arms, [says[f][s][0] for s in hands], [0] * 5, at, trunks[f])
        N = len(rows); add = np.zeros((N, 6)); has = np.zeros(N); mass = np.zeros(N)
        for f, v in new.items():
            for g in range(max(0, f - 5), min(N, f + 6)):
                w = 1 - ease(abs(g - f) / 6); has[g] = max(has[g], w); add[g] += np.array(v) * w; mass[g] += w
        add *= (has / np.maximum(mass, 1e-6))[:, None]    # neighbours that must give way agree on how far, or the axe would tremble
        for g in range(N):
            if has[g] > 0: give[g] = tuple(np.array(give.get(g, (0,) * 6)) + add[g])
        for s in SIDES:
            F = sorted(f for q, f in asked if q == s)
            if F and (two or s == 'Right'):
                for f in F: C, D, gap, _ = free[f]; C = C + V(add[f][:3]); D = (D + V(add[f][3:])).normalized(); q = asked[s, f]; asked[s, f] = (s, C + D * (-gap / 2 if s == 'Left' else gap / 2), D, q[3], q[4])
                best.update({(s, f): k for f, k in zip(F, way([asked[s, f] for f in F], bool(c.get('loop'))))})
    last.clear(); lag.clear(); None
    if grab:    # where his hand will be when it finds the head is where the head comes to rest, on the back of its hair
        g, held = pose(grab, rows[grab], False); p = held['Left']; last.clear(); lag.clear(); thrown = None; q1 = chests[grab] @ Q((0, 0, 1), 0.5) @ Q((1, 0, 0), math.radians(-62)); FIND = (V((p.x, p.y, max(0.16, min(p.z, 0.3)))), q1)
    # How the fists lie and the elbows point, evened out in time.
    runs = {}; last.clear()
    for f, r in enumerate(rows): pose(f, r, False); [runs.setdefault(s, {}).update({f: [k[1], k[2], *last[s][1]]}) for s, (k, _) in arms_now.items()]
    for s, x in runs.items():
        F = sorted(x); a = np.array([x[f] for f in F])
        for _ in range(3):
            b = a.copy(); b[1:-1] = (a[:-2] + 2 * a[1:-1] + a[2:]) / 4
            if c.get('loop'): b[0] = b[-1] = (a[-2] + 2 * a[0] + a[1]) / 4
            b[:, 2:] /= np.linalg.norm(b[:, 2:], axis=1, keepdims=True); a = b
        fixed.update({(s, f): ((0, v[0], v[1]), V(v[2:])) for f, v in zip(F, a)})
    last.clear(); lag.clear(); None
    if c.get('loop'): [pose(f, rows[f], False) for f in range(max(0, len(rows) - 14), len(rows))]; lag = {k: ((v[0] - (flat(rows[-1]['hip']) - flat(rows[0]['hip'])), v[1])) for k, v in lag.items()}
    for f, r in enumerate(rows): pose(f, r, True)
    bad = {k: v for k, v in worst.items() if v[0] > LIMIT[k]}; print(name, len(rows), 'frames; gave', round(gave + max([V(v[:3]).length for v in give.values()] or [0]), 2), 'm and', round(math.degrees(max([V(v[3:]).length for v in give.values()] or [0]))), 'degrees; shaft no nearer than', round(min(near0), 2), 'at', near0.index(min(near0)), 'and nearer than 0.2 in', sum(d < 0.2 for d in near0), '; furthest', worst, 'TOO FAR ' + str(bad) if bad else ''); INFO[name] = dict(frames=len(rows), cut=cut, off=bool(c.get('off')), go=round((rows[-1]['hip'] - rows[0]['hip']).length, 3)); tr = arm.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, act); arm.animation_data.action = None; tr.mute = True
for n in sys.argv[2:] or CLIPS: clip(n)
for t in arm.animation_data.nla_tracks: t.mute = False
bpy.context.scene.render.fps = 24; json.dump(INFO, open(OUT.replace('.glb', '.json'), 'w'), indent=1)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animation_mode='NLA_TRACKS', export_image_format='WEBP', export_image_quality=88, export_optimize_animation_size=True)
