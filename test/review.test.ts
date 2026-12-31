// What the technical review of 31 December 2026 found, each with a check that would find it again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FIXED, HEFT, Match, def, STONES, W, floorAt, idle, ray, turn, type Input } from '../src/sim.ts';
import { GuestGame, HostGame, TAKES, build, lineUp, pack, packInputs, shown, unpack, type Player } from '../src/net.ts';
import { Brain } from '../src/bots.ts';
import { RING, Rate, SPAN } from '../src/rate.ts';
import { EASE, Ease } from '../src/ease.ts';
const people: Player[] = [{ id: 'host', name: 'Ann', team: 0, cls: 'orc' }, { id: 'g1', name: 'Bo', team: 1, cls: 'elf' }];

test('the Grail turns the same way on both halves of the map', () => {
  let n = 0; for (let k = 0; k < 300; k++) {
    const x = 500 + k * 397 % 1500, y = 600 + k * 211 % 1700, dir = k * 0.77, gx = 400 + k * 173 % 1700, gy = 500 + k * 311 % 1900, dx = k * 53 % 240 - 120, dy = k * 97 % 240 - 120;
    const go = (s: 1 | -1) => { const m = new Match(5), f = (v: number) => s > 0 ? v : W - v, u = m.add(s > 0 ? 0 : 1, 'orc', '', false); m.time = 5; Object.assign(u, { x: f(x + dx), y: y + dy }); Object.assign(m.wisp, { x: f(x), y, gx: f(gx), gy, t: 9, think: 0, dir: s > 0 ? dir : Math.PI - dir, vx: 0, vy: 0 }); m.step([idle()]); return m.wisp.dir; };
    if (Math.abs(turn(go(1), Math.PI - go(-1))) < 1e-6) n++;
  } assert.ok(n >= 297, `${n} of 300 are mirrored`); // the rest are exact ties between two ways
});

test('Arthur’s ride points the same way for guests, however often he has turned round', () => {
  for (const turns of [7, -7]) { const h = new HostGame(people, 0.5, 9), u = h.match.units[0]!, aim = turns * Math.PI * 2 + 0.6; Object.assign(u, { aim, safe: 0 }); let rode = 0;
    for (let i = 0; i < 60; i++) { h.step('host', () => ({ ...idle(), aim: aim + i * 0.01, q: i === 5 })); if (u.rush <= 0) continue; rode++; const c = build(h.seats(), 5); unpack(pack(h.match, h.tick, 0), c); assert.ok(Math.abs(turn(c.units[0]!.rushDir, u.rushDir)) < 0.002); assert.ok(Math.abs(turn(u.rushDir, aim)) < 0.7, 'and it goes where he looks'); } assert.ok(rode > 20); }
});

test('a guest cannot pile up work for the host, and no key press is lost when steps are put together', () => {
  const h = new HostGame(people, 0.5, 3), lines = (h as unknown as { lines: Map<string, { queue: Input[]; got: number; may: number }> }).lines, l = lines.get('g1')!; let seq = 0;
  const send = (n: number, o: Partial<Input> = {}) => { for (let i = 0; i < n; i++) h.receive('g1', packInputs(++seq, [{ ...idle(), ...o }])); };
  send(1, { jump: true }); send(200); assert.ok(l.queue.length <= TAKES.queue); assert.ok(l.queue[0]!.jump, 'the press at the start is still there');
  send(5000); assert.equal(l.may, 0); const got = l.got; send(10); assert.equal(l.got, got, 'past its share a guest is not heard'); for (let i = 0; i < 60; i++) h.step('host', idle); seq = got; send(1); assert.equal(l.got, got + 1, 'and is heard again soon');
  const big = new Uint8Array(TAKES.bytes + 1); new DataView(big.buffer).setUint32(0, got + 2); big[4] = 1; h.receive('g1', big.buffer); assert.equal(l.got, got + 1, 'too long');
});

test('a guest is heard again after a long gap in the line, and one wild number changes nothing', () => {
  const h = new HostGame(people, 0.5, 3), n = h.who.indexOf('g1'), g = new GuestGame(h.seats(), n), go = (k: number, on: boolean) => { for (let i = 0; i < k; i++) { h.step('host', idle); const p = g.step({ ...idle(), my: 1 }); if (on) h.receive('g1', p); if (on && i % 3 === 0) g.receive(h.snapshot('g1')); } };
  const got = () => (h as unknown as { lines: Map<string, { got: number }> }).lines.get('g1')!.got; go(60, true); assert.ok(got() >= 60); h.receive('g1', packInputs(4e9, [idle()])); assert.equal(got(), 60); go(900, false); go(10, true); assert.equal(got(), 970);
});

test('two matches side by side keep to their own stones', () => {
  const play = (quest: number, seed: number) => { const m = new Match(seed).rules({ quest }); m.add(0, 'orc', '', false); m.add(1, quest ? 'orc' : 'elf', '', true); return { m, b: new Brain(0.5) }; };
  const raise = { ...idle(), r: true }, go = (p: ReturnType<typeof play>, i: number) => { const u = p.m.units[0]!; if (i === 0) Object.assign(u, { safe: 0 }); p.m.step([{ ...raise, r: i < 30, tx: u.x + Math.cos(u.aim) * 160, ty: u.y + Math.sin(u.aim) * 160, aim: u.aim }, p.m.quest ? idle() : p.b.decide(p.m, p.m.units[1]!)]); }, state = (p: ReturnType<typeof play>) => { p.m.enter(); return JSON.stringify([p.m.units, p.m.wisp, STONES, FIXED]); };
  const alone = [play(0, 4), play(1, 4), play(0, 9)]; for (const p of alone) for (let i = 0; i < 240; i++) go(p, i); const want = alone.map(state);
  const both = [play(0, 4), play(1, 4), play(0, 9)]; for (let i = 0; i < 240; i++) for (const p of both) go(p, i); assert.deepEqual(both.map(state), want);
  both[0]!.m.enter(); assert.equal(STONES.length, FIXED + 1, 'its own raised stone'); const s = STONES[FIXED]!; assert.ok(floorAt(s.x, s.y, 999) > 60); const far = ray(s.x - 90, s.y, 1, 0, 400, 0, 20); assert.ok(far < 120); new Match(1); assert.equal(STONES.length, FIXED); assert.equal(floorAt(s.x, s.y, 999), 0);
});

test('the scores say who brought the points, and guests who come late know all of it', () => {
  const h = new HostGame(people, 0.6, 21), m = h.match; for (let i = 0; i < 60 * 90; i++) h.step('host', idle);
  for (const t of [0, 1]) { const sum = m.units.filter(u => u.team === t).reduce((s, u) => s + u.grail, 0); assert.ok(sum > 0 && sum <= m.score[t]! + 1e-6, `${sum} of ${m.score[t]}`); assert.ok(m.score[t]! - sum < 5, 'all but the points for a friend’s death'); }
  assert.ok(m.units.some(u => u.dealt > 100)); const late = new GuestGame(h.seats(), 5); unpack(h.snapshot('g1'), late.match); for (const u of m.units) { const o = late.match.units[u.id]!; assert.ok(Math.abs(o.dealt - u.dealt) < 0.01 && Math.abs(o.grail - u.grail) < 0.01); }
});

test('the picture gives way on a slow card, comes back on a fast one, and does not go to and fro', () => {
  const e = new Ease(), go = (secs: number, fps: number) => { let n = 0; for (let i = 0; i < secs * fps; i++) if (e.step(1 / fps)) n++; return n; };
  go(60, 60); assert.equal(e.scale, 1); go(3, 30); assert.equal(e.scale, 0.8); go(30, 25); assert.deepEqual([e.scale, e.shadow], [0.4, 1024]); go(EASE.wait * 5 + 5, 60); assert.deepEqual([e.scale, e.shadow], [1, 2048]);
  // A card that only just keeps up at 0.8: every try at 1 is too much.
  const f = new Ease(); let changes = 0, t = 0; while (t < 1800) { const dt = f.scale > 0.9 ? 1 / 30 : 1 / 60; t += dt; if (f.step(dt)) changes++; } assert.ok(changes < 20, `${changes} changes in half an hour`); assert.ok(!f.step(3), 'a page that was hidden says nothing');
});

test('nothing goes on the web before the tests have passed', () => { const y = readFileSync('.github/workflows/pages.yml', 'utf8'), at = y.indexOf('run: npm test'); assert.ok(at > 0 && at < y.indexOf('run: npm run build')); });

test('Arthur’s quick cuts in the Godot test have the numbers of the game', () => {
  const line = /const HEFT := (.*)/.exec(readFileSync('godot/game/knight.gd', 'utf8'))![1]!, own = [...line.matchAll(/\{(.*?)\}/g)].map(q => Object.fromEntries(q[1]!.split(', ').map(p => { const [k, v] = p.split(' = '); return [k, +v!]; })));
  assert.deepEqual(own, HEFT.map(q => ({ wind: q.wind, rec: q.rec, next: q.next, dmg: Math.round(q.dmg), push: q.push })));
});

// ---- The second review, the same day
const KEY = 'abcdefghjkmnpqrstuvw', late = (id: string, key?: string, cls: Player['cls'] = 'elf'): Player => ({ id, name: 'Di', team: 0, cls, ...(key ? { key } : {}) });
const mark = { k: 7, d: 3, healed: 40, barred: 50, dealt: 600, grail: 99 }, own = (u: object) => Object.fromEntries(Object.keys(mark).map(k => [k, u[k as keyof typeof u]])), none = { k: 0, d: 0, healed: 0, barred: 0, dealt: 0, grail: 0 };

test('whoever takes a place over starts from nothing, and whoever comes back has their own again', () => {
  for (const bots of [0, 9]) { const h = new HostGame([people[0]!, late('a', KEY)], 0.5, 3, [bots, bots], { ffa: true, quick: false }), m = h.match, n = h.who.indexOf('a'); Object.assign(m.units[n]!, mark); m.score[n] = 99;
    h.leave('a'); assert.equal(m.score[n], 0, 'nor does a bot win with it'); assert.deepEqual(own(m.units[n]!), none); const other = h.join(late('b')); assert.equal(other, n); assert.equal(m.score[other], 0); assert.deepEqual(own(m.units[other]!), none);
    const back = h.join(late('c', KEY)); assert.notEqual(back, other); assert.equal(m.score[back], 99); assert.deepEqual(own(m.units[back]!), mark); assert.equal(m.score.reduce((a, b) => a + b), 99, 'once, not twice'); }
});
test('a team keeps its points when somebody leaves, and what they brought stays with that team', () => {
  const h = new HostGame([people[0]!, late('a', KEY)], 0.5, 3), m = h.match, n = h.who.indexOf('a'); Object.assign(m.units[n]!, mark); m.score[0] = 99; h.leave('a'); assert.equal(m.score[0], 99); assert.equal(h.side(KEY), 0); assert.equal(h.side('nobodyknowsthiskey'), undefined);
  const b = h.join(late('b', KEY)); assert.equal(b, n, 'the same place'); assert.deepEqual(own(m.units[b]!), mark); h.leave('b'); const c = h.join({ ...late('c', KEY), team: 1 }); assert.deepEqual(own(m.units[c]!), { ...mark, grail: 0 }); assert.equal(m.score[0], 99);
});
test('leaving the Green Knight and coming back, with the same line or a new one, mends nobody', () => {
  const start = (bots = 0) => { const h = new HostGame([people[0]!, late('a', KEY)], 0.5, 3, [bots, 0], { ffa: false, quick: false, quest: 2 }); return { h, m: h.match, u: h.match.units[1]! }; };
  for (const bots of [0, 2]) for (const id of ['a', 'new']) for (const cls of ['elf', 'orc'] as const) {
    { const { h, m, u } = start(bots); Object.assign(u, { d: 3, hp: 0, alive: false, lift: 0.4, x: 1300, y: 1500 }); h.leave('a'); const v = m.units[h.join(late(id, KEY, cls))]!; assert.deepEqual([v.alive, v.hp, v.d, v.lift, v.x, v.y], [false, 0, 3, 0.4, 1300, 1500]); assert.equal(v.out, false); }
    { const { h, m, u } = start(bots); u.hp = def(u).hp / 4; h.leave('a'); const v = m.units[h.join(late(id, KEY, cls))]!; assert.ok(v.alive && Math.abs(v.hp / def(v).hp - 0.25) < 1e-9); }
  }
  { const { h, m, u } = start(2); Object.assign(u, { d: 3, hp: 0, alive: false }); h.leave('a'); assert.ok(u.bot && !u.alive && u.d === 1, 'a bot lying there is no quicker to pick up'); assert.equal(m.units[h.join(late('x'))]!.d, 0); }
});
test('nobody can pass for somebody else, and keys stay between each guest and the host', () => {
  const h = new HostGame([people[0]!, late('a')], 0.5, 3), n = h.who.indexOf('a'); Object.assign(h.match.units[n]!, mark); h.leave('a'); assert.deepEqual(own(h.match.units[h.join(late('b', 'a'))]!), none, 'an id is no key');
  const l = [late('a', KEY)]; assert.ok(!JSON.stringify([shown(l), lineUp(l), new HostGame(l, 0.5, 3).seats()]).includes(KEY)); assert.match(readFileSync('src/main.ts', 'utf8'), /players: seen\(net\.players\)/);
});
test('a blow counts for no more than the health it took', () => {
  const m = new Match(5), a = m.add(0, 'elf', '', false), b = m.add(1, 'orc', '', false), hurt = (n: number) => (m as unknown as { hurt(o: object, by: number, n: number, melee: boolean): void }).hurt(b, 0, n, false); Object.assign(b, { safe: 0, hp: 101 });
  hurt(100); assert.equal(a.dealt, 100); assert.ok(Math.abs(a.ult - 4.5) < 1e-9); hurt(100); assert.equal(a.dealt, 101); assert.ok(Math.abs(a.ult - 4.545 - 10) < 1e-9, 'and ten for the kill'); const e = m.events.filter(q => q.type === 'dmg'); assert.deepEqual(e.map(q => [q.n, q.took]), [[100, undefined], [100, 1]], 'the number over them stays whole');
});
test('equally near the Grail is equal credit, whoever comes first in the list', () => {
  const go = (at: number[]) => { const m = new Match(5), us = at.map(() => m.add(0, 'elf', '', false)); m.add(1, 'elf', '', false); m.time = 5; Object.assign(m.wisp, { x: 1300, y: 1300, vx: 0, vy: 0 }); us.forEach((u, i) => Object.assign(u, { x: 1300 + at[i]!, y: 1300 })); const w = m as unknown as { stepWisp(): void }; Object.assign(m.wisp, { think: 9, t: 9, gx: 1300, gy: 2000, dir: Math.PI / 2 }); w.stepWisp(); return { part: us.map(u => u.grail), all: m.score[0]! }; };
  const two = go([100, -100]); assert.ok(Math.abs(two.part[0]! - two.part[1]!) < 1e-9); assert.ok(Math.abs(two.part[0]! * 2 - two.all) < 1e-9); assert.ok(Math.abs(two.all / go([100]).all - 1.5) < 1e-6, 'the second still helps the team half as much');
  const x = go([100, 200]), y = go([200, 100]); assert.ok(x.part[0]! > x.part[1]! && x.part[1]! > 0); assert.deepEqual(x.part, y.part.reverse());
});
test('the damage meter forgets by itself and never grows', () => {
  const r = new Rate(); for (let t = 0; t < 840; t += 0.05) r.add(5, t); assert.ok(Math.abs(r.per(840) - 100) < 6, String(r.per(840))); assert.equal(r.per(840 + SPAN), 0); r.add(50, 900); assert.equal(r.per(900.1), 10); r.add(50, 899.9); assert.equal(r.per(900.1), 20); assert.equal((r as unknown as { sum: Float64Array }).sum.length, RING);
});
