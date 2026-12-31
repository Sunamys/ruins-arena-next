/** The Green Knight's fight, first of the bosses of the tower (after Sir Gawain and the Green Knight, late 1300s). Rules only, no graphics. `Match.quest` turns it on; he is a `Unit` with `foe` set, and `stepFoe` moves him in place of `tick`. What he strikes is where his axe is in the very frame that is drawn (`WAYS_OF`), so a low blow can be jumped, a chop stepped away from, and all of them blocked.
 *  The bargain is the poem's: a blow for a blow. There he takes his first and gives his back a year later; here he gives his first (ours). Whoever stands still for it is only scratched, and he bows and bares his neck in return; whoever flinches had better be quick. */
import { WAYS_OF } from './ways.ts';
import { CLASSES, DT, H, R, STONES, W, edgeOf, tall, turn, type ClassDef, type Input, type Match, type Unit } from './sim.ts';

export const DEEDS = ['wake', 'stand', 'walk', 'charge', 'sweep', 'back', 'spin', 'chop', 'doom', 'bow', 'stagger', 'behead', 'stand1', 'carry', 'sweep1', 'chop1', 'death'] as const;
export type Deed = typeof DEEDS[number];
export interface Foe {
  /** How many people he faces: he has more health for it, not harder blows. */ men: number; /** How many of them are bots, for each of whom he grows less (`ALLY`). */ aid: number; act: Deed; /** Seconds into the movement. */ t: number; /** Whom he is after. */ at: number; /** A bit for everyone this blow has met. */ hit: number; poise: number; /** Seconds he goes on holding this blow back. */ hold: number;
  /** His head is off. */ off: boolean; /** Has had the critical hit of this time on his knees. */ run: boolean; /** Seconds until he may begin something. */ wait: number; /** Seconds until he may charge again, and until he owes the next great blow. */ rest: number; owes: number;
  /** Where the one he owes a blow stood, and whether they have stood still so far. */ mx: number; my: number; still: boolean; /** Which way a blow or its crack goes, fixed as it falls. */ dir: number;
}
export const FOE = { fps: 24, tall: 116, girth: 30, hp: 5600, more: 1.75, /** The share of his health at which his head comes off by itself. */ neck: 0.42, /** He first calls in his blow at this share. */ calls: 0.8, again: 20, keep: 590, poise: 200, /** So much more it takes for each further person. */ firm: 0.85, calm: 9, /** Hurt this much more while he is down. */ open: 1.4, /** On his knees he is open to a critical hit, once each time: from which frame of the movement, and until which one can begin. While it lasts he does not get past `hold`, and each blow of it is worth `crit` times what it is against people. The numbers are ours. */ knees: 26, last: 74, hold: 74, crit: 2, /** What Final Dawn does to him, whom no blow kills at once. */ dawn: 240, wake: 1.6, /** With friends he gives every page time to open. */ waits: 4.5, bow: 4.2, share: 420 };
/** One blow: when it is dangerous (frames), when his feet and aim are settled, where the axe is as it lands (radians to his right), damage, what it takes off a block on top, how it throws, how fast it is played, how far he steps into it, and from which frame he may go on. */
interface Cut { from: number; to: number; set: number; to2?: number; aim: number; dmg: number; crush: number; push: number; up: number; pace: number; go: number; done: number; name: string }
export const CUTS_OF: Partial<Record<Deed, Cut>> = {
  sweep: { name: 'Tour de bras', from: 15, to: 21, set: 13, aim: 0, dmg: 112, crush: 10, push: 330, up: 14, pace: 1, go: 42, done: 58 },
  back: { name: 'Tour de bras', from: 14, to: 24, set: 12, aim: 0, dmg: 104, crush: 10, push: 330, up: 14, pace: 1, go: 30, done: 34 },
  spin: { name: 'The great wheel', from: 46, to: 62, set: 40, aim: 0, dmg: 150, crush: 50, push: 460, up: 24, pace: 1.15, go: 30, done: 74 },
  chop: { name: 'The cleave', from: 50, to: 57, set: 46, aim: -0.68, dmg: 190, crush: 110, push: 120, up: 0, pace: 1.2, go: 34, done: 76 },
  doom: { name: 'The blow he owes', from: 96, to: 103, set: 92, aim: 1.05, dmg: 460, crush: 1e4, push: 300, up: 0, pace: 1, go: 0, done: 140 },
  sweep1: { name: 'Tour de bras', from: 15, to: 22, set: 13, aim: 0, dmg: 116, crush: 10, push: 330, up: 14, pace: 1.12, go: 48, done: 50 },
  chop1: { name: 'The cleave', from: 50, to: 57, set: 46, aim: -0.42, dmg: 185, crush: 110, push: 120, up: 0, pace: 1.35, go: 36, done: 70 },
};
/** The crack that runs along the ground from where a chop lands, further once his head is off, or his great blow when it was dodged: it is jumped over. */
export const CRACK = { speed: 620, far: 560, /** With his head on it is a short one. */ short: 330, wide: 24, high: 20, dmg: 135, great: 240 };
/** The ways his cracks run, from the way he strikes: one for someone alone, a fan of them for friends, wider once his head is off, so that nobody is safe by standing far off (ours). */
export const fanOf = (f: Foe) => f.men > 3 || f.men > 1 && f.off ? [0, 0.5, -0.5, 1, -1] : f.men > 1 ? [0, 0.5, -0.5] : [0];
/** Charging, he is a wall that runs. */ const RUSH = { pace: 0.86, ease: 0.45, keen: 2, most: 1.5, dmg: 120, push: 640, near: 124 };
const FLINCH = 46, dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y), bearing = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.atan2(b.y - a.y, b.x - a.x);

export const freshFoe = (men: number, aid = 0): Foe => ({ men, aid, act: 'wake', t: 0, at: -1, hit: 0, poise: 0, hold: 0, off: false, run: false, wait: 0, rest: 2, owes: 3, mx: 0, my: 0, still: true, dir: 0 });
/** Bots who fight beside people: how often they see a blow coming, and what share of a further person's health and balance each adds to him when there are one, two, three or four. A single one hardly counts, or it would be no help; more of them keep each other standing, and count for more. The numbers are ours, from many fights played by bots. */
export const ALLY = { skill: 0.6, share: [0.15, 1, 1.3, 1.5], /** They leave his bared neck and the critical hit to people for this long. */ yields: 2.6, last: 56, /** A friend is healed once they have less than this left. */ mends: 0.4 };
/** How many further people he is as strong as. */ const against = (f: { men: number; aid: number }) => f.men - 1 - f.aid + f.aid * (ALLY.share[f.aid - 1] ?? 0);
/** His whole health. */ const whole = (f: { men: number; aid: number }) => Math.round(FOE.hp * (1 + FOE.more * against(f)));
const kept: Record<number, ClassDef> = {}; export const knightDef = (f: { men: number; aid: number }, like: ClassDef): ClassDef => kept[f.men * 8 + f.aid] ??= { ...like, name: 'The Green Knight', role: '', hp: whole(f), speed: 60 };
/** Which clip a deed is drawn with, and how fast it is played. */
export const clipOf = (f: Foe) => f.act === 'wake' ? 'stand' : f.act === 'bow' ? 'doom' : /* With his head in his left hand he does both with the right one alone. */ f.off && (f.act === 'charge' || f.act === 'stagger') ? f.act + '1' : f.act, paceOf = (f: Foe) => CUTS_OF[f.act]?.pace ?? (f.act === 'walk' ? 1.7 : f.act === 'carry' ? 1.45 : f.act === 'charge' ? RUSH.pace : f.act === 'behead' || f.act === 'stagger' ? 1.1 : 1);
const ROUND = new Set(['stand', 'stand1', 'walk', 'carry', 'charge', 'charge1']);
/** The frame of the clip that belongs to this moment, with its fraction. */
export function frameOf(f: Foe, t = f.t): number { const n = WAYS_OF[clipOf(f)]!.n - 1, q = t * FOE.fps * (f.act === 'bow' ? 0.12 : paceOf(f)) + (f.act === 'bow' ? 108 : f.act === 'behead' ? 10 : 0); return ROUND.has(clipOf(f)) ? q % n : Math.min(n, q); }
/** Where his hips are in the clip: ahead and to his right. Rounds go on from where they left off. */
export function hipOf(f: Foe, t = f.t): [number, number] { const w = WAYS_OF[clipOf(f)]!, q = frameOf(f, t), i = Math.min(w.n - 2, Math.floor(q)), k = q - i, h = w.hip; return [h[i * 2]! + (h[i * 2 + 2]! - h[i * 2]!) * k, h[i * 2 + 1]! + (h[i * 2 + 3]! - h[i * 2 + 1]!) * k]; }
/** Three points of the axe (middle of the shaft, edge, tip) on the map, or null while they are not written down. */
export function axeOf(u: Unit, q = frameOf(u.foe!)): [number, number, number][] | null {
  const w = WAYS_OF[clipOf(u.foe!)]!; if (!w.at) return null; const i = Math.floor(q) - w.from!, k = q % 1; if (i < 0 || (i + 2) * 9 > w.at.length) return null; const c = Math.cos(u.aim), n = Math.sin(u.aim);
  return [0, 1, 2].map(p => { const g = (j: number) => { const a = w.at![(i * 9) + p * 3 + j]!; return a + (w.at![(i + 1) * 9 + p * 3 + j]! - a) * k; }, x = g(0), y = g(1); return [u.x + x * c - y * n, u.y + x * n + y * c, g(2)]; });
}
/** How far the crack has run, or 0. The rules and the picture both ask here. */
export function crackOf(f: Foe): number { if (f.act !== 'chop' && f.act !== 'chop1' && !(f.act === 'doom' && !f.still)) return 0; const c = CUTS_OF[f.act]!, s = f.t - (c.from + 5) / FOE.fps / c.pace; return s <= 0 || s * CRACK.speed > (f.act === 'chop' ? CRACK.short : CRACK.far) - 80 ? 0 : 80 + s * CRACK.speed; }
/** From now on nothing can hurt him: his head is rolling, he is getting it back, or he is dying. */
export const untouched = (u: Unit) => !!u.foe && (u.foe.act === 'behead' || u.foe.act === 'death' || u.foe.act === 'wake');
export const begin = (u: Unit, act: Deed) => { Object.assign(u.foe!, { act, t: 0, hit: 0, hold: 0 }); u.vx = u.vy = 0; };

/** Held blows: often he draws the axe back and keeps it there for a moment nobody can know, so that whoever blocks or dodges too soon is caught. It is always let go in time to be answered: `lead` frames (0.38 s, or 0.52 s for the great ones) before it bites. The numbers are ours. */
const HOLD = { odds: 0.45, least: 0.25, most: 0.95, creep: 0.1, lead: (c: Cut) => (c.from < 20 ? 0.38 : 0.52) * FOE.fps * c.pace };
/** Begins a blow, held back or not. */
const strike = (m: Match, u: Unit, act: Deed) => { begin(u, act); if (m.rnd() < HOLD.odds) u.foe!.hold = HOLD.least + m.rnd() * (HOLD.most - HOLD.least); };
/** What follows a level blow, if anything: the third is always a great one. */
const CHAIN = { back: 0.85, great: 0.6, axe: 0.55 };

/** Anything done to him. Returns the damage that really lands. */
export function wounds(m: Match, u: Unit, n: number, how: 'melee' | 'far' | 'tick', fatal: boolean): number {
  const f = u.foe!; if (untouched(u)) return 0; if (fatal) n = FOE.dawn; if (f.act === 'stagger' || f.act === 'bow') n *= FOE.open; const max = whole(f), neck = max * FOE.neck;
  /* He keeps his word: whoever strikes while he bows takes his head. */ if (!f.off && how !== 'tick' && f.act === 'bow' && f.t > 0.25 || !f.off && u.hp - n <= neck) { n = Math.max(0, Math.min(n, u.hp - 1)); if (u.hp - n > neck) n = u.hp - neck; u.bleed = u.venom = 0; begin(u, 'behead'); f.poise = 0; m.events.push({ type: 'foe', id: u.id, what: 'behead' }); return n; }
  if (how !== 'tick' && f.act !== 'stagger' && f.act !== 'bow') jolt(m, u, n * (how === 'melee' ? 0.62 : 0.3)); return n;
}
/** Wears down his balance. Once it is gone he goes to his knees. */
export function jolt(m: Match, u: Unit, n: number) { const f = u.foe!; if (untouched(u) || f.act === 'stagger' || f.act === 'bow' || f.act === 'doom') return; f.poise += n; if (f.poise < FOE.poise * (1 + FOE.firm * against(f))) return; f.poise = 0; f.run = false; u.ice = 0; begin(u, 'stagger'); m.events.push({ type: 'foe', id: u.id, what: 'stagger' }); }

export function stepFoe(m: Match, u: Unit) {
  const f = u.foe!; u.stun = u.root = u.slow = u.hex = u.sleep = u.flung = u.blown = u.trip = u.broken = u.knees = u.vz = u.z = 0; u.air = false; u.cast = u.melee = u.climb = null; u.searBy = -1;
  if (!u.alive) return; if (u.ice > 0) { u.ice = Math.max(0, u.ice - DT); u.vx = u.vy = 0; return; }
  for (const k of ['wait', 'rest', 'owes'] as const) f[k] = Math.max(0, f[k] - DT); f.poise = Math.max(0, f.poise - FOE.calm * DT);
  /* With more people round him he rests less, and goes from one to the next. */ const crowd = f.men - 1, brisk = 1 / (1 + 0.75 * crowd);
  const foes = m.units.filter(o => o.team !== u.team && o.alive && !o.out), max = whole(f), rate = f.off ? 1.15 : 1, cut = CUTS_OF[f.act], was = f.t, [h0, s0] = hipOf(f); let v = foes.find(o => o.id === f.at);
  if (!v || (f.act === 'stand' || f.act === 'walk' || f.act === 'stand1' || f.act === 'carry') && f.wait <= 0 && m.rnd() < 0.008) { /* The nearest, mostly; those he has not looked at get their turn. */ v = foes.map(o => ({ o, d: dist(o, u) * (o.stealth > 0 ? 3 : 1) * (/* Whoever is picking up a friend had better have cover. */ helping(m, o) ? 0.4 : 1) * (0.6 + m.rnd() * 0.8 * (1 + crowd)) })).sort((a, b) => a.d - b.d)[0]?.o; f.at = v?.id ?? -1; }
  const far = v ? dist(v, u) : 1e3, to = v ? bearing(u, v) : u.aim, off = turn(u.aim, to), rest = f.off ? 'stand1' : 'stand', walk = f.off ? 'carry' : 'walk', face = (a: number, most: number) => { u.aim += Math.max(-most * DT, Math.min(most * DT, turn(u.aim, a))); };
  /* Held back: the axe hardly moves, and his eyes stay on you. */ const held = f.hold > 0 && !!cut && frameOf(f) >= cut.from - HOLD.lead(cut); if (held) f.hold = Math.max(0, f.hold - DT);
  f.t += held ? DT * HOLD.creep : DT; const q = frameOf(f), q0 = frameOf(f, was), say = (what: string, x = u.x, y = u.y) => m.events.push({ type: 'foe', id: u.id, what, x, y });
  const pass = (n: number) => q0 < n && q >= n; let step = 0;

  if (cut) {
    // The clip lands its blow to one side, so he turns as he draws back, until the blade will fall on whoever he is after.
    if (q < cut.set) { const lead = Math.min(1, q / cut.set) ** 2; let want = to - cut.aim * lead; if (f.act === 'doom' && f.still) want += 0.36 * lead; face(want, f.act === 'doom' ? 2.2 : 2.6); f.dir = u.aim + cut.aim; if (cut.go && q > cut.set * 0.45 && far > 92) step = cut.go / ((cut.set * 0.55 + 4) / FOE.fps / cut.pace); if (f.act === 'doom' && q > 8 && q < 40 && far > 104) step = 30; }
    else if (cut.go && q < cut.from + 3 && far > 80) step = cut.go / ((cut.set * 0.55 + 4) / FOE.fps / cut.pace);
    if (f.hold > 0 && pass(cut.from - HOLD.lead(cut))) say('hold'); if (held) step = 0;
    if (f.act === 'doom') {
      if (q < 40 && v) { f.mx = v.x; f.my = v.y; f.still = true; } /* From here on it is watched. */ else if (q < cut.from && f.still && (!v || v.dashT > 0 || v.airT > 0 || v.air || v.pOn || v.climb || Math.hypot(v.x - f.mx, v.y - f.my) > FLINCH)) { f.still = false; say('flinch'); }
      if (pass(38)) say('dare');
    }
    if (pass(cut.from - 3)) say(f.act === 'chop' || f.act === 'chop1' || f.act === 'doom' ? 'fall' : 'swing');
    if (q >= cut.from && q0 < cut.to) for (const k of [0.5, 1]) { const at = axeOf(u, q0 + (q - q0) * k); if (at) reap(m, u, f, cut, at, foes); }
    if ((f.act === 'chop' || f.act === 'chop1' || f.act === 'doom') && pass(cut.from + 5)) { const at = axeOf(u); if (at) say(f.act === 'doom' ? 'doom' : 'earth', at[1]![0], at[1]![1]); }
    const run = crackOf(f); if (run) for (const w of fanOf(f)) { const c = Math.cos(f.dir + w), n = Math.sin(f.dir + w), last = run - CRACK.speed * DT; for (const o of foes) { const x = o.x - u.x, y = o.y - u.y, along = x * c + y * n, side = Math.abs(y * c - x * n); if (f.hit & 1 << o.id || o.safe > 0 || along < last - R || along > run + R || side > CRACK.wide + R || o.z > CRACK.high) continue; f.hit |= 1 << o.id; const dmg = f.act === 'doom' ? CRACK.great : CRACK.dmg; if (m.stops(o, u, dmg, 'stone', false, { x: o.x - c * 60, y: o.y - n * 60 }, f.act === 'doom' ? 120 : 0)) continue; m.hurt(o, u.id, dmg, false); if (o.alive) m.launch(o, f.dir + w, 160, 46); } }
    if (f.act === 'sweep' && q >= 31 && q < 35 && f.hit >= 0 && v && far < 190 && Math.abs(off) < 1.5 && f.wait <= 0 && f.rest !== -1) { /* Often the axe comes straight back. */ f.wait = 0.4; if (m.rnd() < CHAIN.back) { strike(m, u, 'back'); return; } }
    /* And then a third, a great one: round him, or straight down. With his head off, the chop. */ if ((f.act === 'back' && q >= 31 || f.act === 'sweep1' && q >= 44) && f.hit >= 0 && v && far < 230 && f.wait <= 0 && f.rest !== -1) { f.wait = 0.4; if (m.rnd() < CHAIN.great) { strike(m, u, f.off ? 'chop1' : Math.abs(off) > 1.2 || m.rnd() > CHAIN.axe ? 'spin' : 'chop'); return; } }
    if (f.act === 'doom' && f.still && q >= 107) { begin(u, 'bow'); say('bow'); return; }
    if (q >= cut.done) { if (f.act === 'doom') f.owes = FOE.again * (0.6 + 0.4 * brisk); begin(u, rest); f.wait = ((f.off ? 0.2 : 0.35) + m.rnd() * 0.45) * brisk; if (crowd && m.rnd() < 0.75) f.at = -1; return; }
  } else if (f.act === 'wake') { if (f.t >= (m.units.length > 2 ? FOE.waits : FOE.wake)) { begin(u, 'stand'); f.wait = 0.3; } else face(to, 1.2); }
  else if (f.act === 'bow') { if (f.t >= FOE.bow) { f.owes = FOE.again * (0.6 + 0.4 * brisk); begin(u, rest); f.wait = 0.5; } }
  else if (f.act === 'stagger') { const caught = m.held(u); if (caught && q > FOE.hold) f.t = Math.max(was, f.t - DT); /* Open to a critical hit while he is down (`OPENS` in sim.ts). */ if (caught || !f.run && q >= FOE.knees && q < FOE.last) { u.knees = Math.max(DT, (FOE.last - q) / FOE.fps / 1.1); if (pass(FOE.knees)) m.events.push({ type: 'open', id: u.id }); }
    if (pass(34)) say('knees'); if (q >= 91) { begin(u, rest); f.wait = 0.2; } }
  else if (f.act === 'behead') { if (pass(24)) { f.off = true; say('head'); } if (pass(118)) say('laugh'); if (q >= 148) { begin(u, 'stand1'); f.wait = 0.4; f.rest = 1; } }
  else if (f.act === 'death') { if (pass(60)) say('down'); if (f.t >= 5.4 && !m.over) { m.score[0] = Math.max(m.score[0]!, m.goal); u.alive = false; } }
  else if (f.act === 'charge') {
    face(to, RUSH.keen * (far > 260 ? 1 : 0.4)); if (Math.floor(q0 / 7) !== Math.floor(q / 7)) say('foot');
    for (const o of foes) { if (f.hit & 1 << o.id || o.safe > 0 || o.z > 70 || dist(o, u) > FOE.girth + R + 14 || Math.abs(turn(u.aim, bearing(u, o))) > 1.3) continue; f.hit |= 1 << o.id; if (m.stops(o, u, RUSH.dmg, 'hoof')) continue; m.hurt(o, u.id, RUSH.dmg, false); if (o.alive) m.launch(o, u.aim + (turn(u.aim, bearing(u, o)) < 0 ? -0.8 : 0.8), RUSH.push, 20); }
    if (far < RUSH.near && Math.abs(off) < 0.6 && f.t > 0.3) { f.rest = 3 * brisk; if (!f.off && f.owes <= 0 && u.hp < max * FOE.calls) { f.owes = FOE.again * (0.6 + 0.4 * brisk); begin(u, 'doom'); say('mark'); return; } strike(m, u, f.off ? (m.rnd() < 0.5 ? 'sweep1' : 'chop1') : m.rnd() < 0.7 ? 'sweep' : 'spin'); return; } if (f.t > RUSH.most || Math.abs(off) > 1.4 && f.t > 0.3) { f.rest = 2 * brisk; begin(u, rest); f.wait = 0.4; return; }
  } else if (v) {
    // On his feet and choosing.
    const round = foes.filter(o => dist(o, u) < 130).length, near = far < 168, ahead = Math.abs(off) < 0.75; face(to, 1.9 * rate); const go = far > 125 || !ahead; if (go !== (f.act === walk)) { const t = f.t; begin(u, go ? walk : rest); f.t = t % 0.5; }
    if (f.wait <= 0) {
      if (!f.off && f.owes <= 0 && u.hp < max * FOE.calls && far < 150 && ahead) { f.owes = FOE.again * (0.6 + 0.4 * brisk); begin(u, 'doom'); say('mark'); return; }
      if (near && (ahead || Math.abs(off) > 1.7)) { const r = m.rnd(); strike(m, u, f.off ? (!ahead || r < 0.6 ? 'sweep1' : 'chop1') : !ahead || r > (round > 1 ? 0.55 : 0.8) ? 'spin' : r < 0.5 ? 'sweep' : 'chop'); return; }
      if (f.off && ahead && far > 230 && far < 560 && m.rnd() < 0.045 * (1 + crowd * 1.5)) { strike(m, u, 'chop1'); return; } if (!f.off && ahead && far > 170 && far < 300 && m.rnd() < 0.05 * (1 + crowd * 1.5)) { strike(m, u, 'chop'); return; } if (far > 185 && ahead && f.rest <= 0 && m.rnd() < 0.1 * (1 + crowd)) { begin(u, 'charge'); say('charge'); return; }
    }
  }
  // His feet carry him exactly as far as the clip does, so they never slide; a blow adds a short step.
  { const [h1, s1] = hipOf(f), n = ROUND.has(clipOf(f)) && frameOf(f) < q0 ? WAYS_OF[clipOf(f)]!.hip.at(-2)! : 0, ease = f.act === 'charge' ? Math.min(1, f.t / RUSH.ease) : 1, a = (h1 - h0 + n) * ease + step * DT, b = s1 - s0, c = Math.cos(u.aim), s = Math.sin(u.aim), px = u.x, py = u.y; u.x += a * c - b * s; u.y += a * s + b * c;
    for (const w of STONES) { if (w.lo) continue; const e = edgeOf(w, u.x, u.y), x = u.x - e.x, y = u.y - e.y, d = Math.hypot(x, y), g = FOE.girth - 4; if (d >= g) continue; /* What people raise in his way he walks through, and it sinks. */ const raised = m.fields.find(q => q.kind === 'slab' && q.x === w.x && q.y === w.y); if (raised) { if (raised.t > 0.5) { raised.t = 0.5; m.events.push({ type: 'slab', id: u.id, x: w.x, y: w.y, up: false }); } continue; }
      const l = d || 1, X = d ? x / l : -c, Y = d ? y / l : -s; u.x = e.x + X * g; u.y = e.y + Y * g; if (f.act === 'charge' && f.t > 0.35 && X * c + Y * s < -0.6) { /* A charge into a stone shakes him. */ say('crash'); begin(u, rest); f.rest = 5; f.wait = 1.2; jolt(m, u, 90); } }
    const r = Math.hypot(u.x - W / 2, u.y - H / 2); if (r > FOE.keep) { u.x = W / 2 + (u.x - W / 2) * FOE.keep / r; u.y = H / 2 + (u.y - H / 2) * FOE.keep / r; if (f.act === 'charge') { f.rest = 4 * brisk; begin(u, rest); f.wait = 0.4; } } u.vx = (u.x - px) / DT; u.vy = (u.y - py) / DT; }
}
/** Is this one picking somebody up? */ const helping = (m: Match, o: Unit) => m.units.some(h => h.team === o.team && !h.alive && !h.out && m.helper(h) === o);
/** The axe against people: each is a drum as wide and as tall as they are. */
function reap(m: Match, u: Unit, f: Foe, cut: Cut, at: [number, number, number][], foes: Unit[]) {
  const [haft, edge, tip] = at as [[number, number, number], [number, number, number], [number, number, number]];
  for (const o of foes) {
    if (f.hit & 1 << o.id || o.safe > 0 || !o.alive) continue; let steel = false, wood = false; const top = o.z + tall(o) + 5, low = o.z - 5, meets = (a: number[], b: number[]) => { for (let k = 0; k <= 4; k++) { const [x, y, z] = [0, 1, 2].map(i => a[i]! + (b[i]! - a[i]!) * k / 4) as [number, number, number]; if (z < top && z > low && Math.hypot(x - o.x, y - o.y) < R + 9) return true; } return false; };
    steel = meets(edge, tip) || meets(tip.map((v, i) => v + (haft[i]! - v) * 0.3), edge); wood = !steel && meets(haft, tip); if (!steel && !wood) continue; f.hit |= 1 << o.id; const a = bearing(u, o);
    /* They stood their ground: the edge stops at their neck. */ if (f.act === 'doom' && f.still && o.id === f.at) { m.hurt(o, u.id, Math.min(12, o.hp - 1), true); m.events.push({ type: 'foe', id: u.id, what: 'nick', x: o.x, y: o.y }); continue; }
    const dmg = cut.dmg * (wood ? 0.5 : 1); if (m.stops(o, u, dmg, 'sword', false, u, wood ? 0 : cut.crush)) continue; m.hurt(o, u.id, dmg, true); if (!o.alive) continue; if (cut.up) m.launch(o, a + (f.act === 'back' || f.act === 'spin' ? 0.5 : -0.5), cut.push * (wood ? 0.6 : 1), cut.up); else { m.cc(o, 'stun', 0.55, 'Knocked down'); o.trip = o.stun; }
  }
  // The one he spared does not have to stand in the blade itself: standing near where it falls is enough.
  if (f.act === 'doom' && f.still && !(f.hit & 1 << f.at)) { const o = m.units[f.at]; if (o?.alive && edge[2] < 80) { f.hit |= 1 << f.at; m.hurt(o, u.id, Math.min(12, o.hp - 1), true); m.events.push({ type: 'foe', id: u.id, what: 'nick', x: o.x, y: o.y }); } }
}
/** Someone who plays by the book, for tests: keeps close, steps out of what falls, jumps or blocks what comes level, and stands still when it matters. `skill` 0 to 1 is how often they see it coming. */
export function squire(m: Match, u: Unit, i: Input, skill: number, /** Whom they would pick up, if not simply the nearest. */ fallen?: Unit | null): Input {
  const k = m.units.find(o => o.foe); if (!k?.foe) return i; const f = k.foe, d = dist(k, u), a = bearing(u, k), q = frameOf(f), cut = CUTS_OF[f.act], hurt = fallen !== undefined ? fallen : m.units.filter(o => o !== u && o.team === u.team && !o.alive && !o.out).sort((a, b) => dist(a, u) - dist(b, u))[0], sees = Math.sin(u.id * 7.7 + Math.floor(m.time / 2.5) * 12.9) * 0.5 + 0.5 < skill; Object.assign(i, { aim: a, tx: k.x, ty: k.y, slope: 0.1 });
  const go = (b: number) => { i.mx = Math.cos(b); i.my = Math.sin(b); }, late = cut ? (cut.from - q) / FOE.fps / cut.pace : 9;
  if (f.act === 'doom' && f.at === u.id && f.still && q > 34 && q < 104) { if (sees) return i; go(a + Math.PI); return i; }
  if (sees && cut && late > -0.2 && late < 0.3 && d < 210) { if (f.act === 'chop' || f.act === 'chop1' || f.act === 'doom') { go(a + Math.PI / 2); i.dash = late > 0; return i; } if (late < 0.12) i.block = true; return i; }
  /* The next one often comes straight after: whoever has the block up keeps it. */ if (sees && u.pOn && cut && d < 210 && (f.act === 'sweep' || f.act === 'back' || f.act === 'sweep1') && q < cut.done - 4) { i.block = true; return i; }
  if (sees && crackOf(f) && late < 0) { i.jump = true; return i; } if (f.act === 'charge' && d < 260 && sees) { go(a + Math.PI / 2); i.dash = d < 200; return i; }
  /* A friend is down, and he is busy with someone else. */ if (hurt && (f.at !== u.id || f.act === 'stagger' || f.act === 'behead') && dist(hurt, k) > 90) { const b = bearing(u, hurt); if (dist(hurt, u) > 45) go(b); return i; }
  const want = u.cls === 'orc' ? 62 : u.cls === 'elf' ? 260 : 240; if (d > want + 14) go(a); else if (d < want - 50 && u.cls !== 'orc') go(a + 2.6); if (u.cls === 'orc') { if (d < 130) i.melee = Math.floor(m.time * 9) % 2 === 0; } else i.fire = true; return i;
}
/** A bot beside people against him: plays by the book like the squire, and uses its abilities, keeps apart from the others, picks people up before bots, and leaves the great moments to people. */
export function comrade(m: Match, u: Unit, i: Input): Input {
  const k = m.units.find(o => o.foe); i.aim = u.aim; if (!k?.foe || !u.alive) return i; const f = k.foe, mates = m.units.filter(o => o !== u && o.team === u.team && !o.out), up = mates.filter(o => o.alive), d = dist(u, k);
  /* One bot is enough for each of the fallen: the nearest that is not being hunted. */ const free = (o: Unit) => f.at !== o.id || f.act === 'stagger' || f.act === 'behead' || f.act === 'bow';
  const fallen = mates.filter(o => !o.alive).sort((a, b) => dist(a, u) + (a.bot ? 300 : 0) - dist(b, u) - (b.bot ? 300 : 0)).find(o => { const h = m.helper(o); return (!h || h === u) && !up.some(q => q.bot && free(q) && (dist(q, o) < dist(u, o) || dist(q, o) === dist(u, o) && q.id < u.id)); }) ?? null;
  squire(m, u, i, ALLY.skill, fallen); if (i.block || i.dash || i.jump || u.pOn || f.act === 'doom' && f.at === u.id) return i;
  /* Beside someone who has fallen: hands free, until they are up. */ if (fallen && free(u) && dist(fallen, k) > 90) { i.fire = i.melee = false; return i; }
  /* His bared neck, and his moment on his knees, belong to people. */ const man = up.some(o => !o.bot && dist(o, k) < 500); if (man && (f.act === 'bow' && f.t < ALLY.yields || f.act === 'stagger' && !f.run && u.cls === 'orc' && d < 150 && frameOf(f) < ALLY.last)) { i.fire = i.melee = false; return i; }
  /* Not all on one spot, or one blow finds them all. */ for (const o of up) { const q = dist(o, u); if (q < 60) { i.mx += (u.x - o.x) / (q || 1) * 0.6 + (q ? 0 : u.id - o.id); i.my += (u.y - o.y) / (q || 1) * 0.6; } } const l = Math.hypot(i.mx, i.my); if (l > 1) { i.mx /= l; i.my /= l; }
  if (u.cast) { i.tx = u.cast.tx; i.ty = u.cast.ty; return i; } if (u.gcd > 0 || u.melee || untouched(k)) return i;
  const can = (s: 'q' | 'e' | 'r') => u.cd[s] <= 0 && !u.prev[s], full = u.ult >= 100 && !u.prev.c, hurt = [u, ...up].map(o => ({ o, left: o.hp / CLASSES[o.cls].hp })).sort((a, b) => a.left - b.left)[0]!;
  if (u.cls === 'human') { if (can('e') && hurt.left < ALLY.mends && dist(hurt.o, u) < 560) { i.e = true; i.tx = hurt.o.x; i.ty = hurt.o.y; } else if (full && d < 600) i.c = true; else if (can('q') && m.kin(u).every(o => o.flame <= 0)) i.q = true; }
  else if (u.cls === 'elf') { if (full && d < 700) i.c = true; else if (can('e') && k.venom <= 0 && d < 700) i.e = true; else if (can('q') && hurt.o === u && hurt.left < 0.35) i.q = true; }
  else if (full && hurt.left < 0.55 && dist(hurt.o, u) < 160) i.c = true; else if (u.blade <= 0 && !u.prev.r && u.root <= 0 && m.waiting(u)) i.r = true; else if (can('r') && u.blade <= 0 && d > 90 && d < 300) i.r = true; else if (can('e') && d < 500) i.e = true;
  return i;
}
