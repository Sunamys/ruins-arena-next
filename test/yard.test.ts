// The practice yard: its rules, and who stands in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES, HARM, LEDGE, Match, R, STONES, YARD, edgeOf, floorAt, idle, type Cls, type Ev, type Input } from '../src/sim.ts';
import { CAST, Partner, lately, type Drill } from '../src/yard.ts';
const yard = (drill: Drill = 'light', cls: Cls = 'orc') => { const m = new Match(7).rules({ yard: true }), me = m.add(0, cls, 'You', false), minds = CAST.map(c => { m.add(c.part === 'friend' ? 0 : 1, c.cls, c.name, true); return new Partner(c.part, () => drill); }); m.spare = m.brim = true; m.events = [];
  const all: Ev[] = [], run = (s: number, f: (i: Input) => void = () => {}, each: () => void = () => {}) => { for (let k = 0; k < s * 60; k++) { const i = { ...idle(), aim: me.aim }; f(i); m.step([i, ...minds.map((q, n) => q.decide(m, m.units[n + 1]!))]); all.push(...m.events); each(); m.events = []; } }; return { m, me, run, all, still: m.units[1]!, moves: m.units[2]!, fights: m.units[3]!, friend: m.units[4]! }; };

test('everyone has room to stand at their place', () => { new Match().enter(); for (const p of YARD.at) { assert.equal(floorAt(p.x, p.y, 0), 0); for (const s of STONES) if (!s.lo && s.top > LEDGE) { const e = edgeOf(s, p.x, p.y); assert.ok(Math.hypot(e.x - p.x, e.y - p.y) > R * 2, `${p.x} ${p.y}`); } } });

test('practice never ends and has no Grail', () => { const { m, run } = yard(); m.time = 5000; const { x, y } = m.wisp; run(20); assert.equal(m.over, false); assert.ok(!m.chase); assert.deepEqual([m.wisp.x, m.wisp.y, ...m.score], [x, y, 0, 0]); });

test('left alone, one stands, one goes up and down and hops, and nobody comes for you', () => {
  const { run, still, moves, fights, all } = yard(); let lo = 9e9, hi = 0, up = 0; run(12, undefined, () => { lo = Math.min(lo, moves.y); hi = Math.max(hi, moves.y); up = Math.max(up, moves.z); });
  assert.deepEqual([still.x, still.y, fights.x, fights.y], [YARD.at[1]!.x, YARD.at[1]!.y, YARD.at[3]!.x, YARD.at[3]!.y]); assert.ok(hi - lo > 150 && hi - lo < 300, `${lo} ${hi}`); assert.ok(up > 30, `${up}`); assert.ok(!all.some(e => e.type === 'dmg'));
});

for (const drill of ['light', 'heavy', 'shoot'] as const) test(`the one who fights back does only this: ${drill}`, () => {
  const { me, run, all, fights } = yard(drill); for (let k = 0; k < 5; k++) { /* A charged blow throws one out of its reach: step back in. */ Object.assign(me, { x: 1100, y: 990, vx: 0, vy: 0 }); run(4); } const hits = all.filter(e => e.type === 'dmg' && e.id === me.id), swings = all.filter(e => e.type === 'swing' && e.id === fights.id);
  assert.ok(hits.length >= 3 && hits.length < 18, `${hits.length} hits`); if (drill === 'shoot') { assert.equal(swings.length, 0); assert.ok(hits.every(e => e.type === 'dmg' && e.gun)); } else { assert.ok(swings.length >= 3); assert.ok(swings.every(e => e.type === 'swing' && e.heavy === (drill === 'heavy') && !e.sky)); assert.ok(hits.every(e => e.type === 'dmg' && e.melee)); }
  Object.assign(me, { x: 1300, y: 1420, z: 0 }); run(6); assert.ok(Math.hypot(fights.x - YARD.at[3]!.x, fights.y - YARD.at[3]!.y) < 20, 'and goes back when you leave');
});

test('the one who only blocks turns to face you, a moment late', () => {
  const { me, run, fights, all } = yard('block'); Object.assign(me, { x: 1060, y: 990 }); run(1); assert.ok(fights.block > 0); const was = fights.aim; Object.assign(me, { x: 1060, y: 760 }); run(0.3); assert.equal(fights.aim, was, 'time to get behind it'); run(3); assert.ok(fights.block > 0); assert.ok(Math.sin(fights.aim) < -0.9, 'then it faces the other way'); assert.ok(!all.some(e => e.type === 'swing'));
});

test('nobody dies while that is chosen, and they do when it is not', () => {
  const { m, me, still, all, run } = yard(); m.hurt(still, me.id, 9999, true); assert.ok(still.alive); assert.equal(still.hp, CLASSES[still.cls].hp); assert.ok(m.events.some(e => e.type === 'dmg' && e.fell)); assert.match(lately(m.events, m, me).mine!, /a deadly one/); assert.equal(still.d, 0);
  m.hurt(still, me.id, 100 * HARM, true); assert.ok(still.hp < CLASSES[still.cls].hp); run(YARD.mend + 0.2); assert.equal(still.hp, CLASSES[still.cls].hp, 'whole again after a moment');
  m.spare = false; m.hurt(still, me.id, 9999, true); assert.ok(!still.alive); run(5); assert.ok(still.alive); assert.deepEqual([still.x, still.y], [YARD.at[1]!.x, YARD.at[1]!.y]); assert.ok(all.length);
});

test('ultimates and cooldowns are switches of their own', () => {
  const { m, me, run } = yard(); run(0.1); assert.equal(me.ult, 100); m.brim = false; me.ult = 10; me.cd.q = 5; run(0.1); assert.ok(me.ult < 11 && me.cd.q > 4); m.quick = true; run(0.1); assert.ok(me.ult < 11, 'no cooldowns, but the ultimate still charges'); assert.equal(me.cd.q, 0);
});

test('a new class comes at once, on the spot', () => { const { m, me } = yard(); Object.assign(me, { x: 1200, y: 1300 }); m.change(me, 'elf'); assert.equal(me.cls, 'elf'); assert.deepEqual([me.x, me.y, me.hp], [1200, 1300, CLASSES.elf.hp]); });

test('the last hit is told in a few words', () => {
  const { m, me, still } = yard(), dmg = { type: 'dmg', id: still.id, by: me.id, n: 37, x: 0, y: 0, melee: false, gun: true, head: false } as const; me.cls = 'elf';
  assert.equal(lately([dmg], m, me).mine, 'Shot, 37 damage'); assert.equal(lately([{ ...dmg, head: true }], m, me).mine, 'Headshot, 37 damage'); assert.deepEqual(lately([{ ...dmg, tick: true }], m, me), {}); assert.equal(lately([{ ...dmg, id: me.id, by: 3, gun: false, melee: true }], m, me).theirs, 'Blow, 37 damage');
  const held = { type: 'blocked', id: 3, by: me.id, crush: false, saved: -1, x: 0, y: 0, what: 'sword', n: 20 } as unknown as Ev; assert.equal(lately([held], m, me).theirs, 'Blocked, 20 damage held'); me.perf = 0.1; assert.equal(lately([held], m, me).theirs, 'Perfect block');
});

test('Mary and Lilith can be practiced with too', () => { for (const c of ['elf', 'human'] as const) { const { me, run, still, all } = yard('light', c); run(4, i => { i.aim = Math.atan2(still.y - me.y, still.x - me.x); i.fire = true; i.tx = still.x; i.ty = still.y; }); assert.ok(all.some(e => e.type === 'dmg' && e.id === still.id && e.by === me.id)); } });

test('the friend stays hurt, can be healed, and is hurt again a while later', () => {
  const { m, me, run, all, friend } = yard('light', 'human'), low = CLASSES[friend.cls].hp * YARD.hurt; run(12); assert.equal(friend.hp, low, 'does not mend alone'); assert.deepEqual([friend.team, friend.x, friend.y], [0, YARD.at[4]!.x, YARD.at[4]!.y]);
  run(1.5, i => { i.aim = Math.atan2(friend.y - me.y, friend.x - me.x); i.fire = true; }); const h = all.find(e => e.type === 'heal' && e.id === friend.id && e.by === me.id)!; assert.ok(h, 'her beam heals'); assert.match(lately([h], m, me).mine!, /^Healed \d+$/); assert.match(lately([h, { type: 'dmg', id: 1, by: me.id, n: 18, x: 0, y: 0, melee: false, gun: true, head: false }], m, me).mine!, /^Shot, 18 damage, healed \d+$/, 'one beam can do both'); const up = friend.hp; assert.ok(up > low); run(2); assert.equal(friend.hp, up, 'it lasts long enough to be seen'); run(3); assert.equal(friend.hp, low);
  me.cd.e = 0; run(1.5, i => { i.aim = Math.atan2(friend.y - me.y, friend.x - me.x); i.e = true; i.tx = friend.x; i.ty = friend.y; }); assert.ok(friend.hp > low, 'and so does Pray'); m.hurt(friend, 3, 9999, true); assert.ok(friend.alive);
});
