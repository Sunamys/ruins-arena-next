import test from 'node:test';
import assert from 'node:assert/strict';
import { Trail } from '../src/trail.ts';
import { Match } from '../src/sim.ts';

test('health just lost stays to be seen, then drains; health just given stands out', () => {
  const t = new Trail(400), go = (hp: number, s: number) => { for (let i = 0; i < Math.round(s * 60); i++) t.step(hp, 400, 1 / 60); };
  go(400, 0.2); assert.equal(t.at, 400); go(250, 0.2); assert.equal(t.at, 400, 'held'); go(250, 0.4); assert.ok(t.at < 400 && t.at >= 250); go(250, 1.5); assert.equal(t.at, 250);
  // Hit again and again, it neither grows past what was lost nor stays for good.
  for (let hp = 240; hp > 60; hp -= 10) { go(hp, 0.1); assert.ok(t.at <= 250 && t.at >= hp); } assert.ok(t.at < 200, `${t.at}`); go(60, 2); assert.equal(t.at, 60);
  go(160, 0.2); assert.equal(t.from, 60); assert.equal(t.at, 160); go(160, 2); assert.equal(t.from, 160); go(100, 0.1); assert.equal(t.from, 100);
});
test('damage says whether an ability did it: not shots, blows or bleeding', () => {
  const m = new Match(3), a = m.add(0, 'orc', 'a', false), b = m.add(1, 'elf', 'b', false); b.safe = 0; const hurt = (...q: unknown[]) => { m.events = []; (m as unknown as { hurt: (...q: unknown[]) => void }).hurt(b, a.id, 5, ...q); const e = m.events.find(e => e.type === 'dmg')!; return e.type === 'dmg' && !!e.skill; };
  assert.equal(hurt(false), true, 'ability'); assert.equal(hurt(false, true), true, 'poison'); assert.equal(hurt(true), false, 'blow'); assert.equal(hurt(false, false, true), false, 'shot'); assert.equal(hurt(false, true, false, false, false, true), false, 'bleeding');
});
