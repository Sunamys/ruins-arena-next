class_name Body extends Node3D
## Someone carried over from the browser game: their model, their clips, and how those are mixed. The rules are elsewhere (`knight.gd`).
var skel: Skeleton3D
var tree := AnimationTree.new()
var graph := AnimationNodeBlendTree.new()
var paints: Array[ShaderMaterial] = []
var long := {}

func dress(scene: PackedScene, clips: Dictionary, who: String, steel: int) -> void:
	var o: Node = scene.instantiate(); add_child(o)
	var ap: AnimationPlayer = o.find_child("AnimationPlayer", true, false); skel = o.find_children("*", "Skeleton3D", true, false)[0]
	var ink := ShaderMaterial.new(); ink.shader = preload("res://ink.gdshader")
	for m: MeshInstance3D in o.find_children("*", "MeshInstance3D", true, false):
		m.custom_aabb = AABB(Vector3(-110, -20, -110), Vector3(220, 220, 220))
		for i in m.mesh.get_surface_count():
			var was: BaseMaterial3D = m.mesh.surface_get_material(i); var s := ShaderMaterial.new(); s.shader = preload("res://toon.gdshader"); s.set_shader_parameter("paint", was.albedo_texture); s.set_shader_parameter("steel", was.resource_name == "paint%d" % steel); s.next_pass = ink; m.set_surface_override_material(i, s); paints.append(s)
	for n in ap.get_animation_list():
		long[n] = clips["%s.%s" % [who, n]]
		if n == "stand" or n == "rest" or n.begins_with("run"): ap.get_animation(n).loop_mode = Animation.LOOP_LINEAR
	tree.tree_root = graph; tree.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL; o.add_child(tree); tree.anim_player = tree.get_path_to(ap)

func clip(n: String) -> AnimationNodeAnimation:
	var a := AnimationNodeAnimation.new(); a.animation = n; return a

## A clip for each way one can go, mixed by where the keys point.
func ways(n: String, at: Dictionary) -> AnimationNodeBlendSpace2D:
	var b := AnimationNodeBlendSpace2D.new(); b.min_space = Vector2(-1, -1); b.max_space = Vector2(1, 1); b.sync = true
	for k: String in at: b.add_blend_point(clip(n + k), at[k], -1, "way" + k)
	return b
