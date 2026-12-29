import * as T from 'three';
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
import { FACE, HAIR, PARTS, SHAPES } from './bust';
import { CLOTH, SEWN, PIECES, SWORD } from './robes';
import { GLOVE, PAINT } from './lady';
import { HANDS, PAINT as ORACLE, STAFF } from './oracle';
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
let cuts: Uint8Array | null = null; const sewn = new Map<string, T.BufferGeometry>();
/** What holds each point of a piece, by where it is (`spot`): how far his arm does, and how far it is loose cloth. */
export const spot = (x: number, y: number, z: number) => `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;
export function held(k: string) { const g = piece(k).attributes.position!, [at, len] = PIECES[k + 'W']!, w = new Int16Array(cuts!.buffer, cuts!.byteOffset + at, len), out = new Map<string, readonly [number, number]>(); for (let i = 0; i < g.count; i++) out.set(spot(g.getX(i), g.getY(i), g.getZ(i)), [w[i * 2]! / 30000, w[i * 2 + 1]! / 30000]); return out; }
/** One piece of his clothes, or Excalibur (`tools/king`), where it is on him as he stands straight. Limbs are kept for his left side; `right` turns them over. */
export function piece(k: string, right = false): T.BufferGeometry {
  const old = sewn.get(k + right); if (old) return old; cuts ??= unzlibSync(Uint8Array.from(atob(SEWN), c => c.charCodeAt(0))); const of = (n: string) => { const [at, len, kind] = PIECES[n]!, b = cuts!; return kind === '<u2' ? new Uint16Array(b.buffer, b.byteOffset + at, len) : new Int16Array(b.buffer, b.byteOffset + at, len); }, g = new T.BufferGeometry(), at = Float32Array.from(of(k + 'V'), v => v / 300), ix = Uint16Array.from(of(k + 'F'));
  if (right) { for (let i = 2; i < at.length; i += 3) at[i]! *= -1; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]!; ix[i] = ix[i + 1]!; ix[i + 1] = a; } } g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('uv', new T.BufferAttribute(Float32Array.from(of(k + 'U'), v => v / 30000), 2)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeVertexNormals();
  /* Where the paint has a seam the cloth has none. */ const n = g.attributes.normal!, sum = new Map<string, T.Vector3>(), key = (i: number) => `${Math.round(at[i * 3]! * 50)},${Math.round(at[i * 3 + 1]! * 50)},${Math.round(at[i * 3 + 2]! * 50)}`; for (let i = 0; i < n.count; i++) { const v = new T.Vector3().fromBufferAttribute(n, i), s = sum.get(key(i)); if (s) s.add(v); else sum.set(key(i), v); } for (let i = 0; i < n.count; i++) { const v = sum.get(key(i))!.clone().normalize(); if (v.lengthSq() > 0.5) n.setXYZ(i, v.x, v.y, v.z); }
  sewn.set(k + right, g); return g;
}
type Picture = 'face' | 'hair' | 'cloth' | 'sword' | 'lady' | 'glove' | 'oracle' | 'hands' | 'staff'; const pictures = {} as Record<Picture, HTMLCanvasElement>;
/** Opens the paintings. Wait for it before the first fighter is built. */
export const unroll = () => Promise.all(([['face', FACE], ['hair', HAIR], ['cloth', CLOTH], ['sword', SWORD], ['lady', PAINT], ['glove', GLOVE], ['oracle', ORACLE], ['hands', HANDS], ['staff', STAFF]] as const).map(async ([k, src]) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d')!.drawImage(i, 0, 0); pictures[k] = c; })).then(() => {});
/** One of the paintings, for a material. Everyone who wears it shares it on the graphics card. */
const hung = new Map<Picture, T.Texture>(); export const picture = (k: Picture) => { let t = hung.get(k); if (!t) hung.set(k, t = tex(pictures[k])); return t; };
