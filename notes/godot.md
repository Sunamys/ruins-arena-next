# Godot

Read `godot/PLAN.md` too before any Godot work.

## Godot it is, not Unity (1 January 2027)

The owner asked about Unity, had the two compared, and **settled on Godot**. Do not suggest changing engines again unless they bring it up. Why, in case they ask:
- The Green Knight can already be played whole in Godot with Arthur, Lilith and Mary, and it ran at 140 pictures a second (their screen's limit) on the owner's computer. In Unity nothing exists.
- Godot is free whatever the game earns. Unity is free below $200,000 a year, and its free license is activated by signing in to its own app, so Claude could probably not build or test there.
- Consoles: the porting tools were given to the Godot Foundation in December 2026 and are to become free, but are not out yet (https://godotengine.org/article/godot-foundation-receives-donation-of-console-porting-technology-from-w4-games).
- What Unity does better: a browser version, and a faster language (live cloth). In Godot, live cloth would need C++ or Godot's own bone springs.

## The Godot test (30 December 2026)

The owner is thinking of moving to a game engine and said yes to a small test in Godot, made without installing it on their computer: Arthur, one stone, his quick cuts straight ahead and the brush effect, with Lilith standing still as the target. It is all in `godot/`, apart from the game, which it does not change. **On 31 December 2026 the owner said they are quite set on moving to Godot soon.** The same day they judged the test: "Godot felt good". **The checkup and the plan are in `godot/PLAN.md`** (31 December 2026): read it before any Godot work. **The same day the owner said to begin the move, in a new repository (`Sunamys/wheels-within-wheels-godot`, private), as a program to download, without C#, with Godot's full graphics.** No browser version is planned any more. How that is done is at the top of the plan. Mention it when something asked for would have to be built again in Godot (screens, effects drawn by code, online play), since models, movements, sounds and the numbers of the rules carry over far more easily. What to compare is how it feels next to the same chain in the browser game.
- Private link: https://claude.ai/artifact/TJTm4ZQeJw3qiQ9XATgLdn (slug `d4fdbd90-9834-4b4c-a52b-be190f5634d9`, the six files of `dist/godot-page`, by `publish_files`). It is a page of its own: never put it on the game's play link.
- `bash godot/make.sh` makes it from nothing (needs `npm ci` and ffmpeg; fetches Godot 4.7.1). `SKIP=1` leaves out carrying the art over. `node godot/check.cjs` plays the built page in a browser.
- `godot/export/carry.ts` plays the real rules and the real body and writes down every step as clips, so the movements are the game's own. The models, sounds and clips it makes are not in git. `godot/game/knight.gd` has the rules, with the same numbers as `src/sim.ts`: change both if one changes (a test compares the quick cuts; they were brought up to date on 31 December 2026, but the page behind the link is older).
- Left out: the wind of the cuts, every other blow and ability, the second jump, other people, walls for the camera, live cloth (the cloak is in the clips, with a little swing laid over it), touch.
- Godot's browser graphics cut off what is brighter than white, so everything is drawn at 0.7 and `brush.gdshader` brings it back.
- **Mary complete in Godot, with the henge and the Grail match** was asked for by the owner on 30 December 2026 and then **paused by them: do not go on until they ask.** `godot/arena/port/port.cjs` is the start of it: a converter that turns `src/sim.ts`, `bots.ts` and `camera.ts` into Godot's language. It gets through `sim.ts`, stops at the bots, and none of it has been run or checked. The plan was a page of its own, with all ten players Mary.
