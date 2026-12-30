#!/bin/bash
# Makes movements in Blender anew: bash tools/anim/make.sh lilith_draw [more names] (PYTHON=/path/to/python if it is not python3). Writes src/acts/<name>.ts for the game and tools/anim/<name>.blend to open in Blender, a second or two each. Lilith's (draw fall rise thrust smite away) are all in lilith_sword.py, and those with her bow (stand walk run shoot star) in lilith_bow.py. Arthur's (wrath rise cross middle) are in arthur_chain.py, on the rig in knight.py. Needs: pip install bpy (Python 3.13).
set -e; cd "$(dirname "$0")/../.."; T=$(mktemp); trap 'rm -f "$T"' EXIT
for n in "$@"; do case $n in lilith_stand|lilith_walk|lilith_run|lilith_shoot|lilith_star) C=elf; F=lilith_bow ;; lilith*) C=elf; F=lilith_sword ;; magdalene*) C=human; F=$n ;; arthur*) C=orc; F=arthur_chain ;; *) C=orc; F=$n ;; esac
node tools/anim/bones.ts $C > "$T"; echo "== $n"; "${PYTHON:-python3}" tools/anim/$F.py "$T" src/acts/$n.ts tools/anim/$n.blend | grep -v '^Info\|^Saved\|^$'; done
