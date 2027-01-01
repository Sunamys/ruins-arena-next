// A page of the book that turns between scenes, painted a sliver at a time on one canvas, so that it bends like vellum.
import { gilded } from './easel';
import { margin } from './margins';
const LAY = 0.42, TURN = 1.05, SLIVER = 3;
const ease = (q: number) => { const x = Math.max(0, Math.min(1, q)); return x * x * (3 - 2 * x); };
let busy = false, front: HTMLCanvasElement | null = null, back: HTMLCanvasElement | null = null, made = '';
/** Paints both sides of the page at the size of the window: vellum in its gold border, and on the front a big capital and the words. */
function paint(w: number, h: number, words: string) {
  const key = `${w} ${h} ${words}`; if (key === made) return; made = key;
  const side = (say: string) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!, p = gilded.page!, cut = 81, b = Math.max(30, Math.min(54, h * 0.075)), e = p.width - cut * 2, k = p.height - cut * 2; g.fillStyle = '#e9dcb8'; g.fillRect(0, 0, w, h); g.drawImage(gilded.vellum!, 0, 0, w, h);
    const nx = Math.max(1, Math.round((w - 2 * b) / (e * b / cut))), ny = Math.max(1, Math.round((h - 2 * b) / (k * b / cut))), sx = (w - 2 * b) / nx, sy = (h - 2 * b) / ny;
    for (let i = 0; i < nx; i++) { g.drawImage(p, cut, 0, e, cut, b + i * sx, 0, sx + 0.5, b); g.drawImage(p, cut, p.height - cut, e, cut, b + i * sx, h - b, sx + 0.5, b); } for (let i = 0; i < ny; i++) { g.drawImage(p, 0, cut, cut, k, 0, b + i * sy, b, sy + 0.5); g.drawImage(p, p.width - cut, cut, cut, k, w - b, b + i * sy, b, sy + 0.5); }
    for (const x of [0, 1]) for (const y of [0, 1]) g.drawImage(p, x * (p.width - cut), y * (p.height - cut), cut, cut, x * (w - b), y * (h - b), b, b);
    if (say) {
      const n = Math.min(h * 0.23, w * 0.15), q = b + n * 0.22; { g.globalAlpha = 0.9; g.drawImage(margin('dove'), w - q - n, q, n, n); g.drawImage(margin('serpent'), q, h / 2 - n / 2, n, n); g.drawImage(margin('bush'), w - q - n, h - q - n, n, n); g.globalAlpha = 1; }
      const hand = getComputedStyle(document.documentElement).getPropertyValue('--hand') || 'serif'; let s = Math.min(92, w * 0.06); g.font = `${s}px ${hand}`; g.textBaseline = 'middle'; const rest = say.slice(1);
      /* Long words get smaller, so that the big capital never covers the serpent. */ const room = w - 2 * (q + n) - 12, full = s * 1.91 + g.measureText(rest).width; if (full > room) { s *= room / full; g.font = `${s}px ${hand}`; }
      const box = s * 1.75, all = box + s * 0.16 + g.measureText(rest).width, x = (w - all) / 2, y = h / 2;
      g.drawImage(gilded.capital!, x, y - box / 2, box, box); g.textAlign = 'center'; g.shadowColor = '#3a2208'; g.shadowBlur = 3; g.fillStyle = '#fbdc78'; g.fillText(say[0]!, x + box / 2, y + s * 0.04); g.shadowBlur = 0; g.textAlign = 'left'; g.fillStyle = '#a32a1c'; g.fillText(rest, x + box + s * 0.16, y + s * 0.04);
    }
    return c;
  };
  front = side(words); back = side('');
}
/** How round the roll is, in widths. */ const ROLL = 0.1;
/** Draws the page. It lies flat as far as `fold` (0 to 1 across) and rolls over from there; `lift` raises its outer edge a little, and `off` is how far it still is to the right, in widths. */
function pose(c: HTMLCanvasElement, words: string, fold: number, lift: number, off: number) {
  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } paint(w, h, words);
  const g = c.getContext('2d')!, far = w * 1.9, n = Math.ceil(w / SLIVER), d = w / n; g.clearRect(0, 0, w, h); g.fillStyle = `rgba(42,22,8,${0.42 * Math.max(0, Math.min(1, fold + 0.2)) * (1 - Math.min(1, off))})`; g.fillRect(0, 0, w, h);
  // Whatever is nearer the outer edge is also nearer to us, so painting from the hinge outward puts the fold on top.
  let x = 0, z = 0, shaded = false; const at = (k: number) => w / 2 + (x + off * w - w / 2) * k;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, a = Math.max(0, Math.min(Math.PI, (u - fold) / ROLL)) || lift * u, k0 = far / (far - Math.min(z, far * 0.8)), p = Math.round(at(k0)); x += Math.cos(a) * d; z += Math.sin(a) * d; const k1 = far / (far - Math.min(z, far * 0.8)), q = Math.round(at(k1)); if (p === q) continue;
    const l = Math.min(p, q), r = Math.max(p, q), tall = h * (k0 + k1) / 2, y = h * 0.45 * (1 - (k0 + k1) / 2), under = q < p; if (under && !shaded) { // The loose edge throws its shadow on the page beneath it.
      shaded = true; const s = 1 - fold - Math.PI * ROLL, edge = s > 0 ? (fold - s) * w : (fold + ROLL * Math.sin((1 - fold) / ROLL)) * w, e = edge, deep = 0.32 * Math.min(1, (1 - fold - ROLL * Math.PI / 2) / 0.12), wide = w * 0.12, f = g.createLinearGradient(e - wide, 0, e, 0); f.addColorStop(0, 'rgba(42,22,8,0)'); f.addColorStop(1, `rgba(42,22,8,${deep})`); g.fillStyle = f; g.fillRect(e - wide, 0, Math.max(0, Math.min(l, w) - e + wide), h);
    }
    if (r < 0 || l > w) continue; g.drawImage(under ? back! : front!, i * d, 0, d, h, l, y, r - l, tall); const dim = 0.5 * Math.max(0, Math.sin(a)) ** 1.3 + (under ? 0.08 : 0); if (dim > 0.004) { g.fillStyle = `rgba(58,32,8,${dim})`; g.fillRect(l, y, r - l, tall); }
  }
}
/** Lays a page over the picture with `words` on it, does `f` behind it, and turns the page away. `heard` is called as it turns. */
export function turnPage(box: HTMLCanvasElement, words: string, f: () => void, heard: () => void) {
  if (busy) { f(); return; } busy = true; const draw = (fold: number, lift: number, off: number) => pose(box, words, fold, lift, off), done = () => { box.classList.remove('on'); busy = false; };
  // A picture that stalls for a moment must not skip the turn, so no step counts for more than a twelfth of a second.
  const run = (time: number, each: (q: number) => void, then: () => void) => { let t = 0, was = performance.now(); const step = (now: number) => { t += Math.max(0, Math.min(1 / 12, (now - was) / 1000)); was = now; each(Math.min(1, t / time)); if (t < time) requestAnimationFrame(step); else then(); }; requestAnimationFrame(step); };
  draw(2, 0.9, 1.1); box.classList.add('on');
  run(LAY, q => { const e = (1 - q) ** 3; draw(2, 0.9 * e, 1.1 * e); }, () => requestAnimationFrame(() => {
    try { f(); } catch (e) { done(); throw e; }
    requestAnimationFrame(() => requestAnimationFrame(() => { heard(); run(TURN, q => draw(1 - 1.17 * ease(q), 0, 0), done); }));
  }));
}
