import { anthem, RATE } from './music';
import { BOOK, SR, plain, take, type Take } from './foley.ts';
import { AIR } from './breeze';
import Bake from './bake?worker&inline';
import airy from './sounds/gust.mp3?inline';
import recorded from './sounds/foley.mp3?inline';
import meadow from './sounds/plain.mp3?inline';
import waltz from './sounds/song.mp3?inline';
import { CUTS, MONO } from './sounds/foley';

// ---- The mixing desk. Sounds come from ElevenLabs (`sounds`), or from `foley.ts` until those are ready; here they are placed, sent through the stones, and balanced.
let ctx: AudioContext | undefined, /** Everything. */ out: GainNode, /** The fight around you, which steps back for a moment when you land something big. */ world: GainNode, /** What is yours: your hits, your kills, the book. */ mine: GainNode, /** Short echoes off standing stones. */ henge: ConvolverNode, /** A long, high nave, for what is holy. */ nave: ConvolverNode, bed: GainNode | null = null, muted = false;
/** Fading noise that darkens as it dies, after a few clear echoes: the sound of a place. */
function place(c: AudioContext, len: number, power: number, echoes: readonly number[], dark: number) { const ir = c.createBuffer(2, Math.ceil(c.sampleRate * len), c.sampleRate); for (let e = 0; e < 2; e++) { const h = ir.getChannelData(e); let low = 0; for (let i = 0; i < h.length; i++) { const q = i / h.length; low += (Math.random() * 2 - 1 - low) * (dark - dark * 0.8 * q); h[i] = low * (1 - q) ** power * Math.min(1, i / (c.sampleRate * 0.012)); } echoes.forEach((t, n) => { const at = Math.floor((t + (e ? 0.0031 : 0) * (n % 2 ? 1 : -1)) * c.sampleRate); for (let i = 0; i < 90; i++) h[at + i]! += (Math.random() * 2 - 1) * 0.9 / (n + 1.5) * (1 - i / 90); }); } const v = c.createConvolver(); v.buffer = ir; return v; }
export function unlock() {
  try {
    if (!ctx) {
      const c = ctx = new AudioContext(), stop = c.createDynamicsCompressor(), glue = c.createDynamicsCompressor(); out = c.createGain(); out.gain.value = gain(); world = c.createGain(); mine = c.createGain();
      glue.threshold.value = -20; glue.ratio.value = 3; glue.attack.value = 0.006; glue.release.value = 0.18; world.connect(glue).connect(out); mine.connect(out); stop.threshold.value = -4; stop.knee.value = 3; stop.ratio.value = 20; stop.attack.value = 0.001; stop.release.value = 0.09; out.connect(stop).connect(c.destination);
      henge = place(c, 1.1, 3.4, [0.021, 0.034, 0.058, 0.083, 0.127], 0.5); nave = place(c, 3.4, 2.6, [0.03, 0.05], 0.42); henge.connect(world); nave.connect(world);
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  } catch { ctx = undefined; }
}
let volume = 1; const gain = () => muted ? 0 : 0.8 * volume;
export function setMuted(m: boolean) { muted = m; if (ctx) out.gain.value = gain(); level(); }
/** Overall loudness, 0 to 1. Squared, so the slider sounds even along its length. */
export function setVolume(v: number) { volume = v * v; if (ctx) out.gain.value = gain(); level(); }

// ---- The shelf of finished sounds. A worker fills it from the moment the page opens; where a page may not have one, they are made here, a few at a time.
const /** The recorded ones, once unpacked. */ real = new Map<string, AudioBuffer[]>(), shelf = new Map<string, { raw: Take | null; buf: AudioBuffer | null }>(), total = Object.values(BOOK).reduce((n, b) => n + b[0], 1); let alone = true;
const store = (name: string, n: number, raw: Take) => shelf.set(name + n, { raw: real.has(name) ? null : raw, buf: null });
async function byHand() { alone = true; const rest = () => new Promise<void>(f => setTimeout(f, 12)); for (const k in BOOK) for (let n = 0; n < BOOK[k]![0]; n++) { if (!shelf.has(k + n)) { store(k, n, take(k, n)); await rest(); } } if (!shelf.has('plain0')) store('plain', 0, await plain(rest)); }
/** Only where a browser cannot read the recordings. Otherwise nobody ever hears a sound made by code, the owner's wish. */ let lost = false;
function bake() { lost = true; try { const w = new Bake(); alone = false; w.onmessage = (e: MessageEvent<{ name: string; n: number; t: Take }>) => { store(e.data.name, e.data.n, e.data.t); if (shelf.size >= total) w.terminate(); }; setTimeout(() => { if (!shelf.size && !alone) { w.terminate(); void byHand(); } }, 9000); w.onerror = e => { e.preventDefault?.(); if (!alone) void byHand(); }; } catch { void byHand(); } }
/** How much of the shelf is filled, 0 to 1, for the opening page. */ export const tuned = () => real.size ? 1 : lost ? Math.min(1, shelf.size / total) : 0.3;
function shelved(name: string, n: number): AudioBuffer | null { let s = shelf.get(name + n); if (!s) { if (!alone && !(ctx instanceof OfflineAudioContext)) return null; store(name, n, take(name, n)); s = shelf.get(name + n)!; } if (!s.buf) { const b = ctx!.createBuffer(s.raw!.length, s.raw![0]!.length, SR); s.raw!.forEach((c, i) => b.copyToChannel(c as Float32Array<ArrayBuffer>, i)); s.buf = b; s.raw = null; } return s.buf; }

/** The game's sounds, made with ElevenLabs as the owner asked, in place of the ones of the same name made by code, which play only where a browser cannot read these. */
const unpack = (url: string) => Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), q => q.charCodeAt(0)).buffer;
async function record(c: BaseAudioContext) {
  const b = await c.decodeAudioData(unpack(recorded)), all = [...Array(b.numberOfChannels).keys()].map(i => b.getChannelData(i)); let on = 0; while (on < b.sampleRate * 0.25 && Math.abs(all[0]![on]!) < 0.3) on++; const shift = on / b.sampleRate - 0.1; if (Math.abs(shift) > 0.12) throw new Error('shifted');
  for (const [name, takes] of Object.entries(CUTS)) { const ears = MONO.includes(name) ? all.slice(0, 1) : all; real.set(name, takes.map(([at, long]) => { const from = Math.round((at + shift) * b.sampleRate), t = c.createBuffer(ears.length, Math.round(long * b.sampleRate), b.sampleRate); ears.forEach((x, i) => t.copyToChannel(x.slice(from, from + t.length), i)); return t; })); }
}
/* Unpacked as the page opens, so the very first click has its sound. */ if (typeof OfflineAudioContext !== 'undefined') void record(new OfflineAudioContext(1, 1, 48000)).catch(bake); else bake();

/** Where the next sounds come from: left to right (-1 to 1), and how far (0 near to 1 at the edge of hearing). `view.ts` sets it before each event. */
let pan = 0, far = 0, voices = 0; export function hear(p: number, f: number) { pan = p; far = f; }
const last: Record<string, number> = {};
type Say = { /** Speed, and so pitch. */ rate?: number; /** Random change of speed, so no two are alike. */ loose?: number; wait?: number; /** Echo off the stones, and in the nave. */ wet?: number; holy?: number; /** Plays on your own channel, in the middle, never held down. */ own?: boolean; n?: number };
/** Plays one take of a sound, never the same one twice in a row. */
function say(name: string, vol: number, { rate = 1, loose = 0.03, wait = 0, wet = 0.16, holy = 0, own = false, n }: Say = {}): AudioParam | undefined {
  if (!ctx || vol < 0.012 || (voices > 56 && !own && vol < 0.25)) return undefined; const c = ctx, heard = real.get(name), many = heard?.length ?? (lost ? BOOK[name]?.[0] ?? 0 : 0); if (!many) return undefined; let k = n ?? Math.floor(Math.random() * many); if (n === undefined && many > 1 && k === last[name]) k = (k + 1) % many; last[name] = k; const b = heard ? heard[k % many]! : shelved(name, k % many) ?? shelved(name, 0); if (!b) return undefined;
  const t = c.currentTime + wait, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * loose); g.gain.value = vol; s.connect(g); let end: AudioNode = g;
  if (!own) { // Air takes the brightness out of what is far away.
    if (far > 0.12) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.value = 15000 * (1 - far) ** 1.7 + 700; end.connect(f); end = f; } if (Math.abs(pan) > 0.04) { const p = c.createStereoPanner(); p.pan.value = Math.max(-0.85, Math.min(0.85, pan)); end.connect(p); end = p; } }
  end.connect(own ? mine : world); const w = wet + (own ? 0 : far * 0.3); if (w > 0.02) { const e = c.createGain(); e.gain.value = w; end.connect(e).connect(henge); } if (holy) { const e = c.createGain(); e.gain.value = holy; end.connect(e).connect(nave); }
  voices++; s.onended = () => { voices--; s.disconnect(); g.disconnect(); }; s.start(t); return g.gain;
}
/** A sound that goes round for as long as something lasts, and is bent to what is seen of it, once a frame. It dies away by itself when nobody bends it any more (a pause, the end of a match). */
export class Drone {
  private s: AudioBufferSourceNode; private g: GainNode; private f: BiquadFilterNode; private p: StereoPannerNode;
  private constructor(c: AudioContext, b: AudioBuffer, own: boolean) { this.s = c.createBufferSource(); this.s.buffer = b; this.s.loop = true; /* The clip holds a tenth of a second more at both ends (`spare` in tools/sounds/cut.py). */ this.s.loopStart = 0.1; this.s.loopEnd = b.duration - 0.1; this.g = c.createGain(); this.g.gain.value = 0; this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.Q.value = 0.6; this.f.frequency.value = 300; this.p = c.createStereoPanner(); const e = c.createGain(); e.gain.value = 0.25; this.s.connect(this.f).connect(this.g).connect(this.p).connect(own ? mine : world); this.p.connect(e).connect(henge); this.s.onended = () => this.p.disconnect(); this.s.start(0, 0.1); }
  /** Nothing where there is no sound, or no recording of it. */ static of(name: 'wheels' | 'wallhum' | 'draught' | 'aflame' | 'grind' | 'raise', own: boolean) { const b = real.get(name)?.[0]; return ctx && b ? new Drone(ctx, b, own) : undefined; }
  /** How loud, how fast (and so how high), and how bright, from where the last `hear` was. */ bend(vol: number, rate: number, hz: number) { if (!ctx) return; const t = ctx.currentTime, g = this.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(vol, t, 0.03); g.setTargetAtTime(0, t + 0.3, 0.1); this.s.playbackRate.setTargetAtTime(rate, t, 0.03); this.f.frequency.setTargetAtTime(Math.min(hz, 15000 * (1 - far) ** 1.7 + 700), t, 0.03); this.p.pan.setTargetAtTime(Math.max(-0.85, Math.min(0.85, pan)), t, 0.05); }
  end(soon = 0.08) { if (!ctx) return; const t = ctx.currentTime; this.g.gain.cancelScheduledValues(t); this.g.gain.setTargetAtTime(0, t, soon); this.s.stop(t + soon * 8); }
}
/** Her heal shots: how many in a row, when the last one healed, the chord it was on, when one last met a friend, and the loudness of the voices still humming. */
let mended = 0, soothed = -9, chord = 0, mercied = -9, hummed: AudioParam | undefined;
/** The chord before gives way to the next. */ const yieldTo = () => { if (hummed && ctx) hummed.setTargetAtTime(0, ctx.currentTime, 0.15); };
/** The fight steps back, so that what you just did is all you hear. */
function hush(to: number, hold: number) { if (!ctx) return; const g = world.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.012); g.setTargetAtTime(1, t + hold, 0.22); }
/** Seconds until the wall of Final Dawn is loudest in each recording of it going by. */ export const PASS = [1.5, 0.6] as const;
let rasped = -9, healed = -9, tinged = -9, tings = 0, struck = -9, headed = -9;
/** The game's theme: the six notes that open its own song (`music.ts`), E G B, F sharp A D. It is only ever hinted at. Mary's shots breathe it, a note each; the harp says its first half when your side gains on the Grail, and all of it when you win. Nothing else plays it, or it would stop being subtle. */
const THEME = [659.3, 784, 987.8, 740, 880, 1174.7]; let said = 0, spoke = -9;
/** What a hit of yours sounds like: the weapon that made it, carried through to whoever it struck, as the owner asked in place of notes that climbed a scale with every hit. Arthur's bites like a blade, with a low hum of its steel; Lilith's arrow thumps home, wood and all, with a glint of silver; Mary's light touches them and rings the note her shot just breathed, an octave up. `w` is how hard it was. The steel and silver keep to one note each, both in the theme. */
function touch(c: string, vol: number, w: number) {
  if (!ctx) return; const own = true, k = 0.7 + 0.5 * w;
  if (c === 'orc') { say('cut', 0.75 * vol * k, { rate: 1.12 - 0.2 * w, wet: 0.08, own }); say('iron', 0.16 * vol * k, { rate: 0.315, loose: 0.004, wet: 0.2, own }); }
  else if (c === 'elf') { say('thock', 0.95 * vol * k, { rate: 1.2 - 0.25 * w, wet: 0.08, own }); say('on-bow', 0.4 * vol * k, { rate: 1.25, wet: 0.1, own }); say('silver', 0.13 * vol * k, { rate: 0.472, loose: 0.004, wait: 0.01, wet: 0.3, own }); }
  else { const t = ctx.currentTime, n = t - spoke < 0.4 ? said + 5 : t - spoke > 2.5 ? 0 : said; /* In a match of one's own the hit is told before the shot, so then it is the note to come. */ say('thock', 0.3 * vol * k, { rate: 1.05, wet: 0.08, own }); say('on-light', 0.35 * vol * k, { rate: 1.1, wet: 0.3, own }); say('glass', 0.18 * vol * k, { rate: THEME[n % 6]! / 523.3, loose: 0, wet: 0.3, own }); }
}

/** The plain itself: wind, grass and larks, under everything, and quieter behind the menu. */
let field: Promise<AudioBuffer | null> | null = null; const ROUND = 18;
function plainly(on: boolean, close: boolean) { if (!ctx) return; const c = ctx; if (on && !field) { field = c.decodeAudioData(unpack(meadow)).catch(() => null); void field.then(b => { const old = b ? null : shelved('plain', 0); if (!b && !old) { field = null; return; } const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0; s.buffer = b ?? old; s.loop = true; /* The clip goes round every 18 seconds and holds one more, so that what a browser adds at the ends is never heard. */ if (b) { s.loopStart = 0.4; s.loopEnd = 0.4 + ROUND; } const calm = c.createGain(); calm.gain.value = b ? 0.25 : 1; s.connect(calm).connect(g).connect(out); s.start(); bed = g; }); } bed?.gain.setTargetAtTime(on ? close ? 0.2 : 0.11 : 0, c.currentTime, 0.8); }

/** The breeze when it picks up. The usual one is too light to hear; a gust swells over the plain, airy and with no rustle of grass in it, just loud enough to notice, in time with what the hair and the grass do (`breeze.ts`). Under a roof there is none. It was made with ElevenLabs and picked by the owner. It begins as the wind rises, swells with it, and is a little higher or lower each time. */
let wind: Promise<AudioBuffer | null> | null = null, gust: { g: GainNode; s: AudioBufferSourceNode } | null = null, risen = false;
function gusts(on: boolean, close: boolean) {
  if (!ctx) return; const c = ctx, f = on ? AIR.force : 0, up = f > 0.42; if (on) wind ??= c.decodeAudioData(unpack(airy)).catch(() => null);
  if (up && !risen) void wind?.then(b => { if (!b || !risen) return; gust?.s.stop(c.currentTime + 1); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = 0.9 + Math.random() * 0.2; g.gain.value = 0; s.connect(g).connect(out); s.start(c.currentTime, 1); gust = { s, g }; });
  risen = up; gust?.g.gain.setTargetAtTime(0.42 * Math.max(0, Math.min(1, (f - 0.3) / 0.4)) * (close ? 1 : 0.5), c.currentTime, 0.4);
}

// ---- Music, under everything else.
let score: Promise<AudioBuffer> | null = null, playing: { s: AudioBufferSourceNode; g: GainNode } | null = null, wanted = false, near = true, loud = 0.36;
/** Mixed once, a bar at a time between frames, then looped. */
async function compose(c: BaseAudioContext) { let last = performance.now(), turn = 9; /* Works in short turns between frames, longer ones where a frame takes long anyway, or a slow computer would wait minutes for its music. */ const [l, r] = await anthem(async () => { const now = performance.now(); if (now - last < turn) return; await new Promise(f => setTimeout(f)); last = performance.now(); turn = Math.max(9, Math.min(80, (last - now) * 0.4)); }), b = c.createBuffer(2, l.length, RATE); b.copyToChannel(l as Float32Array<ArrayBuffer>, 0); b.copyToChannel(r as Float32Array<ArrayBuffer>, 1); return b; }
const level = () => { if (ctx && playing) playing.g.gain.setTargetAtTime(gain() * 2 * loud * (near ? 1 : 0.45), ctx.currentTime, 0.25); };
/** False takes the match music out, and its slider in the pause menu with it. */
export const TUNE = true; /** Seconds until the song begins again: 90 bars at 138 to the minute (tools/sounds/song.py). */ const AGAIN = 90 * 180 / 138;
/** How loud the music is next to everything else, 0 to 1. The main volume applies on top. */
export function setMusic(v: number) { loud = v * v; level(); }
/** Called every frame: whether there is a match to play over, whether the player is in it or in the menu, where the tune drops back, and whether it is at Stonehenge, whose song this is. */
export function music(on: boolean, close: boolean, henge = true) {
  plainly(on, close); gusts(on, close); on &&= henge; if (!TUNE || !ctx) return; if (close !== near) { near = close; level(); } if (on === wanted) return; wanted = on; const c = ctx;
  if (!on) { if (playing) { playing.g.gain.setTargetAtTime(0, c.currentTime, 0.3); playing.s.stop(c.currentTime + 1.6); playing = null; } return; }
  /* The song is a recording from ElevenLabs. The older one, mixed by code, is only for browsers that cannot read it. */ (score ??= c.decodeAudioData(unpack(waltz)).catch(() => compose(c))).then(b => { if (!wanted || playing) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; if (b.duration > AGAIN + 0.5) { /* It holds a second more than it needs, so that what a browser adds at the ends is never heard. */ s.loopStart = 0.4; s.loopEnd = 0.4 + AGAIN; } g.gain.value = 0; s.connect(g).connect(c.destination); s.start(c.currentTime + 0.05); playing = { s, g }; level(); }).catch(() => { /* no music is better than no game */ });
}

export const sfx = {
  /** A bullet hitting someone. Yours sounds like the weapon it came from. */
  tink(who: 'mine' | 'me' | 'other', dmg: number, v: number, gun = 'human') {
    if (!ctx) return; const t = ctx.currentTime, w = Math.min(1, dmg / 40), many = t - (last.hit ?? -9) < 0.03; last.hit = t;
    if (who === 'mine') { if (!many) touch(gun, 0.72, w); return; }
    if (many) return; if (who === 'me') { say('flesh', 0.34 + 0.4 * w, { rate: 1.1, wet: 0.05, own: true }); return; } say('thock', 0.3 * v, { rate: 0.95 });
  },
  /** Your headshot: a ripe pop, and two notes over it of what the weapon is made of. */
  head(c = 'human') { if (!ctx) return; const t = ctx.currentTime; if (t - headed < 0.06) return; headed = t; say('pop', 0.85, { wet: 0.14, own: true }); const [name, low, vol] = c === 'orc' ? ['iron', 0.63, 0.2] as const : c === 'elf' ? ['silver', 0.944, 0.2] as const : ['glass', 0.944, 0.16] as const; [1, 1.5].forEach((k, i) => say(name, vol, { rate: low * k, loose: 0.001, wait: 0.012 + i * 0.045, own: true, wet: 0.35 })); hush(0.65, 0.07); },
  shot(c: string, v: number, cut = 0, mine = false, /** The golden arc off Excalibur: deeper, longer, and it rings in the nave. */ gold = false) {
    if (c === 'orc' && gold) { say('slash', 0.85 * v, { rate: cut === 3 ? 0.8 : 0.88, wet: 0.34, holy: 0.16 }); say('gale', 0.3 * v, { rate: 1.2 }); } else if (c === 'orc') say('slash', (cut > 3 ? 1 : cut === 3 ? 0.7 : 0.55) * v, { rate: [1.1, 1.15, 1.05, 0.95, 0.78, 0.8][cut]!, wet: 0.24 }); else if (c === 'elf') say('bow', 1.1 * v, { wet: 0.12 }); else if (!real.has('lumen')) say('beam', 0.2 * v, { holy: 0.1 });
    else { /* Yours carries the theme, and begins it again after a rest. Everyone else's is only the breath, and so is one that heals, which has its own notes. */ say('beam', 0.62 * v, { wet: 0.3 }); if (mine && ctx!.currentTime - mercied > 0.05) { const t = ctx!.currentTime; if (t - spoke > 2.5) said = 0; spoke = t; say('lumen', 0.5, { rate: THEME[said++ % 6]! / 880, loose: 0, wet: 0.35, holy: 0.12, own: true }); } }
  },
  /** A blow on a raised block, which is painted glass: whatever struck it is heard striking it, and then the glass answers. `n` is how hard it was, and `worn`, 0 to 1, how near the glass is to breaking: the ring goes out of it, it sags, and the cracks take over. `light` is for shots and storms, which come many at a time. */
  pane(what: string, n: number, worn: number, v: number, light = false) {
    if (!ctx) return; const t = ctx.currentTime; if (light) { if (t - tinged > 0.05) { tinged = t; tings = 0; } if (tings > 2) return; }
    const w = Math.min(1, n / 60), many = light ? 1 / (1 + tings * 0.4) : 1, wait = light ? tings++ * 0.03 : 0, state = worn < 0.2 ? 0 : worn < 0.48 ? 1 : worn < 0.75 ? 2 : 3, loud = (light ? 0.34 + 0.18 * w : 0.52 + 0.3 * w) * v * many;
    if (real.has('pane0')) { say('on-' + what, loud * 0.75, { rate: 1.05 - 0.1 * w, wait, wet: 0.15 }); say('pane' + state, loud * (0.8 + 0.2 * w), { rate: (light ? 1.12 : 1.05) - 0.1 * w - 0.04 * worn, wait: wait + 0.002, wet: 0.3 }); } else say('on-' + what, loud, { n: state, rate: (light ? 1.1 : 1.04) - 0.1 * w - 0.05 * worn, loose: 0.02, wait, wet: 0.3 }); if (state) say('crackle', loud * (0.28 + 0.55 * worn), { n: state - 1 + (Math.random() < 0.5 ? 3 : 0), rate: light ? 1.12 : 1, loose: 0.06, wait: wait + 0.006, wet: 0.2 });
  },
  perfect(v: number) { say('perfect', 0.8 * v, { loose: 0, holy: 0.2, own: v > 0.98 }); if (v > 0.98) hush(0.5, 0.12); },
  /** The small shield of a climb gives way. */ deflect(v: number) { say('shatter', 0.4 * v, { rate: 1.35, wet: 0.2 }); },
  slide(v: number) { say('skim', 0.6 * v); },
  /** Barriers colliding, each with its own sound, and `k`, 0 to 1, how fast. A heavy blow drives two apart: under the blow on the glass (`pane`), a deep boom. */ clash(v: number, k: number) { say('clash', (0.6 + 0.4 * k) * v, { rate: 1.12 - 0.17 * k, wet: 0.35 }); },
  /** The barrier bounces off a stone or another block. The glass answers with how worn it is, quieter. */ ram(v: number, k: number, worn: number) { if (real.has('ram')) say('ram', (0.8 + 0.55 * k) * v, { rate: 1.08 - 0.14 * k, wet: 0.3 }); this.pane('stone', 12 + 40 * k, worn, v * (real.has('ram') ? 0.4 : 1)); },
  /** The Green Knight, each with a sound of its own; `k` says which kind. His steps, his axe through the air (`level` or straight down), the creak as he holds a blow back, the axe in somebody, in the ground, and the crack that runs on from there. */
  tread(v: number) { say('tread', 0.75 * v, { wet: 0.1 }); }, axe(v: number, down: boolean) { say('axe', v, { rate: down ? 0.92 : 1.04, loose: 0.05, wet: 0.2 }); }, strain(v: number) { say('strain', Math.min(1, 1.15 * v), { wet: 0.12, loose: 0.05 }); },
  hew(v: number) { say('hew', v, { wet: 0.12, loose: 0.05 }); }, split(v: number) { say('split', v, { wet: 0.25, loose: 0.05 }); }, rift(v: number, far: boolean) { say('rift', (far ? 0.9 : 0.55) * v, { rate: far ? 1 : 1.2, wait: 0.05, wet: 0.2 }); },
  /** He charges, and runs into a stone. */ bellow(v: number) { say('bellow', 0.9 * v, { wet: 0.3 }); }, treeram(v: number) { say('treeram', v, { wet: 0.3 }); },
  /** He calls in the blow he owes: whoever it is meant for hears it in their own ears. Then it lands. */ owed(v: number, me: boolean) { say('owed', me ? 0.9 : 0.55 * v, { wet: 0.35, own: me, loose: 0 }); }, owedblow(v: number) { say('owedblow', v, { wet: 0.35, loose: 0 }); },
  /** His head is struck off, and is on the ground `fall` seconds later. */ behead(v: number, fall: number) { say('behead', v, { wet: 0.3, loose: 0 }); say('headfall', 0.8 * v, { wait: fall, loose: 0, wet: 0.15 }); }, laugh(v: number) { say('laugh', 0.95 * v, { wet: 0.45, loose: 0.01 }); }, kneel(v: number) { say('kneel', 0.9 * v, { wet: 0.2 }); }, oakfall(v: number) { say('oakfall', v, { wet: 0.35, loose: 0 }); },
  /** A friend is on their feet again. */ risen(v: number, me: boolean) { say('risen', me ? 0.8 : 0.85 * v, { wet: 0.2, own: me }); },
  /** It knocks someone aside. */ shove(v: number, k: number) { if (real.has('shove')) say('shove', (0.5 + 0.35 * k) * v, { rate: 1.1 - 0.15 * k, wet: 0.2 }); else this.pane('staff', 12 + 40 * k, 0, v, true); },
  /** A light swing is a flick of air and cloth, quicker with each one in a chain. A heavy one swells for as long as its wind-up. */
  swing(h: boolean, c: string, n: number, v: number, /** Out of a block. */ counter = false, /** Arthur's great swings: which of the three, and seconds until it is at its fastest. */ great?: [number, number]) { if (counter) say('riposte', 0.75 * v, { wet: 0.2 }); if (great) say(great[0] > 1 ? 'cleave' : 'greatswing', (great[0] > 1 ? 0.95 : 0.8) * v, { rate: great[0] === 1 ? 1.08 : 1, wait: Math.max(0, great[1] - 0.16), wet: 0.2 }); else if (h) say('wind', 0.5 * v); else say(c === 'orc' ? 'steelswish' : 'swish', 0.55 * v, { rate: 0.94 + n * 0.09 }); },
  /** Arthur takes a light blow and does not move. */ poise(v: number) { say('poise', 0.7 * v, { wet: 0.08 }); },
  /** A heavy has started: three quick bars of steel rising G, D, G. This is the cue to raise a shield, so nothing else rises this way. */
  cue(v: number) { say('cue', 0.62 * v, { loose: 0, wet: 0.2 }); },
  /** A heavy being charged: a low bar struck again and again, higher and tighter each time. */
  charge(n: number, _c: string, v: number) { say('tense', (0.24 + n * 0.08) * v, { n: n - 1, loose: 0 }); },
  smash(p: number, c: string, v: number, /** Arthur runs first: the blade is heard when it comes round (slash). */ runs = false) { say('gale', (0.5 + 0.4 * p) * v, { rate: 1.12 - 0.22 * p }); if (c === 'orc' && !runs) say('steelswish', 0.4 * v, { rate: 0.8 }); },
  /** Arthur's blade comes round at the end of his run. */
  slash(v: number) { say('steelswish', 0.6 * v, { rate: 0.8 }); },
  /** A blow landing. Light: flesh and a cut, deeper along the chain. Heavy: everything at once, and the fight falls silent for it. */
  strike(h: boolean, c: string, n: number, v: number, own = false, /** What Arthur's sword bites into. */ on = 'cloth', art?: string, /** Which blow of a critical hit. */ beat = 0, last = false) {
    if (!ctx) return; const t = ctx.currentTime; if (t - struck < 0.03) return; struck = t;
    const steel = c === 'orc' && (on === 'mail' || on === 'ivory');
    if (art === 'crit') { /* The one blow nobody can stop: each class has its own sound for it, and the last is the greatest. */ say('smack', (last ? 0.85 : 0.35) * v, { own, wet: 0.35 }); if (c === 'orc') say('halfsword', (last ? 1 : 0.9) * v, { n: last ? 1 : 0, own, wet: 0.25 }); else if (c === 'elf') say('stab', (last ? 1.2 : 1) * v, { n: last ? 2 : beat % 2, own, wet: 0.2 }); else { say('staff', v, { own, rate: last ? 0.85 : 1 }); if (last) say('judgement', 0.85 * v, { own, loose: 0, wet: 0.35, holy: 0.2 }); } if (own) hush(last ? 0.35 : 0.6, last ? 0.3 : 0.12); return; }
    if (c === 'orc' && art === 'counter') { say('pommel', 1.05 * v, { own, wet: 0.2 }); say('smack', 0.5 * v, { own, wet: 0.3 }); if (own) hush(0.4, 0.14); return; }
    if (c === 'human' && art) { say('staff', (h ? 1.25 : 1.05) * v, { own, rate: h ? 0.88 : 1.06 - n * 0.06, wet: 0.2 }); if (h) say('smack', 0.5 * v, { own, wet: 0.35 }); if (h && own) hush(0.4, 0.14); return; }
    if (h) { say('smack', (steel ? 0.6 : 0.95) * v, { own, wet: 0.35 }); if (steel) say(on === 'mail' ? 'mailsmash' : 'plate', 1.05 * v, { own, rate: on === 'mail' ? 1 : 0.8, wet: 0.25 }); else if (c === 'orc') say('cut', 0.6 * v, { own, rate: 0.85 }); if (own) { hush(0.35, 0.16); } return; }
    say('flesh', (0.62 + 0.09 * n) * (steel ? 0.55 : 1) * v, { own, rate: 1.1 - n * 0.07 }); if (steel) say(on === 'mail' ? 'mail' : 'plate', 0.85 * v, { own, rate: 1.06 - n * 0.05 }); else if (c === 'orc') say('cut', 0.5 * v, { own });
  },
  /** Your light healing a friend, which has a progression of its own, as the owner asked: a hummed chord over a harp, two shots to a chord, C, A minor, F and G and round again, until they are whole (`well` 2), when it comes home with an Amen. Those with nothing to heal (0) only stir the harp. It starts over after a rest. */
  balm(wait: number, well: number) {
    const t = ctx!.currentTime, more = t === soothed; mercied = t; if (t - soothed > 3.2) mended = 0;
    if (!well || more) { say('string', well ? 0.2 : 0.16, { n: chord, rate: 2, loose: 0, wait, wet: 0.35, own: true }); return; }
    soothed = t; const home = well === 2 && mended > 1, first = mended % 2 === 0; chord = home ? 0 : (mended >> 1) % 4;
    if (home || first) { yieldTo(); hummed = say(home ? 'amen' : 'balm', home ? 0.8 : 0.7, { n: chord, loose: 0, wait: wait + 0.02, wet: 0.3, holy: home ? 0.3 : 0.22, own: true }); }
    if (!home) say('string', first ? 0.5 : 0.42, { n: chord, rate: first ? 1 : 2, loose: 0, wait, wet: 0.35, holy: 0.1, own: true }); mended = home ? 0 : mended + 1;
  },
  /** Your light going through someone, the `k`th in line. Enemies ring by `touch` already, so only those behind the first add a splinter of light; a friend hears her heal shot (`balm`). */
  through(k: number, friend: boolean, wait: number, well = 1) { if (!ctx) return; const n = ctx.currentTime - spoke < 0.4 ? said + 5 : ctx.currentTime - spoke > 2.5 ? 0 : said, f = THEME[n % 6]! / 880; if (friend) { this.balm(wait, well); return; } say('on-light', k ? 0.3 : 0.16, { rate: 1.25 + 0.08 * Math.min(3, k), wait, wet: 0.3, own: true }); if (k) say('glass', 0.11, { rate: f * 880 / 523.3 * 1.5, loose: 0, wait, wet: 0.35, own: true }); },
  sample() { say('glass', 0.4, { own: true, loose: 0 }); },
  /** A sword's point meets the ground. */ earth(hard: boolean, v: number) { say('earth', (hard ? 0.95 : 0.6) * v, { rate: hard ? 0.92 : 1.05 }); },
  /** His sword on a stone, its edge drawn along one, and through the grass. */ rock(hard: boolean, v: number) { say('rock', (hard ? 1 : 0.7) * v, { rate: hard ? 0.9 : 1.04, wet: 0.25 }); }, rasp(v: number) { if (!ctx || ctx.currentTime - rasped < 0.2) return; rasped = ctx.currentTime; say('rasp', 0.6 * v, { loose: 0.08 }); }, mow(v: number) { say('mow', 0.9 * v, { loose: 0.08 }); },
  hit(v: number) { say('flesh', 0.3 * v, { rate: 1.25 }); },
  mark() { say('thock', 0.45, { rate: 1.2, own: true }); },
  /** A kill: a drop in the chest, and a chord on harp, glass and voices that lands home. Kills in a row add notes on the end. */
  /** Someone turns white in Final Dawn and comes apart (`undone.ts`). */ undone(v: number, own = false) { say('undone', (own ? 0.7 : 0.9) * v, { loose: 0.04, wet: 0.2, holy: 0.2, own }); },
  kill(n = 1, still = true) { if (still) hush(0.28, 0.4); say('kill', 0.95, { own: true, loose: 0, wet: 0.2, holy: 0.12 }); for (let i = 0; i < Math.min(4, n - 1); i++) say('more', 0.55, { n: i, own: true, loose: 0, wait: 0.24 + i * 0.085, wet: 0.35 }); },
  /** The match is decided. */ finale(won: boolean) { hush(0.15, 2.2); say(won ? 'dawn' : 'dead', 0.8, { own: true, loose: 0, holy: 0.35 }); if (won) { say('kill', 0.6, { own: true, loose: 0, wait: 0.05 }); say('horn', 0.4, { own: true, loose: 0, wait: 0.25, holy: 0.4 }); THEME.forEach((f, i) => say('more', 0.4, { n: 0, rate: f / 1046.5, own: true, loose: 0, wait: 0.9 + i * 0.2 + (i > 2 ? 0.2 : 0), wet: 0.35, holy: 0.15 })); } else say('night', 0.45, { own: true, loose: 0, wait: 0.3, holy: 0.4 }); },
  assist() { say('assist', 0.6, { own: true, loose: 0, wet: 0.25 }); },
  dead() { hush(0.2, 0.9); say('dead', 0.85, { own: true, loose: 0, holy: 0.35 }); },
  /** A full charge biting into a block. */ crush(v: number) { say('crush', 0.8 * v); },
  /* Tongues of Fire. */ /** The flame gathers in her hand and parts half a second later, when it is loudest. */ kindle(v: number, own = false, rate = 1) { return say('kindle', 0.8 * v, { rate, loose: 0, holy: 0.12, own }); }, /** One comes to rest over somebody. */ tongue(v: number) { say('tongue', 1.25 * v, { holy: 0.3 }); }, /** Someone catches fire; `aflame` goes on while they burn. */ alight(v: number) { say('alight', 0.75 * v, { loose: 0.06 }); },
  /** Double-edged Faith. */ edge(v: number) { say('faith', 0.8 * v, { loose: 0.005, holy: 0.3 }); }, /** Dark Night. */ night(v: number) { say('night', 0.85 * v, { loose: 0, holy: 0.4 }); },
  /** Her lesser heals. They come in a run, so only the first of a run is heard. */ mercy(v: number) { if (!ctx || ctx.currentTime - healed < 1.2) return; healed = ctx.currentTime; say('mercy', 0.6 * v, { loose: 0.01, holy: 0.3 }); },
  /** Final Dawn's healing: holy, but quiet. */ grace(v: number) { say('grace', 0.5 * v, { loose: 0, holy: 0.35 }); }, /** Pray: the jar breaks, its oil runs out, and the prayer is heard softly behind it. */ jar(v: number) { say('jar', 0.8 * v, { loose: 0.03, wet: 0.15, holy: 0.12 }); say('grace', 0.34 * v, { loose: 0, holy: 0.35, wait: 0.12 }); }, fade(g?: AudioParam) { if (g && ctx) g.setTargetAtTime(0, ctx.currentTime, 0.06); }, /** It falls into itself, then a breath of silence in which all else is hushed, until `sunrise`. */ dawn(v: number, own = false, rate = 1) { if (own) hush(0.25, 0.75 / rate); return say('implode', 0.95 * v, { rate, loose: 0, wet: 0.05, own }); }, /** The light breaks out in `wait` seconds. */ sunrise(v: number, own: boolean, wait: number) { say('sunrise', 0.95 * v, { loose: 0, holy: 0.4, wait, own }); }, /** Its wall comes by. */ sunpass(n: number) { say('sunpass', 0.6 * 0.8, { n, loose: 0, holy: 0.2, own: true }); },
  crash(v: number) { say('crash', 0.9 * v, { wet: 0.35 }); }, cast(v: number) { say('breath', 0.55 * v); }, big(v: number) { say('thud', 0.7 * v); say('volley', 0.7 * v, { holy: 0.15 }); },
  /** Hengroen comes: he neighs over a horn, bells on the bridle, and hooves, da-da-dum. */
  horse(v: number) { say('horn', (real.has('neigh') ? 0.35 : 0.55) * v, { loose: 0, holy: 0.25 }); say('neigh', 0.9 * v, { wait: 0.05, wet: 0.25 }); for (let k = 0; k < 4; k++) for (const [n, w] of [0, 0.075, 0.16].entries()) { say('hoof', (n === 2 ? 0.75 : 0.5) * v, { n: n + 3 * (k % 2), rate: [1.05, 1.12, 0.94][n]!, wait: 0.03 + k * 0.29 + w }); if (n === 2) say('bridle', 0.4 * v, { wait: 0.03 + k * 0.29 + w }); } },
  /** The Lady of the Lake: water gathering, then her hand closing. */ lake(v: number, caught: boolean) { say(caught ? 'plunge' : 'water', (caught ? 0.85 : 1) * v, { holy: 0.12 }); },
  /** He leaps for the hilt. */ claim(v: number) { say('draw', 0.7 * v, { wet: 0.3 }); say('wind', 0.4 * v); }, /** The light drawn out of the stone. */ excalibur(v: number) { say('legend', v, { loose: 0, wet: 0.3, holy: 0.3 }); say('burst', 0.7 * v, { wet: 0.25 }); },
  /** Arthur storms a wall. */ storm(v: number) { say('storm', 0.85 * v, { wet: 0.35 }); },
  /** The Round Table: shields set down one after another, over a held chord. */ table(v: number) { for (let n = 0; n < 7; n++) say('shield', (0.42 + 0.06 * n) * v, { wait: n * 0.075, rate: 1.1 - n * 0.03, wet: 0.35 }); say('knights', 0.6 * v, { loose: 0, wait: 0.15, holy: 0.3 }); },
  /** Rock coming out of the ground. */ stone(v: number) { say('quake', 0.85 * v, { wet: 0.25 }); }, /** One beat of great wings. */ flap(v: number) { say('wing', 0.9 * v); }, seraph(v: number) { say('wings', 0.65 * v, { holy: 0.2 }); },
  horn(v: number) { say('horn', 0.55 * v, { loose: 0, wet: 0.35 }); },
  zone(us: boolean) { say(us ? 'ours' : 'theirs', 0.5, { own: true, loose: 0, wet: 0.3 }); }, deny() { say('no', 0.45, { own: true }); },
  /** One bolt of the Elf's ultimate, climbing the scale as the volley goes on. */ star(n: number, v: number) { say('star', 0.62 * v, { n: Math.floor(n / 2) % 6, loose: 0.004 }); },
  sweep(v: number) { say('spin', 0.8 * v); }, mantle(v: number) { say('climb', 0.6 * v); }, wave(v: number) { say('skim', 0.5 * v, { rate: 1.15 }); }, kick(v: number) { say('kick', 0.6 * v); }, airdash(v: number) { say('dash', 0.6 * v); },
  jump(again: boolean, v: number) { say(again ? 'lift' : 'hop', 0.5 * v); }, land(hard: number, v: number) { say('land', (0.3 + hard * 0.55) * v, { rate: 1.15 - hard * 0.25 }); },
  /** Someone is open to a critical hit: a crack, a deep slam and the growl of a horn. It comes just after the glass, and means only this. */ open(v: number) { say('open', 1.1 * v, { wait: 0.1, loose: 0, wet: 0.3 }); },
  /** The critical hit begins. Its blows follow with sounds of their own. */ critical(v: number, own: boolean) { say('critical', 1.1 * v, { own, loose: 0, wet: 0.3 }); },
  /** The block breaks: a great painted window coming down, the biggest sound a block makes. */ shatter(v: number) { say('shatter', 1.25 * v, { wet: 0.35 }); say(real.has('pane3') ? 'pane3' : 'on-stone', 0.5 * v, { n: real.has('pane3') ? undefined : 3, rate: 0.85, wet: 0.2 }); },
  /** A foot set down on grass or stone; mail chinks a little on Arthur. */ step(rock: boolean, c: string, v: number) { say(rock ? 'slab' : 'grass', 0.4 * v, { rate: c === 'orc' ? 0.88 : 1.06, loose: 0.07, wet: rock ? 0.14 : 0.03 }); if (c === 'orc') say('mailstep', 0.3 * v, { loose: 0.08, wet: 0.02 }); },
  /** The book: a page turned, a quill on vellum, a seal pressed, and the drum before a fight. */ page() { say('page', 0.7, { own: true, wet: 0.05 }); }, quill() { say('quill', 0.5, { own: true, loose: 0.08, wet: 0.03 }); }, seal() { say('seal', 0.7, { own: true, holy: 0.15 }); }, drum(v = 1) { say('drum', 0.8 * v, { own: true, wet: 0.3, holy: 0.15 }); },
};
