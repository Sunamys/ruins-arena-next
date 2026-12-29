#!/bin/bash
# Makes a movement in Blender anew: bash tools/anim/make.sh lilith_draw [python]. Writes src/acts/<name>.ts for the game and tools/anim/<name>.blend to open in Blender, in about a second. Needs: pip install bpy (Python 3.13).
set -e; cd "$(dirname "$0")/../.."; T=$(mktemp); trap 'rm -f "$T"' EXIT; case $1 in lilith*) C=elf ;; magdalene*) C=human ;; *) C=orc ;; esac
node tools/anim/bones.ts $C > "$T"; "${2:-python3}" tools/anim/$1.py "$T" src/acts/$1.ts tools/anim/$1.blend | grep -v '^Info\|^Saved\|^$'
