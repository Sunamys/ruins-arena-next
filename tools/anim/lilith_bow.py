"""Lilith with her bow: how she stands, walks and runs, and how she shoots.

stand   the pose of the owner's picture, alive: she breathes, her weight sinks a little deeper into the right hip and comes back, and once she looks about
walk    one whole stride, measured off the owner's moving picture of her from the side (tools/lilith/walk.gif, 30 December 2026): straight as a candle, chin level, long steps on nearly straight legs, sinking as each heel comes down and tall over the leg that carries her. Both arms swing long and straight from the shoulder, and the bow rocks with the left one, front tip up as it goes ahead and down as it goes back
run     the same walk at speed: hardly leaning, the arms as long, the bow rocking a little less
shoot   from one loose to the next, 36 frames or 0.6 s: see below
star    Starfall: two short draws, one after the other, the left arm never coming down

The shooting is Olympic recurve archery, as World Archery teaches it (Press Sheet 3, "A guide to recurve technique", 2016):
- the stance close to right angles to the target, feet as wide as the shoulders, upright, the face turned to the target;
- three fingers on the string, one above the arrow and two below;
- the bow comes up on its mark first, and the elbow draws back in line with the arrow, with the muscles of the back;
- the anchor: the hand sits under the chin and the string touches lips and nose (hers stands a little off it, by the owner's wish);
- the loose: the fingers let go, the hand runs on back along the neck, and the bow, which is not gripped, tips forward out of the hand.
An Olympic archer takes several seconds over all this. She has 0.6, so it runs together without a halt, and what is held is the anchor.

In stand and the ways of walking the legs are only here to be looked at: the game places the feet itself. 60 frames a second.
"""
import math, os, sys, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rig import Matrix, Rig, V
NAME = os.path.basename(sys.argv[2]).removesuffix('.ts'); MOVE = NAME.split('_')[1]
TAU = math.tau


class Bow(Rig):
    def hang(self, f, s, at, elbow, curl=(0, 0)):
        """A hand that hangs from its arm: it goes on the way the forearm goes, bent in by `curl` and turned by its second number."""
        self.sc.frame_set(math.floor(f), subframe=f % 1); import bpy
        self.hand(f, s, at, self.turn(f'fore.{s}'), elbow, False)
        for _ in range(2): bpy.context.view_layer.update(); self.hand(f, s, at, self.turn(f'fore.{s}') @ Matrix.Rotation(curl[0], 3, 'Z') @ Matrix.Rotation(curl[1], 3, 'Y'), elbow, False)
        self.hand(f, s, at, self.turn(f'fore.{s}') @ Matrix.Rotation(curl[0], 3, 'Z') @ Matrix.Rotation(curl[1], 3, 'Y'), elbow)
    def pull(self, f, at, along, thumb, elbow):
        """The hand that draws: `at` is where the arrow is nocked between her fingers, `along` the way they point, `thumb` the side the thumb is on. Without `at` the hand is on the string where it hangs at rest."""
        if at is None: self.sc.frame_set(math.floor(f), subframe=f % 1); at = self.at('bow') + self.turn('bow') @ V((7, 0, 0))
        if isinstance(at, Chin): self.sc.frame_set(math.floor(f), subframe=f % 1); at = self.at('head') + self.turn('head') @ V(at)
        y = -V(along).normalized(); x = V(thumb); x = (x - y * x.dot(y)).normalized(); m = Matrix((x, y, x.cross(y))).transposed()
        self.sc.frame_set(math.floor(f), subframe=f % 1); self.hand(f, 'R', V(at) - m @ V(HOOK), m, elbow)
    def level(self, f, s, x, z, long):
        """Where a wrist is, this far ahead and to the side, when the arm down to it is `long` of its whole length: 1 is dead straight."""
        self.sc.frame_set(math.floor(f), subframe=f % 1); sh = self.at(f'upper.{s}'); most = long * ((self.rest[f'fore.{s}'] - self.rest[f'upper.{s}']).length + (self.rest[f'hand.{s}'] - self.rest[f'fore.{s}']).length)
        return V((x, sh.y - math.sqrt(max(0, most ** 2 - (x - sh.x) ** 2 - (z - sh.z) ** 2)), z))
    def loop(self, *who):
        """The end runs on into the beginning."""
        for c in self.curves():
            if any(f'"{n}"' in c.data_path for n in who): c.modifiers.new('CYCLES')


HOOK = (1.5, -7.6, -1.5)      # where the arrow is nocked between the first finger and the second, from the wrist: the same in src/acts.ts
class Chin(tuple): """A place measured from where her neck begins, turned with her head."""
ALL = ('pelvis', 'spine', 'chest', 'head', 'foot_ik.L', 'foot_ik.R', 'shin_pole.L', 'shin_pole.R', 'hand_ik.L', 'hand_ik.R', 'fore_pole.L', 'fore_pole.R')


def play(end, hips, chest, head, left, right, bow, hand, held=None, every=1, loop=True, wing=None, long=None, strike=1, rec=2, tail=None, handle='AUTO_CLAMPED'):
    R = Bow(sys.argv[1], NAME, end)
    def yaw(f):
        a = max(k for k in hips if k <= f); b = min(k for k in hips if k >= f); return hips[a].get('yaw', 0) if a == b else hips[a].get('yaw', 0) + (hips[b].get('yaw', 0) - hips[a].get('yaw', 0)) * (f - a) / (b - a)
    for f, k in hips.items(): R.hips(f, **k)
    R.ease('pelvis', handle=handle)
    for f, (y, p, r) in chest.items(): R.bend(f, 'spine', (y + yaw(f)) / 2, p * .5, r * .3)
    R.ease('spine', handle=handle)
    for f, k in chest.items(): R.bend(f, 'chest', *k)
    R.ease('chest', handle=handle)
    for f, k in (wing or {}).items(): R.shoulder(f, *k)
    if wing: R.ease('upper.R', handle=handle)
    for f, k in head.items(): R.bend(f, 'head', *k)
    R.ease('head', handle=handle)
    for s, feet in (('L', left), ('R', right)):
        for f, (x, z, *k) in feet.items(): R.foot(f, s, x, z, **(k[0] if k else {}))
    for f, (at, *k) in bow.items():
        R.bow(f, at, *k, raked=MOVE in ('shoot', 'star', 'ready'))
        for _ in range(3 if long else 0):  # hold the fist where the arm is as straight as it should be
            R.sc.frame_set(math.floor(f), subframe=f % 1); w = R.at('hand_ik.L'); at = V(at) + V((0, R.level(f, 'L', w.x, w.z, long).y - w.y, 0)); R.bow(f, at, *k, raked=False)
    R.ease('hand_ik.L', 'fore_pole.L', handle=handle)
    if long: hand = {f: (kind, tuple(R.level(f, 'R', at[0], at[2], long)), *k) for f, (kind, at, *k) in hand.items()}
    for f, (kind, *k) in hand.items(): (R.pull if kind == 'pull' else lambda f, *k: R.hang(f, 'R', *k))(f, *k)
    R.ease('foot_ik.L', 'foot_ik.R', 'shin_pole.L', 'shin_pole.R', 'hand_ik.L', 'hand_ik.R', 'fore_pole.L', 'fore_pole.R', handle=handle)
    for f, o in (held or {0: 0, end: 0}).items(): R.string(f, o)
    for c in R.curves():
        if 'string' in c.data_path:
            for k in c.keyframe_points: k.interpolation = 'CONSTANT'
    if loop: R.loop(*ALL)
    R.save(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None, strike, rec, end if tail is None else tail, every, 'bow')


# ---- Standing: as in the picture. Her weight is on the right leg, that hip pushed out and the left one dropped, chin up, the bow low in her left hand.
if MOVE == 'stand':
    N = 480; L, Rr = (2, -19.5, dict(yaw=.6)), (-1.5, 2, dict(yaw=.02)); br = lambda f: math.sin(TAU * f / 120); T = range(0, N + 1, 30)
    sink = lambda f: .5 - .5 * math.cos(TAU * (f - 60) / N)                    # once in eight seconds
    look = {0: (.12, -.1, .03), 60: (.14, -.09, .03), 130: (.02, -.08, .02), 170: (-.3, -.05, 0), 250: (-.33, -.06, 0), 300: (.05, -.1, .03), 340: (.24, -.11, .05), 420: (.2, -.1, .04), 480: (.12, -.1, .03)}
    late = lambda f: br(f - 14)
    play(N, {f: dict(x=0, y=-1.7 - .55 * sink(f) + .12 * br(f), z=3.2 + .9 * sink(f), yaw=-.02 - .02 * sink(f), pitch=.03, roll=-.105 - .03 * sink(f)) for f in T},
         {f: (-.05 - .04 * sink(f), -.06 + .018 * br(f), .055 + .02 * sink(f)) for f in T}, look, {0: L, N: L}, {0: Rr, N: Rr},
         {f: ((9.3 + .3 * sink(f), 56.8 - .5 * sink(f) + .35 * late(f), -19.4), (.86, .5, -.09), (-.5, .1, -.8), (.5, -.86, -.05)) for f in T},
         {f: ('hang', (1.2 + .25 * late(f), 59 - .5 * sink(f) + .4 * late(f), 20 + .4 * sink(f)), (-.8, .1, .55), (.1, 0)) for f in T}, every=6)

# ---- One stride. At 0 the left heel comes down and at half the right one does, the same as in the game. The feet go as src/tread.ts says.
if MOVE in ('walk', 'run'):
    go = MOVE == 'run'; N = 40 if go else 60; K = 10 if not go else 8; T = [N * i / K for i in range(K + 1)]; c = lambda f, late=0, n=1: math.cos(n * TAU * (f / N - late))
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/tread.ts')).read(); way = json.loads('{' + re.search(r'TREAD = \{(.*?)\n\};', src, re.S)[1] + '}')[MOVE]
    plant = .28 if go else .56; mid = plant / 2; ahead, behind = way['ahead'], way['behind']
    def foot(f, s):
        g = (f / N + (0 if s == 'L' else .5)) % 1; z = -4 if s == 'L' else 4
        if g < plant: q = g / plant; peel = max(0, (q - .45) / .55) ** 2; return (ahead - (ahead + behind) * q, z, dict(y=way['lift'] * peel, toe=way['lands'] * max(0, 1 - 5 * q) + way['toe'] * peel))
        q = (g - plant) / (1 - plant); P = [[0, -behind, way['lift'], way['toe']], *way['swing'], [1, ahead, 0, way['lands']]]; i = max(k for k in range(len(P) - 1) if P[k][0] <= q); a, b = P[i], P[i + 1]; t = (q - a[0]) / (b[0] - a[0])
        x, y, toe = (a[k] + (b[k] - a[k]) * t for k in (1, 2, 3)); return (x, z, dict(y=y, toe=toe))
    # Walking she is highest over the leg that carries her; running she is lowest there, sinks into it and is carried up and over by it. The hips turn with the leg that goes ahead and the shoulders against them.
    lean = .11 if go else -.01
    hips = {f: dict(x=2 if go else 0, y=(-1.7 if go else -1) - (1.5 if go else -2) * c(f, mid + (.03 if go else 0), 2), z=-(.8 if go else 1.5) * c(f, mid), yaw=-.2 * c(f, -.02), pitch=lean * .6 + (.025 if go else .012) * c(f, .12, 2), roll=-(.05 if go else .06) * c(f, mid)) for f in T}
    chest = {f: ((.24 if go else .15) * c(f, .03), lean + (.02 if go else .012) * c(f, .16, 2), (.04 if go else .035) * c(f, mid + .04)) for f in T}
    head = {f: (.02 * c(f, .1), (-.07 if go else -.05) + .01 * c(f, .2, 2), .012 * c(f, mid)) for f in T}
    # The arms go against the legs, hanging long and close: hands beside the hips, elbows pointing back, each arm all but straight the whole way (`LONG`), as the owner asked. The right arm hangs just wide enough to pass outside her sword. The bow goes with the left one and rocks, front tip down behind her and well up ahead.
    A, rock, up, LONG = (14, .36, .2, .965) if go else (16, .47, .175, .985); bow, hand = {}, {}
    for f in T:
        w = c(f, .04); p = up - rock * c(f, .07)
        bow[f] = ((2.5 - A * w, 58, -14.6), (math.cos(p), math.sin(p), -.05), (-1, 0, -.12), (math.sin(p), -math.cos(p), -.02))
        hand[f] = ('hang', (2 + A * w, 60, 19 + 1.5 * w), (-1, 0, .7), (.12, 0))
    play(N, hips, chest, head, {f: foot(f, 'L') for f in range(0, N + 1)}, {f: foot(f, 'R') for f in range(0, N + 1)}, bow, hand, every=2, long=LONG, handle='AUTO')

# ---- Shooting. The arrow flies straight ahead; the game turns both arms up and down with her aim, about her neck.
EL, OUT = (-.1, -.7, -.7), (-1, .1, .45)
FL, FR = (8.5, -3.5, dict(yaw=-.8)), (-9, 4.5, dict(yaw=-1.2))
STAVE, AHEAD = (0, 1, .04), (1, 0, 0); H = 99.1; Z = 1.4
N = 2.85  # the line of the arrow, a little to the right of her face: the hand stands a finger's breadth off her chin, so that the arrow lies dead straight
ANCHOR = Chin((9, -1.4, N)); UNDER, TOP = (.93, .1, -.36), (.05, 1, .1)
# At full draw the bow arm is all but straight, the bone of it behind the bow; the right shoulder is drawn in toward her spine.
FULL = ((45.6, H - 1.6, Z), STAVE, EL, AHEAD); DRAWN = ('pull', ANCHOR, UNDER, TOP, OUT); IN, OFF = (0, -3.4, -5.2), (0, 0, 0)
if MOVE == 'shoot':
    play(36,
         {0: dict(x=0, y=-1.5, yaw=-.95), 4: dict(x=-.4, y=-1.4, yaw=-.97), 13: dict(x=-.2, y=-1.9, yaw=-.9, pitch=.01), 24: dict(x=.1, y=-1.7, yaw=-.93), 36: dict(x=0, y=-1.5, yaw=-.95)},
         {0: (-1.36, -.03, 0), 4: (-1.42, -.05, -.01), 13: (-1.02, .03, 0), 18: (-1.0, .03, 0), 25: (-1.2, 0, 0), 31: (-1.35, -.03, 0), 36: (-1.36, -.03, 0)},
         {0: (-.02, 0, 0), 5: (-.02, -.02, 0), 14: (0, .07, 0), 22: (-.01, .03, 0), 30: (-.02, 0, 0), 36: (-.02, 0, 0)}, {0: FL, 36: FL}, {0: FR, 36: FR},
         # the bow tips forward when the arrow is gone, comes back level and a little lower for the next one, and goes up on its mark before she draws
         {0: FULL, 2: ((46, H - 1.8, Z), (.12, 1, .04), EL, (1, -.12, 0)), 5: ((45.6, H - 3.6, Z), (.5, 1, .04), EL, (1, -.5, 0)), 8: ((44.4, H - 5.6, Z - .4), (.42, 1, .06), EL, (1, -.42, 0)), 13: ((42.6, H - 7.4, Z - .8), (.06, 1, .12), EL, (1, -.06, -.03)), 17: ((42.8, H - 6.6, Z - .6), (0, 1, .1), EL, (1, 0, -.02)), 22: ((44.6, H - 1.4, Z), STAVE, EL, AHEAD), 28: FULL, 36: FULL},
         {0: DRAWN, 1.5: ('pull', Chin((3.6, -1.8, 3.4)), (.95, .06, -.3), TOP, OUT), 4: ('pull', Chin((-1.5, -1.6, 7.6)), (.95, .1, -.2), (.05, 1, .1), (-1, .3, .4)), 6: ('pull', Chin((-1, -3, 9.4)), (.95, .1, -.2), (.05, 1, 0), (-.95, .1, .5)),
          10: ('pull', (18, 91, 11), (.96, -.05, -.3), (.05, 1, 0), (-.7, -.35, .6)), 14.5: ('pull', None, (.96, 0, -.28), (0, 1, .05), (-.6, -.3, .75)), 18: ('pull', None, (.96, 0, -.28), (0, 1, .05), (-.7, -.15, .7)), 22: ('pull', (28, H, N), (.96, .02, -.3), (0, 1, .05), (-.85, .1, .6)), 26: ('pull', (14.5, H + .1, N), (.95, .06, -.33), TOP, (-.95, .3, .45)), 29.5: ('pull', Chin((9.4, -1.4, N)), UNDER, TOP, OUT), 36: DRAWN},
         held={0: 0, 1: 0, 15: 1, 36: 1}, wing={0: IN, 4: (0, -1.2, -4.4), 9: OFF, 20: OFF, 29.5: IN, 36: IN})
if MOVE == 'star':
    short = lambda x: ('pull', (x, H - 1.4, N), (.95, .04, -.33), TOP, (-.95, .3, .45)); arm = lambda x, y: ((x, y - 2.8, Z), STAVE, EL, AHEAD)
    play(12,
         {0: dict(x=1, y=-3.4, yaw=-.85), 3: dict(x=.7, y=-3.7, yaw=-.85), 6: dict(x=1, y=-3.4, yaw=-.85), 9: dict(x=.7, y=-3.7, yaw=-.85), 12: dict(x=1, y=-3.4, yaw=-.85)},
         {0: (-1.2, .02, 0), 3: (-1.13, .04, 0), 6: (-1.2, .02, 0), 9: (-1.13, .04, 0), 12: (-1.2, .02, 0)}, {0: (-.02, .02, 0), 12: (-.02, .02, 0)},
         {0: (12, -5, dict(yaw=-.7)), 12: (12, -5, dict(yaw=-.7))}, {0: (-12.5, 6, dict(yaw=-1.15)), 12: (-12.5, 6, dict(yaw=-1.15))},
         {0: arm(45, H), 1.5: arm(45.4, H - .3), 3: arm(44.9, H - .4), 6: arm(45, H), 7.5: arm(45.4, H - .3), 9: arm(44.9, H - .4), 12: arm(45, H)},
         {0: short(12), 1: short(9), 2.8: short(28), 6: short(12), 7: short(9), 8.8: short(28), 12: short(12)}, held={0: 0, 3: 1, 6: 0, 9: 1, 12: 0}, handle='AUTO')
# ---- The bow kept ready between fights, after Legolas (the owner, 30 December 2026): the next arrow is on the string and undrawn, the bow half raised and tipped toward the ground before her, her eyes level on whoever she shot at. Her feet stay as they were when she shot. It only breathes: once in four seconds, the bow a little behind her chest.
if MOVE == 'ready':
    M = 240; T = range(0, M + 1, 30); br = lambda f, late=0: math.sin(TAU * (f - late) / M)
    play(M, {f: dict(x=0, y=-1.9 + .12 * br(f), yaw=-.8, pitch=.015) for f in T}, {f: (-.82, .03 + .014 * br(f), 0) for f in T}, {f: (-.03, -.01, 0) for f in T}, {0: FL, M: FL}, {0: FR, M: FR},
         {f: ((37.5, 79.5 + .5 * br(f, 14), -1.5), (.5, 1, .1), EL, (1, -.5, -.03)) for f in T},
         {f: ('pull', None, (.93, -.3, -.3), (.2, 1, .05), (-.7, -.45, .6)) for f in T}, held={0: 1, M: 1}, every=6)
