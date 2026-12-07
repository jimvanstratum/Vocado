#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
en_common.py — gedeelde controle- en schrijflogica voor de Engelse lesblokken ná A1 (v1.65).

Elk blok heeft een eigen script (generate_en_a2.py, generate_en_b1_1.py, …) met alleen de lesdata en één
aanroep van run_block(). Daardoor gelden overal dezelfde regels en blijven de woord-ID's stabiel:

  ID = g + (482 + (les − 61) × 8 + positie)      → les 61 = g483…g490, les 62 = g491…, enz.

De ID hangt dus alleen af van les en positie, niet van de volgorde waarin de scripts draaien. Dat is nodig
omdat de voortgang van gebruikers (herhaalschema) aan de ID hangt: verander nooit de volgorde van woorden
in een les die al live staat, en vervang een woord alleen op dezelfde plek.

Gebruik in een blokscript:
    from en_common import L, run_block
    LESSONS = [ L(61, '⏳', 'Titel', 'Beschrijving', 'Grammatica-titel', 'Grammatica-uitleg', [ (en, nl, ph, ex, exNl, cat, emoji) × 8 ]), … ]
    run_block(LESSONS, first=61, last=120, level='A2', naam='Engels A2')

    python3 scripts/generate_en_a2.py --check     # alleen controleren, niets schrijven
    python3 scripts/generate_en_a2.py             # controleren en wegschrijven (vervangt alleen het eigen lesbereik)
"""
import json
import sys
from collections import Counter
from pathlib import Path

OUT = Path(__file__).parent.parent / 'www' / 'data' / 'en'
RAND = '.,!?;:\'"'
LENGTE = {'A1': (35, 80), 'A2': (80, 140), 'B1': (110, 200)}


def L(id, emoji, title, desc, gt, gb, words):
    return dict(id=id, emoji=emoji, title=title, description=desc, grammar=dict(title=gt, body=gb), words=words)


def tokens(tekst):
    """Splits op spaties, haalt leestekens aan de randen weg, kleine letters."""
    return [t for t in (w.strip(RAND).lower() for w in tekst.split()) if t]


def stam(en):
    """Tokens van het woord; bij een werkwoord ('to eat') zonder 'to'."""
    t = tokens(en)
    return t[1:] if len(t) > 1 and t[0] == 'to' else t


def bevat(zin, reeks):
    """True als de tokenreeks aaneengesloten in de zin voorkomt."""
    z = tokens(zin)
    return any(z[i:i + len(reeks)] == reeks for i in range(len(z) - len(reeks) + 1))


def woord_id(les, positie):
    """Stabiele ID voor het woord op `positie` (0–7) in `les` (≥ 61)."""
    return f'g{482 + (les - 61) * 8 + positie + 1:03d}'


def run_block(LESSONS, first, last, level, naam, ex_vrij=(), homoniem=()):
    """Controleer een blok en schrijf het weg (tenzij --check). Stopt met exit 1 en een lijst bij fouten."""
    check_only = '--check' in sys.argv
    ex_vrij, homoniem = set(ex_vrij), set(homoniem)
    fouten = []
    if [l['id'] for l in LESSONS] != list(range(first, last + 1)):
        fouten.append(f'les-IDs zijn niet {first} t/m {last}')

    vocab = json.load(open(OUT / 'vocabulary.json', encoding='utf-8'))
    curriculum = json.load(open(OUT / 'curriculum.json', encoding='utf-8'))
    ander = [w for w in vocab if not first <= w['lesson'] <= last]          # alles buiten dit blok
    best_it = {w['it'].lower(): w for w in ander}
    best_stam = {' '.join(stam(w['it'])): w for w in ander}
    best_zin = {w['ex'] for w in ander}

    gezien, stammen, zinnen = Counter(), {}, Counter()
    nieuw_vocab, nieuw_curr = [], []
    for l in LESSONS:
        if len(l['words']) != 8:
            fouten.append(f"les {l['id']}: {len(l['words'])} woorden (verwacht 8)")
        ids = []
        for pos, w in enumerate(l['words']):
            if len(w) != 7:
                fouten.append(f"les {l['id']}: tupel met {len(w)} velden (verwacht 7): {w[:1]}")
                continue
            en, nl, ph, ex, exNl, cat, emoji = w
            for veld, waarde in (('en', en), ('nl', nl), ('ph', ph), ('ex', ex), ('exNl', exNl), ('cat', cat)):
                if not waarde.strip():
                    fouten.append(f"les {l['id']} '{en}': veld {veld} is leeg")
            gezien[en.lower()] += 1
            zinnen[ex] += 1
            s = ' '.join(stam(en))
            if en.lower() in best_it:
                b = best_it[en.lower()]
                fouten.append(f"les {l['id']} '{en}': bestaat al in les {b['lesson']} ({b['level']})")
            elif s in best_stam and s not in homoniem:
                b = best_stam[s]
                fouten.append(f"les {l['id']} '{en}': zelfde stam als '{b['it']}' in les {b['lesson']} ({b['level']})")
            if s in stammen and s not in homoniem:
                fouten.append(f"les {l['id']} '{en}': zelfde stam als '{stammen[s]}' in dit blok")
            stammen.setdefault(s, en)
            if ex in best_zin:
                fouten.append(f"les {l['id']} '{en}': voorbeeldzin bestaat al in een andere les: {ex}")
            if en not in ex_vrij and not bevat(ex, stam(en)):
                fouten.append(f"les {l['id']} '{en}': voorbeeldzin bevat het woord niet letterlijk: {ex}")
            if len(ex.split()) > 12:
                fouten.append(f"les {l['id']} '{en}': voorbeeldzin langer dan 12 woorden: {ex}")
            rec = {'id': woord_id(l['id'], pos), 'it': en, 'nl': nl, 'ph': ph, 'ex': ex, 'exNl': exNl,
                   'lesson': l['id'], 'level': level, 'cat': cat}
            if emoji:
                rec['emoji'] = emoji
            nieuw_vocab.append(rec)
            ids.append(rec['id'])
        nieuw_curr.append({'id': l['id'], 'title': l['title'], 'emoji': l['emoji'], 'level': level,
                           'description': l['description'], 'grammar': l['grammar'], 'words': ids})

    for k, c in gezien.items():
        if c > 1:
            fouten.append(f"dubbel woord in dit blok: '{k}' komt {c}× voor")
    for k, c in zinnen.items():
        if c > 1:
            fouten.append(f'dubbele voorbeeldzin in dit blok ({c}×): {k}')

    if fouten:
        print(f'{len(fouten)} fout(en) in {naam}:', file=sys.stderr)
        for f in fouten:
            print('  - ' + f, file=sys.stderr)
        sys.exit(1)

    met_emoji = sum(1 for w in nieuw_vocab if 'emoji' in w)
    if check_only:
        print(f'{naam}: {len(nieuw_curr)} lessen, {len(nieuw_vocab)} woorden ({met_emoji} met emoji) — controle geslaagd, niets geschreven')
        return
    vocab = sorted(ander + nieuw_vocab, key=lambda w: int(w['id'][1:]))
    curriculum = sorted([l for l in curriculum if not first <= l['id'] <= last] + nieuw_curr, key=lambda l: l['id'])
    json.dump(vocab, open(OUT / 'vocabulary.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2); open(OUT / 'vocabulary.json', 'a').write('\n')
    json.dump(curriculum, open(OUT / 'curriculum.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2); open(OUT / 'curriculum.json', 'a').write('\n')
    print(f'{naam}: {len(nieuw_curr)} lessen, {len(nieuw_vocab)} woorden ({met_emoji} met emoji) → totaal {len(curriculum)} lessen, {len(vocab)} woorden')


def R(milestone, level, title, text, *qs):
    """Eén leestekst: R(70, 'A2', 'Titel', '''tekst''', (vraag, [4 opties], index_juist), × 3)."""
    return {'id': f'r{milestone}', 'milestone': milestone, 'level': level, 'title': title, 'text': text.strip(),
            'questions': [{'q': q, 'options': list(opts), 'answer': ans} for q, opts, ans in qs]}


def check_readings(part, level, milestones):
    """Controleer een lijst leesteksten (lengte per niveau, 3 vragen, 4 opties, geldige index, juiste toetslessen)."""
    lo, hi = LENGTE[level]
    assert [r['milestone'] for r in part] == list(milestones), ([r['milestone'] for r in part], list(milestones))
    for r in part:
        n = len(r['text'].split())
        assert r['level'] == level, (r['id'], r['level'])
        assert lo <= n <= hi, f"{r['id']}: {n} woorden (moet {lo}–{hi} zijn)"
        assert len(r['questions']) == 3, (r['id'], len(r['questions']))
        assert all(len(q['options']) == 4 and 0 <= q['answer'] < 4 for q in r['questions']), r['id']
    assert len({q['answer'] for r in part for q in r['questions']}) >= 3, 'varieer de positie van het juiste antwoord'
    return part
