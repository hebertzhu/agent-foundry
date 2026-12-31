"""Arcbolt 4 · studio mark. Run inside Blender or bpy 5.3.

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
dims = {"wide": (2400, 1320), "share": (2400, 1260), "turn": (1440, 1440)}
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

silver = material("01 · Brushed silver", (.35, .405, .51), .91, .285, grain=224)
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
softbox("Cobalt return", (4.6, .94, 2.45), 540, 2, 4, (.045, .20, 1))
softbox("Edge light", (3, -2.5, 5.8), 530, 1.2, 3, (.41, .61, 1))
softbox("Bounced blue", (-2.9, .9, .9), 84, .64, 2, (.018, .12, 1))
softbox("Grazing light", (.7, -1.7, .42), 20, .95, .18, (.05, .23, 1), (0, 0, .03))

# A tilted cable loop with segmented timing lights and a corresponding footprint.
def orbit():
    col = bpy.data.collections.new("Orbit · paths and timing lights")
    scene.collection.children.link(col)
    dim = material("08 · Indigo", (.006, .038, .48), .52, .35, 1.24)
    cold = material("09 · Sky", (.002, .14, 1), .12, .24, 4.4)
    hot = material("10 · Flame", (1, .161, .021), .14, .22, 5.2)
    tracer = material("11 · Tracer", (.04, .52, 1), .16, .3, 12)
    guide = material("12 · Anodized", (.016, .045, .125), .88, .22, .16)
    def line(name, points, radius, surface, ends=.04):
        data = bpy.data.curves.new(name, "CURVE")
        data.dimensions = "3D"
        data.bevel_depth = radius
        data.bevel_resolution = 1 if draft else 2
        spline = data.splines.new("POLY")
        spline.points.add(len(points)-1)
        for i, p in enumerate(points):
            spline.points[i].co = (*p, 1)
            at = min(i, len(points) - 1 - i)/(len(points)-1)
            spline.points[i].radius = min(1., at / ends) if ends else 1
        obj = bpy.data.objects.new(name, data)
        col.objects.link(obj)
        obj.data.materials.append(surface)
        return obj
    def arc(name, fn, start, end, num, radius, mat, fade=.04):
        return line(name, [fn(start+(end-start)*i/num) for i in range(num+1)], radius, mat, fade)

    # The crest rises behind the chassis. The low part passes before the bolt.
    def point(t, v=0):
        r = 3.20 + .12*v
        x, y = r*math.cos(t), .82*r*math.sin(t)
        z = 1.94 + .85*math.cos(t) + 1.28*math.sin(t) + .12*v*math.sin(2*t+.5)
        return (x, y+.12, z)
    for j in range(25):
        v = (j-12)/6
        path = lambda x: point(x,v)
        power = .005 if j in (0,12,24) else .0025
        arc("Far path %02d"%j,path,-.12,math.pi+1.08,300,power,
            cold if j in (0,11,23) else dim,.105)
        if j%2 == 0:
            arc("Sweep %02d"%j,path,math.pi+.8,math.tau-.23,200,power*.68,
                cold if j in (4,18) else dim,.17)
    for n in range(75):
        t=rng.uniform(-2.65,2.98)
        v=rng.uniform(-2.25,2.25)
        length=rng.uniform(.014,.16)
        if -1.7<t<-.85: continue
        arc("Pulse %02d"%n,lambda x:point(x,v),t,t+length,10,
            rng.uniform(.0028,.0075), (hot if n%7==0 else tracer if n%4==0 else cold),.25)
    # Animate short physical curves, including their reflections. The last
    # keyed frame matches the first and is excluded from the exported cycle.
    if style == "turn":
        for number, (v, offset, length, glow) in enumerate([
                (-1.45, -.42, .26, tracer), (.16, 1.51, .11, hot), (1.6, 3.55, .20, ice)]):
            path = lambda t: point(t, v)
            orb = arc("Runner %02d"%number, path, offset-length, offset, 14,
                      .010 if number != 1 else .007, glow, .31)
            for k, p in enumerate(orb.data.splines[0].points):
                p.radius *= .12+.95*(k / 14)
                for frame in range(1,122,2):
                    a = offset+math.tau*(frame-1)/120+length*(k/14-1)
                    p.co = (*path(a),1)
                    p.keyframe_insert(data_path="co",frame=frame)
    for j in range(14):
        r = 2.12 + j**1.3*.06
        path = lambda x: (r*math.cos(x),r*math.sin(x),.008)
        arc("Lathe %02d"%j,path,0,math.tau,400,
            .005 if j==3 else .003,dim if j in (3,4,7) else guide,0)
    for j in range(120):
        angle = math.tau*j/120
        length = .105 if j%5==0 else .045
        line("Tick %03d"%j,[(x*math.cos(angle),x*math.sin(angle),.01)
            for x in (2.49,2.49+length)],.004,cold if j%10==0 else dim,0)
    for j in range(120):
        t=rng.uniform(-2.85,3.1)
        x, y, z=point(t,rng.uniform(-3,3))
        z+=rng.uniform(-.12,.17) + (.2 if y<0 else 1.)*rng.expovariate(1.95)
        d=rng.uniform(.002,.013)
        line("Mote %03d"%j,[(x-d,y,z),(x+d,y,z+d)],d*.65,
            hot if j%17==0 else cold if j%3 else ice,0)

if os.environ.get("ARC_PLAIN") != "1":
    orbit()

softbox("Amber rim", (-3.7, 1.1, 2.85), 392, .37, 3.52, (1, .18, .028))
bpy.ops.object.camera_add()
camera = bpy.context.object
camera.name = "Arcbolt · " + style
scene.camera = camera
camera.data.lens = 54
camera.location = {"side": (11, 0, 1.6), "front": (0, -10, 1.63)}.get(style, (5.85, -13.9, 4.75))
if style not in ("wide", "share", "side", "front"):
    camera.location = (4.38, -8.9, 3.62)
camera.data.shift_x = -.205 if style in ("wide", "share") else 0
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
        assembly.rotation_euler.z = .33 * math.sin(phase)
        assembly.keyframe_insert(data_path="rotation_euler", index=2, frame=frame)
        camera.data.lens = 54 + 1.05 * (1 - math.cos(phase))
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
