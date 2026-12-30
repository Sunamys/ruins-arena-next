class_name Foe extends Body
## Lilith, standing still to be struck.
var p := Vector2(-40, 210); var was := p; var v := Vector2.ZERO; var still := 0.0; var flash := 0.0; var nth := 0; var fresh := 9.0

func _ready() -> void:
	dress(preload("res://art/lilith.glb"), JSON.parse_string(FileAccess.get_file_as_string("res://art/clips.json")).clips, "elf", -1)
	var st := AnimationNodeTransition.new(); st.input_count = 3; graph.add_node("state", st); var i := 0
	for n in ["stand", "hurt0", "hurt1"]: graph.add_node(n, clip(n)); st.set_input_name(i, n); st.set_input_reset(i, true); graph.connect_node("state", i, n); i += 1
	graph.connect_node("output", 0, "state"); tree.active = true

func struck(_at: Vector3, push: float, way: Vector2, hard: bool) -> void:
	v += way * push; still = 0.09 if hard else 0.065; flash = 0.35; nth = 1 - nth; fresh = 0.0; (graph.get_node("state") as AnimationNodeTransition).xfade_time = 0.03; tree["parameters/state/transition_request"] = "hurt%d" % nth

func rules() -> void:
	was = p; if still > 0.0: return
	v = v.move_toward(Vector2.ZERO, 1900.0 / 60.0); p += v / 60.0
	if p.length() > 520.0: p = Vector2(-40, 210); was = p; v = Vector2.ZERO

func show_at(k: float, dt: float, to: Vector2) -> void:
	var q := was.lerp(p, k); position = Vector3(q.x, 0, q.y) / 40.0; rotation.y = lerp_angle(rotation.y, -(to - p).angle(), 1.0 - exp(-4.0 * dt)); still -= dt; var old := fresh; fresh += dt
	if old < 0.6 and fresh >= 0.6: (graph.get_node("state") as AnimationNodeTransition).xfade_time = 0.3; tree["parameters/state/transition_request"] = "stand"
	flash = maxf(0.0, flash - dt * 4.0); for m in paints: m.set_shader_parameter("flash", flash)
	tree.advance(dt * (0.05 if still > 0.0 else 1.0))
