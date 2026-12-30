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
scrape = [bit('climb', 4.9, 5.55, .08), bit('climb', 5.7, 6.3, .08), bit('climb', 4.95, 5.45, .08)]
# name: loudest 50 ms of the sound made by code (measured with take() of src/foley.ts), and the takes.
TAKES = {
  'grass': (.16, [hit('grass', t, .004, .28, fall=.7) for t in (.7, 1.28, 2.37, 2.9, 3.5, 4.6, 5.12, 5.72)]),
  'mailstep': (.083, [hit('mail', t, .004, .42, fall=.6) for t in (.63, 1.86, 3.2, 4.43, 5.9, 7.16)]),
  'steelswish': (.2, [hit('swing', t, .05, .36, rise=.02, fall=.5) for t in (.68, 1.57, 2.66, 3.72, 4.8, 5.87, 6.72, 7.42)]),
  'cut': (.29, [hit('cut', t, .003, .5, fall=.6) for t in (1.12, 3.22, 5.76)]),
  'bow': (.25, [hit('bow', t, .003, .6, fall=.7) for t in (.96, 6.19)]),
  'land': (.4, [hit('land', t, .003, .55, fall=.6) for t in (1.65, 5.18)]),
  'climb': (.17, [lay(hit('climb', t, .003, .3, fall=.6), s, .1, a) for t, s, a in zip((.32, 2.46, 4.2), scrape, (3, 2.2, 2.2))]),
  'page': (.126, [bit('page', 1.5, 2.75, .03, .25), lay(bit('page', 4.5, 5.25, .03, .3), bit('page', 6.4, 6.95, .03, .4), .45, .7)]),
  'neigh': (.24, [bit('horse', 1.6, 3.2, .02, .3)]),
  'hoof': (.26, [hit('horse', t, .003, .16, fall=.7) for t in (3.48,)]),
  'water': (.28, [bit('lake', .3, 2.05, .05, .25)]),
  'quake': (.33, [bit('quake', .07, 2.4, .004, .4)]),
  'burst': (.4, [bit('burst', .16, 2.3, .004, .4)]),
}
x = [np.zeros((int(.1 * SR), 2))]; n = int(.005 * SR); x.append(np.repeat((.8 * np.sin(np.arange(n) / SR * 2 * np.pi * 1000))[:, None], 2, 1)); x.append(np.zeros((int(.3 * SR) - len(x[0]) - n, 2))); at = .3; where = {}
for name, (want, takes) in TAKES.items():
    where[name] = []
    for t in takes:
        t = t * (want / level(t)); hi = np.abs(t).max(); 
        if hi > .9: t = np.where(np.abs(t) > .55, np.sign(t) * (.55 + .38 * np.tanh((np.abs(t) - .55) / .38)), t)
        where[name].append([round(at, 3), round(len(t) / SR, 3)]); print(name.ljust(11), f'{len(t) / SR:.2f} s  peak {hi:.2f}  level {level(t):.3f}'); t = np.vstack([t, np.zeros((int(np.ceil((len(t) / SR + .06) * 1000) / 1000 * SR) - len(t), 2))]); x.append(t); at += len(t) / SR
raw = np.vstack(x).astype(np.float32).tobytes()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', '-joint_stereo', '1', '-map_metadata', '-1', f'{OUT}/foley.mp3'], input=raw, check=True)
open(f'{OUT}/foley.ts', 'w').write('// Made by tools/sounds/cut.py: where each take begins in foley.mp3 and how long it is, in seconds. A short tone at 0.1 s shows how far a browser shifts the file.\nexport const CUTS: Record<string, [at: number, long: number][]> = ' + json.dumps(where) + ';\n')
print(f'{at:.1f} s', os.path.getsize(f'{OUT}/foley.mp3'))
