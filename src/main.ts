import { Leafed } from './wheel';
import { stiff } from './body';
import { unroll } from './head';
import { AIR } from './breeze';
import '@fontsource/alegreya/latin-500.css';
import '@fontsource/alegreya/latin-700.css';
import '@fontsource/alegreya/latin-800.css';
import './style.css';
import './book.css';

import { asleep, LIFT, VAULTS, WAYS, faithful, nearness, AERIAL, AIRDASH, STEEP, CLASSES, DT, FLOW, LIMIT, clock, Match, BLOCK, DAWN, FORSAKEN, TEAM_SIZE, idle, room as holds, type Cls, type Ev, type Input, type Slot, type Unit } from './sim';
import { Brain } from './bots';
import { Rate } from './rate';
import { EVERY, GuestGame, HostGame, NAMES, PROTO, cleanName, fill, isCls, isKey, lean, shown as seen, PLAIN, type Bots, type Rules, type Player, type Seat } from './net';
import { canPlay, host, inviteCode, inviteLink, join, newCode, type Wire } from './link';
import * as binds from './keys';
import { icon, mark, type Mark } from './icons';
import { face, medal } from './plate';
import { dress } from './easel';
import { turnPage } from './leaf';
import { View, solo, tint, type Look } from './view';
import { TUNE, music, setMusic, setMuted, setVolume, sfx, tuned, unlock } from './audio';
import { PAUSE, readPad, rumble, type Pad } from './pad';
import { FLIGHT } from './view';
import { CAST, DRILLS, Partner, lately, type Drill } from './yard';
import { LESSONS, lay, mount, release as letGo, thumb, touch } from './touch';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T, ALL: Cls[] = ['orc', 'elf', 'human'];
let match: Match | null = null, me: Unit, brains: ({ decide(m: Match, u: Unit): Input } | null)[] = [], view: View, pick: Cls = 'orc', live = false, muted = false, attract = true, msgT = 0;
const held = new Set<string>(), taps = new Set<string>(), look: Look = { yaw: 0, pitch: -0.1 }, mouse = { x: innerWidth / 2 };
const store = { get(k: string, d: number) { try { return +(localStorage.getItem('arena.' + k) ?? d) || d; } catch { return d; } }, set(k: string, v: number) { try { localStorage.setItem('arena.' + k, String(v)); } catch { /* storage blocked: keep playing */ } } };
let speed = store.get('speed', touch ? 1.4 : 1), wasLocked = false;
// ---- Mouse look. The pointer is captured when the browser allows it; otherwise the screen edges keep turning the view.
const locked = () => document.pointerLockElement === $('view');
/** `caught`: the browser has let us catch the mouse before, so it will again, and the edges need not turn the view. `fresh`: when it was last caught. */
let caught = false, fresh = 0, asking = false, retry = 0;
/** Catches the mouse. Straight from the hardware where the browser can: without that, a page in a window gets sudden false jumps as the system moves the hidden pointer back to the middle. Browsers also refuse for about a second after Esc, so a refusal is tried again a few times. */
async function capture(tries = 6) {
  if (touch) return;
  clearTimeout(retry); if (locked() || asking) return; asking = true; const v = $('view') as HTMLElement & { requestPointerLock(o?: { unadjustedMovement: boolean }): Promise<void> | void }; let ok = true;
  try { await v.requestPointerLock({ unadjustedMovement: true }); } catch (e) { ok = false; if ((e as DOMException)?.name === 'NotSupportedError') try { await v.requestPointerLock(); ok = true; } catch { /* refused: tried again below */ } }
  asking = false; if (!ok && live && tries > 0) retry = window.setTimeout(() => { if (live) void capture(tries - 1); }, 350);
}
document.addEventListener('pointerlockchange', () => { if (wasLocked && !locked() && live && !match?.over) stop(); wasLocked = locked(); if (wasLocked) { caught = true; fresh = performance.now(); } });
/** Turns the view, or in the developer's camera, the camera round the player. */
function steer(x: number, y: number) { const o = view.free; if (o) { o.yaw += x * 1.6; o.pitch = Math.max(-1.45, Math.min(1.2, o.pitch + y * 1.6)); return; } look.yaw += x; look.pitch = Math.max(-LOOK, Math.min(LOOK, look.pitch + y)); }
/** Developer mode, for the owner to look at people with: a camera that goes all round the player, and time that stands still, goes step by step, or runs slower. Only in a match of one's own, since it would be cheating with friends. `on` is the switch in the pause menu; the key of `dev` turns it on as well. */
/** The switches of the practice yard, kept from one visit to the next. Stored as 1 for on and 2 for off. */
const yard = { drill: (Object.keys(DRILLS) as Drill[])[store.get('drill', 1) - 1] ?? 'light', spare: store.get('spare', 1) === 1, brim: store.get('brim', 1) === 1, cools: store.get('cools', 1) === 1 };
/** Puts them into the match, and shows them in the pause menu. */
function tend() { const m = match, on = !!m?.yard && !attract; $('yard').hidden = !on; if (!on) return; m!.spare = yard.spare; m!.brim = yard.brim; m!.quick = !yard.cools; $<HTMLSelectElement>('drill').value = yard.drill; text($('spare'), yard.spare ? 'Nobody dies' : 'Everyone can die'); text($('brim'), yard.brim ? 'Ultimate always ready' : 'Ultimate must charge'); text($('cools'), yard.cools ? 'Cooldowns on' : 'Cooldowns off'); }
const dev = { on: false, still: false, /** Steps asked for while time stands still. */ steps: 0 }, mine = () => dev.on && !net && !attract;
const paced = () => $<HTMLInputElement>('pace');
function develop(on: boolean) { dev.on = on; store.set('dev', on ? 1 : 2); if (!on) { view.free = null; dev.still = false; } tools(); }
/** What of it shows, in the pause menu and beside the fight. */
function tools() { const o = mine(); $('dev').hidden = !!net; $('dev').textContent = `Developer mode ${dev.on ? 'on' : 'off'}`; $('pacing').hidden = !o; $('devs').hidden = !o; if (!o) { view.free = null; dev.still = false; document.body.classList.remove('bare'); } $('paced').textContent = `${Math.round(+paced().value * 100)}%`; $('devs').innerHTML = ''; if (!o) return;
  const line = (k: string, t: string) => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = k; p.append(b, ' ' + t); $('devs').append(p); }; line(binds.first('dev') === '`' ? '` (by 1)' : binds.first('dev'), view.free ? 'back to play' : 'see yourself'); if (view.free) line('Mouse', 'circle, wheel to zoom'); line('P', dev.still ? 'go on' : 'freeze'); if (dev.still) line('O', 'one step on'); line('[ ]', `speed ${$('paced').textContent}`); line('H', 'hide the page'); }
/** Its keys. They come before the player's own, but only while it is on. */
function tool(code: string, again: boolean): boolean {
  if (net || attract) return false; if (binds.actionOf(code) === 'dev') { if (again) return true; if (!dev.on) develop(true); view.free = view.free ? null : { yaw: look.yaw + Math.PI - 0.35, pitch: -0.08, dist: 150 }; tools(); return true; }
  if (!dev.on) return false; const g = paced();
  if (code === 'KeyP') { if (!again) dev.still = !dev.still; } else if (code === 'KeyO' && dev.still) dev.steps++; else if (code === 'BracketLeft' || code === 'BracketRight') { g.value = String(+g.value + (code === 'BracketLeft' ? -0.05 : 0.05)); g.dispatchEvent(new Event('input')); } else if (code === 'KeyH') { if (!again) document.body.classList.toggle('bare'); } else return false; tools(); return true;
}
addEventListener('wheel', e => { if (live && view.free) view.free.dist = Math.max(45, Math.min(600, view.free.dist * Math.exp(e.deltaY * 0.0012))); }, { passive: true });
function edges(dt: number) { if (touch || locked() || caught) return; const e = innerWidth * 0.12, q = mouse.x < e ? mouse.x / e - 1 : mouse.x > innerWidth - e ? 1 - (innerWidth - mouse.x) / e : 0; steer(q * 3 * dt, 0); }

// ---- Input. A tap shorter than one step still counts, so nothing is dropped at low frame rates.
const down = (k: string) => { held.add(k); taps.add(k); }, on = (a: binds.Action) => held.has('@' + a) || taps.has('@' + a) || binds.bound[a].some(q => q !== '' && (held.has(q) || taps.has(q)));
const press = (k: string) => { down(k); const a = binds.actionOf(k); if (a === 'scores') board('Scores', false); if (a === 'info') $('info').hidden = false; }, release = (k: string) => { held.delete(k); if (binds.actionOf(k) === 'info') $('info').hidden = true; if (binds.actionOf(k) === 'scores' && match && !match.over) $('board').hidden = true; };
addEventListener('keydown', e => { if (e.code === 'Escape' && !$('binds').hidden) { shut(); return; } if (e.code === 'Escape' && match && !match.over && !attract) { live ? stop() : resume(); return; } if (!live || e.metaKey) return; unlock(); e.preventDefault(); if (flight > 0 && !e.repeat) land(); if (tool(binds.same(e.code), e.repeat)) return; if (!e.repeat) press(binds.same(e.code)); });
addEventListener('keyup', e => release(binds.same(e.code)));
/** Straight up to straight down, a degree short of each so the picture never flips over. */
const LOOK = 1.55;
let flick = 0;
addEventListener('mousemove', e => {
  mouse.x = e.clientX; if (!live || touch) return; /* The first movement after the mouse is caught can be the jump to the middle. */ if (locked() && performance.now() - fresh < 60) return;
  // One huge step out of nowhere is the system moving the pointer, not a hand. A real flick builds up, so only the first such step is left out.
  const size = Math.hypot(e.movementX, e.movementY), jump = size > 220 && size > flick * 8 + 60; flick = jump ? size : Math.max(size, flick * 0.7); if (jump) return;
  const x = Math.max(-250, Math.min(250, e.movementX)), y = Math.max(-250, Math.min(250, e.movementY)); steer(x * 0.00115 * speed, -y * 0.00095 * speed); }); addEventListener('click', () => { if (live && !locked() && !touch) { unlock(); void capture(); } }); addEventListener('mousedown', e => { if (live && !touch) { if (flight > 0) land(); press('M' + e.button); e.preventDefault(); } }); /* The side buttons would otherwise go back a page. */ addEventListener('mouseup', e => { release('M' + e.button); if (e.button > 2 && (live || !$('binds').hidden)) e.preventDefault(); }); addEventListener('contextmenu', e => { if (!(e.target as HTMLElement).closest?.('input[type=text]')) e.preventDefault(); }); addEventListener('dragstart', e => e.preventDefault()); addEventListener('blur', () => { held.clear(); if (live && !match?.over) stop(); });
// Crouch is on Control, and no page can stop Ctrl+W from closing its tab. So: ask before closing mid-match, and in full screen take those keys over where the browser allows it.
addEventListener('beforeunload', e => { if ((live && !match?.over) || (net?.kind === 'host' && net.wires.size)) e.preventDefault(); });
const keys = (navigator as Navigator & { keyboard?: { lock?: (k: string[]) => Promise<void> } }).keyboard;
/** Every key in use, plus the ones that close or open tabs together with Control. */
const grab = async () => { await keys?.lock?.([...new Set(['ControlLeft', 'ControlRight', 'ShiftLeft', 'ShiftRight', 'KeyW', 'KeyT', 'KeyN', 'Tab', ...Object.values(binds.bound).flat().filter(k => k && !/^M\d$/.test(k))])]); };
async function full() { try { if (document.fullscreenElement) { await document.exitFullscreen(); return; } await document.documentElement.requestFullscreen(); await grab(); } catch { /* not allowed here: the window stays as it is */ } }
function read(): Input {
  const i = idle(), t = view.target(match!, me, look), f = +on('up') - +on('down'), d = +on('right') - +on('left'), c = Math.cos(look.yaw), n = Math.sin(look.yaw); i.mx = c * f - n * d; i.my = n * f + c * d; i.aim = t.aim; i.tx = t.x; i.ty = t.y; i.slope = t.slope; { /* A stick, on a gamepad or under the left thumb. */ const px = thumb.x + (pad?.x ?? 0), py = thumb.y + (pad?.y ?? 0), x = i.mx + c * py - n * px, y = i.my + n * py + c * px, d = Math.max(1, Math.hypot(x, y)); i.mx = x / d; i.my = y / d; }
  for (const a of ['fire', 'melee', 'block', 'dash', 'crouch', 'jump', 'reload', 'q', 'e', 'r', 'c'] as const) i[a] = on(a) || !!pad?.on.has(a); taps.clear(); const sword = !!CLASSES[me.cls].gun.cuts; /* Either button swings Arthur's sword, and the wind off it flies at whatever the crosshair rests on. */ if (sword) { i.melee ||= i.fire; i.fire = false; if (me.melee) { const q = view.target(match!, me, look, !faithful(me.melee)); i.gust = [q.aim, q.slope]; } } /* Aim swings in to meet whatever the crosshair rests on. A raised shield just faces where you look. */ /* A heavy goes exactly where you look, with no help. */ const own = me.melee?.kind === 'heavy' || me.melee?.sky; /* Arthur's quick blows go by the keys, which are measured from where you look, also for a tap that waits for the blow before it to end: near an enemy the crosshair's own aim can be 34 degrees off, which made A or D alone a side cut. */ const keyed = sword && (i.melee || me.hold > 0 || me.want > 0 || me.pend || me.prev.melee || !!me.melee); if (me.pOn || i.block || own || keyed) i.aim = look.yaw; if (own || keyed) i.slope = Math.max(-STEEP, Math.min(STEEP, Math.tan(look.pitch))); return i;
}
const go = (v: boolean) => { live = v; $('info').hidden = true; held.clear(); taps.clear(); if (touch) letGo(); document.body.classList.toggle('live', v); };
function stop() { go(false); if (locked()) document.exitPointerLock(); $('board').hidden = true; $('pause').hidden = false; tools(); kits(); $('resume').focus(); } function resume() { $('pause').hidden = true; go(true); void capture(); (document.activeElement as HTMLElement | null)?.blur(); }

function setup(player: boolean) {
  const skill = +$<HTMLSelectElement>('skill').value, m = new Match(1 + Math.floor(Math.random() * 2e9)); brains = []; let n = 0;
  const free = player && rules().ffa; if (player) m.rules(rules()); solo(free ? 0 : -1);
  if (m.yard) { m.add(0, pick, 'You', false); brains.push(null); for (const c of CAST) { m.add(c.part === 'friend' ? 0 : 1, c.cls, c.name, true); brains.push(new Partner(c.part, () => yard.drill)); } } else if (m.quest) { view.summon(); const aid = limits()[0]; m.quest = 1 + aid; [pick, ...fill([pick], 1 + aid)].forEach((c, i) => { m.add(0, c, i ? NAMES[n++]! : 'You', !!i); brains.push(i ? new Brain(skill) : null); }); m.add(1, 'orc', 'The Green Knight', true); brains.push(null); m.crowd(1 + aid, aid); } else if (free) [pick, ...fill([pick], 1 + limits()[0])].forEach((c, i) => { m.add(i, c, i ? NAMES[n++]! : 'You', !!i); brains.push(i ? new Brain(skill) : null); }); else { const [ally, enemy] = player ? limits() : [TEAM_SIZE, TEAM_SIZE]; [pick, ...fill([pick], Math.min(TEAM_SIZE, 1 + ally))].forEach((c, i) => { const you = player && !i; m.add(0, c, you ? 'You' : NAMES[n++]!, !you); brains.push(you ? null : new Brain(player ? 0.45 : 0.6)); }); fill([], enemy).forEach(c => { m.add(1, c, NAMES[n++]!, true); brains.push(new Brain(player ? skill : 0.6)); }); }
  if (player) m.goal = goal(); match = m; me = m.units[0]!; prev = []; view.reset(); m.events = []; attract = !player;
}
// ---- Staging: the title, washes of ink between scenes, the flight into a match and its ending.
/** Tests and people who asked for less motion get none of it. */ const plainly = navigator.webdriver && !location.search.includes('show') || matchMedia('(prefers-reduced-motion: reduce)').matches;
let /** Seconds left of flying in. */ flight = 0, /** Seconds since the match ended, while the winner is shown. */ finale = -1, /** Whoever last felled the player, whom the camera turns to. */ slayer: Unit | null = null, pad: Pad | null = null, drums = 0;
/** Turns a page of the book from one scene to the next, and does `f` behind it. */
function wash(f: () => void, words = 'Wheels within wheels') { if (plainly) f(); else turnPage($<HTMLCanvasElement>('veil'), words, f, sfx.page); }
const banner = (title: string, line = '', kind = '') => { $('banner').hidden = !title; $('banner').className = kind; $('btitle').textContent = title; $('bline').textContent = line; };
function fly() { /* Practice is entered again and again, so nothing holds it up. */ if (plainly || match!.yard) return; const whole = !net; if (match!.quest) banner('The Green Knight', 'He owes you a blow, and you owe him one'); else banner('The Holy Grail', match!.ffa ? 'Everyone for themselves. Stay near it, and your wish comes true' : 'Stay near it, and your team’s wish comes true'); if (!whole) { setTimeout(() => { if (finale < 0) banner(''); }, 2600); sfx.drum(); return; } flight = FLIGHT; drums = 0; document.body.classList.add('staged'); view.stage('intro'); }
/** The flight is over, or someone pressed a key. */
function land() { flight = 0; document.body.classList.remove('staged'); banner(''); view.stage(null); held.clear(); taps.clear(); sfx.seal(); }
/** The last moment slows down, the camera goes round the winner, and then the scores come. */
function curtain(title: string, line: string, won: boolean, then: () => void) { if (plainly) { then(); return; } const m = match!; m.units.forEach(u => { u.vx = u.vy = 0; }); const best = m.units.filter(u => !u.out && u.alive && (u.team === me.team) === won).sort((a, b) => (m.ffa ? m.score[b.team]! - m.score[a.team]! : 0) || b.k - a.k)[0]; finale = 0; document.body.classList.add('staged'); banner(title, line, won ? 'won' : 'lost'); view.stage('end', won && me.alive ? me : best ?? me); setTimeout(() => { if (match !== m || finale < 0) return; finale = -1; banner(''); $('hud').hidden = true; document.body.classList.remove('staged'); then(); }, 5200); }
function unstage() { flight = 0; finale = -1; slayer = null; document.body.classList.remove('staged'); banner(''); view.stage(null); }
function begin() { unlock(); if (wide && !document.fullscreenElement && document.fullscreenEnabled && !plainly) void full(); if (net) { net.kind === 'host' ? startOnline() : net.wire.send({ t: 'join' }); return; } wash(() => { setup(true); enter(); }, 'The Quest Begins'); }
function enter() { unstage(); $('title').hidden = true; waiting = null; blows.clear(); tally = 0; for (const id of ['lobby', 'board', 'pause', 'binds', 'guide']) $(id).hidden = true; $('hud').hidden = false; $('feed').replaceChildren(); $('pops').replaceChildren(); dock(); { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = touch ? 'the book' : binds.first('info'); d.append('Hold ', b, ' to read your abilities'); $('feed').append(d); setTimeout(() => d.remove(), 9000); }  $('score').hidden = !match!.chase; $('last').hidden = !match!.yard; for (const k of ['mine', 'theirs']) text($(k), k === 'mine' ? 'Strike someone' : 'Nothing yet'); tend(); if (match!.yard) say(touch ? 'Pause to choose what they do' : 'Press Esc to choose what they do', 4); else if (plainly) say(match!.quest ? 'The Green Knight' : 'Seek the Holy Grail', 2); $('ptitle').textContent = net ? 'Settings' : 'Paused'; $('swap').textContent = net?.kind === 'host' ? 'End match for everyone' : match!.yard ? 'Leave practice' : 'Leave match'; look.yaw = me.aim; look.pitch = -0.1; view.free = null; dev.still = false; tools(); go(true); fly(); void capture(); (document.activeElement as HTMLElement | null)?.blur(); }
/** Behind the menu the wheel is wider than the page, so that its rim comes out on both sides. */ const halo = () => ({ x: 0.5, y: 0.5, r: 0.545 * Math.max(innerWidth / innerHeight, 0.9) });
function lobby() { unstage(); view.menu(halo()); if (net?.game) { if (net.kind === 'host') { net.game = null; tell({ t: 'stop' }); } else { net.game = null; net.wire.send({ t: 'out' }); } } go(false); if (locked()) document.exitPointerLock(); waiting = null; for (const id of ['board', 'pause', 'hud', 'binds', 'guide']) $(id).hidden = true; $('lobby').hidden = false; setup(false); room(); }
const say = (s: string, t = 1.1) => { $('msg').textContent = s; msgT = t; };
function board(title: string, end: boolean) { $('result').textContent = title; $('after').hidden = !end; const free = match!.ffa, chase = match!.chase, /* What wins comes first: in a free for all one's score, in teams one's own part of it. */ points = (u: Unit) => free ? match!.score[u.team]! : u.grail; $('points').hidden = !chase; $('points').textContent = free ? 'Score' : 'Grail'; $('rows').replaceChildren(...match!.units.filter(u => !u.out).sort((a, b) => (free ? 0 : a.team - b.team) || (chase ? points(b) - points(a) : 0) || b.k - a.k).map(u => { const r = document.createElement('tr'); if (u === me) r.className = 'me'; [u.name, (u.foe ? 'Boss' : CLASSES[u.cls].name), ...(chase ? [Math.floor(points(u))] : []), u.k, u.d, Math.round(u.dealt), Math.round(u.healed), Math.round(u.barred)].forEach((v, i) => { const d = document.createElement('td'); d.textContent = String(v); if (!i) d.className = 't' + tint(u.team); r.append(d); }); return r; })); $('board').hidden = false; }

// ---- Key bindings. Click a slot, then press the key or mouse button for it.
let waiting: { a: binds.Action; i: 0 | 1 } | null = null, behind = 'lobby', swallow = false; const slots: { a: binds.Action; i: 0 | 1; b: HTMLButtonElement }[] = [];
/** Show the current keys everywhere they are named. */
function relabel() {
  document.querySelectorAll<HTMLElement>('[data-k]').forEach(e => text(e, binds.first(e.dataset.k as binds.Action))); document.querySelectorAll<HTMLElement>('[data-ks]').forEach(e => text(e, e.dataset.ks === 'moves' ? binds.moves() : binds.all(e.dataset.ks as binds.Action)));
  for (const { a, i, b } of slots) { const w = waiting?.a === a && waiting.i === i, k = binds.label(binds.bound[a][i]); text(b, w ? 'Press a key' : k || '+'); b.classList.toggle('wait', w); b.classList.toggle('none', !binds.bound[a][0] && !binds.bound[a][1]); b.setAttribute('aria-label', `${binds.ACTIONS[a][0]}, ${i ? 'second' : 'first'} key: ${w ? 'press a key' : k || 'empty'}`); }
}
function wait(w: typeof waiting) { waiting = w; relabel(); }
const HELP = 'Click a slot, then press a key or mouse button. Esc cancels, and Delete empties the slot.', told = (s = HELP) => text($('bindmsg'), s);
function rebind(code: string) {
  const { a, i } = waiting!; waiting = null; const name = (x: binds.Action) => binds.ACTIONS[x][0], empty = code === 'Delete' || code === 'Backspace'; if (code === 'Escape') told(); else if (!empty && !binds.allowed(code)) told('That key belongs to your computer. Pick another one.');
  else { const other = binds.bind(a, i, empty ? '' : code), bare = [a, ...(other ? [other] : [])].filter(x => !binds.bound[x][0] && !binds.bound[x][1]); told(bare.length ? `${bare.map(name).join(' and ')} has no key now.` : other ? `${name(a)} is on ${binds.label(binds.same(code))}. ${name(other)} moved to ${binds.all(other)}.` : HELP); if (document.fullscreenElement) void grab().catch(() => {}); }
  relabel();
}
// These run before everything else, so the key being chosen does nothing besides.
addEventListener('keydown', e => { if (!waiting) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { rebind(e.code); swallow = true; } }, true);
addEventListener('keyup', e => { if (swallow) { swallow = false; e.preventDefault(); } }, true);
addEventListener('mousedown', e => { swallow = false; if (!waiting) return; e.preventDefault(); e.stopImmediatePropagation(); rebind('M' + e.button); swallow = e.button === 0; }, true);
addEventListener('click', e => { if (swallow && e.detail) { swallow = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
function bindings(from: string) { behind = from; $(from).hidden = true; $('binds').hidden = false; told(); wait(null); $('bindback').focus(); }
function shut() { waiting = null; $('binds').hidden = true; if (behind === 'lobby' || !match?.over) $(behind).hidden = false; $(behind).querySelector<HTMLElement>('.tobinds')?.focus(); }
binds.load(); $('bindlist').append(...binds.NAMES_OF.map(a => { const r = document.createElement('div'), t = document.createElement('span'); t.textContent = binds.ACTIONS[a][0]; r.append(t, ...([0, 1] as const).map(i => { const b = document.createElement('button'); b.type = 'button'; b.dataset.slot = a + i; b.onclick = () => { told(); wait({ a, i }); }; slots.push({ a, i, b }); return b; })); return r; }));
for (const id of ['lobby', 'pause']) $(id).querySelector<HTMLElement>('.tobinds')!.onclick = () => bindings(id); $('bindback').onclick = shut; $('toguide').onclick = () => { $('lobby').hidden = true; $('guide').hidden = false; $('guideback').focus(); }; $('guideback').onclick = () => { $('guide').hidden = true; $('lobby').hidden = false; $('toguide').focus(); }; $('options').onclick = () => { opened = !opened; $('options').setAttribute('aria-expanded', String(opened)); room(); }; $('bindreset').onclick = () => { binds.reset(); told('Every key is back to how it started.'); relabel(); };

// ---- HUD
interface KeyBox { el: HTMLElement; shade: HTMLElement; num: HTMLElement; get: () => [left: number, total: number, ok: boolean] } let boxes: KeyBox[] = [];
let docked = '';
function dock() {
  docked = me.cls;
  const k = CLASSES[me.cls].kit, slot = (s: 'q' | 'e' | 'r') => () => [me.cd[s], k[s].cd, true] as [number, number, boolean], defs: ['q' | 'e' | 'r' | 'c' | 'block' | 'dash', string, string, KeyBox['get']][] = [['q', k.q.name, k.q.text.replace('Ultimate. ', ''), slot('q')], ['e', k.e.name, k.e.text.replace('Ultimate. ', ''), slot('e')], ['r', k.r.name, k.r.text.replace('Ultimate. ', ''), slot('r')], ['c', k.c.name, k.c.text.replace('Ultimate. ', ''), () => [0, 1, me.ult >= 100]], ['block', 'Block', 'Hold to stop attacks and send shots back. It shelters friends inside, but is open at your back. Raise it or let go just as a hit lands and it costs nothing.', () => me.cd.block > 0 ? [me.cd.block, FORSAKEN, true] : me.broken > 0 ? [me.broken, BLOCK.stun, true] : [me.rearm, BLOCK.rearm, true]], ['dash', 'Dash', 'A burst of speed, on the ground or in the air.', () => me.cls === AIRDASH.free && me.air ? [me.cd.air, AIRDASH.cd, me.root <= 0] : [me.cd.dash, FLOW.dashCd, me.root <= 0]]];
  boxes = defs.map(([key, name, , get]) => { const el = document.createElement('div'), b = document.createElement('b'), shade = document.createElement('em'), num = document.createElement('s'); el.className = 'key'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', name); b.dataset.k = key; b.textContent = binds.first(key); el.append(icon(me.cls, key), b, shade, num); if (key === 'r' && me.cls === 'orc') { const s = mark('blade'); s.classList.add('draw'); el.append(s); } return { el, shade, num, get }; });
  $('info').replaceChildren(...defs.map(([key, name, about]) => { const r = document.createElement('div'), b = document.createElement('b'), d = document.createElement('p'), n = document.createElement('strong'), c = document.createElement('small'), a = key === 'q' || key === 'e' || key === 'r' ? k[key] : null; b.dataset.k = key; b.textContent = binds.first(key); n.textContent = name; c.textContent = key === 'c' ? 'Ultimate: needs a full charge' : key === 'dash' ? me.cls === AIRDASH.free ? `${FLOW.dashCd} s cooldown on the ground, ${AIRDASH.cd} s in the air` : `${FLOW.dashCd} s cooldown, shared by the ground and the air` : a ? [`${a.cd} s cooldown`, a.cast ? `${a.cast} s to cast` : ''].filter(Boolean).join(', ') : ''; d.append(n, ' ', c, document.createElement('br'), about); r.append(b, icon(me.cls, key), d); return r; })); { const r = document.createElement('div'), b = document.createElement('b'), d = document.createElement('p'), n = document.createElement('strong'), c = document.createElement('small'), a = AERIAL[me.cls]; b.dataset.k = 'melee'; b.textContent = binds.first('melee'); n.textContent = a.name; c.textContent = 'Tap in the air. A hit gives back your dash and second jump'; d.append(n, ' ', c, document.createElement('br'), a.text.replace('Ultimate. ', '')); r.append(b, icon(me.cls, 'air'), d); $('info').append(r); } if (me.cls === 'orc') { const r = document.createElement('div'), b = document.createElement('b'), d = document.createElement('p'), n = document.createElement('strong'), c = document.createElement('small'), { ground, side, air } = WAYS; b.dataset.k = 'melee'; b.textContent = binds.first('melee'); n.textContent = ground[0]!.name; c.textContent = 'Tap standing, or going back or straight to a side'; d.append(n, ' ', c, document.createElement('br'), `${ground[0]!.text} Forward and to a side: ${side[0]!.text.charAt(0).toLowerCase()}${side[0]!.text.slice(1)} In the air: forward is ${AERIAL.orc.name}, forward and to a side ${air.s.name}, anything else ${air.n.name}.`); r.append(b, icon(me.cls, 'air'), d); $('info').append(r); } { const r = document.createElement('div'), b = document.createElement('b'), d = document.createElement('p'), n = document.createElement('strong'), c = document.createElement('small'), a = VAULTS[me.cls]; b.dataset.k = 'melee'; b.textContent = binds.first('melee'); n.textContent = a.name; c.textContent = 'Press while climbing onto a stone'; d.append(n, ' ', c, document.createElement('br'), a.text.replace('Ultimate. ', '')); r.append(b, icon(me.cls, 'vault'), d); $('info').append(r); } if (CLASSES[me.cls].gun.about) { const r = document.createElement('div'), b = document.createElement('b'), d = document.createElement('p'), n = document.createElement('strong'), c = document.createElement('small'), a = CLASSES[me.cls].gun.about!; b.dataset.k = 'fire'; b.textContent = binds.first('fire'); n.textContent = a.name; c.textContent = me.cls === 'orc' ? 'Your shot: four cuts in turn' : 'Your shot'; d.append(n, ' ', c, document.createElement('br'), a.text.replace('Ultimate. ', '')); r.append(b, icon(me.cls, 'shot'), d); $('info').append(r); } if (touch) lay(me.cls, boxes.map((b, i) => [defs[i]![0], b.el])); else $('keys').replaceChildren(...boxes.map(b => b.el));
}
const q1 = (s: string) => document.querySelector<HTMLElement>(s)!, sx = (s: string, v: number) => { q1(s).style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`; }, text = (e: HTMLElement, s: string) => { if (e.textContent !== s) e.textContent = s; };
/** Two bars, each with a pale trail behind what was just lost: the block charge in gold, and under it, a little bigger, health. */
function life(max: number) {
  const bar = (id: string, now: number, top: number, tick: number) => { const w = `${now / top * 100}%`; q1(`#${id} i`).style.width = q1(`#${id} u`).style.width = w; q1(`#${id} em`).style.backgroundSize = `${tick / top * 100}% 100%`; }, gold = me.alive ? me.stam * holds(me) : 0, g = $('guard');
  bar('life', me.hp, max, 100); bar('guard', gold, holds(me), me.ultT > 0 ? 100 : 50); text(q1('#life b'), String(Math.ceil(me.hp))); text(q1('#guard b'), me.broken > 0 ? 'Broken' : String(Math.ceil(gold)));
  g.classList.toggle('held', me.block > 0); g.classList.toggle('perfect', me.perf > 0); g.classList.toggle('broke', me.broken > 0); $('life').classList.toggle('hurt', me.alive && me.hp < max * 0.35);
}
/** What is on you for a while, beside the abilities: good things first in gold, then the bad in red, each with the seconds left. */
const shown = new Map<Mark, { el: HTMLElement; num: HTMLElement }>();
function marks() {
  const u = me, on = u.alive, all: [Mark, string, number, boolean][] = [['safe', 'Nothing can hurt you', u.safe, true], ['veil', 'Unseen', u.stealth, true], ['wall', CLASSES.orc.kit.c.name, u.cls === 'orc' ? u.ultT : 0, true], ['blade', 'Excalibur: all your melee is changed', u.blade, true], ['ember', 'Your next hits burn', u.flame, true], ['pure', 'Perfect block', u.perf, true],
    ['sear', 'Final Dawn is burning your block: jump', u.searBy >= 0 ? u.stam * holds(u) / DAWN.burn : 0, false], ['crack', 'Block broken: open to a critical hit', u.broken, false], ['stun', 'Stunned', u.stun, false], ['trip', 'Knocked down', u.trip, false], ['sleep', 'Asleep', u.sleep, false], ['hex', 'Asleep', u.hex, false], ['bare', 'You cannot block', u.hex <= 0 && u.cd.block > 0 ? u.cd.block : 0, false], ['root', 'Rooted', u.root, false], ['slow', 'Slowed', u.slow, false], ['venom', 'Poisoned: healing cut by a quarter', u.venom, false], ['burn', 'Burning', u.burn, false], ['deep', 'Deep wound: healing halved', u.deep ? u.bleed : 0, false], ['bleed', 'Bleeding', u.deep ? 0 : u.bleed, false]];
  for (const [k, name, left, good] of all) {
    let e = shown.get(k); if (!on || left <= 0) { if (e) { e.el.remove(); shown.delete(k); } continue; }
    if (!e) { const el = document.createElement('div'), num = document.createElement('b'); el.className = good ? 'good' : 'bad'; el.dataset.m = k; el.title = name; el.setAttribute('role', 'img'); el.setAttribute('aria-label', name); el.append(mark(k), num); shown.set(k, e = { el, num }); $('marks').append(el); }
    text(e.num, left < 1 ? left.toFixed(1) : String(Math.ceil(left)));
  }
}
function hud(dt: number) {
  if (docked !== me.cls) dock();
  meter(match!, dt); const m = match!;  const c = CLASSES[me.cls], left = Math.max(0, clock(m.goal) - m.time); text($('s0'), String(Math.floor(m.ffa ? m.score[me.team]! : m.score[0]!))); text($('s1'), String(Math.floor(m.ffa ? m.rival(me.team) : m.score[1]!))); text($('clock'), `To ${m.goal} · ${left / 60 | 0}:${String(left % 60 | 0).padStart(2, '0')}`); { const o = m.wisp.owner; $('wisp').className = o < 0 ? '' : 't' + tint(o); $('wisp').style.setProperty('--n', `${Math.round(nearness(me, m.wisp) * 100)}%`); }
  life(c.hp);
  const drawn = !!m.waiting(me); boxes.forEach((b, i) => { const [l, t, ok] = b.get(), ult = i === 3; if (i === 2) b.el.classList.toggle('again', drawn); b.shade.style.transform = `scaleY(${ult ? 1 - me.ult / 100 : i === 4 ? 1 - me.stam : Math.min(1, l / t)})`; text(b.num, i === 4 ? me.broken > 0 ? String(Math.ceil(me.broken)) : '' : ult ? (me.ult < 100 ? `${Math.floor(me.ult)}%` : '') : l > 0 ? (l < 1 ? l.toFixed(1) : String(Math.ceil(l))) : ''); b.el.classList.toggle('no', !ok && l <= 0 && !ult); b.el.classList.toggle('up', ult && ok); if (i === 4) b.el.classList.toggle('low', me.stam < 0.3); });

  marks(); $('ammo').style.setProperty('--r', `${Math.round(Math.max(6, Math.min(70, c.gun.spread * innerHeight * 0.7)) + 26)}px`); $('ammo').hidden = !!c.gun.cuts || !!c.gun.endless; $('ammo').classList.toggle('low', me.reload <= 0 && me.ammo <= c.gun.mag * 0.25);
  text(q1('#ammo b'), me.reload > 0 ? '…' : me.slide > 0 ? '∞' : String(me.ammo)); text(q1('#ammo span'), me.reload > 0 ? 'reloading' : `of ${c.gun.mag}`);
  $('cast').hidden = !me.cast; if (me.cast) { sx('#cast i', me.cast.t / me.cast.dur); text(q1('#cast span'), c.kit[me.cast.slot].name); }
  /* Whoever lies at your feet. */ const aided = m.quest && me.alive ? m.units.find(u => u !== me && u.team === me.team && !u.alive && !u.out && Math.hypot(u.x - me.x, u.y - me.y) < LIFT.near) : undefined;
  if (!me.alive && m.quest) say(me.lift > 0.01 ? `${m.helper(me)?.name ?? 'A friend'} is picking you up` : m.units.some(u => u.alive && u.team === me.team) ? 'You have fallen. A friend can pick you up' : slayer ? `Felled by ${slayer.name}` : 'You have fallen', 0.1); else if (!me.alive) say(`${slayer ? `Felled by ${slayer.name}. ` : ''}Back in ${Math.max(1, Math.ceil(me.respawn))}`, 0.1); else if (me.broken > 0) say('Block broken', 0.1); else if (me.trip > 0) say(m.quest && me.safe > 1 ? 'Back on your feet' : 'Knocked down', 0.1); else if (aided) say(m.helper(aided) ? `Picking up ${aided.name}` : `Stay beside ${aided.name}, hands free, to pick them up`, 0.1); else if (me.stun > 0) say('Stunned', 0.1); else if (asleep(me) > 0) say('Asleep', 0.1); else if (me.cd.block > 0) say(`No block for ${Math.ceil(me.cd.block)}`, 0.1); else if (me.deep && me.bleed > 0) say('Deep wound: healing halved', 0.1); else if (me.venom > 0) say('Poisoned: healing cut by a quarter', 0.1); else if (me.safe > 0) say(`Nothing can hurt you for ${Math.ceil(me.safe)}, unless you attack`, 0.1); else if ((msgT -= dt) <= 0) text($('msg'), '');
}
/** Each blow of the last few seconds, for the meter. The whole of it is `dealt` on the fighter, which the host counts. */
const blows = new Map<number, Rate>(); let metering = store.get('meter', 1) === 1, tally = 0;
const count = (by: number, n: number, t: number) => { let q = blows.get(by); if (!q) blows.set(by, q = new Rate()); q.add(n, t); };
/** Your team, most damage per second first. */
function meter(m: Match, dt: number) {
  const box = $('meter'); box.hidden = !metering; if (!metering || (tally -= dt) > 0) return; tally = 0.2;
  const list = m.units.filter(u => (m.ffa || u.team === me.team) && !u.out && (!m.yard || u === me)).map(u => ({ u, n: blows.get(u.id)?.per(m.time) ?? 0 })).sort((a, b) => b.n - a.n || a.u.id - b.u.id).filter((q, k) => !m.ffa || k < 5 || q.u === me), top = Math.max(1, list[0]?.n ?? 0);
  while (box.children.length > list.length + 1) box.lastChild!.remove(); while (box.children.length < list.length + 1) { const d = document.createElement('div'); d.append(...['i', 'span', 'b'].map(t => document.createElement(t))); box.append(d); }
  list.forEach(({ u, n }, k) => { const d = box.children[k + 1] as HTMLElement, [bar, name, num] = d.children as unknown as [HTMLElement, HTMLElement, HTMLElement]; d.className = u === me ? 'mine' : tint(u.team) ? 'them' : ''; bar.style.width = `${n / top * 100}%`; text(name, u.name); text(num, String(Math.round(n))); });
}
const mug = (u: Unit) => u.foe ? 'green' as const : u.cls;
/** What the Green Knight's fight has to say, in as few words as it can. */
function foretell(e: { what: string }, u: Unit) { const him = u.foe!.at === me.id; if (e.what === 'mark') say(him ? 'He owes you a blow. Stand still' : 'He owes a blow', 3.2); else if (e.what === 'flinch' && him) say('You flinched', 1.6); else if (e.what === 'bow') say('He bows. Take his head', 3); else if (e.what === 'head') say('The bargain is kept. He fights on', 3); }
function events(m: Match) {
  if (m.yard && !attract) { const s = lately(m.events, m, me); if (s.mine) text($('mine'), s.mine); if (s.theirs) text($('theirs'), s.theirs); }
  for (const e of m.events) {
    if (attract && e.type !== 'deny') { quiet(() => view.event(e, m, me)); continue; } view.event(e, m, me); if (e.type === 'dmg' && m.units[e.by]!.team !== m.units[e.id]!.team) count(e.by, e.took ?? e.n, m.time);
    if (e.type === 'dmg' && e.melee && e.by === me.id) rumble(0.8, 0.4, 90); if (e.type === 'dmg' && e.id === me.id) rumble(Math.min(1, e.n / 60), 0.3, 120); if (e.type === 'kill' && e.id === me.id && e.by !== me.id) slayer = m.units[e.by]!;
    if (e.type === 'kill') { const d = document.createElement('div'), a = document.createElement('span'), b = document.createElement('span'), k = m.units[e.by]!, v = m.units[e.id]!; a.className = 't' + tint(k.team); a.textContent = k.name; b.className = 't' + tint(v.team); b.textContent = v.name; /* Faces first: whoever did it, their helpers, smaller, and whom they beat. */ const near = document.createElement('i'); near.append(face(mug(k), tint(k.team)), ...e.with.map(w => { const h = m.units[w]!, c = face(h.cls, tint(h.team)); c.classList.add('aid'); c.title = h.name; return c; })); d.append(near, a, e.head ? ' headshot ' : ' beat ', face(mug(v), tint(v.team)), b); $('feed').append(d); setTimeout(() => d.remove(), 5000); while ($('feed').children.length > 5) $('feed').firstChild!.remove(); if (e.by === me.id && v.team !== me.team) pop('kill', ['Kill', 'Double kill', 'Triple kill', 'Quadruple kill', 'Rampage'][Math.min(5, view.streak) - 1] ?? 'Kill', e.head ? `${v.name}, headshot` : v.name, v); else if (e.with.includes(me.id)) pop('assist', 'Assist', v.name, v); }
    else if (e.type === 'foe') foretell(e, m.units[e.id]!);
    else if (e.type === 'deny') { if (e.id === me.id) say(e.why, 0.8); }
    else if (e.type === 'over') { go(false); if (locked()) document.exitPointerLock(); const [a, b] = [m.score[me.team]!, m.rival(me.team)].map(n => Math.round(n * 10) / 10) as [number, number], guest = net?.kind === 'guest'; $('again').hidden = guest; $('back').textContent = net ? 'Back to lobby' : 'Change class'; const head = a === b ? 'Draw' : a > b ? 'Victory' : 'Defeat', won = a >= b, tail = m.quest ? won ? 'The Green Knight is beaten' : 'The Green Knight still stands' : `${Math.floor(a)} to ${Math.floor(b)}`; sfx.finale(a >= b); curtain(head, tail, a >= b, () => { board(m.quest ? won ? 'Victory' : 'Defeat' : a === b ? 'Draw' : a > b ? `Victory, ${Math.floor(a)} to ${Math.floor(b)}` : `Defeat, ${Math.floor(a)} to ${Math.floor(b)}`, true); (guest ? $('back') : $('again')).focus(); }); }
  }
  m.events = [];
}
/** Paint splashes for kills and a smaller note for assists, just above the middle of the screen. */
function pop(kind: 'kill' | 'assist', title: string, who: string, v: Unit) {
  const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); d.className = kind; b.textContent = title; s.textContent = who; if (kind === 'kill') { const i = document.createElement('i'); i.style.rotate = `${Math.random() * 16 - 8}deg`; d.append(i); $('pops').querySelectorAll('.kill').forEach(q => q.remove()); } d.append(face(mug(v), tint(v.team)), b, s); kind === 'kill' ? $('pops').prepend(d) : $('pops').append(d); while ($('pops').children.length > 3) $('pops').lastChild!.remove(); setTimeout(() => d.remove(), kind === 'kill' ? 1900 : 1600);
}
/** The match behind the menu plays silently. */
function quiet(f: () => void) { const saved = { ...sfx }; for (const k of Object.keys(sfx) as (keyof typeof sfx)[]) (sfx as Record<string, unknown>)[k] = () => {}; f(); Object.assign(sfx, saved); }

/** The opening page says as little as it can: who a fighter is in a few words, and what each ability is for. The full text shows when an ability is pointed at. */
type Brief = Record<Slot | 'air', string> & { who: string; line: string };
const BRIEF: Record<Cls, Brief> = {
  orc: { who: 'King', line: 'Tough. Charges in and shelters friends.', q: 'Ride down enemies on your white horse.', e: 'A hand from the lake seizes everyone in it.', r: 'Raise the stone. Press again to draw Excalibur!', c: 'Your knights’ shields shelter your team.', air: 'Leap through enemies, sword first.' },
  elf: { who: 'Archer', line: 'Quick. Strikes from afar and slips away.', q: 'Go unseen for 4 seconds.', e: 'Poison an enemy and put them to sleep.', r: 'A spinning kick that stuns.', c: 'A second of rapid, piercing bolts.', air: 'Drop on an enemy and spring off again.' },
  human: { who: 'Healer', line: 'Keeps friends alive and holds enemies.', q: 'Friends near you carry a flame: their next hits burn.', e: 'Heal a friend, and a little those beside them.', r: 'Leave one enemy helpless.', c: 'A ring that heals friends and fells enemies. Hold to keep it back.', air: 'Fly through people, hurting and healing.' },
};
function cards() {
  $('classes').replaceChildren(...ALL.map(c => { const d = CLASSES[c], b = document.createElement('button'), cv = document.createElement('canvas'), n = document.createElement('strong'), w = document.createElement('em'), r = document.createElement('span'); b.type = 'button'; b.className = 'cls'; b.dataset.c = c; b.setAttribute('aria-pressed', String(c === pick)); const up = document.createElement('canvas'), pic = document.createElement('i'); pic.className = 'pic'; pic.append(cv, up); cv.width = up.width = 720; cv.height = up.height = 560; view.portrait(cv, c, undefined, undefined, undefined, true, up); n.textContent = d.name; w.textContent = BRIEF[c].who; r.textContent = BRIEF[c].line; b.append(pic, n, w, r); b.onclick = () => choose(c); return b; })); skills();
}
/** Pages are laid out for a window of 1280 by 720 and grow with a larger one, as a book is held nearer. */
const grow = () => document.documentElement.style.setProperty('--z', String(touch ? 1 : Math.max(1, Math.min(3, innerWidth / 1280, innerHeight / 720)))); addEventListener('resize', grow); grow();
/* The wings sit on the upper edge of the page, wherever that is. The page may still be sliding in, so its place is reckoned and not measured; `offsetHeight` counts the growth in some browsers and not in others. */ const perch = () => { const l = $('lobby'), z = +document.documentElement.style.getPropertyValue('--z') || 1, h = l.offsetHeight; if (!h) return; const tall = l.getBoundingClientRect().height / h > (1 + z) / 2 || z === 1 ? h : h / z; $('wings').style.setProperty('--top', `${(innerHeight / z - tall) / 2}px`); }; new ResizeObserver(perch).observe($('lobby')); addEventListener('resize', perch);
/** The five abilities of the fighter that is picked. */
function skills() {
  const k = CLASSES[pick].kit, all: [Slot | 'air', string, { text: string }][] = [...(['q', 'e', 'r', 'c'] as Slot[]).map(s => [s, k[s].name, k[s]] as [Slot, string, typeof k.q]), ['air', AERIAL[pick].name, AERIAL[pick]]];
  const more = (s: string) => { $('detail').textContent = s; $('detail').hidden = !s; $('keyline').hidden = !!s; }; more('');
  $('skills').replaceChildren(...all.map(([s, name, a]) => { const o = document.createElement('div'), t = document.createElement('strong'), key = document.createElement('b'), p = document.createElement('span'); o.tabIndex = 0; key.dataset.k = s === 'air' ? 'melee' : s; key.textContent = binds.first(s === 'air' ? 'melee' : s); t.textContent = name; p.textContent = BRIEF[pick][s]; if (s === 'air') { const i = document.createElement('i'); i.textContent = 'in the air'; t.append(' ', i); } o.append(icon(pick, s), key, t, p); o.onpointerenter = o.onfocus = () => more(`${name}: ${a.text.replace('Ultimate. ', '')}`); o.onpointerleave = o.onblur = () => more(''); return o; }));
}
/** How fast the match runs. `PACE` is what the owner calls 100%: a tenth slower than the rules count, for everything alike. On top of it comes the slider of developer mode, in a match of one's own. */
const PACE = 0.9; function pace() { if (attract) return PACE; if (net?.kind !== 'guest') match!.pace = mine() ? +paced().value || 1 : 1; return mine() && dev.still ? 0 : PACE * match!.pace; }
let last = 0, acc = 0, /** Time let go by one step at a time. */ stepped = 0, prev: { x: number; y: number; z: number }[] = [];
function frame(now: number) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; let m = match!;
  /* A slow computer rests from the picture behind the menu while it joins a friend, or the connection has to wait for it. */ if (joining && dt >= 0.1) rest = 30; if (joining && rest-- > 0) return;
  if (net?.game) pump(now); else if ((live || attract) && flight <= 0) { acc += dt * pace(); stepped = 0; if (mine() && dev.still && dev.steps > 0) { dev.steps--; stepped = DT; acc += DT; } while (acc >= DT) { acc -= DT; prev = m.units.map(u => ({ x: u.x, y: u.y, z: u.z })); m.step(m.units.map((u, i) => brains[i] ? brains[i]!.decide(m, u) : u.foe ? idle() : read())); events(m); if (attract && m.over) { setup(false); return; } if (!live && !attract) break; } }
  pad = readPad(); if (pad) hands(pad, dt);
  if (flight > 0) { flight -= dt; const beat = Math.floor((FLIGHT - flight) / 1.15); if (beat > drums) { drums = beat; sfx.drum(0.6 + 0.1 * beat); } if (flight <= 0) land(); }
  // Fallen: the camera turns to whoever did it, until the player looks elsewhere.
  if (!attract && !me.alive && slayer?.alive) { const to = Math.atan2(slayer.y - me.y, slayer.x - me.x); look.yaw += Math.atan2(Math.sin(to - look.yaw), Math.cos(to - look.yaw)) * (1 - Math.exp(-3 * dt)); } else if (me.alive && slayer) { slayer = null; look.yaw = me.aim; look.pitch = -0.1; }
  if (attract) { look.yaw += Math.atan2(Math.sin(me.aim - look.yaw), Math.cos(me.aim - look.yaw)) * (1 - Math.exp(-2 * dt)); look.pitch = -0.16; } else if (live) edges(dt);
  m = match!; const off = net?.kind === 'guest' && net.game ? net.game.off : null, shift = (k: number) => off?.forEach((o, i) => { const u = m.units[i]!; u.x += o.x * k; u.y += o.y * k; u.z += o.z * k; });
  shift(1); view.draw(m, me, look, finale >= 0 ? dt * (finale += dt, finale < 1.6 ? 0.22 : 0.6) : live || attract || net?.game ? dt * pace() + stepped : 0, acc / DT, prev, attract); shift(-1); if (!attract) hud(dt);
  music(!attract && !m.over, live, !m.quest);
  if (net?.kind === 'guest' && net.game && now - net.heard > 2500 && !m.over) say('Waiting for the host', 0.1);
}
// ---- Online: one browser hosts the match, the others connect to it with an invite link.
interface Hosting { kind: 'host'; code: string; stop: () => void; wires: Map<string, { w: Wire; at: number; /** Called when they say that they are still there. */ still?: () => void }>; players: Player[]; game: HostGame | null; heard: Ev[] }
interface Visiting { kind: 'guest'; wire: Wire; id: string; players: Player[]; bots: Bots; goal: number; rules: Rules; playing: boolean; game: GuestGame | null; heard: number }
let net: Hosting | Visiting | null = null, last2 = 0;
const nameBox = $<HTMLInputElement>('name'), myName = () => cleanName(nameBox.value), note = (s: string) => { $('netmsg').textContent = s; };
const tell = (m: unknown) => { if (net?.kind === 'host') for (const { w } of net.wires.values()) w.send(m); };
/** How many bots each team may have, from the two menus. */
const limits = (): Bots => rules().quest ? [+$<HTMLSelectElement>('bots4').value, 0] : rules().ffa ? [+$<HTMLSelectElement>('bots9').value, 0] : [+$<HTMLSelectElement>('bots0').value, +$<HTMLSelectElement>('bots1').value];
/** Everyone for themselves or not, and with cooldowns or without. */
const rules = (): Rules => ({ ffa: $<HTMLSelectElement>('mode').value === 'ffa', quick: $<HTMLSelectElement>('quick').value === '1', ...($<HTMLSelectElement>('mode').value === 'green' ? { quest: 1 } : {}), ...(!net && $<HTMLSelectElement>('mode').value === 'yard' ? { yard: true } : {}) });
/** Points that win, from the menu beside the bots' skill. */
const goal = () => +$<HTMLSelectElement>('goal').value || LIMIT;
/** The options under the opening page. In a lobby they are always out. */ let opened = false;
/** Show who is in the lobby, and pass it on to the guests when we are the host. */
function room() {
  /* Practice is for one alone. */ { const s = $<HTMLSelectElement>('mode'), o = s.querySelector<HTMLOptionElement>('[value=yard]')!; o.hidden = o.disabled = !!net; if (net && s.value === 'yard') s.value = 'teams'; }
  const set = net?.kind === 'guest' ? net.rules : rules(), free = set.ffa, green = !!set.quest, one = free || green; if (green) view.summon(); text($('lead'), set.yard ? 'Try anything at your own pace. One stands still, one moves, one fights back, and a friend needs healing.' : green ? net ? 'Up to five of you against the Green Knight. Stand beside a fallen friend to pick them up.' : (limits()[0] ? `You and ${limits()[0]} bot${limits()[0] > 1 ? 's' : ''} against the Green Knight. They pick you up when you fall, and you can pick them up.` : 'Alone against the Green Knight, or with bots: see Options.') + ' He strikes a bargain: a blow for a blow.' : (free ? 'Every wish seeker chases the Holy Grail alone.' : 'Two teams of wish seekers chase the Holy Grail.') + (set.quick ? ' Even ultimates have no cooldowns.' : '') + ' Stay close to it to fill your wish: first to ' + (net?.kind === 'guest' ? net.goal : goal()) + ' points wins.'); q1('#bots span').textContent = 'Bot skill'; q1('#teams h3').textContent = one ? 'Players' : 'Red team'; $('blue').hidden = $('to0').hidden = one; $('teams').classList.toggle('free', one);
  $('lobby').classList.toggle('together', !!net); $('offline').hidden = !!net; $('teams').hidden = !net; $('invite').hidden = net?.kind !== 'host'; $('how').hidden = $('skills').hidden = !!net; $('more').hidden = !net && !opened; $('allies').hidden = net?.kind === 'guest' || !green; for (const k of ['bots', 'fill0', 'fill1', 'fill', 'aims', 'modes', 'quickly']) $(k).hidden = net?.kind === 'guest' || (k === 'fill' ? !free : (k === 'fill0' || k === 'fill1') && free) || (green && ['bots', 'fill0', 'fill1', 'fill', 'aims'].includes(k)) || (!!set.yard && k !== 'modes'); q1('#fill0 span').textContent = net ? 'Red bots' : 'Ally bots'; q1('#fill1 span').textContent = net ? 'Blue bots' : 'Enemy bots'; $('quit').textContent = net?.kind === 'host' ? 'Close lobby' : 'Leave lobby'; const p = $<HTMLButtonElement>('play'); p.disabled = false; p.textContent = set.yard ? 'Start practice' : 'Start match'; if (!net) return;
  if (net.kind === 'host') { $<HTMLInputElement>('url').value = inviteLink(net.code); for (const [id, { w }] of net.wires) w.send({ t: 'room', you: id, players: seen(net.players), bots: limits(), goal: goal(), rules: rules(), playing: !!net.game && !net.game.match.over }); } else { p.disabled = !net.playing; p.textContent = net.playing ? 'Join match' : 'Waiting for the host'; }
  const id = net.kind === 'host' ? 'host' : net.id, mine = net.players.find(q => q.id === id)?.team, bots: Bots = net.kind === 'host' ? limits() : net.bots;
  for (const t of [0, 1] as const) { const on = net.players.filter(q => one || q.team === t), size = free ? TEAM_SIZE * 2 : green ? Math.max(TEAM_SIZE, on.length) : TEAM_SIZE; $('team' + t).replaceChildren(...Array.from({ length: size }, (_, i) => { const li = document.createElement('li'), q = on[i]; li.textContent = q ? `${q.name}${q.id === id ? ' (you)' : q.id === 'host' ? ' (host)' : ''}, ${CLASSES[q.cls].name}` : i < Math.min(size, on.length + bots[t]) ? 'Bot' : 'Empty'; if (!q) li.className = 'bot'; return li; })); const b = $<HTMLButtonElement>('to' + t); b.disabled = mine === t || on.length >= TEAM_SIZE; b.textContent = mine === t ? 'Your team' : on.length >= TEAM_SIZE ? 'Full' : 'Join this team'; }
}
/** While a connection is being made, nothing else can be started. */
function busy(s: string) { note(s); $<HTMLButtonElement>('open').disabled = $<HTMLButtonElement>('play').disabled = true; $('play').textContent = 'Connecting…'; }
/** Our own name, class or team changed in the lobby. */
function change(team?: 0 | 1) { if (!net) return; const set = { name: myName(), cls: pick, ...(team === undefined ? {} : { team }) }; if (net.kind === 'guest') net.wire.send({ t: 'set', ...set }); else { alter('host', set); net.game?.change('host', pick); room(); } }
/** Pick a class, in the lobby or from the menu during a match. */
function choose(c: Cls) { pick = c; skills(); change(); document.querySelectorAll<HTMLElement>('.cls').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.c === c))); if (!net && !attract) match!.change(me, c); kits(); }
/** The class buttons in the menu, and when a new choice takes effect. */
function kits() {
  $('kits').replaceChildren(...ALL.map(c => { const b = document.createElement('button'); b.type = 'button'; b.dataset.p = c; b.textContent = CLASSES[c].name; b.setAttribute('aria-pressed', String(c === pick)); b.onclick = () => { choose(c); $('kits').querySelector<HTMLElement>(`[data-p=${c}]`)!.focus(); }; return b; }));
  $('kitmsg').textContent = pick === me.cls ? match!.yard ? 'Pick another class to change at once.' : 'Pick another class to come back as it.' : me.alive && (me.safe <= 0 || match!.quest && match!.time >= LIFT.dress) ? `You will be ${CLASSES[pick].name} the next time you come back.` : `Changing to ${CLASSES[pick].name}.`;
}
function alter(id: string, m: { name?: unknown; cls?: unknown; team?: unknown }) { const h = net as Hosting, p = h.players.find(q => q.id === id); if (!p) return; if (m.name !== undefined) p.name = cleanName(m.name); if (isCls(m.cls)) p.cls = m.cls; if ((m.team === 0 || m.team === 1) && m.team !== p.team && h.players.filter(q => q.team === m.team).length < TEAM_SIZE) p.team = m.team; }
function quit(why = '') { const n = net; net = null; if (n?.kind === 'host') { for (const { w } of n.wires.values()) { w.onClose = () => {}; w.send({ t: 'bye' }); } setTimeout(n.stop, 300); } else if (n) { n.wire.onClose = () => {}; n.wire.close(); history.replaceState(null, '', location.pathname + location.search); } lobby(); note(why); }
async function openLobby() {
  $('retry').hidden = true; busy('Opening a lobby…'); const code = newCode();
  try { const stop = await host(code, greet); net = { kind: 'host', code, stop, wires: new Map(), players: [{ id: 'host', name: myName(), team: 0, cls: pick }], game: null, heard: [] }; note('Send the link to your friends. Keep this page open: the match runs on your computer.'); } catch (e) { note((e as Error).message); } $<HTMLButtonElement>('open').disabled = false; room();
}
/** The host's side of one guest. Everything a guest sends is checked before it is used. */
function greet(w: Wire) {
  const h = net as Hosting | null; if (h?.kind !== 'host') { w.close(); return; } let met = false, shut = false;
  w.onMessage = raw => {
    const m = raw as Record<string, unknown> | null, inn = h.wires.has(w.id); if (net !== h || !m || typeof m !== 'object') return;
    if (m.t === 'hi' && !inn) {
      if (met) return; met = true;
      const enter = (key?: string) => {
        const no = m.v !== PROTO ? 'Your page is a different version of the game. Reload it, and ask the host to reload too.' : h.players.length >= TEAM_SIZE * 2 ? 'This lobby is full.' : ''; if (no) { w.send({ t: 'no', why: no }); setTimeout(() => w.close(), 500); return; }
        const n = (t: number) => h.players.filter(q => q.team === t).length, was = h.game?.side(key); h.wires.set(w.id, { w, at: performance.now() }); h.players.push({ id: w.id, name: cleanName(m.name), cls: isCls(m.cls) ? m.cls : 'orc', team: was !== undefined && n(was) < TEAM_SIZE ? was : n(1) < n(0) ? 1 : 0, ...(key ? { key } : {}) }); room();
      };
      // The same browser as somebody who is here: either their old line is dead and we have not noticed, or it is a second page of theirs. The old one is asked.
      const key = isKey(m.key) ? m.key : undefined, old = key && h.players.find(q => q.key === key), line = old ? h.wires.get(old.id) : undefined; if (!line) { enter(key); return; }
      let done = false; const go = (alive: boolean) => { if (done) return; done = true; clearTimeout(t); delete line.still; if (net !== h || shut) return; if (!alive) { line.w.onClose(); line.w.close(); } enter(alive ? undefined : key); }, t = setTimeout(() => go(false), 4000); line.still = () => go(true); line.w.send({ t: 'still' });
    } else if (!inn) return; else if (m.t === 'still') h.wires.get(w.id)!.still?.(); else if (m.t === 'set') { alter(w.id, m); if (isCls(m.cls)) h.game?.change(w.id, m.cls); room(); }
    else if (m.t === 'join' && h.game && !h.game.match.over) { const you = h.game.join(h.players.find(q => q.id === w.id)!); if (you < 0) w.send({ t: 'note', why: h.game.match.quest ? 'Five are fighting already. You are next if someone leaves.' : 'That team is full of players. Pick the other one.' }); else { w.send({ t: 'start', you, seats: h.game.seats(), rules: h.game.rules }); tell({ t: 'seats', seats: h.game.seats() }); h.wires.get(w.id)!.at = performance.now(); } }
    else if (m.t === 'out' && h.game) { h.game.leave(w.id); tell({ t: 'seats', seats: h.game.seats() }); }
  };
  w.onPacket = b => { const g = h.wires.get(w.id); if (g) { g.at = performance.now(); h.game?.receive(w.id, b); } };
  w.onClose = () => { shut = true; if (!h.wires.delete(w.id)) return; h.players = h.players.filter(q => q.id !== w.id); h.game?.leave(w.id); if (net === h) { if (h.game) tell({ t: 'seats', seats: h.game.seats() }); room(); } };
}
function startOnline() { const h = net as Hosting; h.game = new HostGame(h.players, +$<HTMLSelectElement>('skill').value, 1 + Math.floor(Math.random() * 2e9), limits(), rules()); h.game.match.goal = goal(); h.heard = []; const seats = h.game.seats(); for (const [id, g] of h.wires) { g.at = performance.now(); if (h.game.who.indexOf(id) < 0) g.w.send({ t: 'note', why: 'The match is full. You are next if someone leaves.' }); else g.w.send({ t: 'start', you: h.game.who.indexOf(id), seats, rules: h.game.rules }); } room(); seat(h.game.match, h.game.who.indexOf('host')); }
function seat(m: Match, you: number) { match = m; me = m.units[you]!; prev = []; acc = 0; last2 = performance.now(); solo(m.ffa ? me.team : -1); if (m.quest) view.summon(); view.reset(); attract = false; enter(); setTimeout(() => { if (live && !locked() && !touch) say('Click to look around', 3); }, 600); }
/** What tells the host of this lobby that it is us again, after a lost connection or in a new page. A new one for every lobby. */
let kept = ''; function ticket(code: string) { try { kept = localStorage.getItem('arena.back') ?? kept; } catch { /* storage blocked: it holds as long as this page */ } const [c, k] = kept.split(' '); if (c === code && isKey(k)) return k; const key = newCode() + newCode(); kept = `${code} ${key}`; try { localStorage.setItem('arena.back', kept); } catch { /* as above */ } return key; }
let joining = false, rest = 0;
async function visit(code: string) {
  if (joining) return; joining = true; $('retry').hidden = true; busy('Joining your friend’s game…');
  try {
    const wire = await join(code, n => note(`Still trying to join your friend’s game (try ${n} of 3)…`)), g: Visiting = net = { kind: 'guest', wire, id: '', players: [], bots: [TEAM_SIZE, TEAM_SIZE], goal: LIMIT, rules: PLAIN, playing: false, game: null, heard: performance.now() };
    wire.onClose = () => { if (net === g) quit('The host closed the game, or the connection was lost.'); }; wire.onPacket = b => { g.heard = performance.now(); g.game?.receive(b); };
    wire.onMessage = raw => { const m = raw as { t: string; why: string; you: string & number; players: Player[]; bots: Bots; goal: number; rules: Rules; playing: boolean; seats: Seat[]; e: Ev[]; s: number[] }; if (net !== g || !m) return; if (!g.game || g.game.match.over) g.heard = performance.now();
      if (m.t === 'room') { g.id = m.you; g.players = m.players; g.bots = m.bots; g.goal = m.goal; g.rules = m.rules; g.playing = m.playing; room(); if (!g.game) { const side = m.rules.ffa || m.rules.quest ? 'class' : ''; note(m.playing ? `The match has started. Pick a ${side || 'team'} and jump in.` : `You are in. Pick a class${side ? '' : ' and a team'}.`); }; }
      else if (m.t === 'start') { g.game = new GuestGame(m.seats, m.you, m.rules); g.heard = performance.now(); seat(g.game.match, m.you); }
      else if (m.t === 'seats') g.game?.roster(m.seats); else if (m.t === 'ev') { if (g.game) { g.game.hear(document.hidden ? m.e.filter(e => e.type === 'over') : m.e); if (m.e.some(e => e.type === 'over')) g.game.match.score = m.s; } }
      else if (m.t === 'stop') { g.game = null; lobby(); note('The host ended the match.'); } else if (m.t === 'still') wire.send({ t: 'still' }); else if (m.t === 'note') note(m.why); else if (m.t === 'no') quit(m.why); else if (m.t === 'bye') quit('The host closed the lobby.'); };
    wire.send({ t: 'hi', v: PROTO, name: myName(), cls: pick, key: ticket(code) });
  } catch (e) { note((e as Error).message); $('retry').hidden = false; } joining = false; $<HTMLButtonElement>('open').disabled = false; room();
}
/** How long the other side may be silent, in ms, before it counts as gone. A computer can hitch for many seconds as a match starts, and people who leave say so. */
const SILENT = 30000; let woke = performance.now();
/** Time this page itself was stuck must not count as silence from the others. */
function awake(now: number) { const gap = now - woke; woke = now; if (gap < 400 || !net) return; if (net.kind === 'guest') net.heard += gap; else for (const g of net.wires.values()) g.at += gap; }
/** Step an online match up to `now`. It never pauses: with the menu open or the window in the back, our fighter just stands there. */
function pump(now: number) {
  awake(now);
  acc += Math.max(0, Math.min(0.25, (now - last2) / 1000)) * pace(); last2 = now;
  while (acc >= DT && net?.game) {
    acc -= DT; const i = live ? read() : { ...idle(), aim: look.yaw }, m = net.game.match; if (m.over) { m.events = []; continue; }
    if (net.kind === 'guest') { net.wire.packet(net.game.step(i)); prev = net.game.prev; events(m); continue; }
    const h = net, g = net.game; prev = m.units.map(u => ({ x: u.x, y: u.y, z: u.z })); g.step('host', () => i); h.heard.push(...m.events.filter(e => e.type !== 'deny'));
    if (g.tick % EVERY === 0 || m.over) { const e = lean(h.heard); h.heard = []; for (const [id, { w, at }] of h.wires) if (g.who.includes(id)) { if (e.length) w.send({ t: 'ev', e, s: m.score }); w.packet(g.snapshot(id)); if (now - at > SILENT) { g.leave(id); w.send({ t: 'stop' }); tell({ t: 'seats', seats: g.seats() }); } } }
    events(m); if (m.over) room();
  }
}
function online() {
  const old = (() => { try { return localStorage.getItem('arena.name') ?? ''; } catch { return ''; } })(); nameBox.value = old; nameBox.onchange = () => { try { localStorage.setItem('arena.name', nameBox.value); } catch { /* storage blocked */ } change(); };
  if (!canPlay()) { $('open').hidden = $('namerow').hidden = true; $('web').hidden = false; return; }
  $('bots0').onchange = $('bots1').onchange = room; $('open').onclick = () => { unlock(); void openLobby(); }; $('quit').onclick = () => quit(); $('retry').onclick = () => { const c = inviteCode(); if (c && !net) void visit(c); }; $('to0').onclick = () => change(0); $('to1').onclick = () => change(1);
  $('copy').onclick = async () => { const u = $<HTMLInputElement>('url'); u.select(); try { await navigator.clipboard.writeText(u.value); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Press Ctrl+C'; } setTimeout(() => { $('copy').textContent = 'Copy link'; }, 2000); };
  // Browsers stop drawing a page in the background, so a worker keeps the host's match going for everyone else.
  const tick = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 16)'], { type: 'text/javascript' }))); let beat = 0; tick.onmessage = () => { const now = performance.now(); awake(now); if (net?.kind === 'host' && now - beat > 2000) { beat = now; tell({ t: 'here' }); } if (net?.kind === 'guest' && now - net.heard > SILENT) { quit('Lost the connection to the host.'); return; } if (document.hidden && net?.kind === 'host' && net.game) pump(performance.now()); };
  const code = inviteCode(); if (code) void visit(code); addEventListener('hashchange', () => { const c = inviteCode(); if (c && !net) void visit(c); }); addEventListener('pagehide', () => { if (net?.kind === 'guest') net.wire.close(); else tell({ t: 'bye' }); });
}
/** A gamepad: the right stick looks, Start pauses, and in the menus the pad moves between buttons. */
function hands(p: Pad, dt: number) {
  if (p.fresh.length) { unlock(); if (!$('title').hidden && ready) { open(); return; } if (flight > 0) { land(); return; } }
  if (p.fresh.includes(PAUSE) && match && !match.over && !attract) { live ? stop() : resume(); return; }
  if (live) { steer(p.yaw * dt * (0.4 + 0.6 * speed), p.pitch * dt * (0.4 + 0.6 * speed)); if (p.fresh.includes(8)) board('Scores', false); else if (!p.on.has('scores') && !held.has('Tab') && scores) $('board').hidden = true; scores = p.on.has('scores'); $('info').hidden = !(p.on.has('info') || on('info')); return; }
  const list = [...document.querySelectorAll<HTMLElement>('.panel:not([hidden]) button:not(:disabled):not([hidden])')].filter(b => b.offsetParent), at = list.indexOf(document.activeElement as HTMLElement), step = p.fresh.some(b => b === 13 || b === 15) ? 1 : p.fresh.some(b => b === 12 || b === 14) ? -1 : 0; if (step && list.length) list[(at + step + list.length) % list.length]!.focus(); if (p.fresh.includes(0)) list[at]?.click();
}
/** Phones and tablets: the controls on the glass, and words that fit fingers in place of keys. */
function fingers() {
  const at = (a: binds.Action) => '@' + a;
  mount($('hud'), { any: () => { unlock(); if (flight > 0) land(); }, pause: () => { if (match && !match.over && !attract) stop(); }, down: a => { down(at(a)); if (a === 'scores') board('Scores', false); if (a === 'info') $('info').hidden = false; }, up: a => { held.delete(at(a)); if (a === 'scores' && match && !match.over) $('board').hidden = true; if (a === 'info') $('info').hidden = true; },
    turn: (x, y) => { if (!live) return; steer(x * 0.0062 * speed, -y * 0.0048 * speed); } });
  $('lessons').replaceChildren(...LESSONS.map(([t, all]) => { const d = document.createElement('div'), h = document.createElement('h3'), u = document.createElement('ul'); h.textContent = t; u.append(...all.map(s => { const li = document.createElement('li'); li.textContent = s; return li; })); d.append(h, u); return d; }));
  $('speed').closest('label')!.firstChild!.textContent = 'Look speed '; const turned = document.createElement('p'); turned.id = 'turned'; turned.textContent = 'Turn your screen on its side to play.'; document.body.append(turned);
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) void (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape').catch(() => {}); });
}
let leafed: Leafed | null = null, ready = false, scores = false, /** Whether a match fills the screen. */ wide = store.get('wide', 1) === 1;
/** Where the wheel stands on the title, as the style sheet has it. */ const spot = () => { const r = $('wheel').getBoundingClientRect(); return { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight, r: r.height / 2 / innerHeight }; };
/** From the title to the first page. */
function open() { if ($('title').hidden) return; unlock(); wash(() => { $('title').hidden = true; $('lobby').hidden = false; view.menu(halo()); }); }
/** How far the opening has come, on the title. */ const progress = async (q: number, s: string) => { leafed?.wake(q); $('load').textContent = s; await new Promise(r => setTimeout(r, 30)); };
async function boot() {
  /* Kept as 1 for the first choice and 2 for the second, since the store treats 0 as missing. */ for (const [k, first, second] of [['mode', 'teams', 'ffa'], ['quick', '0', '1']] as const) { const s = $<HTMLSelectElement>(k), third = k === 'mode' ? 'green' : ''; s.value = [first, second, third || first, k === 'mode' ? 'yard' : first][store.get(k, 1) - 1] ?? first; s.onchange = () => { store.set(k, s.value === second ? 2 : s.value === third ? 3 : s.value === 'yard' ? 4 : 1); room(); }; } $('bots9').onchange = $('bots4').onchange = () => room();
  { const g = paced(); g.value = String(store.get('pace2', 1)); g.oninput = () => { store.set('pace2', +g.value); tools(); }; dev.on = store.get('dev', 2) === 1; $('dev').onclick = () => develop(!dev.on); }
  { const g = $<HTMLSelectElement>('drill'), all = Object.keys(DRILLS) as Drill[]; g.append(...all.map(k => new Option(DRILLS[k], k))); g.value = yard.drill; g.onchange = () => { yard.drill = g.value as Drill; store.set('drill', all.indexOf(yard.drill) + 1); }; for (const k of ['spare', 'brim', 'cools'] as const) $(k).onclick = () => { yard[k] = !yard[k]; store.set(k, yard[k] ? 1 : 2); tend(); }; $('anew').onclick = () => { setup(true); enter(); }; }
  { const g = $<HTMLSelectElement>('goal'); g.value = String(store.get('goal', LIMIT)); if (!g.value) g.value = String(LIMIT); g.onchange = () => { store.set('goal', goal()); room(); }; }
  /* The web version can be installed like any other game. The single-file copy has no such files beside it. */ if (/github\.io$/.test(location.hostname)) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); }
  { const o = $('wide'), show = () => { o.textContent = `Fill the screen ${wide ? 'on' : 'off'}`; o.hidden = !document.fullscreenEnabled; }; o.onclick = () => { wide = !wide; store.set('wide', wide ? 1 : 2); show(); }; show(); }
  // The book answers the hand: a quill for what is pointed at, a page for what is pressed.
  let over: Element | null = null; document.addEventListener('pointerover', e => { const b = (e.target as Element).closest?.('button, select') ?? null; if (b && b !== over && !live) sfx.quill(); over = b; }); document.addEventListener('click', e => { const b = (e.target as Element).closest?.('button'); if (b && !live && b.id !== 'mute') { unlock(); b.id === 'play' || b.id === 'again' ? sfx.seal() : sfx.page(); } }, true);
  await Promise.all(['500 17px "Alegreya"', '700 17px "Alegreya"', '800 17px "Alegreya"', '400 17px "Uncial Antiqua"'].map(f => document.fonts.load(f).catch(() => null))); if (!plainly) { leafed = new Leafed($('wheel'), touch); $('title').classList.add('turns'); await progress(0.06, 'Opening the book'); } await unroll(); await progress(0.16, 'Gilding the pages'); dress(touch); if (touch) fingers(); await progress(0.34, 'Raising the stones');
  stiff.hair = touch;
  view = new View($<HTMLCanvasElement>('view'), $<HTMLCanvasElement>('over')); view.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; await progress(0.7, 'Painting the heroes'); cards(); room(); relabel(); setup(false); await progress(0.92, 'Tuning the bells');
  const p = $<HTMLButtonElement>('play'); p.disabled = false; p.onclick = $('again').onclick = begin; $('swap').onclick = $('back').onclick = () => wash(lobby); $('resume').onclick = resume; $('mute').onclick = () => { muted = !muted; setMuted(muted); $('mute').textContent = muted ? 'Sound off' : 'Sound on'; };
  { const b = $('metering'), show = () => { b.textContent = `Damage meter ${metering ? 'on' : 'off'}`; $('meter').hidden = !metering; }; b.onclick = () => { metering = !metering; store.set('meter', metering ? 1 : 2); tally = 0; show(); }; show(); }
  for (const b of document.querySelectorAll<HTMLButtonElement>('.full')) { b.hidden = !document.fullscreenEnabled; b.onclick = () => void full(); } document.addEventListener('fullscreenchange', () => document.querySelectorAll('.full').forEach(b => { b.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; })); $('tune').closest('label')!.hidden = !TUNE; const sp = $<HTMLInputElement>('speed'); sp.value = String(speed); sp.oninput = () => { speed = +sp.value; store.set('speed', speed); }; { const o = $<HTMLInputElement>('tune'), v = store.get('music', 1.6) - 1; o.value = String(v); setMusic(v); o.oninput = () => { setMusic(+o.value); store.set('music', 1 + +o.value); }; } const vols = [...document.querySelectorAll<HTMLInputElement>('.vol')], setVol = (v: number) => { setVolume(v); vols.forEach(o => { o.value = String(v); }); }; /* stored as 1 to 2, since the store treats 0 as missing */ setVol(store.get('volume', 2) - 1); for (const o of vols) { o.oninput = () => { unlock(); if (muted) $('mute').click(); setVol(+o.value); store.set('volume', 1 + +o.value); }; o.onchange = () => sfx.sample(); } const ef = $('effect'), show = () => { ef.textContent = view.paint ? 'Brush effect on' : 'Brush effect off'; }; view.paint = store.get('paint', 1) === 1; ef.onclick = () => { view.paint = !view.paint; store.set('paint', view.paint ? 1 : 2); show(); }; show();
  online(); addEventListener('resize', () => { if (view.wheel) view.wheel.at = view.staged === 'menu' ? halo() : spot(); }); addEventListener('pointermove', e => view.wheel?.gaze.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)); if (plainly) { $('title').hidden = true; $('lobby').hidden = false; view.menu(halo()); } else { view.stage('title'); const old = leafed!; view.raise({ angles: old.angles, at: spot() }); leafed = null; setTimeout(() => old.drop(), 1600); const wait = setInterval(() => { if (tuned() < 0.55 && performance.now() < 20000) return; clearInterval(wait); ready = true; view.wheel?.stop(); $('title').classList.add('ready'); $('load').textContent = touch ? 'Tap to begin' : 'Press any key'; }, 60); $('title').onclick = () => { if (ready) open(); }; addEventListener('keydown', e => { if (ready && !$('title').hidden && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); open(); } }); } document.body.classList.add('up'); requestAnimationFrame(frame); Object.assign(window, { game: () => ({ air: AIR, match, me, view, look, medal }) });
}
boot().catch(e => { console.error(e); $('lead').textContent = 'The arena could not start in this browser. Try a recent version of Chrome, Edge, Firefox or Safari.'; });
