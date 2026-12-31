"""What happens to the whole body, from movements that Meshy made of words (tools/anim/meshy, read off their bones by read.py there): knocked down and getting up again, stunned, and coming down from a height. Here they are laid on each fighter's own skeleton, set right and given their weapons.

felled falls (0 to `strike`), lies there (to `rec`) and gets up (to `tail`). The game stretches the parts to how long it lasts by the rules
stunned on their feet, but only just
land    from a height: in the air (0 to `strike`), then down into the knees and up again

meshy/moves.json says which parts of which movements each is made of: from `a` to `b` (seconds), how much faster, and how each is set right (`Part`). `calm` is how much of their bowing and leaning is kept, `right` moves the right hand (in arm lengths), `weapon` says which way the weapon points at some second (null: as it lies in the hand). `plant` is for Arthur, who hangs on his sword with its point in the ground: where his right fist is (ahead, up), how far the blade leans back to him, how he bows over it (hips, chest, head, in radians), how low his hips are and how far back, where his feet stay (ahead, to the side, turned out, how high, toes: he is on his right knee), and how much of Meshy's swaying is left. They stay over the same spot, because in the rules they do not move.
"""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
from mathutils import Matrix, Quaternion
from rig import AHEAD, RIGHT, Rig, UP, V
from knight import Knight
NAME = os.path.basename(sys.argv[2]).removesuffix('.ts'); WHO, MOVE = NAME.split('_'); BIG = WHO != 'lilith'
up = lambda x=0, z=0: V((x, 1, z)).normalized()
# parts, how far they may stray from their spot, and which way the weapon points at given seconds of the finished movement (between them it goes smoothly over)
MOVES = json.load(open(os.path.join(HERE, 'meshy', 'moves.json')))[NAME]
ease = lambda x: (lambda c: c * c * (3 - 2 * c))(max(0, min(1, x)))


class Part:
    """`x`: where the hips are at its two ends, ahead of the spot; how they went over the ground otherwise is taken off. `yaw`: degrees it is turned at its two ends, or "ahead": so that it begins and ends facing ahead, or "held": so that it faces ahead all through. `floor`: at which end the feet stand on the ground, or "feet": wherever the lower foot is."""
    def __init__(self, file, a, b, fast=1, floor='b', x=(0, 0), yaw=(0, 0)):
        d = json.load(open(os.path.join(HERE, 'meshy', file + '.json'))); self.F = d['frames']; self.a, self.b, self.fast = a, b, fast; self.long = (b - a) / fast; self.rest = d['ankle']; self.floor = floor
        way = lambda t: (lambda v: math.degrees(math.atan2(v.z, v.x)))(self.quat('hips', t) @ AHEAD); self.yaw = (way(a), way(b)) if isinstance(yaw, str) else yaw; self.held = yaw == 'held'; self.yaw = (self.yaw[0], self.yaw[0] + (self.yaw[1] - self.yaw[0] + 180) % 360 - 180)
        self.low = lambda t: min(self.num('ankleL', t)[1], self.num('ankleR', t)[1]) - self.rest; self.down = self.low(a if floor == 'a' else b); self.off = [V((0, 0, 0))] * 2; ends = [self.at(0)['hip'], self.at(self.long)['hip']]; self.off = [V((e.x - q / LEG, 0, e.z)) for e, q in zip(ends, x)]
    def heading(self, t):
        """Which way they face about this time, over more than a second, so that they still sway but never turn away."""
        v = V((0, 0, 0))
        for i in range(-10, 11): u = max(0, min((len(self.F) - 1) / 24, t + i / 12)); v += self.quat('hips', u) @ AHEAD * (11 - abs(i))
        return math.atan2(v.z, v.x)
    def frame(self, t): x = max(0, min(len(self.F) - 1.001, t * 24)); return int(x), x - int(x)
    def num(self, k, t): i, h = self.frame(t); return [p + (q - p) * h for p, q in zip(self.F[i][k], self.F[i + 1][k])]
    def quat(self, k, t): i, h = self.frame(t); a, b = (Quaternion((q[3], q[0], q[1], q[2])) for q in (self.F[i][k], self.F[i + 1][k])); b = -b if a.dot(b) < 0 else b; return a.slerp(b, h)
    def at(self, s):
        """Everything at `s` seconds into the part, as numbers to blend: turns, and places from the hips or the shoulders."""
        t = self.a + s * self.fast; along = ease(s / self.long); Y = Quaternion(UP, self.heading(t) if self.held else math.radians(self.yaw[0] + (self.yaw[1] - self.yaw[0]) * along)); hip = V(self.num('hip', t)); y = self.low(t) if self.floor == 'feet' and (MOVE != 'land' or s * 60 >= MOVES['strike']) else self.low(self.a + MOVES['strike'] / 60 * self.fast) if self.floor == 'feet' else self.down; o = {}
        for k in ('hips', 'spine', 'chest', 'head', 'fistL', 'fistR', 'footL', 'footR'): o[k] = Y @ self.quat(k, t)
        for k in ('handL', 'handR', 'elbowL', 'elbowR'): o[k] = Y @ V(self.num(k, t))
        for k in ('ankleL', 'ankleR', 'kneeL', 'kneeR'): o[k] = Y @ (V(self.num(k, t)) - hip)
        o['hip'] = Y @ hip - self.off[0].lerp(self.off[1], along); o['hip'].y -= y; return o


def mix(a, b, k):
    out = {}
    for n in a:
        if isinstance(a[n], Quaternion): q = b[n]; q = -q if a[n].dot(q) < 0 else q; out[n] = a[n].slerp(q, k)
        else: out[n] = a[n].lerp(b[n], k)
    return out


LEG = json.load(open(sys.argv[1])); LEG = {b['name']: b for b in LEG['bones']}; LEG = LEG['thigh.R']['at'][1] - LEG['foot.R']['at'][1]
parts = [Part(**p) for p in MOVES['parts']]; BLEND = MOVES.get('blend', .3); LOOP = MOVES.get('loop', 0); starts = [0]
for p in parts[:-1]: starts.append(starts[-1] + p.long - BLEND)
total = starts[-1] + parts[-1].long - LOOP; N = round(total * 60 / 4) * 4
def whole(t):
    if LOOP: now = parts[0].at(t); return mix(parts[0].at(min(parts[0].long, t + N / 60)), now, ease(t / LOOP)) if t < LOOP else now
    got = None
    for p, s in zip(parts, starts):
        if t < s - 1e-6: break
        now = p.at(min(p.long, t - s)); got = now if got is None else mix(got, now, ease((t - s) / BLEND))
    return got

R = Knight(sys.argv[1], NAME, N, WHO == 'mary') if BIG else Rig(sys.argv[1], NAME, N); r = R.rest
leg = r['thigh.R'].y - r['foot.R'].y; arm = r['upper.R'].y - r['hand.R'].y; 
CALM = MOVES.get('calm', 1); SHIFT = V(MOVES.get('right', (0, 0, 0)))
keys = {float(k): v and V(v).normalized() for k, v in MOVES.get('weapon', {}).items()};
def lies(t, hand):
    """Which way the weapon points: as it lies in the hand, or where a key says."""
    own = hand @ AHEAD
    if not keys: return own
    k = sorted(keys)
    if t <= k[0]: return keys[k[0]] or own
    if t >= k[-1]: return keys[k[-1]] or own
    a = max(x for x in k if x <= t); b = min(x for x in k if x > t); return (keys[a] or own).slerp(keys[b] or own, ease((t - a) / (b - a)))
STEP = 4; left = {}; PLANT = MOVES.get('plant')
def hang():
    """He rests on the sword: it and his feet stay where they are, and only his body sways about it as in Meshy's movement."""
    P, all_ = PLANT, [whole(f / 60) for f in range(0, N + 1, STEP)]; k = P['sway']; mid = sum((o['hip'] for o in all_), V((0, 0, 0))) / len(all_); way = V((math.sin(P['tilt']), -math.cos(P['tilt']), 0)); edge = V((0, 0, -1)); x, y = P['fist']
    for i, o in enumerate(all_):
        f = i * STEP; d = (o['hip'] - mid) * leg * k; R.sc.frame_set(f); hip = V((P['back'], r['pelvis'].y - P['low'], 0)) + V((d.x, d.y * .6, d.z)); bow = lambda n, by: Quaternion(RIGHT, -by) @ Quaternion().slerp(all_[0][n].inverted() @ o[n], k)
        R.pose('pelvis', hip, bow('hips', P['bow'][0])); R.pin('pelvis', f, 'location', 'rotation_quaternion')
        for n, by in (('spine', (P['bow'][0] + P['bow'][1]) / 2), ('chest', P['bow'][1]), ('head', P['bow'][2])): R.pose(n, R.at(n), bow(n, by)); R.pin(n, f, 'rotation_quaternion')
        for s, d, (a, z, out, lift, toe) in (('R', 1, P['right']), ('L', -1, P['left'])): R.foot(f, s, a, z * d, lift, -out * d, toe)
        R.lay(f, V((x, y, 0)), Matrix((edge, way, edge.cross(way))).transposed())
if PLANT: hang(); N_ = -1
else: N_ = N
for f in range(0, N_ + 1, STEP):
    t = f / 60; o = whole(t); hip = o['hip'] * leg; hip.y += r['foot.R'].y - parts[0].rest * leg; hip.y = min(max(9.5, hip.y), r['pelvis'].y + 1)
    if MOVE == 'land': hip.y += (r['pelvis'].y - hip.y) * (1 - ease((f - MOVES['strike']) / 8)); hip.x *= .4; hip.z *= .4       # in the air the game moves them
    R.sc.frame_set(f); R.pose('pelvis', hip, o['hips']); R.pin('pelvis', f, 'location', 'rotation_quaternion')
    for n in ('spine', 'chest', 'head'): R.pose(n, R.at(n), Quaternion().slerp(o[n], CALM) if CALM < 1 else o[n]); R.pin(n, f, 'rotation_quaternion')
    if MOVE != 'stunned': # nothing goes into the ground: the back and the head lie on it
        for n, least in (('chest', 8.5), ('head', 6)):
            y = R.at(n).y
            if y < least: hip.y += least - y; R.pose('pelvis', hip, o['hips']); R.pin('pelvis', f, 'location')
    for s in 'LR':
        a = hip + o['ankle' + s] * leg; a.y = max(a.y, r[f'foot.{s}'].y - 1.5); d = -1 if s == 'L' else 1; a.z += d * MOVES.get('wide', 0); th = R.at(f'thigh.{s}'); far = a - th; a = th + far * min(1, (leg - .3) / far.length)
        R.pose(f'foot_ik.{s}', a, o['foot' + s]); R.pin(f'foot_ik.{s}', f, 'location', 'rotation_quaternion'); k = hip + o['knee' + s] * leg - (th + a) / 2; k = k if k.length > 1.5 else o['foot' + s] @ AHEAD; R.put(f'shin_pole.{s}', (th + a) / 2 + k.normalized() * 60); R.pin(f'shin_pole.{s}', f, 'location')
    for s in 'LR':
        sh = R.at(f'upper.{s}'); h = sh + (o['hand' + s] + (SHIFT if s == 'R' else V((0, 0, 0)))) * arm; h.y = max(h.y, 4.2); e = o['elbow' + s] * arm - (h - sh) / 2; e = e if e.length > 1.2 else V((-1, -.3, .3 if s == 'R' else -.3)); turn = o['fist' + s].to_matrix()
        if not BIG: R.hand(f, s, sh + (h - sh) * min(1, (arm - .3) / (h - sh).length), turn, e); continue
        if s == 'L': left[f] = R.turn('chest').transposed() @ (h - R.shoulders()); continue
        way = lies(t, o['fistR']); fist = h + turn @ V((0, -4.2, 0)); long = 45 if WHO == 'mary' else 62
        fist.y = max(fist.y, 3.2); tail = fist - way * 45
        if WHO == 'mary' and tail.y < .5: fist.y = min(fist.y + .5 - tail.y, sh.y + 6)     # the foot of her staff stands on the ground and not in it
        if (fist + way * long).y < 1.2: way = V((way.x, 0, way.z)).normalized() * math.sqrt(max(0, 1 - ((1.2 - fist.y) / long) ** 2)) + UP * (1.2 - fist.y) / long
        edge = turn @ V((0, -1, 0)); edge = edge - way * edge.dot(way); edge = edge if edge.length > .15 else way.cross(RIGHT); edge.normalize(); R.lay(f, fist, Matrix((edge, way, edge.cross(way))).transposed())
R.ease('pelvis', 'spine', 'chest', 'head', 'foot_ik.L', 'foot_ik.R', 'shin_pole.L', 'shin_pole.R', 'sword', 'hand_ik.L', 'hand_ik.R', 'fore_pole.L', 'fore_pole.R', handle='AUTO')
marks = MOVES.get('strike', 1), MOVES.get('rec', 2)
if BIG:
    if not PLANT: R.free({f: tuple(v) for f, v in left.items()}, {0: 0}, N)
    R.save(sys.argv[2], sys.argv[3], marks[0], marks[1], N, 2)
else:
    R.string(0, 0); R.mild, R.twists = True, {}; R.save(sys.argv[2], sys.argv[3], marks[0], marks[1], N, 2, what='bow')
