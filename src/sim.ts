// Match rules: 60 fixed steps a second, seeded randomness, driven only by each unit's Input.
// A server can run this file unchanged for online play.
import { FOE, begin as deed, freshFoe, jolt, knightDef, stepFoe, untouched, wounds, type Foe } from './green.ts';
export type Cls = 'orc' | 'elf' | 'human';
export type Slot = 'q' | 'e' | 'r' | 'c';
export interface Input { mx: number; my: number; aim: number; tx: number; ty: number; fire: boolean; melee: boolean; light: boolean; block: boolean; dash: boolean; crouch: boolean; jump: boolean; slope: number; reload: boolean; q: boolean; e: boolean; r: boolean; c: boolean; /** Where Arthur's wind should fly to meet the crosshair, seen from `hilt`, or from himself for the pillar of light (`faithful`): angle and slope. Left out, it flies where he looks. */ gust?: [number, number] }
export const idle = (): Input => ({ mx: 0, my: 0, aim: 0, tx: 0, ty: 0, fire: false, melee: false, light: false, block: false, dash: false, crouch: false, jump: false, slope: 0, reload: false, q: false, e: false, r: false, c: false });

/** Every damage number in the game is written as it was at first, times this. The owner had it all cut by 35%, and later by another 20%. */
export const HARM = 0.44;
/** The Green Knight is hurt as much as before people were made to last longer against each other. */ const FELLED = 0.52 / HARM, /** And blows by hand a little more, since they come slower than they first did. */ STRUCK = 1.15;
/** How hard everyone falls. After Smash Bros. Ultimate, whatever goes up is given by how high it is to go, and its speed follows from this: `rise` turns a height into that speed. */
export const GRAVITY = 900, rise = (h: number) => Math.sqrt(2 * GRAVITY * h);
export const W = 2600, H = 2600, DT = 1 / 60, R = 17, LIMIT = 100, MATCH = 840, TEAM_SIZE = 5;
/** Seconds on the clock of a match played to `goal` points: `MATCH` for the usual hundred, and as much more or less as the goal is. */
export const clock = (goal: number) => MATCH * goal / LIMIT;
/** The arena is round: a grassy bank stands `RIM` from the middle. */
export const RIM = 1240;
/** One stone, seen from above as a `w` by `d` box around its middle, turned by `a`, and solid from `lo` to `top`. A lintel has `lo` above the ground. `capped` marks an upright with a lintel on it, so nobody stands on its own top. */
export interface Stone { kind: 'sarsen' | 'lintel' | 'blue' | 'fallen' | 'basalt'; x: number; y: number; w: number; d: number; a: number; lo: number; top: number; capped: boolean }
// Stonehenge, opened out by about two fifths so there is room to fight between the stones, and mirrored about its midsummer line (which runs up and down here, with the Heel Stone at the top). The ruin is evened out so both halves match and neither team gets the better side.
const SARSEN = 835, UPRIGHT = 160, LINTEL = 196, /** Uprights with nothing on them stand a little taller, so a short hop and a second jump do not reach their tops. */ LONE = 178;
type Put = (kind: Stone['kind'], deg: number, r: number, w: number, d: number, lo: number, top: number, o?: { spin?: number; side?: number; capped?: boolean }) => void;
/** Lay out a map: `put` places a stone and its reflection. Angles are clockwise from the top. */
const lay = (plan: (put: Put) => void) => { const out: Stone[] = []; plan((kind, deg, r, w, d, lo, top, o = {}) => {
  const t = deg * Math.PI / 180, x = Math.sin(t) * r + Math.cos(t) * (o.side ?? 0), y = -Math.cos(t) * r + Math.sin(t) * (o.side ?? 0), a = t + (o.spin ?? 0) * Math.PI / 180, one = { kind, w, d, lo, top, capped: !!o.capped };
  out.push({ ...one, x: W / 2 + x, y: H / 2 + y, a }); if (Math.abs(x) > 1) out.push({ ...one, x: W / 2 - x, y: H / 2 + y, a: -a }); }); return out; };
/** Everything on the right of the line, or on it; the left half is its reflection. */
const HENGE = lay(put => {
  // The outer circle: 30 places, 15 a side. Some still carry lintels, some have fallen and some are gone.
  const up = [1, 2, 3, 4, 6, 7, 10, 11, 13, 15], beam = [1, 2, 3, 6, 10], at = (k: number) => k * 12 - 6;
  for (const k of up) put('sarsen', at(k), SARSEN, 84, 50, 0, k === 1 || beam.includes(k) || beam.includes(k - 1) ? UPRIGHT : LONE, { capped: k === 1 || beam.includes(k) || beam.includes(k - 1) });
  put('lintel', 0, SARSEN * Math.cos(Math.PI / 30), 180, 56, UPRIGHT, LINTEL); for (const k of beam) put('lintel', k * 12, SARSEN * Math.cos(Math.PI / 30), 180, 56, UPRIGHT, LINTEL);
  put('fallen', at(5), 918, 150, 74, 0, 44, { spin: 62 }); put('fallen', 93, 815, 150, 72, 0, 46, { spin: 8 }); put('fallen', at(12), 907, 156, 76, 0, 44, { spin: -58 }); put('fallen', at(14), 786, 130, 60, 0, 40, { spin: 34 });
  // Five trilithons in a horseshoe that opens toward the Heel Stone, the tallest at its closed end.
  for (const [deg, high] of [[180, 292], [126, 262], [72, 240]] as const) { for (const side of deg === 180 ? [77] : [-77, 77]) put('sarsen', deg, 417, 76, 52, 0, high - 40, { side, capped: true }); put('lintel', deg, 417, 238, 58, high - 40, high); }
  // Bluestones: a thin ring between the two, and four small ones inside the horseshoe.
  for (const [deg, top] of [[18, 94], [42, 82], [66, 98], [98, 86], [124, 102], [152, 90]] as const) put('blue', deg, 642, 42, 30, 0, top); put('blue', 104, 280, 32, 26, 0, 88); put('blue', 152, 280, 34, 26, 0, 100);
  put('fallen', 180, 219, 176, 46, 0, 24); // the Altar Stone, low enough to walk over
  put('fallen', 0, 970, 60, 150, 0, 40); // the Slaughter Stone
  put('sarsen', 0, 1130, 72, 60, 0, 188, { spin: 8 }); // the Heel Stone
  put('blue', 112, 1050, 60, 42, 0, 70); // the two Station Stones that are left
});


/** How far out from its middle one can walk there. */ export const GLADE = 640;
/** The Green Chapel, where he is met: a clearing closed in by old mossy stones, with a few low ones inside to jump onto. In the poem it is a green mound by a stream, hollow and overgrown ("nothing but an old cave"). */
const CHAPEL = lay(put => {
  /* Open to the north, where the mound is (`buildChapel`). */ for (let k = 1; k < 14; k++) put('basalt', k * 360 / 27 + 6.6, GLADE + 56 + (k * 37 % 5) * 7, 64 + (k * 53 % 5) * 17, 62, 0, 84 + (k * 71 % 6) * 23, { spin: (k * 29 % 5 - 2) * 4 });
  for (const [deg, r, w, d, top, spin] of [[32, 400, 92, 64, 44, 20], [88, 455, 84, 70, 62, -12], [146, 395, 100, 62, 50, 30]] as const) put('fallen', deg, r, w, d, 0, top, { spin });
});
export type MapName = 'henge' | 'chapel';
/** The stones of one match: those of its map, the first `fixed`, and after them whatever has been raised in it. Every match has its own (`Match.enter`), so that several can run side by side. */
interface Ground { map: MapName; stones: Stone[]; fixed: number; half: { c: number; n: number; far: number }[] }
const halves = (stones: Stone[]) => stones.map(s => ({ c: Math.cos(s.a), n: Math.sin(s.a), far: Math.hypot(s.w, s.d) / 2 }));
const lie = (map: MapName): Ground => { const stones = [...(map === 'chapel' ? CHAPEL : HENGE)]; return { map, stones, fixed: stones.length, half: halves(stones) }; };
let ground = lie('henge');
/** The stones of the match in hand, which is the last one entered. Read it afresh each time and never keep it. */
export let STONES: Stone[] = ground.stones;
/** Whether the map lies under the open sky. Only then is there a breeze (`breeze.ts`): set it to false for any map indoors. */
export const OPEN = true;
/** How many of `STONES` belong to the map. Any after those were raised by Orcs and will sink again. */
export let FIXED = ground.fixed;
/** The nearest point of a stone's outline, seen from above. It is the point itself when that is inside. */
export function edgeOf(s: Stone, x: number, y: number, m = 0): { x: number; y: number } { const c = Math.cos(s.a), n = Math.sin(s.a), ox = x - s.x, oy = y - s.y, hw = Math.max(0, s.w / 2 - m), hd = Math.max(0, s.d / 2 - m), u = ox * c + oy * n, v = oy * c - ox * n, p = Math.max(-hw, Math.min(hw, u)), q = Math.max(-hd, Math.min(hd, v)); return p === u && q === v ? { x, y } : { x: s.x + p * c - q * n, y: s.y + p * n + q * c }; }
/** The one thing the two teams fight over on the henge: a wisp that wanders among the stones and flees from whoever comes near. Everyone within `reach` gains progress for their team, faster the closer they are, up to `gain` percent a second at `touch`; each further teammate adds `help` of what the one before does. It flies slower than anyone runs, notices people within `sense`, and turns no faster than `turn` lets it. */
export const WISP = { reach: 340, touch: 60, gain: 0.8, /** The same for one person alone, in a free for all. */ alone: 5, help: 0.5, speed: 191, turn: 900, sense: 540, high: 52, body: 24 };
/** How well someone stands with the wisp: 0 out of its reach, 1 right beside it. It rises faster the closer they come. */
export const nearness = (u: Unit, w: { x: number; y: number }) => u.alive && !u.out ? Math.max(0, Math.min(1, 1 - (Math.hypot(dist(u, w), Math.max(0, Math.abs(u.z + 40 - WISP.high) - 60)) - WISP.touch) / (WISP.reach - WISP.touch))) ** 1.5 : 0;

export interface Ability { name: string; text: string;  cd: number; cast: number }
export interface ClassDef { name: string; role: string; hp: number; speed: number; gun: { name: string; dmg: number; cd: number; range: number; speed: number; spread: number; mag: number; reload: number; /** It never runs out, so there is nothing to reload. */ endless?: boolean; /** Full damage up to `near`, then down to the share `least` at the end of its range. */ fade?: { near: number; least: number }; /** It is a beam: it strikes everyone in line at once, right across the map, as thick as `size`, and heals friends for `heal`. */ beam?: { heal: number; size: number }; /** It is a sword, not a gun: shooting is melee, nothing is loaded, and the blows throw wind (`WIND`). */ cuts?: boolean; /** What the page of abilities says of it. */ about?: { name: string; text: string }}; kit: Record<Slot, Ability> }
export const CLASSES: Record<Cls, ClassDef> = {
  orc: { name: 'Arthur', role: 'King who leads the charge and holds the line', hp: 510, speed: 252,
    gun: { name: 'Excalibur', dmg: 40 * HARM, cd: 0.5, range: 560, speed: 1150, spread: 0, mag: 8, reload: 1.6, fade: { near: 240, least: 0.6 }, cuts: true, about: { name: 'Cutting wind', text: 'Each cut also throws a blade of wind. Hit with the very tip of the sword to land both.' } },
    kit: { q: { name: 'Hengroen', text: 'Charge on your horse and throw enemies ahead of you. Look to steer, jump to leap.', cd: 13, cast: 0 }, e: { name: 'Lady of the Lake', text: 'A pool that pulls enemies to its middle and holds them.', cd: 12, cast: 0.25 }, r: { name: 'Sword in the Stone', text: 'Raise a stone that blocks shots and can be climbed. Press again to draw Excalibur: for 7 seconds your attacks are golden, reach further and do 50% more damage.', cd: 16, cast: 0.3 }, c: { name: 'Round Table', text: 'Ultimate. A large, strong shield round you for 8 seconds. Friends inside slowly heal.', cd: 0, cast: 0.5 } } },
  elf: { name: 'Lilith', role: 'Hunter who picks when to fight', hp: 380, speed: 289,
    gun: { name: 'Moonwood bow', /** The most of any left click, the owner's wish: a plain arrow over any plain quick cut of Arthur's, a headshot over the tip of his sword and its wind together. */ dmg: 84 * HARM, cd: 0.6, range: 980, speed: 2500, spread: 0.012, mag: 9, reload: 0, endless: true },
    kit: { q: { name: 'Vanish', text: 'Go unseen for 4 seconds. Melee from hiding hits harder.', cd: 16, cast: 0 }, e: { name: 'Venom shot', text: 'Shoot an arrow that poisons an enemy, slows them and puts them to sleep, even through a block. Damage wakes them.', cd: 9, cast: 0 }, r: { name: 'Moonwheel', text: 'A spinning kick that stuns everyone around you. Crouching avoids it.', cd: 14, cast: 0.3 }, c: { name: 'Starfall', text: 'Ultimate. A second of rapid bolts that pierce everyone in line. The last one breaks blocks, unless they are perfect.', cd: 0, cast: 0.4 } } },
  human: { name: 'Mary', role: 'Healer who slows and disables enemies', hp: 380, speed: 272,
    gun: { name: 'Shepherd’s Light', dmg: 40 * HARM, cd: 0.55, range: 3200, speed: 6000, spread: 0, mag: 12, reload: 1.6, beam: { heal: 27, size: 5 }, about: { name: 'Lance of light', text: 'A beam across the whole map. Hurts enemies and heals friends, even through stones.' } },
    kit: { q: { name: 'Tongues of Fire', text: 'A flame comes to rest over each friend near you. Their next 3 hits burn. Alone, you keep the fire yourself.', cd: 9, cast: 0.5 }, e: { name: 'Pray', text: 'A jar of ointment breaks over a friend, or yourself. It heals, removes bad effects, and heals friends close by a little.', cd: 5, cast: 1.4 }, r: { name: 'Dark Night', text: 'Puts an enemy to sleep for 3 seconds, even through a block. Damage wakes them.', cd: 15, cast: 1.2 }, c: { name: 'Final Dawn', text: 'Ultimate. A slowly widening ring that fully heals friends and kills enemies. Jump over it, or block at the last moment. It burns through a held block: jump out at once.', cd: 0, cast: 0.9 } } },
};











/** How high a slab stands: it comes up quickly, and sinks the same way at the end. */
/** It bursts out as fast as it throws people, 600 a second, and slows as it settles, so a knock up looks like the stone's doing. Those on top are let go `let` of the way through, while it still moves fast. */
export const slabTop = (f: { t: number }) => SLAB.top * Math.max(0, Math.min(1 - (1 - Math.min(1, (SLAB.time - f.t) / SLAB.rise)) ** 2, f.t / SLAB.sink));
/** What a fighter is. */
export const def = (u: { cls: Cls; foe?: Foe | null }): ClassDef => u.foe ? knightDef(u.foe, CLASSES.orc) : CLASSES[u.cls];
/** Picking up a friend in the Green Knight's fight: how near, how long the first time and how much longer after every further fall, what share of their health they get up with, how long that takes them, how fast it is lost again when nobody is there, and until when one may still change class at once. The numbers are ours. */
export const LIFT = { near: 72, time: 3, more: 1.5, most: 8, hp: 0.4, up: 0.9, fade: 0.5, dress: 4 };
/** With both hands free: not striking, shooting, casting or blocking. */ const idles = (u: Unit) => !u.melee && !u.cast && !u.climb && !u.air && !u.pOn && u.block <= 0 && u.fireCd <= 0 && u.volley <= 0 && u.hold <= 0 && u.rush <= 0 && u.claim <= 0;
/** How much further out from his middle the Green Knight can be struck than people can. */ const broadth = (o: Unit) => o.foe ? FOE.girth - R : 0;


export const MELEE = { light: { wind: 0.24, rec: 0.3, dmg: 42 * HARM, reach: 62, arc: 1.4, lunge: 105, speed: 900 }, heavy: { wind: 0.5, rec: 0.55, dmg: 95 * HARM, reach: 70, arc: 0.8, lunge: 185, speed: 980 }, assist: 0.55, stop: 40, hold: 0.2,
  /** Quick strikes chain: one that lands cuts its recovery to `next`, up to `chain` in a row. A press up to `early` seconds too soon still counts. */ chain: 3, next: 0.09, early: 0.28, keep: 0.8 };
/** Holding a heavy past its wind-up charges it like a smash attack, for up to `time` seconds more. A full charge adds this much to its lunge, speed, recovery, damage and push. `walk` is the share of their speed people keep while charging, and they can jump. The heavy never aims itself: it goes where its owner looks, all the way, bends by up to `steer` radians a second as they turn, and stops on the first body it hits. In the air it also dives or climbs with the look, climbing at `rise` at most, and `lift` is how much further up or down it hits when they look that way. A full charge also takes this much more (`crush`, as a share of its damage) out of a block's charge, unless the block is perfect, and slams anyone it hits in the air to the ground, down for `down` seconds. */
export const SMASH = { time: 1, lunge: 155, speed: 320, rec: 0.55, /** All the recovery Arthur has when his ordinary one has struck someone, however far it was charged, so that he can follow it up. A miss, a block and the one with Excalibur drawn keep theirs. */ landed: 0.2, dmg: 38 * HARM, push: 330, walk: 0.6, crush: 1, down: 1.3, steer: 2.5, rise: rise(23), lift: 55, /** Fully charged, it can be kept back this much longer before it goes by itself, as in Ultimate. */ wait: 2, /** How high it throws people off their feet, and how much higher at full charge: off the ground and away, where they can be followed. */ up: 12, more: 34 };
/** Ultimate's launch: whoever a heavy strikes is off at `quick` times the speed, and is nearly at a stand again `time` seconds later (`ease` is how long it takes to lose two thirds of it). The keys do nothing meanwhile. How far they go in the end hardly changes. */
export const LAUNCH = { quick: 1.8, ease: 0.1, time: 0.25 };
/** Seconds an air attack leaves its owner open for on coming down in the middle of it, as in Ultimate. Once its blow is over, landing costs nothing. */
export const LANDING = { n: 6 / 60, s: 10 / 60 };
/** What an air attack is worth out of a short hop: Ultimate's number. It counts for the plain ones, which are Arthur's gale cut and Crown cut. */
export const SHORT = 0.85;
/** How long a swing leaves its owner open, hit or miss. */
/** Arthur's three quick blows straight ahead without Excalibur's light (`tools/anim/arthur_king.py` has where each comes from): a wide level cut from his right, one back from his left, and Excalibur in both hands straight down, narrow, slow and the hardest. He winds up longer than others do, each swing runs on into the next, and `push` is how far it drives people. `arc` is how far round it reaches. `next` is all the recovery of one that landed and leads on. What he does over time is what it was. The movements are made in Blender to these times. */
export const HEFT = [{ wind: 0.32, rec: 0.34, next: 0.08, dmg: 48 * HARM, push: 200, arc: 1.75 }, { wind: 0.28, rec: 0.34, next: 0.08, dmg: 46 * HARM, push: 170, arc: 1.5 }, { wind: 0.35, rec: 0.42, next: 0.42, dmg: 72 * HARM, push: 360, arc: 0.7 }];
/** The rhythm of Lilith's sword: four quick cuts in place of three, each lighter and sooner than anyone's, as with the daggers and curved swords of Elden Ring and Dark Souls 3. `last` is what the fourth does, a level cut that reaches further round (`arc`). Over a whole chain she does about what she did before. The times are ours. */
export const TEMPO = { /** For each of the four. */ wind: [0.25, 0.22, 0.22, 0.24], rec: 0.24, next: 0.06, dmg: 33 * HARM, last: 46 * HARM, chain: 4, arc: 1.7 };
/** Arthur's charged blow without Excalibur's light is a greatsword's: slower to come and slower to recover from when it misses, and harder. */
export const BROAD = { wind: 0.62, rec: 0.68, dmg: 112 * HARM, push: 1.15, /** Let go, he sprints with the sword trailing behind him and cuts at the first one he reaches, or at the end of his way. Seconds the whole of it lasts, uncharged and fully charged; the ground it covers is that of any charged blow. */ rush: [0.26, 0.4], /** The cut itself: how long it lasts, how far into it the blade is there, and how much of his speed he keeps from then on. */ cut: 0.1, bite: 0.05, keep: 0.45 };
/** Whether Arthur is still running, before the cut of his charged blow. */ export const sprints = (u: Pick<Unit, 'cls' | 'melee'>) => { const m = u.melee; return u.cls === 'orc' && m?.kind === 'heavy' && !m.lit && !m.art && m.phase === 'strike' && m.cut === undefined; };
/** Arthur's charged blows, Pendragon included, bring down whoever they catch in the air at any charge, and leave them prone: from this many seconds up to `SMASH.down` at a full charge. From everyone else only a full charge does that. */
export const FELL = 0.5;
const fells = (u: Unit, power = 0) => power >= 1 ? SMASH.down : u.cls === 'orc' && (u.melee?.kind === 'heavy' || power > 0) ? FELL + (SMASH.down - FELL) * power : 0;
/** How many quick blows someone has in a row on the ground. */
export const chainOf = (u: Unit) => u.cls === 'elf' ? TEMPO.chain : MELEE.chain;
/** Blows that are neither quick nor charged ones, ideas from Dark Souls 3 and Elden Ring:
 *  `staff`: Mary's quick blows, by the halberds there: two wide sweeps and a long thrust. Her healing whirl is the held one.
 *  `counter`: melee pressed within `RIPOSTE` of blocking a blow (Elden Ring's guard counter): out of the block at once, sooner than a charged blow, and it wears a block down by `crush` more.
 *  `crit`: melee pressed near someone open to it (`OPENS`: so far, whoever had their block broken; their critical hit): both are held for it, nobody else can hurt either of them, and it ends their helplessness. The timing is after Dark Souls II, where one on a broken guard lasts 120 frames and lands as two blows with a sword, three with a dagger or spear, the greatest as the blade comes out (https://darksouls2.wiki.gg/wiki/Backstabs_%26_Ripostes); ours is a little shorter. That nobody can interfere is Elden Ring's.
 *  `under` and `rise`: out of Arthur's stance, which is crouching (the longsword's Stance in Dark Souls 3): a tap cuts up from below and tears most of a block away, holding slashes upward on a long step.
 *  `wind`, `len`, `rec` and `next` are times as elsewhere, `go` how far it carries, `lift` how high it throws people. */
export type Art = 'staff' | 'counter' | 'crit' | 'under' | 'rise';
export interface Skill { name: string; wind: number; len: number; rec: number; next?: number; dmg: number; reach: number; arc: number; go: number; push: number; lift?: number; crush?: number; heal?: number; /** The blows of a critical hit: when each lands, counted from the first, and its share of the damage. */ beats?: [number, number][] }
export const STAFF: Skill[] = [
  { name: 'Sweep', wind: 0.26, len: 0.12, rec: 0.32, next: 0.12, dmg: 38 * HARM, reach: 92, arc: 1.35, go: 40, push: 120, heal: 8 },
  { name: 'Sweep back', wind: 0.24, len: 0.12, rec: 0.32, next: 0.12, dmg: 38 * HARM, reach: 92, arc: 1.35, go: 40, push: 120, heal: 8 },
  { name: 'Thrust', wind: 0.28, len: 0.12, rec: 0.38, dmg: 56 * HARM, reach: 112, arc: 0.4, go: 70, push: 300, heal: 12 }];
export const ARTS: Record<Cls, Partial<Record<Art, Skill>>> = {
  orc: { /* The pommel in the face, three strides back. */ counter: { name: 'Guard counter', wind: 0.25, len: 0.12, rec: 0.4, dmg: 74 * HARM, reach: 88, arc: 0.9, go: 95, push: 560, crush: 60 },
    crit: { name: 'Critical hit', wind: 0.5, len: 0.75, rec: 0.5, dmg: 150 * HARM, reach: 130, arc: 1, go: 0, push: 160, beats: [[0, 0.35], [0.7, 0.65]] },
    under: { name: 'From below', wind: 0.26, len: 0.12, rec: 0.42, dmg: 46 * HARM, reach: 106, arc: 0.7, go: 40, push: 120, crush: 150 },
    rise: { name: 'Rising lunge', wind: 0.34, len: 0.2, rec: 0.55, dmg: 88 * HARM, reach: 104, arc: 0.8, go: 230, push: 220, lift: 34 } },
  elf: { counter: { name: 'Guard counter', wind: 0.22, len: 0.12, rec: 0.34, dmg: 68 * HARM, reach: 112, arc: 1, go: 0, push: 300, crush: 50 },
    crit: { name: 'Critical hit', wind: 0.36, len: 0.85, rec: 0.45, dmg: 172 * HARM, reach: 130, arc: 1, go: 0, push: 160, beats: [[0, 0.22], [0.28, 0.23], [0.8, 0.55]] } },
  human: { counter: { name: 'Guard counter', wind: 0.25, len: 0.12, rec: 0.4, dmg: 66 * HARM, reach: 104, arc: 1.2, go: 50, push: 420, crush: 50, heal: 14 },
    crit: { name: 'Critical hit', wind: 0.42, len: 0.9, rec: 0.48, dmg: 136 * HARM, reach: 130, arc: 1, go: 0, push: 220, heal: 45, beats: [[0, 0.22], [0.36, 0.23], [0.85, 0.55]] } },
};
/** Seconds after blocking a blow in which melee is a guard counter. */
export const RIPOSTE = 0.45;
/** From how near, and how far aside, a critical hit can begin; how far apart the two then stand; and how long its victim stays down after it. */
/** What can hold someone helpless comes in three kinds, the owner's design, and each has fields of its own on `Unit`:
 *  - stunned (`stun`; `trip` as well when knocked down): the Moonwheel and every knockdown. It runs its time.
 *  - asleep (`SLEEPS`): the Venom shot (`sleep`) and Dark Night (`hex`). Any damage wakes them, but for the Elf's poison, which would wake its own victim.
 *  - open to a critical hit (`OPENS`): a broken block (`broken`), and the Green Knight on his knees (`knees`, which `stepFoe` keeps). Anything new that should allow one gets a field in this list and is begun with `expose`: the critical hit, its sound, the gold over their heads and the bots all go by `crittable`. */
export const OPENS = ['broken', 'knees'] as const, SLEEPS = ['sleep', 'hex'] as const;
/** Seconds left of being open to a critical hit, asleep, and whether anything at all holds them helpless. */
export const crittable = (u: Unit) => { let t = 0; for (const k of OPENS) t = Math.max(t, u[k]); return t; }, asleep = (u: Unit) => { let t = 0; for (const k of SLEEPS) t = Math.max(t, u[k]); return t; }, stuck = (u: Unit) => u.stun > 0 || asleep(u) > 0 || crittable(u) > 0;
export const CRIT = { from: 105, aside: 1.1, at: 46, down: 0.9 };
/** Seconds of crouching until Arthur stands in his stance. */
export const STANCE = 0.12;
/** The special blow someone is in. */
export const artOf = (u: Unit): Skill | undefined => { const a = u.melee?.art; return a && (a === 'staff' ? STAFF[Math.min(u.jab, 2)] : ARTS[u.cls][a]); };
/** Whether Arthur stands in the fool's guard, from which `under` and `rise` come. */
export const stands = (u: Unit) => u.cls === 'orc' && u.low && u.fool >= STANCE && u.slide <= 0 && u.wave <= 0 && u.blade <= 0;
/** Poise: from the second half of its wind-up until the blow is over, nothing lighter than a fully charged blow moves Arthur out of his charged blow, his stance's blows or anyone out of a critical hit. The damage still counts. In Dark Souls 3 too it belongs to the big weapons, and only to part of the swing. */
export const poised = (u: Unit) => { const m = u.melee; if (!m || m.phase === 'rec' || m.sky) return false; return m.art === 'crit' || u.cls === 'orc' && (m.kind === 'heavy' || m.art === 'under') && (m.phase === 'strike' || m.t >= windUp(u) / 2); };
/** That of the blow he is in, if it is one of those. */
export const heft = (u: Unit) => { const m = u.melee; return m && u.cls === 'orc' && m.kind === 'light' && !m.sky && !m.way && !m.lit && !m.art ? HEFT[u.jab] : undefined; };
/** How long a blow takes to wind up, not counting how long it is held. */
export const windUp = (u: Unit) => artOf(u)?.wind ?? heft(u)?.wind ?? (broad(u) ? BROAD.wind : quick(u) ? TEMPO.wind[u.jab] ?? 0.24 : MELEE[u.melee!.kind].wind);
/** Arthur's ordinary charged blow, and Lilith's quick ones. */ const broad = (u: Unit) => u.cls === 'orc' && u.melee?.kind === 'heavy' && !u.melee.lit, quick = (u: Unit) => u.cls === 'elf' && u.melee?.kind === 'light' && !u.melee.sky;
/** What a plain blow does before any charge. */ const force = (u: Unit) => artOf(u)?.dmg ?? heft(u)?.dmg ?? (broad(u) ? BROAD.dmg : quick(u) ? u.jab === TEMPO.chain - 1 ? TEMPO.last : TEMPO.dmg : MELEE[u.melee!.kind].dmg);
export const recovery = (u: Unit) => artOf(u)?.rec ?? heft(u)?.rec ?? (broad(u) ? BROAD.rec : quick(u) ? TEMPO.rec : MELEE[u.melee!.kind].rec) + SMASH.rec * (u.melee!.power ?? 0);
/** The Elf's poison: for `time` seconds the target loses this share of their speed and the Elf gains it. Several targets at once do not add up. The bolt also puts them to sleep for `sleep` seconds, unless a block is up; any damage but the poison's wakes them. */
/** `heal` is what healing is worth while poisoned. With a deep wound as well, only the stronger cut counts. */
export const VENOM = { /** What the arrow itself does. */ dmg: 18, heal: 0.75, time: 8, steal: 0.15, bite: 7 * HARM, /** Long enough to fully charge a melee (1.7 s from the key press) and land it. */ sleep: 2.5, /** Whoever it hits cannot raise a block for this long, even once they are awake. */ bare: 1 };
/** The Elf's ultimate: `n` bolts, one every `gap` seconds, wherever she aims. They go through people and blocks, and `size` is how much wider than a bullet each one hits. It has the highest burst damage in the game, so keep `n * dmg` above anything else that lands in a second. */
export const STAR = { n: 12, gap: 0.09, dmg: 45 * HARM, speed: 2200, range: 1100, size: 11, walk: 0.7, /** Its bolts stop at a block, and wear it down by this share of their damage. */ block: 0.5 };
/** Seconds an air attack that bounces off a raised block leaves its owner on the ground. Always the same: it neither wears off nor counts towards the wearing off of other crowd control. */
export const BOUNCE = 0.5;
/** A tap of melee in the air is each class's own air attack (`melee.sky`). All of them hit harder than a quick strike on the ground, and the first hit of each gives back the dash, the air dash and the second jump, so landing one leads into the next. `below` is how far under the feet they reach.
 *  Orc: hurls himself where he looks behind his axe, up, level or down, at `speed` for `len` seconds, straight through people, and tears open everyone within `r` on the way. It climbs at `lift` a second at most, so it is no way round a jump. Held, he hangs in place and charges for up to `SMASH.time`: then he flies up to `rush` fast for `more` longer, and hits as hard as a charged heavy.
 *  Elf: a flying kick along her look, `speed` for up to `len` seconds. A kick upward sets off at `lift` at most and takes her second jump; without it she cannot climb, or she could kick her way up for ever. She springs off the first body she meets, `up` high, ready to kick again.
 *  Human: two wings of light carry her where she looks at `speed`, up to `dive` more on the way down and less on the way up, turning at most `keen` radians a second. She passes straight through people: each enemy within `r` takes `dmg` and each friend is healed by `heal`, again after `again` seconds. A tap glides for `len`; held, she goes on for up to `time`. With her second jump still in hand she spends it on a first beat (`up`) and can climb at `climb` a second at most (`power` 1). Without it (`power` 0) she only glides, sinking at `sink` or faster, so she cannot stay up for ever. */
export const AERIAL = {
  orc: { name: 'Pendragon', text: 'Move forward in the air: fly sword first through enemies and leave them bleeding. Hold to go further.', wind: 0.3, len: 0.26, more: 0.2, rec: 0.32, slow: 0.27, dmg: 56 * HARM, r: 72, below: 80, speed: 760, rush: 1200, lift: 260, push: 210 },
  elf: { name: 'Flying kick', text: 'Kick through the air where you look, then spring off whoever you hit to do it again.', /** As quick as the first one she had, so that she can bounce on someone's head again and again: the owner's wish (31 December 2026). */ wind: 0.09, /** With `speed`, how far she flies: under 5 m, the owner's wish (31 December 2026), who found 7.5 m too far. */ len: 0.26, rec: 0.16, dmg: 44 * HARM, r: 44, below: 70, speed: 740, lift: 330, up: rise(73), steepest: 1.2, push: 380 },
  human: { name: 'Seraph', text: 'Fly on wings of light, hurting enemies and healing friends you pass through. Hold to keep flying.', wind: 0.25, len: 0.5, rec: 0.2, dmg: 34 * HARM, r: 58, below: 95, push: 60, heal: 22, again: 0.9, up: 200, climb: 215, speed: 430, dive: 330, sink: 60, keen: 3.4, time: 1.8 },
} as const;
/** Arthur's quick blows by direction, an idea from Smash Bros. that the owner is trying on him alone. Forward (`f`) is the blow he always had: the chain of three on the ground, Pendragon in the air. Forward and to a side (`s`) goes along that diagonal: on the ground a falling cut, a rising one and a Crown cut that throws people up (`side`), each on a step of its own, and in the air the Crown cut. Everything else, back and no direction included, is neutral (`n`): the little wheels on the ground, one after the other, and the gale cut in the air, his quickest, which is there to be thrown from afar.
 *  `reach` and `arc` say how far a blow hits and how wide. `go` is how fast it carries him (in the air, at least), `push` throws people away and `lift` up. */
export type Way = 'n' | 's';
export interface Blow { name: string; text: string; wind: number; len: number; rec: number; dmg: number; reach: number; arc: number; go?: number; push: number; lift?: number; /** How many times as far its wind flies. */ far?: number }
export const WAYS: { ground: Blow[]; side: Blow[]; air: Record<Way, Blow> } = {
  side: [
    { name: 'Falling cut', text: 'Step to that side with three slanting cuts. The last throws people up.', wind: 0.25, len: 0.12, rec: 0.28, dmg: 42 * HARM, reach: 107, arc: 1.05, go: 680, push: 110 },
    { name: 'Rising cut', text: '', wind: 0.23, len: 0.12, rec: 0.28, dmg: 42 * HARM, reach: 107, arc: 1.05, go: 680, push: 110 },
    { name: 'Crown step', text: '', wind: 0.26, len: 0.13, rec: 0.34, dmg: 50 * HARM, reach: 116, arc: 1.05, go: 680, push: 280, lift: rise(10) }],
  ground: [
    { name: 'The little wheels', text: 'Three quick cuts on the spot. The last goes all the way round you.', wind: 0.25, len: 0.13, rec: 0.22, dmg: 38 * HARM, reach: 102, arc: 1.25, push: 60 },
    { name: 'The second wheel', text: '', wind: 0.22, len: 0.13, rec: 0.22, dmg: 38 * HARM, reach: 102, arc: 1.25, push: 60 },
    { name: 'The full turn', text: '', wind: 0.24, len: 0.2, rec: 0.32, dmg: 48 * HARM, reach: 109, arc: Math.PI, push: 260, lift: rise(7.5) }],
  air: {
    /** His shot from the air, with Excalibur's light too: the wind of the others, but further. */ n: { name: 'Gale cut', text: 'A quick level cut that sends a blade of wind far ahead.', wind: 0.22, len: 0.1, rec: 0.2, dmg: 40 * HARM, reach: 98, arc: 1.25, push: 130, far: 1.25 },
    s: { name: 'Crown cut', text: 'Cut down from overhead the way you are moving.', wind: 0.27, len: 0.14, rec: 0.25, dmg: 48 * HARM, reach: 116, arc: 1.05, push: 280, lift: rise(10) } },
};
/** The blow by direction Arthur is in the middle of, if it is one. */
export const blowOf = (u: Unit): Blow | undefined => u.melee?.way ? u.melee.sky ? WAYS.air[u.melee.way] : WAYS[u.melee.way === 's' ? 'side' : 'ground'][u.jab] : undefined;
/** Which way the keys point, seen from `face`: ahead, ahead and to a side (-1 is left), or neither. */
export const wayOf = (mx: number, my: number, face: number): { way: Way | 'f'; side: number } => { const a = turn(face, Math.atan2(my, mx)), l = Math.abs(a); return { way: Math.hypot(mx, my) < 0.3 || l > 1.2 ? 'n' : l < 0.4 ? 'f' : 's', side: a < 0 ? -1 : 1 }; };
/** How far a blow goes off to its side. */
export const veer = (m: NonNullable<Unit['melee']>) => m.way === 's' ? (m.side ?? 1) * Math.PI / 4 : 0;
/** The Human's melee on the ground, for a tap and a hold alike: she whirls with her arms out for `len` seconds. Every `tick` it hits everyone within `r`, and each such hit heals her and teammates within `mend` by `heal`; friends she brushes past are healed too. Held, she winds up for as long as a heavy takes to charge, free to walk and jump, and lets go as a spinning top: up to `rush` fast where she looks, turning `keen` radians a second with it, for `more` longer, `quick` times as many blows and `hard` more damage in each. */
export const WHIRL = { name: 'Healing whirl', text: 'Spin to hurt enemies and heal friends around you. Hold to charge it and go further.', wind: 0.09, len: 0.6, rec: 0.24, dmg: 18 * HARM, r: 74, tick: 0.26, float: 70, heal: 6, mend: 220, push: 40, rush: 900, keen: 3.2, more: 0.5, quick: 1.3, hard: 4 * HARM };
/** The Orc's axe leaves a bleeding wound: over `time` seconds it costs this share of the victim's full health, more the longer a heavy was charged (`heavy`, plus up to `full`). Wounds stack: a new one adds its share to what the old ones have left to bleed, and the whole takes `time` from then. No block helps once it is open, but a blocked swing opens none. */
export const BLEED = { time: 4, light: 0.015 * HARM, heavy: 0.03 * HARM, full: 0.06 * HARM, /** The air attack's wound is the worst of all, and healing is worth only `heal` of itself while it bleeds. */ sky: 0.1 * HARM, heal: 0.5 };
/** The Orc's Charge: he runs through everyone in his way, each once, and flings them ahead of him at `push` for `time` seconds, or until they land if they are off the ground. Hitting a wall faster than `hard`, or landing, knocks them down for `down` seconds. Otherwise they only lose their footing.  */
export const RAM = { speed: 860, dmg: 28 * HARM, push: 900, drag: 1000, time: 0.5, hard: 240, down: 1 };
/** Final Dawn, the Human's ultimate. `high` is where the ring settles above the ground, `thick` how far above and below itself it touches enemies (friends within `reach`), `fall` the most it sinks a second and `ease` how long it takes to get there. Only a perfect block stops it, or a raised Round Table, which pays `toll` for it. An ordinary block catches it for a moment: the light burns `burn` a second off its charge, evenly, so that a full one lasts 0.42 s, and whoever is still behind it when it breaks, or lets go of it, dies. A jump gets them out (`seared`). For `form` seconds it only takes shape round her, at `from`, and touches nobody. */
export const DAWN = { /** What is left of her speed after each step while it holds her up in the air. */ hush: 0.8, form: 0.6, /** As long as the key is held it stays at this many seconds before it breaks loose, the wheels whole round the black hole, and goes where she goes. */ hold: 0.6 - 8 / 60, from: 45, speed: 240, high: 32, thick: 4, reach: 120, fall: 55, ease: 1.6, wide: 0, toll: 200, burn: 720, /** Cast in the air it forms up there, and with `last` seconds of that to go it drops to whatever is beneath, where it breaks loose: how fast at first, how much faster each second, and at most. */ drop: { last: 0.0675, from: 300, more: 4200, most: 1600 }, /** Those near it are drawn toward it: how near, and how fast on the ground and in the air, where it also adds to their fall. */ pull: { near: 280, ground: 38, air: 120, down: 120 } };

/** How a blade of wind off Arthur's sword lies as it flies (0 is level, above 0 its right end is higher), and half its length. In order: falling from his right, falling from his left, level, upright, and the two great ones of a charged blow, upright and level. */
export const CUTS = [{ tilt: 0.75, len: 34 }, { tilt: -0.75, len: 34 }, { tilt: 0, len: 42 }, { tilt: Math.PI / 2, len: 48 }, { tilt: Math.PI / 2, len: 62 }, { tilt: 0, len: 62 }];
/** Every blow of Arthur's throws a blade of wind as the cut ends, the owner's design in place of a shot of his own. It goes `range` far through everyone, and does `dmg` for a quick blow, `last` for the end of a chain and in the air, and `heavy`, up to `full` more, for a charged one. With Excalibur's light drawn every blow throws the golden arc of its own stroke instead (`alt` on the shot; the owner, 31 December 2026), but for the charged one, which throws Double-edged Faith.
 *  Whoever the sword itself touches is spared the wind, unless it was with the very `tip`: that many units at the end of its reach, and no nearer at any moment of the blow. Then they take both, but only from the first of a run of quick blows (`spree`), so that spacing is rewarded and mashing is not. */
export const WIND = { dmg: 40 * HARM, last: 48 * HARM, heavy: 56 * HARM, full: 34 * HARM, range: 560, speed: 1150, tip: 14, /** Half the length of the golden arc, about that of the stroke his sword leaves. */ gold: 124 };
/** Arthur's charged blow with the light drawn throws Double-edged Faith in place of wind. */
export const faithful = (m: NonNullable<Unit['melee']>) => m.kind === 'heavy' && !!m.lit && !m.art;
/** Which blade of wind (`CUTS`) this blow throws, or -1 for none. */
export const windOf = (u: Unit): number => {
  const m = u.melee; if (!m || u.cls !== 'orc') return -1; if (faithful(m)) return 4; if (m.sky && m.way === 'n') return 2; /* Pendragon and the chain ahead are level sweeps with the light. */ if (m.lit && !m.way && !m.art) return 2; if (m.art) return m.art === 'crit' || m.art === 'counter' ? -1 : 3; if (heft(u)) return u.jab === 2 ? 3 : 2;
  if (m.kind === 'heavy') return 5; if (m.sky) return 3;
  if (m.way === 's') return u.jab === 2 ? 3 : (m.side ?? 1) < 0 ? 0 : 1; return m.way === 'n' ? u.jab : 0;
};
/** Half the length of a flying slash. */
export const cutSize = (s: { cut?: number; alt?: boolean }) => s.alt ? WIND.gold : CUTS[s.cut ?? 0]!.len;
/** Mary's 1, Tongues of Fire, the owner's choice (31 December 2026), after Acts 2:3: tongues as of fire part and come to rest on each of those gathered. A flame goes from her hand to every friend within `r` (12 m, over stones too, at any height), and their next `hits` hits set whoever they strike alight; with no friend near she keeps it, with `alone` hits. It goes out after `t`. Each such hit adds `add` seconds of burning, up to `top`, at `bite` a second. Blows and shots a block stops spend nothing. All numbers are ours. */
export const TONGUES = { r: 480, hits: 3, alone: 5, t: 10, add: 2, top: 6, bite: 14 * HARM };
/** Double-edged Faith: a standing blade that goes straight across the map and cuts friends as well as enemies (only enemies are slowed). No block stops it. `thin` to either side and as high as anyone can be. */
export const FAITH = { speed: 900, range: 2600, dmg: 72 * HARM, thin: 7, slow: 2.5 };
/** Arthur's horse, for the time of a charge. He turns at most `keen` radians a second towards where he looks, and can leap once on the way. */
export const RIDE = { time: 0.85, speed: 780, keen: 1.9, jump: rise(104) };
/** The Lady of the Lake: a pool up to `range` away. Her hand comes after `wait` seconds and closes on every enemy within `r`, from the water up to `high`: it drags them to the middle and roots them for `root`. Anyone off the ground is brought down instead, and lies there for `down`. The water stays for `time`, and she takes whoever comes into it later as well, each once. */
const CLOSED = 1 << 15; export const LAKE = { range: 620, r: 105, wait: 0.5, high: 190, dmg: 34 * HARM, root: 1.1, down: 0.9, drag: 6, time: 5.5 };
/** Drawing Excalibur, the second press of the Sword in the Stone. He is carried to the stone from up to `range` away, `fly` seconds, and pulls for `draw`. Then the stone bursts: enemies within `r` take `dmg` and are thrown out at `push` and up at `lift`, and the `great` blade of light goes where he looks, through everyone. For `time` seconds after, each swing of his sword throws a small one (`cut`, or `heavy` damage from a full heavy). A block stops them all. */
export const CLAIM = { range: 1000, fly: 0.42, draw: 0.36, r: 220, dmg: 40 * HARM, push: 520, lift: 330, time: 7, great: { dmg: 44 * HARM, speed: 1150, range: 1100, size: 62 } };
/** How wide a blade of light is. One off a charged slash is as wide as the slash. */
export const waveSize = () => CLAIM.great.size;
/** What the Round Table gives each second to everyone who stands at it: health, and a share of a full block. */
export const TABLE = { mend: 13, block: 0.12 };
/** The mossy boulder Excalibur stands in (a pillar before the owner changed it), raised up to `range` away: `w` by `d`, `top` high, up in `rise` seconds, down in `sink`, and gone after `time`. Everyone within `close` of where it breaks the ground is knocked up at `bump`, and whoever it carries up is thrown off the top at `toss`. Further out, as far as `near`, enemies are knocked down for `down` seconds instead, and friends still only leave the ground. Only enemies take `dmg`, and only their block stops it. The Orc who raised it keeps his feet. A fully charged heavy knocks it down early. */
export const SLAB = { range: 320, w: 132, d: 116, top: 72, rise: 0.3, let: 0.4, sink: 0.25, close: 34, near: 76, down: 0.9, bump: rise(62), shove: 110, time: 12, dmg: 24 * HARM, toss: 700 };
/** The Elf's Moonwheel. It spins for `time` seconds and meets everyone within `r` once. On the ground she stands on her hands, and her legs pass from `low` to `high` above it: over anyone crouched or sliding. In the air, where it starts after `quick` and lifts her a little, they pass `leg` above her feet, give or take `thick`; it only stuns someone whose head is within `head` of them. */
export const WHEEL = { time: 0.48, r: 112, dmg: 34 * HARM, stun: 1.2, low: 50, high: 86, leg: 32, thick: 26, head: 30, quick: 0.1, lift: rise(12), push: 130, walk: 0.5 };

/** Arthur's melee while the light of Excalibur is on his blade (`melee.lit`, settled as a swing begins, so it never changes halfway). Quick strikes sweep one-handed, `reach` further and `arc` to each side, all three of them. The heavy is the overhead chop, `wide` to each side, and what it throws is no wind but the Human's Double-edged Faith (`FAITH`), whole: across the map, through stones, blocks and friends. (Without the light it is a level slash from his side, half round him.) Pendragon turns about himself with the blade held out, and cuts everyone within `sky`. The blow over the edge goes twice round the stone, `ring` times as far, and throws people up at `lift`. Everything his sword does then, its arcs, Double-edged Faith and the bleeding too, hurts `might` times as much. */
export const LIT = { might: 1.5, reach: 26, arc: 2.2, heavy: 28, wide: 1.1, sky: 112, ring: 1.35, lift: rise(36) };
/** How much harder Arthur's sword hits right now. */ export const might = (u: Unit) => u.cls === 'orc' && (u.melee ? u.melee.lit || (u.melee.art && u.blade > 0) : u.blade > 0) ? LIT.might : 1;
const lit = (u: Unit) => u.cls === 'orc' && (u.melee ? !!u.melee.lit : u.blade > 0);
/** How far a melee swing lands right now, with every bonus counted. */
export const meleeLunge = (u: Unit, kind: 'light' | 'heavy') => u.cls === 'elf' ? /* Lilith's blows leave her where she stands, as the owner asked: only her own keys move her. They reach further instead. */ 0 : MELEE[kind].lunge + (kind === 'heavy' ? SMASH.lunge * (u.melee?.power ?? 0) : 0);
export const meleeReach = (u: Unit, kind: 'light' | 'heavy') => Math.max(MELEE[kind].reach, kind === 'heavy' ? WEAPON[u.cls].heavy : WEAPON[u.cls].long) + (lit(u) ? kind === 'heavy' ? LIT.heavy : LIT.reach : 0) + (u.ultT > 0 ? 55 : 0);
/** What each class swings, measured from the drawn animation: how far the tip gets from the body's middle, and how high it hits. If the art or the swings change, measure again. `heavy`, `tall` and `arc` are for a charged blow: Arthur's are larger than his sword is long, as the owner asked. */
export const WEAPON = { orc: { long: 99, high: 104, heavy: 128, tall: 130, arc: 1.75 }, /** Her sword itself gets about 59 far. The silver crescent it leaves reaches the rest of the way (`moonCut` in `view.ts`); it stays smaller than Arthur's charged blow. */ elf: { long: 104, high: 104, heavy: 108, tall: 108, arc: 1.2, /** Seconds her edge stays in the air. */ stay: 0.12 }, human: { long: 56, high: 62, heavy: 56, tall: 62, arc: 0.8 } };
/** How far to each side a swing hits. The third quick strike comes straight down, so it is narrow like a heavy. */
export const meleeArc = (u: Unit, kind: 'light' | 'heavy') => u.ultT > 0 ? Math.PI : kind === 'light' && heft(u) ? heft(u)!.arc : lit(u) ? kind === 'heavy' ? LIT.wide : LIT.arc : kind === 'heavy' ? WEAPON[u.cls].arc : u.jab === chainOf(u) - 1 ? u.cls === 'elf' ? TEMPO.arc : MELEE.heavy.arc : u.cls === 'elf' && u.jab === 2 ? 1.1 : MELEE.light.arc;
/** Arthur is calling the Round Table. */
const calls = (u: Unit) => u.cls === 'orc' && u.cast?.slot === 'c';
/** Close enough in height for this fighter's swing. */
/** As fast as the keys alone carry someone through the air. */
export const airSpeed = (u: Unit) => def(u).speed * (1 + FLOW.speed) * JUMP.air * (u.slow > 0 ? 0.5 : 1);
/** Whose air attack can be held to charge it. */
export const winds = (u: Unit) => u.cls !== 'elf';
/** Whose melee on the ground is the healing whirl. The Bishop and the hares borrow the Human's body, but not this. */
export const spins = (u: Unit) => u.cls === 'human';
/** The Human on her wings. */
export const soars = (u: Unit) => u.cls === 'human' && !!u.melee?.sky && !u.melee.top;
/** Hanging in the air while an air attack charges. */
export const hangs = (u: Unit) => winds(u) && !!u.melee?.sky && !u.melee.top && !u.melee.way && u.melee.phase === 'wind' && u.air && /* A tap keeps the momentum he had. Only holding on stops him there. */ (u.cls === 'human' || !!u.melee.power);
const inSwing = (u: Unit, o: Unit) => { const lift = u.melee?.kind === 'heavy' ? Math.max(-1, Math.min(1, u.tilt)) * SMASH.lift : 0; return o.z - u.z < (u.melee?.kind === 'heavy' ? WEAPON[u.cls].tall : WEAPON[u.cls].high) + Math.max(0, lift) && u.z - o.z < (u.melee?.sky ? u.melee.way ? 74 : AERIAL[u.cls].below : 62) + Math.max(0, -lift); };
/** Crouch halves speed and steadies aim. Crouching out of a dash above `from`, out of a landing faster than the air's own speed, or at a full run (`run`, as a share of it), slides, as in Deadlock: for `glide` seconds, by how it began, it hardly slows (`ease` a second), and only then sheds `drag` a second. It steers a little and ends below `to`. The run built up before it wears off meanwhile, so the next slide wants a new run-up, a dash or a landing. */
export const SLIDE = { from: 290, run: 0.96, to: 205, ease: 260, drag: 850, glide: { dash: 0.5, land: 0.4, run: 0.35 }, steer: 1.4, walk: 0.5, late: 0.7 };
/** How wide shots spread right now: worse on the move, tighter when low. */
export const bloom = (u: Unit) => (1 + Math.hypot(u.vx, u.vy) / 380 * (u.slide > 0 ? 0.35 : 1)) * (u.low ? 0.75 : 1);
/** Jumping, after Smash Bros. Ultimate (Mario's numbers there, by our running speed; https://www.ssbwiki.com/Jump and its pages on air speed, acceleration and friction). A squat of 3 frames, then a short hop if the key is already up, or a full hop if it is held. A full hop covers `burst` of its height in its first 4 frames (`quick`) and floats over the top; short hops and second jumps do not. Striking during the squat always makes it a short hop.
 *  In the air the keys push: they add speed the way they point, up to `air` of a full run, at `drift` runs a second. More speed than that is kept, and wears off by `rest` runs a second, as all of it does with no key held. A second jump sets off afresh the way the keys point, or straight up without any. `fall` is as fast as anyone falls, and 1.6 times that after crouching on the way down; `drop` is for blows that hurl people down. */
export const JUMP = { squat: 3 / 60, full: 60, burst: 0.55, quick: 4 / 60, short: 29, again: 60, fall: 330, fast: 528, drop: 950, air: 0.69, drift: 2.73, rest: 0.51, /** A press this long before landing still counts: Ultimate's 9 frames. */ early: 9 / 60 };
/** How fast a full hop starts. */
const BURST = Math.round(JUMP.full * JUMP.burst / JUMP.quick);
/** The air is hardly faster than the ground, as the owner asked: whoever leaves the ground does so at no more than `top` times their fastest run, which is what a dash is worth in Ultimate. A jump during a ground dash, or up to `late` seconds after it, is a dash jump: it starts at that top speed. */
export const DASHJUMP = { late: 0.12, top: 1.1 };
/** Wavedash, the one thing here that follows Melee and not Ultimate, as the owner chose: sliding while counting as standing still. Dash within `height` of the ground while in the air and you angle into it, then skid. The press has to come after the jump: from the last `early` seconds of the squat until the feet are above `height`. Any higher and it is an air dash. The hands are free all through it, blows and charges ride along on it, a raised block slides too, and a block let go of on the way is down at once; only the next jump waits for the first `lag` seconds, so that a chain of them does not leave running far behind. It costs no cooldown and needs none, unless it misses the ground. Crouching at any point in the skid, or up to `late` seconds after it, carries on into a slide at no less than `slide` speed. */
export const WAVE = { height: 39, early: 2 / 60, lag: 15 / 60, drag: 1200, to: 120, late: 0.18, slide: 360 };
/** Still landing out of a wavedash: too soon for the next jump. */
export const lands = (u: Unit) => u.wave > 1 - WAVE.lag + 0.001;
/** Wall jump: press jump in the air within `near` of a wall. You go where the keys point, at `out` speed and at least `clear` away from the wall, or up it when they point `into` it. It does not use up the double jump, but the same wall works only once until you land or kick off another. */
export const KICK = { near: 18, up: rise(90), out: 300, rim: 62, into: 0.35, clear: 110 };
/** Wavedash on a wall: dash within `window` seconds of a wall jump, or while pressing into a wall higher up, and you skid along its face with your hands free and hardly fall. No cooldown, and one for each wall jump or trip off the ground. */
export const WALLWAVE = { window: 0.12, near: 36, rise: rise(7.5), gravity: 0.25, drag: 1200, to: 230 };
/** What `kicked` holds after a kick off the bank; anything lower is a stone. */
const EDGE = 120;
/** Mantle: press jump at a wall whose top is within `reach` of the feet, about head height, and keep it held for `hold` seconds, and you climb onto it; let go sooner and you kick off or jump, as the owner asked. The climb takes `time` seconds behind a small shield that soaks `ward` damage and costs nothing if it breaks. */
/** The Orc is too heavy for that: he hauls himself up in `slow` seconds, with no shield. */
export const MANTLE = { hold: 0.1, /** Rising this far past the edge while it waits is no reason to jump. */ over: 45, reach: 82, time: 0.3, slow: 0.6, ward: 80, in: 23 };
/** Melee during a climb: a blow that clears the top of the stone as you come over the edge, at the share `at` of the climb. It meets every enemy standing up there within `r` and throws them away from you at `push`, and up at `lift`; if they come down off the stone, they land hard. Each class has its own. Arthur's sword also cuts, the Elf's gives back her dash, and the Human's heals friends up there for `heal`. */
export const VAULT = { at: 0.5, level: 46, time: 0.42 }, VAULTS: Record<Cls, { name: string; text: string; dmg: number; r: number; push: number; lift: number; heal: number }> = {
  orc: { name: 'Storm the wall', text: 'Sweep everyone off the top as you climb up. They bleed.', dmg: 34 * HARM, r: 150, push: 760, lift: rise(12), heal: 0 },
  elf: { name: 'Crescent sweep', text: 'Kick everyone on top into the air as you climb up. Gives back your dash.', dmg: 26 * HARM, r: 125, push: 430, lift: rise(53), heal: 0 },
  human: { name: 'Clearing light', text: 'Push everyone off the top as you climb up, and heal friends a little.', dmg: 14 * HARM, r: 185, push: 860, lift: rise(18), heal: 30 },
};
export const climbTime = (u: Unit) => u.cls === 'orc' ? MANTLE.slow : MANTLE.time;
/** Tops of the ruins can be stood on. The outer wall cannot be crossed. */
export const LEDGE = 26;

/** How tall a fighter stands right now, which is what bullets have to meet. */
/** Seconds for which nothing can harm someone who has just come back. Shooting, swinging or casting ends it at once. */
export const SAFE = 3;
/** How big everyone is next to the stones: people of about 1.75 meters by uprights of 4, as at the real Stonehenge. A full jump and a grab does not reach the big stones; a second jump or a wall jump does. */
export const BODY = 0.7;
/** How tall they stand, from the ground to the top of the head, in hundreds of units: 40 are a meter. The owner's numbers: Arthur 6 feet, Lilith 5 feet 6, Mary 5 feet 2. `drawn` in `body.ts` fits the figures to it. */
export const FOOT = 40 * 0.3048 / 100, SIZE: Record<Cls, number> = { orc: 6 * FOOT, elf: 5.5 * FOOT, human: (5 + 2 / 12) * FOOT };
export const tall = (u: Unit) => u.foe ? FOE.tall * (u.foe.act === 'stagger' || u.foe.act === 'bow' ? 0.72 : u.foe.off ? 0.88 : 1) : SIZE[u.cls] * (u.slide > 0 ? 50 : u.low ? 68 : 100);
/** The shield shrinks as its charge runs down, and covers less for teammates. */
export const guard = (u: Unit) => u.ward > 0 ? 0.8 : 0.6 + 0.4 * u.stam;
/** Lilith's Venom shot is an arrow like any other, so waiting for the string is no spell: she draws, runs and aims as always. */
export const nocks = (u: Unit, s: Slot) => u.cls === 'elf' && s === 'e';
export const muzzle = (u: Unit) => u.z + SIZE[u.cls] * (u.slide > 0 ? 32 : u.low ? 42 : 57);
/** Held block, run like a shield in Ultimate: it soaks up `hp` points of damage, one for one, and then breaks. Holding it also leaks slowly (`leak` seconds from full to empty). It recharges only while lowered (`refill` seconds from empty).
 *  Breaking means `stun` seconds helpless, taking `hurt` times the damage, and starting again from the `back` share of the charge. `stam` on a unit is the share left, 0 to 1.
 *  It is a full circle that turns bullets and covers teammates within `cover` of a swing's path. `weak` is the half-angle of the weak spot in the back, which only counts for melee aimed at the blocker. */
export const BLOCK = { hp: 300, /** Share of the soaked damage that heals the holder. */ heal: 1, leak: 50 / 0.15 / 60, /** It is up at once, stays up at least 3 frames, and takes 11 to lower, in which its owner can move and jump but neither strike, shoot, cast nor raise it: Ultimate's timings. */ min: 3 / 60, drop: 11 / 60, /** Counted from letting go, how long until it can be raised again, so that nobody gets perfect blocks by tapping. A perfect one resets it, held on or not (`clean`), nor has a match without cooldowns. */ rearm: 1, refill: 50 / 0.08 / 60, back: 0.75, stun: 3, hurt: 1.5, pop: rise(62), /** Half the gap at the back, through which everything lands: blows, bullets and abilities, on the holder and on friends inside alike. The picture of the block has the same gap. */ weak: 50 * Math.PI / 180, cover: 44, brake: 4500 };
/** Raised blocks have weight and momentum, the owner's design. A significant blow stopped by one (a charged one, an air attack, any of `from` damage or more, Hengroen) drives both apart: with `base`, plus `per` for each point of damage, plus `swift` of the speed they met at, `air` times that when either is off the ground, `top` at most. The attacker takes all of it; whoever blocks is heavy and takes only `heavy` of it, and falls faster while the block is up: `sink` times the pull once on the way down, as fast as a fast fall. On the ground the blocker then slides on the block (`glide`) for as long as it is held, slowed by `drag`, until below `stop`. It bounces off walls with `wall` of its speed. A block that runs into an enemy at `bump` or more throws them ahead of it with `give` of that speed, and two blocks bounce off each other. None of that does damage. A perfect block and the Round Table do not budge, and a broken one stops nothing. The numbers are ours. */
export const CLASH = { /** These two go with `HARM`, so that less damage does not make for weaker barriers. */ from: 65 * HARM, base: 240, per: 1.04 / HARM, swift: 0.1, air: 1.5, top: 760, heavy: 0.62, sink: 1.7, lift: rise(18), drag: 420, stop: 45, /** The attacker's feet leave the ground, this high. */ hop: rise(9), /** A guard counter carries its owner up to this far after someone they were driven apart from. */ chase: 230, wall: 0.7, touch: 110, bump: 200, give: 1.6, keep: 0.5 };
/** The Orc's ultimate: for `time` seconds a held block holds `hp` and reaches `r` around him. Bullets from outside stop at its edge. It ends if it breaks. */
export const GREAT = { time: 8, hp: 600, r: 165, /** How far it reaches below its holder's feet, and above them. */ down: 100, up: 200 };
/** How much a full charge holds right now. */
export const room = (u: Unit) => u.ultT > 0 ? GREAT.hp : BLOCK.hp;
/** Radius of the great barrier while it is up, or 0. */
export const great = (u: Unit) => u.ultT > 0 && u.block > 0 && u.ward <= 0 ? GREAT.r * guard(u) : 0;
/** How near a teammate has to stand to be inside this fighter's raised block, which then takes all their damage for them. */
export const shelter = (u: Unit) => u.block > 0 && u.ward <= 0 ? great(u) || BLOCK.cover * guard(u) + 10 : 0;
/** A dash with the block held goes to a teammate's side: within `turn` of its way (radians) and `far` off, it bends toward the nearest by up to `bend` radians a second and stops as soon as they stand well inside the block (`deep` within its edge). Dashing any other way, or with the block down, is as ever. */
export const ESCORT = { far: 260, turn: 0.7, bend: 12, deep: 12, level: 70 };
/** Perfect block, by the rules of Super Smash Bros. Ultimate (https://www.ssbwiki.com/Perfect_shield) on letting go, and by those of the games before it on raising it too, as the owner asked: a hit in the first 5 frames (`window`) of either is perfect. Lowering takes `BLOCK.drop`, 11 frames, and in the first 5 of those it still stands: a hit then costs nothing, frees the hands at once, and stops time for a moment, 11 frames for whoever did it (`hold`) and 14 for whoever struck by hand (`stagger`; nobody who shot). Nothing hurts them during that and for `time` after it. A hit soaked in the ordinary way less than `rest` before letting go spoils it, so nobody gets one by luck out of a flurry. The small shield of a climb keeps the older rule: a hit within `early` of the climb starting is perfect and lasts `climb`. */
export const PERFECT = { window: 5 / 60, hold: 11 / 60, stagger: 14 / 60, time: 0.1, rest: 8 / 60, early: 0.12, climb: 0.8, /** When Arthur calls the Round Table during one it lasts through the whole cast, and this much longer, so that he can raise the great shield without a gap. */ table: 0.5, /** Bots do not let go on time: this share of the blocks they raise just before a hit is perfect. */ bots: 0.2 };
/** Would a hit right now meet a perfect block? */
const ready = (u: Unit) => u.rest <= 0 && u.searBy < 0 && (u.bot ? u.pOn && u.pT <= PERFECT.early : u.drop > BLOCK.drop - PERFECT.window + 0.001 || (u.pOn && u.pT <= PERFECT.window + 0.001));
/** Momentum: builds while running, fills at once on a dash, and lengthens the next dash. `start`, `stop` and `spill` are how quickly feet on the ground take up speed, lose it, and shed what is over a run (`carry` of it with momentum). The owner first had all of it lowered, and then asked for Deadlock's: feet still answer quickly, but speed above a run is kept: it wears off slowly on the ground while people keep running, hardly at all in the air, and not at all from a landing to the next jump. */
export const FLOW = { build: 1.7, fade: 1.8, speed: 0.2, dash: 470, dashFlow: 110, dashCd: 4, start: 1650, stop: 1900, spill: 1900, carry: 620 };
/** Air dash: any dash pressed higher than the wavedash's window. It is the ground dash in the air: the same speed, distance and cooldown, held level for `time` seconds, then back to running speed. The `free` class's costs no cooldown and works during one, once until they land, climb or wall jump. */
/** An air dash. The `free` class's has its own short cooldown, `cd`, apart from the ground dash. */
export const AIRDASH = { /** What is left of its speed afterwards, in running speeds. */ keep: 1.2, time: 0.2, cd: 1, free: 'elf' as Cls };
/** Seconds since the end of the last dash on the ground, from its cooldown. */
const dashed = (u: Unit) => u.cd.dash > 0 ? FLOW.dashCd - u.cd.dash - 0.2 : 9;
/** Every ability that goes off, ultimates included, gives its user back this much health and block charge. */
export const RESTORE = { hp: 12, block: 24 };
export const MEND = 200;
/** Pray breaks a jar of ointment over whoever it mends, and what runs out over the ground from there mends every other friend close by, once and at once: as far as `r`, on about the same level (`high`), and with no lifting of anything bad. Cuts to healing count for it. */
export const SPILL = { r: 140, heal: 70, high: 80 };
/** How far away Dark Night can strike. */
export const NIGHT = 850;
/** Seconds for which someone struck by Dark Night cannot raise a block. It outlasts the hold, and goes on when damage ends the hold early. Pray lifts it. */
export const FORSAKEN = 1;
const GCD = 0.7;
/** Helping with a kill counts for this many seconds: hurting or hexing the victim, or mending the killer. */
export const ASSIST = 8;

export interface Unit {
  /** The Green Knight, and what he is doing (`green.ts`). Nobody else has this. */ foe: Foe | null; id: number; /** The side they are on: 0 or 1, or in a free for all a side of their own, with the same number as their `id`. */ team: number; cls: Cls;  bot: boolean; /** An empty slot: nobody plays it, and it never spawns. */ out: boolean; name: string; x: number; y: number; vx: number; vy: number; aim: number;
  z: number; vz: number; air: boolean; jumps: number; squat: number; /** How long jump has been held. */ held: number; /** Above 0 while a press beside an edge waits to see whether it is held, and climbs. */ grab: number; land: number; /** Seconds left of the quick start of a full hop. */ spring: number; /** Seconds left of being launched by a heavy. */ blown: number; /** Seconds a press of jump in the air still waits for the landing. */ again: number; /** Off the ground by a short hop. */ hop: boolean; /** Driven back on a raised block, and sliding on it once on the ground (`CLASH`). */ glide: boolean; fast: boolean; climb: { z1: number; t: number; x0: number; y0: number; z0: number; x1: number; y1: number; /** The blow over the edge: 1 when it is on its way, 2 when it has landed. */ cut: number } | null; ward: number; wardHp: number; /** Seconds left of a perfect block. */ perf: number; /** Above 0 when a hit now would not be a perfect block. */ rest: number; /** Seconds left of lowering the block. */ drop: number; /** Seconds until it can be raised again (`BLOCK.rearm`). */ rearm: number; /** The block now up, or just let go, was perfect: that resets the wait, however long it is held on. */ clean: boolean; /** Seconds left standing still in time, after a perfect block. */ ice: number; skim: number; wave: number; /** Skidding along a wall. */ ride: number; /** Seconds left to wavedash after a wall jump. */ off: number; /** Has used up the wall's wavedash. */ rode: boolean; after: number; dashNext: boolean; kicked: number; tilt: number; broken: number; /** The Green Knight on his knees. */ knees: number;  
  hp: number; ult: number; calm: number; alive: boolean; respawn: number; safe: number;
  cd: Record<'q' | 'e' | 'r' | 'dash' | 'air' | 'block', number>; gcd: number;
  cast: { slot: Slot; t: number; dur: number; tx: number; ty: number } | null;
  melee: { kind: 'light' | 'heavy'; phase: 'wind' | 'strike' | 'rec'; t: number; hit: number[]; tgt?: number; dir?: number; v?: number; len?: number; /** How far a heavy is charged, 0 to 1. */ power?: number; /** When in the strike the cut of Arthur's charged blow began: he runs until then (`BROAD.rush`). */ cut?: number; /** An air attack (`AERIAL`). */ sky?: boolean; /** One of Arthur's blows by direction (`WAYS`), and its side. */ way?: Way; side?: number; /** The Human's whirl, which starts on the ground. It is stepped like an air attack, so `sky` is set too. */ top?: boolean; /** Arthur's, with Excalibur's light on the blade (`LIT`). */ lit?: boolean; /** An air attack that ended on the ground. */ landed?: boolean; /** One of a run of quick blows and not the first of it, so its tip lands no wind (`spree`). */ worn?: boolean; /** Neither a quick nor a charged one (`Art`). */ art?: Art } | null; hold: number; /** Seconds left to answer a blocked blow with a guard counter. */ riposte: number; /** How long Arthur has been crouching, up to 1. */ fool: number; /** How long Arthur's quick blows on the ground still count as one run, whether they land or not: only the first of a run can land sword and wind together. */ spree: number; /** Which side Arthur holds Excalibur at for a charged blow without its light, 0 his right and 1 his left: the other one each time. */ flank: number; /** Which quick strike of a chain this is (0 to 2), how long the chain stays open, and a press waiting its turn. */ jab: number; /** Which of the four forms of his chain Arthur's last quick blow was (`CHAIN` in `src/school.ts`): they go on in turn from one chain to the next, so that his sides always alternate, and the wind lies as the blade went. */ form: number; jabT: number; want: number; /** Melee was pressed during a swing and is still held. */ pend: boolean;
  /** Arthur is on his way to Excalibur, or pulling it out: how long is left. */ claim: number; /** How long Excalibur's light stays on his sword. */ blade: number;
  block: number; pOn: boolean; pT: number; stam: number; flow: number; low: boolean; slide: number; stun: number; root: number; slow: number; hex: number; /** Seconds left of the Elf's ultimate. */ volley: number; /** Asleep, until hurt by anything but poison. */ sleep: number; stealth: number; trip: number; ultT: number; /** Seconds left of the Moonwheel, and a bit for everyone it has met. */ spin: number; spun: number; rush: number; rushDir: number; dashT: number; airT: number;
  /** Thrown by a Charge: seconds left of flying out of control. */ flung: number;
    
  venom: number; venomBy: number; /** In the Green Knight's fight: how far a friend has got with picking them up, 0 to 1. */ lift: number; /** On fire, and by whose doing. */ burn: number; burnBy: number; /** Tongues of Fire: how long the flame over them lasts, and how many hits it still sets alight. */ flame: number; flames: number; /** Whose Final Dawn is burning on their block, or -1. */ searBy: number; /** Seconds of bleeding left, the share of full health the whole wound costs, and whose it is. */ bleed: number; bleedN: number; bleedBy: number; /** Bleeding from Arthur's air attack, which cuts healing. */ deep: boolean; drN: number; drT: number; ammo: number; reload: number; fireCd: number; /** For the scores: health given back to friends and to oneself by abilities, and damage the raised block took. */ healed: number; barred: number; /** Damage done to the other side this match. */ dealt: number; /** Points this one brought their side from the Grail. */ grail: number; k: number; d: number; prev: Input;
}
export interface Shot { x: number; y: number; z: number; sl: number; vx: number; vy: number; left: number; dmg: number; team: number; by: number; kind: 'gun' | /** Thrown by a cut of Arthur's (`CUTS`). */ 'slash' | 'rime' | 'venom' | 'star' | /** A blade of light off Excalibur; `alt` marks the great one. */ 'wave'; hit: number[]; /** Also the last bolt of Starfall, which breaks blocks, and a slash thrown with Excalibur's light. */ alt?: boolean; /** Which cut threw it. */ cut?: number }
export interface Field { kind: /** The ring of Final Dawn: `r` is how far it has come, `a` how fast it sinks or drops (0 to 1), `hit` a bit for everyone it has already met. */ 'dawn' | /** The stone Excalibur stands in. */ 'slab' | /** The Lady's pool. `hit` has a bit for everyone she has already taken, and `CLOSED` once her hand has closed the first time. */ 'lake'; /** Which way a slab is turned. */ a?: number; x: number; y: number; z: number; r: number; t: number; team: number; by: number; arm: number; hit?: number }
/** Where the wisp is and is heading; the place it means to visit, for `t` more seconds; and the side gaining more from it, which cannot change again for `calm` seconds. */
export interface Wisp { x: number; y: number; vx: number; vy: number; gx: number; gy: number; t: number; think: number; dir: number; owner: number; calm: number }
/** Behind a raised block one neither walks, steers nor turns: it goes on facing the way it was raised. Not so under the Round Table, where Arthur moves and turns as if it were not there. Both are the owner's rules. */
export const planted = (u: Unit) => u.pOn && u.ultT <= 0;
/** What strikes a raised block. The painted glass answers each in its own voice (`PANE` in `foley.ts`). */
export type Struck = 'sword' | 'wind' | 'arrow' | 'light' | 'bow' | 'kick' | 'staff' | 'wings' | 'hoof' | 'water' | 'stone';
/** What someone strikes with in melee. */ const strikesWith = (u: Unit): Struck => u.cls === 'orc' ? 'sword' : u.cls === 'elf' ? u.melee && !u.melee.sky && !u.climb ? 'sword' : 'kick' : u.melee && soars(u) ? 'wings' : 'staff';
export type Ev = { /** A raised block, `id`'s, is driven back by a blow, or runs into a wall, a body or another block. `nx` and `ny` point away from what it met, and `v` is how fast. */ type: 'clash'; id: number; what: 'blow' | 'wall' | 'body' | 'block'; x: number; y: number; nx: number; ny: number; v: number } | { /** Tongues of Fire: the flame in her hand splits, and goes to these. */ type: 'tongues'; id: number; to: number[] } | { /** Someone catches fire. */ type: 'burn'; id: number; by: number } | { /** One blow of a critical hit lands on `id`. */ type: 'crit'; id: number; by: number; n: number; last: boolean } | { /** Something the Green Knight does (`green.ts`). */ type: 'foe'; id: number; what: string; x?: number; y?: number } | { /** Poise took a push. */ type: 'poise'; id: number } | { /** Final Dawn catches on someone's block. */ type: 'sear'; id: number } | { type: 'sweep'; id: number } | { /** Arthur's run ends in the cut of his charged blow. */ type: 'slash'; id: number } | { /** Excalibur is drawn. */ type: 'excalibur'; id: number; x: number; y: number } | { type: 'claim'; id: number } | { /** Her hand closes. */ type: 'lake'; id: number; x: number; y: number; z: number; n: number } | { /** The Human's wings open. */ type: 'seraph'; id: number; x: number; y: number; z: number } | { /** Thrown into a wall, or to the ground, by a Charge. `nx` and `ny` point away from the wall, both 0 for the ground. */ type: 'crash'; id: number; nx: number; ny: number } | { /** A slab comes up, or has been knocked down. */ type: 'slab'; id: number; x: number; y: number; up: boolean } | { type: 'shot'; id: number; x: number; y: number; aim: number; cut?: number } | { type: 'dmg'; id: number; by: number; n: number; x: number; y: number; melee: boolean; gun: boolean; head: boolean; /** An ability did it, the Elf's poison included, but not the bleeding from a sword. */ skill?: boolean; /** Fire, poison or bleeding, a little at a time: it pushes nobody. */ tick?: true; /** What it really took, if that was less: the last of someone's health. */ took?: number; /** In the practice yard: it would have killed them. */ fell?: true; /** Where a shot went in, from the middle of their feet. */ at?: [number, number, number] } | { type: 'heal'; id: number; n: number; /** From the Human's Pray or Final Dawn. */ holy?: boolean; /** Pray: the jar breaks over them. */ jar?: boolean; /** What ran out of the jar reached them. */ spill?: boolean; /** It lifted something bad as well. */ clean?: boolean; /** From her Lance of light. */ beam?: boolean; /** Whoever healed them. */ by?: number } | { /** The Lance of light: where it starts, which way it goes and how far along the ground. `back` is one that a perfect block of `id`'s sent on. */ type: 'beam'; id: number; back?: boolean; x: number; y: number; z: number; dx: number; dy: number; sl: number; len: number; /** Whom it went through, nearest first, how far along, and whether as a friend. */ through: { id: number; at: number; friend: boolean; /** What it did for a friend: 0 nothing, 1 healed, 2 made whole. */ well?: number }[] } | { type: 'absorb'; id: number; n: number } | { type: 'kill'; id: number; by: number; head: boolean; /** Final Dawn did it, which is seen (`undone.ts`). */ dawn?: boolean; /** Teammates who helped. */ with: number[] } | { type: 'swing'; id: number; heavy: boolean; sky: boolean; art?: Art } | { type: 'smash'; id: number; power: number } | { type: 'blocked'; id: number; by: number; /** A full charge that wore the shield down. */ crush: boolean; saved: number; x: number; y: number; /** What struck it, and how hard. */ what: Struck; n: number } | { type: 'deflect'; id: number; x: number; y: number; what: Struck; n: number } | { type: 'broken'; id: number } | { /** Open to a critical hit from now on. */ type: 'open'; id: number } | { type: 'perfect'; id: number } | { type: 'jump'; id: number; again: boolean } | { type: 'airdash'; id: number } | { type: 'star'; id: number; /** Which bolt of the volley, from 0. */ n: number } | { type: 'land'; id: number; v: number } | { type: 'wave'; id: number } | { type: 'mantle'; id: number } | { /** Melee over the edge of a stone. */ type: 'vault'; id: number; x: number; y: number; z: number } | { type: 'wardbroke'; id: number } | { type: 'kick'; id: number; nx: number; ny: number } | { type: 'ride'; id: number; nx: number; ny: number } | { type: 'slide'; id: number } | { type: 'cc'; id: number; kind: string } | { type: 'cast'; id: number; slot: Slot } | { type: 'wisp'; team: number } | { type: 'deny'; id: number; why: string } | { type: 'spawn'; id: number } | { type: 'over' };

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
export const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** First distance along a ray that meets a stone or the edge of the arena, or `max`. `z` is the height it starts from and `sl` how much it climbs per unit. A big `rim` looks past the outer bank. */
export function ray(x: number, y: number, dx: number, dy: number, max: number, pad = 0, z = 0, sl = 0, rim = RIM): number {
  const ex = x - W / 2, ey = y - H / 2, b = ex * dx + ey * dy, c = ex * ex + ey * ey - (rim - pad) ** 2; let best = c >= 0 ? (b >= 0 ? 0 : max) : Math.min(max, -b + Math.sqrt(b * b - c));
  for (let k = 0; k < STONES.length; k++) {
    const s = STONES[k]!, h = ground.half[k]!, ox = x - s.x, oy = y - s.y, along = -(ox * dx + oy * dy), far = h.far + pad * 1.5; if (Math.abs(ox * dy - oy * dx) > far || along < -far || along - far > best) continue;
    let a = 0, e = best; const slab = (o: number, d: number, lo: number, hi: number) => { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) a = Infinity; return; } const t1 = (lo - o) / d, t2 = (hi - o) / d; a = Math.max(a, Math.min(t1, t2)); e = Math.min(e, Math.max(t1, t2)); }, w = s.w / 2 + pad, d = s.d / 2 + pad;
    slab(ox * h.c + oy * h.n, dx * h.c + dy * h.n, -w, w); slab(oy * h.c - ox * h.n, dy * h.c - dx * h.n, -d, d); slab(z, sl, s.lo ? s.lo - pad : -1e6, s.lo ? s.top + pad : s.top); if (a <= e) best = a;
  }
  return best;
}
/** Steepest aim, as rise over run: a hair short of straight up or down, so a shot always has a heading. */
export const STEEP = 50;
/** Where along a ray (as `ray` takes it) it first touches a fighter, or -1. Works at any angle, straight down included. */
export function strikes(x: number, y: number, z: number, dx: number, dy: number, sl: number, max: number, o: Unit, size = 0): number {
  return through(x, y, z, dx, dy, sl, max, o, R + broadth(o) + size, o.z - 6 - size, o.z + tall(o) + 6 + size);
}
/** Gun hits to the head do `times` the damage. The head is an upright drum `r` wide from this share of a class's height up, which matches how they are drawn. */
/** Where Arthur's slashes leave from: over his sword arm, close to the line from the camera through the crosshair, so that they fly at what it rests on instead of coming in from the side. The camera moves in beside a wall and when looking down, and so does this. */
export const hilt = (u: Unit, aim: number, slope: number) => { const p = Math.atan(slope), k = Math.min(1, Math.max(0, (Math.abs(p) - 0.5) / 0.6)), e = k * k * (3 - 2 * k), c = Math.cos(aim), n = Math.sin(aim), clear = Math.max(0, ray(u.x, u.y, -n, c, 54, 0, u.z + 50) - 14), side = 34 * Math.min(1, clear / 40) * (1 - (p < 0 ? 1 : 0.35) * e); return { x: u.x - n * side, y: u.y + c * side, z: muzzle(u) + SIZE[u.cls] * (u.slide > 0 || u.low ? 17 : 31) }; };
export const HEAD = { times: 1.5, r: 15, from: { orc: 0.905, elf: 0.87, human: 0.9 } };
/** Whether that same ray goes through a fighter's head. */
export const heads = (x: number, y: number, z: number, dx: number, dy: number, sl: number, max: number, o: Unit) => !o.foe?.off && through(x, y, z, dx, dy, sl, max, o, HEAD.r * (o.foe ? 1.2 : SIZE[o.cls]), o.z + tall(o) * (o.foe ? 0.82 : HEAD.from[o.cls]), o.z + tall(o) + 6) >= 0;
function through(x: number, y: number, z: number, dx: number, dy: number, sl: number, max: number, o: Unit, r: number, lo: number, hi: number): number {
  const along = (o.x - x) * dx + (o.y - y) * dy, off = (o.x - x) * dy - (o.y - y) * dx, half = r * r - off * off; if (half <= 0) return -1;
  let a = Math.max(0, along - Math.sqrt(half)), b = Math.min(max, along + Math.sqrt(half));
  if (Math.abs(sl) < 1e-6) { if (z <= lo || z >= hi) return -1; } else { const p = (lo - z) / sl, q = (hi - z) / sl; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } return a <= b ? a : -1;
}
/** True when `from` stands in the weak spot behind a blocking unit. */
/** Whether something coming from this place meets the gap at the back of a block. The small shield of a climb has none. */
export const weakSide = (o: Unit, from: { x: number; y: number }) => o.ward <= 0 && !great(o) && Math.abs(turn(o.aim, Math.atan2(from.y - o.y, from.x - o.x))) > Math.PI - BLOCK.weak;
export function sees(a: { x: number; y: number; z?: number }, b: { x: number; y: number; z?: number }) { const d = dist(a, b), z = (a.z ?? 0) + 52; return d < 1 || ray(a.x, a.y, (b.x - a.x) / d, (b.y - a.y) / d, d, 0, z, ((b.z ?? 0) + 44 - z) / d) >= d - 0.01; }
/** Close enough in height for a swing or a charge to connect. */
/** How near a lunge brings two bodies. */
const level2 = (a: Unit, b: Unit) => Math.abs(a.z - b.z) < 62;
const inside = (s: Stone, x: number, y: number, m = 0) => { const c = Math.cos(s.a), n = Math.sin(s.a), ox = x - s.x, oy = y - s.y; return Math.abs(ox) < 200 && Math.abs(oy) < 200 && Math.abs(ox * c + oy * n) < s.w / 2 + m && Math.abs(oy * c - ox * n) < s.d / 2 + m; };
/** Height of what is underfoot, given how high you are now. Reaching the lip of a ledge is enough to step onto it. */
export function floorAt(x: number, y: number, z: number) { let f = 0; for (const s of STONES) if (!s.capped && s.top > f && z >= s.top - LEDGE && inside(s, x, y, 10)) f = s.top; return f; }
/** The underside of a lintel, for anyone below it. */
/** Final Dawn is at the moment where a held key keeps it. */
export const brims = (f: Field) => f.kind === 'dawn' && Math.abs(f.arm - DAWN.hold) < DT / 2;
/** Final Dawn has formed in the air and is dropping to the ground. */
export const aloft = (f: Field) => f.kind === 'dawn' && f.arm > 0 && f.arm <= DAWN.drop.last && f.z - DAWN.high > floorAt(f.x, f.y, f.z - DAWN.high) + 0.5;
export function roofAt(x: number, y: number, z: number) { let r = Infinity; for (const s of STONES) if (s.lo > z && s.lo < r && inside(s, x, y, 10)) r = s.lo; return r; }



/** Places to come back in a free for all. */
export const RING = Array.from({ length: 10 }, (_, k) => { const a = (k + 0.5) * Math.PI / 5; return { x: W / 2 + Math.cos(a) * (RIM - 170), y: H / 2 + Math.sin(a) * (RIM - 170) }; });
/** The practice yard (`src/yard.ts`): where the player starts, and then those who stand there, by the order they are added. `mend`: seconds without a hit until anyone's health is whole again. */
export const YARD = { at: [{ x: W / 2, y: 1420 }, { x: W / 2, y: 1180 }, { x: 1480, y: 1180 }, { x: 1060, y: 880 }, { x: 1130, y: 1240 }], mend: 2.5, /** The last is a friend to heal: how much of their health they have, and how many seconds after the last healing they are back to that. */ hurt: 0.35, again: 4 };
export class Match {
  units: Unit[] = []; shots: Shot[] = []; fields: Field[] = []; wisp: Wisp = { x: W / 2, y: H / 2, vx: 0, vy: 0, gx: W / 2, gy: H / 2, t: 0, think: 0, dir: 0, owner: -1, calm: 0 }; score: number[] = [0, 0]; time = 0; over = false; events: Ev[] = []; seed: number; /** When each fighter was last hurt (or mended) by each other one, for assists. Only the host's copy matters, so it is not sent to guests. */ private harm: number[][] = []; private aid: number[][] = [];
  /** How fast the match runs, 1 as it was made. The page steps it that much slower or faster; the rules themselves never look at it. */ pace = 1;
  /** Everyone for themselves. Set it before anyone is added (`rules`). */ ffa = false; /** Abilities and dashes come back at once. Ultimates still have to be charged. */ quick = false;
  /** Points that win. The one who starts the match picks it. */ goal: number = LIMIT;
  /** The Green Knight's fight: how many people face him, or 0 for a match between two sides. Set it before anyone is added (`rules`). */ quest = 0;
  /** The practice yard: no Grail, no clock and no end. Set it before anyone is added (`rules`). Its switches can be turned at any time: `brim` keeps ultimates full, and with `spare` nobody dies, but is whole again instead. `quick` works in it too, for the other abilities alone. */ yard = false; brim = false; spare = false; /** The friend's health at the last step, and when it last rose. */ private eased = { hp: 0, t: 0 };
  /** Whether the Holy Grail is there to be followed. */ get chase() { return !this.quest && !this.yard; }
  private ground = lie('henge');
  constructor(seed = 1) { this.seed = seed; this.enter(); }
  /** Puts this match's own stones in place for everything that asks about stones (`ray`, `floorAt`, `sees`). Whoever asks from outside a step enters the match first. */
  enter() { ground = this.ground; STONES = ground.stones; FIXED = ground.fixed; }
  /** Its fight needs this map. */ private settle() { const map = this.quest ? 'chapel' : 'henge'; if (this.ground.map !== map) this.ground = lie(map); this.enter(); }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  /** The two choices about how a match is played. */
  rules(r: { ffa?: boolean; quick?: boolean; quest?: number; yard?: boolean }) { this.quest = r.quest ?? 0; this.yard = !!r.yard; this.settle(); this.ffa = !!r.ffa; this.quick = !!r.quick; this.score = Array(this.ffa ? TEAM_SIZE * 2 : 2).fill(0); return this; }
  /** The best score of all the sides but this one. */
  rival(team: number) { return Math.max(...this.score.filter((_, t) => t !== team)); }
  /** Where to come back in a free for all: of ten places round the ring, the one furthest from everybody else. */
  private corner(u: Unit) { let best = RING[0]!, far = -1; RING.forEach((_, k) => { const p = RING[(k * 3 + u.id) % RING.length]!, d = Math.min(9e3, ...this.units.filter(o => o !== u && o.alive && !o.out).map(o => dist(o, p))); if (d > far + 1) { far = d; best = p; } }); return best; }
  add(team: number, cls: Cls, name: string, bot: boolean): Unit {
    const u = { id: this.units.length, team, cls, bot, out: false, name, k: 0, d: 0, healed: 0, barred: 0, dealt: 0, grail: 0, ult: 0, foe: null } as Unit; if (this.quest && team === 1) u.foe = freshFoe(this.quest); this.units.push(u); this.spawn(u); return u;
  }
  /** The friend in the practice yard stays hurt: what heals them wears off a while after it stops. They do not mend by themselves either. */
  private ail(u: Unit) { const q = this.eased; u.calm = Math.min(u.calm, 5); if (u.hp > q.hp) q.t = this.time; else if (this.time - q.t > YARD.again) u.hp = def(u).hp * YARD.hurt; q.hp = u.hp; }
  /** Hand a fighter to someone else, starting fresh from their own side. */
  seat(u: Unit, cls: Cls, name: string, bot: boolean) { this.fresh(u); Object.assign(u, { cls, name, bot, out: false, ult: 0 }); this.next[u.id] = undefined; this.spawn(u); }
  /** A place changes hands: what one person did is not the next one's. A team keeps its points; in a free for all they are personal. */
  fresh(u: Unit) { u.k = u.d = u.healed = u.barred = u.dealt = u.grail = 0; if (this.ffa) this.score[u.team] = 0; for (const l of [this.harm, this.aid]) { l[u.id] = []; for (const by of l) if (by) delete by[u.id]; } }
  /** The class each fighter wants to come back as. Only the host's copy matters. */ private next: (Cls | undefined)[] = [];
  /** Change class: at once if they are waiting to come back or have only just done so, or else the next time they do. */
  change(u: Unit, cls: Cls) { this.next[u.id] = cls; /* In practice at once, and on the spot. */ if (this.yard && u.alive && u.cls !== cls) { this.enter(); const { x, y, z, aim } = u; this.spawn(u); Object.assign(u, { x, y, z: floorAt(x, y, z + 1), aim }); return; } if (u.alive && u.safe > 0 && u.cls !== cls && (!this.quest || this.time < LIFT.dress)) this.spawn(u); }
  /** Somebody joined or left the Green Knight's fight: he grows or shrinks to fit, and keeps the share of his health he had. */
  crowd(n: number, /** How many of them are bots. */ aid = 0) { const k = this.units.find(u => u.foe); if (!this.quest || !k) return; const was = def(k).hp; this.quest = k.foe!.men = Math.max(1, Math.min(TEAM_SIZE, n)); k.foe!.aid = Math.min(aid, this.quest - 1); k.hp *= def(k).hp / was; }
  /** In his fight nobody comes back by themselves: whoever falls lies there until a friend has stood beside them for a while, with their hands free. */
  helper(u: Unit) { return this.units.find(o => o !== u && o.team === u.team && o.alive && !o.out && dist(o, u) < LIFT.near && Math.abs(o.z - u.z) < 40 && idles(o) && this.free(o)); }
  private lies(u: Unit) {
    u.vx = u.vy = 0; u.air = false; const f = floorAt(u.x, u.y, u.z + 1); if (u.z > f) { u.vz = Math.min(0, u.vz) - GRAVITY * DT; u.z = Math.max(f, u.z + u.vz * DT); } else { u.z = f; u.vz = 0; }
    if (!this.helper(u)) { u.lift = Math.max(0, u.lift - DT * LIFT.fade); return; } u.lift += DT / Math.min(LIFT.most, LIFT.time + LIFT.more * (u.d - 1)); if (u.lift < 1) return;
    const { x, y, z, aim } = u; this.spawn(u); Object.assign(u, { x, y, z, aim, hp: def(u).hp * LIFT.hp, calm: 0, stun: LIFT.up, trip: LIFT.up });
  }
  /** Leave a slot empty until someone is seated in it. */
  vacate(u: Unit) { u.out = true; u.alive = false; u.bot = true; u.cast = u.melee = u.climb = null; }
  spawn(u: Unit) {
    const want = this.next[u.id]; if (want && want !== u.cls) { u.cls = want; u.ult = 0; }
    const c = def(u), i = this.units.filter(o => o.team === u.team).indexOf(u), x0 = 300 + i % 3 * 80; let x = u.team ? W - x0 : x0, y = 780 + (i / 3 | 0) * 95 - i % 3 * 40; if (this.ffa) ({ x, y } = this.corner(u)); if (this.quest) { x = W / 2 + (u.foe ? 0 : (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 64); y = H / 2 + (u.foe ? -60 : 470); if (u.foe) u.foe = freshFoe(this.quest, u.foe.aid); } const post = this.yard ? YARD.at[u.id] : undefined; if (post) ({ x, y } = post); // team 1 lines up as the reflection of team 0
    Object.assign(u, { x, y, vx: 0, vy: 0, aim: u.foe ? Math.PI / 2 : Math.atan2(H / 2 - y, W / 2 - x), hp: c.hp, calm: 9, alive: true, respawn: 0, safe: u.foe ? 0 : SAFE, flung: 0, spin: 0, spun: 0, claim: 0, blade: 0, cd: { q: 0, e: 0, r: 0, dash: 0, air: 0, block: 0 }, gcd: 0, cast: null, melee: null, hold: 0, spree: 0, flank: 1, jab: 0, form: 3, jabT: 0, want: 0, pend: false, block: 0, pOn: false, pT: 9, stam: 1, z: 0, vz: 0, air: false, jumps: 1, squat: 0, held: 0, grab: 0, land: 0, spring: 0, blown: 0, again: 0, hop: false, glide: false, fast: false, climb: null, ward: 0, wardHp: 0, perf: 0, rest: 0, drop: 0, rearm: 0, clean: false, ice: 0, riposte: 0, fool: 0, skim: 0, wave: 0, ride: 0, off: 0, rode: false, after: 0, dashNext: false, kicked: -1, tilt: 0, broken: 0, knees: 0, flow: 0, low: false, slide: 0, stun: 0, root: 0, slow: 0, hex: 0, volley: 0, sleep: 0, stealth: 0, trip: 0, ultT: 0, rush: 0, rushDir: 0, dashT: 0, airT: 0, venom: 0, venomBy: -1, lift: 0, burn: 0, burnBy: -1, flame: 0, flames: 0, searBy: -1, bleed: 0, bleedN: 0, bleedBy: -1, deep: false, drN: 0, drT: 0, ammo: c.gun.mag, reload: 0, fireCd: 0, prev: idle() } satisfies Partial<Unit>);
    if (post) { const to = YARD.at[u.id ? 0 : 1]!; u.safe = 0; u.aim = Math.atan2(to.y - y, to.x - x); if (u.id && !u.team) u.hp = this.eased.hp = c.hp * YARD.hurt; }
    // Somebody may have raised a standing stone on the spot: then they come back on top of it.
    for (const f of this.fields) if (f.kind === 'slab' && inside({ kind: 'sarsen', lo: 0, top: SLAB.top, capped: false, x: f.x, y: f.y, w: SLAB.w, d: SLAB.d, a: f.a ?? 0 }, x, y, 10)) u.z = Math.max(u.z, slabTop(f));
    this.events.push({ type: 'spawn', id: u.id });
  }

  step(inputs: Input[]) {
    if (this.over) return; this.settle(); this.stand(); this.time += DT;
    const order = Math.round(this.time / DT) % 2 ? this.units : [...this.units].reverse(); // take turns going first, so neither team gets an edge
    for (const u of order) { const raw = inputs[u.id] ?? u.prev, /* Either button swings Arthur's sword. */ i = raw.fire && CLASSES[u.cls].gun.cuts ? { ...raw, fire: false, melee: true } : raw; if (u.out) continue; if (u.foe) { this.foes(u); continue; } if (!u.alive) { u.respawn -= DT; if (this.quest) this.lies(u); else if (u.respawn <= 0) this.spawn(u); u.prev = { ...i }; continue; } const ice = u.ice > 0, old = u.prev; this.tick(u, i); if (this.quick) for (const k of ['q', 'e', 'r', 'dash', 'air'] as const) u.cd[k] = 0; u.prev = ice ? { ...old, melee: i.melee, light: i.light, q: i.q, e: i.e, r: i.r, c: i.c } : { ...i }; }
    this.stepShots(); this.stepFields();  if (this.yard) { for (const u of this.units) if (u.alive) { if (u.id && !u.team) this.ail(u); else if (u.calm > YARD.mend) u.hp = def(u).hp; } } else if (!this.quest) this.stepWisp(); else { const men = this.units.filter(u => !u.out && !u.foe); if (men.every(u => !u.alive && u.respawn < 1.9) && this.units.some(u => u.foe?.act !== 'death' && u.foe)) this.score[1] = this.goal; } /* Without cooldowns ultimates are always ready too. */ if (this.yard ? this.brim : this.quick) for (const u of this.units) if (!u.out) u.ult = 100;
    if (!this.yard && (this.score.some(n => n >= this.goal) || !this.quest && this.time >= clock(this.goal))) { this.over = true; this.events.push({ type: 'over' }); }
  }
  
  
  
  
  /** Put the raised slabs among the map's stones, at the height they have reached, so everything that knows about stones knows about them. */
  private stand() {
    const up = this.fields.filter(f => f.kind === 'slab'); if (!up.length && STONES.length === FIXED) return;
    STONES.splice(FIXED, STONES.length, ...up.map(f => ({ kind: 'sarsen' as const, x: f.x, y: f.y, w: SLAB.w, d: SLAB.d, a: f.a ?? 0, lo: 0, top: slabTop(f), capped: false }))); ground.half = halves(STONES);
  }
  
  
  /** Where a slab aimed at (tx, ty) would stand: there, or as near as there is room on the way back to Arthur. */
  private plot(u: Unit, tx: number, ty: number) {
    const far = Math.min(SLAB.range, Math.hypot(tx - u.x, ty - u.y)), b = far > 1 ? Math.atan2(ty - u.y, tx - u.x) : turn(0, u.aim), a = b + Math.PI / 2, c = Math.cos(a), n = Math.sin(a);
    for (let l = far; ; l = Math.max(0, l - 20)) { const x = u.x + Math.cos(b) * l, y = u.y + Math.sin(b) * l; if ([-1, -0.5, 0, 0.5, 1].every(k => { const px = x + c * k * SLAB.w / 2, py = y + n * k * SLAB.w / 2; return Math.hypot(px - W / 2, py - H / 2) < RIM - 30 && STONES.every(s => { const e = edgeOf(s, px, py); return Math.hypot(e.x - px, e.y - py) > SLAB.d / 2 + R * 2; }); })) return { x, y, a }; if (l <= 0) return null; }
  }
  private raise(u: Unit, at: { x: number; y: number; a: number }) {
    this.fields = this.fields.filter(f => f.kind !== 'slab' || f.by !== u.id); this.fields.push({ kind: 'slab', ...at, z: 0, r: SLAB.w / 2, t: SLAB.time, team: u.team, by: u.id, arm: 0 }); this.stand(); this.events.push({ type: 'slab', id: u.id, x: at.x, y: at.y, up: true });
    const s = STONES[STONES.length - 1]!; for (const o of this.units) { if (o === u || !o.alive || o.out || o.z >= 60 || o.climb) continue; const e = edgeOf(s, o.x, o.y), d = Math.hypot(o.x - e.x, o.y - e.y), over = inside(s, o.x, o.y, 10), foe = o.team !== u.team; if (!over && d > SLAB.near) continue;
      if (foe) { if (o.safe > 0 || this.stops(o, u, SLAB.dmg, 'stone')) continue; this.hurt(o, u.id, SLAB.dmg, false); if (!o.alive) continue; } if (over || o.block > 0) continue; // the stone carries those on top of it, and throws them once it is up
      const l = d || 1; if (foe && d > SLAB.close) { this.fell(o, SLAB.down); continue; } o.vx += (o.x - e.x) / l * SLAB.shove; o.vy += (o.y - e.y) / l * SLAB.shove; this.toss(o, SLAB.bump, foe); }
  }
  /** Off the ground, straight up. A cast goes on. */
  private toss(o: Unit, v: number, foe: boolean) { if (o.foe) return; o.vz = v; o.air = true; o.fast = false; if (foe) o.hold = 0; o.squat = o.slide = o.wave = 0; o.airT = o.ride = o.skim = 0; }
  
  
  
  /** Can this unit act at all right now? */
  free(u: Unit) { return u.flung <= 0 && !stuck(u); }

  /** The Green Knight's turn. Bleeding, poison and fire run on him as on people, but he bleeds as someone of their size would. */
  private foes(u: Unit) {
    if (u.burn > 0) { const was = Math.ceil(u.burn); u.burn = Math.max(0, u.burn - DT); if (u.alive && Math.ceil(u.burn) < was) this.hurt(u, u.burnBy, TONGUES.bite, false, true, false, false, false, true); }
    if (u.alive) for (const k of ['bleed', 'venom'] as const) if (u[k] > 0) { const was = Math.ceil(u[k]); u[k] = Math.max(0, u[k] - DT); if (Math.ceil(u[k]) < was) this.hurt(u, k === 'bleed' ? u.bleedBy : u.venomBy, k === 'bleed' ? FOE.share * u.bleedN / BLEED.time : VENOM.bite, false, true); }
    stepFoe(this, u);
  }
  private tick(u: Unit, i: Input) {
    // Time stands still for both sides of a perfect block. Presses made meanwhile are kept for the moment it goes on.
    if (u.ice > 0) { u.ice = Math.max(0, u.ice - DT); if (i.melee && !u.prev.melee) u.want = MELEE.early; if (u.perf > 0 && !u.melee) for (const s of ['q', 'e', 'r', 'c'] as const) if (i[s] && !u.prev[s]) { this.begin(u, s, i); break; } return; }
    const c = def(u), down = (v: number) => Math.max(0, v - DT);
    for (const k of ['q', 'e', 'r', 'dash', 'air', 'block'] as const) u.cd[k] = down(u.cd[k]);
    const was = u.ultT; for (const k of ['gcd', 'stun', 'root', 'slow', 'hex', 'sleep', 'stealth', 'trip', 'ultT', 'fireCd', 'dashT', 'airT', 'block', 'safe', 'broken', 'knees', 'land', 'skim', 'after', 'ward', 'off', 'perf', 'rest', 'drop', 'rearm', 'blade', 'again', 'riposte', 'flame'] as const) { const had = u[k]; u[k] = down(u[k]); if (k === 'perf' && had > 0 && calls(u)) u.perf = Math.max(u.perf, PERFECT.table); /* A wavedash that found no ground was a dash after all. */ if (k === 'skim' && had > 0 && !u.skim && u.air) u.cd.dash = FLOW.dashCd; }
    if (was > 0 && !u.ultT) u.stam = Math.min(1, u.stam * GREAT.hp / BLOCK.hp); // what is left carries over
    if ((u.drT = down(u.drT)) === 0) u.drN = 0;
    u.calm += DT; if (u.calm > 8) u.hp = Math.min(c.hp, u.hp + this.cure(u, 12) * DT);
    u.ult = Math.min(100, u.ult + 0.85 * DT);
    
    if (u.bleed > 0) { const was = Math.ceil(u.bleed); u.bleed = down(u.bleed); if (Math.ceil(u.bleed) < was) { this.hurt(u, u.bleedBy, Math.min(Infinity, def(u).hp) * u.bleedN / BLEED.time, false, true, false, false, false, true); if (!u.alive) return; } }
    if (u.burn > 0) { const was = Math.ceil(u.burn); u.burn = down(u.burn); if (Math.ceil(u.burn) < was) { this.hurt(u, u.burnBy, TONGUES.bite, false, true, false, false, false, true); if (!u.alive) return; } }
    if (u.venom > 0) { const was = Math.floor(u.venom); u.venom = down(u.venom); if (Math.floor(u.venom) < was) { this.hurt(u, u.venomBy, VENOM.bite, false, true); if (!u.alive) return; } }
    const free = this.free(u), edge = (k: keyof Input) => !!i[k] && !u.prev[k];
    if (free) u.tilt = Math.max(-STEEP, Math.min(STEEP, i.slope || 0)); if (free && !(planted(u) && u.perf <= 0) && !(u.drop > 0 && u.block > 0 && u.perf <= 0)) u.aim += turn(u.aim, i.aim) * (u.melee && u.melee.phase !== 'wind' ? 0.04 : u.cast ? 0.3 : 0.55);
    if (!free) { u.pOn = false; u.block = u.airT = u.perf = u.drop = 0; u.flow = 0; if (stuck(u)) u.cast = null; /* No hit or throw breaks an ability off, only being held helpless. */ u.hold = 0; if (u.melee) u.melee = null; }
    if (u.searBy >= 0 && !this.seared(u)) return;
    if (u.climb) { if (free) { this.climb(u, i.melee); return; } u.climb = null; u.ward = 0; }
    if (u.claim > 0) { if (free) { this.claim(u); return; } u.claim = 0; u.air = true; }
    
    if (great(u)) for (const o of this.units) if (o.team === u.team && o.alive && dist(o, u) < GREAT.r && o.z - u.z > -GREAT.down && o.z - u.z < GREAT.up - 20) { const n = Math.min(this.cure(o, TABLE.mend) * DT, def(o).hp - o.hp); o.hp += n; if (o !== u) { u.healed += n; o.stam = Math.min(1, o.stam + TABLE.block * DT); } }
    if (free) this.act(u, i, edge);
    this.leap(u, i, free, edge); this.move(u, i, free); this.fall(u);
    if (u.melee) this.stepMelee(u, i);
  }

  /** Everyone the charging Orc runs into is thrown ahead of him, a little to whichever side of him they were on. */
  private ram(u: Unit) {
    for (const o of this.units) { if (u.rush <= 0) return; if (o.team === u.team || !o.alive || o.safe > 0 || o.flung > 0 || o.trip > 0 || u.spun & 1 << o.id || dist(o, u) >= R + R + 14 + broadth(o) || !level2(o, u)) continue; u.spun |= 1 << o.id;
      if (this.stops(o, u, RAM.dmg, 'hoof')) { u.rush = 0; return; } this.hurt(o, u.id, RAM.dmg, false); if (!o.alive) continue; 
      /* A rider keeps his seat. */ if (o.rush > 0 || o.foe) continue; const a = u.rushDir + Math.max(-0.35, Math.min(0.35, turn(u.rushDir, Math.atan2(o.y - u.y, o.x - u.x)) * 0.35)), v = RAM.push; if (o.climb) { o.climb = null; o.ward = 0; o.air = true; } o.flung = RAM.time; o.vx = Math.cos(a) * v; o.vy = Math.sin(a) * v; if (o.air) o.vz = Math.min(o.vz, 60); o.squat = o.slide = o.wave = o.ride = o.airT = o.dashT = o.skim = o.rush = 0; o.fast = false; }
  }
  /** Thrown into something hard: down they go. */
  private crash(u: Unit, nx: number, ny: number) { u.flung = 0; u.vx = nx * 90; u.vy = ny * 90; this.events.push({ type: 'crash', id: u.id, nx, ny }); this.fell(u, RAM.down); }
  private act(u: Unit, i: Input, edge: (k: keyof Input) => boolean) {
    const c = def(u);
    u.fool = u.cls === 'orc' && u.low && u.slide <= 0 ? Math.min(1, u.fool + DT) : 0;
    /* Straight out of the block, or into someone open to a critical hit: these come before anything else the button does. */
    if ((edge('melee') || edge('light') || (u.want > 0 && !u.melee)) && !u.melee && !u.rush && !u.spin && u.volley <= 0 && u.squat <= 0) { if (u.riposte > 0) { u.aim = i.aim; if (u.pOn && u.perf <= 0) this.lower(u); u.pOn = false; u.block = u.drop = 0; u.cast = null; this.arts(u, 'counter'); } else if (!u.pOn && u.drop <= 0) { const o = this.helpless(u); if (o) { u.cast = null; this.arts(u, 'crit', o); } } }
    // Block: up for as long as the key is held and the charge lasts, on the ground or in the air.
    if (i.block && !u.pOn && /* Held during that cast, the key waits for the end of it. */ !(u.perf > 0 && calls(u)) && !u.melee && !u.rush && (u.drop <= 0 || u.clean) && u.rearm <= 0 && u.cd.block <= 0 && u.stam > 0.08) { u.pOn = true; u.clean = false; u.pT = u.drop = 0; /* Squarely where they look, since it stays so. */ u.aim = i.aim; if (u.bot && this.rnd() > PERFECT.bots) u.rest = PERFECT.early + 0.05; u.cast = null; u.hold = 0; }
    if (u.pOn) { u.pT += DT; if (u.perf <= 0) u.stam -= DT / BLOCK.leak * BLOCK.hp / room(u); if (u.stam <= 0) { this.shatter(u); return; } if (!i.block && u.pT > BLOCK.min - 0.001) this.lower(u); else { u.block = 0.05; u.stealth = 0; } }
    else u.stam = Math.min(1, u.stam + DT / BLOCK.refill * BLOCK.hp / room(u));
    if (u.drop > 0) u.block = ready(u) ? 0.05 : 0; if (u.perf > 0) u.block = 0.05;
    // In a jump, a dash only works right as the feet leave the ground (or just before landing), which makes it a wavedash. Higher up it is an air dash. Too early in the squat does nothing.
    const go = edge('dash') || (u.dashNext && u.air), up = u.air ? u.z - floorAt(u.x, u.y, u.z) : 0; if (u.air || !u.squat) u.dashNext = false;
    if (go && u.squat > 0) u.dashNext = u.dashNext || u.squat <= WAVE.early;
    else if (go && !u.rush) {
      const gift = u.cls === AIRDASH.free, wait = u.cd.dash > 0, high = u.air && (up >= WAVE.height || (gift && wait && u.vz <= 0)), low = u.air && !high, l = Math.hypot(i.mx, i.my), dx = l ? i.mx / l : Math.cos(u.aim), dy = l ? i.my / l : Math.sin(u.aim), able = u.root <= 0 && !u.melee;
      if (able && u.air && (high || u.off > 0) && this.wallWave(u, dx, dy)) u.cast = null; // needs no cooldown
      else if (gift && wait && u.air && !high && u.cd.air <= 0) u.dashNext = true; // too soon off the ground: hold on to the press until the feet are high enough
      else if (gift && high && u.cd.air > 0) this.deny(u, 'Air dash not ready');
      else if (wait && !low && !(gift && high)) this.deny(u, 'Dash not ready'); else if (u.root > 0) this.deny(u, 'Rooted');
      else if (able) {
        const v = FLOW.dash + FLOW.dashFlow * u.flow; u.vx = dx * v; u.vy = dy * v; u.flow = 1; if (gift && high) u.cd.air = AIRDASH.cd; else if (!low) u.cd.dash = FLOW.dashCd; u.cast = null; if (u.air) u.fast = false;
        if (high) { u.vz = 0; u.airT = AIRDASH.time; this.events.push({ type: 'airdash', id: u.id }); } else { u.dashT = 0.2; if (u.air) { u.vz = -Math.max(300, up / 0.06); u.skim = 0.2; } }
      }
    }
    // Melee: tap for light, hold for heavy. The light key strikes at once, and again for as long as it is held.
    u.spree = u.cls === 'orc' && u.melee?.kind === 'light' && !u.melee.sky ? MELEE.keep : Math.max(0, u.spree - DT); u.jabT = Math.max(0, u.jabT - DT); u.want = Math.max(0, u.want - DT); if (edge('light') || (u.melee?.kind === 'light' && !(u.melee.sky && winds(u)) && !i.melee && u.prev.melee) || /* let go in the very moment a blow ended */ (u.pend && !u.melee && !i.melee)) u.want = MELEE.early; u.pend = i.melee && (u.pend || (!!u.melee && edge('melee')));
    // A press during the squat of a jump waits for the feet to leave the ground.
    const off = u.squat > 0 || /* both keys at once */ (!u.air && edge('jump') && edge('melee')); if (off && edge('melee')) u.want = MELEE.early;
    if (u.spin > 0) this.wheel(u);
    if (!off && !u.melee && !u.spin && !u.pOn && u.drop <= 0 && !u.rush && u.volley <= 0) {
      if (((u.want > 0 || i.light) && !u.hold) || (winds(u) && u.air && i.melee && (u.hold ? u.cls === 'human' : u.pend || edge('melee')))) { u.cast = null; u.pend = false; this.swing(u, 'light', i); }
      else if (i.melee && (u.hold > 0 || u.pend || edge('melee'))) { u.pend = false; u.hold += DT; u.cast = null; if (u.hold >= MELEE.hold) this.swing(u, 'heavy', i); }
      else if (u.hold > 0) this.swing(u, 'light', i);
    }
    if (u.volley > 0) { const left = (v: number) => Math.ceil(v / STAR.gap - 0.01), was = left(u.volley); if (u.pOn) u.volley = 0; else { u.volley = Math.max(0, u.volley - DT); if (left(u.volley) < was) { this.shoot(u, 'star', 0, STAR.speed, STAR.range, STAR.dmg, 0, /* the last one */ was === 1); this.events.push({ type: 'star', id: u.id, n: STAR.n - was }); } } }
    const busy = !!u.melee || u.pOn || u.drop > 0 || u.rush > 0 || u.hold > 0 || u.volley > 0 || u.spin > 0;
    if (!busy) for (const s of ['q', 'e', 'r', 'c'] as const) if (edge(s)) { this.begin(u, s, i); break; }
    if (u.cast) { u.cast.t += DT;  u.cast.tx = i.tx; u.cast.ty = i.ty; if (u.cast.t >= u.cast.dur) { const k = u.cast; u.cast = null; this.resolve(u, k.slot, k.tx, k.ty); } }
    // Gun
    if (u.reload > 0) { u.reload -= DT; if (u.reload <= 0) { u.reload = 0; u.ammo = c.gun.mag; } }
    else if (!c.gun.endless && ((edge('reload') && u.ammo < c.gun.mag) || u.ammo <= 0)) u.reload = c.gun.reload;
    if (i.fire && !busy && !u.cast && !u.melee && u.reload <= 0 && u.fireCd <= 0 && u.ammo > 0) {
      const g = c.gun; /* As in Deadlock, what is shot in a slide costs nothing. */ if (!g.endless && u.slide <= 0) u.ammo--; u.fireCd = g.cd; u.stealth = 0; u.safe = 0;
      if (g.beam) this.lance(u, g.dmg, g.beam.heal, g.range, g.beam.size); else /* An arrow strays a little to every side. */ this.shoot(u, 'gun', (this.rnd() + this.rnd() - 1) * g.spread * bloom(u), g.speed * (0.96 + this.rnd() * 0.08), g.range, g.dmg, (this.rnd() + this.rnd() - 1) * g.spread * 0.6);
      if (u.cls === 'elf') this.recoil(u); else { u.vx -= Math.cos(u.aim) * 30; u.vy -= Math.sin(u.aim) * 30; }
      this.events.push({ type: 'shot', id: u.id, x: u.x + Math.cos(u.aim) * 34, y: u.y + Math.sin(u.aim) * 34, aim: u.aim });
    }
  }
  /** What the held shield soaks up comes back as health. */
  /** What `n` of healing comes to: less with a deep wound or poison. */
  private cure(u: Unit, n: number) { return n * (u.deep && u.bleed > 0 ? BLEED.heal : u.venom > 0 ? VENOM.heal : 1); }
  private mend(u: Unit, n: number) { const h = Math.max(0, Math.min(this.cure(u, n), def(u).hp - u.hp)); u.hp += h; if (h >= 0.5) this.events.push({ type: 'absorb', id: u.id, n: Math.round(h) }); }
  /** The shield takes this much damage in place of whoever is behind it. `extra` only wears the shield down: it heals nobody, and a perfect block ignores it. Returns false if that was the end of it. */
  private soak(u: Unit, n: number, extra = 0) { u.barred += Math.max(0, Math.min(n, u.ward > 0 ? u.wardHp : u.stam * room(u))); if (u.ward <= 0) { if (u.perf <= 0 && ready(u)) { u.perf = PERFECT.time; u.ice = PERFECT.hold; u.drop = u.rearm = 0; u.clean = true; this.events.push({ type: 'perfect', id: u.id }); } this.mend(u, Math.min(n, u.stam * room(u)) * BLOCK.heal); if (u.perf > 0) return true; u.rest = Math.max(u.rest, PERFECT.rest); u.stam -= (n + extra) / room(u); return u.stam > 0; } if (u.climb && u.climb.t <= PERFECT.early && u.perf <= 0) { u.perf = PERFECT.climb; this.events.push({ type: 'perfect', id: u.id }); } this.mend(u, Math.min(n, u.wardHp) * BLOCK.heal); if (u.perf > 0) return true; u.wardHp -= n + extra; if (u.wardHp > 0) return true; u.ward = u.block = 0; this.events.push({ type: 'wardbroke', id: u.id }); return false; }
  private lower(u: Unit) { u.pOn = false; u.pT = 0; if (u.perf > 0) return; u.drop = BLOCK.drop; u.rearm = this.quick || u.clean ? 0 : BLOCK.rearm; /* Spoiled once, it stays so to the end of this one. */ if (u.rest > 0 || u.bot) u.rest = BLOCK.drop; u.block = ready(u) ? 0.05 : 0; }
  /** Whoever strikes a perfect block by hand is held still longer than the one who made it. */
  private stagger(by: Unit, o: Unit, was: number) { if (was <= 0 && o.perf > 0 && o.ice > 0) { by.ice = PERFECT.stagger; if (by.foe) jolt(this, by, 46); } }
  /** The shield is gone: thrown up, helpless, and easier to hurt until it wears off. */
  /** Someone is open to a critical hit from now on, for this long. */
  private expose(u: Unit, how: typeof OPENS[number], secs: number) { u[how] = Math.max(u[how], secs); this.events.push({ type: 'open', id: u.id }); }
  /** Knocked down: a stun spent on the ground. Whoever is held for longer than that already stays as they are. */
  private fell(u: Unit, secs: number) { const was = Math.max(u.stun, crittable(u)); this.cc(u, 'stun', secs, 'Knocked down'); if (u.stun > was) u.trip = u.stun; }
  private shatter(u: Unit) { this.lower(u); u.drop = u.block = 0; u.ultT = 0; u.stam = BLOCK.back; this.expose(u, 'broken', BLOCK.stun); u.cast = null; u.melee = null; u.hold = 0; u.slide = 0; u.vx *= 0.2; u.vy *= 0.2; u.vz = BLOCK.pop; u.air = true; u.fast = false; this.events.push({ type: 'broken', id: u.id }); /* Whatever broke it, the light behind it gets in. */ if (u.searBy >= 0) this.reap(u); }

  private leap(u: Unit, i: Input, free: boolean, edge: (k: keyof Input) => boolean) {
    const can = free && !this.hovers(u) && u.root <= 0 && u.rush <= 0 && (!u.melee || (u.melee.kind === 'heavy' && u.melee.phase === 'wind')) && !lands(u), up = (v: number, again: boolean) => { u.vz = v; u.air = true; u.fast = u.hop = false; u.slide = u.airT = u.ride = u.spring = u.again = 0; this.events.push({ type: 'jump', id: u.id, again }); };
    if (u.rush > 0 && !u.air && free && edge('jump')) { up(RIDE.jump, false); return; }
    if (u.squat > 0) { u.squat = Math.max(0, u.squat - DT); if (!can) u.squat = 0; else if (!u.squat) { const v = Math.hypot(u.vx, u.vy); const top = def(u).speed * (1 + FLOW.speed) * DASHJUMP.top, k = v > top || (v > def(u).speed && dashed(u) < DASHJUMP.late + JUMP.squat) ? top / v : 1; u.vx *= k; u.vy *= k; const full = i.jump && (u.cls === 'human' || u.want <= 0); up(full ? BURST : rise(JUMP.short), false); if (full) u.spring = JUMP.quick; else u.hop = true; } return; }
    // Climbing wants the key held for a moment. Beside an edge in reach, the press waits that long to see which it is: let go sooner and it is a jump.
    u.held = i.jump ? Math.min(1, u.held + DT) : 0; const grabs = u.air && !u.melee, press = edge('jump'); let now = press || (u.again > 0 && !u.air);
    if (u.grab > 0 || press && can && grabs) { const over = u.grab > 0 ? MANTLE.over : 0; u.grab = 0; if (can && grabs) { if (i.jump && u.held >= MANTLE.hold && this.mantle(u, i)) { u.slide = 0; return; } if (i.jump && this.mantle(u, i, 0.3, over)) { u.grab = MANTLE.hold; return; } now = true; } }
    if (now && can) { if (!u.air) u.squat = JUMP.squat;
      else if (!u.melee && this.kick(u, i)) u.slide = 0;
      else if (u.jumps > 0) { u.jumps--; const l = Math.hypot(i.mx, i.my); if (l > 0.1) { const v = Math.max((i.mx * u.vx + i.my * u.vy) / l, airSpeed(u)); u.vx = i.mx / l * v; u.vy = i.my / l * v; } else u.vx = u.vy = 0; u.blown = 0; up(rise(JUMP.again), true); }
      else if (press) u.again = JUMP.early; }
    // Up the wall, still holding into it and the jump held: climb on by itself.
    else if (can && u.held >= MANTLE.hold && !u.melee && u.air && (u.kicked >= 0 || u.jumps === 0) && u.ride <= 0 && !u.cast && u.hold <= 0 && this.mantle(u, i, -0.5)) u.slide = 0;
    // Only on the way down, as in Ultimate: a crouch held over the top counts from there.
    if (u.air && free && !u.fast && u.vz <= 0 && u.airT <= 0 && !this.hovers(u) && (edge('crouch') || i.crouch && u.vz > -GRAVITY * DT * 1.01)) { u.fast = true; u.vz = Math.min(u.vz, -JUMP.fast); }
    else if (u.air && free && u.airT > 0 && edge('crouch')) { u.airT = 0; u.fast = true; u.vz = -JUMP.fast; }
  }
  /** Start climbing if a wall top is near enough to grab. Holding away from the wall means a kick is wanted. */
  private mantle(u: Unit, i: Input, most = 0.3, /** Only see whether there is one, also for someone this far above it. */ look = -1) {
    const l = Math.hypot(i.mx, i.my) || 1;
    for (const w of STONES) { if (w.capped || u.z >= w.top + Math.max(0, look) || w.top - u.z > MANTLE.reach) continue; const e = edgeOf(w, u.x, u.y), ox = u.x - e.x, oy = u.y - e.y, d = Math.hypot(ox, oy); if (look > 0 && d < 0.001 && u.z >= w.top) return true; if (d < 0.001 || d > R + KICK.near || (i.mx * ox + i.my * oy) / l / d > most) continue; if (look >= 0) return true;
      const { x: x1, y: y1 } = edgeOf(w, u.x, u.y, MANTLE.in); u.climb = { t: 0, x0: u.x, y0: u.y, z0: u.z, z1: w.top, x1, y1, cut: 0 }; if (u.cls !== 'orc') { u.ward = MANTLE.time; u.wardHp = MANTLE.ward; u.block = 0.05; } u.cast = null; u.hold = 0; u.vx = u.vy = u.vz = 0; u.fast = false; u.skim = u.airT = u.ride = 0; this.events.push({ type: 'mantle', id: u.id }); return true; }
    return false;
  }
  /** Up first, then over the edge. */
  private climb(u: Unit, strike: boolean) {
    const c = u.climb!, ease = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); }; c.t += DT; for (const w of STONES.slice(FIXED)) if (inside(w, c.x1, c.y1, 5)) c.z1 = Math.max(c.z1, w.top); /* a stone still rising takes its climber along */ const q = c.t / climbTime(u), a = ease(q / 0.75), b = ease((q - 0.45) / 0.55); u.x = c.x0 + (c.x1 - c.x0) * b; u.y = c.y0 + (c.y1 - c.y0) * b; u.z = c.z0 + (c.z1 - c.z0) * a; u.vx = u.vy = u.vz = 0; u.block = u.ward > 0 || u.perf > 0 ? 0.05 : 0;
    if (strike && !c.cut) c.cut = 1; if (c.cut === 1 && q >= VAULT.at) { c.cut = 2; this.vault(u, c); }
    if (q >= 0.999) { if (c.cut) { u.melee = { kind: 'light', phase: 'rec', t: 0, hit: [] }; u.jab = 0; } u.climb = null; u.z = c.z1; u.air = false; u.jumps = 1; u.kicked = -1; u.rode = false; u.land = 0.12; u.ward = 0; u.block = u.perf > 0 ? 0.05 : 0; this.events.push({ type: 'land', id: u.id, v: 200 }); }
  }
  /** The nearest stone face within `reach` that is level with the body, and which way it faces. */
  private wall(u: Unit, reach: number, skip = -1) {
    let best: { id: number; d: number; nx: number; ny: number } | null = null; for (const [id, w] of STONES.entries()) { if (id === skip || u.z >= w.top - LEDGE || u.z + tall(u) < w.lo) continue; const e = edgeOf(w, u.x, u.y), ox = u.x - e.x, oy = u.y - e.y, d = Math.hypot(ox, oy); if (d > 0.001 && d < (best?.d ?? reach)) best = { id, d, nx: ox / d, ny: oy / d }; } return best;
  }
  /** Kick off a wall within reach, the way the keys point. Into the wall goes straight up it, and `leap` then climbs onto the top once it is close enough. */
  private kick(u: Unit, i: Input) {
    const w = this.wall(u, R + KICK.near, u.kicked); let id = w?.id ?? -1, nx = w?.nx ?? 0, ny = w?.ny ?? 0;
    { const ox = W / 2 - u.x, oy = H / 2 - u.y, r = Math.hypot(ox, oy), d = RIM - r; if (u.kicked !== EDGE && u.z < KICK.rim && d < (w?.d ?? R + KICK.near)) { id = EDGE; nx = ox / r; ny = oy / r; } }
    if (id < 0) return false; const l = Math.hypot(i.mx, i.my), dx = l > 0.1 ? i.mx / l : nx, dy = l > 0.1 ? i.my / l : ny, into = dx * nx + dy * ny;
    if (into < -KICK.into) { const t = (u.vy * nx - u.vx * ny) * 0.4; u.vx = -ny * t; u.vy = nx * t; }
    else { const v = Math.max(KICK.out, u.vx * dx + u.vy * dy, 0.85 * Math.hypot(u.vx, u.vy)), more = Math.max(0, KICK.clear - into * v); u.vx = dx * v + nx * more; u.vy = dy * v + ny * more; }
    u.vz = KICK.up; u.fast = u.rode = false; u.skim = u.airT = u.ride = 0; u.off = WALLWAVE.window; u.kicked = id; u.spring = u.blown = 0; u.hop = false; this.events.push({ type: 'kick', id: u.id, nx, ny }); return true;
  }
  /** Start a wavedash along a wall. False if there is no wall to skid on, or the keys point away from it. */
  private wallWave(u: Unit, dx: number, dy: number) {
    const w = u.rode ? null : this.wall(u, R + KICK.near + (u.off > 0 ? WALLWAVE.near : 0)); if (!w) return false; const into = dx * w.nx + dy * w.ny; if (into > (u.off > 0 ? 0.7 : -0.2)) return false;
    let s = dy * w.nx - dx * w.ny; if (Math.abs(s) < 0.25) s = (u.vy * w.nx - u.vx * w.ny) / 300 + Math.sin(u.aim) * w.nx - Math.cos(u.aim) * w.ny; const v = (FLOW.dash + FLOW.dashFlow * u.flow) * (s < 0 ? -1 : 1);
    u.vx = -w.ny * v; u.vy = w.nx * v; u.vz = Math.max(0, Math.min(WALLWAVE.rise, u.vz)); u.ride = 1; u.rode = true; u.fast = false; u.off = u.airT = u.skim = 0; u.flow = 1; this.events.push({ type: 'ride', id: u.id, nx: w.nx, ny: w.ny }); return true;
  }
  /** Skid along the wall, onto the next stone if it lines up, until it slows down or something else starts. It never bends round a corner: where the wall falls away, you fly straight on at the speed you had. */
  private skid(u: Unit, free: boolean, pace: number) {
    const w = free && !u.pOn && !u.fast && pace > WALLWAVE.to ? this.wall(u, R + KICK.near + WALLWAVE.near) : null, s = w ? u.vy * w.nx - u.vx * w.ny : 0;
    if (free && !u.pOn && !u.fast && pace > WALLWAVE.to && (!w || u.vx * w.nx + u.vy * w.ny > pace * 0.02)) { u.ride = 0; return; }
    if (!w || Math.abs(s) < pace * 0.8) { u.ride = 0; const top = def(u).speed * (1 + FLOW.speed); if (pace > top) { u.vx *= top / pace; u.vy *= top / pace; } return; }
    const v = (pace - WALLWAVE.drag * DT) * Math.sign(s), pull = Math.max(0, Math.min(420, (w.d - R) / DT)); u.vx = -w.ny * v; u.vy = w.nx * v; u.x -= w.nx * pull * DT; u.y -= w.ny * pull * DT; u.flow = 1;
  }
  /** Final Dawn cast in the air holds her up there, from the start of the cast until its light has plunged to the ground. A dash, or an air attack, lets go of it, and so does being thrown or held helpless. */
  private hovers(u: Unit) { return u.air && u.cls === 'human' && u.airT <= 0 && u.flung <= 0 && u.blown <= 0 && !u.melee && !u.climb && this.free(u) && (u.cast ? u.cast.slot === 'c' : this.fields.some(f => f.kind === 'dawn' && f.by === u.id && f.arm > 0 && f.z - DAWN.high > floorAt(f.x, f.y, f.z - DAWN.high) + 0.5 && u.z > f.z - DAWN.high - 30 && dist(u, f) < 50)); }
  private fall(u: Unit) {
    const f = floorAt(u.x, u.y, u.z); if (!u.air) { if (u.z > f + 12) { u.air = true; u.vz = 0; } else { u.z = f; return; } }
    const held = this.hovers(u); if (held) { /* She comes to rest softly. */ u.vz *= DAWN.hush; u.fast = false; }
    /* Whatever else moves them ends the quick start of a hop. */ if (u.spring > 0 && u.vz !== BURST) u.spring = 0;
    if (u.spring > 0) { u.spring -= DT; if (u.spring < DT / 2) { u.spring = 0; } }
    else { /* A full hop goes on from its quick start with just the speed for the rest of its height. */ if (u.vz === BURST) u.vz = rise(JUMP.full * (1 - JUMP.burst)); /* Whoever blocks is heavy. */ const heavy = planted(u) && u.vz <= 0, most = u.fast || heavy ? JUMP.fast : JUMP.fall, g = u.airT > 0 || held || hangs(u) ? 0 : (heavy ? CLASH.sink : 1) * GRAVITY * (u.ride > 0 ? WALLWAVE.gravity : 1) * DT; /* Hurled down faster than people fall, they slow to that. */ u.vz = u.vz < -most ? Math.max(-JUMP.drop, Math.min(-most, u.vz + g)) : Math.max(-most, u.vz - g); }
    const roof = roofAt(u.x, u.y, u.z) - tall(u); u.z += u.vz * DT; if (u.vz > 0 && u.z > roof) { u.z = Math.max(f, roof); u.vz = 0; } const g = floorAt(u.x, u.y, Math.max(u.z, u.z - u.vz * DT)); if (u.vz <= 0 && u.z <= g) { this.events.push({ type: 'land', id: u.id, v: -u.vz }); u.z = g; u.vz = u.spring = 0; u.air = u.fast = u.hop = false; u.jumps = 1; u.kicked = -1; u.rode = false; u.ride = 0; u.land = 0.12; if (u.flung > 0) this.crash(u, 0, 0); if (u.skim > 0 && this.free(u)) { u.skim = 0; u.wave = 1; u.dashT = u.drop = 0; this.events.push({ type: 'wave', id: u.id }); } }
  }
  /** The bow pushes back as an arrow leaves it. */
  private recoil(u: Unit) { u.vx -= Math.cos(u.aim) * 60; u.vy -= Math.sin(u.aim) * 60; }
  private deny(u: Unit, why: string) { if (!u.bot) this.events.push({ type: 'deny', id: u.id, why }); }
  /** Fire where the fighter aims, `side` radians off to one side and `up` radians above. Speed and range are along the shot, so they are the same at every angle. */
  private shoot(u: Unit, kind: Shot['kind'], side: number, speed: number, range: number, dmg: number, up = 0, alt = false) {
    const e = Math.atan(u.tilt), c = Math.cos(e), n = Math.sin(e), f = c - n * up, w = Math.tan(side), flat = Math.max(1 / STEEP, Math.hypot(f, w)), l = Math.hypot(flat, n + c * up), a = u.aim + Math.atan2(w, f), k = flat / l;
    // Start inside the body so a muzzle poking through a wall cannot shoot past it.
    this.shots.push({ x: u.x, y: u.y, z: muzzle(u), sl: (n + c * up) / flat, vx: Math.cos(a) * speed * k, vy: Math.sin(a) * speed * k, left: range * k, dmg, team: u.team, by: u.id, kind, hit: [], ...(alt ? { alt } : {}) });
  }

  /** The Human's Lance of light. It is all there at once, from her staff to the end of the map, and only the ground ends it sooner. A block takes it for whoever holds it, but it goes on to the next. */
  private lance(u: Unit, dmg: number, heal: number, range: number, size: number, /** Who has already turned this beam back, a bit for each, so that it does not go to and fro for ever. */ turned = 0) {
    this.shoot(u, 'gun', 0, 1000, range, dmg); const s = this.shots.pop()!, v = Math.hypot(s.vx, s.vy), dx = s.vx / v, dy = s.vy / v, ex = s.x - W / 2, ey = s.y - H / 2, b = ex * dx + ey * dy, rim = RIM + 60, end = Math.min(s.left, -b + Math.sqrt(Math.max(0, b * b - ex * ex - ey * ey + rim * rim)), s.sl < 0 ? -s.z / s.sl : Infinity);
    const through: { id: number; at: number; friend: boolean; well?: number }[] = [], beam: Extract<Ev, { type: 'beam' }> = { type: 'beam', id: u.id, x: s.x, y: s.y, z: s.z, dx, dy, sl: s.sl, len: end, through, ...(turned ? { back: true } : {}) }; this.events.push(beam);
    const met = this.units.filter(o => o !== u && o.alive && !o.out).map(o => ({ o, t: strikes(s.x, s.y, s.z, dx, dy, s.sl, end, o, size) })).filter(h => h.t >= 0).sort((a, b) => a.t - b.t);
    for (const { o, t } of met) {
      if (o.team === u.team) { const n = Math.min(this.cure(o, heal), def(o).hp - o.hp); through.push({ id: o.id, at: Math.round(t), friend: true, well: n < 0.5 ? 0 : o.hp + n > def(o).hp - 0.5 ? 2 : 1 }); if (n < 0.5) continue; o.hp += n; u.healed += n; (this.aid[o.id] ??= [])[u.id] = this.time; this.events.push({ type: 'heal', id: o.id, by: u.id, n: Math.round(n), beam: true }); }
      else if (o.safe > 0) continue; else { const p = o.block > 0 ? o : this.sheltered(o, u); if (this.stops(o, u, dmg, 'light', true)) { /* A perfect block sends it on from there, the way its owner looks, as their own. */ if (p && p.perf > 0 && !(turned & 1 << p.id)) { beam.len = t; p.aim = p.prev.aim; this.lance(p, dmg, heal, range, size, turned | 1 << p.id); break; } continue; } through.push({ id: o.id, at: Math.round(t), friend: false }); const head = heads(s.x, s.y, s.z, dx, dy, s.sl, t + R * 2, o); this.hurt(o, u.id, dmg * (head ? HEAD.times : 1), false, false, true, head); } }
    through.sort((a, b) => a.at - b.at);
  }

  private begin(u: Unit, s: Slot, i: Input) {
    const a = def(u).kit[s]; const stone = s === 'r' ? this.waiting(u) : null; if (stone) { this.reach(u); return; }
    if (u.cast || u.gcd > 0) return;
    if (s === 'c') { if (u.ult < 100) return this.deny(u, 'Ultimate not ready'); } else if (u.cd[s] > 0) return this.deny(u, `${a.name} not ready`);
    if (s === 'q' && u.cls === 'orc' && u.root > 0) return this.deny(u, 'Rooted');
    if (s === 'r' && u.cls === 'human' && !this.pick(u, i.tx, i.ty)) return this.deny(u, 'Aim at an enemy');
    if (s === 'r' && u.cls === 'orc' && !this.plot(u, i.tx, i.ty)) return this.deny(u, 'No room here');
    /* The poisoned arrow is the next one off her string: at once if it is drawn, or as soon as it is. */ const wait = nocks(u, s) ? u.fireCd : s === 'r' && u.cls === 'elf' && u.air ? WHEEL.quick : a.cast;
    u.gcd = GCD; if (wait) { u.cast = { slot: s, t: 0, dur: wait, tx: i.tx, ty: i.ty }; u.stealth = 0; } else this.resolve(u, s, i.tx, i.ty);
  }
  /** The stone Arthur has raised, once it is up and while he can still get to the sword. */
  waiting(u: Unit): Field | null { return u.cls !== 'orc' ? null : this.fields.find(f => f.kind === 'slab' && f.by === u.id && SLAB.time - f.t >= SLAB.rise && f.t > SLAB.sink + 0.1 && dist(f, u) <= CLAIM.range) ?? null; }
  private reach(u: Unit) { if (u.root > 0) return this.deny(u, 'Rooted'); if (roofAt(u.x, u.y, u.z) < 900) return this.deny(u, 'No room above you'); if (u.pOn) this.lower(u); Object.assign(u, { claim: CLAIM.fly + CLAIM.draw, cast: null, melee: null, hold: 0, rush: 0, squat: 0, held: 0, grab: 0, slide: 0, wave: 0, ride: 0, airT: 0, dashT: 0, safe: 0, stealth: 0, reload: 0, air: true, fast: false }); this.events.push({ type: 'claim', id: u.id }); }
  /** On his way to the sword, over whatever stands between, and pulling it out. */
  private crest(u: Unit, f: Field) { let high = SLAB.top + 30; const n = Math.ceil(dist(u, f) / 14) || 1; for (const w of STONES) for (let i = 0; i <= n; i++) { const x = u.x + (f.x - u.x) * i / n, y = u.y + (f.y - u.y) * i / n, e = edgeOf(w, x, y, -R); if (e.x === x && e.y === y) { high = Math.max(high, w.top + 6); break; } } return high; }
  private claim(u: Unit) {
    const f = this.fields.find(q => q.kind === 'slab' && q.by === u.id && q.t > DT); u.vx = u.vy = u.vz = 0; u.air = true; if (!f) { u.claim = 0; return; } f.t = Math.max(f.t, SLAB.sink + 0.1); u.claim = Math.max(0, u.claim - DT); const left = u.claim - CLAIM.draw;
    if (left > 0) { /* Up first, clear of every stone on the way, and only then across. */ const k = Math.min(1, DT / left), high = this.crest(u, f); if (u.z < high - 1) u.z = Math.min(high, u.z + Math.max(1400 * DT, (high - u.z) * 0.22)); if (u.z > high - 24) { u.x += (f.x - u.x) * k; u.y += (f.y - u.y) * k; } } else { u.x = f.x; u.y = f.y; u.z += (SLAB.top - u.z) * 0.35; }
    if (u.claim > 0) return; f.t = 0; this.fields = this.fields.filter(q => q !== f); this.stand(); Object.assign(u, { blade: CLAIM.time, vz: 240, jumps: 1, kicked: -1 }); this.events.push({ type: 'excalibur', id: u.id, x: f.x, y: f.y });
    for (const o of this.units) { if (o.team === u.team || !o.alive || o.out || o.safe > 0 || dist(o, f) > CLAIM.r + R || o.z > SLAB.top + 110 || this.stops(o, u, CLAIM.dmg, 'stone', false, f)) continue; this.hurt(o, u.id, CLAIM.dmg, false); if (!o.alive) continue; const a = Math.atan2(o.y - f.y, o.x - f.x); o.climb = null; o.ward = 0; o.vx += Math.cos(a) * CLAIM.push; o.vy += Math.sin(a) * CLAIM.push; this.toss(o, CLAIM.lift, true); }
    this.shoot(u, 'wave', 0, CLAIM.great.speed, CLAIM.great.range, CLAIM.great.dmg, 0, true);
  }
  /** The blade of wind this blow lets go as it ends (`WIND`). Whoever the sword has touched is already accounted for. */
  private gust(u: Unit, i: Input) {
    const m = u.melee!, n = windOf(u); if (n < 0) return; const p = m.power ?? 0, [look, slope] = !u.bot && i.gust ? i.gust : [u.aim, u.tilt], was = u.aim, tilt = u.tilt, aside = m.way === 's', /* A cut off to a side sends its wind the way the sword goes, from before him, and not at the crosshair: the owner found the two misaligned. */ aim = aside ? (m.sky ? look : m.dir!) + veer(m) : look;
    if (faithful(m)) { /* Out of himself, as Mary's is, and not from beside him like the wind: it is a pillar, and from there it seemed to come out of the middle of the screen. */ this.faith(u, u.x, u.y, aim, [...m.hit]); this.events.push({ type: 'shot', id: u.id, x: u.x + Math.cos(aim) * 34, y: u.y + Math.sin(aim) * 34, aim, cut: n }); return; }
    u.aim = aim; u.tilt = Math.max(-STEEP, Math.min(STEEP, slope)); this.shoot(u, 'slash', 0, WIND.speed, WIND.range * (1 + 0.4 * p) * (blowOf(u)?.far ?? 1), this.breeze(u), 0, !!m.lit || (!!m.art && u.blade > 0)); u.aim = was; u.tilt = tilt;
    const s = this.shots[this.shots.length - 1]!; s.cut = n; s.hit = [...m.hit]; /* Bots aim from the middle of the body, people through the crosshair. */ if (aside) Object.assign(s, { x: u.x, y: u.y, z: muzzle(u) + 14 * SIZE[u.cls] }); else if (!u.bot) Object.assign(s, hilt(u, aim, slope)); this.events.push({ type: 'shot', id: u.id, x: u.x + Math.cos(aim) * 34, y: u.y + Math.sin(aim) * 34, aim, cut: n });
  }
  /** Who the fire would go to now: every friend near her, or herself if there is none. */
  kin(u: Unit) { const near = this.units.filter(o => o !== u && o.team === u.team && o.alive && !o.out && dist(u, o) <= TONGUES.r); return near.length ? near : [u]; }
  private kindle(u: Unit) { const to = this.kin(u); for (const o of to) { o.flame = TONGUES.t; o.flames = o === u ? TONGUES.alone : TONGUES.hits; if (o !== u) (this.aid[o.id] ??= [])[u.id] = this.time; } this.events.push({ type: 'tongues', id: u.id, to: to.map(o => o.id) }); }
  /** Fire takes hold of someone, or burns longer. */
  private burn(o: Unit, by: number) { if (!o.alive || o.safe > 0) return; o.burn = Math.min(TONGUES.top, o.burn + TONGUES.add); o.burnBy = by; this.events.push({ type: 'burn', id: o.id, by }); }
  /** Double-edged Faith, which comes off Excalibur. */
  private faith(u: Unit, x: number, y: number, aim: number, hit: number[] = []) { this.shots.push({ x, y, z: muzzle(u), sl: 0, vx: Math.cos(aim) * FAITH.speed, vy: Math.sin(aim) * FAITH.speed, left: FAITH.range, dmg: FAITH.dmg * might(u), team: u.team, by: u.id, kind: 'rime', hit }); }
  /** What the wind of this blow does to somebody close. */
  private breeze(u: Unit) { const m = u.melee!; return might(u) * (m.kind === 'heavy' ? WIND.heavy + WIND.full * (m.power ?? 0) : (m.sky ? m.way !== 'n' || m.lit : u.jab === MELEE.chain - 1) ? WIND.last : WIND.dmg); }
  /** The sword has just struck `o`. If only its tip reaches them, all through the blow, the wind breaks on them as well. `long` is its whole reach, their body included. */
  private tip(u: Unit, o: Unit, long: number) {
    const m = u.melee; if (!m || m.worn || windOf(u) < 0 || !o.alive || o.safe > 0) return; const left = Math.max(0, (m.len ?? 0) - m.t), v = m.v ?? 0, a = (m.dir ?? u.aim) + veer(m), dx = m.v ? Math.cos(a) * v : u.vx, dy = m.v ? Math.sin(a) * v : u.vy;
    /* The nearest he comes to them on the way, so flying right through somebody is no tip. */ const x = o.x - u.x, y = o.y - u.y, q = Math.max(0, Math.min(left, (x * dx + y * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - dx * q, y - dy * q); if (d > long - WIND.tip) { if (faithful(m)) { this.hurt(o, u.id, FAITH.dmg * might(u), false, false, true, true); if (o.alive) this.cc(o, 'slow', FAITH.slow); } else this.hurt(o, u.id, this.breeze(u), false, false, true, true); }
  }
  /** Enemy closest to the cursor, in range and in sight. */
  private pick(u: Unit, x: number, y: number) { return this.units.filter(o => o.team !== u.team && o.alive && o.stealth <= 0 && dist(o, { x, y }) < 130 && dist(o, u) < NIGHT && sees(u, o)).sort((a, b) => dist(a, { x, y }) - dist(b, { x, y }))[0]; }

  private resolve(u: Unit, s: Slot, tx: number, ty: number) {
    const a = def(u).kit[s]; let hexed: Unit | undefined;
    if (u.cls === 'human' && s === 'r' && !(hexed = this.pick(u, tx, ty))) return this.deny(u, 'Target lost');
    const spot = u.cls === 'orc' && s === 'r' ? this.plot(u, tx, ty) : null; if (u.cls === 'orc' && s === 'r' && !spot) return this.deny(u, 'No room here');
    if (s === 'c') u.ult = 0; else u.cd[s] = a.cd; u.safe = 0; this.events.push({ type: 'cast', id: u.id, slot: s });  this.mend(u, RESTORE.hp); u.stam = Math.min(1, u.stam + RESTORE.block / room(u));
    if (u.cls === 'orc') {
      if (s === 'q') { u.rush = RIDE.time; u.rushDir = turn(0, u.aim); u.squat = u.spun = 0; } else if (s === 'e') this.well(u, tx, ty); else if (s === 'c') { u.ultT = GREAT.time; u.stam = 1; u.rearm = 0; } else this.raise(u, spot!);
    } else if (u.cls === 'elf') {
      if (s === 'q') { u.stealth = 4; u.venom = u.bleed = u.burn = 0; } else if (s === 'e') { const g = def(u).gun; this.shoot(u, 'venom', 0, g.speed, g.range, VENOM.dmg); u.fireCd = g.cd; u.stealth = 0; this.recoil(u); this.events.push({ type: 'shot', id: u.id, x: u.x + Math.cos(u.aim) * 34, y: u.y + Math.sin(u.aim) * 34, aim: u.aim }); }
      else if (s === 'r') { u.spin = WHEEL.time; u.spun = 0; if (u.air) { u.vz = Math.max(u.vz, WHEEL.lift); u.fast = false; } this.events.push({ type: 'sweep', id: u.id }); }
      else u.volley = STAR.n * STAR.gap;
    } else if (s === 'q') this.kindle(u);
    else if (s === 'e') this.anoint(u, this.mended(u, tx, ty));
    else if (s === 'r') { this.cc(hexed!, 'hex', 3); (this.harm[hexed!.id] ??= [])[u.id] = this.time; }
    else { const far = RIM + Math.hypot(u.x - W / 2, u.y - H / 2); this.fields.push({ kind: 'dawn', x: u.x, y: u.y, z: u.z + DAWN.high, r: DAWN.from, t: DAWN.form + far / DAWN.speed, team: u.team, by: u.id, arm: DAWN.form, a: 0, hit: 0 }); }
  }

  /** The Lady's pool opens where he aims, or as near to it as he can reach, on whatever ground is there. */
  private well(u: Unit, tx: number, ty: number) {
    const l = Math.hypot(tx - u.x, ty - u.y) || 1, k = Math.min(1, LAKE.range / l); let x = u.x + (tx - u.x) * k, y = u.y + (ty - u.y) * k; const e = Math.hypot(x - W / 2, y - H / 2), q = Math.min(1, (RIM - 20) / (e || 1)); x = W / 2 + (x - W / 2) * q; y = H / 2 + (y - H / 2) * q;
    let z = floorAt(x, y, u.z + 90); for (const s of STONES) if (!s.lo && s.top > z && inside(s, x, y)) z = s.top; this.fields.push({ kind: 'lake', x, y, z, r: LAKE.r, t: LAKE.time, team: u.team, by: u.id, arm: LAKE.wait, hit: 0 });
  }
  /** Her hand closes on everyone in or over the pool, and then on whoever comes into it, each of them once. */
  private grasp(f: Field) {
    const first = !f.hit; f.hit = (f.hit ?? 0) | CLOSED; const u = this.units[f.by]!; let n = 0, met = first; for (const o of this.units) { if (o.team === f.team || f.hit & 1 << o.id || !o.alive || o.out || o.safe > 0 || dist(o, f) > f.r + R * 0.6 + broadth(o) || o.z - f.z > LAKE.high || o.z - f.z < -40) continue; f.hit |= 1 << o.id; met = true; if (this.stops(o, u, LAKE.dmg, 'water', false, null)) continue; this.hurt(o, f.by, LAKE.dmg, false); if (!o.alive) continue; n++; const up = o.air || !!o.climb; o.climb = null; o.ward = 0; o.rush = 0; o.vx = (f.x - o.x) * LAKE.drag; o.vy = (f.y - o.y) * LAKE.drag; if (up) { o.air = true; this.slam(o, LAKE.down); } else this.cc(o, 'root', LAKE.root); }
    if (met) this.events.push({ type: 'lake', id: f.by, x: f.x, y: f.y, z: f.z, n });
  }
  /** Whom Pray would mend if she looked at that place: the friend nearest to it, or herself. The picture asks too, while she still casts, so that the jar hangs over the right one. */
  mended(u: Unit, tx: number, ty: number): Unit { const at = { x: tx, y: ty }; return this.units.filter(q => q.team === u.team && q.alive && q !== u && dist(q, at) < 130 && dist(q, u) < 620 && sees(u, q)).sort((p, q) => dist(p, at) - dist(q, at))[0] ?? u; }
  /** The jar breaks over `o`, and the spill reaches the friends beside them. */
  private anoint(u: Unit, o: Unit) {
    const thank = (q: Unit, h: number) => { q.hp += h; u.healed += h; if (q !== u) (this.aid[q.id] ??= [])[u.id] = this.time; };
    const clean = this.cleanse(o), h = Math.min(MEND, def(o).hp - o.hp); thank(o, h); this.events.push({ type: 'heal', id: o.id, by: u.id, n: Math.round(h), holy: true, jar: true, ...(clean ? { clean } : {}) });
    for (const q of this.units) { if (q === o || q.team !== u.team || !q.alive || q.out || dist(q, o) > SPILL.r || Math.abs(q.z - o.z) > SPILL.high) continue; const n = Math.min(this.cure(q, SPILL.heal), def(q).hp - q.hp); if (n < 0.5) continue; thank(q, n); this.events.push({ type: 'heal', id: q.id, by: u.id, n: Math.round(n), spill: true }); }
  }
  /** Lift everything bad that enemies have put on someone: knockdowns, stuns, roots, slows, sleep, Dark Night, bleeding and poison. Not the daze of their own broken block. */
  private cleanse(o: Unit) {
    const held = o.stun > 0 || o.trip > 0, bad = held || o.root > 0 || o.slow > 0 || o.hex > 0 || o.sleep > 0 || o.bleed > 0 || o.venom > 0 || o.burn > 0 || o.cd.block > 0; if (held) o.stun = o.trip = 0; o.root = o.slow = o.hex = o.sleep = o.bleed = o.bleedN = o.venom = o.burn = 0; o.deep = false; o.cd.block = 0; return bad;
  }
  
  

  
  /** The blow over the edge: it clears the top of the stone `u` is climbing. */
  private vault(u: Unit, c: { x1: number; y1: number; z1: number }) {
    const v = VAULTS[u.cls], bright = u.cls === 'orc' && u.blade > 0, far = v.r * (bright ? LIT.ring : 1); u.safe = 0; u.stealth = 0; if (u.cls === 'elf') u.cd.dash = u.cd.air = 0; this.events.push({ type: 'vault', id: u.id, x: c.x1, y: c.y1, z: c.z1 });
    for (const o of this.units) { if (o === u || !o.alive || o.out || o.safe > 0 || o.climb || Math.abs(o.z - c.z1) > VAULT.level || Math.hypot(o.x - c.x1, o.y - c.y1) > far + R) continue;
      if (o.team === u.team) { const n = Math.min(this.cure(o, v.heal), def(o).hp - o.hp); if (n >= 0.5) { o.hp += n; u.healed += n; (this.aid[o.id] ??= [])[u.id] = this.time; this.events.push({ type: 'heal', id: o.id, by: u.id, n: Math.round(n), beam: true }); } continue; }
      if (this.stops(o, u, v.dmg * might(u), strikesWith(u))) continue; this.hurt(o, u.id, v.dmg * might(u), true); if (!o.alive) continue; if (u.cls === 'orc') this.wound(o, u, BLEED.light);
      if (o.rush > 0) continue; const a = Math.atan2(o.y - u.y, o.x - u.x); o.flung = RAM.time; o.vx = Math.cos(a) * v.push; o.vy = Math.sin(a) * v.push; o.vz = bright ? LIT.lift : v.lift; o.air = true; o.fast = false; o.hold = 0; o.squat = o.slide = o.wave = o.ride = o.airT = o.dashT = o.skim = o.rush = 0; }
  }
  /** The Moonwheel meets everyone in reach of her legs, each once. */
  private wheel(u: Unit) {
    if (u.stun > 0 || crittable(u) > 0 || u.trip > 0 || u.climb || u.pOn) { u.spin = 0; return; } u.spin = Math.max(0, u.spin - DT); const leg = u.z + WHEEL.leg, lo = u.air ? leg - WHEEL.thick : u.z + WHEEL.low, hi = u.air ? leg + WHEEL.thick : u.z + WHEEL.high;
    for (const o of this.units) { if (o.team === u.team || !o.alive || o.safe > 0 || u.spun & 1 << o.id || dist(o, u) >= WHEEL.r + R + broadth(o) || o.z > hi || o.z + tall(o) < lo || !sees(u, o)) continue;
      u.spun |= 1 << o.id; if (this.stops(o, u, WHEEL.dmg, 'kick')) continue; const a = Math.atan2(o.y - u.y, o.x - u.x), near = !u.air || Math.abs(o.z + tall(o) * 0.9 - leg) < WHEEL.head; this.hurt(o, u.id, WHEEL.dmg, false); if (!o.alive) continue; if (near) this.cc(o, 'stun', WHEEL.stun); o.vx += Math.cos(a) * WHEEL.push; o.vy += Math.sin(a) * WHEEL.push; }
  }
  

  /** Crowd control wears off faster each time it lands within 12 seconds, so nobody is locked down forever. */
  cc(u: Unit, kind: 'stun' | 'root' | 'slow' | 'hex' | 'sleep', dur: number, label?: string) {
    if (u.foe) { jolt(this, u, { stun: 40, root: 18, slow: 0, hex: 34, sleep: 24 }[kind]); return; } if (u.safe > 0 || this.apart(u, -1)) return;
    if (kind !== 'slow') { const m = [1, 0.5, 0.25, 0][Math.min(3, u.drN)]!; u.drN++; u.drT = 12; dur *= m; if (!dur) { this.events.push({ type: 'cc', id: u.id, kind: 'Immune' }); return; } }
    u[kind] = Math.max(u[kind], dur); if (kind === 'stun' || kind === 'hex' || kind === 'sleep') { u.cast = null; u.volley = 0; u.melee = null; u.hold = 0; u.rush = 0; } if (kind === 'hex') u.cd.block = FORSAKEN; u.stealth = 0;
    this.events.push({ type: 'cc', id: u.id, kind: label ?? { stun: 'Stunned', root: 'Rooted', slow: 'Slowed', hex: 'Asleep', sleep: 'Asleep' }[kind] });
  }

  /** Abilities stop at a raised block, their holder's or that of a teammate they stand in: it soaks the damage, and the slow, root, knockdown or hex never lands. Only the Elf's poison goes through. `soft` is for storms, which hit over and over. */
  stops(o: Unit, by: Unit, n: number, what: Struck, soft = false, /** Where it comes from, or null if it has no direction, like fire underfoot. */ from: { x: number; y: number } | null = by, /** Taken off the charge on top, unless the block is perfect. */ extra = 0, /** Soaking it does not spoil a perfect block of the next hit: Starfall's bolts come too fast for that, and its last one has to be blocked perfectly. */ light = false) {
    const p = o.safe > 0 ? null : o.block > 0 ? from && weakSide(o, from) ? null : o : this.sheltered(o, from); if (!p) return false;
    const was = p.perf, rest = p.rest; /* Bots do not time it, and get their share by chance. */ if (extra && p.bot && this.rnd() < PERFECT.bots) { p.rest = 0; p.pT = 0; } this.soak(p, n, extra); if (light && p.perf <= 0) p.rest = rest; if (what === 'hoof' || what === 'kick' || what === 'sword' || what === 'staff') { this.stagger(by, p, was); if (p.stam > 0 && p.ward <= 0 && dist(p, by) < 130) p.riposte = RIPOSTE; }
    /* Hengroen is thrown back himself. Those who kick, throw light or clear a stone's edge are not. */ if (what === 'hoof') this.clash(p, by, n, by, true); else if ((what === 'kick' || what === 'sword' || what === 'staff' || what === 'wind') && !soft && from) this.clash(p, from, n, null); const a = Math.atan2(by.y - o.y, by.x - o.x), x = o.x + Math.cos(a) * 40, y = o.y + Math.sin(a) * 40;
    this.events.push(soft ? { type: 'deflect', id: p.id, x, y, what, n } : { type: 'blocked', id: p.id, by: p.id, crush: false, saved: p === o ? -1 : o.id, x, y, what, n }); return true;
  }
  /** Whatever kills at a blow does nothing under a raised Round Table, the owner's rule: from any side, however worn it is, to its holder and to every friend inside. Only the holder's own share (`n`) wears it, and never breaks it. Anything new that kills outright must ask here first. */
  private spared(o: Unit, from: { x: number; y: number }, n: number) {
    const p = this.units.find(p => p.team === o.team && p.alive && great(p) > 0 && (p === o || dist(p, o) < great(p) && o.z - p.z > -GREAT.down && o.z - p.z < GREAT.up - 20)); if (!p) return false;
    if (p === o) this.soak(p, Math.min(n, Math.max(0, (p.stam - 0.05) * room(p)))); const a = Math.atan2(from.y - o.y, from.x - o.x); this.events.push({ type: 'blocked', id: p.id, by: p.id, crush: false, saved: p === o ? -1 : o.id, x: o.x + Math.cos(a) * 40, y: o.y + Math.sin(a) * 40, what: 'light', n }); return true;
  }
  /** Final Dawn on a raised block burns it away. Setting off upwards gets one out of it, whether by a jump, a climb or a throw; the block breaking or coming down is death. False if they died. */
  private seared(u: Unit) {
    if (u.safe > 0 || u.climb || u.claim > 0 || (u.air && u.vz > 0)) { u.searBy = -1; return true; } /* The light waits for a jump that has begun. */ if (u.squat > 0 && u.block > 0) return true;
    if (u.block > 0) { if (u.perf <= 0) u.stam -= DAWN.burn * DT / room(u); if (u.stam > 0) { if (Math.floor(this.time * 10) !== Math.floor((this.time - DT) * 10)) this.events.push({ type: 'deflect', id: u.id, x: u.x + Math.cos(u.aim) * 40, y: u.y + Math.sin(u.aim) * 40, what: 'light', n: DAWN.burn / 10 }); return true; } this.shatter(u); return u.alive; }
    this.reap(u); return u.alive;
  }
  /** Death by Final Dawn, which does not pay for the next one. */
  private reap(o: Unit, s = this.units[o.searBy]!) { o.searBy = -1; const ult = s.ult; this.hurt(o, s.id, o.hp, false, false, false, false, false, true, true); const e = this.events.at(-1); if (e?.type === 'kill' && e.id === o.id) e.dawn = true; s.ult = ult; }
  /** Whether a block that is perfect right now stands between someone and what comes `from` there: their own, or that of a teammate they stand in. */
  private perfect(o: Unit, from: { x: number; y: number }) { const p = o.block > 0 ? weakSide(o, from) ? null : o : this.sheltered(o, from); return !!p && (p.perf > 0 || (p.ward > 0 ? !!p.climb && p.climb.t <= PERFECT.early : ready(p))); }
  /** Where the shot that is about to hurt someone goes in, for its mark. */ private entry: [number, number, number] | undefined;
  hurt(o: Unit, by: number, n: number, melee: boolean, tick = false, gun = false, head = false, poison = tick, pierce = poison, fatal = false) {
    if (!o.alive || o.safe > 0 || !tick && this.apart(o, by)) return; const s = this.units[by]!;
    if (o.broken > 0) n *= BLOCK.hurt; if (o.ultT > 0) n *= 0.65; if (fatal) n = o.hp; if (o.foe && !(n = wounds(this, o, n * FELLED * (melee ? STRUCK : 1), tick ? 'tick' : melee ? 'melee' : 'far', fatal))) return;
    // Inside a teammate's block, the block takes it. The Elf's poison goes past every block, straight to health.
    const mate = s.team !== o.team && !pierce ? this.sheltered(o, s) : null; if (mate) { this.soak(mate, n); this.events.push({ type: 'deflect', id: mate.id, x: o.x, y: o.y, what: strikesWith(s), n }); return; }
    o.calm = 0; o.stealth = 0; if (!poison) for (const k of SLEEPS) o[k] = 0; /* What it really took: a blow far too great for the last of someone's health counts for no more than that. */ const took = Math.min(o.hp, n); o.hp -= n;
    if (s.flame > 0 && !tick && s.team !== o.team) { if (!--s.flames) s.flame = 0; if (o.hp > 0) this.burn(o, by); }
    if (s.team !== o.team) { (this.harm[o.id] ??= [])[by] = this.time; s.ult = Math.min(100, s.ult + took * 0.045); s.dealt += took; }
    const fell = this.yard && this.spare && o.hp <= 0; if (fell) o.hp = def(o).hp;
    this.events.push({ type: 'dmg', id: o.id, by, ...(fell ? { fell } : {}), n: Math.max(1, Math.round(n)), x: o.x, y: o.y, melee: melee && !tick, gun, head, ...(!melee && !gun && !(tick && !poison) ? { skill: true } : {}), ...(gun && this.entry ? { at: this.entry } : {}), ...(tick ? { tick: true } : {}), ...(took < n ? { took } : {}) });
    if (o.hp <= 0 && o.foe) { /* He ends on his knees, the axe planted: old wood again. */ o.hp = 0; s.k++; deed(o, 'death'); this.events.push({ type: 'foe', id: o.id, what: 'death' }); return; }
    if (o.hp <= 0) { o.hp = 0; o.alive = false; o.climb = null; o.respawn = 4.5; o.d++; /* Killing a friend earns nothing, and gives the other side one point. Other kills score nothing: they only clear the way to the wisp. */ const own = s.team === o.team, side = o.team === 0 ? 1 : 0; if (!own) { s.k++; s.ult = Math.min(100, s.ult + 10); } if (own && !this.ffa && !this.quest) this.score[side]++; const late = (t?: number) => t !== undefined && this.time - t <= ASSIST; this.events.push({ type: 'kill', id: o.id, by, head, with: own ? [] : this.units.filter(q => q !== s && q.team === s.team && !q.out && (late(this.harm[o.id]?.[q.id]) || late(this.aid[s.id]?.[q.id]))).map(q => q.id) }); this.harm[o.id] = []; this.aid[o.id] = []; }
  }

  /** Someone near and before `u` who is open to one, for a critical hit. One at a time. */
  helpless(u: Unit): Unit | undefined { if (u.air || u.climb) return; let best: Unit | undefined; for (const o of this.units) if (o.team !== u.team && o.alive && crittable(o) > 0 && !o.air && o.safe <= 0 && Math.abs(o.z - u.z) < 20 && dist(o, u) < CRIT.from && Math.abs(turn(u.aim, Math.atan2(o.y - u.y, o.x - u.x))) < CRIT.aside && sees(u, o) && !this.held(o) && (!best || dist(o, u) < dist(best, u))) best = o; return best; }
  /** Whether someone is being struck by a critical hit. */
  /** Whether this blow or effect cannot reach someone because of a critical hit they are part of: only the two of them can hurt each other. */
  private apart(o: Unit, by: number) { const m = o.melee; return m?.art === 'crit' && m.phase !== 'rec' && by !== m.tgt || /* Friends may go on striking the Green Knight meanwhile. */ !o.foe && this.units.some(q => q.id !== by && q.alive && q.melee?.art === 'crit' && q.melee.phase !== 'rec' && q.melee.tgt === o.id); }
  held(o: Unit) { return this.units.some(q => q.alive && q.melee?.art === 'crit' && q.melee.phase !== 'rec' && q.melee.tgt === o.id); }
  /** Begin a special blow. */
  private arts(u: Unit, art: Art, o?: Unit) {
    u.safe = u.hold = u.want = u.reload = u.riposte = 0; u.pend = false; u.stealth = 0; if (art !== 'staff') u.jab = 0; u.jabT = 0; u.melee = { kind: art === 'staff' || art === 'under' ? 'light' : 'heavy', phase: 'wind', t: 0, hit: [], art };
    if (o) { u.melee.tgt = o.id; u.melee.dir = Math.atan2(o.y - u.y, o.x - u.x); for (const k of OPENS) if (o[k] > 0) o[k] = Math.max(o[k], ARTS[u.cls].crit!.wind + ARTS[u.cls].crit!.len + 0.2); o.vx = o.vy = 0; } else if (art !== 'rise') u.melee.tgt = this.foeAhead(u, art === 'counter' ? CLASH.chase : 90);
    this.events.push({ type: 'swing', id: u.id, heavy: u.melee.kind === 'heavy', sky: false, art });
  }
  private stepArt(u: Unit, i: Input) {
    const m = u.melee!, b = artOf(u)!, crit = m.art === 'crit', staff = m.art === 'staff', victim = crit ? this.units[m.tgt!]! : null; m.t += DT;
    if (m.phase === 'rec') { const more = staff && u.jab < MELEE.chain - 1; if (m.t >= (more && m.hit.length ? b.next! : b.rec)) { if (more) u.jabT = MELEE.keep; u.melee = null; } return; }
    if (victim) u.aim = m.dir!;
    if (m.phase === 'wind') {
      if (victim) { if (!victim.alive || crittable(victim) <= 0 || dist(victim, u) > b.reach + 40) { u.melee = null; return; } if (m.t < b.wind) return; m.phase = 'strike'; m.t = 0; m.len = b.len; return; }
      if (m.art !== 'rise') m.tgt = this.meant(u)?.id ?? m.tgt; if (m.t < b.wind) return; const o = m.art === 'rise' ? null : this.meant(u); m.phase = 'strike'; m.t = 0; m.len = b.len; m.dir = o ? Math.atan2(o.y - u.y, o.x - u.x) : u.aim;
      const far = o ? dist(o, u) : 0, go = m.art === 'counter' && far > b.reach ? Math.min(CLASH.chase, Math.max(b.go, far - b.reach * 0.75)) : b.go; m.v = u.root > 0 ? 0 : (o ? Math.max(0, Math.min(go, far - 60)) : b.go) / b.len; return;
    }
    if (victim) { b.beats!.forEach(([at, share], k) => { if (m.t < at - 0.001 && !(k === 0 && m.t <= DT * 1.5) || m.t - DT >= at - 0.001 && k > 0 || k === 0 && m.t > DT * 1.5 || !victim.alive || dist(victim, u) > b.reach) return; const last = k === b.beats!.length - 1;
        if (!m.hit.includes(victim.id)) m.hit.push(victim.id); this.events.push({ type: 'crit', id: victim.id, by: u.id, n: k, last }); if (victim.foe) victim.foe.run = true; this.hurt(victim, u.id, b.dmg * might(u) * share * (victim.foe ? FOE.crit : 1), true); if (last) { this.bless(u, b.heal);
          if (victim.foe) this.wound2(victim, u, true); else if (victim.alive) { /* The end of it, and of their helplessness. */ for (const k of OPENS) victim[k] = 0; victim.stun = victim.trip = CRIT.down; victim.vx = Math.cos(m.dir!) * b.push; victim.vy = Math.sin(m.dir!) * b.push; this.wound2(victim, u, true); } } });
      if (m.t >= b.len - 0.001) { m.phase = 'rec'; m.t = 0; } return; }
    if (m.art === 'rise') this.steer(u, i);
    const long = b.reach + (u.ultT > 0 ? 55 : 0) + R, wide = u.ultT > 0 ? Math.PI : b.arc, near = this.units.filter(o => { if (o.team === u.team || !o.alive || m.hit.includes(o.id)) return false; const d = dist(o, u); return d <= long + broadth(o) && inSwing(u, o) && Math.abs(turn(m.dir!, Math.atan2(o.y - u.y, o.x - u.x))) <= wide + Math.asin(Math.min(1, R / Math.max(1, d))) && sees(u, o); });
    const by = near.map(o => this.blocker(u, o)).find(p => p); if (by) { this.blocked(u, by, b.dmg, b.crush); return; }
    for (const o of near) {
      m.hit.push(o.id); const a = Math.atan2(o.y - u.y, o.x - u.x); if (m.art === 'counter' || m.art === 'rise') this.launch(o, a, b.push, b.lift ?? 8); else this.shove(o, a, b.push);
      this.hurt(o, u.id, b.dmg * might(u), true); this.wound2(o, u); this.tip(u, o, long); if (m.v && o.alive) m.len = Math.min(m.len!, m.t + Math.max(0, dist(o, u) - 58) / m.v);
    }
    if (near.length) this.bless(u, b.heal);
    if (m.t >= m.len! - 0.001) { this.gust(u, i); m.phase = 'rec'; m.t = 0; if (m.v) { m.v = 0; u.vx *= 0.35; u.vy *= 0.35; } }
  }
  /** Arthur's sword leaves people bleeding whatever the blow. */
  private wound2(o: Unit, u: Unit, deep = false) { if (u.cls === 'orc' && u.melee?.art !== 'counter') this.wound(o, u, u.melee?.kind === 'heavy' ? BLEED.heavy : BLEED.light, deep); }
  /** A blow of Mary's that lands heals her and whoever of hers is near. */
  private bless(u: Unit, n = 0) { if (n) for (const o of this.units) { if (o.team !== u.team || !o.alive || dist(o, u) > WHIRL.mend) continue; const h = Math.min(this.cure(o, n), def(o).hp - o.hp); if (h < 0.5) continue; o.hp += h; u.healed += h; if (o !== u) (this.aid[o.id] ??= [])[u.id] = this.time; this.events.push({ type: 'heal', id: o.id, by: u.id, n: Math.round(h) }); } }
  /** Pushed by a blow that is not a heavy one. Poise stands fast, and so does whoever a critical hit has hold of. */
  private shove(o: Unit, a: number, push: number) { if (o.foe || this.firm(o)) return; o.vx += Math.cos(a) * push; o.vy += Math.sin(a) * push; }
  private firm(o: Unit, power = 0) { if (this.held(o)) return true; if (!poised(o) || power >= 1) return false; this.events.push({ type: 'poise', id: o.id }); return true; }

  private swing(u: Unit, kind: 'light' | 'heavy', i: Input) { if (!u.air && stands(u)) { this.arts(u, kind === 'light' ? 'under' : 'rise'); return; } if (u.cls === 'human' && !u.air) { if (kind === 'light') { u.jab = u.jabT > 0 && u.jab < MELEE.chain - 1 ? u.jab + 1 : 0; this.arts(u, 'staff'); return; } /* Held, it is the healing whirl. */ kind = 'light'; } u.safe = 0; u.hold = u.want = 0; u.jab = kind === 'light' && u.jabT > 0 && u.jab < chainOf(u) - 1 ? u.jab + 1 : 0; u.jabT = 0; u.melee = { kind, phase: 'wind', t: 0, hit: [], ...(u.cls === 'orc' && u.blade > 0 ? { lit: true } : {}) }; if (kind === 'heavy' && u.cls === 'orc' && !u.melee.lit) u.flank = u.flank ? 0 : 1; if (kind === 'light' && (u.air || spins(u))) { u.melee.sky = true; if (!u.air) u.melee.top = true; u.jab = 0; if (u.air) { u.fast = false; u.airT = 0; } } else { u.melee.tgt = this.foeAhead(u, 90); if (kind === 'light') { u.form = u.cls === 'orc' && !u.melee.lit ? u.jab : (u.form + 1) % 4; if (u.spree > 0) u.melee.worn = true; } } if (kind === 'light' && u.cls === 'orc') { /* Whoever lets go of everything at once still meant the direction. */ const by = Math.hypot(i.mx, i.my) >= 0.3 ? i : u.prev, { way, side } = wayOf(by.mx, by.my, i.aim); if (way !== 'f') { u.melee.way = way; if (way === 's') u.melee.side = side; } } u.reload = 0; this.events.push({ type: 'swing', id: u.id, heavy: kind === 'heavy', sky: !!u.melee.sky }); }
  private stepMelee(u: Unit, i: Input) {
    if (u.melee!.art) { this.stepArt(u, i); return; }
    if (blowOf(u)) { this.stepWay(u, i); return; } if (u.melee!.sky) { this.stepSky(u, i); return; }
    const m = u.melee!, d = MELEE[m.kind], own = heft(u), wind = windUp(u), brisk = quick(u) ? TEMPO.next : MELEE.next; m.t += DT;
    if (m.phase === 'wind') m.tgt = m.kind === 'heavy' ? this.meant(u)?.id : this.meant(u)?.id ?? m.tgt; // a light stays on whoever it picked, unless they get away
    if (m.phase === 'wind' && m.t >= wind) { if (m.kind === 'heavy' && i.melee && ((m.power ?? 0) < 1 || m.t < wind + SMASH.wait)) { if ((m.power ?? 0) < 1) { m.t = wind; m.power = Math.min(1, (m.power ?? 0) + DT / SMASH.time); } } else this.lunge(u); }
    else if (m.phase === 'strike') { if (m.kind === 'heavy') this.steer(u, i); this.strike(u, i); }
    else if (m.phase === 'rec' && m.t >= (m.kind === 'light' && m.hit.length && u.jab < chainOf(u) - 1 ? own?.next ?? brisk : m.kind === 'heavy' && u.cls === 'orc' && !m.lit && m.hit.length ? SMASH.landed : recovery(u))) { if (m.kind === 'light' && (m.hit.length || (u.cls === 'orc' && !m.sky && u.jab < chainOf(u) - 1))) u.jabT = MELEE.keep; u.melee = null; }
  }
  /** One of Arthur's blows by direction. They lead into each other whether or not they land, since each is also his shot; one that lands leads on sooner. */
  private stepWay(u: Unit, i: Input) {
    const m = u.melee!, b = blowOf(u)!, step = !m.sky && m.way === 's', last = m.sky || u.jab >= MELEE.chain - 1; m.t += DT; if (m.sky && !u.air && this.touch(u, i, b.rec, LANDING[m.way!])) return;
    if (m.phase === 'rec') { if (m.t >= (!last && m.hit.length ? MELEE.next : b.rec)) { if (!last) u.jabT = MELEE.keep; u.melee = null; } return; }
    if (m.phase === 'wind') {
      if (!m.sky) m.tgt = this.meant(u)?.id ?? m.tgt; if (m.t < b.wind) return; const o = m.sky ? null : this.meant(u); m.phase = 'strike'; m.t = 0; m.len = b.len; m.dir = o ? Math.atan2(o.y - u.y, o.x - u.x) : u.aim; m.v = 0;
      if (step) { /* Along the diagonal, bent a little toward somebody near it. With them already in reach he steps in only a little, so he does not run past. */
        const way = u.aim + veer(m); let best = 1.1, near = Infinity; m.dir = u.aim; for (const q of this.units) { if (q.team === u.team || !q.alive || q.stealth > 0 || !inSwing(u, q) || !sees(u, q)) continue; const l = dist(q, u), off = turn(way, Math.atan2(q.y - u.y, q.x - u.x)); if (l > b.reach + b.go! * b.len + R || Math.abs(off) >= best) continue; best = Math.abs(off); near = l; m.dir = u.aim + Math.max(-0.45, Math.min(0.45, off)); }
        m.v = u.root > 0 ? 0 : Math.min(b.go!, Math.max(0.3 * b.go!, (near - 62) / b.len));
      } else if (u.root <= 0 && b.go) { const a = m.dir + veer(m), c = Math.cos(a), s = Math.sin(a), more = Math.max(0, b.go - u.vx * c - u.vy * s); u.vx += c * more; u.vy += s * more; }
    }
    const at = m.dir! + veer(m), long = b.reach + (m.lit ? LIT.reach : 0) + (u.ultT > 0 ? 55 : 0) + R, wide = u.ultT > 0 ? Math.PI : b.arc + (m.lit ? 0.3 : 0);
    const near = this.units.filter(o => { if (o.team === u.team || !o.alive || m.hit.includes(o.id)) return false; const d = dist(o, u); return d <= long + broadth(o) && inSwing(u, o) && Math.abs(turn(at, Math.atan2(o.y - u.y, o.x - u.x))) <= wide + Math.asin(Math.min(1, R / Math.max(1, d))) && sees(u, o); }), by = near.map(o => this.blocker(u, o)).find(p => p); if (by) { this.blocked(u, by, b.dmg); return; }
    for (const o of near) {
      m.hit.push(o.id); const a = Math.atan2(o.y - u.y, o.x - u.x); this.hurt(o, u.id, b.dmg * might(u) * (m.sky && u.hop ? SHORT : 1), true); this.wound(o, u, BLEED.light); this.tip(u, o, long); if (!o.alive || o.safe > 0 || o.rush > 0) continue;
      if (this.firm(o)) continue; o.vx += Math.cos(a) * b.push; o.vy += Math.sin(a) * b.push; if (b.lift && !o.climb) { o.vz = Math.max(o.vz, b.lift); o.air = true; o.fast = false; o.squat = o.slide = o.wave = o.ride = o.airT = 0; }
    }
    if (near.length && m.sky) { u.jumps = 1; u.kicked = -1; u.cd.dash = u.cd.air = 0; }
    if (m.t >= b.len - 0.001) { this.gust(u, i); m.phase = 'rec'; m.t = 0; if (step && m.v) { m.v = 0; u.vx *= 0.35; u.vy *= 0.35; } }
  }
  /** Coming down in the middle of an air attack: the blow ends there, what wind it had still goes, and `lag` is left of its recovery. After the blow, landing frees its owner at once. */
  private touch(u: Unit, i: Input, rec: number, lag: number) {
    const m = u.melee!; if (m.top || m.landed) return false; if (m.phase === 'rec') { u.melee = null; return true; }
    if (m.phase === 'strike' && m.way) this.gust(u, i); m.phase = 'rec'; m.t = rec - lag; m.v = 0; m.landed = true; u.stealth = 0; return true;
  }
  private stepSky(u: Unit, i: Input) {
    const m = u.melee!, a = m.top ? WHIRL : AERIAL[u.cls]; m.t += DT; const end = () => { m.phase = 'rec'; m.t = 0; m.v = 0; u.stealth = 0; };
    if (m.phase === 'rec') { if (m.t >= a.rec + (u.cls === 'orc' ? AERIAL.orc.slow * (m.power ?? 0) : 0)) u.melee = null; return; }
    if (m.phase === 'wind') {
      if (hangs(u)) { u.vz *= u.cls === 'human' ? 0.94 : 0.72; u.fast = false; } /* Gathering for it they hardly sink, or the time it takes would put them on the ground first. */ else if (!m.top && u.air && u.vz < 0) { u.vz *= 0.86; u.fast = false; } if (m.t < a.wind) return;
      if (((u.air && u.cls === 'orc') || m.top) && i.melee && ((m.power ?? 0) < 1 || (m.top && m.t < a.wind + SMASH.wait))) { if ((m.power ?? 0) < 1) { m.t = a.wind; m.power = Math.min(1, (m.power ?? 0) + DT / SMASH.time); } return; }
      m.phase = 'strike'; m.t = 0; m.dir = u.aim; m.v = 0; m.len = a.len; const pitch = Math.atan(u.tilt);
      if (u.cls === 'orc') { const g = AERIAL.orc, p = m.power ?? 0; m.v = u.root > 0 ? 0 : (g.speed + (g.rush - g.speed) * p) * Math.cos(Math.max(-1.2, Math.min(0.6, pitch))); this.events.push({ type: 'smash', id: u.id, power: 0.35 + 0.65 * p }); }
      if (u.cls === 'elf') { const g = AERIAL.elf, e = Math.max(-g.steepest, Math.min(0.5, pitch)); m.v = u.root > 0 ? 0 : g.speed * Math.cos(e); u.fast = false; const up = Math.min(g.lift, g.speed * Math.sin(e)), climbs = up > 50 && u.jumps > 0; if (climbs) u.jumps = 0; u.vz = climbs ? up : Math.min(0, up); }
      if (m.top && m.power) { const g = WHIRL; m.len = g.len + g.more * m.power; m.v = u.root > 0 ? 0 : g.rush * (0.25 + 0.75 * m.power); if (m.power > 0.1) this.events.push({ type: 'smash', id: u.id, power: m.power }); }
      else if (u.cls === 'human' && !m.top) {
        const g = AERIAL.human; m.power = u.jumps > 0 ? 1 : 0; u.fast = false; u.vz = m.power ? g.up : Math.max(u.vz, -g.sink); u.jumps = 0; m.len = g.time; m.v = u.root > 0 ? 0 : Math.max(g.speed * 0.7, Math.min(g.speed, u.vx * Math.cos(u.aim) + u.vy * Math.sin(u.aim))); this.events.push({ type: 'seraph', id: u.id, x: u.x, y: u.y, z: u.z });
      }
    }
    if (u.cls === 'orc') {
      // His weight carries him on through whoever he cuts. Once down, he skids to a stop.
      const g = AERIAL.orc, p = m.power ?? 0, e = Math.max(-1.2, Math.min(0.6, Math.atan(u.tilt))); if (u.air) { u.fast = e < -0.3; u.vz = Math.min(g.lift, m.v! * Math.tan(e)); } else m.v! *= 0.9;
      this.skyHit(u, m.lit ? LIT.sky : g.r, g.dmg, g.push); if (u.melee && m.phase === 'strike' && m.t >= g.len + g.more * p) { this.gust(u, i); end(); /* He comes out of it with the speed of a flight, and goes on from there. */ const k = Math.min(1, (u.air ? airSpeed(u) : 266) / (Math.hypot(u.vx, u.vy) || 1)); u.vx *= k; u.vy *= k; if (u.air) u.vz *= 0.4; }
    } else if (u.cls === 'elf') {
      const g = AERIAL.elf, e = Math.max(-g.steepest, Math.min(0.5, Math.atan(u.tilt))); u.vz = Math.max(u.vz, Math.min(0, g.speed * Math.sin(e)) - 60);
      if (this.skyHit(u, g.r, g.dmg, g.push)) { if (m.phase === 'strike') end(); u.air = true; u.fast = false; u.vz = g.up; u.vx = Math.cos(m.dir!) * 120; u.vy = Math.sin(m.dir!) * 120; return; }
      if (m.phase === 'strike' && (m.t >= g.len || !u.air)) { end(); /* As with Pendragon, she comes out of it with the speed of a flight. */ const k = Math.min(1, (u.air ? airSpeed(u) : 266) / (Math.hypot(u.vx, u.vy) || 1)); u.vx *= k; u.vy *= k; if (u.vz > 200) u.vz = 200; }
    } else if (!m.top) {
      const g = AERIAL.human; if (m.phase !== 'strike') return; if (!u.air || (m.t >= g.len && !i.melee) || m.t >= g.time) { end(); /* What is over a flight's speed wears off by itself. */ const k = Math.min(1, def(u).speed * (1 + FLOW.speed) * DASHJUMP.top / (Math.hypot(u.vx, u.vy) || 1)); u.vx *= k; u.vy *= k; return; }
      const e = Math.max(-1.3, Math.min(m.power ? 1.1 : -0.05, Math.atan(u.tilt))), most = g.keen * DT, want = (g.speed - g.dive * Math.sin(Math.min(0, e))) * Math.cos(e); m.dir! += Math.max(-most, Math.min(most, turn(m.dir!, u.aim))); if (u.root <= 0) m.v! += (want - m.v!) * 0.08; else m.v = 0;
      u.fast = e < -0.5; u.vz += (Math.min(g.climb, Math.min((g.speed + (e < 0 ? g.dive : 0)) * Math.sin(e), m.power ? 1e4 : -g.sink)) - u.vz) * 0.1 + GRAVITY * DT;
      if (Math.floor(m.t / g.again) > Math.floor((m.t - DT) / g.again)) m.hit = [];
      this.skyHit(u, g.r, g.dmg, g.push); if (!u.melee || m.phase !== 'strike') return;
      for (const o of this.units) { if (o === u || o.team !== u.team || !o.alive || m.hit.includes(o.id) || dist(o, u) > g.r + R || Math.abs(o.z - u.z) > 90) continue; m.hit.push(o.id); const h = Math.min(this.cure(o, g.heal), def(o).hp - o.hp); if (h < 0.5) continue; o.hp += h; u.healed += h; (this.aid[o.id] ??= [])[u.id] = this.time; this.events.push({ type: 'heal', id: o.id, by: u.id, n: Math.round(h) }); }
    } else {
      const g = WHIRL, p = m.power ?? 0, tick = g.tick / (1 + (g.quick - 1) * p), n = Math.floor(m.t / tick + 0.01); if (n > Math.floor((m.t - DT) / tick + 0.01)) m.hit = [];
      if (m.v) { // A top: it leans where she looks, and slows as it runs down.
        const most = g.keen * DT, e = Math.max(-1.2, Math.min(0.25, Math.atan(u.tilt))); m.dir! += Math.max(-most, Math.min(most, turn(m.dir!, u.aim))); m.v *= 1 - 0.7 * DT; if (u.air) u.vz += (m.v * Math.sin(e) - (e < 0.05 ? g.float : 0) - u.vz) * 0.14;
      } else if (u.air) u.vz = Math.max(u.vz, -g.float);
      // Every turn heals the friends she brushes past, and each blow that lands heals her and everyone near her.
      const landed = this.skyHit(u, g.r, g.dmg + g.hard * p, g.push); if (m.phase === 'strike') for (const o of this.units) { if (o.team !== u.team || !o.alive || m.hit.includes(o.id) || !(landed ? dist(o, u) <= g.mend : o !== u && dist(o, u) <= g.r + R + 20 && Math.abs(o.z - u.z) < 110)) continue; m.hit.push(o.id); const h = Math.min(this.cure(o, g.heal), def(o).hp - o.hp); if (h < 0.5) continue; o.hp += h; u.healed += h; if (o !== u) (this.aid[o.id] ??= [])[u.id] = this.time; this.events.push({ type: 'heal', id: o.id, by: u.id, n: Math.round(h) }); }
      if (m.phase === 'strike' && m.t >= (m.len ?? g.len)) { end(); if (p) { u.vx *= 0.35; u.vy *= 0.35; } }
    }
  }
  /** An air attack touches everyone within `r` it has not hit yet. True when it landed on somebody, false when a block stopped it. */
  private skyHit(u: Unit, r: number, dmg: number, push: number): boolean {
    const m = u.melee!, near = this.units.filter(o => o.team !== u.team && o.alive && !m.hit.includes(o.id) && dist(o, u) <= r + R + broadth(o) && inSwing(u, o) && sees(u, o)); if (!near.length) return false;
    const by = near.map(o => this.blocker(u, o)).find(p => p); if (by) { this.blocked(u, by, dmg); return false; } if (u.cls === 'orc') dmg += SMASH.dmg * (m.power ?? 0);
    for (const o of near) {
      m.hit.push(o.id); const a = u.cls === 'elf' ? m.dir! : Math.atan2(o.y - u.y, o.x - u.x); this.shove(o, a, push); if (u.cls === 'orc' && o.air) o.vz = Math.min(o.vz, -500);
      this.hurt(o, u.id, dmg * might(u) * (u.stealth > 0 ? 1.6 : 1), true); if (u.cls === 'orc') { { const down = fells(u, m.power); if (down && o.air && o.alive && o.safe <= 0) this.slam(o, down); } this.wound(o, u, BLEED.sky, true); this.tip(u, o, r + R); }
    }
    if (!m.top) { u.jumps = 1; u.kicked = -1; u.cd.dash = u.cd.air = 0; } return true;
  }
  private wound(o: Unit, u: Unit, cut: number, deep = false) { if (!o.alive || o.safe > 0) return; const n = Math.ceil(o.bleed), beat = n ? o.bleed - n + 1 : 1; // keep the beat, or quick hits would keep putting off the next drop
    Object.assign(o, { bleed: BLEED.time - 1 + beat, bleedN: cut * might(u) + (n ? o.bleedN * n / BLEED.time : 0), bleedBy: u.id, deep: deep || (o.deep && n > 0) }); }
  /** The enemy a swing is meant for. `extra` allows for ground covered during the wind-up. */
  private foeAhead(u: Unit, extra: number, only?: number): number | undefined {
    const m = u.melee!, far = (u.root > 0 ? 0 : meleeLunge(u, m.kind)) + meleeReach(u, m.kind) + R + extra; let best = Infinity, id: number | undefined;
    for (const o of this.units) { if (o.team === u.team || !o.alive || o.stealth > 0 || (only !== undefined && o.id !== only)) continue; const q = dist(o, u), off = Math.abs(turn(u.aim, Math.atan2(o.y - u.y, o.x - u.x))); if (q > far || (off > MELEE.assist * Math.min(1, 290 / q) && q > 60) || off > 1.2 || !inSwing(u, o) || !sees(u, o)) continue; const score = q + off * 120; if (score < best) { best = score; id = o.id; } } return id;
  }
  /** Commit to a direction: step toward the target, just far enough to connect. The step does not track, so it can be dodged.
   *  The target is chosen when the wind-up starts, so someone who jumps in front is an interceptor and not the new target. */
  private lunge(u: Unit) {
    const m = u.melee!, d = MELEE[m.kind], o = this.meant(u), p = m.power ?? 0, w = this.swath(u, o), fast = d.speed + SMASH.speed * p; m.phase = 'strike'; m.t = 0; m.tgt = o?.id; m.dir = w.dir;
    // Whole steps, at the speed that covers exactly the ground shown.
    m.len = Math.ceil(Math.max(u.cls === 'elf' ? WEAPON.elf.stay : 0.08, w.go / fast) / DT - 0.001) * DT; m.v = w.go / m.len; if (broad(u)) { const [a, b] = BROAD.rush; m.len = Math.round((a! + (b! - a!) * p) / DT) * DT; m.v = w.go / (m.len - (BROAD.cut - BROAD.bite) * (1 - BROAD.keep)); } if (p > 0.1) this.events.push({ type: 'smash', id: u.id, power: p });
  }
  /** Whether this Elf is running on someone else's stolen speed. */
  thief(u: Unit) { return u.cls === 'elf' && this.units.some(o => o.alive && o.venom > 0 && o.venomBy === u.id); }
  /** Who a swing would go for if it were let go now. A heavy goes for nobody: there this is only a guess at who is in the way, for the warning sound, the bots and the word on a block. */
  meant(u: Unit): Unit | null { const m = u.melee!, id = (m.tgt === undefined ? undefined : this.foeAhead(u, m.art === 'counter' ? CLASH.chase : 0, m.tgt)) ?? this.foeAhead(u, 0); return id === undefined ? null : this.units[id]!; }
  /** The ground a swing let go now would cover: it carries `go` along `dir`, and hits every body it touches within `r` and `arc` to each side on the way. */
  swath(u: Unit, o: Unit | null) {
    const m = u.melee!, max = u.root > 0 ? 0 : meleeLunge(u, m.kind); if (m.kind === 'heavy') return { dir: u.aim, go: max * (0.8 + 0.2 * (m.power ?? 0)), r: meleeReach(u, m.kind), arc: meleeArc(u, m.kind) }; return { dir: o ? Math.atan2(o.y - u.y, o.x - u.x) : u.aim, go: o ? Math.max(0, Math.min(max, dist(o, u) - MELEE.stop)) : max * 0.5, r: meleeReach(u, m.kind), arc: meleeArc(u, m.kind) };
  }
  /** The teammate whose raised block this fighter is standing in, the nearest if there are several. */
  private sheltered(o: Unit, from: { x: number; y: number } | null): Unit | null {
    let best: Unit | null = null; for (const p of this.units) if (p !== o && p.team === o.team && p.alive && p.safe <= 0 && dist(p, o) < shelter(p) && p.z - o.z < 100 && o.z - p.z < (great(p) ? GREAT.up - 20 : 100) && !(from && weakSide(p, from)) && (!best || dist(p, o) < dist(best, o)) && sees(p, o)) best = p; return best;
  }
  /** Who stops this swing before it lands on `o`: a teammate whose raised shield is in the way, whichever way they face, or `o` unless struck in the back. */
  private blocker(u: Unit, o: Unit): Unit | null {
    const l = dist(o, u) || 1, dx = (o.x - u.x) / l, dy = (o.y - u.y) / l; let first: Unit | null = null, at = l; const mate = o.block > 0 ? null : this.sheltered(o, u); if (mate) return mate;
    for (const p of this.units) { if (p === o || p.team !== o.team || !p.alive || p.block <= 0 || p.safe > 0 || !inSwing(u, p)) continue; const x = p.x - u.x, y = p.y - u.y, t = x * dx + y * dy; if (t > 0 && t < at && Math.abs(x * dy - y * dx) < BLOCK.cover * guard(p) && !weakSide(p, u) && sees(u, p)) { first = p; at = t; } }
    return first ?? (o.block > 0 && o.safe <= 0 && !weakSide(o, u) ? o : null);
  }
  private strike(u: Unit, i: Input) {
    const m = u.melee!, arc = meleeArc(u, m.kind), reach = meleeReach(u, m.kind) + R, dir = m.dir ?? u.aim;
    // Checked along the ground covered since the last step too, so nobody at the edge slips between two steps.
    const touches = (o: Unit, back: number) => { const x = o.x - u.x + u.vx * DT * back, y = o.y - u.y + u.vy * DT * back, l = Math.hypot(x, y); return l <= reach + broadth(o) && Math.abs(turn(dir, Math.atan2(y, x))) <= arc + Math.asin(Math.min(1, R / Math.max(1, l))); };
    
    const rush = broad(u), seen = (/** Steps back to look. */ since = 1) => this.units.filter(o => o.team !== u.team && o.alive && !m.hit.includes(o.id) && inSwing(u, o) && sees(u, o) && Array.from({ length: since * 2 + 1 }, (_, k) => k / 2).some(k => touches(o, k)));
    /* Arthur's charged blow: he runs, and cuts at whoever comes within reach. Standing right before them he goes no further than up to them. */
    if (rush && m.cut === undefined) { const by = seen(); if (!by.length && m.t < m.len! - BROAD.cut - 0.001 && /* A wall in his way ends the run too. */ !(m.t > 2.5 * DT && Math.hypot(u.vx, u.vy) < 0.25 * (m.v ?? 0))) return; m.cut = m.t; m.len = m.t + BROAD.cut; const to = by.filter(o => Math.abs(turn(dir, Math.atan2(o.y - u.y, o.x - u.x))) < 1.2).map(o => dist(o, u) - broadth(o)); if (to.length && m.v) { const v = Math.min(m.v, Math.max(1, Math.min(...to) - MELEE.stop) / BROAD.cut); u.vx *= v / m.v; u.vy *= v / m.v; m.v = v; } this.events.push({ type: 'slash', id: u.id }); }
    /* Whoever was within reach as the cut began is still struck, though he has run on. */ let back = 1;
    if (rush) { const on = m.t - m.cut!; if (on < BROAD.bite - 0.001) return; if (on < BROAD.bite + DT - 0.001) { m.v = (m.v ?? 0) * BROAD.keep; back = Math.round(BROAD.bite / DT) + 1; } }
    if (m.power === 1) for (const f of this.fields) if (f.kind === 'slab' && f.t > SLAB.sink && u.z < SLAB.top) { const s = STONES.find((q, k) => k >= FIXED && q.x === f.x && q.y === f.y), e = s && edgeOf(s, u.x, u.y); if (e && Math.hypot(e.x - u.x, e.y - u.y) < reach && Math.abs(turn(dir, Math.atan2(e.y - u.y, e.x - u.x))) < 1) { f.t = SLAB.sink; this.events.push({ type: 'slab', id: u.id, x: f.x, y: f.y, up: false }); } }
    const near = seen(back);
    // Settle every block before any damage. The lunge itself also stops on a shield standing in front of its target.
    const tgt = m.tgt === undefined ? null : this.units[m.tgt]!, aimed = m.kind === 'light' && tgt?.alive && !m.hit.includes(tgt.id) && !near.includes(tgt) ? this.blocker(u, tgt) : null;
    const by = (aimed && aimed !== tgt && dist(aimed, u) <= reach ? aimed : null) ?? near.map(o => this.blocker(u, o)).find(p => p); if (by) { this.blocked(u, by); return; }
    for (const o of near) {
      m.hit.push(o.id); const flying = o.air, back = m.kind === 'heavy' ? (420 + SMASH.push * (m.power ?? 0)) * (broad(u) ? BROAD.push : 1) : heft(u)?.push ?? 150, a = Math.atan2(o.y - u.y, o.x - u.x), hid = u.stealth > 0; if (m.kind === 'heavy') this.launch(o, a, back, SMASH.up + SMASH.more * (m.power ?? 0), m.power ?? 0); else this.shove(o, a, back); this.hurt(o, u.id, (force(u) + SMASH.dmg * (m.power ?? 0)) * might(u) * (hid ? 1.6 : 1), true); const down = m.kind === 'heavy' ? fells(u, m.power) : 0; if (down && flying && o.alive && o.safe <= 0) this.slam(o, down);
       if (u.cls === 'orc') this.wound(o, u, m.kind === 'heavy' ? BLEED.heavy + BLEED.full * (m.power ?? 0) : BLEED.light);
      // A heavy carries on only as far as the first body it struck stood, unless that finished them, so the steel is seen going into them.
      if (m.kind === 'heavy' && m.v && o.alive && Math.abs(turn(dir, a)) < 1.2) m.len = Math.min(m.len!, m.t + Math.max(0, dist(o, u) - MELEE.stop) / m.v);
      this.tip(u, o, reach);
    }
    if (m.kind === 'light' && tgt && m.v && dist(tgt, u) <= MELEE.stop) { m.v = 0; u.vx *= 0.3; u.vy *= 0.3; }
    if (m.t >= (m.len ?? 0.08) - 0.001) { this.gust(u, i); m.phase = 'rec'; m.t = 0; m.v = 0; if (u.cls !== 'elf') { const left = u.air ? 0.6 : 0.35; u.vx *= left; u.vy *= left; } u.stealth = 0; }
  }
  /** A heavy in flight follows its owner's look: it bends a little to the side, and in the air it dives or climbs. It pays no attention to where anyone else is. */
  private steer(u: Unit, i: Input) {
    const m = u.melee!, most = SMASH.steer * DT, v = m.v ?? 0; if (!v) return; m.dir! += Math.max(-most, Math.min(most, turn(m.dir!, i.aim))); u.aim = m.dir!;
    if (u.air && u.tilt > 0.25) { u.vz = Math.max(u.vz, Math.min(SMASH.rise, v * u.tilt)); u.fast = false; } else if (u.air && u.tilt < -0.25) u.vz = Math.min(u.vz, Math.max(-JUMP.drop, v * u.tilt));
  }
  /** Struck by a heavy: off their feet and away, fast at first and soon spent. Someone climbing, riding or safe is not lifted. */
  launch(o: Unit, a: number, push: number, up: number, power = 0) {
    if (o.foe || this.firm(o, power)) return;
    if (o.safe > 0 || o.climb || o.rush > 0 || o.claim > 0) return; o.vx = Math.cos(a) * push * LAUNCH.quick; o.vy = Math.sin(a) * push * LAUNCH.quick; o.blown = LAUNCH.time; if (!o.air) { o.air = true; o.vz = rise(up); o.fast = false; } o.squat = o.slide = o.wave = o.ride = o.airT = o.dashT = o.skim = o.spring = 0;
  }
  /** Struck out of the air by a full charge: straight down, and knocked down. */
  private slam(o: Unit, secs = SMASH.down) { if (o.foe) return; o.vz = -JUMP.drop; o.fast = true; o.skim = o.blown = o.airT = o.ride = 0; o.vx *= 0.4; o.vy *= 0.4; this.fell(o, secs); }
  /** A blow of `hit` damage drives `p`, who blocked it, away from where it came, and whoever struck it (`by`) the other way (`CLASH`). */
  private clash(p: Unit, from: { x: number; y: number }, hit: number, by: Unit | null, rider = false) {
    const a = Math.hypot(p.x - from.x, p.y - from.y) > 1 ? Math.atan2(p.y - from.y, p.x - from.x) : p.aim + Math.PI, x = Math.cos(a), y = Math.sin(a), met = by ? Math.max(0, (by.vx - p.vx) * x + (by.vy - p.vy) * y) : 0;
    const f = Math.min(CLASH.top, (CLASH.base + CLASH.per * hit + CLASH.swift * met) * (p.air || by?.air ? CLASH.air : 1)), firm = p.perf > 0 || p.ward > 0 || great(p) > 0 || p.stam <= 0;
    /* Nothing moves the Green Knight. */ if (by && !by.foe) { const away = Math.max(rider ? 0 : 300, f); by.vx = -x * away; by.vy = -y * away; by.blown = 0; if (by.air && p.air) { by.vz = CLASH.lift; by.fast = false; } else if (!by.air && !by.climb) { by.air = true; by.vz = CLASH.hop; by.fast = false; by.squat = 0; } by.slide = by.wave = by.airT = by.dashT = by.skim = by.ride = by.spring = 0; }
    if (firm) return; this.push(p, a, f * CLASH.heavy); if (p.air) { /* Struck from above they are driven down, and from below held up only a little. */ const up = by ? Math.sin(Math.atan2(p.z - by.z, 60)) : 0; p.vz = Math.min(up * f * CLASH.heavy, CLASH.lift / 2); p.fast = false; }
    this.events.push({ type: 'clash', id: p.id, what: 'blow', x: p.x - x * 40, y: p.y - y * 40, nx: x, ny: y, v: f });
  }
  /** Sets someone behind a raised block sliding along `a`. What they had sideways stays with them. */
  private push(p: Unit, a: number, v: number) {
    const x = Math.cos(a), y = Math.sin(a), side = p.vy * x - p.vx * y, on = Math.max(v, p.vx * x + p.vy * y); p.vx = x * on - y * side; p.vy = y * on + x * side;
    const all = Math.hypot(p.vx, p.vy), k = Math.min(1, CLASH.top / (all || 1)); p.vx *= k; p.vy *= k; p.glide = true; p.slide = p.wave = p.airT = p.dashT = p.skim = p.ride = p.spring = p.blown = 0;
  }
  /** A raised block that runs into enemies throws them out of its way, and bounces off another block. */
  private barge(u: Unit) {
    for (const o of this.units) { if (o.team === u.team || !o.alive || o.out || o.safe > 0 || o.climb || o.claim > 0 || o.rush > 0 || Math.abs(o.z - u.z) > 70) continue; const d = dist(o, u), wall = !!o.foe || o.pOn && o.block > 0; if (d > shelter(u) + (wall && !o.foe ? shelter(o) : R + broadth(o)) || d < 1) continue;
      const x = (o.x - u.x) / d, y = (o.y - u.y) / d, met = (u.vx - o.vx) * x + (u.vy - o.vy) * y, a = Math.atan2(y, x); if (met < CLASH.bump || u.vx * x + u.vy * y < CLASH.bump / 2) continue;
      if (wall) { if (!o.foe && great(o) <= 0) this.push(o, a, met * CLASH.heavy); this.push(u, a + Math.PI, met * CLASH.heavy * 0.6); } else { this.launch(o, a, met * CLASH.give / LAUNCH.quick, 8); const lost = met * (1 - CLASH.keep); u.vx -= x * lost; u.vy -= y * lost; }
      this.events.push({ type: 'clash', id: u.id, what: wall ? 'block' : 'body', x: u.x + x * 40, y: u.y + y * 40, nx: -x, ny: -y, v: met }); }
  }
  /** A swing that meets a shield bounces off. It costs the shield charge, and powers up whoever held it. */
  private blocked(u: Unit, o: Unit, dmg: number = force(u), crush = 0) {
    const m = u.melee!, t = m.tgt, a = Math.atan2(u.y - o.y, u.x - o.x); const hit = might(u) * (dmg + (soars(u) ? 0 : SMASH.dmg * (m.power ?? 0))) * (u.stealth > 0 ? 1.6 : 1), full = m.power === 1 && !soars(u), was = o.perf, held = this.soak(o, hit, full ? hit * SMASH.crush : crush); this.stagger(u, o, was); this.events.push({ type: 'blocked', id: u.id, by: o.id, crush: (full || crush >= 150) && o.perf <= 0, saved: t === undefined || t === o.id ? -1 : t, x: (u.x + o.x) / 2, y: (u.y + o.y) / 2, what: strikesWith(u), n: hit });
    const sky = m.sky, big = held && (m.kind === 'heavy' || hit / might(u) >= CLASH.from || !!sky && !m.top && !m.way), flown = big && o.air && u.air; m.phase = 'rec'; m.t = 0; m.v = 0; u.stealth = 0; if (big) /* The light wears a block down faster, but drives nobody further apart. */ this.clash(o, u, hit / might(u), u); else { u.vx = Math.cos(a) * 300; u.vy = Math.sin(a) * 300; o.vx -= Math.cos(a) * 110; o.vy -= Math.sin(a) * 110; } if (!held) return; if (o.ward <= 0) o.riposte = RIPOSTE;
    if (sky && !m.top) { u.stun = Math.max(u.stun, BOUNCE); if (!flown) { u.trip = u.stun; u.vz = -JUMP.drop; u.fast = true; if (big) { /* The ground stops them soon. */ u.vx *= 1.5; u.vy *= 1.5; } } /* Met in the air they tumble away in place of dropping. */ u.skim = u.airT = u.ride = 0; u.melee = null; u.hold = 0; this.events.push({ type: 'cc', id: u.id, kind: 'Knocked down' }); }
    o.ult = Math.min(100, o.ult + 5);
  }

  /** Dashing with the block held, to cover a teammate (`ESCORT`). */
  private escort(u: Unit) {
    const pace = Math.hypot(u.vx, u.vy); if (pace < 60) return; const way = Math.atan2(u.vy, u.vx), off = (o: Unit) => turn(way, Math.atan2(o.y - u.y, o.x - u.x)); let to: Unit | null = null;
    for (const o of this.units) if (o !== u && o.team === u.team && o.alive && !o.out && Math.abs(o.z - u.z) < ESCORT.level && dist(o, u) < ESCORT.far && Math.abs(off(o)) < ESCORT.turn && (!to || dist(o, u) < dist(to, u)) && sees(u, o)) to = o;
    if (!to) return; const left = dist(to, u) - Math.max(R * 2, BLOCK.cover * guard(u) + 10 - ESCORT.deep); if (left <= 1) { u.vx = u.vy = u.dashT = u.airT = 0; return; }
    const a = way + Math.max(-ESCORT.bend * DT, Math.min(ESCORT.bend * DT, off(to))), v = Math.min(pace, left / DT); u.vx = Math.cos(a) * v; u.vy = Math.sin(a) * v;
  }
  private move(u: Unit, i: Input, free: boolean) {
    if (free && planted(u) && (u.dashT > 0 || u.airT > 0)) this.escort(u);
    const c = def(u), l = Math.hypot(i.mx, i.my), dx = l > 0.1 ? i.mx / l : 0, dy = l > 0.1 ? i.my / l : 0;
    const pace = Math.hypot(u.vx, u.vy); u.low = i.crouch && free && !u.air && !u.squat && u.root <= 0 && u.rush <= 0;
    if (u.wave > 0 && (!free || u.air || u.squat > 0 || pace < WAVE.to)) u.wave = 0; if (u.wave > 0) u.after = WAVE.late; else if (!free || u.air || u.squat > 0 || planted(u)) u.after = 0;
    const on = u.after > 0 && u.low && u.slide <= 0 && !u.melee && pace > 60; if (on) { const k = Math.max(1, WAVE.slide / pace); u.vx *= k; u.vy *= k; u.slide = DT + 1 - SLIDE.glide.land; u.wave = u.after = 0; this.events.push({ type: 'slide', id: u.id }); }
    else if (u.slide > 0 && (!u.low || planted(u) || pace < SLIDE.to)) u.slide = 0;
    else if (u.slide <= 0 && u.low && !planted(u) && !u.melee && u.dashT <= 0.1 && !u.squat && (pace > SLIDE.from && u.cd.dash > FLOW.dashCd - SLIDE.late || /* A jump out of a run lands with more than the air gives by itself. */ u.land > 0 && pace > Math.max(SLIDE.to, airSpeed(u)) + 10 || pace > c.speed * (1 + FLOW.speed) * SLIDE.run)) { /* It starts further on in its second of gliding, the less there was behind it. */ u.slide = DT + 1 - (u.cd.dash > FLOW.dashCd - SLIDE.late ? SLIDE.glide.dash : u.land > 0 ? SLIDE.glide.land : SLIDE.glide.run); u.wave = 0; this.events.push({ type: 'slide', id: u.id }); }
    /* It lasts for as long as the block is held. */ if (u.glide && (!free || !planted(u) || u.dashT > 0 || u.airT > 0 || !u.air && pace < CLASH.stop)) u.glide = false;
    if (u.flung > 0) { const v = Math.max(0, pace - RAM.drag * DT) / (pace || 1); u.vx *= v; u.vy *= v; u.flung = Math.max(u.air ? DT : 0, u.flung - DT); }
    else if (u.rush > 0) {
      u.rush -= DT; const pace = RIDE.speed; /* Kept within half a turn, or it would not fit into a snapshot after a few whole turns. */ u.rushDir = turn(0, u.rushDir + Math.max(-RIDE.keen * DT, Math.min(RIDE.keen * DT, turn(u.rushDir, u.aim)))); u.vx = Math.cos(u.rushDir) * pace; u.vy = Math.sin(u.rushDir) * pace; if (u.rush <= 0) { u.rush = 0; u.vx *= 0.3; u.vy *= 0.3; }
      this.ram(u);
    } else if (u.melee?.art === 'crit' && u.melee.phase !== 'rec') { /* He steps up to them, or back, to where the blow is made from. */ const o = this.units[u.melee.tgt!]!, a = u.melee.dir!, x = (o.x - Math.cos(a) * (CRIT.at + broadth(o)) - u.x) * 9, y = (o.y - Math.sin(a) * (CRIT.at + broadth(o)) - u.y) * 9; u.vx = u.root > 0 ? 0 : x; u.vy = u.root > 0 ? 0 : y;
    } else if (u.wave > 0 && u.melee?.phase === 'strike' && u.melee.v) { // A blow out of a wavedash rides on it: its own step only adds what is missing, and a quick one struck while sliding back does not step in at all.
      u.wave = Math.max(DT, u.wave - DT); const k = Math.max(0, 1 - WAVE.drag * DT / (pace || 1)), a = u.melee.dir! + veer(u.melee), x = Math.cos(a), y = Math.sin(a); u.vx *= k; u.vy *= k; const along = u.vx * x + u.vy * y, add = along < 0 && u.melee.kind === 'light' ? 0 : Math.max(0, u.melee.v - along); u.vx += x * add; u.vy += y * add;
    } else if (u.melee?.phase === 'strike' && u.melee.v) { const a = u.melee.dir! + veer(u.melee); u.vx = Math.cos(a) * u.melee.v; u.vy = Math.sin(a) * u.melee.v; } else if (hangs(u)) { u.vx *= 0.72; u.vy *= 0.72; }
    else if (u.blown > 0) { u.blown = Math.max(0, u.blown - DT); const k = Math.exp(-DT / LAUNCH.ease); u.vx *= k; u.vy *= k; }
    else if (this.hovers(u)) { u.vx *= DAWN.hush; u.vy *= DAWN.hush; }
    else if (u.wave > 0) { u.wave = Math.max(DT, u.wave - DT); const v = pace - WAVE.drag * DT, k = v / (pace || 1); u.vx *= k; u.vy *= k; u.flow = 1; }
    else if (u.slide > 0) { const a = Math.atan2(u.vy, u.vx), t = l > 0.1 ? turn(a, Math.atan2(dy, dx)) : 0, b = a + Math.max(-SLIDE.steer * DT, Math.min(SLIDE.steer * DT, t)), v = Math.hypot(u.vx, u.vy) - (u.slide < 1 ? SLIDE.ease : SLIDE.drag) * DT; u.vx = Math.cos(b) * v; u.vy = Math.sin(b) * v; u.slide += DT; u.flow = Math.max(0, u.flow - DT * FLOW.fade); }
    else if (u.glide && !u.air) { const k = Math.max(0, 1 - CLASH.drag * DT / (pace || 1)); u.vx *= k; u.vy *= k; u.flow = 0; }
    else if (u.air && u.ride > 0) this.skid(u, free, pace);
    else if (u.air && u.airT > 0) { if (pace > 300) { const k = 1 - 300 * DT / pace; u.vx *= k; u.vy *= k; } const top = c.speed * AIRDASH.keep; if (u.airT <= DT * 1.01 && pace > top) { u.vx *= top / pace; u.vy *= top / pace; } }
    else if (u.air) { // The keys push, as in Ultimate: they never turn a flight round, and what is over the air's own speed wears off slowly.
      const run = c.speed * (1 + FLOW.speed), most = airSpeed(u), wear = JUMP.rest * run * DT; if (free && !planted(u) && l > 0.1) { /* Speed the way the keys point, and across it: each has the whole push. */ const push = JUMP.drift * run * DT, along = u.vx * dx + u.vy * dy, across = u.vy * dx - u.vx * dy, a = along > most ? Math.max(most, along - wear) : Math.min(most, along + push), b = Math.sign(across) * Math.max(0, Math.abs(across) - push); u.vx = dx * a - dy * b; u.vy = dy * a + dx * b; } else { const k = Math.max(0, 1 - wear / (pace || 1)); u.vx *= k; u.vy *= k; } }
    else {
      let sp = free && u.root <= 0 && !planted(u) && l > 0.1 ? c.speed : 0; /* Nobody walks behind a raised block but Arthur behind the Round Table. Jumps and dashes still work, and what speed they give is kept. */ const along = dx * Math.cos(u.aim) + dy * Math.sin(u.aim);
      sp *= 0.84 + 0.16 * along; // walking backwards is slower
      if (u.low) sp *= SLIDE.walk; const running = free && !u.low && sp > 0 && along > -0.3 && !u.cast && !u.melee && !planted(u) && u.slow <= 0; u.flow = running ? Math.min(1, u.flow + DT / FLOW.build) : Math.max(0, u.flow - DT * FLOW.fade); if (u.fireCd > 0) u.flow = Math.max(0, u.flow - DT * 0.9); sp *= 1 + FLOW.speed * u.flow;
      if (u.slow > 0) sp *= 0.5; if (u.venom > 0) sp *= 1 - VENOM.steal; if (this.thief(u)) sp *= 1 + VENOM.steal; if (u.cast && !nocks(u, u.cast.slot)) sp *= 0.35; if (u.volley > 0) sp *= STAR.walk; if (u.spin > 0) sp *= WHEEL.walk; if (u.melee) sp *= u.melee.kind === 'light' ? /* Arthur's quick blows are his shot too, so they hardly slow him. */ u.cls === 'orc' ? 0.9 : 0.7 : u.melee.phase === 'wind' || u.cls === 'elf' ? SMASH.walk : 0.35; if (u.stealth > 0) sp *= 1.2; if (u.ultT > 0) sp *= 1.25;
      const v = Math.hypot(u.vx, u.vy), // A raised block plants the feet: the dash stops where it ends, or early if you pull back against it.
        rate = planted(u) && v > sp + 30 && (u.dashT <= 0 || dx * u.vx + dy * u.vy < -0.3 * v) ? BLOCK.brake : u.dashT > 0 ? 300 : v > sp + 30 && sp && free && !planted(u) && (u.squat > 0 || u.land > 0) ? 0 : v > sp + 30 ? (sp && u.flow > 0.3 ? FLOW.carry : FLOW.spill) : sp ? FLOW.start : FLOW.stop, tx = dx * sp, ty = dy * sp, ex = tx - u.vx, ey = ty - u.vy, e = Math.hypot(ex, ey), k = Math.min(1, rate * DT / (e || 1)); u.vx += ex * k; u.vy += ey * k;
    }
    const px = u.x, py = u.y; u.x += u.vx * DT; u.y += u.vy * DT;
    if (u.pOn && u.block > 0 && u.ward <= 0 && great(u) <= 0) this.barge(u);
    /* On her wings the Human goes through people. */ if (!soars(u) || u.melee!.phase !== 'strike') for (const o of this.units) if (o !== u && o.alive && Math.abs(o.z - u.z) < 90 && !(soars(o) && o.melee!.phase === 'strike')) { const d = dist(o, u) || 1, g = R + R - 6 + broadth(o) - d; if (g > 0) { const k = o.foe ? 0.6 : 0.3; u.x += (u.x - o.x) / d * g * k; u.y += (u.y - o.y) / d * g * k; } }
    const stop = (nx: number, ny: number) => { const vn = u.vx * nx + u.vy * ny; if (u.glide && vn < -CLASH.touch) { /* The block bounces off. */ u.vx -= (1 + CLASH.wall) * vn * nx; u.vy -= (1 + CLASH.wall) * vn * ny; this.events.push({ type: 'clash', id: u.id, what: 'wall', x: u.x - nx * 30, y: u.y - ny * 30, nx, ny, v: -vn }); return; } if (vn < 0) { u.vx -= vn * nx; u.vy -= vn * ny; if (u.rush > 0 && vn < -500) u.rush = 0; if (u.flung > 0 && vn < -RAM.hard) this.crash(u, nx, ny); } };
    // A stone is a wall only to someone whose body is level with it, so people walk under lintels and along the tops.
    for (const w of STONES) { if (u.z >= w.top - (w.capped ? 0 : LEDGE) || (w.lo && u.z + tall(u) <= w.lo + 1) || Math.abs(u.x - w.x) > 160 || Math.abs(u.y - w.y) > 160) continue; const e = edgeOf(w, u.x, u.y), ox = u.x - e.x, oy = u.y - e.y, d = Math.hypot(ox, oy); if (d >= R) continue;
      if (d > 0.001) { u.x = e.x + ox / d * R; u.y = e.y + oy / d * R; stop(ox / d, oy / d); } else if (w.lo && u.z < w.lo) { u.z = Math.max(0, w.lo - tall(u)); u.vz = Math.min(0, u.vz); }
      else { const c = Math.cos(w.a), n = Math.sin(w.a), p = (u.x - w.x) * c + (u.y - w.y) * n, q = (u.y - w.y) * c - (u.x - w.x) * n, gx = w.w / 2 - Math.abs(p), gy = w.d / 2 - Math.abs(q), P = gx < gy ? (p < 0 ? -1 : 1) * (w.w / 2 + R) : p, Q = gx < gy ? q : (q < 0 ? -1 : 1) * (w.d / 2 + R); u.x = w.x + P * c - Q * n; u.y = w.y + P * n + Q * c; } }
    const ox = W / 2 - u.x, oy = H / 2 - u.y, r = Math.hypot(ox, oy), rim = this.quest ? GLADE : RIM - R; if (r > rim) { u.x = W / 2 - ox / r * rim; u.y = H / 2 - oy / r * rim; stop(ox / r, oy / r); }
    // Wedged between the rim and a stone, or two stones, each pushing them into the other: they stop where they were.
    const stuck = (x: number, y: number) => STONES.some(w => u.z < w.top - LEDGE && u.z + tall(u) > w.lo + 1 && Math.abs(x - w.x) < 160 && Math.abs(y - w.y) < 160 && dist(edgeOf(w, x, y), { x, y }) < 2.5); if (stuck(u.x, u.y) && !stuck(px, py)) { u.x = px; u.y = py; u.vx = u.vy = u.rush = 0; }
  }

  /** Where a shot meets a fighter, or the edge of a great barrier it comes at from outside. */
  private meets(s: Shot, o: Unit, dx: number, dy: number, max: number, size: number) {
    if (s.kind === 'rime') return through(s.x, s.y, 0, dx, dy, 0, max, o, R + size, -1e4, 1e4);
    const r = (s.kind === 'gun' || s.kind === 'slash' || s.kind === 'star') && o.safe <= 0 && !weakSide(o, { x: o.x - dx * 100, y: o.y - dy * 100 }) ? great(o) : 0; if (r && (dist(s, o) > r || s.z > o.z + GREAT.up)) { const t = through(s.x, s.y, s.z, dx, dy, s.sl, max, o, r, o.z - GREAT.down, o.z + GREAT.up); return t >= 0 && sees(o, { x: s.x + dx * t, y: s.y + dy * t, z: s.z + s.sl * t - 44 }) ? t : -1; }
    if (s.kind === 'slash') { /* A line, not a ball: it is felt for at five places along its length, nine for the golden arc, so that nobody fits between them. */ const l = cutSize(s) - 4, q = CUTS[s.cut ?? 0]!.tilt, n = s.alt ? 4 : 2; let t = -1; for (let k = -n; k <= n; k++) { const w = l * k / n * Math.cos(q), at = strikes(s.x - dy * w, s.y + dx * w, s.z + l * k / n * Math.sin(q), dx, dy, s.sl, max, o, 4); if (at >= 0 && (t < 0 || at < t)) t = at; } return t; }
    return strikes(s.x, s.y, s.z, dx, dy, s.sl, max, o, size);
  }
  private stepShots() {
    next: for (const s of this.shots) {
      const v = Math.hypot(s.vx, s.vy), dx = s.vx / v, dy = s.vy / v, go = Math.min(v * DT, s.left), wall = s.kind === 'rime' ? Math.hypot(s.x - W / 2, s.y - H / 2) > RIM + 20 ? 0 : go : Math.min(ray(s.x, s.y, dx, dy, go, 0, s.z, s.sl), s.sl < 0 ? Math.max(0, -s.z / s.sl) : go), shot = s.kind === 'gun' || s.kind === 'slash', size = shot ? 0 : s.kind === 'star' ? STAR.size : s.kind === 'wave' ? waveSize() : FAITH.thin;
      const hits = this.units.filter(o => o.alive && (o.team !== s.team || (s.kind === 'rime' && o.id !== s.by)) && !s.hit.includes(o.id)).map(o => ({ o, t: this.meets(s, o, dx, dy, wall, size) })).filter(h => h.t >= 0).sort((a, b) => a.t - b.t);
      let stop = wall < go - 0.001;
      const came = (o: Unit) => ({ x: o.x - dx * 100, y: o.y - dy * 100 });
      for (const { o: struck, t } of hits) { const mate = shot && struck.block <= 0 && struck.safe <= 0 ? this.sheltered(struck, came(struck)) : null, o = mate ?? struck;
        // Arrows and wind end at a block, which takes all of their damage. The Venom shot goes through.
        // Fading guns lose force on the way.
        let force = s.dmg; if (s.kind === 'slash') { const g = def(this.units[s.by]!).gun, w = this.units[s.by]!; if (g.fade) force *= 1 - (1 - g.fade.least) * Math.min(1, Math.max(0, (Math.hypot(s.x + dx * t - w.x, s.y + dy * t - w.y) - g.fade.near) / (g.range - g.fade.near))); }
        if (shot && o.block > 0 && o.safe <= 0 && !weakSide(o, came(o))) { const edge = !!mate || great(o) > 0; this.soak(o, force); s.left = 0; o.ult = Math.min(100, o.ult + 0.3); this.events.push({ type: 'deflect', id: o.id, x: edge ? s.x + dx * t : o.x - dx * 40, y: edge ? s.y + dy * t : o.y - dy * 40, what: s.kind === 'slash' ? 'wind' : 'arrow', n: force }); continue next; }
        if (s.kind === 'rime') { s.hit.push(o.id); if (o.safe <= 0) { this.hurt(o, s.by, s.dmg, false, false, false, false, false, true); if (o.alive && o.team !== s.team) this.cc(o, 'slow', FAITH.slow); } continue; }
        if (s.kind === 'star' && this.stops(o, this.units[s.by]!, s.dmg * STAR.block, 'arrow', true, came(o), s.alt ? 1e4 : 0, true)) { s.left = 0; continue next; }
        if (s.kind === 'wave' && this.stops(o, this.units[s.by]!, s.dmg, 'wind', false, came(o))) { s.x += dx * t; s.y += dy * t; s.z += s.sl * t; stop = true; s.left = 0; break; }
        s.hit.push(o.id); /* A little past this step, so a hit just inside the body still finds the head behind it. */ const head = shot && heads(s.x, s.y, s.z, dx, dy, s.sl, t + R * 2, o); this.entry = [s.x + dx * t - o.x, s.y + dy * t - o.y, s.z + s.sl * t - o.z]; this.hurt(o, s.by, force * (head ? HEAD.times : 1), false, false, shot, head, s.kind === 'venom'); this.entry = undefined; if (o.alive && s.kind === 'venom' && o.safe <= 0) { o.venom = VENOM.time; o.venomBy = s.by; /* It goes through every block, brings it down and keeps it down for a moment, as Dark Night does. */ o.pOn = false; o.block = o.perf = o.drop = 0; o.cd.block = Math.max(o.cd.block, VENOM.bare); this.cc(o, 'sleep', VENOM.sleep); } if (s.kind !== 'star' && s.kind !== 'wave' && s.kind !== 'slash') { s.x += dx * t; s.y += dy * t; s.z += s.sl * t; stop = true; s.left = 0; break; } }
      
      if (s.left > 0) { s.x += dx * wall; s.y += dy * wall; s.z += s.sl * wall; s.left -= go; } if (stop) s.left = 0;
    }
    this.shots = this.shots.filter(s => s.left > 0);
  }
  /** Final Dawn is kept back while its key stays down. Doing anything else than walking and jumping lets it go, and so does being thrown, held helpless or killed. Bots never keep it. */
  private keeps(u: Unit) { return u.alive && !u.out && !u.bot && u.cls === 'human' && u.prev.c && !u.prev.fire && this.free(u) && !u.cast && !u.melee && !u.pOn && !u.climb && u.dashT <= 0 && u.airT <= 0 && u.wave <= 0 && u.flung <= 0 && u.blown <= 0; }
  private stepFields() {
    for (const f of this.fields) { if (brims(f) && this.keeps(this.units[f.by]!)) { const u = this.units[f.by]!, base = f.z - DAWN.high, up = base > floorAt(f.x, f.y, base) + 0.5; f.arm = DAWN.hold; f.x += (u.x - f.x) * 0.35; f.y += (u.y - f.y) * 0.35; if (up) f.z += (u.z + DAWN.high - f.z) * 0.35; else f.z = floorAt(f.x, f.y, Math.max(u.z, base)) + DAWN.high; continue; } if (aloft(f)) { const D = DAWN.drop; f.a = Math.min(1, (f.a || D.from / D.most) + D.more / D.most * DT); f.z = Math.max(floorAt(f.x, f.y, f.z - DAWN.high) + DAWN.high, f.z - f.a * D.most * DT); if (!aloft(f)) f.a = 0; continue; } f.t -= DT; f.arm = Math.max(0, f.arm - DT); if (f.arm > 0) continue;
      if (f.kind === 'dawn') { this.sunrise(f); continue; } if (f.kind === 'lake') { this.grasp(f); continue; }
      if (f.kind === 'slab') { // The moment it is fully up, whoever it caught goes on up without it.
        const old = SLAB.time - f.t, s = STONES.find((q, k) => k >= FIXED && q.x === f.x && q.y === f.y); /* It rises faster than people jump, so whoever is over it is carried, not swallowed. */ if (s && old <= SLAB.rise + DT) for (const o of this.units) if (o.alive && o.air && !o.climb && o.z < s.top && o.z > s.top - 45 && inside(s, o.x, o.y)) o.z = s.top; const go = SLAB.rise * SLAB.let; if (s && old >= go && old - DT < go) for (const o of this.units) if (o.alive && o.id !== f.by && o.block <= 0 && (o.team === f.team || o.safe <= 0) && !o.climb && Math.abs(o.z - s.top) < 40 && inside(s, o.x, o.y, 10)) this.toss(o, SLAB.toss, o.team !== f.team); }
    }
    this.fields = this.fields.filter(f => f.t > 0);
  }
  /** Final Dawn widens and sinks. Whoever it passes through is healed whole or killed, once each. */
  private sunrise(f: Field) {
    const first = f.r <= DAWN.from; f.r += DAWN.speed * DT; if (f.z > DAWN.high) { f.a = Math.min(1, (f.a ?? 0) + DT / DAWN.ease); f.z = Math.max(DAWN.high, f.z - DAWN.fall * f.a * DT); }
    const s = this.units[f.by]!; for (const o of this.units) { const bit = 1 << o.id, met = f.hit ?? 0; if (o.alive && !(met & bit) && o !== s && o.safe <= 0 && !o.climb) { const P = DAWN.pull, d = dist(o, f) || 1, gap = f.r - d, k = Math.max(0, 1 - Math.abs(gap) / P.near) * DT, v = Math.sign(gap) * Math.min(Math.abs(gap), (o.air ? P.air : P.ground) * k) / d; o.x += (o.x - f.x) * v; o.y += (o.y - f.y) * v; if (o.air && o.z > f.z) o.vz -= P.down * k; } if (!o.alive || met & bit || (dist(o, f) - f.r > R + DAWN.wide || (!first && f.r - dist(o, f) > R + DAWN.wide)) && !(first && o === s)) continue; const mate = o.team === f.team, slack = o === s ? 1e4 : mate ? DAWN.reach : DAWN.thick; if (f.z + slack < o.z || f.z - slack > o.z + tall(o)) continue;
      if (mate) { f.hit = met | bit; o.bleed = o.venom = o.burn = 0; const h = def(o).hp - o.hp; if (h < 0.5) continue; o.hp += h; s.healed += h; if (o !== s) (this.aid[o.id] ??= [])[s.id] = this.time; this.events.push({ type: 'heal', id: o.id, by: s.id, n: Math.round(h), holy: true }); continue; }
      if (o.safe > 0) continue; f.hit = met | bit; if (this.spared(o, f, DAWN.toll) || this.perfect(o, f) && this.stops(o, s, DAWN.toll, 'light', false, f)) continue;
      if (o.block > 0 && o.ward <= 0 && !weakSide(o, f)) { const a = Math.atan2(f.y - o.y, f.x - o.x); this.events.push({ type: 'blocked', id: o.id, by: o.id, crush: true, saved: -1, x: o.x + Math.cos(a) * 40, y: o.y + Math.sin(a) * 40, what: 'light', n: DAWN.toll }, { type: 'sear', id: o.id }); o.searBy = s.id; continue; }
      this.reap(o, s); }
  }
  private stepWisp() {
    const w = this.wisp, walls = STONES.filter(s => !s.lo && s.top > LEDGE), gap = (x: number, y: number) => { let d = RIM - 40 - Math.hypot(x - W / 2, y - H / 2); for (const s of walls) { const e = edgeOf(s, x, y); d = Math.min(d, Math.hypot(e.x - x, e.y - y)); } return d; };
    w.t -= DT; w.think -= DT; w.calm = Math.max(0, w.calm - DT);
    if (w.t <= 0 || Math.hypot(w.gx - w.x, w.gy - w.y) < 90) for (let k = 0; k < 12; k++) { const a = this.rnd() * Math.PI * 2, r = Math.sqrt(this.rnd()) * (RIM - 160); w.gx = W / 2 + Math.cos(a) * r; w.gy = H / 2 + Math.sin(a) * r; w.t = 9; if (gap(w.gx, w.gy) > 50) break; }
    if (this.time < DT * 1.5) w.dir = Math.atan2(w.gy - w.y, w.gx - w.x); // it sets off either way, so neither team gets a start
    // It looks all round for the way that is open, leads away from people and goes on toward where it was going.
    if (w.think <= 0) { w.think = 0.12; const fear = this.units.filter(u => u.alive && !u.out && u.stealth <= 0 && dist(u, w) < WISP.sense), goal = Math.atan2(w.gy - w.y, w.gx - w.x), was = w.dir; let best = -1e9;
      for (let k = 0; k < 24; k++) { const a = was + k * Math.PI / 12, c = Math.cos(a), n = Math.sin(a); let open = 0; while (open < 200 && gap(w.x + c * (open + 25), w.y + n * (open + 25)) > WISP.body) open += 25; if (!open) continue;
        const x = w.x + c * open * 0.8, y = w.y + n * open * 0.8; let v = open / 200 * 0.9 + 0.35 * Math.cos(a - was) + (fear.length ? 0.25 : 0.9) * Math.cos(a - goal); for (const u of fear) v -= 4 * (Math.max(0, 1 - dist(u, { x, y }) / WISP.sense) ** 2 + 0.5 * Math.max(0, 1 - Math.hypot(u.x - w.x - c * open * 0.3, u.y - w.y - n * open * 0.3) / WISP.sense) ** 2); if (v > best) { best = v; w.dir = a; } } }
    const ex = Math.cos(w.dir) * WISP.speed - w.vx, ey = Math.sin(w.dir) * WISP.speed - w.vy, k = Math.min(1, WISP.turn * DT / (Math.hypot(ex, ey) || 1)); w.vx += ex * k; w.vy += ey * k; w.x += w.vx * DT; w.y += w.vy * DT;
    for (const s of walls) { const e = edgeOf(s, w.x, w.y); let x = w.x - e.x, y = w.y - e.y, d = Math.hypot(x, y); if (d >= WISP.body) continue; const inside = d < 0.01; if (inside) { x = w.x - s.x; y = w.y - s.y; d = Math.hypot(x, y) || 1; } const out = inside ? 6 : WISP.body - d; w.x += x / d * out; w.y += y / d * out; }
    { const d = Math.hypot(w.x - W / 2, w.y - H / 2), far = RIM - 40; if (d > far) { w.x = W / 2 + (w.x - W / 2) * far / d; w.y = H / 2 + (w.y - H / 2) * far / d; } }
    const near = this.score.map((_, t) => this.units.filter(u => u.team === t).map(u => ({ u, n: nearness(u, w) })).filter(q => q.n > 0).sort((a, b) => b.n - a.n).map((q, i) => ({ u: q.u, own: q.n, n: q.n * WISP.help ** i }))), gain = near.map(l => l.reduce((sum, q) => sum + q.n, 0));
    gain.forEach((g, t) => { const was = this.score[t]!; this.score[t] = Math.min(this.goal, was + g * (this.ffa ? WISP.alone : WISP.gain) * DT); /* Everyone's own part of it, for the scores: by how near they are alone, so that two equally near get the same. That more people help less only counts for the team. */ const all = near[t]!.reduce((sum, q) => sum + q.own, 0); for (const q of near[t]!) q.u.grail += (this.score[t]! - was) * q.own / all; if (g > Math.max(...gain.filter((_, k) => k !== t)) * 1.2 && w.owner !== t && w.calm <= 0) { w.owner = t; w.calm = 1.5; this.events.push({ type: 'wisp', team: t }); } });
    if (gain.every(g => !g) && w.calm <= 0) w.owner = -1;
  }
}
