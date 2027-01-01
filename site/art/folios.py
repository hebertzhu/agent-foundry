"""Arcbolt 5. Paper, glass and anodized aluminium. Units in metres, Z up.
Use a fresh Blender session. Set ARC_OUTPUT to an empty folder and ARC_FORMAT
to wide, square, cover, portrait or turn. The turn has 150 frames. ARC_DRAFT=1 makes a quick proof with two
orthogonal views. ARC_SKETCH=1 uses a simplified blockout.
"""
import math
import os

from pathlib import Path
import bpy
from mathutils import Vector

target = Path(os.environ.get("ARC_OUTPUT", "dist/art")).resolve()
target.mkdir(exist_ok=True, parents=True)
style = os.environ.get("ARC_FORMAT", "wide")
draft = os.environ.get("ARC_DRAFT") == "1"
rough = os.environ.get("ARC_SKETCH") == "1"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.render.engine = "CYCLES"
scene.cycles.samples = 6 if draft else 128
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .12 if draft else .012
scene.cycles.max_bounces = 9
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

scene.world = bpy.data.worlds.new("White daylight")
sky = scene.world.node_tree.nodes.get("Background")
sky.inputs[0].default_value = (.84, .895, 1, 1)
sky.inputs[1].default_value = .29
# Match the horizon to the far field while keeping material reflections.
w=scene.world.node_tree
lens=w.nodes.new("ShaderNodeLightPath")
lens.location=(-800,-130)
tone=w.nodes.new("ShaderNodeBackground")
tone.location=(-430,-320)
tone.inputs[0].default_value=(.94,.97,1,1)
tone.inputs[1].default_value=1.96
sky.location=(-440,80)
sky_mix=w.nodes.new("ShaderNodeMixShader")
w.links.new(lens.outputs['Is Camera Ray'],sky_mix.inputs[0])
w.links.new(sky.outputs[0],sky_mix.inputs[1])
w.links.new(tone.outputs[0],sky_mix.inputs[2])
w.links.new(sky_mix.outputs[0],w.nodes['World Output'].inputs[0])
scene.view_settings.view_transform = "Khronos PBR Neutral"
scene.view_settings.exposure = -.33
scene.render.resolution_percentage = 42 if draft else 100
dims = {"wide": (2560, 1376), "cover": (2304, 960), "square": (1680, 1480), "portrait": (1350, 1680), "share": (2400, 1260)}
scene.render.resolution_x, scene.render.resolution_y = dims.get(style, (1500, 1500))
scene.render.image_settings.file_format = "WEBP" if not draft and style != "turn" else "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.quality = 96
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


silver = material("Aluminium / ice", (.47,.53,.69), .965,.186, grain=246)
edge = material("Diamond cut edge", (.84,.90,.97), .97,.14)
paper = material("Cotton paper", (.92,.948,.98), .06,.31, grain=380)
opal = material("Ceramic / pearl", (.88,.925,1), .36,.23)
navy = material("Annotations / blue ink", (.004,.018,.1), .61,.31)
ink = material("Cobalt enamel", (.002,.032,.79), .42,.195)
flash = material("Bolt / ultramarine", (.0003,.039,.584), .82,.215, .035)
skyblue = material("Cool lining", (.07,.44,1), .33,.21, .22)
cyan = material("Light guide / arctic", (.44,.79,1), .33,.15, 1.8)
glass = material("Fused glass", (.12,.45,1), .08,.095)
pane=glass.node_tree.nodes.get('Principled BSDF')
pane.inputs['Transmission Weight'].default_value=.77
pane.inputs['IOR'].default_value=1.5
pane.inputs["Coat Weight"].default_value=.36
table=material("Porcelain surface",(.948,.966,1),.065,.375)
bpy.ops.mesh.primitive_plane_add(size=900,location=(0,0,0))
ground=bpy.context.object
ground.name="Stage"
ground.data.materials.append(table)
# The distant part of the cyclorama stays bright when the hero is cropped.
surf=table.node_tree
nodes=surf.nodes
geom=nodes.new("ShaderNodeNewGeometry")
geom.location=(-1040,-440)
length=nodes.new("ShaderNodeVectorMath")
length.operation="LENGTH"
length.location=(-830,-440)
surf.links.new(geom.outputs["Position"],length.inputs[0])
fade=nodes.new("ShaderNodeMapRange")
fade.inputs['From Min'].default_value=7
fade.inputs['From Max'].default_value=28
fade.interpolation_type="SMOOTHERSTEP"
fade.location=(-600,-440)
surf.links.new(length.outputs["Value"],fade.inputs[0])
finish=nodes.new("ShaderNodeEmission")
finish.location=(-250,-560)
finish.inputs['Color'].default_value=(.94,.97,1,1)
finish.inputs['Strength'].default_value=1.96
mix=nodes.new("ShaderNodeMixShader")
mix.location=(110,190)
nodes.get("Material Output").location=(350,190)
surf.links.new(fade.outputs[0],mix.inputs[0])
surf.links.new(nodes['Principled BSDF'].outputs[0],mix.inputs[1])
surf.links.new(finish.outputs[0],mix.inputs[2])
surf.links.new(mix.outputs[0],nodes['Material Output'].inputs[0])

if rough:
    slab("Arch",arch,-.34,.59,opal,.01)
    slab("Flash",bolt,-.656,-.36,ink,.01)
else:
    slab("01 / enamel face",arch,-.34,-.16,flash,.038,skyblue)
    slab("02 / edge",arch,-.158,-.128,edge,.008)
    slab("03 / printed core",arch,-.124,-.082,ink,.009,skyblue)
    slab("04 / glass",arch,-.080,.072,glass,.018)
    slab("05 / light guide",arch,.077,.102,cyan,.007)
    for k in range(10):
        y=.106 + k*.039
        slab("06 / leaf %02d"%k,arch,y,y+.033,paper if k not in (0,5,9) else ink,.007)
    slab("07 / hinge",arch,.499,.542,navy,.008,edge)
    slab("08 / spine",arch,.543,.65,silver,.031,edge)
    slab("09 / backing",arch,.655,.705,ink,.014,skyblue)
    slab("Flash / spacer",bolt,-.415,-.353,navy,.014,edge)
    slab("Flash / light guide",bolt,-.452,-.418,cyan,.011)
    slab("Flash / glass",bolt,-.535,-.456,glass,.014)
    slab("Flash / front",bolt,-.68,-.538,silver,.037,edge)
    # Clear faces retain the blue edge bevel.
softbox("Fill / sky", (-4.2,-4.0,7.1),320,5.6,2.1,(1.,.98,.96))
softbox("Periwinkle", (6.2,-2.8,5.),490,2.,5.,(.38,.60,1))
softbox("Strip",(-.2,.65,8.5),780,8,2.6,(.89,.94,1))
softbox("Rim", (0,6.1,6.8),1650,7.,5.8,(.94,.97,1))
softbox("Edge",(-4,1.3,1.2),125,.8,2.6,(.18,.32,1))
softbox("Key",(-3.9,-6.8,2.46),230,5.7,.28,(1,1,1))
# A sequence of paper-thin ribbons with a quarter twist behind the mark.
def wave_point(u, v):
    ridge=math.exp(-((u-3.7)/2.75)**2)
    left=math.exp(-((u+2.35)/1.52)**2)
    depth=-2.24 - 1.72*ridge + (v-.5)*(.7+1.68*(1.-ridge)) + 1.23*(math.sqrt((u+1.93)**2+.35)-u-1.93)
    z=.025 + ridge*(1.22+1.74*v) + left*(.38+.48*v)
    z+=.36*math.exp(-((u-.92-v*1.1)/1.3)**2)
    return (.886*u + .463*depth,.463*u-.886*depth,z)

def strip(name,func,start,end,r,s,mat,count=210):
    mesh=bpy.data.meshes.new(name)
    verts=[func(start+(end-start)*k/count,v) for k in range(count+1) for v in (r,s)]
    faces=[(i,i+2,i+3,i+1) for i in range(0,2*count,2)]
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(mat)
    for poly in mesh.polygons:poly.use_smooth=True
    return obj

if not rough:
    for k in range(51):
        v=k/50
        ratio=.72 if k%10 else 1.05
        mat=paper
        if k%10==0 or k%10==1 or k>46: mat=ink
        elif k%10==5: mat=skyblue
        elif k%10==6: mat=edge
        obj=strip("Filament %02d"%k, wave_point, -10.,8.,v,v+.015*ratio,mat)
        solid=obj.modifiers.new("Paper","SOLIDIFY")
        solid.thickness=.008 if k%10 else .014
        solid.offset=0

    # Another band in front of the plinth. The low point keeps the bolt clear.
    def fore(u,v):
        lift = math.exp(-((u-3.85)/1.52)**2)
        depth=3.06-.18*u+1.67*(v-.5)+.13*math.sin(1.5*u-1.6*v)+.27*math.cos(u+2.25)
        z=.055+lift*(1.73-.52*v)+.31*math.exp(-((u+1.65)/1.32)**2)
        return (.886*u+.463*depth,.463*u-.886*depth,z)
    for k in range(52):
        v=k/52
        mat=paper if k%10>=2 else (skyblue if k%10==1 else ink)
        strip("Foil %02d"%k,fore,-7.,6.,v,v+.0148,mat,250)


    def signal(name, p, radius, surface):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=42,ring_count=24,radius=radius,location=p)
        obj=bpy.context.object
        obj.name=name
        for poly in obj.data.polygons:poly.use_smooth=True
        obj.data.materials.append(surface)

    # Glass and aluminium markers give a sense of scale to the paper.
    for j,(fn,u,v,size,m) in enumerate([
        (wave_point,2.52,.83,.089,glass),
        (wave_point,2.97,.59,.049,edge),
        (wave_point,-2.14,.36,.065,ink),
        (fore,1.04,.15,.076,glass),
        (fore,1.44,.15,.032,edge),
        (fore,-1.69,.55,.033,silver),
    ]):
        signal("Marker %02d"%j,Vector(fn(u,v))+Vector((0,0,size*.9)),size,m)

softbox("Backdrop", (-10,28,8.),17100,57,27,(.94,.965,1),(-10,28,0))
softbox("Glint",(-3.88,-8.25,.18),43,6.7,.44,(.70,.81,1),(0.,0.,1.4))
softbox("Window", (-5,-5,1.1),96,2.2,9.,(.82,.88,1))
bpy.ops.object.camera_add()
cam=bpy.context.object
cam.name="Arcbolt / "+style
scene.camera=cam
cam.data.lens=64.
cam.data.clip_end=1600.
cam.location=(7.8,-14.92,5.85)
aim(cam,(0,0,1.72))
cam.data.shift_x=-.206
if style=="cover":
    cam.location*=1.22
    aim(cam,(0,0,1.72))
    cam.data.shift_x=-.227
elif style not in ("wide","cover","share"):
    cam.location=(4.65,-9.62,4.31) if style=="square" else (5.55,-12.,5.11)
    aim(cam,(0,0,1.72))
    cam.data.shift_x=0
if style == "turn":
    scene.render.resolution_x, scene.render.resolution_y = 1280, 1128
    scene.render.fps = 30
    scene.frame_start, scene.frame_end = 1, 150
    scene.cycles.samples = 6 if draft else 56
    scene.cycles.adaptive_threshold = .1 if draft else .021
    scene.cycles.use_animated_seed = False
    scene.render.image_settings.compression = 22
    for frame in range(1, 151):
        u = (frame - 1) / 149
        eased = 1 - (1 - u) ** 2.28
        angle = math.radians(6 + 21.5 * eased)
        radius = 10.3 + .76 * eased
        cam.location = (radius * math.sin(angle), -radius * math.cos(angle), 2.68 + 1.66 * eased)
        aim(cam, (0, 0, 1.72))
        for prop in ("location", "rotation_euler"):
            cam.keyframe_insert(prop, frame=frame, group="Product arc")
    scene.frame_set(1)
# Animations and variations are generated in independent sessions.
def output(stem):
    extension=".png" if draft else ".webp"
    scene.render.filepath=str(target/(stem+extension))
    bpy.ops.render.render(write_still=True)

if not draft:
    scene.render.filepath="//renders/"+style
    bpy.context.preferences.filepaths.save_version=0
    # Factory workspaces can include the author's local Documents folder.
    for screen in bpy.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type == "FILE_BROWSER" and space.params is not None:
                    space.params.directory = b"//"
    bpy.ops.wm.save_as_mainfile(filepath=str(target/(style+".blend")),relative_remap=False,compress=True)
print("Device:",scene.cycles.device)
if style == "turn":
    frames = (1, 26, 75, 150) if draft else range(1,151)
    for frame in frames:
        scene.frame_set(frame)
        scene.render.filepath = str(target / ("turn%04d.png" % frame))
        bpy.ops.render.render(write_still=True)
else:
    output(style)
if draft and style=="wide":
    scene.render.resolution_x=scene.render.resolution_y=960
    cam.data.shift_x=0
    for name,p in [("front",(0,-9,1.74)),("side",(9,0,1.74))]:
        cam.location=p
        aim(cam,(0,0,1.74))
        output(name)
