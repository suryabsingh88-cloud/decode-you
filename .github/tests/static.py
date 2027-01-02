#!/usr/bin/env python3
"""Checks that need no network. Run from the repo root: python3 .github/tests/static.py"""
import pathlib, re, shutil, subprocess, sys, tempfile, urllib.parse
ROOT = pathlib.Path('.').resolve()
bad = []

def files(ext):
    return [p for p in ROOT.rglob('*' + ext) if '.git' not in p.parts and '.github' not in p.parts]

# 1. Every script parses (files and inline <script> blocks).
def parses(code, where, module=False):
    with tempfile.NamedTemporaryFile('w', suffix='.mjs' if module else '.js') as f:
        f.write(code); f.flush()
        r = subprocess.run(['node', '--check', f.name], capture_output=True, text=True)
        if r.returncode:
            bad.append(f'script error in {where}: ' + ' '.join(r.stderr.split('\n')[1:5])[:200])

for p in files('.js'):
    s = p.read_text(errors='replace')
    parses(s, p.relative_to(ROOT), bool(re.search(r'^(import|export)\s', s, re.M)))
for p in files('.html'):
    for attrs, code in re.findall(r'<script\b([^>]*)>(.*?)</script>', p.read_text(errors='replace'), re.S):
        if 'src=' in attrs or not code.strip() or re.search(r'type=.(?!module|text/javascript)', attrs):
            continue
        parses(code, p.relative_to(ROOT), 'module' in attrs)

# 2. Every file a page points to is there.
for p in files('.html'):
    html = re.sub(r'<script\b[^>]*>.*?</script>', lambda m: m.group(0).split('>')[0] + '></script>', p.read_text(errors='replace'), flags=re.S)
    for url in re.findall(r'<(?:script|img|link|a|source|video|audio|iframe)\b[^>]*?\s(?:src|href|poster)="([^"]+)"', html):
        if re.match(r'[a-z]+:|//|#|\{|\$', url, re.I):
            continue
        path = urllib.parse.unquote(url.split('#')[0].split('?')[0])
        if not path:
            continue
        t = (ROOT / path.lstrip('/')) if path.startswith('/') else (p.parent / path)
        if not (t.exists() or t.with_name(t.name + '.html').exists()):
            bad.append(f'{p.relative_to(ROOT)} points to a missing file: {url}')

# 3. app/ is exactly what make-app.py builds from app-test/.
with tempfile.TemporaryDirectory() as d:
    for n in ('app', 'app-test'):
        shutil.copytree(ROOT / n, pathlib.Path(d) / n)
    r = subprocess.run([sys.executable, str(ROOT / '.github/tests/make-app.py')], cwd=d, capture_output=True, text=True)
    if r.returncode:
        bad.append('make-app.py failed: ' + r.stderr[-300:])
    elif subprocess.run(['diff', '-rq', str(ROOT / 'app'), d + '/app'], capture_output=True).returncode:
        bad.append('app/ is out of step with app-test/: run python3 .github/tests/make-app.py and commit app/')

print('\n'.join(bad) or 'static checks passed')
sys.exit(1 if bad else 0)
