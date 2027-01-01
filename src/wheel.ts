// The great wheel of the title: three rims, one inside the other, full of eyes (Ezekiel 1:16 and 18), painted in the gold leaf, lapis and vermilion of the book. While the game loads it turns on the bare page and its eyes open as the loading goes on. Then it stands in the sky behind the stones, slows, and catches, as the wheel of this world has stopped (notes/lore.md). Nothing in the game speaks of it.
import * as T from 'three';
import { BLUE, frond, gild, GOLD, INK, jewel, RED, volute } from './easel';
import { brush, css, hex, mix, path, reseed, rnd, settle, sheet, wash, type Pt, type RGB } from './paint';
import { tex } from './world';

const TAU = Math.PI * 2, IVORY = hex('#fbf3dc'), PEARL = hex('#fffaf0');
/** The rims, widest first. `r` is the size of each in shares of the widest, `band` how broad it is in shares of itself, `turns` how fast it goes round (radians a second), and `tip` how it leans once it is off the page. */
const RIMS = [
  { r: 1, n: 560, band: 0.165, eyes: 16, tint: BLUE, turns: 0.2, tip: [0.1, -0.16] },
  { r: 0.74, n: 430, band: 0.2, eyes: 12, tint: RED, turns: -0.32, tip: [-0.26, 0.84] },
  { r: 0.47, n: 300, band: 0.25, eyes: 8, tint: BLUE, turns: 0.5, tip: [0.9, 0.3] },
] as const;
type Rim = typeof RIMS[number];
/** Where the eyes sit in a rim and how long each is, in shares of the rim; and when it opens, 0 to 1. */
const EDGE = 0.9, seat = (o: Rim) => EDGE - o.band / 2, size = (o: Rim) => o.band * 0.46, turn = (i: number, k: number) => (i * 0.618 + k * 0.37) % 1;
const almond = (g: CanvasRenderingContext2D, l: number, open = 1) => { g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 1.12 * open, l, 0); g.quadraticCurveTo(0, l * 1.12 * open, -l, 0); g.closePath(); };

/** One rim, its eyes still shut. */
function rim(o: Rim, k: number, fine: number) {
  const { n } = o, c = n / 2, s = sheet(n, n, 0, 0, fine), g = s.g, R = c * EDGE, w = c * o.band, m = R - w / 2, last = k === RIMS.length - 1, ring = (r: number, w: number, g: CanvasRenderingContext2D) => { g.lineWidth = w; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }; reseed(1201 + k * 17);
  const each = (g: CanvasRenderingContext2D, count: number, off: number, f: (i: number) => void) => { for (let i = 0; i < count; i++) { g.save(); g.translate(c, c); g.rotate((i + off) / count * TAU); f(i); g.restore(); } };
  /* The band, in washes that pool. */ g.strokeStyle = css(mix(o.tint, INK, 0.22)); ring(m, w, g); g.save(); const band = new Path2D(); band.arc(c, c, R, 0, 7); band.arc(c, c, R - w, 0, 7, true); g.clip(band, 'evenodd'); for (let i = 0; i < 70; i++) { const a = rnd() * TAU, r = m + (rnd() - 0.5) * w, x = c + Math.cos(a) * r, y = c + Math.sin(a) * r, q = w * (0.3 + rnd() * 0.4); wash(g, Array.from({ length: 8 }, (_, j) => [x + Math.cos(j * 0.785) * q, y + Math.sin(j * 0.785) * q * 0.7] as Pt), i % 2 ? mix(o.tint, [170, 200, 240], 0.3) : mix(o.tint, INK, 0.4), 0.3, 5, 0.35); } g.restore();
  gild(s, n, n, g => {
    ring(R - 1, c * 0.022, g); ring(R - w + 1, c * 0.022, g); ring(R - c * 0.026, 1.3, g); ring(R - w + c * 0.026, 1.3, g);
    /* Flames of gold leaf off the outside, long and short by turns. */ each(g, o.eyes * 4, 0, i => { const l = c * (i % 4 === 0 ? 0.098 : i % 2 ? 0.045 : 0.07), b = c * (i % 4 === 0 ? 0.021 : 0.014), y = -R + 1; g.beginPath(); g.moveTo(-b, y); g.bezierCurveTo(-b * 1.5, y - l * 0.45, b * 0.9, y - l * 0.5, b * 0.25, y - l); g.bezierCurveTo(b * 1.9, y - l * 0.62, b * 1.5, y - l * 0.25, b, y); g.fill(); });
    /* Scrollwork from eye to eye. */ each(g, o.eyes, 0.5, () => { for (const d of [-1, 1]) volute(g, 0, -m + d * w * 0.05, d < 0 ? Math.PI + 0.05 : 0.05, Math.min(m * Math.PI / o.eyes - c * size(o) * 0.95, w * 0.66), d, c * 0.0062, 3); g.beginPath(); g.arc(0, -m, w * 0.085, 0, 7); g.fill(); });
    /* The sockets. */ each(g, o.eyes, 0, () => { g.translate(0, -m); g.lineWidth = c * 0.015; almond(g, c * size(o) * 1.24, 1.14); g.stroke(); });
    /* The innermost is a true wheel, with spokes and a nave. */ if (last) { const h = c * 0.17; each(g, 8, 0.5, () => { g.beginPath(); g.moveTo(-c * 0.012, -h); g.lineTo(-c * 0.03, -(R - w)); g.lineTo(c * 0.03, -(R - w)); g.lineTo(c * 0.012, -h); g.fill(); g.beginPath(); g.arc(0, -(h + R - w) / 2, c * 0.036, 0, 7); g.fill(); for (const d of [-1, 1]) frond(g, 0, -(R - w) * 0.72, -Math.PI / 2 + d * 0.5, c * 0.13, d); }); ring(h, c * 0.03, g); each(g, 8, 0, () => { for (const d of [-1, 1]) frond(g, 0, 0, -Math.PI / 2 - d * 0.1, h * 0.86, d); }); }
  }, 1.1);
  each(g, o.eyes, 0.5, i => jewel(g, 0, -m, w * 0.055, i % 2 ? RED : mix(BLUE, [150, 200, 240], 0.4))); if (last) jewel(g, c, c, c * 0.045, RED);
  /* The lids: ivory, closed, with a line of lashes. */ each(g, o.eyes, 0, () => { g.translate(0, -m); const l = c * size(o); almond(g, l * 1.12, 1.1); g.fillStyle = css(mix(GOLD[3]!, IVORY, 0.45)); g.fill(); g.strokeStyle = css(INK, 0.85); g.lineWidth = Math.max(1, l * 0.07); g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, l * 0.5, l, 0); g.stroke(); for (let j = -2; j <= 2; j++) { g.beginPath(); g.moveTo(j * l * 0.32, l * 0.23 - Math.abs(j) * l * 0.05); g.lineTo(j * l * 0.4, l * 0.44 - Math.abs(j) * l * 0.07); g.stroke(); } });
  settle(s, 0.34); return s.c;
}
/** The glory behind them: thin strokes of gold that run out from the middle and dry. */
function glory(fine: number) {
  const n = 640, c = n / 2, s = sheet(n, n, 0, 0, fine), g = s.g; reseed(1409); const tones: RGB[] = [GOLD[2]!, GOLD[3]!, PEARL];
  for (let i = 0; i < 900; i++) { const a = rnd() * TAU, r0 = c * (0.16 + rnd() * 0.5), l = c * (0.14 + rnd() * 0.42) * (1 + 0.5 * Math.cos(a * 16)), x = c + Math.cos(a) * r0, y = c + Math.sin(a) * r0; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = css(tones[i % 3]!, 0.1 + rnd() * 0.16); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.4, 1 + rnd() * 3.4, l, 0); g.quadraticCurveTo(l * 0.4, -1 - rnd() * 3.4, 0, 0); g.fill(); g.restore(); }
  const f = g.createRadialGradient(c, c, c * 0.3, c, c, c); f.addColorStop(0, '#000'); f.addColorStop(1, 'transparent'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(0, 0, n, n); return s.c;
}
/** An open eye on the page, looking straight out of it. */
function eye(g: CanvasRenderingContext2D, l: number, tint: RGB) {
  g.save(); almond(g, l * 1.1, 1.12); g.fillStyle = css(PEARL); g.fill(); g.strokeStyle = css(INK, 0.9); g.lineWidth = l * 0.08; g.stroke(); g.clip(); g.fillStyle = css(mix(tint, [120, 170, 220], 0.35)); g.beginPath(); g.arc(0, 0, l * 0.4, 0, 7); g.fill(); g.lineWidth = l * 0.06; g.strokeStyle = css(GOLD[1]!); g.stroke(); g.fillStyle = css(INK); g.beginPath(); g.arc(0, 0, l * 0.17, 0, 7); g.fill(); g.fillStyle = css(PEARL, 0.95); g.beginPath(); g.arc(-l * 0.12, -l * 0.14, l * 0.07, 0, 7); g.fill(); g.restore();
}

let painted: { rims: HTMLCanvasElement[]; glory: HTMLCanvasElement } | null = null;
const art = (touch = false) => painted ??= { rims: RIMS.map((o, k) => rim(o, k, touch ? 1.4 : 2)), glory: glory(touch ? 1 : 1.5) };

/** The wheel on the page. The browser turns it by itself, so it goes on smoothly while the game is being built. */
export class Leafed {
  private all: { c: HTMLCanvasElement; g: CanvasRenderingContext2D; o: Rim; k: number; open: Set<number> }[];
  private box: HTMLElement;
  constructor(box: HTMLElement, touch: boolean) { this.box = box;
    const a = art(touch), put = (c: HTMLCanvasElement, r: number) => { const q = document.createElement('canvas'), g = q.getContext('2d')!; q.width = c.width; q.height = c.height; g.drawImage(c, 0, 0); q.style.width = q.style.height = `${r * 100}%`; box.append(q); return { c: q, g }; };
    put(a.glory, 2); this.all = RIMS.map((o, k) => { const q = put(a.rims[k]!, o.r); q.c.animate([{ transform: 'rotate(0turn)' }, { transform: `rotate(${Math.sign(o.turns)}turn)` }], { duration: TAU / Math.abs(o.turns) * 1000, iterations: Infinity }); return { ...q, o, k, open: new Set<number>() }; });
  }
  /** Opens the eyes that are due when `q` of the loading is done. */
  wake(q: number) { for (const { c, g, o, k, open } of this.all) for (let i = 0; i < o.eyes; i++) if (!open.has(i) && turn(i, k) < q) { open.add(i); const h = c.width / 2; g.save(); g.translate(h, h); g.rotate(i / o.eyes * TAU); g.translate(0, -h * seat(o)); eye(g, h * size(o), o.tint); g.restore(); } }
  /** How far each has turned by now, for the ones that take over. */
  get angles() { return this.all.map(({ c }) => { const m = new DOMMatrix(getComputedStyle(c).transform); return Math.atan2(m.b, m.a); }); }
  drop() { this.box.replaceChildren(); this.all = []; }
}

const VERT = 'varying vec2 v, w; void main() { v = position.xy; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xy; gl_Position = projectionMatrix * viewMatrix * p; }';
const NOISE = 'float h1(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }';
const C = (k: RGB | string) => typeof k === 'string' ? new T.Color(k) : new T.Color().setRGB(k[0] / 255, k[1] / 255, k[2] / 255, T.SRGBColorSpace);
/** The air between it and the eye: the cream of the sky, thicker toward the ground. */
const AIR = '#f3e6c4';
/** The wheel in the sky. */
export class Wheel {
  readonly g = new T.Group(); private rims: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>[]; private glory: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>; private maps: T.Texture[]; private spun = RIMS.map(() => 0); private t = 0; private slowing = -1;
  /** Where on the screen its middle is and how big it is (shares of the height), as on the page; how far off it stands; and where the eyes look (-1 to 1). */ at = { x: 0.5, y: 0.5, r: 0.3 }; readonly far = 2900; gaze = new T.Vector2(); private seen = new T.Vector2();
  constructor() {
    const a = art(), plane = new T.PlaneGeometry(2, 2), map = (c: HTMLCanvasElement) => tex(c, false); this.maps = [...a.rims.map(map), map(a.glory)];
    this.rims = RIMS.map((o, k) => new T.Mesh(plane, new T.ShaderMaterial({ side: T.DoubleSide, alphaToCoverage: true, /* Painted after the rays, over them. */ transparent: true, blending: T.NoBlending, uniforms: { map: { value: this.maps[k] }, time: { value: 0 }, wake: { value: 1 }, look: { value: new T.Vector2() }, air: { value: C(AIR) }, tint: { value: C(mix(o.tint, [120, 170, 220], 0.35)) }, white: { value: C(PEARL) }, ink: { value: C(INK) }, gold: { value: C(GOLD[1]!) } }, vertexShader: VERT, fragmentShader: `uniform sampler2D map; uniform float time, wake; uniform vec2 look; uniform vec3 air, tint, white, ink, gold; varying vec2 v, w; ${NOISE}
      void main() { vec4 m = texture2D(map, v * 0.5 + 0.5); float edge = clamp((m.a - 0.5) / max(fwidth(m.a), 0.001) + 0.5, 0.0, 1.0); if (edge < 0.1) discard; vec3 col = m.rgb / max(m.a, 0.01);
        /* The eye that this point may belong to: q is where in it, along the rim and across. */ float s = ${(TAU / o.eyes).toFixed(5)}, i = mod(floor((1.5707963 - atan(v.y, v.x)) / s + 0.5), ${o.eyes}.0), a = 1.5707963 - i * s; vec2 u = vec2(cos(a), sin(a)), t = vec2(u.y, -u.x), d = v - u * ${seat(o).toFixed(4)}, q = vec2(dot(d, t), dot(d, u)) / ${size(o).toFixed(4)};
        float due = fract(i * 0.618 + ${(k * 0.37).toFixed(2)}), up = smoothstep(0.0, 0.16, wake * 1.16 - due) * (1.0 - smoothstep(0.988, 0.998, sin(time * 0.55 + i * 2.4 + ${k}.7))), lid = 0.6 * (1.0 - q.x * q.x / 1.16) * up - abs(q.y);
        if (lid > 0.0 && abs(q.x) < 1.08) { vec2 p = q - vec2(dot(look, t) * 0.34, dot(look, u) * 0.16); float r = length(p), wash = 0.86 + 0.24 * n1(q * 5.0 + i * 7.0); vec3 e = white * (0.8 + 0.2 * smoothstep(0.0, 0.3, lid)); e = mix(e, gold, step(r, 0.43)); e = mix(e, tint * (0.75 + 0.7 * smoothstep(0.12, 0.4, r)) * wash, step(r, 0.37)); e = mix(e, ink, step(r, 0.17)); e = mix(e, white, step(length(p - vec2(-0.12, 0.13)), 0.075)); col = mix(ink, e, smoothstep(0.02, 0.07, lid)); }
        float haze = 0.07 + 0.45 * (1.0 - smoothstep(-40.0, 420.0, w.y)); gl_FragColor = vec4(mix(col * 1.06, air, haze), edge); }` })));
    this.glory = new T.Mesh(plane, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { map: { value: this.maps[3] } }, /* The lid of the painted sky hangs lower than its rays reach, so they count as a little nearer than they are: before the lid, behind the stones. */ vertexShader: VERT.replace(/ }$/, ' vec4 n = projectionMatrix * vec4((viewMatrix * p).xyz * 0.82, 1.0); gl_Position.z = n.z / n.w * gl_Position.w; }'), fragmentShader: 'uniform sampler2D map; varying vec2 v, w; void main() { vec4 m = texture2D(map, v * 0.5 + 0.5); gl_FragColor = vec4(m.rgb / max(m.a, 0.01), m.a * 0.5 * smoothstep(-60.0, 300.0, w.y)); }' }));
    this.glory.scale.setScalar(2); this.glory.position.z = -1.1; this.g.add(this.glory, ...this.rims); this.glory.renderOrder = 1; this.rims.forEach((m, k) => { m.scale.setScalar(RIMS[k]!.r); m.renderOrder = 2; });
  }
  /** Takes over from the page, turned as far as that one was. */
  begin(from: { angles: number[]; at: Wheel['at'] }) { this.spun = from.angles.map(a => -a); this.at = from.at; this.t = 0; this.slowing = -1; }
  /** Lets it run down and catch. */ stop() { if (this.slowing < 0) this.slowing = 0; }
  draw(cam: T.PerspectiveCamera, dt: number) {
    this.t += dt; if (this.slowing >= 0) this.slowing += dt; const q = Math.min(1, this.t / 3.2), lift = q * q * (3 - 2 * q), RUN = 3, k = Math.min(1, Math.max(0, this.slowing) / RUN), pace = (1 - k) ** 1.6, tan = Math.tan(cam.fov * Math.PI / 360), since = this.slowing - RUN;
    this.g.position.set((this.at.x * 2 - 1) * tan * cam.aspect, (1 - this.at.y * 2) * tan, -1).multiplyScalar(this.far).applyMatrix4(cam.matrixWorld); this.g.quaternion.copy(cam.quaternion); { /* It is so large that the near side of a leaning rim would swell and push it off its middle, so its depth is pressed flat. */ const k = this.at.r * 2 * tan * this.far; this.g.scale.set(k, k, k * 0.3); } this.seen.lerp(this.gaze, 1 - Math.exp(-5 * dt));
    this.rims.forEach((m, i) => { const o = RIMS[i]!; this.spun[i]! -= o.turns * pace * dt; /* As it catches, it rocks back a little, like something very heavy. */ const rock = since > 0 ? Math.sign(o.turns) * 0.035 * Math.exp(-since * 1.7) * Math.sin(since * 4.2) : 0, a = this.spun[i]! + rock; m.rotation.set(o.tip[0] * lift, o.tip[1] * lift, a, 'XYZ'); const u = m.material.uniforms, c = Math.cos(-a), s = Math.sin(-a), g = this.seen; u.time!.value = this.t; (u.look!.value as T.Vector2).set(g.x * c - g.y * s, g.x * s + g.y * c); });
  }
  drop() { this.g.removeFromParent(); this.maps.forEach(m => m.dispose()); for (const m of [...this.rims, this.glory]) m.material.dispose(); this.glory.geometry.dispose(); painted = null; }
}
