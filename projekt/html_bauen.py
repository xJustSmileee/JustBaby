"""Baut aus den App-Dateien die einzelne JustBaby.html zum Testen im Browser."""
from pathlib import Path
w = Path(__file__).resolve().parent
a = w / 'app/src/main/assets'
h = (a / 'index.html').read_text('utf-8')
for f in ('wissen.js', 'mehr.js', 'spass.js', 'bilder.js', 'app.js'):
    j = (a / f).read_text('utf-8')
    t = f'<script src="{f}"></script>'
    assert '</script' not in j and h.count(t) == 1
    h = h.replace(t, '<script>\n' + j + '</script>')
(w.parent / 'JustBaby.html').write_text(h, 'utf-8', newline='\n')

# Web-App fuer iPhones: docs/ wird von GitHub Pages angezeigt
import hashlib, json
from PIL import Image
d, q = w.parent / 'docs', w / 'web'
d.mkdir(exist_ok=True)
kopf = '''<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#e6e9f6">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="JustBaby">
<link rel="apple-touch-icon" href="symbol-180.png">
<link rel="icon" href="symbol-180.png">
<link rel="manifest" href="app.webmanifest">'''
sicht = '<meta name="viewport" content="width=device-width,initial-scale=1">'
assert h.count(sicht) == 1 and h.count('</style>\n</head>') == 1 and h.count('</body>') == 1
marke = hashlib.sha256((q / 'symbol.png').read_bytes()).hexdigest()[:8]  # neues Symbol nicht aus dem Zwischenspeicher
s = h.replace(sicht, kopf.replace('symbol-180.png', 'symbol-180.png?v=' + marke)).replace('</style>\n</head>', (q / 'web.css').read_text('utf-8') + '</style>\n</head>')
s = s.replace('</body>', '<script>\n' + (q / 'web.js').read_text('utf-8') + '</script>\n</body>')
sw = (q / 'sw.js').read_text('utf-8')
stand = hashlib.sha256((s + sw + (q / 'symbol.png').read_bytes().hex()).encode()).hexdigest()[:12]
(d / 'index.html').write_text(s.replace('<head>', f'<head>\n<!-- {stand} -->', 1), 'utf-8', newline='\n')
(d / 'sw.js').write_text(sw.replace('__HASH__', stand), 'utf-8', newline='\n')
(d / 'app.webmanifest').write_text(json.dumps({'name': 'JustBaby', 'short_name': 'JustBaby', 'lang': 'de', 'start_url': './', 'scope': './', 'display': 'standalone', 'background_color': '#e6e9f6', 'theme_color': '#e6e9f6',
    'icons': [{'src': f'symbol-{g}.png?v={marke}', 'sizes': f'{g}x{g}', 'type': 'image/png'} for g in (180, 512)]}, indent=1), 'utf-8', newline='\n')
for g in (180, 512): Image.open(q / 'symbol.png').resize((g, g), Image.LANCZOS).save(d / f'symbol-{g}.png')
(d / '.nojekyll').write_text('')

# Unterschriebene Update-Datei fuer die Handy-App
import base64, os, subprocess
k = Path('C:/AndroidTools/BabyTakt-Schluessel')
if (k / 'keystore.properties').exists():
    e = dict(z.split('=', 1) for z in (k / 'keystore.properties').read_text().splitlines() if '=' in z)
    roh = h.encode('utf-8')
    pem = subprocess.run(['openssl', 'pkcs12', '-in', str(k / e['storeFile']), '-nocerts', '-nodes', '-passin', 'env:JBP'],
                         env={**os.environ, 'JBP': e['storePassword']}, capture_output=True, check=True).stdout
    from tempfile import TemporaryDirectory
    with TemporaryDirectory() as d:
        (Path(d) / 'k').write_bytes(pem)
        sig = subprocess.run(['openssl', 'dgst', '-sha256', '-sign', str(Path(d) / 'k')], input=roh, capture_output=True, check=True).stdout
    (w.parent / 'justbaby.update').write_bytes(base64.b64encode(sig) + b'\n' + roh)
    print('justbaby.update unterschrieben')
