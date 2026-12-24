"""The five clips. Each function builds its scene and returns (seconds, update(t))."""

import math

import bpy
from mathutils import Vector

from kit import (AVIATION, BLUE, EXITS, HOLD_Y, TAXI_Y, aerodrome, at, box, camera, daylight, empty, fly, jet, lamp, light_plane,
                 material, mesh, path, plate, ramp, sky, text, tube)


def circuit():
    """A light aircraft flies the left-hand aerodrome traffic circuit of runway 09."""
    aerodrome()
    daylight(elevation=42, azimuth=-35)
    plane = light_plane("plane", "#c2543a", 4.2)
    height = 17
    route = path([(-84, 0, 0), (-28, 0, 0, 14), (118, 0, height, 26), (118, 78, height, 26), (-150, 78, height, 26), (-150, 0, height * 0.72, 26),
                  (-74, 0, 0, 10), (10, 0, 0)])
    trail = tube("trail", [p + Vector((0, 0, 0.7)) for _, p in route], 0.42, material("trail", AVIATION, glow=1.1))
    total = route[-1][0]
    look = camera(lambda t: (-20 + 34 * math.sin(-0.5 + t * 0.075), -190, 112), lambda t: (-14, 24, 0), 30)
    seconds = 14

    def update(t):
        done = min(t / (seconds - 1), 1)
        # Accelerates on the runway, slows down after touchdown.
        distance = total * (done**1.25 if done < 0.2 else 0.2**1.25 + (done - 0.2) / 0.8 * (1 - 0.2**1.25))
        fly(plane, route, distance, 0.9)
        trail.data.bevel_factor_end = max(distance / total, 0.001)
        look(t)

    return seconds, update


def holding():
    """An aircraft waits at the stop bar while another lands and vacates, then lines up."""
    aerodrome()
    daylight(elevation=33, azimuth=-52)
    waiting, landing = jet("waiting", BLUE, 1.75), jet("landing", "#c2543a", 1.75)
    x = EXITS["A"]
    taxi = path([(-40, TAXI_Y, 0), (x, TAXI_Y, 0, 5), (x, 0, 0, 4.5), (-60, 0, 0)])
    hold = next(d for d, p in taxi if p.y > HOLD_Y - 4.2 and p.x < x + 0.5)
    arrival = path([(-230, 0, 9.4), (-52, 0, 0, 22), (EXITS["C"], 0, 0, 7), (EXITS["C"], TAXI_Y, 0, 5), (34, TAXI_Y, 0)])
    red = [lamp(None, (x - 1.5 + i * 0.6, HOLD_Y - 0.25, 0.14), "#ff2a1c", 0.15, 9) for i in range(6)]
    dark = [box("off", (x - 1.5 + i * 0.6, HOLD_Y - 0.25, 0.06), (0.16, 0.16, 0.1), material("off lamp", "#3b1512", 0.4)) for i in range(6)]
    # Location sign (yellow on black) and mandatory instruction sign (white on red).
    for dx, width, tint, letters, ink in ((2.9, 1.2, "#101114", "A", "#ffd21f"), (4.45, 1.9, "#b3140d", "09", "#ffffff")):
        face = box("sign", (x + dx, HOLD_Y - 0.2, 0.95), (width, 0.25, 1.3), material(f"sign{letters}", tint, 0.5))
        text(letters, (0, -0.14, 0), 1.0, ink, (math.pi / 2, 0, 0), parent=face)
    look = camera(lambda t: (x + 13.5 - 3.5 * ramp(t, 0, 14), -31 + 1.5 * ramp(t, 0, 14), 8.2), lambda t: (x + 5 + 1.5 * ramp(t, 2, 9), -5, 0.6), 26)

    def update(t):
        fly(waiting, taxi, hold * ramp(t, -4.5, 3.2) + 17 * ramp(t, 9.6, 14.2), 0)
        run = 178 * min(t - 2.2, 3.4) / 3.4 if t < 5.6 else 178 + 112 * (1 - (1 - min((t - 5.6) / 3.8, 1)) ** 2) + 40 * ramp(t, 9.2, 14)
        fly(landing, arrival, max(run, 0), 0, 0.07 * (1 - ramp(t, 5.4, 6.4)))
        cleared = t >= 9.4
        for lit, off in zip(red, dark):
            lit.hide_render, off.hide_render = cleared, not cleared
        look(t)

    return 14, update


def vertical():
    """Converging tracks: the north-westbound aircraft leaves FL 110 for FL 100 and passes below the eastbound one.

    The levels follow the Annex 2 table: odd towards the east, even towards the west.
    """
    sky([(0.0, "#1d4c78"), (0.42, "#3f78a8"), (0.5, "#a9cbe2"), (0.58, "#5b9bcd"), (0.85, "#1d5c9c")], 0.8)
    daylight_sun = bpy.data.lights.new("sun", "SUN")
    daylight_sun.energy, daylight_sun.angle, daylight_sun.color = 3.4, 0.02, (1, 0.94, 0.86)
    holder = bpy.data.objects.new("sun", daylight_sun)
    holder.rotation_euler = (math.radians(48), 0, math.radians(-40))
    bpy.context.collection.objects.link(holder)
    clouds()
    upper, lower = jet("upper", BLUE, 2.1, gear=False), jet("lower", "#c2543a", 2.1, gear=False)
    gap = 9
    grid(0, "#ffffff"), grid(-gap, AVIATION)
    level = path([(-64, 0, 0), (64, 0, 0)])
    descent = path([(30, -58, 0), (17, -33, 0, 9), (9, -17, -gap, 9), (-30, 58, -gap)])
    look = camera(lambda t: (46 - 8 * ramp(t, 0, 12), -44 - 6 * ramp(t, 0, 12), 11), lambda t: (0, 0, -gap / 2), 34)
    ruler = material("ruler", "#ff9d00", glow=0.7)
    rod = box("rod", (0, 0, -gap / 2), (0.28, 0.28, gap), ruler)
    ends = [box("end", (0, 0, z), (2.2, 2.2, 0.14), ruler) for z in (0, -gap)]
    label = text("1 000 ft", (7.4, 6.2, -gap / 2 + 0.4), 2.8, "#ffb300", (math.radians(82), 0, math.radians(42)), 0.9)
    for body, place in (("FL 110", (-44, 14, 2)), ("FL 100", (-44, 14, 2 - gap))):
        text(body, place, 2.6, "#ffffff", (math.radians(82), 0, math.radians(42)), 1.6)

    def update(t):
        # They would meet at the crossing point at t = 7; there the lower one is already level.
        fly(upper, level, 64 + (t - 7) * 8.2)
        middle = next(d for d, p in descent if p.z <= -gap + 0.01 and p.y > -1)
        fly(lower, descent, middle + (t - 7) * 8.2, 0)
        shown = 5.2 < t
        for part in (rod, label, *ends):
            part.hide_render = not shown
        rod.scale.z = ramp(t, 5.2, 6)
        look(t)

    return 11, update


def grid(z, tint):
    """A flight level, as a light transparent sheet with lines."""
    plate("level", -46, 46, -46, 46, z, material(f"sheet{tint}", tint, 0.9, alpha=0.05))
    line = material(f"grid{tint}", tint, 0.9, alpha=0.45, glow=0.5)
    for i in range(-46, 47, 23):
        plate("line", i - 0.07, i + 0.07, -46, 46, z + 0.02, line)
        plate("line", -46, 46, i - 0.07, i + 0.07, z + 0.02, line)


def clouds():
    import random
    import bmesh
    rng, puff = random.Random(4), material("cloud", "#ffffff", 1, glow=0.12)
    shape, data = bmesh.new(), bpy.data.meshes.new("puff")
    bmesh.ops.create_icosphere(shape, subdivisions=3, radius=1)
    shape.to_mesh(data)
    data.materials.append(puff)
    data.shade_smooth()
    for _ in range(46):
        x, y, z = rng.uniform(-420, 420), rng.uniform(-60, 620), rng.uniform(-95, -70)
        if y < 230 and -260 < x < 60:
            continue  # Behind the label: it would not be readable.
        for _ in range(9):
            made = bpy.data.objects.new("puff", data)
            size = rng.uniform(7, 17)
            made.location = (x + rng.uniform(-26, 26), y + rng.uniform(-18, 18), z + rng.uniform(-2, 4))
            made.scale = (size * 1.4, size, size * 0.55)
            bpy.context.collection.objects.link(made)


def wake():
    """Two counter-rotating vortices trail from the wing tips of a heavy aircraft and sink."""
    aerodrome(detail=True)
    daylight(elevation=30, azimuth=-60)
    heavy, small = jet("heavy", BLUE, 4.6), light_plane("small", "#c2543a", 1.7)
    half_span, back = 2.06 * 4.6, 118
    ribbons = []
    # Seen from behind, the left vortex (+Y) turns clockwise and the right one anticlockwise:
    # the air goes up outside the wing tips and down between them.
    for side, turn in ((1, 1), (-1, -1)):
        for phase in range(3):
            points = []
            for i in range(560):
                s = i / 559 * back
                r = 0.25 + 2.5 * (1 - math.exp(-s / 30))
                a = turn * (s * 0.42) + phase * 2 * math.pi / 3
                points.append(Vector((-3 - s, side * (half_span * 0.94) + r * math.cos(a), 3.2 - 0.075 * s + r * math.sin(a))))
            tint = AVIATION if phase else "#ffffff"
            ribbons.append(tube("vortex", points, 0.15, material(f"vortex{tint}", tint, glow=1.1)))
    frame = empty("vortex frame")
    for ribbon in ribbons:
        ribbon.parent = frame
    look = camera(lambda t: (-150 + 9.5 * t, 38 - 3 * t, 33 - 0.4 * t), lambda t: (-62 + 10.5 * t, -2, 14 - 0.55 * t), 31)

    def update(t):
        x = -52 + 10.5 * t
        z = 21 - 0.55 * t
        heavy.location, heavy.rotation_euler = (x, 0, z), (0, -0.05, 0)
        frame.location = (x, 0, z)
        for ribbon in ribbons:
            # The pattern grows backwards as the vortices form.
            ribbon.data.bevel_factor_end = 0.12 + 0.88 * ramp(t, 0, 5)
        # The following aircraft stays above the path of the heavy one.
        small.location, small.rotation_euler = (x - 84, 0, z + 7.5), (0.03 * math.sin(t * 1.7), 0.03, 0)
        look(t)

    return 10, update


def approach():
    """Pilot's view at dusk: approach lights, runway lights and PAPI, first slightly high, then on slope."""
    aerodrome(night=True)
    sky([(0.0, "#0a1220"), (0.49, "#e08a4e"), (0.53, "#7a5a78"), (0.62, "#26385f"), (0.9, "#0b1630")], 0.5)
    moon = bpy.data.lights.new("dusk", "SUN")
    moon.energy, moon.color = 0.35, (0.6, 0.7, 1)
    holder = bpy.data.objects.new("dusk", moon)
    holder.rotation_euler = (math.radians(50), 0, math.radians(60))
    bpy.context.collection.objects.link(holder)
    white, start = "#fff1d6", -90
    # Precision approach, category I: centre line over 900 m, crossbar 300 m before the threshold.
    # Widths are doubled, like the runway.
    for i in range(1, 31):
        for k in range(-1, 2):
            lamp(None, (start - i * 3, k * 0.4, 0.25), white, 0.12, 14)
    for k in range(-8, 9):
        if abs(k) > 1:
            lamp(None, (start - 30, k * 0.4, 0.25), white, 0.12, 14)
    for i in range(37):
        for side in (-1, 1):
            lamp(None, (start + i * 5, side * 3.45, 0.2), white if i < 25 else "#ffc25a", 0.12, 12)
    for i in range(13):
        lamp(None, (start - 0.6, -3.3 + i * 0.55, 0.2), "#28e07a", 0.14, 14)
        lamp(None, (90.6, -3.3 + i * 0.55, 0.2), "#ff2a1c", 0.12, 10)
    for i in range(30):
        lamp(None, (-86 + i * 5, TAXI_Y + 1.9, 0.15), "#3a6bff", 0.09, 9)
    # PAPI on the left of the runway. Units from the farthest to the nearest to the runway edge.
    slope = math.radians(4.2)
    papi_x, units = -58, []
    for i in range(4):
        y = 5.2 + (3 - i) * 1.25
        box("papi", (papi_x, y, 0.22), (0.5, 0.75, 0.35), material("papi box", "#d8dde3", 0.6))
        units.append([lamp(None, (papi_x - 0.35, y, 0.42), tint, 0.36, 22) for tint in ("#fff6e8", "#ff1c10")])
    # Farthest unit: white from the lowest angle. Nearest unit: white only when well above the slope.
    limits = [slope - math.radians(0.5), slope - math.radians(0.17), slope + math.radians(0.17), slope + math.radians(0.5)]

    def eye(t):
        x = -330 + 19.5 * t
        angle = slope + math.radians(0.34) * (1 - ramp(t, 2.8, 5.2))
        return Vector((x, 0, 0.42 + (papi_x - x) * math.tan(angle)))

    look = camera(eye, lambda t: (-52, 0, 0), 46)

    def update(t):
        position = eye(t)
        angle = math.atan2(position.z - 0.42, papi_x - position.x)
        for (clear, red), limit in zip(units, limits):
            clear.hide_render, red.hide_render = angle < limit, angle >= limit
        look(t)

    return 11, update


CLIPS = {"circuit": circuit, "holding": holding, "vertical": vertical, "wake": wake, "approach": approach}
