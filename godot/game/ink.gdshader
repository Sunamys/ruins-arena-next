// The line of ink round people: a brush pen's, thicker here and thinner there (`inked` in src/world.ts).
shader_type spatial;
render_mode cull_front, unshaded, shadows_disabled;
void vertex() { float far = length((MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).xyz) * 40.0; float pen = 0.72 + 0.3 * sin(VERTEX.y * 12.4 + VERTEX.x * 6.8) + 0.22 * sin(VERTEX.z * 17.0 + VERTEX.y * 5.2 + 2.0); VERTEX += normalize(NORMAL) * 0.27 * pen * clamp(far / 190.0, 0.75, 4.0); }
void fragment() { ALBEDO = vec3(0.024, 0.0103, 0.0086); }
