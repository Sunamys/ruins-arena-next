"""Lilith's sword, held in the right hand alone while the bow in her left is the weight across from it. The long, light, two-edged sword of China, the jian, is used so; and in the oldest sword form of Yang taiji several movements are named after the moon, which is hers (the names as Lee Fife gives them, Annotated Translation of Sword Posture Names, 2015). Her footing is long fist's, like her sweep, her slide and her dash: deep, with all of her behind the blade.

draw    out of the sheath, up over her head and down: Shooting Star Overtakes the Moon (liu xing gan yue), a chop on one long low step
fall    the same with the sword already out
rise    Scoop the Moon from the Bottom of the Sea (hai di lao yue): she drops beside her left foot, and the blade goes round behind her, along the ground and up as she steps through and rises
thrust  Embrace the Moon (huai zhong bao yue): sword and bow drawn in to her middle on one bent leg, and then the thrust, as long as she is
sweep   Three Rings around the Moon (san huan tao yue): one ring over her head, one about her shoulders, and the third, level and wide, cuts
smite   the charged blow, out of Rhinoceros Gazes at the Moon (xi niu wang yue): twisted away, low on her back leg, the sword held out behind her; then one great wheel, up, over and down
away    a flower of the wrist (wan hua), and the sword goes home
counter out of a block, level from her left with the bow swept aside (Marozzo's riverso tondo; older, kept as the owner asked)
crit    on someone whose block is broken: two short thrusts from the hip, as Roman soldiers were taught to (Vegetius), and a last one that is drawn out with a cut (older, kept as well)

Which moment belongs to which name follows the pictures of the form; the timing and the depth are ours, since taiji is slow and she is not. She draws from the front of her right hip, where the hilt leans forward to meet the hand. The hips open first, the shoulders after them, the arm after those and the blade last. A foot lands as the edge does. 60 frames a second.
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
OVER = (.5, .25, .8); WIDE = ((-4, 74, -30), (.55, .83, .05), (-.6, .1, -.8)); BACK_L = ((-16, 70, -27), (.9, .42, 0), (-.6, .3, -.7))
# Shooting Star Overtakes the Moon. The end of it, low ahead of her, is where the next one begins.
low = {16: ((36, 62, -3), (.8, -.6, -.08), (0, .2, 1), (-.6, -.8, 0)), 19: ((32, 56, -6), (.74, -.66, -.12), OVER), 25: ((31, 56, -7), (.75, -.65, -.14), OVER), 34: ((29, 60, -7), (.82, -.54, -.2), OVER)}
star = {9: ((3, 113, 19), (-.72, .68, .14), (-.1, -.2, 1), (.68, .72, 0)), 11: ((17, 114, 12), (.12, .99, .04), (.1, -.5, .85), (.99, -.12, 0)), 12.5: ((32, 104, 5), (.8, .6, 0), (0, -.7, .7), (.6, -.8, 0)), 14: ((41, 84, 0), (.98, -.18, -.03), (0, -.3, .95), (-.18, -.98, 0)), **low}
step = dict(hips={0: dict(y=-3), 4: dict(x=-4, y=-9, z=2, yaw=-.24, pitch=.02), 8: dict(x=-1, y=-7, z=2, yaw=-.34, pitch=0), 11: dict(x=5, y=-9, z=1, yaw=-.12, pitch=.08), 14: dict(x=14, y=-18, yaw=.24, pitch=.18), 18: dict(x=17, y=-23, yaw=.36, pitch=.21), 26: dict(x=17, y=-23, yaw=.38, pitch=.2), 34: dict(x=14, y=-20, yaw=.36, pitch=.16)},
            chest={0: (0, .03, 0), 5: (-.3, .02, .05), 9: (-.5, -.14, .07), 11.5: (-.25, -.04, .03), 14.5: (.3, .28, 0), 18: (.52, .4, -.03), 26: (.54, .39, -.03), 34: (.5, .3, -.03)}, head={0: (0, .03, 0), 8: (-.08, .05, .03), 14: (0, .1, 0), 19: (.04, .16, 0), 34: (.03, .1, 0)},
            left={0: (4, -9.5), 6: (4, -10, dict(yaw=.25)), 11: (-6, -11, dict(yaw=.4, y=1, toe=-.15)), 14: (-20, -12, dict(yaw=.42, y=4, toe=-.55)), 26: (-22, -12, dict(yaw=.42, y=4, toe=-.55)), 34: (-20, -12, dict(yaw=.42, y=3.5, toe=-.45))},
            right={0: (-3, 9.5), 4: (-7, 10, dict(y=2, toe=-.3)), 8: (2, 9.5, dict(y=8, toe=-.3)), 11: (20, 8.5, dict(y=5, toe=.2)), 13.5: (31, 8, dict(yaw=-.05)), 34: (31, 8, dict(yaw=-.05))},
            bow={0: READY, 5: ((14, 80, -26), (.45, .88, 0), (-.4, -.5, -.75)), 9: ((20, 84, -23), (.4, .9, .05), (-.3, -.7, -.6)), 14: BACK_L, 19: ((-20, 74, -28), (.95, .3, 0), (-.6, .3, -.7)), 34: BACK_L}, strike=10, rec=16, tail=34, end=36)
if MOVE == 'draw': play(**step, sword={2: OUT[0], 4: OUT[1], 5.5: OUT[2], 7.2: OUT[3], **star}, sheathed={0: 0}, out=((0, 0), (2, 0), (3, 1), (36, 1)))
if MOVE == 'fall': play(**step, sword={0: ((16, 86, 16), (.45, .85, .1), SIDE), 5: ((6, 106, 20), (-.35, .9, .2), (-.2, -.5, .85)), **star})
# Scoop the Moon from the Bottom of the Sea
if MOVE == 'rise': play(
    hips={0: dict(x=14, y=-20, yaw=.36, pitch=.16), 4: dict(x=6, y=-23, z=-2, yaw=.55, pitch=.2), 8: dict(x=4, y=-26, z=-3, yaw=.66, pitch=.24), 11: dict(x=9, y=-22, z=-2, yaw=.34, pitch=.18), 14: dict(x=16, y=-12, yaw=-.16, pitch=.04), 18: dict(x=18, y=-7, z=1, yaw=-.36, pitch=-.02), 26: dict(x=18, y=-8, z=1, yaw=-.38, pitch=-.02), 34: dict(x=15, y=-10, yaw=-.36, pitch=.02)},
    chest={0: (.5, .3, -.03), 5: (.9, .4, -.12), 8.5: (1.02, .46, -.16), 11: (.72, .34, -.08), 14: (-.05, .02, .03), 18: (-.62, -.2, .1), 26: (-.68, -.2, .1), 34: (-.6, -.08, .06)}, head={0: (.03, .1, 0), 7: (.1, .06, -.05), 13: (0, 0, 0), 19: (-.08, -.1, .03), 34: (-.05, 0, 0)},
    left={0: (-20, -12, dict(yaw=.42, y=3.5, toe=-.45)), 4: (-14, -13, dict(yaw=.35, y=5, toe=-.4)), 8: (2, -12, dict(yaw=.2, y=5, toe=-.2)), 11: (22, -9, dict(y=4, toe=.2)), 13.5: (32, -8, dict(yaw=.05)), 34: (32, -8, dict(yaw=.05))}, right={0: (31, 8, dict(yaw=-.05)), 7: (16, 9, dict(yaw=-.2)), 11: (2, 10, dict(yaw=-.35, y=1, toe=-.2)), 14: (-6, 11, dict(yaw=-.45, y=5, toe=-.6)), 26: (-7, 11, dict(yaw=-.45, y=5.5, toe=-.65)), 34: (-6, 11, dict(yaw=-.45, y=4, toe=-.5))},
    sword={0: low[25], 3: ((22, 62, -19), (.35, -.45, -.82), OVER), 6: ((7, 66, -24), (-.65, -.1, -.75), OVER), 8.5: ((8, 54, -23), (-.8, -.5, -.3), OVER, (-.5, .85, 0)), 10.5: ((20, 49, -17), (-.05, -.93, -.2), OVER, (.98, 0, 0)), 12: ((33, 58, -9), (.72, -.66, -.1), (.2, -.2, 1), (.66, .72, 0)), 13.5: ((41, 80, 1), (.96, .24, .04), (0, -.7, .7), (-.24, .96, 0)), 15.2: ((33, 104, 12), (.52, .84, .1), (-.1, -.8, .6), (-.84, .52, 0)), 17.5: ((20, 116, 20), (-.05, .98, .16), (-.2, -.7, .7), (-.98, -.05, 0)), 25: ((18, 116, 21), (-.12, .97, .18), (-.2, -.7, .7)), 34: ((15, 108, 21), (.05, .98, .15), (-.25, -.7, .7))},
    bow={0: BACK_L, 5: ((8, 72, -28), (.6, .78, 0), (-.5, -.2, -.8)), 9: ((14, 66, -25), (.5, .86, 0), (-.4, -.3, -.8)), 14: WIDE, 18: OPEN, 34: OPEN}, strike=10, rec=16, tail=34, end=36)
# Embrace the Moon
hug = ((5, 74, 17), (.97, .22, -.1), (-.85, -.3, .45), (.1, -1, 0))
if MOVE == 'thrust': play(
    hips={0: dict(x=15, y=-10, yaw=-.36, pitch=.02), 4: dict(x=4, y=-14, z=2, yaw=-.5, pitch=.05), 8: dict(x=-2, y=-19, z=3, yaw=-.6, pitch=.08), 10.5: dict(x=4, y=-18, z=2, yaw=-.3, pitch=.12), 13.5: dict(x=20, y=-22, yaw=.34, pitch=.18), 17: dict(x=23, y=-25, yaw=.5, pitch=.2), 24: dict(x=22, y=-24, yaw=.48, pitch=.19), 34: dict(x=12, y=-13, yaw=.2, pitch=.1)},
    chest={0: (-.6, -.08, .06), 4: (-.7, .06, .07), 8: (-.86, .16, .08), 10.5: (-.55, .16, .04), 13.5: (.46, .26, 0), 17: (.86, .3, -.03), 24: (.84, .29, -.03), 34: (.3, .14, 0)}, head={0: (-.05, 0, 0), 7: (-.1, .1, .05), 14: (.05, .08, 0), 24: (.05, .07, 0), 34: (0, .04, 0)},
    left={0: (32, -8, dict(yaw=.05)), 3: (24, -8.5, dict(yaw=.1, y=3, toe=.1)), 7: (13, -9, dict(yaw=.2, y=3, toe=-.55)), 9.5: (8, -9.5, dict(yaw=.3, y=2, toe=-.3)), 14: (-20, -12, dict(yaw=.42, y=4.5, toe=-.6)), 24: (-21, -12, dict(yaw=.42, y=4.5, toe=-.6)), 34: (-12, -11, dict(yaw=.38, y=2.5, toe=-.3))}, right={0: (-6, 11, dict(yaw=-.45, y=4, toe=-.5)), 4: (-7, 11, dict(yaw=-.45)), 8: (-6, 11, dict(yaw=-.4)), 9.5: (4, 10, dict(y=6, toe=-.3)), 12: (30, 8, dict(y=4, toe=.2)), 13.8: (39, 7.5), 25: (39, 7.5), 34: (24, 8.5)},
    sword={0: ((15, 108, 21), (.05, .98, .15), (-.25, -.7, .7)), 3: ((13, 94, 22), (.55, .83, .05), (-.5, -.5, .7)), 6: ((7, 78, 19), (.93, .35, -.08), (-.8, -.3, .5)), 8: hug, 10: ((9, 74, 16), (.98, .16, -.1), (-.7, -.4, .5), (.1, -1, 0)), 12: ((32, 79, 8), (1, .06, -.07), DOWN, (.05, -1, 0)), 13.7: ((50, 82, 3), (1, .01, -.03), DOWN, (0, -1, 0)), 17: ((53, 81, 2), (1, -.01, -.02), DOWN, (0, -1, 0)), 24: ((50, 81, 3), (1, 0, -.03), DOWN, (0, -1, 0)), 34: ((26, 80, 13), (.82, .52, -.2), SIDE)},
    bow={0: OPEN, 4: ((4, 74, -28), (.7, .7, 0), (-.5, -.2, -.8)), 8: ((17, 74, -19), (.35, .93, 0), (-.3, -.6, -.75)), 10: ((14, 74, -21), (.45, .88, 0), (-.4, -.5, -.8)), 14: BACK_L, 24: ((-20, 72, -28), (.95, .3, 0), (-.6, .3, -.7)), 34: ASIDE}, strike=10, rec=16, tail=34, end=36)
# Three Rings around the Moon
if MOVE == 'sweep': play(
    hips={0: dict(x=12, y=-13, yaw=.2, pitch=.1), 4: dict(x=8, y=-11, z=1, yaw=.06, pitch=.03), 8: dict(x=5, y=-13, z=2, yaw=-.4, pitch=.03), 10.5: dict(x=7, y=-15, z=2, yaw=-.4, pitch=.06), 13.5: dict(x=12, y=-20, yaw=.16, pitch=.12), 17.5: dict(x=14, y=-24, z=-1, yaw=.7, pitch=.14), 26: dict(x=14, y=-24, z=-1, yaw=.76, pitch=.13), 34: dict(x=9, y=-13, yaw=.42, pitch=.08)},
    chest={0: (.3, .14, 0), 4: (.12, -.02, 0), 8: (-.7, -.03, .07), 10.5: (-.9, .06, .08), 13.5: (.05, .16, 0), 17.5: (1.0, .24, -.08), 26: (1.12, .24, -.08), 34: (.6, .13, -.03)}, head={0: (0, .04, 0), 4: (0, .06, 0), 9: (-.1, .05, .03), 14: (0, .06, 0), 20: (.14, .1, -.03), 34: (.04, .05, 0)},
    left={0: (-12, -11, dict(yaw=.38, y=2.5, toe=-.3)), 9: (-12, -12, dict(yaw=.4, y=1, toe=-.1)), 15: (-18, -13, dict(yaw=.55, y=3, toe=-.4)), 26: (-19, -13, dict(yaw=.6, y=3.5, toe=-.45)), 34: (-14, -12, dict(yaw=.42, y=3, toe=-.36))}, right={0: (24, 8.5), 4: (18, 10, dict(y=4, toe=-.1)), 8: (16, 13, dict(y=6, toe=.1)), 11: (24, 14, dict(y=4, toe=.15)), 13.5: (30, 14, dict(yaw=.1)), 26: (30, 14, dict(yaw=.12)), 34: (27, 11, dict(yaw=.05))},
    sword={0: ((26, 80, 13), (.82, .52, -.2), SIDE), 2: ((23, 97, 9), (.62, .42, -.66), (0, -.5, .85)), 4: ((15, 111, 7), (-.2, .28, -.94), (.1, -.3, .95)), 6: ((6, 113, 10), (-.95, .18, -.2), (0, -.3, .95)), 8: ((0, 105, 22), (-.72, .1, .68), (-.2, -.2, .95)), 10: ((2, 91, 29), (-.45, .02, .9), (-.3, -.3, .9)), 11.3: ((14, 86, 27), (.12, 0, .99), (-.3, -.5, .8), (.99, 0, -.12)), 12.6: ((31, 83, 15), (.82, 0, .57), (-.1, -.6, .8), (.57, 0, -.82)), 14: ((39, 80, 0), (.96, -.02, -.28), (.1, -.6, .8), (-.28, 0, -.96)), 16: ((27, 77, -15), (.25, -.02, -.97), (.3, -.5, .8), (-.97, 0, -.25)), 18: ((18, 76, -21), (-.4, .03, -.92), OVER), 25: ((15, 76, -22), (-.55, .06, -.83), OVER), 34: ((20, 79, -12), (.35, .4, -.85), OVER)},
    bow={0: ASIDE, 5: ((10, 78, -27), (.5, .85, 0), (-.5, -.3, -.8)), 10: ((14, 76, -25), (.5, .85, 0), (-.45, -.35, -.8)), 15: WIDE, 19: BACK_L, 34: ASIDE}, strike=10, rec=16, tail=34, end=36)
# Rhinoceros Gazes at the Moon, and the wheel out of it
gaze = ((-13, 74, 29), (-.86, -.4, .3), (-.3, .5, .8))
if MOVE == 'smite': play(
    hips={0: dict(y=-3), 6: dict(x=-3, y=-8, z=1, yaw=-.24, pitch=.04), 14: dict(x=-4, y=-10, z=2, yaw=-.4, pitch=.02), 28: dict(x=-12, y=-22, z=4, yaw=-.62, pitch=.06), 34: dict(x=-14, y=-25, z=4, yaw=-.7, pitch=.07), 36.5: dict(x=0, y=-14, z=2, yaw=-.24, pitch=.02), 39: dict(x=16, y=-18, yaw=.26, pitch=.2), 43: dict(x=20, y=-28, yaw=.38, pitch=.3), 56: dict(x=19, y=-27, yaw=.37, pitch=.28), 76: dict(x=10, y=-12, yaw=.2, pitch=.09)},
    chest={0: (0, .03, 0), 6: (-.34, .06, .06), 14: (-.6, -.02, .06), 28: (-.88, .1, .14), 34: (-1.0, .12, .17), 36.5: (-.52, -.18, .06), 39.3: (.3, .3, 0), 43: (.54, .56, -.03), 56: (.53, .52, -.03), 76: (.3, .15, 0)}, head={0: (0, .03, 0), 14: (-.1, .02, .03), 28: (-.16, .06, .05), 34: (-.18, .07, .06), 40: (0, .12, 0), 45: (.05, .2, 0), 56: (.03, .15, 0), 76: (0, .04, 0)},
    left={0: (4, -9.5), 16: (12, -9, dict(yaw=.05, y=3, toe=.1)), 28: (26, -8, dict(yaw=0)), 35: (27, -8), 37: (6, -11, dict(yaw=.3)), 40: (-16, -12, dict(yaw=.42, y=4, toe=-.5)), 56: (-19, -12, dict(yaw=.42, y=5, toe=-.65)), 76: (-12, -11, dict(yaw=.38, y=2.5, toe=-.3))},
    right={0: (-3, 9.5), 14: (-10, 11, dict(yaw=-.4)), 28: (-14, 12, dict(yaw=-.7)), 34: (-14, 12, dict(yaw=-.7)), 35.6: (-4, 11, dict(yaw=-.3, y=8, toe=-.4)), 37.2: (18, 9, dict(y=8, toe=.15)), 39: (34, 8), 57: (34, 8), 76: (23, 8.5)},
    sword={3: OUT[0], 6: OUT[1], 8: OUT[2], 10.5: OUT[3], 13: ((4, 108, 24), (-.55, .7, .45), (-.2, -.3, .9)), 18: ((0, 98, 30), (-.6, .3, .72), (-.2, 0, 1)), 23: ((-7, 84, 31), (-.8, -.15, .55), (-.3, .3, .9)), 28: ((-11, 76, 30), (-.86, -.36, .34), (-.3, .5, .8)), 34: gaze, 35: ((-8, 88, 29), (-.96, .02, .25), (-.2, .3, .95)), 36: ((3, 111, 20), (-.72, .68, .12), (-.1, -.2, 1), (.68, .72, 0)), 37.1: ((22, 114, 9), (.3, .95, 0), (.1, -.5, .85), (.95, -.3, 0)), 38.3: ((40, 94, 2), (.95, .3, 0), (0, -.6, .8), (.3, -.95, 0)), 39.5: ((43, 70, -1), (.92, -.38, -.05), (0, .2, 1), (-.38, -.92, 0)), 42: ((35, 49, -5), (.8, -.58, -.12), (0, .3, 1), (-.58, -.8, 0)), 56: ((34, 49, -5), (.83, -.54, -.12), (0, .3, 1)), 66: ((29, 66, 4), (.9, -.05, -.1), SIDE), 76: ((26, 80, 13), (.82, .52, -.2), SIDE)}, sheathed={0: 0}, out=((0, 0), (2, 0), (3, 1), (78, 1)),
    bow={0: READY, 14: ((18, 80, -25), (.4, .9, .05), (-.4, -.5, -.75)), 28: ((26, 82, -20), (.3, .95, .05), (-.2, -.7, -.65)), 34: ((27, 83, -19), (.3, .95, .05), (-.2, -.7, -.65)), 36.5: ((14, 82, -26), (.5, .85, 0), (-.4, -.4, -.8)), 40: BACK_L, 56: ((-19, 72, -28), (.95, .3, 0), (-.6, .3, -.7)), 76: ASIDE}, strike=34, rec=42, tail=76, end=78)
# the blade goes once round beside her as she straightens up, and then home
if MOVE == 'away': play(
    hips={0: dict(x=9, y=-12, yaw=.18, pitch=.09), 14: dict(x=6, y=-9, yaw=.05, pitch=.05), 30: dict(x=1, y=-4, z=1, yaw=-.14, pitch=.03), 48: dict(y=-3, z=1, yaw=-.12, pitch=.03), 70: dict(y=-2)},
    chest={0: (.28, .13, 0), 8: (.12, .1, 0), 18: (-.16, .02, .04), 30: (-.26, .05, .05), 48: (-.22, .1, .06), 70: (0, .03, 0)}, head={0: (0, .04, 0), 16: (0, .03, 0), 32: (-.2, .16, .04), 44: (-.18, .2, .04), 56: (0, .04, 0), 70: (0, .03, 0)},
    left={0: (-12, -11, dict(yaw=.38, y=2.5, toe=-.3)), 14: (-12, -11, dict(yaw=.38, y=2.5, toe=-.3)), 22: (-3, -10, dict(yaw=.25, y=5, toe=-.3)), 30: (5, -9.5, dict(yaw=.15)), 70: (4, -9.5)}, right={0: (24, 8.5), 30: (14, 9), 36: (4, 9.5, dict(y=4, toe=-.2)), 43: (-3, 9.5), 70: (-3, 9.5)},
    sword={0: ((25, 80, 13), (.82, .55, -.15), SIDE), 5: ((27, 80, 18), (.96, -.2, .15), SIDE), 9: ((23, 78, 25), (.25, -.92, .3), SIDE), 13: ((17, 82, 29), (-.75, -.5, .42), (-.4, -.2, .9)), 17: ((14, 91, 29), (-.72, .55, .42), (-.4, -.3, .9)), 21: ((15, 100, 27), (-.1, .95, .3), (-.3, -.4, .85)), 25: ((18, 105, 27), (-.45, .3, .84), (-.2, -.1, 1)), 28.5: ((19, 103, 27), (-.55, -.55, .6), (-.2, .1, 1)), 32: ((21, 98, 26), (-.68, -.7, -.15), (-.1, .1, 1)), 37: ((20, 91, 18), (-.64, -.76, .04), (-.3, .1, 1)), 41: ((14, 81, 11), (-.54, -.82, .2), (-.6, .1, .8)), 70: ((13, 72, 17), (.8, .4, -.2), SIDE)}, sheathed={45: 0, 51: 0}, out=((0, 1), (46, 1), (47, 0), (72, 0)),
    bow={0: ASIDE, 16: ASIDE, 34: ((4, 64, -27), (.8, .58, 0), (-.7, -.2, -.7)), 70: READY}, strike=1, rec=2, tail=60, end=72)
if MOVE == 'counter': play(
    hips={0: dict(x=-1, y=-6, yaw=.1, pitch=.04), 6: dict(x=-4, y=-10, yaw=.5, pitch=.06), 11: dict(x=-3, y=-11, yaw=.6, pitch=.06), 15: dict(x=7, y=-10, yaw=.1, pitch=.06), 19: dict(x=12, y=-12, yaw=-.4, pitch=.06), 28: dict(x=12, y=-12, yaw=-.5, pitch=.05), 40: dict(x=8, y=-9, yaw=-.1, pitch=.06)},
    chest={0: (.1, .08, 0), 6: (.8, .12, -.05), 11: (1.05, .16, -.08), 15.5: (.2, .12, -.02), 19.5: (-.75, .04, .06), 28: (-.9, .02, .08), 40: (-.1, .1, .02)}, head={0: (0, .04, 0), 9: (.12, .06, -.03), 16: (0, .05, 0), 24: (-.12, .02, .03), 40: (0, .04, 0)},
    left={0: (6, -10), 9: (6, -10, dict(yaw=.2)), 12: (12, -9, dict(y=5, toe=.1)), 15: (23, -8.5, dict(yaw=.12)), 32: (23, -8.5, dict(yaw=.12)), 40: (18, -9, dict(yaw=.2))}, right={0: (-8, 10, dict(yaw=-.2)), 13: (-9, 11, dict(yaw=-.3)), 18: (-14, 12, dict(yaw=-.45, y=4, toe=-.5)), 30: (-14, 12, dict(yaw=-.45, y=3.5, toe=-.42)), 40: (-10, 11, dict(yaw=-.3, y=1, toe=-.1))},
    sword={0: ((20, 86, 6), (.4, .85, -.3), SIDE), 6: ((18, 88, -10), (-.1, .6, -.8), OVER), 11: ((14, 86, -20), (-.55, .1, -.83), OVER), 13.5: ((26, 86, -14), (.3, .03, -.95), OVER, (.95, 0, .3)), 15.2: ((37, 86, 0), (.93, 0, -.35), (.1, -.5, .85), (.35, 0, .93)), 16.7: ((36, 87, 14), (.85, .03, .52), (-.1, -.6, .8), (-.52, 0, .85)), 18.5: ((21, 89, 28), (.05, .06, 1), (-.3, -.5, .8), (-1, 0, .05)), 21: ((8, 91, 32), (-.6, .15, .78), (-.3, -.4, .85)), 28: ((5, 91, 32), (-.7, .2, .68), (-.3, -.4, .85)), 40: ((22, 82, 17), (.75, .62, .1), SIDE)},
    bow={0: ((16, 76, -20), (.4, .9, 0), (-.4, -.4, -.8)), 9: ((2, 70, -28), (.7, .7, 0), (-.6, -.1, -.8)), 18: OPEN, 40: ASIDE}, strike=13, rec=20, tail=40, end=42)
if MOVE == 'crit':
    back, inn = ((-3, 70, 21), (.98, .16, -.1), (-.85, -.3, .45), (.1, -1, 0)), ((33, 73, 6), (.98, .16, -.1), DOWN, (.1, -1, 0))
    play(hips={0: dict(y=-4, yaw=-.2), 10: dict(x=-2, y=-10, yaw=-.5, pitch=.05), 18: dict(x=-1, y=-12, yaw=-.55, pitch=.07), 22: dict(x=12, y=-14, yaw=.25, pitch=.13), 27: dict(x=13, y=-14, yaw=.34, pitch=.13), 34: dict(x=6, y=-12, yaw=-.4, pitch=.08), 39: dict(x=14, y=-15, yaw=.35, pitch=.14), 44: dict(x=14, y=-15, yaw=.4, pitch=.14), 56: dict(x=2, y=-13, yaw=-.6, pitch=.05), 64: dict(x=1, y=-14, yaw=-.66, pitch=.05), 70: dict(x=18, y=-19, yaw=.45, pitch=.18), 75: dict(x=19, y=-19, yaw=.5, pitch=.18), 80: dict(x=10, y=-12, yaw=-.1, pitch=.06), 90: dict(x=7, y=-9, yaw=-.3, pitch=.04), 100: dict(x=6, y=-8, yaw=-.1, pitch=.05)},
        chest={0: (-.1, .05, 0), 10: (-.75, .1, .06), 18: (-.9, .12, .07), 22: (.4, .22, 0), 27: (.52, .22, -.02), 34: (-.65, .12, .05), 39: (.5, .24, 0), 44: (.58, .23, -.02), 56: (-1.0, .05, .08), 64: (-1.08, .06, .09), 70: (.72, .3, -.03), 75: (.8, .3, -.04), 80: (-.2, .12, .02), 90: (-.75, .02, .07), 100: (-.3, .07, .03)}, head={0: (0, .04, 0), 18: (-.06, .1, .03), 40: (.03, .1, 0), 62: (-.08, .08, .04), 72: (.05, .1, 0), 88: (-.06, .03, .03), 100: (0, .04, 0)},
        left={0: (5, -9.5), 19: (6, -9.5, dict(yaw=.2)), 66: (4, -10, dict(yaw=.25)), 71: (-12, -11, dict(yaw=.4, y=4, toe=-.55)), 78: (-12, -11, dict(yaw=.4, y=4, toe=-.55)), 100: (-10, -11, dict(yaw=.38, y=2, toe=-.25))}, right={0: (-3, 9.5), 17: (-9, 10, dict(yaw=-.25, y=1, toe=-.1)), 20: (8, 9, dict(y=5, toe=.1)), 22: (20, 8.5), 63: (20, 8.5), 66: (24, 8.5, dict(y=5, toe=.15)), 70: (33, 8), 80: (33, 8), 90: (24, 8.5, dict(y=2)), 100: (20, 8.5)},
        sword={3: OUT[0], 6: OUT[1], 9: ((17, 98, 28), (-.3, -.3, .9), (-.2, -.2, .95)), 13: ((4, 82, 26), (.7, .1, .6), (-.7, -.3, .6)), 18: back, 20: ((6, 71, 17), (.98, .16, -.1), (-.7, -.4, .5), (.1, -1, 0)), 22: inn, 26: inn, 33: back, 35: back, 37: ((10, 71, 16), (.98, .16, -.1), (-.7, -.4, .5), (.1, -1, 0)), 39: inn, 43: inn, 54: ((-8, 80, 24), (.97, .1, -.2), (-.85, -.1, .5), (0, 1, 0)), 64: ((-10, 82, 23), (.98, .06, -.18), (-.85, -.1, .5), (0, 1, 0)), 67: ((8, 82, 16), (.99, .04, -.12), (-.6, -.4, .6), (0, 1, 0)), 70: ((43, 82, 4), (1, .02, -.04), DOWN, (0, 1, 0)), 75: ((45, 82, 3), (1, .02, -.03), DOWN, (0, 1, 0)), 79: ((22, 84, 22), (.8, .1, .6), (-.4, -.5, .75)), 83: ((8, 90, 32), (-.1, .3, .95), (-.3, -.4, .85)), 90: ((5, 92, 32), (-.4, .6, .7), (-.3, -.5, .8)), 100: ((20, 84, 19), (.7, .7, .1), SIDE)}, sheathed={0: 0}, out=((0, 0), (2, 0), (3, 1), (102, 1)),
        bow={0: READY, 16: ((12, 74, -26), (.5, .85, 0), (-.5, -.3, -.8)), 22: ASIDE, 34: ((4, 70, -28), (.7, .7, 0), (-.6, 0, -.8)), 39: ASIDE, 60: ((10, 74, -27), (.5, .85, 0), (-.5, -.3, -.8)), 70: ((-14, 72, -28), (.88, .45, 0), (-.5, .3, -.8)), 78: ((-13, 72, -28), (.88, .45, 0), (-.5, .3, -.8)), 100: ASIDE}, strike=22, rec=73, tail=100, end=102)
