"""Crea web/prova.html: la stessa pagina in un solo file, da provare accanto a quella ufficiale senza toccarla."""
import pathlib, re
W = pathlib.Path(__file__).resolve().parent.parent / 'web'
h = (W / 'index.html').read_text(encoding='utf-8')
for n in ('voice', 'orecchio', 'engine'):
    js = (W / (n + '.js')).read_text(encoding='utf-8')
    assert '</script' not in js
    h, k = re.subn(r'<script src="%s\.js\?v=\d+"></script>' % n, lambda m: '<script>\n' + js + '\n</script>', h)
    assert k == 1
# l'icona sulla Home deve aprire QUESTA pagina, non quella ufficiale
h, k = re.subn(r'<link rel="manifest"[^>]*>\n', '', h); assert k == 1
h = h.replace('<title>Pixie Wisp</title>', '<title>Piwo PROVA</title>').replace('content="Pixie Wisp"', 'content="Piwo PROVA"')
h, k = re.subn(r'(versione [^<]+)</span>', r'\1 · PROVA</span>', h); assert k == 1
(W / 'prova.html').write_text(h, encoding='utf-8')
print('web/prova.html', len(h))
