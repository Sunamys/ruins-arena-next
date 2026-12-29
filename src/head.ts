import * as T from 'three';
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
import { FACE, HAIR, PARTS, SHAPES } from './bust';
import { tex } from './world';
/** Arthur's head, made in Blender from the owner's picture (`tools/bust`): his face, neck, hair, crown and its stones. */
type Part = 'face' | 'neck' | 'hair' | 'crown' | 'gem'; let bytes: Uint8Array | null = null; const shapes = new Map<string, T.BufferGeometry>();
const read = (k: string) => { bytes ??= unzlibSync(Uint8Array.from(atob(SHAPES), c => c.charCodeAt(0))); const [at, n, kind] = PARTS[k]!; return kind === '<u2' ? new Uint16Array(bytes.buffer, bytes.byteOffset + at, n) : new Int16Array(bytes.buffer, bytes.byteOffset + at, n); };
/** One part of him. Hair also carries how loose each lock is (`wisp`, see `breeze.ts`). */
export function part(k: Part): T.BufferGeometry {
  const old = shapes.get(k); if (old) return old; const g = new T.BufferGeometry(), at = Float32Array.from(read(k + 'V'), v => v / 1500);
  g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('uv', new T.BufferAttribute(k === 'gem' ? new Float32Array(at.length / 3 * 2) : Float32Array.from(read(k + 'U'), v => v / 8000), 2)); if (k === 'hair') g.setAttribute('wisp', new T.BufferAttribute(Float32Array.from(read('hairW'), v => v / 8000), 2));
  g.setIndex(new T.BufferAttribute(Uint16Array.from(read(k + 'F')), 1)); g.computeVertexNormals(); shapes.set(k, g); return g;
}
const pictures = {} as Record<'face' | 'hair', HTMLCanvasElement>;
/** Opens the two paintings. Wait for it before the first fighter is built. */
export const unroll = () => Promise.all(([['face', FACE], ['hair', HAIR]] as const).map(async ([k, src]) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d')!.drawImage(i, 0, 0); pictures[k] = c; })).then(() => {});
export const picture = (k: 'face' | 'hair') => tex(pictures[k]);
