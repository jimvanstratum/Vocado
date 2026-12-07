#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
generate_audio.py — neemt de 'studiostemmen' op (v1.65): elk woord en elke voorbeeldzin als mp3, met een
neurale stem van Google Cloud Text-to-Speech, in een vrouwen- en een mannenstem.

De app (www/js/audio.js) speelt een fragment af als het bestaat en valt anders terug op de stem van het toestel.

  www/audio/<taal>/index.json            welke teksten een fragment hebben + welke stemmen er zijn
  www/audio/<taal>/<f|m>/<hash>.mp3      het fragment; <hash> = clip_hash(tekst), gelijk aan clipHash() in audio.js

Gebruik
  python3 scripts/generate_audio.py                       # alleen tellen en schatten, er wordt niets opgenomen
  export GOOGLE_TTS_KEY=...                               # API-sleutel van een Google Cloud-project met Text-to-Speech aan
  python3 scripts/generate_audio.py --voices              # toon welke stemmen gekozen worden (kost niets)
  python3 scripts/generate_audio.py --lang en --limit 20 --yes    # proef: 20 fragmenten Engels
  python3 scripts/generate_audio.py --yes                 # alles opnemen (slaat over wat er al is; hervatbaar)

De sleutel wordt alleen uit de omgevingsvariabele gelezen en nergens opgeslagen. Zet hem nooit in dit bestand.
Kosten: Google rekent per teken. Het script toont vooraf het aantal tekens; controleer dat tegen de gratis
maandbundel van het gekozen stemtype in je Google Cloud-console voordat je --yes geeft.
"""
import argparse, base64, json, os, sys, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).parent.parent / 'www'
LANGS = {'it': 'it-IT', 'es': 'es-ES', 'en': 'en-GB'}
API = 'https://texttospeech.googleapis.com/v1'
# Voorkeur stemtype, beste eerst. Pas aan met --tier als je een ander type wilt (let op de prijs per type).
TIERS = ['Neural2', 'Wavenet', 'Standard']
B36 = '0123456789abcdefghijklmnopqrstuvwxyz'


def clip_hash(s):
    """cyrb53 over UTF-16-eenheden, als base36 — exact gelijk aan clipHash() in www/js/audio.js."""
    h1, h2, M = 0xdeadbeef, 0x41c6ce57, 0xFFFFFFFF
    data = s.encode('utf-16-le')
    for i in range(0, len(data), 2):
        ch = data[i] | (data[i + 1] << 8)
        h1 = ((h1 ^ ch) * 2654435761) & M
        h2 = ((h2 ^ ch) * 1597334677) & M
    h1 = ((h1 ^ (h1 >> 16)) * 2246822507) & M; h1 ^= ((h2 ^ (h2 >> 13)) * 3266489909) & M
    h2 = ((h2 ^ (h2 >> 16)) * 2246822507) & M; h2 ^= ((h1 ^ (h1 >> 13)) * 3266489909) & M
    n = 4294967296 * (2097151 & h2) + h1
    out = ''
    while n:
        n, r = divmod(n, 36); out = B36[r] + out
    return out or '0'


def texts_for(code, words_only=False):
    """Alle uit te spreken teksten van een taal (woord + voorbeeldzin), ontdubbeld, in lesvolgorde."""
    vocab = json.load(open(ROOT / 'data' / code / 'vocabulary.json', encoding='utf-8'))
    seen, out = set(), []
    for w in vocab:
        for t in ([w['it']] if words_only else [w['it'], w.get('ex', '')]):
            t = (t or '').strip()
            if t and t not in seen:
                seen.add(t); out.append(t)
    hashes = {}
    for t in out:
        h = clip_hash(t)
        if h in hashes: sys.exit(f'Hash-botsing tussen "{t}" en "{hashes[h]}" — pas de hashfunctie aan in dit script én in audio.js')
        hashes[h] = t
    return out


def api(path, key, body=None):
    url = f'{API}/{path}{"&" if "?" in path else "?"}key={urllib.parse.quote(key)}'
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None,
                                 headers={'Content-Type': 'application/json'})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503) and attempt < 5:
                time.sleep(2 ** attempt); continue
            sys.exit(f'Google TTS gaf fout {e.code}: {e.read().decode(errors="replace")[:400]}')
        except urllib.error.URLError as e:
            if attempt < 5: time.sleep(2 ** attempt); continue
            sys.exit(f'Geen verbinding met Google TTS: {e}')


def pick_voice(key, locale, gender, tiers, forced=None):
    """Kies de stem voor een taal en geslacht: het beste beschikbare type uit `tiers`, eerste op naam."""
    if forced: return forced
    voices = api(f'voices?languageCode={locale}', key).get('voices', [])
    want = 'FEMALE' if gender == 'f' else 'MALE'
    for tier in tiers:
        names = sorted(v['name'] for v in voices if v.get('ssmlGender') == want and tier.lower() in v['name'].lower()
                       and locale in v.get('languageCodes', []))
        if names: return names[0]
    sys.exit(f'Geen {want}-stem gevonden voor {locale} in de types {tiers}')


def main():
    ap = argparse.ArgumentParser(description='Neem de studiostemmen van Vocado op met Google Cloud Text-to-Speech.')
    ap.add_argument('--lang', default='it,es,en', help='talen, komma-gescheiden (standaard: it,es,en)')
    ap.add_argument('--gender', default='f,m', help='stemmen: f, m of f,m (standaard: beide)')
    ap.add_argument('--tier', default=','.join(TIERS), help=f'voorkeur stemtypes, beste eerst (standaard: {",".join(TIERS)})')
    ap.add_argument('--voice', action='append', default=[], metavar='TAAL:G=NAAM', help='forceer een stem, bijv. it:f=it-IT-Neural2-A')
    ap.add_argument('--limit', type=int, default=0, help='hooguit zoveel fragmenten per taal en stem (voor een proef)')
    ap.add_argument('--words-only', action='store_true', help='alleen de woorden, niet de voorbeeldzinnen')
    ap.add_argument('--workers', type=int, default=4, help='aantal gelijktijdige verzoeken (standaard 4)')
    ap.add_argument('--voices', action='store_true', help='toon de gekozen stemmen en stop')
    ap.add_argument('--yes', action='store_true', help='echt opnemen (zonder deze vlag: alleen tellen)')
    a = ap.parse_args()

    codes = [c for c in a.lang.split(',') if c in LANGS]
    genders = [g for g in a.gender.split(',') if g in ('f', 'm')]
    tiers = [t for t in a.tier.split(',') if t]
    forced = dict(v.split('=', 1) for v in a.voice)
    key = os.environ.get('GOOGLE_TTS_KEY', '')

    plan, totaal_tekens, totaal_nieuw = {}, 0, 0
    for code in codes:
        texts = texts_for(code, a.words_only)
        if a.limit: texts = texts[:a.limit]
        for g in genders:
            d = ROOT / 'audio' / code / g
            todo = [t for t in texts if not (d / f'{clip_hash(t)}.mp3').exists()]
            plan[(code, g)] = (texts, todo)
            totaal_tekens += sum(len(t) for t in todo); totaal_nieuw += len(todo)
            print(f'{code} {g}: {len(texts)} teksten, {len(todo)} nog op te nemen ({sum(len(t) for t in todo)} tekens)')
    print(f'Totaal op te nemen: {totaal_nieuw} fragmenten, {totaal_tekens} tekens')

    if not key:
        print('\nGeen GOOGLE_TTS_KEY gezet: dit was alleen een telling. Zie de uitleg bovenaan dit bestand.')
        return
    voices = {(c, g): pick_voice(key, LANGS[c], g, tiers, forced.get(f'{c}:{g}')) for c in codes for g in genders}
    for (c, g), name in voices.items(): print(f'stem {c} {g}: {name}')
    if a.voices or not a.yes:
        if not a.yes: print('\nNiets opgenomen. Geef --yes om te starten.')
        return

    def synth(job):
        code, g, text = job
        out = ROOT / 'audio' / code / g / f'{clip_hash(text)}.mp3'
        res = api('text:synthesize', key, {'input': {'text': text}, 'voice': {'languageCode': LANGS[code], 'name': voices[(code, g)]},
                                           'audioConfig': {'audioEncoding': 'MP3', 'sampleRateHertz': 24000}})
        tmp = out.with_suffix('.part'); tmp.write_bytes(base64.b64decode(res['audioContent'])); tmp.rename(out)
        return 1

    for (code, g), (texts, todo) in plan.items():
        (ROOT / 'audio' / code / g).mkdir(parents=True, exist_ok=True)
        done = 0
        with ThreadPoolExecutor(max_workers=max(1, a.workers)) as pool:
            for _ in pool.map(synth, [(code, g, t) for t in todo]):
                done += 1
                if done % 200 == 0 or done == len(todo): print(f'  {code} {g}: {done}/{len(todo)}', flush=True)

    # index per taal: alle teksten waarvan minstens één stem een fragment heeft
    for code in codes:
        base = ROOT / 'audio' / code
        present = {g: {p.stem for p in (base / g).glob('*.mp3')} for g in ('f', 'm') if (base / g).is_dir()}
        present = {g: s for g, s in present.items() if s}
        if not present: continue
        old = json.load(open(base / 'index.json')) if (base / 'index.json').exists() else {}
        info = {g: {'name': voices.get((code, g)) or old.get('voices', {}).get(g, {}).get('name', ''), 'count': len(s)} for g, s in present.items()}
        hashes = sorted(set().union(*present.values()))
        json.dump({'v': 1, 'voices': info, 'hashes': hashes}, open(base / 'index.json', 'w'), separators=(',', ':'))
        size = sum(p.stat().st_size for g in present for p in (base / g).glob('*.mp3'))
        print(f'{code}: index.json met {len(hashes)} teksten, stemmen {info}, {size / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
