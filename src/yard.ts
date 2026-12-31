import { MELEE, SMASH, CLASSES, YARD, meleeReach, muzzle, sees, turn, idle, type Cls, type Ev, type Input, type Match, type Unit } from './sim.ts';
import { flow, follow, seen, skirt } from './bots.ts';
/** The practice yard: a match of one's own at the henge without the Grail, a clock or an end, after the training mode of Super Smash Bros. (an opponent who does the one thing asked of them) and the sandbox of Deadlock (one that stands, one that moves, one to block), with a friend to heal. The rules of it are `yard`, `brim` and `spare` on `Match`; this is who stands in it. */
export const DRILLS = { light: 'Quick blows', heavy: 'Heavy blows', shoot: 'Arrows', block: 'Only blocking' } as const;
export type Drill = keyof typeof DRILLS;
type Part = 'still' | 'moves' | 'fights' | 'friend';
/** In the order of their places in `YARD.at`, after the player's. */
export const CAST: { part: Part; cls: Cls; name: string }[] = [{ part: 'still', cls: 'orc', name: 'Stands still' }, { part: 'moves', cls: 'human', name: 'Moves about' }, { part: 'fights', cls: 'elf', name: 'Fights back' }, /* The most health, so that there is the most to heal. */ { part: 'friend', cls: 'orc', name: 'Needs healing' }];
/** `leash`: how near its place the player has to be for the one that fights to come for them, and `far` the same for its arrows. `beat`: seconds between its blows, long enough to answer each. `back`: seconds after being hit until they walk back to their places. `pace`: how far the one that moves goes to each side, `hop` how often it jumps. */
export const DRILL = { leash: 290, far: 330, beat: { light: 1.5, heavy: 2.6, shoot: 1.5, block: 0 }, back: 1.5, pace: 110, hop: 2.4, turn: 0.7, late: 0.6 };

/** Presses the same keys a person does, like `Brain`, but only ever does its one thing. */
export class Partner {
  private part: Part; private drill: () => Drill; private wait = 1; private hold = 0; private side = 1; private leg = 0; private hop: number = DRILL.hop; private off = 0; private way: { t: number; x: number; y: number; f: Int16Array } | null = null;
  constructor(part: Part, drill: () => Drill) { this.part = part; this.drill = drill; }
  /** Walk to a place round the stones. */
  private go(m: Match, u: Unit, i: Input, to: { x: number; y: number }) {
    const w = this.way; if (!w || m.time - w.t > 0.4 || m.time < w.t || Math.hypot(w.x - to.x, w.y - to.y) > 60) { const o = seen(u.team, to); this.way = { t: m.time, x: to.x, y: to.y, f: flow(o.x, o.y) }; }
    const [x, y] = Math.hypot(to.x - u.x, to.y - u.y) < 60 ? [to.x - u.x, to.y - u.y] : follow(u, this.way!.f), l = Math.hypot(x, y) || 1; i.mx = x / l; i.my = y / l; skirt(m, u, i);
  }
  decide(m: Match, u: Unit): Input {
    m.enter(); const i: Input = { ...idle(), aim: u.aim }, dt = 1 / 60, post = YARD.at[u.id]!, me = m.units[0]!, home = Math.hypot(post.x - u.x, post.y - u.y), rest = Math.atan2(YARD.at[0]!.y - post.y, YARD.at[0]!.x - post.x); this.wait -= dt;
    if (!u.alive) { this.hold = 0; this.wait = 1; return i; }
    if (this.part === 'moves') { // up and down on one line, with a hop now and then
      this.leg += dt; const to = { x: post.x, y: post.y + this.side * DRILL.pace }; if (Math.hypot(to.x - u.x, to.y - u.y) < 24 || this.leg > 4) { this.side = -this.side; this.leg = 0; } this.go(m, u, i, to); i.aim = Math.atan2(i.my, i.mx); if (home < DRILL.pace + 40) { i.mx *= 0.6; i.my *= 0.6; }
      this.hop -= dt; if (this.hop < 0.2) i.jump = true; if (this.hop <= 0) this.hop = DRILL.hop; return i;
    }
    const drill = this.drill(), d = Math.hypot(me.x - u.x, me.y - u.y), near = this.part === 'fights' && me.alive && me.stealth <= 0 && me.safe <= 0 && Math.hypot(me.x - post.x, me.y - post.y) < (drill === 'shoot' ? DRILL.far : DRILL.leash);
    if (!near) { this.hold = 0; if (home > 14 && u.calm > DRILL.back) { this.go(m, u, i, post); i.aim = Math.atan2(i.my, i.mx); } else if (home <= 14) i.aim = rest; return i; }
    const to = Math.atan2(me.y - u.y, me.x - u.x); i.aim = to; i.tx = me.x; i.ty = me.y; i.slope = (me.z + 50 - muzzle(u)) / Math.max(12, d);
    if (drill === 'block') { // a raised block does not turn, so it comes down a moment after someone has got round it
      this.off = u.pOn && Math.abs(turn(u.aim, to)) > DRILL.turn ? this.off + dt : 0; i.block = this.off < DRILL.late; return i;
    }
    if (drill === 'shoot') { if (sees(u, me)) { if (this.wait <= 0) this.wait = DRILL.beat.shoot; i.fire = this.wait > DRILL.beat.shoot - 0.1; } return i; }
    if (this.hold > 0) { this.hold -= dt; i.melee = true; return i; }
    if (u.melee) return i; const reach = meleeReach(u, drill) * 0.85; if (d > reach) { if (home < DRILL.leash + 60) this.go(m, u, i, me); i.aim = to; return i; }
    if (this.wait <= 0 && !u.air) { this.wait = DRILL.beat[drill]; if (drill === 'light') i.light = true; else { this.hold = MELEE.hold + MELEE.heavy.wind + SMASH.time * 0.5; i.melee = true; } } return i;
  }
}

/** Says in a few words what the last hit did: `mine` for one of the player's, `theirs` for one against them. Healing a friend counts as one of the player's. Fire, poison and bleeding are left out, since they would write over the hit that began them. */
export function lately(events: Ev[], m: Match, me: Unit): { mine?: string; theirs?: string } {
  const said: { mine?: string; theirs?: string } = {}; let healed = 0; for (const e of events) {
    if (e.type === 'dmg' && !e.tick && e.by !== e.id && (e.by === me.id || e.id === me.id)) { const what = e.head ? 'Headshot' : e.melee ? 'Blow' : e.gun ? CLASSES[m.units[e.by]!.cls].gun.cuts ? 'Wind' : 'Shot' : 'Ability'; said[e.by === me.id ? 'mine' : 'theirs'] = `${what}, ${e.n} damage${e.fell ? ', a deadly one' : ''}`; }
    else if (e.type === 'heal') { if (e.by === me.id && e.id !== me.id && e.n > 0) healed += e.n; }
    else if (e.type === 'blocked' || e.type === 'deflect') { const b = m.units[e.type === 'blocked' ? e.by : e.id]!; said[b === me ? 'theirs' : 'mine'] = b.perf > 0 ? 'Perfect block' : b.broken > 0 ? 'Blocked, and the block broke' : `Blocked, ${Math.max(1, Math.round(e.n))} damage held`; }
  } /* One beam of Mary's can do both. */ if (healed) said.mine = said.mine ? `${said.mine}, healed ${healed}` : `Healed ${healed}`; return said;
}
