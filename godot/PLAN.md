# Moving to Godot: checkup and plan

Written 31 December 2026, after the owner said "Godot felt good". **The owner said to begin on 31 December 2026**, in a repository of its own.

## In short

- The move is worth planning for. The art, the movements, the sounds and the design carry over. The code, the effects and the screens have to be made again.
- The biggest danger is **speed**, not looks. The rules of the fight cannot simply be converted into Godot's own language: it is too slow for them (measured, see below).
- **Decided by the owner (31 December 2026): a program to download, without C#, with Godot's full graphics.** See the next part.
- Then test the three risky things small, before moving anything big.

## Decided: a download only, no C#, the better graphics

The owner's last word on 31 December 2026: "just make it download no c# but use the better graphics". Before that it was to go into the browser later; that is no longer planned.

- **A program to download, for Windows first.** Godot 4.8, the standard version (not .NET).
- **Everything is written in Godot's own language (GDScript).** Where that is too slow, only the slow part may be moved to C++ (GDExtension).
- **Godot's full renderer (Forward+)**, which the browser cannot run. Going into the browser after all would mean redoing part of the look, the brush effect first.
- **The work is in its own private repository, `Sunamys/wheels-within-wheels-godot`** (`ruins-arena-godot` until 1 January 2027). Its `README.md` and `CLAUDE.md` say how it is built. This browser game stays up; its last update was on 1 January 2027.
- **Speed, measured with the real rules:** a step of the rules and ten bots takes about 3 ms in Godot, of 16.7 (on the computer Claude works on). The guess further down (4 to 20 ms for the rules) was too dark.
- **The rules are the same:** they are converted by a program, and 18 bot and key-mashing matches come out the same in both games, every number of every fighter at every step.

The comparison below is what was known before this was decided.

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
- That was a guess from a stand-in. The real rules are to be timed before any of them is moved to C++.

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
5. **Done (31 December 2026): the web version goes live only when every test passes.**
6. **Done (31 December 2026): the notes** were 160,000 letters and every chat read all of them. `CLAUDE.md` is now a short main file, and `notes/` has one for each topic.
7. **The page has grown to 15.7 MB** (it was about 8), nearly 3 of it the Green Knight.
8. **Begun (31 December 2026): the list of where everything comes from** is `notes/assets.md`. The terms of each service still have to be read before selling, and Steam asks what was made with AI.

## What carries over

| Nearly as it is | With work | Made again |
|---|---|---|
| Models, skeletons, Blender and Meshy movements | The rules and the bots: converted to Godot's language, then checked against today's | All screens and the king's book pages |
| All recorded sounds and the song | How people move: blending, feet, hands on the weapon, cloth | All spell effects and particles |
| Every number, and all the design decisions | The camera | The henge |
| | The brush effect: a first version runs in the test | Online play |
| | The mixing and layering of sounds | Key settings and gamepad, for which Godot has tools of its own |

## The steps

Each ends with something the owner can play or see, and with a yes or no.

**0. Decide** browser or program. Freeze the browser version except for repairs, once the chats that are still working have finished.

**1. Three small tests of the risky things.** Rough looks are fine. If one fails, we change the plan before much is spent.
- *Speed:* ten fighters with the brush effect, on the owner's own computer.
- *Rules:* the rules in Godot's own language, playing whole bot matches with the same result as today's, and timed.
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
- The owner's rules on style, history, sound and movement in `CLAUDE.md` and `notes/` stay as they are.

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
