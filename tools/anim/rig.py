"""The game's skeleton in Blender, with handles to pose it by, and the way back into the game.

Places and directions are given as in the game: x ahead, y up, z to her right, in the figure's own units, from the ground under her.
A move (see lilith_draw.py) makes a Rig, keys the trunk and feet, then the hands, and calls save(). Feet and hands are placed and Blender's IK bends knees and elbows.
"""
import base64, json, math, os, sys
import bpy
from bpy_extras import anim_utils
from mathutils import Matrix, Quaternion, Vector

V = Vector
B = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))          # from the game's axes to Blender's
UP, AHEAD, RIGHT = V((0, 1, 0)), V((1, 0, 0)), V((0, 0, 1))
# Which way the game's axes point along each Blender bone (its Y runs along the bone).
TRUNK = Matrix(((0, 0, -1), (0, 1, 0), (1, 0, 0)))      # columns: the game's x, y, z in the bone's own axes
LIMB = Matrix(((0, 0, 1), (0, -1, 0), (1, 0, 0)))
FOOT = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0)))
KIND = lambda n: FOOT if n.startswith(('foot',)) else LIMB if n.split('.')[0].removesuffix('_ik') in ('upper', 'fore', 'hand', 'thigh', 'shin') else TRUNK


def lean(yaw, pitch, roll):
    """Lean first and then turn, the same as `lean` in src/body.ts: yaw turns left, pitch bends forward, roll leans right."""
    return Quaternion(RIGHT, -pitch) @ Quaternion(AHEAD, roll) @ Quaternion(UP, yaw)


def frame(blade, edge):
    y = V(blade).normalized(); x = V(edge); x = (x - y * x.dot(y)).normalized()
    return Matrix((x, y, x.cross(y))).transposed()


class Rig:
    def __init__(self, bones_json, name, length):
        self.d = d = json.load(open(bones_json)); self.name = name; self.len = length
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.sc = sc = bpy.context.scene; sc.render.fps = 60; sc.frame_start = 0; sc.frame_end = length
        self.rest = {b['name']: V(b['at']) for b in d['bones']}; self.up = {b['name']: b['parent'] for b in d['bones']}
        self.mat = lambda k: Matrix([d[k][i * 4:i * 4 + 4] for i in range(4)])
        arm = bpy.data.armatures.new('Skeleton'); self.ob = ob = bpy.data.objects.new(name.title(), arm); sc.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
        bpy.ops.object.mode_set(mode='EDIT'); eb = arm.edit_bones; r = self.rest

        def make(n, a, b, kind, parent=None, deform=True):
            e = eb.new(n); e.head = B @ V(a); e.tail = B @ V(b); e.use_deform = deform
            e.align_roll(B @ (UP if kind is FOOT else AHEAD)); e.parent = eb[parent] if parent else None; return e
        # The trunk, then arms and legs. IK needs to know which way a straight limb bends, so elbows and knees are a hair out of line.
        make('pelvis', r['pelvis'], r['spine'], TRUNK); make('spine', r['spine'], r['chest'], TRUNK, 'pelvis'); make('chest', r['chest'], V((0, r['upper.R'].y + 6, 0)), TRUNK, 'spine'); make('head', r['head'], r['head'] + V((0, 16, 0)), TRUNK, 'chest')
        out = 0.35
        for s in 'LR':
            for a, b, c, at, way, end in (('upper', 'fore', 'hand', 'chest', -1, V((0, -7, 0))), ('thigh', 'shin', 'foot', 'pelvis', 1, V((9, 0, 0)))):
                p, q, e = r[f'{a}.{s}'], r[f'{b}.{s}'], r[f'{c}.{s}']; l1, l2 = (q - p).length, (e - q).length
                q = V((p.x + way * out, p.y - math.sqrt(l1 * l1 - out * out), p.z)); e = V((p.x, q.y - math.sqrt(l2 * l2 - out * out), p.z))
                make(f'{a}.{s}', p, q, LIMB, at); make(f'{b}.{s}', q, e, LIMB, f'{a}.{s}'); make(f'{c}.{s}', e, e + end, FOOT if c == 'foot' else LIMB, f'{b}.{s}')
                make(f'{c}_ik.{s}', e, e + end * 1.5, FOOT if c == 'foot' else LIMB, 'chest' if c == 'hand' else None, False)
                pole = q + V((way * 40, 0, 0)); make(f'{b}_pole.{s}', pole, pole + V((0, 5, 0)), TRUNK, 'chest' if c == 'hand' else None, False)
        for n, parent, m in (('sheath', 'pelvis', self.mat('sheath')), ('sword', 'hand.R', self.mat('grip')), ('bow', 'hand.L', self.mat('bow'))):
            m = Matrix.Translation(r[parent]) @ m; e = eb.new(n); e.head = B @ m.translation; e.tail = B @ (m @ V((0, 20, 0))); e.align_roll(B @ m.to_3x3().col[2]); e.parent = eb[parent]; e.use_deform = n != 'sheath'
        bpy.ops.object.mode_set(mode='POSE'); self.pb = pb = ob.pose.bones
        for p in pb: p.rotation_mode = 'QUATERNION'
        for s in 'LR':
            for a, b, c in (('upper', 'fore', 'hand'), ('thigh', 'shin', 'foot')):
                k = pb[f'{b}.{s}'].constraints.new('IK'); k.target = ob; k.subtarget = f'{c}_ik.{s}'; k.pole_target = ob; k.pole_subtarget = f'{b}_pole.{s}'; k.chain_count = 2; k.use_stretch = False; k.iterations = 200
                k = pb[f'{c}.{s}'].constraints.new('COPY_ROTATION'); k.target = ob; k.subtarget = f'{c}_ik.{s}'
        k = self.held = pb['sword'].constraints.new('COPY_TRANSFORMS'); k.name = 'in the scabbard'; k.target = ob; k.subtarget = 'sheath'
        self.poles(); self.body()

    def poles(self):
        """Blender measures the pole's angle from the bone's own axes; the right one of four is found by trying."""
        for s in 'LR':
            for b, end, to, pole in (('fore', 'hand', V((14, -14, 0)), V((-30, -30, 0))), ('shin', 'foot', V((0, 14, 0)), V((40, 0, 0)))):
                k = self.pb[f'{b}.{s}'].constraints['IK']; best = None
                self.put(f'{end}_ik.{s}', self.rest[f'{end}.{s}'] + to); self.put(f'{b}_pole.{s}', self.rest[f'{b}.{s}'] + pole)
                for a in (0, 90, 180, -90):
                    k.pole_angle = math.radians(a); bpy.context.view_layer.update(); d = (self.at(f'{b}.{s}') - self.rest[f'{b}.{s}']).dot(pole.normalized())
                    if best is None or d > best[0]: best = (d, a)
                k.pole_angle = math.radians(best[1])
        for p in self.pb: p.matrix_basis = Matrix()
        bpy.context.view_layer.update()

    # ---- Reading and posing, in the game's terms.
    def at(self, n): return B.transposed() @ self.pb[n].matrix.translation
    def turn(self, n):
        """How a bone is turned in the figure, as the game counts it: nothing when it stands as at rest."""
        return B.transposed() @ self.pb[n].matrix.to_3x3().normalized() @ (KIND(n) if n not in ('sword', 'sheath', 'bow') else Matrix.Identity(3))
    def pose(self, n, at, q):
        m = (B @ q.to_matrix() if isinstance(q, Quaternion) else B @ q) @ KIND(n).transposed(); m = m.to_4x4(); m.translation = B @ V(at); self.pb[n].matrix = m; bpy.context.view_layer.update()
    def put(self, n, at): m = self.pb[n].matrix.copy(); m.translation = B @ V(at); self.pb[n].matrix = m; bpy.context.view_layer.update()
    def pin(self, n, f, *what):
        p = self.pb[n]
        for w in what:
            if w == 'rotation_quaternion':
                was = getattr(self, 'last', None) or {}; self.last = was
                if n in was and was[n].dot(p.rotation_quaternion) < 0: p.rotation_quaternion = -p.rotation_quaternion
                was[n] = p.rotation_quaternion.copy()
            p.keyframe_insert(w, frame=f, group=n)

    # ---- Keys. Each takes the frame first; parts may be keyed at different frames, so that one leads and another follows.
    def hips(self, f, x=0, y=0, z=0, yaw=0, pitch=0, roll=0):
        self.sc.frame_set(math.floor(f), subframe=f % 1); r = self.rest['pelvis']; self.pose('pelvis', (r.x + x, r.y + y, r.z + z), lean(yaw, pitch, roll)); self.pin('pelvis', f, 'location', 'rotation_quaternion')
    def bend(self, f, n, yaw=0, pitch=0, roll=0):
        """The spine, the chest or the head, measured from the way she faces and not from what it hangs on."""
        self.sc.frame_set(math.floor(f), subframe=f % 1); self.pose(n, self.at(n), lean(yaw, pitch, roll)); self.pin(n, f, 'rotation_quaternion')
    def shoulder(self, f, x=0, y=0, z=0):
        """Her right shoulder drawn in from where it is at rest, in the chest's own directions: the blade of it slides toward her spine at full draw."""
        self.sc.frame_set(math.floor(f), subframe=f % 1); c = self.pb['chest'].matrix.copy(); at = self.at('chest') + self.turn('chest') @ (self.rest['upper.R'] - self.rest['chest'] + V((x, y, z))); self.put('upper.R', at); self.pb['upper.R'].keyframe_insert('location', frame=f, group='upper.R'); self.wings = True
    def foot(self, f, s, x, z, y=0, yaw=0, toe=0, knee=None):
        """Where an ankle is, `y` above where it stands on the ground; `yaw` turns the toes to her left, `toe` lifts them, and `knee` is the way the knee points."""
        self.sc.frame_set(math.floor(f), subframe=f % 1); y += self.rest[f'foot.{s}'].y; self.pose(f'foot_ik.{s}', (x, y, z), Quaternion(UP, yaw) @ Quaternion(RIGHT, toe)); self.pin(f'foot_ik.{s}', f, 'location', 'rotation_quaternion')
        k = V(knee) if knee else Quaternion(UP, yaw) @ V((1, 0, 0)); hip = self.at(f'thigh.{s}'); mid = (hip + V((x, y, z))) / 2; self.put(f'shin_pole.{s}', mid + k.normalized() * 60); self.pin(f'shin_pole.{s}', f, 'location')
    def hand(self, f, s, at, turn, elbow, keep=True):
        """A wrist and how the hand is turned (a 3x3), with the way the elbow points."""
        self.sc.frame_set(math.floor(f), subframe=f % 1); at = V(at); sh = self.at(f'upper.{s}'); far = (at - sh).length; most = (self.rest[f'fore.{s}'] - self.rest[f'upper.{s}']).length + (self.rest[f'hand.{s}'] - self.rest[f'fore.{s}']).length - .15
        if far > most and keep: print(f'  {f}: hand {s} is {far - most:.1f} out of reach'); at = sh + (at - sh) * (most / far)
        self.pose(f'hand_ik.{s}', at, turn); keep and self.pin(f'hand_ik.{s}', f, 'location', 'rotation_quaternion'); n = (at - sh).normalized(); e = V(elbow).normalized(); e = (e - n * e.dot(n)).normalized(); self.put(f'fore_pole.{s}', (sh + at) / 2 + e * 45); keep and self.pin(f'fore_pole.{s}', f, 'location')
    def held_by(self, f, s, at, main, other, lies, elbow, free=80):
        """Lay something in a hand. `main` is the way it points; if `other`, the way its edge or belly faces, is left out, it is turned so that the wrist bends least."""
        for _ in range(3 if other is None else 1):
            if other is None:
                fore = -(self.turn(f'fore.{s}').col[1]); y = V(main).normalized(); x = fore - y * fore.dot(y); x = x if x.length > 0.05 else V((0, -1, 0))
            else: x = other
            m = frame(main, x).to_4x4(); m.translation = V(at); h = m @ lies; best = None; sh = self.at(f'upper.{s}'); n = (h.translation - sh).normalized(); e = V(elbow).normalized(); e = (e - n * e.dot(n)).normalized()
            for a in range(-free, free + 1, 20):   # the elbow goes where the wrist bends least, not too far from where it was asked to be
                way = Quaternion(n, math.radians(a)) @ e; self.hand(f, s, h.translation, h.to_3x3(), way, False); bpy.context.view_layer.update(); cost = max(0, self.wrist(s) - 30) + abs(a) * .3
                if best is None or cost < best[0]: best = (cost, way)
            self.hand(f, s, h.translation, h.to_3x3(), best[1])
        if self.wrist(s) > 62: print(f'  {f}: wrist {s} bent {self.wrist(s):.0f}')
    def wrist(self, s): return math.degrees(self.turn(f'fore.{s}').col[1].angle(self.turn(f'hand.{s}').col[1]))
    def sword(self, f, at, blade, edge, elbow, free=80):
        """The middle of the fist, the way the blade points and the way its edge does."""
        self.sc.frame_set(math.floor(f), subframe=f % 1); self.held_by(f, 'R', at, blade, edge, self.mat('grip').inverted(), elbow, free)
    def scabbard(self, f, out=0, elbow=(0.35, -0.35, 0.8)):
        """Her hand on the sword as it hangs at her hip, or drawn `out` along it."""
        self.sc.frame_set(math.floor(f), subframe=f % 1); p = Matrix.Translation(self.at('pelvis')) @ self.turn('pelvis').to_4x4() @ self.mat('sheath'); y = p.to_3x3().col[1]; self.sword(f, p.translation - y * out, y, p.to_3x3().col[0], elbow, 0)
    def bow(self, f, at, stave, elbow, belly=None, raked=True):
        """The middle of her left fist, the way the upper end of the bow points, and the way an arrow would fly. `raked=False` leaves her fist square to that and lets the bow lie in it as it will, for when it only hangs."""
        self.sc.frame_set(math.floor(f), subframe=f % 1); self.held_by(f, 'L', at, stave, belly, ((self.mat('bow') @ Matrix.Translation(V((20, 0, -1.5)))) if raked else Matrix.Translation(V((0.2, -6.6, 1.3))) @ Quaternion(RIGHT, -math.pi / 2).to_matrix().to_4x4()).inverted(), elbow)
    def drawn(self, f, out): self.held.influence = 1 - out; self.held.keyframe_insert('influence', frame=f)

    def string(self, f, held):
        """Whether her fingers have the string of the bow."""
        self.ob['string'] = float(held); self.ob.keyframe_insert('["string"]', frame=f)

    def curves(self):
        a = self.ob.animation_data; return anim_utils.action_get_channelbag_for_slot(a.action, a.action_slot).fcurves
    def ease(self, *who, handle='AUTO_CLAMPED'):
        """How the curves run through their keys: AUTO goes smoothly through, AUTO_CLAMPED never overshoots."""
        for c in self.curves():
            if any(f'"{n}"' in c.data_path for n in who):
                for k in c.keyframe_points: k.interpolation = 'BEZIER'; k.handle_left_type = k.handle_right_type = handle
                c.update()

    # ---- Something to look at in Blender: plain limbs, the sword and the bow. The painted figure is only in the game.
    def body(self):
        col = bpy.data.materials.new('Cloth'); col.diffuse_color = (0.86, 0.8, 0.68, 1); steel = bpy.data.materials.new('Steel'); steel.diffuse_color = (0.6, 0.65, 0.72, 1)
        def rod(bone, a, b, r, mat=col, flat=1.0):
            a, b = B @ V(a), B @ V(b); n = (b - a).length; bpy.ops.object.mode_set(mode='OBJECT') if bpy.context.object and bpy.context.object.mode != 'OBJECT' else None
            bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=1); o = bpy.context.object; o.scale = (r * flat, r, n / 2 + r * 0.5); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (b - a).to_track_quat('Z', 'Y'); o.location = (a + b) / 2; o.data.materials.append(mat); bpy.context.view_layer.update()
            w = o.matrix_world.copy(); o.parent = self.ob; o.parent_type = 'BONE'; o.parent_bone = bone; bpy.context.view_layer.update(); o.matrix_world = w; o.name = bone + ' shape'; o.hide_select = True
        r = self.rest; rod('pelvis', r['pelvis'] + V((0, -2, -5)), r['pelvis'] + V((0, -2, 5)), 7); rod('spine', r['spine'], r['chest'], 8); rod('chest', r['chest'] + V((0, 6, -6)), r['chest'] + V((0, 6, 6)), 9); rod('head', r['head'], r['head'] + V((2, 12, 0)), 6.5)
        for s in 'LR':
            for a, b, k in (('upper', 'fore', 3.6), ('fore', 'hand', 3), ('thigh', 'shin', 5.4), ('shin', 'foot', 4)): rod(f'{a}.{s}', r[f'{a}.{s}'], r[f'{b}.{s}'], k)
            rod(f'hand.{s}', r[f'hand.{s}'], r[f'hand.{s}'] + V((0, -5, 0)), 2.8); rod(f'foot.{s}', r[f'foot.{s}'] + V((-3, -2, 0)), r[f'foot.{s}'] + V((9, -3, 0)), 2.6)
        g = Matrix.Translation(r['hand.R']) @ self.mat('grip'); rod('sword', g @ V((0, 5, 0)), g @ V((0, 50, 0)), 1.4, steel, 0.3); rod('sword', g @ V((0, -6, 0)), g @ V((0, 4, 0)), 1.1); b = Matrix.Translation(r['hand.L']) @ self.mat('bow')
        for d in (-1, 1): rod('bow', b @ V((20, 0, -1.5)), b @ V((16, 24 * d, -1.5)), 1.3); rod('bow', b @ V((16, 24 * d, -1.5)), b @ V((7, 40.9 * d, -1.5)), 1)

    # ---- Out to the game.
    def real(self, every, what):
        """Both arms made anew by limbs.py, so that no joint goes past what a body can do while the sword keeps to its keys. The handles in the .blend stay as they were keyed. With the bow only the drawing arm is, and its fingers stay where they are on the string."""
        import numpy as np, limbs
        F = range(0, self.len + 1, every); got = {}; A = np.array; m = lambda q: A([list(r) for r in q])
        for f in F:
            self.sc.frame_set(f)
            for n in ('chest', 'hand.L', 'hand.R'): got.setdefault(n, []).append(m(self.turn(n)))
            for s in 'LR':
                for n in ('upper', 'fore', 'hand'): got.setdefault(f'{n}.{s} at', []).append(list(self.at(f'{n}.{s}')))
        g = {k: A(v) for k, v in got.items()}; r = {k: A(v) for k, v in self.rest.items()}; out = dict(turns={}, miss={}, gave={}); G = m(self.mat('grip'))
        for s in 'LR' if what == 'sword' else 'R':
            hold = G[:3, 3] if s == 'R' and what == 'sword' else A([1.5, -7.6, -1.5]) if s == 'R' else A([.2, -6.6, 1.3]); lies = G[:3, :3] if s == 'R' else np.eye(3); l1, l2 = np.linalg.norm(r[f'fore.{s}'] - r[f'upper.{s}']), np.linalg.norm(r[f'hand.{s}'] - r[f'fore.{s}'])
            n = len(g['chest']) - 1; loop = (lambda x: np.concatenate([x[:-1], x[:-1], x])) if what == 'bow' else (lambda x: x)      # a shot goes round and round
            up, fore, hand, rake, roll, gave, miss, at = [x[n:2 * n + 1] if what == 'bow' else x for x in limbs.solve(*[loop(g[k]) for k in (f'upper.{s} at', 'chest', f'hand.{s}', f'hand.{s} at', f'fore.{s} at')], l1, l2, hold, lies, s == 'R', s == 'R' and what == 'sword', 4 if what == 'bow' else .25)]; out['turns'] |= {f'upper.{s}': up, f'fore.{s}': fore, f'hand.{s}': hand}; out['gave'][s] = gave; out['miss'][s] = miss
            if s == 'R': out['sword'] = hand @ limbs.rz(rake) @ lies @ limbs.ry(roll); out['fist'] = at; out['grip'] = [round(v * 2500) for k in zip(rake, roll) for v in k]
        return out
    def ease_wrists(self, w):
        """For hands that hold nothing in particular (`mild`): where a hand is turned further than a body can, it stops there. `less`: how much of the forearm's turning is kept."""
        import numpy as np, limbs
        for s in 'LR':
            f, h = (np.array([list(r) for r in w[f'{n}.{s}']]) for n in ('fore', 'hand')); tw, side, flex = (float(x) for x in limbs.bends(f, h)); was = self.twists.get(s, 0); tw += math.tau * round((was - tw) / math.tau); self.twists[s] = tw; tw *= getattr(self, 'less', {}).get(s, 1); lim = lambda v, a, b: max(math.radians(a), min(math.radians(b), v))
            w[f'hand.{s}'] = Matrix(limbs.build(f, *(np.array(v) for v in (lim(tw, -limbs.TWIST, limbs.TWIST), lim(side, -limbs.LITTLE, limbs.THUMB), lim(flex, -limbs.FLEX, limbs.FLEX)))).tolist())
    def save(self, out, blend, strike, rec, tail, every=1, what='sword'):
        """`every`: only each so many frames go to the game, which fills in the rest. `what` the hand held: with the bow, the fourth number of a row is whether she has the string."""
        names = [b['name'] for b in self.d['bones']]; rows = []; wing = []; worst = {}; tip = None; fast = []; keen = []; real = self.real(every, what) if what == 'sword' or self.name in ('lilith_shoot', 'lilith_star') else None
        for f in range(0, self.len + 1, every):
            self.sc.frame_set(f); w = {n: self.turn(n) for n in names}; real and w.update({n: Matrix(q[f // every].tolist()) for n, q in real['turns'].items()}); getattr(self, 'mild', False) and self.ease_wrists(w); p = self.at('pelvis') * 256; o = 1 - self.held.influence if what == 'sword' else next(c for c in self.curves() if 'string' in c.data_path).evaluate(f); row = [round(p.x), round(p.y), round(p.z), round(max(0, min(1, o)) * 32767)]
            for n in names:
                q = ((w[self.up[n]].transposed() if self.up[n] else Matrix.Identity(3)) @ w[n]).to_quaternion(); q = -q if rows and sum(a * b for a, b in zip((q.x, q.y, q.z, q.w), rows[-1][len(row):len(row) + 4])) < 0 else q; row += [round(c * 32767) for c in (q.x, q.y, q.z, q.w)]
            rows.append(row); g = self.turn('chest').transposed() @ (self.at('upper.R') - self.at('chest')) - (self.rest['upper.R'] - self.rest['chest']); wing += [round(c * 256) for c in g]
            for s in 'LR':
                fore = -(w[f'fore.{s}'].col[1]); wrist = math.degrees(fore.angle(-(w[f'hand.{s}'].col[1]))); miss = float(real['miss'][s][f // every]) if real and s in real['miss'] else (self.at(f'hand.{s}') - self.at(f'hand_ik.{s}')).length; foot = (self.at(f'foot.{s}') - self.at(f'foot_ik.{s}')).length
                for k, v in ((f'wrist {s}', wrist), (f'hand {s} off', miss), *([(f'{s} gave', float(real['gave'][s][f // every]))] if real and s in real['gave'] else []), (f'foot {s} off', foot)):
                    if v > worst.get(k, (0, 0))[0]: worst[k] = (v, f)
            S = Matrix(real['sword'][f // every].tolist()) if real else None; t = V(real['fist'][f // every].tolist()) + S.col[1] * 50 if what == 'sword' else self.at('hand.R')
            if tip is not None:
                fast.append((t - tip).length * 60 / 40 / every)
                if what == 'sword' and strike <= f <= rec + 1: g = t - tip; y = S.col[1]; g = g - y * g.dot(y); keen.append(round(math.degrees(min(g.angle(S.col[0]), g.angle(-S.col[0]))))) if g.length > 0.5 else None
            tip = t
        rows and what == 'bow' and print('seam:', max(abs(a - b) for a, b in zip(rows[0][4:], rows[-1][4:])) / 32767); print('worst:', '  '.join(f'{k} {v:.1f} at {f}' for k, (v, f) in worst.items())); print('edge off its way:', keen) if keen else None; print('tip or hand, m/s:', ' '.join(f'{v:.0f}' for v in fast))
        import struct
        data = base64.b64encode(struct.pack(f'<{len(rows) * len(rows[0])}h', *[max(-32768, min(32767, v)) for r in rows for v in r])).decode()
        wings = f", wing: '{base64.b64encode(struct.pack(f'<{len(wing)}h', *wing)).decode()}'" if getattr(self, 'wings', False) else ''
        if real and what == 'sword': wings += f", grip: '{base64.b64encode(struct.pack(f'<{len(real['grip'])}h', *real['grip'])).decode()}'"
        open(out, 'w').write(f'// Made in Blender by tools/anim/make.sh {self.name}. Do not edit it by hand.\nexport default {{ frames: {len(rows)}, strike: {strike}, rec: {rec}, tail: {tail},{f" every: {every}," if every > 1 else ""} data: \'{data}\'{wings} }};\n')
        if blend: self.sc.frame_set(0); bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(blend), compress=True)
        print(out, os.path.getsize(out), 'bytes')
