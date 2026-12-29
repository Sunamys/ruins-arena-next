#!/bin/bash
# Makes movements in Blender anew: bash tools/anim/make.sh lilith_draw [more names] (PYTHON=/path/to/python if it is not python3). Writes src/acts/<name>.ts for the game and tools/anim/<name>.blend to open in Blender, a second or two each. Lilith's (draw fall rise thrust smite away) are all in lilith_sword.py. Needs: pip install bpy (Python 3.13).
set -e; cd "$(dirname "$0")/../.."; T=$(mktemp); trap 'rm -f "$T"' EXIT
for n in "$@"; do case $n in lilith*) C=elf; F=lilith_sword ;; magdalene*) C=human; F=$n ;; *) C=orc; F=$n ;; esac
node tools/anim/bones.ts $C > "$T"; echo "== $n"; "${PYTHON:-python3}" tools/anim/$F.py "$T" src/acts/$n.ts tools/anim/$n.blend | grep -v '^Info\|^Saved\|^$'; done
