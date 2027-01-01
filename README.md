# Wheels Within Wheels

(A working name since 1 January 2027; before, Ruins arena. The repository and the links keep the old one.)

A 5v5 arena game for the browser with a watercolor look and a camera behind the player. Three classes (King Arthur, Lilith, an elf, and Mary, a human) chase the Holy Grail with guns, abilities, light and heavy melee, and a block. This is a prototype: play against bots, or online with friends and bots in the empty places.

In the arena, both teams are wish seekers after the Holy Grail, which wanders among the stones of Stonehenge and flees from whoever follows it, a little slower than anyone runs. Your team gains progress for everyone near it, faster the closer they are, and both teams can gain at once. First to 100 points wins, or whoever has more after fourteen minutes. The opening page sets another score to win, from 25 to 300, and the clock follows it. Kills give no progress; they clear the way to the Grail.

The menu also has a free for all, where everyone plays for themselves against up to nine bots or friends, and under Options the score to win, the number of bots, and a match without cooldowns (ultimates are always ready too).

Mode also has the Green Knight, a boss to face alone, with up to four friends online or with bots (Bots beside you, in Options), who pick each other up, first of the tower that is planned. He strikes a bargain, as in the poem: a blow for a blow. Wear him down until he drops to his knees, and melee lands a critical hit.

Practice, the last choice under Mode, is a yard for one alone, with no Grail and no clock: one opponent stands still, one moves about and one fights back, and a hurt friend stands by to be healed. The pause menu chooses how that one fights, and turns dying, cooldowns and charging the ultimate on or off. A card at the top says what the last hit did.

## Run it

Needs Node.js 22.18 or newer.

- `npm install`
- `npm run dev` to play locally
- `npm test` for the rules tests and bot matches
- `npm run build` to make the single-file page, `dist/index.html`

## Play with friends

Open https://sunamys.github.io/ruins-arena-next/, press **Play with friends** and send the invite link. Friends need no account. Everyone picks a class and either team, bots fill each team to five (or fewer: set the bots for each team, or none, and the other slots stay empty), and friends can still join after the match starts. You can change class during a match from the menu (Esc); it counts from your next return and costs your ultimate charge.

The match runs in the browser of whoever opened the lobby, so that page has to stay open. Players connect directly to each other, which means their browsers learn each other's internet addresses. The free PeerJS service only introduces them. Some strict work or school networks block direct connections.

The web version is built from `main` by `.github/workflows/pages.yml`. It needs one setting, once: repository Settings, Pages, Source: GitHub Actions.

## Controls

| Key | Action |
| --- | --- |
| WASD | Move |
| Mouse | Look, and shoot with the left button. Arthur has no shot of his own: his left button is melee too, and each cut throws a blade of wind through everyone in its way. The sword and the wind only both land with the very tip of the sword. Lilith looses arrows, and Mary's staff throws a perfectly straight beam that crosses the whole map, through stones, burning enemies and healing friends. Hits to the head do 1.5 times the damage, and the crosshair turns gold on a head. A bullet leaves a splash of paint where it lands, and a headshot a big golden burst |
| (always shown) | Under the map, a meter shows your team's damage per second over the last 5 seconds. Turn it off in the pause menu. The scores list everyone's total damage |
| Right mouse | Melee: tap for light, which chains up to three when it lands (Lilith's up to four, quicker and lighter), or hold for heavy. Pressed within half a second of blocking a blow it is a guard counter, straight out of the block, and next to someone whose block just broke (listen for the crack and the horn) it is a critical hit: both are held for it, and nobody else can hurt either. Crouching, Arthur stands in a guard with his point to the ground: a tap from there cuts up from below and tears most of a block away, and holding lunges with a rising cut. From halfway through its wind-up nothing but a full charge can push him out of a charged blow. Arthur's light melee chains forward while he goes forward, and forward and to a side it steps out along that diagonal with three slanting cuts, the last of which throws people up; otherwise he stands his ground and wheels the blade beside and round him. Only the first of a run of quick blows can land both sword and wind. Keep holding, up to a second more, to charge it like a smash attack (then it can be kept back two seconds longer). It launches people off the ground and away. Charged, it goes further (more than twice as far at full charge) and hits harder, and takes longer to recover from. A full charge does double damage to a block's charge, unless the block is perfect, and it knocks people out of the air; Arthur's does so at any charge, and they lie there longer the more it was charged. It does not aim itself: it goes where you look, curves a little as you turn, and dives or climbs with your view in the air. You can walk and jump while charging. Arthur's is a level slash held at his right and left side in turn; with Excalibur's light drawn it is an overhead chop that sends Double-edged Faith, a blade of light, across the map. Mary has a melee of her own: a tap is her staff, two wide sweeps and a long thrust, which heals a little when it lands. Holding it is a healing whirl, and holding longer winds her up to fly off like a spinning top. Arthur’s sword also leaves people bleeding: the longer the charge, the bigger the share of their health it takes, and every further hit adds to the bleeding. Everyone can see a charge: Arthur draws his sword back over his shoulder, little silver moons circle Lilith, and Mary has a holy light turning slowly under her feet. A rising three-note chime means a heavy is coming |
| Melee, while climbing onto a stone | A blow that clears the top: Arthur drags his sword across it and leaves people bleeding, Lilith spins low and tosses them high, and Mary's ring of light drives them furthest and heals friends a little |
| F (hold) | Block, on the ground or in the air. You cannot walk, steer or turn while it is up (you stay facing the way you raised it), but you can jump and dash; Arthur moves and turns normally in his ultimate. Blocking a heavy blow drives you and the attacker apart, them further than you, and you slide on the barrier for as long as you hold it: it bounces off stones and other blocks and throws enemies aside. With it up you are heavy and fall faster. Dash toward a teammate with it held and the dash bends to them and stops with them inside it. It soaks up 300 damage (the gold part of the health bar) and heals you for what it soaks. It stops melee and abilities completely (except the Double-edged Faith that Arthur throws with Excalibur drawn, and Mary's Dark Night and Lilith's Venom shot, which also take your block away for a second; Starfall wears a block down at half its damage, and its last bolt breaks it unless the block is perfect; Final Dawn burns a full block away in under half a second, and kills whoever does not jump out before it breaks) and so it does arrows and wind, which end at it. It runs out in about five and a half seconds, recharges in ten and only while lowered, takes all the damage for a teammate standing inside it, and is open in the back: anything that comes from behind gets in, bullets and abilities too. If it breaks you are stunned and take more damage |
| Shift | Dash, further when already running. Jump late in the dash to start a little faster than a run (a dash jump), and slide as you land to keep some of it. Just as your feet leave the ground in a jump: wavedash, which costs no cooldown. As in Smash Bros. Melee you slide to a stop with your hands free: strike, charge, shoot, cast or block all the way through. It works while the dash is on cooldown (Lilith air dashes then), and out of a block it frees your hands at once. The next jump waits a quarter of a second; crouch in it to slide on. Just after a wall jump, or pressing into a wall in the air: the same along the wall. At a corner you fly straight off. Higher in the air: an air dash, as strong as the ground dash and on the same cooldown, except that Lilith's has its own cooldown of one second |
| Press or let go of F just as a hit lands | Perfect block, after Smash Bros.: the first 5 frames after the block goes up, or the first 5 of the 11 in which it comes down. After letting go it takes a second until you can block again, unless the block was perfect. It costs no charge, sends Mary's beam on wherever you look as if it were yours, everything stops for an instant (longer for whoever struck), and you can strike back at once. A hit just as you start climbing onto a stone counts too |
| Space | Jump, as in Smash Bros. Ultimate: tap for a short hop, hold for a full hop, which shoots up and floats over the top; press again in the air to set off afresh the way you hold. In the air the keys push you, a little slower than a run, and what you had over that wears off slowly. A press just before landing still counts. Melee pressed with the jump makes a short hop with an air attack, a little weaker than usual. Against a wall: wall jump the way you hold, or into the wall to go up it. Near the top, hold it for a moment to climb on; a tap only jumps. The big stones take a full jump and then a second jump or a wall jump; from there you climb on while you hold it, behind a brief shield that also heals you for what it soaks. Arthur climbs at half the speed, with no shield |
| Melee, tapped in the air | Each class's own air attack. Arthur hurls himself where he looks, straight through people, and tears open everyone in reach of his sword: a deep wound that bleeds and halves healing. Hold it and he hangs in the air, charging, then flies further and hits harder. That is with forward held: with forward and a side he cuts down from overhead that way, and with anything else he cuts level and throws a blade of wind far ahead, golden with Excalibur drawn. Lilith does a flying kick where she looks and springs off whoever she hits, ready to kick again; a kick upward takes her second jump. Mary opens two wings of light and glides where she looks, straight through people: enemies are hurt and friends healed. Hold it to fly on, while golden dust falls from her wings. Climbing takes her second jump; without it she only glides down. Landing any of them gives back your dash and second jump. For Lilith, holding still charges a heavy |
| Ctrl or Z (hold) | Crouch: slower, steadier aim. During a dash: slide. On the way down in a jump: drop fast, also during an air attack |
| 1, 2, 3 | Abilities. Using any ability or the ultimate restores 12 health and 24 block charge |
| 4 | Ultimate (hold it for Mary's Final Dawn to keep the ring back until you let go) |
| R | Reload (Mary only). Shots in a slide cost no ammo |
| F1 (hold) | Read your abilities |
| Tab | Scores: the Grail points you brought your team, kills, deaths, damage, healing, and Barrier, the damage your block took |
| Esc | Pause and settings, with volume, mouse speed, key bindings and developer mode |
| ` (left of 1) | Developer camera, in solo matches: see your player from all sides. Mouse circles, wheel zooms, P freezes, O goes one step on, [ and ] change the speed, H hides the page |

On a phone or tablet the page shows its own controls: a stick under the left thumb, look by dragging on the right, and a button for everything else. On a computer they never appear.

These are the usual keys. **Key bindings**, on the start screen and in the Esc menu, changes any of them except Esc, with two keys or mouse buttons for each action.

## Code

- `src/sim.ts`: every rule and number. No graphics, so a server could run it.
- `src/net.ts`: online matches: packing, the host, and guests who play ahead and correct themselves. No browser parts.
- `src/link.ts`: connections between browsers and invite links.
- `src/bots.ts`: bots, using the same inputs as players.
- `src/yard.ts`: the practice yard: who stands in it and what they do, and the words for the last hit.
- `src/green.ts`: the Green Knight's rules. `src/ways.ts` and `src/oakman.ts` (his movements and his model) are made by `tools/tower/green/pack.mjs`, `src/oak.ts` draws him, and `node tools/green.cjs` pictures his fight.
- `src/world.ts`, `src/art.ts`, `src/paint.ts`: 3D arena, characters and painted textures.
- `src/king.ts`, `src/pendragon.ts`: Arthur and Excalibur, a 3D model made by the owner on Meshy, fitted and painted by the scripts in `tools/arthur` with Blender and Python: his face, hands and sword are all from that model. `src/head.ts`: opens everyone's paintings. `src/school.ts`: Arthur's overhead blow with Excalibur's light, the one of his still in code. `src/grip.ts`: his hands on the hilt.
- `src/acts.ts`: plays movements made in Blender by `tools/anim`, which are in `src/acts`. `src/saber.ts`: Lilith's sword, which she draws for her melee on the ground. Nearly all of Arthur is made there too, blows, walk, run, jumps, block and falls (`tools/anim/arthur_king.py`), and all of Mary's staff blows (`tools/anim/arts.py`). So are Lilith's standing, walking, running and shooting (`tools/anim/lilith_bow.py`), which `src/body.ts` blends into one another.
- `src/lilith.ts`, `src/lady.ts`: Lilith, a 3D model made from the owner's pictures by Meshy and Blender with the scripts in `tools/lilith`, and packed small. `src/magdalene.ts`, `src/oracle.ts`: Mary and her staff, the same way, by `tools/magdalene`. `src/parcel.ts` opens the shapes of all three.
- `src/body.ts`: the skeletons: how fighters walk and swing, and how their hair hangs.
- `src/cloth.ts`: the cloth of the cloaks. `src/skirt.ts`: the cloth of Arthur's skirt and Mary's robe, which their legs push. `src/strap.ts`: the belt end and pouches that hang on Lilith.
- `src/flinch.ts`: how a body gives way to a blow, by where it came from and how hard it was.
- `src/touch.ts`: the controls on phones and tablets.
- `src/breeze.ts`: the breeze, and how it moves his hair.
- `src/dragon.ts`: the dragon in the arena's sky.
- `src/clip.ts`: measures what goes through what, for `tools/clip.cjs`.
- `src/avalon.ts`: Arthur's legend: Excalibur in its stone, his horse, the Lady of the Lake, the Round Table.
- `src/view.ts`: effects, aiming and radar.
- `src/camera.ts`: the follow camera.
- `src/pad.ts`: gamepads.
- `src/steel.ts`: what Arthur's sword does to cloth, mail, ivory, glass, stone and grass.
- `src/motes.ts`, `src/dawn.ts`: painted particles for anything grand, and Final Dawn, which is made of them
- `src/undone.ts`: how those Final Dawn kills turn white and come apart
- `src/tongues.ts`: Tongues of Fire, Mary's 1: the flames that part from her hand and rest over her friends.
- `src/alabaster.ts`: the jar that breaks over whoever Mary heals with Pray, its oil and the spill. `src/pot.ts` is the jar itself, made from the owner's picture by `tools/jar/pack.py`.
- `src/rate.ts`: damage per second for the meter.
- `src/splat.ts`, `src/pierce.ts`, `src/tally.ts`: the paint thrown on whoever is hit, Mary's light going through people, and the painted numbers.
- `src/plate.ts`, `src/trail.ts`: health bars, everyone’s face in its rim, and the health just lost or given.
- `src/sounds`: every sound, made with ElevenLabs, cut and tuned by `tools/sounds/cut.py`. `src/audio.ts` mixes them. `src/foley.ts` makes older ones by code (in a worker, `src/bake.ts`), which play until the recorded ones are ready.
- `src/music.ts`: the older match tune, mixed in code. Only heard where a browser cannot read the recorded song (`src/sounds/song.mp3`, made by `tools/sounds/song.py`).
- `src/keys.ts`: which key does what, saved in the browser.
- `src/icons.ts`: the icons, all stained glass.
- `src/easel.ts`, `src/book.css`: the painted parchment pages and lettering of the interface.
- `src/script.ts`: the made-up signs on the pages and in the sky.
- `src/above.ts`: the sky of the title: a black hole in a ring of carved stone, the clouds drawn toward it, the circles of signs and the low sun.
- `src/wheel.ts`: the eye in that hole and the small wheels round it, made of specks of light, on the loading page and in the sky.
- `src/wet.ts`: the watercolor paint of every spell and effect.
- `src/main.ts`: menus, lobby, HUD and controls.
- `test/`: rules tests, online tests over a pretend bad connection, and full bot matches.
- `tools/`: checks that need a browser (pictures, sounds, keys, online) and a balance report.
- `CLAUDE.md`: how to continue this project with Claude Code, and `notes/`: the notes of each topic.
- `topdown/`: files from the earlier top-down view, kept for reference. They are not part of the build.

Ctrl+W closes a browser tab, and a page cannot block that. Play in full screen (Chrome and Edge hand those keys to the game there), or crouch with Z.

Arthur carries one weapon, Excalibur. Its cuts throw wind, and great golden arcs while the light is on the blade, and the bleeding it leaves stacks. He calls Hengroen, his white horse, and rides people down: look to steer, jump to leap. Anyone who hits a stone, was in the air or falls off something is knocked down. The Lady of the Lake's hand rises from a pool, drags everyone in it to the middle and holds them, and pulls people out of the air. The pool stays for about 5 seconds and takes whoever steps in later, once each. The Sword in the Stone bursts out of the ground in a mossy boulder and stands for 12 seconds: cover, a lift or something to climb. It throws up everyone close to it, friends included, and knocks down enemies a little further out. Press the same key again and he leaps to it and draws Excalibur: the stone bursts, a great blade of light flies where he looks, and for 7 seconds all his melee changes: quick cuts sweep wide, a charged one is an overhead chop that throws a blade of light across the map, his leap spins, and all the others throw a great golden arc. A fully charged heavy knocks the stone down early. His Round Table is a ring of his knights' shields and swords under a dome of light, about twice his height. Lilith's Moonwheel is a spinning kick from a handstand that stuns everyone nearby unless they crouch or block; in the air it is a spinning kick that stuns only those it catches near the head.

Not built yet: matchmaking with strangers and the Steam version.

The map is Stonehenge, in the state of a half-fallen ruin: the outer circle with its lintels, five trilithons in a horseshoe, the bluestones, the Altar, Slaughter and Heel Stones, two Station Stones, the ring of Aubrey Holes, the Avenue and the round bank. It is opened out by about a third so people fit between the stones, the bank is pulled in, and it is mirrored about the midsummer line so neither team has the better side. Every upright without a lintel and every lintel of the outer circle can be climbed. Zone B is in the middle of the horseshoe; A and C are on the grass to the south.
