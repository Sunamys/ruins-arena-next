// The brush effect over the whole picture (`POST` in src/view.ts): each point takes the calmest of its four neighboring patches, which leaves flats like a brush's with crisp edges. People get a finer brush; here they are found by where they stand on the screen.
shader_type canvas_item;
render_mode unshaded;
uniform sampler2D src : hint_screen_texture, filter_linear, repeat_disable;
uniform bool on = true; uniform vec4 folk[2];
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0)), f.x), f.y); }
vec3 at(vec2 u) { return pow(textureLod(src, u, 0.0).rgb, vec3(2.2)); }
void patchy(vec2 u, vec2 d, inout vec3 best, inout float low) { vec3 m = vec3(0.0), s = vec3(0.0); for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) { vec3 c = at(u + vec2(float(i), float(j)) * d); m += c; s += c * c; } m /= 9.0; s = abs(s / 9.0 - m * m); float q = s.r + s.g + s.b; if (q < low) { low = q; best = m; } }
void fragment() {
	vec2 px = SCREEN_PIXEL_SIZE, v = SCREEN_UV, f = v / px; vec3 c;
	if (on) {
		float k = 1.0; for (int i = 0; i < 2; i++) { vec2 q = (v - folk[i].xy) / max(folk[i].zw, vec2(0.0001)); k = min(k, mix(0.42, 1.0, smoothstep(0.8, 1.1, length(q)))); }
		vec2 u = v + (vec2(n(f * 0.06), n(f * 0.06 + 40.0)) - 0.5) * px * 3.2 * k; float low = 1e9; c = vec3(0.0);
		patchy(u, px * vec2(1.2, 1.2) * k, c, low); patchy(u, px * vec2(-1.2, 1.2) * k, c, low); patchy(u, px * vec2(1.2, -1.2) * k, c, low); patchy(u, px * vec2(-1.2, -1.2) * k, c, low);
		float g = length(at(u + px * vec2(2.5, 0.0)) - at(u - px * vec2(2.5, 0.0))) + length(at(u + px * vec2(0.0, 2.5)) - at(u - px * vec2(0.0, 2.5)));
		c *= 1.0 - min(0.34, g * 0.42); c *= 0.93 + 0.14 * n(f * 0.013) + 0.05 * (n(f * 0.7) - 0.5) + 0.05 * (h(floor(f)) - 0.5);
	} else c = at(v);
	c /= 0.7; c = c * (1.0 + c * 0.12) / (1.0 + c * 0.34) * 1.12; float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(vec3(l), c, 1.08); c = mix(c, c * c * (3.0 - 2.0 * min(c, vec3(1.0))), 0.22); l = dot(c, vec3(0.3, 0.6, 0.1)); c *= mix(vec3(0.95, 0.985, 1.05), vec3(1.025, 1.005, 0.965), smoothstep(0.04, 0.6, l));
	c = mix(c, vec3(0.98, 0.88, 0.68), smoothstep(0.52, 0.86, length((v - 0.5) * vec2(1.1, 1.0))) * 0.32);
	COLOR = vec4(pow(max(c, vec3(0.0)), vec3(1.0 / 2.2)), 1.0);
}
