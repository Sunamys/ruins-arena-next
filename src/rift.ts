/** What the hole in the sky does to the sky round it (the title, src/wheel.ts). The day is bent there: cut into rings that are turned against one another, each a lens of its own, so that clouds break off and go on somewhere else, and close to the hole whatever lies behind it is drawn out into arcs, as light is round a true black hole (gravitational lensing). Only the painted sky bends; stones and trees stand as they are. Mary's Final Dawn twists the whole picture and drags it inward (POST in src/view.ts), so keep this one to still, cut rings. */
import * as T from 'three';
/** Where the hole is, how wide it looks (the tangent of half of it), how strong its pull is (0 to 1), and the time. */
export const RIFT = { hole: { value: new T.Vector3(0, 0, 1) }, wide: { value: 0.3 }, pull: { value: 0 }, time: { value: 0 } };
/** The sky as a round wall with a lid on it, looked up by the way one looks, so that the way can be bent. `mid` is the middle of the wall. */
export function bent(wall: T.Texture, lid: T.Texture, mid: T.Vector3, r: number, tall: number, top: number, own: 'wall' | 'lid') {
  return new T.ShaderMaterial({ side: own === 'wall' ? T.BackSide : T.FrontSide, fog: false, uniforms: { ...RIFT, wall: { value: wall }, lid: { value: lid }, mid: { value: mid } },
    vertexShader: 'varying vec3 w; varying vec2 u; void main() { u = uv; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform sampler2D wall, lid; uniform vec3 hole, mid; uniform float wide, pull, time; varying vec3 w; varying vec2 u;
  float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  /* The color of the sky that way. */ vec3 look(vec3 d) { vec2 o = cameraPosition.xz - mid.xz; float a = dot(d.xz, d.xz), b = dot(o, d.xz), t = (-b + sqrt(max(0.0, b * b - a * (dot(o, o) - ${(r * r).toFixed(1)})))) / max(a, 1e-6); vec3 p = cameraPosition + d * t; if (p.y > ${top.toFixed(1)}) { p = cameraPosition + d * (${top.toFixed(1)} - cameraPosition.y) / max(d.y, 1e-4); return textureLod(lid, (p.xz - mid.xz) / ${(2 * r).toFixed(1)} + 0.5, 0.0).rgb; } return textureLod(wall, vec2(fract(atan(p.x - mid.x, p.z - mid.z) / 6.2831853), clamp((p.y - mid.y) / ${tall.toFixed(1)} + 0.5, 0.002, 0.998)), 0.0).rgb; }
  void main() {
    vec3 d = normalize(w - cameraPosition), c; if (pull <= 0.0) c = texture2D(${own}, u).rgb; else {
      vec3 f = normalize(hole - cameraPosition), x = normalize(cross(f, vec3(0, 1, 0))), y = cross(x, f); float z = dot(d, f); vec2 q = vec2(dot(d, x), dot(d, y)) / max(z, 0.05) / wide; float r = length(q), a = atan(q.y, q.x), e = r + 0.05 * (n(vec2(a * 2.2, 3.0)) - 0.5) + 0.03 * (n(vec2(a * 7.0, 9.0)) - 0.5);
      /* The rings get wider and weaker on the way out. */ float k = log(max(e, 0.6)) / 0.17, i = floor(k), s = fract(k), near = pull * smoothstep(3.3, 1.2, r) * step(0.05, z), edge = smoothstep(0.0, 0.07, s) * smoothstep(1.0, 0.93, s), way = mod(i, 2.0) < 1.0 ? 1.0 : -1.0;
      float turn = way * near * near * (0.5 + 0.25 * h(vec2(i, 7.0))) * (1.0 + 0.12 * sin(time * 0.35 + i * 1.7)), lens = near * (0.3 * (s - 0.5) * r + 0.85 * near / max(r, 0.5) * smoothstep(2.2, 1.0, r)); a += turn; q = vec2(cos(a), sin(a)) * (r - lens); c = mix(look(d), look(normalize(f + (x * q.x + y * q.y) * wide)), step(0.001, near));
      /* Each ring is an edge of glass: a thin light along one side of the cut and ink along the other. Near the hole the color runs out of the day. */ float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(c, vec3(l) * vec3(0.93, 0.96, 1.0), 0.75 * near * smoothstep(1.75, 1.0, r)); c *= 1.0 - 0.5 * near * smoothstep(1.5, 1.0, r); c *= mix(1.0, 0.72, near * smoothstep(0.86, 0.985, s)); c += 0.16 * near * smoothstep(0.1, 0.015, s); }
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }` });
}
