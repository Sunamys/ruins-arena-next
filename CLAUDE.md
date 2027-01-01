# Wheels Within Wheels: working notes for Claude

**The game is called Wheels Within Wheels for now** (the owner, 1 January 2027), before that Ruins arena. Repositories, links, the code that joins friends and the game note's title keep the old name. A third-person 5v5 PvP arena game against bots or online with friends, for the browser now and Steam later. See `README.md` for controls and the file map. The owner also keeps a private "Ruins arena: game note" document, which holds the play links; ask them for its link if you don't have it.

## Which notes to read

These notes were split up on 31 December 2026, so that a chat reads only what it needs. **Before working on something, read its file in `notes/` first**, all of it, and every file that fits: a new blow for Arthur wants `arthur.md`, `fight.md` and `animation.md`. They hold decisions of the owner that must not be undone.

| File | Read it for |
| --- | --- |
| `notes/arthur.md` | anything of Arthur: kit, Excalibur, model, movements, sword style |
| `notes/lilith.md` | anything of Lilith (the Elf): kit, bow, sword, model, movements |
| `notes/mary.md` | anything of Mary (the Human): kit, Final Dawn, holy light, staff, model |
| `notes/fight.md` | rules and numbers of the fight: damage, blocks, stuns, jumps, dashes, camera, sizes, the Grail, game modes, bots |
| `notes/animation.md` | any movement, cloth, joints; the credits left for movements |
| `notes/look.md` | effects, particles, hits, the map, sky, grass, wind |
| `notes/interface.md` | menus, bars, icons, numbers, pointer, mouse, touch, gamepad |
| `notes/sound.md` | any sound or music |
| `notes/making.md` | **before spending any credit** on Meshy or ElevenLabs, and for pictures |
| `notes/lore.md` | **all work on the game** (the owner's rule, 1 January 2027), unless it is purely technical and the lore has no bearing on it, like switching game engines |
| `notes/places.md` | ideas for future locations: before designing any map or floor of the tower |
| `notes/tower.md` | the tower, the Green Knight, anything PvE, the films Excalibur and The Green Knight |
| `notes/godot.md` | Godot, or anything that would have to be built again there |
| `notes/assets.md` | where every model, picture, sound and font comes from: **add to it with anything new** |
| `notes/code.md` | changing code: how it is built, online play, every check script, known gaps |

**Keeping them:** write a new note into the file of its topic and change or remove the note it replaces, in place of adding another beside it. **Keep mainly what the owner likes** (their wish, 31 December 2026): when they turn something down, delete its note, and leave a few words of "no such thing" only where a later chat could easily bring it back. This file stays short: only what every chat needs. The game note is split into sections too, with an index at its top made from its headings (the owner's wish): put every new line under the heading it belongs to, or give it a new one. `test/notes.test.ts` checks its length and that every file is in the table.

## This is a separate copy

This repository, `ruins-arena-next`, is where large changes are tried. `Sunamys/ruins-arena` is the main game: on 29 December 2026 the owner had everything up to commit 3c96d33 here put there as well. Do not push to `ruins-arena` again until the owner asks, and leave its own play link alone. The game note describes this copy since 29 December 2026, when the owner asked for it to be brought up to date, and lists the links of both. This copy has its own web version for playing with friends, https://sunamys.github.io/ruins-arena-next/, which the owner asked for. This copy has its own private play link, https://claude.ai/artifact/1dpvW2ybS31cDyxxhVkL6N, made of `dist/index.html`: update that one after every change. The owner also asked for this repository to be updated (committed and pushed) at the end of every task, without being asked again.

## Where things stand (31 December 2026)

Everything asked for so far is done, pushed and live. Two fights can be played: the henge (the Holy Grail, 5v5 or free for all) and the Green Knight, the first boss of the tower, alone or with friends. The move to Godot was begun on 31 December 2026 (`godot/PLAN.md`), in a repository of its own. The owner compared Unity and settled on Godot (`notes/godot.md`). **This browser game had its last update on 1 January 2027, the title with the black hole** (the owner): build nothing new here unless they ask. It stays up as the free taste that is to lead people to the full game, which is the Godot one (`Sunamys/wheels-within-wheels-godot`), for Steam. The notes here still hold for both. More of the tower waits for the owner's word. Read this file first, then the notes the work needs; `README.md` has the controls and the file map.

- **Waiting for the owner's ear and eye:** the newest sounds and numbers (search `notes/` for "judged" and "heard"), the camera's place, and speed on a real graphics card.
- **Asked for, for later:** Arthur's arms and wrists within what a real body can do (`notes/animation.md`).
- **To update the play link:** `publish_files` of the `claude-artifacts` server, slug `05244f18-3426-4361-90c8-78334411c39b`, `index.html` from `dist/index.html`, with the version that `list_files` gives as `base_version`. Call it updated, not published: it is private.
- Work may be asked for while other work is running. Finish both, and answer for all of it at the end.
- They/them for the owner, who prefers short, plain answers.

## What the owner wants, always

The rest of it is in `notes/`, by topic.

- **The idea of the game, in the owner's words:** "combining deadlock and smash bro mechanics make two great parts to draw from". Deadlock gives the camera, the shooting, the momentum and the height to fight over; Smash Bros. gives the melee: charged smashes, the block that shrinks and cracks, blows by direction, launching people and following them. Look to those two first when something new is needed.
- **Dark Souls 3 and Elden Ring are favorites of the owner too** (30 December 2026; they are not sure whose mechanics they prefer). They want these brought in whenever possible, and will most probably draw on the weapon movesets. **Suggest, do not build:** when a piece of work touches something those games do well, offer the idea in a few plain sentences and wait for a yes. Look the move or number up first. The rule that every moveset comes from a real style still holds: take the timing, weight and reach from those games, and the form of the movement from the real school. Mind what the owner has already settled: no energy or stamina bar, no buff for blocking, no rolls for now.
- **The owner likes a lot in Jujutsu Kaisen too** (31 December 2026): when a piece of work has a good place for something from its ability designs or its visual effects, suggest it in a few plain sentences and wait for a yes, as with the games above. Look the ability up first. The look stays the watercolor painting and the Western faces, whatever is taken from it. **Not for Mary:** three ideas of that kind for her 1 were too much of it and diluted her main theme (the owner, the same day), so hers come from her own story alone. For the others, use it sparingly, and never in place of a character's own theme.
- **The look comes first:** watercolor, like the first generation of Pokémon art. They love the brush effect over the whole picture (the painterly filter in `src/view.ts`). Never remove it, and check new art through it. The owner wants one consistent watercolor painting style for everything in the game. If a request seems to ask for another style, confirm it with them before building it.
- **One style everywhere:** every part of every fighter, weapon, map and effect must look like it belongs to the same watercolor painting: brushed color (`paint`), soft edges, no plain plastic or clay surfaces. Compare new parts with the rest, side by side, before calling them done.
- **ElevenLabs, Meshy and Blender: use each of them whenever it is relevant, and always ask the owner's permission before spending credits**, the owner's rule for all three. Say what it costs first. A retake that the batch did not name is a new question. This holds for picture edits too: they were free of asking for a few hours on 29 December 2026, until the owner said to ask whenever credits are spent. Ask once for every batch of spending: one question that names everything in it and the whole cost. Blender runs here and costs nothing, so it needs no asking.
- **Sound is one of the most important parts of the game to the owner, if not the most important** (30 December 2026): it must be immersive and have depth. Give it the same care as the picture: every new thing gets a sound made for it, and think of layers (the touch, the body, the tail), distance, direction and the space around, not only of the sound itself.
- **A Western feel:** the owner wants the game to keep the look of Western storybook illustration. Faces must not look like anime characters: natural eyes, a real nose and jaw, solid brows. Arthur's is the one of his 3D model (stern, straight low brows, blue-gray eyes, a firm jaw), as they asked.
- **Use height:** the owner wants verticality used whenever possible, in places and abilities made for the game's movement (jumps, wall jumps, climbs, flights). Think of it first for any new map, ability or mode.
- Weighty, intentional movement. Animation should be subtle and grounded, not cartoonish or exaggerated.
- Everything works in the air: guns, melee, blocking and every ability. Keep it that way for anything new.
- Classes are named after their races, except that the owner named the Elf Lilith and the Human Mary (Magdalene until 31 December 2026, when the owner had her renamed so that it is less obvious who she is; files and code names such as `src/magdalene.ts` keep the old name, but **never write Magdalene where players can see it**), and that Arthur has his own ("Arthur", "the Elf" and "the Human" in these notes; `elf` and `human` in code, where Arthur is the first name in `Cls`, an older one. The scripts in `tools` also take `arthur`). They stand and move on full skeletons (`src/body.ts`); the owner found the old ones stiff and uncanny, and wants fluid movement that uses the whole body, above all in the walk.
- **RULE: movement speeds and walking animations match** (the owner, 30 December 2026): whenever a speed or a walk changes, change the other with it, so that no foot slides. The run and walk of Lilith are tables of footfalls (`src/tread.ts`) that both Blender and the code read; tests measure the slip.
- **RULE: the game is to be rich in historical references, and the owner wants a summary of each one when it is added** (30 December 2026): moves, weapons, clothes, symbols, places, sounds and names alike. Look each one up first. When it goes in, tell the owner in two or three plain sentences what it is, where and when it comes from, and where it is in the game, with a source, and say so if it is legend or disputed; put the same summary in the game note under "Historical references". The references already in the game were summarized there on 30 December 2026. Descriptions inside the game stay short and basic, and players are still never told outright who Mary is.
- **Subtle biblical references are welcome** (the owner, 30 December 2026), after the way Neon Genesis Evangelion handles them in its visual style: symbols in shapes, light and composition, never explained to players. They must never overshadow the main things. It is about how the symbols are used, not a change of art style: the watercolor and the Western look stay. Suggest them where a piece of work has room for one, look each up first, and wait for a yes; the rule on historical references above holds for them too.
- **RULE: every weapon's moveset is based on a historical style or another real one** (the owner, 30 December 2026). Before making or changing a blow, pick the real school or art it comes from, look up how the movement is really done, and name it in the code and in these notes. The owner wants every style kept in these notes, so update this list with every new or changed move:
- No roguelikes. Ignore match length, timeouts and ties for now.

## UI

**RULE: judge the UI by eye first** (the owner, 1 January 2027). When designing any menu, bar, icon or screen, here or in Godot, take pictures of it in the running game and judge how beautiful it is. That comes before the text and the layout. How to do it, and everything already decided about the UI: `notes/interface.md`.

**The UI is to represent the gods and angels**, as if the game itself could be something they made (the owner, the same day). Never explained to players.

## Teaching the owner

The owner has never made a game before and asked to be taught along the way (31 December 2026), with a post by another first-time developer to keep in mind (https://www.reddit.com/r/aigamedev/comments/1yxfc27/, pasted by them, since it cannot be fetched). Its point: beginners do not know which problems are already solved, so the AI invents slow answers to them. What we take from it:

- **Before building a new system or kind of thing** (not for small changes), look up how games and studios usually solve it. Tell the owner in two or three plain sentences what the usual way is, whether we follow it, and why. Say so when what they ask for has a known easier way.
- **Name what they have not thought of:** if a plan leaves out something games normally need, say it once, briefly.
- **When a mistake in the structure is fixed, add a check** that would catch it next time, where one is possible.
- **Teach in passing:** one idea at a time, from their own game, with its usual name so that they can look it up. No lectures.
- Ready-made models and motions are good for trying an idea, but many games share their look. The owner's rules on style, Meshy and presets go first.

## Which model does what

**RULE: use Sonnet where it is enough** (the owner, 31 December 2026, to use less of their Claude allowance):
- **Hand long, clear jobs to a helper on Sonnet** (the Agent tool with `model: "sonnet"`): the full set of checks, taking and sorting many pictures, the same change in many places, long updates of notes. Tell it everything it needs, since it does not know the conversation, and check its result before reporting it.
- **Do not hand over very small changes:** explaining and checking them costs more than doing them. Nor anything that spends credits.
- **Say so before starting when a whole request would suit Sonnet** (a number, a color, a text, a volume, upkeep), in one sentence, so that the owner can switch in the model picker or start a new session. Claude cannot switch the model of a conversation itself. Say it once in a session, and do not hold up the work for it.
- **Keep on Opus:** rules of the fight, online play, animation, big effects and new art, bots and balance, the camera, Godot, design talk, and bugs nobody can explain.

## After every change

**RULE: test by the size of the change** (the owner, 30 December 2026, to use less of their Claude allowance):
- **Small change** (a number, a color, a text, a sound, one effect or one movement): `npx tsc --noEmit`, `npm run build`, only the test files that touch it, and one picture if it can be seen.
- **Big change** (rules of the fight, the map, sizes, online play or its packing, controls, bots, or many things at once): everything in steps 1 and 2, with `tools/keys.cjs`, `tools/online.cjs` and bot matches where they apply.
- **Only notes or pictures for the owner:** no tests. Leave the play link alone if the game did not change.
- In doubt, count it as big. Say in the report which checks were left out.

1. `npx tsc --noEmit`, `npm test` and `npm run build` (small change: as above).
2. Look at it and measure it with the scripts in `notes/code.md`. You cannot hear sounds, so say so and ask the owner to listen.
3. Commit and push to `main`. The owner asked for no pull requests.
4. The web version, https://sunamys.github.io/ruins-arena-next/, deploys itself from `main` once every test has passed there (some minutes); if one fails, the older version stays up. Check that the page is about 16 MB (31 December 2026); about 5 KB means the raw source was published, because the Pages source was set to a branch instead of GitHub Actions.
5. Update the play link (a private Claude artifact made of the single file `dist/index.html`). It does not follow GitHub by itself.
6. Update the game note without being asked, and tell the owner what changed. Then copy it to `GAME_NOTE.md` (the owner wants it on GitHub, 31 December 2026): export it as markdown, keep the line at the top, and **leave out every section marked private**, since this repository is public.
