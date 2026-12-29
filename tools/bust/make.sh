#!/bin/bash
# Makes Arthur's sculpted head anew and writes src/bust.ts. Needs Python 3.13 with: pip install bpy numpy scipy scikit-image pillow (bpy is Blender itself, about 430 MB).
# Run it from an empty working folder: bash /path/to/tools/bust/make.sh [python]. `shot2.py` then pictures it, as h0.png to h2.png.
set -e; D=$(cd "$(dirname "$0")" && pwd); P=${1:-python3}
$P $D/sculpt.py .13; $P $D/paint.py; $P $D/top.py; $P $D/export.py
