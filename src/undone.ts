import * as T from 'three';
import { flake, type Motes } from './motes';
import type { Bones } from './body';
import type { Unit } from './sim';

/** Whoever Final Dawn kills is undone by it, as the owner asked (30 December 2026): at the touch of the ring black races up them from the feet to the head, as black as the ultimate is before it breaks; then all of them turns white, and comes apart from the feet up into the same white flakes that fly off the ring. What they hold goes with them. It began as people turning to liquid at the end of the film The End of Evangelion, and keeps its stillness: they stop where they are. It is for looks only. */
export const UNDONE = { /** Seconds in which the black reaches their head. */ black: 0.2, /** When they turn white, and how fast. */ white: 0.3, turn: 0.09, /** When they begin to come apart, and how long it takes. */ apart: 0.45, last: 0.75 };
const any = Math.random, UP = new T.Vector3(0, 1, 0), /** The top of a crown, in the figure's own measure. */ TOP = 135;

/** Shared by everything one person wears: how far the black has come, how white they are, how much of them is gone (all 0 to 1), which way is up for them and where their feet are. */
export interface Undoing { black: T.IUniform<number>; white: T.IUniform<number>; gone: T.IUniform<number>; sky: T.IUniform<T.Vector3>; feet: T.IUniform<number> }
export const undoing = (): Undoing => ({ black: { value: 0 }, white: { value: 0 }, gone: { value: 0 }, sky: { value: UP.clone() }, feet: { value: 0 } });
const HEAD = 'uniform float black, white, gone; varying vec3 vBody; varying float vHigh;\nfloat uHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n/* When this shard of them comes off, 0 to 1: the feet first, and no two neighbors together. */ float uWhen(vec3 p, float h) { p += 1.6 * sin(p.yzx * 0.37) + 0.9 * sin(p.zxy * 0.83); return clamp(h, 0.0, 1.0) * 0.6 + 0.4 * uHash(floor(p / vec3(4.6, 6.4, 4.6))); }';
/** Lets a paint be undone. It is part of the paint from the start, so that nothing has to be made ready in the middle of the climax. `line` is for the ink round them. */
export function undoes(m: T.Material, u: Undoing, line = false) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m); m.onBeforeCompile = (s, r) => { was.call(m, s, r); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float gone, feet; uniform vec3 sky; varying vec3 vBody; varying float vHigh;`).replace('#include <skinning_vertex>', `#include <skinning_vertex>
      vBody = transformed; vHigh = (dot(transformed, sky) - feet) / ${TOP.toFixed(1)}; if (gone > 0.0) { /* What is about to go lifts off. */ float loose = smoothstep(-0.3, 0.45, gone * 1.1 - clamp(vHigh, 0.0, 1.0) * 0.6); transformed += normalize(objectNormal) * 3.5 * loose + sky * 7.0 * loose * loose; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <opaque_fragment>', `
      if (black > 0.0) { float left = 1.0; if (gone > 0.0) { left = uWhen(vBody, vHigh) - gone * 1.02; if (left < 0.0) discard; }
        float ragged = vHigh + 0.045 * sin(vBody.x * 0.5 + vBody.y * 0.21) + 0.035 * sin(vBody.z * 0.7 - vBody.y * 0.33), front = black * 1.35 - 0.12, on = 1.0 - smoothstep(front - 0.03, front, ragged), edge = on * smoothstep(front - 0.13, front - 0.02, ragged) * (1.0 - step(0.999, black));
        ${line ? `outgoingLight = mix(outgoingLight, vec3(0.004, 0.003, 0.012), on); outgoingLight = mix(outgoingLight, vec3(0.95, 0.8, 0.5), white);` : `float face = abs(dot(normalize(normal), normalize(vViewPosition)));
        /* Black, burning only where it climbs and faintly along the outline. */ outgoingLight = mix(outgoingLight, vec3(0.004, 0.003, 0.012) + vec3(0.5, 0.3, 0.1) * pow(1.0 - face, 4.0), on); outgoingLight += vec3(1.5, 1.05, 0.5) * edge;
        /* Then white, with a breath of gold in its hollows, so that they are still a person. */ outgoingLight = mix(outgoingLight, mix(vec3(1.0, 0.8, 0.45), vec3(1.25, 1.22, 1.12), smoothstep(0.05, 0.55, face)), white);
        outgoingLight = mix(outgoingLight, vec3(1.35, 1.0, 0.5), step(0.001, gone) * (1.0 - smoothstep(0.0, 0.07, left)) * 0.7);`} }
      #include <opaque_fragment>`); }; const k = key() + (line ? 'undoneline' : 'undone'); m.customProgramCacheKey = () => k;
}

export interface Lost { t: number; calm: boolean; light: boolean; owed: number; at: { p: T.Vector3; h: number }[]; hid: T.Object3D[]; shade: T.Object3D[] }
/** What of a figure is needed here. */ interface Body { fig: { root: T.Group; bones: Bones; mats: T.MeshToonMaterial[]; undo: Undoing }; hurt: number; lost?: Lost }
/** The light has just touched them. */
export function undo(p: Body, u: Unit, calm: boolean) {
  if (p.lost) whole(p); const { root, bones: b, undo, mats } = p.fig, q: Lost = p.lost = { t: 0, calm, light: false, owed: 0, at: [], hid: [], shade: [] }; root.visible = true; root.updateMatrixWorld(true);
  for (const o of root.children) if (!(o instanceof T.SkinnedMesh) && !(o instanceof T.Bone) && o.visible) { o.visible = false; q.hid.push(o); }
  for (const m of mats) if (m.opacity !== 1) { m.opacity = 1; m.transparent = false; m.needsUpdate = true; }
  const k = root.scale.y || 1; undo.sky.value.copy(UP).applyQuaternion(root.quaternion.clone().invert()); undo.feet.value = (u.z - root.position.y) / k;
  /* Where flakes can come off: all along the limbs, the body, the cloak and the weapon. */ const at = (o: T.Object3D) => o.getWorldPosition(new T.Vector3()), along = (a: T.Vector3, c: T.Vector3, n: number) => { for (let i = 0; i < n; i++) { const w = a.clone().lerp(c, (i + 0.5) / n); q.at.push({ p: w, h: (w.y - u.z) / k / TOP }); } };
  for (const i of [0, 1] as const) { along(at(b.foot[i]), at(b.shin[i]), 4); along(at(b.shin[i]), at(b.thigh[i]), 4); along(at(b.hand[i]), at(b.fore[i]), 2); along(at(b.fore[i]), at(b.upper[i]), 2); } along(at(b.pelvis), at(b.chest), 5); along(at(b.chest), at(b.head).add(new T.Vector3(0, 9 * k, 0)), 5); for (let i = 0; i < b.cape.length; i += 6) along(at(b.cape[i]!), at(b.cape[i]!), 1);
  const held = u.cls === 'orc' ? b.axe : b.gun, far = (s: number) => held.localToWorld(u.cls === 'human' ? new T.Vector3(s, 0, 0) : u.cls === 'orc' ? new T.Vector3(Math.sin(0.36) * s, Math.cos(0.36) * s, 0) : new T.Vector3(0, s, 0)); along(far(u.cls === 'orc' ? 0 : -36), far(u.cls === 'orc' ? 62 : 36), 5);
}
/** One picture further. False when they are whole again. */
export function stepUndone(p: Body, u: Unit, dt: number, motes: Motes, eye: T.Vector3, light: () => void): boolean {
  const q = p.lost!, { root, undo, mats } = p.fig; q.t += dt; /* A friend's machine may hear of it a moment before it sees them fall. */ if (u.out || u.alive && q.t > 0.3) { whole(p); return false; }
  const gone = Math.max(0, (q.t - UNDONE.apart) / UNDONE.last); if (gone >= 1) { root.visible = false; return true; } root.visible = true; p.hurt = 0; for (const m of mats) m.emissiveIntensity = 0;
  undo.black.value = Math.min(1, Math.max(0.001, q.t / UNDONE.black)); undo.white.value = Math.min(1, Math.max(0, (q.t - UNDONE.white) / UNDONE.turn)); undo.gone.value = gone;
  if (gone > 0) { if (!q.light) { q.light = true; light(); } if (gone > 0.4 && !q.shade.length) for (const o of root.children) if (o instanceof T.SkinnedMesh && o.castShadow) { o.castShadow = false; q.shade.push(o); }
    /* Flakes fly off just where the white is coming apart. */ const now = q.at.filter(o => Math.abs(gone * 1.1 - 0.2 - Math.min(1, Math.max(0, o.h)) * 0.6) < 0.2); /* Marks near the eye are drawn small, so that none covers the view (`motes.ts`). One's own are always near, so they are made larger to match. */ const f = Math.min(1, Math.max(0, (eye.distanceTo(root.position) - 15) / 215)), near = Math.min(3.2, 1 / Math.max(0.01, f * f * (3 - 2 * f))); q.owed += dt * (q.calm ? 90 : 430) * (1 - gone * 0.4); for (; q.owed > 1; q.owed--) { const o = now[Math.floor(any() * now.length)]; if (!o) continue; const a = any() * 6.283, x = Math.cos(a), y = Math.sin(a), r = any() * 7; flake(motes, o.p.x + x * r, o.p.y + (any() - 0.5) * 9, o.p.z + y * r, x, y, 0.35 + any() * 0.45, (0.75 + any() * 0.6) * near); } }
  return true;
}
/** They are back, or gone for good: everything as it was. */
export function whole(p: Body) { const q = p.lost; if (!q) return; for (const o of q.hid) o.visible = true; for (const o of q.shade) o.castShadow = true; const u = p.fig.undo; u.black.value = u.white.value = u.gone.value = 0; p.lost = undefined; }
