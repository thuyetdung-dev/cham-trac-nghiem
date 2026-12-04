import pathlib
s=pathlib.Path('src')
t=(s/'index.tpl.html').read_text()
js='\n'.join((s/f).read_text() for f in ['layout.js','hwnet.js','omr.js','app.js'])
assert '</script' not in js
t=t.replace('/*CSS*/',(s/'style.css').read_text()).replace('/*JS*/',js)
out=pathlib.Path('.')
(out/'index.html').write_text(t)
print(len(t))
