import type { Action } from './keys';
import type { Cls } from './sim';
import { icon, tool, type Tool } from './icons';
/** The controls on the glass, for phones and tablets alone. Whatever is worked with a mouse, a laptop with a touchscreen too, never sees any of it. */
const asks = (q: string) => matchMedia(q).matches;
export const touch = navigator.maxTouchPoints > 0 && asks('(pointer: coarse)') && (asks('(hover: none)') || /Android|iPhone|iPad|iPod/.test(navigator.userAgent));
/** The left thumb: right and forward, each from -1 to 1. */
export const thumb = { x: 0, y: 0 };
type Doing = Action | 'pause';
interface Hand { down(a: Action): void; up(a: Action): void; /** The view is dragged by so many pixels. */ turn(x: number, y: number): void; pause(): void; /** Any finger at all. */ any(): void }
let hand: Hand, box: HTMLElement, base: HTMLElement, knob: HTMLElement;
/** Every finger that is down: what it holds, and where it was last. */
const fingers = new Map<number, { a: Doing | 'walk' | null; el: HTMLElement | null; x: number; y: number; x0: number; y0: number }>();
const REACH = 52;

/** Lifts every finger, as when the menu opens. */
export function release() { for (const id of [...fingers.keys()]) lift(id); }
function lift(id: number) { const f = fingers.get(id); if (!f) return; fingers.delete(id); f.el?.classList.remove('on'); if (f.a === 'walk') { thumb.x = thumb.y = 0; base.classList.remove('on'); base.style.left = base.style.top = knob.style.translate = ''; } else if (f.a && f.a !== 'pause') hand.up(f.a); }
export function mount(into: HTMLElement, h: Hand) {
  hand = h; document.body.classList.add('touch'); box = document.createElement('div'); box.id = 'touch'; base = document.createElement('div'); base.id = 'stick'; knob = document.createElement('i'); base.append(knob); box.append(base); into.prepend(box);
  box.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return; e.preventDefault(); hand.any(); const el = (e.target as Element).closest<HTMLElement>('[data-a]'), a = (el?.dataset.a ?? null) as Doing | null, left = !el && e.clientX < innerWidth * 0.42 && ![...fingers.values()].some(f => f.a === 'walk');
    fingers.set(e.pointerId, { a: left ? 'walk' : a, el, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); try { box.setPointerCapture(e.pointerId); } catch { /* already lifted */ }
    if (left) { base.classList.add('on'); base.style.left = `${e.clientX}px`; base.style.top = `${e.clientY}px`; } if (!el) return; el.classList.add('on'); if (a === 'pause') { hand.pause(); return; } hand.down(a as Action);
  });
  box.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; if (f.a !== 'walk') { hand.turn(dx, dy); return; }
    let x = f.x - f.x0, y = f.y - f.y0; const d = Math.hypot(x, y); /* Beyond its reach the stick comes along, so that turning back answers at once. */ if (d > REACH) { const k = 1 - REACH / d; f.x0 += x * k; f.y0 += y * k; x -= x * k; y -= y * k; base.style.left = `${f.x0}px`; base.style.top = `${f.y0}px`; }
    knob.style.translate = `${x}px ${y}px`; const l = Math.min(1, d / REACH), v = l < 0.18 ? 0 : Math.min(1, (l - 0.18) / 0.6) / (d > REACH ? REACH : d); thumb.x = x * v; thumb.y = -y * v;
  });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) box.addEventListener(k, e => lift(e.pointerId));
  /* Safari would still zoom and select under a long press. */ box.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault());
}
const NAMES: Partial<Record<Doing, string>> = { fire: 'Shoot', melee: 'Melee', jump: 'Jump', crouch: 'Crouch', reload: 'Reload', pause: 'Menu', scores: 'Scores', info: 'Read abilities' };
/** The buttons of a class: its abilities, block and dash come from the page, which keeps their cooldowns, and the rest are painted here. Arthur does all with his sword. */
export function lay(cls: Cls, keys: [Action, HTMLElement][]) {
  release(); box.querySelectorAll('[data-a]').forEach(e => e.remove()); const make = (a: Doing, art: HTMLCanvasElement) => { const b = document.createElement('div'); b.setAttribute('role', 'button'); b.setAttribute('aria-label', NAMES[a] ?? a); b.append(art); return [a, b] as [Doing, HTMLElement]; }, plain = (a: Tool & Doing) => make(a, tool(a));
  for (const [a, el] of [...keys, make('fire', icon(cls, 'shot')), ...(cls === 'orc' ? [] : cls === 'elf' ? [plain('melee')] : [plain('melee'), plain('reload')]), plain('jump'), plain('crouch'), plain('pause'), plain('scores'), plain('info')] as [Doing, HTMLElement][]) { el.dataset.a = a; box.append(el); }
}
/** How to play, in words for fingers. */
export const LESSONS: [string, string[]][] = [
  ['Move', ['Your left thumb walks, anywhere on that side.', 'Drag on the right to look around. You can drag from a button too, and aim while you shoot.', 'Tap jump again in the air for a second jump, and hold it at the top of a wall to climb on.', 'Crouch during a dash to slide.']],
  ['Fight', ['The big button shoots. Aim for the head.', 'Arthur does it all with his sword.', 'Tap melee for a quick blow, or hold it for a heavy one.', 'In the air it is a special attack.']],
  ['Block', ['Hold the shield to block. Friends inside are safe too.', 'It is open at the back, and breaks when the gold bar runs out.']],
  ['Abilities', ['The top row is your abilities. The last is your ultimate, which charges as you fight.', 'Hold the book in the corner to read yours.']],
];
