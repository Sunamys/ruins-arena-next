/** Health as it is shown in a fight: the bars over people's heads, after Deadlock's but level, as the owner asked, and everyone's face in a gold rim. All of it painted, once, with the brushes of the king's book. */
import { rose, strip } from './easel';
import type { Cls } from './sim';

/** Enemies are vermilion, as in Deadlock, and friends green like your own health, as the owner asked (off-white there). What was just lost stays for a moment in a color of its own, yellow on enemies and orange red on friends: Deadlock's own two (#ffe55b and #cc340a). */
export const HUE = { foe: '#cf2f22', friend: '#6f9f3e', lostFoe: '#ffe55b', lostFriend: '#cc340a', /** Health just given. */ gain: '#d2ffa6', back: '#2b1a20', gold: '#d9a035', ward: '#f2b21f', worn: '#c23c1f' };
/** How far the ends of a bar lean. */
const LEAN = -0.32;
const strips: Record<string, HTMLCanvasElement> = {}, paint = (c: string) => strips[c] ??= strip(c, 31 + Object.keys(strips).length * 17, 240, 20);

/** Runs `f` with (x, y) as its origin and what stands upright leaning, as the ends of the bars do. */
export function slant(g: CanvasRenderingContext2D, x: number, y: number, f: () => void) { g.save(); g.transform(1, 0, LEAN, 1, x, y); f(); g.restore(); }
/** One bar from (x, y), inside `slant`: gold leaf with an inked edge, the dark ground, what was lost, what is left, and a mark at every `tick`. */
export function bar(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, now: number, lost: number, c: string, gone = '', tick = 0, from = now) {
  const part = (a: number, b: number, c: string) => { a = Math.max(0, Math.min(1, a)); b = Math.max(0, Math.min(1, b)); if (b - a > 0.004) g.drawImage(paint(c), 240 * a, 0, 240 * (b - a), 20, x + w * a, y, w * (b - a), h); }, e = h > 6 ? 1.6 : 1.1;
  g.fillStyle = 'rgba(38,20,14,.92)'; g.fillRect(x - e - 1.2, y - e - 1.2, w + e * 2 + 2.4, h + e * 2 + 2.4); g.drawImage(paint(HUE.gold), x - e, y - e, w + e * 2, h + e * 2); g.drawImage(paint(HUE.back), x, y, w, h);
  if (gone) part(now, lost, gone); part(0, now, c); if (from < now) part(from, now, HUE.gain);
  if (tick > 0) { g.fillStyle = 'rgba(38,20,14,.6)'; for (let q = tick; q < 0.995; q += tick) g.fillRect(x + w * q - 0.5, y, 1.1, h * 0.55); }
}
/** The jewel at the head of a bar: lit when their ultimate is ready. */
export function jewel(g: CanvasRenderingContext2D, x: number, y: number, r: number, lit: boolean) {
  const put = (r: number, c: string | CanvasGradient) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }; put(r + 2.6, 'rgba(38,20,14,.92)'); put(r + 1.5, HUE.gold); const q = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r); if (lit) { q.addColorStop(0, '#fffbe0'); q.addColorStop(0.5, '#ffd84a'); q.addColorStop(1, '#d98a12'); } else { q.addColorStop(0, '#5b4a58'); q.addColorStop(1, '#22161f'); } put(r, q);
}

/** Whose face: a class, or the Green Knight. */ export type Mug = Cls | 'green';
const raw: Partial<Record<Mug, [HTMLCanvasElement, HTMLCanvasElement]>> = {}, kept: Record<string, HTMLCanvasElement> = {};
/** Takes the two pictures of a class's face, one on each side's color (`View.faces`). */
export const hang = (c: Mug, both: [HTMLCanvasElement, HTMLCanvasElement]) => { raw[c] = both; delete kept[c + 0]; delete kept[c + 1]; };
/** Someone's face in its rim, 0 or 1 as `tint` gives it. */
export function medal(c: Mug, side: 0 | 1) { const f = raw[c]?.[side]; return f ? kept[c + side] ??= rose(f, side) : null; }
/** The same for the page. The name always stands beside it, so it says nothing to a screen reader. */
export function face(c: Mug, side: 0 | 1) { const q = document.createElement('canvas'), m = medal(c, side); q.className = 'face'; q.setAttribute('aria-hidden', 'true'); if (m) { q.width = m.width; q.height = m.height; q.getContext('2d')!.drawImage(m, 0, 0); } return q; }
