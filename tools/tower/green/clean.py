# Makes the owner's two pictures of the Green Knight ready for Meshy: takes away the ground under his feet,
# and turns over his upper body in the back view, where the steel shoulder was painted on the wrong side.
import sys
from PIL import Image, ImageDraw, ImageFilter
here = sys.path[0] + '/'; out = sys.argv[1] + '/'
def bare(i, feet):
    """Paper in place of the ground: everything below the shins that is not inside one of the outlines of the feet."""
    w, h = i.size; m = Image.new('L', i.size, 0); d = ImageDraw.Draw(m); d.rectangle([0, 935, w, h], fill=255)
    for f in feet: d.polygon(f, fill=0)
    i.paste(Image.new('RGB', i.size, i.getpixel((40, 700))), mask=m.filter(ImageFilter.GaussianBlur(0.8))); return i
front = Image.open(here + 'owner.webp').convert('RGB'); back = Image.open(here + 'owner_back.webp').convert('RGB')
bare(front, [[(330, 900), (414, 925), (415, 966), (385, 972), (350, 974), (238, 973), (240, 965), (300, 936)], [(680, 900), (766, 925), (770, 940), (787, 985), (690, 981), (670, 968)]]).save(out + 'front.png')
X = 511; w, h = back.size; turned = back.transpose(Image.FLIP_LEFT_RIGHT); t = Image.new('RGB', back.size, back.getpixel((40, 700))); t.paste(turned, (2 * X - w + 1, 0))
m = Image.new('L', back.size, 0); d = ImageDraw.Draw(m); d.rectangle([0, 0, w, 388], fill=255); d.rectangle([0, 0, 398, 530], fill=255); d.rectangle([624, 0, w, 530], fill=255)
back.paste(t, mask=m.filter(ImageFilter.GaussianBlur(1)))
bare(back, [[(250, 900), (346, 925), (346, 945), (333, 972), (300, 976), (270, 970), (233, 962), (236, 945)], [(607, 900), (694, 925), (770, 962), (745, 970), (668, 974), (640, 980), (607, 975)]]).save(out + 'back.png')
