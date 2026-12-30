"""Lilith with her bow: how she stands, walks and runs, and how she shoots.

stand   the pose of the owner's picture, alive: she breathes, her weight sinks a little deeper into the right hip and comes back, and once she looks about
walk    one whole stride, upright and easy: the hips turn with the leg that goes ahead, the shoulders answer late, the bow hangs from her left hand
run     the same, leaning in, the arms closer and the bow held level beside her
shoot   from one loose to the next, 36 frames or 0.6 s: see below
star    Starfall: two short draws, one after the other, the left arm never coming down
fetch   three new arrows brought up from her side, spread between the fingers, and the first of them drawn

The shooting is after "Arab Archery", a manuscript of about 1500 (Faris and Elmer, 1945):
- the oblique stance, the mark in line with the left shoulder (XXXI);
- the string drawn with the thumb, and spare arrows held in the same hand by the little, ring and middle fingers (XV, XLV);
- both hands loose at once and part, so that the shoulder blades come together (XX);
- the next arrow is pushed up by the palm, taken by finger and thumb, and nocked before the breast with the eyes on the mark (XIV, XLV);
- the draw goes to the lobe of the ear, the forearm folded against the upper arm (XVIII), and she looses at full draw without stopping (XX).
That it all runs together without a halt is how the game times it, 0.6 s to a shot.

In stand and the ways of walking the legs are only here to be looked at: the game places the feet itself. 60 frames a second.
"""
import math, os, sys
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
        """The hand that draws: `at` is where the string lies in the crook of the thumb, `along` the way the fingers point, `thumb` the side the thumb is on."""
        y = -V(along).normalized(); x = V(thumb); x = (x - y * x.dot(y)).normalized(); m = Matrix((x, y, x.cross(y))).transposed()
        self.sc.frame_set(math.floor(f), subframe=f % 1); self.hand(f, 'R', V(at) - m @ V(THUMB), m, elbow)
    def loop(self, *who):
        """The end runs on into the beginning."""
        for c in self.curves():
            if any(f'"{n}"' in c.data_path for n in who): c.modifiers.new('CYCLES')


THUMB = (1.6, -6.2, -0.6)      # the crook of her right thumb, from the wrist: the same in src/acts.ts
ALL = ('pelvis', 'spine', 'chest', 'head', 'foot_ik.L', 'foot_ik.R', 'shin_pole.L', 'shin_pole.R', 'hand_ik.L', 'hand_ik.R', 'fore_pole.L', 'fore_pole.R')


def play(end, hips, chest, head, left, right, bow, hand, held=None, every=1, loop=True, strike=1, rec=2, tail=None, handle='AUTO_CLAMPED'):
    R = Bow(sys.argv[1], NAME, end)
    def yaw(f):
        a = max(k for k in hips if k <= f); b = min(k for k in hips if k >= f); return hips[a].get('yaw', 0) if a == b else hips[a].get('yaw', 0) + (hips[b].get('yaw', 0) - hips[a].get('yaw', 0)) * (f - a) / (b - a)
    for f, k in hips.items(): R.hips(f, **k)
    R.ease('pelvis', handle=handle)
    for f, (y, p, r) in chest.items(): R.bend(f, 'spine', (y + yaw(f)) / 2, p * .5, r * .3)
    R.ease('spine', handle=handle)
    for f, k in chest.items(): R.bend(f, 'chest', *k)
    R.ease('chest', handle=handle)
    for f, k in head.items(): R.bend(f, 'head', *k)
    R.ease('head', handle=handle)
    for s, feet in (('L', left), ('R', right)):
        for f, (x, z, *k) in feet.items(): R.foot(f, s, x, z, **(k[0] if k else {}))
    for f, k in bow.items(): R.bow(f, *k)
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

# ---- One stride. At 0 the left heel comes down and at half the right one does, the same as in the game.
if MOVE in ('walk', 'run'):
    go = MOVE == 'run'; N = 40 if go else 60; K = 10 if not go else 8; T = [N * i / K for i in range(K + 1)]; c = lambda f, late=0, n=1: math.cos(n * TAU * (f / N - late))
    plant = .3 if go else .56; A = 26 if go else 21; mid = plant / 2
    def foot(f, s):
        g = (f / N + (0 if s == 'L' else .5)) % 1; z = -5 if s == 'L' else 5
        if g < plant: q = g / plant; peel = max(0, (q - .5) / .5) ** 2; return (A * (1 - 2 * q), z, dict(y=(10 if go else 3) * peel, toe=.25 * max(0, 1 - 4 * q) - .8 * peel))
        q = (g - plant) / (1 - plant); return (-A + 2 * A * q * q * (3 - 2 * q), z, dict(y=(10 if go else 3) * (1 - q) + (15 if go else 4.5) * math.sin(math.pi * q ** .72), toe=-.8 * (1 - q) + .25 * q))
    lean = .13 if go else .015
    # the pelvis is highest over the standing leg in a walk, and in the air in a run; it rides over the leg that carries it, and that side is the higher one
    hips = {f: dict(x=1 if go else 0, y=(-5 if go else -2.2) + (-2.1 if go else 1.05) * c(f, mid, 2), z=-(1.3 if go else 1.9) * c(f, mid), yaw=-(.2 if go else .17) * c(f), pitch=lean * .7 + .02 * c(f, .1, 2), roll=-(.05 if go else .075) * c(f, mid)) for f in T}
    chest = {f: ((.2 if go else .13) * c(f, .06), lean + .02 + .022 * c(f, .14, 2), (.035 if go else .045) * c(f, mid + .04)) for f in T}
    head = {f: (.02 * c(f, .1), (-.02 if go else -.03) + .012 * c(f, .2, 2), .012 * c(f, mid)) for f in T}
    # the arms swing against the legs, a little after them; the one with the bow swings less, since the bow is heavy
    if go:
        bow = {f: ((10 - 6 * c(f, .07), 63 + 2.2 * c(f, .07, 2) - 2 * c(f, .07), -19 - 1.5 * c(f, .07)), (.72, .66, -.2 + .08 * c(f, .07)), (-.75, -.1, -.6), (.66, -.74, 0)) for f in T}
        hand = {f: ('hang', (7 + 15 * c(f, .05), 65 + 7 * c(f, .05) + 1.4 * c(f, .1, 2), 14.5 - 3.5 * c(f, .05)), (-.9, -.1, .4), (.25, 0)) for f in T}
    else:
        bow = {f: ((8.5 - 5 * c(f, .08), 55.8 + .8 * c(f, .1, 2) - .8 * c(f, .08), -18.4), (.84, .53 - .05 * c(f, .12), -.1), (-.7, 0, -.7), (.53, -.84, -.04)) for f in T}
        hand = {f: ('hang', (4.5 + 10 * c(f, .07), 59.8 + 2 * c(f, .07) - 1.4 * c(f, .07, 2) + .8 * c(f, .1, 2), 16.8 - 1.8 * c(f, .07)), (-.9, 0, .4), (.12, 0)) for f in T}
    play(N, hips, chest, head, {f: foot(f, 'L') for f in range(0, N + 1, 2)}, {f: foot(f, 'R') for f in range(0, N + 1, 2)}, bow, hand, every=2, handle='AUTO')

# ---- Shooting. The arrow flies straight ahead; the game turns both arms up and down with her aim.
EL, OUT = (-.2, -.9, -.35), (-.8, .45, .5)
FL, FR = (9, -8.5, dict(yaw=-.1)), (-9.5, 8.5, dict(yaw=-.75, y=0))
STAVE, AHEAD = (0, 1, .1), (1, 0, 0); LOBE = (4.6, 99.6, 6)
FULL = ((42, 97.4, 3.6), STAVE, EL, AHEAD); DRAWN = ('pull', LOBE, (1, -.05, -.12), (-.1, .55, -.83), OUT)
if MOVE == 'shoot':
    play(36,
         {0: dict(x=1, y=-3.4, yaw=-.52), 3: dict(x=.2, y=-3.0, yaw=-.55), 12: dict(x=0, y=-4.4, yaw=-.47, pitch=.02), 24: dict(x=.6, y=-3.9, yaw=-.5, pitch=.01), 36: dict(x=1, y=-3.4, yaw=-.52)},
         {0: (-1.08, -.02, 0), 3: (-1.2, -.06, .02), 8: (-1.06, .01, .01), 14: (-.9, .07, 0), 24: (-1.0, .02, 0), 36: (-1.08, -.02, 0)},
         {0: (-.05, .06, .1), 4: (-.03, .02, .05), 14: (0, .04, .02), 26: (-.02, .03, .04), 36: (-.05, .06, .1)}, {0: FL, 36: FL}, {0: FR, 36: FR},
         {0: FULL, 2.5: ((42.8, 96.8, 2.2), (.1, 1, .1), EL, (1, -.1, 0)), 8: ((42.4, 92, -1.2), (.2, 1, .2), EL, (1, -.2, -.1)), 14: ((40.6, 87.5, -2.5), (.16, 1, .3), EL, (1, -.16, -.12)), 19: ((40.8, 89.4, -1), (.08, 1, .22), EL, (1, -.08, -.06)), 28: ((41.8, 95.2, 2.4), STAVE, EL, AHEAD), 36: FULL},
         # the loose opens the arm back past the ear; the palm pushes the next arrow up on its way to the string
         {0: DRAWN, 2.5: ('pull', (-5.5, 100, 11), (.95, .1, .2), (-.1, .7, -.7), OUT), 6: ('pull', (-2.5, 97, 12.5), (.95, -.05, -.1), (0, .75, -.65), (-.8, .2, .6)), 11: ('pull', (18, 90, 7), (.93, -.25, -.3), (.1, .75, -.65), (-.7, -.2, .7)), 14.5: ('pull', (29.4, 88.6, -.9), (.95, -.2, -.3), (0, .6, -.8), (-.6, -.1, .8)), 18: ('pull', (29.2, 89.8, .2), (.96, -.16, -.25), (0, .6, -.8), (-.65, .1, .75)), 27: ('pull', (12, 95.8, 5), (1, -.08, -.18), (-.05, .57, -.82), (-.75, .35, .55)), 33: ('pull', (5.3, 99, 5.9), (1, -.05, -.12), (-.1, .55, -.83), OUT), 36: DRAWN},
         held={0: 0, 1: 0, 15: 1, 36: 1})
if MOVE == 'star':
    short = lambda x: ('pull', (x, 95.4 - .06 * x, 5 - .06 * x), (1, -.05, -.12), (-.1, .55, -.83), (-.78, .4, .5)); arm = lambda x, y, z: ((x, y, z), STAVE, EL, AHEAD)
    play(12,
         {0: dict(x=2, y=-6, yaw=-.5, pitch=.03), 3: dict(x=1.7, y=-6.3, yaw=-.5, pitch=.03), 6: dict(x=2, y=-6, yaw=-.5, pitch=.03), 9: dict(x=1.7, y=-6.3, yaw=-.5, pitch=.03), 12: dict(x=2, y=-6, yaw=-.5, pitch=.03)},
         {0: (-1.06, .02, 0), 3: (-1.0, .05, 0), 6: (-1.06, .02, 0), 9: (-1.0, .05, 0), 12: (-1.06, .02, 0)}, {0: (-.03, .05, .04), 12: (-.03, .05, .04)},
         {0: (13, -9, dict(yaw=-.05)), 12: (13, -9, dict(yaw=-.05))}, {0: (-13, 9.5, dict(yaw=-.75)), 12: (-13, 9.5, dict(yaw=-.75))},
         {0: arm(43, 92.4, 3.4), 1.5: arm(43.6, 92.2, 3), 3: arm(42.8, 91.8, 3.2), 6: arm(43, 92.4, 3.4), 7.5: arm(43.6, 92.2, 3), 9: arm(42.8, 91.8, 3.2), 12: arm(43, 92.4, 3.4)},
         {0: short(15), 1: short(12), 2.6: short(30), 6: short(15), 7: short(12), 8.6: short(30), 12: short(15)}, held={0: 0, 3: 1, 6: 0, 9: 1, 12: 0}, handle='AUTO')
if MOVE == 'fetch':
    play(96,
         {0: dict(x=.2, y=-3, yaw=-.55), 20: dict(x=-.5, y=-4.6, z=1, yaw=-.3, pitch=.02), 40: dict(x=-.5, y=-4.8, z=1, yaw=-.3, pitch=.03), 64: dict(x=0, y=-4.4, yaw=-.45, pitch=.02), 96: dict(x=1, y=-3.4, yaw=-.52)},
         {0: (-1.15, -.05, .02), 18: (-.5, .06, .06), 34: (-.42, .1, .1), 48: (-.55, .08, .04), 66: (-.88, .07, 0), 82: (-1.0, .02, 0), 96: (-1.08, -.02, 0)},
         {0: (-.02, 0, .03), 20: (-.12, .1, .02), 34: (-.2, .16, .04), 50: (-.06, .12, .02), 66: (0, .04, .02), 96: (-.05, .06, .1)}, {0: FL, 96: FL}, {0: FR, 96: FR},
         {0: ((42.8, 96.6, 2.2), (.1, 1, .1), EL, (1, -.1, 0)), 18: ((31, 80, -9), (.35, .92, .1), (-.3, -.8, -.5), (.92, -.35, 0)), 40: ((29, 77, -10), (.42, .9, .1), (-.3, -.75, -.55), (.9, -.42, 0)), 62: ((40.6, 87.5, -2.5), (.16, 1, .3), EL, (1, -.16, -.12)), 72: ((40.8, 89.4, -1), (.08, 1, .22), EL, (1, -.08, -.06)), 86: ((41.8, 95.2, 2.4), STAVE, EL, AHEAD), 96: FULL},
         {0: ('pull', (-5, 100, 11.4), (.95, .1, .2), (-.1, .7, -.7), OUT), 12: ('pull', (5, 82, 19), (.75, -.62, .2), (.55, .7, -.4), (-.85, -.1, .5)), 24: ('hang', (-.5, 60.5, 20.5), (-.85, .1, .5), (.15, 0)), 32: ('hang', (-3, 60, 20.5), (-.85, .1, .5), (.35, 0)), 44: ('pull', (15, 74, 17), (.86, .15, -.45), (.1, .85, -.5), (-.75, -.45, .5)), 54: ('pull', (19, 82, 7), (.93, -.05, -.35), (0, .75, -.65), (-.65, -.3, .7)), 62: ('pull', (29.4, 88.6, -.9), (.95, -.2, -.3), (0, .6, -.8), (-.6, -.1, .8)), 70: ('pull', (29.2, 89.8, .2), (.96, -.16, -.25), (0, .6, -.8), (-.65, .1, .75)), 84: ('pull', (12, 95.8, 5), (1, -.08, -.18), (-.05, .57, -.82), (-.75, .35, .55)), 92: ('pull', (5.3, 99, 5.9), (1, -.05, -.12), (-.1, .55, -.83), OUT), 96: DRAWN},
         held={0: 0, 63: 1, 96: 1}, every=2, loop=False)
