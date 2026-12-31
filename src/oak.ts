import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
import { CRACK, clipOf, crackOf, frameOf, FOE } from './green.ts';
import type { Unit } from './sim.ts';
import { toon, washes } from './world';
import { wet } from './wet';
/** The Green Knight to look at: his model out of `oakman.ts` in the game's light and paint, moved by the clips made for him in Blender (`tools/tower/green`). The rules say which clip and how far it is (`green.ts`); this only blends from one into the next. */
const SCALE = 9.5 * 12.192 / 1.9, bytes = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
interface Play { a: T.AnimationAction; t: number; w: number; hip: T.KeyframeTrack | null }
export class Oak {
  readonly root = new T.Group(); ready = false; /** Where his head is, for the picture of his face. */ skull: T.Object3D | null = null;
  private mix!: T.AnimationMixer; private clips = new Map<string, Play>(); private on: Play | null = null; private act = ''; private idle = 0; private parts: Record<string, T.Object3D[]> = {}; private flare = { value: 0 }; private rift: T.Mesh; private riftAt = 0; private hips: T.Object3D | null = null;
  constructor() {
    this.root.scale.setScalar(SCALE); this.root.visible = false; void this.load();
    /* The crack along the ground: a jagged seam of old green light with torn edges, laid out once and shown as far as it has run. */
    const at: number[] = [], ink: number[] = [], ix: number[] = [], N = 40, far = CRACK.far + 60, a = new T.Color('#1d2a17'), b = new T.Color('#c9f28a'); let k = 0; for (let i = 0; i <= N; i++) { const x = 60 + (far - 60) * i / N, y = Math.sin(i * 2.4) * 7 + Math.sin(i * 5.1) * 5, w = (11 + 7 * Math.abs(Math.sin(i * 1.9))) * (i === N ? 0 : 1); for (const [o, c] of [[-w, a], [-w * 0.3, b], [w * 0.3, b], [w, a]] as const) { at.push(x, 0, y + o); ink.push(c.r, c.g, c.b); } if (i) for (let j = 0; j < 3; j++) ix.push(k - 4 + j, k - 3 + j, k + j, k - 3 + j, k + 1 + j, k + j); k += 4; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('color', new T.Float32BufferAttribute(ink, 3)); g.setIndex(ix); this.rift = new T.Mesh(g, wet({ vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false })); this.rift.frustumCulled = false; this.rift.visible = false;
  }
  get seam() { return this.rift; }
  private async load() {
    const { OAKMAN, OAKSHINE } = await import('./oakman.ts'), g = await new GLTFLoader().parseAsync(unzlibSync(bytes(OAKMAN)).buffer as ArrayBuffer, ''), shine: Record<string, T.Texture> = {}; for (const [k, v] of Object.entries(OAKSHINE)) { const m = await new T.TextureLoader().loadAsync('data:image/webp;base64,' + v); m.flipY = false; shine[k] = m; }
    g.scene.traverse(o => { if (/Hips$/.test(o.name)) this.hips = o; if (/Head$/.test(o.name)) this.skull = o; if (!(o instanceof T.SkinnedMesh)) return; const was = o.material as T.MeshStandardMaterial, m = toon(was.map, { side: T.DoubleSide }), s0 = shine[was.name]; o.frustumCulled = false; o.castShadow = true; m.gradientMap = washes(); let n: T.Object3D = o; while (n.parent && !['axe', 'head', 'knight', 'stump', 'trophy', 'under'].includes(n.name)) n = n.parent; (this.parts[n.name] ??= []).push(o);
      m.onBeforeCompile = s => { s.uniforms.flare = this.flare; if (s0) s.uniforms.shine = { value: s0 }; s.fragmentShader = `uniform float flare;${s0 ? 'uniform sampler2D shine;' : ''}\n` + s.fragmentShader.replace('#include <opaque_fragment>', (s0 ? `{ vec3 k = texture2D(shine, vMapUv).rgb, eye = normalize(vViewPosition);
        #if NUM_DIR_LIGHTS > 0
        float lies = max(dot(normal, normalize(directionalLights[0].direction + eye)), 0.0); outgoingLight = outgoingLight * (1.0 + 0.18 * k.r) + vec3(1.0, 0.95, 0.83) * k.r * (0.8 * pow(lies, 34.0) + 0.2 * pow(lies, 6.0)) + vec3(0.55, 0.85, 0.62) * k.r * 0.34 * pow(1.0 - max(dot(normal, eye), 0.0), 3.0);
        #endif
        outgoingLight = mix(outgoingLight, diffuseColor.rgb * 2.4, k.g); }` : '') + `
        outgoingLight += vec3(1.0, 0.93, 0.7) * flare * 0.35;
        #include <opaque_fragment>
        gl_FragColor.a = 0.5;`); }; m.customProgramCacheKey = () => 'oak' + !!s0; o.material = m; });
    this.mix = new T.AnimationMixer(g.scene); for (const c of g.animations) { const a = this.mix.clipAction(c); a.play(); a.paused = true; a.setEffectiveWeight(0); this.clips.set(c.name, { a, t: 0, w: 0, hip: null }); } this.root.add(g.scene); this.ready = true;
  }
  hurt() { this.flare.value = 1; }
  /** Begins again, in a new match. */ fresh() { this.act = ''; this.idle = 0; for (const c of this.clips.values()) c.w = 0; this.on = null; }
  /** `late` is how much of a step the picture is behind the rules, and `still` that the match is not running (a scene of the staging), in which he goes on breathing. */
  draw(u: Unit, x: number, y: number, dt: number, late: number, still: boolean) {
    this.root.visible = this.ready; const f = u.foe!; if (!this.ready) return; const name = clipOf(f), c = this.clips.get(name)!; if (still) this.idle += dt; if (this.act !== f.act) { /* One idle runs on into the next. */ if (this.act && !(this.act === 'wake' && f.act === 'stand')) this.idle = 0; if (this.on === c) { /* The same clip from somewhere else: nothing to blend. */ } this.act = f.act; }
    const quick = name === 'behead' || name === 'stagger' ? 0.12 : name === 'back' ? 0.1 : 0.2; if (!this.on) c.w = 1; this.on = c; c.t = frameOf(f, Math.max(0, f.t - late) + this.idle) / FOE.fps; c.w = Math.min(1, c.w + dt / quick); let sum = 0; for (const q of this.clips.values()) if (q !== c) { q.w = Math.min(q.w, 1 - c.w); if (q.w < 0.001) q.w = 0; sum += q.w; }
    for (const q of this.clips.values()) { q.a.enabled = q === c || q.w > 0; q.a.setEffectiveWeight(q === c ? 1 - sum : q.w); q.a.time = Math.min(q.t, q.a.getClip().duration * 0.9999); } this.mix.update(0);
    for (const [k, v] of Object.entries(this.parts)) { const show = k === 'head' ? !f.off : k === 'stump' || k === 'under' || k === 'trophy' ? f.off : true; for (const o of v) o.visible = show; }
    /* The rules keep his hips' place on the map; the clip carries them about its own middle. */ this.root.rotation.y = Math.PI / 2 - u.aim; this.root.position.set(0, 0, 0); this.root.updateMatrixWorld(true); const h = this.hips!.getWorldPosition(new T.Vector3()); this.root.position.set(x - h.x, 0, y - h.z); this.root.updateMatrixWorld(true); this.flare.value *= Math.exp(-11 * dt);
    const run = crackOf(f); if (run) { this.riftAt = 1; this.rift.visible = true; this.rift.position.set(u.x, 1.6, u.y); this.rift.rotation.y = -f.dir; const n = Math.min(40, Math.max(0, Math.floor((run - 60) / CRACK.far * 40))); this.rift.geometry.setDrawRange(0, n * 18); } else if (this.riftAt > 0) this.riftAt -= dt * 1.4; (this.rift.material as T.MeshBasicMaterial).opacity = Math.max(0, this.riftAt); if (this.riftAt <= 0) this.rift.visible = false;
  }
}
