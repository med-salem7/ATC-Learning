"""Building blocks of the teaching clips: materials, aircraft, a fictional aerodrome, animation.

Everything is modelled here from basic shapes. Nothing copies a real aerodrome, airline or aircraft.
One unit is about ten metres; aircraft and heights are enlarged so that they stay visible.
"""

import math
import random

import bpy  # First: it makes the other Blender modules available.
import addon_utils
from mathutils import Euler, Vector

FPS = 20
NAVY, BLUE, AVIATION = "#0b1f3a", "#176aae", "#5fb0ee"


def rgb(value, alpha=1.0):
    channels = [int(value[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return (*linear, alpha)


def material(name, color, rough=0.6, metal=0.0, glow=0.0, alpha=1.0):
    found = bpy.data.materials.get(name)
    if found:
        return found
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    shader = made.node_tree.nodes["Principled BSDF"].inputs
    shader["Base Color"].default_value = rgb(color)
    shader["Roughness"].default_value = rough
    shader["Metallic"].default_value = metal
    shader["Alpha"].default_value = alpha
    if glow:
        shader["Emission Color"].default_value = rgb(color)
        shader["Emission Strength"].default_value = glow
    return made


def mesh(name, vertices, faces, mat, parent=None, smooth=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    data.materials.append(mat)
    if smooth:
        data.shade_smooth()
    made = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(made)
    made.parent = parent
    return made


def box(name, center, size, mat, parent=None, bevel=0.0):
    x, y, z = (s / 2 for s in size)
    vertices = [(i * x, j * y, k * z) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    made = mesh(name, vertices, faces, mat, parent)
    made.location = center
    if bevel:
        modifier = made.modifiers.new("bevel", "BEVEL")
        modifier.width, modifier.segments = bevel, 2
    return made


def plate(name, x0, x1, y0, y1, z, mat, parent=None):
    return mesh(name, [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], mat, parent)


def loft(name, rings, mat, parent=None, sides=28):
    """Smooth body along X from (x, z, half width, half height) sections."""
    vertices, faces = [], []
    for x, z, width, height in rings:
        for i in range(sides):
            a = 2 * math.pi * i / sides
            vertices.append((x, width * math.cos(a), z + height * math.sin(a)))
    for r in range(len(rings) - 1):
        for i in range(sides):
            j = (i + 1) % sides
            faces.append((r * sides + i, r * sides + j, (r + 1) * sides + j, (r + 1) * sides + i))
    faces.append(tuple(reversed(range(sides))))
    faces.append(tuple(range((len(rings) - 1) * sides, len(rings) * sides)))
    return mesh(name, vertices, faces, mat, parent, smooth=True)


def wing(name, root, tip, mat, parent=None, thickness=0.12):
    """Tapered surface. root and tip: (leading edge x, y, z, chord)."""
    profile = [(0, 0), (0.12, 0.42), (0.35, 0.55), (0.7, 0.32), (1, 0), (0.7, -0.22), (0.35, -0.35), (0.12, -0.3)]
    vertices = []
    vertical = abs(tip[2] - root[2]) > abs(tip[1] - root[1])
    for x, y, z, chord in (root, tip):
        for along, up in profile:
            offset = up * thickness * chord
            vertices.append((x - along * chord, y + (offset if vertical else 0), z + (0 if vertical else offset)))
    n = len(profile)
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    faces += [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    return mesh(name, vertices, faces, mat, parent, smooth=True)


def empty(name, parent=None):
    made = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(made)
    made.parent = parent
    return made


def disc(name, radius, mat, parent=None, sides=40):
    vertices = [(0, radius * math.cos(2 * math.pi * i / sides), radius * math.sin(2 * math.pi * i / sides)) for i in range(sides)]
    return mesh(name, vertices, [tuple(range(sides))], mat, parent)


def jet(name, stripe=BLUE, scale=1.0, gear=True, lights=False):
    """Generic twin-engine airliner, nose towards +X, wheels on z = 0."""
    base = empty(name)
    base.scale = (scale,) * 3
    white = material("paint", "#f4f6f9", 0.25)
    colour = material(f"stripe{stripe}", stripe, 0.3)
    glass = material("cockpit", "#0a1422", 0.08)
    metal = material("metal", "#aab4c0", 0.25, 0.9)
    dark = material("rubber", "#14171c", 0.8)
    z = 0.52
    loft("body", [(2.1, z - 0.06, 0.01, 0.01), (2.05, z - 0.05, 0.08, 0.07), (1.9, z - 0.03, 0.15, 0.14), (1.65, z, 0.21, 0.21),
                  (1.35, z + 0.01, 0.235, 0.24), (-0.9, z + 0.01, 0.235, 0.24), (-1.35, z + 0.06, 0.19, 0.19),
                  (-1.8, z + 0.13, 0.1, 0.11), (-2.1, z + 0.17, 0.03, 0.04)], white, base)
    for side in (-1, 1):
        wing("wing", (0.55, side * 0.18, z - 0.13, 0.85), (-0.45, side * 2.0, z + 0.06, 0.26), white, base, 0.1)
        wing("winglet", (-0.45, side * 2.0, z + 0.06, 0.26), (-0.68, side * 2.06, z + 0.34, 0.12), colour, base, 0.1)
        wing("tailplane", (-1.55, side * 0.06, z + 0.16, 0.42), (-1.92, side * 0.78, z + 0.22, 0.18), white, base, 0.1)
        loft("engine", [(0.62, z - 0.3, 0.115, 0.115), (0.55, z - 0.3, 0.135, 0.135), (0.25, z - 0.3, 0.13, 0.13),
                        (0.02, z - 0.29, 0.085, 0.085)], colour, base, 20).location.y = side * 0.72
        fan = disc("fan", 0.105, dark, base)
        fan.location = (0.625, side * 0.72, z - 0.3)
        box("pylon", (0.22, side * 0.72, z - 0.15), (0.35, 0.03, 0.12), white, base)
        for i in range(22):
            box("window", (1.25 - i * 0.105, side * 0.2325, z + 0.075), (0.045, 0.012, 0.06), glass, base)
        box("cheatline", (0.1, side * 0.236, z - 0.02), (2.5, 0.006, 0.05), colour, base)
        mesh("windscreen", [(1.86, side * 0.02, z + 0.115), (1.7, side * 0.02, z + 0.2), (1.62, side * 0.15, z + 0.165), (1.76, side * 0.15, z + 0.075)],
             [(0, 1, 2, 3)], glass, base)
    wing("fin", (-1.35, 0, z + 0.2, 0.62), (-1.92, 0, z + 0.98, 0.28), colour, base, 0.09)
    if gear:
        for x, y in ((1.5, 0), (-0.15, 0.3), (-0.15, -0.3)):
            box("leg", (x, y, 0.22), (0.035, 0.035, 0.3), metal, base)
            for w in (-0.045, 0.045):
                wheel = loft("wheel", [(-0.03, 0, 0.085, 0.085), (0.03, 0, 0.085, 0.085)], dark, base, 18)
                wheel.rotation_euler.z = math.pi / 2
                wheel.location = (x, y + w, 0.085)
    if lights:
        for y, tint in ((2.06, "#28e07a"), (-2.06, "#ff4438")):
            # Red on the left wing, green on the right: +Y is the left of an aircraft facing +X.
            lamp(base, (-0.6, -y, z + 0.34), tint, 0.035, 25)
        lamp(base, (-2.1, 0, z + 0.17), "#ffffff", 0.03, 20)
    return base


def light_plane(name, stripe=BLUE, scale=1.0):
    """Generic high-wing single-engine aeroplane."""
    base = empty(name)
    base.scale = (scale,) * 3
    white, colour = material("paint", "#f4f6f9", 0.25), material(f"stripe{stripe}", stripe, 0.3)
    glass, dark = material("cockpit", "#0a1422", 0.08), material("rubber", "#14171c", 0.8)
    z = 0.62
    loft("body", [(1.05, z, 0.07, 0.07), (1.0, z, 0.17, 0.17), (0.6, z + 0.02, 0.21, 0.21), (0.35, z + 0.1, 0.23, 0.31), (-0.2, z + 0.1, 0.23, 0.3),
                  (-0.7, z + 0.08, 0.13, 0.18), (-1.6, z + 0.12, 0.04, 0.07)], white, base)
    loft("spinner", [(1.2, z, 0.005, 0.005), (1.12, z, 0.05, 0.05), (1.04, z, 0.065, 0.065)], colour, base, 16)
    disc("propeller", 0.42, material("propeller", "#c9d4e0", 0.4, alpha=0.18), base).location = (1.1, 0, z)
    for side in (-1, 1):
        wing("wing", (0.38, side * 0.1, z + 0.4, 0.62), (0.32, side * 2.1, z + 0.46, 0.48), white, base, 0.13)
        wing("wingtip", (0.32, side * 1.85, z + 0.453, 0.505), (0.32, side * 2.12, z + 0.461, 0.475), colour, base, 0.14)
        wing("tailplane", (-1.35, side * 0.03, z + 0.13, 0.36), (-1.45, side * 0.68, z + 0.13, 0.25), white, base, 0.1)
        box("sidewindow", (0.05, side * 0.222, z + 0.22), (0.5, 0.02, 0.17), glass, base)
        strut = box("strut", (0.12, side * 0.62, z + 0.12), (0.06, 0.95, 0.025), white, base)
        strut.rotation_euler.x = side * 0.62
        box("leg", (0.02, side * 0.32, 0.3), (0.06, 0.05, 0.42), white, base).rotation_euler.x = side * 0.5
        wheel = loft("wheel", [(-0.035, 0, 0.1, 0.1), (0.035, 0, 0.1, 0.1)], dark, base, 18)
        wheel.rotation_euler.z, wheel.location = math.pi / 2, (0.02, side * 0.44, 0.1)
    mesh("windscreen", [(0.62, -0.17, z + 0.2), (0.62, 0.17, z + 0.2), (0.33, 0.17, z + 0.41), (0.33, -0.17, z + 0.41)], [(0, 1, 2, 3)], glass, base)
    box("nose leg", (0.8, 0, 0.32), (0.04, 0.04, 0.4), white, base)
    wheel = loft("wheel", [(-0.03, 0, 0.085, 0.085), (0.03, 0, 0.085, 0.085)], dark, base, 18)
    wheel.rotation_euler.z, wheel.location = math.pi / 2, (0.8, 0, 0.085)
    wing("fin", (-1.1, 0, z + 0.16, 0.5), (-1.45, 0, z + 0.72, 0.26), colour, base, 0.09)
    return base


# Brighter, the film response turns red and green lights almost white: a wrong PAPI reading.
COLOURED_GLOW = 1.6


def lamp(parent, location, tint, radius=0.06, power=12):
    made = loft("lamp", [(radius * math.cos(a), 0, max(radius * math.sin(a), 1e-4), max(radius * math.sin(a), 1e-4)) for a in (0.01, 0.6, 1.2, 1.9, 2.5, 3.13)],
                material(f"lamp{tint}{power}", tint, glow=power if tint.startswith("#fff") else COLOURED_GLOW), parent, 10)
    made.location = location
    made.visible_shadow = False
    return made


def text(body, location, size, tint="#ffffff", rotation=(0, 0, 0), glow=0.0, parent=None):
    curve = bpy.data.curves.new(body, "FONT")
    curve.body, curve.size, curve.align_x, curve.align_y = body, size, "CENTER", "CENTER"
    curve.materials.append(material(f"text{tint}{glow}", tint, 0.6, glow=glow))
    made = bpy.data.objects.new(body, curve)
    bpy.context.collection.objects.link(made)
    made.location, made.rotation_euler, made.parent = location, rotation, parent
    return made


def tube(name, points, radius, mat):
    """A line through the points that can grow (`curve.data.bevel_factor_end`)."""
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions, data.bevel_depth, data.bevel_resolution = "3D", radius, 2
    data.bevel_factor_mapping_end = "SPLINE"
    spline = data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for target, point in zip(spline.points, points):
        target.co = (*point, 1)
    data.materials.append(mat)
    made = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(made)
    return made


# --- Aerodrome -------------------------------------------------------------------------------

RUNWAY_HALF, RUNWAY_WIDTH, TAXI_Y = 90, 6.4, -17
HOLD_Y = -8.6
EXITS = {"A": -86, "B": 6, "C": 62}


def ground_material(night):
    made = material("ground", "#8a8160" if not night else "#4a4a3c", 0.95)
    tree = made.node_tree
    if "noise" in tree.nodes:
        return made
    noise = tree.nodes.new("ShaderNodeTexNoise")
    noise.name = "noise"
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 0.035, 9
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = rgb("#6d7348"), rgb("#b39f74")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.36, 0.66
    where = tree.nodes.new("ShaderNodeNewGeometry")
    tree.links.new(where.outputs["Position"], noise.inputs["Vector"])
    tree.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    tree.links.new(ramp.outputs["Color"], tree.nodes["Principled BSDF"].inputs["Base Color"])
    return made


def aerodrome(night=False, detail=True):
    """One runway (09-27), a parallel taxiway to the south, three connections, apron and tower."""
    rng = random.Random(7)
    asphalt = material("asphalt", "#3a3f47", 0.9)
    tarmac = material("tarmac", "#565c65", 0.9)
    concrete = material("concrete", "#9a9d9f", 0.9)
    paint, yellow = material("markings", "#f2f2ee", 0.7), material("taxi markings", "#f2b900", 0.7)
    plate("ground", -1500, 1500, -1500, 1500, -0.02, ground_material(night))
    h, w = RUNWAY_HALF, RUNWAY_WIDTH / 2
    plate("strip", -h - 8, h + 8, -7.4, 9, -0.005, material("grass", "#77804c" if not night else "#3c4129", 1))
    plate("runway", -h, h, -w, w, 0.01, asphalt)
    plate("taxiway", -h + 2.3, 66.5, TAXI_Y - 1.7, TAXI_Y + 1.7, 0.006, tarmac)
    for x in EXITS.values():
        plate("exit", x - 1.7, x + 1.7, TAXI_Y, -w, 0.004, tarmac)
        plate("exit line", x - 0.07, x + 0.07, TAXI_Y, -w + 1.2, 0.02, yellow)
        # Runway-holding position: two solid lines on the side where aircraft wait, two broken ones beyond.
        for k in (0, 0.28):
            plate("hold solid", x - 1.7, x + 1.7, HOLD_Y + k, HOLD_Y + k + 0.12, 0.02, yellow)
            for i in range(6):
                plate("hold dash", x - 1.7 + i * 0.6, x - 1.4 + i * 0.6, HOLD_Y + 0.56 + k, HOLD_Y + 0.68 + k, 0.02, yellow)
    plate("taxi line", -h + 4, 62, TAXI_Y - 0.07, TAXI_Y + 0.07, 0.02, yellow)
    plate("apron", -22, 48, -44, TAXI_Y - 1.5, 0.002, concrete)
    for end in (-1, 1):
        for i in range(8):
            y = -2.75 + i * 0.72 + (0.36 if i > 3 else 0)
            plate("threshold", *sorted((end * (h - 1), end * (h - 7))), y, y + 0.4, 0.022, paint)
        for side in (-1, 1):
            plate("aiming point", *sorted((end * (h - 32), end * (h - 38))), *sorted((side * 1.0, side * 1.9)), 0.022, paint)
        text("09" if end < 0 else "27", (end * (h - 11), 0, 0.03), 4, rotation=(0, 0, end * math.pi / 2))
    for i in range(12):
        plate("centre line", -h + 18 + i * 13, -h + 25 + i * 13, -0.14, 0.14, 0.022, paint)
    for side in (-1, 1):
        plate("edge line", -h, h, side * (w - 0.35), side * (w - 0.2), 0.022, paint)
    if not detail:
        return
    wall, glass = material("wall", "#e8ebee", 0.7), material("glass", "#17344f", 0.08, 0.2)
    roof = material("roof", "#c3cad2", 0.4, 0.3)
    box("terminal", (15, -52, 2.2), (50, 9, 4.4), wall, bevel=0.2)
    box("terminal glass", (15, -47.4, 2.3), (47, 0.3, 2.9), glass)
    box("terminal roof", (15, -51.4, 4.7), (53, 12, 0.5), roof, bevel=0.15)
    for i in range(24):
        box("mullion", (-8 + i * 2, -47.2, 2.3), (0.12, 0.15, 2.9), wall)
    tower(-36, -33, night)
    for i, x in enumerate((58, 70)):
        box("hangar", (x, -47, 2.6), (10, 12, 5.2), wall if i else roof, bevel=0.2)
        box("hangar door", (x, -40.9, 2.2), (8, 0.2, 4), material("hangar door", BLUE, 0.5))
    for x in (-10, 6):
        parked = jet("parked", stripe=("#176aae" if x < 0 else "#c2543a"), scale=1.9)
        parked.location, parked.rotation_euler.z = (x, -39, 0), -math.pi / 2
    leaf, trunk = material("leaves", "#4d5f33", 0.95), material("trunk", "#5b4a38", 1)
    crown = bpy.data.meshes.new("crown")
    import bmesh
    shape = bmesh.new()
    bmesh.ops.create_icosphere(shape, subdivisions=2, radius=1)
    for vertex in shape.verts:
        vertex.co *= rng.uniform(0.82, 1.15)
    shape.to_mesh(crown)
    crown.materials.append(leaf)
    crown.shade_smooth()
    for _ in range(420):
        x, y = rng.uniform(-260, 260), rng.uniform(-190, 230)
        if -62 < y < 24 and abs(x) < 190 and not (y < -58):
            continue
        size = rng.uniform(0.7, 1.7)
        made = bpy.data.objects.new("tree", crown)
        made.location, made.scale = (x, y, size * 0.8), (size, size, size * rng.uniform(0.75, 1.05))
        bpy.context.collection.objects.link(made)
    hills(rng, night)


def tower(x, y, night=False):
    wall, glass = material("wall", "#e8ebee", 0.7), material("glass", "#17344f", 0.08, 0.2)
    base = empty("tower")
    base.location = (x, y, 0)
    box("tower base", (0, 0, 1.4), (7, 6, 2.8), wall, base, 0.15)
    shaft = loft("shaft", [(0, 0, 1.25, 1.25), (9.5, 0, 1.0, 1.0)], wall, base, 8)
    cab = loft("cab", [(9.5, 0, 1.2, 1.2), (10.3, 0, 2.0, 2.0), (10.6, 0, 2.05, 2.05)], wall, base, 8)
    panes = loft("panes", [(10.6, 0, 1.95, 1.95), (12.2, 0, 2.3, 2.3)], material("cab glow", "#ffd9a0", glow=1.2) if night else glass, base, 8)
    top = loft("top", [(12.2, 0, 2.5, 2.5), (12.5, 0, 2.5, 2.5), (12.7, 0, 1.6, 1.6)], wall, base, 8)
    for part in (shaft, cab, panes, top):
        part.rotation_euler.y = -math.pi / 2
        part.data.shade_flat()
    box("mast", (0, 0, 14), (0.12, 0.12, 2.8), wall, base)


def hills(rng, night):
    vertices, faces, n = [], [], 90
    for i in range(n):
        a = 2 * math.pi * i / n
        ridge = 34 + 22 * math.sin(3 * a + 1) + 14 * math.sin(7 * a) + rng.uniform(-6, 6)
        for radius, z in ((620, -3), (760, max(ridge, 8)), (980, -3)):
            vertices.append((radius * math.cos(a), radius * math.sin(a), z))
    for i in range(n):
        for k in (0, 1):
            j = (i + 1) % n
            faces.append((i * 3 + k, i * 3 + k + 1, j * 3 + k + 1, j * 3 + k))
    mesh("hills", vertices, faces, material("hills", "#7d8a93" if not night else "#1a2434", 1), smooth=True)


# --- Light, camera, movement -----------------------------------------------------------------


def daylight(elevation=38, azimuth=-140, strength=3.6):
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy, sun.angle, sun.color = strength, math.radians(1.2), (1, 0.95, 0.87)
    holder = bpy.data.objects.new("sun", sun)
    holder.rotation_euler = Euler((math.radians(90 - elevation), 0, math.radians(azimuth)))
    bpy.context.collection.objects.link(holder)
    sky([(0.0, "#c9d8e4"), (0.5, "#cfdde8"), (0.56, "#8fb9dc"), (0.8, "#3f7fb8")], 0.95)


def sky(stops, strength):
    """Vertical gradient; 0.5 is the horizon."""
    world = bpy.data.worlds.new("sky")
    bpy.context.scene.world = world
    world.use_nodes = True
    tree = world.node_tree
    where, split = tree.nodes.new("ShaderNodeTexCoord"), tree.nodes.new("ShaderNodeSeparateXYZ")
    scale, ramp = tree.nodes.new("ShaderNodeMapRange"), tree.nodes.new("ShaderNodeValToRGB")
    scale.inputs["From Min"].default_value = -1
    tree.links.new(where.outputs["Generated"], split.inputs[0])
    tree.links.new(split.outputs["Z"], scale.inputs["Value"])
    tree.links.new(scale.outputs["Result"], ramp.inputs["Fac"])
    background = tree.nodes["Background"]
    tree.links.new(ramp.outputs["Color"], background.inputs["Color"])
    background.inputs["Strength"].default_value = strength
    points = ramp.color_ramp.elements
    while len(points) < len(stops):
        points.new(0.5)
    for point, (position, tint) in zip(points, stops):
        point.position = position
    for point, (_, tint) in zip(sorted(points, key=lambda p: p.position), stops):
        point.color = rgb(tint)


def smooth(t):
    t = min(max(t, 0), 1)
    return t * t * (3 - 2 * t)


def ramp(t, start, end):
    """0 before start, 1 after end, eased between."""
    return smooth((t - start) / (end - start))


def camera(position, target, lens=35):
    """position and target are functions of the time in seconds."""
    data = bpy.data.cameras.new("camera")
    data.lens, data.clip_end = lens, 4000
    made = bpy.data.objects.new("camera", data)
    bpy.context.collection.objects.link(made)
    bpy.context.scene.camera = made

    def update(t):
        eye, aim = Vector(position(t)), Vector(target(t))
        made.location = eye
        made.rotation_euler = (aim - eye).to_track_quat("-Z", "Y").to_euler()

    return update


def path(points, step=0.5):
    """Rounded route through the corner points, as [(distance, position)]."""
    corners = [Vector(p[:3]) for p in points]
    radii = [p[3] if len(p) > 3 else 0 for p in points]
    fine = [corners[0]]
    for i in range(1, len(corners) - 1):
        before, corner, after = corners[i - 1], corners[i], corners[i + 1]
        r = min(radii[i], (corner - before).length * 0.5, (after - corner).length * 0.5)
        start, end = corner + (before - corner).normalized() * r, corner + (after - corner).normalized() * r
        for k in range(25):
            u = k / 24
            fine.append(start * (1 - u) ** 2 + corner * 2 * u * (1 - u) + end * u**2)
    fine.append(corners[-1])
    line, total = [(0.0, fine[0])], 0.0
    for a, b in zip(fine, fine[1:]):
        length = (b - a).length
        if length < 1e-6:
            continue
        parts = max(1, int(length / step))
        for k in range(1, parts + 1):
            line.append((total + length * k / parts, a.lerp(b, k / parts)))
        total += length
    return line


def at(line, distance):
    distance = min(max(distance, 0), line[-1][0])
    low, high = 0, len(line) - 1
    while high - low > 1:
        middle = (low + high) // 2
        low, high = (middle, high) if line[middle][0] <= distance else (low, middle)
    (d0, p0), (d1, p1) = line[low], line[high]
    return p0.lerp(p1, (distance - d0) / (d1 - d0) if d1 > d0 else 0)


def fly(thing, line, distance, bank=1.0, pitch=0.0):
    """Places an aircraft on its route, nose along the path, banked in turns."""
    here = at(line, distance)
    back, ahead = at(line, distance - 2.2), at(line, distance + 2.2)
    heading = (ahead - back) if (ahead - back).length > 1e-6 else Vector((1, 0, 0))
    a, b = at(line, distance) - at(line, distance - 5), at(line, distance + 5) - at(line, distance)
    turn = 0.0
    if a.xy.length > 1e-3 and b.xy.length > 1e-3:
        turn = a.xy.angle_signed(b.xy, 0)
    thing.location = here
    slope = math.atan2(heading.z, heading.xy.length) if heading.xy.length > 1e-6 else 0
    # Positive `turn` is clockwise seen from above, a right turn: right wing down.
    thing.rotation_euler = (bank * turn * 1.5, -slope - pitch, math.atan2(heading.y, heading.x))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.enable("cycles")


def quality(samples=4, width=1024, height=576):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.render.fps = FPS
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = width, height, 100
    scene.render.use_persistent_data = True
    scene.render.image_settings.file_format = "PNG"
    cycles = scene.cycles
    cycles.device, cycles.samples, cycles.use_adaptive_sampling = "CPU", samples, True
    cycles.use_denoising, cycles.denoiser, cycles.denoising_quality = True, "OPENIMAGEDENOISE", "BALANCED"
    cycles.max_bounces, cycles.diffuse_bounces, cycles.glossy_bounces = 4, 1, 2
    cycles.transparent_max_bounces, cycles.sample_clamp_indirect = 8, 4
    cycles.caustics_reflective = cycles.caustics_refractive = False
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
