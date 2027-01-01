# Prompt: the title of Wheels Within Wheels, in Godot

Written 1 January 2027 at the owner's wish. Paste everything under the line into a chat that works on the Godot game (`Sunamys/ruins-arena-godot`), together with the owner's two Midjourney pictures: the first with the great ring of signs and clouds all round it, the second with the smaller black hole, the swirling clouds and the sun under it. The browser game has a version of its own (`src/above.ts`, `src/wheel.ts`). It is there to show that the idea works, **not to be copied**.

---

Build the title screen of Wheels Within Wheels in our Godot game (Godot 4.8, Forward+, GDScript). Read the repository's `README.md` and `CLAUDE.md` first. Two pictures are attached. **The second one is the target** for composition, angle and light; the first one shows how the clouds should circle the hole and how the signs should feel. Do not copy the browser game's version: build it fresh, with everything Godot's full renderer can do that a browser cannot.

## The idea

You stand low in the grass inside Stonehenge and look up. Above the stones hangs a black hole. The sky wraps round it so that, close to it, the clouds hang upside down: it should feel as if this is truly heaven, and "above" has turned inside out. Some of the sun's light is being swallowed by it. But lower down, right over the stones, the sun still stands and blazes, brilliant and radiant. And in the hole there is an eye.

Players are never told what it is. It is awe and dread of something vast: no gore, no words, no explanation. The interface of this game is meant to look as if gods and angels had made it.

## The picture

- **Angle:** a low camera at about the height of someone kneeling, wide (about 70 to 75 degrees from top to bottom), tilted up, so that the stones lean inward and tower. We look down the real axis of Stonehenge through its tallest trilithon, with the other trilithons on both sides like a stage.
- **From top to bottom:** the name of the game; the hole, a little above the middle, about a quarter of the picture high, and a third with its ring (the first picture's is too big); the sun below it, just over the tallest trilithon; the stones, dark against the light; grass with long shadows running toward us.
- **Symmetry** left and right, broken by the clouds.
- Nobody stands in it: no fighters, no Grail, no dragon.

## The sky

- **A deep, dimmed blue above**, going to pale and then gold around the sun. The sky is a little drained of light around the hole.
- **The sky bends as a real black hole bends it** (gravitational lensing), smoothly. What is seen at a distance r from the middle of the hole comes from r − E²/r. So inside the ring E one sees the far side of the sky turned over, and that is what makes the sky hang upside down. On the far side of the hole a second, small image of the sun appears by itself, as in the second picture. Keep it smooth: cut or stepped rings of sky were tried and turned down.
- **The clouds circle the ring as if they were being sucked in, but they are stuck in time.** Nothing in the sky moves but the light: this is a moment that does not pass, as in the story, where the world's wheel stands still. Separate clumps on arms that wind inward, each drawn out thin toward the hole and turned so that down is where the hole is, with clear blue between them. Few of them: the owner turned down a sky full of clouds and one big mass. A few larger ones stand far out on the left and right, and none behind the name or before the sun. Lit from the sun, with bright edges and darker hearts. Close to the ring, thin high streaks wind round it. Do not put whole clouds through the lens: it tears them to shreds (tried). Bend the light and the thin streaks, and lay the clumps along the same curves.
- **The light being swallowed:** faint streams of light run from the sun up into the hole and curl round it, and its edge glows thinly, most on the side toward the sun.
- **The circles of signs:** several fine rings, as on a star chart or an astrolabe, lie very faintly over the sky round the hole, with unreadable signs between them, pale and thin as chalk. They reach about three times as far out as the hole. They turn slowly against one another (wheels within wheels), then run down and catch with a small, heavy rocking: in this world the wheel has stopped. The signs are straight strokes that end in little rings, after the charaktêres of ancient Greek and Egyptian magic. Make them up; use no letters and no symbols of a living faith.
- **No small wheels or white circles of light in the sky:** the owner had them taken out. They belong to the loading page alone.

## The ring and the eye

- **The eye is seated in a ring**, as in the first picture: a broad, heavy ring of dark stone or metal, older than anything, cut with two lines of small unreadable signs along its edges and larger ones between them. It reaches from the edge of the hole to about 1.4 times as far out. The sun below catches its outer edge at the bottom, and the inside of it at the top, where one looks up at its thickness; the signs glint where the light falls.
- The hole is a round, true black, with a few faint specks far inside it.
- In it is an eye that is **just an iris and a round pupil**, made of **nothing but glowing specks, in black and white**: the pupil is dark, a small black hole itself, and the iris is made of fine threads of light, built as a real one is: short threads round the pupil, long ones out to a soft edge where they end together, some with gaps. It fills most of the hole, with a black margin. Without the threads and the edge it looks like an eclipse, not an eye. No lids, no lashes and no almond shape, and no slit for a pupil: all were tried and turned down.
- **No tree, no boughs, no roots.** An earlier version had them and the owner had them taken out.
- It is alive, barely: the iris drifts slowly round, and it follows the pointer or the right stick a little.
- It must not look like Mary's ultimate, Final Dawn, which has nested rims full of eyes, a crisp ring and a band across it. Put the two side by side and compare.

## The light

- The sun is low and behind the stones. Their near sides are in cool blue shade, their edges burn warm, and light comes through the gaps.
- Use what Godot has for this: a sky shader for the whole sky, so that it also lights the scene; a directional light with soft shadows that matches the painted sun exactly; volumetric fog for shafts of light between the stones; glow for the sun and the specks, held back enough that **the hole and the pupil stay black**; particles for the eye and for dust in the light. Look up the current Godot documentation for each before using it.
- **The style stays ours:** one watercolor painting, with brushed color and soft edges, through the brush effect over the whole picture. The two pictures are photographs; take their composition, light and mood, not their realism. The eye and the signs may be finer than the rest.

## How it opens

1. While the game loads: a black page with the eye in the middle, nine small wheels (each a tiny dark heart in a ring of specks, with six smaller ones round it) and nine signs in a circle round it, lighting up one by one. This is the loading bar.
2. Then the sky opens. The eye sinks into the hole, the small wheels go out, and the signs spread out over the sky onto their circles.
3. The circles slow and catch. "Press any key" appears at the bottom.
4. Behind the menu the same place stays, with the circles of signs so wide that they come out on both sides of the page.

The name is set in the game's own lettering, in silver, and the screen says nothing else but the name and "Press any key". Sound is one of the most important things to the owner: suggest layers for it (the deep hole, wind in the stones, the wheel catching, the eye), but **ask before spending any credits**.

## Before calling it done

- Look at it in the running game at 1920 × 1080 and next to the second picture, and judge how beautiful it is before anything else. Fix what is ugly, then look again. Show the owner.
- The hole is round and truly black, the eye reads as an eye at a glance, the clouds look as if they were being drawn into the ring and had stopped, and the painted sun and the shadows agree.
- Measure the speed on the owner's computer, and offer a cheaper sky for weak ones.
- People who have asked for less motion get a still picture.
- Tell the owner each historical reference in two or three plain sentences, with its source: the tallest trilithon at Stonehenge and the midwinter sunset, the charaktêres, and Ezekiel's "wheel in the middle of a wheel", from which the name comes (Ezekiel 1:16).
