# Code, checks, known gaps

## Checks

Build first. The browser scripts write to `dist/checks/`.
- `node tools/look.cjs classes` and `node tools/look.cjs map`: pictures.
- `node tools/keys.cjs`: volume, melee, ability and pause with real key presses. It takes about two minutes, and `tools/online.cjs` three: run them in the background, and do not build meanwhile.
- `node tools/arthur.cjs ride,lake,stone,claim`: pictures of Arthur's abilities, one after another (also `aura`, `auraside` and `auratable`, his block with Excalibur drawn, `hold` and `lithold`, his charged melee without and with Excalibur drawn, `litcut`, `litleap`, `near`, `blade`, `great`, `own`, `table`, `leap`, `shot`, and `leafA` and `leafB` for Lilith's circling moons). Two or three at a time take about a minute.
- `node tools/king/game.cjs 58 180`: Arthur at rest in the breeze, from that many degrees to his left. `STEPS=40` shows him before he plants the sword, `STEPS=200` after.
- `node tools/moves.cjs run heavy elf`: strips of a movement, frame by frame. `node tools/clip.cjs elf`: how much hair, cloak and weapon go through the body. `node tools/dragon.cjs`: the dragon.
- `node tools/online.cjs`: a host and two guests in real browser pages: lobby, teams, joining late, leaving, rematch. With `ffa`: the same for a free for all without cooldowns; `green` and `greenend`: the Green Knight with friends; `back`: closing the page and coming back.
- `node tools/sounds.cjs arthur-gun arthur-lake arthur-excalibur arthur-crash human-light elf-heavy arthur-cue arthur-block arthur-kill arthur-assist`: records sounds and measures them.
- `node --test test/foley.test.ts`: every sound is whole. `tools/sounds.cjs` records any number of them in one go (about 100 s for 32).
- `node tools/wheel.cjs` (or `phone`, `small`, `tall`): the title with the eye in the sky, loading and stopped, and the menu after it. About 40 s.
- `node tools/yard.cjs` (or `phone`): the practice yard with real clicks, its switches, and pictures of it.
- `node tools/leaks.cjs`: plays and leaves four matches and counts what stays in the graphics card's memory. Alone, about two minutes. Before 31 December 2026 some 160 paints were left behind each time.
- `node tools/music.cjs`: records the match music and measures it.
- `python3 tools/lost.py origin/main --since=<time>`: what merges dropped, since several chats push to `main` at once. The build is the same every time, so the play link is up to date when `sha256sum dist/index.html` of `main` is the one `list_files` gives.
- `node tools/balance.ts 0 6`: bot matches. Judge fairness between teams on 100, because even 40 once came out 14 to 26 when 100 gave 49 to 51. Run several ranges at once.

## How the code works

- `src/sim.ts` is the whole game, stepped 60 times a second from one `Input` per fighter, with seeded randomness and no graphics. Tests import it directly, so `sim.ts` and `bots.ts` need `.ts` in imports and only type syntax that can be stripped.
- Online: the host's browser runs the match (`HostGame` in `src/net.ts`). Guests send inputs, step their own copy of the whole match, and on each snapshot go back and replay what the host has not seen. So **every new field on `Unit`, `Shot` or `Field` must be added to the packing in `net.ts`**, and `PROTO` raised when messages or rules change. The snapshot test checks that no unit field is missing.
- **A place and the person in it are two things** (31 December 2026, the second review). Whoever takes a place over, a bot too, starts with nothing of their own (`fresh` in `Match`: kills, damage, Grail, and the score in a free for all; a team keeps its points). What the one who left had done is kept by the host until the match ends (`gone`, `Past`, `DONE` in `HostGame`), and is theirs again when they come back. A new connection has a new id, so each browser has a secret key for each lobby (`ticket` in `src/main.ts`, `key` on `Player`), which only the host may see: **send people through `shown`**. When a key comes that is here already, the old page is asked (`still`): if it answers, the new one is another player. Anything new that belongs to a person goes into `DONE` or `Past`, and into `fresh`.
- `src/link.ts` uses PeerJS. Joining tries three times and counts its time in turns of the page, because a slow computer used to run out of its one try of 20 seconds and stay stuck; the page behind the menu also rests while it joins (`joining` in `src/main.ts`). Likewise, silence only counts as a lost connection after 30 seconds, and time the page itself was stuck does not count (`SILENT`, `awake`); before that, a long hitch on the host's side threw everyone out. It cannot work inside a claude.ai artifact, so the play link there is solo and points to the web version, which GitHub Pages builds from `main`.
- A match always has ten `Unit`s. An empty slot is one with `out` set: it never lives, and a friend who joins late takes it first.
- Assists (`with` on the `kill` event) go to teammates who hurt or hexed the victim, or mended the killer, in the last 8 seconds. The host works them out; guests get them in the event.
- `me` can be on either team and at any index. Never assume team 0 or unit 0.
- Units: 40 = 1 meter. The sim's (x, y) is the ground plane and `z` is height; in three.js they become X, Z and Y.
- The map is a list of turned boxes, `STONES` in `sim.ts`, mirrored left to right: `put` places one and its reflection. Team 1 is the mirror image of team 0, so anything a bot does to one side (`hand` in `bots.ts`) must flip for team 1, or one team wins more. Bots walk on a 20-unit grid (`CELL`); keep gaps about 70 wide.
- Lintels make a second floor. Anything that checks distance usually needs to check height too (`level2`, `floorAt`, `roofAt`, `ray`).
- A raised slab is a `Field` of kind `slab`. `stand` puts it after the map's own stones in `STONES` (the first `FIXED` of them) on every step, so walls, floors, sight and climbing need no special cases. The bots' walking map leaves slabs out; `skirt` steers them round.
- **Every match has its own stones** (`ground` and `enter` in `Match`; 31 December 2026), so that one server can run several. `STONES`, `FIXED` and the stones that `ray` sees are those of the match entered last. `step`, `decide` and `View.draw` enter it themselves; anything else that asks about stones from outside must call `m.enter()` first. Never keep `STONES` in a variable of your own.
- **What the host takes from a guest has limits** (`TAKES` in `src/net.ts`): half a second of steps waiting, a share of packets, and a length. Steps over that are put together without losing a key press. After a dead line of more than ten seconds a guest is heard again; before 31 December 2026 they never were.
- **Angles that go through `fix` must stay within half a turn** (`turn(0, a)`): it holds no more than 32.7.
- **How finely the picture is painted** (`src/ease.ts`): down after 2.5 s of slow frames, up again after 20 s of good ones, and twice as long after each step up that was too much.
- What is taken out of the picture for good goes through `scrap` in `src/view.ts`, or it stays in the graphics card's memory.
- The matches have one map, `STONES` (the Green Knight has his own, see The tower). The owner had the second mode, a demon raid with its own map, bosses and music, removed in 69764ba: it is in the history before that if it is ever wanted back.
- Ability slots are called `q`, `e`, `r` and `c` in code, but they start on the **1, 2, 3 and 4** keys. Right mouse is melee and R is reload. Players can change every key (`src/keys.ts`), so never write a key name into the page: use `data-k` or `data-ks` and `relabel()` fills it in.
- `Input.light` is a melee that swings at once. Only bots use it; people tap `melee`.
- `SIZE` in `sim.ts` sets a class's height for both the hitbox and the drawing.
- Fighters are built from simple shapes in `buildFigure` (`src/world.ts`), then merged into one skinned mesh per material to keep 10 on screen cheap. `src/body.ts` moves the bones and has no graphics, so `test/body.test.ts` checks that feet do not slip and joints do not jump.
- Do not add `preventDefault()` to the canvas's pointerdown: it breaks mouse capture.
- In a slow software browser many game steps run per frame, so time key presses by game steps, not by the clock, when testing something short like a wavedash.

## Developer mode

- **Developer mode** (`dev`, `develop`, `tool` in `src/main.ts`, `free` and `orbit` in `src/view.ts`; the owner, 30 December 2026), to look at people from the front and all round. The key left of 1 frees the camera (and turns the mode on), the mouse circles, the wheel zooms, P freezes, O goes one step on, [ and ] change the speed, H hides the page. The player goes on facing where they did. A switch in the pause menu turns it on and off. Only in solo matches, since it would be cheating with friends. `node tools/dev.cjs` checks it.

## Known gaps and ideas

- The owner asked for Arthur to be weakened (health 560 to 510, the leap's damage 68 to 56 before `HARM`).
- The latest win rates of bots are under Game speed in `notes/fight.md`: Mary does best and Arthur worst. Neither more damage nor pauses in the bots' swinging helped him, so it looks like how bots use him; watch how he does with people. If Mary is too strong, look at how fast Final Dawn charges and at its `toll` first. A free for all to 100 takes bots about 11 to 14 minutes.
- Bots climb stones and lintels to chase people or to shoot from (`heights` in `src/bots.ts`), and spend about 9% of a match up there. They hold a spot for five seconds about four times a match, nearly always on top of a stone.
- On a slow machine `tools/online.cjs` can run out of time before the lobby fills.
- Speed on a real graphics card is untested with 10 fighters.
- Online play is tested between browsers on one machine and over simulated lag, not yet between real homes. If the host leaves, the match ends.
- Not built: matchmaking, the Steam version. The gamepad was only tested with a made-up one.
