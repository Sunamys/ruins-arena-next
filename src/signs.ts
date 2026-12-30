import * as T from 'three';
import { wet } from './wet';
/** Small signs out of the Bible, there for whoever notices them and never explained in the game: the owner's wish, after the way Neon Genesis Evangelion uses such symbols. They stay faint. */
function sheet(at: number[], dye: number[], ix: number[]) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('color', new T.Float32BufferAttribute(dye, 4)); g.setIndex(ix); return g; }

/** Seven stars in her right hand while Lilith looses Starfall ("in his right hand he held seven stars", Revelation 1:16). Each is a small painted star of eight points, four of them long. */
function star() {
  const at = [0, 0, 0], dye = [1.7, 1.75, 1.9, 1], ix: number[] = [], N = 16, c = new T.Color('#8fa5f0');
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, r = i % 4 === 0 ? 1 : i % 2 ? 0.27 : 0.5; at.push(Math.cos(a) * r, Math.sin(a) * r, 0); dye.push(c.r, c.g, c.b, i % 2 ? 1 : 0.8); ix.push(0, 1 + i, 1 + (i + 1) % N); }
  return sheet(at, dye, ix);
}
export class Seven {
  readonly g = new T.Group(); private on = 0; private t = 0;
  constructor() { const shape = star(), ink = wet({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false }, 0.2); for (let i = 0; i < 7; i++) { const o = new T.Mesh(shape, ink); o.renderOrder = 4; this.g.add(o); } this.g.visible = false; }
  /** `held` while she calls them and looses, `flare` as each arrow leaves (1 to 0), `big` how large she is drawn. */
  draw(hand: T.Vector3, eye: T.Camera, held: boolean, flare: number, big: number, dt: number) {
    this.on = Math.max(0, Math.min(1, this.on + (held ? dt / 0.25 : -dt / 0.35))); this.g.visible = this.on > 0; if (!this.on) return; this.t += dt; this.g.position.copy(hand).addScaledVector(eye.getWorldDirection(new T.Vector3()), -9); this.g.quaternion.copy(eye.quaternion); const open = 1 - (1 - this.on) ** 3;
    this.g.children.forEach((o, i) => { const a = i / 7 * Math.PI * 2 + this.t * 1.1, r = (11 + 2 * flare) * big * open; o.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); o.rotation.z = Math.sin(this.t * 2 + i * 2.4) * 0.2; o.scale.setScalar(big * open * (4.4 + 0.4 * Math.sin(this.t * 7 + i * 1.9) + 1.4 * flare)); });
  }
}

/** The veil of Dark Night tears "from the top to the bottom", as the one in the temple did when the sky went dark (Mark 15:33 and 38). A ragged slit with a thin cold light on its lips, hung on the veil, whose own units it is in. */
const ROWS = 26, HIGH = 104, LOW = 3;
export class Tear {
  readonly m: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>; private jag = Array.from({ length: ROWS + 1 }, (_, i) => Math.sin(i * 1.9) * 0.5 + Math.sin(i * 0.4 + 1) * 1.8 + (i % 2 ? 1 : -1) * 0.35);
  constructor() {
    const dye: number[] = [], ix: number[] = []; for (let i = 0; i <= ROWS; i++) { for (const [r, g, b, a] of [[0.3, 0.24, 0.55, 0], [0.82, 0.76, 1, 0.9], [0.03, 0.02, 0.08, 0.85], [0.82, 0.76, 1, 0.9], [0.3, 0.24, 0.55, 0]] as const) dye.push(r, g, b, a); if (i) for (let k = 0; k < 4; k++) { const q = i * 5 + k; ix.push(q - 5, q, q - 4, q - 4, q, q + 1); } }
    this.m = new T.Mesh(sheet(new Array((ROWS + 1) * 15).fill(0), dye, ix), wet({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false }, 0.4)); this.m.frustumCulled = false; this.m.position.z = 0.6; this.m.renderOrder = 1;
  }
  /** `down` is how far it has torn (0 to 1), `a` how strong it is drawn. */
  draw(down: number, a: number) {
    const p = this.m.geometry.attributes.position as T.BufferAttribute; this.m.visible = down > 0; this.m.material.opacity = a; for (let i = 0; i <= ROWS; i++) { const q = i / ROWS, w = 4.6 * Math.sqrt(Math.max(0, down - q)) * (0.35 + 0.65 * Math.min(1, q * 6)), y = HIGH + (LOW - HIGH) * Math.min(q, down), x = this.jag[i]!, lip = w > 0 ? 0.6 : 0; [-w - lip * 2, -w - lip * 0.2, 0, w + lip * 0.2, w + lip * 2].forEach((d, k) => p.setXYZ(i * 5 + k, x + d, y, 0)); } p.needsUpdate = true;
  }
}
