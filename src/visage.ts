import * as T from 'three';
import { cloth, type Tones } from './art';
import type { Ring } from './world';

/** Faces are painted onto the skin of the head itself, like a portrait, so that nothing can stand out from it or seem to float. Side and height are in the head's own units; everything is given for one side and mirrored. */
type P = [number, number];
export interface Visage {
  rings: Ring[]; skin: Tones;
  /** Soft washes laid under the features: outline, color, blur. Those in `twice` go on both sides. */ once: [P[], string, number][]; twice: [P[], string, number][];
  /** The upper edge of the eye from the nose outward, the lower one back again, and the dark line of the upper lid. */ hi: P[]; lo: P[]; lid: P[]; lidInk: string; fold?: P[];
  iris: { at: P; r: number; dark: string; light: string }; /** How deep the lid's shade lies on the eye. */ hood: number;
  brow: P[]; browInk: [string, string, string];
  lips: { up: P[]; low: P[]; seam: P[]; inks: [string, string, string] };
}
const UW = 2048, UH = 1024, made = new Map<Visage, HTMLCanvasElement>();
/** Skin is smooth: the brush shows only as slow, soft changes of color. */
export function smooth(t: Tones, w = 512, h = 512): HTMLCanvasElement { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!, s = cloth(t, 61); g.drawImage(s, 0, 0, 1, 1); g.filter = 'blur(34px)'; g.drawImage(s, -80, -80, w + 160, h + 160); g.filter = 'blur(7px)'; g.globalAlpha = 0.22; for (let x = 0; x < w; x += 512) for (let y = 0; y < h; y += 512) g.drawImage(s, x, y, 512, 512); return c; }
/** Half depth, half width and place of the head at a height. */
export const wide = (rings: Ring[], y: number): [number, number, number] => { const k = Math.max(1, rings.findIndex(q => q[0] <= y)), a = rings[k - 1]!, b = rings[k]!, t = Math.max(0, Math.min(1, (a[0] - y) / (a[0] - b[0]))), m = (i: number) => (a[i] ?? 0) + ((b[i] ?? 0) - (a[i] ?? 0)) * t; return [m(1), m(2), m(3)]; };
/** Lay a head's paint round it: the face in the middle of the picture. */
export function lay(g: T.BufferGeometry, rings: Ring[]) { const uv = g.attributes.uv!, p = g.attributes.position!, top = rings[0]![0], low = rings[rings.length - 1]![0]; for (let i = 0; i < p.count; i++) uv.setXY(i, uv.getX(i) + 0.5, (p.getY(i) - low) / (top - low)); return g; }

export function visage(o: Visage): HTMLCanvasElement {
  const old = made.get(o); if (old) return old; const c = smooth(o.skin, UW, UH), g = c.getContext('2d')!, top = o.rings[0]![0], low = o.rings[o.rings.length - 1]![0]; g.globalAlpha = 1; g.filter = 'none';
  const at = (z: number, y: number): P => [UW / 2 + Math.asin(Math.max(-1, Math.min(1, z / wide(o.rings, y)[1]))) / (2 * Math.PI) * UW, (top - y) / (top - low) * UH];
  const line = (pts: P[], close = false) => { g.beginPath(); const q = new T.CatmullRomCurve3(pts.map(([z, y]) => new T.Vector3(z, y, 0)), close); for (let k = 0; k <= 48; k++) { const v = q.getPoint(k / 48); g.lineTo(...at(v.x, v.y)); } if (close) g.closePath(); }, fill = (pts: P[], ink: string, soft = 0) => { g.save(); if (soft) g.filter = `blur(${soft}px)`; line(pts, true); g.fillStyle = ink; g.fill(); g.restore(); }, draw = (pts: P[], ink: string, w: number) => { line(pts); g.strokeStyle = ink; g.lineWidth = w; g.stroke(); };
  const oval = (z: number, y: number, w: number, h: number, ink: string) => { g.beginPath(); for (let k = 0; k < 40; k++) { const a = k / 40 * 2 * Math.PI; g.lineTo(...at(z + Math.cos(a) * w, y + Math.sin(a) * h)); } g.closePath(); g.fillStyle = ink; g.fill(); };
  g.lineCap = g.lineJoin = 'round'; for (const [p, ink, soft] of o.once) fill(p, ink, soft);
  for (const d of [-1, 1]) { const m = (p: P[]) => p.map(([z, y]) => [z * d, y] as P), { at: [iz, iy], r, dark, light } = o.iris; for (const [p, ink, soft] of o.twice) fill(m(p), ink, soft);
    g.save(); line(m([...o.hi, ...o.lo.slice(1, -1)]), true); g.fillStyle = '#e9dfd2'; g.fill(); g.clip(); oval(iz * d, iy, r, r, dark); oval(iz * d, iy - r * 0.35, r * 0.72, r * 0.52, light); oval(iz * d, iy, r * 0.46, r * 0.48, '#17191b'); g.filter = 'blur(5px)'; line(m([[0.8, 0], ...o.hi.map(([z, y]) => [z, y - o.hood] as P), [6.6, 1], [6.6, 4], [0.8, 4]]), true); g.fillStyle = 'rgba(70,42,38,.62)'; g.fill(); g.filter = 'none'; oval(iz * d + r * 0.32, iy + r * 0.3, r * 0.17, r * 0.18, '#fbf7ec'); g.restore();
    draw(m(o.lo), 'rgba(112,64,54,.5)', 5); if (o.fold) draw(m(o.fold), 'rgba(122,72,58,.6)', 5); fill(m(o.lid), o.lidInk);
    // A brow is one soft stroke with a few hairs of a dry brush in it.
    fill(m(o.brow), o.browInk[0], 2); g.save(); line(m(o.brow), true); g.clip(); const n = o.brow.length, half = n >> 1; for (let k = 0; k < 16; k++) { const t = k / 15 * (half - 0.4), a = o.brow[Math.floor(t)]!, b = o.brow[Math.min(half, Math.floor(t) + 1)]!, f = t % 1, z = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; draw(m([[z - 0.2, y - 0.8], [z + 0.25, y - 0.3], [z + 0.75, y + 0.15]]), o.browInk[1 + k % 2]!, 4); } g.restore(); }
  fill(o.lips.up, o.lips.inks[0], 2); fill(o.lips.low, o.lips.inks[1], 3); draw(o.lips.seam, o.lips.inks[2], 7); made.set(o, c); return c;
}
/** Both halves of something that crosses the middle of the face. */
const both = (p: P[]): P[] => [...p.map(([z, y]) => [-z, y] as P).reverse(), ...p.filter(([z]) => z > 0)];
/** The same shades on every face, moved to where its features are. */
const shades = (rose: string): Pick<Visage, 'once' | 'twice'> => ({ once: [[[[0.55, 2.2], [1.35, 0.8], [1.3, -1.8], [0.5, -2]], 'rgba(150,86,70,.2)', 12], [[[-1.1, -0.6], [1.1, -0.6], [1, -2.6], [-1, -2.6]], rose, 14], [[[-1.1, -6.3], [1.1, -6.3], [0.7, -6.9], [-0.7, -6.9]], 'rgba(160,96,78,.2)', 12]], twice: [[[[1.4, 2.3], [3.4, 3], [5.6, 2.5], [5.4, 0.6], [3.4, 0.1], [1.6, 0.5]], 'rgba(160,94,76,.26)', 16], [[[7.6, 0.6], [6.2, -2], [4.6, -5.4], [4.2, -7.4], [6.4, -4.6]], 'rgba(150,92,84,.24)', 26], [[[3, -0.9], [5.6, -0.7], [5.5, -2.6], [3.2, -2.7]], rose, 24]] });

/** Lilith: blue-gray eyes, serious, as if with something to prove: brows drawn down at the nose, low lids, a closed mouth. */
export const lilith = (skin: Tones): Visage => ({ ...shades('rgba(222,120,104,.2)'), skin, rings: [[11.6, 1.2, 1.1, 0.4], [10.6, 5, 4.4, 0.4], [8.4, 8, 7.1, 0.5], [6, 9.1, 8.2, 0.7], [3.5, 9.3, 8.5, 0.85], [1, 9.2, 8.4, 1], [-1.4, 9.1, 8.1, 1.15], [-3.4, 8.6, 7.4, 1.65], [-5.4, 7.5, 6.05, 2.6], [-7, 6.1, 4.4, 3.7], [-8.2, 4.3, 2.9, 5], [-8.9, 2.1, 1.5, 5.9], [-9.1, 0.2, 0.2, 6]],
  hi: [[1.75, 0.62], [2.5, 1.45], [3.5, 1.86], [4.6, 1.78], [5.5, 1.36]], lo: [[5.5, 1.36], [4.8, 0.62], [3.7, 0.26], [2.6, 0.28], [1.75, 0.62]], lid: [[1.6, 0.5], [2.45, 1.42], [3.5, 1.83], [4.6, 1.76], [6, 1.72], [4.7, 2.18], [3.5, 2.14], [2.4, 1.66]], lidInk: '#4a3429', fold: [[2.2, 2], [3.5, 2.55], [4.9, 2.4]], iris: { at: [3.55, 1.06], r: 0.93, dark: '#4d6b80', light: '#9dbccb' }, hood: 0.4,
  brow: [[1.5, 2.65], [3, 3.5], [4.7, 3.95], [6.3, 3.4], [4.7, 3.58], [3, 3.02], [1.6, 2.15]], browInk: ['#a08362', '#836848', '#b99c78'],
  lips: { up: both([[0, -4.45], [0.55, -4.22], [1.3, -4.5], [2.05, -4.98], [1, -4.86], [0, -4.84]]), low: both([[0, -4.8], [1, -4.82], [2, -4.98], [1.2, -5.5], [0, -5.7]]), seam: [[-2.15, -5.02], [-1, -4.82], [0, -4.86], [1, -4.82], [2.15, -5.02]], inks: ['#bd7a72', '#d0938a', '#84473f'] } });
/** Magdalene: dark almond eyes under strong, nearly straight brows, and full, soft lips. */
export const magdalene = (skin: Tones): Visage => ({ ...shades('rgba(224,118,96,.22)'), skin, rings: [[11.8, 1.2, 1.1, 0.2], [10.8, 5.2, 4.8, 0.2], [8.6, 8.2, 7.6, 0.3], [6, 9.3, 8.6, 0.6], [3.5, 9.4, 8.8, 0.8], [1, 9.4, 8.7, 0.9], [-1.4, 9.3, 8.5, 1.05], [-3.6, 8.8, 7.8, 1.55], [-5.7, 7.7, 6.4, 2.5], [-7.4, 6.2, 4.7, 3.7], [-8.6, 4.3, 3.1, 5], [-9.3, 2.1, 1.6, 5.9], [-9.5, 0.2, 0.2, 6]],
  hi: [[1.85, 0.5], [2.6, 1.42], [3.7, 1.86], [4.9, 1.68], [5.9, 1.26]], lo: [[5.9, 1.26], [5.1, 0.42], [3.9, 0.04], [2.7, 0.08], [1.85, 0.5]], lid: [[1.7, 0.4], [2.55, 1.38], [3.7, 1.82], [4.9, 1.64], [6.5, 1.72], [5, 2.18], [3.7, 2.24], [2.5, 1.7]], lidInk: '#251a1b', fold: [[2.3, 2.1], [3.7, 2.66], [5.2, 2.36]], iris: { at: [3.8, 0.95], r: 1.06, dark: '#3f2414', light: '#85532e' }, hood: 0.34,
  brow: [[1.5, 3.55], [3.1, 4.05], [5, 4.2], [6.8, 3.3], [5, 3.7], [3.1, 3.45], [1.6, 2.95]], browInk: ['#3d3032', '#2a2023', '#54444a'],
  lips: { up: both([[0, -4.55], [0.6, -4.2], [1.4, -4.5], [2.2, -4.98], [1.1, -4.96], [0, -4.98]]), low: both([[0, -4.94], [1.1, -4.92], [2.1, -4.98], [1.3, -5.72], [0, -5.98]]), seam: [[-2.3, -4.95], [-1.1, -4.96], [0, -5.02], [1.1, -4.96], [2.3, -4.95]], inks: ['#b2645f', '#c97c74', '#7a3d3b'] } });
/** Arthur, from the owner's picture: narrow gray-green eyes in the shade of the fringe, a heavy dark lid, low dark brows and a small mouth turned down. The fringe throws its shade over his brow, and it lies cool along the jaw. */
export const arthur = (skin: Tones, rings: Ring[]): Visage => ({ skin, rings,
  once: [[[[-7, 7.5], [7, 7.5], [7, 2.6], [4, 1.6], [1, 2.6], [-1, 2.6], [-4, 1.6], [-7, 2.6]], 'rgba(142,78,62,.36)', 26], [[[-1.1, -0.6], [1.1, -0.6], [1, -2.6], [-1, -2.6]], 'rgba(206,92,70,.26)', 12], [[[0.6, 2], [1.4, 0.6], [1.3, -2], [0.5, -2]], 'rgba(150,86,70,.26)', 10], [[[-1, -5.9], [1, -5.9], [0.7, -6.5], [-0.7, -6.5]], 'rgba(160,96,78,.2)', 12]],
  twice: [[[[6.6, 0.6], [5, -1.8], [3.6, -5], [3.4, -7], [5.6, -4.4]], 'rgba(134,92,92,.3)', 22], [[[2.6, -0.6], [4.8, -0.4], [4.6, -2.2], [2.8, -2.2]], 'rgba(214,104,80,.2)', 20]],
  hi: [[1.5, 0.5], [2.3, 1.2], [3.3, 1.62], [4.3, 1.66], [5.05, 1.35]], lo: [[5.05, 1.35], [4.5, 0.55], [3.5, 0.12], [2.3, 0.14], [1.5, 0.5]], lid: [[1.35, 0.42], [2.3, 1.18], [3.3, 1.6], [4.3, 1.66], [5.35, 1.45], [4.4, 2.12], [3.3, 2.08], [2.2, 1.56]], lidInk: '#2c1d1a', iris: { at: [3.15, 0.9], r: 0.86, dark: '#4c665f', light: '#8ba79a' }, hood: 0.36,
  brow: [[1.15, 1.95], [2.6, 2.85], [4.3, 3.45], [5.9, 3.2], [4.4, 2.95], [2.7, 2.25], [1.3, 1.5]], browInk: ['#5f4128', '#432b1c', '#7f5b37'],
  lips: { up: [[-1.3, -4.8], [0, -4.6], [1.3, -4.8], [0, -4.86]], low: [[-1.2, -4.85], [0, -4.8], [1.2, -4.85], [0.7, -5.25], [-0.7, -5.25]], seam: [[-1.6, -4.98], [-0.7, -4.76], [0, -4.8], [0.7, -4.76], [1.6, -4.98]], inks: ['rgba(188,104,86,.5)', 'rgba(196,116,98,.4)', '#5c3029'] } });
