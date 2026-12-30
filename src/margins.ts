// Small pictures in the margins of the page that turns between scenes, as in the painted Bibles of the Middle Ages: the serpent in the tree, the dove with its olive twig, the bush that burns and is not consumed. Nothing in the game speaks of them.
import { css, ellipse, hex, mix, path, reseed, rnd, settle, sheet, smooth, wash, type Pt, type RGB } from './paint';
type G = CanvasRenderingContext2D;
const INK = hex('#38241c'), GOLD = ['#8a5a14', '#d39c30', '#f6d469'].map(hex) as [RGB, RGB, RGB], LEAF = hex('#5c8a4a'), RED = hex('#bb3322'), BLUE = hex('#3a62a8'), WOOD = hex('#7a5234'), IVORY = hex('#fffaf0');
const N = 100;
/** A thing with a soft wash inside and a pen line round it. */
const body = (g: G, p: Pt[], c: RGB, a = 0.9, w = 0.8) => { wash(g, p, c, a, 8, 0.04); g.strokeStyle = css(INK, 0.75); g.lineWidth = w; g.stroke(path(p)); };
/** A band along a line, `w` wide at each point of it (0 to 1). */
const band = (at: (t: number) => Pt, w: (t: number) => number, n = 70): Pt[] => { const l: Pt[] = [], r: Pt[] = []; for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = at(t), [u, v] = at(t + 0.004), d = Math.hypot(u - x, v - y) || 1, k = w(t) / d; l.push([x - (v - y) * k, y + (u - x) * k]); r.unshift([x + (v - y) * k, y - (u - x) * k]); } return [...l, ...r]; };
const leaf = (g: G, x: number, y: number, a: number, l: number, c: RGB) => { const q = (u: number, v: number): Pt => [x + (Math.cos(a) * u - Math.sin(a) * v) * l, y + (Math.sin(a) * u + Math.cos(a) * v) * l]; body(g, smooth([q(0, 0), q(0.4, 0.24), q(1, 0), q(0.4, -0.24)], 4), c, 0.88, 0.5); };
/** A disc of gold leaf with a pen line and a few pricked dots, which each picture stands on. */
const ground = (g: G) => { wash(g, ellipse(50, 50, 45, 45, 22), GOLD[2], 0.55, 9, 0.05); g.lineWidth = 1.5; g.strokeStyle = css(GOLD[1], 0.95); g.beginPath(); g.arc(50, 50, 46, 0, 7); g.stroke(); g.lineWidth = 0.5; g.strokeStyle = css(INK, 0.6); for (const r of [44.6, 47.4]) { g.beginPath(); g.arc(50, 50, r, 0, 7); g.stroke(); } g.fillStyle = css(GOLD[0], 0.55); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832; g.beginPath(); g.arc(50 + Math.cos(a) * 41, 50 + Math.sin(a) * 41, 0.55, 0, 7); g.fill(); } };
const hill = (g: G) => body(g, smooth([[16, 79], [34, 73], [50, 75], [68, 72], [84, 79], [68, 91], [50, 94], [32, 91]], 6), mix(LEAF, GOLD[2], 0.25), 0.85, 0.6);
const DRAW: Record<'serpent' | 'dove' | 'bush', (g: G) => void> = {
  serpent(g) {
    ground(g); hill(g); body(g, smooth([[45, 80], [47, 60], [46, 42], [50, 36], [54, 42], [53, 60], [56, 80]], 6), WOOD); for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, r = 6 + rnd() * 18; leaf(g, 50 + Math.cos(a) * r, 28 + Math.sin(a) * r * 0.62, a + rnd() - 0.5, 9, mix(LEAF, i % 3 ? GOLD[2] : INK, 0.22)); } for (const [x, y] of [[35, 32], [62, 21], [47, 17], [58, 36]] as const) body(g, ellipse(x, y, 3.4, 3.4, 12), RED, 0.95, 0.6);
    // It goes round the trunk: first the parts behind, then the trunk again, then those in front.
    const at = (t: number): Pt => t < 0.82 ? [50 + Math.sin(t * 19) * (12 - 2 * t), 79 - t * 42] : [50 + Math.sin(0.82 * 19) * 10.4 + (t - 0.82) * 92, 44.6 - Math.sin((t - 0.82) / 0.18 * 2.4) * 5], w = (t: number) => 0.5 + 2.1 * Math.min(1, t * 4) - (t > 0.9 ? (t - 0.9) * 6 : 0), skin = mix(BLUE, LEAF, 0.45);
    const p = band(at, w, 160); body(g, p, skin, 0.96, 0.7); g.save(); g.clip(path(smooth([[46.6, 80], [47.6, 60], [47, 44], [53, 44], [52.4, 60], [54.4, 80]], 6))); for (let k = 0; k < 3; k++) { const t = (k * 2 + 1) * Math.PI / 19; const y = 79 - t * 42; wash(g, [[45, y - 4.4], [56, y - 4.4], [56, y + 4.4], [45, y + 4.4]], WOOD, 0.97, 8, 0.02); } g.restore();
    g.fillStyle = css(GOLD[2], 0.9); for (let i = 6; i < 40; i++) { const t = i / 42, c = Math.cos(t * 19); if (t < 0.82 && c < 0 && Math.abs(Math.sin(t * 19)) < 0.45) continue; const [x, y] = at(t); g.beginPath(); g.arc(x, y, 0.75, 0, 7); g.fill(); }
    const [hx, hy] = at(1); body(g, smooth([[hx - 3, hy - 2.6], [hx + 3, hy - 2.8], [hx + 8, hy + 0.4], [hx + 3, hy + 2.8], [hx - 3, hy + 2.2]], 5), skin, 0.97, 0.7); g.fillStyle = css(INK); g.beginPath(); g.arc(hx + 2.6, hy - 0.7, 0.8, 0, 7); g.fill(); g.strokeStyle = css(RED); g.lineWidth = 0.7; g.beginPath(); g.moveTo(hx + 8, hy + 0.4); g.lineTo(hx + 11, hy + 1); g.lineTo(hx + 13, hy); g.moveTo(hx + 11, hy + 1); g.lineTo(hx + 13, hy + 2.4); g.stroke();
  },
  dove(g) {
    ground(g); g.save(); g.beginPath(); g.arc(50, 50, 43, 0, 7); g.clip(); for (let k = 0; k < 4; k++) { const y = 76 + k * 6; wash(g, [...Array.from({ length: 15 }, (_, i) => [2 + i * 7, y + Math.sin(i * 1.7 + k * 2) * 1.6] as Pt), [102, 102], [0, 102]], k % 2 ? mix(BLUE, IVORY, 0.35) : BLUE, 0.6, 6, 0.02); } g.restore();
    const wing = (far: boolean) => { for (let i = 6; i >= 0; i--) { const a = (far ? -1.95 : -2.35) + i * 0.17, l = (far ? 25 : 31) - i * 1.7; leaf(g, 50 + i * 1.1, 49 - (far ? 2 : 0), a, l, far ? mix(IVORY, BLUE, 0.3) : i % 2 ? IVORY : mix(IVORY, BLUE, 0.14)); } };
    wing(true); for (let i = -2; i <= 2; i++) leaf(g, 36, 57, Math.PI - 0.25 + i * 0.15, 18, i % 2 ? IVORY : mix(IVORY, BLUE, 0.16)); body(g, smooth([[33, 57], [42, 49], [56, 46], [64, 40], [70, 39], [73, 43], [70, 48], [62, 57], [50, 63], [40, 62]], 7), IVORY, 0.97, 0.75); wing(false);
    body(g, [[72.6, 41.6], [78, 43.6], [72.4, 45]], GOLD[1], 0.95, 0.5); g.fillStyle = css(INK); g.beginPath(); g.arc(69.4, 42.4, 0.85, 0, 7); g.fill(); g.strokeStyle = css(mix(LEAF, INK, 0.35)); g.lineWidth = 0.9; g.beginPath(); g.moveTo(74, 45); g.quadraticCurveTo(80, 44, 85, 52); g.stroke(); for (const [x, y, a] of [[78, 45, -0.7], [80, 46.4, 1.5], [82.6, 48.6, -0.2], [83.6, 50, 2.1], [85, 52, 1]] as const) leaf(g, x, y, a, 7, LEAF);
  },
  bush(g) {
    ground(g); hill(g); const flame = (x: number, y: number, h: number, w: number, c: RGB, lean: number) => wash(g, smooth([[x, y], [x + w, y - h * 0.3], [x + w * 0.5 + lean, y - h * 0.66], [x + lean * 1.6, y - h], [x - w * 0.55 + lean, y - h * 0.6], [x - w, y - h * 0.28]], 6), c, 0.86, 8, 0.05);
    for (let i = 0; i < 7; i++) flame(50 + (i - 3) * 8, 72 - Math.abs(i - 3), 52 - Math.abs(i - 3) * 8 + rnd() * 6, 8, RED, (rnd() - 0.5) * 6); for (let i = 0; i < 6; i++) flame(50 + (i - 2.5) * 8, 71, 38 - Math.abs(i - 2.5) * 6 + rnd() * 6, 6, hex('#ea8a2c'), (rnd() - 0.5) * 5);
    g.strokeStyle = css(WOOD); g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.24, l = 34 - Math.abs(i - 4) * 2.6, x = 50 + Math.cos(a) * l, y = 77 + Math.sin(a) * l; g.lineWidth = 1.7; g.beginPath(); g.moveTo(50, 78); g.quadraticCurveTo(50 + (i - 4) * 1.2, 77 - l * 0.5, x, y); g.stroke(); for (let k = 0; k < 4; k++) { const t = 0.45 + k * 0.18; leaf(g, 50 + (x - 50) * t, 77 + (y - 77) * t, a + (k % 2 ? 0.8 : -0.8), 7.5, mix(LEAF, INK, k % 2 ? 0 : 0.15)); } }
    for (let i = 0; i < 5; i++) flame(50 + (i - 2) * 11, 74, 19 + rnd() * 9, 3.4, GOLD[2], (rnd() - 0.5) * 4);
  },
};
const made: Partial<Record<keyof typeof DRAW, HTMLCanvasElement>> = {};
/** One of them, painted when it is first wanted. */
export function margin(k: keyof typeof DRAW) { return made[k] ??= (() => { const s = sheet(N, N, 0, 0, 3.4); reseed({ serpent: 703, dove: 811, bush: 304 }[k]); DRAW[k](s.g); settle(s, 0.3); return s.c; })(); }
