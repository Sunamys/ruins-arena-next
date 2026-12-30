import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { INKS, cloth } from './art';
import { hex } from './paint';
import { wet } from './wet';
import { tex, toon } from './world';
/** Lilith's arrow: the one on her string, and the same one in flight, with moonlight behind it. */
/** The shapes of an arrow, from its nock along X: the shaft, its gold point and its three vanes. */
export function shaft(long: number) {
  const wood = new T.CylinderGeometry(0.42, 0.42, long, 6).rotateZ(-Math.PI / 2).translate(long / 2, 0, 0), point = new T.OctahedronGeometry(1.5).scale(2.4, 0.5, 1).translate(long + 1.5, 0, 0);
  const vanes = [0, 2.09, 4.19].map(q => new T.BoxGeometry(5.5, 1.1, 0.24).rotateX(q).translate(5, Math.cos(q) * 0.8, Math.sin(q) * 0.8)); return { wood, point, vanes };
}
/** How long it is on her string. */ export const LONG = 46;
/** The inks of its vanes, and of the steel of her sword. */ export const SILVER = ['#7e8f9c', '#a9bac2', '#cfdadc', '#e9eeeb', '#fdfbf3'].map(hex) as (typeof INKS)['hide'];

/** Moonlight behind it, along -X from 0 to -1: a loaded brush laid down where the arrow went, white inside and moonlight blue at its edges, running dry at the end. */
function wash() {
  const at: number[] = [], dye: number[] = [], ix: number[] = [], c = new T.Color(), M = 18, N = 9;
  for (const [fat, ink, thick] of [[1, '#8fa5e2', 0.62], [0.45, '#ffffff', 0.98]] as const) { const from = at.length / 3; c.set(ink);
    for (let i = 0; i <= M; i++) { const q = i / M, r = fat * Math.min(1, 0.25 + q * 6) * (1 - q) ** 0.7, a = thick * (1 - q) ** 1.3; for (let k = 0; k <= N; k++) { const w = k / N * Math.PI * 2; at.push(-q, Math.cos(w) * r, Math.sin(w) * r); dye.push(c.r, c.g, c.b, a); } }
    for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const a = from + i * (N + 1) + k, b = a + N + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } }
  return sheet(at, dye, ix);
}
/** Two threads that its spinning vanes wind round that: one of silver, one of gold. */
function threads() {
  const at: number[] = [], dye: number[] = [], ix: number[] = [], c = new T.Color(), M = 44;
  for (const [turn, ink] of [[0, '#eef3ff'], [Math.PI, '#edbf55']] as const) { const from = at.length / 3; c.set(ink);
    for (let i = 0; i <= M; i++) { const q = i / M, w = turn + q * Math.PI * 5, r = 0.7 + 0.75 * Math.sin(Math.PI * Math.min(1, q * 1.3 + 0.1)), thin = 0.02 * Math.sin(Math.PI * Math.min(1, q * 1.1 + 0.02)) + 0.002; for (const e of [-1, 1]) { at.push(-q * 0.92 + e * thin, Math.cos(w) * r, Math.sin(w) * r); dye.push(c.r, c.g, c.b, 0.95 * (1 - q) ** 1.2); } }
    for (let i = 0; i < M; i++) { const a = from + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  return sheet(at, dye, ix);
}
function sheet(at: number[], dye: number[], ix: number[]) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('color', new T.Float32BufferAttribute(dye, 4)); g.setIndex(ix); return g; }

let made: { solid: [T.BufferGeometry, T.Material][]; wash: T.BufferGeometry; threads: T.BufferGeometry } | null = null;
export class Arrow {
  g = new T.Group(); private body = new T.Group(); private light: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>; private wound: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
  constructor() {
    if (!made) { const s = shaft(LONG), paint = (t: (typeof INKS)['hide'], sd: number) => toon(tex(cloth(t, sd))); /* Counted from the point, which is where the shot is. */ made = { solid: [[s.wood, paint(INKS.wood, 92)], [s.point, paint(INKS.gold, 44)], [mergeGeometries(s.vanes)!, paint(SILVER, 98)]], wash: wash(), threads: threads() }; for (const [g] of made.solid) g.translate(-LONG - 5, 0, 0); }
    for (const [g, m] of made.solid) { const o = new T.Mesh(g, m); o.castShadow = true; this.body.add(o); }
    const mat = () => wet({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }, 0.3); this.light = new T.Mesh(made.wash, mat()); this.wound = new T.Mesh(made.threads, mat()); this.g.add(this.body, this.light, this.wound);
  }
  /** Lay it with its point at a place, flying along `yaw` and up by `rise`. `gone` is how far it has flown, `k` how big she is drawn, `kind` which arrow it is, and `foe` one that means harm to whoever is looking. */
  fly(x: number, y: number, z: number, yaw: number, rise: number, gone: number, k: number, kind: 'plain' | 'star' | 'venom', foe: boolean) {
    const star = kind === 'star', ill = kind === 'venom', big = k * (star ? 1.2 : 1), fat = star ? 3.4 : 2, long = Math.min(star ? 190 : 130, Math.max(1, gone - 30)); this.g.visible = true; this.g.position.set(x, y, z); this.g.rotation.set(0, -yaw, Math.atan(rise));
    /* A little stouter than on the string, or it would be lost at this speed. */ this.body.scale.set(big, big * 2.3, big * 2.3); this.body.rotation.x = gone * 0.045; const nock = -(LONG - 2) * big;
    this.light.position.x = nock; this.light.scale.set(long, fat, fat); this.wound.position.x = nock; this.wound.scale.set(long, fat, fat); this.wound.rotation.x = gone * 0.045;
    this.light.material.color.set(ill ? '#c9f04e' : foe ? '#ff9468' : '#ffffff'); this.wound.material.color.set(ill ? '#8fd03a' : foe ? '#ff7a4a' : '#ffffff');
  }
}
