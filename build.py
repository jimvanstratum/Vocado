#!/usr/bin/env python3
"""
Build script — Vocado
====================================
Genereert één zelfstandig HTML-bestand met alle data en code ingebakken.
Geen server nodig. Deelbaar via AirDrop, WhatsApp, iMessage, e-mail.

Gebruik:
    python3 build.py

Uitvoer:
    vocado.html  (~100 KB, werkt offline)
"""

import json
import re
import os
import struct
import sys
import zlib
from datetime import datetime

BASE = os.path.dirname(os.path.abspath(__file__))
WWW  = os.path.join(BASE, 'www')
OUT  = os.path.join(BASE, 'vocado.html')


# ── Helpers ────────────────────────────────────────────────────────────────────

def read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()

def load_json(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


# ── 0. Iconen controleren ──────────────────────────────────────────────────────
# De PNG-iconen (icon-192.png, icon-512.png) zijn vooraf gegenereerd via de
# SVG-canvas pipeline en staan al in www/. Dit script overschrijft ze NIET.

print('🖼️   Iconen controleren...')
for name in ['icon-192.png', 'icon-512.png']:
    path = os.path.join(WWW, name)
    if os.path.exists(path):
        size_bytes = os.path.getsize(path)
        print(f'    ✓ {name} aanwezig ({size_bytes // 1024} KB)')
    else:
        print(f'    ⚠️  {name} ontbreekt — genereer via www/index.html canvas export')


# ── 1. Data inladen ────────────────────────────────────────────────────────────

print('📂  Data laden...')
# v1.48: data per taal (www/data/<code>/), changelog is gedeeld
LANG_CODES = ['it', 'es', 'en']
data_by_lang = {}
for _code in LANG_CODES:
    _d = os.path.join(WWW, 'data', _code)
    data_by_lang[_code] = {
        'vocab':      load_json(os.path.join(_d, 'vocabulary.json')),
        'curriculum': load_json(os.path.join(_d, 'curriculum.json')),
        'readings':   load_json(os.path.join(_d, 'readings.json')),
    }
    print(f"    → {_code}: {len(data_by_lang[_code]['vocab'])} woorden, {len(data_by_lang[_code]['curriculum'])} lessen, {len(data_by_lang[_code]['readings'])} leesteksten")
changelog  = load_json(os.path.join(WWW, 'data', 'changelog.json'))
vocab, curriculum = data_by_lang['it']['vocab'], data_by_lang['it']['curriculum']   # voor de checks hieronder
data_js      = json.dumps(data_by_lang, ensure_ascii=False, separators=(',', ':'))
changelog_js = json.dumps(changelog,    ensure_ascii=False, separators=(',', ':'))

# Uniciteitscheck (v1.44): geen dubbele Italiaanse woorden of IDs, geen les die naar een onbekend ID verwijst
from collections import Counter
for _code, _d in data_by_lang.items():
    _v, _c = _d['vocab'], _d['curriculum']
    _dup_it = [k for k, n in Counter(w['it'].lower() for w in _v).items() if n > 1]
    _dup_id = [k for k, n in Counter(w['id'] for w in _v).items() if n > 1]
    _ids = {w['id'] for w in _v}
    _bad_les = [l['id'] for l in _c if any(wid not in _ids for wid in l['words'])]
    if _dup_it or _dup_id or _bad_les:
        sys.exit(f'❌  Datafout ({_code}) — dubbele it: {_dup_it[:5]} | dubbele id: {_dup_id[:5]} | lessen met onbekend id: {_bad_les[:5]}')
print('    ✓ geen dubbele woorden of IDs (alle talen)')

# Changelog-check (v1.47): nieuwste changelog-versie moet gelijk zijn aan de versiestring in index.html
_m = re.search(r'Vocado · v(\d+\.\d+)', read(os.path.join(WWW, 'index.html')))
_ui_version = _m.group(1) if _m else None
if not changelog or changelog[0].get('version') != _ui_version:
    sys.exit(f"❌  changelog.json bovenaan v{changelog[0].get('version') if changelog else '?'}, index.html zegt v{_ui_version} — voeg een changelog-entry toe")
print(f'    ✓ changelog bijgewerkt voor v{_ui_version}')


# Structuurcheck (v1.73): index.html moet kloppend genest zijn. Eén losse </div> in het instellingenscherm sloot
# in v1.70 de hele app-container te vroeg: de menubalk viel eruit en stond bovenaan het scherm. Geen enkele
# JavaScript-test merkt dat, dus de build controleert het.
from html.parser import HTMLParser
class _Structure(HTMLParser):
    VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
    SVG_LEAF = {'path', 'circle', 'ellipse', 'rect', 'line', 'polygon', 'polyline', 'stop', 'use'}
    def __init__(self):
        super().__init__(); self.stack = []; self.errors = []; self.parents = {}
    def handle_starttag(self, tag, attrs):
        if tag in self.VOID or tag in self.SVG_LEAF: return
        d = dict(attrs)
        self.stack.append((tag, d.get('id', ''), self.getpos()[0]))
        chain = [i for _, i, _ in self.stack[:-1] if i]
        if d.get('id'): self.parents[d['id']] = chain
        if tag == 'nav': self.parents['nav'] = chain
    def handle_endtag(self, tag):
        if tag in self.VOID or tag in self.SVG_LEAF: return
        if not self.stack:
            self.errors.append(f'regel {self.getpos()[0]}: </{tag}> zonder open element'); return
        open_tag, open_id, line = self.stack.pop()
        if open_tag != tag:
            self.errors.append(f'regel {self.getpos()[0]}: </{tag}> sluit <{open_tag}{"#" + open_id if open_id else ""}> van regel {line}')
_st = _Structure(); _st.feed(read(os.path.join(WWW, 'index.html'))); _st.close()
if _st.stack:
    _st.errors.append('niet gesloten: ' + ', '.join(f'<{t}> regel {l}' for t, _, l in _st.stack[:5]))
# De menubalk en alle schermen horen binnen #app (flex-kolom); de schermen binnen #screens
for _id, _need in [('nav', 'app')] + [(k, 'screens') for k in _st.parents if k.startswith('screen-')]:
    if _need not in _st.parents.get(_id, []):
        _st.errors.append(f'{_id} staat niet binnen #{_need}')
if _st.errors:
    sys.exit('❌  index.html is niet kloppend genest:\n    ' + '\n    '.join(_st.errors[:8]))
print(f'    ✓ index.html kloppend genest ({len(_st.parents)} elementen met id, menubalk binnen #app)')


# ── 2. JS modules bundelen ─────────────────────────────────────────────────────

print('📦  JavaScript bundelen...')

# Volgorde is belangrijk: afhankelijkheden eerst
MODULE_ORDER = ['lang.js', 'idmap.js', 'srs.js', 'progress.js', 'settings.js', 'audio.js', 'fx.js', 'speech.js', 'mascot.js', 'conjugation_es.js', 'conjugation_en.js', 'exercises.js', 'app.js']
parts = []

for fname in MODULE_ORDER:
    path = os.path.join(WWW, 'js', fname)
    if not os.path.exists(path):
        print(f'⚠️   {fname} niet gevonden, overgeslagen')
        continue

    code = read(path)

    # Verwijder import-regels (import ... from '...')
    code = re.sub(r'^import\s[^\n]*\n?', '', code, flags=re.MULTILINE)

    # Verwijder 'export' voor functie/const/class declaraties
    code = re.sub(
        r'\bexport\s+((?:async\s+)?(?:function|const|let|var|class)\b)',
        r'\1',
        code
    )

    # Verwijder losse export { ... } blokken
    code = re.sub(r'^export\s*\{[^}]*\}\s*;?\s*\n?', '', code, flags=re.MULTILINE)

    parts.append(f'\n// ════════════ {fname} ════════════\n{code.strip()}')
    print(f'    ✓ {fname}')

bundle = '\n'.join(parts)

# v1.64: alle modules delen in de bundel één scope — dubbele namen op het hoogste niveau geven daar een
# SyntaxError en dus een wit scherm. Controleer dat hier, in plaats van het pas in de browser te merken.
_decl = re.findall(r'^(?:async\s+)?(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)', bundle, flags=re.MULTILINE)
_dup_names = sorted(n for n, c in Counter(_decl).items() if c > 1)
if _dup_names:
    sys.exit(f'❌  Dubbele namen in de bundel (hernoem of pak in een afgesloten blok): {_dup_names[:12]}')
print(f'    ✓ geen botsende namen ({len(_decl)} declaraties)')


# ── 3. loadData() vervangen door inline data ───────────────────────────────────

print('💉  Data inlinen...')

inline_load = (
    f'const DATA_BY_LANG = {data_js};\n'
    f'const CHANGELOG_DATA = {changelog_js};\n'
    'async function loadData() {\n'
    '  const _d = DATA_BY_LANG[getLang().code] || DATA_BY_LANG.it;\n'
    '  VOCAB = _d.vocab; CURRICULUM = _d.curriculum; READINGS = _d.readings; CHANGELOG = CHANGELOG_DATA;\n'
    '}'
)

# Vervang de hele loadData functie: van de kop tot de eerste regel die alleen uit '}' bestaat.
# (v1.64: de oude regex stopte bij de eerste '}' en brak sinds v1.48 op de `${code}` in de fetch-paden,
#  waardoor er een stuk van de functie achterbleef en vocado.html een SyntaxError gaf.)
bundle, n = re.subn(
    r'async function loadData\(\)\s*\{.*?\n\}',
    lambda _: inline_load,
    bundle,
    count=1,
    flags=re.DOTALL
)

if n == 0:
    print('⚠️   loadData() niet gevonden — controleer app.js')
else:
    print(f'    → loadData() vervangen door {(len(data_js)+len(changelog_js))//1024} KB inline data')


# ── 4. HTML laden en aanpassen ─────────────────────────────────────────────────

# v1.64: syntaxcontrole van de bundel met node (als die er is). De losse modules op GitHub Pages kunnen prima
# werken terwijl de bundel stuk is — zo was vocado.html van v1.48 t/m v1.63 ongemerkt onbruikbaar.
import shutil, subprocess, tempfile
if shutil.which('node'):
    with tempfile.NamedTemporaryFile('w', suffix='.mjs', delete=False, encoding='utf-8') as _tf:
        _tf.write(bundle)
    _res = subprocess.run(['node', '--check', _tf.name], capture_output=True, text=True)
    os.unlink(_tf.name)
    if _res.returncode != 0:
        sys.exit('❌  De bundel bevat een syntaxfout:\n' + _res.stderr[-600:])
    print('    ✓ bundel is geldig JavaScript (node --check)')
else:
    print('    ⚠️  node niet gevonden — syntaxcontrole van de bundel overgeslagen')

print('🏗️   HTML samenstellen...')

html = read(os.path.join(WWW, 'index.html'))

# Manifest-link verwijderen (vereist HTTP/HTTPS server, niet nodig voor standalone)
html = re.sub(r'\s*<link rel="manifest"[^>]*>', '', html)

# Bouw de nieuwe inline script-tag
# Voeg laadscherm-verberger toe (service worker wordt overgeslagen)
new_script = (
    '<script type="module">\n'
    + bundle
    + '\n\n'
    + '// Laadscherm verbergen na initialisatie\n'
    + "window.addEventListener('load', () => {\n"
    + "  setTimeout(() => document.getElementById('loading').classList.add('hidden'), 600);\n"
    + '});\n'
    + '</script>'
)

# Vervang de originele module script-tag
# Gebruik lambda om te voorkomen dat \u / \n in de JS als regex-escape worden behandeld
html, replaced = re.subn(
    r'<script type="module">.*?</script>',
    lambda _: new_script,
    html,
    flags=re.DOTALL
)

if replaced == 0:
    print('⚠️   Script-tag niet gevonden in index.html')
    sys.exit(1)


# ── 5. Meta-info toevoegen ─────────────────────────────────────────────────────

build_date = datetime.now().strftime('%Y-%m-%d %H:%M')
meta_comment = f'<!-- Vocado — standalone build {build_date} -->\n'
html = meta_comment + html


# ── 5b. Service worker cache-versie bumpen ─────────────────────────────────────
# De browser vergelijkt sw.js byte-voor-byte. Als CACHE_NAME nooit verandert,
# detecteert de browser geen nieuwe versie en blijft de oude cache actief.
# Door de datum in CACHE_NAME op te nemen verandert sw.js bij elke dagelijkse
# build, waardoor de PWA op het startscherm automatisch updatet na een git push.

sw_path = os.path.join(WWW, 'sw.js')
sw_old  = read(sw_path)
cache_version = datetime.now().strftime('%Y%m%d-%H%M')
new_cache_name = f'vocado-{cache_version}'
sw_new, sw_n = re.subn(r"const CACHE_NAME = '[^']*'",
                        f"const CACHE_NAME = '{new_cache_name}'",
                        sw_old)
if sw_n and sw_new != sw_old:
    with open(sw_path, 'w', encoding='utf-8') as f:
        f.write(sw_new)
    print(f'🔄  Service worker: CACHE_NAME → {new_cache_name}')


# ── 6. Uitvoerbestand schrijven ────────────────────────────────────────────────

with open(OUT, 'w', encoding='utf-8') as f:
    f.write(html)

size_kb = os.path.getsize(OUT) / 1024

print()
print(f'✅  Klaar! → vocado.html')
print(f'📏  Bestandsgrootte: {size_kb:.0f} KB')
print()
print('📤  Distributiemethoden:')
print('    • AirDrop     → stuur naar iPhone, open in Safari')
print('    • iMessage    → stuur als bijlage, tik om te openen')
print('    • WhatsApp    → stuur als bestand (<16 MB)')
print('    • E-mail      → bijlage, download & open in Safari')
print('    • iCloud Drive → sla op, open altijd & overal')
print()
print('💡  Op iPhone: open in Safari → werkt direct als app in browser')
