Unfinished: Mary from a T-pose of the owner's on Meshy, to replace the model in the game, whose sleeve was stuck to her arm. Nothing here is used by the game yet.

The first T-pose (task `01a2ca04-4f0a-7068-b773-073ea2d2c84d`, 31 December 2026) was given up because of its hair; the owner is making a new one. What already went well with it: robe, sleeves, cloak, feet, and the place of her face. The numbers for places on her (in `parts.py`, `stand.py` and the end of `paint.py`) belong to that model and have to be measured again.

With the model as `W/red.glb` in an empty folder W, needing the same Python packages as `../make.sh`: `light.py W 58000`, `parts.py W`, `stand.py W`, `lay.py W`, `paint.py W .. 2048`, then `../see.py W .. out.png "(0,(0,0,51),108,560,760)"` to look at her. After that come `../pack.py` and the game: the cloak no longer goes over her right arm, so `held` in `src/cloth.ts` has to change with it.

`hair.npz` is her hair from the model that is in the game. The owner wants that hair, lying over the cloak and resting on it like something solid, so that it never goes through it, also in movement. Not solved: at the head it covered an eye and left a hole in her forehead, and the cloak came through it behind the shoulders.
