#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build_readings_en.py — Engelse leesteksten (Brits): één per blok van 10 lessen, in de toetsles. A1 staat hier; A2 en B1 in readings_en_<blok>.py."""
import json
from pathlib import Path
OUT = Path(__file__).parent.parent / 'www' / 'data' / 'en' / 'readings.json'
def R(milestone, level, title, text, *qs):
    return {'id': f'r{milestone}', 'milestone': milestone, 'level': level, 'title': title, 'text': text.strip(),
            'questions': [{'q': q, 'options': list(opts), 'answer': ans} for q, opts, ans in qs]}
READINGS = [
R(10, 'A1', 'My name is Tom', """
Hello! My name is Tom. I am nine. I live in a small house in York with my mother, my father and my sister Lucy. Lucy is six.
Our house has a kitchen, a bathroom and three bedrooms. My bed is blue and my door is red. For lunch we eat bread, fruit and a sandwich. For dinner we have rice with meat. Good night!
""",
  ('Hoe oud is Tom?', ['Zes jaar', 'Negen jaar', 'Tien jaar', 'Drie jaar'], 1),
  ('Welke kleur heeft de deur van Tom?', ['Blauw', 'Groen', 'Wit', 'Rood'], 3),
  ("Wat eet het gezin 's avonds?", ['Rijst met vlees', 'Brood en fruit', 'Een boterham', 'Friet'], 0)),
R(20, 'A1', 'A Saturday in London', """
Today is Saturday. It is cold, but the sun is in the sky. Mia and her father take the train to London.
In a big shop Mia wants to buy a red coat and new shoes. The coat is too expensive, but the shoes are cheap. Then they go to a museum. In the afternoon they play football in the park. In the evening they take the bus to the station.
""",
  ('Hoe is het weer?', ['Het regent', 'Het sneeuwt', 'Koud, maar de zon schijnt', 'Warm en bewolkt'], 2),
  ('Wat is te duur?', ['De jas', 'De schoenen', 'De hoed', 'Het treinkaartje'], 0),
  ("Hoe gaan ze 's avonds naar het station?", ['Met de trein', 'Met de taxi', 'Te voet', 'Met de bus'], 3)),
R(30, 'A1', "Emma's birthday", """
Emma lives in a flat in Bristol. The living room has a green sofa, two chairs and a big lamp. Today it is wet and grey outside, but Emma is happy: it is her birthday! She is ten.
Her friends come at the weekend. Mum buys apples, bananas, cheese and eggs at the market. Emma gets a new game, a toy rabbit and a purple T-shirt. Dad takes a funny photo and they all laugh.
""",
  ('Welke kleur heeft de bank?', ['Paars', 'Grijs', 'Groen', 'Bruin'], 2),
  ('Hoe oud wordt Emma?', ['Acht jaar', 'Tien jaar', 'Elf jaar', 'Twaalf jaar'], 1),
  ('Wat krijgt Emma voor haar verjaardag?', ['Een fiets en een boek', 'Een hond', 'Een nieuwe lamp', 'Een spel, een speelgoedkonijn en een T-shirt'], 3)),
R(40, 'A1', 'At the hotel', """
The Jansen family is on holiday in Wales. Their hotel is near the sea. The room is small but nice, and there is a swimming pool. Breakfast is at eight.
In the morning Daan is ill: he has a headache. Dad asks at reception: "Excuse me, where is the doctor?" "Go straight on and turn left. It is near the river." "Thank you!" "You're welcome."
In the afternoon Daan is happy again. "I am hungry!" he says.
""",
  ('Waar staat het hotel?', ['Vlak bij de zee', 'In het bos', 'Naast het station', 'In Londen'], 0),
  ('Wat is er met Daan aan de hand?', ['Hij heeft buikpijn', 'Hij heeft hoofdpijn', 'Hij is verdwaald', 'Hij heeft kiespijn'], 1),
  ('Hoe kom je bij de dokter?', ['Rechtsaf bij de kerk', 'Met de lift naar boven', 'Rechtdoor en dan linksaf', 'Over de brug en dan rechts'], 2)),
R(50, 'A1', 'A cloudy Sunday', """
It is Sunday. The weather is cloudy, but it is warm. Ben and his grandmother always walk to a café near the bridge. Ben has a hot chocolate and a biscuit. Grandma drinks tea with milk.
At twelve they take the bus home. Ben sits next to the driver. For lunch there is tomato soup and chicken. It is delicious! Next week Ben and his cousin are going to visit their uncle and aunt together.
""",
  ('Wat drinkt oma?', ['Koffie', 'Warme chocolademelk', 'Sap', 'Thee met melk'], 3),
  ('Hoe gaan Ben en oma naar huis?', ['Met de bus', 'Te voet', 'Met de auto', 'Met de trein'], 0),
  ('Wat gaat Ben volgende week doen?', ['Naar het zwembad', 'Zijn oom en tante bezoeken', 'Naar de tandarts', 'Soep koken'], 1)),
R(60, 'A1', 'A school trip to London', """
Mrs Green is a teacher in a small village. Today her class goes on a trip to London. They travel by train. In the city they visit an old castle and see the palace of the King. A police officer tells them a story about a queen.
In the park they see birds, a dog and a small mouse! After lunch the children sing a song. Then they write a message to their parents: "London is great!" Well done, class!
""",
  ('Wat is het beroep van Mrs Green?', ['Politieagent', 'Dokter', 'Lerares', 'Piloot'], 2),
  ('Hoe reist de klas naar Londen?', ['Met de bus', 'Met de trein', 'Met het vliegtuig', 'Met de boot'], 1),
  ('Wat doen de kinderen na de lunch?', ['Ze zingen een liedje en schrijven een bericht', 'Ze gaan zwemmen', 'Ze spelen voetbal', 'Ze kopen cadeaus'], 0)),
]
# v1.65: de teksten van A2 en B1 staan per blok in een eigen bestand (readings_en_<blok>.py, lijst PART)
import importlib, sys
sys.path.insert(0, str(Path(__file__).parent))
from en_common import check_readings
check_readings(READINGS, 'A1', [10, 20, 30, 40, 50, 60])
for _mod, _level, _ms in (('readings_en_a2', 'A2', range(70, 121, 10)), ('readings_en_b1_1', 'B1', range(130, 181, 10)),
                          ('readings_en_b1_2', 'B1', range(190, 241, 10)), ('readings_en_b1_3', 'B1', range(250, 301, 10))):
    if (Path(__file__).parent / f'{_mod}.py').exists():
        READINGS += check_readings(importlib.import_module(_mod).PART, _level, _ms)
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(READINGS, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f'{len(READINGS)} Engelse leesteksten → {OUT.name}')
