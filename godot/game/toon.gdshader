// Everything is drawn at 0.7 of its brightness, so that what is brighter than paper is not cut off before brush.gdshader softens it.
// People and stone: two soft tones of light, as in a painted book (`washes` and `toon` in src/world.ts).
shader_type spatial;
render_mode cull_disabled, ambient_light_disabled, specular_disabled;
uniform sampler2D paint : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform bool stone = false; uniform bool steel = false; uniform float flash = 0.0;
void fragment() {
	vec3 c = texture(paint, UV).rgb; if (stone) c *= COLOR.rgb;
	ALBEDO = c; vec3 up = (INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz;
	EMISSION = c * mix(vec3(0.309, 0.381, 0.672), vec3(0.855, 0.871, 0.922), up.y * 0.5 + 0.5) * 0.684 * 0.7 + vec3(1.0, 0.93, 0.8) * flash;
}
void light() {
	float d = dot(NORMAL, LIGHT) * 0.5 + 0.5, k = stone ? mix(0.47, 1.0, smoothstep(0.1, 0.95, d)) : mix(0.52, 0.59, smoothstep(0.0, 0.43, d)) + 0.41 * smoothstep(0.43, 0.6, d);
	DIFFUSE_LIGHT += 0.7 * LIGHT_COLOR / PI * k * ATTENUATION;
	if (steel) { float s = max(dot(NORMAL, normalize(LIGHT + VIEW)), 0.0); SPECULAR_LIGHT += vec3(1.0, 0.95, 0.83) * (0.95 * pow(s, 38.0) + 0.24 * pow(s, 6.0)) * smoothstep(0.02, 0.2, dot(ALBEDO, vec3(0.3, 0.59, 0.11))); }
}
