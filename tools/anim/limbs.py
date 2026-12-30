"""Arms that bend as real ones do. The keys of a movement say where the weapon goes; this works out, for every frame, an arm that brings it there with no joint past what a body can do (the owner's rule), and as smoothly as it can.

It chooses where the elbow is, and how the fist lies on the hilt: turned round it (`roll`) and leaning along it (`rake`), as a swordsman's grip shifts; the hand itself may move a little too (`near`). What is still too much after that is taken off the hand, and the weapon gives way by as much. tools/joints.ts measures the outcome.
"""
import numpy as np
# Degrees, a little inside of REAL in tools/joints.ts: the wrist toward palm or back, toward the thumb, toward the little finger, and the forearm turned palm up or down; how far an elbow folds.
FLEX, THUMB, LITTLE, TWIST, FOLD = 72, 26, 40, 88, 145
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def ry(a): c, s, o, i = np.cos(a), np.sin(a), np.zeros_like(a), np.ones_like(a); return np.stack([np.stack([c, o, s], -1), np.stack([o, i, o], -1), np.stack([-s, o, c], -1)], -2)
def rz(a): c, s, o, i = np.cos(a), np.sin(a), np.zeros_like(a), np.ones_like(a); return np.stack([np.stack([c, -s, o], -1), np.stack([s, c, o], -1), np.stack([o, o, i], -1)], -2)
def smooth(x, s):
    if s <= 0: return x
    r = int(np.ceil(s * 3)); k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum(); p = np.concatenate([np.repeat(x[:1], r, 0), x, np.repeat(x[-1:], r, 0)]); return np.stack([np.tensordot(k, p[i:i + 2 * r + 1], 1) for i in range(len(x))])
def forearm(elbow, wrist, shoulder, turn):
    """The bones of the arm (columns x, y, z), y up along each; an elbow is a hinge about z and folds the hand forward."""
    yu, yf = unit(shoulder - elbow), unit(elbow - wrist); z = np.cross(yu, yf); n = np.linalg.norm(z, axis=-1, keepdims=True); z = np.where(n > .02, z / np.maximum(n, 1e-9), unit(turn[..., 2] - yf * (turn[..., 2] * yf).sum(-1, keepdims=True)))
    f = lambda y: np.stack([np.cross(y, z), y, z], -1); return f(yu), f(yf)
def bends(fore, turn):
    """Twist of the forearm, then how the hand lies against it: toward the thumb (little finger below nought), toward palm or back."""
    q = np.swapaxes(fore, -1, -2) @ turn; y = np.swapaxes(q, -1, -2)[..., :, 1]          # the forearm's line, from the hand
    side = np.arctan2(y[..., 0], y[..., 1]); flex = np.arcsin(np.clip(y[..., 2], -1, 1)); tw = np.arctan2(q[..., 0, 2] - q[..., 2, 0], q[..., 0, 0] + q[..., 2, 2]); return tw, side, flex
def build(fore, tw, side, flex):
    """The other way round: a hand from its three angles."""
    y = np.stack([np.sin(side) * np.cos(flex), np.cos(side) * np.cos(flex), np.sin(flex)], -1); a = np.cross(y, np.array([0, 1., 0])); s = np.linalg.norm(a, axis=-1, keepdims=True); c = y[..., 1:2]; a = a / np.maximum(s, 1e-9); K = np.zeros(a.shape[:-1] + (3, 3)); K[..., 0, 1], K[..., 0, 2], K[..., 1, 0], K[..., 1, 2], K[..., 2, 0], K[..., 2, 1] = -a[..., 2], a[..., 1], a[..., 2], -a[..., 0], -a[..., 1], a[..., 0]
    sw = np.eye(3) + s[..., None] * K + (1 - c)[..., None] * (K @ K); return fore @ ry(tw) @ np.swapaxes(np.swapaxes(sw, -1, -2), -1, -2)
def over(a, most): return np.maximum(0, np.abs(a) - most)


def solve(shoulder, chest, turn, wrist, elbow, l1, l2, hold, blade, right, moves=True, own=.25):
    """All by frame: the shoulder, the chest's turn, the hand's turn, wrist and elbow as keyed. `hold` is the middle of the fist from the wrist, `blade` how the weapon lies in the hand (3x3, long along y). `own` is how much the elbow keeps to its keys. Gives the turns of upper arm, forearm and hand, and the shift of the grip (rake, roll)."""
    D = np.pi / 180; N = len(turn); grip = wrist + np.einsum('nij,j->ni', turn, hold); meant = grip; W = turn @ blade; d = 1 if right else -1
    rolls = np.arange(-90, 90, 15) * D if moves else np.zeros(1); rakes = np.array([-30, -15, 0, 10]) * D if moves else np.zeros(1); sw = np.arange(0, 360, 15) * D       # either edge of the blade will do, so half a turn is enough
    near = [(0, 0, 0)] + [(x * k, y * k, z * k) for k in (3.5, 7) for x, y, z in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1), (.6, .6, 0), (.6, -.6, 0), (.6, 0, .6), (0, .6, .6), (0, -.6, .6), (.6, 0, -.6))]; near = np.array(near) if moves else np.zeros((1, 3)); NR, RK, RL, SW = (g.ravel() for g in np.meshgrid(np.arange(len(near)), rakes, rolls, sw, indexing='ij')); NR = near[NR]
    def arm(i, rk, rl, o):
        """The arm at frames i for a shift of the grip and of the hand (`o`, from the chest)."""
        t = W[i] @ np.swapaxes(rz(rk) @ blade @ ry(rl), -1, -2); w = grip[i] + np.einsum('...ij,...j->...i', chest[i], o) - np.einsum('...ij,j->...i', t, hold); return t, w
    def bend(s, w, e):
        v = w - s; L = np.linalg.norm(v, axis=-1, keepdims=True); n = v / np.maximum(L, 1e-9); least = np.sqrt(l1 ** 2 + l2 ** 2 - 2 * l1 * l2 * np.cos((180 - FOLD) * D)); K = np.clip(L, least, (l1 + l2) * .985); w = s + n * K; c = (l1 ** 2 + K * K - l2 ** 2) / (2 * K); r = np.sqrt(np.maximum(0, l1 ** 2 - c * c)); p = e - n * (e * n).sum(-1, keepdims=True); return s + n * c + unit(p) * r, w, np.abs(L - K)[..., 0]
    keep, back, best = [], [], None
    for f in range(N):
        i = np.full(len(SW), f); t, w = arm(i, RK, RL, NR); s = shoulder[f]; n = unit(w - s); u = np.cross(n, chest[f][:, 0]); u = unit(np.where(np.linalg.norm(u, axis=-1, keepdims=True) < .1, np.cross(n, chest[f][:, 1]), u)); v = np.cross(n, u); e, w, far = bend(s, w, u * np.cos(SW)[:, None] + v * np.sin(SW)[:, None])
        _, fore = forearm(e, w, s, t); tw, side, flex = bends(fore, t); o = (e - s) @ chest[f]; tw, side, flex = tw / D, side / D, flex / D
        cost = 3 * (over(tw, TWIST) + np.maximum(0, side - THUMB) + np.maximum(0, -side - LITTLE) + over(flex, FLEX)) + .004 * (tw ** 2 * .3 + side ** 2 + flex ** 2 * .5) + 12 * far + own * np.linalg.norm(e - elbow[f], axis=-1) + .12 * np.abs(RL / D) + 1.2 * np.linalg.norm(NR, axis=1) + .15 * np.abs(RK / D)
        cost += 4 * np.maximum(0, 2 - o[:, 2] * d) * (np.abs(o[:, 0]) < 9) + 2 * np.maximum(0, o[:, 1] - 13) + 1.5 * np.maximum(0, -o[:, 0] - 14)      # not through her, above her shoulder or far behind her
        k = np.argsort(cost)[:700]; cur = cost[k]; now = np.concatenate([o[k] / 2.2, RL[k, None] / D / 7, RK[k, None] / D / 7, NR[k] / 2, (fore[k][:, :, 2] @ chest[f]) * 7, tw[k, None] / 9, side[k, None] / 9, flex[k, None] / 9], 1)
        if best is None: back.append(None); best = cur
        else: gap = now[:, None] - was[None]; h = 180 / 7; gap[..., 3] = (gap[..., 3] + h / 2) % h - h / 2; step = 1.6 * (gap ** 2).sum(-1); tot = best[None] + step; j = tot.argmin(1); back.append(j); best = tot[np.arange(len(k)), j] + cur
        keep.append((o[k], RK[k], RL[k], NR[k])); was = now
    j = best.argmin(); way = []
    for f in range(N - 1, -1, -1): o, a, b, c = keep[f]; way.append(np.concatenate([o[j], [a[j], b[j]], c[j]])); j = back[f][j] if f else 0
    way = np.array(way[::-1]); was = way[:, 4].copy(); way[:, 4] = np.unwrap(was, period=np.pi); way[:, 4] -= np.pi * np.round(way[0, 4] / np.pi); W = W @ ry(way[:, 4] - was);      # the other edge up: the sword turns over and not the hand
    way = smooth(way, 1.6); i = np.arange(N); rk, rl = way[:, 3], way[:, 4]; wish = np.einsum('nij,nj->ni', chest, way[:, :3]); t, w = arm(i, rk, rl, way[:, 5:]); given = t; grip = grip + np.einsum('nij,nj->ni', chest, way[:, 5:])
    # What is left over comes off the hand, about the middle of its fist, and gently so that nothing starts or stops at once.
    soft = lambda a, lo, hi: np.clip(a, lo, hi)
    for _ in range(6):
        e, w, _far = bend(shoulder, w, wish); up, fore = forearm(e, w, shoulder, t); tw, side, flex = bends(fore, given); tw = smooth(soft(tw, -TWIST * D, TWIST * D), .7); side = smooth(soft(side, -LITTLE * D, THUMB * D), .7); flex = smooth(soft(flex, -FLEX * D, FLEX * D), .7); t = build(fore, tw, side, flex); w = grip - np.einsum('nij,j->ni', t, hold)
    e, w, far = bend(shoulder, w, wish); up, fore = forearm(e, w, shoulder, t); t = build(fore, tw, side, flex); gave = np.degrees(np.arccos(np.clip((np.einsum('nij,nij->n', t, given) - 1) / 2, -1, 1))); at = w + np.einsum('nij,j->ni', t, hold); return up, fore, t, rk, rl, gave, np.linalg.norm(at - meant, axis=-1), at
