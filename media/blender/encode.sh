#!/usr/bin/env bash
# Frames to the three files of a clip: encode.sh <frames folder> <clip> <poster second>
set -euo pipefail
frames=$1 clip=$2 poster=$3
out="$(cd "$(dirname "$0")/../.." && pwd)/apps/frontend/src/three/video/assets"
mkdir -p "$out"
input=(-loglevel error -y -framerate 20 -i "$frames/$clip-%04d.png")
ffmpeg "${input[@]}" -c:v libvpx-vp9 -crf 33 -b:v 0 -row-mt 1 -pix_fmt yuv420p "$out/$clip.webm"
ffmpeg "${input[@]}" -c:v libx264 -crf 24 -preset slow -pix_fmt yuv420p -movflags +faststart "$out/$clip.mp4"
ffmpeg -loglevel error -y -i "$frames/$clip-$(printf %04d $((poster * 20))).png" -q:v 4 "$out/$clip.jpg"
