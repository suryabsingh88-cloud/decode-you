#!/usr/bin/env python3
"""Builds the final app folder (decode-you/app/) from app-test/. Run from the decode-you repo root, then commit app/.
Re-run after any app-test change. Only difference: no test wording."""
import pathlib, re, shutil
src, out = pathlib.Path('app-test'), pathlib.Path('app')
if out.exists(): shutil.rmtree(out)
shutil.copytree(src, out)
def sub(name, pattern, new):
    p = out / name
    s, n = re.subn(pattern, new, p.read_text(), count=1)
    assert n == 1, (name, pattern)
    p.write_text(s)
sub('index.html', r'<meta name="claude:search"[^>]*>\n', '')
sub('index.html', r'<p id="demo" hidden>[^<]*</p>', '<p id="demo" hidden></p>')
sub('config.js', r'^//[^\n]*', '// Stay Natural app. These values are public by design.')

# The posture checker is the owner's private test: it stays out of the final app.
for f in ('posture.html', 'posture.bin', 'posture-link.js'): (out / f).unlink(missing_ok=True)
sub('index.html', r'<a id="postureOpen"[^\n]*\n', '')
sub('index.html', r'<script src="posture-link.js"></script>\n', '')
