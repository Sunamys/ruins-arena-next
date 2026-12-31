import { comrade } from './green.ts';
import { crittable, asleep, ARTS, chainOf, STANCE, NIGHT, KICK, MANTLE, type Stone, LAKE, CLAIM, SLAB, FIXED, VENOM, room, CLASSES, FLOW, GREAT, H, LEDGE, MELEE, BLOCK, R, RIM, STONES, WHEEL, VAULT, VAULTS, W, edgeOf, idle, meleeLunge, meleeReach, muzzle, sees, turn, weakSide, windUp, type Input, type Match, type Unit } from './sim.ts';
/** Bots plan on the ground, in cells this wide. Small enough to find the gaps between turned stones. */
export const CELL = 20;
const GW = W / CELL, GH = H / CELL, N = GW * GH, mid = (k: number) => (k + 0.5) * CELL;
const open = new Uint8Array(N); let drawn = false;
/** Work out where there is room to walk. */
function survey() { drawn = true; for (let i = 0; i < N; i++) { const x = mid(i % GW), y = mid(i / GW | 0); open[i] = Math.hypot(x - W / 2, y - H / 2) < RIM - R - 4 && !STONES.slice(0, FIXED).some(s => { if (s.lo || s.top <= LEDGE) return false; const e = edgeOf(s, x, y); return Math.hypot(x - e.x, y - e.y) < R - 2; }) ? 1 : 0; } }
const cell = (x: number, y: number) => Math.min(GW - 1, Math.max(0, x / CELL | 0)) + Math.min(GH - 1, Math.max(0, y / CELL | 0)) * GW;
const AROUND = [1, -1, GW, -GW, GW + 1, GW - 1, 1 - GW, -1 - GW], queue = new Int32Array(N);
/** Steps to a goal from every cell, walking around the stones; -1 where there is no way. */
export function flow(x: number, y: number): Int16Array {
  if (!drawn) survey(); const d = new Int16Array(N).fill(-1), from = cell(x, y); let head = 0, tail = 0; const add = (k: number, v: number) => { d[k] = v; queue[tail++] = k; };
  if (open[from]) add(from, 0); else { d[from] = 0; for (let r = 1; r < 6 && !tail; r++) for (let ay = -r; ay <= r; ay++) for (let ax = -r; ax <= r; ax++) { const k = from + ax + ay * GW; if (open[k] && d[k]! < 0) add(k, r); } }
  while (head < tail) { const c = queue[head++]!, v = d[c]! + 1; for (let n = 0; n < 4; n++) { const k = c + AROUND[n]!; if (open[k] && d[k]! < 0) add(k, v); } } // the bank is closed, so a neighbour never wraps round the grid
  return d;
}
survey();
/** The way to the wisp for each team, worked out afresh four times a second for everyone at once. */
const trails = new WeakMap<Match, { t: number; f: Int16Array[] }>();
const trail = (m: Match, team: number) => { let q = trails.get(m); const w = m.wisp; if (!q || m.time - q.t > 0.25) trails.set(m, q = { t: m.time, f: ([0, 1] as const).map(t => { const o = seen(t, { x: w.x + w.vx * 0.3, y: w.y + w.vy * 0.3 }); return flow(o.x, o.y); }) }); return q.f[team & 1]!; };
/** Team 1 plans on the reflected map, so both teams take the same routes from their own side. */
export const seen = (team: number, o: { x: number; y: number }) => team & 1 ? { x: W - o.x, y: o.y } : o;

export function follow(u: Unit, f: Int16Array): [number, number] {
  const at = seen(u.team, u); let k = cell(at.x, at.y), v = f[k]! < 0 ? 1e9 : f[k]!;
  // Look a few cells ahead for a smooth line; a cell that is shut (someone pressed against a stone) looks for any way out.
  for (let n = 0; n < 3; n++) { let best = v, to = k; for (const a of AROUND) { const o = k + a, w = f[o]!; if (!open[o] || w < 0 || w + (n ? 0 : 0.4) * +(Math.abs(a) !== 1 && Math.abs(a) !== GW) >= best) continue; if (Math.abs(a) !== 1 && Math.abs(a) !== GW && open[k] && !(open[k + (a > 0 ? GW : -GW)] && open[k + a - (a > 0 ? GW : -GW)])) continue; best = w; to = o; } if (to === k) break; k = to; v = f[k]!; }
  const x = mid(k % GW) - at.x, y = mid(k / GW | 0) - at.y; return [u.team & 1 ? -x : x, y];
}

/** The Lady's pool stays a while: walk round the rim of one that would still take you. */
function shun(m: Match, u: Unit, i: Input) { const l = Math.hypot(i.mx, i.my); if (l < 0.1) return; for (const f of m.fields) { if (f.kind !== 'lake' || f.team === u.team || (f.hit ?? 0) & 1 << u.id) continue; const x = u.x - f.x, y = u.y - f.y, d = Math.hypot(x, y) || 1, into = -(i.mx * x + i.my * y) / d; if (d < f.r || d > f.r + R + 45 || into <= 0) continue; const s = Math.sign(x * i.my - y * i.mx) || 1; i.mx = -y / d * s * l; i.my = x / d * s * l; } }
/** Raised slabs are not on the walking map: turn along one that is in the way, towards its nearer end. */
export function skirt(m: Match, u: Unit, i: Input) {
  const l = Math.hypot(i.mx, i.my); if (l < 0.1) return; for (const f of m.fields) { if (f.kind !== 'slab' || u.z > SLAB.top - LEDGE) continue; const c = Math.cos(f.a ?? 0), n = Math.sin(f.a ?? 0), x = u.x - f.x, y = u.y - f.y, along = x * c + y * n, off = y * c - x * n, mx = (i.mx * c + i.my * n) / l, my = (i.my * c - i.mx * n) / l, near = SLAB.d / 2 + R + 34, half = SLAB.w / 2 + R + 6;
    if (Math.abs(off) > near || my * off >= 0) continue; const meet = along + mx * Math.abs(off / (my || 0.01)); if (Math.abs(meet) > half || Math.abs(along) > half) continue; const to = Math.abs(mx) > 0.25 ? Math.sign(mx) : along >= 0 ? 1 : -1; i.mx = c * to; i.my = n * to; return; }
}

/** Standing somewhere on top of a stone. */
const on = (s: Stone, x: number, y: number) => { const e = edgeOf(s, x, y); return Math.hypot(e.x - x, e.y - y) < 10; };
/** Whether a body can walk straight there on the ground. */
const clear = (u: Unit, x: number, y: number) => { const d = Math.hypot(x - u.x, y - u.y), n = Math.ceil(d / 15); for (let k = 1; k < n; k++) { const px = u.x + (x - u.x) * k / n, py = u.y + (y - u.y) * k / n; if (STONES.some(s => { if (s.lo || s.top <= LEDGE) return false; const e = edgeOf(s, px, py); return Math.hypot(px - e.x, py - e.y) < R + 1; })) return false; } return true; };

/** How far off a bot shoots: as far as the gun carries, but the Human's beam has no end, so she is held to what people can aim at. */
const SIGHT = { orc: CLASSES.orc.gun.range, elf: CLASSES.elf.gun.range, human: 800 };
/** Plays with the same inputs a person has: it aims with error, reacts late and misses blocks. */
export class Brain {
  private think = 0; private side = 1; private err = 0; private react = 0; private melee = 0; private wait = 0.3; private combo = false; private plain = false; private chase: Int16Array | null = null; private blockRoll = false; private guard = 0; private coverRoll = false; private bait = false; private hop = 0; private sky = 0; private wavy = 0; private ducked = 0; private spring = false; private shade = false; private still = 0; private push = 0; private spot = { x: 0, y: 0 }; private mend = -1; private cover: { by: number; ally: number; t: number } | null = null; skill: number;
  constructor(skill = 0.5) { this.skill = skill; }
  decide(m: Match, u: Unit): Input { m.enter(); if (m.quest) return comrade(m, u, idle()); const i = this.plan(m, u); { this.heights(m, u, i); this.duck(m, u, i); } skirt(m, u, i); if (this.skill > 0.3) shun(m, u, i); if (u.climb && !u.climb.cut && u.alive) { const c = u.climb; i.melee = m.rnd() < 0.05 + 0.2 * this.skill && m.units.some(o => o.team !== u.team && o.alive && Math.abs(o.z - c.z1) < VAULT.level && Math.hypot(o.x - c.x1, o.y - c.y1) < VAULTS[u.cls].r); } return i; }
  /** An enemy's Final Dawn on its way in: jump it, if this bot is good enough to see it coming. */ private seen = 0; private spry = false;
  private duck(m: Match, u: Unit, i: Input) {
    /* It has caught on this bot's block: up and out, for those quick enough. */ if (u.searBy >= 0) { if (this.spry) { i.block = true; i.melee = i.crouch = i.dash = i.q = i.e = i.r = i.c = false; i.jump = !u.prev.jump; } return; }
    const f = m.fields.find(q => q.kind === 'dawn' && q.team !== u.team && !((q.hit ?? 0) & 1 << u.id)); if (!f || !u.alive) { this.seen = 0; return; } if (this.seen !== f.x) { this.seen = f.x; this.spry = m.rnd() < 0.15 + this.skill * 0.5; } if (!this.spry || !m.free(u)) return;
    const gap = Math.hypot(u.x - f.x, u.y - f.y) - f.r; if (gap > 100 || gap < -50) return; i.jump = true; i.crouch = i.melee = i.block = false; if (gap > 0 && !u.air) { i.dash = false; }
  }
  /** Climbing: the stone this bot is on its way up or standing on, where it starts from, and which way the wall is. */
  private perch: { s: Stone; x: number; y: number; nx: number; ny: number; t: number; up: boolean; hunt: boolean; stay: number } | null = null; private rest = 2; private look = 0; private press = 0; private pounce = 0;
  /** Up a stone and along its top: after someone who went up there, or for a better place to shoot from. It presses the same keys a person does: jump, jump again into the wall, and let the climb carry on. */
  private heights(m: Match, u: Unit, i: Input) {
    const dt = 1 / 60; this.rest -= dt; this.look -= dt; if (!u.alive) { this.perch = null; this.pounce = 0; return; }
    if (!m.free(u) || u.root > 0 || u.rush > 0) { if (this.perch && !this.perch.up) this.perch.t += dt; return; }
    const foe = m.units.filter(o => o.team !== u.team && o.alive && o.stealth <= 0 && o.safe <= 0 && Math.hypot(o.x - u.x, o.y - u.y) < 800).sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0], d = foe ? Math.hypot(foe.x - u.x, foe.y - u.y) : 1e9;
    // Off the edge and down onto someone, with the class's air attack.
    if (this.pounce > 0) { this.pounce -= dt; if (foe && u.z > foe.z + 20) { i.mx = (foe.x - u.x) / (d || 1); i.my = (foe.y - u.y) / (d || 1); i.block = false; } else this.pounce = 0; }
    this.away -= dt; if (this.away > 0 && !u.air && u.z > 60) { [i.mx, i.my] = this.off; i.jump = i.dash = false; }
    const under = this.away > 0 ? undefined : STONES.slice(0, FIXED).find(s => !s.capped && s.top > 60 && Math.abs(u.z - s.top) < 3 && !u.air && on(s, u.x, u.y));
    if (!this.perch && under && this.pounce <= 0) this.perch = { s: under, x: u.x, y: u.y, nx: 0, ny: 0, t: 0, up: true, hunt: false, stay: 1.5 + m.rnd() * 2 };
    if (!this.perch && this.look <= 0 && !u.air && !u.squat && !u.climb && !u.melee && !u.cast && u.block <= 0 && !this.cover && foe && this.pounce <= 0) {
      this.look = 0.4; const hunted = foe.z > u.z + 62 && !foe.air ? STONES.slice(0, FIXED).find(s => !s.capped && Math.abs(foe.z - s.top) < 3 && on(s, foe.x, foe.y)) : undefined;
      const far = u.cls !== 'orc' && d > 230 && d < 700 && u.hp > CLASSES[u.cls].hp * 0.4, ambush = u.cls === 'orc' && d > 260 && d < 520;
      if (hunted && d < 420) this.scale(u, [hunted], 330, true, m);
      else if (this.rest <= 0) { this.rest = 1.5 + m.rnd() * 2; if ((far && m.rnd() < 0.3 + this.skill * 0.5) || (ambush && m.rnd() < 0.1 + this.skill * 0.25)) this.scale(u, STONES.slice(0, FIXED).filter(s => !s.capped && s.top > 70 && Math.hypot(s.x - foe.x, s.y - foe.y) < SIGHT[u.cls] * 0.85), 230, false, m); }
    }
    const p = this.perch; if (!p) return; p.t += dt;
    if (!p.up) {
      if (!u.air && Math.abs(u.z - p.s.top) < 3 && on(p.s, u.x, u.y)) { p.up = true; p.t = 0; i.jump = false; return; }
      // Give up when it takes too long, someone gets close, or the one up there has come down.
      if (p.t > 4.5 || (!u.air && !u.climb && ((!p.hunt && d < 130) || (p.hunt && foe && foe.z < p.s.top - 40 && !foe.air)))) { this.perch = null; this.rest = 2 + m.rnd() * 2; return; }
      this.melee = this.hop = this.wavy = this.sky = this.guard = 0; i.melee = i.light = i.block = i.dash = i.crouch = i.jump = false; if (!u.cast) i.q = i.e = i.r = i.c = false;
      const gx = p.x - u.x, gy = p.y - u.y, g = Math.hypot(gx, gy), wall = edgeOf(p.s, u.x, u.y), close = Math.hypot(wall.x - u.x, wall.y - u.y) < R + KICK.near - 5;
      if (!u.air && !u.squat && !u.climb) { this.press = 0; if (g > 16) { i.mx = gx / g; i.my = gy / g; return; } i.mx = p.nx; i.my = p.ny; i.jump = !u.prev.jump; return; }
      i.mx = p.nx; i.my = p.ny; if (u.squat > 0) { i.jump = true; return; } if (u.climb) return;
      // Hold for the full height, let go near the top, and press again there: that grabs the edge, or kicks up the wall, or spends the second jump.
      this.press -= dt; const reach = p.s.top - u.z <= MANTLE.reach; if (u.vz > 85 && !(reach && u.vz < 325)) i.jump = u.kicked < 0; else if (reach && close) /* A fresh press, and then held to climb. */ i.jump = !u.prev.jump || u.grab > 0 || u.kicked >= 0 || !u.jumps; else if (this.press <= 0 && !reach && u.vz < 55) { i.jump = !u.prev.jump; if (i.jump) this.press = 0.12; }
      return;
    }
    // Up on top.
    if (u.air || !on(p.s, u.x, u.y)) { this.perch = null; this.rest = 2 + m.rnd() * 3; return; }
    const low = foe ? foe.z < u.z - 62 : false; if (!foe || (low && d < 170) || !low) p.stay -= dt; else p.stay -= dt * 0.35;
    if (p.stay <= 0) { this.perch = null; this.rest = 3 + m.rnd() * 4; this.away = 1.2; /* Off over the nearer long side, toward the fight if there is one. */ const flat = p.s.w >= p.s.d, q = p.s.a + (flat ? Math.PI / 2 : 0), x = Math.cos(q), y = Math.sin(q), to = foe ? (foe.x - u.x) * x + (foe.y - u.y) * y : (u.x - p.s.x) * x + (u.y - p.s.y) * y, f = to < 0 ? -1 : 1; this.off = [x * f, y * f]; return; }
    if (low && foe && d < (u.cls === 'elf' ? 190 : u.cls === 'orc' ? 210 : 130) && d > 30 && foe.block <= 0 && !u.melee && !u.cast && m.rnd() < 0.02 + 0.05 * this.skill) { this.perch = null; this.rest = 3 + m.rnd() * 3; this.pounce = 1.2; this.hop = 0.05; this.sky = 1.3; i.mx = (foe.x - u.x) / d; i.my = (foe.y - u.y) / d; i.jump = true; return; }
    // Move as planned, but keep off the edges; where that leaves nowhere to go, pace along the length of the stone.
    const c = Math.cos(p.s.a), n = Math.sin(p.s.a), ox = u.x - p.s.x, oy = u.y - p.s.y, a = ox * c + oy * n, b = oy * c - ox * n, ha = Math.max(0, p.s.w / 2 - 14), hb = Math.max(0, p.s.d / 2 - 14); let ma = i.mx * c + i.my * n, mb = i.my * c - i.mx * n; const long = ha >= hb; /* A small top is no place to stand about. */ if (Math.max(ha, hb) < 45) p.stay = Math.min(p.stay, 2.6) - dt * 0.65;
    if (Math.abs(a) > ha - 6 && ma * a > 0) { ma = 0; if (long) this.side = -this.side; } if (Math.abs(b) > hb - 6 && mb * b > 0) mb = 0; if (Math.abs(a) > ha) ma = -Math.sign(a) * 0.5; if (Math.abs(b) > hb) mb = -Math.sign(b) * 0.5;
    i.mx = ma * c - mb * n; i.my = ma * n + mb * c; i.dash = i.crouch = false; this.wavy = 0; if (!u.melee) i.jump = false; this.still = 0;
  }
  /** Seconds left of walking off the edge after deciding to come down. */ private away = 0; private off: [number, number] = [0, 0];
  /** Pick the nearest face of one of these stones with a clear walk to its foot. The ends of a lintel are where its uprights stand, so there is a wall to kick off under them. */
  private scale(u: Unit, list: Stone[], reach: number, hunt: boolean, m: Match) {
    let best = reach; for (const s of list) { const c = Math.cos(s.a), n = Math.sin(s.a), gap = R + 5; if (m.units.some(o => o !== u && o.team === u.team && o.alive && Math.abs(o.z - s.top) < 4 && on(s, o.x, o.y))) continue;
      const spots: [number, number, number, number][] = []; for (const f of [-1, 1]) { for (const e of s.lo ? [-1, 1] : [0]) spots.push([e * Math.min(66, s.w / 2 - 20), f * (s.d / 2 + gap), 0, -f]); if (!s.lo) spots.push([f * (s.w / 2 + gap), 0, -f, 0]); }
      for (const [a, b, na, nb] of spots) { const x = s.x + a * c - b * n, y = s.y + a * n + b * c, d = Math.hypot(x - u.x, y - u.y); if (d >= best || Math.hypot(x - W / 2, y - H / 2) > RIM - R - 6 || !open[cell(x, y)] || (d > 20 && !clear(u, x, y))) continue; best = d; this.perch = { s, x, y, nx: na * c - nb * n, ny: na * n + nb * c, t: 0, up: false, hunt, stay: hunt ? 5 : 3 + m.rnd() * 4 }; } }
  }
  /** Seconds left of going down into Arthur's stance. */ private kneel = 0;
  private plan(m: Match, u: Unit): Input {
    const i: Input = { ...idle(), aim: u.aim, crouch: !this.cover && this.side > 0 && (u.slide > 0 || u.cd.dash > FLOW.dashCd - 0.35) }; if (!u.alive) { this.cover = null; return i; } const dt = 1 / 60; if (this.hop > 0) { this.hop -= dt; i.jump = true; } if (this.wavy > 0) { this.wavy--; if (this.wavy === 5) i.jump = true; if (this.wavy === 1) i.dash = true; }
    const D = (o: { x: number; y: number }) => Math.hypot(o.x - u.x, o.y - u.y), foes = m.units.filter(o => o.team !== u.team && o.alive && o.stealth <= 0 && o.safe <= 0 && D(o) < 860 && sees(u, o));
    const foe = foes.sort((a, b) => D(a) + a.hp * 0.75 - D(b) - b.hp * 0.75)[0];
    if ((this.think -= dt) <= 0) {
      this.think = 0.5 + m.rnd() * 0.5; this.side = m.rnd() < 0.3 ? -this.side : this.side; this.err = (m.rnd() + m.rnd() - 1) * (0.26 - this.skill * 0.2); this.blockRoll = m.rnd() < 0.15 + this.skill * 0.45; this.coverRoll = m.rnd() < 0.2 + this.skill * 0.6; this.spring = m.rnd() < 0.15 + this.skill * 0.4; this.bait = this.skill < 0.45 && m.rnd() < 0.8;
      this.chase = foe ? flow(seen(u.team, foe).x, foe.y) : null;
    }
    const inZone = D(m.wisp) < 110; let mx = 0, my = 0; const hand = u.team & 1 ? -this.side : this.side; // which way to circle, reflected for team 1 like the map
    if (!inZone) [mx, my] = follow(u, trail(m, u.team));
    // Dithering on one spot (strafing into a wall, or stepping in and out of cover): give up the strafe and walk on toward the wisp for a moment.
    this.push = Math.max(0, this.push - dt); if (inZone || Math.hypot(u.x - this.spot.x, u.y - this.spot.y) > 40 || u.cast || u.block > 0 || u.root > 0 || !m.free(u)) { this.spot.x = u.x; this.spot.y = u.y; this.still = 0; } else if ((this.still += dt) > 0.9) { this.still = 0; this.push = 1; this.side = -this.side; }
    if (!foe) { this.react = 0; const l = Math.hypot(mx, my); if (l > 5) i.aim = Math.atan2(my, mx); else i.aim = u.aim + 0.02 * hand; i.reload = u.ammo < CLASSES[u.cls].gun.mag * 0.5; const n = l || 1; i.mx = mx / n; i.my = my / n; this.heal(m, u, i); return i; }
    this.react += dt; const d = D(foe), lead = d / CLASSES[u.cls].gun.speed, to = Math.atan2(foe.y + foe.vy * lead - u.y, foe.x + foe.vx * lead - u.x); i.aim = to + this.err; i.slope = (foe.z + (foe.slide > 0 ? 25 : foe.low ? 34 : 50) + foe.vz * lead * 0.5 - muzzle(u)) / Math.max(12, d) + this.err * 0.25; i.tx = foe.x; i.ty = foe.y; if (u.cast?.slot === 'e' && this.mend >= 0) { const o = m.units[this.mend]!; i.tx = o.x; i.ty = o.y; }
    const weak = u.hp < CLASSES[u.cls].hp * 0.4, want = u.ultT > 0 ? 40 : { orc: 70, elf: 480, human: 360 }[u.cls] + (weak ? 200 : 0), ax = (foe.x - u.x) / (d || 1), ay = (foe.y - u.y) / (d || 1), apart = Math.abs(foe.z - u.z) > 62;
    if (this.push > 0 && !inZone && d > 110) { /* keep to the path */ }
    else if ((d > want + 60 || (apart && u.cls === 'orc')) && this.chase && (u.cls === 'orc' || !inZone)) { const [a, b] = u.cls === 'orc' ? follow(u, this.chase) : [mx, my]; const l = Math.hypot(a, b) || 1; mx = a / l - ay * hand * 0.5; my = b / l + ax * hand * 0.5; }
    else { const p = d < want - 50 ? -1 : 0; mx = ax * p - ay * hand; my = ay * p + ax * hand; }
    // Peel for a teammate with an enemy on top of them: close in enough to step between, people before bots.
    if (this.coverRoll && !weak) { let best = 520, by: Unit | null = null, who: Unit | null = null; for (const a of m.units) if (a !== u && a.team === u.team && a.alive && D(a) < 520) for (const o of foes) { const q = Math.hypot(o.x - a.x, o.y - a.y); if (q > 230 || Math.abs(o.z - a.z) > 62 || Math.abs(a.z - u.z) > 62) continue; const v = D(a) - (a.bot ? 0 : 200); if (v < best) { best = v; by = o; who = a; } }
      if (by && who) { const gx = who.x - u.x, gy = who.y - u.y, g = Math.hypot(gx, gy) || 1; if (g > 105 && sees(u, who)) { mx = gx / g; my = gy / g; } } }
    // Easy bots fall for a raised block: they walk up to it and swing.
    const fooled = this.bait && foe.block > 0 && !weak; if (fooled && !apart && d < 330 && d > 70) { mx = ax; my = ay; }
    const l = Math.hypot(mx, my) || 1; i.mx = mx / l; i.my = my / l;
    if (this.react < 0.38 - this.skill * 0.2 || !m.free(u)) return i;
    if (u.volley <= 0 && this.protect(m, u, i, foes.filter(o => Math.abs(o.z - u.z) < 62), dt)) return i;
    // Block what is winding up nearby; heavies are easier to read than lights.
    const threat = m.units.find(o => o.team !== u.team && o.alive && o.stealth <= 0 && o.melee?.phase === 'wind' && D(o) < meleeReach(o, o.melee.kind) + meleeLunge(o, o.melee.kind) + 30 && Math.abs(o.z - u.z) < 62 && Math.abs(turn(o.aim, Math.atan2(u.y - o.y, u.x - o.x))) < 0.7);
    if (threat && !this.blockRoll && this.spring && !u.air && !u.melee && this.hop <= 0 && threat.melee!.t > windUp(threat) - 0.13) { this.hop = 0.12; this.spring = false; }
    if (threat && this.blockRoll && u.stam * room(u) > MELEE[threat.melee!.kind].dmg + 8 && threat.melee!.t > (threat.melee!.kind === 'heavy' ? 0.28 : 0.13)) this.guard = 0.35 + m.rnd() * 0.3;
    // Under fire with shields down, sometimes block instead of trading.
    if (this.guard <= 0 && u.stam > 0.7 && !u.cast && !u.melee && u.calm < 0.3 && u.hp < CLASSES[u.cls].hp * 0.6 && foe.fireCd > 0 && m.rnd() < 0.012 * this.skill) this.guard = 0.7 + m.rnd() * 0.8;
    if (u.volley > 0) { i.aim = to; return i; }
    // Answer a blow that has just been blocked, before anything else.
    if (u.riposte > 0 && !u.melee && !apart && d < ARTS[u.cls].counter!.reach + 40 && m.rnd() < 0.08 * this.skill) { this.guard = 0; i.melee = !u.prev.melee; i.aim = to; return i; }
    // Someone whose block is broken: go up to them for a critical hit.
    if (crittable(foe) > 0.15 && !u.melee && !u.cast && !u.air && !apart && d < 260) { this.guard = this.melee = 0; i.aim = to; i.mx = ax; i.my = ay; if (m.helpless(u)) i.melee = !u.prev.melee; return i; }
    // Arthur goes down into his stance before a raised block, and cuts it up from below.
    if (this.kneel > 0) { this.kneel -= dt; i.crouch = true; i.aim = to; i.mx = ax; i.my = ay; i.melee = u.fool >= STANCE && !u.melee && !u.prev.melee; if (u.melee) this.kneel = 0; return i; }
    if (u.cls === 'orc' && foe.block > 0 && d < 125 && !apart && !u.air && !u.melee && !u.cast && u.blade <= 0 && this.wait <= 0 && !weakSide(foe, u) && m.rnd() < 0.03 * this.skill) { this.kneel = 0.45; this.wait = 1.2; }
    if (this.guard > 0) { this.guard -= dt; i.block = u.stam > 0.25; i.aim = to; return i; }
    // The great barrier: it holds its owner in place, so it goes up when he or a friend near him is being hurt, and he walks in between.
    if (u.ultT > 0 && u.stam > 0.12 && (u.pOn && u.pT < 1.2 || m.units.some(a => a.team === u.team && a.alive && a.calm < 0.6 && D(a) < GREAT.r)) && !u.melee && this.melee <= 0 && d > 150) { i.block = true; return i; }
    
    const guarded = foe.block > 0;
    this.wait -= dt;
    /* Arthur's quick blows go by direction: at close quarters now and then the neutral one, and otherwise the one that carries him in. */ const stride = () => { if (u.cls !== 'orc') return; const still = this.plain && d < 85; i.mx = still ? 0 : ax; i.my = still ? 0 : ay; }; if (u.hold > 0) stride();
    if (this.combo && u.melee?.kind === 'light' && u.melee.phase === 'rec' && u.melee.hit.length && u.jab < chainOf(u) - 1) { i.light = true; stride(); return i; }
    // Jump in with the class's air attack, and follow a landed one with another.
    if (this.sky > 0) { this.sky -= dt; if (u.air && !u.melee && u.spring <= 0 && u.vz < 205 && d < (u.cls === 'elf' ? 180 : u.cls === 'orc' ? 190 : 95)) { this.sky = u.cls === 'elf' ? 0.7 : 0; i.light = true; i.aim = to; stride(); i.slope = Math.min(u.cls === 'orc' ? 0.6 : 0, (foe.z + 28 - u.z - 21) / Math.max(30, d)); return i; } if (u.air || this.hop > 0) return i; }
    if (this.melee > 0) { this.melee -= dt; i.melee = true; return i; }
    if (!u.air && !u.melee && u.block <= 0 && u.root <= 0 && this.hop <= 0 && this.sky <= 0 && this.wait <= 0 && !apart && !guarded && d < (u.cls === 'elf' ? 180 : 150) && m.rnd() < 0.01 + 0.03 * this.skill) { this.wait = 0.7 + m.rnd() * 0.9; this.hop = 0.12; this.sky = 0.8; }
    if (d < meleeReach(u, 'light') + meleeLunge(u, 'light') * 0.7 && !apart && !u.melee && u.block <= 0 && this.wait <= (fooled ? 0.35 : 0) && (!guarded || fooled || weakSide(foe, u))) { this.wait = 0.5 + m.rnd() * 0.9; this.melee = m.rnd() < (foe.stun > 0 || crittable(foe) > 0 || foe.root > 0 ? 0.9 : 0.35) ? MELEE.hold + 0.08 + (m.rnd() < 0.35 ? 0.42 + m.rnd() * (foe.stun > 0 || crittable(foe) > 0 || foe.root > 0 ? 1 : 0.6) : 0) : 0.05; this.combo = m.rnd() < 0.15 + this.skill * 0.5; this.plain = m.rnd() < 0.5; i.melee = true; stride(); return i; }
    // Now and then a charged heavy from further off, to close the gap.
    if (d > 210 && d < 380 && !apart && !u.melee && !u.cast && !u.air && u.block <= 0 && u.root <= 0 && this.wait <= 0 && !guarded && u.cls === 'orc' && m.rnd() < 0.004) { this.wait = 1.5 + m.rnd(); this.melee = MELEE.hold + MELEE.heavy.wind + 0.3 + m.rnd() * 0.5; this.combo = false; i.melee = true; return i; }
    // An Elf dropping low or an Orc lifting a foot is about to knock people down: jump it.
    // A Moonwheel passes over anyone who crouches.
    if (this.ducked > 0) { this.ducked -= dt; i.crouch = true; i.jump = false; } else if (!u.air && !u.melee && m.rnd() < 0.1 * this.skill && foes.some(o => o.cls === 'elf' && !o.air && (o.cast?.slot === 'r' || o.spin > 0) && D(o) < WHEEL.r + 50)) this.ducked = 0.6;
    // Now and then a hop to spoil someone's aim.
    if (!u.air && this.hop <= 0 && !u.cast && u.calm < 1 && m.rnd() < 0.006 * this.skill) this.hop = m.rnd() < 0.5 ? 0.02 : 0.12;
    if ((foe.hex > 0 || (foe.sleep > 0 && foe.sleep < VENOM.sleep - 0.2)) && foes.length > 1) return i;
    // Better bots wavedash sideways under fire: jump and dash together.
    if (!u.air && !u.squat && u.cd.dash <= 0 && this.hop <= 0 && this.wavy <= 0 && !u.melee && !u.cast && u.calm < 1.2 && m.rnd() < 0.02 * (this.skill - 0.3)) this.wavy = 6;
    if (weak && u.cd.dash <= 0 && d < 300 && m.rnd() < 0.03) { i.dash = true; i.mx = -ax; i.my = -ay; }
    const ok = (s: 'q' | 'e' | 'r') => u.cd[s] <= 0 && u.gcd <= 0 && !u.cast; const p = m.rnd() < 0.05; if (u.cls === 'orc' && u.cast?.slot === 'r' && this.shade) { i.tx = u.x + ax * 90; i.ty = u.y + ay * 90; }
    if (p && u.ult >= 100 && !u.cast && (u.cls === 'orc' ? d < 450 : u.cls === 'elf' ? d < 560 : d > 150 && (foes.length > 1))) i.c = true;
    // Excalibur is waiting: draw it when that throws somebody back, or when there is a clear line for the light.
    else if (u.cls === 'orc' && !u.prev.r && m.rnd() < 0.05 && m.waiting(u) && u.root <= 0 && !u.cast) { const f = m.waiting(u)!, gap = Math.hypot(foe.x - f.x, foe.y - f.y); if (gap < CLAIM.r || (gap < 600 && f.t < SLAB.time * 0.45)) i.r = true; }
    else if (p && u.cls === 'orc') { if (!guarded && ok('q') && d > 130 && d < 400) i.q = true; else if (!guarded && ok('e') && d > 110 && d < LAKE.range - 20) { i.e = true; i.tx = foe.x + foe.vx * 0.45; i.ty = foe.y + foe.vy * 0.45; } /* A stone goes up in front as cover from someone out of reach, or under someone close. */ else if (ok('r') && d > 300 && (weak || u.calm < 0.5) && m.rnd() < 0.35) { i.r = this.shade = true; i.tx = u.x + ax * 90; i.ty = u.y + ay * 90; } else if (!guarded && ok('r') && d > 90 && d < SLAB.range && !foe.air && m.rnd() < 0.3) { i.r = true; this.shade = false; i.tx = foe.x; i.ty = foe.y; } }
    else if (p && u.cls === 'elf') { if (!guarded && ok('r') && foe.stun <= 0 && crittable(foe) <= 0 && (u.air ? d < WHEEL.r - 25 && Math.abs(foe.z + 58 - u.z - WHEEL.leg - u.vz * 0.15) < WHEEL.head : d < WHEEL.r - 10 && Math.abs(foe.z - u.z) < 25 && !foe.low)) i.r = true; else if (ok('e') && foe.venom <= 0) i.e = true; else if (ok('q') && weak) i.q = true; }
    else if (p && u.cls === 'human') { // Mend whoever is worst off, unless someone is close enough to interrupt it. The fire is for when a fight is near, and most of her friends carry none.
      const hurt = ok('e') && (d > 200) ? m.units.filter(o => o.team === u.team && o.alive && D(o) < 560 && (o === u ? weak : o.hp < CLASSES[o.cls].hp * 0.6 || /* long enough held for a Mend to be worth it */ Math.max(asleep(o), o.stun) > 1.8) && sees(u, o)).sort((a, b) => a.hp - b.hp)[0] ?? null : weak && ok('e') ? u : null;
      if (hurt) { i.e = true; this.mend = hurt.id; i.tx = hurt.x; i.ty = hurt.y; } else if (ok('r') && d < NIGHT - 60 && d > 130 && foe.drN === 0) i.r = true; else if (ok('q') && d < 700 && m.kin(u).every(o => o.flame <= 0)) i.q = true; }
    if (!u.cast && !i.q && !i.e && !i.r && !i.c && !(guarded && foe.stam > 0.4 && m.rnd() < 0.4 + this.skill * 0.6) && Math.abs(turn(u.aim, to)) < 0.3 && d < SIGHT[u.cls] * 0.95) {
      if (CLASSES[u.cls].gun.cuts) { i.light = !u.air && u.block <= 0 && /* never the sword itself into a raised block */ !(guarded && d < 260); /* In the air his gale cut, which goes with the keys let go. */ if (u.air && !u.melee && u.block <= 0 && !u.climb && d > 150 && m.rnd() < 0.03 + 0.05 * this.skill) { i.light = true; i.mx = i.my = 0; } } else i.fire = true;
    }
    return i;
  }
  
  /** Step or dash between a teammate and the swing meant for them, with the block held up. */
  private protect(m: Match, u: Unit, i: Input, foes: Unit[], dt: number): boolean {
    const spot = (o: Unit, a: Unit) => { const l = Math.hypot(a.x - o.x, a.y - o.y) || 1, dx = (a.x - o.x) / l, dy = (a.y - o.y) / l, t = Math.max(Math.min(46, l * 0.5), Math.min(l - Math.min(40, l * 0.4), (u.x - o.x) * dx + (u.y - o.y) * dy)), x = o.x + dx * t, y = o.y + dy * t; return { x, y, d: Math.hypot(x - u.x, y - u.y) }; };
    if (!this.cover) {
      if (!this.coverRoll || u.air || u.stam * room(u) < MELEE.light.dmg + 8 || u.melee || u.rush > 0 || u.root > 0 || u.hp < 120) return false;
      const reach = u.cd.dash <= 0 ? (FLOW.dash + FLOW.dashFlow * u.flow) * 0.2 + BLOCK.cover * 0.6 : BLOCK.cover * 1.3;
      for (const o of foes) {
        const w = o.melee; if (w?.phase !== 'wind' || w.tgt === undefined || w.tgt === u.id || w.t < 0.24 - this.skill * 0.14) continue; const a = m.units[w.tgt]!; if (!a.alive || a.block > 0) continue;
        const s = spot(o, a), left = windUp(o) - w.t; if (s.d > reach || !sees(u, s) || s.d > BLOCK.cover * 0.7 + left * 800) continue;
        // One rescuer is enough: leave it to a teammate who is already there.
        if (m.units.some(q => q !== u && q !== a && q.team === u.team && q.alive && q.block > 0 && Math.hypot(q.x - s.x, q.y - s.y) < BLOCK.cover)) continue;
        this.cover = { by: o.id, ally: a.id, t: 0 }; i.dash = s.d > BLOCK.cover * 0.6 && u.cd.dash <= 0; break;
      }
      if (!this.cover) return false;
    }
    const c = this.cover, o = m.units[c.by]!, a = m.units[c.ally]!; c.t += dt; if (!o.alive || !a.alive || o.stun > 0 || crittable(o) > 0 || c.t > 0.9 || (o.melee?.phase !== 'wind' && o.melee?.phase !== 'strike')) { this.cover = null; return false; }
    const s = spot(o, a), go = s.d > 14 ? 1 / s.d : 0; i.mx = (s.x - u.x) * go; i.my = (s.y - u.y) * go; i.aim = Math.atan2(o.y - u.y, o.x - u.x); /* Nobody walks behind a raised block: get there first, or dash in with it up, and raise it where one stands once the blow is falling. */ const w = o.melee!; i.block = u.stam > 0.12 && (u.pOn || i.dash || u.dashT > 0 || s.d < BLOCK.cover * 0.4 || w.phase === 'strike' || windUp(o) - w.t < 0.06); return true;
  }
  private heal(m: Match, u: Unit, i: Input) { if (u.cls !== 'human' || u.cd.e > 0 || u.cast) { if (u.cast) { i.tx = u.cast.tx; i.ty = u.cast.ty; } return; } const o = m.units.filter(q => q.team === u.team && q.alive && q.hp < CLASSES[q.cls].hp * 0.75 && Math.hypot(q.x - u.x, q.y - u.y) < 560 && sees(u, q))[0]; if (o) { this.mend = o.id; i.e = !u.prev.e; i.tx = o.x; i.ty = o.y; } }
}
