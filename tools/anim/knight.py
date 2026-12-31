"""Arthur's rig: the sword leads and both fists stay on its hilt, so it is the sword that is keyed and the arms follow. In the game the hands are closed on the hilt by src/grip.ts; the arms here show whether they reach."""
import base64, json, math, os, struct, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix, Quaternion, Vector
from rig import AHEAD, B, RIGHT, Rig, UP, V, lean

PALM, APART = 4.2, 8.2                      # from a wrist to the middle of its fist, and from one fist to the other (src/body.ts)
BONE = Matrix.Rotation(.36, 3, 'Z')         # the game's bone for his sword lies this far off the blade (LINE in src/grip.ts)


def along(keys, f, i=None):
    """A line of keys, smooth and never past any of them."""
    k = sorted(keys); v = lambda n: keys[n] if i is None else keys[n][i]
    if f <= k[0]: return v(k[0])
    if f >= k[-1]: return v(k[-1])
    a = max(n for n in k if n <= f); b = min(n for n in k if n > f); t = (f - a) / (b - a); return v(a) + (v(b) - v(a)) * t * t * (3 - 2 * t)


class Knight(Rig):
    def __init__(self, bones_json, name, length, staff=False):
        # Mary's staff: her left fist is a forearm's length further along it, toward the crook, and the game's own bone for it points along it
        self.apart = lambda f: -14 if staff else APART; self.bone = Matrix.Rotation(math.pi / 2, 3, 'Z') if staff else BONE
        d = json.load(open(bones_json)); turned = Matrix(((0, 1, 0, 0), (-1, 0, 0, -PALM), (0, 0, 1, 0), (0, 0, 0, 1)))      # the blade runs along the hole of the fist
        d['grip'] = [v for r in turned for v in r]; own = bones_json + '.orc'; json.dump(d, open(own, 'w')); super().__init__(own, name, length); os.remove(own)
        self.pb['sword'].constraints.remove(self.held); self.loose = None      # where his left hand is when it lets go of the hilt, and how much it holds (`loose` in play)
        for o in [o for o in bpy.data.objects if o.name.startswith('bow shape')]: bpy.data.objects.remove(o)
        bpy.context.view_layer.objects.active = self.ob; bpy.ops.object.mode_set(mode='EDIT'); eb = self.ob.data.edit_bones; eb['sword'].parent = eb['chest']
        for s in 'LR': eb[f'hand_ik.{s}'].parent = eb['sword']
        for n in ('bow', 'sheath'): eb.remove(eb[n])
        bpy.ops.object.mode_set(mode='POSE'); self.pb = self.ob.pose.bones; bpy.context.view_layer.update()

    def shoulders(self): return self.at('chest') + self.turn('chest') @ V((0, 9, 0))

    def sword(self, f, x, y, z, out, up, edge=0):
        """The right fist, from between his shoulders (ahead, up, to his right), and the blade as in src/school.ts: how far to his left it points, how far up, and how its edge is turned (0 down, 1.57 to his left)."""
        self.sc.frame_set(math.floor(f), subframe=f % 1)
        q = Quaternion(UP, out) @ Quaternion(RIGHT, up) @ Quaternion(AHEAD, edge)
        self.lay(f, self.shoulders() + V((x, y, z)), Matrix((q @ V((0, -1, 0)), q @ AHEAD, q @ V((0, 0, 1)))).transposed())

    def lay(self, f, at, m3):
        """The same with the right fist anywhere and the weapon turned as the columns say: its edge, its length, and across."""
        if self.apart(f) < 0:                # a hand far along the weapon: what it cannot reach comes nearer to it
            l = self.at('upper.L'); most = (self.rest['fore.R'] - self.rest['upper.R']).length + (self.rest['hand.R'] - self.rest['fore.R']).length + PALM * .55
            for _ in range(3): d = at - m3.col[1] * self.apart(f) - l; at = at - d.normalized() * max(0, d.length - most)
        m = (B @ m3).to_4x4(); m.translation = B @ at; self.pb['sword'].matrix = m; bpy.context.view_layer.update(); self.pin('sword', f, 'location', 'rotation_quaternion')
        blade = m3.col[1]; C = self.turn('chest')
        for s, d in (('R', 1), ('L', -1)):
            goal = at - blade * (0 if s == 'R' else self.apart(f)); sh = self.at(f'upper.{s}'); wrist = goal.copy(); most = (self.rest['fore.R'] - self.rest['upper.R']).length + (self.rest['hand.R'] - self.rest['fore.R']).length
            for _ in range(4):
                n = (C.transposed() @ (wrist - sh)).normalized(); e = C @ (V((.9, -.4, -.15 * d)).normalized().rotation_difference(n) @ V((-.25, -.85, .5 * d)))
                l = min(most - .15, (wrist - sh).length); a = most / 2; w = (wrist - sh).normalized(); e = (e - w * e.dot(w)).normalized(); elbow = sh + w * l / 2 + e * math.sqrt(max(0, a * a - l * l / 4)); fore = (wrist - elbow).normalized()
                hy = -(fore - blade * fore.dot(blade)); hy.normalize(); turn = Matrix((blade, hy, blade.cross(hy))).transposed(); wrist = goal + turn @ V((0, PALM, 0))
            if (wrist - sh).length > most: print(f'  {f}: hand {s} is {(wrist - sh).length - most:.1f} out of reach')
            self.hand(f, s, wrist, turn, e, False); self.pin(f'hand_ik.{s}', f, 'location', 'rotation_quaternion'); self.pin(f'fore_pole.{s}', f, 'location')

    def free(self, left, holds, ends):
        """His left hand off the hilt: `left` is where its wrist is, from between his shoulders, and `holds` how much of the hilt it has (0 to 1)."""
        self.loose = lambda f: (*[along(left, f, i) for i in range(3)], along(holds, f)); was = {}
        for f in range(0, ends + 1, 2): self.sc.frame_set(f); was[f] = self.at('hand_ik.L')
        for f, at in was.items():
            x, y, z, two = self.loose(f); self.sc.frame_set(f); goal = (self.shoulders() + self.turn('chest') @ V((x, y, z))).lerp(at, two); self.put('hand_ik.L', goal); self.pin('hand_ik.L', f, 'location')

    def save(self, out, blend, strike, rec, tail, every=1):
        names = [b['name'] for b in self.d['bones']]; rows, hilts, offs, tip, fast, keen = [], [], [], None, [], []; worst = {}
        for f in range(0, self.len + 1, every):
            self.sc.frame_set(f); w = {n: self.turn(n) for n in names}; p = self.at('pelvis') * 256; row = [round(p.x), round(p.y), round(p.z), 32767]
            def whole(q, last): q = -q if last and sum(a * b for a, b in zip((q.x, q.y, q.z, q.w), last)) < 0 else q; return [round(c * 32767) for c in (q.x, q.y, q.z, q.w)]
            for n in names: row += whole(((w[self.up[n]].transposed() if self.up[n] else Matrix.Identity(3)) @ w[n]).to_quaternion(), rows and rows[-1][len(row):len(row) + 4])
            C, S, at = w['chest'], self.turn('sword'), self.at('sword'); rows.append(row); h = C.transposed() @ (at - self.at('chest')) * 256
            hilts.append([round(h.x), round(h.y), round(h.z)] + whole((C.transposed() @ S @ self.bone).to_quaternion(), hilts and hilts[-1][3:]))
            x, y, z, two = self.loose(f) if self.loose else (0, 0, 0, 1); offs += [round(x * 256), round(y * 256), round(z * 256), round(two * 32767), round(max(0, min(1, (APART - self.apart(f)) / (APART + 22))) * 32767)]
            for s in 'LR':
                for k, v in ((f'wrist {s}', self.wrist(s)), (f'hand {s} off', (self.at(f'hand.{s}') - self.at(f'hand_ik.{s}')).length), (f'foot {s} off', (self.at(f'foot.{s}') - self.at(f'foot_ik.{s}')).length)):
                    if v > worst.get(k, (0, 0))[0]: worst[k] = (v, f)
            t = at + S.col[1] * 46
            if tip is not None:
                fast.append((t - tip).length * 60 / 40 / every)
                if strike <= f <= rec + 1: g = t - tip; g = g - S.col[1] * g.dot(S.col[1]); g.length > .5 and keen.append(round(math.degrees(min(g.angle(S.col[0]), g.angle(-S.col[0])))))   # either edge will do
            tip = t
        print('worst:', '  '.join(f'{k} {v:.1f} at {f}' for k, (v, f) in worst.items())); print('edge off its way:', keen); print('tip, m/s:', ' '.join(f'{v:.0f}' for v in fast))
        pack = lambda rows: base64.b64encode(struct.pack(f'<{len(rows) * len(rows[0])}h', *[max(-32768, min(32767, v)) for r in rows for v in r])).decode()
        more = (f" every: {every}," if every > 1 else ''), (f", off: '{pack([offs])}'" if self.loose or any(offs[4::5]) else '')
        open(out, 'w').write(f"// Made in Blender by tools/anim/make.sh {self.name}. Do not edit it by hand.\nexport default {{ frames: {len(rows)}, strike: {strike}, rec: {rec}, tail: {tail},{more[0]} data: '{pack(rows)}', hilt: '{pack(hilts)}'{more[1]} }};\n")
        if blend: self.sc.frame_set(0); bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(blend), compress=True)
        print(out, os.path.getsize(out), 'bytes')


def meshy(R, L, hips, chest, head, right, left, end):
    """The body of Meshy's movement over ours (body_of.py), at every frame of the game."""
    row = lambda keys, f: tuple(along(keys, f, i) for i in range(len(next(iter(keys.values()))))); got = {f: L.lay(f, row(hips, f), row(chest, f), row(head, f), dict(R=row(right, f), L=row(left, f))) for f in range(end + 1)}
    if L.loop: got[L.loop[1]] = got[L.loop[0]]
    if L.way: got[40] = got[0]
    for f, (at, turn, feet) in got.items(): R.sc.frame_set(f); r = R.rest['pelvis']; R.pose('pelvis', r + at, turn['hips']); R.pin('pelvis', f, 'location', 'rotation_quaternion')
    for f, (at, turn, feet) in got.items(): a, b = turn['hips'], turn['chest']; R.sc.frame_set(f); R.pose('spine', R.at('spine'), a.slerp(b if a.dot(b) >= 0 else -b, .55)); R.pin('spine', f, 'rotation_quaternion')
    for n in ('chest', 'head'):
        for f, (at, turn, feet) in got.items(): R.sc.frame_set(f); R.pose(n, R.at(n), turn[n]); R.pin(n, f, 'rotation_quaternion')
    for f, (at, turn, feet) in got.items():
        for s, d in (('R', 1), ('L', -1)): x, z, y, toe, out = feet[s]; R.foot(f, s, x, z * d, y, -out * d, toe)


def ours(R, hips, chest, head, right, left):
    for f, (x, y, z, *turn) in hips.items(): R.hips(f, x, y, z, *turn)
    R.ease('pelvis'); keys = sorted(hips)
    def yaw(f): a = max(k for k in keys if k <= f); b = min(k for k in keys if k >= f); return hips[a][3] if a == b else hips[a][3] + (hips[b][3] - hips[a][3]) * (f - a) / (b - a)
    for f, (y, p, r) in chest.items(): R.bend(f, 'spine', (y + yaw(f)) / 2, p * .6, r * .6)
    R.ease('spine')
    for n, line in (('chest', chest), ('head', head)):
        for f, k in line.items(): R.bend(f, n, *k)
        R.ease(n)
    for s, d, feet in (('R', 1, right), ('L', -1, left)):
        for f, (x, z, y, toe, out) in feet.items(): R.foot(f, s, x, z * d, y, -out * d, toe)
    R.ease('foot_ik.L', 'foot_ik.R', 'shin_pole.L', 'shin_pole.R')


def play(hips, chest, head, right, left, sword, end=46, strike=12, rec=18, tail=36, apart=None, staff=False, left_hand=None, holds=None, every=1):
    """hips: ahead, up, to the right, yaw, pitch, roll. chest and head: yaw, pitch, roll. Feet: ahead, to its own side, up, toes lifted, toes turned out. sword: see Knight.sword."""
    name = os.path.basename(sys.argv[2]).removesuffix('.ts'); R = Knight(sys.argv[1], name, end, staff); R.apart = apart or R.apart
    from body_of import LAID, Laid
    if not staff and name.split('_')[1] in LAID: meshy(R, Laid(name.split('_')[1]), hips, chest, head, right, left, end)
    else: ours(R, hips, chest, head, right, left)
    for f, k in sword.items(): R.sword(f, *k)
    R.ease('sword', 'hand_ik.L', 'hand_ik.R', 'fore_pole.L', 'fore_pole.R', handle='AUTO')
    if left_hand: R.free(left_hand, holds or {0: 0}, end)
    R.save(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None, strike, rec, tail, every)
