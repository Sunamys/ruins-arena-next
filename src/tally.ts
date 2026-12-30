/** The numbers over people in a fight, written the way a king's book would: in the book's own hand, in red ink, yellow gold leaf for headshots and green for healing, as the owner asked, with a dark line round them, and pressed on like a seal. Each kind says at a glance what happened. */
export type Tally = /** A shot. */ 'shot' | /** To the head: yellow, the only damage that is not red, with a crown on it. */ 'crown' | /** A blow, in the red ink of old manuscripts. */ 'blow' | /** A charged one: a sword lies under it. */ 'great' | /** Health given: always green, as the owner asked, under a halo. */ 'heal';
interface Look { size: number; ink: [string, string, string]; line: string; edge: string }
const LOOK: Record<Tally, Look> = {
  shot: { size: 25, ink: ['#f58a60', '#d23420', '#8a1610'], line: '#2c0c0a', edge: '#f7dc98' }, crown: { size: 36, ink: ['#fffde0', '#ffe03a', '#e0a010'], line: '#3f2606', edge: '#fff8e0' },
  blow: { size: 32, ink: ['#f07a52', '#c9301c', '#7d140f'], line: '#2c0c0a', edge: '#f7dc98' }, great: { size: 43, ink: ['#ff8c5a', '#d2301a', '#7a100d'], line: '#2c0c0a', edge: '#ffdf8c' },
  heal: { size: 25, ink: ['#d9f7c4', '#5fc26b', '#22804a'], line: '#0f4427', edge: '#f6ffe9' } };
const X = 3, kept = new Map<string, HTMLCanvasElement>();
let hand = '';

/** A number painted once and kept: `X` times as large as it is shown, so it stays sharp. */
function paint(kind: Tally, s: string) {
  const id = kind + s, was = kept.get(id); if (was) return was; if (kept.size > 160) kept.delete(kept.keys().next().value!);
  hand ||= getComputedStyle(document.documentElement).getPropertyValue('--hand') || 'serif'; const { size, ink, line, edge } = LOOK[kind], z = size * X, font = `${z}px ${hand}`, c = document.createElement('canvas'), g = c.getContext('2d')!; g.font = font; const w = g.measureText(s).width, pad = z * 0.5; c.width = Math.ceil(w + pad * 2); c.height = Math.ceil(z * 2.2);
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const x = c.width / 2, y = z * 1.42, shape = (f: () => void, wide: number) => { g.lineWidth = z * wide; f(); };
  const crown = () => { const r = z * 0.36, b = y - z * 0.84; g.beginPath(); g.moveTo(x - r, b); g.lineTo(x - r * 1.14, b - r * 0.74); g.lineTo(x - r * 0.5, b - r * 0.36); g.lineTo(x, b - r * 1.02); g.lineTo(x + r * 0.5, b - r * 0.36); g.lineTo(x + r * 1.14, b - r * 0.74); g.lineTo(x + r, b); g.quadraticCurveTo(x, b + r * 0.2, x - r, b); g.closePath(); };
  const sword = () => { const l = Math.max(w * 0.72, z * 0.95), b = y + z * 0.3, h = z * 0.055; g.beginPath(); g.moveTo(x - l * 0.62, b - h); g.lineTo(x + l * 0.6, b - h * 0.9); g.lineTo(x + l * 0.78, b); g.lineTo(x + l * 0.6, b + h * 0.9); g.lineTo(x - l * 0.62, b + h); g.closePath(); g.rect(x - l * 0.67, b - z * 0.15, z * 0.075, z * 0.3); g.rect(x - l * 0.86, b - h * 0.7, l * 0.2, h * 1.4); g.moveTo(x - l * 0.84, b); g.arc(x - l * 0.88, b, z * 0.07, 0, 7); };
  const halo = () => { g.beginPath(); g.ellipse(x, y - z * 0.98, z * 0.36, z * 0.11, 0, 0, 7); };
  const extra = kind === 'crown' ? crown : kind === 'great' ? sword : null, all = (stroke: boolean) => { if (stroke) g.strokeText(s, x, y); else g.fillText(s, x, y); if (extra) { extra(); if (stroke) g.stroke(); else g.fill(); } };
  // A thin rim of bare vellum so it reads on any ground, the dark line, then the leaf.
  g.globalAlpha = 0.55; g.strokeStyle = edge; shape(() => all(true), 0.24); g.globalAlpha = 1; g.strokeStyle = line; shape(() => all(true), 0.15); const leaf = g.createLinearGradient(0, y - z * 0.8, 0, y + z * 0.08); leaf.addColorStop(0, ink[0]); leaf.addColorStop(0.45, ink[1]); leaf.addColorStop(1, ink[2]); g.fillStyle = leaf; all(false); if (extra) { const m = g.createLinearGradient(0, y - z * 1.25, 0, y + z * 0.4); m.addColorStop(0, '#fff6c8'); m.addColorStop(kind === 'crown' ? 0.3 : 0.9, '#f0bb45'); m.addColorStop(1, '#a8650f'); g.fillStyle = m; extra(); g.fill(); }
  if (kind === 'heal') { halo(); g.strokeStyle = line; g.lineWidth = z * 0.15; g.stroke(); g.strokeStyle = '#ffd970'; g.lineWidth = z * 0.075; g.stroke(); }
  if (kind === 'crown') { g.fillStyle = '#b3261a'; g.beginPath(); g.arc(x, y - z * 0.93, z * 0.05, 0, 7); g.fill(); }
  // Paint pools and thins, and the leaf is worn in places.
  g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 26; i++) { g.globalAlpha = 0.1 + Math.random() * 0.12; g.fillStyle = i % 2 ? ink[2] : '#fffbe6'; g.beginPath(); g.ellipse(x + (Math.random() - 0.5) * w, y - Math.random() * z * 0.75, z * (0.04 + Math.random() * 0.12), z * (0.03 + Math.random() * 0.06), Math.random() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; kept.set(id, c); return c;
}
/** Draws one with its middle at x, y. `t` is seconds since it appeared: it lands large, like a seal pressed down, and settles. */
export function tally(g: CanvasRenderingContext2D, kind: Tally, s: string, x: number, y: number, t: number) {
  const c = paint(kind, s), big = kind === 'great' || kind === 'crown', k = 1 + (big ? 0.75 : 0.4) * Math.max(0, 1 - t / 0.11) ** 2, w = c.width / X * k, h = c.height / X * k; g.drawImage(c, x - w / 2, y - h * 0.5, w, h);
}
