#!/bin/bash
# Makes Arthur's clothes, cloak and sword anew and writes src/robes.ts, in under a minute. The sword is cut from the owner's picture (king.webp). The rest is what Meshy made of that picture (king.npz, paint.webp; 30 credits, geometry `latest`, paint `meshy-n1`, `t-pose`).
# Needs Python 3.13 with: pip install bpy numpy scipy scikit-image opencv-python-headless pillow (bpy is Blender itself, about 430 MB).
# Run it from an empty working folder: bash /path/to/tools/king/make.sh [python]. `show.py out.png 50 180` then pictures him from those sides.
set -e; D=$(cd "$(dirname "$0")" && pwd); P=${1:-python3}
$P $D/sword.py & S=$!; $P $D/fit.py; wait $S   # the sword raised from its picture; the clothes put onto his bones
$P $D/pack.py
