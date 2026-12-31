import * as T from 'three';
import { OPEN } from './sim.ts';
/** The air over the map: a light breeze that now and then picks up just enough to be heard. Everything that hangs or grows takes it from here: hair, cloaks, grass and the sound of it. Only maps under the open sky have any (`OPEN` in `sim.ts`). It is for looks only and changes no rules. */
export const AIR = { /** How strongly Final Dawn's wind is heard from where the player stands. */ near: 0, /** Where it blows and how fast, over the ground. */ x: 0, y: 0, /** 0 for still air, about 0.3 for the usual breeze, 1 for the strongest gust. */ force: 0 };
/** Winds that blow in toward one place from all round, on top of the breeze: Final Dawn's (`dawn.ts`). `k` is how hard, 1 at most. */
export const DRAWS: { x: number; y: number; k: number }[] = [], /** How far off such a wind is felt. */ REACH = 440;
/** The air at one place, as whoever stands there feels it. */
export const HERE = { x: 0, y: 0, force: 0 };
export function feel(x: number, y: number) { HERE.x = AIR.x; HERE.y = AIR.y; HERE.force = AIR.force; for (const w of DRAWS) { const dx = w.x - x, dy = w.y - y, d = Math.hypot(dx, dy) || 1, k = w.k * soft((REACH - d) / (REACH - 60)) * soft(d / 45); HERE.x += dx / d * k * 260; HERE.y += dy / d * k * 260; HERE.force = Math.max(HERE.force, k); } }
const EVERY = 23, chance = (n: number) => { const q = Math.sin(n * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q); }, soft = (q: number) => { const k = Math.max(0, Math.min(1, q)); return k * k * (3 - 2 * k); };
/** How hard it blows at a time, in seconds. A gust comes about every 23 seconds, swells in two and dies away in four. */
export function breeze(t: number): number {
  let gust = 0; for (const k of [Math.floor(t / EVERY) - 1, Math.floor(t / EVERY)]) { const at = k * EVERY + 3 + 12 * chance(k), long = 1.5 + 3 * chance(k + 0.5), q = t - at; gust = Math.max(gust, (0.55 + 0.45 * chance(k + 0.25)) * soft(q / 2.2) * soft((2.2 + long + 4 - q) / 4)); }
  return 0.26 + 0.07 * Math.sin(t * 0.61) + 0.05 * Math.sin(t * 1.37 + 1) + 0.62 * gust * (0.9 + 0.1 * Math.sin(t * 2.3));
}
/** Called once a frame. */
export function blow(t: number) { AIR.force = OPEN ? breeze(t) : 0; const way = 0.7 + 0.35 * Math.sin(t * 0.043) + 0.12 * Math.sin(t * 0.31); AIR.x = Math.cos(way) * AIR.force * 130; AIR.y = Math.sin(way) * AIR.force * 130; }

/** What moves loose hair: how far its tips are blown aside, and a clock that runs faster in a stronger wind. `at` is the middle of the head, and `rim` how high the crown sits. */
export interface Loose { blown: { value: T.Vector4 }; /** The same, a moment later: tips trail behind roots, and some locks behind others. */ late: { value: T.Vector3 }; /** How much each lock quivers by itself. */ stir: { value: number }; at: { value: T.Vector3 }; rim: { value: number } }
export const loose = (): Loose => ({ blown: { value: new T.Vector4() }, late: { value: new T.Vector3() }, stir: { value: 0 }, at: { value: new T.Vector3() }, rim: { value: 1e3 } });
/** Lets hair hang free from under a crown. Each lock carries how loose it is, from nothing where the crown presses it down to 1 at the tip (`wisp`), and a number of its own, so that no two move alike. It gives way outward, lies against the head when blown toward it, and never comes up through the crown. */
export function hangs(m: T.Material, l: Loose) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m); m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.blown = l.blown; s.uniforms.late = l.late; s.uniforms.stir = l.stir; s.uniforms.headAt = l.at; s.uniforms.rim = l.rim; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 wisp; uniform vec4 blown; uniform vec3 late, headAt; uniform float rim, stir;').replace('#include <begin_vertex>', `#include <begin_vertex>
    if (wisp.x > 0.0) { float own = wisp.y * 6.283, f = blown.w; vec3 d = mix(blown.xyz, late, clamp(0.65 * wisp.x + 0.7 * fract(wisp.y * 7.0) - 0.2, 0.0, 1.0)); d *= 0.75 + 0.5 * wisp.y; d += stir * vec3(sin(f + own), 0.5 * sin(f * 1.7 + own * 3.0), cos(f * 1.23 + own * 2.0)); d *= wisp.x;
      vec3 off = position - headAt; off.y *= 0.4; off = normalize(off); float into = dot(d, off); if (into < 0.0) d -= off * into * 0.9; bool under = position.y < rim; transformed += d; if (under) transformed.y = min(transformed.y, max(position.y, rim - 0.3)); }`); }; const k = key() + 'hangs'; m.customProgramCacheKey = () => k;
}
