"""Macht aus den Bildern in projekt/bilder die Datei bilder.js fuer die App."""
import base64
from pathlib import Path
w = Path(__file__).resolve().parent
z = ["'use strict';", '// Erzeugt von bilder_bauen.py. Die Motive wurden mit ChatGPT erstellt.', 'const BILDER = {']
for n in ('mond', 'teddy', 'stern', 'baby', 'regen', 'safari', 'meer', 'hase'):
    z.append(f"  {n}:'data:image/webp;base64,{base64.b64encode((w / 'bilder' / (n + '.webp')).read_bytes()).decode()}',")
z[-1] = z[-1].rstrip(',')
z += ['};', '// Kompletter Look je Design', 'const LOOK = {']
b64 = lambda f: base64.b64encode(f.read_bytes()).decode()
for d in sorted(x for x in (w / 'bilder').iterdir() if x.is_dir()):
    z.append(f"  {d.name}:{{" + ', '.join(f"{f.stem}:'{b64(f)}'" for f in sorted(d.glob('*.webp'))) + '},')
z[-1] = z[-1].rstrip(',')
(w / 'app/src/main/assets/bilder.js').write_text('\n'.join(z + ['};', '']), 'utf-8', newline='\n')
