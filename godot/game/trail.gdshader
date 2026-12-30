// The air his blade cuts, as a stroke of a dry brush. UV.x: 0 where the blade is, 1 where it was; UV.y along the blade.
shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0)), f.x), f.y); }
void fragment() { float dry = n(vec2(UV.x * 3.0, UV.y * 26.0)) * 0.65 + n(UV * vec2(9.0, 60.0)) * 0.35; float a = pow(1.0 - UV.x, 1.4) * smoothstep(0.0, 0.5, UV.y) * smoothstep(1.0, 0.94, UV.y); ALBEDO = mix(vec3(0.55, 0.68, 0.82), vec3(1.0, 0.97, 0.88), UV.y); ALPHA = COLOR.a * smoothstep(0.12, 0.5, a - dry * 0.35 * (0.35 + UV.x)) * 0.75; }
