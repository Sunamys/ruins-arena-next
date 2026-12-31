"""Lilith low over the ground: her dash, her slide and her wavedash (the owner, 31 December 2026: after Legolas, and with all of her used to bring her weight down).

What is taken from Legolas is the ride on the shield down the stairs of Helm's Deep in The Two Towers: he stands on it side-on and shoots all the way down. How he sets his feet is not written down anywhere we found, so the footing is that of Chinese long fist, which her leg sweep is from as well:
slide   pu bu, the drop stance: all her weight over one leg folded deep, the other long and nearly straight along the ground the way she goes, the back upright. Going ahead or to her left the left foot leads, the bow's own side, else the right one
skid    the wavedash: ma bu, the horse stance, turned along the way she goes as someone rides a board, both knees bent wide, her weight a little behind the middle
dash    gong bu, the bow stance, drawn out into one long low bound: the knee deep over the leading foot, the other leg stretched out behind on its toes, the chest down over the thigh, the arms swept back

All three are laid out by where she goes and not by time: ahead at 0, to her right at 10, back at 20, to her left at 30.
"""
import math, sys
from lilith_kick import Kick, MOVE, NAME, V
from rig import Quaternion, UP
TAU = math.tau; mix = lambda a, b, k: a + (b - a) * k

def ease(x): x = max(0, min(1, x)); return x * x * (3 - 2 * x)

R = Kick(sys.argv[1], NAME, 40); F = range(0, 41, 5); P = {}
for f in F:
    a = TAU * f / 40; x, z = math.cos(a), math.sin(a); ahead, back, side = max(0, x), max(0, -x), abs(z)
    if MOVE == 'dash':
        r = ease(.5 + 1.2 * (z + .45)); yaw = .3 * ahead * (2 * r - 1) - .25 * back; hip = (4 * x, -17 - 3 * side, 4 * z)       # r: how far the right foot is the one that leads
        P[f] = dict(r=r, hips=dict(x=hip[0], y=hip[1], z=hip[2], yaw=yaw, pitch=.42 * ahead + .12 * side + .1 * back, roll=.2 * z), chest=(yaw * .3 - .12, .72 * ahead + .4 * side + .42 * back, .2 * z), head=(0, .14 * ahead, .05 * z), lead=24, trail=-38, wide=6, toes=(.05, -.95))
    elif MOVE == 'slide':
        r = ease(.5 + (z - x)); yaw = -.95 * abs(x) ** 1.3 - .12 * side; P[f] = dict(r=r, hips=dict(x=-8 * x, y=-32, z=-8 * z, yaw=yaw, pitch=.12 - .05 * x, roll=-.08 * z), chest=(mix(-.35, -.62, abs(x)), .16 + .06 * x, -.06 * z), head=(-.02, 0, 0), lead=37, trail=-11, wide=5, toes=(.22, 0))
    else:
        r = ease(.5 + (z - x)); yaw = -.9 * abs(x) ** 1.3 - .1 * side; P[f] = dict(r=r, hips=dict(x=-4 * x, y=-21, z=-4 * z, yaw=yaw, pitch=.14 - .1 * x, roll=-.1 * z), chest=(mix(-.3, -.6, abs(x)), .22 - .04 * x, -.06 * z), head=(-.02, .02, 0), lead=20, trail=-20, wide=5, toes=(0, 0))
    P[f] |= dict(way=(x, z), yaw=yaw)
for f, p in P.items(): R.hips(f, **p['hips'])
R.ease('pelvis')
for f, p in P.items(): h, c = p['hips'], p['chest']; R.bend(f, 'spine', *((c[i] + h[k]) / 2 for i, k in enumerate(('yaw', 'pitch', 'roll'))))
R.ease('spine')
for f, p in P.items(): R.bend(f, 'chest', *p['chest'])
R.ease('chest')
for f, p in P.items(): R.bend(f, 'head', *p['head'])
R.ease('head')
for f, p in P.items():
    x, z = p['way']; yaw = p['yaw']; out = V((math.sin(yaw), 0, math.cos(yaw))); face = V((math.cos(yaw), 0, -math.sin(yaw)))      # the right of her hips, and where they face
    for s, d, k in (('L', -1, 1 - p['r']), ('R', 1, p['r'])):
        along = mix(p['trail'], p['lead'], k); at = V((x, 0, z)) * along + out * d * (p['wide'] + 9 * 4 * k * (1 - k)); toe = mix(p['toes'][1], p['toes'][0], k)
        # The knee goes out over the toes: she opens her hips, or she could not sit that low.
        open_ = {'slide': .55, 'skid': .6, 'dash': .15}[MOVE]; turned = yaw - d * open_; R.foot(f, s, at.x, at.z, max(0, -toe) * 9, turned, toe, knee=Quaternion(UP, turned) @ V((1, .15, 0)))
for f, p in P.items():
    x, z = p['way']; ahead, back, side = max(0, x), max(0, -x), abs(z); R.sc.frame_set(f); c = R.at('chest'); t = Quaternion(UP, p['chest'][0]); put = lambda *v: c + t @ V(v)
    if MOVE == 'dash': R.bow(f, put(-13 * ahead + 7 * (1 - ahead), -8 + 4 * ahead, -27), (.93, .25, -.25), (-.8, .1, -.5), raked=False); R.free(f, put(-16 * ahead + 3 * (1 - ahead), -8 + 4 * ahead, 23), (-.8, .2, .5))
    elif MOVE == 'slide': R.bow(f, put(17, -7, -21), t @ V((.86, .46, .1)), (-.3, -.7, -.6), raked=False); R.free(f, put(-13, -3, 24), (-.5, -.5, .7))
    else: R.bow(f, put(14, -10, -22), t @ V((.86, .46, .05)), (-.4, -.7, -.6), raked=False); R.free(f, put(-9, -9, 24), (-.6, -.4, .7))
R.ease('foot_ik.L', 'foot_ik.R', 'shin_pole.L', 'shin_pole.R', 'hand_ik.L', 'hand_ik.R', 'fore_pole.L', 'fore_pole.R'); R.string(0, 0); R.string(40, 0)
R.save(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None, 1, 2, 40, 1, 'bow')
