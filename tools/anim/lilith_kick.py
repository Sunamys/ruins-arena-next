"""Lilith's two kicks that are not part of the Moonwheel, each from a real school.

leap    (not in the game since 31 December 2026, when the owner wanted her first kick back, which is written in src/body.ts) the flying side kick of taekwondo (twimyo yeop chagi): in the air both knees are drawn up under her, then the hips turn side-on and the right leg drives out straight, heel and outer edge of the foot first, toes level, the other foot tucked in under her. The head looks along the leg, the near arm lies over it, the bow trails. Then the knee folds back and she comes upright, which is also how she springs off whoever she hits.
round   the back sweep of Chinese long fist (hou sao tui): she drops into a full crouch over her left foot, folds down until a hand is on the ground, and the right leg goes round behind her, long and straight, sole to the ground and heel first, for one whole circle about the ball of the left foot; then she rises out of it. The game turns her (`spin` in src/body.ts, clockwise from above); here she only holds what goes round. Tradition puts both hands down. Her left has the bow, so it goes out low as a counterweight.

60 frames a second. The sword stays in its sheath.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from rig import Matrix, Quaternion, Rig, RIGHT, UP, V, frame
NAME = os.path.basename(sys.argv[2]).removesuffix('.ts'); MOVE = NAME.split('_')[1]


class Kick(Rig):
    def sole(self, f, s, at, toes, down, knee):
        """An ankle anywhere in the air: the way its toes point, the way its sole faces, and the way the knee goes."""
        self.sc.frame_set(math.floor(f), subframe=f % 1); at = V(at); up = -V(down).normalized(); x = V(toes); x = (x - up * x.dot(up)).normalized(); hip = self.at(f'thigh.{s}'); most = (self.rest[f'shin.{s}'] - self.rest[f'thigh.{s}']).length + (self.rest[f'foot.{s}'] - self.rest[f'shin.{s}']).length - .4
        if (at - hip).length > most: print(f'  {f}: foot {s} is {(at - hip).length - most:.1f} out of reach'); at = hip + (at - hip).normalized() * most
        self.pose(f'foot_ik.{s}', at, Matrix((x, up, x.cross(up))).transposed()); self.pin(f'foot_ik.{s}', f, 'location', 'rotation_quaternion'); self.put(f'shin_pole.{s}', (hip + at) / 2 + V(knee).normalized() * 60); self.pin(f'shin_pole.{s}', f, 'location')
    def free(self, f, at, elbow, flex=0, twist=0):
        """Her right hand with nothing in it: it goes on as the forearm does, bent back by `flex` and turned by `twist`."""
        self.sc.frame_set(math.floor(f), subframe=f % 1); turned = lambda: self.turn('fore.R') @ Matrix.Rotation(twist, 3, 'Y') @ Matrix.Rotation(flex, 3, 'X')
        self.hand(f, 'R', at, self.turn('fore.R'), elbow, False)
        for _ in range(2): bpy.context.view_layer.update(); self.hand(f, 'R', at, turned(), elbow, False)
        self.hand(f, 'R', at, turned(), elbow)


def play(end, hips, chest, head, left, right, bow, hand, strike, rec, tail, axis=None):
    if axis:                                            # moved over so that she turns about the ball of her foot: all of it up to frame 15, less and less after that
        k = lambda f: max(0, min(1, (26 - f) / 11)); over = lambda f, at: (at[0] + axis[0] * k(f), at[1], at[2] + axis[1] * k(f))
        hips = {f: dict(h, x=h.get('x', 0) + axis[0] * k(f), z=h.get('z', 0) + axis[1] * k(f)) for f, h in hips.items()}; left, right, bow, hand = ({f: (over(f, at), *o) for f, (at, *o) in d.items()} for d in (left, right, bow, hand))
    R = Kick(sys.argv[1], NAME, end)
    for f, k in hips.items(): R.hips(f, **k)
    R.ease('pelvis')
    for f, (y, p, r) in chest.items(): h = hips[f]; R.bend(f, 'spine', (y + h.get('yaw', 0)) / 2, (p + h.get('pitch', 0)) / 2, (r + h.get('roll', 0)) / 2)
    R.ease('spine')
    for f, k in chest.items(): R.bend(f, 'chest', *k)
    R.ease('chest')
    for f, k in head.items(): R.bend(f, 'head', *k)
    R.ease('head')
    for s, feet in (('L', left), ('R', right)):
        for f, k in feet.items(): R.sole(f, s, *k)
    for f, k in bow.items(): R.bow(f, *k, raked=False)
    for f, k in hand.items(): R.free(f, *k)
    R.ease('foot_ik.L', 'foot_ik.R', 'shin_pole.L', 'shin_pole.R', 'hand_ik.L', 'hand_ik.R', 'fore_pole.L', 'fore_pole.R'); R.string(0, 0); R.string(end, 0)
    R.save(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None, strike, rec, tail, 1, 'bow')


FLAT, AHEAD, LEFT = (0, -1, 0), (1, 0, 0), (0, 0, -1)
if MOVE == 'leap':                                      # 0 to 6 the knees come up, by 9 the leg is out, 26 it folds, 36 done
    out = dict(x=-3, y=2, yaw=1.35, pitch=-.32); still = dict(x=-2, y=1, yaw=1.3, pitch=-.28)
    play(38, {0: dict(yaw=.1), 5: dict(y=2, yaw=.6, pitch=.05), 9: out, 26: still, 31: dict(y=1, yaw=.8, pitch=-.05), 38: dict(yaw=.2, pitch=.05)},
         {0: (.05, .1, 0), 5: (.5, .16, 0), 9: (.95, -.5, .05), 26: (.9, -.45, .05), 31: (.5, .0, 0), 38: (.1, .1, 0)},
         {0: (0, .02, 0), 5: (.1, .08, 0), 9: (.2, -.02, 0), 26: (.2, -.02, 0), 31: (.1, .04, 0), 38: (0, .02, 0)},
         {0: ((-6, 22, -6), (.8, -.6, 0), (-.6, -.8, 0), AHEAD), 5: ((0, 34, -10), (.5, -.7, -.5), (-.5, -.7, .1), (.8, .2, -.6)), 9: ((9, 49, -6), (.4, -.55, -.75), (.4, -.6, .6), (.45, -.35, -1)), 26: ((8, 48, -6), (.4, -.55, -.75), (.4, -.6, .6), (.45, -.35, -1)), 31: ((0, 34, -8), (.5, -.7, -.4), (-.4, -.7, .1), (.8, .2, -.6)), 38: ((-5, 24, -6), (.8, -.6, 0), (-.6, -.8, 0), AHEAD)},
         {0: ((4, 24, 6), (.8, -.6, 0), (-.6, -.8, 0), AHEAD), 5: ((18, 48, 5), (.35, -.3, -.8), (.8, -.6, 0), (.8, .7, .2)), 9: ((53, 61, 1), (.12, .1, -1), (1, -.08, .1), (0, .5, -1)), 26: ((53, 60, 1), (.12, .1, -1), (1, -.08, .1), (0, .5, -1)), 31: ((22, 47, 4), (.35, -.3, -.8), (.8, -.6, 0), (.8, .7, .1)), 38: ((6, 26, 6), (.8, -.6, 0), (-.6, -.8, 0), AHEAD)},
         {0: ((8, 62, -24), (.8, .58, -.1), (-.6, -.4, -.7)), 5: ((6, 70, -27), (.9, .42, -.1), (-.6, -.1, -.8)), 9: ((-25, 74, -21), (.95, .28, -.12), (-.8, -.2, -.5)), 26: ((-25, 73, -21), (.95, .28, -.12), (-.8, -.2, -.5)), 31: ((-6, 68, -28), (.9, .4, -.1), (-.7, -.1, -.7)), 38: ((6, 62, -26), (.82, .56, -.1), (-.6, -.3, -.7))},
         {0: ((8, 64, 18), (-.6, -.4, .7)), 5: ((14, 76, 12), (-.4, -.7, .6)), 9: ((17, 74, 9), (-.1, -.7, .7)), 26: ((16, 73, 9), (-.1, -.7, .7)), 31: ((14, 72, 15), (-.4, -.6, .7)), 38: ((8, 64, 19), (-.6, -.4, .7))}, 9, 26, 36)
if MOVE == 'round':                                     # 0 to 18 one whole turn, 26 up again
    low = dict(x=-4, y=-34.5, z=-1, yaw=-.35, pitch=.75, roll=.05); foot = ((7, 14, -5), (1, -.35, -.15), (-.35, -1, 0), (1, .25, -.4)); leg = ((-22, 9.5, 43), (.9, 0, .45), (0, -1, 0), (.4, 1, .2))
    play(26, {0: dict(x=-3, y=-25, z=-1, yaw=-.25, pitch=.6), 4: low, 15: dict(low), 20: dict(x=-1, y=-19, yaw=-.15, pitch=.35), 26: dict(y=-7, yaw=-.05, pitch=.08)},
         {0: (-.1, .95, 0), 4: (.1, 1.4, .1), 15: (.12, 1.38, .1), 20: (0, .6, .03), 26: (0, .14, 0)},
         {0: (0, .5, 0), 4: (-.1, .75, .05), 15: (-.05, .7, .05), 20: (0, .25, 0), 26: (0, .05, 0)},
         {0: foot, 15: foot, 20: ((6, 12, -7), (1, -.1, -.15), (-.1, -1, 0), (1, .2, -.3)), 26: ((4, 10.5, -9.5), AHEAD, FLAT, (1, 0, -.1))},
         {0: ((-20, 10, 38), (.9, 0, .45), FLAT, (.4, 1, .2)), 4: leg, 15: leg, 20: ((-16, 12, 24), (.9, -.2, .4), (-.2, -1, 0), (.8, .5, .3)), 26: ((-6, 10.5, 9.5), AHEAD, FLAT, (1, 0, .1))},
         {0: ((14, 40, -30), (.95, .25, -.2), (-.5, .4, -.7)), 4: ((13, 34, -36), (.97, .12, -.2), (-.5, .6, -.6)), 15: ((13, 34, -36), (.97, .12, -.2), (-.5, .6, -.6)), 20: ((12, 48, -31), (.93, .35, -.15), (-.6, .1, -.8)), 26: ((9, 57, -25), (.8, .55, -.1), (-.6, -.4, -.7))},
         {0: ((20, 22, 10), (-.5, .3, .8), -.6), 4: ((23, 10, 8), (-.4, .4, .8), -1.1), 15: ((23, 10, 8), (-.4, .4, .8), -1.1), 20: ((18, 36, 16), (-.5, 0, .8), -.4), 26: ((6, 56, 20), (-.7, -.2, .6))}, 4, 15, 26, axis=(-12, 6))
