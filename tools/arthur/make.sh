#!/bin/bash
# Packs Arthur, his hands and Excalibur, all from the owner's one model, from `parts` into src/pendragon.ts, and lays the net of his cloak in src/cloth.ts.
# Needs Python 3.13 with: pip install bpy numpy scipy scikit-image opencv-python-headless pillow (bpy is Blender itself).
# Run: bash tools/arthur/make.sh [python]
# To make the parts anew, download the owner's model from Meshy (task in CLAUDE.md) as new.glb into an empty folder, go there, and with D=tools/arthur run:
#   base.py .; light.py . 60000; pts.py; label.py . D; fit.py . D     read, made light, sorted into tunic, cloak, head and legs, and put on his bones
#   piece.py . D; lay.py .; paint.py . D 2048                         one solid color for each piece of clothing; the cloak keeps Meshy's painting
#   mkdir h; own.py . D                                               his own two hands and his own sword, cut out of the model
# Then put joined, lay, sword and h/hands (.npz) with their pictures as .webp into parts.
set -e; D=$(cd "$(dirname "$0")" && pwd); ${1:-python3} -I "$D/pack.py" "$D/parts"
