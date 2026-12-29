import * as T from 'three';
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
import { FACE, HAIR, PARTS, SHAPES } from './bust';
import { tex } from './world';
/** Arthur's head as it was sculpted (`tools/bust`), in place of the one built from rings. A test: only with `?head` in the address, until the owner has chosen. */
export const SCULPTED = typeof location !== 'undefined' && /[?&]head\b/.test(location.search);
let bytes: Uint8Array | null = null; const shapes = new Map<string, T.BufferGeometry>();
const read = (k: string) => { bytes ??= unzlibSync(Uint8Array.from(atob(SHAPES), c => c.charCodeAt(0))); const [at, n, kind] = PARTS[k]!; return kind === '<u2' ? new Uint16Array(bytes.buffer, bytes.byteOffset + at, n) : new Int16Array(bytes.buffer, bytes.byteOffset + at, n); };
/** One part of him: `face`, `hair`, `crown` or `gem`. The face's painting is laid on straight from the front, except behind the cheeks. */
export function part(k: 'face' | 'hair' | 'crown' | 'gem'): T.BufferGeometry {
  const old = shapes.get(k); if (old) return old; const g = new T.BufferGeometry(), at = Float32Array.from(read(k + 'V'), v => v / 2000), n = at.length / 3, uv = new Float32Array(n * 2);
  const shade = k === 'face' ? read('faceS') : null; if (k === 'hair') Float32Array.from(read('hairU'), v => v / 4000).forEach((v, i) => { uv[i] = v; }); else for (let i = 0; i < n; i++) { const [x, y, z] = [at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!]; if (k === 'face') { uv[i * 2] = ((x < 1 ? Math.sign(z) * Math.max(Math.abs(z), 6.3) : z) + 8.6) / 17.2; uv[i * 2 + 1] = (y + 10.6) / 21.2; /* The hollows of the ear, from skin to a deep red-brown, are a strip at the foot of the picture. */ if (shade![i]! > 8) { uv[i * 2] = 0.02 + 0.96 * shade![i]! / 255; uv[i * 2 + 1] = 0.006; } } else { uv[i * 2] = Math.atan2(z, x) * 0.4; uv[i * 2 + 1] = y / 24; } }
  g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(Uint16Array.from(read(k + 'F')), 1)); g.computeVertexNormals(); shapes.set(k, g); return g;
}
const pictures = {} as Record<'face' | 'hair', HTMLCanvasElement>;
/** Opens the two paintings. Wait for it before the first fighter is built. */
export const unroll = () => !SCULPTED ? Promise.resolve() : Promise.all(([['face', FACE], ['hair', HAIR]] as const).map(async ([k, src]) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d')!.drawImage(i, 0, 0); pictures[k] = c; })).then(() => {});
export const picture = (k: 'face' | 'hair') => tex(pictures[k]);
