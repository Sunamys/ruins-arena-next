class_name Knight extends Body
## Arthur. The rules are those of the browser game (`src/sim.ts`), number for number, stepped 60 times a second: running, the dash, the jump, and the chain of quick cuts straight ahead (`HEFT`). 40 units are a meter.
const DT := 1.0 / 60.0; const U := 40.0
const RUN := 252.0; const BUILD := 1.7; const FADE := 1.8; const MORE := 0.2; const START := 1650.0; const STOP := 1900.0; const CARRY := 620.0
const DASH := 470.0; const DASHMORE := 110.0; const DASHCD := 4.0
const HEFT := [{wind = 0.32, rec = 0.34, next = 0.08, dmg = 21, push = 200.0}, {wind = 0.28, rec = 0.34, next = 0.08, dmg = 20, push = 170.0}, {wind = 0.35, rec = 0.42, next = 0.42, dmg = 32, push = 360.0}]
const KEEP := 0.8; const LUNGE := 105.0; const FAST := 900.0; const NEAR := 40.0; const REACH := 116.0
const ROUND := {"F": Vector2(1, 0), "FR": Vector2(0.7071, 0.7071), "R": Vector2(0, 1), "BR": Vector2(-0.7071, 0.7071), "B": Vector2(-1, 0), "BL": Vector2(-0.7071, -0.7071), "L": Vector2(0, -1), "FL": Vector2(0.7071, -0.7071)}
const CROSS := {"0": Vector2.ZERO, "F": Vector2(1, 0), "R": Vector2(0, 1), "B": Vector2(-1, 0), "L": Vector2(0, -1)}
const FOUR := {"F": Vector2(1, 0), "R": Vector2(0, 1), "B": Vector2(-1, 0), "L": Vector2(0, -1)}

signal swung(jab: int); signal landed(hard: bool, dmg: int, push: float, way: Vector2); signal stepped; signal left_ground; signal came_down(v: float); signal dashed; signal scraped(at: Vector3)
var p := Vector2(-160, 40); var was := p; var v := Vector2.ZERO; var z := 0.0; var zwas := 0.0; var vz := 0.0; var air := false; var squat := 0.0; var land := 0.0; var aim := 0.0; var flow := 0.0; var dash_t := 0.0; var dash_cd := 0.0
var keys := Vector2.ZERO; var want := 0.0; var jump_want := false; var hold := false; var dash_want := false
var phase := ""; var t := 0.0; var jab := 0; var jab_t := 0.0; var form := 3; var length := 0.08; var carry := 0.0; var way := Vector2.RIGHT; var hit := false
var foe: Foe; var landing := -1.0; var still := 0.0; var state := "ground"; var calm := 0.0; var since := 0.0
var trail := MeshInstance3D.new(); var ribbon := ImmediateMesh.new(); var edge: Array = []; var axe := -1; var cape: Array = []; var turned := 0.0; var turn_v := 0.0; var blown := Vector2.ZERO; var blown_v := Vector2.ZERO; var vwas := Vector2.ZERO; var awas := 0.0; var stride := 0.0; var near_stone := 0.0; var stone := Vector2(36, 30); var lean := 0.0

func _ready() -> void:
	var clips: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://art/clips.json")).clips
	dress(preload("res://art/arthur.glb"), clips, "orc", 4)
	graph.add_node("stand", clip("stand")); graph.add_node("run", ways("run", ROUND)); graph.add_node("rate", AnimationNodeTimeScale.new()); graph.add_node("go", AnimationNodeBlend2.new()); graph.connect_node("rate", 0, "run"); graph.connect_node("go", 0, "stand"); graph.connect_node("go", 1, "rate")
	var st := AnimationNodeTransition.new(); var all := ["ground", "rest", "jump", "dash", "cut0", "cut1", "cut2", "cut3"]; st.input_count = all.size(); graph.add_node("state", st)
	graph.add_node("rest", clip("rest")); graph.add_node("jump", ways("jump", CROSS)); graph.add_node("dash", ways("dash", FOUR))
	for i in 4: graph.add_node("cut%d" % i, ways("cut%d" % i, CROSS))
	for i in all.size(): st.set_input_name(i, all[i]); st.set_input_reset(i, true); graph.connect_node("state", i, "go" if i == 0 else all[i])
	graph.connect_node("output", 0, "state"); tree.active = true
	axe = skel.find_bone("axe"); for i in 121: cape.append(skel.find_bone("k%d" % i))
	trail.mesh = ribbon; trail.top_level = true; trail.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; var m := ShaderMaterial.new(); m.shader = preload("res://trail.gdshader"); trail.material_override = m; add_child(trail)

func turn_to(n: String, fade: float) -> void:
	state = n; since = 0.0; (graph.get_node("state") as AnimationNodeTransition).xfade_time = fade; tree["parameters/state/transition_request"] = n

func ahead() -> float:
	var d := foe.p - p; var off := absf(angle_difference(aim, d.angle())); if d.length() > LUNGE + REACH or off > 1.2 or (off > 0.55 * minf(1.0, 290.0 / d.length()) and d.length() > 60.0): return -1.0
	return d.length()

func rules() -> void:
	was = p; zwas = z; want = maxf(0.0, want - DT); jab_t = maxf(0.0, jab_t - DT); dash_cd = maxf(0.0, dash_cd - DT); dash_t = maxf(0.0, dash_t - DT); land = maxf(0.0, land - DT)
	var l := keys.length(); var d := (keys / l).rotated(aim) if l > 0.1 else Vector2.ZERO
	if dash_want and phase == "" and not air and dash_cd <= 0.0:
		var to := d if l > 0.1 else Vector2.from_angle(aim); v = to * (DASH + DASHMORE * flow); flow = 1.0; dash_cd = DASHCD; dash_t = 0.2; dashed.emit(); turn_to("dash", 0.06); set_way("dash", to.rotated(-aim))
	dash_want = false
	if squat > 0.0:
		squat -= DT
		if squat <= 0.0:
			squat = 0.0; var top := RUN * (1.0 + MORE) * 1.25; if v.length() > top: v = v.limit_length(top)
			vz = 436.0 if hold else 270.0; air = true; left_ground.emit()
	elif jump_want and not air and phase == "": squat = 0.067; turn_to("jump", 0.06); set_way("jump", v.rotated(-aim) / 290.0)
	jump_want = false
	if phase == "" and want > 0.0 and not air and squat <= 0.0: swing()
	elif phase != "": melee()
	if carry > 0.0: v = way * carry
	elif air:
		if l > 0.1: v = v.move_toward(d * maxf(RUN * (1.0 + MORE * flow), v.length()), 900.0 * DT)
		else: v = v.move_toward(Vector2.ZERO, 90.0 * DT)
	else:
		var sp := RUN if l > 0.1 else 0.0; var along := d.dot(Vector2.from_angle(aim)); sp *= 0.84 + 0.16 * along
		flow = minf(1.0, flow + DT / BUILD) if sp > 0.0 and along > -0.3 and phase == "" else maxf(0.0, flow - DT * FADE); sp *= 1.0 + MORE * flow; if phase != "": sp *= 0.9
		var pace := v.length(); var rate := 300.0 if dash_t > 0.0 else 0.0 if pace > sp + 30.0 and sp > 0.0 and (squat > 0.0 or land > 0.0) else (CARRY if sp > 0.0 and flow > 0.3 else STOP) if pace > sp + 30.0 else START if sp > 0.0 else STOP
		v = v.move_toward(d * sp, rate * DT)
	p += v * DT
	if air:
		vz = maxf(-620.0, vz - 1500.0 * DT); z += vz * DT
		if z <= 0.0 and vz <= 0.0: came_down.emit(-vz); z = 0.0; vz = 0.0; air = false; land = 0.12
	var off := p - foe.p; var gap := 28.0 - off.length(); if gap > 0.0: p += off.normalized() * gap * 0.3
	# The stone stands at the middle, turned a little.
	var s := p.rotated(-0.1396); var e := s.clamp(-stone, stone); var out := s - e
	if out.length() < 17.0:
		var side := out.normalized() if out.length() > 0.01 else Vector2.LEFT; p = (e + side * 17.0).rotated(0.1396); side = side.rotated(0.1396); var into := v.dot(side); if into < 0.0: v -= side * into
	if p.length() > 700.0: p = p.limit_length(700.0)

func swing() -> void:
	want = 0.0; jab = jab + 1 if jab_t > 0.0 and jab < 2 else 0; jab_t = 0.0; form = (form + 1) % 4; phase = "wind"; t = 0.0; hit = false; swung.emit(jab); turn_to("cut%d" % form, 0.07); set_way("cut%d" % form, (v.rotated(-aim) / 250.0).limit_length(1.0))

func melee() -> void:
	t += DT; var own: Dictionary = HEFT[jab]
	if phase == "wind" and t >= own.wind:
		var far := ahead(); var go := LUNGE * 0.5; way = Vector2.from_angle(aim); if far >= 0.0: go = clampf(far - NEAR, 0.0, LUNGE); way = (foe.p - p).normalized()
		phase = "strike"; t = 0.0; length = ceilf(maxf(0.08, go / FAST) / DT - 0.001) * DT; carry = go / length
	elif phase == "strike":
		var d := foe.p - p
		if not hit and d.length() <= REACH and absf(angle_difference(way.angle(), d.angle())) <= (0.8 if jab == 2 else 1.4) + asin(minf(1.0, 17.0 / maxf(1.0, d.length()))): hit = true; landing = 0.0
		if d.length() <= NEAR and carry > 0.0 and ahead() >= 0.0: carry = 0.0; v *= 0.3
		if t >= length - 0.001: phase = "rec"; t = 0.0; carry = 0.0; v *= 0.35
	elif phase == "rec" and t >= (own.next if hit and jab < 2 else own.rec): 
		if hit or jab < 2: jab_t = KEEP
		phase = ""

func set_way(n: String, w: Vector2) -> void: tree["parameters/%s/blend_position" % n] = w

## Once for each picture: `k` is how far it is from one step of the rules to the next.
func show_at(k: float, dt: float) -> void:
	var q := was.lerp(p, k); position = Vector3(q.x, lerpf(zwas, z, k), q.y) / U; rotation.y = -aim; since += dt; still -= dt
	var pace := v.length(); var on := phase != ""; calm = 0.0 if on or pace > 20.0 or air or squat > 0.0 else calm + dt
	if state.begins_with("cut") and not on and (since > 1.0 or (pace > 60.0 and jab_t < KEEP - 0.12)): turn_to("ground", 0.2)
	elif state == "jump" and not air and squat <= 0.0 and land <= 0.0: turn_to("ground", 0.16)
	elif state == "dash" and dash_t <= 0.0 and since > 0.3: turn_to("ground", 0.16)
	elif state == "ground" and calm > 4.0: turn_to("rest", 0.6)
	elif state == "rest" and calm <= 0.0: turn_to("ground", 0.18)
	var local := v.rotated(-aim) / maxf(pace, 1.0); var far := 0.0; var sum := 0.0; if pace > 20.0: set_way("run", local)
	for w: String in ROUND: var a: float = maxf(0.0, ROUND[w].dot(local) - 0.7071); far += a * float(long["run" + w].far); sum += a
	far = far / sum if sum > 0.0 else 3.7
	tree["parameters/rate/scale"] = pace / U / far; tree["parameters/go/blend_amount"] = move_toward(tree["parameters/go/blend_amount"], clampf(pace / 110.0, 0.0, 1.0), dt * 9.0)
	if not air and pace > 40.0 and state == "ground": var s := stride; stride = fmod(stride + pace / U / far * dt * 2.0, 1.0); if stride < s: stepped.emit()
	var slow := 0.05 if still > 0.0 else 1.0; tree.advance(dt * slow); cloak(dt * slow); blade(dt)

## The clips hold how the cloak hung when they were made. What the player does with the mouse and keys is laid over that: it stays behind in a turn and trails when he starts or stops.
func cloak(dt: float) -> void:
	if dt <= 0.0: return
	var spin := angle_difference(awas, aim); awas = aim; turned = clampf(turned + spin, -1.1, 1.1)
	# The clips of his cuts already hold what their own steps do to it.
	var push := (v - vwas).rotated(-aim) if state == "ground" else Vector2.ZERO; vwas = v; blown = (blown - push * 0.028).limit_length(11.0)
	# In small steps, or the springs run wild where pictures come slowly.
	var n := ceili(minf(dt, 0.25) * 120.0); var h := minf(dt, 0.25) / n
	for i in n: turn_v += (-120.0 * turned - 13.0 * turn_v) * h; turned += turn_v * h; blown_v += (-110.0 * blown - 12.0 * blown_v) * h; blown += blown_v * h
	if absf(turned) < 0.003 and blown.length() < 0.05: return
	for i in cape.size():
		var r := int(i / 11.0); if r < 2: continue
		var w := pow(r / 10.0, 1.5); var o: Vector3 = skel.get_bone_pose_position(cape[i]); var b := Basis(Vector3.UP, turned * w); o = b * o + Vector3(blown.x, 0, blown.y) * w; skel.set_bone_pose_position(cape[i], o)

## Where the steel is: from the grip to the point.
func steel() -> Array:
	var m := skel.global_transform * skel.get_bone_global_pose(axe); return [m.origin, m * (Vector3(sin(0.36), cos(0.36), 0) * 62.0)]

func blade(dt: float) -> void:
	var s := steel(); var a: Vector3 = s[0]; var b: Vector3 = s[1]
	if landing >= 0.0:
		# The rules count a blow before the drawn blade is there: what is seen, heard and felt waits for the steel.
		landing += dt; var on := Geometry3D.get_closest_points_between_segments(a, b, foe.position + Vector3(0, 0.4, 0), foe.position + Vector3(0, 1.45, 0))
		if on[0].distance_to(on[1]) < 0.17 or landing > 0.13: landing = -1.0; var own: Dictionary = HEFT[jab]; still = 0.09 if jab == 2 else 0.065; foe.struck(on[1].lerp(on[0], 0.5) if on[0].distance_to(on[1]) < 0.8 else on[1], own.push, (foe.p - p).normalized(), jab == 2); landed.emit(jab == 2, own.dmg, own.push, way)
	near_stone -= dt
	var tip := Vector2(b.x, b.z).rotated(-0.1396) * U; if near_stone <= 0.0 and phase == "strike" and absf(tip.x) < stone.x and absf(tip.y) < stone.y: near_stone = 0.3; still = maxf(still, 0.035); scraped.emit(b)
	if still <= 0.0:
		for e: Array in edge: e[2] += dt
		if phase == "strike" or (phase == "wind" and t > HEFT[jab].wind - 0.03) or (phase == "rec" and t < 0.06): edge.push_front([a.lerp(b, 0.3), b, 0.0])
	edge = edge.filter(func(e: Array) -> bool: return e[2] < 0.13); ribbon.clear_surfaces(); if edge.size() < 3: return
	ribbon.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP); var n := edge.size()
	for i in n - 1:
		var p0: Array = edge[maxi(0, i - 1)]; var p1: Array = edge[i]; var p2: Array = edge[i + 1]; var p3: Array = edge[mini(n - 1, i + 2)]
		for j in 5:
			var k := j / 5.0; var x := clampf(lerpf(p1[2], p2[2], k) / 0.13, 0.0, 1.0); var lo: Vector3 = (p1[0] as Vector3).cubic_interpolate(p2[0], p0[0], p3[0], k); var hi: Vector3 = (p1[1] as Vector3).cubic_interpolate(p2[1], p0[1], p3[1], k)
			ribbon.surface_set_color(Color(1, 1, 1, 1)); ribbon.surface_set_uv(Vector2(x, 0)); ribbon.surface_add_vertex(lo); ribbon.surface_set_uv(Vector2(x, 1)); ribbon.surface_add_vertex(hi)
	ribbon.surface_end()
