"""Cuts the Green Knight's head off below the jaw, so that it can fall and be carried: python3 -I tools/tower/green/cut.py (after paint.py). Writes parts.npz for move.py and stump.webp.
He is half tree, so the cut shows wood with its rings, sunk in moss (ours; the poem has blood on green). What is left on his chest and back is a mantle of moss; the head takes a beard and hair of its own along (`trophy`)."""
import importlib.util, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image
HERE = Path(__file__).parent; sp = importlib.util.spec_from_file_location('paint', HERE / 'paint.py'); sys.argv = ['paint', 'read']; paint = importlib.util.module_from_spec(sp); sp.loader.exec_module(paint)
b = (HERE / 'rig.glb').read_bytes(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); d = b[28 + n:]
def acc(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]; w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; return np.frombuffer(d, t, a['count'] * w, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w)
p = max((q for m in j['meshes'] for q in m['primitives']), key=lambda q: j['accessors'][q['attributes']['POSITION']]['count']); A = p['attributes']; P, N, U = (acc(A[k]).astype(float) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')); F = acc(p['indices']).reshape(-1, 3).astype(int)
names = [j['nodes'][i]['name'] for i in j['skins'][0]['joints']]; J, W = acc(A['JOINTS_0']).astype(int), acc(A['WEIGHTS_0']).astype(float); W = W / (W.max() if W.max() > 1.5 else 1); G = np.zeros((len(P), len(names))); [np.add.at(G, (np.arange(len(P)), J[:, k]), W[:, k]) for k in range(4)]; G /= G.sum(1, keepdims=True)
H = P[:, 1] - (1.632 - 0.22 * (P[:, 2] + 0.05)); H[np.abs(H) < 1e-5] = 1e-5
# What is above the cut and hangs together with his crown.
_, one = np.unique(P.round(5), axis=0, return_inverse=True); one = one.ravel(); up = np.zeros(one.max() + 1, bool); up[one] = H > 0; mum = np.arange(len(up))
def root(a):
    while mum[a] != a: mum[a] = mum[mum[a]]; a = mum[a]
    return a
for t in one[F]:
    k = [v for v in t if up[v]]
    for v in k[1:]: mum[root(v)] = root(k[0])
crown = root(one[P[:, 1].argmax()]); mine = np.array([up[v] and root(v) == crown for v in range(len(up))])[one]
head, body, cutv, edge, made = [], [], [], [], {}
def mid(a, c):
    """A new point where the cut crosses an edge."""
    k = (min(a, c), max(a, c))
    if k not in made: t = H[k[0]] / (H[k[0]] - H[k[1]]); made[k] = len(P) + len(cutv); cutv.append((k[0], k[1], t))
    return made[k]
for t in F:
    k = mine[t]
    if k.all(): head.append(t); continue
    if not k.any(): body.append(t); continue
    i = next(i for i in range(3) if k[i] != k[(i + 1) % 3] and k[i] != k[(i + 2) % 3]); a, q, r = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; x, y = mid(a, q), mid(a, r); (head if k[i] else body).append((a, x, y)); o = body if k[i] else head; o += [(x, q, r), (x, r, y)]; edge.append((x, y) if k[i] else (y, x))
c = np.array(cutv); a, q, t = c[:, 0].astype(int), c[:, 1].astype(int), c[:, 2:3]; P, N, U, G = (np.vstack([X, X[a] * (1 - t) + X[q] * t]) for X in (P, N, U, G)); head, body = np.array(head), np.array(body); print(len(head), 'faces above,', len(body), 'below,', len(edge), 'on the cut')
# The rim, walked round.
_, one = np.unique(P.round(5), axis=0, return_inverse=True); one = one.ravel(); nxt = {}; [nxt.setdefault(one[x], []).append((one[y], x)) for x, y in edge]; loops = []
while nxt:
    s = next(iter(nxt)); l = []; v = s
    while v in nxt: w, i = nxt[v].pop(); nxt[v] or nxt.pop(v); l.append(i); v = w
    loops.append(l)
loops.sort(key=len, reverse=True); print('rims', [len(l) for l in loops]); rim = np.array(loops[0]); R = P[rim]; mid0 = np.array([R[:, 0].mean(), 0, R[:, 2].mean()]); print('middle', mid0.round(3), 'wide', np.ptp(R, axis=0).round(3)); tilt = np.array([0, 1, 0.22]) / np.hypot(1, 0.22); mid0[1] = 1.632 - 0.22 * (mid0[2] + 0.05)
def cap(sign):
    """The cut itself: moss sinking in from the rim, then the neck, standing a little proud of it. `sign` 1 for what is left on him, -1 under the head."""
    ang = np.arctan2(R[:, 2] - mid0[2], R[:, 0] - mid0[0]); n = len(R); neck = mid0 + np.stack([np.cos(ang) * 0.074, -0.22 * np.sin(ang) * 0.074, np.sin(ang) * 0.070], 1); rings = [(R, 1.0, 0), (R * 0.55 + neck * 0.45, 0.80, -0.016), (neck * 1.0, 0.56, -0.022), (neck, 0.52, 0.016), (mid0 + (neck - mid0) * 0.55, 0.28, 0.020), (mid0 + (neck - mid0) * 0.02, 0.0, 0.020)]
    v = np.vstack([r + tilt * s * sign for r, _, s in rings]); u = np.vstack([0.5 + 0.49 * k * np.stack([np.cos(ang), np.sin(ang)], 1) for _, k, _ in rings]); f = []
    for i in range(len(rings) - 1):
        for x in range(n): a, b_, c_, e = i * n + x, i * n + (x + 1) % n, (i + 1) * n + (x + 1) % n, (i + 1) * n + x; f += [(a, b_, c_), (a, c_, e)]
    f = np.array(f); q = v[f]; m = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); f = f if (m @ tilt).sum() * sign > 0 else f[:, ::-1]; q = v[f]; m = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); nn = np.zeros_like(v); [np.add.at(nn, f[:, i], m) for i in range(3)]; nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12; return v, nn, u, f
# A beard and hair for the head to take along: what is moss and hangs before his chest or down his back.
img = np.asarray(Image.open(HERE / 'body.webp').convert('RGB')).astype(float) / 255; sh = np.asarray(Image.open(HERE / 'body_shine.webp').convert('RGB')).astype(float) / 255; C = P[body].mean(1); uv = U[body].mean(1) % 1; px = img[(uv[:, 1] * 2047).astype(int), (uv[:, 0] * 2047).astype(int)]; st = sh[(uv[:, 1] * 1023).astype(int), (uv[:, 0] * 1023).astype(int), 0]; moss = (px[:, 1] > px[:, 2] * 1.25) & (st < 0.3); drop = 1.632 - C[:, 1]; nz = N[body].mean(1)[:, 2]
beard = moss & (C[:, 2] > 0.0) & (nz > 0.0) & (drop < 0.36) & (np.abs(C[:, 0]) < 0.155 - 0.27 * np.maximum(drop - 0.05, 0)); hair = moss & (C[:, 2] < -0.13) & (nz < 0.1) & (drop < 0.42) & (np.abs(C[:, 0]) < 0.16 - 0.2 * np.maximum(drop - 0.1, 0)); print('beard', beard.sum(), 'hair', hair.sum()); locks = body[beard | hair]
# How much each spot swings with the beard (first) or the hair (second), evened out so that nothing tears.
pu = U % 1; pc = img[(pu[:, 1] * 2047).astype(int), (pu[:, 0] * 2047).astype(int)]; ps = sh[(pu[:, 1] * 1023).astype(int), (pu[:, 0] * 1023).astype(int), 0]; soft = (pc[:, 1] > pc[:, 2] * 1.2) & (ps < 0.35); dr = 1.66 - P[:, 1]; X = np.abs(P[:, 0]); Sw = np.stack([soft * (P[:, 2] > -0.02) * (X < 0.19) * paint.step(0.0, 0.30, dr) * (dr < 0.42), soft * (P[:, 2] < -0.12) * (X < 0.2) * paint.step(0.0, 0.40, dr) * (dr < 0.56)], 1).astype(float); wel = np.unique(P.round(5), axis=0, return_inverse=True)[1].ravel(); al = np.vstack([head, body]); E = np.unique(np.sort(np.vstack([wel[al[:, [0, 1]]], wel[al[:, [1, 2]]], wel[al[:, [2, 0]]]]), axis=1), axis=0); cnt = np.bincount(wel); A2 = np.stack([np.bincount(wel, Sw[:, i]) / cnt for i in (0, 1)], 1); deg = np.bincount(E.ravel(), minlength=len(cnt))[:, None] + 1e-9
for _ in range(8): q2 = np.zeros_like(A2); np.add.at(q2, E[:, 0], A2[E[:, 1]]); np.add.at(q2, E[:, 1], A2[E[:, 0]]); A2 = 0.4 * A2 + 0.6 * q2 / deg
Sw = A2[wel]
def pack(f): k, i = np.unique(f, return_inverse=True); return dict(P=P[k], N=N[k], U=U[k], G=G[k], S=Sw[k], F=i.reshape(-1, 3))
out = {}
for name, x in dict(knight=pack(body), head=pack(head), trophy=pack(np.vstack([head, locks]))).items(): out |= {f'{name}.{k}': v for k, v in x.items()}
for name, s in (('stump', 1), ('under', -1)): v, nn, u, f = cap(s); out |= {f'{name}.P': v, f'{name}.N': nn, f'{name}.U': u, f'{name}.F': f, f'{name}.G': np.vstack([G[rim], G[rim], *[np.tile(np.eye(len(names))[names.index('mixamorig:Neck')], (len(rim), 1))] * 4])}
np.savez_compressed(HERE / 'parts.npz', names=np.array(names), **out)
# The wood: rings that are not quite round, a crack or two, bark, and moss outside it.
S = 512; y, x = np.mgrid[0:S, 0:S] / (S - 1) * 2 - 1; r = np.hypot(x, y); a = np.arctan2(y, x); rng = np.random.default_rng(7); wob = sum(np.sin(a * k + rng.random() * 6.3) * 0.018 / k ** 0.5 for k in (1, 2, 3, 5, 9)); q = r * (1 + wob * 2.2); ring = 0.5 + 0.5 * np.sin(q * 74 + 1.4 * np.sin(q * 11)); wood = np.array([0.80, 0.60, 0.33]) * (0.62 + 0.38 * ring[..., None]) * (1 - 0.32 * np.clip(1 - q / 0.5, 0, 1))[..., None] ** 0.6
import cv2
noise = cv2.GaussianBlur(rng.random((S, S)), (0, 0), 4); noise = (noise - noise.mean()) / noise.std(); crack = np.zeros((S, S))
for g0, l in ((0.6, 0.42), (2.9, 0.30), (4.5, 0.36)): crack = np.maximum(crack, (np.abs((a - g0 + np.pi + 0.12 * np.sin(q * 20)) % (2 * np.pi) - np.pi) * r < 0.012 * (l - q) / l + 0.002) * (q < l))
wood = wood * (1 - 0.75 * cv2.GaussianBlur(crack, (0, 0), 1.2)[..., None]) * (1 + 0.05 * noise[..., None]); s = paint.step; bark = s(0.47, 0.50, q)[..., None]; wood = wood * (1 - bark) + np.array([0.17, 0.11, 0.06]) * bark; m = s(0.545, 0.60, q + 0.02 * noise)[..., None]; k = np.clip(0.45 + 0.22 * noise, 0, 1)[..., None] * (0.55 + 0.45 * s(0.6, 1, q))[..., None]; wood = wood * (1 - m) + (np.array([0.10, 0.15, 0.03]) * (1 - k) + np.array([0.40, 0.48, 0.12]) * k) * m; Image.fromarray((np.clip(wood, 0, 1) * 255).astype(np.uint8)).save(HERE / 'stump.webp', quality=88)
