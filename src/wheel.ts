// The great wheel of the title, made of nothing but specks of light round a dark heart. The heart is the pupil of an eye and threads of light are its iris, and that is all there is of it (the owner's idea; no tree, no lids: they had both taken out). Round it run nine small wheels, each with a dark heart and six smaller wheels of its own, and between them nine signs (src/script.ts). Wheels ride on wheels, as the planets did in Ptolemy's heaven (epicycles), which angels turn in medieval pictures: notes/interface.md. Nothing in it is a solid rim or a bright ring, so that nobody takes it for Mary's Final Dawn (src/dawn.ts). Nothing in the game speaks of it.
// While the game loads it turns on a black page, and its small wheels light up as the loading goes on. Then the sky of the title opens (src/above.ts): the eye sinks into the black hole there and looks about, the small wheels go out, and the signs spread out over the sky, slow, and catch, as the wheel of this world has stopped (notes/lore.md).
import * as T from 'three';
import { reseed, rnd } from './paint';
import { HOLE, WIDE } from './above';
import { dots } from './script';

const TAU = Math.PI * 2, /** Small wheels on the rim, one for each world, and smaller ones on each. */ N = 9, M = 6, /** Where the rim runs, how far its small wheels reach, and where theirs run, in shares of the whole. */ RIM = 0.84, SMALL = 0.088, FAR = 0.128, HEART = 0.24, /** How far out the iris reaches. */ IRIS = 0.67;
/** What turns as one piece: the iris inside, the iris outside, the rim with its signs, the small wheels, and the loose dust. How fast each goes round, in radians a second. */
const TURNS = [0.55, 0.3, -0.13, 0.7, 0.07] as const;
/** One speck: what it turns with, the middle it turns about (`o` is which small wheel, -1 for the great one), where it is from there, how big and how bright, and for a sign, where its middle is. */
interface Speck { g: number; o: number; r: number; a: number; s: number; b: number; seed: number; far: number }
function specks(few: boolean): Speck[] {
  const all: Speck[] = [], k = few ? 0.5 : 1, put = (g: number, o: number, r: number, a: number, s: number, b: number, far = 0) => all.push({ g, o, r, a, s, b, seed: rnd(), far }), many = (n: number, f: (i: number) => void) => { for (let i = 0; i < n * k; i++) f(i); }; reseed(1201);
  /* The iris, as a real one is built: short threads round the pupil, long ones from there to the edge, some with a gap in them, and an edge where they end together, soft, so that it is no ring. */
  for (const [g, n, threads, from, to] of [[0, 3000, 74, HEART, 0.4], [1, 7800, 124, 0.35, IRIS]] as const) { const made = Array.from({ length: threads }, () => ({ long: g ? (rnd() < 0.8 ? 0.94 + 0.06 * rnd() : 0.5 + 0.4 * rnd()) : 0.55 + 0.45 * rnd(), bright: 0.45 + 0.55 * rnd(), bend: (rnd() - 0.5) * 0.1, phase: rnd() * TAU, gap: 0.25 + 0.5 * rnd(), off: (rnd() - 0.5) * 0.5 }));
    many(n, () => { const t = rnd() * threads | 0, m = made[t]!, q = (g ? rnd() ** 0.85 : rnd() ** 1.3) * m.long, r = from + (to - from) * q + rnd() * 0.004, near = g ? 0.55 + 0.45 * Math.abs(2 * q - 1) : (1 - q) ** 0.6, hole = g && Math.abs(q - m.gap) < 0.06 ? 0.15 : 1; put(g, -1, r, (t + m.off) / threads * TAU + m.bend * Math.sin(q * 3 + m.phase) + (rnd() - 0.5) * 0.012, 0.0036 + 0.0045 * rnd() ** 3, near * hole * m.bright * (0.5 + 0.5 * rnd())); }); }
  /* A haze of light between the threads, closest at the pupil. */ many(3600, () => { const q = rnd() ** 1.25; put(1, -1, HEART + 0.006 + (IRIS - 0.015 - HEART) * q, rnd() * TAU, 0.003 + 0.0035 * rnd() ** 3, (0.2 + 0.3 * rnd()) * (1.15 - 0.75 * q)); });
  /* The signs on the rim, upright to the middle. */ for (let o = 0; o < N; o++) { const c = (o + 0.5) / N * TAU; for (const [x, y] of dots([0, 7, 3, 12, 9, 15, 6, 8, 2][o]!, 0.05 / k ** 0.5)) { const u = RIM - y * 0.1, v = x * 0.1; put(2, -1, Math.hypot(u, v), c - Math.atan2(v, u), 0.0034 + 0.002 * rnd(), 0.55 + 0.4 * rnd(), c); } }
  /* A broken line of sparks is all the rim there is. */ many(620, () => put(2, -1, RIM + (rnd() - 0.5) * 0.022 * rnd(), rnd() * TAU, 0.0035 + 0.006 * rnd() ** 4, 0.2 + 0.45 * rnd()));
  /* The small wheels, and the smaller ones on them. */ for (let o = 0; o < N; o++) { many(420, () => { const t = rnd() * 22 | 0, q = rnd() ** 1.5, r = 0.028 + (SMALL - 0.028) * q; put(3, o, r, t / 22 * TAU + q * 1.1 + (rnd() - 0.5) * 0.1, 0.0032 + 0.005 * rnd() ** 3, (1 - 0.7 * q) * (0.4 + 0.6 * rnd())); }); for (let j = 0; j < M; j++) { const c = j / M * TAU; many(26, () => { const a = rnd() * TAU, r = 0.007 + 0.014 * rnd(), x = Math.cos(c) * FAR + Math.cos(a) * r, y = Math.sin(c) * FAR + Math.sin(a) * r; put(3, o, Math.hypot(x, y), Math.atan2(y, x), 0.0028 + 0.003 * rnd(), 0.5 + 0.5 * rnd()); }); } }
  /* Loose dust, far out too, that drifts in. */ many(1500, () => put(4, -1, 0.5 + 1.3 * rnd() ** 1.4, rnd() * TAU, 0.0028 + 0.008 * rnd() ** 6, 0.12 + 0.5 * rnd() ** 2)); return all;
}
/** Which way the small wheel `o` goes round. */ const way = (o: number) => o % 2 ? -1 : 1;

let cast: Speck[] | null = null; const sown = (few = false) => cast ??= specks(few);
/** One soft grain of light. */
const grain = () => { const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = 32; const f = g.createRadialGradient(16, 16, 0, 16, 16, 16); f.addColorStop(0, '#fff'); f.addColorStop(0.22, 'rgba(255,255,255,.85)'); f.addColorStop(0.5, 'rgba(255,255,255,.18)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 32, 32); return c; };

/** The wheel on the page. The browser turns it by itself, so it goes on smoothly while the game is being built. */
export class Leafed {
  private turning: HTMLElement[] = []; private small: HTMLElement[] = []; private box: HTMLElement;
  constructor(box: HTMLElement, touch: boolean) { this.box = box;
    const all = sown(touch), dot = grain(), fine = touch ? 700 : 1100, layer = (size: number, n: number, into: HTMLElement, f: (g: CanvasRenderingContext2D, k: number, dab: (x: number, y: number, p: Speck) => void) => void) => { const c = document.createElement('canvas'), g = c.getContext('2d')!, k = n / 2 / size; c.width = c.height = n; c.style.width = c.style.height = `${size * 100}%`; g.translate(n / 2, n / 2); g.globalCompositeOperation = 'lighter'; f(g, k, (x, y, p) => { const s = Math.max(1.1, p.s * k * 2.3); g.globalAlpha = Math.min(1, p.b * 1.15); g.drawImage(dot, x * k - s, y * k - s, s * 2, s * 2); }); into.append(c); return c; };
    const spin = (e: HTMLElement, rate: number) => { e.animate([{ transform: 'rotate(0turn)' }, { transform: `rotate(${Math.sign(rate)}turn)` }], { duration: TAU / Math.abs(rate) * 1000, iterations: Infinity }); return e; };
    /* The page counts angles clockwise and the sky the other way, so everything is laid mirrored here. */ const at = (p: Speck) => [Math.cos(p.a) * p.r, -Math.sin(p.a) * p.r] as const;
    layer(1.9, 400, box, (g, k) => { const f = g.createRadialGradient(0, 0, HEART * k * 0.9, 0, 0, k * 0.95); f.addColorStop(0, 'rgba(255,255,255,.34)'); f.addColorStop(0.25, 'rgba(255,255,255,.11)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(-k * 2, -k * 2, k * 4, k * 4); g.globalCompositeOperation = 'destination-out'; const h = g.createRadialGradient(0, 0, HEART * k * 0.8, 0, 0, HEART * k * 1.04); h.addColorStop(0, '#000'); h.addColorStop(1, 'transparent'); g.fillStyle = h; g.fillRect(-k, -k, k * 2, k * 2); });
    for (const q of [4, 0, 1]) this.turning[q] = spin(layer(q === 4 ? 1.85 : 0.72, q === 4 ? fine * 1.3 : fine * 0.9, box, (_, __, dab) => { for (const p of all) if (p.g === q) dab(...at(p), p); }), -TURNS[q]!);
    const rim = document.createElement('div'); box.append(rim); this.turning[2] = spin(rim, -TURNS[2]); layer(1, fine, rim, (_, __, dab) => { for (const p of all) if (p.g === 2) dab(...at(p), p); });
    for (let o = 0; o < N; o++) { const size = (FAR + 0.03), c = layer(size, 260, rim, (_, __, dab) => { for (const p of all) if (p.o === o) dab(...at(p), p); }), a = o / N * TAU; c.style.left = `${50 + Math.cos(a) * RIM * 50}%`; c.style.top = `${50 - Math.sin(a) * RIM * 50}%`; c.className = 'small'; spin(c, -TURNS[3] * way(o)); this.small.push(c); if (!o) this.turning[3] = c; }
  }
  /** Lights the small wheels that are due when `q` of the loading is done. */
  wake(q: number) { this.box.style.setProperty('--lit', String(0.45 + 0.55 * q)); this.small.forEach((c, i) => c.classList.toggle('lit', (i * 4 % N + 0.5) / N < q)); }
  /** How far each has turned by now, for the one that takes over. */
  get angles() { return this.turning.map(e => { const m = new DOMMatrix(getComputedStyle(e).transform); return -Math.atan2(m.b, m.a); }); }
  drop() { this.box.replaceChildren(); this.small = []; }
}

const LOUD = { transparent: true, depthWrite: false, depthTest: true, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, /* It takes from the mark that says how fine the brush is, so that the specks are painted as finely as people are. */ blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor } as const;
/** In the sky: the eye's size in the hole, and how far out the small wheels spread and how large they are, against the eye. */ const SUNK = 0.82, SPREAD = 2.3, KEPT = 1.2;
/** The wheel in the sky. */
export class Wheel {
  readonly g = new T.Group(); private dots: T.Points<T.BufferGeometry, T.ShaderMaterial>; private spun = [0, 0, 0, 0, 0]; private t = 0; private drift = 0; private slowing = -1; private seen = new T.Vector2();
  /** Where on the screen it was on the page and how big (shares of the height); and where whoever looks is pointing (-1 to 1), which the eye follows. */ at = { x: 0.5, y: 0.5, r: 0.3 }; gaze = new T.Vector2();
  constructor() {
    const all = sown(), n = all.length, at = new Float32Array(n * 3), one = new Float32Array(n * 4), two = new Float32Array(n * 2); all.forEach((p, i) => { at.set([p.r, p.a, p.far], i * 3); one.set([p.g, p.o, p.s, p.b], i * 4); two.set([p.seed, p.o < 0 ? 0 : way(p.o)], i * 2); });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(at, 3)); geo.setAttribute('one', new T.BufferAttribute(one, 4)); geo.setAttribute('two', new T.BufferAttribute(two, 2));
    this.dots = new T.Points(geo, new T.ShaderMaterial({ ...LOUD, uniforms: { spun: { value: this.spun }, time: { value: 0 }, drift: { value: 0 }, unit: { value: 200 }, sunk: { value: 0 }, look: { value: this.seen } }, vertexShader: `attribute vec4 one; attribute vec2 two; uniform float spun[5]; uniform float time, drift, unit, sunk; uniform vec2 look; varying float b;
      void main() { int g = int(one.x + 0.5); float r = position.x, a = position.y, s = one.z, turn = g == 0 ? spun[0] : g == 1 ? spun[1] : g == 2 ? spun[2] : g == 3 ? spun[3] * two.y : spun[4], wide = mix(1.0, ${SPREAD.toFixed(2)}, sunk), kept = mix(1.0, ${KEPT.toFixed(2)}, sunk); b = one.w;
        if (g == 2) { if (position.z > 0.0) a = position.z + (a - position.z) * kept / wide; r = ${RIM} * wide + (r - ${RIM}) * kept; } if (g == 2 || g == 3) b *= mix(1.0, 0.62, sunk); if (g == 3) r *= kept;
        /* Dust comes in from far out, quicker as it comes near. */ if (g == 4) { float q = fract(two.x + drift * 0.02); r = mix(r * mix(1.0, 1.7, sunk), 0.7, q * q); a += 1.4 * q * q; b *= smoothstep(0.0, 0.15, q) * (1.0 - smoothstep(0.8, 1.0, q)) * mix(1.0, 0.7, sunk); }
        vec2 at = r * vec2(cos(a + turn), sin(a + turn)); if (g < 2) { b *= mix(1.0, 0.95, sunk); at += look * vec2(0.075, 0.06) * sunk; } if (g == 3) { float o = one.y * ${(TAU / N).toFixed(5)} + spun[2]; at += ${RIM} * wide * vec2(cos(o), sin(o)); }
        /* The small wheels belong to the page alone and go out as the sky opens (the owner's wish). */ if (g == 3) b *= 1.0 - smoothstep(0.0, 0.35, sunk);
        /* The sun outshines the signs. */ if (g == 2) b *= mix(1.0, smoothstep(1.0, 1.7, distance(at, vec2(0.0, -2.0))), sunk);
        b *= 0.72 + 0.28 * sin(time * (0.8 + two.x * 1.7) + two.x * 90.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 0.0, 1.0); gl_Position.z = 0.9999 * gl_Position.w; gl_PointSize = clamp(s * unit * 4.4 * (g == 2 || g == 3 ? kept : 1.0), 1.9, 40.0); }`, fragmentShader: 'varying float b; void main() { float r = length(gl_PointCoord * 2.0 - 1.0), k = 1.5 * (1.0 - smoothstep(0.12, 0.42, r)) + 0.28 * exp(-r * r * 4.0) * (1.0 - smoothstep(0.7, 1.0, r)); gl_FragColor = vec4(vec3(1.0, 0.99, 0.97), clamp(k * b, 0.0, 1.0)); }' }));
    this.dots.renderOrder = 3; this.dots.frustumCulled = false; this.g.add(this.dots);
  }
  /** Takes over from the page, turned as far as that one was. */
  begin(from: { angles: number[]; at: Wheel['at'] }) { from.angles.forEach((a, i) => { this.spun[i] = a; }); this.at = from.at; this.t = 0; this.slowing = -1; }
  /** Lets it run down and catch. */ stop() { if (this.slowing < 0) this.slowing = 0; }
  /** How fast it still turns, 1 to 0. */ get pace() { return (1 - Math.min(1, Math.max(0, this.slowing) / 3)) ** 1.6; }
  /** `tall` is the height of the picture in dots. */
  draw(cam: T.PerspectiveCamera, dt: number, tall: number) {
    this.t += dt; if (this.slowing >= 0) this.slowing += dt; const q = Math.min(1, this.t / 3), sunk = q * q * q * (q * (q * 6 - 15) + 10), pace = this.pace, tan = Math.tan(cam.fov * Math.PI / 360), since = this.slowing - 3; /* Light goes on falling in, slowly, after the wheels have stopped. */ this.drift += dt * (0.25 + 0.75 * pace); this.seen.lerp(this.gaze, 1 - Math.exp(-3 * dt));
    /* From its place on the page into the hole in the sky, facing whoever looks. */ const page = new T.Vector3((this.at.x * 2 - 1) * tan * cam.aspect, (1 - this.at.y * 2) * tan, -1).applyQuaternion(cam.quaternion), k = this.at.r * 2 * tan, hole = HOLE.clone().applyQuaternion(cam.quaternion.clone().invert()), size = WIDE / SUNK * 1.02; this.g.position.copy(page).lerp(HOLE, sunk).multiplyScalar(2000).add(cam.position); this.g.scale.setScalar((k + (size - k) * sunk) * 2000); this.g.quaternion.copy(cam.quaternion).slerp(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(), HOLE, new T.Vector3(0, 1, 0))), sunk);
    /* As it catches, it rocks back a little, like something very heavy. */ TURNS.forEach((v, i) => { this.spun[i]! += v * (i < 2 ? 0.25 + 0.75 * pace : pace) * dt; }); const rock = since > 0 ? 0.03 * Math.exp(-since * 1.7) * Math.sin(since * 4.2) : 0, u = this.dots.material.uniforms; u.spun!.value = this.spun.map((a, i) => a - Math.sign(TURNS[i]!) * rock); u.time!.value = this.t; u.drift!.value = this.drift; u.sunk!.value = sunk; u.unit!.value = (this.at.r + (size / 2 / tan / Math.max(0.3, -hole.z) - this.at.r) * sunk) * tall;
  }
  drop() { this.g.removeFromParent(); this.dots.geometry.dispose(); this.dots.material.dispose(); }
}
