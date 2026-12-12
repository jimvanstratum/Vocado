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
         'plaat', 'rood', 'schaal', 'stuk', 'trap', 'veer', 'wortel', 'zaak', 'rijk', 'fijn', 'hard', 'recht', 'scherp', 'gek', 'goed', 'motor',
         # v1.77: 'meer' (water) kreeg het plusteken van 'meer' (hoeveelheid)
         'meer', 'gelijk', 'opnemen', 'stof', 'anders', 'onderzoek', 'doel', 'prijs', 'stemmen', 'delen', 'jeugd', 'herstellen',
         'ontvangen', 'opmerken', 'gebaar', 'verdienen', 'teruggeven', 'vertrek', 'land', 'smaak', 'informeel'}
# Woordsoorten zijn geen context: twee werkwoorden met dezelfde vertaling hoeven niet hetzelfde te betekenen
POS = {'verbo', 'sostantivo', 'aggettivo', 'avverbio', 'espressione', 'congiunzione', 'pronome'}

# Handmatige correcties na het nalopen van alle plaatjes (v1.77). None = geen plaatje.
# Engels: plaatjes die niets met het woord te maken hebben of iets anders suggereren.
EN_FIX = {'lake': '🏞️', 'now and then': None, 'ever since': None, 'supposing': None, 'or else': None, 'on condition that': None,
          'to react': None, 'to survive': None, 'exhibition': '🖼️', 'club': None, 'to save': None, 'savings': None, 'to break': None,
          'dream job': None, 'to look after': None, 'supposed to': None, 'in the event of': None, 'might as well': None,
          'understatement': None, 'stairs': None, 'waterfall': None, 'in case': None, 'to jump the queue': None, 'portion': None, 'gesture': None, 'in your shoes': None}
# Italiaans en Spaans: na het overnemen. Het pond-teken wordt overal een euro-teken.
LANG_FIX = {
    'it': {'il lago': '🏞️', 'ragione': None, 'rimediare': None, 'la ricerca': None, 'ricevere': '📬', 'ricoverare': None,
           'la sostanza': None, 'la calligrafia': None, 'rendere': None, 'sostenere': None, 'il cappello': '👒', 'registrare': '🎥',
           'riparare': '🔧', "l'onda": '🌊', 'la gomma': '🛞', 'il pneumatico': '🛞', 'votare': '🗳️'},
    'es': {'el lago': '🏞️', 'retirar': '🏧', 'recibir': '📬', 'señalar': None, 'sostener': None, 'la juventud': None,
           'culminar': None, 'la noche': '🌃', 'grabar': '🎥', 'la tarjeta': '💳', 'dividir': '➗'},
}

def keys(nl):
    nl = re.sub(r'\([^)]*\)', '', nl.lower())
    out = set()
    for part in re.split(r'\s*/\s*|,\s*', nl):
        part = re.sub(r"^(de|het|een|'t)\s+", '', part.strip()).strip(' !?.')
        if part: out.add(part)
    return out

en_path = ROOT / 'en' / 'vocabulary.json'
en = json.load(open(en_path, encoding='utf-8'))
seen = set()
for w in en:
    if w['it'] in EN_FIX:
        seen.add(w['it'])
        if EN_FIX[w['it']]: w['emoji'] = EN_FIX[w['it']]
        else: w.pop('emoji', None)
missing = set(EN_FIX) - seen
if missing: sys.exit(f"EN_FIX noemt woorden die niet bestaan: {sorted(missing)}")
if not DRY:
    json.dump(en, open(en_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2); open(en_path, 'a').write('\n')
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
        cands = [s for k in sorted(ks) for s in by_key.get(k, [])]   # gesorteerd: elke run hetzelfde resultaat
        if not cands: continue
        exact = [s for s in cands if keys(s['nl']) == ks]
        if ks & AMBIG:
            # dubbelzinnig Nederlands woord ('meer', 'opnemen'): alleen bij hetzelfde thema, een woordsoort telt niet
            ctx = [s for s in cands if s['cat'] == w.get('cat') and s['cat'] not in POS]
        else:
            near = lambda s: s['lesson'] == w['lesson'] or s['cat'] == w.get('cat')
            ctx = [s for s in exact if near(s)] or [s for s in cands if near(s)]
        pick = None
        if ctx:
            pick = ctx[0]; n_ctx += 1
        else:
            # een toelichting tussen haakjes ('koken (water)', 'dokter (vrouw)') wijst op een specifieke betekenis: overslaan
            if exact and len({s['emoji'] for s in exact}) == 1 and not (ks & AMBIG) and len(ks) == 1 and '(' not in w['nl']:
                pick = exact[0]; n_exact += 1
                sample.append(f"{w['it']} = {w['nl']} {pick['emoji']}")
        if pick: w['emoji'] = pick['emoji']
    fix = LANG_FIX[code]; seen = set()
    for w in vocab:
        if w['it'] in fix:
            seen.add(w['it'])
            if fix[w['it']]: w['emoji'] = fix[w['it']]
            else: w.pop('emoji', None)
        if w.get('emoji') == '💷': w['emoji'] = '💶'
    if set(fix) - seen: sys.exit(f"LANG_FIX[{code}] noemt woorden die niet bestaan: {sorted(set(fix) - seen)}")
    total_after = sum(1 for w in vocab if w.get('emoji'))
    total = n_ctx + n_exact
    print(f"{code}: {total_after} na correcties; {total} van {len(vocab)} woorden krijgen een plaatje ({n_ctx} via les/categorie, {n_exact} via exacte vertaling)")
    if '--list' in sys.argv: print('   ' + ' | '.join(sample))
    if not DRY:
        json.dump(vocab, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2); open(path, 'a').write('\n')
