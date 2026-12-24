"""Renders one clip, or single frames of it, as PNG files. See README.md."""

import argparse
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from clips import CLIPS  # noqa: E402
from kit import FPS, quality, reset  # noqa: E402

parser = argparse.ArgumentParser()
parser.add_argument("clip", choices=CLIPS)
parser.add_argument("output", type=Path)
parser.add_argument("--at", type=float, nargs="*", help="seconds of single frames, for a quick look")
parser.add_argument("--samples", type=int, default=4)
parser.add_argument("--width", type=int, default=1024)
options = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else None)

reset()
seconds, update = CLIPS[options.clip]()
quality(options.samples, options.width, options.width * 9 // 16)
times = options.at if options.at else [i / FPS for i in range(seconds * FPS)]
options.output.mkdir(parents=True, exist_ok=True)
for index, t in enumerate(times):
    target = options.output / (f"{options.clip}-{index:04d}.png")
    if target.exists() and not options.at:
        continue
    bpy.context.scene.frame_set(index)
    update(t)
    bpy.context.view_layer.update()
    bpy.context.scene.render.filepath = str(target)
    bpy.ops.render.render(write_still=True)
