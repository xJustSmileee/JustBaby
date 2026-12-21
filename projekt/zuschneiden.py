"""Schneidet die Rohbilder aus ChatGPT zu: python zuschneiden.py <design> <hell> <dunkel> <symbole> <knoepfe>"""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps
z = Path(__file__).resolve().parent / 'bilder'
SYM = ['schlaf', 'flasche', 'windel', 'medizin', 'sonne', 'buch', 'diagramm', 'herz', 'kalender', 'fieber', 'zahn', 'brei']

def frei(f):
    """Hintergrund (gruen oder aufgemaltes Karomuster) durchsichtig machen"""
    b = Image.open(f).convert('RGB'); r, g, bl = b.split(); px = b.getpixel((3, 3))
    if px[1] > px[0] + 60:
        rb = ImageChops.lighter(r, bl)
        m = ImageChops.subtract(g, rb).point(lambda v: 0 if v > 40 else 255)
        b = Image.merge('RGB', (r, ImageChops.darker(g, rb), bl))
    elif min(px[0], px[2]) > px[1] + 60:  # Magenta, fuer Motive mit viel Gruen
        mi = ImageChops.darker(r, bl); ueber = ImageChops.subtract(mi, g)
        m = ueber.point(lambda v: 0 if v > 90 else 255)
        rest = ImageChops.subtract(ueber, Image.new('L', b.size, 25))
        b = Image.merge('RGB', (ImageChops.subtract(r, rest), g, ImageChops.subtract(bl, rest)))
    else:  # nur was vom Rand aus erreichbar ist
        tief = ImageChops.darker(ImageChops.darker(r, g), bl); hoch = ImageChops.lighter(ImageChops.lighter(r, g), bl)
        leer = ImageChops.darker(tief.point(lambda v: 255 * (v > 225)), ImageChops.subtract(hoch, tief).point(lambda v: 255 * (v < 9)))
        q = ImageOps.expand(leer, 1, 255); ImageDraw.floodfill(q, (0, 0), 128)
        m = q.crop((1, 1, b.width + 1, b.height + 1)).point(lambda v: 0 if v == 128 else 255)
    b.putalpha(m.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))); return b

def teile(b, achse, n):
    """Grenzen der n groessten zusammenhaengenden Bereiche: achse 0 = Spalten, 1 = Zeilen"""
    a = b.getchannel('A').point(lambda v: 255 * (v > 60)); w, h = a.size; l = []; an = None; k = w if achse == 0 else h
    s = [bool((a.crop((i, 0, i + 1, h)) if achse == 0 else a.crop((0, i, w, i + 1))).histogram()[255] > 2) for i in range(k)]
    for i, v in enumerate(s + [False]):
        if v and an is None: an = i
        if not v and an is not None: l.append((an, i)); an = None
    return sorted(sorted(l, key=lambda t: t[0] - t[1])[:n])

def symbol(s, ziel):
    s = s.crop(s.getchannel('A').point(lambda v: 255 * (v > 60)).getbbox()); s.thumbnail((116, 116), Image.LANCZOS)
    q = Image.new('RGBA', (120, 120)); q.paste(s, ((120 - s.width) // 2, (120 - s.height) // 2)); q.save(ziel, quality=82, method=6)

def zusatz(f):
    """Vier Symbole in einer Reihe, die alle Designs gemeinsam nutzen"""
    d = z / 'alle'; d.mkdir(parents=True, exist_ok=True); b = frei(f); sp = teile(b, 0, 4); assert len(sp) == 4, sp
    for n, (x0, x1) in zip(('notiz', 'waage', 'liste', 'mehr'), sp): symbol(b.crop((x0, 0, x1, b.height)), d / f'{n}.webp')

def main(name, hell, dunkel, symbole, knoepfe):
    d = z / name; d.mkdir(parents=True, exist_ok=True)
    for n, f in (('hell', hell), ('dunkel', dunkel)):
        b = Image.open(f).convert('RGB'); b.resize((720, round(b.height * 720 / b.width)), Image.LANCZOS).save(d / f'{n}.webp', quality=80, method=6)
    b = frei(symbole); i = 0; reihen = teile(b, 1, 3); assert len(reihen) == 3, reihen
    for y0, y1 in reihen:
        r = b.crop((0, y0, b.width, y1)); sp = teile(r, 0, 4); assert len(sp) == 4, (y0, sp)
        for x0, x1 in sp:
            symbol(r.crop((x0, 0, x1, r.height)), d / f'{SYM[i]}.webp'); i += 1
    b = frei(knoepfe); re = teile(b, 1, 2); assert len(re) == 2, re
    for n, (y0, y1) in zip(('knopf', 'knopf2'), re):
        s = b.crop((0, y0, b.width, y1)); s = s.crop(s.getchannel('A').point(lambda v: 255 * (v > 60)).getbbox()); print(n, s.size); s.resize((round(s.width * 150 / s.height), 150), Image.LANCZOS).save(d / f'{n}.webp', quality=82, method=6)
    print(name, sum(f.stat().st_size for f in d.iterdir()))
if __name__ == '__main__': main(*sys.argv[1:])
