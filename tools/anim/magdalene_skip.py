"""Mary's light skipping, a step and a hop on the same foot, then the other side. The movement was made from words by Meshy and read off its bones (skip.json); here it is laid on her own skeleton, made alike on both sides so that it goes round without a seam, and calmed: a lower hop, a level head. 60 frames are one stride, the left foot stepping at 0 and the right one at 30, as `HOPS` in src/tread.ts has it, which places her feet in the game (those here are only to look at).
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rig import B, LIMB, Rig, V, lean
from mathutils import Matrix, Quaternion
D = {r['f']: r for r in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skip.json')))['frames']}
HOP, LEAN, LEVEL, SWING = .6, .55, .35, 1.35        # how much stays of the hop, the lean and the nodding head, and how far the arms swing
OTHER = {'handL': 'handR', 'elbowL': 'elbowR'}

def at(k, f):
    i = int(f // 1); h = f - i; a, b = D[i][k], D[i + 1][k]
    return [x + (y - x) * h for x, y in zip(a, b)] if isinstance(a, list) else a + (b - a) * h
def turned(k, v): return v if not isinstance(v, list) else [v[0], v[1], -v[2]] if k[:4] in ('hand', 'elbo') else [-v[0], v[1], -v[2]]
def both(k, t):
    """At `t` of a stride: what the two halves of it have in common, one turned over for the other."""
    t %= 1; swap = {**OTHER, **{b: a for a, b in OTHER.items()}}; one = at(k, 102 + 29 * t); u = (t + .5) % 1; two = turned(k, at(swap.get(k, k), 102 + 29 * u))
    return [(x + y) / 2 for x, y in zip(one, two)] if isinstance(one, list) else (one + two) / 2
mean = {k: [sum(both(k, i / 60)[j] for i in range(60)) / 60 for j in range(3)] for k in ('hips', 'chest', 'head', 'handL', 'handR')}
r = Rig(sys.argv[1], 'magdalene_skip', 60)
for f in range(0, 61, 3):
    t = f / 60; h, c, d = both('hips', t), both('chest', t), both('head', t); lift = both('lift', t)
    r.hips(f, y=-1.2 + lift * (HOP if lift > 0 else .8), yaw=h[0], pitch=.02 + (h[1] - mean['hips'][1]) * .7, roll=h[2] * .8)
    r.bend(f, 'spine', (h[0] + c[0]) / 2, .04 + (c[1] - mean['chest'][1]) * .4, (h[2] + c[2]) * .3); r.bend(f, 'chest', c[0], .06 + (c[1] - mean['chest'][1]) * LEAN, c[2] * .6)
    r.bend(f, 'head', d[0] * LEVEL, .02 + (d[1] - mean['head'][1]) * LEVEL, d[2] * LEVEL)
    for s in 'LR':
        w, e, m = both(f'hand{s}', t), both(f'elbow{s}', t), mean[f'hand{s}']; side = 1 if s == 'R' else -1; sh = r.at(f'upper.{s}'); far = V((m[0] + (w[0] - m[0]) * SWING + 1.5, w[1] + 1.4, side * max(5.5, abs(w[2])))); far = far * min(1, 31.6 / far.length); q = Quaternion(V((0, 0, 1)), max(0, far.x) * .02)
        r.hand(f, s, sh + far, q.to_matrix(), V((-1, 0, side * .35)))
for f in range(0, 61, 5):
    for s, o in (('L', 0), ('R', .5)):
        g = (f / 60 + o) % 1; r.foot(f, s, 8 - 40 * min(g / .55, 1) if g < .55 else -32 + 40 * (g - .55) / .45, (-1 if s == 'L' else 1) * 4.4, 6 if .15 < g < .45 or g > .6 else 0)
for f in (0, 60): r.string(f, 0)
r.ease('pelvis', 'spine', 'chest', 'head', 'hand_ik.L', 'hand_ik.R', 'fore_pole.L', 'fore_pole.R', handle='AUTO')
r.save(sys.argv[2], sys.argv[3], 0, 0, 0, what='bow')
