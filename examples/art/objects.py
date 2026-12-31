"""Arcbolt workshop. Build the editable radio and catalogue scenes with Blender 5.3.

Run with the standalone bpy package. All design dimensions are in mm.
The front is -Y in Blender and +Z after glTF conversion. The GLB stores metres.
"""

import argparse
import math
from math import sin, cos, pi, tau, radians
from pathlib import Path
import sys

import bpy
import bmesh
from mathutils import Vector, Euler

S = 0.001
scene = None
parent = None
groups = {}
materials = {}


def vec(xyz):
    return Vector(xyz) * S


def srgb(hex_code):
    def channel(val):
        u = val / 255
        return u / 12.92 if u <= 0.04045 else ((u + 0.055) / 1.055) ** 2.4

    return tuple(channel(v) for v in bytes.fromhex(hex_code)) + (1,)


def material(name, color, metal=0, rough=0.39, glow=0):
    m = bpy.data.materials.new(name)
    if not m.node_tree:
        m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    m.diffuse_color = bs.inputs["Base Color"].default_value = srgb(color)
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = rough
    if glow:
        bs.inputs["Emission Color"].default_value = srgb(color)
        bs.inputs["Emission Strength"].default_value = glow
    materials[name] = m
    return m


def paint(name, hex_code):
    m = materials[name]
    m.diffuse_color = srgb(hex_code)
    m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = srgb(hex_code)


def reset():
    global scene, parent
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.length_unit = "MILLIMETERS"
    parent = None
    groups.clear()
    materials.clear()
    material("Powder", "E5DFD2", 0.12, 0.36)
    material("Edge", "D9D2BE", 0.19, 0.34)
    material("Rubber", "242628", 0.02, 0.63)
    material("Ink", "15181A", 0.03, 0.49)
    material("Black", "080A0C", 0.02, 0.74)
    material("Mesh", "454A4B", 0.68, 0.35)
    material("Dark", "33363B", 0.41, 0.27)
    material("Nickel", "BFC5C7", 0.84, 0.25)
    material("Alloy", "E6E5DE", 0.69, 0.31)
    material("Brass", "CB975A", 0.72, 0.3)
    material("Signal", "FF4A10", 0.06, 0.32)
    material("Cord", "F34911", 0, 0.64)
    material("Stitch", "F88B45", 0, 0.56)
    material("LCD", "111D1E", 0.26, 0.21)
    material("Glow", "FFE8AC", 0.04, 0.29, 1.5)
    material("Glass", "8DDFDA", 0.28, 0.18)
    material("Circuit", "195854", 0.35, 0.4)
    material("Ribbon", "B36E3B", 0.58, 0.37)


def part(name):
    global parent
    if name not in groups:
        obj = bpy.data.objects.new(name, None)
        obj.empty_display_type = "PLAIN_AXES"
        obj.empty_display_size = 0.01
        scene.collection.objects.link(obj)
        groups[name] = obj
    parent = groups[name]


def finish(obj, pos, mat, angle=(0, 0, 0)):
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.data.materials.append(materials[mat])
    obj.location = vec(pos)
    obj.rotation_euler = angle
    return obj


def mesh(name, verts, faces, pos, mat, angle=(0, 0, 0), bevel=0, smooth=False, fix=True, segments=3):
    data = bpy.data.meshes.new(name)
    data.from_pydata([vec(p) for p in verts], [], faces)
    data.update()
    if fix:
        bm = bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(data)
        bm.free()
    if smooth:
        for face in data.polygons:
            face.use_smooth = True
        data.set_sharp_from_angle(angle=radians(33))
    obj = finish(bpy.data.objects.new(name, data), pos, mat, angle)
    if bevel > 0:
        mod = obj.modifiers.new("Edge radius", "BEVEL")
        mod.width = bevel * S
        mod.segments = segments
        mod.limit_method = "ANGLE"
        mod.harden_normals = True
        mod = obj.modifiers.new("Faces", "WEIGHTED_NORMAL")
        mod.keep_sharp = True
    return obj


def box(name, p, dims, mat, r=0, angle=(0, 0, 0), segments=3):
    x, y, z = (a / 2 for a in dims)
    verts = [(u * x, v * y, w * z) for w in (-1, 1) for v in (-1, 1) for u in (-1, 1)]
    faces = [(0, 1, 3, 2), (6, 7, 5, 4), (0, 4, 5, 1), (1, 5, 7, 3), (3, 7, 6, 2), (2, 6, 4, 0)]
    return mesh(name, verts, faces, p, mat, angle, r, True, segments=segments)


def band_faces(count, sections, closed=False):
    result = []
    for i in range(sections if closed else sections - 1):
        a = i * count
        b = ((i + 1) % sections) * count
        for j in range(count):
            k = (j + 1) % count
            result.append((a + j, a + k, b + k, b + j))
    if not closed:
        result.append(tuple(reversed(range(count))))
        result.append(tuple(range((sections - 1) * count, sections * count)))
    return result


front = (pi / 2, 0, 0)
side = (0, pi / 2, 0)
up = (0, 0, 0)


def turn(name, p, profile, mat, n=64, angle=front, bevel=0, closed=False):
    # (radius, axial distance) rings. Increasing distance points toward the viewer.
    verts = [(r * cos(tau * j / n), r * sin(tau * j / n), z) for r, z in profile for j in range(n)]
    return mesh(name, verts, band_faces(n, len(profile), closed), p, mat, angle, bevel, True)


def disc(name, p, r, depth, mat, b=0.1, n=48, a=front):
    return turn(name, p, [(r, -depth / 2), (r, depth / 2)], mat, n, a, b)


def ring(name, p, outer, inner, depth, mat, b=0.1, n=72, a=front):
    h = depth / 2
    return turn(name, p, [(outer, -h), (outer, h), (inner, h), (inner, -h)], mat, n, a, b, True)


def casing(name, p, rings, mat, angle=up):
    # Axial sections with a fixed vertex count to retain clean rim topology.
    verts = []
    for w, h, r, y in rings:
        for j, (dx, dz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            for i in range(11):
                t = (j + i / 10) * pi / 2
                verts.append((dx * (w / 2 - r) + r * cos(t), y, dz * (h / 2 - r) + r * sin(t)))
    return mesh(name, verts, band_faces(44, len(rings)), p, mat, angle, 0, True)


def wire(name, points, r, mat, loop=False, soft=False):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 8
    curve.bevel_depth = r * S
    curve.bevel_resolution = 2
    curve.use_fill_caps = True
    if soft:
        path = curve.splines.new("BEZIER")
        path.bezier_points.add(len(points) - 1)
        for v, p in zip(path.bezier_points, points):
            v.co = vec(p)
            v.handle_left_type = v.handle_right_type = "AUTO"
    else:
        path = curve.splines.new("POLY")
        path.points.add(len(points) - 1)
        for v, p in zip(path.points, points):
            v.co = (*vec(p), 1)
    path.use_cyclic_u = loop
    return finish(bpy.data.objects.new(name, curve), (0, 0, 0), mat)


def label(name, text, p, height, mat="Ink", angle=front, spacing=1.06):
    curve = bpy.data.curves.new(name, "FONT")
    curve.body = text
    curve.align_x = curve.align_y = "CENTER"
    curve.space_character = spacing
    curve.size = height * S
    curve.resolution_u = 3
    return finish(bpy.data.objects.new(name, curve), p, mat, angle)


def screw(p, d=1.5, angle=front, mat="Nickel", phase=0.5):
    disc("Fastener", p, d, 0.52, mat, 0.11, 20, angle)
    for a in [phase, phase + pi / 2]:
        rot = Euler(angle).to_matrix()
        pt = Vector(p) + rot @ Vector((0, 0, 0.28))
        box(
            "Drive", pt, (d * 1.25, 0.31, 0.08), "Ink", 0, (rot @ Euler((0, 0, a)).to_matrix()).to_euler()
        )


def enclosure():
    part("shell")
    casing(
        "Hollow enclosure",
        (0, 0, 0),
        [
            (174, 102, 9, 34),
            (181, 109, 12.5, 33.1),
            (186, 114, 15, 30.6),
            (188, 116, 16, 26.1),
            (188, 116, 16, -23),
            (187, 115, 15.5, -24),
            (180, 108, 12, -24),
            (179, 107, 11.5, -23),
            (179, 107, 11.5, 23.1),
            (177, 105, 10.5, 26.7),
            (171, 99, 7.5, 28.3),
        ],
        "Powder",
    )
    for x in (-74, 74):
        for z in (-45, 45):
            disc("Socket", (x, 6, z), 3.6, 44, "Edge", 0.3, 24)
            disc("Insert", (x, -16, z), 2.5, 1, "Brass", 0.1, 20)
            disc("Thread", (x, -16.51, z), 1.54, 0.2, "Ink", 0.06, 16)
            screw((x, 34, z), 1.9, (-pi / 2, 0, 0))
        box("Foot", (x, -2, -58.65), (19, 39, 2.4), "Rubber", 1)
    # Telescopic aerial in its closed clips.
    for x in [-71, -4]:
        box("Clip", (x, 10, 59), (8, 9, 4), "Edge", 1.6)
    disc("Aerial", (-36, 10, 62.4), 2.3, 93, "Nickel", 0.2, 40, side)
    for i, x in enumerate([-79, -73, -63, 8.4]):
        disc("Section", (x, 10, 62.4), 2.75, 3, "Alloy" if i < 3 else "Dark", 0.28, 32, side)
    disc("Tip", (-82, 10, 62.4), 2.98, 4, "Ink", 1, 32, side)
    # Top controls.
    box("Keys", (43, -4, 58), (77, 17, 1.4), "Rubber", 0.6)
    for i, x in enumerate([18, 43, 68]):
        box("Key", (x, -4, 60.1), (23, 14.2, 4), "Signal" if i == 2 else "Dark", 1.65, segments=5)
        label("Label", ["-", "+", "O"][i], (x, -4, 62.18), 6, "Ink" if i == 2 else "Alloy", up)
    label("Key guide", "VOL                         ON", (43, -16.5, 58.07), 3.4, "Ink", up)
    # USB-C, jack, side markings.
    disc("Sleeve", (94, -2, -15), 5.2, 0.6, "Rubber", 0.2, 40, side)
    ring("Line out", (94.5, -2, -15), 3.45, 2, 0.72, "Nickel", 0.1, 32, side)
    disc("Line out", (94.54, -2, -15), 2.1, 0.25, "Black", 0.05, 32, side)
    box("USB recess", (94, 0, -35), (0.8, 14, 6), "Dark", 0.38)
    box("Port", (94.5, 0, -35), (0.3, 10, 3.8), "Black", 0.12)
    box("Tongue", (94.72, 0, -35), (0.25, 7.4, 1.2), "Nickel", 0.11)
    for word, z in [("AUX", -23.5), ("5 V", -41)]:
        label("Ports", word, (94.25, -2, z), 2.7, "Ink", (pi / 2, 0, pi / 2))
    for j in range(9):
        box("Vent", (-94, 7 - 3 * j, 2), (0.34, 1.15, 46), "Mesh", 0.14)
    box("Service panel", (0, 34, 0), (111, 1.6, 67), "Edge", 0.66)
    box("Data plate", (0, 35, 2), (94, 1, 40), "Dark", 0.49)
    for x in [-47, 47]:
        for z in [-26, 26]:
            screw((x, 34.74, z), 1.48, (-pi / 2, 0, 0))
    for word, z, size in [
        ("V E L A    /   0 1", 9, 9),
        ("FM RECEIVER     87.5 - 108.0 MHz", -1, 3.6),
        ("CONCEPT      AB - 04      5 V DC", -9, 3.3),
    ]:
        label("Marking", word, (0, 35.59, z), size, "Alloy", (pi / 2, 0, pi))

    part("strap")
    box("Anchor", (95, 9, 33), (8, 10, 12), "Dark", 2)
    for i in range(2):
        wire(
            "Lanyard",
            [(96, 9, 36 - i * 6), (105, 10, 39 - i * 11), (111, 11, 33 - i * 6), (113, 11, 29 - i * 5)],
            1.4,
            "Cord",
            soft=True,
        )
    # Continuous webbing loop with a stitched selvedge and a dark sliding keeper.
    pts = [
        (111, 11, 28),
        (127, 13, 17),
        (133, 12, -2),
        (130, 9, -26),
        (123, 6, -43),
        (112, 4, -47),
        (104, 3, -37),
        (105, 4, -17),
        (110, 7, 13),
    ]
    for j in range(7):
        wire(
            "Woven tape",
            [(x, y + (j - 3) * 1.19, z) for x, y, z in pts],
            0.93,
            "Stitch" if j in (0, 6) else "Cord",
            True,
            True,
        )
    box("Keeper", (112.4, 10, 25.5), (13, 13, 13.5), "Rubber", 2, (0, -0.37, 0.05))
    for j in range(-1, 2):
        box(
            "Groove",
            (112.4 + j * 2.45, 3.42, 25.5 + j * 0.97),
            (1.1, 0.64, 8),
            "Mesh",
            0.25,
            (0, -0.37, 0.05),
        )


def circuits():
    part("board")
    box("FR4", (0, -7, 0), (169, 2.4, 94), "Circuit", 1.13)
    for x in (-74, 74):
        for z in (-42, 42):
            disc("PCB pad", (x, -8.35, z), 3.8, 0.43, "Brass", 0.14, 32)
            screw((x, -8.65, z), 2)
    # Cells and terminals on the reverse.
    for i in range(4):
        x = 34 - i * 23
        disc("Cell", (x, 5, 0), 9, 68, "Signal" if i == 1 else "Dark", 1, 32, up)
        for z in [-34, 34]:
            disc("Cell cap", (x, 5, z), 8.9, 2, "Nickel", 0.34, 32, up)
        for z in [-22, 22]:
            disc("Seal", (x, 5, z), 9.2, 2.2, "Rubber", 0.12, 32, up)
    for z in [-37.5, 37.5]:
        box("Battery tray", (0, 5, z), (106, 20, 4), "Rubber", 0.8)
    for z in range(-22, 23, 4):
        wire(
            "Audio trace",
            [(-71, -8.29, z), (-7, -8.29, z), (12, -8.29, z + 11), (53, -8.29, z + 11)],
            0.24,
            "Brass",
        )
    for i, (x, z, r) in enumerate([(42, 14, 25), (15, -15, 15), (68, -12, 17), (-20, 32, 10)]):
        box("Processor", (x, -10.05, z), (r, 3.6, r), "Ink", 0.5)
        for j in range(7):
            for sign in (-1, 1):
                box(
                    "Contact",
                    (x + sign * (r / 2 + 0.7), -9.1, z + (j - 3) * r / 8),
                    (2.55, 1, r * 0.055),
                    "Nickel",
                )
        label("Board text", "V %02d" % i, (x, -11.93, z), r * 0.23, "Alloy")
    for x in [-62, -52, -42, 31, 41, 51]:
        disc("Capacitor", (x, -12, -33), 3.74, 7, "Rubber", 0.35, 20)
        disc("Cap", (x, -15.6, -33), 3.15, 0.42, "Alloy", 0.1, 20)
    box("Header", (0, -10.55, 39), (45, 5, 7), "Ink", 0.42)
    for j in range(17):
        box("Pin", (-20 + 2.5 * j, -13.5, 39), (1.4, 2.1, 3.6), "Brass", 0.16)
    label("Board text", "VELA / AUDIO  REV. 01", (-34, -8.39, -41), 3, "Alloy")

    part("driver")
    p = (-35, 0, 0)
    disc("Magnet", (-35, -13.1, 0), 21, 6, "Dark", 0.68)
    ring("Basket", (-35, -17, 0), 44, 36, 4, "Nickel", 0.5)
    for x in [-35, 35]:
        for z in [-35, 35]:
            box("Ear", (x - 35, -17, z), (11, 3, 11), "Dark", 0.85, (0, 0.785, 0))
            screw((x - 35, -18.57, z), 2)
    turn("Cone", p, [(42, 16), (42, 20), (36, 20.1), (32, 19.6), (14, 15), (10, 14.9)], "Rubber", 80)
    turn(
        "Surround",
        p,
        [(40, 19), (40, 20.3), (39, 21.2), (37, 22.1), (35, 22.5), (33, 22.1), (31.5, 20.9), (31, 19)],
        "Ink",
        80,
        closed=True,
    )
    turn("Phase plug", p, [(15, 14.5), (15, 17), (13, 19), (9, 20.5), (5, 21.3), (2, 21.6)], "Dark", 64)
    ring("Coil", (-35, -19.45, 0), 43, 42, 0.7, "Ribbon")
    for i in [-1, 1]:
        wire(
            "Lead",
            [(4, -15, i * 9), (10, -18, i * 11), (15, -16, i * 15), (18, -13, i * 18)],
            0.75,
            "Signal" if i == 1 else "Ink",
            soft=True,
        )


def screen():
    part("face")
    seal = casing("Seal", (0, 0, 0), [(184, 112, 14, -23.7), (184, 112, 14, -25.4)], "Rubber")
    plate = casing(
        "Faceplate",
        (0, 0, 0),
        [
            (186, 114, 15, -25),
            (187.4, 115.4, 15.7, -26.2),
            (187.4, 115.4, 15.7, -28.8),
            (186.8, 114.8, 15.4, -31),
            (184, 112, 14, -33.2),
            (181, 109, 12.5, -34),
        ],
        "Powder",
    )
    opening = disc("Tool", (-35, -28, 0), 43, 22, "Ink", 0, 96)
    for obj in (seal, plate):
        mod = obj.modifiers.new("Speaker opening", "BOOLEAN")
        mod.object = opening
        mod.operation = "DIFFERENCE"
        mod.solver = "EXACT"
    opening.hide_render = True
    opening.hide_set(True)
    # Display is a separate glass pane. The browser draws live digits on its surface.
    casing("Bezel", (51, 0, 29), [(65, 24, 5, -33.9), (65, 24, 5, -34.7), (63, 22, 4, -35.5)], "Ink")
    casing("Display", (51, 0, 29), [(61, 20, 3, -35.3), (60, 19, 2.5, -35.88)], "LCD")
    label("Digits", "98.6", (50, -35.97, 29), 16, "Glow")
    label("FM", "FM", (28, -35.97, 29.8), 5, "Glow")
    label("Unit", "MHz", (71.7, -35.97, 27), 4, "Glow")
    for i in range(4):
        box("Level", (67 + i * 2.35, -36, 32.4 + i * 0.4), (1.48, 0.1, 1.54 + i * 0.8), "Glow")
    label("Model", "V E L A     /     0 1", (37.7, -34.14, 47.3), 5.25, "Ink")
    label("Band", "F M", (75, -34.14, 47.3), 4.7, "Ink")
    disc("Status rim", (63.9, -34.21, 47.5), 1.75, 0.44, "Ink", 0.13, 32)
    disc("Status", (63.9, -34.54, 47.5), 1.36, 0.7, "Signal", 0.17, 32)
    for x in (-81,):
        for z in (-46, 46):
            screw((x, -34.08, z), 1.4, mat="Dark")


def controls():
    part("face")
    x, z = 51, -15.8
    disc("Encoder recess", (x, -34.5, z), 24.3, 2.65, "Dark", 0.62, 80)
    ring("Inner bezel", (x, -36.05, z), 23.95, 20.7, 1.45, "Ink", 0.48)
    disc("Encoder", (x, -37, z), 5.25, 5, "Nickel", 0.58, 40)
    disc("Spindle", (x, -39, z), 2.7, 7, "Brass", 0.28, 20)
    for i in range(41):
        a = radians(-135 + i * 6.75)
        h = 5 if i % 5 == 0 else 2.4
        r = 25.6 + h / 2
        box(
            "Index",
            (x + sin(a) * r, -34.16, z + cos(a) * r),
            (0.9 if i % 5 == 0 else 0.44, 0.25, h),
            "Ink",
            0.05,
            (0, a, 0),
            2,
        )
    label("Tuning", "T U N I N G", (x, -34.2, -46.9), 4, "Ink")
    part("dial")
    disc("Hub", (x, -41, z), 19.7, 11, "Nickel", 0.7, 80)
    ring("Milled edge", (x, -45.7, z), 19.9, 18.7, 1.9, "Alloy", 0.28, 80)
    disc("Dial face", (x, -46.47, z), 18.9, 0.92, "Alloy", 0.32, 80)
    for i in range(68):
        a = tau * i / 68
        box(
            "Flute",
            (x + 19.7 * sin(a), -40.4, z + 19.7 * cos(a)),
            (0.96, 8.05, 0.84),
            "Alloy",
            0.18,
            (0, a, 0),
            2,
        )
    for k in [13.7, 14.1, 14.5]:
        ring("Machined line", (x, -46.94, z), k, k - 0.11, 0.06, "Nickel", 0, 64)
    box("Needle", (x, -47.28, z + 14.44), (2.4, 0.58, 9.3), "Signal", 0.23)
    box("Needle edge", (x, -44.7, z + 19.8), (2.4, 4, 0.57), "Signal", 0.18)


def speaker():
    part("face")
    ring("Support", (-35, -34.6, 0), 48.92, 42.98, 2.45, "Dark", 0.6, 96)
    ring("Chamfer", (-35, -35.76, 0), 48.34, 45.6, 1.8, "Alloy", 0.55, 96)
    part("grille")
    ring("Trim", (-35, -37.8, 0), 47.75, 42.93, 4.1, "Mesh", 0.7, 96)
    ring("Light catch", (-35, -39.72, 0), 46.84, 46.35, 0.43, "Nickel", 0.1, 96)
    disc("Acoustic fabric", (-35, -36.86, 0), 45.2, 0.84, "Black", 0.37, 96)
    # Open perforations built from a staggered honeycomb of short tapered bores.
    verts = []
    faces = []
    pitch = 3.65
    for j in range(-15, 16):
        for i in range(-13, 14):
            x = (i + 0.5 * (j % 2)) * pitch
            z = j * pitch * math.sqrt(3) / 2
            if x * x + z * z > 45**2:
                continue
            off = len(verts)
            for r, y in [(None, -39.79), (1.33, -39.79), (1.17, -39.51), (1.17, -37.64)]:
                for k in range(12):
                    t = k * pi / 6
                    radius = r or (pitch / math.sqrt(3) if k % 2 else pitch / 2)
                    verts.append((x + radius * cos(t), y, z + radius * sin(t)))
            for row in range(3):
                for k in range(12):
                    a = off + row * 12 + k
                    b = off + row * 12 + (k + 1) % 12
                    faces.append((a, b, b + 12, a + 12))
    obj = mesh("Perforated steel", verts, faces, (-35, 0, 0), "Mesh", fix=False)
    obj.data.materials.append(materials["Ink"])
    for poly in obj.data.polygons:
        if poly.index % 36 >= 24:
            poly.material_index = 1
    # The small badge is mechanically attached to the moving grille.
    box("ID strip", (-35, -40.34, -32.6), (17, 1.3, 6.6), "Signal", 0.6)
    label("ID", "V / 01", (-35, -41.07, -32.6), 4.6, "Ink", front, 1.1)


def make_radio():
    reset()
    enclosure()
    circuits()
    screen()
    controls()
    speaker()


def lighting(gpu):
    global parent
    parent = None
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.max_bounces = 5
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    if gpu:
        p = bpy.context.preferences.addons["cycles"].preferences
        p.compute_device_type = "OPTIX"
        p.refresh_devices()
        for d in p.devices:
            d.use = d.type == "OPTIX"
        if any(d.use for d in p.devices):
            scene.cycles.device = "GPU"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.color = (0.49, 0.53, 0.56)
    for i, (p, energy, w, h, temperature) in enumerate(
        [
            ((-0.34, -0.38, 0.38), 5.5, 0.52, 0.33, (1, 0.915, 0.81)),
            ((0.42, -0.2, 0.14), 2.1, 0.29, 0.49, (0.87, 0.93, 1)),
            ((0.17, 0.43, 0.3), 6.8, 0.42, 0.22, (0.8, 0.91, 1)),
            ((-0.16, -0.25, -0.12), 0.45, 0.42, 0.15, (1, 0.94, 0.87)),
        ]
    ):
        data = bpy.data.lights.new("Strip %s" % i, "AREA")
        data.energy = energy
        data.shape = "RECTANGLE"
        data.size = w
        data.size_y = h
        data.color = temperature
        light = bpy.data.objects.new(data.name, data)
        scene.collection.objects.link(light)
        light.location = p
        light.rotation_euler = (-Vector(p)).to_track_quat("-Z", "Y").to_euler()
    data = bpy.data.cameras.new("Studio")
    data.lens = 72
    data.clip_start = 0.004
    scene.camera = bpy.data.objects.new("Studio", data)
    scene.collection.objects.link(scene.camera)


def viewpoint(p, target=(0, 0, 0), size=(1024, 768), ortho=None):
    camera = scene.camera
    camera.location = vec(p)
    camera.rotation_euler = (vec(target) - vec(p)).to_track_quat("-Z", "Y").to_euler()
    scene.render.resolution_x, scene.render.resolution_y = size
    camera.data.type = "ORTHO" if ortho else "PERSP"
    if ortho:
        camera.data.ortho_scale = ortho * S
    bpy.context.view_layer.update()


def render(path, samples):
    scene.cycles.samples = samples
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def expand(amount):
    for key, delta in {
        "shell": (0, 105, 0),
        "board": (0, 43, 0),
        "driver": (-8, -4, 0),
        "face": (0, -53, 0),
        "grille": (-14, -96, 0),
        "dial": (12, -122, 0),
        "strap": (26, 78, 0),
    }.items():
        groups[key].location = vec(delta) * amount


def studio(out, opts):
    make_radio()
    lighting(opts.gpu)
    width = opts.size
    size = (width, round(width * 0.72))
    viewpoint((247, -493, 157), (17, -1, 0), size)
    render(out / "hero.png", opts.samples)
    if opts.preview:
        expand(1)
        viewpoint((660, -290, 171), (6, -13, 0), (width, round(width * 0.66)), 480)
        render(out / "parts.png", opts.samples)
        expand(0)
        viewpoint((-252, 447, 197), (8, 0, 0), size)
        render(out / "rear.png", opts.samples)
    else:
        output_radio(out, opts)


def save_scene(path):
    scene.render.filepath = "//product.png"
    scene.cycles.device = "CPU"
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


def compact_radio(path):
    # Only after saving the editable scene. Bake modifiers and curves,
    # then join by moving part. URLs, cameras and lights stay out of the GLB.
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    for key, root in groups.items():
        batch = []
        for obj in tuple(root.children):
            if obj.hide_render or obj.name == "Digits":
                continue
            evaluated = obj.evaluated_get(dg)
            geometry = bpy.data.meshes.new_from_object(evaluated, depsgraph=dg)
            geometry.transform(obj.matrix_world)
            compact = bpy.data.objects.new("baked", geometry)
            scene.collection.objects.link(compact)
            batch.append(compact)
        bpy.ops.object.select_all(action="DESELECT")
        for node in batch:
            node.select_set(True)
        node = batch[0]
        bpy.context.view_layer.objects.active = node
        if len(batch) > 1:
            bpy.ops.object.join()
        root.name = "source-" + key
        node.name = key
        node.data.name = key
        groups[key] = node
    bpy.ops.object.select_all(action="DESELECT")
    for obj in groups.values():
        obj.select_set(True)
    # Blender 5.3 uses 12-bit exponential filtering. Use higher precision
    # for the small type, screws and flutes. Restore it even on export errors.
    from io_scene_gltf2.io.exp import meshopt

    precision = meshopt.EXP_FILTER_BITS
    try:
        meshopt.EXP_FILTER_BITS = 20
        bpy.ops.export_scene.gltf(
            filepath=str(path),
            export_format="GLB",
            export_meshopt_compression_enable=True,
            export_meshopt_extension="EXT_meshopt_compression",
            use_selection=True,
            export_yup=True,
            export_animations=False,
            export_tangents=False,
            export_texcoords=False,
            export_normals=True,
        )
    finally:
        meshopt.EXP_FILTER_BITS = precision
    print("Exported", path.name, path.stat().st_size)


def output_radio(out, opts):
    size = (opts.size, round(opts.size * 0.68))
    for slug, p, t in [("front", (16, -535, 6), (16, -3, 0)), ("rear", (-286, 478, 184), (8, 0, 0))]:
        viewpoint(p, t, size)
        render(out / (slug + ".png"), opts.samples)
    expand(1)
    viewpoint((660, -290, 171), (7, -13, 0), size, 448)
    render(out / "parts.png", opts.samples)
    expand(0)
    viewpoint((247, -493, 157), (17, -1, 0), size)
    for slug, body, edge in [("kelp", "64837C", "567368"), ("ember", "F26039", "B74324")]:
        paint("Powder", body)
        paint("Edge", edge)
        render(out / (slug + ".png"), opts.samples)
    paint("Powder", "E5DFD2")
    paint("Edge", "D9D2BE")
    save_scene(out / "Vela-01.blend")
    compact_radio(out / "vela.glb")


def flask():
    turn(
        "Vacuum bottle",
        (0, 0, 0),
        [(30, -110), (34, -109), (36, -104), (36, 61), (35, 70), (31, 76), (23, 81), (23, 88)],
        "Powder",
        80,
        up,
    )
    disc("Skid", (0, 0, -106), 36.4, 10, "Rubber", 2.5, 72, up)
    disc("Neck", (0, 0, 84), 24, 10, "Nickel", 1, 72, up)
    disc("Stopper", (0, 0, 99), 27, 24, "Edge", 1.8, 72, up)
    disc("Collar", (0, 0, 87), 27.5, 5, "Rubber", 0.76, 72, up)
    for i in range(48):
        a = tau * i / 48
        box("Grip", (27 * cos(a), 27 * sin(a), 100), (1, 1.4, 16), "Edge", 0.42, (0, 0, a))
    wire(
        "Loop",
        [(-18, 0, 109), (-18, 0, 129), (0, 0, 136), (18, 0, 129), (18, 0, 109)],
        3.2,
        "Ink",
        soft=True,
    )
    for k in range(14):
        a = -1.57
        box("Graduation", (-6, -36.1, -53 + 6 * k), (9 if k % 5 == 0 else 3, 0.45, 1.15), "Ink", 0.18)
    label("Brand", "B A Y", (0, -36.3, 46), 8.8)
    label("Capacity", "6 0 0   m l", (0, -36.4, -76), 6.5)


def lantern():
    material("Milk", "FFEACE", 0.05, 0.4, 0.55)
    disc("Base", (0, 0, -74), 50, 9, "Rubber", 2.4, 72, up)
    turn(
        "Control housing",
        (0, 0, 0),
        [(49, -71), (51, -69), (51, -41), (49, -36), (44, -32)],
        "Powder",
        88,
        up,
    )
    disc("Diffuser", (0, 0, 3), 39, 84, "Milk", 3.2, 80, up)
    for k in range(42):
        a = tau * k / 42
        disc("Prism", (39 * cos(a), 39 * sin(a), 4), 1.07, 79, "Milk", 0, 12, up)
    for k in range(4):
        a = tau * k / 4 + pi / 4
        disc("Cage", (44 * cos(a), 44 * sin(a), 6), 2.1, 89, "Mesh", 0.31, 24, up)
    turn(
        "Reflector",
        (0, 0, 0),
        [(62, 43), (63, 45), (62, 47), (46, 58), (34, 61), (34, 65)],
        "Powder",
        96,
        up,
    )
    disc("Top cap", (0, 0, 67), 34, 8, "Dark", 1.4, 72, up)
    for i in range(3):
        ring("Top ridge", (0, 0, 71), 30 - i * 6, 27 - i * 6, 1.2, "Ink", 0.32, 64, up)
    wire(
        "Handle",
        [(-48, 0, 53), (-53, 0, 89), (-37, 0, 112), (0, 0, 123), (37, 0, 112), (53, 0, 89), (48, 0, 53)],
        2.1,
        "Nickel",
        soft=True,
    )
    wire("Grip", [(-24, 0, 118), (0, 0, 123), (24, 0, 118)], 4, "Rubber", soft=True)
    disc("Knob foot", (0, -51, -52), 13.5, 5, "Ink", 0.75)
    disc("Dimmer", (0, -57, -52), 10, 9, "Alloy", 1.1)
    box("Mark", (0, -61.7, -46), (1.5, 0.6, 5), "Ink", 0.18)
    disc("LED", (19, -48, -52), 1.8, 1, "Glow", 0.19, 16)
    label("Switch", "SOL", (-23, -45.7, -54), 7, "Ink", (pi / 2, 0, -0.46))


def carrycase():
    box("Tub", (0, 0, -14), (218, 151, 58), "Powder", 10, segments=6)
    box("Gasket", (0, 0, 13), (222, 155, 7), "Rubber", 3)
    box("Lid", (0, 0, 28), (222, 155, 26), "Powder", 7, segments=6)
    for z in (-13, 29):
        for x in (-94, 94):
            box("Corner", (x, 0, z), (14, 158, 47 if z < 0 else 25), "Edge", 3)
    for i in range(-3, 4):
        for side_y in (-1, 1):
            box("Rib", (i * 22, 48 * side_y, 40), (12, 44, 9), "Edge", 4)
    box("Plaque", (0, 0, 41), (98, 38, 3.2), "Rubber", 1.2)
    label("Brand", "D R Y    /    0 8", (0, 0, 42.8), 12, "Alloy", up)
    for x in (-67, 67):
        box("Latch base", (x, -78, 10), (29, 10, 43), "Dark", 2.5)
        box("Lock", (x, -84, 12), (24, 9, 35), "Rubber", 2)
        disc("Pin", (x, -88, 22), 3, 27, "Nickel", 0.8, 32, side)
        box("Paddle", (x, -89, 6), (17, 5, 12), "Signal", 1.8)
        disc("Hinge", (x, 80, 12), 5, 47, "Mesh", 0.65, 32, side)
    wire(
        "Handle",
        [(-39, -74, 4), (-37, -101, 4), (-29, -108, 4), (29, -108, 4), (37, -101, 4), (39, -74, 4)],
        5,
        "Ink",
    )
    box("Handle grip", (0, -108, 4), (60, 14, 15), "Rubber", 6)
    for s in (-1, 1):
        box("Side handle", (s * 112, 0, 0), (8, 102, 24), "Edge", 3)


def mug():
    turn(
        "Double wall",
        (0, 0, 0),
        [(38, -48), (43, -46), (44, -42), (46, 42), (45, 48), (43, 48), (41, 43), (39, -37), (37, -40)],
        "Powder",
        96,
        up,
    )
    ring("Lip", (0, 0, 46), 46.6, 42.1, 7, "Nickel", 1.8, 96, up)
    ring("Foot", (0, 0, -46), 42, 36, 5, "Dark", 1, 72, up)
    wire(
        "Comfort handle",
        [(43, 0, 29), (65, 0, 27), (73, 0, 17), (73, 0, -18), (65, 0, -26), (42, 0, -26)],
        5.6,
        "Edge",
        soft=True,
    )
    for z in (-26, 29):
        disc("Anchor", (43, 0, z), 8, 9, "Alloy", 0.9, 32, side)
    label("Brand", "R I M", (0, -45.2, 5), 13, "Ink")
    label("Size", "350 ml", (0, -45.5, -7), 5.3, "Ink")
    for k in range(3):
        ring("Circumference", (0, 0, -27 + k * 3), 44.67, 43.3, 1.45, "Edge", 0.32, 96, up)


def binoculars():
    for x in (-34, 34):
        disc("Tube", (x, 0, 0), 28, 101, "Powder", 3.8, 72)
        disc("Eye cup", (x, 53, 0), 21, 21, "Rubber", 2.45)
        disc("Eye rim", (x, 63, 0), 19, 7, "Ink", 1.9)
        for i in range(8):
            ring("Grip", (x, -23 + i * 3, 0), 28.7, 27.6, 1.6, "Edge", 0.33)
        disc("Objective", (x, -49, 0), 28.6, 18, "Dark", 1.9, 72)
        ring("Lens barrel", (x, -57, 0), 28.2, 21.2, 13, "Rubber", 1.1, 80)
        ring("Mount", (x, -61, 0), 22.5, 19.2, 4, "Nickel", 0.36, 84)
        disc("Glass", (x, -60, 0), 20.8, 2, "LCD", 0.6, 72)
        ring("Reflection", (x, -61.2, 0), 17.6, 16.9, 0.3, "Circuit", 0.12)
        ring("Barrel band", (x, -48, 0), 28.9, 28.1, 2.2, "Signal", 0.22)
    box("Bridge", (0, 10, 0), (96, 54, 31), "Powder", 7)
    disc("Focus", (0, 31, 13), 13, 35, "Ink", 1)
    disc("Axle", (0, -24, 0), 11, 24, "Rubber", 2)
    disc("Mark", (0, -36, 0), 6, 1.5, "Signal", 0.6)
    for j in range(32):
        a = tau * j / 32
        box("Focus ribs", (13 * cos(a), 31, 13 + 13 * sin(a)), (1.6, 30, 1.4), "Mesh", 0.35, (0, -a, 0))
    label("Brand", "S E A    8 x 3 2", (34, 23, 28.5), 5.3, "Ink", (0, 0, pi / 2))


def torch():
    disc("Anodized tube", (0, 6, 0), 21, 134, "Powder", 3)
    disc("End cap", (0, 73, 0), 21.5, 19, "Rubber", 1.7)
    ring("Seal", (0, 62.5, 0), 21.2, 19, 2, "Signal", 0.34)
    for k in range(28):
        a = k * tau / 28
        box("Grip", (20.8 * cos(a), 13, 20.8 * sin(a)), (2, 79, 2.1), "Edge", 0.7, (0, -a, 0))
    turn("Reflector housing", (0, 0, 0), [(21, 32), (22, 37), (28, 48), (29, 72), (27, 77)], "Powder")
    disc("Lens", (0, -77, 0), 23, 2, "Alloy", 0.31)
    ring("Bezel", (0, -77, 0), 29, 24, 8, "Dark", 0.8, 92)
    for i in range(4):
        ring("Cooling fin", (0, -50 - 5 * i, 0), 30.5, 27.5, 2.9, "Edge", 0.63)
    for x, z in [(8, 5), (-8, 5), (0, -9)]:
        disc("LED optic", (x, -78.3, z), 7.5, 0.72, "Glow", 0.3)
        disc("LED emitter", (x, -78.8, z), 3, 0.61, "Brass", 0.22)
    box("Pad", (0, -27, 21), (19, 22, 4), "Rubber", 1)
    disc("Switch", (0, -27, 24), 6.6, 3, "Signal", 0.53, 36, up)
    label("Brand", "D A Y    /    1", (0, -32, 25.7), 2.5, "Ink", up)


def folio():
    box("Pages", (0, 0, 0), (129, 185, 17), "Alloy", 3.2)
    for z in [-9, 9]:
        box("Cover", (0, 0, z), (136, 194, 3), "Powder", 1.48)
    box("Spine", (-66, 0, 0), (8, 192, 20), "Edge", 3.8)
    for z in range(-7, 8, 2):
        box("Folio edges", (0, 0, z), (129.4, 185.6, 0.4), "Edge", 0.1)
    box("Elastic", (51, 0, 0), (9, 196, 23), "Rubber", 2)
    label("Title", "F I E L D", (-12, 49, 10.7), 16, "Ink", up)
    label("Number", "N O T E S   /   0 3", (-12, 31, 10.7), 6.7, "Ink", up)
    for j in range(6):
        wire(
            "Contour",
            [
                (-50 + i * 3, -36 + 2.5 * j + sin(i / 3 + j * 0.05) * 6 + sin(i / 9 + 0.4 * j) * 7, 10.7)
                for i in range(27)
            ],
            0.32,
            "Ink",
        )
    box("Tab", (21, -95, 0), (12, 30, 0.74), "Signal", 0.25)
    for y in [-47, 45]:
        box("Holder", (72, y, -2), (23, 13, 14), "Rubber", 3)
    disc("Pencil", (78, -1, 0), 5.4, 168, "Nickel", 0.7, 32)
    disc("Grip", (78, -52, 0), 5.9, 44, "Ink", 0.5, 32)
    turn("Nib", (78, -83, 0), [(5, 0), (0.9, 10)], "Mesh", 32)
    disc("Button", (78, 86, 0), 4.4, 6, "Signal", 0.42, 20)


products = {
    "sol": (lantern, (15, -34, 12), 255, (0, 0, 19)),
    "bay": (flask, (20, -50, 12), 287, (0, 0, 10)),
    "dry": (carrycase, (25, -38, 25), 329, (0, -7, 0)),
    "rim": (mug, (16, -42, 24), 165, (14, 0, 0)),
    "sea": (binoculars, (26, -43, 23), 216, (0, 0, 0)),
    "day": (torch, (48, -32, 22), 205, (0, 0, 0)),
    "field": (folio, (14, -24, 48), 272, (0, 0, 0)),
}
palette = {"pine": ("486D58", "365342"), "fog": ("E6DBBE", "CEC1A4"), "orange": ("F16B2A", "D74F22")}


def catalogue(out, opts):
    for key, (maker, coords, width, target) in products.items():
        reset()
        part(key)
        maker()
        lighting(opts.gpu)
        viewpoint(Vector(coords) * 10, target, (opts.size, opts.size), width)
        for variant, (body, accent) in palette.items():
            paint("Powder", body)
            paint("Edge", accent)
            render(out / (key + "-" + variant + ".png"), opts.samples)
            if opts.preview:
                break
    arrangement(out, opts)


def arrangement(out, opts):
    reset()
    sets = [
        ("sol", (-19, -10, 79), -16, "orange"),
        ("bay", (-171, 80, 111.1), -10, "fog"),
        ("dry", (70, 197, 44), -24, "pine"),
        ("rim", (104, -95, 48.7), -15, "fog"),
        ("sea", (-135, -116, 28.9), 26, "pine"),
        ("day", (214, -9, 30.5), 60, "orange"),
    ]
    for key, p, yaw, color in sets:
        part(key)
        products[key][0]()
        for layer, hex_code in zip(("Powder", "Edge"), palette[color]):
            name = key + layer
            material(name, hex_code, 0.13, 0.35)
            for obj in groups[key].children:
                for slot in obj.material_slots:
                    if slot.material.name == layer:
                        slot.material = materials[name]
        groups[key].location = vec(p)
        groups[key].rotation_euler.z = radians(yaw)
    lighting(opts.gpu)
    material("Backdrop", "D4CFBC", 0.05, 0.89)
    box("Floor", (0, 0, -5), (6700, 6800, 10), "Backdrop")
    viewpoint((476, -973, 694), (11, 23, 83), (round(opts.size * 1.65), round(opts.size * 1.2)), 737)
    render(out / "set.png", opts.samples)
    viewpoint((259, -1074, 694), (-206, -78, 83), (round(opts.size * 2.6), round(opts.size * 1.15)), 1100)
    render(out / "shore.png", opts.samples)
    if not opts.preview:
        save_scene(out / "Shoreline.blend")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    parser.add_argument("--size", type=int, default=1400)
    parser.add_argument("--samples", type=int, default=24)
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--gpu", action="store_true")
    parser.add_argument("--shop", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:])
    args.out = args.out.resolve()
    args.out.mkdir(exist_ok=False, parents=True)
    if args.shop:
        catalogue(args.out, args)
    else:
        studio(args.out, args)


if __name__ == "__main__":
    main()
