import * as T from 'three';

/** Particles that are painted. Thousands can fly at once, since the graphics card moves them by itself, and each is a real mark of the brush: it is laid on wet, darkens along its edge, and as it dries it goes in tatters and not by fading, like everything else in the picture. Use them for anything grand. */
export type Mote = 'daub' | 'flick' | 'leaf' | 'petal' | 'feather' | 'drop' | 'ray' | 'pane';
const KINDS: Mote[] = ['daub', 'flick', 'leaf', 'petal', 'feather', 'drop', 'ray', 'pane'], CELL = 128, any = Math.random;

/** The marks themselves, painted once by code: how light the paint is, and in the alpha how thickly it lies. */
function marks() {
  const c = document.createElement('canvas'); c.width = CELL * 4; c.height = CELL * 2; const g = c.getContext('2d', { willReadFrequently: true })!; g.lineCap = 'round';
  const blob = (r: number, rag: number, sx = 1, sy = 1) => { const p = [any() * 6, any() * 6, any() * 6] as const; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, q = r * (1 + rag * (Math.sin(a * 3 + p[0]) * 0.5 + Math.sin(a * 5 + p[1]) * 0.3 + Math.sin(a * 9 + p[2]) * 0.2)); g.lineTo(Math.cos(a) * q * sx, Math.sin(a) * q * sy); } g.closePath(); }, tone = (v: number, a = 1) => { g.fillStyle = g.strokeStyle = `rgba(${v},${v},${v},${a})`; };
  const hairs = (n: number, wide: number, long: number, taper: (t: number) => number) => { for (let i = 0; i < n; i++) { const q = i / (n - 1) * 2 - 1, from = -long + any() * long * 0.2, to = long * (1 - any() ** 1.5 * 0.5); tone(150 + any() * 105, 0.9); g.lineWidth = wide / n * 2.6; g.beginPath(); for (let k = 0; k <= 12; k++) { const t = k / 12, x = from + (to - from) * t; g.lineTo(x, q * wide * taper((x + long) / (2 * long))); } g.stroke(); } };
  const paint: Record<Mote, () => void> = {
    daub() { tone(190); blob(42, 0.16); g.fill(); for (let i = 0; i < 9; i++) { tone(120 + any() * 135, 0.35); g.save(); g.translate((any() - 0.5) * 40, (any() - 0.5) * 40); blob(8 + any() * 13, 0.3); g.fill(); g.restore(); } },
    flick() { hairs(11, 13, 54, t => Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86)) ** 0.8); },
    leaf() { /* A flake of gold leaf: torn edges, creases that catch the light. */ tone(200); g.beginPath(); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, q = 30 + any() * 18; g.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.85); } g.closePath(); g.fill(); g.save(); g.clip(); for (let i = 0; i < 9; i++) { tone(i % 2 ? 255 : 110, 0.6); g.lineWidth = 2 + any() * 4; g.beginPath(); g.moveTo(-50, (any() - 0.5) * 90); g.lineTo(50, (any() - 0.5) * 90); g.stroke(); } g.restore(); },
    petal() { tone(205); g.beginPath(); g.moveTo(-46, 0); g.bezierCurveTo(-20, -34, 30, -36, 46, -7); g.quadraticCurveTo(38, 1, 47, 8); g.bezierCurveTo(28, 36, -22, 30, -46, 0); g.fill(); for (let i = -3; i <= 3; i++) { tone(i % 2 ? 250 : 130, 0.45); g.lineWidth = 3; g.beginPath(); g.moveTo(-40, 0); g.quadraticCurveTo(0, i * 9, 36, i * 7); g.stroke(); } },
    feather() { for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const t = i / 25, x = -34 + 84 * t, l = 19 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.83)) * (any() < 0.12 ? 0.55 : 1); tone(175 + any() * 80, 0.92); g.lineWidth = 4.2; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 5, s * l * 0.6, x + 15, s * l); g.stroke(); } tone(255); g.lineWidth = 2.6; g.beginPath(); g.moveTo(-58, 3); g.quadraticCurveTo(0, -3, 52, 0); g.stroke(); },
    drop() { tone(170); blob(26, 0.06); g.fill(); tone(255, 0.8); g.beginPath(); g.ellipse(-8, -9, 9, 6, -0.7, 0, 7); g.fill(); },
    ray() { tone(235); g.beginPath(); g.moveTo(-60, 0); g.quadraticCurveTo(-6, -10, 60, 0); g.quadraticCurveTo(-6, 10, -60, 0); g.fill(); },
    pane() { /* Stained glass, in its lead. */ tone(40); const p = Array.from({ length: 5 }, (_, i) => { const a = i / 5 * 6.283 + any() * 0.6, q = 32 + any() * 16; return [Math.cos(a) * q, Math.sin(a) * q] as const; }), go = (k: number) => { g.beginPath(); for (const [x, y] of p) g.lineTo(x * k, y * k); g.closePath(); g.fill(); }; go(1.12); tone(200); go(0.9); tone(255, 0.6); go(0.42); },
  };
  KINDS.forEach((k, i) => { g.save(); g.translate(CELL * (i % 4 + 0.5), CELL * ((i >> 2) + 0.5)); paint[k](); g.restore(); });
  /* The paint lies thicker here and thinner there. */ const d = g.getImageData(0, 0, c.width, c.height), n = Array.from({ length: 4096 }, any), v = (x: number, y: number) => n[(y * 64 + x) & 4095]!; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4 + 3; if (!d.data[i]) continue; const fx = x / 11, fy = y / 11, a = fx | 0, b = fy | 0, u = fx - a, w = fy - b, q = (v(a, b) * (1 - u) + v(a + 1, b) * u) * (1 - w) + (v(a, b + 1) * (1 - u) + v(a + 1, b + 1) * u) * w; d.data[i] = d.data[i]! * (0.35 + 0.65 * q); } g.putImageData(d, 0, 0);
  const t = new T.CanvasTexture(c); t.premultiplyAlpha = false; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t;
}

export interface Fly { /** Speed (up is the second). */ v?: [number, number, number]; /** Half its length, in the game's units. */ size: number; /** Seconds. */ life: number; ink: T.Color; /** How fast it falls (below 0 it rises). */ fall?: number; /** How soon the air stops it. */ drag?: number; /** How far it drifts from side to side. */ sway?: number; /** Lies along the way it flies, this many times as long as wide. Otherwise it tumbles. */ long?: number; /** Seconds before it starts. */ wait?: number }
const PALE = ['#fffdf6', '#fffdf6', '#fff6d8', '#ffe9a6'].map(h => new T.Color(h));
/** One white flake off the edge of a ring of holy light. They are sparks of the white that burns inside the gold, so give them a white ring to come from: the owner likes them, and wants none out of nowhere, and many of them only for the grandest effects. (`ox`, `oy`) is the way out from the ring, `push` how hard they are thrown (1 for Final Dawn's). */
export function flake(to: Motes, x: number, up: number, y: number, ox: number, oy: number, push = 1, big = 1) { const v = (40 + any() * 130) * push; to.add(any() < 0.7 ? 'leaf' : 'petal', x, up, y, { v: [ox * v, (60 + any() * 150) * push, oy * v], drag: 1.5, fall: 34 * Math.sqrt(push), sway: 7 * push, size: (2 + any() * 2.4) * big, life: 0.9 + any() * 1.1, ink: PALE[Math.floor(any() * PALE.length)]! }); }
const W = 5, N = 7000;
export class Motes {
  readonly mesh: T.Mesh; private at: Float32Array; private buf: T.InstancedInterleavedBuffer; private next = 0; private fresh = 0; private busy = 0; private k: Record<string, T.IUniform>;
  constructor() {
    const g = new T.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); this.at = new Float32Array(N * W * 4); for (let i = 0; i < N; i++) this.at[i * W * 4 + 3] = -99; this.buf = new T.InstancedInterleavedBuffer(this.at, W * 4, 1); this.buf.setUsage(T.DynamicDrawUsage); ['born', 'go', 'form', 'ink', 'air'].forEach((n, i) => g.setAttribute(n, new T.InterleavedBufferAttribute(this.buf, 4, i * 4))); g.instanceCount = N;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: this.k = { time: { value: 0 }, map: { value: null } },
      vertexShader: `attribute vec4 born, go, form, ink, air; uniform float time; varying vec2 cell, uvw; varying vec3 dye; varying float f;
        void main() { float t = time - born.w, life = go.w; f = t / life; if (t < 0.0 || f >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          float d = max(air.x, 0.001), e = exp(-d * t); vec3 p = born.xyz + go.xyz * (1.0 - e) / d, v = go.xyz * e; p.y -= 0.5 * ink.w * t * t; v.y -= ink.w * t; float s = form.w;
          vec3 drift = vec3(sin(t * 2.1 + s * 40.0), 0.35 * sin(t * 3.3 + s * 70.0), cos(t * 1.7 + s * 55.0)) * air.y * min(1.0, t * 1.5); p += drift;
          vec4 o = modelViewMatrix * vec4(p, 1.0); vec2 c = position.xy; float grow = min(1.0, 0.4 + t * 9.0) * (1.0 - 0.25 * f), a = s * 6.283 + t * (s - 0.5) * 7.0; vec2 along = vec2(cos(a), sin(a)); float thin = 1.0;
          if (form.y > 0.0) { vec2 w = (viewMatrix * vec4(v, 0.0)).xy; if (length(w) > 0.5) along = normalize(w); c.y /= form.y * 0.4; } else thin = 0.35 + 0.65 * abs(cos(t * (2.0 + 5.0 * s) + s * 9.0));
          o.xy += (along * c.x + vec2(-along.y, along.x) * c.y * thin) * form.x * grow * /* None may cover the view. */ smoothstep(15.0, 230.0, -o.z); gl_Position = projectionMatrix * o; cell = vec2(mod(form.z, 4.0), floor(form.z / 4.0)); uvw = position.xy * 0.5 + 0.5; dye = ink.rgb; }`,
      fragmentShader: `uniform sampler2D map; varying vec2 cell, uvw; varying vec3 dye; varying float f;
        void main() { vec4 q = texture2D(map, vec2((cell.x + uvw.x) / 4.0, 1.0 - (cell.y + 1.0 - uvw.y) / 2.0)); float dry = 0.04 + 0.9 * smoothstep(0.3, 1.0, f), a = smoothstep(dry, dry + 0.1, q.a); if (a < 0.02) discard;
          /* Lighter where the brush was full, darker where the paint stopped. */ vec3 col = dye * mix(0.62, 1.0, smoothstep(dry, dry + 0.3, q.a)); col = mix(col * (0.45 + 0.65 * q.r), vec3(1.0, 0.98, 0.9), smoothstep(0.86, 1.0, q.r) * 0.5); gl_FragColor = vec4(col, a * 0.94); }` });
    this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false;
  }
  add(kind: Mote, x: number, y: number, z: number, o: Fly) {
    this.k.map!.value ??= marks(); const i = this.next * W * 4, a = this.at, v = o.v, now = this.k.time!.value + (o.wait ?? 0); this.next = (this.next + 1) % N; this.fresh++; this.busy = Math.max(this.busy, now + o.life); this.mesh.visible = true;
    a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = now; a[i + 4] = v?.[0] ?? 0; a[i + 5] = v?.[1] ?? 0; a[i + 6] = v?.[2] ?? 0; a[i + 7] = o.life; a[i + 8] = o.size; a[i + 9] = o.long ?? 0; a[i + 10] = KINDS.indexOf(kind); a[i + 11] = any(); a[i + 12] = o.ink.r; a[i + 13] = o.ink.g; a[i + 14] = o.ink.b; a[i + 15] = o.fall ?? 0; a[i + 16] = o.drag ?? 0; a[i + 17] = o.sway ?? 0;
  }
  step(dt: number) { const t = this.k.time!.value += dt; if (this.fresh) { const n = Math.min(N, this.fresh), w = W * 4, from = this.next - n; this.buf.clearUpdateRanges(); if (from >= 0) this.buf.addUpdateRange(from * w, n * w); else { this.buf.addUpdateRange(0, this.next * w); this.buf.addUpdateRange((N + from) * w, -from * w); } this.buf.needsUpdate = true; this.fresh = 0; } else if (t > this.busy) this.mesh.visible = false; }
  clear() { for (let i = 0; i < N; i++) this.at[i * W * 4 + 3] = -99; this.fresh = N; this.next = 0; this.busy = 0; }
}
