"""Puts Meshy's movements on the Green Knight's own bones, with his axe in both hands, and writes knight.glb: python3 -I tools/tower/green/move.py out.glb [names ...] (needs bpy; paint.py first).
The body goes as Meshy made it. The axe does not: its way is written here by hand (HAFT), after Le Jeu de la Hache, and the arms are worked out from it, so that both fists stay on the shaft. The guard is that of the queue: left leg ahead, the head of the axe high and back, the butt low in front. The blows are the tour de bras: the arms turn over, a step goes with it, and the shaft slides through the leading hand."""
import json, math, sys
from pathlib import Path
import bpy
from mathutils import Matrix, Quaternion as Q, Vector as V
HERE = Path(__file__).parent; P = 'mixamorig:'; OUT = sys.argv[1]
A = Matrix(((0, -1, 0), (0, 0, 1), (-1, 0, 0))); B = A.transposed()    # from Blender to ahead, up, right, and back
# When, the middle between the fists from his chest (ahead, up, right, as the chest is turned), where the head of the axe points, where its edge looks, how far apart the fists are.
GUARD = ((0.46, -0.03, 0.12), (-0.30, 0.80, 0.52), (0.75, 0.40, 0.1), 0.48)
HAFT = {
    'stand': [(0, *GUARD)],
    'walk': [(0, (0.36, -0.06, 0.06), (-0.10, 0.74, 0.62), (0.9, 0.1, 0.3), 0.50)],
    'charge': [(0, (0.26, -0.24, 0.22), (-0.72, 0.18, 0.62), (0.2, -0.9, 0.2), 0.48)],
    'sweep': [(0, *GUARD), (8, (0.30, 0.02, 0.22), (-0.62, 0.42, 0.66), (0.4, 0.2, 0.9), 0.50), (14, (0.30, 0.00, 0.26), (-0.70, 0.22, 0.70), (0.7, 0, 0.7), 0.48),
              (17, (0.46, -0.10, 0.06), (0.62, -0.02, 0.78), (0.78, 0, -0.62), 0.36), (19, (0.48, -0.12, -0.06), (0.97, -0.10, -0.10), (0.1, 0, -1), 0.30), (22, (0.36, -0.16, -0.22), (0.30, -0.12, -0.95), (-0.95, 0, -0.3), 0.32),
              (32, (0.34, -0.18, -0.22), (0.05, -0.16, -0.98), (-0.98, 0, 0), 0.34), (52, (0.36, -0.18, -0.16), (0.35, 0.1, -0.9), (-0.9, 0, -0.3), 0.38), (64, (0.38, -0.02, 0.0), (0.35, 0.92, -0.1), (0.9, -0.3, 0.2), 0.46), (76, *GUARD), (83, *GUARD)],
    'chop': [(0, *GUARD), (8, (0.34, 0.34, 0.10), (-0.42, 0.88, 0.16), (0.9, 0.42, 0), 0.46), (16, (0.26, 0.56, 0.06), (-0.82, 0.42, 0.10), (0.42, 0.9, 0), 0.40), (47, (0.24, 0.57, 0.05), (-0.88, 0.30, 0.08), (0.3, 0.95, 0), 0.38),
             (50, (0.40, 0.44, 0.03), (0.10, 0.99, 0.02), (0.99, -0.1, 0), 0.32), (52, (0.52, 0.12, 0.0), (0.88, 0.46, 0), (0.4, -0.9, 0), 0.28), (54, (0.50, -0.20, 0.0), (0.88, -0.46, 0), (-0.4, -0.9, 0), 0.28), (64, (0.48, -0.20, 0.0), (0.88, -0.46, 0), (-0.4, -0.9, 0), 0.30), (72, (0.40, -0.08, 0.04), (0.55, 0.62, 0.3), (0.8, -0.5, 0.1), 0.42), (83, *GUARD)],
    'doom': [(0, *GUARD), (12, (0.36, -0.10, 0.18), (-0.30, 0.66, 0.68), (0.8, 0.3, 0.3), 0.50), (30, (0.30, 0.50, 0.12), (-0.20, 0.97, 0.12), (0.97, 0.2, 0), 0.46), (40, (0.24, 0.58, 0.10), (-0.50, 0.85, 0.14), (0.85, 0.5, 0), 0.42), (93, (0.22, 0.59, 0.09), (-0.62, 0.77, 0.14), (0.77, 0.62, 0), 0.40),
             (96, (0.42, 0.42, 0.04), (0.20, 0.97, 0), (0.97, -0.2, 0), 0.34), (98, (0.54, 0.05, 0.0), (0.93, 0.30, 0), (0.3, -0.95, 0), 0.28), (100, (0.50, -0.22, 0.0), (0.92, -0.38, 0), (-0.38, -0.92, 0), 0.28), (126, (0.48, -0.22, 0.0), (0.92, -0.38, 0), (-0.38, -0.92, 0), 0.30), (143, (0.40, -0.08, 0.06), (0.4, 0.75, 0.4), (0.8, -0.4, 0.1), 0.44)],
}
LEFT = -0.60    # where the left fist lies on the shaft, from the middle of the axe; the right one is the gap above it

bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=str(HERE / 'rig.glb')); arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
for o in list(bpy.data.objects):
    if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
man = next(o for o in bpy.data.objects if o.type == 'MESH'); man.name = 'knight'; bpy.ops.import_scene.gltf(filepath=str(HERE / 'axe.glb')); axe = next(o for o in bpy.data.objects if o.type == 'MESH' and o is not man); axe.name = 'axe'
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT'); e = arm.data.edit_bones.new('axe'); e.head = (0, 0, 0); e.tail = (0, 0, 0.2); bpy.ops.object.mode_set(mode='OBJECT')
g = axe.vertex_groups.new(name='axe'); g.add(range(len(axe.data.vertices)), 1, 'REPLACE'); axe.parent = arm; axe.modifiers.new('a', 'ARMATURE').object = arm
for o, n in ((man, 'body'), (axe, 'haft')):
    i = bpy.data.images.load(str(HERE / f'{n}.webp')); m = o.data.materials[0]; m.name = n
    for t in m.node_tree.nodes:
        if t.type == 'TEX_IMAGE': t.image = i
bones = list(arm.data.bones); rest = {b.name: b.matrix_local.copy() for b in bones}; mum = {b.name: b.parent and b.parent.name for b in bones}; head = lambda n: rest[n].to_translation(); S = lambda n: P + n
order = []
def walk(b): order.append(b.name); [walk(c) for c in b.children]
[walk(b) for b in bones if not b.parent]
LEG = (head(S('LeftLeg')) - head(S('LeftUpLeg'))).length + (head(S('LeftFoot')) - head(S('LeftLeg'))).length; ANK = head(S('LeftFoot')).z
def turn(q): x, y, z, w = q; return (B @ Q((w, x, y, z)).to_matrix() @ A)
def aim(a, b): return a.normalized().rotation_difference(b.normalized()).to_matrix()
def bend(root, end, pole, l1, l2):
    """The joint between, when a limb goes from root to end and its joint points to pole."""
    d = end - root; n = min(max(d.length, abs(l1 - l2) + 1e-3), l1 + l2 - 1e-3); d = d.normalized(); a = (l1 * l1 - l2 * l2 + n * n) / (2 * n); h = math.sqrt(max(0, l1 * l1 - a * a)); p = pole - root; p -= d * p.dot(d); return root + d * a + p.normalized() * h, root + d * n
def limb(n, m, a, b, front, was=V((0, -1, 0))):
    """Turns a limb from how it lies at rest, so that its own front (`was`) looks where its joint points: the front of the thigh goes with the knee."""
    X = lambda d, q: Matrix((d, q, d.cross(q))).transposed(); d0 = (head(m) - head(n)).normalized(); f0 = (was - d0 * was.dot(d0)).normalized(); d1 = (b - a).normalized(); f1 = (front - d1 * front.dot(d1)).normalized(); return X(d1, f1) @ X(d0, f0).transposed()
def smooth(xs, n):
    for _ in range(n): xs = [xs[0]] + [xs[i - 1] * 0.25 + xs[i] * 0.5 + xs[i + 1] * 0.25 for i in range(1, len(xs) - 1)] + [xs[-1]]
    return xs
def haft(name, f):
    K = HAFT[name]
    if len(K) == 1 or f <= K[0][0]: k = K[0]; return V(k[1]), V(k[2]).normalized(), V(k[3]), k[4]
    if f >= K[-1][0]: k = K[-1]; return V(k[1]), V(k[2]).normalized(), V(k[3]), k[4]
    i = max(j for j in range(len(K)) if K[j][0] <= f); a, b = K[i], K[i + 1]; w = b[0] - a[0]; t = (f - a[0]) / w; t = t * t * (3 - 2 * t) if w > 5 else t
    return V(a[1]).lerp(V(b[1]), t), V(a[2]).normalized().slerp(V(b[2]).normalized(), t), V(a[3]).normalized().slerp(V(b[3]).normalized(), t, V(a[3]).normalized()), a[4] + (b[4] - a[4]) * t
def hand(s):
    """How a hand lies at rest: along the fingers, across them toward the thumb, and out of the palm. (The skeleton calls the finger beside the thumb the ring finger.)"""
    h, m = head(S(s + 'Hand')), head(S(s + 'HandMiddle1')); f = (m - h).normalized(); a = head(S(s + 'HandRing1')) - head(S(s + 'HandIndex1')); a = (a - f * a.dot(f)).normalized(); a = -a if a.dot(head(S(s + 'HandThumb1')) - m) < 0 else a; n = f.cross(a); tip = head(S(s + 'HandMiddle3')) - m; return f, a, n if n.dot(tip) > 0 else -n
HANDS = {s: hand(s) for s in ('Left', 'Right')}; print({s: [[round(x, 2) for x in v] for v in h] for s, h in HANDS.items()})
yaw0 = {s: math.atan2(*(lambda d: (d.x, -d.y))(head(S(s + 'ToeBase')) - head(S(s + 'Foot')))) for s in ('Left', 'Right')}
CHAINS = [[f'Bone_{n:03}' for n in c] for c in ((14, 13, 12, 11), (18, 17, 16, 15), (22, 21, 20, 19), (26, 25, 24, 23), (30, 29, 28, 27), (33, 32, 31), (37, 36, 35, 34), (41, 40, 39, 38))]

def clip(name):
    d = json.load(open(HERE / 'moves' / f'{name}.json')); F = d['frames']; low = sorted(min(r['ankleL'][1], r['ankleR'][1]) for r in F)[len(F) // 20]; go = B @ V(F[-1]['hip']) - B @ V(F[0]['hip']); act = bpy.data.actions.new(name); arm.animation_data_create(); arm.animation_data.action = act; gave = 0; lag = None; W = {}
    way = Matrix.Rotation(math.atan2(-go.x, -go.y) * (1 if name in ('walk', 'charge') else 0), 3, 'Z')    # those that go somewhere go straight ahead
    way = way.transposed() if (way @ go).x ** 2 > (way.transposed() @ go).x ** 2 else way; rows = []
    for r in F:
        L = lambda k: way @ (B @ (V(r[k]) - V((0, low, 0)))) * LEG + V((0, 0, ANK)); T = lambda k: way @ turn(r[k]) @ way.transposed(); rows.append((L, T, r))
    chests = smooth([V((*(way @ turn(r['chest']) @ way.transposed() @ V((0, -1, 0))).xy, 0)).normalized() for r in F], 3)
    for f, (L, T, r) in enumerate(rows):
        M = {}
        def put(n, rot, at): M[n] = Matrix.Translation(at) @ (rot @ rest[n].to_3x3()).to_4x4()
        def child(n): return M[mum[n]] @ rest[mum[n]].inverted() @ head(n)
        face = way @ Matrix.Identity(3)
        full = lambda k: T(k) @ way    # turned as the movement is, and by the way it goes
        put(S('Hips'), full('hips'), L('hip') - V((0, 0, 0.0))); a, b = full('hips').to_quaternion(), full('spine').to_quaternion(); put(S('Spine'), a.slerp(b, 0.5).to_matrix(), child(S('Spine'))); put(S('Spine1'), full('spine'), child(S('Spine1'))); put(S('Spine2'), full('chest'), child(S('Spine2')))
        c, h = full('chest').to_quaternion(), full('head').to_quaternion(); put(S('Neck'), c.slerp(h, 0.4).to_matrix(), child(S('Neck'))); put(S('Head'), h.to_matrix(), child(S('Head')))
        for s in ('Left', 'Right'):
            k = s[0]; u, l, t = S(s + 'UpLeg'), S(s + 'Leg'), S(s + 'Foot'); top = child(u); knee, end = bend(top, L('ankle' + k), L('knee' + k), (head(l) - head(u)).length, (head(t) - head(l)).length)
            fr = (knee - (top + end) / 2); toe = full('foot' + k) @ V((0, -1, 0)); fr = fr.normalized() * min(1, fr.length * 12) + toe * 0.35; put(u, limb(u, l, top, knee, fr), top); put(l, limb(l, t, knee, end, fr), knee); put(t, full('foot' + k) @ Matrix.Rotation(-yaw0[s], 3, 'Z'), end)
        # The axe, and his arms reaching for it.
        C, D, E, gap = haft(name, f); a = chests[f]; X = Matrix((a, V((0, 0, 1)), V((-a.y * -1, -a.x, 0)) * 1)).transposed(); X.col[2] = a.cross(V((0, 0, 1))); chest = M[S('Spine2')].to_translation(); mid = chest + X @ C; D = (X @ D).normalized(); E = X @ E; E = (E - D * E.dot(D)).normalized(); grips = {'Left': mid - D * gap / 2, 'Right': mid + D * gap / 2}
        for s in ('Left', 'Right'): n = S(s + 'Shoulder'); put(n, c.to_matrix(), child(n)); q = aim(M[n] .to_3x3() @ rest[n].to_3x3().transposed() @ (head(S(s + 'Arm')) - head(n)), grips[s] - child(n)).to_quaternion(); put(n, Q().slerp(q, 0.22).to_matrix() @ c.to_matrix(), child(n))
        arms = {}; shift = V()
        for go2 in range(12):
            miss = V()
            for s in ('Left', 'Right'):
                u, l, t = S(s + 'Arm'), S(s + 'ForeArm'), S(s + 'Hand'); top = child(u); l1, l2 = (head(l) - head(u)).length, (head(t) - head(l)).length; fw, side = arms.get(s, ((grips[s] - top).normalized(), None))[:2]; fw = (fw - D * fw.dot(D)).normalized(); palm = fw.cross(D) * (1 if HANDS[s][0].cross(HANDS[s][1]).dot(HANDS[s][2]) > 0 else -1); wrist = grips[s] + shift - fw * 0.1 + palm * 0.012
                pole = top + X @ V((-0.25, -0.75, 0.55 if s == 'Right' else -0.55)); el, end = bend(top, wrist, pole, l1, l2); miss += (end - wrist) * 0.5; arms[s] = ((end - el).normalized(), fw, palm, top, el, end, u, l, t)
            shift += miss
        gave = max(gave, shift.length)
        for s, (_, fw, palm, top, el, end, u, l, t) in arms.items():
            bow = lambda a, b, c: b - (a + (c - a) * ((b - a).dot(c - a) / (c - a).length_squared)); put(u, limb(u, l, top, el, bow(top, el, end), bow(head(u), head(l), head(t))), top); r0 = aim(head(t) - head(l), end - el); f0, ax, _n = HANDS[s]; up = D; fw2 = fw; X0 = Matrix((f0, ax, f0.cross(ax))).transposed(); X1 = Matrix((fw2, up, fw2.cross(up))).transposed(); hr = X1 @ X0.transposed(); q = (hr @ r0.transposed()).to_quaternion(); d1 = (end - el).normalized(); tw = 2 * math.atan2(V((q.x, q.y, q.z)).dot(d1), q.w); tw = (tw + math.pi) % (2 * math.pi) - math.pi; put(l, Matrix.Rotation(tw, 3, d1) @ r0, el); put(t, hr, end); W.setdefault(s, []).append(round(math.degrees(tw)))
            # Fingers close round the shaft, the thumb over them.
            for fi in ('Index', 'Middle', 'Ring', 'Thumb'):
                ang = 0
                for j in (1, 2, 3):
                    n = S(f'{s}Hand{fi}{j}'); ang += (48, 62, 48)[j - 1] if fi != 'Thumb' else (28, 22, 25)[j - 1]; axis = fw.cross(palm).normalized() if fi != 'Thumb' else (palm * 0.6 + fw.cross(palm) * 0.8).normalized() * 1; put(n, Matrix.Rotation(math.radians(ang), 3, axis) @ hr, child(n))
        z = D; x = -E; M['axe'] = Matrix.Translation(grips['Left'] + shift - D * LEFT) @ Matrix((x, z.cross(x), z)).transposed().to_4x4() @ rest['axe']
        # What hangs from his belt hangs down, gives way to his thighs, and lags behind.
        if lag is None: lag = {}
        for ch in CHAINS:
            side = 'Left' if head(ch[0]).x > 0.03 else 'Right' if head(ch[0]).x < -0.03 else None; hips = M[S('Hips')].to_3x3() @ rest[S('Hips')].to_3x3().transposed(); yaw = Q((0, 0, 1), math.atan2(hips[1][0], hips[0][0])).to_matrix(); th = M[S((side or 'Left') + 'UpLeg')].to_3x3() @ rest[S((side or 'Left') + 'UpLeg')].to_3x3().transposed(); front = head(ch[0]).y < 0; fwd = (th @ V((0, 0, -1))).dot(yaw @ V((0, -1, 0))); k = 0.8 if front == (fwd > 0) else 0.25; goal = yaw.to_quaternion().slerp(th.to_quaternion(), k * (1 if side else 0.5)); at = child(ch[0]) if ch[0] not in M else None
            for j, n in enumerate(ch):
                here = child(n); key = n; was, v = lag.get(key, (here.copy(), V())); push = (here - was); lag[key] = (here.copy(), v * 0.8 + push * 0.2); sw = lag[key][1]; dn = V((0, 0, -1)); q = aim(dn, dn - sw * (2.2 + j)).to_quaternion(); put(n, q.to_matrix() @ goal.to_matrix(), here)
        for n in order:
            if n not in M: M[n] = M[mum[n]] @ rest[mum[n]].inverted() @ rest[n] if mum[n] else rest[n].copy()
            loc = (rest[mum[n]].inverted() @ rest[n]).inverted() @ (M[mum[n]].inverted() @ M[n]) if mum[n] else rest[n].inverted() @ M[n]; pb = arm.pose.bones[n]; pb.rotation_mode = 'QUATERNION'; q = loc.to_quaternion(); old = clip.last.get(n); q = -q if old and old.dot(q) < 0 else q; clip.last[n] = q; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f)
            if n in (S('Hips'), 'axe') or n not in clip.still: pb.location = loc.to_translation(); pb.keyframe_insert('location', frame=f)
    print(name, len(F), 'frames; the axe gave way by', round(gave, 3), 'm; forearms turn', {k: (min(v), max(v)) for k, v in W.items()}); tr = arm.animation_data.nla_tracks.new(); tr.name = name; st = tr.strips.new(name, 0, act); arm.animation_data.action = None; tr.mute = True
clip.last = {}; clip.still = set(order) - {S('Hips'), 'axe'}
for n in sys.argv[2:] or HAFT: clip(n)
for t in arm.animation_data.nla_tracks: t.mute = False
bpy.context.scene.render.fps = 24
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animation_mode='NLA_TRACKS', export_image_format='WEBP', export_image_quality=88, export_optimize_animation_size=True)
