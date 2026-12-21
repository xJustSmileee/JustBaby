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
