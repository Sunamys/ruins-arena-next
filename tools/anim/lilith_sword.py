"""Lilith's sword, drawn with the right hand from the front of her right hip, where the hilt leans forward to meet it, as Roman soldiers drew theirs: the elbow goes up and back, the thumb points down, and the blade rises out past the shoulder, which is already the high guard for a cut.

draw    out of the sheath and down in one movement, from her right shoulder to her left hip (Liechtenauer's Zornhau, in one hand)
fall    the same cut when the sword is already out
rise    back the way it came, from low on her left up past her right shoulder (Marozzo's falso, driven by a passing step)
thrust  the hilt drawn back beside her cheek (the ox), and a full lunge behind the point
smite   the charged blow: the blade laid back over the shoulder, and then all of her comes down behind it, into a deep knee
away    a breath in guard, and the sword goes home

The hips open first, the shoulders after them, the arm after those and the blade last. A foot lands as the edge does. 60 frames a second.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rig import Rig
NAME = os.path.basename(sys.argv[2]).removesuffix('.ts'); MOVE = NAME.split('_')[1]
BACK = (-.55, .45, .7)                       # where the elbow goes to draw


def play(hips, chest, head, left, right, sword, bow, strike, rec, tail, end, sheathed=(), out=()):
    R = Rig(sys.argv[1], NAME, end)
    for f, k in hips.items(): R.hips(f, **k)
    R.ease('pelvis'); yaw = lambda f: (lambda a, b: hips[a].get('yaw', 0) if a == b else hips[a].get('yaw', 0) + (hips[b].get('yaw', 0) - hips[a].get('yaw', 0)) * (f - a) / (b - a))(max(k for k in hips if k <= f), min(k for k in hips if k >= f))
    for f, (y, p, r) in chest.items(): R.bend(f, 'spine', (y + yaw(f)) / 2, p * .6, r * .5)
    R.ease('spine')
    for f, k in chest.items(): R.bend(f, 'chest', *k)
    R.ease('chest')
    for f, k in head.items(): R.bend(f, 'head', *k)
    R.ease('head')
    for s, feet in (('L', left), ('R', right)):
        for f, (x, z, *k) in feet.items(): R.foot(f, s, x, z, **(k[0] if k else {}))
    R.ease('foot_ik.L', 'foot_ik.R', 'shin_pole.L', 'shin_pole.R')
    for f, k in sorted([*sword.items(), *dict(sheathed).items()], key=lambda q: q[0]):
        if isinstance(k, (int, float)): R.scabbard(f, k, BACK)
        else: at, blade, elbow, *edge = k; R.sword(f, at, blade, edge[0] if edge else None, elbow)
    R.ease('hand_ik.R', 'fore_pole.R', handle='AUTO')
    for f, o in out or ((0, 1), (end, 1)): R.drawn(f, o)
    for c in R.curves():
        if 'influence' in c.data_path:
            for k in c.keyframe_points: k.interpolation = 'LINEAR'
    for f, k in bow.items(): R.bow(f, *k, raked=False)
    R.ease('hand_ik.L', 'fore_pole.L')
    R.save(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None, strike, rec, tail)


DOWN, SIDE = (-.3, -.85, .4), (-.45, -.7, .55)
ASIDE = ((-7, 66, -28), (.85, .5, .05), (-.7, .3, -.6)); OPEN = ((-10, 72, -27), (.75, .65, 0), (-.5, .2, -.8)); READY = ((8, 62, -25), (.75, .62, -.1), (-.6, -.5, -.6))
# out of the sheath: the hilt goes ahead and up, and the sheath tilts after it (src/body.ts), so that the hand never has to pass through the shoulder
OUT = (((15, 81, 10), (-.54, -.82, .2), (-.6, .1, .8)), ((21, 90, 17), (-.64, -.76, .06), (-.3, .1, 1)), ((22, 99, 25), (-.72, -.66, 0), (0, .1, 1)), ((12, 108, 27), (-.8, -.05, .55), (-.1, 0, 1)))
OVER = (.5, .25, .8); low = {16: ((29, 70, -13), (.62, -.45, -.64), OVER, (-.35, -.85, -.3)), 18: ((22, 61, -20), (.15, -.55, -.82), OVER), 25: ((20, 60, -21), (.05, -.55, -.84), OVER), 34: ((21, 63, -18), (.2, -.45, -.87), OVER)}
fall = {9: ((0, 110, 21), (-.6, .7, .35), (-.2, -.3, .9)), 11: ((13, 111, 18), (-.05, .97, .2), (.1, -.5, .85), (.95, .05, -.3)), 12.5: ((28, 101, 10), (.72, .68, .02), (0, -.8, .6), (.55, -.6, -.55)), 14: ((36, 86, 0), (.96, .0, -.26), (.1, -.4, .9), (-.1, -.8, -.58)), **low}
step = dict(hips={0: dict(y=-2), 5: dict(x=-3, y=-6, z=1, yaw=-.24, pitch=.04), 9: dict(x=2, y=-9, z=1, yaw=-.14, pitch=.04), 13: dict(x=9, y=-13, yaw=.3, pitch=.12), 17: dict(x=12, y=-14, yaw=.5, pitch=.14), 25: dict(x=11, y=-13, yaw=.52, pitch=.13), 34: dict(x=9, y=-10, yaw=.4, pitch=.1)},
            chest={0: (0, .03, 0), 5: (-.34, .06, .06), 9.5: (-.6, -.04, .06), 13.5: (.12, .16, 0), 17.5: (.74, .27, -.05), 25: (.82, .26, -.05), 34: (.62, .18, -.03)}, head={0: (0, .03, 0), 7: (-.12, .03, .03), 14: (0, .08, 0), 19: (.12, .1, -.03), 34: (.06, .06, 0)},
            left={0: (4, -9.5), 6: (3, -10, dict(yaw=.25)), 12: (-9, -11, dict(yaw=.45, y=1, toe=-.15)), 15: (-17, -12, dict(yaw=.42, y=4, toe=-.5)), 26: (-17, -12, dict(yaw=.42, y=3.5, toe=-.42)), 34: (-16, -12, dict(yaw=.42, y=3, toe=-.36))},
            right={0: (-3, 9.5), 4: (-6, 10, dict(y=2, toe=-.3)), 8: (3, 9.5, dict(y=8, toe=-.3)), 11: (17, 8.5, dict(y=5, toe=.2)), 14: (25, 8, dict(yaw=-.08)), 34: (25, 8, dict(yaw=-.08))},
            bow={0: READY, 6: ((10, 70, -27), (.6, .78, -.1), (-.5, -.4, -.75)), 11: ((8, 74, -28), (.55, .82, 0), (-.5, -.2, -.8)), 15: ASIDE, 34: ASIDE}, strike=10, rec=16, tail=34, end=36)
if MOVE == 'draw': play(**step, sword={2: OUT[0], 4: OUT[1], 5.5: OUT[2], 7.2: OUT[3], **fall}, sheathed={0: 0}, out=((0, 0), (2, 0), (3, 1), (36, 1)))
if MOVE == 'fall': play(**step, sword={0: ((16, 86, 16), (.45, .85, .1), SIDE), 5: ((4, 104, 21), (-.3, .88, .3), (-.2, -.5, .85)), **fall})
if MOVE == 'rise': play(
    hips={0: dict(x=11, y=-13, yaw=.5, pitch=.13), 6: dict(x=5, y=-14, z=-1, yaw=.6, pitch=.16), 10: dict(x=6, y=-14, z=-1, yaw=.4, pitch=.14), 13: dict(x=9, y=-10, yaw=-.1, pitch=.06), 17: dict(x=11, y=-7, z=1, yaw=-.42, pitch=.0), 25: dict(x=11, y=-7, z=1, yaw=-.46), 34: dict(x=9, y=-7, yaw=-.38, pitch=.03)},
    chest={0: (.8, .26, -.05), 6: (1.0, .32, -.08), 10.5: (.8, .24, -.05), 13.5: (.05, .06, .03), 17.5: (-.66, -.08, .08), 25: (-.76, -.08, .08), 34: (-.6, -.02, .05)}, head={0: (.1, .1, 0), 6: (.2, .12, -.04), 13: (0, .02, 0), 19: (-.12, -.03, .03), 34: (-.06, .03, 0)},
    left={0: (-17, -12, dict(yaw=.42, y=3.5, toe=-.42)), 4: (-14, -12, dict(yaw=.3, y=5, toe=-.4)), 8: (2, -10, dict(yaw=.1, y=8, toe=-.2)), 11: (17, -8.5, dict(y=4, toe=.2)), 14: (24, -8, dict(yaw=.1)), 34: (24, -8, dict(yaw=.1))}, right={0: (25, 8, dict(yaw=-.08)), 6: (14, 9, dict(yaw=-.15)), 11: (-3, 11, dict(yaw=-.35, y=1, toe=-.2)), 15: (-14, 12, dict(yaw=-.5, y=4, toe=-.5)), 34: (-14, 12, dict(yaw=-.5, y=3, toe=-.4))},
    sword={0: low[25], 6: ((13, 61, -23), (-.2, -.45, -.87), OVER), 9: ((19, 63, -21), (.05, -.5, -.86), OVER, (-.75, .4, -.3)), 11: ((29, 71, -13), (.55, -.45, -.7), OVER, (-.75, -.1, -.6)), 12.5: ((36, 81, 0), (.93, -.18, -.3), (.1, -.3, .9), (-.15, -.6, -.75)), 14: ((34, 93, 14), (.82, .4, .4), (-.2, -.7, .6), (.5, -.55, -.67)), 16: ((20, 103, 28), (.2, .82, .54), (-.2, -.7, .7), (.9, -.1, -.35)), 18: ((7, 106, 31), (-.35, .86, .38), (-.2, -.6, .8)), 25: ((3, 105, 30), (-.5, .8, .32), (-.2, -.6, .8)), 34: ((5, 100, 28), (-.35, .88, .32), (-.25, -.7, .7))},
    bow={0: ASIDE, 9: ((0, 66, -29), (.8, .58, 0), (-.7, 0, -.7)), 15: OPEN, 34: OPEN}, strike=10, rec=16, tail=34, end=36)
if MOVE == 'thrust': play(
    hips={0: dict(x=11, y=-7, z=1, yaw=-.44), 6: dict(x=3, y=-11, z=2, yaw=-.52, pitch=.04), 10: dict(x=8, y=-14, z=1, yaw=-.2, pitch=.1), 13: dict(x=16, y=-18, yaw=.35, pitch=.16), 17: dict(x=18, y=-19, yaw=.5, pitch=.17), 24: dict(x=17, y=-18, yaw=.48, pitch=.16), 34: dict(x=9, y=-10, yaw=.2, pitch=.08)},
    chest={0: (-.75, -.06, .07), 6: (-.95, .05, .08), 10: (-.55, .12, .04), 13: (.45, .24, 0), 17: (.86, .28, -.03), 24: (.84, .27, -.03), 34: (.3, .12, 0)}, head={0: (-.1, 0, .03), 7: (-.1, .06, .05), 14: (.05, .08, 0), 24: (.05, .06, 0), 34: (0, .04, 0)},
    left={0: (24, -8, dict(yaw=.1)), 6: (12, -9, dict(yaw=.2)), 11: (-8, -11, dict(yaw=.4, y=1, toe=-.2)), 14: (-20, -12, dict(yaw=.42, y=4.5, toe=-.6)), 24: (-20, -12, dict(yaw=.42, y=4.5, toe=-.6)), 34: (-12, -11, dict(yaw=.38, y=2.5, toe=-.3))}, right={0: (-14, 12, dict(yaw=-.5, y=4, toe=-.5)), 5: (-8, 11, dict(yaw=-.3, y=6, toe=-.4)), 9: (12, 9, dict(y=9, toe=-.1)), 12: (29, 8, dict(y=3, toe=.2)), 14: (34, 7.5), 25: (34, 7.5), 34: (22, 8.5)},
    sword={0: ((3, 105, 30), (-.5, .8, .32), (-.2, -.6, .8)), 4: ((-4, 101, 30), (.35, .9, -.1), (-.4, -.5, .8)), 8: ((-9, 93, 21), (.96, .1, -.25), (-.7, .1, .7)), 10: ((0, 92, 18), (.98, .06, -.18), (-.7, 0, .7)), 12: ((27, 89, 9), (1, .02, -.08), (-.3, -.7, .6)), 14: ((47, 86, 3), (1, 0, -.03), DOWN), 17: ((50, 85, 2), (1, -.02, -.02), DOWN), 24: ((47, 85, 3), (1, .02, -.03), DOWN), 34: ((26, 80, 13), (.82, .52, -.2), SIDE)},
    bow={0: OPEN, 8: ((12, 74, -26), (.5, .85, 0), (-.5, -.3, -.8)), 14: ((-14, 72, -28), (.88, .45, 0), (-.5, .3, -.8)), 24: ((-14, 71, -28), (.88, .45, 0), (-.5, .3, -.8)), 34: ASIDE}, strike=10, rec=16, tail=34, end=36)
if MOVE == 'smite': play(
    hips={0: dict(y=-2), 6: dict(x=-3, y=-6, z=1, yaw=-.24, pitch=.04), 14: dict(x=-3, y=-6, z=1, yaw=-.35), 28: dict(x=-7, y=-10, z=2, yaw=-.52, pitch=-.03), 34: dict(x=-9, y=-13, z=2, yaw=-.62, pitch=-.03), 37: dict(x=4, y=-9, yaw=-.1, pitch=.08), 40: dict(x=15, y=-18, yaw=.3, pitch=.24), 44: dict(x=17, y=-25, yaw=.38, pitch=.3), 56: dict(x=16, y=-24, yaw=.36, pitch=.27), 76: dict(x=9, y=-10, yaw=.2, pitch=.08)},
    chest={0: (0, .03, 0), 6: (-.34, .06, .06), 14: (-.6, -.08, .06), 28: (-.92, -.16, .1), 34: (-1.08, -.2, .12), 37.5: (-.35, -.08, .04), 40.5: (.35, .36, 0), 44: (.58, .56, -.03), 56: (.56, .5, -.03), 76: (.3, .14, 0)}, head={0: (0, .03, 0), 14: (-.1, .02, .03), 34: (-.12, 0, .05), 40: (0, .12, 0), 45: (.05, .2, 0), 56: (.03, .14, 0), 76: (0, .04, 0)},
    left={0: (4, -9.5), 28: (12, -9, dict(yaw=.08)), 34: (12, -9, dict(yaw=.08)), 38: (-4, -11, dict(yaw=.35)), 41: (-18, -12, dict(yaw=.42, y=4, toe=-.5)), 56: (-19, -12, dict(yaw=.42, y=5, toe=-.65)), 76: (-12, -11, dict(yaw=.38, y=2.5, toe=-.3))},
    right={0: (-3, 9.5), 14: (-9, 11, dict(yaw=-.3)), 28: (-14, 12, dict(yaw=-.45)), 34: (-15, 12, dict(yaw=-.45, y=1, toe=-.1)), 36: (-4, 11, dict(yaw=-.2, y=9, toe=-.4)), 38: (18, 9, dict(y=9, toe=.15)), 40: (31, 8), 57: (31, 8), 76: (22, 8.5)},
    sword={3: OUT[0], 6: OUT[1], 8: OUT[2], 10.5: OUT[3], 13: ((2, 113, 21), (-.25, .92, .25), (-.2, -.3, .9)), 20: ((-6, 113, 21), (-.75, .55, .3), (-.1, -.1, 1)), 28: ((-9, 109, 20), (-.92, .12, .2), (0, .1, 1)), 34: ((-11, 107, 20), (-.96, -.1, .15), (0, .15, 1)), 36: ((2, 113, 16), (-.6, .78, .1), (.1, -.1, 1), (.75, .6, -.1)), 37.5: ((22, 110, 8), (.35, .93, 0), (.1, -.5, .85), (.93, -.35, -.1)), 39: ((39, 92, 2), (.95, .28, -.03), DOWN, (.28, -.95, -.05)), 40.5: ((42, 72, -1), (.95, -.3, -.05), (0, .2, 1), (-.3, -.95, -.05)), 43: ((34, 51, -5), (.8, -.58, -.12), (0, .3, 1), (-.58, -.8, -.05)), 56: ((33, 51, -5), (.83, -.54, -.12), (0, .3, 1)), 66: ((28, 68, 4), (.9, -.05, -.1), SIDE), 76: ((26, 80, 13), (.82, .52, -.2), SIDE)}, sheathed={0: 0}, out=((0, 0), (2, 0), (3, 1), (78, 1)),
    bow={0: READY, 14: ((16, 80, -25), (.4, .9, .05), (-.4, -.5, -.75)), 34: ((22, 84, -22), (.35, .93, .05), (-.3, -.7, -.6)), 40: ((-8, 66, -29), (.9, .4, 0), (-.7, .3, -.6)), 56: ((-10, 64, -29), (.9, .4, 0), (-.7, .3, -.6)), 76: ASIDE}, strike=34, rec=42, tail=76, end=78)
if MOVE == 'away': play(
    hips={0: dict(x=8, y=-9, yaw=.15, pitch=.07), 14: dict(x=5, y=-7, yaw=.05, pitch=.05), 30: dict(x=1, y=-4, z=1, yaw=-.12, pitch=.03), 48: dict(y=-3, z=1, yaw=-.12, pitch=.03), 70: dict(y=-2)},
    chest={0: (.28, .12, 0), 14: (.1, .08, 0), 30: (-.26, .05, .05), 48: (-.22, .1, .06), 70: (0, .03, 0)}, head={0: (0, .04, 0), 16: (0, .03, 0), 30: (-.2, .16, .04), 44: (-.18, .2, .04), 56: (0, .04, 0), 70: (0, .03, 0)},
    left={0: (-12, -11, dict(yaw=.38, y=2.5, toe=-.3)), 16: (-12, -11, dict(yaw=.38, y=2.5, toe=-.3)), 23: (-3, -10, dict(yaw=.25, y=5, toe=-.3)), 30: (5, -9.5, dict(yaw=.15)), 70: (4, -9.5)}, right={0: (22, 8.5), 30: (14, 9), 36: (4, 9.5, dict(y=4, toe=-.2)), 43: (-3, 9.5), 70: (-3, 9.5)},
    sword={0: ((25, 80, 13), (.82, .55, -.15), SIDE), 12: ((22, 82, 15), (.7, .7, 0), SIDE), 20: ((17, 95, 23), (.75, .1, .65), (-.3, -.4, .85)), 25: ((17, 103, 27), (-.2, -.75, .6), (-.2, .1, 1)), 31: ((21, 98, 26), (-.68, -.7, -.15), (-.1, .1, 1)), 37: ((20, 91, 18), (-.64, -.76, .04), (-.3, .1, 1)), 41: ((14, 81, 11), (-.54, -.82, .2), (-.6, .1, .8)), 70: ((13, 72, 17), (.8, .4, -.2), SIDE)}, sheathed={45: 0, 51: 0}, out=((0, 1), (46, 1), (47, 0), (72, 0)),
    bow={0: ASIDE, 16: ASIDE, 34: ((4, 64, -27), (.8, .58, 0), (-.7, -.2, -.7)), 70: READY}, strike=1, rec=2, tail=60, end=72)
