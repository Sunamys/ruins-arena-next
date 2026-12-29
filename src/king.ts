import * as T from 'three';
import { INKS, cloth } from './art';
import { FRAME, HIP, LEG, skeleton } from './body';
import { fade, forgeSword, hull, painted, tailor, tex, toon, weld, type Figure, type Hold, type Ring } from './world';
/** King Arthur as he is painted in the owner's picture: a small storybook king with a big crown, dots for eyes, a red cloak wound about his neck, a blue coat trimmed with gray fleece and a plain, broad sword. Few shapes, flat washes and a line of ink round everything. */
type V3 = [number, number, number];
/** Light falls on him in two tones with a clear edge between them, as in the picture. */
const washes = (() => { const d = new Uint8Array([132, 136, 142, 150, 226, 250, 255, 255]), t = new T.DataTexture(d, 8, 1, T.RedFormat); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; });
let two: T.DataTexture | null = null;
/** Gives a sheet of cloth or gold its thickness, closed all round, so that it has an outside for the ink to follow. */
function thick(g: T.BufferGeometry, d: number): T.BufferGeometry {
  g.computeVertexNormals(); const p = g.attributes.position!, n = g.attributes.normal!, uv = g.attributes.uv!, ix = [...g.index!.array], N = p.count, at: number[] = [], to: number[] = [], out: number[] = [];
  for (const s of [1, -1]) for (let i = 0; i < N; i++) { at.push(p.getX(i) + n.getX(i) * d / 2 * s, p.getY(i) + n.getY(i) * d / 2 * s, p.getZ(i) + n.getZ(i) * d / 2 * s); to.push(uv.getX(i), uv.getY(i)); }
  const edge = new Map<string, [number, number]>(); for (let i = 0; i < ix.length; i += 3) { const t = [ix[i]!, ix[i + 1]!, ix[i + 2]!] as const; out.push(...t, t[0] + N, t[2] + N, t[1] + N); for (let k = 0; k < 3; k++) { const a = t[k]!, b = t[(k + 1) % 3]!; if (!edge.delete(`${b},${a}`)) edge.set(`${a},${b}`, [a, b]); } }
  for (const [a, b] of edge.values()) out.push(b, a, a + N, b, a + N, b + N);
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(at, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(to, 2)); o.setIndex(out); o.computeVertexNormals(); return o;
}
/** A soft block, between a ball and a box. */
const block = (rx: number, ry: number, rz: number, sq = 0.7, seg = 18) => { const g = new T.SphereGeometry(1, seg, Math.round(seg * 0.7)), p = g.attributes.position!, f = (v: number, r: number) => Math.sign(v) * Math.abs(v) ** sq * r; for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i), rx), f(p.getY(i), ry), f(p.getZ(i), rz)); g.computeVertexNormals(); return g; };
/** A grid bent into any shape: `f` puts each (u, v), both 0 to 1, somewhere. */
const bent = (nu: number, nv: number, f: (u: number, v: number) => V3) => { const g = new T.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position!; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i) + 0.5, 0.5 - p.getY(i))); return g; };

const LOW = 71, HIGH = 105, SKULL: Ring[] = [[HIGH, 5, 6], [103.6, 9.5, 11.5], [100, 13, 15], [94, 14.4, 16.4], [87, 14.8, 16.9], [81, 14.8, 17.1], [76, 13.4, 15.4], [73, 9, 10.5], [LOW, 4, 5]];
/** How wide the head is at a height: half its depth and half its width. */
const wide = (rings: Ring[], y: number): [number, number, number] => { const k = Math.max(1, rings.findIndex(q => q[0] <= y)), a = rings[k - 1]!, b = rings[k]!, t = Math.max(0, Math.min(1, (a[0] - y) / (a[0] - b[0]))), m = (i: number) => (a[i] ?? 0) + ((b[i] ?? 0) - (a[i] ?? 0)) * t; return [m(1), m(2), m(3)]; };
/** His face is painted straight onto the skin: two dots, a small line and warm cheeks. */
function face(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d')!, at = (z: number, y: number): [number, number] => [512 + Math.asin(z / 16.9) / (2 * Math.PI) * 1024, (HIGH - y) / (HIGH - LOW) * 512], skin = cloth(INKS.peach, 61);
  for (let x = 0; x < 1024; x += 256) g.drawImage(skin, x, 0, 256, 256), g.drawImage(skin, x, 256, 256, 256);
  for (const [z, y] of [[10, 83.6], [-10, 83.6]] as const) { const [x, v] = at(z, y); for (const [r, a] of [[50, 0.16], [40, 0.2], [30, 0.2]] as const) { g.fillStyle = `rgba(232,112,84,${a})`; g.beginPath(); for (let k = 0; k <= 40; k++) { const q = k / 40 * 6.283, w = r * (1 + 0.06 * Math.sin(q * 3 + z) + 0.04 * Math.sin(q * 7)); g.lineTo(x + Math.cos(q) * w * 0.86, v + Math.sin(q) * w); } g.fill(); } }
  g.fillStyle = '#1d1716'; for (const z of [-7, 7]) { const [x, y] = at(z, 89.4); g.beginPath(); g.ellipse(x, y, 17, 25, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#2a1a16'; g.lineWidth = 7; g.lineCap = 'round'; const [mx, my] = at(0, 85.4); g.beginPath(); g.moveTo(mx - 23, my + 2); g.quadraticCurveTo(mx, my - 3, mx + 23, my + 1); g.stroke(); return c;
}
/** The faded gold dragon of Pendragon on his coat, as worn paint. */
const crest = () => { const s = new T.Shape(); ([[-4.6, -1], [-3.4, 2.6], [-4.4, 4.8], [-1.8, 3.8], [-0.4, 6], [1, 3.6], [4.2, 4.6], [3, 1.8], [5, -0.6], [2.8, -1.6], [3.4, -4.8], [0.6, -3.4], [-1.6, -5.4], [-1.9, -2.6]] as const).forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return s; };

export function buildKing(team: 0 | 1): Figure {
  two ??= washes(); const mats: T.MeshToonMaterial[] = [], own = (m: T.MeshToonMaterial) => { m.gradientMap = two; mats.push(m); return m; }, paint = (t: (typeof INKS)['hide'], sd: number, rep = 1) => { const x = tex(cloth(t, sd)); x.repeat.set(rep, rep); return own(toon(x)); };
  const coat = paint(INKS.woad, 11, 1.5), red = paint(INKS.coral, 12, 1.5), fleece = paint(INKS.fleece, 13, 2), leather = paint(INKS.strap, 14, 1), tan = paint(INKS.tan, 15, 1), shoe = paint(INKS.shoe, 16, 1), gold = paint(INKS.ochre, 17, 1), skin = paint(INKS.peach, 61, 1), hair = paint(INKS.wheat, 18, 1), steel = paint(INKS.blade, 19, 1), dark = own(toon(null, { color: '#4a2f2a' }));
  const bones = skeleton('orc'), { root, head, gun, axe } = bones, F = FRAME.orc; void gun; root.updateMatrixWorld(true);
  const add = (to: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(...r); o.scale.set(...s); to.add(o); return o; };
  /** Hang things on a bone by where they are on the standing figure. */
  const on = (b: T.Object3D) => { const g = new T.Group(); b.worldToLocal(g.position.set(0, 0, 0)); b.add(g); return g; }, waist = on(bones.pelvis), torso = on(bones.chest), skull = on(head);
  const soft = (g: T.BufferGeometry, m: T.Material, hold: (x: number, y: number, z: number) => Hold) => { const o = add(root, g, m); o.userData.hold = hold; return o; }, real = (h: Hold) => h.filter(q => q[1] > 0.002).slice(0, 4);
  const trunk = (_: number, y: number): Hold => { const c = fade(56, 67, y), p = 1 - fade(44, 56, y); return real([[bones.chest, c], [bones.spine, Math.max(0, 1 - c - p)], [bones.pelvis, p]]); };

  // The coat: a plain barrel of blue wool, belted, over a long skirt that opens in front on its gray lining.
  const body: Ring[] = [[79, 5, 6], [77, 8.4, 11], [73, 11, 14.6], [66, 12.4, 15.4, 0.4], [58, 12.4, 14.8, 0.6], [50, 12, 14.2, 0.4], [44, 12.6, 14.8], [40, 11, 13]]; soft(hull(body, 0, 28, 3), coat, trunk);
  const sway = (_: number, y: number, z: number): Hold => { const leg = fade(47, 28, y), low = fade(25, 14, y) * 0.3, r = fade(-9, 9, z); return real([[bones.pelvis, 1 - leg], [bones.thigh[0], leg * (1 - low) * (1 - r)], [bones.thigh[1], leg * (1 - low) * r], [bones.shin[0], leg * low * (1 - r)], [bones.shin[1], leg * low * r]]); };
  const skirt = (t0: number, t1: number, u0: number, u1: number, nx: number, ny: number, out: number) => bent(nx, ny, (u, v) => { const t = t0 + v * (t1 - t0), w = u0 + u * (u1 - u0), gap = 0.03 + 0.2 * fade(0.1, 1, t), q = gap + w * (2 * Math.PI - 2 * gap), fold = 1 + t * (0.045 * Math.sin(q * 7 + 0.5) + 0.02 * Math.sin(q * 4 + 1.3)); return [Math.cos(q) * ((12.5 + 6 * t) * fold + out), 50 - 34 * t + 0.6 * Math.sin(q * 5) * t, Math.sin(q) * ((14.8 + 6.4 * t) * fold + out)]; });
  soft(thick(skirt(0, 1, 0, 1, 60, 12, 0), 1), coat, sway); soft(thick(skirt(0.9, 1.05, 0, 1, 60, 2, 0.5), 2.2), fleece, sway); for (const [a, b] of [[0, 0.035], [0.965, 1]] as const) soft(thick(skirt(0.1, 1, a, b, 2, 12, 0.5), 1.8), fleece, sway);
  soft(hull([[46, 11, 12.4], [38, 12, 13.6], [26, 13, 15], [22, 12, 14], [21.6, 3, 3]], 0, 24, 2), fleece, sway);
  // Two belts, one slung low with its end hanging, a square buckle, and a strap across the breast.
  const belt = (y: number, dip: number, h: number, out: number) => { const g = bent(56, 1, (u, v) => { const q = u * 2 * Math.PI, yy = y + dip * Math.sin(q) + (0.5 - v) * h, [rx, rz] = yy > 49 ? wide(body, yy) : [12.5 + (50 - yy) * 0.18, 14.8 + (50 - yy) * 0.19]; return [Math.cos(q) * (rx + out) + 0.5, yy, Math.sin(q) * (rz + out)]; }); return thick(g, 1.3); };
  soft(belt(52, 0, 5, 0.8), leather, trunk); soft(belt(47, 3, 4, 1.3), leather, trunk); add(waist, thick(bent(2, 8, (u, v) => [14.8 + v * 2.6, 47.5 - v * 15, -5.4 + u * 4 - v * 1.6]), 1), leather); add(waist, thick(bent(2, 6, (u, v) => [14.6 + v * 1.8, 48 - v * 9, 6 + u * 3.8 + v]), 1), leather);
  for (const [w, h, y, z] of [[1.3, 7, 0, -3.2], [1.3, 7, 0, 3.2], [7.6, 1.3, 3, 0], [7.6, 1.3, -3, 0], [0.9, 5, 0, 0.4]] as const) add(on(bones.spine), new T.BoxGeometry(1.2, h, w), steel, 14.6, 52 + y, z);
  soft(thick(bent(40, 1, (u, v) => { const q = u * 2 * Math.PI, y = 63.4 - 9.6 * Math.sin(q) + (0.5 - v) * 4.6, [rx, rz, cx] = wide(body, y); return [Math.cos(q) * (rx + 0.8) + cx, y, Math.sin(q) * (rz + 0.8)]; }), 1.2), leather, trunk);
  { const g = new T.ShapeGeometry(crest()), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const z = p.getX(i) + 4.4, y = p.getY(i) * 0.9 + 62.4, [rx, rz, cx] = wide(body, y); p.setXYZ(i, Math.sqrt(Math.max(0, 1 - (z / rz) ** 2)) * rx + cx + 0.45, y, -z); } g.computeVertexNormals(); const m = gold.clone(); m.side = T.DoubleSide; m.userData.bare = true; own(m); soft(g, m, trunk); }

  // Legs are short tan hose in plain shoes. Sleeves are wide, with a fleece cuff and a mitten of a hand.
  for (const i of [0, 1] as const) { const d = i ? 1 : -1, z = d * F.hw;
    soft(hull([[HIP + 2, 4, 4], [HIP - 5, 7, 6.4], [HIP - LEG, 6, 5.8, 0.6], [14, 5.6, 5.4], [6, 5, 5], [4, 2, 2]], z, 14, 3), tan, (_, y) => { const s = 1 - fade(HIP - LEG - 5, HIP - LEG + 5, y), f = 1 - fade(3, 8, y), p = fade(HIP - 3, HIP + 3, y) * 0.6; return real([[bones.pelvis, p], [bones.thigh[i], (1 - p) * (1 - s)], [bones.shin[i], s * (1 - f)], [bones.foot[i], f]]); });
    const boot = on(bones.foot[i]); { const g = block(10.4, 5, 5.4, 0.72, 20), p = g.attributes.position!; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k); p.setY(k, Math.max(-4.4, y * (1 - 0.32 * fade(-2, 10, x)))); } g.computeVertexNormals(); add(boot, g, shoe, 3.4, 4.6, z); } soft(hull([[12.4, 5.4, 5.2, -0.4], [11.8, 6.6, 6.3, -0.4], [9, 6.4, 6, -0.4], [5, 6, 5.4], [3, 3, 3]], z, 16, 2), shoe, (_, y) => { const f = 1 - fade(5, 11, y); return real([[bones.shin[i], 1 - f], [bones.foot[i], f]]); });
    const ay = F.sy, az = d * F.sh, el = ay - F.ua, wr = el - F.fa, bend = (_: number, y: number): Hold => { const c = fade(ay - 3, ay + 6, y) * 0.62, f = 1 - fade(el - 5, el + 5, y); return real([[bones.chest, c], [bones.upper[i], (1 - c) * (1 - f)], [bones.fore[i], f]]); };
    soft(hull([[ay + 5.6, 1.7, 1.7], [ay + 4, 5.4, 5.4], [ay - 1, 7.2, 7], [ay - 9, 7.3, 6.8, 0.2], [el, 6.8, 6.4], [el - 8, 6.9, 6.5, 0.2], [wr + 5, 6.2, 6], [wr + 4.4, 3, 3]], az, 18, 3), coat, bend); soft(hull([[wr + 7.4, 5.6, 5.4], [wr + 6.6, 7.4, 7.1], [wr + 1.6, 7.3, 7], [wr + 0.6, 6, 5.8], [wr + 1.4, 3, 3]], az, 18, 3), fleece, bend);
    // The hole of the fist runs along X, 4.2 below the wrist, where the hilt goes.
    const hand = bones.hand[i]; add(hand, block(4.1, 4.5, 4.3, 0.74), skin, 0.2, -4.4, 0); add(hand, block(1.7, 3.1, 1.8, 0.8, 12), skin, 3.6, -3.4, -d * 2.9, [d * 0.5, 0, -0.25]); for (const x of [-1.7, 0.3, 2.2]) add(hand, new T.BoxGeometry(0.28, 3.2, 0.3), dark, x, -6.4, d * 3.86, [-d * 0.36, 0, 0]); }

  // The cloak: wound once about the neck, thick and soft, and then down his back.
  soft(thick(bent(64, 14, (u, v) => { const a = u * 2 * Math.PI, f = v * 2 * Math.PI, s = 1 + 0.1 * Math.sin(3 * f + 2 * a) + 0.06 * Math.sin(5 * f - 3 * a + 1), back = 0.5 - 0.5 * Math.cos(a), r = Math.cos(f) * 5.4 * s, h = Math.sin(f) * (7.6 - back) * s; return [Math.cos(a) * (13 + r) + 0.6, 75.4 + back * 1.6 + h + 1.2 * Math.sin(a + 0.6), Math.sin(a) * (15 + r)]; }), 0.3), red, () => [[bones.chest, 1]]);
  { const { sheet, drape } = tailor(bones, { top: 78, len: 66, wd: F.wd * 1.12, lord: true }); soft(thick(sheet(0, 1, -1.72, 1.72, 40, 26), 1.5), red, drape); }

  // The head: one soft block with the face painted on it, small round ears and straw-blond hair cut round under the crown.
  { const g = hull(SKULL, 0, 40, 5), uv = g.attributes.uv!, p = g.attributes.position!; for (let i = 0; i < p.count; i++) uv.setXY(i, uv.getX(i) + 0.5, (p.getY(i) - LOW) / (HIGH - LOW)); const m = own(toon(tex(face()))); add(skull, g, m, 2); }
  const over = (q: number, y: number, out: number): V3 => { const [rx, rz] = wide(SKULL, y); return [Math.cos(q) * (rx + out) + 2, y, Math.sin(q) * (rz + out)]; };
  for (const d of [-1, 1]) add(skull, block(3, 4, 2.4, 0.95, 14), skin, 2, 84.6, d * 18.2, [0, -d * 0.35, 0]);
  add(skull, thick(bent(44, 8, (u, v) => { const q = 1.36 + u * (2 * Math.PI - 2.72), side = Math.min(u, 1 - u), end = 90 - 11 * fade(0.06, 0.2, side) - 1.5 * Math.abs(Math.sin(u * 22)); return over(q, 100 + (end - 100) * v, 0.6 + 1.3 * Math.sin(v * 2.6)); }), 1), hair);
  for (const [q, w, l, lean] of [[0.16, 0.22, 6.2, -0.3], [-0.14, 0.2, 4.6, 0.12], [0.46, 0.16, 3.8, -0.24], [-0.5, 0.15, 3.2, 0.1]] as const) add(skull, thick(bent(4, 6, (u, v) => over(q + (u - 0.5) * 2 * w * (1 - v) ** 0.7 + lean * v, 98.6 - l * v, 1)), 0.9), hair);
  // The crown, too big for him: a flaring band, a lily in front and round-headed points behind it.
  const crown = new T.Group(); crown.position.set(1.4, 0, 0); crown.rotation.set(0.035, 0, 0.05); skull.add(crown);
  const rim = (q: number, y: number, out = 0): V3 => { const f = 1 + (y - 97) * 0.014; return [Math.cos(q) * (15.8 + out) * f, y, Math.sin(q) * (17.8 + out) * f]; };
  add(crown, thick(bent(64, 5, (u, v) => { const q = u * 2 * Math.PI; return rim(q, 96.4 + (1 - v) * (11 + 1.6 * Math.abs(Math.cos(q * 4)) ** 3)); }), 1.4), gold); add(crown, thick(bent(64, 1, (u, v) => rim(u * 2 * Math.PI, 96.2 + (1 - v) * 2.4, 0.9)), 0.9), gold);
  const lily = new T.Shape(); ([[-2.2, 0], [-2.6, 3.4], [-5.4, 2.8], [-6.2, 5.4], [-4, 7.4], [-2.6, 6.4], [-2.4, 9], [0, 13.4], [2.4, 9], [2.6, 6.4], [4, 7.4], [6.2, 5.4], [5.4, 2.8], [2.6, 3.4], [2.2, 0]] as const).forEach(([x, y], i) => i ? lily.lineTo(x, y) : lily.moveTo(x, y));
  const knob = new T.Shape(); ([[-2.6, 0], [-1.6, 2.4], [-2.9, 3.6], [-2.6, 5.8], [0, 7.4], [2.6, 5.8], [2.9, 3.6], [1.6, 2.4], [2.6, 0]] as const).forEach(([x, y], i) => i ? knob.lineTo(x, y) : knob.moveTo(x, y));
  for (let k = 0; k < 8; k++) { const q = k * Math.PI / 4, big = k === 0, g = new T.ExtrudeGeometry(big ? lily : knob, { depth: 1.5, bevelEnabled: false }).translate(0, 0, -0.75), uv = g.attributes.uv!; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 30, uv.getY(i) / 30); const [x, y, z] = rim(q, 106.6), h = new T.Group(); h.position.set(x, y, z); h.rotation.set(0, Math.PI / 2 - q, 0); crown.add(h); add(h, g, gold, 0, 0, 0, [0.18, 0, 0]); }

  forgeSword(axe, add, { steel, bright: steel, gold, grip: dark, gem: gold });
  const ring = new T.Mesh(new T.PlaneGeometry(68, 68), new T.MeshBasicMaterial({ map: painted(), color: team ? '#2f7396' : '#c8552e', transparent: true, opacity: 0.85, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.6; root.add(ring);
  return weld(bones, ring, mats, false, false, 0.62);
}
