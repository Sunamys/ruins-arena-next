import * as T from 'three';
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
import type { Hold } from './world';
/** Opens what the `pack.py` of `tools/lilith`, `tools/magdalene` and `tools/arthur` packed: shapes, and the bones that hold each point of them. `fine` are the pieces kept in finer measure. */
export function parcel(sewn: string, cut: Record<string, [at: number, n: number]>, names: string[], fine: string[]) {
  let bytes: Uint8Array | null = null; const shapes = new Map<string, T.BufferGeometry>();
  const take = (k: string, wide: number) => { bytes ??= unzlibSync(Uint8Array.from(atob(sewn), c => c.charCodeAt(0))); const [at, n] = cut[k]!; return { b: bytes, at, n, wide }; };
  /** Whole numbers kept as low and high bytes, and as steps from one to the next. */
  const steps = (k: string, wide: number, by: number) => { const { b, at, n } = take(k, wide), out = new Float32Array(n * wide); for (let i = 0; i < wide; i++) { let v = 0; for (let j = 0, p = at + i * 2 * n; j < n; j++) { const z = b[p + j]! | b[p + n + j]! << 8; v += z & 1 ? -(z + 1) / 2 : z / 2; out[j * wide + i] = v / by; } } return out; };
  const corners = (k: string) => { const { b, at, n } = take(k, 1), out = new Uint16Array(n); let high = 0; for (let j = 0; j < n; j++) { const d = b[at + j]! | b[at + n + j]! << 8; out[j] = high - d; if (!d) high++; } return out; };
  return {
    /** One piece, where it is as its wearer stands straight. `v` is which set of points, where a piece has two (Lilith's hands: V open, S closed). `left` turns it over. */
    piece(k: string, v = 'V', left = false): T.BufferGeometry {
      const name = k + v + left, old = shapes.get(name); if (old) return old; const g = new T.BufferGeometry(), at = steps(k + v, 3, fine.includes(k) ? 1500 : 250), ix = corners(k + 'F'); if (left) { for (let i = 2; i < at.length; i += 3) at[i]! *= -1; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]!; ix[i] = ix[i + 1]!; ix[i + 1] = a; } }
      g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('uv', new T.BufferAttribute(steps(k + 'U', 2, 32000), 2)); if (cut[k + 'B'] && cut[k + 'S']) g.setAttribute('wisp', new T.BufferAttribute(steps(k + 'S', 2, 250), 2)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeVertexNormals();
      /* Where the paint has a seam she has none. */ const n = g.attributes.normal!, sum = new Map<string, T.Vector3>(), key = (i: number) => `${Math.round(at[i * 3]! * 100)},${Math.round(at[i * 3 + 1]! * 100)},${Math.round(at[i * 3 + 2]! * 100)}`; for (let i = 0; i < n.count; i++) { const q = new T.Vector3().fromBufferAttribute(n, i), s = sum.get(key(i)); if (s) s.add(q); else sum.set(key(i), q); } for (let i = 0; i < n.count; i++) { const q = sum.get(key(i))!.clone().normalize(); if (q.lengthSq() > 0.5) n.setXYZ(i, q.x, q.y, q.z); }
      shapes.set(name, g); return g;
    },
    /** The bones that hold each point of the body, or of piece `k`, up to four, as Blender worked them out. */
    holds(of: Record<string, T.Bone>, k = 'body') { const B = take(k + 'B', 1), W = take(k + 'W', 1), n = B.n; return (i: number): Hold => { const h: Hold = []; for (let j = 0; j < 4; j++) { const w = W.b[W.at + j * n + i]!; if (w) h.push([of[names[B.b[B.at + j * n + i]!]!]!, w / 255]); } return h; }; },
  };
}
