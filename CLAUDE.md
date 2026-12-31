# Vocado — projectdossier voor Claude

Dit bestand is de vaste context voor Claude Code. Lees dit altijd eerst voordat je een sprint begint.
Update dit bestand aan het einde van elke sprint.

---

## Wat is Vocado?

Vocado is een Nederlandse PWA (Progressive Web App) waarmee gebruikers Italiaans, Spaans (sinds v1.48) en Engels (sinds v1.64) leren via gestructureerde lessen, flashcards en oefeningen. Sinds v1.64 is er een speelse modus met de avocado als mascotte, zodat de app ook voor kinderen leuk is. De app is volledig offline bruikbaar via een Service Worker en werkt als geïnstalleerde app op iOS (Safari → "Zet op beginscherm").

De doelgroep is Nederlandssprekend. Alle UI-tekst is in het Nederlands.

---

## Technische architectuur

- **Geen framework** — vanilla JS + CSS, geen build-tooling buiten `build.py`
- **Bronbestanden**: `www/` (index.html, js/, data/)
- **Productie-build**: `vocado.html` — gegenereerd door `python3 build.py`, alles in één bestand
- **Service Worker**: `www/sw.js` — CACHE_NAME wordt automatisch bijgewerkt bij elke `build.py`-run
- **Hosting**: GitHub Pages onder `https://jimvanstratum.github.io/Vocado/`. De hoofdmap `jimvanstratum.github.io` is een apart repository (alleen `index.html`) dat doorstuurt naar `/Vocado/`; bestaande iPhone-snelkoppelingen wijzen daar sinds v1.55/1.56 naartoe (iOS las het oude manifest met `start_url: /`). Niet verwijderen, anders 404 op de telefoon
- **Data**: per taal drie JSON-bestanden in `www/data/<code>/` (vocabulary, curriculum, readings) + gedeelde `changelog.json`, geladen via `fetch()` bij opstarten en door `build.py` inline gezet
- **Opslag**: `localStorage` per taal — Italiaans: `italiano_progress_v2` / `italiano_srs_v2` (ongewijzigd), Spaans: `vocado_es_progress_v1` / `vocado_es_srs_v1`, Engels: `vocado_en_progress_v1` / `vocado_en_srs_v1`; actieve taal in `vocado_active_lang`; instellingen gedeeld (`italiano_settings_v1`, plaatsingstoets per taal)

### Sleutelbestanden

| Bestand | Inhoud |
|---|---|
| `www/index.html` | HTML-structuur + alle CSS + versiestring + cache buster |
| `www/js/app.js` | App-logica: navigatie, lesweergave, SRS, statistieken, plaatsingstoets, taalkeuze |
| `www/js/lang.js` | Taalconfiguratie `LANGS` (naam, vlag, TTS-code, lidwoorden, opslagsleutels) + actieve taal |
| `www/js/conjugation_es.js` | Spaanse vervoegingsmotor (presente, perfecto, imperfecto, futuro, indefinido, condicional, subjuntivo presente, pluscuamperfecto, imperfecto de subjuntivo `subj_imperf`); `esPickTense(word)` kiest de tijd per niveau/les |
| `www/js/conjugation_en.js` | Engelse vervoegingsmotor (present simple, present continuous, past simple, will, present perfect); `enPickTense` volgt de lessen: A1 alleen present simple (vanaf les 36), A2 past simple vanaf les 62, will vanaf 64, present perfect vanaf 91, B1 alles. He/she vaker dan toeval (`enPickPerson`), eigen foute vormen voor meerkeuze (`enDistractors`) |
| `www/js/fx.js` | Geluidseffecten (Web Audio, ter plekke opgewekt) en trillingen (`navigator.vibrate`; op iPhone de tik van een schakelaar). Instellingen `sounds` en `haptics`, los van de speelse modus. Luistert naar `vocado-answer`, `vocado-flip`, `vocado-trick`; `feedback('complete')` na een les |
| `www/js/mascot.js` | Speelse modus (v1.64): de avocado als inline SVG uit de logo-vormen, gezichten, accessoires, reacties, deeltjes, afsluitscènes, maatje op home, lopertje op de voortgangsbalk. CSS-animaties staan in index.html (blok 'SPEELSE MODUS') |
| `www/js/exercises.js` | Alle oefentypes (rendering + interactie) |
| `www/data/it/curriculum.json` | Array van les-objecten (Italiaans) |
| `www/data/es/…` | Spaanse data, compleet: A1 (les 1–60, 482 woorden), A2 (les 61–120, 480), B1 (les 121–300, 1440), totaal 300 lessen / 2402 woorden, IDs `e001`–`e2402`, 30 leesteksten — gegenereerd door `scripts/generate_es_a1.py`, `generate_es_a2.py`, `generate_es_b1.py` (121–180), `generate_es_b1_blok2.py` (181–240), `generate_es_b1_blok3.py` (241–300) en `build_readings_es.py`. Elk script vervangt alleen zijn eigen lesbereik |
| `www/data/en/…` | Engelse data (Brits), compleet sinds v1.66: A1 (les 1–60, 482 woorden), A2 (61–120, 480), B1 (121–300, 1440), totaal 300 lessen / 2402 woorden, IDs `g001`–`g2402`, 30 leesteksten. A1: `generate_en_a1.py`; daarna `generate_en_a2.py`, `generate_en_b1_1.py` (121–180), `generate_en_b1_2.py` (181–240), `generate_en_b1_3.py` (241–300) + `readings_en_<blok>.py`, samengevoegd door `build_readings_en.py`. De blokken na A1 delen `scripts/en_common.py` (controles + schrijven) en hebben **stabiele ID's op basis van les en positie** (`g` + 482 + (les−61)×8 + positie): vervang een woord alleen op dezelfde plek. Elk script controleert tegen alle andere blokken (zelfde woord, stam of voorbeeldzin); `--check` schrijft niets. Na regenereren: `build_readings_en.py` en `add_emoji.py` draaien |
| `scripts/generate_audio.py` | Neemt de studiostemmen op (woorden + voorbeeldzinnen als mp3, vrouw en man) met Google Cloud Text-to-Speech; sleutel uit `GOOGLE_TTS_KEY`, zonder `--yes` alleen een telling. Uitvoer: `www/audio/<taal>/<f|m>/<hash>.mp3` + `index.json`. Nog niet gedraaid: er zijn nog geen opnames |
| `www/data/it/vocabulary.json` | Array van woord-objecten (Italiaans) |
| `www/data/changelog.json` | Gebruikersgerichte wijzigingen per versie, nieuwste eerst; `build.py` faalt als de bovenste versie niet gelijk is aan de versiestring |
| `www/data/it/readings.json` | 30 leesteksten (één per blok van 10 lessen), gegenereerd door `scripts/build_readings.py` |
| `www/sw.js` | Service Worker |
| `build.py` | Bouwscript: concat → vocado.html; bundelt alle talen inline (`DATA_BY_LANG`); faalt bij scheef geneste HTML in index.html of een menubalk buiten `#app` (v1.73), dubbele `it`-waarden, dubbele IDs, lessen met onbekend woord-ID, ontbrekende changelog-entry, botsende namen in de bundel of een syntaxfout in de bundel (`node --check`, v1.64) |
| `scripts/add_emoji.py` | Neemt het veld `emoji` van de Engelse woorden over naar Italiaans en Spaans (zelfde vertaling + zelfde les/categorie, of exact gelijke eenduidige vertaling); opnieuw draaien na regenereren. Sinds v1.77 ook de plek voor **handmatige correcties**: `EN_FIX` (Engels, ook als de generator een ander plaatje geeft) en `LANG_FIX` (Italiaans/Spaans), `None` = geen plaatje; lijst `AMBIG` met Nederlandse woorden met twee betekenissen ('meer', 'opnemen', 'gelijk') die alleen binnen hetzelfde thema worden overgenomen. Een verkeerd plaatje herstel je hier, niet in de JSON |
| `scripts/generate_a2.py` | Script dat A2-lessen 91–120 heeft gegenereerd (al uitgevoerd) |
| `scripts/generate_b1*.py` | Scripts die B1-lessen 121–300 hebben gegenereerd (al uitgevoerd) |
| `scripts/add_b1_extra.py` | Script dat 60 extra B1-woorden (w2651–w2710) heeft toegevoegd (al uitgevoerd) |
| `scripts/dedupe_b1.py` + `dedupe_b1_data.py` | Deduplicatie v1.44: 451 dubbels verwijderd, 451 gaten gevuld (w2711–w3161), genereert `www/js/idmap.js` (al uitgevoerd) |
| `www/js/idmap.js` | Gegenereerd: verwijderd woord-ID → behouden ID, voor de eenmalige SRS-migratie |
| `scripts/rebalance_a1.py` | A1/A2-herbalancering v1.44: 99 kernwoorden van B1 naar A1/A2 geruild met zeldzame woorden (al uitgevoerd) |
| `scripts/build_readings.py` | Bron van de leesteksten; bewerk hier en draai opnieuw om `readings.json` te genereren |
| `vocado.html` | Productie-build — nooit handmatig bewerken |

### Versie & cache buster

- Versiestring in `www/index.html`: `Vocado · v1.XX · Italiaans · N lessen · M woorden`
- Cache buster: `import './js/app.js?v=N';` — verhoog N bij elke release
- Huidige versie: **v1.82**, cache buster **?v=77**

### Build & deploy

```bash
python3 build.py          # genereert vocado.html + update sw.js CACHE_NAME
git add ...
git commit -m "vX.XX — ..."
# git push: zie 'Bekende issues' voor de juiste credential helper
```

---

## Datastructuur

### curriculum.json

Array van les-objecten:

```json
{
  "id": 1,
  "title": "Begroetingen",
  "emoji": "👋",
  "level": "A1",
  "description": "Korte beschrijving.",
  "grammar": {
    "title": "Grammatica-onderwerp",
    "body": "Uitleg in het Nederlands."
  },
  "words": ["w001", "w002", "w003", "w004", "w005", "w006", "w007", "w008"]
}
```

### vocabulary.json

Array van woord-objecten:

```json
{
  "id": "w001",
  "it": "ciao",
  "nl": "hallo",
  "ph": "TSJA-o",
  "ex": "Ciao, come stai?",
  "exNl": "Hallo, hoe gaat het?",
  "lesson": 1,
  "level": "A1",
  "cat": "begroeting"
}
```

### Meertaligheid (v1.48)

- Het veld `it` in vocabulary.json bevat het doeltaalwoord, ook voor Spaans (veldnaam is historisch)
- Alle UI-teksten halen taalnaam/vlag uit `getLang()`; nooit meer 'Italiaans' hardcoden
- Taal wisselen = `switchLang(code)` in app.js: `setActiveLangCode()`, `loadData()`, `initAudio()`, `applyLangUI()`, `navigate()` — zonder herlaad (v1.52)
- Vervoegen: `conjEngine()` in exercises.js kiest de Italiaanse of Spaanse motor; tijd-sleutels zijn gedeeld (`presente`, `passato`, `imperfetto`, `futuro`); Spaans heeft extra `indefinido`, `condicional`, `subjuntivo`, `pluscuamperfecto`, `subj_imperf` en een eigen tijdkeuze (`E.pick` → `esPickTense`)
- Spaans A1 en Engels A1 spiegelen de Italiaanse A1-thema's (les 1–60), zodat plaatsingstoets en toetslessen zonder aanpassing werken
- **Engels (v1.64)** wijkt op twee punten af: zelfstandige naamwoorden staan **zonder** lidwoord in de lijst (`dog`), werkwoorden als infinitief **met `to`** (`to eat`). `articleRe` van Engels haalt `the/a/an/to` weg, zodat antwoorden met of zonder goed tellen en de gat-oefeningen de kale stam in de voorbeeldzin vinden. De voorbeeldzin moet het woord daarom letterlijk bevatten (de generator controleert dat)
- Toetsles-punten en niveaubereiken worden uit het actieve curriculum afgeleid (`activeMilestonePoints()`, `levelRange()`)

### Conventies

- **Word-IDs**: `wNNN` (w001–w3161, gaps door deduplicatie)
- **Uniciteit**: elke `it`-waarde komt precies één keer voor (afgedwongen door `build.py` sinds v1.44)
- **Lesson-IDs**: integers 1–300
- **Levels**: `"A1"` (lessen 1–60), `"A2"` (lessen 61–120), `"B1"` (lessen 121–300)
- **Elke les**: exact 8 woorden (uitzondering: les 3 heeft 10 vanwege cijferreeks)
- **Gedeelde woorden**: sommige A1/A2-lessen delen een woord-ID (bijv. `la schiena` in les 7 en 24); het `lesson`/`level`-veld van zo'n woord wijst naar één van beide. Dit is historisch en ongewijzigd
- **Extra woorden buiten lessen**: 193 woorden (133 A1/A2 + 60 B1) staan niet in een `words`-lijst maar hebben wel een `lesson`-nummer; ze draaien mee in de toetsles van dat blok (quizselectie op `w.lesson`) en in het woordenboek. 60 A1/A2-woorden hebben `lesson: 0` en zijn alleen in het woordenboek zichtbaar
- **Zelfstandige naamwoorden**: altijd met lidwoord (`il/la/lo/l'/i/le/gli`)
- **Grammatica**: A1-niveau = herkenning, geen productie van complexe constructies

---

## Huidige staat (v1.82)

### Inhoud
- **300 lessen**: A1 = lessen 1–60, A2 = lessen 61–120, B1 = lessen 121–300
- **2500 woorden**: A1 = 500, A2 = 500, B1 = 1500
- **Woordtelling per les**: 8 (les 3: 10)

### Niveau-indeling (CEFR)
| Niveau | Lessen | Woorden | CEFR-doel |
|--------|--------|---------|-----------|
| A1 | 1–60 | 500 | 500–700 ✓ |
| A2 | 61–120 | 500 | +500–800 ✓ |
| B1 | 121–300 | 1500 | +1500 ✓ |

### Milestone-namen (MILESTONE_NAMES in app.js)

```javascript
10: 'Toetsles A1 — Blok 1 (les 1–10)'  ...t/m...  60: 'Toetsles A1 — Blok 6 (les 51–60)'
70: 'Toetsles A2 — Blok 1 (les 61–70)' ...t/m... 120: 'Toetsles A2 — Blok 6 (les 111–120)'
130: 'Toetsles B1 — Blok 1 (les 121–130)' ...t/m... 300: 'Toetsles B1 — Blok 18 (les 291–300)'
```

---

## Geïmplementeerde features (volledig werkend)

Controleer deze lijst vóór je een feature voorstelt — stel niets voor dat er al in zit.

### Oefentypes (exercises.js)
| Type | Beschrijving |
|---|---|
| `flashcard` | Toon Italiaans woord, flip voor vertaling |
| `multiple-choice` | Kies de juiste Nederlandse vertaling (4 opties) |
| `listen-choose` | TTS spreekt Italiaans woord uit, kies Nederlandse vertaling |
| `listen-type` | TTS spreekt woord uit, typ het Italiaans (dictee) |
| `type` | Toon Nederlandse vertaling, typ het Italiaans |
| `word-order` | Rangschik losse woorden tot een juiste Italiaanse zin |
| `sentence-choice` | Kies de juiste Nederlandse vertaling van een volledige zin |
| `fill-in-blank-mc` | Zin met gat, kies het juiste woord (4 opties) |
| `fill-in-blank-type` | Zin met gat, typ het ontbrekende woord |
| `matching` | Koppel 4 Italiaanse woorden aan hun Nederlandse vertaling |
| `find-error` | Fout zoeken: zin met één fout woord, tik op het foute woord (v1.42). Toont sinds v1.63 de Nederlandse vertaling van de bedoelde zin (`exNl`) — zonder die hint is een afleider uit dezelfde categorie (bijv. een ander getal) niet te herkennen; TTS spreekt de getoonde (foute) zin |
| `sentence-dictation` | Zinsdictee: TTS spreekt een hele zin uit, typ de zin (Levenshtein-tolerantie per woord); zonder TTS fallback naar word-order (v1.42). Sinds v1.78: de zin wordt op 0,85 × de ingestelde snelheid voorgelezen (`SD_RATE`), knop 🐢 Langzaam leest hem op 0,7 × in stukjes met 350 ms stilte; geknipt wordt op leestekens en vóór een voorzetsel of voegwoord (`PHRASE_START` per taal, stukjes van 2 tot 5 woorden) en elk niet-laatste stukje krijgt bij het uitspreken een komma zodat de stem de toon vasthoudt. Meer invloed op de intonatie is er niet: de Web Speech API kent alleen snelheid en toonhoogte, geen SSML (`speakPhrases`/`splitPhrases` in audio.js; elk stukje een eigen uitspraak, volgende na `onend` of een waakhond; elke `speak()`/`stopSpeech()` breekt de reeks af via `_chainId`, en `renderExercise` roept `stopPhrases()` aan zodat de zin niet door de volgende oefening heen klinkt; geen lookbehind in de regex, die breekt iOS ouder dan 16.4), en zinnen van meer dan negen woorden doen niet mee (`dictationOk`). De knop 🐢 staat **niet in de changelog** tot Jim op zijn iPhone heeft bevestigd dat het zo verstaanbaar is |
| `category-sort` | Sorteren in twee vakken: 6 woorden (2 groepen × 3). Sinds v1.77 niet meer op de ruwe `cat`-sleutel (die gaf vakken als 'Natura' naast 'Natuur'), maar op **thema** (`CAT_THEMES` in exercises.js: elke sleutel hoort bij een thema met een Nederlandse naam) of op **woordsoort** (`CAT_KINDS`: zelfstandig naamwoord, werkwoord, bijvoeglijk naamwoord). Twee thema's die door elkaar lopen (`CAT_CLASH`) of een thema naast een woordsoort worden nooit gecombineerd; sleutels die niet in de tabel staan doen niet mee. In de praktijk: thema's alleen in les 18 en 20, woordsoorten in B1 (± 60 lessen Italiaans, ± 30 Spaans, ± 35 Engels). In de herhaling, de foute-woorden-ronde en de toetsles alleen op woordsoort: het thema van een woord is het etiket van zijn les en is daarbuiten niet te raden. Bij een fout staat erbij waar het woord hoorde. **Nieuwe `cat`-sleutel in de data → ook in `CAT_THEMES` zetten, anders sorteert die les niet** |
| `conjugation` | Vervoegen: infinitief + persoon + tijd, kies (MC) of typ de vorm; bij fout het volledige schema (v1.45) |
| `reading` | Leestekst: tekst van het blok met 3 meerkeuze-begripsvragen (NL), alleen in de toetsles (v1.45) |
| `dictate-word` / `dictate-sentence` / `dictate-translate` | Zeggen via het toetsenbord (v1.76, `renderDictate`): woord nazeggen, voorbeeldzin hardop zeggen (3–9 woorden), of (alleen in de herhaling) het woord zeggen bij de Nederlandse vertaling. De app luistert zelf niet: de gebruiker tikt op het microfoontje van het toetsenbord en het toestel typt wat het verstaat; typen mag ook. Het veld heeft `lang` = taal van de les, maar een webapp kan het toetsenbord niet zelf omzetten en het dicteren niet starten. Klopt de tekst, dan keurt de oefening vanzelf goed (0,8 s na de laatste invoer); afkeuren gebeurt alleen via ✓ of Enter. Drie pogingen; `dictatedMatches` vergelijkt streng (exact het woord met het juiste lidwoord of zonder, zin woord voor woord; alleen bij nazeggen na een tik op ✓ één letter ernaast in woorden vanaf zes letters). Mislukt nazeggen telt niet als fout en raakt het herhaalschema niet; mislukt `dictate-translate` wel. 'Ik kan nu niet praten' → een uur lang terugval op typen of woordvolgorde (`_dictOffUntil`). Per les 1 + 1. **Proef, standaard uit**: instelling `dictateOn` (Instellingen › Geluid en spreken; geen default in settings.js, de code leest `=== true`). Niet in de changelog tot Jim het op zijn iPhone heeft bevestigd |
| `grammar` | Grammaticakaart met uitleg (tussen oefeningen) |
| `intro` | Les-introductiekaart (eerste kaart van elke les) |

**Oefeningenrij-logica** (buildExerciseQueue in exercises.js):
- Nieuw woord: flashcard → MC of listen-choose → type of listen-type (30% dictee als TTS beschikbaar)
- Per les extra: max 3 word-order, max 2 sentence-choice, max 3 fill-in-blank-mc, 1 matching, max 2 find-error, max 2 sentence-dictation (alleen met TTS), 1 category-sort (als de les 2+ categorieën met elk 2+ woorden heeft)
- **Spreiding (v1.65)**: zinsoefeningen worden met `pickSpread` over de woorden verdeeld (steeds het woord met de minste, hooguit 2 per woord) en `spaceOut()` zet de geschudde rij uit elkaar: nooit hetzelfde woord direct na elkaar, dezelfde zin niet binnen drie oefeningen. Voorheen kozen alle soorten de eerste woorden van de les (`.slice(0, n)`), waardoor één zin tot vijf keer voorkwam en soms drie keer achter elkaar
- Per les extra (v1.45): max 2 conjugation voor vervoegbare werkwoorden (eerst MC, dan typen)
- Review-woord: random type incl. word-order, sentence-choice, fill-in-blank-type, find-error, sentence-dictation, conjugation; plus 1 matching en 1 category-sort per review-sessie als er genoeg woorden zijn
- MC-afleiders komen bij voorkeur uit dezelfde categorie, daarna dezelfde les, daarna hetzelfde niveau (v1.41c)

**Vervoegingsmotor** (exercises.js, v1.45/v1.46): `conjugate(inf, persoon 0–5, tijd)` voor presente, passato prossimo, imperfetto en futuro.
- Regelmatig -are/-ere/-ire incl. spelling (-care/-gare → -chi/-ghi, -ciare/-giare → tu/noi zonder i, -isc- lijst `ISC_VERBS`), wederkerend (`mi/ti/si…`)
- Onregelmatig: tabel `IRREG_PRES` (essere, avere, andare, dire, bere, potere, sapere, …) + families `PRES_FAMILIES` (-tenere, -venire, -porre, -durre, -trarre, -gliere, -parire, -piacere, -uscire); stammen `IRREG_IMPF_STEM`, `IRREG_FUT_STEM`
- `CONJ_EXCLUDE`: onpersoonlijke of niet-werkwoorden (piovere, succedere, benessere, …). `isConjugatable(it)` = enkelvoudige infinitief, niet uitgesloten
- Passato prossimo (v1.46): deelwoord via `PARTICIPLES` (tabel) → `PART_FAMILIES` (achtervoegsel, bijv. -prendere → -preso) → regelmatig; -ere alleen regelmatig als in `REGULAR_ERE`. Hulpwerkwoord: wederkerend → essere, `ESSERE_VERBS` → essere, anders avere; `AMBIG_AUX` (passare, finire, vivere, …) krijgt geen passato. Overeenstemming bij essere: canoniek mannelijk, vrouwelijke vorm telt ook goed (`conjugateAccepted`). `canUseTense(inf, tijd)` bewaakt dit
- Tijdkeuze: A1 presente; A2 presente, passato vanaf les 62 (30%), futuro vanaf les 64 (20%); B1 presente 35% / passato 25% / imperfetto 20% / futuro 20%
- Bij twijfel over een nieuw onregelmatig werkwoord: toevoegen aan tabel of aan `CONJ_EXCLUDE`, nooit stilzwijgend regelmatig laten vervoegen

**Leesteksten** (readings.json, v1.45): `{ id, milestone, level, title, text, questions[3] }`. Wordt als eerste oefening in de toetsles van dat blok gezet (`startMilestoneQuiz`). Richtlengte A1 40–60, A2 80–120, B1 120–200 woorden. Vragen en opties in het Nederlands. Resultaat correct bij ≥ 2 van 3, XP = 3 per goed antwoord.

### App-schermen
- **Home**: lessenlijst met niveau-headers, voortgangsbadges, "Mijn positie"-knop, review-badge
- **Lesson**: oefeningen met voortgangsbalk, terug-bevestiging, XP-beloning na afloop
- **Review**: SRS-sessie met vervallen woorden (SM-2 algoritme)
- **Stats**: leerstatistieken (woorden geleerd, XP, streak)
- **Dictionary**: woordenboek — zoekbaar op Italiaans of Nederlands
- **Achievements**: badge-systeem met vergrendelde/behaalde badges
- **Settings**: thema, TTS-snelheid, dagdoel, data-reset
- **Placement**: plaatsingstoets (15 vragen, 5 groepen van A1-lessen)
- **Welcome** (v1.69): eerste scherm voor nieuwe gebruikers (geen naam en `nameAsked` niet gezet): mascotte, 'Hoe mogen we je noemen?', daarna de taalkeuze. De naamvraag staat niet meer op het taalkeuzescherm
- **Lang**: taalkeuze bij eerste start (Italiaans, Spaans, Engels; Frans 'binnenkort'); wisselen via de vlagknop op het homescherm of Instellingen › Taal

### Overige features
- **Naam** (v1.65): instelling `name` (max. 20 tekens, opgeschoond door `cleanName`). Gevraagd bij de taalkeuze (nieuwe gebruikers), één keer via een venster op home (bestaande gebruikers, `nameAsked`) en te wijzigen in Instellingen. Komt terug in de kopregel van home, de begroeting en reacties van de mascotte (regels met `{naam}`), de titel van het afsluitscherm (`resultMedal`) en soms in de melding onder een goed antwoord
- **Geluid en trillingen** (v1.65, `fx.js`): zie Sleutelbestanden. **Trillingen**: alleen bij goed, fout, bijna, een reeks (5/10/15/20+) en het afsluitscherm, elk met een eigen ritme (`PATTERNS`, tijden in ms voor Android). iPhone kent `navigator.vibrate` niet en krijgt per fase één schakelaar-tik (`iosTimes`, minstens 110 ms uit elkaar); dat is zwak en niet te versterken. v1.67/v1.68 probeerden snelle tikreeksen met standen en een tempo-instelling: op het toestel voelde Jim eerst niets en daarna 'nog niet goed', dus in v1.70 is alles rond instellingen verwijderd. Trillen staat altijd aan, heeft **geen knop in Instellingen** en wordt **niet genoemd in de changelog** (wens van Jim). Niet opnieuw aan sleutelen zonder een iPhone om op te testen
- **Speelse modus** (v1.64, `mascot.js`, instelling `playful`, standaard aan; Instellingen › Weergave): drie standen sinds v1.70: Gewoon (standaard), Maximaal (`playfulLevel: 'max'`, `isPlayfulMax()`: een reactie bij elk antwoord) en Uit. Alles hangt aan `isPlayful()` — staat het uit, dan geven de mascotte-functies een lege string terug en ziet de app eruit als voorheen. Onderdelen:
  - **Mascotte**: `mascotSVG({ mood, acc, anim, size })`. Sinds v1.65: 18 gezichten (`MOODS`), 24 accessoires (`ACCESSORIES`: 9 hoeden, zonnebril, bril, snor, masker, koptelefoon, cape, strikje en 8 dingen in de hand) en 50 bewegingen (CSS-klasse `mas-a-<naam>` in index.html; `still` = geen beweging). Uiterlijk en tekst worden los van elkaar gekozen: 42 reacties × 70 complimenten, 30 afsluitlooks × 35 regels, 40 kunstjes × 56 weetjes
  - **Reacties in de les**: `progress.js › recordAnswer` verstuurt het event `vocado-answer`; `react()` toont kort de mascotte met een tekstballon en deeltjes (42 looks bij goed, 18 bij fout; `pickFresh` voorkomt herhaling). **Niet na elk antwoord**: na een reactie blijft de mascotte 2 tot 4 antwoorden stil (`_quiet`), want een reactie op alles werd als irritant ervaren. Uitzondering: bij 5, 10, 15, 20, 30, 40 en 50 goed op rij altijd een grotere beloning (`COMBO_LOOKS`/`COMBO_TEXT`); het antwoord vlak vóór zo'n mijlpaal blijft stil. Geluid en trilling (fx.js) komen wél bij elk antwoord, die hebben eigen schakelaars. Flashcards geven geen reactie (zelfbeoordeling). Met een tekstveld in focus verschijnt de reactie bovenaan, anders rechtsonder; de laag `#mas-fx` is nooit aanklikbaar
  - **Afsluitscène**: `sceneHTML(accuracy)` + `playScene()` op de afsluitschermen van les, herhaling en toetsles (10 feestscènes vanaf 70%, 4 aanmoedigende daaronder)
  - **Homescherm**: `renderBuddy()` vult `#home-buddy` — mascotte met dagelijks wisselend uiterlijk en een begroeting op basis van reeks, herhaling en volgende les; aantikken = willekeurig kunstje met een weetje
  - **Voortgangsbalk**: `setRunner(pct)` zet een kleine mascotte op de balk van de les
  - **Plaatjes bij woorden**: `wordEmoji(word)` toont `word.emoji` op de flashcard (Nederlandse kant) en bij de typ-oefening; niet bij meerkeuze, want daar verraadt het plaatje het antwoord. Engels: ± een derde van de woorden (in de generators). Italiaans (518) en Spaans (530) krijgen ze van `scripts/add_emoji.py`, dat de Engelse plaatjes overneemt waar de Nederlandse vertaling overeenkomt. **Na het regenereren van een Spaanse of Italiaanse woordenlijst `add_emoji.py` opnieuw draaien**, anders zijn de plaatjes weg
  - `prefers-reduced-motion`: animaties en deeltjes uit, plaatjes blijven
  - **Nieuwe beweging of accessoire toevoegen**: vorm/keyframes toevoegen én opnemen in de lijsten in mascot.js (`REACT_OK`, `SCENES_GOOD`, `DAILY_LOOKS`, …). Bewegende SVG-delen altijd via `piv()` (draaipunt-groep) en alleen `transform` animeren
- **Dark mode**: handmatig (donker/licht/auto) + systeem-voorkeur (`prefers-color-scheme`)
- **Streak-teller**: aaneengesloten leerdagen, zichtbaar op homescherm
- **SRS (SM-2)**: spaced repetition via `srs.js`. Quality-scores per antwoord:
  | Actie | Quality | Gevolg |
  |---|---|---|
  | Flashcard "Moeilijk" | 1 | interval → 1 dag, repetitions reset, easeFactor daalt |
  | MC/type fout | 0 | interval → 1 dag, repetitions reset, easeFactor daalt sterk |
  | MC/type bijna | 2 | interval → 1 dag, easeFactor daalt licht |
  | Flashcard "Goed" / antwoord correct | 3–4 | interval × easeFactor (1d→6d→15d→…) |
  | Flashcard "Makkelijk" | 5 | interval groeit snel, easeFactor stijgt |
  - Dagelijkse herhaling (`getDueWordIds`) = alle woorden met `nextReview <= vandaag`, max 20
  - Overflow (>20 vervallen woorden) wordt na de sessie met `snoozeWordUntilTomorrow` naar morgen verschoven zodat de review-badge leeg is (v1.41c)
  - De review is automatisch gevuld met foute/moeilijke woorden — geen extra logica nodig
  - `sessionErrors[]` = foute woorden deze sessie (max 10, uniek op `it`-veld)
- **Directe herhaalronde** (`startErrorRetry`): knop "🔁 Oefen foute woorden (N)" op afsluitscherm van les én review, zichtbaar als `sessionErrors.length > 0`. Start mini-sessie via `buildExerciseQueue([], errorWords, VOCAB)` met `isReviewMode = true`. Recursief: nieuwe fouten → knop verschijnt opnieuw.
- **Stemkeuze** (audio.js, v1.65): `findVoice()` kiest (1) de zelf gekozen stem `ttsVoices[taal]`, (2) anders de beste stem van `ttsGender` ('f'/'m', afgeleid uit de naam van de stem), (3) anders alleen een stem als die duidelijk beter is (verbeterd/premium); is die er niet, dan blijft de stem leeg en kiest het toestel zelf. v1.62–v1.64 dwongen altijd de eerste stem uit de lijst af en spraken op snelheid 1.0; dat klonk slechter. De ingestelde snelheid wordt met `RATE_BASE` 0.9 vermenigvuldigd. Android Chrome biedt maar één stem per taal: man/vrouw kiezen werkt daar niet
- **Studiostem** (audio.js, v1.65): `speak()` speelt een opgenomen fragment (`./audio/<taal>/<f|m>/<clipHash(tekst)>.mp3`) als `audio/<taal>/index.json` die tekst kent, en valt anders (of bij een fout/offline) terug op de toestelstem. `clipHash` moet gelijk blijven aan `clip_hash` in `scripts/generate_audio.py`. Instelling `ttsStudio`; de schakelaar is alleen zichtbaar als er opnames voor de taal zijn. Er zijn nog geen opnames gemaakt
- **TTS** (audio.js, v1.62): Web Speech API, stem per taal (`getLang().tts`), lazy gezocht omdat stemmen asynchroon laden; `es_ES`-notatie met underscore wordt genormaliseerd. Android-eigenaardigheden: `speak()` direct na `cancel()` wordt soms genegeerd (→ 80 ms pauze), `cancel()` vuurt `onerror` met `interrupted`/`canceled` (→ nooit herhalen, anders eindeloze loop), utterance-referentie vasthouden tegen GC. Ontbrekende taal → event `vocado-tts-unavailable` → toast in app.js
- **Milestone-quiz**: elke 10 lessen, leestekst van het blok + 20 willekeurige woorden uit de voorgaande lessen
- **Les overslaan**: gebruiker kan lessen markeren als overgeslagen
- **Opnieuw doen**: les herhalen met `forceAll=true`
- **iOS PWA install prompt**: instructie-overlay voor "Zet op beginscherm"
- **Automatisch bijwerken** (v1.51/v1.53): index.html luistert op `controllerchange` (alleen als er al een controller was) en herlaadt direct; in les/herhaling/toets uitgesteld via `window._vocadoUpdatePending` (banner met 'Nu bijwerken', `navigate()` past toe bij verlaten). Update-check: 5 s na start, bij `visibilitychange` en elk half uur
- **iOS statusbalk** (v1.55): `apple-mobile-web-app-status-bar-style` staat op `default`, niet `black-translucent`. Met translucent gaf iOS 18.7 (iPhone 16) de geïnstalleerde app een viewport van 852−59=793 punten, getekend vanaf de bovenrand: 59 dode punten onderaan en `safe-area-inset-bottom` = 0. Gemeten via de schermdiagnose. `theme-color` (light/dark) kleurt de statusbalk als de koptekst
- **iOS viewport** (v1.61): `#app` is `position:fixed; top:0; height: var(--app-height)`, menubalk is flex-kind onderaan. `--app-height` = max(visualViewport, innerHeight, clientHeight), live, opnieuw gemeten bij resize/pageshow/visibilitychange. **Nooit een gemeten hoogte opslaan of `screen.height` gebruiken**: v1.52/1.53 (schermhoogte) en v1.54–1.60 (grootste ooit gemelde hoogte in `localStorage vocado_vh_*`) sneden de onderkant af, want op de iPhone 16 met iOS 18.7 is de zichtbare pagina 793 van 852 punten (onder de statusbalk) en meldde iOS slechts eenmalig 852. Oude `vocado_vh_*`-sleutels worden bij start verwijderd. `position:fixed; bottom:0` volgt de foute meting (v1.50). In de iOS-app (`html.ios-standalone`, `navigator.standalone === true`) krijgt de menubalk minimaal 30 px onderpadding omdat `safe-area-inset-bottom` daar 0 meet terwijl de home-indicator in beeld is. Diagnose: Instellingen › Over Vocado › Schermdiagnose
- **Wat is er nieuw?** (v1.47): modal met `changelog.json`, te openen via Instellingen › Over Vocado of door op de versieregel te tikken. De homescherm-kaart is in v1.48 op verzoek verwijderd
- **"Mijn positie"-knop**: springt naar eerste actieve les, met offset van één kaardhoogte

---

## Versiegeschiedenis (samenvatting)

| Versie | Sprint |
|--------|--------|
| v1.31 | iOS safe-area fix + TTS-accenten normalisatie |
| v1.32 | Niveau-herindeling: A1=1–60, A2=61–90, B1 verwijderd |
| v1.33 | A2 uitgebreid: 30 nieuwe lessen (91–120) |
| v1.34 | Opschonen: deduplicatie, mijn-positie scroll-fix |
| v1.35 | Grammar 57/58/60 herschreven, artikel-uniformering lessen 1–20, 51 dubbele artikel-versies verwijderd |
| v1.36 | Directe herhaalronde: "🔁 Oefen foute woorden" knop na les en review |
| v1.37 | Sprint 1: Grammar herschreven lessen 61, 79, 80, 81, 85, 87, 88, 90; "B1 bereikt!"-bug les 80 opgelost |
| v1.38 | Sprint 2: Vocabulaire aangevuld tot A1=500 + A2=500 (totaal 1000 woorden) |
| v1.39 | Sprint 3: UI-fixes (terugnavigatie vergrendeld, kleurthema's, Doorgaan-kaart, SW-update-banner) |
| v1.40 | Sprint 4: B1-content — 60 nieuwe lessen (121–180), 480 woorden, 6 grammaticablokken |
| v1.41 | Sprint 5: B1-uitbreiding (120 extra lessen 181–300, 960 woorden) + 2 nieuwe oefenvormen (gat-invullen, koppelen) |
| v1.41b | Doorgaan-kaart toont toetsles; MILESTONE_POINTS uitgebreid tot 300 |
| v1.41c | Android PWA fix (manifest id/scope), review-badge leeg na sessie (overflow gesnoozed), MC-afleiders uit zelfde categorie, logo offline gecached |
| v1.42 | Sprint 6: drie nieuwe oefenvormen — fout zoeken, zinsdictee, categorie sorteren |
| v1.42b | Fix: buildCategoryGroups geëxporteerd voor category-sort |
| v1.42c | Fix terug-knop: meta-kaarten in history opgeslagen zodat de lock altijd werkt |
| v1.43 | Sprint 7: 60 extra B1-woorden (B1 = 1500, CEFR-doel gehaald) + CLAUDE.md bijgewerkt |
| v1.82 | **Teller in de les telt vragen**: introductie- en grammaticakaart tellen niet mee in `progressCounts()`, zodat de teller (37/37) gelijk is aan 'Correct x/37' op het afsluitscherm (was 39/39 naast 28/37). De balk volgt nog steeds alle kaarten |
| v1.81 | **Herhaling**: de balk volgt weer alle oefeningen (pas vol als alles klaar is); de teller telt woorden en toont 'extra' tijdens de groepsoefening (v1.80 liet daar 8/8 met een volle balk zien terwijl er nog een oefening kwam). **🐢 Langzaam echt langzamer**: 0,53 × de instelling met ondergrens 0,3 (`SLOW_RATE`, `SLOW_MIN` in audio.js; was 0,7 met ondergrens 0,5, waardoor 🔊 en 🐢 met de instelling op Langzaam allebei op 0,5 uitkwamen). 🔊 is ongewijzigd. Nog steeds niet in de changelog |
| v1.80 | **Teller in de herhaling telt woorden** (`progressCounts()` in app.js): in de dagelijkse herhaling en de foute-woorden-ronde telt alleen een oefening met één woord als stap; de extra groepsoefening (koppelen, sorteren) niet. Zo is de teller gelijk aan het getal op het startscherm en het label 'N woorden'; 'Herhaald' op het afsluitscherm toont hetzelfde aantal. Lessen en toetslessen tellen oefeningen, zoals voorheen |
| v1.79 | **Inhoud nagelopen** (aanleiding: bij 'Vorrei una camera per due notti' stond de vertaling van een andere zin): twaalf subagents hebben alle woorden met voorbeeldzinnen, de grammatica-uitleg en de leesteksten van de drie talen regel voor regel gelezen; de bevindingen zijn nagelopen en verwerkt: 101 in de woordenlijsten (it 72, es 23, en 6) en ruim 80 in grammatica en leesteksten (it 58, es 13, en 13). Spaans en Engels ook in de generators en leestekstscripts aangepast, Italiaanse leesteksten ook in `build_readings.py`; de Italiaanse woordenlijst en het Italiaanse curriculum hebben geen bron meer dan de JSON. Niet door een moedertaalspreker gecontroleerd. Les 136 heet in alle talen 'Uit eten' (was 'Op restaurant'). **Teller** op het afsluitscherm loopt door tot N/N (`renderExercise` roept `updateProgress()` aan vóór het afsluitscherm) |
| v1.78 | **Zinsdictee beter te verstaan** (klacht van Jim: lange zinnen te vluchtig en onduidelijk): rustiger tempo, knop 🐢 Langzaam (in stukjes), geen zinnen boven negen woorden. In de browser met de echte spraakfunctie getest, niet op de iPhone |
| v1.77 | **Plaatjes nagelopen** in drie talen (aanleiding: 'il lago = meer' had het plusteken van 'more = meer'): ruim 90 plaatjes vervangen of weggehaald, `add_emoji.py` neemt dubbelzinnige Nederlandse woorden alleen nog binnen hetzelfde thema over en heeft correctietabellen. **Sorteeroefening** op thema of woordsoort met Nederlandse vaknamen (zie oefentypes); 7 verkeerde `cat`-waarden in de Italiaanse lijst hersteld (bijwoorden die als bijvoeglijk naamwoord stonden), 'sterk' in drie talen naar `beschrijvingen` (ook in de generators van Engels en Spaans A1) |
| v1.76 | **Alle spraakherkenning verwijderd** (`speech.js`, `renderSpeak`, microfoontest; het dode `speakingOn` in settings.js is blijven staan om geen nieuw `?v=` voor alle modules nodig te hebben) en vervangen door **zeggen via het toetsenbord** (`renderDictate`, proef, standaard uit). Uitslag microfoontest op de iPhone van Jim: opnemen in de app op het beginscherm werkt (ook na herstart, wel elke keer opnieuw toestemming); Jim wilde geen eigen herkenning (model op de telefoon of dienst op internet). **Home**: logo bovenaan weg, tekst 'Vocado' + taal en reeks linksboven (naam staat al in de begroeting), de mascotte staat er altijd, ook met de speelse modus uit (dan `still`, zonder accessoire en zonder kunstje). **Zinsdictee**: knop 'Weet ik niet' en de Nederlandse vertaling in de uitslag. **Tabblad-icoon**: `<link rel="icon">` toegevoegd; zonder nam de browser het icoon van BladWijzer (zelfde adres jimvanstratum.github.io) over. Met de proef aan krijgen tekstvelden in oefeningen `lang` van de les (`renderExercise`). `resumeLesson` zet bewaarde `speak-*`/`say-*`-items om naar typen/woordvolgorde |
| v1.75 | Nazeggen zonder microfoon (v1.74: `say-word`/`say-sentence`, luisteren, hardop zeggen, zelf beoordelen) **weer verwijderd**: Jim vond het een stomme lesvorm. Niet opnieuw voorstellen. `resumeLesson` zet bewaarde `say-*`-items om naar typen/woordvolgorde. De spraakherkenning in de iPhone-app is niet te repareren: Apple biedt die daar niet (WebKit-bug 225298) |
| v1.73 | **Menubalk bovenaan hersteld** (losse `</div>` uit v1.70 in het instellingenscherm; `build.py` controleert nu de nesting van index.html en dat de menubalk binnen `#app` staat). Spreekoefeningen teruggezet naar **proef, standaard uit** (`speakingOn`, pas aan na een geslaagde microfoontest in Instellingen) en **geblokkeerd in de iPhone/iPad-app op het beginscherm** (`iosStandalone()` in speech.js): daar hoorde de herkenning niets en blokkeerde daarna het scherm. Uit de changelog gehaald tot het op een toestel bewezen werkt |
| v1.72 | Spreekoefening kon blijven hangen op 'Ik luister…': waakhonden in `speech.js` (4 s niet gestart → 'failed', 9 s + 1,5 s → afsluiten), tweede tik op de microfoon stopt, twee keer niets gehoord → terugval |
| v1.71 | Les na bijwerken/sluiten: `savePartialNow()` bewaart de les ook bij `pagehide` en vóór een uitgestelde update; een niet-afgeronde les krijgt altijd alle woorden (`forceAll`). Voorheen: woorden al 'gezien' → lege rij → afsluitscherm met 0/0 en de les telde als afgerond |
| v1.70 | Speelse modus in drie standen (Gewoon / Maximaal / Uit, `playfulLevel`); trillen blijft maar zonder instellingen: de standen, het tempo en de proefknoppen van v1.67/v1.68 werkten op de iPhone niet goed en zijn verwijderd, ook uit de changelog |
| v1.69 | Spreekoefeningen (`speech.js`, `renderSpeak`: speak-word, speak-sentence, speak-translate; instelling `speaking`) + welkomstscherm met de naamvraag als eerste scherm (`screen-welcome`) |
| v1.68 | iPhone-trillingen hersteld: v1.67 zette dezelfde schakelaar elke 18 ms om en dat gaf geen enkele tik; nu 8 schakelaars om de beurt, 60 ms uit elkaar, tempo instelbaar (`hapticsGap` 35/60/100) |
| v1.67 | Trillingen opnieuw opgezet (`fx.js`): eigen ritme per moment, standen Stevig/Licht/Uit (`hapticsLevel`), proefknoppen in Instellingen, geen trilling meer bij flashcards |
| v1.66 | Engels compleet t/m B1: A2 (les 61–120) en B1 (121–300), 1920 nieuwe woorden, 24 leesteksten; Engelse motor: 25 extra onregelmatige werkwoorden, toestandswerkwoorden zonder present continuous (`STATIVE`), uitdrukkingen met een ding als onderwerp uitgesloten (`NO_PERSON`); meer plaatjes bij Italiaans (518) en Spaans (530) via `add_emoji.py`; alle modules een hoger `?v=` |
| v1.65 | Minder herhaling in de les (`pickSpread`, `spaceOut`); naam van de gebruiker; mascotte × 3 (50 bewegingen, 18 gezichten, 24 accessoires, teksten met naam); geluidseffecten en trillingen (`fx.js`); stemkeuze man/vrouw + keuzelijst, toestelvoorkeur hersteld, snelheid × 0.9; voorbereiding studiostem (`generate_audio.py`, nog geen opnames) |
| v1.64 | Engels toegevoegd (A1: 60 lessen, 482 woorden, 6 leesteksten, eigen vervoegingsmotor, emoji per woord) + speelse modus met de avocado als mascotte (mascot.js: reacties, combo's, afsluitscènes, maatje op home, lopertje; instelling om uit te zetten). Plaatjes ook bij 252 Italiaanse en 225 Spaanse woorden (`add_emoji.py`). **vocado.html gerepareerd**: de bundel gaf sinds v1.48 een SyntaxError (dubbele namen Spaanse/Italiaanse motor + loadData-vervanging brak op `${code}`); build.py controleert nu botsende namen en de syntax van de bundel |
| v1.63 | Fout zoeken: audio werkte nooit (`errorSentence` was niet gedefinieerd), NL-vertaling als hint, luidsprekerknop gestyled; zinsdictee: Controleer-knop had klasse zonder CSS; iOS-stemkeuze slaat nieuwigheidsstemmen over |
| v1.62 | Android-geluid: audio.js herschreven (cancel/speak-race, geen retry na interrupted, lazy stemkeuze, melding bij ontbrekende taal); module-imports gelijkgetrokken (één instantie per module); SW `ignoreSearch` |
| v1.61 | iPhone: onderkant viel buiten beeld — opgeslagen maximumhoogte (v1.54) verwijderd, hoogte volgt live meting; 30 px nav-padding in iOS-app |
| v1.60 | Sprint 15: Spaans B1 blok 3 — 60 lessen (241–300), 480 woorden, 6 leesteksten; Spaans compleet (300 lessen, 2402 woorden) |
| v1.59 | Sprint 14: Spaans B1 blok 2 — 60 lessen (181–240), 480 woorden, 6 leesteksten; motor + pluscuamperfecto en imperfecto de subjuntivo |
| v1.58 | Sprint 13: Spaans B1 blok 1 — 60 lessen (121–180), 480 woorden, 6 leesteksten; Spaanse motor uitgebreid met indefinido, condicional en subjuntivo presente (`esPickTense`) |
| v1.57 | Sprint 12: Spaans A2 — 60 lessen (61–120), 480 woorden, 6 leesteksten; pretérito indefinido in les 91. SW-voorcache met `cache: 'reload'` (geen verouderde data na release) |
| v1.56 | Manifest: `id`/`start_url`/`scope` relatief (`./`) i.p.v. `/` — de site staat onder `/Vocado/`, `/` gaf een GitHub-404; herstellink via `new URL('./', location.href)` |
| v1.55 | Statusbalk op `default` (iOS 18 knipte 59 punten onderaan af bij translucent); theme-color per kleurenschema |
| v1.54 | Hoogte: grootste ooit gemelde viewport i.p.v. schermhoogte (menulabels weer zichtbaar); schermdiagnose in instellingen |
| v1.53 | Menuknoppen groter; update via `controllerchange` + periodieke check; laadscherm met hetzelfde achtergrondloze logo als het homescherm |
| v1.52 | Hoogtefix iPhone via schermhoogte in standalone; taal wisselen zonder herlaad; laadscherm met app-icoon |
| v1.51 | Automatisch bijwerken: nieuwe SW → herlaad direct, of uitgesteld tot na les/toets (`window._vocadoUpdatePending`, `applyPendingUpdate`); update-check bij terugkeer naar voorgrond |
| v1.50 | Menubalk vast onderaan (fixed), app-shell inset:0, laadscherm met het echte Vocado-logo |
| v1.49 | Taalknop op het homescherm (modal), standalone-hoogtefix iPhone, Vocado-laadscherm i.p.v. Italiaanse vlag, laatste 'Italiano'-teksten weg |
| v1.48 | Sprint 11: Spaans toegevoegd (A1: 60 lessen, 482 woorden, 6 leesteksten, eigen vervoegingsmotor); app meertalig (data, opslag, TTS, teksten per taal); update-kaart op homescherm verwijderd |
| v1.47 | Wat is er nieuw?-overzicht in de interface + update-kaart op het homescherm |
| v1.46 | Sprint 10: passato prossimo in de vervoegingsmotor (deelwoorden, essere/avere, overeenstemming) |
| v1.45 | Sprint 9: twee nieuwe oefenvormen — vervoegen (presente/imperfetto/futuro, MC + typen) en leestekst (30 teksten, in de toetsles); root opgeruimd (oude index.html, italiano-per-vacanza.html, sw.js, manifest.json verwijderd) |
| v1.44 | Sprint 8: deduplicatie — 451 dubbele woorden verwijderd, 451 gaten gevuld met frequente ontbrekende woorden (frequentie-analyse OpenSubtitles + simplemma); SRS-migratie oude→nieuwe IDs; uniciteitscheck in build.py. Plus A1/A2-herbalancering: 99 kernwoorden (uomo, donna, libro, dire, solo, mai, ...) van B1 naar thematisch passende A1/A2-lessen geruild met zeldzame woorden (IDs ongewijzigd) |

---

## CEFR-referentie (Common European Framework of Reference)

Gebruik dit als maatlat bij het plannen van content en features.

### Woordenschat per niveau

| Niveau | Totale woordenschat | Nieuwe woorden | Vocado nu |
|--------|--------------------|--------------------|-----------|
| A1 | ±500–700 | 500–700 | 500 ✓ |
| A2 | ±1.000–1.500 | +500–800 | 500 ✓ |
| B1 | ±2.500–3.000 | +1.500 | 1500 ✓ |
| B2+ | ±5.000 | +2.000 | 0 |

### Grammatica per niveau

| Niveau | Kernonderwerpen |
|--------|----------------|
| **A1** | Tegenwoordige tijd, lidwoorden, meervoud, basiszinnen, vraagzinnen, persoonlijke voornaamwoorden |
| **A2** | Verleden tijd (basis), toekomende tijd, vergelijkingen, bijzinnen, reflexieve werkwoorden, voorkeur uitdrukken |
| **B1** | Onvoltooid verleden tijd, perfectum, conditionele zinnen (als…dan), bijzinnen (omdat/hoewel/terwijl), indirecte rede |
| **B2** | Subjonctief, passief productief, geavanceerde conditionalis, nuances en register |

### Vaardigheden die een volledige app dekt

| Vaardigheid | Vocado nu | Doel |
|---|---|---|
| **Lezen** | 30 leesteksten in de toetslessen (v1.45) + voorbeeldzinnen | Meer teksten per les, dialogen |
| **Luisteren** | TTS per woord/zin | Dialogen (doel: 100–200 stuks) |
| **Schrijven** | Type-oefening (los woord) | Zinnen typen, e-mails, meningen |
| **Spreken** | Zeggen via het microfoontje van het toetsenbord (v1.76, proef) | Uitspraakfeedback, rollenspellen |

### Studietijd per niveau (Council of Europe)

| Niveau | Uren studie |
|--------|------------|
| A1 | 80–100 uur |
| A2 | +100 uur |
| B1 | +200 uur |
| B2 | +200 uur |
| C1 | +200 uur |

Tot B2 = circa **600–800 uur** totale studie.

### Implicaties voor Vocado

- **Woordenschat A1/A2/B1**: alle drie op CEFR-doel (500 / 500 / 1500), sinds v1.44 zonder dubbels
- **Frequentiedekking** (v1.44-analyse, OpenSubtitles-lemma's zonder functiewoorden): top-500 85%, top-1000 75%, top-2000 59%. Vóór v1.44 was dat 50 / 46 / 37%. Na de herbalancering zitten 99 van de meest frequente kernwoorden in A1/A2-lessen; de overige frequente woorden uit de v1.44-aanvulling (bijv. `potere`, `bastare`, `capitare`) staan bewust in B1-grammaticalessen als vervoegingsmateriaal, omdat de A1-vorm (`posso`) al bestaat
- **B2**: niet aanwezig; pas zinvol na Spaans en leesteksten
- **Spreken**: spraakherkenning voor webapps bestaat niet in de iPhone-app op het beginscherm (Apple, WebKit-bug 225298). Jim wil de app op het beginscherm houden en geen eigen herkenning (model of clouddienst); wat overblijft is dicteren via het toetsenbord (v1.76)
- **Leesteksten**: sinds v1.45 één tekst per blok in de toetsles; uitbreiding naar meerdere teksten per blok of dialogen is mogelijk
- **Schrijven**: zinsdictee (v1.42) dekt nu het typen van hele zinnen; vrije schrijfopdrachten blijven buiten scope

---

## Bekende issues

- **Manifest-paden**: GitHub Pages serveert de app onder `/Vocado/`; `start_url`, `scope` en `id` in `www/manifest.json` moeten relatief blijven (`./`). Absolute `/` wijst naar de gebruikersroot en geeft een 404 (v1.56)
- **git push credentials**: de macOS-keychain levert het token van het GitHub-account `jimvanstratumbcs`, dat geen rechten heeft op `jimvanstratum/Vocado` (403). Beide accounts zijn in `gh` ingelogd. Pushen werkt zonder configuratie te wijzigen met een eenmalige credential helper:
  ```bash
  git -c credential.helper= -c credential.helper='!f() { echo "username=jimvanstratum"; echo "password=$(gh auth token --user jimvanstratum)"; }; f' push
  ```
---

## Gepland / toekomstige sprints

| Prioriteit | Sprint | Toelichting |
|---|---|---|
| Hoog | **Italiaanse vervoegingsmotor gelijktrekken** | Condizionale en congiuntivo presente ontbreken in de Italiaanse motor, terwijl de B1-lessen ze al behandelen en de Spaanse motor ze wel heeft. Klein werk met directe winst voor bestaande lessen |
| Hoog | **Studiostemmen opnemen** | Alles staat klaar (v1.65): `scripts/generate_audio.py` + afspelen in audio.js. Nodig: een Google Cloud-project met Text-to-Speech en een API-sleutel in `GOOGLE_TTS_KEY` (keuze en account van Jim). Omvang: ± 29.000 fragmenten, ± 570.000 tekens voor twee stemmen in drie talen, naar schatting 200 MB — overweeg een aparte repository voor `audio/` als de deploy daardoor te traag wordt |
| Middel | **Speelse modus uitbreiden** | Meer plaatjes bij Italiaanse en Spaanse woorden (nu ± 10%, vooral A1); stickerboek/verzamelbare outfits; geluidjes; mascotte in de plaatsingstoets |
| Middel | **Frans** | Staat als 'binnenkort' in het taalkeuzescherm. Architectuur is klaar; nodig: `www/data/fr/`, LANGS-entry in lang.js, eigen vervoegingsmotor, A1 = 60 lessen / 480 woorden (zelfde generator-aanpak als Spaans) |
| Middel | **Meer leesteksten** | Nu 1 per blok (30). Optie: 1 per les of dialogen met TTS per spreker |
| Laag | **B2** | Italiaans en Spaans zijn beide compleet t/m B1 (300 lessen); B2 is de volgende inhoudelijke stap na leesteksten/Frans |

---

## Spelregels voor Claude

**Review en test moeten echt gevalideerd zijn** (opdracht van Jim, 8 dec 2026). Vóór je zegt dat iets werkt of klaar is:
- **Zeg alleen 'zeker' over wat je zelf hebt zien werken.** Benoem per bewering hoe die is gecontroleerd: op een echt toestel door Jim, in de browser met de echte functie, in de browser met een nagebootste functie (mock), of alleen door de code te lezen. Een mock bewijst dat onze code de juiste aanroepen doet, niet dat het toestel meewerkt
- **Test het pad dat de gebruiker loopt**, niet alleen de losse functie: de oefening in een echte les, vóór en na het antwoord, de volgende oefening erna, terug naar home, en hetzelfde na herladen (bewaarde les, oude instellingen)
- **Test de mislukking even grondig als het succes**: geen toestemming, geen antwoord, time-out, functie ontbreekt. Na elke terugval moet het scherm nog te bedienen zijn
- **Zoek actief naar het gat** na een fix: probeer de fout langs een andere weg toch te bereiken (directe aanroep, oude opgeslagen gegevens, instelling die nog aan staat) en test de gebundelde `vocado.html` mee
- **Niet te reproduceren = niet opgelost.** Zeg dan dat de oorzaak onbekend is, haal het risico weg (functie uit op dat toestel) in plaats van te gokken, en laat Jim het bevestigen voordat het als opgelost geldt
- **Review door een tweede paar ogen** bij wijzigingen aan lesverloop, opslag of toestelfuncties: laat een subagent de diff nalopen zonder jouw conclusie mee te geven, en controleer zijn bevindingen zelf voordat je ze overneemt
- **Kijk naar het scherm, niet alleen naar de uitkomst van een script.** Na elke wijziging in `www/index.html` (markup of CSS): op telefoonformaat (375×812) een screenshot van home maken en bekijken, en per hoofdscherm (home, voortgang, badges, woorden, instellingen, les) nagaan dat de menubalk onderaan staat (`nav.getBoundingClientRect().bottom === innerHeight`) en binnen `#app` zit. In v1.70 sloot één losse `</div>` de app-container te vroeg en stond het menu bovenaan; de tests van die versie klikten alleen knoppen aan via JavaScript en zagen dat niet. `build.py` controleert sindsdien de nesting, maar dat vervangt het kijken niet
- **HTML bewerken met een script**: nooit knippen op een zoekterm als `'      </div>'` (die komt ook voor ín een dieper ingesprongen regel). Vervang hele, exact uitgeschreven blokken en controleer daarna de build-melding 'index.html kloppend genest'
- Gebruikt een wijziging iets wat alleen op een telefoon bestaat, zeg dat dan vóór het bouwen en spreek met Jim af hoe het getest wordt

0. **Niets aankondigen wat niet op een echt toestel is bewezen** (wens van Jim, 8 dec 2026, na trillingen en spreekoefeningen die op de iPhone niet werkten): functies die van het toestel afhangen (trillen, microfoon, spraak, iOS-gedrag) eerst als proef achter een instelling uitbrengen, **zonder regel in `changelog.json`**, en pas na bevestiging van Jim op zijn iPhone standaard aanzetten en in de changelog noemen. Niet versie na versie blijven bijsturen op de gok

1. **Controleer altijd dit bestand** voordat je een feature voorstelt of implementeert
2. **Stel nooit features voor die al bestaan** (zie geïmplementeerde features hierboven)
3. **Update dit bestand aan het einde van elke sprint** (versie, woordtelling, nieuwe features, geplande items)
4. **Nieuwe woord-IDs**: controleer het hoogste bestaande ID en ga verder vanaf daar
5. **Taal**: alle code-commentaar en gebruikersgerichte tekst in het **Nederlands**
6. **Grammar-niveau**: A1 = herkenning, nooit productie van congiuntivo/passief/stare+gerundio
7. **Commit-formaat**: `vX.XX — Korte beschrijving van wat er veranderd is`
8. **Changelog**: voeg bij elke release bovenaan `www/data/changelog.json` een entry toe in gebruikerstaal (geen technische termen); de build controleert dat de versie overeenkomt
9. **Module-imports**: elke module moet overal met **hetzelfde** `?v=N` worden geïmporteerd (app.js, exercises.js, srs.js, …). Verschillende versienummers geven twee module-instanties met eigen state — zo bereikten de stemkeuze en de TTS-snelheid de oefeningen nooit (ontdekt in v1.62). Bij een wijziging: het nummer in álle importerende bestanden ophogen. De productie-build bundelt alles en heeft hier geen last van, GitHub Pages serveert losse modules wél
10. **Rooktest na wijzigingen in exercises.js**: er is geen linter; een niet-bestaande variabele in een klik- of timer-handler geeft geen zichtbare fout (zo was de audio van fout zoeken stuk van v1.42 t/m v1.62). Render daarom na een wijziging elk oefentype in de browser, klik de knoppen en lees `window.onerror`. Controleer ook dat elke nieuwe CSS-klasse in de markup echt in index.html bestaat
11. **Bundel-botsingen**: `build.py` plakt alle modules in één scope en faalt bij dubbele namen op het hoogste niveau. De losse modules op GitHub Pages merken daar niets van, dus alleen de build vangt dit: vocado.html was zo van v1.48 t/m v1.63 ongemerkt kapot. Nieuwe modules met veel hulpnamen (zoals mascot.js en conjugation_en.js) daarom in één afgesloten blok zetten (`const X = (() => { … return { … }; })();` + `export const naam = X.naam`)
