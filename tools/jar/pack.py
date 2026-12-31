"""Turns the owner's Midjourney picture of an alabaster jar (pot.webp) into the one that Pray breaks: python3 tools/jar/pack.py writes src/pot.ts.
A turned jar is round, so nothing has to be guessed: its outline is measured in the picture row by row, and its stone is unrolled from the picture and turned over for the back."""
import base64, io, os
import numpy as np
from PIL import Image, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)); im = Image.open(H + '/pot.webp').convert('RGB'); a = np.asarray(im).astype(float); edge = np.abs(np.diff(a.mean(2), axis=1))
TOP, FOOT, TALL = 211, 891, 36.0
rows = np.arange(TOP + 3, FOOT - 2, 4); half = []
for y in rows:  # the outermost edge on each side; where one is lost in the light the other stands for it, about the middle at 510
    l = np.nonzero(edge[y, 335:512] > 9)[0]; r = np.nonzero(edge[y, 512:690] > 9)[0]; w = [q for q in (510.5 - (335 + l[0]) if len(l) else None, 512 + r[-1] - 510.5 if len(r) else None) if q]; half.append(max(w) if w else half[-1])
half = np.array(half); half = np.array([np.median(half[max(0, i - 2):i + 3]) for i in range(len(half))]); half[0] = 103.5
k = TALL / (FOOT - TOP); keep = [i for i in range(len(rows)) if i % 6 == 0 or rows[i] < TOP + 26 or rows[i] > FOOT - 30]; lip = np.clip((rows - TOP - 34) / -34, 0, 1) * 1.1  # the lip is a little broader and thicker than in the picture, or the painting over it all swallows it
line = [(round(float(half[i] * k + lip[i]), 2), round(float((FOOT - rows[i]) * k), 2)) for i in keep][::-1]
# unrolled: across is once round (the front, then the front turned over), down is from lip to foot. The last tenth beside the outline is left out, where the picture sees the stone edge on.
W = 512; soft = np.asarray(im.filter(ImageFilter.MedianFilter(5))).astype(float); out = np.zeros((W, W, 3)); u = (np.arange(W) + .5) / W * 2; u = np.where(u < 1, u, 2 - u); x = np.sin((u - .5) * np.pi * .84)
for j in range(W):
    y = min(FOOT - 6, max(TOP + 5, TOP + (j + .5) / W * (FOOT - TOP))); h = np.interp(y, rows, half) * .97; out[j] = soft[int(y), np.clip((510.5 + x * h).round().astype(int), 0, 1023)]
g = out.mean(2, keepdims=True); out = g + (out - g) * .8; out = 140 + (out - 140) * 1.15 + np.array([14, 18, 26])  # the game's sun is golden and turned the pale stone to clay, so it is cooled and lifted here
b = io.BytesIO(); Image.fromarray(np.clip(out, 0, 255).astype('uint8')).save(b, 'WEBP', quality=84); Image.fromarray(np.clip(out, 0, 255).astype('uint8')).save('/tmp/pot.png') if os.environ.get('LOOK') else None
open(H + '/../../src/pot.ts', 'w').write("/** The alabaster jar of the owner's picture: its outline from foot to lip (how wide, how high) and its stone, unrolled. Made by tools/jar/pack.py. */\nexport const LINE: [number, number][] = " + str([list(p) for p in line]) + ";\nexport const PAINT = 'data:image/webp;base64," + base64.b64encode(b.getvalue()).decode() + "';\n"); print(len(line), 'points', len(b.getvalue()), 'bytes')
