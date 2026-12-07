#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
add_emoji.py — neemt de plaatjes (veld `emoji`) van de Engelse woordenlijst over naar Italiaans en Spaans (v1.64).
De speelse modus toont `word.emoji` op de flashcard en bij de typ-oefening.

Een woord krijgt het plaatje van een Engels woord als de Nederlandse vertaling overeenkomt (lidwoord en
haakjes genegeerd, bij 'a / b' telt elk deel) én
  - het in dezelfde les staat of dezelfde categorie heeft (de A1-lessen spiegelen elkaar), of
  - de volledige vertaling exact gelijk is, geen toelichting tussen haakjes heeft en niet op de lijst met
    dubbelzinnige woorden staat.
Nederlandse woorden met twee betekenissen (bank, blad, …) slaan we over: liever geen plaatje dan een verkeerd.

Draai opnieuw na het regenereren van een woordenlijst: python3 scripts/add_emoji.py [--dry]
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).parent.parent / 'www' / 'data'
DRY = '--dry' in sys.argv
# Nederlandse woorden met meer dan één gangbare betekenis: nooit alleen op de vertaling koppelen
AMBIG = {'bank', 'blad', 'weer', 'arm', 'kop', 'pad', 'slot', 'vorst', 'bal', 'kaart', 'licht', 'haar', 'zijn', 'was', 'bij', 'noot',
         'pony', 'graag', 'even', 'net', 'kant', 'punt', 'toets', 'band', 'bloem', 'brand', 'das', 'golf', 'ijs', 'les', 'maat', 'pas',
         'plaat', 'rood', 'schaal', 'stuk', 'trap', 'veer', 'wortel', 'zaak', 'rijk', 'fijn', 'hard', 'recht', 'scherp', 'gek', 'goed', 'motor'}

def keys(nl):
    nl = re.sub(r'\([^)]*\)', '', nl.lower())
    out = set()
    for part in re.split(r'\s*/\s*|,\s*', nl):
        part = re.sub(r"^(de|het|een|'t)\s+", '', part.strip()).strip(' !?.')
        if part: out.add(part)
    return out

en = json.load(open(ROOT / 'en' / 'vocabulary.json', encoding='utf-8'))
src = [w for w in en if w.get('emoji')]
by_key = {}
for w in src:
    for k in keys(w['nl']):
        by_key.setdefault(k, []).append(w)

for code in ('it', 'es'):
    path = ROOT / code / 'vocabulary.json'
    vocab = json.load(open(path, encoding='utf-8'))
    n_ctx = n_exact = 0
    sample = []
    for w in vocab:
        w.pop('emoji', None)
        ks = keys(w['nl'])
        cands = [s for k in ks for s in by_key.get(k, [])]
        if not cands: continue
        ctx = [s for s in cands if s['lesson'] == w['lesson'] or s['cat'] == w.get('cat')]
        pick = None
        if ctx:
            pick = ctx[0]; n_ctx += 1
        else:
            exact = [s for s in cands if keys(s['nl']) == ks]
            # een toelichting tussen haakjes ('koken (water)', 'dokter (vrouw)') wijst op een specifieke betekenis: overslaan
            if exact and len({s['emoji'] for s in exact}) == 1 and not (ks & AMBIG) and len(ks) == 1 and '(' not in w['nl']:
                pick = exact[0]; n_exact += 1
                sample.append(f"{w['it']} = {w['nl']} {pick['emoji']}")
        if pick: w['emoji'] = pick['emoji']
    total = n_ctx + n_exact
    print(f"{code}: {total} van {len(vocab)} woorden krijgen een plaatje ({n_ctx} via les/categorie, {n_exact} via exacte vertaling)")
    if '--list' in sys.argv: print('   ' + ' | '.join(sample))
    if not DRY:
        json.dump(vocab, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2); open(path, 'a').write('\n')
