"""Builds sF1.html: the whole game in one file, playable with a double click.

The sources are index.html + css/ + src/ (edit those, not sF1.html).
    python tools/build.py
Uses only the Python standard library.
"""
import base64
import hashlib
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'sF1.html'


def build():
    html = (ROOT / 'index.html').read_text(encoding='utf-8')

    def css(m):
        return '<style>\n' + (ROOT / m.group(1)).read_text(encoding='utf-8') + '</style>'
    html = re.sub(r'<link rel="stylesheet" href="(css/[^"]+)">', css, html)

    def scripts(m):
        names = re.findall(r'<script src="(src/[^"]+)"></script>', m.group(0))
        code = []
        for n in names:
            code.append('// ---------- ' + n + ' ----------\n' + (ROOT / n).read_text(encoding='utf-8'))
        return '<script>\n' + '\n'.join(code).replace('</script', '<\\/script') + '</script>'
    html = re.sub(r'<!-- BUILD:SCRIPTS -->.*?<!-- /BUILD:SCRIPTS -->', scripts, html, flags=re.S)
    # the single file cannot be installed as an app: drop the PWA bits
    html = re.sub(r'\s*<!-- PWA -->.*?<!-- /PWA -->', '', html, flags=re.S)
    # the tab icon travels inside the file
    ico = base64.b64encode((ROOT / 'icons' / 'icon-192.png').read_bytes()).decode()
    html = html.replace('</title>', '</title>\n<link rel="icon" href="data:image/png;base64,' + ico + '">', 1)
    html = html.replace('<!doctype html>', '<!doctype html>\n<!-- FILE GENERATO da tools/build.py: modificare index.html, css/ e src/ -->', 1)
    OUT.write_text(html, encoding='utf-8')
    # new cache name for the installed app (PWA) whenever the game changes, so phones update
    h = hashlib.sha1()
    for f in sorted([ROOT / 'index.html', ROOT / 'manifest.webmanifest'] + list((ROOT / 'src').glob('*.js')) + list((ROOT / 'css').glob('*.css')) + list((ROOT / 'icons').glob('*.png'))):
        h.update(f.read_bytes())
    sw = ROOT / 'sw.js'
    s = sw.read_text(encoding='utf-8')
    s2 = re.sub(r"const CACHE = 'superf1-[^']*';", "const CACHE = 'superf1-" + h.hexdigest()[:10] + "';", s)
    if s2 != s:
        sw.write_text(s2, encoding='utf-8')
    print('scritto', OUT, f'({len(html) // 1024} KB)')


if __name__ == '__main__':
    sys.exit(build())
