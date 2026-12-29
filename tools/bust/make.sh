#!/bin/bash
# Makes Arthur's head anew from the owner's picture (king.webp) and writes src/bust.ts, in about two minutes.
# Needs Python 3.13 with: pip install bpy numpy scipy scikit-image opencv-python-headless mediapipe pillow (bpy is Blender itself, about 430 MB), and the free model that finds the points of a face:
# https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task, saved as face.task in the working folder.
# Run it from an empty working folder: bash /path/to/tools/bust/make.sh [python]. `see.py name 0 45 90 [bald]` then pictures it from those sides.
set -e; D=$(cd "$(dirname "$0")" && pwd); P=${1:-python3}
$P $D/ref.py; $P $D/sculpt.py .15; $P $D/paint.py                                              # the picture set upright; a skull to start from
$P $D/fit.py 3; $P $D/face.py; $P $D/strands.py                                                # the skull bent to his bones, the face on its own points, the painted strands
pids=(); for s in hair crown ear neck; do $P $D/$s.py & pids+=($!); done; for p in "${pids[@]}"; do wait $p; done
$P $D/join.py; $P $D/export.py                                                                 # all paint on one sheet, then packed
