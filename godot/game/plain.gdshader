// The painted plain, which runs out into plain grass and haze.
shader_type spatial;
render_mode ambient_light_disabled, specular_disabled;
uniform sampler2D paint : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
varying vec3 at;
void vertex() { at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 u = (at.xz - vec2(0.0, 10.0)) / 40.0 + 0.5; vec2 e = abs(u - 0.5) * 2.0; float edge = smoothstep(0.7, 0.98, max(e.x, e.y));
	vec3 c = mix(texture(paint, clamp(u, 0.0, 1.0)).rgb, vec3(0.44, 0.52, 0.26), edge); c = mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 0.8) * vec3(0.92, 0.92, 0.95); float d = length(at.xz);
	ALBEDO = c * (1.0 - smoothstep(12.0, 75.0, d)); EMISSION = c * vec3(0.855, 0.871, 0.922) * 0.479 * (1.0 - smoothstep(12.0, 75.0, d)) + vec3(0.4, 0.46, 0.32) * smoothstep(12.0, 75.0, d);
}
void light() { DIFFUSE_LIGHT += 0.7 * LIGHT_COLOR / PI * max(dot(NORMAL, LIGHT), 0.0) * ATTENUATION; }
