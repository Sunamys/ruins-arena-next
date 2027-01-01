/** The signs on the pages and in the sky. They are made up, in the manner of the charakteres of the Greek magical papyri (from about the 2nd century): a few straight strokes that end in little rings, signs nobody could read, which were held to have power of themselves. None of them means anything, and none is a letter or a symbol of a living faith. */
type Pt = [number, number];
const arc = (x: number, y: number, r: number, from: number, to: number): Pt[] => Array.from({ length: 15 }, (_, i) => { const a = from + (to - from) * i / 14; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }), P = Math.PI;
/** Each in a box from -0.5 to 0.5: its strokes, and where the rings sit. */
const SIGNS: { lines: Pt[][]; rings: Pt[] }[] = [
  { lines: [0, 1, 2, 3].map(i => { const a = i * P / 4; return [[Math.cos(a) * 0.36, Math.sin(a) * 0.36], [-Math.cos(a) * 0.36, -Math.sin(a) * 0.36]] as Pt[]; }), rings: [0, 1, 2, 3, 4, 5, 6, 7].map(i => [Math.cos(i * P / 4) * 0.44, Math.sin(i * P / 4) * 0.44]) },
  { lines: [[[-0.28, -0.4], [0.34, -0.4], [-0.34, 0.4], [0.28, 0.4]], [[-0.2, 0], [0.2, 0]]], rings: [[-0.36, -0.4], [0.36, 0.4]] },
  { lines: [[[0, -0.5], [0, 0.42]], [[-0.24, -0.24], [0.24, -0.24]], [[-0.32, 0.08], [0.32, 0.08]]], rings: [[-0.32, -0.24], [0.32, -0.24], [-0.4, 0.08], [0.4, 0.08], [0, 0.48]] },
  { lines: [arc(0.06, 0, 0.4, P * 0.45, P * 1.55)], rings: [[0.14, -0.44], [0.14, 0.44], [0.08, 0]] },
  { lines: [[[-0.2, -0.4], [-0.2, 0.46]], [[0.2, -0.4], [0.2, 0.46]], [[-0.2, -0.16], [0.2, -0.16]], [[-0.2, 0.08], [0.2, 0.08]], [[-0.2, 0.32], [0.2, 0.32]]], rings: [[-0.2, -0.46], [0.2, -0.46]] },
  { lines: [[[-0.28, -0.34], [0.28, -0.34]], [[0.34, -0.28], [0.34, 0.28]], [[0.28, 0.34], [-0.28, 0.34]], [[-0.34, 0.28], [-0.34, -0.28]]], rings: [[-0.34, -0.34], [0.34, -0.34], [0.34, 0.34], [-0.34, 0.34], [0, 0]] },
  { lines: [[[-0.3, 0.36], [-0.3, -0.42], [0.3, 0.42], [0.3, -0.36]]], rings: [[-0.3, 0.44], [0.3, -0.44]] },
  { lines: [[[0, -0.38], [0, 0.5]], arc(0, -0.28, 0.32, 0, P)], rings: [[0, -0.46], [-0.32, -0.34], [0.32, -0.34]] },
  { lines: [[[-0.3, -0.4], [0.3, -0.4], [-0.3, 0.4], [0.3, 0.4], [-0.3, -0.4]]], rings: [[0, 0], [-0.36, -0.44], [0.36, 0.44]] },
  { lines: [arc(0, 0, 0.27, 0, P * 2), [[0, -0.38], [0, 0.38]], [[-0.38, 0], [0.38, 0]]], rings: [[0, -0.46], [0, 0.46], [-0.46, 0], [0.46, 0]] },
  { lines: [[[-0.38, -0.22], [-0.18, 0.24], [0, -0.22], [0.18, 0.24], [0.38, -0.22]]], rings: [[-0.42, -0.3], [0.42, -0.3], [0, -0.3]] },
  { lines: [[[-0.36, -0.42], [0.36, -0.42]], [[0, -0.42], [0, 0.4]], [[-0.3, -0.42], [-0.3, -0.06]], [[0.3, -0.42], [0.3, -0.06]]], rings: [[-0.3, 0.02], [0.3, 0.02], [0, 0.46]] },
  { lines: [arc(0, 0.34, 0.54, P * 1.22, P * 1.78), arc(0, -0.34, 0.54, P * 0.22, P * 0.78)], rings: [[0, 0], [-0.44, 0], [0.44, 0]] },
  { lines: [Array.from({ length: 30 }, (_, i) => { const a = i * 0.36, r = 0.05 + i * 0.0135; return [Math.cos(a) * r, Math.sin(a) * r] as Pt; })], rings: [[-0.28, -0.44]] },
  { lines: [[[-0.32, 0.38], [0, -0.44], [0.32, 0.38]], [[-0.18, 0.06], [0.18, 0.06]]], rings: [[-0.34, 0.46], [0.34, 0.46], [0, 0.28]] },
  { lines: [[[0, -0.5], [0, 0.38]], arc(0, 0.3, 0.32, P, P * 2), [[-0.18, -0.3], [0.18, -0.3]]], rings: [[-0.32, 0.38], [0.32, 0.38], [0, 0.46]] },
];
export const COUNT = SIGNS.length, RING = 0.07;
/** Writes sign `k` at (x, y), `s` high, with a pen `w` wide. */
export function write(g: CanvasRenderingContext2D, k: number, x: number, y: number, s: number, w: number, turn = 0) {
  const o = SIGNS[k % COUNT]!; g.save(); g.translate(x, y); g.rotate(turn); g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; for (const l of o.lines) { g.beginPath(); l.forEach(([a, b], i) => i ? g.lineTo(a * s, b * s) : g.moveTo(a * s, b * s)); g.stroke(); } for (const [a, b] of o.rings) { g.beginPath(); g.arc(a * s, b * s, RING * s, 0, 7); g.stroke(); } g.restore();
}
/** Points along the strokes of sign `k`, about `step` apart, for writing it in light. */
export function dots(k: number, step: number): Pt[] {
  const o = SIGNS[k % COUNT]!, all: Pt[] = []; for (const l of [...o.lines, ...o.rings.map(([x, y]) => arc(x, y, RING, 0, P * 2))]) for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1]!, [c, d] = l[i]!, n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / step)); for (let j = 0; j < n; j++) all.push([a + (c - a) * j / n, b + (d - b) * j / n]); } return all;
}
