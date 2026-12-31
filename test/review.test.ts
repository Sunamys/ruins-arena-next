// What the technical review of 31 December 2026 found, each with a check that would find it again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FIXED, HEFT, Match, STONES, W, floorAt, idle, ray, turn, type Input } from '../src/sim.ts';
import { GuestGame, HostGame, TAKES, build, pack, packInputs, unpack, type Player } from '../src/net.ts';
import { Brain } from '../src/bots.ts';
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
