# Cuts the few sounds the Godot test needs out of the game's own (src/sounds), into godot/game/sound.
import re, json, subprocess, os
here = os.path.dirname(os.path.abspath(__file__)); src = here + '/../../src/sounds/'; to = here + '/../game/sound/'; os.makedirs(to, exist_ok=True)
cuts = json.loads(re.search(r'CUTS[^=]*= (\{.*?\});', open(src + 'foley.ts').read(), re.S).group(1))
for k in ['steelswish', 'plate', 'flesh', 'grass', 'mailstep', 'dash', 'hop', 'land', 'rock']:
    for i, (a, l) in enumerate(cuts[k]): subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', str(a), '-t', str(l), '-i', src + 'foley.mp3', '-ac', '1', '-ar', '44100', '-af', f'afade=t=out:st={max(0, l - .03):.3f}:d=0.03', f'{to}{k}{i}.wav'], check=True)
