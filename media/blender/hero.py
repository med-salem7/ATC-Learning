"""Renders the still picture of the public pages: the approach scene, with room for the headline."""

import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from clips import approach  # noqa: E402
from kit import quality, reset, sky  # noqa: E402

output, width, samples = Path(sys.argv[1]).resolve(), int(sys.argv[2]), int(sys.argv[3])
reset()
_, update = approach()
# Bluer than in the clip, to sit with the navy of the pages.
sky([(0.0, "#0a1220"), (0.49, "#e79a5c"), (0.525, "#6f6480"), (0.6, "#23406e"), (0.9, "#0b1f3a")], 0.55)
quality(samples, width, width // 2)
# On the slope: two white and two red PAPI units.
update(8.6)
lens = bpy.context.scene.camera.data
lens.lens = 40
# Moves the runway to the right without turning the camera.
lens.shift_x, lens.shift_y = -0.15, 0.035
bpy.context.scene.render.filepath = str(output)
bpy.ops.render.render(write_still=True)
