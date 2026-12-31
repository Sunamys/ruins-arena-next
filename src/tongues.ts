import * as T from 'three';
import type { Motes } from './motes';
import { wet } from './wet';

const of = (l: [number, number, number][]) => l.map(c => new T.Color(...c));
/** Tongues of Fire, Mary's 1, as one sees it (the owner's choice, 31 December 2026). In Acts 2:3 tongues as of fire part and come to rest on each of those gathered. One flame grows in her raised hand, parts, and a small one flies to every friend near her and rests over their head. It is parted into as many tongues as hits it still sets alight, and with every such hit one of them goes out. White burns inside gold in it, as in all her light. */
export const FIRE: T.Color[] = of([[1, 0.88, 0.5], [1, 0.62, 0.16], [0.95, 0.34, 0.08], [0.7, 0.1, 0.05]]), BLOODY: T.Color[] = of([[1, 0.6, 0.42], [0.95, 0.28, 0.14], [0.74, 0.08, 0.1], [0.42, 0.03, 0.12]]);
const MOST = 5, ROWS = 13, /** Across a tongue, from its edge to its edge, and the paint there: the core white, then gold, then a red rim. */ ACROSS = [-1, -0.62, -0.26, 0.26, 0.62, 1], RIM = [0.84, 0.17, 0.05], MID = [1, 0.56, 0.1], CORE = [1, 0.95, 0.72];
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i]! - v) * k);
/** How far to the side each of `n` tongues leans, and how tall it is. */
const lay = (i: number, n: number): [number, number] => { const s = n < 2 ? 0 : i / (n - 1) * 2 - 1; return [s * (n > 3 ? 0.62 : n > 2 ? 0.5 : 0.3), 1 - 0.34 * s * s + (n === 2 ? 0.16 * i : 0)]; };

export class Tongue {
  readonly m: T.Mesh; private at: T.BufferAttribute; private ink: T.MeshBasicMaterial; private time = Math.random() * 20; private lean: number[] = Array(MOST).fill(0); private tall: number[] = Array(MOST).fill(0);
  constructor() {
    const col: number[] = [], ix: number[] = [], C = ACROSS.length; for (let i = 0; i < MOST; i++) for (let r = 0; r < ROWS; r++) for (const c of ACROSS) { const t = r / (ROWS - 1), e = Math.abs(c), hot = 1 - ease((t - 0.12) / 0.42); col.push(...(e > 0.9 ? RIM : e > 0.5 ? mix(RIM, MID, 0.9 - 0.5 * t) : mix(MID, CORE, hot)), e > 0.9 ? 0.75 : 1); }
    for (let i = 0; i < MOST; i++) for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < C - 1; c++) { const a = (i * ROWS + r) * C + c; ix.push(a, a + 1, a + C, a + 1, a + C + 1, a + C); }
    const g = new T.BufferGeometry(); g.setAttribute('position', this.at = new T.Float32BufferAttribute(new Float32Array(MOST * ROWS * C * 3), 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 4)); g.setIndex(ix); this.m = new T.Mesh(g, this.ink = wet({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false }, 0.35)); this.m.frustumCulled = false; this.m.renderOrder = 5; this.m.visible = false;
  }
  /** Out at once, so that the next one grows afresh. */ out() { this.m.visible = false; this.tall.fill(0); }
  /** `at` is its root, `n` how many tongues it has, `size` how tall it is, `eye` where it is seen from, and `swept` how it leans as it flies or as whoever carries it runs. */
  draw(at: T.Vector3, n: number, size: number, a: number, eye: T.Vector3, foe: boolean, dt: number, swept: T.Vector3 | null = null) {
    this.time += dt; this.m.visible = true; this.m.position.copy(at); this.m.rotation.y = Math.atan2(eye.x - at.x, eye.z - at.z); this.m.scale.setScalar(size); this.ink.opacity = a; this.ink.color.set(foe ? '#ff7a70' : '#ffffff'); const side = swept ? swept.x * Math.cos(this.m.rotation.y) - swept.z * Math.sin(this.m.rotation.y) : 0, up = swept ? swept.y : 0, k = 1 - Math.exp(-9 * dt); let v = 0;
    for (let i = 0; i < MOST; i++) {
      const on = i < n, [lean, tall] = on ? lay(i, n) : [this.lean[i]!, 0]; this.lean[i]! += (lean - this.lean[i]!) * k; this.tall[i]! += (tall - this.tall[i]!) * k; const h = this.tall[i]! * (1 + 0.1 * Math.sin(this.time * 7.3 + i * 2.1) + 0.05 * Math.sin(this.time * 17 + i)), w = 0.2 * Math.sqrt(Math.min(1, this.tall[i]! * 1.3)) * (n > 3 ? 0.85 : 1);
      for (let r = 0; r < ROWS; r++) { const t = r / (ROWS - 1), wide = this.tall[i]! < 0.03 ? 0 : w * 1.75 * Math.sqrt(t + 0.012) * (1 - t) ** 0.85, bend = Math.sin(this.time * 8.5 - t * 4.6 + i * 1.9) * 0.085 * t * t * 1.6, x = this.lean[i]! * (t ** 0.8) * 0.72 + bend + side * t * t, y = t * h * (1 - 0.35 * Math.abs(this.lean[i]!) * t) - up * t * t; for (const c of ACROSS) this.at.setXYZ(v++, x + c * wide, y, 0.012 * i); }
    } this.at.needsUpdate = true;
  }
}
/** A few embers off a flame: `n` of them, `s` how lively. */
export function embers(motes: Motes, at: T.Vector3, n: number, s: number, foe: boolean) { const c = foe ? BLOODY : FIRE; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (0.3 + Math.random()) * s; motes.add(i % 3 ? 'leaf' : 'flick', at.x, at.y + Math.random() * 6, at.z, { v: [Math.cos(a) * v, 16 + Math.random() * s, Math.sin(a) * v], drag: 2, fall: -14, sway: 6, size: 1.3 + Math.random() * 1.7, life: 0.4 + Math.random() * 0.5, ink: c[Math.floor(Math.random() * 3)]! }); } }
