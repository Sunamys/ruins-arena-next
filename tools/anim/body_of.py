"""Lays the body of a movement that Meshy made from words beneath Arthur's own hands and sword (arthur_king.py). meshy/king_*.json are the movements, read off their bones by meshy/read.py; each names its task.

Meshy knows of no sword and none of the rules, so of its movement come the hips, the back, the head and the feet, at the times of the rules, and never fully: where it bent him level with the ground or turned his back on the enemy, a limit holds him. The sword, both hands, the guard he begins and ends in, and his footfalls when he walks and runs are ours.

His slide is not here: with Meshy's body, legs spread wide, his thigh came through the skirt however little of it there was.

LAID, one line a movement (see `Laid`):
file    which of Meshy's; `mirror`: turned over, left for right
clock   frame of the game: second of Meshy's
on      frame: how much of it there is, 0 to 1 (between them it goes smoothly over)
hips chest head feet up   how much of each; `turned`: how much of its turning left and right
bend    how far he may lean out of the upright, in radians
spin    he goes right round in it: the game turns him, so that is taken off
air     his feet are measured from his hips and not from the ground; `floor`: how high its ground lies, in units
way     laid out by where he goes: only as far as that is ahead
sway    only how it moves about its own middle, laid over ours; `loop`: from which frame to which it goes round
"""
import json, math, os
from mathutils import Quaternion, Vector as V
UP, AHEAD, RIGHT = V((0, 1, 0)), V((1, 0, 0)), V((0, 0, 1)); LEG, HIP = 48, 1.3184
HERE = os.path.dirname(os.path.abspath(__file__))
BLOW = {0: 0, 5: .6, 9: .8, 13: 1, 27: 1, 40: 0}
LAID = dict(
    first=dict(file='ahead', clock={0: 3.85, 9: 4.0, 12: 4.3, 14.5: 4.46, 15.5: 4.5, 18: 4.58, 27: 4.75, 46: 4.9}, on={0: 0, 6: .4, 10: .5, 14: 1, 27: 1, 40: 0}, turned=.6, up=.35),
    second=dict(file='ahead', clock={0: 4.75, 9: 4.9, 14.5: 5.2, 18: 5.38, 27: 5.5, 46: 5.6}, on=BLOW, feet=.3, up=.35),
    third=dict(file='side', mirror=True, clock={0: 3.2, 6: 3.36, 11.5: 3.5, 14.5: 3.62, 17: 3.69, 30: 3.85, 46: 4}, on=BLOW, turned=.3, feet=.25, bend=.6),
    broadl=dict(file='broad', mirror=True, clock={0: 1.02, 24: 1.02, 31: 1.0, 37: .975, 39.5: 1.05, 42.3: 1.2, 44: 1.29, 47: 1.4, 52: 1.5, 66: 1.95, 96: 2.1}, on={0: 0, 24: 1, 66: 1, 88: 0}, chest=.9, turned=.85, up=.6),
    sidea=dict(file='ahead', mirror=True, clock={0: 2.2, 9.5: 2.42, 14.5: 2.88, 18: 2.98, 27: 3.08, 46: 3.2}, on=BLOW),
    sideb=dict(file='stance', clock={0: 5.3, 9.5: 5.6, 12: 5.78, 14.5: 6.0, 18: 6.33, 27: 6.46, 46: 6.5}, on=BLOW, bend=.3),
    sidec=dict(file='airspin', clock={0: 2.2, 9: 2.6, 11.5: 3.2, 13.4: 3.3, 14.7: 3.38, 46: 3.4}, on={0: 0, 5: 1, 13: 1, 17: 0}, turned=.15, up=0, feet=.3, air=True),
    spota=dict(file='spot', clock={0: .25, 9.5: .5, 12: .62, 14.5: .8, 18: 1.0, 28: 1.25, 46: 1.3}, on={0: 0, 9: .1, 12: .5, 14: 1, 27: 1, 40: 0}, turned=.45, feet=.3, up=.4),
    spotb=dict(file='spot', clock={0: 1.35, 9.5: 1.75, 12: 1.96, 14.5: 2.21, 18: 2.33, 28: 2.42, 46: 2.5}, on={0: 0, 9: .15, 12: .7, 14: 1, 27: 1, 40: 0}, turned=.6, feet=.5, up=.4),
    spotc=dict(file='spot', spin=True, clock={0: 2.7, 6: 2.9, 11: 3.2, 15: 3.6, 20: 3.95, 28: 4.12, 46: 4.5}, on=BLOW, feet=.3, bend=.5),
    litr=dict(file='golden', clock={0: .33, 9.5: .5, 12: .67, 14.5: .95, 18: 1.1, 27: 1.25, 46: 1.4}, on=BLOW, turned=.6, feet=.4),
    litl=dict(file='golden', clock={0: 1.42, 9.5: 1.75, 12: 1.92, 14.5: 2.15, 18: 2.3, 27: 2.37, 46: 2.45}, on=BLOW, turned=.6, feet=.5),
    litspin=dict(file='golden', spin=True, air=True, clock={0: 2.7, 12: 3.0, 15: 3.3, 18: 3.55, 30: 4.2, 44: 4.6}, on={0: 0, 8: 1, 30: 1, 40: 0}, up=0, feet=.35, bend=.35),
    pierce=dict(file='thrust', air=True, clock={0: .7, 12: .95, 14.5: 1.25, 18: 1.42, 30: 2.0, 44: 2.6}, on={0: 0, 6: 1, 30: 1, 42: 0}, turned=.5, up=0, feet=0, hips=.1, chest=.5, bend=.35),
    dive=dict(file='dive', air=True, clock={0: .12, 12: .3, 26: .6, 36: .72, 40: .8, 76: .85}, on={0: 0, 10: 1, 38: 1, 44: 0}, turned=.5, up=0, feet=.6),
    drive=dict(file='dive', floor=14, clock={0: 1.02, 4: 1.08, 9: 1.3, 28: 2.6, 44: 3.6, 58: 4.05, 64: 4.1}, on={0: .4, 4: 1, 30: 1, 54: 0}, turned=.5, up=.5, feet=.5, bend=.75),
    fell=dict(file='airspin', air=True, clock={0: 2.3, 8.5: 2.8, 10: 3.2, 11: 3.29, 13: 3.38, 40: 3.4}, on={0: 0, 5: 1, 11: 1, 15: 0}, turned=.3, up=0, feet=.5),
    rose=dict(file='airspin', spin=True, air=True, clock={0: .25, 5: .35, 10: .5, 16: .62, 24: .75, 36: .9}, on={0: 0, 5: 1, 24: 1, 34: 0}, up=0, feet=.6),
    counter=dict(file='counter', clock={0: .7, 6: .85, 13: 1.0, 16: 1.06, 19: 1.14, 23: 1.25, 31: 1.75, 44: 2.3, 58: 2.7}, on={0: 0, 6: .5, 13: .6, 18: 1, 32: 1, 48: 0}, turned=.5, feet=.7),
    crit=dict(file='crit', clock={0: .25, 12: .7, 25: 1.0, 28: 1.12, 31: 1.27, 38: 1.5, 52: 2.4, 66: 2.55, 70: 3.42, 74: 3.5, 84: 3.7, 100: 4.0, 115: 4.3}, on={0: 0, 14: 1, 84: 1, 98: 0}, turned=.6, bend=.5),
    fool=dict(file='stance', clock={0: .5, 12: .88, 40: .94}, on={0: 0, 12: 1, 40: 1}, turned=.6, up=.3),
    under=dict(file='stance', clock={0: 2.42, 7: 2.6, 13: 2.68, 16: 2.9, 19: 3.14, 23: 3.2, 58: 3.25}, on={0: 0, 8: .7, 15: 1, 32: 1, 46: 0}, feet=.5),
    lunge=dict(file='stance', clock={0: 6.2, 20: 6.46, 24: 6.7, 28: 6.92, 33: 7.0, 43: 7.06, 57: 7.3, 75: 7.6}, on={0: 0, 19: 0, 26: 1, 43: 1, 62: 0}, feet=.5),
    guard=dict(file='guard', sway=1, loop=(0, 180), clock={0: .4, 180: 3.4}),
    block=dict(file='guard', mirror=True, loop=(10, 60), clock={0: 5.6, 10: 6.4, 60: 7.23}, on={0: 0, 8: 1, 60: 1}, turned=.6, feet=.4, up=.5),
    walk=dict(file='walk', sway=1, loop=(0, 60), clock={0: 2.1, 60: 3.9}), run=dict(file='run', sway=.8, loop=(0, 40), clock={0: 1.6, 40: 2.25}),
    dash=dict(file='dash', way=True, clock={0: .33, 40: .33}, turned=.4, up=.4, bend=.8),
    skid=dict(file='dash', way=True, clock={0: 4.92, 40: 4.92}, on={0: .5, 40: .5}, feet=0, up=0, bend=.4),
    air=dict(file='jump', air=True, clock={0: .62, 20: .96, 40: .54}, on={0: .9, 40: .9}, up=0, feet=.55), tuck=dict(file='jump', air=True, clock={0: 1.88, 7: 2.1, 22: 2.5}, on={0: 0, 5: 1, 9: 1, 18: 0}, up=0, feet=.6, bend=.9),
    climb=dict(file='climb', air=True, clock={0: 0, 12: .15, 24: .42, 32: .58, 40: .8}, on={0: 0, 14: 1, 30: 1, 40: 0}, turned=.5, up=0, feet=.45, bend=.6),
    vault=dict(file='climb', mirror=True, clock={0: 3.0, 7: 3.2, 13: 3.31, 20: 3.46, 28: 3.6, 40: 4.0}, on={0: .3, 7: 1, 28: 1, 38: 0}, turned=.6, bend=.6, feet=.5))


def soft(x, most): return most * math.tanh(x / most)
def line(keys, f, smooth=False):
    k = sorted(keys)
    if f <= k[0] or f >= k[-1]: return keys[k[0] if f <= k[0] else k[-1]]
    b = next(n for n in k if n >= f); a = max(n for n in k if n < f); t = (f - a) / (b - a); t = t * t * (3 - 2 * t) if smooth else t; return keys[a] + (keys[b] - keys[a]) * t
def mild(q, most=9.): 
    """Its turning (to the left) and its leaning, the leaning no further than `most`."""
    q = q if q.w >= 0 else -q; yaw = 2 * math.atan2(q.y, q.w); yaw = (yaw + math.pi) % math.tau - math.pi; axis, a = (q @ Quaternion(UP, yaw).inverted()).to_axis_angle(); a = (a + math.pi) % math.tau - math.pi; return yaw, Quaternion(axis, soft(a, most))
def lean(y, p, r): return Quaternion(RIGHT, -p) @ Quaternion(AHEAD, r) @ Quaternion(UP, y)


class Laid:
    def __init__(self, move):
        self.o = dict(mirror=False, on={0: 1}, hips=.8, chest=.75, head=.35, feet=.6, up=.7, turned=.75, bend=.55, spin=False, air=False, floor=0, way=False, sway=0, loop=None) | LAID[move]
        self.__dict__.update(self.o); d = json.load(open(os.path.join(HERE, 'meshy', f'king_{self.file}.json'))); self.F, self.ground = d['frames'], d['ankle']
        if self.sway: a, b = (self.clock[k] for k in sorted(self.clock)); self.mid = {n: self.mean([self.at(a + (b - a) * i / 24)[n] for i in range(24)]) for n in ('hips', 'chest', 'head')}; self.high = sum(self.at(a + (b - a) * i / 24)['hip'].y for i in range(24)) / 24
    def mean(self, qs):
        s = [0] * 4
        for q in qs: q = q if q.dot(qs[0]) >= 0 else -q; s = [a + b for a, b in zip(s, q)]
        return Quaternion(s).normalized()
    def raw(self, t):
        x = max(0, min(len(self.F) - 1.001, t * 24)); i = int(x); h = x - i; o = {}
        for k in ('hips', 'chest', 'head', 'footL', 'footR'): a, b = (Quaternion((q[3], q[0], q[1], q[2])) for q in (self.F[i][k], self.F[i + 1][k])); o[k] = a.slerp(-b if a.dot(b) < 0 else b, h)
        for k in ('hip', 'ankleL', 'ankleR'): o[k] = V(self.F[i][k]).lerp(V(self.F[i + 1][k]), h)
        if self.mirror:
            o = {k.replace('L', '*').replace('R', 'L').replace('*', 'R') if k[-1] in 'LR' else k: v for k, v in o.items()}
            for k, v in o.items(): o[k] = Quaternion((v.w, -v.x, -v.y, v.z)) if isinstance(v, Quaternion) else V((v.x, v.y, -v.z))
        return o
    def at(self, t):
        """A little smoothed, over a twentieth of a second."""
        a, m, b = self.raw(t - .025), self.raw(t), self.raw(t + .025); return {k: self.mean([m[k], m[k], a[k], b[k]]) if isinstance(m[k], Quaternion) else (a[k] + m[k] * 2 + b[k]) / 4 for k in m}
    def get(self, f):
        t = line(self.clock, f); m = self.at(t)
        if self.loop and f > self.loop[0]:                                   # the last fifth goes over into what came before the first
            a, b = self.loop; k = max(0, (f - (b - (b - a) * .2)) / ((b - a) * .2)); long = line(self.clock, b) - line(self.clock, a)
            if k: e = self.at(t - long); k = k * k * (3 - 2 * k); m = {n: v.slerp(e[n] if v.dot(e[n]) >= 0 else -e[n], k) if isinstance(v, Quaternion) else v.lerp(e[n], k) for n, v in m.items()}
        return m
    def lay(self, f, hips, chest, head, feet):
        """Ours at frame `f`, as `play` in knight.py has it, and out of it where he is with Meshy's body: the hips' place, three turns, and for each foot its place, its turn out and its tip."""
        w = line(self.on, f, True) * (max(0, math.cos(math.tau * f / 40)) if self.way else 1); m = self.get(f); place = V(hips[:3]); own = dict(hips=lean(*hips[3:]), chest=lean(*chest), head=lean(*head)); o = {}
        if self.sway:
            for n, k in (('hips', 1), ('chest', 1), ('head', .5)): d = m[n] @ self.mid[n].inverted(); d = d if d.w >= 0 else -d; o[n] = Quaternion().slerp(d, self.sway * k) @ own[n]
            place.y += (m['hip'].y - self.high) * LEG * self.sway * .5; return place, o, feet
        yaw = mild(m['hips'])[0]; back = Quaternion(UP, -yaw) if self.spin else Quaternion()
        for n, most, cap in (('hips', self.bend, 1.), ('chest', self.bend * 1.25, 1.35), ('head', .4, .5)):
            y, q = mild(back @ m[n], most); mine = {'hips': hips[3], 'chest': chest[0], 'head': head[0]}[n]; k = getattr(self, n) * w
            y = mine if self.spin else mine + (soft(y, cap) - mine) * self.turned; a, b = own[n], q @ Quaternion(UP, y); o[n] = a.slerp(b if a.dot(b) >= 0 else -b, k)
        if not self.air: place.y += ((m['hip'].y - HIP) * LEG - self.floor - place.y) * self.up * w
        out = {}
        for s, d in (('R', 1), ('L', -1)):
            x, z, y, toe, turn = feet[s]; g = m['ankle' + s]; r = back @ (g - m['hip']) * LEG; p = back @ m['foot' + s] @ AHEAD; k = self.feet * w; flat = math.hypot(p.x, p.z)
            high = place.y + (g.y - m['hip'].y - self.ground + HIP) * LEG if self.air else (g.y - self.ground) * LEG - self.floor; high = max(0, high - (0 if self.air else 1.5)); way = -math.atan2(-p.z, p.x) * d if flat > .4 else turn
            out[s] = (x + (place.x + r.x - x) * k, z + (max(4.5, r.z * d + place.z * d) - z) * k, y + (high - y) * k, toe + (soft(math.asin(max(-1, min(1, p.y))), 1.1) - toe) * k, turn + (max(-.2, min(.8, way)) - turn) * k)
        return place, o, out
