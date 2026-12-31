"""Cuts the clips ElevenLabs made (tools/sounds/clips) into single takes, brings each to the loudness of the sound it stands in for, and packs them in one file.
python3 tools/sounds/cut.py   (needs numpy and ffmpeg) -> src/sounds/foley.mp3 and src/sounds/foley.ts"""
import json, os, subprocess, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../src/sounds'); SR = 48000
def clip(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{HERE}/clips/{n}.mp3', '-af', 'highpass=f=28', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
C = {}
def bit(n, a, b, rise=.004, fall=.4):
    """From a to b seconds, faded in over `rise` seconds and out over the last `fall` of its length."""
    if n not in C: C[n] = clip(n)
    x = C[n][int(a * SR):int(b * SR)].copy(); r = int(rise * SR); f = int(fall * len(x)); x[:r] *= np.linspace(0, 1, r)[:, None]; x[-f:] *= (np.cos(np.linspace(0, np.pi, f)) * .5 + .5)[:, None]; return x
def lay(a, b, at, amp):
    o = int(at * SR); x = np.zeros((max(len(a), o + len(b)), 2)); x[:len(a)] += a; x[o:o + len(b)] += b * amp; return x
def level(x): e = np.convolve((x ** 2).mean(1), np.ones(2400) / 2400); return np.sqrt(e.max())
def hit(n, near, before, long, **k):
    """A blow somewhere near that second: found by its loudest moment, or a late start would make the game feel slow."""
    if n not in C: C[n] = clip(n)
    a = int((near - .12) * SR); e = np.convolve(np.abs(C[n][a:a + int(.3 * SR)]).max(1), np.ones(96) / 96, 'same'); on = (a + np.argmax(e > e.max() * .25)) / SR; return bit(n, on - before, on - before + long, **k)
def tune(x, k):
    """The same sound k times as fast, and so as high."""
    at = np.arange(0, len(x) - 1, k); return np.stack([np.interp(at, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
def end(x, long, fall=.5): x = x[:int(long * SR)].copy(); f = int(fall * len(x)); x[-f:] *= (np.cos(np.linspace(0, np.pi, f)) * .5 + .5)[:, None]; return x
C6 = 1046.5; UP = (1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2) # do re mi sol la do
note = lambda n, hz, long, a=0, to=2 * C6: end(tune(bit(n, a, 9, .002, .05), to / hz), long, .7)
harp = bit('more', .03, 2, .002, .1); chime = bit('cue', .02, 1.9, .002, .1); toll = bit('toll', .03, 3.95, .003, .35)
def run(x, notes, gap, long): # one note played as a short run
    y = np.zeros((1, 2)); 
    for i, k in enumerate(notes): y = lay(y, tune(x, k), i * gap + .0001, 1)
    return end(y, long, .6)
def thin(x, hz):
    """Without what lies below hz: air with no weight."""
    f = np.fft.rfft(x, axis=0); w = np.fft.rfftfreq(len(x), 1 / SR) / hz; return np.fft.irfft(f * (w ** 4 / (1 + w ** 4))[:, None], len(x), axis=0)
def soft(x, k):
    """The knock itself held down to k of what it was, so that what rings after it is heard."""
    e = np.ones(len(x)); n = int(.05 * SR); e[:n] = k; e[n:2 * n] = np.linspace(k, 1, n); return x * e[:, None]
ringing = lambda k, long: soft(end(tune(hit('shield', .25, .003, 2.6, fall=.3), k), long, .9), .35) # a great pane struck, and how long it goes on
def rattle(n, a, b, amp, at=.05): return lambda x: lay(x, bit(n, a, b, .03, .6), at, amp)
scrape = [bit('climb', 4.9, 5.55, .08), bit('climb', 5.7, 6.3, .08), bit('climb', 4.95, 5.45, .08)]
def without(x, *hz):
    """Without these notes and what rings above them."""
    f = np.fft.rfft(x, axis=0); w = np.fft.rfftfreq(len(x), 1 / SR); k = np.ones(len(w))
    for h, wide, many in hz:
        for i in range(1, many + 1): k *= 1 - np.exp(-((w - h * i) / wide) ** 4)
    return np.fft.irfft(f * k[:, None], len(x), axis=0)
def voice(x, k, long):
    """Sung k times as high for `long` seconds, by the same singers: the shape of the mouth stays."""
    r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-af', f'rubberband=pitch={k:.5f}:tempo={len(x) / SR / long:.5f}:formant=preserved:transients=smooth', '-f', 'f32le', '-ac', '2', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True); return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).astype(float)
# Mary's heal shots: chords of one hummed note, and a harp whose strum was C minor, so that its C goes and the third left over is moved to where it belongs.
one = without(bit('hum', .75, 2.3, .08, .15), (276, 13, 4)); third = without(bit('string', .16, 1.7, .003, .7), (261.8, 9, 5), (196, 7, 1)); HZ = lambda n: 261.63 * 2 ** (n / 12)
def choir(notes, long, rise=.14, fall=.6):
    y = np.zeros((1, 2))
    for i, n in enumerate(notes): v = voice(one, HZ(n) / 210.6, long + .1); y = lay(y, v / level(v), .0001 + i * .013, (1, .85, .75)[i % 3])
    y = y[:int(long * SR)]; r = int(rise * SR); f = int(fall * len(y)); y[:r] *= (np.sin(np.linspace(0, np.pi / 2, r)) ** 2)[:, None]; y[-f:] *= (np.cos(np.linspace(0, np.pi, f)) * .5 + .5)[:, None]; return y
pluck = lambda n, long=1.2: end(tune(third, HZ(n) / 311.1), long, .75)
CHORDS = ((-5, 0, 4), (-3, 0, 4), (-3, 0, 5), (-5, -1, 2)); STRUMS = (0, 0, 5, 7) # C, A minor, F and G; the harp has C E, C E, F A and G B
# Mary's jar: `jar` has the crack and light shards, `oil` the drops, and neither has a stream. So the crack gets a body from itself at half speed, the shards are brought forward, and the drops are slowed, which makes them thick, and laid over each other until they run together.
CRACK = thin(bit('jar', 0.233, 0.436, .002, .7), 900); SHARDS = thin(bit('jar', 1.15, 2.05, .02, .3), 1800); DRIP = thin(bit('oil', .46, 1.9, .01, .2), 260); OIL = end(lay(lay(tune(DRIP, .62), tune(DRIP, .5), .13, .8), tune(DRIP, .74), .31, .6), 2.1, .6)
JAR = lay(lay(lay(CRACK / level(CRACK), tune(CRACK / level(CRACK), .45), .0001, .7), SHARDS / level(SHARDS), .1, .4), OIL / level(OIL), .22, .55)
AMEN = lay(choir((-3, 0, 5), 1.25, .1, .5), choir((-5, 0, 4, 7), 2.3, .22, .65), .8, 1.15)
def loosed(t):
    """The arrow more than the bow, as the owner asked: of the bow only the snap of the string is left, thin and short, and the arrow rushing off after it, which the recording has some 30 dB below that, is brought forward."""
    x = hit('bow', t, .003, .62, fall=.75); air = thin(thin(x, 1700), 1700); body = x - air; s = np.arange(len(x)) / SR
    snap = np.exp(-s / .018)[:, None]; near = np.interp(s, (0, .02, .07, .16, .62), (.3, .5, 5, 13, 9))[:, None]; return body * snap * .3 + air * near
def even(x, wide=.35):
    """As loud all the way through."""
    n = int(wide * SR); e = np.sqrt(np.convolve(np.pad((x ** 2).mean(1), n, mode='reflect'), np.hanning(n) / np.hanning(n).sum(), 'same')[n:-n]); return x / np.maximum(e, e.max() * .05)[:, None]
def ring(x, long, lap):
    """Goes round without a seam every `long` seconds: its end is laid under its beginning."""
    n, m = int(long * SR), int(lap * SR); q = np.linspace(0, np.pi / 2, m)[:, None]; y = x[:n].copy(); y[:m] = x[:m] * np.sin(q) + x[n:n + m] * np.cos(q); return y
def spare(y): m = int(.1 * SR); return np.vstack([y[-m:], y, y[:m]]) # a tenth of a second more at both ends, never heard: packing smears the edges (`Drone` in src/audio.ts skips it)
SLOW = even(bit('wheels', .95, 2.6, .002, .002)); QUICK = tune(SLOW, 2); SING = even(bit('wheelhum', .95, 4.95, .002, .002)); RIM = even(thin(bit('bowl', 1, 3.05, .002, .002), 190)) # only its ringing: at first it is struck
def clear(x, k, low=120, top=6500):
    """Fire that small speakers have too: less of the rumble below, and the lick and flutter from 500 Hz up k times as loud, without the hiss over it."""
    y = thin(x, low); return y + (k - 1) * (thin(x, 500) - thin(x, top))
def boom(k):
    """The barrier's collision: one deep boom, so deep that small speakers lose it. The same boom played faster is laid over it for a body and an edge."""
    b = end(tune(hit('clash', .125, .004, 1.3, fall=.75), k), 1.1, .75); u = lambda q: tune(b, q) / level(tune(b, q)); return lay(lay(b / level(b), u(2.4), .0001, .8), u(5), .0001, .5)
def thrown(a, k):
    """Someone knocked aside: the clip has the rush of air but hardly the thump, which is therefore the boom above, short and higher."""
    t = end(tune(boom(1), k), .3, .8); w = thin(bit('shove', a, a + .6, .03, .75), 150); return lay(t / level(t), w / level(w), .03, .5)
# The Green Knight. Steps, axe and blows came so deep that small speakers would lose them, so what lies above is brought forward (`clear`).
def swell(x):
    """Bent further and further: from under half as loud, and off at the end."""
    return end(x * np.linspace(.45, 1, len(x))[:, None], len(x) / SR, .2)
def groan():
    """How he dies: creaks and cracks of an old tree giving way, brought up and made to swell, and then he settles (2.5 s in, when his knees reach the ground: frame 60 in green.ts) and the leaves come down."""
    c = even(thin(bit('felled-oak', 1.0, 3.48, .05, .02), 60), .25); c = c / level(c) * np.linspace(.35, .75, len(c))[:, None]; t = bit('felled-oak', 3.44, 6, .003, .5); return lay(c, t / level(t), 2.46, 1)
# name: loudest 50 ms of the sound made by code (measured with take() of src/foley.ts), and the takes.
TAKES = {
  'grass': (.16, [hit('grass', t, .004, .28, fall=.7) for t in (.7, 1.28, 2.37, 2.9, 3.5, 4.6, 5.12, 5.72)]),
  'mailstep': (.083, [hit('mail', t, .004, .42, fall=.6) for t in (.63, 1.86, 3.2, 4.43, 5.9, 7.16)]),
  'steelswish': (.2, [hit('swing', t, .05, .36, rise=.02, fall=.5) for t in (.68, 1.57, 2.66, 3.72, 4.8, 5.87, 6.72, 7.42)]),
  'cut': (.29, [hit('cut', t, .003, .5, fall=.6) for t in (1.12, 3.22, 5.76)]),
  # Arthur's sword on everything it can meet. On mail it bites and then grates along the rings.
  'mail': (.36, [lay(hit('mail-cut', 1.26, .003, .6, fall=.6), bit('mail-cut', 6.58, 6.95, .03, .5), .08, .5), hit('mail-cut', 4.17, .003, .5, fall=.5), lay(end(tune(hit('mail-cut', 1.26, .003, .6, fall=.6), .92), .6), bit('mail-cut', 4.2, 4.6, .03, .6), .07, .45)]),
  'mailsmash': (.5, [hit('mail-smash', .7, .003, 1, fall=.6), hit('mail-smash', 1.97, .004, 1.5, fall=.6)]),
  'plate': (.33, [hit('plate-cut', t, .003, .7, fall=.6) for t in (1.35, 2.54, 3.85, 5.07, 6.27)]),
  'rock': (.35, [hit('stone-cut', t, .003, .8, fall=.6) for t in (.22, 1.63, 3.19, 4.83)]),
  'rasp': (.2, [bit('stone-scrape', a, a + .45, .03, .5) for a in (.95, 1.75, 2.6, 4.1)]),
  'earth': (.36, [hit('earth', t, .003, .75, fall=.6) for t in (.19, 2.96, 5.95)]),
  'mow': (.12, [thin(bit('mow', a, b, .03, .5), 500) for a, b in ((.2, .5), (2.38, 2.82), (4.5, 4.9))]),
  'bow': (.2, [loosed(t) for t in (.96, 6.19)]),
  'land': (.4, [hit('land', t, .003, .55, fall=.6) for t in (1.65, 5.18)]),
  'climb': (.17, [lay(hit('climb', t, .003, .3, fall=.6), s, .1, a) for t, s, a in zip((.32, 2.46, 4.2), scrape, (3, 2.2, 2.2))]),
  'page': (.126, [bit('page', 1.5, 2.75, .03, .25), lay(bit('page', 4.5, 5.25, .03, .3), bit('page', 6.4, 6.95, .03, .4), .45, .7)]),
  'neigh': (.24, [bit('horse', 1.6, 3.2, .02, .3)]),
  'hoof': (.26, [hit('horse', t, .003, .16, fall=.7) for t in (3.48,)]),
  'water': (.28, [bit('lake', .3, 2.05, .05, .25)]),
  'quake': (.33, [bit('quake', .07, 2.4, .004, .4)]),
  'burst': (.4, [bit('burst', .16, 2.3, .004, .4)]),
  # The block is a painted window. `pane0` to `pane3` are how it answers, from whole to nearly gone; each `on-` is only what strikes it.
  'pane0': (.36, [lay(soft(hit('pane0', t, .003, 1.9, fall=.8), .45), ringing(k, 1.9), 0, 1.5) for t, k in ((1.89, 1), (6.37, .944))]),
  'pane1': (.34, [lay(soft(hit('pane1', t, .003, .95, fall=.7), .7), ringing(k, .5), 0, .8) for t, k in ((1.54, .84), (4.73, .8), (6.28, .87))]),
  'pane2': (.33, [rattle('pane2', 5.05, 5.8, .8)(hit('pane2', t, .003, .5)) for t in (.96, 1.6, 2.2)]),
  'pane3': (.32, [hit('pane3', t, .003, .95, fall=.6) for t in (.82, 3.18, 5.45)]),
  'on-sword': (.26, [hit('on-sword', t, .003, .5, fall=.7) for t in (.22, 1.46)]),
  'on-wind': (.26, [hit('on-wind', t, .003, .5, fall=.7) for t in (.93, 3.82)]),
  'on-arrow': (.24, [hit('on-arrow', t, .003, .22, fall=.6) for t in (.69, 1.5, 3.02, 3.7)]),
  'on-light': (.24, [bit('on-light', a, a + .55, .01, .7) for a in (.56, 2.5, 4.15)]),
  'on-bow': (.26, [hit('on-bow', .31, .003, .4, fall=.7)]),
  'on-kick': (.27, [hit('on-kick', t, .003, .35, fall=.6) for t in (.37, 2.27, 3.61, 4.99)]),
  'on-staff': (.26, [hit('on-staff', t, .003, .4, fall=.6) for t in (.06 + .06, 2.94, 3.59)]),
  'on-wings': (.24, [hit('on-wings', t, .02, .3, fall=.6) for t in (.68, 2.3, 3.4)]),
  'on-hoof': (.28, [hit('on-hoof', t, .003, .4, fall=.6) for t in (1.06, 3.45, 4.38)]),
  'on-water': (.26, [hit('on-water', t, .01, .55, fall=.6) for t in (.6, 1.45, 2.76)]),
  'on-stone': (.27, [hit('on-stone', t, .003, .28, fall=.6) for t in (.49, 1.82, 2.39)]),
  # Barriers colliding: two driven apart by a heavy blow, the rim grinding along the ground (round and round), the barrier bouncing off a stone or another block, and someone knocked aside by it.
  'clash': (.46, [boom(k) for k in (1, 1.1, .92)]), 'grind': (.2, [spare(ring(even(thin(bit('grind', .45, 3.65, .002, .002), 70), .5), 2.5, .6))]),
  'ram': (.36, [hit('ram', t, .003, long, fall=.6) for t, long in ((1.43, .42), (1.86, .42), (2.76, .46), (3.76, .8))]), 'shove': (.34, [thrown(a, k) for a, k in ((.95, 1.6), (2.15, 1.75), (3.45, 1.45))]),
  'crackle': (.13, [bit('crackle', a, a + .4, .003, .5) for a in (1.68, 4.05, 2.5, 5.0, 3.78, 2.85)]),
  'perfect': (.27, [bit('perfect', .12, 2.5, .002, .4)]), 'crush': (.6, [bit('crush', .1, 1.6, .003, .6)]), 'shatter': (.48, [bit('shatter', .26, 3.1, .003, .35)]),
  # Hits, weapons and movement. The notes that hits ring on are tuned to C.
  'thock': (.3, [hit('thock', t, .003, .2, fall=.6) for t in (.73, 2.18)]), 'pop': (.38, [hit('pop', .37, .003, .4, fall=.6)]),
  'glass': (.4, [note('glass', 2514, 1.1, .095)]), 'silver': (.34, [note('silver', 2098, 1.1)]), 'iron': (.34, [note('iron', 2086, 1)]), 'more': (.3, [end(tune(harp, UP[k] * 523.25 / 521.5), 1.3) for k in range(4)]),
  'flesh': (.37, [hit('flesh', t, .004, .3, fall=.6) for t in (.76, 2.6, 4.31)]), 'smack': (.52, [hit('smack', t, .003, .46, fall=.5) for t in (.55, 2.58)]),
  'slash': (.42, [bit('slash', a, a + .42, .05, .5) for a in (1.78, 2.32, 2.85, 3.5)]), 
  # Mary's shot is hardly there: a breath of light (`beam`), and a glass note with no knock to it (`lumen`, on A5), which `src/audio.ts` plays along the game's theme.
  'beam': (.1, [thin(bit('breath', a, a + .42, .008, .85), 900) for a in (.1, .16, .22)]), 'lumen': (.1, [end(tune(bit('glass', .1, 1.9, .03, .05), 880 / 2514), 1.1, .92)]),
  'star': (.24, [end(tune(bit('star', 0, 1.6, .001, .1), k), .45) for k in UP]), 'swish': (.22, [bit('swish', t - .1, t + .14, .03, .5) for t in (.64, 2.4, 4.38, 5.16)]),
  'wind': (.21, [bit('wind', .95, 1.95, .45, .45)]), 'gale': (.56, [bit('gale', .93, 1.75, .03, .5), bit('gale', 1.92, 2.9, .03, .6)]),
  'cue': (.29, [run(chime, (.749, 1.1225, 1.498), .12, 1.1)]), 'tense': (.28, [end(tune(bit('tense', 0, 1.45, .002, .1), k), .5) for k in (1, 9 / 8, 5 / 4, 3 / 2)]),
  'slab': (.12, [hit('slab', t, .003, .2, fall=.6) for t in (.79, 1.46, 2.12, 2.77, 3.45, 4.08)]), 'hop': (.17, [hit('hop', t, .01, .26, fall=.6) for t in (1.03, 2.84)] + [bit('hop', 4.13, 4.42, .04, .6)]),
  'lift': (.18, [bit('lift', a, a + .55, .03, .6) for a in (.26, 1.74)]), 'dash': (.23, [bit('dash', t - .03, t + .27, .02, .7) for t in (.38, 1.5, 2.62, 3.96)]),
  'skim': (.155, [bit('skim', a, a + .65, .04, .6) for a in (.7, 1.6, 2.5)]), 'kick': (.18, [hit('kick', t, .003, .24, fall=.6) for t in (.22, 1.29, 1.96, 2.62)]),
  'wing': (.25, [bit('wing', a, a + .5, .08, .5) for a in (.56, 2.22, 3.7)]), 'bridle': (.14, [bit('bridle', a, a + .32, .01, .6) for a in (.9, 1.27, 1.57)]),
  'horn': (.38, [tune(bit('horn', .09, 2.4, .02, .3), 261.63 / 310.9)]), 'spin': (.25, [bit('spin', a, a + .75, .03, .4) for a in (.22, 1.32)]),
  'crash': (.49, [hit('crash', t, .003, .95, fall=.6) for t in (.49, 2.83)]), 'thud': (.64, [bit('thud', .59, 1.9, .003, .7)]),
  # The blows after the tales of Arthur, Dark Souls 3 and Elden Ring (prompts.md).
  'greatswing': (.26, [bit('greatswing', t - .16, t + .42, .05, .6) for t in (.52, 2.02, 3.6, 5.21)]), 'cleave': (.32, [end(tune(bit('cleave', t - .16, t + .5, .04, .6), k), .62) for t, k in ((1.78, .84), (2.96, .88), (.51, .8))]),
  'pommel': (.4, [end(tune(hit(n, t, .003, .5, fall=.6), k), .5) for n, t, k in (('pommel', 3.41, .8), ('pommel', .25, .74), ('pommel2', 2.21, .74))]),
  'riposte': (.24, [end(tune(hit('riposte', .18, .01, .8, fall=.6), .962), .75), end(tune(hit('riposte2', .28, .01, .8, fall=.6), .932), .75)]),
  # Arthur's critical hit: in, and out again with a long scrape. Lilith's: two quick stabs and one that goes home.
  'halfsword': (.42, [hit('halfsword2', .05 + .08, .003, .75, fall=.6), bit('halfsword', 2.5, 3.5, .02, .4)]),
  'stab': (.3, [hit('stab', .2, .003, .6, fall=.5), hit('stab', 1.44, .003, .6, fall=.5), hit('stab2', .18, .003, .8, fall=.5)]),
  'staff': (.28, [hit('staff', t, .003, .5, fall=.6) for t in (2.38, 3.95)] + [hit('staff2', t, .003, .5, fall=.6) for t in (2.2, 3.49, 5.0)]),
  'judgement': (.42, [tune(bit('judgement', .03, 3.4, .003, .6), .9925)]), 'poise': (.17, [hit('poise', t, .003, .4, fall=.6) for t in (.4, 2.51)] + [hit('poise2', 1.29, .003, .4, fall=.6)]),
  # Open to a critical hit: a crack, a deep slam and the growl of a horn. What lies above 300 Hz is brought forward, so that it is heard through a fight. The critical hit itself is the clip as it came, which the owner likes: leave it.
  'open': (.44, [clear(hit('open', .12, .004, 1.9, fall=.45), 2.6, 45, 5000)]), 'critical': (.5, [hit('critical', .2, .003, 1.6, fall=.4)]),
  # Magic.
  'plunge': (.5, [bit('plunge', .02, 2.8, .005, .4)]), 'draw': (.23, [bit('draw', .15, 1.6, .02, .5)]), 'legend': (.49, [bit('legend', 0, 3.6, .002, .4)]), 'storm': (.48, [bit('storm', .5, 2.7, .12, .5)]),
  'shield': (.35, [hit('shield', .25, .003, 1, fall=.8)]), 'knights': (.27, [bit('knights', .08, 3.7, .1, .4)]), 'breath': (.21, [bit('breath', .1, .95, .03, .7)]),
  'faith': (.46, [bit('faith', .02, 2.7, .003, .4)]), 'night': (.5, [lay(bit('hush', 3.2, 3.95, .6, .03) * 1.6, toll, .72, 1)]), 'jar': (.34, [JAR]), 'grace': (.31, [tune(bit('prayer', .15, 4.9, .1, .35), 1.019)]),
  'balm': (.15, [choir(c, 1.45) for c in CHORDS]), 'string': (.16, [pluck(n) for n in STRUMS]), 'amen': (.17, [lay(AMEN, pluck(0, 1.5) * level(AMEN) / level(pluck(0, 1.5)), .86, .5)]), 'mercy': (.2, [bit('mercy', .86, 2.9, .05, .5)]), 'sunrise': (.54, [tune(bit('sunrise', .5, 4.7, .004, .5), 1.006)]),
  # Final Dawn before it breaks. The wheels: their deep hum, the same an octave up so that small speakers have it too, and over it their glass singing on C, mostly an octave below how it was sung. It goes round for as long as they turn, and the game bends it to what they do. Then the pull into the black hole, which stops dead at its loudest.
  'wheels': (.3, [spare(np.vstack([ring(SLOW, 1.36, .26) + .7 * np.vstack([ring(QUICK, .68, .13)] * 2)] * 2) + .8 * ring(tune(SING, .4967), 2.72, .5) + .25 * ring(tune(SING, .9935), 2.72, .5))]), 'implode': (.5, [bit('implode', 1.98, 2.45, .05, .06)]),
  # Whoever Final Dawn kills: a bloom of light as they turn white, and from 0.2 s flakes of glass and paper that thin out. The clip has only the flakes, so the bloom is a moment of them slowed down four times.
  'undone': (.2, [lay(lay(tune(thin(bit('undone', a, a + .22, .02, .75), 1500), .25), tune(thin(bit('undone', a, a + .75, .05, .6), 1500), k), .12, 1.1), thin(bit('undone', b, b + .75, .06, .5), 1500), .4, .9) for a, b, k in ((1.78, 2.32, .6), (2.38, 1.78, .55))]),
  # The wall of light going by: the first is heard coming, the second is for whoever stands near. `PASS` in audio.ts says when each is loudest.
  # The low hum of its wall all the while it is out: the rim of a crystal bowl, brought down to the C of the wheels, twice and a hair apart so that it shimmers slowly, with its octave for small speakers. And the wind that blows in toward the wheels.
  'wallhum': (.2, [spare(ring(tune(RIM, .457), 3.4, .8) + .5 * ring(tune(RIM, .4595), 3.4, .8) + .45 * np.vstack([ring(tune(RIM, .914), 1.7, .4)] * 2))]), 'draught': (.25, [spare(ring(even(bit('draught', 1, 4.7, .002, .002), .6), 3, .6))]),
  'sunpass': (.4, [bit('sunpass', 1.3, 5.5, .3, .4), bit('sunpass', 2.3, 5.5, .12, .5)]),
  # Tongues of Fire: the flame gathers in her hand and is loudest as it parts, half a second in; one comes to rest over a friend; someone catches fire; and it burns on them, round and round.
  'kindle': (.34, [clear(bit('kindle', .05, 2.3, .01, .6), 3)]), 'tongue': (.17, [clear(bit('tongue', .31, 1.6, .006, .75), 2.5)]), 'alight': (.33, [clear(bit('alight', .255, 1.3, .004, .65), 2.6)]),
  'aflame': (.2, [spare(ring(even(clear(bit('aflame', .05, 2.9, .002, .002), 3), .5), 2.2, .6))]),
  'dawn': (.54, [bit('dawn', .12, 4.8, .01, .4)]), 'volley': (.45, [bit('volley', .2, 1.9, .06, .5)]), 'wings': (.32, [bit('wings', .25, 1.8, .05, .5)]),
  # The Green Knight's fight (see prompts.md).
  'tread': (.3, [clear(hit('tread', t, .004, .62, fall=.6), 5, 45, 6000) for t in (.125, .98, 1.74, 2.48, 3.2)]), 'axe': (.4, [clear(tune(bit('axe', 1.38, 2.7, .05, .5), k), 3.5, 50, 6000) for k in (1, 1.1, .93)]),
  'strain': (.26, [swell(even(thin(bit('strain', a, b, .002, .002), 90), .2)) for a, b in ((.5, 1.6), (1.55, 2.65), (2.6, 3.6))]),
  'hew': (.5, [hit('hew', .37, .004, .6, fall=.6), hit('hew', 2.37, .004, .8, fall=.6)]), 'split': (.5, [hit('split', .12, .004, 1.5, fall=.4)]), 'rift': (.4, [bit('rift', 1.37, 2.75, .004, .4)]),
  'bellow': (.42, [bit('bellow', .1, 2.5, .01, .4)]), 'treeram': (.5, [bit('tree-ram', .5, 2.3, .01, .5)]), 'owed': (.42, [bit('owed', .02, 3.7, .004, .5)]), 'owedblow': (.56, [hit('owed-blow', .32, .004, 4.2, fall=.4)]),
  'behead': (.5, [hit('beheading', .32, .004, .75, fall=.6)]), 'headfall': (.32, [hit('beheading', 2.8, .004, .32, fall=.6)]), 'laugh': (.42, [bit('laugh', .03, 3.6, .01, .15)]), 'kneel': (.46, [bit('kneel', .25, 2.1, .01, .4)]), 'oakfall': (.42, [groan()]),
  'raise': (.12, [spare(ring(even(bit('raise', .02, 2.98, .002, .002), .3), 2.3, .5))]), 'risen': (.36, [hit('risen', .6, .02, 1.9, fall=.6)]),
  # The story of a fight, and the book.
  'kill': (.52, [bit('kill', 0, 2.6, .001, .5)]), 'assist': (.25, [bit('assist', 0, 1.5, .001, .6)]), 'dead': (.5, [bit('dead', .15, 3.3, .003, .45)]),
  'ours': (.27, [run(harp, (.63, .749, .944), .12, 1.5)]), 'theirs': (.24, [run(end(toll, 1.6, .6), (3 / 2, 6 / 5, 1), .15, 1.7)]), 'no': (.14, [bit('no', .39, .85, .004, .4)]),
  'quill': (.05, [hit('quill', t, .003, .09, fall=.5) for t in (.56, 1.21, 1.88, 2.65, 3.41, 4.47)]), 'seal': (.32, [hit('seal', .53, .004, 1, fall=.6)]), 'drum': (.45, [hit('drum', t, .003, .7, fall=.5) for t in (1.02, 2.03, 3.04)]),
}
# One ear is enough for what is over in a moment, and takes half the memory.
MONO = {n for n, (_, t) in TAKES.items() if max(len(q) for q in t) < .6 * SR} | {'pane1', 'pane2', 'pane3'}
x = [np.zeros((int(.1 * SR), 2))]; n = int(.005 * SR); x.append(np.repeat((.8 * np.sin(np.arange(n) / SR * 2 * np.pi * 1000))[:, None], 2, 1)); x.append(np.zeros((int(.3 * SR) - len(x[0]) - n, 2))); at = .3; where = {}
for name, (want, takes) in TAKES.items():
    where[name] = []
    for t in takes:
        if name in MONO: t = np.repeat(t.mean(1)[:, None], 2, 1)
        t = t * (want / level(t)); hi = np.abs(t).max(); 
        if hi > .9: t = np.where(np.abs(t) > .55, np.sign(t) * (.55 + .38 * np.tanh((np.abs(t) - .55) / .38)), t)
        where[name].append([round(at, 3), round(len(t) / SR, 3)]); print(name.ljust(11), f'{len(t) / SR:.2f} s  peak {hi:.2f}  level {level(t):.3f}'); t = np.vstack([t, np.zeros((int(np.ceil((len(t) / SR + .06) * 1000) / 1000 * SR) - len(t), 2))]); x.append(t); at += len(t) / SR
raw = np.vstack(x).astype(np.float32).tobytes()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', '-joint_stereo', '1', '-map_metadata', '-1', f'{OUT}/foley.mp3'], input=raw, check=True)
open(f'{OUT}/foley.ts', 'w').write('// Made by tools/sounds/cut.py: where each take begins in foley.mp3 and how long it is, in seconds. A short tone at 0.1 s shows how far a browser shifts the file.\nexport const CUTS: Record<string, [at: number, long: number][]> = ' + json.dumps(where) + ';\n/** Those that sound the same in both ears. */\nexport const MONO = ' + json.dumps(sorted(MONO)) + ';\n')
print(f'{at:.1f} s', os.path.getsize(f'{OUT}/foley.mp3'))
# The plain: LOOP seconds that go round, with a little more at both ends, since a browser may shift the file.
LOOP, X = 18, 2; p = clip('plain') if 'plain' not in C else C['plain']; n = LOOP * SR; m = X * SR; a = p[19200:19200 + n + m]; q = np.linspace(0, 1, m)[:, None]; y = a[:n].copy(); y[:m] = a[:m] * np.sqrt(q) + a[n:n + m] * np.sqrt(1 - q); y *= .0226 / np.sqrt((y ** 2).mean()); y = np.vstack([y, y[:SR]]) * 4
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', '32000', '-joint_stereo', '1', '-map_metadata', '-1', f'{OUT}/plain.mp3'], input=y.astype(np.float32).tobytes(), check=True); print('plain', np.abs(y).max(), os.path.getsize(f'{OUT}/plain.mp3'))
