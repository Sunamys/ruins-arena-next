#!/bin/bash
# Makes Arthur's clothes, cloak and sword anew from the owner's picture (king.webp) and writes src/robes.ts, in under a minute.
# Needs Python 3.13 with: pip install bpy numpy scipy scikit-image opencv-python-headless pillow (bpy is Blender itself, about 430 MB).
# Run it from an empty working folder: bash /path/to/tools/king/make.sh [python]. `show.py out.png 50 180` then pictures him from those sides.
set -e; D=$(cd "$(dirname "$0")" && pwd); P=${1:-python3}
$P $D/sword.py & S=$!; $P $D/cut.py; wait $S   # the sword raised from its picture; every piece of cloth cut out and laid flat
$P $D/sew.py; $P $D/pack.py                    # sewn and hung in Blender, then packed
