"""Arthur's held slash from his right, Fiore's mandritto out of posta di donna (see arthur_king.py), with the body of a movement made by Meshy from words (task 01a2ca00-bf21-71ed-b592-bb802cb6978c, 31 December 2026). The owner saw it beside the one before and liked it much better. bash tools/anim/make.sh arthur_broadr

arthur_meshy.json is that movement read off the skeleton: trunk (yaw, pitch, roll) and feet by the length of a leg, 120 a second. Hips, chest, steps and how deep he sinks are Meshy's, at the times of the rules (BROAD in src/sim.ts). Ours: the sword and both hands, since Meshy knows of no sword; how far he folds forward (it bent his chest level with the ground); his eyes on the other; and the way out of his guard and back into it.
"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from knight import Knight, along
D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'arthur_meshy.json'))); LEG = 48
BREVE = (16, -20, 6, .14, .68, 0)
CLOCK = {0: 1.02, 24: 1.02, 31: 1.0, 37: .975, 39.5: 1.05, 42.3: 1.2, 44: 1.29, 47: 1.4, 52: 1.5, 66: 1.95, 96: 2.1}      # frame of the game: second of Meshy's
HIPX = {0: -8, 24: -9, 31: -10, 37: -12, 40: 1, 42.5: 13, 46: 18, 52: 20, 66: 19, 96: 19}        # the game carries him along, so in the clip his hips only sway about the middle
def line(keys, f): k = sorted(keys); b = next(n for n in k if n >= f); a = max(n for n in k if n <= f); return keys[a] if a == b else keys[a] + (keys[b] - keys[a]) * (f - a) / (b - a)
def meshy(t):
    i = t * D['rate'] - D['from']; k = min(len(D['rows']) - 2, max(0, int(i))); h = i - k; a, b = D['rows'][k], D['rows'][k + 1]
    return {n: [x + ((y - x + math.pi) % math.tau - math.pi if n in ('hips', 'chest', 'head', 'fyawR', 'fyawL') else y - x) * h for x, y in zip(a[n], b[n])] for n in a}
def soft(x, most): return most * math.tanh(x / most)
def pose(f):
    m = meshy(line(CLOCK, f)); hx, hy, hz = m['hip']; g = D['ground']; o = {}; bow = soft(m['chest'][1], .6)
    o['hips'] = [line(HIPX, f), (hy - g - 1) * LEG, 0, m['hips'][0], soft(m['hips'][1], .3), soft(m['hips'][2], .3)]
    o['chest'] = [soft(m['chest'][0], 1.5), bow, soft(m['chest'][2], .35)]; o['head'] = [soft(m['head'][0] * .4, .3), .05 + bow * .12, soft(m['head'][2], .1)]
    for s in 'RL': x, y, z = m['foot' + s]; o[s] = [o['hips'][0] + (x - hx) * LEG, (z - hz) * LEG, max(0, (y - g) * LEG - 1), m['fyaw' + s][0], soft(-m['fyaw' + s][1], .75)]
    return o
GUARD = dict(hips=[0, -4, 0, -.12, 0, 0], chest=[-.16, .02, 0], head=[0, .03, 0], R=[12, 8.5, 0, -.12, 0], L=[-13, -10.5, 1.5, .3, -.18])
def blend(f):
    p = pose(f); go = 0
    ease = lambda t: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, t)))
    for n, (a, b, c, d) in dict(hips=(0, 24, 64, 88), chest=(0, 24, 64, 88), head=(0, 20, 64, 88), R=(8, 21, 66, 78), L=(0, 11, 74, 87)).items():      # one foot after the other
        w = min(ease((f - a) / (b - a)), 1 - ease((f - c) / (d - c))); p[n] = [x + (y - x) * w for x, y in zip(GUARD[n], p[n])]
        if n in 'RL': p[n][2] += math.sin(math.pi * w) ** 2 * 5
    return p
SWORD = {0: BREVE, 8: (12, -12, 14, -.75, 1.1, .5), 16: (4, -6, 21, -1.6, 1.05, 1.0), 24: (-6, -3, 25, -2.05, .85, 1.2), 31: (-9, -3, 25, -2.2, .78, 1.3), 37: (-13, -2, 24.5, -2.4, .7, 1.35), 39.5: (1, 2, 23, -1.85, .3, 1.5), 41: (17, 2, 14, -1.0, .22, 1.4), 42.3: (28, -3, 3, -.05, .06, 1.35), 43.7: (26, -7, -6, .8, -.1, 1.35), 46: (18, -11, -11, 1.45, -.2, 1.35), 52: (14, -13, -12, 1.85, -.2, 1.35), 64: (14, -13, -12, 1.85, -.16, 1.35), 76: (16, -14, -5, 1.0, .5, .7), 87: BREVE, 96: BREVE}
name = os.path.basename(sys.argv[2]).removesuffix('.ts'); K = Knight(sys.argv[1], name, 96); P = {f: blend(f) for f in range(97)}
for f in P: K.hips(f, *P[f]['hips'])
for f, p in P.items(): K.bend(f, 'spine', (p['chest'][0] + p['hips'][3]) / 2, (p['chest'][1] + p['hips'][4]) / 2, (p['chest'][2] + p['hips'][5]) / 2)
for n in ('chest', 'head'):
    for f, p in P.items(): K.bend(f, n, *p[n])
for f, p in P.items():
    for s in 'RL': x, z, y, yaw, toe = p[s]; K.foot(f, s, x, z, y, yaw, toe)
for f, k in SWORD.items(): K.sword(f, *k)
K.ease('sword', 'hand_ik.L', 'hand_ik.R', 'fore_pole.L', 'fore_pole.R', handle='AUTO')
for f in (0, 24, 37, 40, 42, 46, 52, 64, 76, 88): print(f, {n: [round(v, 2) for v in P[f][n]] for n in P[f]})
K.save(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None, 37, 46, 87)
