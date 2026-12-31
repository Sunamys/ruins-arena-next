// Online play without any browser parts, so tests can run it over a pretend bad connection.
// One player's browser (the host) runs the real match. Guests send their inputs, play ahead on their own copy so controls feel instant,
// and each time a snapshot arrives they go back to it and replay the inputs the host has not seen yet.
import { Match, TEAM_SIZE, def, idle, type Cls, type Ev, type Field, type Input, type Shot, type Slot, type Unit } from './sim.ts';
import { DEEDS, type Foe } from './green.ts';
import { Brain } from './bots.ts';

/** Raise this whenever messages or rules change, so an old page cannot join a new one. */
export const PROTO = 120;
/** Steps between snapshots (20 a second), and how many recent inputs each packet repeats in case earlier ones were lost. */
export const EVERY = 3, REPEAT = 5;
/** What the host takes from one guest: at most `queue` steps waiting (half a second), and packets at `rate` a step, with `burst` saved up for when either page has been stuck. A guest sends one a step. */
export const TAKES = { queue: 30, rate: 2, burst: 600, bytes: 1024, skip: 600 };
const CLS: Cls[] = ['orc', 'elf', 'human'], SLOT: Slot[] = ['q', 'e', 'r', 'c'], SHOT: Shot['kind'][] = ['gun', 'rime', 'venom', 'star', 'wave', 'slash'], PHASE = ['wind', 'strike', 'rec'] as const;
const KEYS = ['fire', 'melee', 'light', 'block', 'dash', 'crouch', 'jump', 'reload', 'q', 'e', 'r', 'c'] as const;

// ---- Packing. Positions keep full precision; timers and the like are rounded into two bytes.
class Out {
  v = new DataView(new ArrayBuffer(16384)); n = 0;
  u8(x: number) { this.v.setUint8(this.n, x); this.n += 1; } i8(x: number) { this.v.setInt8(this.n, x); this.n += 1; } u16(x: number) { this.v.setUint16(this.n, x); this.n += 2; } u32(x: number) { this.v.setUint32(this.n, x); this.n += 4; } f32(x: number) { this.v.setFloat32(this.n, x); this.n += 4; } f64(x: number) { this.v.setFloat64(this.n, x); this.n += 8; }
  /** A number rounded to one part in `k`. */
  fix(x: number, k: number) { this.v.setInt16(this.n, Math.max(-32767, Math.min(32767, Math.round(x * k)))); this.n += 2; }
  ids(a: number[]) { this.u8(a.length); for (const q of a) this.u8(q); }
  done() { return this.v.buffer.slice(0, this.n) as ArrayBuffer; }
}
class In {
  v: DataView; n = 0; constructor(b: ArrayBuffer) { this.v = new DataView(b); }
  u8() { return this.v.getUint8(this.n++); } i8() { return this.v.getInt8(this.n++); } u16() { this.n += 2; return this.v.getUint16(this.n - 2); } u32() { this.n += 4; return this.v.getUint32(this.n - 4); }
  f32() { this.n += 4; const x = this.v.getFloat32(this.n - 4); return Number.isFinite(x) ? x : 0; } f64() { this.n += 8; return this.v.getFloat64(this.n - 8); }
  fix(k: number) { this.n += 2; return this.v.getInt16(this.n - 2) / k; }
  ids() { return Array.from({ length: this.u8() }, () => this.u8()); }
}
function putInput(o: Out, i: Input) { o.u16(KEYS.reduce((b, k, n) => b | (i[k] ? 1 << n : 0), i.gust ? 1 << 15 : 0)); o.fix(i.mx, 10000); o.fix(i.my, 10000); o.f32(i.aim); o.fix(i.tx, 8); o.fix(i.ty, 8); o.f32(i.slope); if (i.gust) { o.f32(i.gust[0]); o.f32(i.gust[1]); } }
function getInput(d: In): Input { const b = d.u16(), i = idle(); KEYS.forEach((k, n) => { i[k] = !!(b & 1 << n); }); i.mx = d.fix(10000); i.my = d.fix(10000); i.aim = d.f32(); i.tx = d.fix(8); i.ty = d.fix(8); i.slope = d.f32(); if (b & 1 << 15) i.gust = [d.f32(), d.f32()]; return i; }

const FULL = ['spun', 'hp', 'tilt', 'x', 'y', 'z', 'vx', 'vy', 'vz', 'aim'] as const, BITS = ['alive', 'air', 'fast', 'rode', 'deep', 'dashNext', 'pOn', 'low', 'pend', 'bot', 'out', 'hop', 'glide', 'clean'] as const, SMALL = ['jumps', 'jab', 'form', 'flank', 'drN', 'kicked', 'venomBy', 'searBy', 'bleedBy', 'burnBy', 'flames'] as const, POINTS = ['ult', 'wardHp'] as const, CD = ['q', 'e', 'r', 'dash', 'air', 'block'] as const;
const ART = ['staff', 'counter', 'crit', 'under', 'rise'] as const;
const TIMES = ['squat', 'land', 'perf', 'rest', 'drop', 'rearm', 'ice', 'skim', 'wave', 'ride', 'off', 'after', 'broken', 'knees', 'ward', 'calm', 'respawn', 'safe', 'gcd', 'hold', 'jabT', 'want', 'block', 'pT', 'stam', 'flow', 'slide', 'stun', 'root', 'slow', 'hex', 'volley', 'sleep', 'stealth', 'trip', 'ultT', 'rush', 'dashT', 'airT', 'venom', 'bleed', 'bleedN', 'drT', 'reload', 'fireCd', 'rushDir', 'flung', 'spin', 'claim', 'blade', 'held', 'grab', 'spree', 'spring', 'blown', 'again', 'riposte', 'fool', 'burn', 'flame', 'lift'] as const;
const WISPS = ['x', 'y', 'vx', 'vy', 'gx', 'gy', 't', 'think', 'dir', 'calm'] as const;
const FOES = ['t', 'poise', 'hold', 'wait', 'rest', 'owes', 'mx', 'my', 'dir', 'hit'] as const;
const CLIMB = ['z1', 't', 'x0', 'y0', 'z0', 'x1', 'y1', 'cut'] as const;
function putUnit(o: Out, u: Unit) {
  for (const k of FULL) o.f32(u[k]); o.u16(BITS.reduce((b, k, n) => b | (u[k] ? 1 << n : 0), 0)); for (const k of SMALL) o.i8(u[k]); for (const k of POINTS) o.fix(u[k], 50); for (const k of TIMES) o.fix(u[k], 1000); for (const k of CD) o.fix(u.cd[k], 1000);
  o.u8(CLS.indexOf(u.cls)); o.u8(u.ammo); o.u16(u.k); o.u16(u.d); o.f32(u.healed); o.f32(u.barred); o.f32(u.dealt); o.f32(u.grail); putInput(o, u.prev);
  o.u8((u.cast ? 1 : 0) | (u.melee ? 2 : 0) | (u.climb ? 4 : 0) | (u.melee?.lit ? 8 : 0) | (u.melee?.way ? 16 : 0) | (u.melee?.worn ? 32 : 0) | (u.melee?.landed ? 64 : 0) | (u.melee?.art ? 128 : 0));
  if (u.cast) { o.u8(SLOT.indexOf(u.cast.slot)); o.fix(u.cast.t, 1000); o.fix(u.cast.dur, 1000); o.fix(u.cast.tx, 8); o.fix(u.cast.ty, 8); }
  if (u.melee) { const m = u.melee; o.u8((m.kind === 'heavy' ? 1 : 0) | PHASE.indexOf(m.phase) << 1 | (m.tgt !== undefined ? 8 : 0) | (m.dir !== undefined ? 16 : 0) | (m.power !== undefined ? 32 : 0) | (m.sky ? 64 : 0) | (m.top ? 128 : 0)); o.fix(m.t, 1000); o.ids(m.hit); if (m.tgt !== undefined) o.u8(m.tgt); if (m.dir !== undefined) { o.f32(m.dir); o.fix(m.v ?? 0, 10); o.f32(m.len ?? 0.08); if (m.kind === 'heavy') o.fix(m.cut === undefined ? -1 : m.cut, 1000); } if (m.power !== undefined) o.f32(m.power); if (m.art) o.u8(ART.indexOf(m.art)); if (m.way) o.u8((m.way === 's' ? 1 : 0) | (m.side === undefined ? 0 : m.side < 0 ? 2 : 4)); }
  if (u.climb) for (const k of CLIMB) o.f32(u.climb[k]);
  o.u8(u.foe ? u.foe.men | u.foe.aid << 4 : 0); if (u.foe) { const f = u.foe; o.u8(DEEDS.indexOf(f.act)); o.i8(f.at); o.u8((f.off ? 1 : 0) | (f.still ? 2 : 0) | (f.run ? 4 : 0)); for (const k of FOES) o.f64(f[k]); }
}
function getUnit(d: In, u: Unit) {
  for (const k of FULL) u[k] = d.f32(); const b = d.u16(); BITS.forEach((k, n) => { u[k] = !!(b & 1 << n); }); for (const k of SMALL) u[k] = d.i8(); for (const k of POINTS) u[k] = d.fix(50); for (const k of TIMES) u[k] = d.fix(1000); for (const k of CD) u.cd[k] = d.fix(1000);
  u.cls = CLS[d.u8()]!; u.ammo = d.u8(); u.k = d.u16(); u.d = d.u16(); u.healed = d.f32(); u.barred = d.f32(); u.dealt = d.f32(); u.grail = d.f32(); u.prev = getInput(d);
  const has = d.u8(); u.cast = has & 1 ? { slot: SLOT[d.u8()]!, t: d.fix(1000), dur: d.fix(1000), tx: d.fix(8), ty: d.fix(8) } : null;
  if (has & 2) { const q = d.u8(), m: NonNullable<Unit['melee']> = { kind: q & 1 ? 'heavy' : 'light', phase: PHASE[q >> 1 & 3]!, t: d.fix(1000), hit: d.ids() }; if (q & 8) m.tgt = d.u8(); if (q & 16) { m.dir = d.f32(); m.v = d.fix(10); m.len = d.f32(); if (q & 1) { const c = d.fix(1000); if (c >= 0) m.cut = c; } } if (q & 32) m.power = d.f32(); if (q & 64) m.sky = true; if (q & 128) m.top = true; if (has & 8) m.lit = true; if (has & 32) m.worn = true; if (has & 64) m.landed = true; if (has & 128) m.art = ART[d.u8()]!; if (has & 16) { const w = d.u8(); m.way = w & 1 ? 's' : 'n'; if (w & 6) m.side = w & 2 ? -1 : 1; } u.melee = m; } else u.melee = null;
  u.climb = has & 4 ? Object.fromEntries(CLIMB.map(k => [k, d.f32()])) as unknown as Unit['climb'] : null;
  const men = d.u8(); if (men) { const act = DEEDS[d.u8()]!, at = d.i8(), q = d.u8(); u.foe = { men: men & 15, aid: men >> 4, act, at, off: !!(q & 1), still: !!(q & 2), run: !!(q & 4), ...Object.fromEntries(FOES.map(k => [k, d.f64()])) } as Foe; } else u.foe = null;
}
const FIELD: Field['kind'][] = ['dawn', 'slab', 'lake'];
/** The whole match in about two kilobytes. `ack` is the last input of the receiving guest that the match has used. */
export function pack(m: Match, tick: number, ack: number): ArrayBuffer {
  const o = new Out(); o.u32(tick); o.u32(ack); o.u32(m.seed); o.f64(m.time); o.u8((m.over ? 1 : 0) | (m.ffa ? 2 : 0) | (m.quick ? 4 : 0) | m.quest << 4); o.u8(m.score.length); for (const s of m.score) o.f64(s); o.f64(m.goal); o.f64(m.pace); { const w = m.wisp; o.i8(w.owner); for (const k of WISPS) o.f64(w[k]); }
  o.u8(m.units.length); for (const u of m.units) putUnit(o, u);
  const shots = m.shots.slice(-150); o.u8(shots.length); for (const s of shots) { o.f32(s.x); o.f32(s.y); o.f32(s.z); o.f32(s.sl); o.fix(s.vx, 10); o.fix(s.vy, 10); o.fix(s.left, 10); o.fix(s.dmg, 50); o.u8(s.team | SHOT.indexOf(s.kind) << 4 | (s.alt ? 128 : 0)); o.u8(s.by); o.ids(s.hit); if (s.kind === 'slash') o.u8(s.cut ?? 0); }
  const fields = m.fields.slice(-100); o.u8(fields.length); for (const f of fields) { o.u8(f.team | FIELD.indexOf(f.kind) << 4); o.u8(f.by); o.f32(f.x); o.f32(f.y); o.f32(f.z); o.fix(f.r, 10); o.fix(f.t, 1000); o.fix(f.arm, 1000); o.fix(f.a ?? 0, 1000); o.u16(f.hit ?? 0); }
  return o.done();
}
export const stamp = (b: ArrayBuffer) => { const v = new DataView(b); return { tick: v.getUint32(0), ack: v.getUint32(4) }; };
/** Set a match to what a snapshot says. Units stay the same objects, so the drawing code can hold on to them. */
export function unpack(b: ArrayBuffer, m: Match) {
  const d = new In(b); d.u32(); d.u32(); m.seed = d.u32(); m.time = d.f64(); { const q = d.u8(); m.over = !!(q & 1); m.ffa = !!(q & 2); m.quick = !!(q & 4); m.quest = q >> 4; } m.score = Array.from({ length: d.u8() }, () => d.f64()); m.goal = d.f64(); m.pace = d.f64(); { const w = m.wisp; w.owner = d.i8(); for (const k of WISPS) w[k] = d.f64(); }
  const n = d.u8(); if (n !== m.units.length) throw Error('Different line-up'); for (const u of m.units) getUnit(d, u);
  m.shots = Array.from({ length: d.u8() }, () => { const s = { x: d.f32(), y: d.f32(), z: d.f32(), sl: d.f32(), vx: d.fix(10), vy: d.fix(10), left: d.fix(10), dmg: d.fix(50) }, q = d.u8(); const kind = SHOT[q >> 4 & 7]!; return { ...s, team: q & 15, kind, by: d.u8(), hit: d.ids(), ...(q & 128 ? { alt: true } : {}), ...(kind === 'slash' ? { cut: d.u8() } : {}) }; });
  m.fields = Array.from({ length: d.u8() }, (): Field => { const q = d.u8(); return { team: q & 15, kind: FIELD[q >> 4] ?? 'fire', by: d.u8(), x: d.f32(), y: d.f32(), z: d.f32(), r: d.fix(10), t: d.fix(1000), arm: d.fix(1000), a: d.fix(1000), hit: d.u16() }; });
}
/** The newest inputs, oldest first. `seq` numbers the last one. */
export function packInputs(seq: number, list: Input[]): ArrayBuffer { const o = new Out(); o.u32(seq); o.u8(list.length); for (const i of list) putInput(o, i); return o.done(); }
export function unpackInputs(b: ArrayBuffer): { seq: number; list: Input[] } { const d = new In(b), seq = d.u32(), n = Math.min(16, d.u8()); return { seq, list: Array.from({ length: n }, () => getInput(d)) }; }
/** What the host will see after packing, so a guest's own copy plays the very same input. */
export const rounded = (i: Input): Input => unpackInputs(packInputs(0, [i])).list[0]!;

// ---- Who is playing
export interface Player { id: string; name: string; team: 0 | 1; cls: Cls; /** Known only to them and the host: a new connection has a new id, and this says that it is the same person. Never sent to others (`shown`). */ key?: string }
/** The people in a lobby as everyone may see them. */
export const shown = (l: Player[]): Player[] => l.map(({ id, name, team, cls }) => ({ id, name, team, cls }));
export const isKey = (k: unknown): k is string => typeof k === 'string' && /^[a-z0-9]{16,40}$/.test(k);
/** How the host has the match played. In a free for all the first number of `bots` counts for everyone. */
export interface Rules { ffa: boolean; quick: boolean; /** The Green Knight, and how many people face him. */ quest?: number; /** Practice, which is never online. */ yard?: boolean }
export const PLAIN: Rules = { ffa: false, quick: false };
export interface Seat { team: number; name: string; cls: Cls; bot: boolean; out?: boolean }
/** The most bots each team may have. They only ever fill places people leave open. */
export type Bots = [number, number];
export const FULL_TEAMS: Bots = [TEAM_SIZE, TEAM_SIZE];
export const cleanName = (s: unknown) => (typeof s === 'string' ? s : '').replace(/[^\p{L}\p{N} '._-]/gu, '').trim().slice(0, 14) || 'Friend';
export const isCls = (c: unknown): c is Cls => CLS.includes(c as Cls);
export const NAMES = ['Bramble', 'Sorrel', 'Yarrow', 'Thistle', 'Clover', 'Tansy', 'Rook', 'Fennel', 'Burdock', 'Nettle', 'Hazel', 'Moss'];
/** The classes bots take to fill a team: whatever it has fewest of, so every team ends up with a mix. */
export function fill(have: Cls[], size = TEAM_SIZE): Cls[] { const all = [...have], out: Cls[] = []; while (all.length < size) { const c = CLS.map(k => ({ k, n: all.filter(q => q === k).length })).sort((a, b) => a.n - b.n)[0]!.k; all.push(c); out.push(c); } return out; }
/** People first, then bots, then empty slots, on each team. `who` holds each seat's player id, or null for a bot. */
export function lineUp(players: Player[], bots: Bots = FULL_TEAMS, ffa = false, quest = false): { seats: Seat[]; who: (string | null)[] } {
  const seats: Seat[] = [], who: (string | null)[] = []; let n = 0;
  /* Against the Green Knight everyone stands on one side, with as many bots as the first number of `bots` says, and he is alone on the other. */ if (quest) { for (const q of players.slice(0, TEAM_SIZE)) { seats.push({ team: 0, name: q.name, cls: q.cls, bot: false }); who.push(q.id); } for (const cls of fill(seats.map(q => q.cls), Math.min(TEAM_SIZE, seats.length + bots[0]))) { seats.push({ team: 0, name: NAMES[n++ % NAMES.length]!, cls, bot: true }); who.push(null); } while (seats.length < TEAM_SIZE) { seats.push({ team: 0, name: '', cls: 'orc', bot: true, out: true }); who.push(null); } seats.push({ team: 1, name: 'The Green Knight', cls: 'orc', bot: true }); who.push(null); return { seats, who }; }
  if (ffa) { const all = TEAM_SIZE * 2, p = players.slice(0, all); for (const q of p) { seats.push({ team: seats.length, name: q.name, cls: q.cls, bot: false }); who.push(q.id); } for (const cls of fill(p.map(q => q.cls), Math.min(all, p.length + bots[0]))) { seats.push({ team: seats.length, name: NAMES[n++ % NAMES.length]!, cls, bot: true }); who.push(null); } while (seats.length < all) { seats.push({ team: seats.length, name: '', cls: 'orc', bot: true, out: true }); who.push(null); } return { seats, who }; }
  for (const team of [0, 1] as const) { const p = players.filter(q => q.team === team).slice(0, TEAM_SIZE); for (const q of p) { seats.push({ team, name: q.name, cls: q.cls, bot: false }); who.push(q.id); } for (const cls of fill(p.map(q => q.cls), Math.min(TEAM_SIZE, p.length + bots[team]))) { seats.push({ team, name: NAMES[n++ % NAMES.length]!, cls, bot: true }); who.push(null); } while (seats.length < TEAM_SIZE * (team + 1)) { seats.push({ team, name: '', cls: 'orc', bot: true, out: true }); who.push(null); } }
  return { seats, who };
}
export function build(seats: Seat[], seed: number, rules: Rules = PLAIN) { const m = new Match(seed).rules(rules); for (const s of seats) { const u = m.add(s.team, s.cls, s.name, s.bot); if (s.out) m.vacate(u); } m.events = []; return m; }

// ---- Host side
interface Line { queue: Input[]; got: number; used: number; last: Input; quiet: number; spare: number; t: number; /** Packets it may still send for now. */ may: number; /** The last number that lay too far ahead. */ far: number }
/** What is somebody's own on the scores. */
const DONE = ['k', 'd', 'healed', 'barred', 'dealt', 'grail'] as const;
interface Past extends Record<typeof DONE[number], number> { id: number; team: number; score: number; /** The share of their health they had. */ hp: number; alive: boolean; lift: number; x: number; y: number; z: number }
export class HostGame {
  match: Match; who: (string | null)[]; tick = 0; private brains: Brain[]; private lines = new Map<string, Line>(); private skill: number; private bots: Bots;
  constructor(players: Player[], skill: number, seed: number, bots: Bots = FULL_TEAMS, rules: Rules = PLAIN) { if (rules.quest) rules = { ...rules, ffa: false, quest: Math.max(1, Math.min(TEAM_SIZE, players.length)) }; const l = lineUp(players, bots, rules.ffa, !!rules.quest); this.bots = bots; this.match = build(l.seats, seed, rules); this.who = l.who; this.skill = skill; this.brains = l.seats.map(s => this.brain()); for (const q of players) this.keys.set(q.id, this.known(q)); for (const id of l.who) if (id) this.open(id); if (rules.quest) this.men(); }
  /** How this match is played, for whoever arrives. */ get rules(): Rules { const { ffa, quick, quest } = this.match; return quest ? { ffa, quick, quest } : { ffa, quick }; }
  /** What everyone who left had done, so that whoever comes back goes on from there: with their own scores, and against the Green Knight as hurt or fallen as they were. */ private gone = new Map<string, Past>(); private keys = new Map<string, string>();
  /** Everyone sees the ids, so an id must never pass for somebody's key. */ private known(p: Player) { return p.key ? 'key ' + p.key : 'id ' + p.id; }
  /** The team somebody was on before they left, if they were here and teams are to be chosen. */ side(key: string | undefined): 0 | 1 | undefined { const was = key && !this.match.ffa && !this.match.quest ? this.gone.get('key ' + key) : undefined; return was?.team as 0 | 1 | undefined; }
  private men() { const n = this.match.units.filter(u => u.team === 0 && !u.out).length; this.match.crowd(n, n - this.who.filter(Boolean).length); }
  private brain() { return new Brain(this.skill); }
  private open(id: string) { this.lines.set(id, { queue: [], got: 0, used: 0, last: idle(), quiet: 0, spare: 99, t: 0, may: TAKES.burst, far: 0 }); }
  seats(): Seat[] { return this.match.units.map(u => ({ team: u.team, name: u.name, cls: u.cls, bot: u.bot, out: u.out })); }
  /** Someone arrives mid-match and takes an empty slot on their team, or else a bot's place. Returns the seat, or -1 if the team is full of people. */
  join(p: Player): number {
    const had = this.who.indexOf(p.id); if (had >= 0) return had; const m = this.match, key = this.known(p), was = this.gone.get(key);
    const spots = m.units.filter(u => (m.ffa || u.team === (m.quest ? 0 : p.team)) && this.who[u.id] === null), u = spots.find(q => q.id === was?.id) ?? spots.find(q => q.out) ?? spots.find(q => q.cls === p.cls) ?? spots[0]; if (!u) return -1;
    this.who[u.id] = p.id; this.keys.set(p.id, key); this.gone.delete(key); m.seat(u, p.cls, p.name, false); this.open(p.id); if (m.quest) this.men(); if (!was) return u.id;
    for (const k of DONE) u[k] = was[k]; if (m.ffa) m.score[u.team] = was.score; else if (was.team !== u.team) u.grail = 0; // the other team keeps what they brought it
    if (m.quest) { u.hp *= was.hp; if (!was.alive) Object.assign(u, { hp: 0, alive: false, respawn: 4.5, lift: was.lift, x: was.x, y: was.y, z: was.z }); } return u.id;
  }
  /** Someone picks another class during the match. */
  change(id: string, cls: Cls) { const n = this.who.indexOf(id); if (n >= 0) this.match.change(this.match.units[n]!, cls); }
  /** A bot takes over from someone who left, or the slot goes empty if their team already has all the bots it may have. */
  leave(id: string) { const n = this.who.indexOf(id); this.lines.delete(id); if (n < 0) return; this.who[n] = null; const u = this.match.units[n]!; /* Once it is over the scores stay as they are. */ if (!this.match.over) { const { team, alive, lift, x, y, z } = u; this.gone.set(this.keys.get(id)!, { ...Object.fromEntries(DONE.map(k => [k, u[k]])) as Record<typeof DONE[number], number>, id: n, team, alive, lift, x, y, z, score: this.match.score[team] ?? 0, hp: u.hp / def(u).hp }); this.match.fresh(u); /* A bot that takes over somebody lying there has fallen once. */ if (this.match.quest && !alive) u.d = 1; } if (this.match.units.filter((q, i) => (this.match.ffa || q.team === u.team) && !q.out && !q.foe && this.who[i] === null).length > this.bots[this.match.ffa ? 0 : u.team as 0 | 1]) { this.match.vacate(u); this.men(); return; } const used = new Set(this.match.units.map(q => q.name)); u.bot = true; u.name = NAMES.find(q => !used.has(q)) ?? 'Bot'; this.brains[n] = this.brain(); this.men(); }
  receive(id: string, b: ArrayBuffer) {
    const l = this.lines.get(id); if (!l || b.byteLength > TAKES.bytes || l.may < 1) return; l.may--; let p; try { p = unpackInputs(b); } catch { return; } const first = p.seq - p.list.length + 1;
    /* A number far ahead is junk, unless the next one follows on from it: then the line was dead for a while, and we go on from there. */ if (p.seq > l.got + TAKES.skip) { const on = p.seq > l.far && p.seq <= l.far + 60; l.far = p.seq; if (!on) return; }
    p.list.forEach((i, n) => { if (first + n > l.got) { l.got = first + n; l.queue.push(i); if (l.queue.length > TAKES.queue) this.merge(l.queue); } });
  }
  /** The two oldest steps become one, and no key press is lost. */
  private merge(q: Input[]) { const a = q.shift()!, b = q[0]!; q[0] = { ...b }; for (const k of KEYS) q[0][k] = a[k] || b[k]; }
  /** One input per step. An empty queue repeats the last one; a queue that stays longer than it needs to is shortened without losing a key press. */
  private next(l: Line): Input {
    l.may = Math.min(TAKES.burst, l.may + TAKES.rate);
    if (!l.queue.length) { l.spare = 0; if (++l.quiet > 30) l.last = { ...idle(), aim: l.last.aim }; return l.last; }
    l.quiet = 0; l.last = l.queue.shift()!; const merge = () => { const a = l.last, b = l.queue.shift()!; l.last = { ...b }; for (const k of KEYS) l.last[k] = a[k] || b[k]; };
    l.spare = Math.min(l.spare, l.queue.length); if (l.queue.length > 10) merge(); else if (++l.t >= 60) { if (l.spare > 1 && l.queue.length) merge(); l.t = 0; l.spare = 99; }
    l.used = l.got - l.queue.length; return l.last;
  }
  /** Advance one step. `mine` is the input of the player on this machine, whose id is `me`. */
  step(me: string, mine: () => Input) { const m = this.match; m.step(m.units.map((u, i) => { const id = this.who[i]; return id === null ? u.foe ? idle() : this.brains[i]!.decide(m, u) : id === me ? mine() : this.next(this.lines.get(id!)!); })); this.tick++; }
  snapshot(id: string) { return pack(this.match, this.tick, this.lines.get(id)?.used ?? 0); }
}

// ---- Guest side
/** What your own fighter does shows at once from your own copy; everything else waits for the host's word. */
const OWN = new Set<Ev['type']>(['shot', 'beam', 'swing', 'smash', 'slash', 'star', 'jump', 'airdash', 'land', 'wave', 'ride', 'kick', 'slide', 'mantle', 'vault', 'deny']);
/** A beam turned back hangs on somebody else's shot, so it waits for the host as well. */
const own = (e: Ev) => OWN.has(e.type) && !(e.type === 'beam' && e.back);
export class GuestGame {
  match: Match; me: number; seq = 0; /** How far each fighter is drawn from where they really are, fading to nothing, so corrections glide instead of jumping. */ off: { x: number; y: number; z: number }[]; /** Where everyone was drawn one step ago. */ prev: { x: number; y: number; z: number }[] = []; private pending: Input[] = []; private fresh: ArrayBuffer | null = null; private seen = 0; private heard: Ev[] = [];
  constructor(seats: Seat[], me: number, rules: Rules = PLAIN) { this.match = build(seats, 1, rules); this.me = me; this.off = seats.map(() => ({ x: 0, y: 0, z: 0 })); }
  receive(b: ArrayBuffer) { if (b.byteLength < 8) return; const { tick } = stamp(b); if (tick > this.seen) { this.seen = tick; this.fresh = b; } }
  hear(e: Ev[]) { this.heard.push(...e.filter(q => !(own(q) && 'id' in q && q.id === this.me) && q.type !== 'deny')); }
  roster(seats: Seat[]) { seats.forEach((s, i) => { const u = this.match.units[i]; if (u) { u.name = s.name; u.cls = s.cls; u.bot = s.bot; } }); }
  /** Everyone at once, us with our own keys and the rest carrying on as they were. */
  private ahead(i: Input) { const m = this.match; m.step(m.units.map(u => u.id === this.me ? i : u.prev)); m.over = false; }
  /* Playing ahead, a guest may see the end coming, or hear of it in a snapshot first. The match only stops here once the host has said so, or the page would stop before it is told, and never show who won. */
  /** Advance one step and return the packet to send. */
  step(raw: Input): ArrayBuffer {
    const m = this.match, i = rounded(raw);
    if (this.fresh) {
      const was = m.units.map(u => ({ x: u.x, y: u.y, z: u.z, alive: u.alive })), { ack } = stamp(this.fresh); try { unpack(this.fresh, m); } catch { /* damaged: wait for the next one */ } m.over = false; this.fresh = null;
      this.pending = this.pending.slice(Math.max(0, this.pending.length - (this.seq - ack))); for (const p of this.pending) this.ahead(p);
      m.units.forEach((u, n) => { const o = this.off[n]!, w = was[n]!; o.x += w.x - u.x; o.y += w.y - u.y; o.z += w.z - u.z; /* A hard shove over a bad line can be 200 off, and glides too. */ if (Math.hypot(o.x, o.y) > 260 || Math.abs(o.z) > 120 || !w.alive || !u.alive) o.x = o.y = o.z = 0; });
    }
    this.prev = m.units.map((u, n) => { const o = this.off[n]!; return { x: u.x + o.x, y: u.y + o.y, z: u.z + o.z }; });
    m.events = []; this.seq++; this.pending.push(i); if (this.pending.length > 60) this.pending.shift(); this.ahead(i);
    m.events = [...m.events.filter(e => own(e) && 'id' in e && e.id === this.me), ...this.heard]; if (this.heard.some(e => e.type === 'over')) m.over = true; this.heard = [];
    for (const o of this.off) { o.x *= 0.86; o.y *= 0.86; o.z *= 0.86; }
    return packInputs(this.seq, this.pending.slice(-REPEAT));
  }
}
/** Events travel as text; this trims the numbers. */
export const lean = (e: Ev[]) => JSON.parse(JSON.stringify(e, (k, v) => typeof v === 'number' && k !== 'dx' && k !== 'dy' && k !== 'sl' ? Math.round(v * 100) / 100 : v)) as Ev[];
