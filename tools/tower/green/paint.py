"""Paints the Green Knight and his axe anew over what Meshy made: python3 -I tools/tower/green/paint.py (needs numpy, scipy, opencv, pillow). Reads rig.glb and axe.glb beside it, writes body.webp and haft.webp, and the same with `_shine`: red how much a spot is bare steel, green how much it glows by itself.
What it mends: a pattern of woven cloth over everything, chalky steel, a brown shin on the inside of his left leg, smeared eyes, pale lumps for moss on the axe, a blade in three colors."""
import io, json, struct, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
HERE = Path(__file__).parent; N = 2048

def read(f):
    b = f.read_bytes(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); d = b[28 + n:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5123: np.uint16, 5125: np.uint32, 5126: np.float32, 5121: np.uint8}[a['componentType']]; w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        return np.frombuffer(d, t, a['count'] * w, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w)
    p = max((q for m in j['meshes'] for q in m['primitives']), key=lambda q: j['accessors'][q['attributes']['POSITION']]['count']); v = j['bufferViews'][j['images'][0]['bufferView']]
    img = np.asarray(Image.open(io.BytesIO(d[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB').resize((N, N)))
    return acc(p['attributes']['POSITION']).astype(float), acc(p['attributes']['TEXCOORD_0']).astype(float), acc(p['indices']).reshape(-1, 3).astype(int), img

def where(P, U, F):
    """For every spot of the painting, where on the model it lies and which way it faces."""
    pos = np.zeros((N, N, 3), np.float32); nor = np.zeros((N, N, 3), np.float32); on = np.zeros((N, N), bool); uv = U * N - 0.5
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12
    for t, (a, b, c) in enumerate(F):
        q = uv[[a, b, c]]; lo = np.maximum(np.floor(q.min(0)).astype(int), 0); hi = np.minimum(np.ceil(q.max(0)).astype(int), N - 1)
        if (hi < lo).any(): continue
        xs, ys = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); e1, e2 = q[1] - q[0], q[2] - q[0]; det = e1[0] * e2[1] - e1[1] * e2[0]
        if abs(det) < 1e-9: continue
        dx, dy = xs - q[0, 0], ys - q[0, 1]; u = (dx * e2[1] - dy * e2[0]) / det; v = (e1[0] * dy - e1[1] * dx) / det; ok = (u > -0.05) & (v > -0.05) & (u + v < 1.05); y, x = ys[ok], xs[ok]; u, v = u[ok][:, None], v[ok][:, None]
        pos[y, x] = P[a] * (1 - u - v) + P[b] * u + P[c] * v; nor[y, x] = fn[t]; on[y, x] = True
    return pos, nor, on

step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def brushed(img):
    """The weave goes, edges and carving stay, and the colors pool a little, as wet paint does."""
    x = cv2.bilateralFilter(cv2.GaussianBlur(img, (0, 0), 1.1), 9, 26, 5); x = cv2.bilateralFilter(x, 9, 22, 6); return cv2.edgePreservingFilter(x, flags=1, sigma_s=14, sigma_r=0.16).astype(np.float32) / 255
def hsv(x): h = cv2.cvtColor(x.astype(np.float32), cv2.COLOR_RGB2HSV); return h[..., 0], h[..., 1], h[..., 2]
def steel(x, low=0.2, high=0.86):
    """Chalk becomes metal: deep blue gray in the hollows, nearly white on the ridges."""
    g = x.mean(2); s = np.clip((g - low) / (high - low), 0, 1); s = s * s * (3 - 2 * s) * 0.6 + s * 0.4; k = np.array([[0.07, 0.10, 0.12], [0.30, 0.36, 0.385], [0.60, 0.665, 0.67], [0.93, 0.955, 0.93]], np.float32); i = np.clip(s * 3, 0, 2.999); a = i.astype(int); t = (i - a)[..., None]; return k[a] * (1 - t) + k[a + 1] * t
def spread(x, on):
    """Paint runs a little past the edge of each piece, or seams show."""
    from scipy.ndimage import distance_transform_edt as edt
    d, (iy, ix) = edt(~on, return_indices=True); return np.where((d < 12)[..., None], x[iy, ix], x)
def save(name, x, shine, glow, on):
    Image.fromarray((np.clip(spread(x, on), 0, 1) * 255).astype(np.uint8)).save(HERE / f'{name}.webp', quality=88, method=6); g = np.dstack([shine, glow, np.zeros_like(glow)]); Image.fromarray((np.clip(spread(g, on), 0, 1) * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(HERE / f'{name}_shine.webp', quality=80, method=6)

def body():
    P, U, F, img = read(HERE / 'rig.glb'); pos, nor, on = where(P, U, F); x = brushed(img); fine = cv2.GaussianBlur(img, (0, 0), 1.25).astype(np.float32) / 255; h, s, v = hsv(x); X, Y, Z = pos[..., 0], pos[..., 1], pos[..., 2]
    # The inside of his left shin and foot is steel like the rest of it. Straps are of a stronger orange and stay.
    shin = (X > 0.2) & (Y < 0.56) & (Z < 0.25) & (h > 15) & (h < 62) & (s > 0.12) & (s < 0.46) & (v > 0.24); shin = cv2.morphologyEx(shin.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5))).astype(np.float32); shin = cv2.GaussianBlur(shin, (0, 0), 2) * (1 - step(0.49, 0.56, Y))
    gray = 1 - step(0.13, 0.24, s); gray *= step(0.2, 0.34, v); m = np.maximum(gray, shin); m = cv2.GaussianBlur(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5))), (0, 0), 1.2); m *= (Y < 1.62) | (np.abs(X) > 0.15)
    x = x + (fine - x) * np.where(m > 0.5, 0.45, 0.8)[..., None]; g = x * (1 + 0.16 * shin[..., None]); x = x * (1 - m[..., None]) + steel(g) * m[..., None]
    # Everything else is richer: gold deeper, moss greener in its darks.
    r = 1 - m[..., None]; c = np.clip(x, 0, 1); lum = c.mean(2, keepdims=True); c = lum + (c - lum) * 1.16; c = np.clip(c, 0, 1) ** 0.80 * 1.04; x = x * (1 - r) + c * r
    # The eyes: burning coals under the brow, sharp, white gold in the middle.
    red = (Y > 1.75) & (Z > -0.03) & (np.abs(X) < 0.09) & ((h < 14) | (h > 346)) & (s > 0.6) & (v > 0.35); glow = np.zeros((N, N), np.float32); T = pos[red & on]; assert len(T) > 20, len(T)
    for side in (-1, 1):
        t = T[np.sign(T[:, 0] - 0.0) == side]; e = np.median(t, 0); print('eye', side, e.round(3), len(t)); dx = (X - e[0]) * side; dy = Y - e[1] - 0.10 * dx; near = np.abs(Z - e[2]) < 0.04
        a = np.sqrt((dx / 0.021) ** 2 + (dy / np.where(dy > 0, 0.0075, 0.0088)) ** 2); lid = near * (1 - step(1.0, 1.9, a)); x = x * (1 - lid[..., None]) + np.array([0.05, 0.03, 0.02]) * lid[..., None]
        ball = near * (1 - step(0.72, 1.0, a)); core = near * (1 - step(0.15, 0.62, np.sqrt(((dx - 0.001) / 0.013) ** 2 + (dy / 0.0085) ** 2))); col = np.array([0.86, 0.05, 0.02]) * (1 - core[..., None]) + np.array([1.0, 0.80, 0.42]) * core[..., None]; x = x * (1 - ball[..., None]) + col * ball[..., None]; glow = np.maximum(glow, ball * (0.75 + 0.25 * core))
    # Holly berries are red and wet.
    b = ((h < 14) | (h > 344)) & (s > 0.5) & (v > 0.3) & (Y < 1.66); b = cv2.GaussianBlur(b.astype(np.float32), (0, 0), 1.2)[..., None]; x = x * (1 - b) + np.clip(x * [1.25, 0.8, 0.8], 0, 1) * b; save('body', x, m, glow, on)

def haft():
    P, U, F, img = read(HERE / 'axe.glb'); pos, nor, on = where(P, U, F); x = brushed(img); h, s, v = hsv(x); X, Y, Z = pos[..., 0], pos[..., 1], pos[..., 2]; head = Y > 0.28
    R = np.hypot(X, Z); blade = head & (X < -0.075); gold = (h > 14) & (h < 52) & (s > 0.36); leaf = (h > 70) & (h < 170) & (s > 0.28) & (v < 0.52); lump = (h > 85) & (h < 165) & (s > 0.13) & (v > 0.42) & ~blade
    lump |= (h > 80) & (h < 165) & (s > 0.15) & (v > 0.36) & ~blade & (np.abs(nor[..., 1]) < 2) & (v > 0.5)
    lump = cv2.GaussianBlur(cv2.morphologyEx(lump.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7))).astype(np.float32), (0, 0), 1.5)
    noise = cv2.GaussianBlur(np.random.default_rng(4).random((N, N), np.float32), (0, 0), 3); noise = (noise - noise.mean()) / noise.std(); d = np.clip((v - 0.3) / 0.5 + 0.13 * noise, 0, 1)[..., None]; moss = np.array([0.07, 0.13, 0.03]) * (1 - d) + np.array([0.46, 0.56, 0.16]) * d
    keep = cv2.GaussianBlur((gold | (leaf & head)).astype(np.float32), (0, 0), 1.0); bare = np.where(head, 1 - keep, 0) * (1 - lump) * np.where(blade, 1, 1 - step(0.2, 0.34, s)); bare = np.maximum(bare, (~head) * (1 - step(0.12, 0.2, s)) * step(0.3, 0.45, v) * (Y < -0.75)); bare = cv2.GaussianBlur(bare.astype(np.float32), (0, 0), 1)
    # The blade has a dark green heart and a bright edge, as in the owner's picture.
    A = np.array([[-0.277, 0.6375, 1], [-0.16, 0.92, 1], [-0.0125, 0.3125, 1]]); a, b, c = np.linalg.solve(A, -(A[:, 0] ** 2 + A[:, 1] ** 2)); mid = np.array([-a / 2, -b / 2]); rad = np.sqrt(mid @ mid - c)    # the groove, a circle through three points of it
    heart = (1 - step(rad - 0.003, rad + 0.003, np.hypot(X - mid[0], Y - mid[1]))) * head * (1 - step(-0.17, -0.06, X)); heart = heart[..., None]
    q = steel(x, 0.24, 0.92); q = q * (1 - heart) + (q * 0.62 + 0.2) * np.array([0.50, 0.78, 0.66]) * heart
    y = x * (1 - bare[..., None]) + q * bare[..., None]; y = y * (1 - lump[..., None]) + moss * lump[..., None]; g = cv2.GaussianBlur(gold.astype(np.float32), (0, 0), 1)[..., None] * (1 - lump[..., None]); y = y * (1 - g) + np.clip(y * [1.02, 0.93, 0.55], 0, 1) * g; save('haft', y, bare, np.zeros((N, N), np.float32), on)
if __name__ == '__main__':
    for k in sys.argv[1:] or ['body', 'haft']: globals()[k]()
