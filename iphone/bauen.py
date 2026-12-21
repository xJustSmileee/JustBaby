"""Erzeugt App-Symbol und Update-Schluessel (nur der oeffentliche Teil) fuer die iPhone-App."""
import base64, json, os, subprocess
from pathlib import Path
from PIL import Image, ImageDraw
w = Path(__file__).resolve().parent
# Symbol wie bei Android: weisser Mond mit orangem Punkt auf Nachtblau
G = 4096; f = G / 72; s = 2.1 * f; vx = (28.8 - 18) * f
kreis = lambda x, y, r: [vx + (x - r) * s, vx + (y - r) * s, vx + (x + r) * s, vx + (y + r) * s]
b = Image.new('RGB', (G, G), '#2B3687'); m = Image.new('L', (G, G)); d = ImageDraw.Draw(m)
import math
def mitte(p, q, r, seite):
    dx, dy = q[0] - p[0], q[1] - p[1]; l = math.hypot(dx, dy); h = math.sqrt(r * r - l * l / 4)
    return (p[0] + q[0]) / 2 - seite * dy / l * h, (p[1] + q[1]) / 2 + seite * dx / l * h
p, q = (20, 14.5), (9.5, 4)
a, c = mitte(p, q, 8.5, 1), mitte(p, q, 8.5, -1)
voll, weg = (a, c) if a[0] + a[1] * -1 < c[0] + c[1] * -1 else (c, a)
d.ellipse(kreis(*voll, 8.5), fill=255); d.ellipse(kreis(*weg, 8.5), fill=0)
b.paste('white', mask=m); ImageDraw.Draw(b).ellipse(kreis(17.5, 6.5, 2), fill='#FFA765')
z = w / 'App/Assets.xcassets'
b.resize((1024, 1024), Image.LANCZOS).save(z / 'AppIcon.appiconset/icon.png')
info = {'author': 'xcode', 'version': 1}
(z / 'Contents.json').write_text(json.dumps({'info': info}))
(z / 'AppIcon.appiconset/Contents.json').write_text(json.dumps({'images': [{'filename': 'icon.png', 'idiom': 'universal', 'platform': 'ios', 'size': '1024x1024'}], 'info': info}))
k = Path('C:/AndroidTools/BabyTakt-Schluessel')
e = dict(x.split('=', 1) for x in (k / 'keystore.properties').read_text().splitlines() if '=' in x)
zert = subprocess.run(['openssl', 'pkcs12', '-in', str(k / e['storeFile']), '-nokeys', '-passin', 'env:JBP'], env={**os.environ, 'JBP': e['storePassword']}, capture_output=True, check=True).stdout
pub = subprocess.run(['openssl', 'x509', '-pubkey', '-noout'], input=zert, capture_output=True, check=True).stdout
der = subprocess.run(['openssl', 'rsa', '-pubin', '-RSAPublicKey_out', '-outform', 'DER'], input=pub, capture_output=True, check=True).stdout
konto = (w.parent / 'projekt/github-konto.txt').read_text().strip()
(w / 'App/Schluessel.swift').write_text(f'''// Erzeugt von bauen.py: nur der oeffentliche Teil, damit lassen sich Updates pruefen, aber nicht unterschreiben.
enum Schluessel {{
    static let oeffentlich = "{base64.b64encode(der).decode()}"
    static let adresse = "https://raw.githubusercontent.com/{konto}/JustBaby/main/justbaby.update"
}}
''', 'utf-8', newline='\n')
print(len(der), 'Bytes Schluessel')
