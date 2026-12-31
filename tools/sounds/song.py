# The song of Stonehenge, from the take ElevenLabs made (stonehenge.mp3) to what the game plays (src/sounds/song.mp3): python3 -I tools/sounds/song.py
# It came out in D and goes down two half steps, at the same speed, so that it agrees with the combat sounds, which are in C. It is at 138 to the minute, begins at 0.45 s and strikes its last note (G) in its 90th bar, so after exactly 90 bars it begins again (on C), its own last ring lying over the start.
import os, subprocess, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 44100; BAR = 180 / 138; FROM = 0.45; ROUND = 90 * BAR; EXTRA = 1.0; LOUD = -17
def run(args, data=None): return subprocess.run(['ffmpeg', '-hide_banner', '-y', *args], input=data, check=True, capture_output=True)
x = np.frombuffer(run(['-i', f'{HERE}/stonehenge.mp3', '-af', 'rubberband=pitch=0.8908987:pitchq=quality:transients=smooth', '-ar', str(SR), '-ac', '2', '-f', 'f32le', '-']).stdout, '<f4').reshape(-1, 2)[round(FROM * SR):]
n = round(ROUND * SR); y = x[:n].copy(); tail = x[n:]; y[:len(tail)] += tail * np.linspace(1, 0, len(tail))[:, None] ** 0.5
said = run(['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], y.astype('<f4').tobytes()).stderr.decode(); is_ = float(said.split('I:')[-1].split('LUFS')[0])
y *= 10 ** ((LOUD - is_) / 20); peak = np.abs(y).max(); print(f'{n / SR:.3f} s round, was {is_} LUFS, peak {peak:.2f}, step at the join {np.abs(y[0] - y[-1]).max():.4f}'); assert peak < 0.98
# A second more of the start at the end, so that what a browser adds at the ends of a clip is never heard (loopStart and loopEnd in src/audio.ts).
run(['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', '-joint_stereo', '1', '-map_metadata', '-1', f'{HERE}/../../src/sounds/song.mp3'], np.concatenate([y, y[:round(EXTRA * SR)]]).astype('<f4').tobytes())
