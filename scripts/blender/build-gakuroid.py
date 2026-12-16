"""Original Code Lab robot. Run with Blender in background mode."""
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/models/storybook/code-lab/gakuroid.glb"
SPRITES = Path(sys.argv[sys.argv.index("--") + 1]) if "--" in sys.argv else None
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)


def color(s):
    channels = [int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in channels) + (1,)


def material(name, hex_color, metallic=0., emission=0.):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color(hex_color)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = .38
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Emission Color"].default_value = mat.diffuse_color
    shader.inputs["Emission Strength"].default_value = emission
    return mat


shell = material("Enamel", "EFDFB8", .15)
blue = material("Panel", "328F8A", .45)
slate = material("Joints", "263746", .55)
copper = material("Brass", "CF904F", .65)
backpack = material("Canvas", "8A633B")
lens = material("Screen", "17283D", .3)
eye = material("Eyes", "74FCE1", .07, .45)
gem = material("Crystal", "45DDF5", .1, .7)
shine = material("Highlights", "EEFFF7", 0., .65)


def anchor(name, position=(0, 0, 0), parent=None):
    node = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(node)
    node.parent = parent
    node.location = position
    return node


def box(name, parent, position, size, mat, radius=.018):
    bpy.ops.mesh.primitive_cube_add(size=1)
    node = bpy.context.object
    node.name = name
    node.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    node.parent = parent
    node.location = position
    node.data.materials.append(mat)
    if radius:
        bevel = node.modifiers.new("Edges", "BEVEL")
        bevel.width, bevel.segments = radius, 1
        node.modifiers.new("Face normals", "WEIGHTED_NORMAL")
    return node


def crystal(name, parent, pos, size):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1)
    node = bpy.context.object
    node.name, node.parent, node.location, node.scale = name, parent, pos, size
    node.data.materials.append(gem)


root = anchor("Gakuroid")
rig = anchor("Bounce", parent=root)
body = anchor("Body", (0, 0, .23), rig)
box("Vest", body, (0, 0, .15), (.54, .43, .40), blue, .046)
box("Shoulder rim", body, (0, 0, .29), (.56, .47, .07), shell)
box("Belt", body, (0, 0, -.03), (.50, .41, .11), slate)
box("Crystal socket", body, (0, -.226, .16), (.20, .065, .21), copper)
crystal("Chest crystal", body, (0, -.28, .16), (.061, .042, .093))
for side in [-1, 1]:
    box("Indicator", body, (.17*side, -.232, .18), (.04, .026, .087), shine, .007)

helmet = anchor("Helmet", (0, -.015, .57), rig)
box("Helmet shell", helmet, (0, 0, .23), (.78, .64, .55), shell, .080)
box("Crown stripe", helmet, (0, .022, .502), (.29, .39, .022), blue, .009)
box("Visor housing", helmet, (0, -.296, .22), (.68, .119, .346), slate, .06)
box("Visor", helmet, (0, -.367, .22), (.589, .038, .280), lens, .037)
eyes = []
for side in [-1, 1]:
    ear = anchor("Antenna receiver", (.401*side, .045, .23), helmet)
    box("Ear shell", ear, (0, 0, 0), (.133, .232, .232), blue, .026)
    box("Contact", ear, (.069*side, 0, 0), (.037, .127, .127), copper)
    box("Rivet", ear, (.093*side, 0, 0), (.015, .054, .054), shine, .007)
    pupil = anchor(f"Eye{side}", (.144*side, -.395, .248), helmet)
    eyes.append(pupil)
    box("Pixel eye", pupil, (0, 0, 0), (.102, .012, .124), eye, .019)
    box("Eye sparkle", pupil, (-.019, -.008, .034), (.026, .011, .027), shine, .004)
    box("Cheek light", helmet, (.210*side, -.396, .150), (.061, .015, .022), copper, .005)
mouth = box("Mouth", helmet, (0, -.394, .144), (.076, .014, .022), eye, .005)
mast = anchor("Mast", (.228, .049, .457), helmet)
box("Antenna foot", mast, (0, 0, .029), (.13, .13, .067), blue)
box("Antenna stem", mast, (.033, 0, .135), (.037, .039, .163), copper)
crystal("Antenna gem", mast, (.033, 0, .227), (.071, .071, .073))

pack = anchor("Backpack", (0, .221, .366), rig)
box("Tool satchel", pack, (0, .11, 0), (.436, .26, .35), backpack, .046)
box("Satchel flap", pack, (0, .17, .112), (.467, .172, .134), copper, .042)
box("Buckle", pack, (0, .251, .055), (.124, .035, .112), slate)
box("Buckle inset", pack, (0, .274, .055), (.068, .022, .062), shine, .008)
tool = anchor("Wrench", (.212, .133, -.016), pack)
tool.rotation_euler.y = -.24
box("Tool shaft", tool, (0, 0, 0), (.067, .057, .33), slate)
for side in [-1, 1]:
    box("Wrench prong", tool, (.045*side, 0, .203), (.045, .066, .09), copper, .006)
box("Wrench jaw", tool, (0, 0, .16), (.138, .068, .043), copper)

arms, legs = [], []
for side, suffix in [(-1, "L"), (1, "R")]:
    arm = anchor("Arm." + suffix, (.355*side, -.02, .52), rig)
    arms.append(arm)
    box("Shoulder", arm, (0, 0, 0), (.17, .20, .18), copper, .027)
    box("Sleeve", arm, (.035*side, 0, -.123), (.16, .19, .25), shell, .037)
    box("Mitten", arm, (.038*side, -.014, -.239), (.147, .19, .125), blue, .023)
    leg = anchor("Leg." + suffix, (.15*side, 0, .208), rig)
    legs.append(leg)
    box("Knee", leg, (0, 0, -.046), (.14, .16, .142), slate)
    box("Boot", leg, (0, -.056, -.14), (.235, .315, .122), blue, .024)
    box("Toecap", leg, (0, -.172, -.128), (.207, .074, .08), shell, .013)
    box("Sole", leg, (0, -.055, -.194), (.249, .333, .037), slate, .012)

animated = [rig, helmet, mast, mouth, *eyes, *arms, *legs]
base = {o.name: (o.location.copy(), o.rotation_euler.copy(), o.scale.copy()) for o in animated}
poses = {
    "idle": (.02, .06, .08, 0., 0., 1.),
    "walk": (.05, .06, .08, .49, .56, 1.),
    "run": (.12, .18, .13, .82, .75, 1.),
    "turn": (.035, .15, .32, .30, .53, 1.),
    "jump": (.26, .19, .12, .64, .46, 1.),
    "mine": (.06, .22, .16, 1.52, .15, .65),
    "build": (.09, .12, .07, 1.12, .13, 1.),
    "collect": (.035, .29, .13, .73, .18, 1.),
    "carry": (.02, .055, .09, .37, .23, 1.),
    "press": (.04, .17, .13, 1.24, .13, 1.),
    "done": (.13, -.18, .12, 2.7, .2, .87),
    "cheer": (.19, -.19, .19, 2.45, .24, .9),
    "puzzled": (.01, .16, .29, .46, .02, .84),
    "error": (.05, -.05, .19, .8, .14, .3),
    "charge": (.02, .25, .09, .33, .05, .53),
    "sleep": (.0, .35, .09, .15, .05, .16),
}


def pose(name, time):
    lift, tilt, rock, swing, stride, expression = poses[name]
    wave = math.sin(time * math.tau)
    pulse = .5-.5*math.cos(time * math.tau)
    for node in animated:
        node.location, node.rotation_euler, node.scale = base[node.name]
    rig.location.z = lift * pulse
    helmet.rotation_euler.x = tilt * (.5 + .5*pulse)
    helmet.rotation_euler.y = wave * rock
    mast.rotation_euler.y = wave * rock * .6
    for side, arm, leg in zip([-1, 1], arms, legs):
        active = wave*side if name in ["walk", "run", "turn"] else -pulse
        arm.rotation_euler.x = swing*active
        arm.rotation_euler.y = side*.11
        leg.rotation_euler.x = -stride*wave*side
    if name in ["mine", "press", "build"]:
        arms[0].rotation_euler.x *= .4
    if name == "carry":
        for arm in arms:
            arm.rotation_euler.x = -.98
    for pupil in eyes:
        pupil.scale.z = expression if time < .84 or name == "sleep" else .18
    mouth.scale.x = 1.6 if name in ["done", "cheer"] else .7 if name in ["error", "puzzled"] else 1
    mouth.scale.z = 2.2 if name == "puzzled" else 1


scene = bpy.context.scene
scene.render.fps = 24
tracks = {}
for anim in poses:
    for frame in [1, 5, 9, 13, 17, 21, 25]:
        pose(anim, (frame-1)/24)
        for node in animated:
            for prop in ["location", "rotation_euler", "scale"]:
                node.keyframe_insert(prop, frame=frame, group=node.name)
    for node in animated:
        data = node.animation_data
        action = data.action
        action.name = anim + "." + node.name
        track = data.nla_tracks.new()
        track.name = anim
        track.strips.new(anim, 1, action)
        data.action = None
        track.mute = True
        tracks.setdefault(anim, []).append(track)

for anim in tracks.values():
    for track in anim:
        track.mute = False
OUT.parent.mkdir(exist_ok=True, parents=True)
bpy.ops.export_scene.gltf(filepath=str(OUT), export_format="GLB", export_apply=True,
                          export_animations=True, export_animation_mode="NLA_TRACKS",
                          export_materials="EXPORT", export_normals=True)

if SPRITES:
    SPRITES.mkdir(exist_ok=True, parents=True)
    for node in animated:
        node.animation_data_clear()
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.resolution_x = scene.render.resolution_y = 96
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = "RGBA"
    scene.display.render_aa = "8"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "MATERIAL"
    scene.display.shading.show_shadows = False
    scene.display.shading.show_cavity = True
    scene.display.shading.cavity_type = "BOTH"
    scene.view_settings.view_transform = "Standard"
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type, camera.data.ortho_scale = "ORTHO", 1.78
    scene.camera = camera
    target = Vector((0, 0, .70))
    for index, angle in enumerate([(0, 3.8, 2.45), (3.8, 0, 2.45), (0, -3.8, 2.45), (-3.8, 0, 2.45)]):
        camera.location = target + Vector(angle)
        camera.rotation_euler = (target-camera.location).to_track_quat("-Z", "Y").to_euler()
        for name in poses:
            for frame, phase in enumerate([.25, .7]):
                pose(name, phase)
                scene.render.filepath = str(SPRITES / f"{index}-{name}-{frame}.png")
                bpy.ops.render.render(write_still=True)
    pose("idle", .25)
    camera.location = target + Vector((1.44, -3.8, 1.8))
    camera.rotation_euler = (target-camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(SPRITES / "portrait.png")
    bpy.ops.render.render(write_still=True)
