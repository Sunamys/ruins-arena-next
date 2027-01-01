# Look: effects, map, weather

**The owner likes the art style of Breath of the Wild** (1 January 2027): plain painted textures, light in two or three flat tones with a clear edge, a bright rim on the sunny side. The Godot game follows it under its brush. They find the influence of the Washes brush there perfect, and a stronger one overbearing.

The painting itself. The interface is in `interface.md`.

## Effects

- **Effects are watercolor too:** the owner asked for every spell and ability effect to look painted. Use `wet` (`src/wet.ts`) for anything that glows or blows, never a bare `MeshBasicMaterial`; `blot` and `tongue` in `src/view.ts` are the puffs and flames. Flat colors on models get brush marks from `toon` by themselves.
- Whoever dies leaves a very subtle burst of light, as when the sun comes out from behind clouds over one small place (`sunbreak` in `src/view.ts`), the owner's wish. Keep it faint.
- **In the game** (30 December 2026): seven stars round Lilith's right hand at Starfall (Revelation 1:16; `Seven` in `src/signs.ts`), the veil of Dark Night that tears from the top to the bottom (Mark 15:33 and 38; `Tear`), and three small pictures in the margins of the page that turns: the serpent in the tree (Genesis 3), Noah's dove with the olive twig (Genesis 8:11) and the burning bush (Exodus 3:2) (`src/margins.ts`). `node tools/signs.cjs stars`, `veil` and `page` picture them; run them at the same time, since each takes most of a minute.
- No cross in the light when someone dies.
- **Flakes** (`flake` in `src/motes.ts`; the owner, 30 December 2026, who loves the white ones of Final Dawn): they always come off something that is there, such as a white ring, and never out of nowhere. The others have their own in the same spirit, not a copy: slivers of moonlight off the edge of Lilith's crescents, scraps of gold leaf off Excalibur's edge, more with its light drawn (`shed` in `src/view.ts`). Keep them small.
- **The ground is solid to every sword**, the owner's wish (30 December 2026): a blade that would go into it is turned up about the grip and its point lies on the earth (`solid` in `src/body.ts`; Arthur may still plant his when he rests). Where it strikes, a little earth and grass flies. Nothing stays on the ground. Its sound is `earth` in `src/audio.ts`.
- **Grand effects are made of painted particles** (`src/motes.ts`), as the owner asked: thousands of brush marks (daubs, flakes of gold leaf, petals, feathers, rays, glass) moved by the graphics card, which dry in tatters and never just fade. Use them for anything grand, and keep small hits small. Final Dawn (`src/dawn.ts`) is the first: a rose window of glass on the ground, which the owner likes very much, rays, then a wall of light that runs out with the colors of dawn behind it; an enemy's is red with embers. The window is painted by code: leave it. `node tools/dawn.cjs own` or `foe` pictures it.
- **Every hit effect is about the size of what touches**, the owner's rule after finding the first ones too large: an arrow's splat is small, and Mary's splinters and window are little wider than her light. `node tools/steel.cjs` pictures all of them from near (`cloth mail ivory glass stone turf wind heavy saber bolt head staff light friend`, four at a time take a minute).
- **Whoever is hit gets paint thrown on them** (`src/splat.ts`, `struck` in `src/view.ts`), as the owner asked (30 December 2026), in the colors of the weapon: Lilith's a silver and moonlight blue splat (a stroke for her sword); Mary's melee gold and rose; the head gold leaf. Arthur's steel has effects of its own (above). Drops fly off and fall, and it breaks up as it dries. It never marks the ground. Any new weapon needs a `Paint` of its own. `node tools/arthur.cjs paint` pictures them.

## Hair and wind

- **The breeze** is light, and about every 23 seconds picks up just enough to be heard (`gusts` in `src/audio.ts`), in the owner's words. It moves hair and cloaks alike. It blows only on outdoor maps: `OPEN` in `src/sim.ts` says so, and any indoor map must turn it off.
- Hair lies close to the head and shoulders on both of them: the owner found it too big before. The Human's front strands stop at the shoulders, and the Elf's helm has no cheek guards.

## The map

- A dragon flies in the sky of the henge map, for looks only (`src/dragon.ts`), on a circle wide enough that its wings never come over the arena or into the camera (`node tools/dragon.cjs` measures the gap): the jade, feathered one. The haze does not touch it (`fog`), because the owner wants to see it from any distance.
- **The map was opened out for the new heights** (30 December 2026, the owner's wish): the outer circle stands at 835, the great gateways at 417 with doors 78 wide, the bluestones at 642 and a little taller. The big stones keep their real heights, so two jumps still take them; the bank and the whole field are as before.
- The map is a replica of Stonehenge in the game's watercolor style, which the owner asked for. They like climbing, which reminds them of a karate movie. They love all the raised places to maneuver on: keep them, and give any new map plenty of height to fight over.
- The map's colors follow a watercolor of Stonehenge at dawn that the owner made with an image AI on their own computer: a cream sky, blue at the top, with streaks of bare paper for clouds and gold where the sun comes up (`sky`, `EAST` in `src/art.ts`, on the same side as `SUN` in `src/view.ts`), stones in blue and violet shade with warm light on them (`rock`), and long loaded strokes of gold and blue-green in the grass (`paintGround`). It is all still painted by code, with no picture files. The owner may send more pictures (sky, stone, grass) to be used themselves.
- **The map keeps its watercolor look** (the owner's choice, 31 December 2026): no carved, realistic stone, thick grass or real clouds. The title has a sky and light of its own (`interface.md`), which the fight never sees.
