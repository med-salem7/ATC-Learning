# Lesson videos

The clips are modelled and rendered with [Blender](https://www.blender.org) from the scripts in this folder: `kit.py` (aircraft, fictional aerodrome, light, camera), `clips.py` (the five scenes) and `render.py`. No outside model, texture, logo or real aerodrome is used.

```bash
python3.13 -m venv .venv && .venv/bin/pip install bpy==5.3.1
```

A quick look at two moments of a clip:

```bash
.venv/bin/python media/blender/render.py holding /tmp/frames --at 3.6 12.5
```

The whole clip, then the files used by the site (needs `ffmpeg`):

```bash
.venv/bin/python media/blender/render.py holding /tmp/frames && media/blender/encode.sh /tmp/frames holding 5
```

The last number is the second shown as the poster. A clip takes 10 to 20 minutes on four processor cores. An interrupted render continues where it stopped: use a new folder after changing a scene.

After a change, check the step times in `apps/frontend/src/three/video/model.ts` and their texts in `fr.json` under `viz.video`. **An expert must review the clips and these texts with the lesson.**

## Picture of the public pages

```bash
.venv/bin/python media/blender/hero.py /tmp/dusk.png 2400 28
```

Then save it as WebP, 2400 and 1200 pixels wide, in `apps/frontend/src/assets`.
