"""Arcbolt 3 · studio mark. Run inside Blender or bpy 5.3.

Set ARC_OUTPUT to a new directory, ARC_DRAFT=1 for a preview, ARC_FORMAT to
wide, square, front, side, share or turn. All coordinates are metres. Z is up.
"""
import math
import os
import random
from pathlib import Path
import bpy
from mathutils import Vector

target = Path(os.environ.get("ARC_OUTPUT", "dist/art")).resolve()
target.mkdir(exist_ok=True, parents=True)
style = os.environ.get("ARC_FORMAT", "wide")
draft = os.environ.get("ARC_DRAFT") == "1"
rng = random.Random(195)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.render.engine = "CYCLES"
scene.cycles.samples = 10 if draft else (24 if style == "turn" else 100)
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .045 if draft else .013
scene.cycles.max_bounces = 6
scene.cycles.use_denoising = True
scene.cycles.seed = 270
scene.render.use_persistent_data = style == "turn"
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.refresh_devices()
    if any(d.type == "OPTIX" for d in prefs.devices):
        for device in prefs.devices:
            device.use = device.type == "OPTIX"
        scene.cycles.device = "GPU"
except (KeyError, RuntimeError, TypeError):
    print("Rendering on the CPU")

scene.world = bpy.data.worlds.new("Studio · navy")
sky = scene.world.node_tree.nodes.get("Background")
sky.inputs[0].default_value = (.006, .012, .021, 1)
sky.inputs[1].default_value = .17
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = -.55
scene.render.resolution_percentage = 45 if draft else 100
dims = {"wide": (2400, 1320), "share": (2400, 1260), "turn": (1100, 950)}
scene.render.resolution_x, scene.render.resolution_y = dims.get(style, (1500, 1500))
scene.render.image_settings.file_format = "WEBP" if not draft and style != "turn" else "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.quality = 93
assembly = bpy.data.objects.new("Arcbolt · pivot", None)
scene.collection.objects.link(assembly)
assembly.empty_display_type = "PLAIN_AXES"
assembly.empty_display_size = .38

def material(name, base, metal, roughness, glow=0, grain=0):
    m = bpy.data.materials.new(name)
    g = m.node_tree
    shader = g.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*base, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metal
    if glow:
        shader.inputs["Emission Color"].default_value = (*base, 1)
        shader.inputs["Emission Strength"].default_value = glow
    if grain and not draft:
        noise = g.nodes.new("ShaderNodeTexNoise")
        noise.location = (-680, -80)
        noise.inputs["Scale"].default_value = grain
        noise.inputs["Detail"].default_value = 2
        bump = g.nodes.new("ShaderNodeBump")
        bump.location = (-340, -80)
        bump.inputs["Strength"].default_value = .13
        bump.inputs["Distance"].default_value = .003
        g.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        g.links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    return m

silver = material("01 · Brushed silver", (.39, .47, .66), .91, .285, grain=224)
rim = material("02 · Polished edges", (.72, .82, 1), .96, .135)
titanium = material("03 · Titanium", (.04, .066, .145), .86, .25, grain=145)
blue = material("04 · Cobalt inlay", (.001, .022, .90), .85, .244, .35)
core = material("05 · Blue filament", (.003, .12, 1), .30, .22, 6.5)
ice = material("06 · Ice filament", (.26, .66, 1), .34, .20, 7.5)
floor = material("07 · Midnight stage", (.008, .013, .031), .52, .33, grain=194)
arch = [(-2., 0), (-.426, 3.45), (.426, 3.45), (2., 0), (1.06, 0), (0, 2.25), (-1.06, 0)]
bolt = [(.465, 2.84), (-.92, 1.05), (-.21, 1.05), (-.49, .07), (.988, 1.72), (.213, 1.72)]

def slab(name, points, front, back, base, radius, edge=None):
    # Normalize the outline before building outward-facing caps and side walls.
    n = len(points)
    signed = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(points, points[1:] + points[:1]))
    if signed > 0:
        points = list(reversed(points))
    coords = [(x, y, z + .004) for y in (front, back) for x, z in points]
    faces = [tuple(reversed(range(n))), tuple(range(n, n * 2))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, j + n, i + n))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(coords, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.parent = assembly
    obj.data.materials.append(base)
    if edge:
        obj.data.materials.append(edge)
    bevel = obj.modifiers.new("Machined fillet", "BEVEL")
    bevel.width = radius
    bevel.segments = 5 if draft else 10
    bevel.harden_normals = True
    bevel.material = 1 if edge else -1
    normal = obj.modifiers.new("Keep faces planar", "WEIGHTED_NORMAL")
    normal.keep_sharp = True
    return obj

slab("A / front", arch, -.30, -.128, silver, .038, rim)
slab("A / light guide", arch, -.121, -.066, core, .014)
slab("A / chassis", arch, -.06, .226, titanium, .036, rim)
slab("A / piping", arch, .232, .262, ice, .009)
slab("A / rear", arch, .267, .44, silver, .034, rim)
slab("Bolt / mounting", bolt, -.439, -.321, titanium, .024, rim)
slab("Bolt / reveal", bolt, -.49, -.445, ice, .013)
slab("Bolt / face", bolt, -.615, -.495, blue, .03, rim)
bpy.ops.mesh.primitive_plane_add(size=1200, location=(0, 0, 0))
bpy.context.object.name = "Studio floor"
bpy.context.object.data.materials.append(floor)

def aim(obj, focus):
    obj.rotation_euler = (Vector(focus) - obj.location).to_track_quat("-Z", "Y").to_euler()

def softbox(name, pos, energy, width, height, color, focus=(0, 0, 1.65)):
    data = bpy.data.lights.new(name, "AREA")
    data.shape = "RECTANGLE"
    data.energy, data.size, data.size_y, data.color = energy, width, height, color
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = pos
    aim(obj, focus)

softbox("North window", (-3.5, -6, 6.1), 740, 5.4, 1.48, (.83, .94, 1))
softbox("Pearl", (-2, -4, 1.65), 128, 3, 1.24, (.98, .99, 1))
softbox("Overhead strip", (-.5, 1.1, 7.7), 1180, 5, 1.05, (.54, .77, 1))
softbox("Cobalt return", (4.6, 1.4, 2.5), 540, 2, 4, (.045, .20, 1))
softbox("Edge light", (3, -2.5, 5.8), 530, 1.2, 3, (.41, .61, 1))
softbox("Bounced blue", (-2.9, .9, .9), 84, .64, 2, (.018, .12, 1))
softbox("Grazing light", (.7, -1.7, .42), 20, .95, .18, (.05, .23, 1), (0, 0, .03))

# A bank of real 3D splines catches the glint in the bevels and on the floor.
def flow_lines():
    col = bpy.data.collections.new("Luminous paths")
    scene.collection.children.link(col)
    tint = material("08 · Orbit", (.008, .046, .70), .18, .41, 1.25)
    flash = material("09 · Arc", (.03, .27, 1), .18, .29, 9.5)
    def curve(name, coords, radius, surface, power=1):
        data = bpy.data.curves.new(name, "CURVE")
        data.dimensions = "3D"
        data.bevel_depth = radius
        data.bevel_resolution = 2
        data.resolution_u = 8
        stroke = data.splines.new("NURBS")
        stroke.points.add(len(coords) - 1)
        for i, coord in enumerate(coords):
            stroke.points[i].co = (*coord, 1)
            stroke.points[i].radius = min(1, i / 13) ** 2 * power
        stroke.order_u = 4
        stroke.use_endpoint_u = True
        ob = bpy.data.objects.new(name, data)
        col.objects.link(ob)
        ob.data.materials.append(surface)
    def point(u, v):
        return (u - 1.8, 2.8 + v * .52 + .38 * math.cos(.89 * u),
                1.32 + math.sin(u * .76 - .9 + v * .29) * (.62 + v * .21) +
                v * .46 + .17 * u)
    for j in range(17):
        v = (j / 16) * 2 - 1
        points = [point(i * .175 - 4.6, v) for i in range(64)]
        curve("Orbit %02d" % j, points, .0048 if j % 6 == 0 else .0026,
              flash if j in (0, 13, 16) else tint, .7 + rng.random() * .4)
    for j in range(84):
        x, y, z = point(rng.uniform(-3.6, 4.6), rng.uniform(-1, 1))
        z += .08 + rng.expovariate(1.25)
        d = rng.uniform(.002, .011)
        verts = [(x - d, y, z), (x, y, z + 1.5*d), (x + d, y, z), (x, y, z - 1.5*d)]
        mesh = bpy.data.meshes.new("Dust")
        mesh.from_pydata(verts, [], [(0, 1, 2, 3)])
        ob = bpy.data.objects.new("Dust %02d" % j, mesh)
        col.objects.link(ob)
        ob.data.materials.append(flash if j % 8 else ice)
if os.environ.get("ARC_PLAIN") != "1":
    flow_lines()

bpy.ops.object.camera_add()
camera = bpy.context.object
camera.name = "Arcbolt · " + style
scene.camera = camera
camera.data.lens = 54
camera.location = {"side": (11, 0, 1.6), "front": (0, -10, 1.63)}.get(style, (5.2, -12.8, 4.1))
if style not in ("wide", "share", "side", "front"):
    camera.location = (3.2, -7.7, 3.2)
camera.data.shift_x = -.222 if style in ("wide", "share") else 0
aim(camera, (0, 0, 1.67))
scene.render.filepath = "//export/" + style
# The glint sits only on the emitters and bright polished edges.
graph = bpy.data.node_groups.new(name="Lens · light diffusion", type="CompositorNodeTree")
scene.compositing_node_group = graph
graph.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
render = graph.nodes.new("CompositorNodeRLayers")
render.location = (-380, 30)
glare = graph.nodes.new("CompositorNodeGlare")
glare.location = (0, 30)
glare.inputs["Type"].default_value = "Fog Glow"
glare.inputs["Size"].default_value = .52
glare.inputs["Strength"].default_value = .49
glare.inputs["Threshold"].default_value = .93
glare.inputs["Quality"].default_value = "High"
sink = graph.nodes.new("NodeGroupOutput")
sink.location = (370, 30)
graph.links.new(render.outputs["Image"], glare.inputs["Image"])
graph.links.new(glare.outputs["Image"], sink.inputs["Image"])
print("Cycles device", scene.cycles.device)

if style == "turn":
    scene.frame_start, scene.frame_end, scene.render.fps = 1, 120, 24
    scene.render.filepath = "//frames/"
    for frame in range(1, 122):
        phase = math.tau * (frame - 1) / 120
        assembly.rotation_euler.z = .39 * math.sin(phase)
        assembly.keyframe_insert(data_path="rotation_euler", index=2, frame=frame)
        camera.data.lens = 54 - 1.25 * (1 - math.cos(phase))
        camera.data.keyframe_insert(data_path="lens", frame=frame)
    scene.frame_set(1)
if not draft:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(target / (style + ".blend")), relative_remap=False)
if style == "turn":
    scene.render.filepath = str(target / "frames" / "")
    scene.render.filepath += os.sep
    if draft:
        for frame in [1, 31, 61, 91]:
            scene.frame_set(frame)
            scene.render.filepath = str(target / ("angle-%02d.png" % frame))
            bpy.ops.render.render(write_still=True)
    else:
        scene.frame_start = int(os.environ.get("ARC_FIRST", 1))
        scene.frame_end = int(os.environ.get("ARC_LAST", 120))
        bpy.ops.render.render(animation=True)
else:
    scene.render.filepath = str(target / (style + ("-draft.png" if draft else ".webp")))
    bpy.ops.render.render(write_still=True)
if draft and style == "wide":
    scene.render.resolution_x = scene.render.resolution_y = 750
    scene.render.resolution_percentage = 45
    camera.data.shift_x = 0
    for side, location in [("front", (0, -8, 1.67)), ("side", (8, 0, 1.67))]:
        camera.location = location
        aim(camera, (0, 0, 1.67))
        scene.render.filepath = str(target / (side + "-draft.png"))
        bpy.ops.render.render(write_still=True)
