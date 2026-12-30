extends Node3D
## A small test, apart from the browser game: Arthur, one stone, his quick cuts straight ahead and the brush effect. The camera is Deadlock's place for it (`src/camera.ts`), without walls.
const U := 40.0; const PACE := 0.9; const SUN := Vector3(-690, 760, -505)
var king := Knight.new(); var foe := Foe.new(); var cam := Camera3D.new(); var brush := ShaderMaterial.new(); var hint := Label.new(); var yaw := 0.65; var pitch := -0.12; var spot := Vector3.ZERO; var fov := 66.0; var punch := 0.0; var shake := 0.0; var beat := 0.0; var slow := 1.0; var back := 0.0; var sounds := {}; var mouths: Array[AudioStreamPlayer] = []; var paint: Array[CPUParticles3D] = []; var front := false; var played := false; var demo := -1.0; var frames := 0; var shots: PackedStringArray = []

func _ready() -> void:
	Engine.time_scale = PACE; Engine.max_fps = 0; king.foe = foe; add_child(king); add_child(foe); world(); add_child(cam); cam.near = 0.12; cam.far = 260.0; cam.current = true; spot = Vector3(king.p.x, 63, king.p.y); king.aim = yaw; king.awas = yaw; foe.rotation.y = PI
	var top := CanvasLayer.new(); add_child(top); var all := ColorRect.new(); all.set_anchors_preset(Control.PRESET_FULL_RECT); all.mouse_filter = Control.MOUSE_FILTER_IGNORE; brush.shader = preload("res://brush.gdshader"); all.material = brush; top.add_child(all)
	var over := CanvasLayer.new(); over.layer = 2; add_child(over); hint.set_anchors_preset(Control.PRESET_BOTTOM_WIDE); hint.grow_vertical = Control.GROW_DIRECTION_BEGIN; hint.offset_bottom = -22; hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; hint.add_theme_font_override("font", preload("res://art/hand.woff2")); hint.add_theme_font_size_override("font_size", 15); hint.add_theme_color_override("font_color", Color("4a2413")); hint.add_theme_color_override("font_outline_color", Color("f6ead0")); hint.add_theme_constant_override("outline_size", 8); over.add_child(hint); tell()
	var dot := Label.new(); dot.text = "·"; dot.set_anchors_preset(Control.PRESET_CENTER); dot.grow_horizontal = Control.GROW_DIRECTION_BOTH; dot.grow_vertical = Control.GROW_DIRECTION_BOTH; dot.add_theme_font_size_override("font_size", 40); dot.add_theme_color_override("font_color", Color("fff6dd")); dot.add_theme_color_override("font_outline_color", Color("4a2413")); dot.add_theme_constant_override("outline_size", 5); over.add_child(dot)
	for k: String in ["steelswish:8", "plate:5", "flesh:1", "grass:8", "mailstep:6", "dash:1", "hop:1", "land:2", "rock:4"]:
		var q := k.split(":"); sounds[q[0]] = []
		for i in int(q[1]):
			var f := "res://sound/%s%d.wav" % [q[0], i]
			if ResourceLoader.exists(f): sounds[q[0]].append(load(f))
	for i in 12: var m := AudioStreamPlayer.new(); add_child(m); mouths.append(m)
	king.swung.connect(func(j: int) -> void: say("steelswish", 0.55, 0.94 + j * 0.09)); king.landed.connect(bite); king.scraped.connect(chip); king.left_ground.connect(func() -> void: say("hop", 0.5)); king.came_down.connect(func(f: float) -> void: say("land", 0.3 + f / 620.0 * 0.55)); king.dashed.connect(func() -> void: say("dash", 0.6)); king.stepped.connect(func() -> void: say("grass", 0.3); say("mailstep", 0.14))
	if OS.has_environment("DEMO"): demo = 0.0; shots = OS.get_environment("DEMO").split(",")

func world() -> void:
	var sun := DirectionalLight3D.new(); sun.light_color = Color("ffe0a4"); sun.light_energy = 0.955; sun.shadow_enabled = true; sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; sun.directional_shadow_max_distance = 32.0; sun.shadow_bias = 0.04; sun.shadow_normal_bias = 1.2; add_child(sun); sun.look_at_from_position(SUN / U, Vector3.ZERO)
	var env := Environment.new(); env.background_mode = Environment.BG_COLOR; env.background_color = Color("c4d5d6"); env.ambient_light_source = Environment.AMBIENT_SOURCE_DISABLED; var we := WorldEnvironment.new(); we.environment = env; add_child(we)
	var s := (preload("res://art/stone.glb") as PackedScene).instantiate(); add_child(s)
	for m: MeshInstance3D in s.find_children("*", "MeshInstance3D", true, false): var q := ShaderMaterial.new(); q.shader = preload("res://toon.gdshader"); q.set_shader_parameter("paint", preload("res://art/rock.png")); q.set_shader_parameter("stone", true); m.material_override = q
	var plain := MeshInstance3D.new(); var g := PlaneMesh.new(); g.size = Vector2(260, 260); plain.mesh = g; var gm := ShaderMaterial.new(); gm.shader = preload("res://plain.gdshader"); gm.set_shader_parameter("paint", preload("res://art/ground.jpg")); plain.material_override = gm; add_child(plain)
	var dome := MeshInstance3D.new(); var c := CylinderMesh.new(); c.top_radius = 105; c.bottom_radius = 105; c.height = 67.5; c.cap_top = false; c.cap_bottom = false; c.radial_segments = 48; dome.mesh = c; dome.position.y = 25.2; dome.material_override = flat(preload("res://art/sky.jpg"), "vec2(fract(atan(at.x, at.z) / 6.28318), 0.5 - at.y / 67.5)"); add_child(dome)
	var lid := MeshInstance3D.new(); var l := PlaneMesh.new(); l.size = Vector2(212, 212); lid.mesh = l; lid.position.y = 58.9; lid.material_override = flat(preload("res://art/zenith.jpg"), "at.xz / 212.0 + 0.5"); add_child(lid)

func flat(t: Texture2D, uv: String) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = Shader.new(); m.shader.code = "shader_type spatial; render_mode unshaded, cull_disabled, shadows_disabled; uniform sampler2D paint : source_color, filter_linear, repeat_enable; varying vec3 at; void vertex() { at = VERTEX; } void fragment() { ALBEDO = textureLod(paint, %s, 0.0).rgb * 0.88; }" % uv; m.set_shader_parameter("paint", t); return m

func say(n: String, loud: float, rate := 1.0) -> void:
	var l: Array = sounds.get(n, []); if l.is_empty(): return
	for m in mouths:
		if not m.playing:
			m.stream = l.pick_random(); m.volume_db = linear_to_db(loud); m.pitch_scale = rate * randf_range(0.97, 1.03); m.play(); return

func bite(hard: bool, dmg: int, _push: float, way: Vector2) -> void:
	say("flesh", 0.4); say("plate", 0.95 if hard else 0.8, 0.88 if hard else 1.06); punch = maxf(punch, 1.1 if hard else 0.6); shake = 7.0
	var on := foe.position + Vector3(0, 1.1, 0) - Vector3(way.x, 0, way.y) * 0.16; fling(on, Vector3(way.x, 0.5, way.y), 26 if hard else 15, Color("ffd98a"), Color("e8a52c"), 4.6, 0.02); fling(on, Vector3(way.x, 0.3, way.y), 16 if hard else 9, Color("d8303a"), Color("7a1018"), 2.6, 0.045)
	var n := Label3D.new(); n.text = str(dmg); n.font = preload("res://art/hand.woff2"); n.font_size = 120 if hard else 92; n.pixel_size = 0.0028; n.outline_size = 26; n.modulate = Color("c81e1e"); n.outline_modulate = Color("fbeed2"); n.billboard = BaseMaterial3D.BILLBOARD_ENABLED; n.no_depth_test = true; add_child(n); n.position = foe.position + Vector3(randf_range(-0.25, 0.25), 1.95, 0); n.scale = Vector3.ONE * 1.7
	var tw := create_tween(); tw.tween_property(n, "scale", Vector3.ONE, 0.09); tw.tween_property(n, "position:y", 2.35, 0.6); tw.parallel().tween_property(n, "modulate:a", 0.0, 0.25).set_delay(0.35); tw.parallel().tween_property(n, "outline_modulate:a", 0.0, 0.25).set_delay(0.35); tw.tween_callback(n.queue_free)

func chip(at: Vector3) -> void: say("rock", 0.7); shake = maxf(shake, 2.5); fling(at, (cam.position - at).normalized() + Vector3.UP * 0.4, 16, Color("ffe7b0"), Color("8f8a86"), 3.0, 0.03)

## Dabs of paint thrown off whatever is struck.
func fling(at: Vector3, way: Vector3, n: int, a: Color, b: Color, speed: float, size: float) -> void:
	var o := CPUParticles3D.new(); o.emitting = false; o.one_shot = true; o.explosiveness = 1.0; o.amount = n; o.lifetime = 0.5; o.direction = way.normalized(); o.spread = 48; o.initial_velocity_min = speed * 0.35; o.initial_velocity_max = speed; o.gravity = Vector3(0, -9, 0); o.scale_amount_min = 0.5; o.scale_amount_max = 1.5
	var m := SphereMesh.new(); m.radius = size; m.height = size * 2; m.radial_segments = 6; m.rings = 3; var s := StandardMaterial3D.new(); s.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; s.vertex_color_use_as_albedo = true; m.material = s; o.mesh = m; var g := Gradient.new(); g.set_color(0, a); g.set_color(1, b); o.color_initial_ramp = g; var c := Curve.new(); c.add_point(Vector2(0, 1)); c.add_point(Vector2(1, 0)); o.scale_amount_curve = c; add_child(o); o.position = at; o.emitting = true; o.finished.connect(o.queue_free)

func tell() -> void: hint.text = "Click to begin" if not played else "WASD run   ·   Mouse cut   ·   Shift dash   ·   Space jump   ·   B brush %s   ·   T speed %d%%   ·   V look from the front" % ["off" if brush.get_shader_parameter("on") == false else "on", roundi(slow * 100)]

func _unhandled_input(e: InputEvent) -> void:
	var held := Input.mouse_mode == Input.MOUSE_MODE_CAPTURED
	if e is InputEventMouseButton and e.pressed and e.button_index <= 2:
		if not held:
			Input.mouse_mode = Input.MOUSE_MODE_CAPTURED; played = true; tell(); return
		king.want = 0.28
	elif e is InputEventMouseMotion and held and e.relative.length() < 400.0: yaw += e.relative.x * 0.0016; pitch = clampf(pitch - e.relative.y * 0.00133, -1.4, 1.4)
	elif e is InputEventKey and e.pressed and not e.echo:
		match e.physical_keycode:
			KEY_SPACE: king.jump_want = true
			KEY_SHIFT: king.dash_want = true
			KEY_B: brush.set_shader_parameter("on", brush.get_shader_parameter("on") == false); tell()
			KEY_T: slow = {1.0: 0.5, 0.5: 0.2, 0.2: 1.0}[slow]; Engine.time_scale = PACE * slow; tell()
			KEY_V: front = not front

func _physics_process(_dt: float) -> void:
	var on := func(k: Key) -> float: return 1.0 if Input.is_physical_key_pressed(k) else 0.0
	king.keys = Vector2(on.call(KEY_W) - on.call(KEY_S), on.call(KEY_D) - on.call(KEY_A)); king.hold = Input.is_physical_key_pressed(KEY_SPACE); if demo >= 0.0: act()
	if Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) and played and king.want <= 0.0 and king.phase == "rec": king.want = 0.2
	if not front: king.aim = yaw
	king.rules(); foe.rules()

func _process(dt: float) -> void:
	hint.add_theme_font_size_override("font_size", clampi(int(get_viewport().get_visible_rect().size.x / 72.0), 11, 22))
	var k := Engine.get_physics_interpolation_fraction(); king.show_at(k, dt); foe.show_at(k, dt, king.p); beat += dt
	var a := Vector2.from_angle(yaw); var at := king.position * U; var side := Vector2(-a.y, a.x) * 31.0; var to := Vector3(at.x + side.x, at.y + 63.0, at.z + side.y); var q := 1.0 - exp(-22.0 * dt); spot.x += (to.x - spot.x) * q; spot.z += (to.z - spot.z) * q; spot.y += (to.y - spot.y) * (1.0 - exp(-15.0 * dt))
	var pace := king.v.length(); back += (minf(20.0, maxf(0.0, pace - 330.0) * 0.045) - back) * (1.0 - exp(-(7.0 if pace > 330.0 else 3.2) * dt)); var look := Vector3(a.x * cos(pitch), sin(pitch), a.y * cos(pitch)); var far := 104.0 * 1.09 + back; var eye := spot - look * far + Vector3(0, 6, 0); eye.y = maxf(14.0, eye.y)
	fov += (66.0 + clampf((pace - 250.0) * 0.028, 0.0, 13.0) - fov) * (1.0 - exp(-7.0 * dt)); fov -= punch * 54.0 * dt; punch *= exp(-16.0 * dt); shake *= exp(-11.0 * dt); var sh := shake * 0.55
	cam.fov = fov; cam.position = (eye + Vector3(sin(beat * 73.0), cos(beat * 61.0), 0) * sh) / U; cam.look_at((eye + look * 500.0) / U)
	if front: var c := Vector3(king.position.x, king.position.y + 1.0, king.position.z); cam.position = c - look * 3.6; cam.position.y = maxf(0.2, cam.position.y); cam.look_at(c)
	var size := get_viewport().get_visible_rect().size; var folk := PackedVector4Array(); for o: Node3D in [king, foe]: var m := o.position + Vector3(0, 0.95, 0); var behind := cam.is_position_behind(m); var s := cam.unproject_position(m); var tall := 1.25 / maxf(0.3, cam.position.distance_to(m)) / tan(deg_to_rad(cam.fov / 2)) / 2.0; folk.append(Vector4(-9, -9, 0.01, 0.01) if behind else Vector4(s.x / size.x, s.y / size.y, tall * size.y / size.x * 0.85, tall)); brush.set_shader_parameter("folk", folk)
	if demo >= 0.0: film()

## For pictures without a player: DEMO=out/folder,script,frames godot ...
func act() -> void:
	demo += 1.0; var n := int(demo); played = true
	match shots[1]:
		"chain": if n > 90: king.want = 0.2
		"run": king.keys = Vector2(1, 0).rotated(float(n / 40) * PI / 4) if n > 20 else Vector2.ZERO
		"runcut": king.keys = Vector2(1, 0); yaw += 0.018; if n > 60: king.want = 0.2
		"jump": king.keys = Vector2(1, 0); king.hold = true; yaw += 0.01; king.jump_want = n % 60 == 30; king.dash_want = n % 60 == 5
		"front": front = true; yaw = 0.65 + PI; king.aim = 0.65; if n > 90: king.want = 0.2
func film() -> void:
	# Only every so many frames are drawn and kept: needs --fixed-fps 60.
	var o := shots[2].split("-"); var by := int(shots[3]) if shots.size() > 3 else 1; frames += 1
	if frames > int(o[1]): get_tree().quit(); return
	var keep := frames >= int(o[0]) and (frames - int(o[0])) % by == 0; RenderingServer.render_loop_enabled = keep
	if not keep: return
	await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_jpg("%s/%04d.jpg" % [shots[0], frames], 0.92)
