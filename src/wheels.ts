import * as T from 'three';
/** Wheels within wheels, standing over Final Dawn's window as it forms: "a wheel in the middle of a wheel", gleaming like beryl, "and their rims were full of eyes" (Ezekiel 1:16 and 18). Three rings of gold leaf and pale beryl, each turning inside the next. An enemy's are red. They go out as the light breaks. */
const VERT = `varying vec2 v; void main() { v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = `uniform float r, n, time, on; uniform vec3 gold, pale, glass, ink; varying vec2 v;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  void main() { float d = length(v), a = atan(v.y, v.x), wide = 6.5, h = (d - (r - wide)) / wide; /* -1 to 1 over the rim. */ if (abs(h) > 1.0) discard;
    float s = 6.2831853 / n, x = (mod(a, s) - s * 0.5) * r / wide, m = noise(v * 0.16) * 0.6 + noise(v * 0.5 + 9.0) * 0.4;
    /* The rim: two gold hoops with glass between them. */ float hoop = smoothstep(0.62, 0.72, abs(h)); vec3 col = mix(glass * (0.75 + 0.5 * m), gold * (0.75 + 0.5 * m), hoop); float o = mix(0.42, 0.95, hoop);
    /* An eye in every part of it, which blinks now and then. */ float lid = 0.5 * (1.0 - 0.9 * smoothstep(0.96, 1.0, sin(time * 1.7 + floor(a / s) * 2.4))), open = lid * (1.0 - pow(min(1.0, abs(x) / 1.15), 2.0)), eye = open - abs(h); if (abs(x) < 1.15 && eye > -0.09) { float iris = length(vec2(x, h)); col = eye < 0.03 ? ink : iris < 0.15 ? ink : iris < 0.34 ? mix(gold, glass, 0.3) : pale; o = 0.95; }
    float line = smoothstep(0.93, 1.0, abs(h)) + 1.0 - smoothstep(0.0, 0.05, abs(abs(h) - 0.66)); col = mix(col, ink, 0.6 * clamp(line, 0.0, 1.0)); float gone = (1.0 - on) * 1.2; o *= smoothstep(gone - 0.15, gone + 0.1, m + 0.12); gl_FragColor = vec4(col, o * 0.58); if (gl_FragColor.a < 0.01) discard; }`;
const C = (h: string) => new T.Color(h), INK = { ours: ['#ffc53d', '#fffbe8', '#8fd6c4', '#6b3f12'].map(C), theirs: ['#ff7a2a', '#fff0d0', '#d32a24', '#3a0e1c'].map(C) };
/** How far out each ring is, how many eyes it has, how it is tipped, and how fast it turns about the axis across it and rolls round itself. */
const RINGS = [[96, 22, 0, 0.8, 0.5], [79, 18, Math.PI / 2, -1.15, -0.7], [62, 14, Math.PI / 4, 1.6, 0.9]] as const;
export class Wheels {
  readonly g = new T.Group(); private all: T.Mesh<T.BufferGeometry, T.ShaderMaterial>[] = []; private turn = 0;
  constructor() { for (const [r, n] of RINGS) { const o = new T.Mesh(new T.RingGeometry(r - 13, r, 96, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, uniforms: { r: { value: r }, n: { value: n }, time: { value: 0 }, on: { value: 1 }, gold: { value: C('#fff') }, pale: { value: C('#fff') }, glass: { value: C('#fff') }, ink: { value: C('#fff') } } })); o.renderOrder = 6; o.frustumCulled = false; this.all.push(o); this.g.add(o); } }
  /** `form` how much of the forming is done, `since` seconds since the light broke out. */
  draw(form: number, since: number, ours: boolean, dt: number) {
    const on = form < 1 ? Math.min(1, form * 2.2) : Math.max(0, 1 - since / 1.1); this.g.visible = on > 0; if (!on) return; this.turn += dt * (1.2 + 1.6 * form); const ease = 1 - (1 - form) ** 3; this.g.position.y = 66; this.g.scale.setScalar((0.3 + 0.32 * ease) * (1 + since * 0.3)); const ink = INK[ours ? 'ours' : 'theirs'];
    this.all.forEach((o, i) => { const [, , tip, turn, roll] = RINGS[i]!, u = o.material.uniforms; o.rotation.set(0, tip + this.turn * turn, 0.35 * i + this.turn * roll, 'YXZ'); u.time!.value = this.turn; u.on!.value = on; ['gold', 'pale', 'glass', 'ink'].forEach((k, j) => (u[k]!.value as T.Color).copy(ink[j]!)); });
  }
}
