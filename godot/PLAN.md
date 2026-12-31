# Moving to Godot: checkup and plan

Written 31 December 2026, after the owner said "Godot felt good". **Nothing here has been started. Each step waits for the owner's word.**

## In short

- The move is worth planning for. The art, the movements, the sounds and the design carry over. The code, the effects and the screens have to be made again.
- The biggest danger is **speed**, not looks. The rules of the fight cannot simply be converted into Godot's own language: it is too slow for them (measured, see below).
- Decide first: **should the Godot game run in a browser, or be a program one downloads (and later Steam)?** The advice is a **program**, with the browser game left as it is for playing with friends meanwhile.
- Then test the three risky things small, before moving anything big.

## The first decision: browser or program

| | Program (Windows, later Steam) | Browser |
|---|---|---|
| Language for the rules | C#: fast, and close to the TypeScript we have | C# in the browser is not confirmed for Godot 4.7. Godot's own language is too slow. C++ is possible, but needs a Godot built by ourselves |
| Look | Godot's full renderer | Only its simplest one, "Compatibility" |
| Online | Through Steam later; for early tests the same way as now, with a plugin | The same way as now, built in |
| For friends | A download, and Windows will probably warn about an unknown program until it is signed or on Steam | One link, nothing to install |

What would be lost is the link that friends can just open. That is why the browser game should stay up until the new one is better. The tower was planned for the browser with friends, so this choice changes that plan too.

## What was measured

- One step of the fight takes 0.16 ms for the rules and 0.11 ms for nine or ten bots, in today's language (JavaScript). There are 60 steps a second, so there are 16.7 ms for everything, drawing included.
- A small test of the same kind of sums (ten people against 80 stones and each other) ran **25 to 120 times slower** in Godot's language (0.39 ms against 0.003 to 0.015). It was a small stand-in and not the real rules, on this computer and not in a browser, so take it as a rough size.
- By that, one step of the rules would take about 4 to 20 ms. And a guest in an online match replays several steps each time news arrives from the host, 20 times a second. That cannot work.
- So the converter in `godot/arena/port`, which writes Godot's language, should not be finished as it is. Its first half, which reads our rules, could be reused to write C#.

## The checkup

**Good, and rare in a first game:**
- The rules know nothing of the graphics. That is what makes a move possible at all.
- 283 tests; all passed today. The same bot matches could be played in both versions and compared step by step.
- Models, movements and sounds are kept with the scripts that made them.

**To fix, most important first:**
1. **Never tried for real:** online play between real homes, speed with ten players on a real graphics card, touch on a real phone. An evening with friends would answer most of it.
2. **New work goes into parts that will be thrown away.** Every new screen, effect or online feature in the browser version now has to be made twice.
3. **The code is very dense.** `src/sim.ts` and `src/view.ts` are about 200,000 letters each, in lines hundreds of letters long. Hard to read, and two chats changing the same line collide. In Godot: one file for each class, ability and effect.
4. **Numbers live inside the code.** Studios keep damage, speeds and times in data files that can be changed without touching code (look up "data-driven design"). Do it as part of the move.
5. **The web version goes live even if a test fails.**
6. **The notes (`CLAUDE.md`) are about 155,000 letters**, and every chat reads all of them at the start, which uses up allowance. Split them: a short main file, and one for each class, the tower, sound and so on.
7. **The page has grown to 15.7 MB** (it was about 8), nearly 3 of it the Green Knight.
8. **No single list of where everything comes from** was found (Meshy, ElevenLabs, fonts, Midjourney) with the terms of each. It is needed before selling, and Steam asks what was made with AI.

## What carries over

| Nearly as it is | With work | Made again |
|---|---|---|
| Models, skeletons, Blender and Meshy movements | The rules and the bots: converted to C#, then checked against today's | All screens and the king's book pages |
| All recorded sounds and the song | How people move: blending, feet, hands on the weapon, cloth | All spell effects and particles |
| Every number, and all the design decisions | The camera | The henge and the detailed grass and stone |
| | The brush effect: a first version runs in the test | Online play |
| | The mixing and layering of sounds | Key settings and gamepad, for which Godot has tools of its own |

## The steps

Each ends with something the owner can play or see, and with a yes or no.

**0. Decide** browser or program. Freeze the browser version except for repairs, once the chats that are still working have finished.

**1. Three small tests of the risky things.** Rough looks are fine. If one fails, we change the plan before much is spent.
- *Speed:* ten fighters with the brush effect, on the owner's own computer.
- *Rules:* the rules in C#, playing whole bot matches with the same result as today's.
- *Online:* two people in two real homes, moving and hitting each other.

**2. One small piece, finished** (a "vertical slice"): the Green Knight with friends, Arthur first, in the Green Chapel. From the menu to the ending, with sound, effects, online play and picking each other up. It is one map and one boss, so it is the smallest thing that has everything in it.

**3. Lilith and Mary**, each whole: movements, abilities, effects, sounds.

**4. The henge and the Grail match**, with bots, free for all and friends.

**5. Then the rest of the tower, and Steam** (page, lobbies, credits). A Steam page should be up long before the game is out, so that people can find it.

The browser game stays playable throughout, to compare each piece with.

## Rules for the new version

- Before each new part, look up how Godot games usually do it, and prefer Godot's own tools.
- Numbers in data files, one file for each thing, no very long lines.
- The tests come with the first line of code, and nothing goes out unless they pass.
- The owner's rules on style, history, sound and movement in `CLAUDE.md` stay as they are.

## What is not known

- How long it takes. Step 1 will tell; any number before it would be a guess.
- Whether C# reaches Godot's browser version, and when. Look again before deciding for the browser.
- Whether the brush effect looks the same in Godot's full renderer.
- What it costs in allowance. Credits: hardly any, since the art is there already.

## Sources

- Browser: only the Compatibility renderer: https://docs.godotengine.org/en/4.7/tutorials/export/exporting_for_web.html
- C# in the browser, still open: https://forum.godotengine.org/t/is-there-an-update-on-exporting-c-projects-to-web/128821
- C++ in the browser needs a Godot of one's own: https://forum.godotengine.org/t/how-to-build-a-gdextension-c-library-for-web/129067
- Online, in the browser and with a plugin outside it: https://docs.godotengine.org/en/4.7/tutorials/networking/webrtc.html
- Online through Steam: GodotSteam, https://godotsteam.com
