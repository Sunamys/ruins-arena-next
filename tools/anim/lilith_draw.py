"""Lilith draws the sword at her left hip and cuts with it in the same movement, up and across from her left to her right, then looks after it and puts it away.

After nukitsuke, the drawing cut of iaido, and Marozzo's falso dritto. The weight sinks onto the left leg as the hand finds the hilt; the hips open first, the shoulders after them, the arm after those and the blade last. The right foot lands as the edge does. 60 frames a second.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rig import Rig
STRIKE, REC, TAIL, END = 10, 16, 34, 92
R = Rig(sys.argv[1], 'lilith_draw', END); L = lambda *a, **k: (a, k)

# Hips: they sink and coil to the left, then lead.
for f, k in ((0, dict(y=-2, yaw=-.1)), (5, dict(x=-4, y=-8, z=-2, yaw=.36, pitch=.1)), (9, dict(x=1, y=-13, z=-1, yaw=.3, pitch=.16)), (13, dict(x=9, y=-15, yaw=-.3, pitch=.14)), (17, dict(x=11, y=-14, z=1, yaw=-.62, pitch=.1)), (25, dict(x=10, y=-12.5, z=1, yaw=-.66, pitch=.08)), (34, dict(x=8, y=-10, yaw=-.5, pitch=.07)), (46, dict(x=4, y=-6, yaw=-.16, pitch=.05)), (58, dict(x=1, y=-5, z=-1, yaw=.16, pitch=.05)), (74, dict(y=-4, z=-1, yaw=.14, pitch=.05)), (92, dict(y=-2, yaw=-.12))): R.hips(f, **k)
R.ease('pelvis')
# The shoulders, two frames later and further; the spine between them.
CH = ((0, .0, .06, 0), (6, .8, .3, -.06), (10, .86, .34, -.05), (14, .1, .26, .06), (18, -.82, .1, .12), (26, -.98, .06, .1), (34, -.8, .08, .06), (47, -.15, .14, 0), (59, .5, .2, -.04), (74, .42, .22, -.03), (92, -.1, .06, 0))
HP = {f: k for f, k in ((0, -.1), (6, .36), (10, .22), (14, -.4), (18, -.63), (26, -.65), (34, -.5), (47, -.14), (59, .16), (74, .14), (92, -.12))}
for f, y, p, r in CH: R.bend(f, 'spine', (y + HP[f]) / 2, p * .6, r * .5)
R.ease('spine')
for f, y, p, r in CH: R.bend(f, 'chest', y, p, r)
R.ease('chest')
# She never looks away from whoever it is, until she puts the sword up.
for f, y, p, r in ((0, 0, .03, 0), (7, .16, .12, -.05), (14, 0, .06, .02), (20, -.12, .02, .05), (34, -.08, .05, .02), (52, .05, .1, 0), (62, .24, .3, -.05), (72, .2, .26, -.04), (84, .02, .05, 0), (92, 0, .03, 0)): R.bend(f, 'head', y, p, r)
R.ease('head')
# Feet: the left bears her and turns on its ball; the right goes through and lands on frame 14, heel first.
for f, a, k in ((0, (7, -9.4), {}), (6, (4, -10), dict(yaw=.35)), (12, (-9, -11), dict(yaw=.5, y=6, toe=-.15)), (15, (-17, -12), dict(yaw=.42, y=9, toe=-.55)), (26, (-17, -12), dict(yaw=.45, y=8, toe=-.42)), (36, (-16, -12), dict(yaw=.45, y=7, toe=-.3)), (44, (-6, -11), dict(yaw=.3, y=9, toe=-.35)), (52, (5, -10), dict(yaw=.22)), (92, (7, -9.4), dict(yaw=.05))): R.foot(f, 'L', *a, **k)
for f, a, k in ((0, (-6, 10.4), {}), (4, (-7, 10), dict(y=7, toe=-.35)), (8, (4, 9), dict(y=13, toe=-.3)), (11, (18, 8), dict(y=9, toe=.2)), (14, (25, 7.5), dict(yaw=-.08)), (36, (25, 7.5), dict(yaw=-.08)), (58, (25, 7.5), dict(yaw=-.08)), (66, (10, 9), dict(y=9, toe=-.3, yaw=-.06)), (74, (-5, 10.4), {}), (92, (-6, 10.4), {})): R.foot(f, 'R', *a, **k)
R.ease('foot_ik.L', 'foot_ik.R', 'shin_pole.L', 'shin_pole.R')

# The sword hand, keyed on the finished trunk.
R.sword(0, (14, 74, 9), (.2, .5, -.8), None, (-.4, -.6, .7))
R.scabbard(5); R.scabbard(6.5); R.scabbard(8.5, 13); R.scabbard(10, 27)
for f, at, blade, elbow, *edge in (
    (11.5, (31, 74, -8), (-.4, -.2, -.88), (.2, -.9, .4), (.9, .1, -.3)),
    (13, (39, 78, 2), (.6, .0, -.8), (0, -.9, .4), (.8, .2, .4)),
    (14.5, (40, 84, 15), (.95, .22, .1), (-.3, -.9, .3), (-.05, .1, .95)),
    (16, (27, 92, 32), (.6, .45, .68), (-.4, -.9, 0), (-.5, .1, .5)),
    (18, (11, 97, 36), (-.2, .8, .58), (-.5, -.8, .2), (-.5, -.35, .4)),
    (23, (4, 98, 36), (-.45, .82, .4), (-.4, -.9, .2)),
    (34, (4, 94, 34), (-.3, .88, .42), (-.4, -.9, .2)),
    (41, (15, 82, 28), (.45, .6, .65), (-.4, -.9, .2)),
    (46, (24, 72, 17), (.85, -.35, .3), (-.4, -.8, .5)),
    (51, (27, 72, 6), (.75, -.1, -.65), (-.1, -.8, .5)),
    (56, (28, 75, -5), (-.05, -.15, -.98), (.2, -.8, .45))): R.sword(f, at, blade, edge[0] if edge else None, elbow)
R.scabbard(61, 26); R.scabbard(71, 3); R.scabbard(74); R.scabbard(77)
R.sword(92, (14, 74, 9), (.2, .5, -.8), None, (-.4, -.6, .7))
R.ease('hand_ik.R', 'fore_pole.R', handle='AUTO')
for f, o in ((0, 0), (6, 0), (7, 1), (74, 1), (75, 0), (92, 0)): R.drawn(f, o)
for c in R.curves():
    if 'influence' in c.data_path:
        for k in c.keyframe_points: k.interpolation = 'LINEAR'
# The bow hand: out of the way, then thrown back as she opens, as a fencer's is.
for f, at, stave, elbow in ((0, (24, 76, -6), (.25, .95, .1), (-.3, -.8, -.5)), (6, (12, 66, -28), (.75, .6, -.2), (-.5, -.5, -.7)), (11, (0, 64, -30), (.9, .3, .1), (-.8, -.1, -.5)), (14, (-7, 63, -33), (.85, .45, .1), (-.7, .4, -.4)), (17, (-8, 69, -27), (.65, .7, .1), (-.2, .25, -.9)), (26, (-8, 71, -24), (.6, .78, .1), (-.2, .2, -.9)), (36, (-7, 67, -26), (.7, .65, .1), (-.4, .1, -.8)), (50, (2, 62, -30), (.85, .45, .1), (-.7, -.3, -.6)), (74, (6, 62, -30), (.8, .5, 0), (-.7, -.3, -.6)), (92, (24, 76, -6), (.25, .95, .1), (-.3, -.8, -.5))): R.bow(f, at, stave, elbow)
R.ease('hand_ik.L', 'fore_pole.L')
R.save(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None, STRIKE, REC, TAIL)
