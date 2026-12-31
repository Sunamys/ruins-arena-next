import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toon, washes } from '../../src/world';
/** Puts a glb made for the tower into the game's own light and paint (see vite.config.ts here). `shines` says for each material where it is bare steel (red) and where it glows by itself (green). */
const bytes = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function add(scene: T.Scene, glb: string, shines: Record<string, string>, size: number) {
  const g = await new GLTFLoader().parseAsync(bytes(glb).buffer, ''), root = new T.Group(); root.add(g.scene); root.scale.setScalar(size); const done = new Map<string, T.Material>();
  for (const [k, v] of Object.entries(shines)) { const map = await new T.TextureLoader().loadAsync('data:image/webp;base64,' + v); map.flipY = false; done.set(k + '!', Object.assign(new T.Material(), { userData: { map } })); }
  g.scene.traverse(o => { if (!(o instanceof T.SkinnedMesh)) return; o.frustumCulled = false; o.castShadow = true; const was = o.material as T.MeshStandardMaterial, m = toon(was.map, { side: T.DoubleSide }); m.gradientMap = washes(); const shine = { value: done.get(was.name + '!')!.userData.map as T.Texture };
    m.onBeforeCompile = s => { s.uniforms.shine = shine; s.fragmentShader = 'uniform sampler2D shine;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 k = texture2D(shine, vMapUv).rgb, eye = normalize(vViewPosition);
      #if NUM_DIR_LIGHTS > 0
      float lies = max(dot(normal, normalize(directionalLights[0].direction + eye)), 0.0); outgoingLight = outgoingLight * (1.0 + 0.18 * k.r) + vec3(1.0, 0.95, 0.83) * k.r * (0.8 * pow(lies, 34.0) + 0.2 * pow(lies, 6.0)) + vec3(0.55, 0.85, 0.62) * k.r * 0.34 * pow(1.0 - max(dot(normal, eye), 0.0), 3.0);
      #endif
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * 2.4, k.g); }
      #include <opaque_fragment>`); }; o.material = m; });
  scene.add(root); const mix = new T.AnimationMixer(g.scene); let on: T.AnimationAction | null = null;
  return { root, play(name: string, t: number) { const a = g.animations.find(q => q.name === name)!; const n = mix.clipAction(a); if (on !== n) { on?.stop(); n.play(); on = n; } mix.setTime(Math.min(t, a.duration * 0.9999)); root.updateMatrixWorld(true); }, long: (name: string) => g.animations.find(q => q.name === name)!.duration };
}
Object.assign(window, { tower: { add } });
