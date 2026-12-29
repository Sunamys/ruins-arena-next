#!/bin/bash
# Packs Magdalene, her hands and her staff from `parts` into src/oracle.ts, and lays the net of her cloak in src/cloth.ts.
# Needs Python 3.13 with: pip install bpy numpy scipy scikit-image opencv-python-headless pillow (bpy is Blender itself).
# Run: bash tools/magdalene/make.sh [python]
# To make the parts anew, download the owner's models from Meshy (tasks in CLAUDE.md) as red.glb, white.glb, blue.glb and staff.glb into a folder M, take an empty folder W and D=tools/magdalene, and run:
#   load.py M W; label.py W D; show.py W D; light.py W 56000 3072     the models read, sorted into skin, hair and cloth, and made light
#   parts.py W D; fit.py W D; fit2.py W D; join.py W D                what is what; put on her bones; cloak, robe, feet and what she wears beneath
#   lay.py W; paint.py W D 2048                                       laid out flat, and painted anew by Python
#   mkdir W/h; hands.py W/h 1900; staff.py M/staff.glb W 4200         one hand, open and closed; the staff
# `see.py W D out.png "(30,(0,0,50),110,500,700)"` pictures her. Then put joined, lay, staff and h/hands (.npz) with their pictures as .webp into parts.
set -e; D=$(cd "$(dirname "$0")" && pwd); ${1:-python3} -I "$D/pack.py" "$D/parts"
