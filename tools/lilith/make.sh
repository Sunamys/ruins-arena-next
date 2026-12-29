#!/bin/bash
# Packs Lilith into src/lady.ts, in under a minute: bash tools/lilith/make.sh [python]. Needs numpy, scipy and pillow.
# `parts` holds her as the steps below left her: her shape on her bones (fitted.npz), her paint, and her hands with their guards (wrist). To change those, take her two models from Meshy again (tasks 01a2c2d0-f93d-76e7-a6a7-61411d0a3e6c, the T-pose, and 01a2c2fc-8d46-71b9-93f3-0897b3103bac, the pose of the picture) and go through, in this order:
#   paint, grade, light   the full model made light, with its paint made warm (lilith.glb)
#   fit, hands            onto her bones, arms lowered, sword and braid apart; closed hands
#   plain, ivory          Meshy's own ivory and gold on the armor, over the warm paint
#   hose                  the cloth behind, like the front of her pelvis
#   wrist, sleeve         hands and guards of the second model, the guards painted like the forearm covers
# Each says at its top what it takes and gives. They need bpy (Blender), opencv and scikit-image too. The paint is made cooler at the end, in pack.py, because the sun over the henge is so golden (COOL).
set -e; D=$(cd "$(dirname "$0")" && pwd); ${1:-python3} $D/pack.py $D/parts
