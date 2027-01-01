# Ruins arena: game note

> A copy of the owner’s game note, made on 31 December 2026 and brought up to date on 1 January 2027. The original is a private Claude document: change that one, not this copy.

A third-person 5v5 PvP arena game for the browser, planned for Steam as well. Currently a prototype, played against bots or online with friends. The idea: combine Deadlock and Smash Bros.

## Contents

- [Links](#links)
- [What the game is](#what-the-game-is)
  - [The match](#the-match)
  - [The classes](#the-classes)
  - [Melee](#melee)
  - [Blocking](#blocking)
  - [Counters, critical hits and being helpless](#counters-critical-hits-and-being-helpless)
  - [Movement](#movement)
  - [The map](#the-map)
  - [Looks](#looks)
  - [Hits and effects](#hits-and-effects)
  - [Sound](#sound)
  - [Music](#music)
  - [Playing](#playing)
  - [The Green Knight](#the-green-knight)
- [Design preferences](#design-preferences)
  - [Style](#style)
  - [Movement and animation](#movement-and-animation)
  - [Height and maps](#height-and-maps)
  - [Arthur’s design](#arthurs-design)
  - [Lilith’s design](#liliths-design)
  - [Mary’s design](#marys-design)
  - [Where ideas come from](#where-ideas-come-from)
  - [Rules for the game and the work](#rules-for-the-game-and-the-work)
  - [Holy light and flakes](#holy-light-and-flakes)
  - [Weapon styles](#weapon-styles)
- [Lore](#lore)
  - [A new name for the game](#a-new-name-for-the-game)
- [Location ideas](#location-ideas)
- [Working on it](#working-on-it)
  - [Still open](#still-open)
- [Historical references](#historical-references)
  - [Arthur](#arthur)
  - [Lilith](#lilith)
  - [Mary](#mary)
  - [The world](#the-world)
  - [The Green Knight](#the-green-knight-1)
  - [From the Bible](#from-the-bible)
  - [To do: Lilith without the nature look](#to-do-lilith-without-the-nature-look)
- [Not built yet](#not-built-yet)

## Links

There are two copies. Large changes are tried in the next version, which this note describes. The main game changes only when I ask for it. The browser game had its last update on 1 January 2027; the full game goes on in Godot, in a repository of its own.

|  | Next version | Main game |
| --- | --- | --- |
| Play link (solo, private) | [Next version](https://claude.ai/artifact/1dpvW2ybS31cDyxxhVkL6N) | [Main game](https://claude.ai/artifact/4UgCpsxYti6xs14TiVgUVw) |
| Web version (for playing with friends) | https://sunamys.github.io/ruins-arena-next/ | https://sunamys.github.io/ruins-arena/ |
| Code on GitHub (main branch) | https://github.com/Sunamys/ruins-arena-next | https://github.com/Sunamys/ruins-arena |

The main game stands as it was before the new Arthur, the detailed look, the painted glass block, the cloth cloaks and the touch controls.

The web versions update from GitHub by themselves, as long as the repository’s Pages source stays on GitHub Actions. The play links do not: after a change, push to GitHub and update the play link too.

## What the game is

Two teams of five chase the Holy Grail around Stonehenge. Deadlock gives the camera, the shooting, the momentum and the height to fight over; Smash Bros. gives the melee.

### The match

- The Grail travels the map and avoids whoever follows it, slower than people run. Everyone near it gains points for their team, faster the closer they are. Kills score nothing
- The first side to 100 points wins, on a 14-minute clock. The score can be set from 25 to 300, and the clock follows it
- Free for all: everyone for themselves, with 0 to 9 bots
- Practice: a yard for you alone, with no Grail and no clock. One opponent stands still, one moves about and one fights back, the way you choose in the pause menu. A hurt friend stands by to be healed. There you can also turn off dying and cooldowns, and keep your ultimate ready. A card at the top says what the last hit did
- No cooldowns: an option for abilities and dashes. Ultimates are always fully charged too, for bots as well
- People come back after 4.5 seconds and cannot be harmed for 3 seconds, or until they attack
- You can change class in the Esc menu during any match. It counts from your next return and costs your ultimate charge

### The classes

|  | Arthur, the King | Lilith, the Elf | Mary, the Human |
| --- | --- | --- | --- |
| Role | Tough; leads the charge and shelters friends | Quick; strikes from afar and slips away | Keeps friends alive and holds enemies |
| Health | 510 | 380 | 380 |
| Weapon | Excalibur: either mouse button is melee, and his cuts throw small blades of wind, or great golden arcs while its light is drawn | Moonwood bow, and a slim sword for melee on the ground | Shepherd’s Light, a staff whose beam crosses the whole map, hurting enemies and healing friends |
| 1 | Hengroen: rides people down on his white horse | Vanish: unseen for 4 seconds | Tongues of Fire: a flame parts from her hand and rests over every friend within 12 m. Their next 3 hits set enemies alight. With no friend near she keeps it, for 5 hits |
| 2 | Lady of the Lake: a pool that drags enemies to its middle and holds them | Venom shot: a poisoned arrow, shot like any other; poison, slow and sleep, even through a block; damage wakes them | Pray: a jar of ointment forms over a friend or herself, cracks and breaks. It heals 200 and removes bad effects, and the oil that runs out over the ground heals friends within 3.5 m by 70 |
| 3 | Sword in the Stone: raises a boulder; press again to draw Excalibur’s light for 7 seconds | Moonwheel: a spinning kick on her hands that stuns; crouching avoids it | Dark Night: one enemy falls asleep for 3 seconds, even through a block. Damage wakes them |
| 4, ultimate | Round Table: a great shield for 8 seconds in which friends slowly heal. Nothing that kills instantly works on anyone inside | Starfall: a second of piercing bolts, the highest burst damage in the game. The last one breaks blocks that are not perfect | Final Dawn: a slowly widening ring that heals friends fully and kills enemies. Hold the button to keep it back until you let go; cast in the air, she hangs there. It burns a full block away evenly in 0.4 seconds: jump out at once, or die when it breaks. Jump it, or block it perfectly |
| Melee in the air | Pendragon: flies sword first through enemies and leaves them bleeding | Flying kick: where she looks, then springs off whoever she hits to do it again. It is quick: look down and tap to keep bouncing on someone’s head. Upward it takes her second jump | Seraph: flies on wings of light, hurting enemies and healing friends |

- Arthur is 6 feet tall, Lilith 5 feet 6 and Mary 5 feet 2, in real measures: 40 units in the game are one meter. Arthur’s sword reaches further with his size, and the stones stand wider apart to make room
- Hits to the head do 1.5 times the damage with a bow or staff. Lilith’s arrow is the strongest left click in the game: 37 a hit, 55 to the head
- Arthur’s sword and its wind both land only with the very tip of the blade: difficult, but possible. In a run of quick blows only the first can do it, so spacing is rewarded and mashing is not
- Arthur’s quick blows follow the keys: forward is his chain, forward and to a side is three slanting cuts, and anything else is great circles of the sword on the spot
- His forward chain has weight: he coils, the blade bursts and drags him low. The third cut is slower, hits 43% harder and drives people back twice as far. It is a trial, made in Blender, before his other blows get the same
- With Excalibur’s light drawn, all his melee changes, turns golden and does 50% more damage (the arcs, the bleeding and Double-edged Faith too), and his block has a golden aura. Every cut then throws a great golden arc, 6 m from end to end, in place of the small wind. His charged blow is a level slash, held at his right side and his left in turn, and when it lands he can follow it up almost at once; with the light drawn it is an overhead chop that sends Double-edged Faith, a blade of light, across the map, with no gold stroke before it. Both stop on whoever they strike, so the sword is seen biting in
- His sword makes people bleed, and the bleeding stacks
- Any ability restores 12 health and 24 block charge. No hit interrupts an ability; only being held helpless does

### Melee

- Tap melee for a quick blow, up to three in a row (four for Lilith, lighter and quicker). Arthur’s three straight ahead are a wide rising cut from each side and a slow, hard one straight down, each on a step forward; his three on the spot leave him where he stands. Hold it for a smash attack: up to a second longer makes it go further, hit harder and take longer to recover from, and fully charged it can be held back 2 seconds more. It launches people off the ground
- The smash has no auto aim. A full charge costs a block double, and knocks people out of the air. Arthur’s charged blows do that at any charge, and leave them prone for half a second or more. They are slower and harder than the others’, and light blows do not stop them
- Mary strikes with her staff on a tap. Holding melee is her healing whirl, which charges into a spinning top
- Melee during a climb clears the top of the stone, in a different way for each class
- Landing an air attack gives back the dash and the second jump. Bouncing off a block knocks you down for half a second
- Arthur’s air attack with no direction is the gale cut: a quick level cut that throws a blade of wind far ahead, for keeping people at a distance. With Excalibur drawn it is golden, much wider and stronger. It took the place of a turn all round him
- Air attacks leave momentum alone, as in Smash Bros. Ultimate: you steer and fall as without them. Landing in the middle of one costs a moment, and out of a short hop they do 15% less. Pendragon and Seraph are the exceptions, since they carry you themselves
- Arthur’s stance, after the longsword of Dark Souls 3: crouching lowers his sword. A tap then cuts up under a block, and held melee throws people up

### Blocking

- The block absorbs 300 damage, shrinks and cracks as it wears down, and heals its holder for what it takes. It runs out in 5.6 seconds and refills in 10.4 while lowered. It goes up at once, stays up for 3 frames at least and takes 11 to come down, in which you can jump but not attack, as in Smash Bros. Ultimate
- You cannot walk, steer or turn while it is up, but you can jump and dash. Under the Round Table Arthur moves and turns as normal. Dash at a teammate with it held and the dash bends to them and stops with them inside it
- Barriers collide: blocking a heavy blow drives you and the attacker apart, harder in the air, and you slide along the ground for as long as you hold the block. You are heavy, so you fly less far than they do and fall faster. A sliding block bounces off stones and other blocks and throws enemies aside, without damage. Perfect blocks and the Round Table stay put, and nothing moves the Green Knight
- It takes all the damage for a teammate standing inside it. The back is open: whatever comes from behind gets in. Only Arthur’s Round Table is closed all round
- It stops melee, abilities, arrows and wind completely, and nothing flies back. Double-edged Faith goes through it, Venom shot and Dark Night go through and drop it for a second, the last bolt of Starfall breaks it unless it is perfect, and Final Dawn burns through it unless it is perfect
- Perfect block: raise the block or let go of it just as the hit lands (within 5 frames of either), after Smash Bros. It costs no charge and frees your hands at once. It sends Mary’s beam on wherever you look, as if it were yours. Time stops for 11 frames for you and 14 for whoever struck by hand. For Arthur it also lasts until he has called the Round Table and can raise it
- Cooldown: 1 second after letting go before it can be raised again. A perfect block resets it, even if you keep holding. Calling the Round Table and matches without cooldowns skip it

### Counters, critical hits and being helpless

- A broken block stuns its holder for 3 seconds, and they take 50% more damage
- Guard counter, after Elden Ring: melee within half a second of blocking a blow by hand. Each class has its own, and it wears down blocks
- **Three ways to be helpless.** Stunned (Moonwheel and knockdowns) runs its time. Asleep (Venom shot and Dark Night) ends at any damage but Lilith’s poison. Open to a critical hit is a state of its own, from a broken block, or the Green Knight on his knees
- Critical hit, after Dark Souls and Elden Ring: melee near someone whose block is broken. It lasts about 1.8 seconds, nobody else can hurt either of the two, and the victim ends up on the ground. Each class has its own

### Movement

- Momentum on the ground is like Deadlock’s: speed above a run is kept and wears off slowly. Running speeds, jump height and slides follow Deadlock’s, and slides also start from a full run. Slides are short, and the next one wants a new run-up, a dash or a landing. Shots in a slide cost no ammo
- Jumps are low and move as in Smash Bros. Ultimate. Tap for a short hop, or hold for a full one, which shoots up and floats over the top. In the air the keys push you, a little slower than a run, and speed above that wears off slowly. The second jump sets off afresh the way you hold
- Wall jump the way you hold, or into the wall to go up it. Near the top, hold jump for a moment to climb on; a tap only jumps. The big stones take a full jump and then a second jump or a wall jump
- Arthur climbs at half the speed, with no shield
- Dashes share one 4-second cooldown on the ground and in the air. Lilith’s air dash has its own, 1 second
- Wavedash: dash just as your feet leave the ground, or along a wall. It needs and costs no cooldown, and follows Melee: you slide to a stop with your hands free to strike, charge, shoot or block, and it gets you out of a block at once. Only the next jump waits a quarter of a second
- Crouch during a dash to slide, and on the way down to drop fast, also during an air attack
- Everything works in the air, and you can aim straight up and straight down

### The map

- A replica of Stonehenge at dawn in watercolor, its two halves mirrored so the teams are even
- The lintels can be climbed, walked along and fought under
- A jade, feathered dragon flies in the sky, for looks only
- A light breeze moves hair and cloaks, and picks up about every 23 seconds
- The map is always the watercolor one; the brush effect can be turned on and off in the pause menu

### Looks

- The interface is an old, secret book of parchment, and every icon is stained glass
- The camera is framed like Deadlock’s: the player stands a little left of the middle, head just under the crosshair’s height, feet near the bottom of the screen
- Arthur is his new 3D model from Meshy, completely: its own face, hands and sword too. Each piece of his clothing is one solid color, except the painted cloak. He stands as the model does, then plants his sword when left in peace, and the steel glimmers in the sun
- The cloaks are real cloth, moved by gravity, air, the body, the arms and the ground. When Mary shoots, her staff lies outside her cloak and presses it to her
- Arthur’s skirt is real cloth too: his legs push it from within, it swings as he moves, and his cloak lies over it. From now on all clothing is to be pushed by the body and never go through it. Clothes that hang from a belt or waist also twirl out from it as the hips turn, on the turns people make anyway. Mary’s robe is cloth now too: all of it from the waist down moves a little, and it only starts to twirl toward the bottom. Lilith wears no skirt, so on her it is the long end of her belt and the two pouches at her left hip that hang loose, swing and fly out as she turns
- Numbers over people are written in the book’s hand. Damage is always red, except headshots, which are yellow with a crown; healing is always green under a small halo. Charged blows have a sword under them. Healers see what they heal

### Hits and effects

- Whoever is hit gives way from where the blow came, and further for a harder one: hips, chest, then head, on planted feet. It is only seen; it stuns nobody and stops no ability
- Whoever is hit gets paint thrown on them in the weapon’s colors: silver and moonlight blue for Lilith, gold and rose for Mary, gold leaf for headshots. Every hit effect is about the size of what touched
- Arthur’s sword looks like a sword really hitting what it hits: cloth, mail, ivory plate, glass, stone or grass, with slight sparks on metal. Anything new he can hit needs an effect of its own
- The ground stops every sword: earth and grass fly from the point
- Final Dawn opens a stained glass rose window on the ground, then a wall of light runs out with the colors of dawn behind it. Grand effects are made of painted particles: gold leaf, petals, feathers and rays
- All of Mary’s healing looks holy: small halos, pearl and gold light, never green. Only the healing numbers are green
- Mary’s light bursts out of an enemy’s back in splinters, and opens a stained glass rose round a friend

### Sound

- The block sounds like a great painted glass window that weakens: a long deep ring when whole, then a dull one with cracks, then rattling panes, then splintering, until it comes crashing down. A rising three-note chime warns of a heavy melee
- Colliding barriers have four sounds of their own: a deep boom when a heavy blow drives two people apart, the rim grinding along the ground during the slide, a ringing knock on a stone or another block, and a thump with a rush of air when someone is knocked aside
- Every sound is from ElevenLabs; the older ones are kept in case any should go back. The prompt of each one is in tools/sounds/prompts.md in the repository
- Arthur’s great swings, the guard counters, the three critical hits, Mary’s staff and Arthur shrugging off a light blow each have a sound of their own
- A crack, a deep slam and a growling horn mean that someone is open to a critical hit, the Green Knight included. A heavy strike of steel marks the start of the critical hit itself
- Every hit sounds like the weapon that made it, with no notes climbing on top. Arthur’s sword has its own sound on cloth, mail, ivory plate, stone, earth and grass, and grates on metal
- Final Dawn hums from the press of the button until the ring breaks loose, following the wheels all the way; then comes its sunrise, and the ring itself sings low and quiet like the rim of a great crystal bowl, opening into a major chord if it is a friend’s and a minor one if it is an enemy’s. Mary’s heals are a quiet choir with altar bells
- When the other ultimates are worked on, each gets a sound that signifies it

### Music

- A very subtle musical theme, six notes from the game’s own song: Mary’s ephemeral shots breathe it a note at a time, and a harp hints at it for the Grail and a win. Not to be overdone
- Mary’s heal shots have their own sound and progression: a hummed choir over a harp that moves through four chords, and a quiet Amen when the friend is whole
- Stonehenge has a song, made with ElevenLabs: an enchanted waltz with ocarina, harp, celesta, plucked strings, clarinet, a choir and ringing stone. It plays softly under the fight, goes round without a gap, and has its own slider in the pause menu. The Green Chapel has none

### Playing

- Usual keys: left mouse shoots, right mouse is melee, F blocks, Shift dashes, Space jumps, Control or Z crouches, 1 to 4 are abilities, R reloads (Mary only; Lilith never runs out of arrows). Key bindings changes all of them except Esc
- Phones and tablets show touch controls; computers never do. Gamepads work too. Developer mode, in solo matches: the key left of 1 frees the camera to see your player from all sides (mouse circles, wheel zooms), P freezes, O goes one step on, \[ and \] change the game speed (10 to 100%, also a slider in the pause menu), H hides the page
- The scores put the Grail first: how many of the team’s points each player brought, the same for players equally near it. Damage counts only the health a blow really took. They also count kills, deaths, damage, healing and Barrier (the damage your block took), and a meter under the map shows your team’s damage per second
- Online: press Play with friends in the web version and send the invite link. Friends need no account and can join after the match starts. Whoever drops out and opens the same link again in the same browser gets their own scores back; a new player starts from nothing
- An online match runs in the browser of whoever opened the lobby. That page must stay open; if they leave, the match ends. Players connect directly, so their browsers learn each other’s internet addresses, and some strict networks block it
- Bots fill the teams, as many as you choose, on Easy, Normal or Hard. They climb, chase the Grail and block for their teammates

### The Green Knight

A boss for one to five people on one side, first of a tower to climb with friends. Start him with Mode on the opening page or in a lobby.

- He strikes level blows, a chop that cracks the ground, a full turn when someone is behind him, and a charge at anyone far off.
- Enough blows or perfect blocks bring him to his knees. While gold circles over his head, melee lands one critical hit, worth twice what it does to people.
- He owes one huge blow, marked by green rings. Stand still and it only scratches, then he bows and his head can be taken. Move and it lands in full.
- Without his head he fights on, faster, holding it in one hand.
- With friends, whoever falls lies there until someone stands beside them for three seconds or more with free hands, and he goes for whoever is helping. The fight is lost when all are down.
- More people make him tougher and quicker to go from one to the next, and his chop sends out several cracks. His blows never get harder. Friends can join or leave in the middle, but leaving and coming back heals nobody and picks nobody up. Up to four bots can fight beside you, alone or with friends: Bots beside you, in the options. They pick up the fallen, leave his bared neck to you at first, and make him tougher too, the first one hardly at all.
- The fight takes place at the Green Chapel, a hollow mound in a misty wood.
- He is really hard. He often holds a blow back at the top, as bosses do in Dark Souls and Elden Ring, so watch the axe and not the clock. Sixteen sounds were made for him with ElevenLabs, nobody has judged them yet.

## Design preferences

### Style

- Watercolor art like the first generation of Pokémon; this is the main thing. One consistent watercolor style for everything
- The brush effect over the whole picture is a favorite: keep it, and make new art and effects look good through it (it is the painterly filter in src/view.ts)
- Western storybook faces, never anime ones: natural eyes, a real nose and jaw, solid brows
- The interface looks like a very old, occult book: worn parchment in the color of a real page, written in dark ink with signs nobody can read, and under the words, very faint, a star chart with long arms that curl behind it. It is to represent the gods and angels, as if they had made the game (so far the title and the menu: on the title a black hole with an eye in it bends the sky; in the menu an eye over each fighter opens when you point at or choose them). It is judged by eye first, before its text and layout. In a fight it stays small, open and out of the way, with health easy to see and the block’s charge in a bar above it. Bars over people follow Deadlock’s: red for enemies, green for friends, and what was just lost stays a moment in yellow (enemies) or orange red (friends). People your abilities hurt or heal show their face and health beside the crosshair, and the same faces mark kills and assists
- It should feel like a big studio’s game, not a web page
- Sound design is one of the most important aspects of the game, if not the most important: it should be immersive and have depth
- Lilith is the master for proportions: Arthur and Mary are matched to her where they are off

### Movement and animation

- Weighty, intentional movement
- Subtle, grounded animation: show direction through legs, hips and whole-body movement, not cartoonish or exaggerated leaning
- New animations are made in Blender, not written in code. The code still handles aim, footing, hands on the weapon and cloth
- Animation blending is the way to animate from now on. Lilith is the first: standing, walking, running and shooting run into one another, and when she shoots going sideways her hips and feet turn side-on. Otherwise her hips turn to where she goes, with short steps, and low ones going back. She walks and runs upright, as in my picture of her from the side, with the bow low and level in her left hand
- Dashes should be fairly short and not too fast
- On touch screens hair does not swing

### Height and maps

- Use height whenever possible, in places and abilities
- Pillars you can jump between are a favorite; they should feel like a karate movie
- All the raised places to climb and maneuver on are loved: keep them, and give any new map plenty of height
- The stone that can be raised and climbed is brilliant: keep it
- The breeze blows only on outdoor maps

### Arthur’s design

- Arthur’s ability design is perfect: keep it, and measure new abilities against it
- Arthur moves like a master swordsman, from real sword schools, and his footwork is an integral part of his attacks. For everyone, movement speeds and walking animations must match. At rest he sticks his sword in the ground and leans on it, at ease: that idle stays in the final version of him
- Arthur’s movements that are no ability were made anew on 31 December 2026, as a calm, noble knight like Artoria in Fate/stay night. The held slash is now a sprint: he crouches with the sword trailing low behind him, runs, and cuts at the first one he reaches, over the same distance and with the same damage as before, and the little whirlwinds round him while he charges were removed. The pillar of light from his charged blow with Excalibur’s light now comes out of him, not from beside him. Kept as they were: the overhead blow with Excalibur’s light, and the resting pose
- Arthur’s body in many of his movements that are no ability comes from Meshy: hips, back, head and steps. The sword and both hands still follow the real sword schools, and no timing or reach changed. Walking, running and the thrust in the air have only a little of it. The held slash and the air cut to a side are made by hand, and the slide, the planted sword and the glowing overhead blow never had it
- Arthur’s Round Table has no weak spot in the back, for him or for friends inside
- The Lady of the Lake is visually perfect: keep its look, and hold new effects up to it

### Lilith’s design

- Lilith’s melee on the ground is her sword, animated in Blender: she draws it from her right hip with the first cut, then a rising cut and a long thrust. Held, it is one great cut from over the shoulder. She sheathes it when left in peace. Her blows leave her where she stands, and a crescent of moonlight carries them past the sword.
- Lilith is her new 3D model in the game: ivory and gold plate, light hose, a sword at her right hip, and one long braid. She keeps her own proportions and stands as in the picture. Her free hand rests on her thigh.
- Lilith’s bow is a 3D model from my own Midjourney picture, made on Meshy: a compact recurve, three quarters of her height, whose limbs bend as she draws, with pale limbs, the phases of the moon in gold and a silver moon over the grip
- Lilith’s look is lunar. Her block is a night sky with a gold crescent, a star and a belt of silver moons that wane as it wears down; silver crescents circle her charged blow; her hits are silver and moonlight blue
- Lilith’s walking and shooting run into each other after Legolas. Her bow glides while her legs work, she steps into her stance one foot at a time when she stops, and for about 3 seconds after a fight she keeps the bow half raised with an arrow on the string

### Mary’s design

- Mary is her new 3D model in the game: a cream robe, a red cloak and jet black hair, with a flashy pastoral staff that holds a crucifix. She is a mysterious holy figure who has secretly lived since the time of Jesus, low profile except for her staff, with a deceivingly youthful and bubbly manner. Players are never told outright who she is. Her walk is to be a light skipping when her animations are worked on.
- The healer is called Mary, so that it is less obvious who she is

### Where ideas come from

- Everything taken from Smash Bros. follows Ultimate, not Melee, except the wavedash, which follows Melee and should be worth using
- Dark Souls 3 and Elden Ring are favorites too. Bring their mechanics in whenever they fit, above all the weapon movesets, as suggestions to approve first
- Jujutsu Kaisen is another source of ideas, for abilities and for effects, but not for Mary, whose ideas come from her own story. Claude suggests them sparingly and waits for a yes
- The game is rich in historical references. Each one gets a short summary when it is added: what it is, where and when it comes from, and where it is in the game
- Every weapon’s moveset is based on a historical style or another real one

### Rules for the game and the work

- Blocking should let you jump in front of allies to intercept melee, but punish you for ignoring an attacker behind you
- Descriptions in the game are short and basic
- No roguelikes for now; may reconsider later
- Ask before spending credits, picture edits included: once for every batch of spending, with its whole cost

### Holy light and flakes

- In Mary’s holy light, white burns inside the gold, as blue does inside a red flame. The full white is kept for the most powerful effects. Pray has a little, and her heal shot only a hint.
- Flakes always come off something, such as a white ring, never out of nowhere.
- Each character has their own: white flakes for Mary, slivers of moonlight off Lilith’s crescents, scraps of gold leaf off Excalibur’s edge.
- Final Dawn’s wheels within wheels start wide around Mary and rise off her, wind blows toward them from all round, and they pour into a black hole, which implodes and drops as the ring breaks loose.
- Arthur’s held air attack without Excalibur’s light looks like the Nameless King’s in Dark Souls 3: he hangs with the sword drawn back, comes down in one line behind the blade, and lands on one knee
- Whoever Final Dawn kills turns white at once and comes apart, with a sound of its own (a soft bloom, then flakes of glass and paper), into the white flakes of the ring

### Weapon styles

| Weapon | Real style | State |
| --- | --- | --- |
| Arthur’s sword | First the tales about King Arthur, then real schools for the gaps: nearly all Fiore’s Italian longsword, with German longsword (Liechtenauer) in the overhead blow with Excalibur’s light and the Portuguese montante in his chains straight ahead and on the spot. Last, the big swinging of Guts in Berserk | In use |
| Lilith’s sword | The Roman soldier’s draw from the right hip into a German longsword cut in one hand, then Italian cuts after Marozzo and a full lunge. Her guard counter is an Italian level cut, her critical hit the Roman thrust | In use |
| Lilith’s Moonwheel | Capoeira on the ground, the wushu tornado kick in the air | In use |
| Mary’s staff | [Jogo do pau](https://en.wikipedia.org/wiki/Jogo_do_pau), the staff fighting of Portuguese shepherds, with thrusts from [English quarterstaff](https://en.wikipedia.org/wiki/Quarterstaff) | In use for her blows; the whirl and her walk are still to do |
| Lilith’s bow | [Arab speed archery](https://en.wikipedia.org/wiki/Arab_archery): a thumb draw, with spare arrows held in the drawing hand | In use |
| Lilith’s flying kick and leg sweep | The kick is her first one again, from no real style. The sweep is the back sweep of Chinese long fist | In use |

## Lore

Claude reads the lore whenever we work on the game, unless the work is purely technical. These are ideas so far, not final.

- The lore is told in the style of Dark Souls 3
- Some things are exceptions and more in your face, such as King Arthur
- Elves are exceedingly rare to see, as in Frieren. Lilith is one of a few, not the last
- Everything about Arthur comes from the legend. Mary’s whole kit is about faith and its darker side
- Maybe: the world has been secretly shaped by an unknown group that plans the rise and fall of civilizations, wars, and whether economies are stable or not. They may even work across many worlds (a multiverse). They are the Wheelwrights, the usurpers, with Transnational Capital as a possible modern name. Players never learn either name. They are wholly invented and stay well away from the forged Protocols of the Elders of Zion: no real people or religion, no banker caricatures, and Lilith is not one of them
- What the Wheelwrights want: reality is controlled by the collective conscious, so they try to control how the world perceives reality, in order to create it that way
- Before the Wheelwrights there were the original ones, meant to spread love, whose idea the Wheelwrights usurped. Mary is one of them. For now they are called the Naves, after the hub of a wheel
- The Naves are people, like Mary, who serve the angels. They are shown through biblically accurate angels: wheels within wheels full of eyes, many wings, several faces
- Maybe: different religions are used as well, and any occult or mythical reference that would be cool. Their entities are in essence the same thing in different forms, something unknowable to mortals
- The dharma wheel is definitely one of those forms. It is always shown as something revered, never as the Wheelwrights’ mark
- The gods themselves are never playable. The player should feel small, and watched with all sorts of expectations: by different entities, by the Wheelwrights, and by the Naves. Players never learn the names of these groups
- Elves were among the Naves, and Lilith knows it. Probably that is why they are so rare: the Wheelwrights made the world stop believing in them
- Mary and Lilith are remnants of the true original mission to spread love. Arthur could be a new, up and coming, larger than life figure that they have hope for. He doesn’t know it
- Themes from H. P. Lovecraft, fitted into real things: real myths, books, scripts, places and the sky, with something vast and unexplained behind them. His themes and not his names, and dread without gore
- There is no ending. It is an ongoing story, and the game is stuck at one point in time of it. The world is stopped for a reason: Fortune’s wheel stands still in the middle of a turn, with Arthur on his way up. Maybe the angels stopped it. Their reason stays unknown. Maybe when it stopped, timelines started leaking into each other
- The Grail may be a placeholder for now. Whatever takes its place can start the flow of time again, and whoever claims it gains influence on the future
- The game itself could be something created by the gods and angels, and the UI represents them. Players are never told

### A new name for the game

For now the game is called Wheels Within Wheels. The final name is not chosen yet: the lore has to be fleshed out first. What I want from it:

- One word, easy to say, so that it spreads by word of mouth
- Strange to hear, so that people do a double take the first time
- A reference to the lore

Good directions to start from (the names are only examples, not checked for being free):

- Two plain words that don’t belong together, such as Grailsick
- A real word that sounds wrong as a name, such as Unking
- A forgotten word from the legend, such as Sangreal, an old name for the Holy Grail

## Location ideas

Places for later. None of them is planned or built yet.

- An empty elven palace
- A map with the angels motionless in the sky, wings open and wheels still, easily taken for statues or clouds. When someone claims the prize, one wheel turns a little and stops again. Maybe for a new map, not Stonehenge

## Working on it

- To continue in a new session, choose the repository Sunamys/ruins-arena-next and paste: “Read CLAUDE.md, then read my game note at https://claude.ai/artifact/8AktMKoJ679BHPRvsRqa7F and continue working on Ruins arena.”
- CLAUDE.md in the repository holds the working rules, how the code fits together and known gaps. The tools folder has the picture, sound, key and balance checks
- Most numbers (speed, damage, cooldowns, block) are in src/sim.ts
- Commands: npm install, npm run dev, npm test, npm run build
- Claude keeps this note current: after a change to the game, its links or the design preferences, update the matching section here without being asked
- ElevenLabs, Meshy and Blender are used whenever they are relevant. Claude says what it costs and asks before spending any credits, every time, and makes one version of each sound. Blender is free
- In a browser on Windows or Linux, Ctrl+W closes the tab, so crouching while moving forward is risky. Full screen in Chrome or Edge should prevent it; Z also crouches. A Steam version would not have this problem
- Don’t worry about match length, timeouts or ties for now

### Still open

- Touch controls have not been tried on a real phone
- Speed on a real graphics card is untested with ten players
- Online play is not yet tested between real homes
- Arthur’s arms and wrists still bend further than a real body can; to be fixed later
- Kills per death in bot matches: Mary 2.0, Lilith 1.23 (with endless arrows), Arthur 0.53. It looks like how bots use Arthur, so watch how he does with people

## Historical references

Each reference in the game, what it is and where it comes from. Arthur’s are medieval legend, not recorded history.

### Arthur

| In the game | What it is |
| --- | --- |
| Excalibur, his sword | Called Caledfwlch in the old Welsh tales, roughly “hard breach”. Geoffrey of Monmouth made it Caliburnus in Latin around 1136, and that became Excalibur ([source](https://en.wikipedia.org/wiki/Excalibur)) |
| Sword in the Stone, his 3 | First told by the French poet Robert de Boron around 1200: whoever pulled the sword out was the true king. In his version it stood in an anvil on top of the stone ([source](<https://en.wikipedia.org/wiki/Merlin_(Robert_de_Boron_poem)>)) |
| Lady of the Lake, his 2 | In a later French version she gives Arthur Excalibur in return for a favor. Malory, in the 1400s, kept both stories and called both swords Excalibur ([source](<https://en.wikipedia.org/wiki/Merlin_(Robert_de_Boron_poem)>)) |
| Hengroen, his 1 | A stallion of Arthur’s, named in the Welsh tale Culhwch and Olwen ([source](https://en.wikipedia.org/wiki/Hengroen)) |
| Round Table, his ultimate | First written down by the Norman poet Wace in 1155. It was round so that no baron could claim a better seat than another ([source](https://en.wikipedia.org/wiki/Round_Table)) |
| Pendragon, the name of his air attack | A Welsh title, “chief dragon”, meaning a leader of warriors. Geoffrey explained it with a dragon-shaped comet seen by Uther, Arthur’s father ([source](https://en.wikipedia.org/wiki/Pendragon)) |
| His wrath, cross and wheel cuts | The German longsword tradition of Johannes Liechtenauer. The wrath cut falls slantwise from the shoulder, the cross cut goes level with the hilt held high, and the wheel hides where the blow will land ([source](https://en.wikipedia.org/wiki/German_school_of_fencing)) |
| The lady’s guard and his rising and middle cuts | Fiore dei Liberi, an Italian master, in Fior di Battaglia, one of the oldest fighting books that survive ([source](https://en.wikipedia.org/wiki/Fiore_dei_Liberi)) |

How he fights comes from the tales first:

- **His guard, his run and nearly all his cuts.** Fiore dei Liberi was an Italian sword master who wrote and drew the Flower of Battle around 1410. Arthur stands in his short guard, runs with the sword in his long tail, and cuts level, down and up as Fiore names them ([source](https://wiktenauer.com/wiki/Fiore_de%27i_Liberi))
- **His three blows straight ahead and his three on the spot.** The montante was the great two-handed sword of Portugal and Spain. Diogo Gomes de Figueyredo wrote down rules for it in Portugal in 1651 ([source](https://wiktenauer.com/wiki/Diogo_Gomes_de_Figueyredo)). Ahead: a cut from the right that rises from low to high as the right foot steps, the same from the left with the left foot, then one straight down. On the spot: feet wide and square, as in his rule for guarding a lady, the sword passing over the head into a cut from each side, then a whole turn. Joining them into threes is ours
- **The gale cut in the air.** A level middle blow (mezzano) of Fiore’s, from the right, and from the left with the light. The wind it throws is ours
- **The held slash.** The long tail (coda longa) of Fiore dei Liberi, an Italian sword master who wrote around 1410: a guard that reaches out behind him down to the ground, from which one can also move forward and strike. Arthur sinks into it, sprints with the sword trailing, then cuts level, which is Fiore’s middle blow ([source](https://wiktenauer.com/wiki/Fiore_de%27i_Liberi)). The sprint and the level cut out of this guard are ours; Fiore has a downward one
- **The pommel, his guard counter.** In Malory, Arthur hits Accolon with the pommel so hard that he goes three strides back ([book 4](https://www.gutenberg.org/ebooks/1251))
- **The critical hit.** In Malory, Arthur runs Mordred through with a spear held in both hands ([book 21](https://www.gutenberg.org/ebooks/1252)). In the game he does it with the sword, one hand on the blade: the half-sword of German fencing
- **His crouching stance.** Fiore’s long tail, coda longa: the sword stretched out low behind him, ready to come up

### Lilith

| In the game | What it is |
| --- | --- |
| Her name | From lilitu, night or storm demons of ancient Mesopotamia. The story that she was Adam’s first wife, who would not obey him, is from the Alphabet of Ben Sira, a medieval Jewish text that many scholars read as satire ([source](https://en.wikipedia.org/wiki/Lilith)) |
| Drawing her sword from the right hip | Roman legionaries mostly wore the short sword on the right and drew it with the right hand, so it did not catch on the shield. Centurions wore theirs on the left ([source](https://warfarehistorynetwork.com/article/the-roman-gladius/)) |
| Moonwheel on the ground | Capoeira, made by enslaved Africans in Brazil. Its exact beginnings are uncertain; it is on record from the early 1800s ([source](https://en.wikipedia.org/wiki/Capoeira)) |
| Moonwheel in the air | The whirlwind kick of Chinese long fist, xuanfengjiao ([source](https://www.wikipedia.org/wiki/540_kick)) |
| Her leg sweep over an edge | The back sweep of Chinese long fist, hou sao tui, from the north of China: a full crouch, hands to the ground, and one whole circle with a straight leg, heel first ([source](https://www.flashmavi.com/learn/wushu-back-sweep)). Tradition puts both hands down; that only one of hers goes down, because the other has the bow, is ours |
| Her four quick cuts and charged blow | The first is the Zornhau, the wrath cut of Johannes Liechtenauer, a German fencing master of the late 1300s ([source](https://wiktenauer.com/wiki/Johannes_Liechtenauer)). The rising cut and the level one are the falso and the tondo of Achille Marozzo of Bologna, whose Opera Nova is from 1536 ([source](https://wiktenauer.com/wiki/Achille_Marozzo)). That she does them in one hand with a bow in the other, the speed and the depth are ours. The charged blow is from no named school |
| Her dash on the ground, slide and wavedash | The low stances of Chinese long fist: the bow stance for the dash, the flat stance for the slide and the horse stance for the wavedash ([source](https://en.wikipedia.org/wiki/Wushu_stances)). The slide side-on while shooting is after Legolas riding a shield at Helm’s Deep in the film The Two Towers |
| Her block, a night sky with moons | The Nebra sky disc, a bronze disc with gold signs, buried in Germany around 1600 BC and among the oldest pictures of the real sky. The crescent, the seven dots (probably the Pleiades) and the two arcs of the horizon are from it; the star and the waning moons are ours. What it was for is disputed (https://archaeology.org/issues/may-june-2019/collection/maps-germany-nebra-sky-disc) |
| How she shoots her bow | Olympic recurve archery. Archery was first in the Games in Paris in 1900, dropped out after 1920 and came back in Munich in 1972 ([World Archery](https://worldarchery.org/news/200927/)). From it: the square, upright stance, three fingers on the string, the hand at the chin (just off it, so that the arrow lies straight), the hand running back along the neck after the shot, and the bow tipping forward ([World Archery’s guide to recurve technique](https://extranet.worldarchery.sport/documents/index.php/Media/Information_Sheets/003_Guide_to_Recurve_Technique.pdf)). That it all runs without a halt is ours |

### Mary

Players are never told outright who she is.

| In the game | What it is |
| --- | --- |
| Who she is | Mary Magdalene, a follower of Jesus. Pope Gregory I merged her with an unnamed sinful woman around 591. The Eastern churches never did, and Rome undid it in 1969 ([source](https://en.wikipedia.org/wiki/Mary_Magdalene)) |
| The little jar at her belt | Western painters show her with an alabaster jar of ointment, from the story of the anointing of Jesus ([source](https://ocl.org/mary-magdalene-resurrection-egg-and-anointing-jar)) |
| Shepherd’s Light, her staff | A bishop’s staff, on record since the year 633 and shaped like a shepherd’s crook. Whether it really comes from the crook is doubted ([source](https://www.newadvent.org/cathen/04515c.htm)) |
| The jar of Pray, her 2 | A woman breaks an alabaster jar of costly ointment over Jesus’ head (Mark 14:3), and its scent fills the house (John 12:3). The Gospels do not say she was Mary Magdalene; later Western tradition did. The jar itself is made from your own Midjourney picture |
| Tongues of Fire, her 1 | At Pentecost, tongues as of fire part and come to rest on each of those gathered (Acts 2:3, [source](https://www.bible.com/bible/59/ACT.2.1-3)). The women who followed Jesus were with that group (Acts 1:14), but Mary Magdalene is not named there. Her raised open hand is the orans, the early Christian gesture of prayer, as on the veiled woman painted in the Catacomb of Priscilla in Rome, third century ([source](https://en.wikipedia.org/wiki/Orans)). That the flames burn enemies is our idea |
| Double-edged Faith, Arthur’s charged blow with Excalibur drawn | Echoes the Bible, Hebrews 4:12, where the word of God is “sharper than any two-edged sword” ([source](https://biblehub.com/hebrews/4-12.htm)) |
| Dark Night, her 3 | Echoes the Dark Night of the Soul by the Spanish mystic John of the Cross, about 1578. For him it was a painful cleansing on the way to God, not only despair ([source](https://en.wikipedia.org/wiki/Dark_Night_of_the_Soul)) |
| Seraph, her air attack | The seraphim of Isaiah 6, whose name means “burning ones”. They have six wings; hers are two ([source](https://www.esv.org/verses/Isaiah%206%3A1-7/)) |
| Final Dawn, her ultimate | The sunrise stands for the morning at the tomb. Its glass is a rose window, a Gothic form that began at Saint-Denis near Paris in the 1100s ([source](https://en.wikipedia.org/wiki/French_Gothic_stained_glass_windows)) |
| The hummed Amen when a friend is whole | The “Amen cadence”, F to C here, named for the end of hymns. Tallis’s church music, and its revival in the 1800s, made it popular ([source](https://scholarcommons.sc.edu/etd/3428)) |

### The world

| In the game | What it is |
| --- | --- |
| The map | Stonehenge, begun around 3000 BC, its great stones raised around 2500 BC. The smaller bluestones came from the Preseli Hills in Wales ([source](https://www.english-heritage.org.uk/visit/places/stonehenge/history-and-stories/building-stonehenge/)) |
| The dawn over it | The stones line up with the midsummer sunrise and the midwinter sunset; midwinter may have mattered more to the builders ([source](https://www.english-heritage.org.uk/visit/places/stonehenge/things-to-do/stone-circle/celestial-stonehenge/)) |
| The Holy Grail | First a serving dish, in Chrétien de Troyes’s unfinished Perceval of the 1180s. Around 1200 Robert de Boron made it the cup of the Last Supper ([source](https://en.wikipedia.org/wiki/Holy_Grail)) |
| The old book on every page | Modelled on the Voynich manuscript: a real book on calfskin of 1404 to 1438, in iron gall ink, in a writing nobody has ever read. It is at Yale ([source](https://en.wikipedia.org/wiki/Voynich_manuscript)) |
| The signs in its borders and in the title’s sky | After the charaktêres of Greek and Egyptian magic, from about the 2nd century: strokes that end in little rings, which nobody could read and which were held to have power of themselves. Ours are made up ([source](https://en.wikipedia.org/wiki/Charakt%C3%AAres)) |
| The lettering of names | Modeled on uncial, a rounded script of early medieval books, in use from the 300s ([source](https://www.bnf.fr/sites/default/files/2023-08/medieval_book_production_manufacturing_manuscripts.pdf)) |

### The Green Knight

| In the game | What it is |
| --- | --- |
| The knight and his bargain | Sir Gawain and the Green Knight, an English poem of the late 1300s. A green giant offers a blow for a blow, loses his head, picks it up and rides off; a year later Gawain must stand still for his. In the game the knight gives his blow first, which is our change ([source](https://www.gutenberg.org/ebooks/14568)) |
| The Green Chapel | The place of that second blow in the poem: an old hollow mound overgrown with grass ([source](https://www.gutenberg.org/ebooks/14568)) |
| How he holds his axe | Le Jeu de la Hache, a Burgundian book on fighting with the two-handed axe, 1400s. The full turn, the huge blow and all he does without his head are ours ([source](https://www.hroarr.com/manuals/01-polearms/Jeu%20de%20la%20Hache/Smith-Jason-Le-Jeu-de-la-Hache-translation.pdf)) |

### From the Bible

Subtle signs, never explained to players, after the way Neon Genesis Evangelion uses such symbols.

| In the game | What it is |
| --- | --- |
| Seven stars round Lilith’s right hand during Starfall | In John’s vision a figure holds seven stars in his right hand. The text says they are the angels of the seven churches; scholars disagree on who those angels are ([Revelation 1:16 and 20](https://www.esv.org/verses/Revelation+1:16;Revelation+1:12;Revelation+1:20/)) |
| The veil that tears during Dark Night | At the crucifixion the sky goes dark from noon to three, and the curtain of the temple tears in two from top to bottom ([Mark 15:33–39](https://christianity.com/bible/asv/mark/15-33-39)) |
| Serpent, dove and burning bush on the page that turns | The serpent of Eden (Genesis 3), the dove that brought Noah an olive leaf (Genesis 8:11), and the bush that burned without burning up, from which God spoke to Moses (Exodus 3:2). Medieval Bibles were painted with scenes like these |

Final Dawn’s wheels within wheels come from Ezekiel’s vision of wheels turning inside wheels, their rims full of eyes (Ezekiel 1:16–18).

The game’s name for now, Wheels Within Wheels, comes from the same vision: “a wheel in the middle of a wheel” ([Ezekiel 1:16](https://biblehub.com/ezekiel/1-16.htm)). It is also an English saying for hidden workings behind things.

The title looks up from low in the grass at Stonehenge. A black hole hangs over the stones and bends the sky round it, as if it were truly heaven; clouds circle it as if they were being sucked in, but they are stuck in time; some of the sun’s light is swallowed, and still the sun blazes right over the tallest stones. In the hole is an eye, just an iris and a pupil made of specks of light, which follows the pointer, and faint circles of signs turn round it and then stop. Nine small wheels light up round the eye while the game loads. Two pictures the owner made in Midjourney are the model. The bending is how a real black hole does it ([gravitational lensing](https://en.wikipedia.org/wiki/Gravitational_lens)). The sun stands where it set at midwinter when Stonehenge was whole: between the uprights of the tallest trilithon, half of which has since fallen ([English Heritage](https://www.english-heritage.org.uk/visit/places/stonehenge/history-and-stories/understanding-stonehenge/)). Small wheels riding on a larger one are how Ptolemy explained the planets in the 2nd century ([epicycles](https://en.wikipedia.org/wiki/Deferent_and_epicycle)), and a medieval picture shows two angels turning the axles of the world (Breviari d’Amor, [British Library, Harley MS 4940](https://searcharchives.bl.uk/catalog/040-002050784)).

The Godot game has this title too, made after the browser’s. There the larger clouds near the eye are gone, what is left near it is torn into threads by its pull, and the whole picture is painted over in brush strokes that follow what they paint. It can be switched between small strokes of thick paint on canvas (gouache) and thin washes on paper (watercolor). Under the brush the ground and the stones have textures painted in strokes, Arthur’s clothes are each one solid color, as are Mary’s red and cream, Lilith’s ivory armor with gold along the edges of its plates, and the Green Knight’s steel, moss and skirt, and light falls in a few flat tones with a clear edge, as in The Legend of Zelda: Breath of the Wild.

### To do: Lilith without the nature look

Lilith no longer has a nature theme. A lunar one took its place: ivory, gold, crescents and silver moonlight. Only this is left:

- [ ] The name Moonwood bow, which may partly stay

## Not built yet

- Matchmaking with strangers
- Steam version

* The rest of the tower after the Green Knight
